from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from .user import UserResponse


class DocumentBase(BaseModel):
    title: str
    content: Optional[str] = ""


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None


class DocumentResponse(DocumentBase):
    id: int
    owner_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DocumentWithOwner(DocumentResponse):
    owner: UserResponse


class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int
    page: int
    page_size: int
