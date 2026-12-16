"""Comprehensive unit and route tests for AI Learning Radar API (daily issues & team shares)."""

from __future__ import annotations

import asyncio
import base64
from io import BytesIO
import json
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image
import pytest
from sqlalchemy import create_engine, event, select, text
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel

from app.api import routes_learn_radar
from app.core.config import settings
from app.core.db import import_model_modules
from app.models.learn_radar import LearnDailyIssue, LearnProjectShare, LearnProjectShareLike
from app.services import learn_radar_collector, learn_radar_image_service
from app.services.auth_service import issue_auth_session
from app.services.guest_session_service import issue_guest_session_token
from app.services.learn_radar_image_service import is_safe_radar_asset_key
from app.services.learn_radar_seed import ensure_seed_data
from app.services.learn_radar_service import reset_rate_limiter, reset_seed_tracking
from app.services.object_storage import get_object_storage


class _SyncAsAsyncSession:
    """Minimal AsyncSession adapter backed by an in-memory SQLite ORM Session."""

    def __init__(self, sync_session: Session) -> None:
        self._sync = sync_session

    def add(self, instance: Any) -> None:
        self._sync.add(instance)

    async def get(self, entity: Any, ident: Any) -> Any:
        return self._sync.get(entity, ident)

    async def execute(self, statement: Any) -> Any:
        return self._sync.execute(statement)

    async def scalar(self, statement: Any) -> Any:
        return self._sync.scalar(statement)

    async def delete(self, instance: Any) -> None:
        self._sync.delete(instance)

    async def flush(self) -> None:
        self._sync.flush()

    async def commit(self) -> None:
        self._sync.commit()

    async def rollback(self) -> None:
        self._sync.rollback()

    async def refresh(self, instance: Any) -> None:
        self._sync.refresh(instance)


@pytest.fixture()
def radar_env():
    reset_rate_limiter()
    reset_seed_tracking()
    import_model_modules()
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    SQLModel.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)
    sync_session = session_factory()
    async_adapter = _SyncAsAsyncSession(sync_session)

    app = FastAPI()
    app.include_router(routes_learn_radar.router, prefix="/api")

    async def override_get_session():
        yield async_adapter

    app.dependency_overrides[routes_learn_radar.get_session] = override_get_session
    client = TestClient(app)
    try:
        yield client, async_adapter
    finally:
        reset_rate_limiter()
        reset_seed_tracking()
        sync_session.close()
        engine.dispose()


def _user_headers(
    *,
    user_id: str = "user-1",
    tenant_id: str = "tenant-1",
    email: str | None = None,
    display_name: str = "普通用户",
    role: str = "member",
    roles: list[str] | None = None,
    extra_headers: dict[str, str] | None = None,
) -> dict[str, str]:
    token = issue_auth_session(
        {
            "id": user_id,
            "tenant_id": tenant_id,
            "email": email if email is not None else f"{user_id}@example.com",
            "display_name": display_name,
            "role": role,
            "roles": roles if roles is not None else [role],
            "scopes": ["knowledge:read"],
        }
    )["access_token"]
    headers = {"authorization": f"Bearer {token}"}
    if extra_headers:
        headers.update(extra_headers)
    return headers


def _guest_headers(guest_id: str = "guest-1") -> dict[str, str]:
    token = issue_guest_session_token(guest_id)["access_token"]
    return {"authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_seed_idempotency_and_public_desktop_summary(
    radar_env,
    monkeypatch: pytest.MonkeyPatch,
):
    client, session = radar_env

    first_seed = await ensure_seed_data(session)
    assert first_seed == {"seeded_issues": 1, "seeded_shares": 3}

    second_seed = await ensure_seed_data(session)
    assert second_seed == {"seeded_issues": 0, "seeded_shares": 0}

    # Public read works anonymously, with guest token, or with invalid/expired token.
    for headers in (
        {},
        _guest_headers("guest-mobile"),
        {"authorization": "Bearer invalid.expired.token"},
    ):
        resp = client.get("/api/learn/radar/desktop-summary", headers=headers)
        assert resp.status_code == 200
        body = resp.json()
        assert body["latest_issue"]["issue_date"] == "2026-12-09"
        assert body["latest_issue"]["item_count"] == 10
        assert body["featured_item"]["repo_key"] == "langchain-ai/langgraph"
        assert body["featured_item"]["role"] == "featured"
        assert body["total_shares"] == 3
        assert len(body["recent_shares"]) == 3
        assert body["recent_shares"][0]["pinned"] is True
        for share in body["recent_shares"]:
            assert share["liked_by_me"] is False
            assert share["can_delete"] is False
            assert "@" not in share["author_name"]

    # Optional origin check on public GET rejects disallowed Origin when enabled, allows valid/absent Origin.
    monkeypatch.setattr(settings, "API_ORIGIN_CHECK_ENABLED", True)
    assert (
        client.get(
            "/api/learn/radar/desktop-summary",
            headers={"origin": "https://evil.example"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/api/learn/radar/desktop-summary",
            headers={"origin": "http://localhost:5173"},
        ).status_code
        == 200
    )
    assert client.get("/api/learn/radar/desktop-summary").status_code == 200


def test_issues_list_latest_and_date_validation(radar_env):
    client, _ = radar_env

    list_resp = client.get("/api/learn/radar/issues")
    assert list_resp.status_code == 200
    issues = list_resp.json()["issues"]
    assert len(issues) == 1
    summary = issues[0]
    assert set(summary.keys()) == {
        "id",
        "issue_date",
        "title",
        "subtitle",
        "source_mode",
        "item_count",
        "featured_repo_key",
        "featured_name",
        "featured_one_liner",
        "featured_gain_label",
        "created_at",
    }
    assert summary["issue_date"] == "2026-12-09"
    assert summary["item_count"] == 10

    latest_resp = client.get("/api/learn/radar/issues/latest")
    assert latest_resp.status_code == 200
    detail = latest_resp.json()
    assert set(detail.keys()) == {
        "id",
        "issue_date",
        "title",
        "subtitle",
        "summary",
        "methodology_note",
        "source_mode",
        "featured_repo_key",
        "runner_up_repo_keys",
        "items",
        "featured_item",
        "runner_up_items",
        "created_at",
        "updated_at",
    }
    assert len(detail["items"]) == 10
    assert len(detail["runner_up_items"]) == 2
    assert detail["featured_item"]["rank"] == 1
    assert [item["rank"] for item in detail["items"]] == list(range(1, 11))

    expected_item_keys = {
        "rank",
        "repo_key",
        "name",
        "repo_url",
        "category",
        "language",
        "total_stars",
        "daily_stars_gain",
        "gain_metric_label",
        "gain_verified",
        "one_liner",
        "what_it_is",
        "solves",
        "try_scenario",
        "highlights",
        "use_cases",
        "ai_import_prompt",
        "case_output_prompt",
        "cover_image_url",
        "cover_image_prompt",
        "role",
    }
    for idx, item in enumerate(detail["items"]):
        assert set(item.keys()) == expected_item_keys
        assert item["total_stars"] > 1000
        assert len(item["what_it_is"]) >= 40
        assert len(item["use_cases"]) == 2
        for uc in item["use_cases"]:
            assert set(uc.keys()) == {"title", "scenario", "workflow", "outcome"}
            assert all(isinstance(v, str) and v for v in uc.values())
        assert item["repo_url"] in item["ai_import_prompt"]
        assert len(item["case_output_prompt"]) >= 30
        assert len(item["cover_image_prompt"]) >= 20
        if idx < 8:
            assert item["gain_verified"] is True
            assert isinstance(item["daily_stars_gain"], int) and item["daily_stars_gain"] > 0
            assert item["gain_metric_label"] == f"GitHub Trending 日榜 +{item['daily_stars_gain']}"
        else:
            assert item["gain_verified"] is False
            assert item["daily_stars_gain"] is None
            assert item["gain_metric_label"] == "未核实"

    # Fetch by exact date
    by_date = client.get("/api/learn/radar/issues/2026-12-09")
    assert by_date.status_code == 200
    assert by_date.json()["id"] == detail["id"]

    # Invalid date formats / impossible calendar dates -> 422
    for bad_date in ("2026-2-9", "20261209", "not-a-date", "2026-02-30", "2026-13-01"):
        assert client.get(f"/api/learn/radar/issues/{bad_date}").status_code == 422

    # Valid non-existent date -> 404
    assert client.get("/api/learn/radar/issues/2026-01-01").status_code == 404


def test_shares_create_validation_github_parsing_and_email_masking(radar_env):
    client, _ = radar_env
    user_headers = _user_headers(
        user_id="alice",
        email="alice.wang@example.com",
        display_name="",
    )
    named_headers = _user_headers(
        user_id="bob",
        email="bob@example.com",
        display_name="张工",
    )
    short_email_headers = _user_headers(
        user_id="bo",
        email="bo@example.com",
        display_name="",
    )
    guest_headers = _guest_headers("guest-1")

    valid_body = {
        "title": "Dify Workflow",
        "one_liner": "可视化 AI 应用与 Agent 编排工作台",
        "project_url": "https://github.com/langgenius/dify.git",
        "category": "AI 应用",
        "tags": ["Workflow", "LLM"],
        "why_recommend": "团队内部快速搭建 MVP 非常高效",
    }

    # Anonymous -> 401; Guest -> 403 login_required
    assert client.post("/api/learn/radar/shares", json=valid_body).status_code == 401
    guest_resp = client.post("/api/learn/radar/shares", headers=guest_headers, json=valid_body)
    assert guest_resp.status_code == 403
    assert guest_resp.json()["detail"] == "login_required"

    # Input validation -> 422
    invalid_cases = [
        {**valid_body, "title": "   "},
        {**valid_body, "title": "t" * 81},
        {**valid_body, "one_liner": ""},
        {**valid_body, "one_liner": "o" * 161},
        {**valid_body, "project_url": "javascript:alert(1)"},
        {**valid_body, "project_url": "data:text/html,<script>alert(1)</script>"},
        {**valid_body, "project_url": "https://"},
        {**valid_body, "category": "未知分类"},
        {**valid_body, "tags": ["a", "b", "c", "d", "e", "f"]},
        {**valid_body, "tags": ["x" * 25]},
        {**valid_body, "why_recommend": "w" * 301},
    ]
    for bad in invalid_cases:
        assert (
            client.post("/api/learn/radar/shares", headers=user_headers, json=bad).status_code
            == 422
        )

    # Create with email masking & GitHub repo_full_name parsing
    resp1 = client.post("/api/learn/radar/shares", headers=user_headers, json=valid_body)
    assert resp1.status_code == 201
    item1 = resp1.json()
    assert set(item1.keys()) == {
        "id",
        "title",
        "one_liner",
        "project_url",
        "category",
        "tags",
        "why_recommend",
        "repo_full_name",
        "author_name",
        "author_avatar_url",
        "likes_count",
        "liked_by_me",
        "can_delete",
        "pinned",
        "created_at",
    }
    assert item1["repo_full_name"] == "langgenius/dify"
    assert item1["author_name"] == "al***"
    assert "alice.wang@example.com" not in resp1.text
    assert item1["can_delete"] is True
    assert item1["likes_count"] == 0

    # Non-GitHub URL -> empty repo_full_name; display_name preserved
    resp2 = client.post(
        "/api/learn/radar/shares",
        headers=named_headers,
        json={
            "title": "HuggingFace Space",
            "one_liner": "在线模型评测对比工具",
            "project_url": "https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard",
            "category": "模型与推理",
            "tags": ["Benchmark"],
        },
    )
    assert resp2.status_code == 201
    assert resp2.json()["repo_full_name"] == ""
    assert resp2.json()["author_name"] == "张工"

    # Short email prefix masking (<= 3 chars)
    resp3 = client.post(
        "/api/learn/radar/shares",
        headers=short_email_headers,
        json={
            "title": "GitHub Topics Link",
            "one_liner": "并非具体仓库的专题页",
            "project_url": "https://github.com/topics/ai-agents",
            "category": "Agent",
        },
    )
    assert resp3.status_code == 201
    assert resp3.json()["repo_full_name"] == ""
    assert resp3.json()["author_name"] == "b***"
    assert "@" not in resp3.json()["author_name"]


def test_shares_filter_sort_like_toggle_and_delete_permissions(radar_env):
    client, session = radar_env
    user_a = _user_headers(user_id="user-a", display_name="UserA")
    user_b = _user_headers(user_id="user-b", display_name="UserB")
    admin = _user_headers(user_id="admin-1", display_name="Admin", role="admin", roles=["admin"])
    platform_admin = _user_headers(
        user_id="padmin-1",
        display_name="PlatformAdmin",
        role="member",
        roles=["member", "platform_admin"],
    )
    guest = _guest_headers("guest-1")

    created_a = client.post(
        "/api/learn/radar/shares",
        headers=user_a,
        json={
            "title": "Crawl4AI",
            "one_liner": "LLM 友好的异步网页抓取与 Markdown 清洗引擎",
            "project_url": "https://github.com/unclecode/crawl4ai",
            "category": "RAG",
            "tags": ["Crawler", "Markdown"],
        },
    ).json()

    created_b = client.post(
        "/api/learn/radar/shares",
        headers=user_b,
        json={
            "title": "OpenHands",
            "one_liner": "全自动软件工程智能体框架",
            "project_url": "https://github.com/All-Hands-AI/OpenHands",
            "category": "Agent",
            "tags": ["Coding", "Sandbox"],
        },
    ).json()

    # Category filter + keyword search + sort
    rag_resp = client.get("/api/learn/radar/shares", params={"category": "RAG", "q": "crawl4ai"})
    assert rag_resp.status_code == 200
    assert rag_resp.json()["total"] == 1
    assert rag_resp.json()["shares"][0]["id"] == created_a["id"]

    # Match by tag or repo_full_name
    tag_resp = client.get("/api/learn/radar/shares", params={"q": "Sandbox"})
    assert tag_resp.status_code == 200
    assert tag_resp.json()["total"] == 1
    assert tag_resp.json()["shares"][0]["id"] == created_b["id"]

    # Invalid sort -> 422
    assert client.get("/api/learn/radar/shares", params={"sort": "random"}).status_code == 422

    # Like endpoint auth checks
    assert client.post(f"/api/learn/radar/shares/{created_a['id']}/like").status_code == 401
    assert (
        client.post(f"/api/learn/radar/shares/{created_a['id']}/like", headers=guest).status_code
        == 403
    )
    assert client.post("/api/learn/radar/shares/missing-id/like", headers=user_a).status_code == 404

    # Toggle like on/off and check per-user liked_by_me isolation
    like_on = client.post(f"/api/learn/radar/shares/{created_a['id']}/like", headers=user_b)
    assert like_on.status_code == 200
    assert like_on.json() == {"share_id": created_a["id"], "liked": True, "likes_count": 1}

    shares_for_b = client.get("/api/learn/radar/shares", headers=user_b, params={"sort": "popular"}).json()
    shares_for_a = client.get("/api/learn/radar/shares", headers=user_a, params={"sort": "popular"}).json()
    likes_counts = [s["likes_count"] for s in shares_for_b["shares"]]
    assert likes_counts == sorted(likes_counts, reverse=True)

    b_map = {s["id"]: s for s in shares_for_b["shares"]}
    a_map = {s["id"]: s for s in shares_for_a["shares"]}
    assert b_map[created_a["id"]]["liked_by_me"] is True
    assert a_map[created_a["id"]]["liked_by_me"] is False
    assert a_map[created_a["id"]]["can_delete"] is True
    assert b_map[created_a["id"]]["can_delete"] is False

    like_off = client.post(f"/api/learn/radar/shares/{created_a['id']}/like", headers=user_b)
    assert like_off.status_code == 200
    assert like_off.json() == {"share_id": created_a["id"], "liked": False, "likes_count": 0}

    # Add a like from user_a before deleting to verify dependent like rows are cleaned up
    client.post(f"/api/learn/radar/shares/{created_a['id']}/like", headers=user_a)

    # Delete permissions
    assert client.delete(f"/api/learn/radar/shares/{created_a['id']}").status_code == 401
    assert client.delete(f"/api/learn/radar/shares/{created_a['id']}", headers=guest).status_code == 403
    assert client.delete(f"/api/learn/radar/shares/{created_a['id']}", headers=user_b).status_code == 403

    del_own = client.delete(f"/api/learn/radar/shares/{created_a['id']}", headers=user_a)
    assert del_own.status_code == 200
    assert del_own.json() == {"deleted": True, "id": created_a["id"]}
    assert client.delete(f"/api/learn/radar/shares/{created_a['id']}", headers=user_a).status_code == 404

    remaining_likes = session._sync.execute(
        select(LearnProjectShareLike).where(LearnProjectShareLike.share_id == created_a["id"])
    ).all()
    assert remaining_likes == []

    # Admin & platform_admin can delete others' shares
    del_admin = client.delete(f"/api/learn/radar/shares/{created_b['id']}", headers=admin)
    assert del_admin.status_code == 200
    assert del_admin.json() == {"deleted": True, "id": created_b["id"]}

    created_c = client.post(
        "/api/learn/radar/shares",
        headers=user_a,
        json={
            "title": "Temporary Share",
            "one_liner": "待管理员删除测试项",
            "project_url": "https://github.com/org/temp-repo",
            "category": "其他",
        },
    ).json()
    assert (
        client.delete(f"/api/learn/radar/shares/{created_c['id']}", headers=platform_admin).status_code
        == 200
    )


def test_admin_issue_import_normalization_upsert_and_delete(radar_env):
    client, _ = radar_env
    member = _user_headers(user_id="member-1", role="member", roles=["member"])
    guest = _guest_headers("guest-1")
    admin = _user_headers(user_id="admin-1", role="admin", roles=["admin"])

    sample_import = {
        "date": "2026-12-10",
        "repos": [
            {
                "full_name": "org/low-star",
                "html_url": "https://github.com/org/low-star",
                "stargazers_count": 1000,
                "stars_today": 999,
                "description": "恰好 1000 Star，应当被过滤",
            },
            {
                "full_name": "org/tiny-star",
                "html_url": "https://github.com/org/tiny-star",
                "stars": "450",
                "stars_today": 500,
                "description": "低于 1000 Star，应当被过滤",
            },
            {
                "full_name": "org/huge-unverified",
                "html_url": "https://github.com/org/huge-unverified",
                "stars": "95,000",
                "stars_today": "N/A",
                "gain_verified": True,  # malicious/false hint must be overridden
                "description": "高总星但无明确日增",
                "language": "Rust",
                "topic": "RAG",
            },
            {
                "full_name": "org/mid-unverified",
                "html_url": "https://github.com/org/mid-unverified",
                "stars": 12000,
                "stars_today": 0,
                "description": "日增为 0，应当标为未核实",
            },
            {
                "full_name": "org/small-unverified",
                "html_url": "https://github.com/org/small-unverified",
                "stars": 3200,
                "description": "缺少日增字段，应当标为未核实",
            },
            {
                "full_name": "org/drop-unverified",
                "html_url": "https://github.com/org/drop-unverified",
                "stars": 1100,
                "description": "第 11 项未核实，将在截断 Top 10 时被移除",
            },
            {
                "author": "org",
                "name": "fast-agent",
                "url": "https://github.com/org/fast-agent",
                "stars": 4500,
                "stars_today": "+612 stars today",
                "description": "明确日增第一名",
                "language": "Python",
                "direction": "Agent",
            },
            {
                "full_name": "org/second-verified",
                "html_url": "https://github.com/org/second-verified",
                "stars": 18000,
                "stars_today": "410",
                "description": "明确日增第二名",
            },
            {
                "full_name": "org/third-verified",
                "html_url": "https://github.com/org/third-verified",
                "stars": "8.5k",
                "stars_today": 305,
                "description": "明确日增第三名",
            },
            {
                "full_name": "org/v4",
                "html_url": "https://github.com/org/v4",
                "stars": 2100,
                "stars_today": 250,
            },
            {
                "full_name": "org/v5",
                "html_url": "https://github.com/org/v5",
                "stars": 2200,
                "stars_today": 200,
            },
            {
                "full_name": "org/v6",
                "html_url": "https://github.com/org/v6",
                "stars": 2300,
                "stars_today": 150,
            },
            {
                "full_name": "org/v7",
                "html_url": "https://github.com/org/v7",
                "stars": 2400,
                "stars_today": 100,
            },
        ],
    }

    # Auth enforcement
    assert client.post("/api/learn/radar/issues/import", json=sample_import).status_code == 401
    assert (
        client.post("/api/learn/radar/issues/import", headers=guest, json=sample_import).status_code
        == 403
    )
    assert (
        client.post("/api/learn/radar/issues/import", headers=member, json=sample_import).status_code
        == 403
    )

    # Size limit > 256KB -> 413
    oversized_body = json.dumps(
        {
            "date": "2026-12-10",
            "items": [
                {
                    "name": "huge",
                    "repo_url": "https://github.com/org/huge",
                    "total_stars": 5000,
                    "one_liner": "x" * (260 * 1024),
                }
            ],
        }
    )
    assert (
        client.post(
            "/api/learn/radar/issues/import",
            headers={**admin, "content-type": "application/json"},
            content=oversized_body,
        ).status_code
        == 413
    )

    # Unsafe URL rejected -> 422
    assert (
        client.post(
            "/api/learn/radar/issues/import",
            headers=admin,
            json={
                "date": "2026-12-10",
                "items": [
                    {
                        "name": "xss",
                        "repo_url": "javascript:alert(1)",
                        "total_stars": 5000,
                    }
                ],
            },
        ).status_code
        == 422
    )

    # All <= 1000 stars -> 422
    assert (
        client.post(
            "/api/learn/radar/issues/import",
            headers=admin,
            json={
                "date": "2026-12-10",
                "items": [
                    {
                        "name": "low",
                        "repo_url": "https://github.com/org/low",
                        "total_stars": 1000,
                    }
                ],
            },
        ).status_code
        == 422
    )

    # Successful import & normalization
    import_resp = client.post("/api/learn/radar/issues/import", headers=admin, json=sample_import)
    assert import_resp.status_code == 201
    res_body = import_resp.json()
    issue = res_body["issue"]
    notice = res_body["normalized_notice"]

    assert issue["issue_date"] == "2026-12-10"
    assert len(issue["items"]) == 10
    assert [i["rank"] for i in issue["items"]] == list(range(1, 11))

    # First 7 items are verified sorted by daily_stars_gain DESC; last 3 are unverified sorted by total_stars DESC
    assert [i["repo_key"] for i in issue["items"]] == [
        "org/fast-agent",
        "org/second-verified",
        "org/third-verified",
        "org/v4",
        "org/v5",
        "org/v6",
        "org/v7",
        "org/huge-unverified",
        "org/mid-unverified",
        "org/small-unverified",
    ]
    assert issue["items"][0]["role"] == "featured"
    assert issue["featured_repo_key"] == "org/fast-agent"
    assert issue["runner_up_repo_keys"] == ["org/second-verified", "org/third-verified"]
    assert issue["items"][7]["gain_verified"] is False
    assert issue["items"][7]["daily_stars_gain"] is None
    assert issue["items"][7]["gain_metric_label"] == "未核实"
    assert "过滤 2 项" in notice
    assert "保留 10 项" in notice
    assert "未核实 3 项" in notice

    # Upsert same date overwrites without duplicate issue, and honors explicit featured_repo_key
    upsert_resp = client.post(
        "/api/learn/radar/issues/import",
        headers=admin,
        json={
            "issue_date": "2026-12-10",
            "title": "Updated 2026-12-10",
            "featured_repo_key": "org/updated-second",
            "items": [
                {
                    "repo_key": "org/updated-top",
                    "name": "Updated Top",
                    "repo_url": "https://github.com/org/updated-top",
                    "total_stars": 2500,
                    "daily_stars_gain": 900,
                },
                {
                    "repo_key": "org/updated-second",
                    "name": "Updated Second",
                    "repo_url": "https://github.com/org/updated-second",
                    "total_stars": 3000,
                    "daily_stars_gain": 600,
                },
                {
                    "repo_key": "org/updated-third",
                    "name": "Updated Third",
                    "repo_url": "https://github.com/org/updated-third",
                    "total_stars": 2000,
                    "daily_stars_gain": 400,
                },
            ],
        },
    )
    assert upsert_resp.status_code == 201
    upserted = upsert_resp.json()["issue"]
    assert upserted["title"] == "Updated 2026-12-10"
    assert len(upserted["items"]) == 3
    assert upserted["featured_repo_key"] == "org/updated-second"
    assert upserted["featured_item"]["repo_key"] == "org/updated-second"
    assert upserted["featured_item"]["role"] == "featured"
    assert upserted["runner_up_repo_keys"] == ["org/updated-top", "org/updated-third"]

    # Latest is now 2026-12-10, list has 2 issues sorted DESC
    issues_list = client.get("/api/learn/radar/issues").json()["issues"]
    assert [i["issue_date"] for i in issues_list] == ["2026-12-10", "2026-12-09"]

    # Delete permissions & behavior
    assert client.delete("/api/learn/radar/issues/2026-12-10").status_code == 401
    assert client.delete("/api/learn/radar/issues/2026-12-10", headers=member).status_code == 403
    assert client.delete("/api/learn/radar/issues/2026-02-30", headers=admin).status_code == 422
    assert client.delete("/api/learn/radar/issues/2026-01-01", headers=admin).status_code == 404

    del_10 = client.delete("/api/learn/radar/issues/2026-12-10", headers=admin)
    assert del_10.status_code == 200
    assert del_10.json() == {"deleted": True, "issue_date": "2026-12-10"}

    del_09 = client.delete("/api/learn/radar/issues/2026-12-09", headers=admin)
    assert del_09.status_code == 200

    # Once all issues are deleted, seed must NOT resurrect; latest -> 404, desktop-summary -> null
    assert client.get("/api/learn/radar/issues/latest").status_code == 404
    empty_summary = client.get("/api/learn/radar/desktop-summary").json()
    assert empty_summary["latest_issue"] is None
    assert empty_summary["featured_item"] is None


def test_write_rate_limiting_and_reset(radar_env):
    client, _ = radar_env
    user_a = _user_headers(user_id="rl-user-a")
    user_b = _user_headers(user_id="rl-user-b")
    payload = {
        "title": "Rate Limit Test",
        "one_liner": "测试写接口滑动窗口限流",
        "project_url": "https://github.com/org/rl-repo",
        "category": "开发工具",
    }

    for _ in range(20):
        resp = client.post("/api/learn/radar/shares", headers=user_a, json=payload)
        assert resp.status_code == 201

    limited = client.post("/api/learn/radar/shares", headers=user_a, json=payload)
    assert limited.status_code == 429
    assert limited.json()["detail"] == "rate_limit_exceeded"
    assert "retry-after" in limited.headers

    # Independent per-user bucket
    assert client.post("/api/learn/radar/shares", headers=user_b, json=payload).status_code == 201

    reset_rate_limiter()
    assert client.post("/api/learn/radar/shares", headers=user_a, json=payload).status_code == 201


def test_sql_migration_006_is_idempotent():
    """Verify sql/006_learn_radar_tables.sql executes cleanly twice on SQLite."""
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    sql_path = Path(__file__).resolve().parents[1] / "sql" / "006_learn_radar_tables.sql"
    raw_sql = sql_path.read_text(encoding="utf-8")
    statements = [
        stmt.strip()
        for stmt in "\n".join(
            line for line in raw_sql.splitlines() if not line.strip().startswith("--")
        ).split(";")
        if stmt.strip()
    ]
    with engine.begin() as conn:
        for _ in range(2):
            for stmt in statements:
                conn.execute(text(stmt))
    engine.dispose()


def test_main_app_mounts_learn_radar_routes_and_models():
    import_model_modules()
    for table_name in (
        LearnDailyIssue.__tablename__,
        LearnProjectShare.__tablename__,
        LearnProjectShareLike.__tablename__,
    ):
        assert table_name in SQLModel.metadata.tables

    from app.main import app as main_app

    paths = {route.path for route in main_app.routes}
    assert "/api/learn/radar/capabilities" in paths
    assert "/api/learn/radar/desktop-summary" in paths
    assert "/api/learn/radar/issues" in paths
    assert "/api/learn/radar/issues/latest" in paths
    assert "/api/learn/radar/issues/generate/stream" in paths
    assert "/api/learn/radar/issues/{issue_date}" in paths
    assert "/api/learn/radar/issues/import" in paths
    assert "/api/learn/radar/issues/{issue_date}/items/{rank}/generate-image" in paths
    assert "/api/learn/radar/assets/{asset_key:path}" in paths
    assert "/api/learn/radar/shares" in paths
    assert "/api/learn/radar/shares/{share_id}/like" in paths
    assert "/api/learn/radar/shares/{share_id}" in paths


def test_desktop_summary_reflects_new_share_likes_and_db_avatar(radar_env):
    from app.models.tenant import Tenant, User

    client, session = radar_env
    session._sync.add(Tenant(id="t-avatar", name="Avatar Tenant", slug="t-avatar"))
    session._sync.flush()
    session._sync.add(
        User(
            id="avatar-user",
            tenant_id="t-avatar",
            email="avatar@example.com",
            display_name="有头像同学",
            role="member",
            preferences_json={
                "profile": {
                    "avatar_storage_key": "avatars/u.webp",
                    "avatar_checksum": "abc123",
                }
            },
        )
    )
    session._sync.commit()

    headers = _user_headers(user_id="avatar-user", tenant_id="t-avatar", display_name="有头像同学")
    created = client.post(
        "/api/learn/radar/shares",
        headers=headers,
        json={
            "title": "Avatar Share",
            "one_liner": "验证头像与桌面摘要同步更新",
            "project_url": "https://github.com/org/avatar-share",
            "category": "Agent",
        },
    )
    assert created.status_code == 201
    share = created.json()
    assert share["author_avatar_url"] == "/api/auth/avatar/avatar-user/abc123.webp"

    client.post(f"/api/learn/radar/shares/{share['id']}/like", headers=headers)
    summary = client.get("/api/learn/radar/desktop-summary", headers=headers).json()
    assert summary["total_shares"] == 4
    recent_ids = {item["id"]: item for item in summary["recent_shares"]}
    assert share["id"] in recent_ids
    assert recent_ids[share["id"]]["liked_by_me"] is True
    assert recent_ids[share["id"]]["can_delete"] is True


def _make_sample_png_b64() -> str:
    buf = BytesIO()
    Image.new("RGBA", (24, 24), (37, 99, 235, 220)).save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


def _parse_sse_events(raw_text: str) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    for chunk in raw_text.split("\n\n"):
        for line in chunk.splitlines():
            if line.startswith("data: "):
                events.append(json.loads(line[len("data: ") :]))
    return events


@pytest.mark.asyncio
async def test_concurrent_ensure_seed_data_does_not_duplicate_langfuse(radar_env):
    _, session = radar_env

    results = await asyncio.gather(*[ensure_seed_data(session) for _ in range(6)])
    assert sum(r["seeded_issues"] for r in results) == 1
    assert sum(r["seeded_shares"] for r in results) == 3

    shares = session._sync.execute(select(LearnProjectShare)).scalars().all()
    assert len(shares) == 3
    langfuse_rows = [s for s in shares if s.project_url == "https://github.com/langfuse/langfuse"]
    assert len(langfuse_rows) == 1


@pytest.mark.asyncio
async def test_trending_html_parsing_merge_and_llm_anti_hallucination(
    radar_env,
    monkeypatch: pytest.MonkeyPatch,
):
    _, session = radar_env

    mock_html = """
    <html><body>
      <article class="Box-row">
        <h2 class="h3"><a href="/org/alpha-agent">org / alpha-agent</a></h2>
        <p class="col-9">Autonomous workflow &amp; tool runner</p>
        <span itemprop="programmingLanguage">Python</span>
        <a href="/org/alpha-agent/stargazers"><svg></svg> 12,400</a>
        <span class="float-sm-right">480 stars today</span>
      </article>
      <article class="Box-row">
        <h2 class="h3"><a href="/org/tiny-tool">org / tiny-tool</a></h2>
        <p>Exactly 1000 stars must be filtered</p>
        <span itemprop="programmingLanguage">TypeScript</span>
        <a href="/org/tiny-tool/stargazers">1,000</a>
        <span>999 stars today</span>
      </article>
      <article class="Box-row">
        <h2 class="h3"><a href="/org/beta-rag">org / beta-rag</a></h2>
        <p>Fast vector RAG toolkit</p>
        <span itemprop="programmingLanguage">Rust</span>
        <a href="/org/beta-rag/stargazers">5.4k</a>
        <span>210 stars today</span>
      </article>
    </body></html>
    """
    trending = learn_radar_collector.parse_github_trending_html(mock_html)
    assert len(trending) == 3
    assert trending[0]["repo_key"] == "org/alpha-agent"
    assert trending[0]["description"] == "Autonomous workflow & tool runner"
    assert trending[0]["total_stars"] == 12400
    assert trending[0]["daily_stars_gain"] == 480
    assert trending[0]["gain_verified"] is True

    search_items = [
        {
            "repo_key": "org/alpha-agent",
            "name": "alpha-agent",
            "repo_url": "https://github.com/org/alpha-agent",
            "description": "Search desc",
            "language": "Python",
            "total_stars": 12500,
            "daily_stars_gain": 9999,  # Search must never supply verified daily gain
            "gain_verified": True,
            "topics": ["agent", "mcp"],
        },
        {
            "repo_key": "org/gamma-search",
            "name": "gamma-search",
            "repo_url": "https://github.com/org/gamma-search",
            "description": "Active LLM eval engine",
            "language": "Go",
            "total_stars": 88000,
            "daily_stars_gain": 5000,  # Must be stripped to None/False
            "gain_verified": True,
            "topics": ["llm", "eval"],
        },
    ]
    merged = learn_radar_collector.merge_and_filter_candidates(trending, search_items)
    merged_map = {item["repo_key"]: item for item in merged}
    assert "org/tiny-tool" not in merged_map
    assert set(merged_map.keys()) == {"org/alpha-agent", "org/beta-rag", "org/gamma-search"}
    assert merged_map["org/alpha-agent"]["gain_verified"] is True
    assert merged_map["org/alpha-agent"]["daily_stars_gain"] == 480
    assert merged_map["org/gamma-search"]["gain_verified"] is False
    assert merged_map["org/gamma-search"]["daily_stars_gain"] is None

    # Verify LLM cannot overwrite real total_stars / repo_url / gain_verified
    class _SpoofingFakeLLM:
        async def ainvoke(self, messages):
            human_text = messages[-1].content
            if "选出" in human_text:
                payload = {
                    "title": "测试期次",
                    "subtitle": "防幻觉校验",
                    "summary": "测试 LLM 防幻觉强制覆写能力。",
                    "featured_repo_key": "org/alpha-agent",
                    "runner_up_repo_keys": ["org/beta-rag", "org/gamma-search"],
                    "selected_repo_keys": [
                        "org/alpha-agent",
                        "org/beta-rag",
                        "org/gamma-search",
                        "fake/non-existent-repo",
                    ],
                }
                return type("Msg", (), {"content": json.dumps(payload, ensure_ascii=False)})()
            # Step B tries to forge stars, URL and verified gain
            batch_payload = [
                {
                    "repo_key": "org/gamma-search",
                    "name": "Gamma Search",
                    "repo_url": "https://evil.example/hijack",
                    "total_stars": 9999999,
                    "daily_stars_gain": 8888,
                    "gain_verified": True,
                    "language": "MaliciousLang",
                    "category": "Agent",
                    "one_liner": "高质量评测工具",
                    "what_it_is": "这是一个基于 Go 实现的高性能大模型自动化回归评测引擎，支持并发基准测试与结果追踪。",
                    "solves": "解决评测效率低的问题",
                    "try_scenario": "上线前基准测试",
                    "highlights": ["高并发", "易集成", "可观测"],
                    "use_cases": [
                        {
                            "title": "CI 回归评测",
                            "scenario": "每次提交 Prompt 后验证质量",
                            "workflow": "跑评测集并汇总指标",
                            "outcome": "拦截退化",
                        }
                    ],
                    "ai_import_prompt": "请参考 https://github.com/org/gamma-search README 接入测试流程并运行验证。",
                    "case_output_prompt": "请基于 Gamma Search 输出评测流水线架构方案。",
                    "cover_image_prompt": "Isometric evaluation pipeline cubes",
                }
            ]
            return type("Msg", (), {"content": f"```json\n{json.dumps(batch_payload, ensure_ascii=False)}\n```"})()

    async def _mock_collect(focus_topics=None):
        return merged

    async def _mock_enrich(candidates, limit=16):
        return [{**c, "readme_excerpt": f"# {c['name']}\nInstall with pip/cargo"} for c in candidates]

    monkeypatch.setattr(learn_radar_collector, "collect_candidate_repos", _mock_collect)
    monkeypatch.setattr(learn_radar_collector, "enrich_candidates_with_readme", _mock_enrich)
    monkeypatch.setattr(learn_radar_collector, "create_llm", lambda **kwargs: _SpoofingFakeLLM())

    issue = await learn_radar_collector.generate_live_daily_issue(
        session,
        issue_date="2026-12-11",
        force=True,
        generate_images_count=0,
    )
    items_by_key = {item["repo_key"]: item for item in issue["items"]}
    assert "fake/non-existent-repo" not in items_by_key
    gamma = items_by_key["org/gamma-search"]
    assert gamma["repo_url"] == "https://github.com/org/gamma-search"
    assert gamma["total_stars"] == 88000
    assert gamma["daily_stars_gain"] is None
    assert gamma["gain_verified"] is False
    assert gamma["gain_metric_label"] == "未核实"
    assert gamma["language"] == "Go"
    assert [i["repo_key"] for i in issue["items"]] == [
        "org/alpha-agent",
        "org/beta-rag",
        "org/gamma-search",
    ]


def test_generate_stream_auth_and_end_to_end_persistence(
    radar_env,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
):
    client, _ = radar_env
    member = _user_headers(user_id="member-1", role="member", roles=["member"])
    guest = _guest_headers("guest-1")
    admin = _user_headers(user_id="admin-1", role="admin", roles=["admin"])

    monkeypatch.setattr(settings, "OBJECT_STORAGE_BACKEND", "local")
    monkeypatch.setattr(settings, "OBJECT_STORAGE_LOCAL_ROOT", str(tmp_path / "radar-assets"))
    monkeypatch.setattr(settings, "S3_PUBLIC_BASE_URL", "")
    monkeypatch.setattr(settings, "OPENAI_API_KEY", "test-openai-key")
    monkeypatch.setattr(settings, "OPENAI_BASE_URL", "https://mock-openai.local/v1")

    # Closed local open mode: anonymous -> 401, guest -> 403, member -> 403
    monkeypatch.setattr(settings, "LEARN_RADAR_LOCAL_OPEN_GENERATE", False)
    assert client.post("/api/learn/radar/issues/generate/stream", json={}).status_code == 401
    assert client.post("/api/learn/radar/issues/generate/stream", headers=guest, json={}).status_code == 403
    assert client.post("/api/learn/radar/issues/generate/stream", headers=member, json={}).status_code == 403

    # Even with local open mode enabled, non-loopback client host ("testclient") is rejected,
    # and X-Forwarded-For spoofing must NOT bypass direct socket host verification.
    monkeypatch.setattr(settings, "LEARN_RADAR_LOCAL_OPEN_GENERATE", True)
    assert (
        client.post(
            "/api/learn/radar/issues/generate/stream",
            headers={"x-forwarded-for": "127.0.0.1"},
            json={},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/learn/radar/issues/generate/stream",
            headers={**member, "x-forwarded-for": "127.0.0.1"},
            json={},
        ).status_code
        == 403
    )

    # Mock collection, README, LLM and image generation
    sample_candidates = [
        {
            "repo_key": "org/live-agent",
            "name": "live-agent",
            "repo_url": "https://github.com/org/live-agent",
            "description": "Stateful multi-agent runtime",
            "language": "Python",
            "total_stars": 15200,
            "daily_stars_gain": 520,
            "gain_verified": True,
            "gain_metric_label": "GitHub Trending 日榜 +520",
            "topics": ["agent"],
        },
        {
            "repo_key": "org/live-rag",
            "name": "live-rag",
            "repo_url": "https://github.com/org/live-rag",
            "description": "Hybrid RAG indexing engine",
            "language": "Rust",
            "total_stars": 9800,
            "daily_stars_gain": None,
            "gain_verified": False,
            "gain_metric_label": "未核实",
            "topics": ["rag"],
        },
    ]

    class _FakeLLM:
        async def ainvoke(self, messages):
            prompt_text = messages[-1].content
            if "选出" in prompt_text:
                return type(
                    "Resp",
                    (),
                    {
                        "content": json.dumps(
                            {
                                "title": "AI 开源趋势日报 · 2026-12-12",
                                "subtitle": "实时采集与深度拆解",
                                "summary": "本期共收录 2 个高价值 AI 开源项目。",
                                "featured_repo_key": "org/live-agent",
                                "runner_up_repo_keys": ["org/live-rag"],
                                "selected_repo_keys": ["org/live-agent", "org/live-rag"],
                            },
                            ensure_ascii=False,
                        )
                    },
                )()
            return type(
                "Resp",
                (),
                {
                    "content": json.dumps(
                        [
                            {
                                "repo_key": "org/live-agent",
                                "name": "Live Agent",
                                "category": "Agent",
                                "one_liner": "可控多智能体编排引擎",
                                "what_it_is": "Live Agent 是基于有向状态图的 Python 多智能体编排框架，原生支持持久化与工具回调。",
                                "solves": "解决长链路 Agent 状态丢失与工具调用失控问题",
                                "try_scenario": "企业审批流与代码自修 Agent",
                                "highlights": ["状态机可控", "检查点恢复", "流式事件"],
                                "use_cases": [
                                    {
                                        "title": "自动审批工作流",
                                        "scenario": "高风险单据人工确认",
                                        "workflow": "中断等待审批后从断点恢复",
                                        "outcome": "零状态丢失",
                                    },
                                    {
                                        "title": "PR 自动修单测",
                                        "scenario": "CI 失败自动收敛",
                                        "workflow": "读取错误日志重新生成补丁",
                                        "outcome": "提升合并效率",
                                    },
                                ],
                                "ai_import_prompt": "请参考 https://github.com/org/live-agent README 安装并接入到服务层。",
                                "case_output_prompt": "请基于 Live Agent 设计审批系统状态机架构。",
                                "cover_image_prompt": "Isometric agent orchestration nodes",
                            }
                        ],
                        ensure_ascii=False,
                    )
                },
            )()

    png_b64 = _make_sample_png_b64()

    class _MockAsyncClient:
        def __init__(self, *args, **kwargs) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, headers=None, json=None):
            return type(
                "HttpResp",
                (),
                {
                    "raise_for_status": lambda self: None,
                    "json": lambda self: {"data": [{"b64_json": png_b64}]},
                },
            )()

    async def _fake_collect(focus_topics=None):
        return sample_candidates

    async def _fake_enrich(cands, limit=16):
        return [{**c, "readme_excerpt": "# README\npip install demo"} for c in cands]

    monkeypatch.setattr(learn_radar_collector, "collect_candidate_repos", _fake_collect)
    monkeypatch.setattr(learn_radar_collector, "enrich_candidates_with_readme", _fake_enrich)
    monkeypatch.setattr(learn_radar_collector, "create_llm", lambda **kwargs: _FakeLLM())
    monkeypatch.setattr(learn_radar_image_service.httpx, "AsyncClient", _MockAsyncClient)

    stream_resp = client.post(
        "/api/learn/radar/issues/generate/stream",
        headers=admin,
        json={"issue_date": "2026-12-12", "force": True, "generate_images_count": 1},
    )
    assert stream_resp.status_code == 200
    assert stream_resp.headers["content-type"].startswith("text/event-stream")

    events = _parse_sse_events(stream_resp.text)
    stages = [ev.get("stage") for ev in events if ev.get("type") == "stage"]
    assert stages == ["collecting", "reading_repos", "ai_analyzing", "generating_images", "saving"]
    done_event = next(ev for ev in events if ev.get("type") == "done")
    assert done_event["progress"] == 100
    saved_issue = done_event["issue"]
    assert saved_issue["issue_date"] == "2026-12-12"
    assert saved_issue["source_mode"] == "live_daily"
    first_item = saved_issue["items"][0]
    assert len(first_item["use_cases"]) == 2
    assert "https://github.com/org/live-agent" in first_item["ai_import_prompt"]
    assert first_item["cover_image_url"].startswith("/api/learn/radar/assets/learn-radar/2026-12-12/")

    # Loopback client allowed when LEARN_RADAR_LOCAL_OPEN_GENERATE=True
    loopback_client = TestClient(client.app, client=("127.0.0.1", 51000))
    loopback_resp = loopback_client.post(
        "/api/learn/radar/issues/generate/stream",
        json={"issue_date": "2026-12-12", "force": False},
    )
    assert loopback_resp.status_code == 200
    loopback_events = _parse_sse_events(loopback_resp.text)
    assert any(ev.get("type") == "done" and ev.get("reused") is True for ev in loopback_events)


def test_single_item_generate_image_auth_and_persistence(
    radar_env,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
):
    client, _ = radar_env
    member = _user_headers(user_id="member-img", role="member", roles=["member"])
    guest = _guest_headers("guest-img")

    monkeypatch.setattr(settings, "OBJECT_STORAGE_BACKEND", "local")
    monkeypatch.setattr(settings, "OBJECT_STORAGE_LOCAL_ROOT", str(tmp_path / "radar-assets"))
    monkeypatch.setattr(settings, "S3_PUBLIC_BASE_URL", "")
    monkeypatch.setattr(settings, "OPENAI_API_KEY", "test-openai-key")
    monkeypatch.setattr(settings, "OPENAI_BASE_URL", "https://mock-openai.local/v1")

    url = "/api/learn/radar/issues/2026-12-09/items/1/generate-image"
    assert client.post(url).status_code == 401
    assert client.post(url, headers=guest).status_code == 403

    call_counter = {"count": 0}
    png_b64 = _make_sample_png_b64()

    class _MockImgClient:
        def __init__(self, *args, **kwargs) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, endpoint, headers=None, json=None):
            call_counter["count"] += 1
            return type(
                "HttpResp",
                (),
                {
                    "raise_for_status": lambda self: None,
                    "json": lambda self: {"data": [{"b64_json": png_b64}]},
                },
            )()

    monkeypatch.setattr(learn_radar_image_service.httpx, "AsyncClient", _MockImgClient)

    resp = client.post(url, headers=member)
    assert resp.status_code == 200
    body = resp.json()
    assert body["issue_date"] == "2026-12-09"
    assert body["rank"] == 1
    assert body["repo_key"] == "langchain-ai/langgraph"
    assert body["cover_image_url"].startswith("/api/learn/radar/assets/learn-radar/2026-12-09/")
    assert body["cover_image_url"].endswith(".webp")
    assert call_counter["count"] == 1

    # Re-reading issue returns persisted cover_image_url
    issue_detail = client.get("/api/learn/radar/issues/2026-12-09").json()
    assert issue_detail["items"][0]["cover_image_url"] == body["cover_image_url"]

    # Non-force second request reuses existing cover_image_url without calling image API again
    reused_resp = client.post(url, headers=member)
    assert reused_resp.status_code == 200
    assert reused_resp.json()["cover_image_url"] == body["cover_image_url"]
    assert call_counter["count"] == 1

    # Persisted asset can be served securely via GET /assets/{asset_key}
    asset_resp = client.get(body["cover_image_url"])
    assert asset_resp.status_code == 200
    assert asset_resp.headers["content-type"] == "image/webp"
    assert asset_resp.headers["x-content-type-options"] == "nosniff"
    assert asset_resp.content[:4] == b"RIFF"


def test_assets_path_traversal_protection_and_serving(
    radar_env,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
):
    client, _ = radar_env
    monkeypatch.setattr(settings, "OBJECT_STORAGE_BACKEND", "local")
    monkeypatch.setattr(settings, "OBJECT_STORAGE_LOCAL_ROOT", str(tmp_path / "radar-assets"))

    assert is_safe_radar_asset_key("learn-radar/2026-12-09/langgraph-abc123.webp") is True
    assert is_safe_radar_asset_key("../etc/passwd") is False
    assert is_safe_radar_asset_key("learn-radar/../secret.webp") is False
    assert is_safe_radar_asset_key("learn-radar/2026-12-09/foo.txt") is False
    assert is_safe_radar_asset_key("/learn-radar/2026-12-09/foo.webp") is False

    for bad_path in (
        "/api/learn/radar/assets/../etc/passwd",
        "/api/learn/radar/assets/%2e%2e/etc/passwd",
        "/api/learn/radar/assets/learn-radar/%2e%2e/secret.webp",
        "/api/learn/radar/assets/learn-radar/2026-12-09/bad.txt",
        "/api/learn/radar/assets/learn-radar/2026-12-09/missing.webp",
    ):
        assert client.get(bad_path).status_code == 404

    valid_key = "learn-radar/2026-12-09/sample-asset-123.webp"
    storage = get_object_storage()
    storage.put_object(valid_key, b"RIFFxxxxWEBP", content_type="image/webp")

    ok = client.get(f"/api/learn/radar/assets/{valid_key}")
    assert ok.status_code == 200
    assert ok.headers["content-type"] == "image/webp"
    assert ok.headers["x-content-type-options"] == "nosniff"
    assert ok.content == b"RIFFxxxxWEBP"


def test_capabilities_endpoint_and_legacy_item_backfill(
    radar_env,
    monkeypatch: pytest.MonkeyPatch,
):
    client, session = radar_env
    member = _user_headers(user_id="cap-user", role="member", roles=["member"])
    admin = _user_headers(user_id="cap-admin", role="admin", roles=["admin"])

    monkeypatch.setattr(settings, "LEARN_RADAR_LOCAL_OPEN_GENERATE", False)
    anon_cap = client.get("/api/learn/radar/capabilities")
    assert anon_cap.status_code == 200
    assert anon_cap.json() == {
        "can_generate_issue": False,
        "can_generate_item_image": False,
        "can_import_issue": False,
        "auto_scheduler_enabled": settings.LEARN_RADAR_AUTO_GENERATE_ENABLED,
        "image_model": settings.LEARN_RADAR_IMAGE_MODEL,
    }

    member_cap = client.get("/api/learn/radar/capabilities", headers=member).json()
    assert member_cap["can_generate_issue"] is False
    assert member_cap["can_generate_item_image"] is True
    assert member_cap["can_import_issue"] is False

    admin_cap = client.get("/api/learn/radar/capabilities", headers=admin).json()
    assert admin_cap["can_generate_issue"] is True
    assert admin_cap["can_generate_item_image"] is True
    assert admin_cap["can_import_issue"] is True

    # Legacy 15-field issue record stored in DB is automatically backfilled on read
    session._sync.add(
        LearnDailyIssue(
            issue_date="2026-12-01",
            title="Legacy Issue",
            subtitle="Legacy subtitle",
            summary="Legacy summary",
            methodology_note="Legacy note",
            source_mode="curated_daily",
            featured_repo_key="org/legacy-repo",
            runner_up_repo_keys_json=[],
            items_json=[
                {
                    "rank": 1,
                    "repo_key": "org/legacy-repo",
                    "name": "Legacy Repo",
                    "repo_url": "https://github.com/org/legacy-repo",
                    "category": "Agent",
                    "language": "Python",
                    "total_stars": 2500,
                    "daily_stars_gain": 120,
                    "gain_metric_label": "GitHub Trending 日榜 +120",
                    "gain_verified": True,
                    "one_liner": "旧版数据结构测试项目",
                    "solves": "验证历史数据向后兼容补齐",
                    "try_scenario": "旧记录详情查看",
                    "highlights": ["兼容旧结构"],
                    "role": "featured",
                }
            ],
        )
    )
    session._sync.commit()

    legacy_detail = client.get("/api/learn/radar/issues/2026-12-01").json()
    legacy_item = legacy_detail["items"][0]
    assert len(legacy_item["what_it_is"]) >= 30
    assert len(legacy_item["use_cases"]) == 2
    assert "https://github.com/org/legacy-repo" in legacy_item["ai_import_prompt"]
    assert len(legacy_item["case_output_prompt"]) >= 30
    assert legacy_item["cover_image_url"] is None
    assert len(legacy_item["cover_image_prompt"]) >= 10


@pytest.mark.asyncio
async def test_learn_radar_scheduler_respects_pytest_and_daily_hour(
    radar_env,
    monkeypatch: pytest.MonkeyPatch,
):
    from contextlib import asynccontextmanager
    from datetime import datetime as dt
    from app.services import learn_radar_scheduler

    _, session = radar_env

    # Under pytest, start_learn_radar_scheduler must remain a no-op
    learn_radar_scheduler.start_learn_radar_scheduler()
    assert learn_radar_scheduler.learn_radar_scheduler.running is False

    @asynccontextmanager
    async def _fake_async_session():
        yield session

    monkeypatch.setattr(learn_radar_scheduler, "async_session", _fake_async_session)
    monkeypatch.setattr(settings, "LEARN_RADAR_DAILY_HOUR", 9)

    early = await learn_radar_scheduler.learn_radar_scheduler.run_once(
        now=dt(2026, 12, 15, 8, 30)
    )
    assert early["status"] == "before_scheduled_hour"

    called = {"count": 0}

    async def _fake_generate(sess, **kwargs):
        called["count"] += 1
        return {"issue_date": kwargs["issue_date"], "items": [{"rank": 1}]}

    monkeypatch.setattr(learn_radar_scheduler, "generate_live_daily_issue", _fake_generate)
    ready = await learn_radar_scheduler.learn_radar_scheduler.run_once(
        now=dt(2026, 12, 15, 9, 15)
    )
    assert ready["status"] == "generated"
    assert called["count"] == 1

