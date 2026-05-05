from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from ..core.database import get_db
from ..core.security import get_current_user
from ..models.user import User
from ..models.document import Document
from ..models.permission import DocumentPermission, PermissionLevel
from ..schemas.document import DocumentCreate, DocumentUpdate, DocumentResponse, DocumentWithOwner, DocumentListResponse

router = APIRouter(prefix="/api/documents", tags=["documents"])


def check_document_access(document_id: int, user: User, db: Session, require_edit: bool = False):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if document.owner_id == user.id:
        return document

    permission = db.query(DocumentPermission).filter(
        DocumentPermission.document_id == document_id,
        DocumentPermission.user_id == user.id
    ).first()

    if not permission:
        raise HTTPException(status_code=403, detail="Access denied")

    if require_edit and permission.permission_level == PermissionLevel.VIEW:
        raise HTTPException(status_code=403, detail="View only access")

    return document


@router.get("", response_model=DocumentListResponse)
def list_documents(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Document).filter(
        (Document.owner_id == current_user.id) |
        (Document.permissions.any(DocumentPermission.user_id == current_user.id))
    )

    if search:
        query = query.filter(Document.title.contains(search))

    total = query.count()
    documents = query.order_by(Document.updated_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return DocumentListResponse(
        documents=documents,
        total=total,
        page=page,
        page_size=page_size
    )


@router.post("", response_model=DocumentResponse)
def create_document(
    document: DocumentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_document = Document(
        title=document.title,
        content=document.content,
        owner_id=current_user.id
    )
    db.add(db_document)
    db.commit()
    db.refresh(db_document)
    return db_document


@router.get("/{document_id}", response_model=DocumentWithOwner)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db)
    return document


@router.put("/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: int,
    document_update: DocumentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db, require_edit=True)

    if document_update.title is not None:
        document.title = document_update.title
    if document_update.content is not None:
        document.content = document_update.content

    db.commit()
    db.refresh(document)
    return document


@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only owner can delete document")

    db.delete(document)
    db.commit()
    return {"message": "Document deleted"}
