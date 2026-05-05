from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta
import secrets

from ..core.database import get_db
from ..core.security import get_current_user
from ..models.user import User
from ..models.document import Document
from ..models.permission import DocumentPermission, DocumentShare, PermissionLevel
from ..schemas.permission import (
    PermissionCreate, PermissionUpdate, PermissionResponse,
    PermissionWithUser, ShareCreate, ShareResponse, ShareLinkResponse
)
from .documents import check_document_access

router = APIRouter(prefix="/api/documents/{document_id}/permissions", tags=["permissions"])


@router.get("", response_model=List[PermissionWithUser])
def list_permissions(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db)

    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can view permissions")

    permissions = db.query(DocumentPermission).filter(
        DocumentPermission.document_id == document_id
    ).all()

    return permissions


@router.post("", response_model=PermissionResponse)
def add_permission(
    document_id: int,
    permission_data: PermissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can manage permissions")

    target_user = db.query(User).filter(User.id == permission_data.user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    existing = db.query(DocumentPermission).filter(
        DocumentPermission.document_id == document_id,
        DocumentPermission.user_id == permission_data.user_id
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Permission already exists")

    permission = DocumentPermission(
        document_id=document_id,
        user_id=permission_data.user_id,
        permission_level=permission_data.permission_level
    )
    db.add(permission)
    db.commit()
    db.refresh(permission)
    return permission


@router.put("/{permission_id}", response_model=PermissionResponse)
def update_permission(
    document_id: int,
    permission_id: int,
    permission_update: PermissionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can manage permissions")

    permission = db.query(DocumentPermission).filter(
        DocumentPermission.id == permission_id,
        DocumentPermission.document_id == document_id
    ).first()

    if not permission:
        raise HTTPException(status_code=404, detail="Permission not found")

    permission.permission_level = permission_update.permission_level
    db.commit()
    db.refresh(permission)
    return permission


@router.delete("/{permission_id}")
def delete_permission(
    document_id: int,
    permission_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can manage permissions")

    permission = db.query(DocumentPermission).filter(
        DocumentPermission.id == permission_id,
        DocumentPermission.document_id == document_id
    ).first()

    if not permission:
        raise HTTPException(status_code=404, detail="Permission not found")

    db.delete(permission)
    db.commit()
    return {"message": "Permission deleted"}


@router.post("/share", response_model=ShareLinkResponse)
def create_share_link(
    document_id: int,
    share_data: ShareCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db)

    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can share document")

    share_token = secrets.token_urlsafe(32)
    expires_at = None
    if share_data.expires_in_hours:
        expires_at = datetime.utcnow() + timedelta(hours=share_data.expires_in_hours)

    share = DocumentShare(
        document_id=document_id,
        share_token=share_token,
        permission_level=share_data.permission_level,
        expires_at=expires_at
    )
    db.add(share)
    db.commit()
    db.refresh(share)

    return ShareLinkResponse(
        share_url=f"/share/{share_token}",
        share_token=share_token,
        expires_at=share.expires_at
    )


@router.get("/shares", response_model=List[ShareResponse])
def list_share_links(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db)

    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can view shares")

    shares = db.query(DocumentShare).filter(
        DocumentShare.document_id == document_id
    ).all()

    return shares
