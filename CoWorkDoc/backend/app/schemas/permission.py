from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum
from .user import UserResponse


class PermissionLevel(str, Enum):
    VIEW = "view"
    EDIT = "edit"
    OWNER = "owner"


class PermissionBase(BaseModel):
    user_id: int
    permission_level: PermissionLevel


class PermissionCreate(PermissionBase):
    pass


class PermissionUpdate(BaseModel):
    permission_level: PermissionLevel


class PermissionResponse(PermissionBase):
    id: int
    document_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class PermissionWithUser(PermissionResponse):
    user: UserResponse


class ShareCreate(BaseModel):
    permission_level: PermissionLevel = PermissionLevel.VIEW
    expires_in_hours: Optional[int] = None


class ShareResponse(BaseModel):
    id: int
    document_id: int
    share_token: str
    permission_level: PermissionLevel
    expires_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class ShareLinkResponse(BaseModel):
    share_url: str
    share_token: str
    expires_at: Optional[datetime]
