"""AI Popup Book domain models: user-created 3D pop-up books and generation logs."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import Column, JSON
from sqlmodel import Field, SQLModel

from app.models.common import new_id, utc_now


class PopupBook(SQLModel, table=True):
    """Persisted AI 3D pop-up book specification and sharing metadata."""

    __tablename__ = "popup_books"

    id: str = Field(default_factory=new_id, primary_key=True)
    tenant_id: str = Field(default="default", index=True, max_length=128)
    owner_user_id: str = Field(index=True, max_length=128)
    title: str = Field(default="未命名立体书", max_length=120)
    spec_json: dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    cover_url: str | None = Field(default=None, max_length=500)
    status: str = Field(default="draft", index=True, max_length=32)
    share_slug: str | None = Field(default=None, unique=True, index=True, max_length=64)
    is_public: bool = Field(default=False, index=True)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    updated_at: datetime = Field(default_factory=utc_now, index=True)


class PopupBookGenerationLog(SQLModel, table=True):
    """Daily generation usage log for enforcing POPUP_BOOK_DAILY_LIMIT."""

    __tablename__ = "popup_book_generation_logs"

    id: str = Field(default_factory=new_id, primary_key=True)
    user_id: str = Field(index=True, max_length=128)
    book_id: str | None = Field(default=None, index=True, max_length=128)
    kind: str = Field(default="generate", max_length=32)
    created_at: datetime = Field(default_factory=utc_now, index=True)
