"""Editable platform model catalog and access tier policy."""

from datetime import datetime

from sqlmodel import Field, SQLModel

from app.models.common import new_id, utc_now


class PlatformModelCatalog(SQLModel, table=True):
    """Admin-managed model availability, display metadata, and tier policy."""

    __tablename__ = "platform_model_catalog"

    id: str = Field(default_factory=new_id, primary_key=True)
    model_id: str = Field(unique=True, index=True, max_length=160)
    display_name: str = Field(default="", max_length=160)
    description: str = Field(default="", max_length=280)
    access_tier: str = Field(default="admin", index=True)  # "public" | "registered" | "pro" | "admin"
    is_default: bool = Field(default=False, index=True)
    enabled: bool = Field(default=True, index=True)
    sort_order: int = Field(default=100)
    updated_by: str = Field(default="")
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)
