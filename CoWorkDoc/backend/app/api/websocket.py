from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime
import json

from ..core.database import get_db
from ..core.security import decode_token
from ..models.user import User
from ..models.document import Document
from ..models.permission import DocumentPermission, PermissionLevel
from ..services.collaboration import manager

router = APIRouter(tags=["websocket"])


async def get_user_from_token(token: str, db: Session):
    payload = decode_token(token)
    if not payload:
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    return db.query(User).filter(User.id == user_id).first()


def check_websocket_access(document_id: int, user: User, db: Session):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise Exception("Document not found")

    if document.owner_id == user.id:
        return document

    permission = db.query(DocumentPermission).filter(
        DocumentPermission.document_id == document_id,
        DocumentPermission.user_id == user.id
    ).first()

    if not permission:
        raise Exception("Access denied")

    return document


@router.websocket("/ws/{document_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    document_id: int,
    token: str = Query(...),
    db: Session = Depends(get_db)
):
    user = await get_user_from_token(token, db)
    if not user:
        await websocket.close(code=4001, reason="Invalid token")
        return

    try:
        document = check_websocket_access(document_id, user, db)
    except Exception as e:
        await websocket.close(code=4003, reason=str(e))
        return

    await websocket.accept()

    session = await manager.join_document(document_id, user.id, user.username, websocket)

    try:
        await websocket.send_json({
            "type": "init",
            "document_id": document_id,
            "content": document.content,
            "version": session.version,
            "users": session.get_active_users()
        })

        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            msg_type = message.get("type")

            if msg_type == "operation":
                operation = message.get("operation", {})
                await manager.broadcast_operation(document_id, user.id, operation)

            elif msg_type == "cursor":
                position = message.get("position", 0)
                await manager.broadcast_cursor(document_id, user.id, position)

            elif msg_type == "sync":
                content = message.get("content", "")
                version = message.get("version", 0)
                await manager.sync_document(document_id, content, version)

            elif msg_type == "ping":
                await websocket.send_json({"type": "pong"})

    except WebSocketDisconnect:
        await manager.leave_document(document_id, user.id, user.username)
    except Exception as e:
        await manager.leave_document(document_id, user.id, user.username)
