"""AI Learning Radar domain models: daily GitHub AI issues, team project shares, and likes."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import Column, JSON, Text, UniqueConstraint
from sqlmodel import Field, SQLModel

from app.models.common import new_id, utc_now


class LearnDailyIssue(SQLModel, table=True):
    """Curated or imported daily AI open-source GitHub issue snapshot."""

    __tablename__ = "learn_daily_issues"

    id: str = Field(default_factory=new_id, primary_key=True)
    issue_date: str = Field(unique=True, index=True, max_length=10)
    title: str = Field(default="", max_length=200)
    subtitle: str = Field(default="", max_length=300)
    summary: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    methodology_note: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    source_mode: str = Field(default="curated_daily", index=True, max_length=64)
    featured_repo_key: str = Field(default="", max_length=200)
    runner_up_repo_keys_json: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    items_json: list[dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    created_by_user_id: str | None = Field(default=None, index=True, max_length=128)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    updated_at: datetime = Field(default_factory=utc_now, index=True)


class LearnProjectShare(SQLModel, table=True):
    """Team-shared AI open-source project recommendation."""

    __tablename__ = "learn_project_shares"

    id: str = Field(default_factory=new_id, primary_key=True)
    tenant_id: str = Field(default="default", index=True, max_length=128)
    author_user_id: str | None = Field(default=None, index=True, max_length=128)
    author_name: str = Field(default="团队成员", max_length=80)
    author_avatar_url: str | None = Field(default=None, max_length=500)
    title: str = Field(index=True, max_length=80)
    one_liner: str = Field(default="", max_length=160)
    project_url: str = Field(default="", max_length=500)
    repo_full_name: str = Field(default="", index=True, max_length=200)
    category: str = Field(default="其他", index=True, max_length=40)
    tags_json: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    why_recommend: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    likes_count: int = Field(default=0, index=True)
    pinned: bool = Field(default=False, index=True)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    updated_at: datetime = Field(default_factory=utc_now)


class LearnProjectShareLike(SQLModel, table=True):
    """Per-user like record for idempotent team project share likes."""

    __tablename__ = "learn_project_share_likes"
    __table_args__ = (
        UniqueConstraint("share_id", "user_id", name="uq_learn_project_share_like_user"),
    )

    id: str = Field(default_factory=new_id, primary_key=True)
    share_id: str = Field(foreign_key="learn_project_shares.id", index=True)
    user_id: str = Field(index=True, max_length=128)
    created_at: datetime = Field(default_factory=utc_now, index=True)
