from typing import Dict, Set
from datetime import datetime
from fastapi import WebSocket
import json


class CursorInfo:
    def __init__(self, user_id: int, username: str, position: int = 0):
        self.user_id = user_id
        self.username = username
        self.position = position
        self.last_update = datetime.utcnow()


class DocumentSession:
    def __init__(self, document_id: int):
        self.document_id = document_id
        self.clients: Dict[int, WebSocket] = {}
        self.cursors: Dict[int, CursorInfo] = {}
        self.version = 0
        self.content = ""

    def add_client(self, user_id: int, username: str, websocket: WebSocket):
        self.clients[user_id] = websocket
        self.cursors[user_id] = CursorInfo(user_id, username)

    def remove_client(self, user_id: int):
        if user_id in self.clients:
            del self.clients[user_id]
        if user_id in self.cursors:
            del self.cursors[user_id]

    def update_cursor(self, user_id: int, position: int):
        if user_id in self.cursors:
            self.cursors[user_id].position = position
            self.cursors[user_id].last_update = datetime.utcnow()

    def get_active_users(self) -> list:
        return [
            {
                "user_id": cursor.user_id,
                "username": cursor.username,
                "position": cursor.position
            }
            for cursor in self.cursors.values()
        ]


class CollaborationManager:
    def __init__(self):
        self.sessions: Dict[int, DocumentSession] = {}

    def get_or_create_session(self, document_id: int) -> DocumentSession:
        if document_id not in self.sessions:
            self.sessions[document_id] = DocumentSession(document_id)
        return self.sessions[document_id]

    async def join_document(self, document_id: int, user_id: int, username: str, websocket: WebSocket):
        session = self.get_or_create_session(document_id)
        session.add_client(user_id, username, websocket)

        for uid, client in session.clients.items():
            if uid != user_id:
                try:
                    await client.send_json({
                        "type": "join",
                        "user_id": user_id,
                        "username": username,
                        "users": session.get_active_users()
                    })
                except:
                    pass

        return session

    async def leave_document(self, document_id: int, user_id: int, username: str):
        if document_id in self.sessions:
            session = self.sessions[document_id]
            session.remove_client(user_id)

            for uid, client in session.clients.items():
                try:
                    await client.send_json({
                        "type": "leave",
                        "user_id": user_id,
                        "username": username,
                        "users": session.get_active_users()
                    })
                except:
                    pass

            if not session.clients:
                del self.sessions[document_id]

    async def broadcast_operation(self, document_id: int, user_id: int, operation: dict):
        if document_id in self.sessions:
            session = self.sessions[document_id]
            session.version += 1

            for uid, client in session.clients.items():
                if uid != user_id:
                    try:
                        await client.send_json({
                            "type": "operation",
                            "user_id": user_id,
                            "operation": operation,
                            "version": session.version
                        })
                    except:
                        pass

    async def broadcast_cursor(self, document_id: int, user_id: int, position: int):
        if document_id in self.sessions:
            session = self.sessions[document_id]
            session.update_cursor(user_id, position)

            for uid, client in session.clients.items():
                if uid != user_id:
                    try:
                        await client.send_json({
                            "type": "cursor",
                            "user_id": user_id,
                            "position": position
                        })
                    except:
                        pass

    async def sync_document(self, document_id: int, content: str, version: int):
        if document_id in self.sessions:
            session = self.sessions[document_id]
            session.content = content
            session.version = version

            for uid, client in session.clients.items():
                try:
                    await client.send_json({
                        "type": "sync",
                        "content": content,
                        "version": session.version
                    })
                except:
                    pass


manager = CollaborationManager()
