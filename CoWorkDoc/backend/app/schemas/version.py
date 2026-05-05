from pydantic import BaseModel
from datetime import datetime
from .user import UserResponse


class VersionBase(BaseModel):
    content: str


class VersionCreate(VersionBase):
    pass


class VersionResponse(VersionBase):
    id: int
    document_id: int
    version_number: int
    created_by: int
    created_at: datetime

    class Config:
        from_attributes = True


class VersionWithCreator(VersionResponse):
    creator: UserResponse
