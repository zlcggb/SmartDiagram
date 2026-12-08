"""AI Learning Path domain models: progress, quiz attempts, and AI tutor messages."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import Column, JSON, Text, UniqueConstraint
from sqlmodel import Field, SQLModel

from app.models.common import new_id, utc_now


class LearnNodeProgress(SQLModel, table=True):
    """Per-account progress, study notes, and quiz summary for a learning node."""

    __tablename__ = "learn_node_progress"
    __table_args__ = (
        UniqueConstraint(
            "tenant_id",
            "owner_id",
            "path_id",
            "node_id",
            name="uq_learn_node_progress_owner",
        ),
    )

    id: str = Field(default_factory=new_id, primary_key=True)
    tenant_id: str = Field(foreign_key="tenants.id", index=True)
    owner_id: str = Field(index=True)
    user_id: str | None = Field(default=None, foreign_key="users.id", index=True)
    path_id: str = Field(index=True)
    node_id: str = Field(index=True)
    status: str = Field(default="not_started", index=True)
    notes: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    submission_url: str = Field(default="")
    best_quiz_score: int | None = Field(default=None)
    quiz_attempts_count: int = Field(default=0)
    completed_at: datetime | None = Field(default=None)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    updated_at: datetime = Field(default_factory=utc_now, index=True)


class LearnQuizAttempt(SQLModel, table=True):
    """Quiz session generated for a node, grading state, and submitted answers."""

    __tablename__ = "learn_quiz_attempts"

    id: str = Field(default_factory=new_id, primary_key=True)
    tenant_id: str = Field(foreign_key="tenants.id", index=True)
    owner_id: str = Field(index=True)
    user_id: str | None = Field(default=None, foreign_key="users.id", index=True)
    path_id: str = Field(index=True)
    node_id: str = Field(index=True)
    source: str = Field(default="builtin", index=True)
    status: str = Field(default="pending", index=True)
    questions_json: list[dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    answers_json: list[int] = Field(default_factory=list, sa_column=Column(JSON))
    score: int = Field(default=0)
    passed: bool = Field(default=False)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    submitted_at: datetime | None = Field(default=None)


class LearnTutorMessage(SQLModel, table=True):
    """Persisted conversation turns with the node-scoped AI tutor."""

    __tablename__ = "learn_tutor_messages"

    id: str = Field(default_factory=new_id, primary_key=True)
    tenant_id: str = Field(foreign_key="tenants.id", index=True)
    owner_id: str = Field(index=True)
    user_id: str | None = Field(default=None, foreign_key="users.id", index=True)
    path_id: str = Field(index=True)
    node_id: str = Field(index=True)
    role: str = Field(index=True)
    mode: str = Field(default="free", index=True)
    content: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    citations_json: list[dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=utc_now, index=True)
