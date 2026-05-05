from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..core.database import get_db
from ..core.security import get_current_user
from ..models.user import User
from ..models.document import Document
from ..models.document_version import DocumentVersion
from ..schemas.version import VersionCreate, VersionResponse, VersionWithCreator
from ..schemas.document import DocumentResponse
from .documents import check_document_access

router = APIRouter(prefix="/api/documents/{document_id}/versions", tags=["versions"])


@router.get("", response_model=List[VersionWithCreator])
def list_versions(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db)

    versions = db.query(DocumentVersion).filter(
        DocumentVersion.document_id == document_id
    ).order_by(DocumentVersion.version_number.desc()).all()

    return versions


@router.post("", response_model=VersionResponse)
def create_version(
    document_id: int,
    version_data: VersionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db, require_edit=True)

    latest_version = db.query(DocumentVersion).filter(
        DocumentVersion.document_id == document_id
    ).order_by(DocumentVersion.version_number.desc()).first()

    new_version_number = 1 if not latest_version else latest_version.version_number + 1

    version = DocumentVersion(
        document_id=document_id,
        content=version_data.content,
        version_number=new_version_number,
        created_by=current_user.id
    )
    db.add(version)
    db.commit()
    db.refresh(version)
    return version


@router.get("/{version_id}", response_model=VersionWithCreator)
def get_version(
    document_id: int,
    version_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db)

    version = db.query(DocumentVersion).filter(
        DocumentVersion.id == version_id,
        DocumentVersion.document_id == document_id
    ).first()

    if not version:
        raise HTTPException(status_code=404, detail="Version not found")

    return version


@router.post("/{version_id}/rollback", response_model=DocumentResponse)
def rollback_version(
    document_id: int,
    version_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = check_document_access(document_id, current_user, db, require_edit=True)

    version = db.query(DocumentVersion).filter(
        DocumentVersion.id == version_id,
        DocumentVersion.document_id == document_id
    ).first()

    if not version:
        raise HTTPException(status_code=404, detail="Version not found")

    latest_version = db.query(DocumentVersion).filter(
        DocumentVersion.document_id == document_id
    ).order_by(DocumentVersion.version_number.desc()).first()

    new_version = DocumentVersion(
        document_id=document_id,
        content=version.content,
        version_number=latest_version.version_number + 1,
        created_by=current_user.id
    )
    db.add(new_version)

    document.content = version.content
    db.commit()
    db.refresh(document)
    return document
