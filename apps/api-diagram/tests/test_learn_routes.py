"""Comprehensive unit and route tests for AI Learning Path Phase 1 API."""

from __future__ import annotations

import json
import sys
from copy import deepcopy
from types import ModuleType, SimpleNamespace
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel


def _sample_curriculum_paths() -> list[dict[str, Any]]:
    return [
        {
            "id": "ai-core",
            "title": "AI 工程化核心路径",
            "subtitle": "从上下文工程到 Agent 编排",
            "summary": "系统掌握现代 AI 工程交付链路",
            "track": "core",
            "level": "进阶",
            "estimated_hours": 4,
            "tags": ["RAG", "Agent"],
            "accent_color": "#0071e3",
            "nodes": [
                {
                    "id": "node-1",
                    "title": "Prompt 与结构化输出",
                    "subtitle": "JSON Schema 与确定性输出契约",
                    "stage": "L1 · 基础",
                    "stage_order": 1,
                    "difficulty": "beginner",
                    "estimated_minutes": 45,
                    "tags": ["Prompt", "Schema"],
                    "prerequisites": [],
                    "summary": "学习如何约束大模型输出稳定 JSON。",
                    "content_markdown": "### 核心概念\n使用 Schema 约束模型输出。",
                    "code_examples": [{"title": "示例", "language": "python", "code": "print('ok')"}],
                    "hands_on_task": {"title": "编写校验器", "goal": "实现严格 JSON 校验"},
                    "resources": [{"title": "Docs", "url": "https://example.com/docs", "type": "guide"}],
                    "builtin_quiz": [
                        {
                            "question": "结构化输出最重要的保障机制是什么？",
                            "options": ["提高温度", "Schema 校验与重试", "延长 prompt", "忽略异常"],
                            "correct_index": 1,
                            "explanation": "生产环境需要程序化 Schema 校验与降级重试。",
                        },
                        {
                            "question": "适合结构化提取的 temperature 通常是？",
                            "options": ["1.8", "1.2", "0.0 - 0.2", "2.0"],
                            "correct_index": 2,
                            "explanation": "低温度提升输出稳定性。",
                        },
                        {
                            "question": "解析 LLM JSON 失败时应当如何处理？",
                            "options": ["直接崩溃", "返回原始异常栈", "触发校验失败降级或修复重试", "写入数据库"],
                            "correct_index": 2,
                            "explanation": "需要安全降级避免前端崩溃。",
                        },
                    ],
                },
                {
                    "id": "node-2",
                    "title": "RAG 权限过滤",
                    "subtitle": "租户隔离与 ACL 二次校验",
                    "stage": "L2 · 检索",
                    "stage_order": 2,
                    "difficulty": "intermediate",
                    "estimated_minutes": 60,
                    "tags": ["RAG", "Security"],
                    "prerequisites": ["node-1"],
                    "summary": "掌握检索前租户过滤与检索后 ACL 复核。",
                    "content_markdown": "### 权限检索\n先元数据过滤，再 ACL 复核。",
                    "code_examples": [],
                    "hands_on_task": {"title": "实现 ACL", "goal": "阻止跨租户读取"},
                    "resources": [],
                    "builtin_quiz": [
                        {
                            "question": "向量检索时为何要做二次 ACL 校验？",
                            "options": ["加快速度", "防止向量过滤遗漏导致越权泄露", "减少存储", "省 token"],
                            "correct_index": 1,
                            "explanation": "纵深防御能确保权限不被向量索引漂移绕过。",
                        }
                    ],
                },
                {
                    "id": "node-3",
                    "title": "异步流式后端",
                    "subtitle": "SSE 增量输出与背压控制",
                    "stage": "L1 · 基础",
                    "stage_order": 1,
                    "difficulty": "beginner",
                    "estimated_minutes": 30,
                    "tags": ["SSE", "FastAPI"],
                    "prerequisites": [],
                    "summary": "构建可取消的 SSE 网关。",
                    "content_markdown": "### SSE\n使用 StreamingResponse。",
                    "code_examples": [],
                    "hands_on_task": None,
                    "resources": [],
                    "builtin_quiz": [
                        {
                            "question": "SSE 响应头中 X-Accel-Buffering: no 的作用是？",
                            "options": ["开启缓存", "禁用代理缓冲实现实时流式推送", "压缩 JSON", "加密传输"],
                            "correct_index": 1,
                            "explanation": "防止 Nginx 等反向代理缓冲 SSE 分块。",
                        }
                    ],
                },
                {
                    "id": "node-4",
                    "title": "Agent 安全护栏",
                    "subtitle": "防止提示词注入与 SSRF",
                    "stage": "L3 · 生产",
                    "stage_order": 3,
                    "difficulty": "advanced",
                    "estimated_minutes": 50,
                    "tags": ["Guardrails"],
                    "prerequisites": ["node-1", "node-2"],
                    "summary": "在工具边界和输入输出上设置确定性安全检查。",
                    "content_markdown": "### 安全护栏\n绝不信任外部输入。",
                    "code_examples": [],
                    "hands_on_task": None,
                    "resources": [],
                    "builtin_quiz": [
                        {
                            "question": "校验用户提交链接时，最安全的 scheme 白名单是？",
                            "options": ["javascript 和 data", "仅 http 和 https", "file 和 ftp", "任意协议"],
                            "correct_index": 1,
                            "explanation": "限制为 http/https 可防御 XSS 和本地文件读取。",
                        }
                    ],
                },
            ],
        },
        {
            "id": "react-ai",
            "title": "React AI 全栈",
            "subtitle": "流式渲染与工作台交互",
            "summary": "构建高响应度 AI 应用前端",
            "track": "frontend",
            "level": "实战",
            "estimated_hours": 2,
            "tags": ["React", "TypeScript"],
            "accent_color": "#10b981",
            "nodes": [
                {
                    "id": "react-1",
                    "title": "流式增量 Markdown 渲染",
                    "subtitle": "避免重排闪烁",
                    "stage": "L1 · 渲染",
                    "stage_order": 1,
                    "difficulty": "beginner",
                    "estimated_minutes": 40,
                    "tags": ["React"],
                    "prerequisites": [],
                    "summary": "设计稳定的流式内容消费钩子。",
                    "content_markdown": "### 流式状态机",
                    "code_examples": [],
                    "hands_on_task": None,
                    "resources": [],
                    "builtin_quiz": [
                        {
                            "question": "前端取消正在进行中的流式请求应使用？",
                            "options": ["setTimeout", "AbortController", "localStorage", "window.reload"],
                            "correct_index": 1,
                            "explanation": "AbortController 可以安全中止 fetch 流。",
                        }
                    ],
                }
            ],
        },
    ]


def _ensure_curriculum_importable() -> bool:
    """Use real learn_curriculum when ready, or an in-memory stub if sibling task is still writing it."""
    try:
        from app.services.learn_curriculum import (  # noqa: F401
            get_curriculum_node,
            get_curriculum_path,
            list_curriculum_paths,
        )

        return True
    except (ImportError, ModuleNotFoundError):
        stub = ModuleType("app.services.learn_curriculum")
        paths = _sample_curriculum_paths()

        def _list_paths():
            return deepcopy(paths)

        def _get_path(path_id: str):
            for path in paths:
                if path["id"] == path_id:
                    return deepcopy(path)
            return None

        def _get_node(path_id: str, node_id: str):
            path = _get_path(path_id)
            if not path:
                return None
            for node in path["nodes"]:
                if node["id"] == node_id:
                    return deepcopy(node)
            return None

        stub.list_curriculum_paths = _list_paths  # type: ignore[attr-defined]
        stub.get_curriculum_path = _get_path  # type: ignore[attr-defined]
        stub.get_curriculum_node = _get_node  # type: ignore[attr-defined]
        sys.modules["app.services.learn_curriculum"] = stub
        return False


_HAS_REAL_CURRICULUM = _ensure_curriculum_importable()

from app.api import routes_learn  # noqa: E402
from app.core.db import import_model_modules  # noqa: E402
from app.models.learn import LearnNodeProgress, LearnQuizAttempt  # noqa: E402
from app.services import learn_service  # noqa: E402
from app.services.auth_service import issue_auth_session  # noqa: E402
from app.services.guest_session_service import issue_guest_session_token  # noqa: E402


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


def _patch_sample_curriculum(monkeypatch: pytest.MonkeyPatch) -> None:
    sample_paths = _sample_curriculum_paths()

    def fake_list_paths():
        return deepcopy(sample_paths)

    def fake_get_path(path_id: str):
        for path in sample_paths:
            if path["id"] == path_id:
                return deepcopy(path)
        return None

    def fake_get_node(path_id: str, node_id: str):
        path = fake_get_path(path_id)
        if not path:
            return None
        for node in path["nodes"]:
            if node["id"] == node_id:
                return deepcopy(node)
        return None

    monkeypatch.setattr(learn_service, "list_curriculum_paths", fake_list_paths)
    monkeypatch.setattr(learn_service, "get_curriculum_path", fake_get_path)
    monkeypatch.setattr(learn_service, "get_curriculum_node", fake_get_node)


@pytest.fixture()
def learn_env(monkeypatch: pytest.MonkeyPatch):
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
    app.include_router(routes_learn.router, prefix="/api")

    async def override_get_session():
        yield async_adapter

    app.dependency_overrides[routes_learn.get_session] = override_get_session
    _patch_sample_curriculum(monkeypatch)

    client = TestClient(app)
    try:
        yield client, async_adapter
    finally:
        sync_session.close()
        engine.dispose()


def _user_headers(
    user_id: str = "user-1",
    tenant_id: str = "tenant-1",
    scopes: list[str] | None = None,
    extra_headers: dict[str, str] | None = None,
) -> dict[str, str]:
    token = issue_auth_session(
        {
            "id": user_id,
            "tenant_id": tenant_id,
            "email": f"{user_id}@example.com",
            "display_name": user_id,
            "role": "member",
            "roles": ["member"],
            "scopes": scopes if scopes is not None else ["knowledge:read"],
        }
    )["access_token"]
    headers = {"authorization": f"Bearer {token}"}
    if extra_headers:
        headers.update(extra_headers)
    return headers


def _guest_headers(guest_id: str = "guest-1") -> dict[str, str]:
    token = issue_guest_session_token(guest_id)["access_token"]
    return {"authorization": f"Bearer {token}"}


def _parse_sse_events(raw_text: str) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    for line in raw_text.splitlines():
        if line.startswith("data: "):
            events.append(json.loads(line[len("data: ") :]))
    return events


def test_learn_endpoints_require_authentication(learn_env):
    client, _ = learn_env
    spoofed = {"x-tenant-id": "tenant-1", "x-user-id": "user-1"}
    invalid_token = {"authorization": "Bearer invalid.jwt.token"}
    guest = _guest_headers("guest-1")

    for public_headers in ({}, spoofed, invalid_token, guest):
        paths_resp = client.get("/api/learn/paths", headers=public_headers)
        assert paths_resp.status_code == 200
        assert all(p["completed_nodes"] == 0 for p in paths_resp.json()["paths"])

        path_resp = client.get("/api/learn/paths/ai-core", headers=public_headers)
        assert path_resp.status_code == 200
        assert path_resp.json()["path"]["completed_nodes"] == 0
        assert "builtin_quiz" not in path_resp.text

        node_resp = client.get("/api/learn/paths/ai-core/nodes/node-1", headers=public_headers)
        assert node_resp.status_code == 200
        assert node_resp.json()["progress"]["status"] == "not_started"
        assert "builtin_quiz" not in node_resp.text
        assert "correct_index" not in node_resp.text

        summary_resp = client.get("/api/learn/progress/summary", headers=public_headers)
        assert summary_resp.status_code == 200
        assert summary_resp.json()["completed_nodes"] == 0
        assert summary_resp.json()["average_quiz_score"] is None

    for unauth_headers in ({}, spoofed, invalid_token, guest):
        assert (
            client.post(
                "/api/learn/paths/ai-core/nodes/node-1/progress",
                headers=unauth_headers,
                json={"status": "completed"},
            ).status_code
            == 401
        )
        assert (
            client.post(
                "/api/learn/progress/sync",
                headers=unauth_headers,
                json={"items": []},
            ).status_code
            == 401
        )
        assert (
            client.post(
                "/api/learn/paths/ai-core/nodes/node-1/tutor/stream",
                headers=unauth_headers,
                json={"question": "hi"},
            ).status_code
            == 401
        )
        assert (
            client.delete(
                "/api/learn/paths/ai-core/nodes/node-1/tutor/history",
                headers=unauth_headers,
            ).status_code
            == 401
        )
        assert (
            client.post(
                "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
                headers=unauth_headers,
                json={"attempt_id": "550e8400-e29b-41d4-a716-446655440000", "answers": [0]},
            ).status_code
            == 401
        )
        assert (
            client.post(
                "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
                headers=unauth_headers,
                json={"attempt_id": "x", "answers": [0]},
            ).status_code
            == 401
        )


def test_paths_graph_and_node_detail_omit_builtin_quiz(learn_env):
    client, _ = learn_env
    headers = _user_headers(
        user_id="user-1",
        tenant_id="tenant-1",
        extra_headers={"x-tenant-id": "attacker-tenant", "x-user-id": "attacker-user"},
    )

    paths_resp = client.get("/api/learn/paths", headers=headers)
    assert paths_resp.status_code == 200
    paths = paths_resp.json()["paths"]
    assert len(paths) == 2
    assert paths[0]["id"] == "ai-core"
    assert paths[0]["total_nodes"] == 4
    assert paths[0]["completed_nodes"] == 0
    assert paths[0]["completion_rate"] == 0.0

    graph_resp = client.get("/api/learn/paths/ai-core", headers=headers)
    assert graph_resp.status_code == 200
    graph = graph_resp.json()
    assert [edge["id"] for edge in graph["edges"]] == [
        "node-1->node-2",
        "node-1->node-4",
        "node-2->node-4",
    ]
    assert graph["recommended_node_ids"] == ["node-1", "node-3"]
    assert "builtin_quiz" not in graph_resp.text

    node_resp = client.get("/api/learn/paths/ai-core/nodes/node-1", headers=headers)
    assert node_resp.status_code == 200
    node_body = node_resp.json()
    assert node_body["node"]["id"] == "node-1"
    assert node_body["progress"]["status"] == "not_started"
    assert node_body["tutor_messages"] == []
    assert node_body["recent_attempts"] == []
    assert "builtin_quiz" not in node_body["node"]
    assert "correct_index" not in node_resp.text

    assert client.get("/api/learn/paths/missing-path", headers=headers).status_code == 404
    assert client.get("/api/learn/paths/ai-core/nodes/missing-node", headers=headers).status_code == 404


def test_progress_update_validation_recommendations_and_isolation(learn_env):
    client, async_session = learn_env
    user_a = _user_headers(user_id="user-a", tenant_id="tenant-1")
    user_b = _user_headers(user_id="user-b", tenant_id="tenant-1")
    other_tenant = _user_headers(user_id="user-a", tenant_id="tenant-2")
    guest = _guest_headers("guest-1")

    # Reject invalid status / URL / oversized notes with 422.
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={"status": "hacked"},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={"submission_url": "javascript:alert(1)"},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={"submission_url": "https://"},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={"submission_url": "https://example.com/" + "a" * 500},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={"notes": "n" * 10001},
    ).status_code == 422

    # Valid update completes node-1 and unlocks node-2 for user_a only.
    update_resp = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={
            "status": "completed",
            "notes": "已完成结构化输出实验",
            "submission_url": "https://github.com/org/repo/pull/1",
        },
    )
    assert update_resp.status_code == 200
    body = update_resp.json()
    assert body["progress"]["status"] == "completed"
    assert body["progress"]["completed_at"] is not None
    assert body["progress"]["submission_url"] == "https://github.com/org/repo/pull/1"
    assert body["path_summary"]["completed_nodes"] == 1
    assert body["path_summary"]["completion_rate"] == 0.25

    # Upsert again to revert status and clear URL.
    revert_resp = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={"status": "in_progress", "submission_url": "   "},
    )
    assert revert_resp.status_code == 200
    assert revert_resp.json()["progress"]["completed_at"] is None
    assert revert_resp.json()["progress"]["submission_url"] == ""

    # Complete node-1 again and check recommendations & cross-account isolation.
    client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={"status": "completed"},
    )
    graph_a = client.get("/api/learn/paths/ai-core", headers=user_a).json()
    assert graph_a["recommended_node_ids"] == ["node-3", "node-2"]

    for isolated_headers in (user_b, other_tenant, guest):
        graph_other = client.get("/api/learn/paths/ai-core", headers=isolated_headers).json()
        assert graph_other["path"]["completed_nodes"] == 0
        assert graph_other["recommended_node_ids"] == ["node-1", "node-3"]

    # Guest cannot persist progress or call tutor endpoints (401, zero guest rows in DB).
    guest_resp = client.post(
        "/api/learn/paths/react-ai/nodes/react-1/progress",
        headers=guest,
        json={"status": "completed", "notes": "guest note"},
    )
    assert guest_resp.status_code == 401
    assert (
        client.post(
            "/api/learn/paths/react-ai/nodes/react-1/tutor/stream",
            headers=guest,
            json={"question": "guest tutor"},
        ).status_code
        == 401
    )
    guest_rows = async_session._sync.scalar(
        select(func.count()).select_from(LearnNodeProgress).where(LearnNodeProgress.owner_id.like("guest:%"))
    )
    assert guest_rows == 0


def test_anonymous_and_guest_stateless_quiz_zero_db_and_no_llm(
    learn_env,
    monkeypatch: pytest.MonkeyPatch,
):
    client, async_session = learn_env

    def forbid_create_llm(**_kwargs):
        raise AssertionError("LLM must not be invoked for unauthenticated/guest quiz generation")

    monkeypatch.setattr(learn_service, "create_llm", forbid_create_llm)

    for caller_headers in ({}, _guest_headers("guest-quiz")):
        gen_resp = client.post(
            "/api/learn/paths/ai-core/nodes/node-1/quiz/generate",
            headers=caller_headers,
            json={"count": 3, "prefer_ai": True},
        )
        assert gen_resp.status_code == 200
        gen_body = gen_resp.json()
        assert gen_body["attempt_id"] == "local-builtin:3"
        assert gen_body["source"] == "builtin"
        assert len(gen_body["questions"]) == 3
        assert "correct_index" not in gen_resp.text
        assert "explanation" not in gen_resp.text

        # Submit with 2 correct answers ([1, 2]) and 1 wrong answer ([0]) -> 67, passed=True.
        submit_resp = client.post(
            "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
            headers=caller_headers,
            json={"attempt_id": gen_body["attempt_id"], "answers": [1, 2, 0]},
        )
        assert submit_resp.status_code == 200
        sub_body = submit_resp.json()
        assert sub_body["attempt_id"] == "local-builtin:3"
        assert sub_body["score"] == 67
        assert sub_body["passed"] is True
        assert sub_body["correct_count"] == 2
        assert sub_body["total_count"] == 3
        assert [item["is_correct"] for item in sub_body["results"]] == [True, True, False]
        assert all(item["explanation"] for item in sub_body["results"])
        assert sub_body["progress"]["status"] == "in_progress"
        assert sub_body["progress"]["best_quiz_score"] == 67
        assert sub_body["progress"]["quiz_attempts_count"] == 1

    # Validation & auth boundaries for anonymous quiz submit.
    assert (
        client.post(
            "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
            json={"attempt_id": "local-builtin:abc", "answers": [1, 2, 2]},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
            json={"attempt_id": "local-builtin:0", "answers": []},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
            json={"attempt_id": "local-builtin:3", "answers": [1, 2]},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
            json={"attempt_id": "550e8400-e29b-41d4-a716-446655440000", "answers": [1, 2, 2]},
        ).status_code
        == 401
    )

    attempt_count = async_session._sync.scalar(select(func.count()).select_from(LearnQuizAttempt))
    progress_count = async_session._sync.scalar(select(func.count()).select_from(LearnNodeProgress))
    assert attempt_count == 0
    assert progress_count == 0


def test_sync_local_progress_non_downgrade_merge_and_validation(learn_env):
    client, _ = learn_env
    user_a = _user_headers(user_id="user-sync", tenant_id="tenant-1")

    # Seed cloud progress: node-1 completed (with notes, url, score=90), node-3 skipped.
    seed_resp = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/progress",
        headers=user_a,
        json={
            "status": "completed",
            "notes": "云端已有笔记",
            "submission_url": "https://github.com/cloud/repo/pull/1",
        },
    )
    assert seed_resp.status_code == 200
    # Record a 90+ score via builtin quiz on node-1 (1/1 -> 100 or 2/3 -> 67; use count=1 -> 100).
    gen = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/generate",
        headers=user_a,
        json={"count": 1, "prefer_ai": False},
    ).json()
    sub = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_a,
        json={"attempt_id": gen["attempt_id"], "answers": [1]},
    ).json()
    assert sub["score"] == 100

    assert (
        client.post(
            "/api/learn/paths/ai-core/nodes/node-3/progress",
            headers=user_a,
            json={"status": "skipped", "notes": ""},
        ).status_code
        == 200
    )

    # First sync: merge node-1 (no downgrade), upgrade node-3 (skipped -> completed), create node-2, skip missing.
    sync_resp = client.post(
        "/api/learn/progress/sync",
        headers=user_a,
        json={
            "items": [
                {
                    "path_id": "ai-core",
                    "node_id": "node-1",
                    "status": "in_progress",
                    "best_quiz_score": 70,
                    "quiz_attempts_count": 5,
                    "notes": "本地补充笔记",
                    "submission_url": "https://github.com/local/repo/pull/2",
                },
                {
                    "path_id": "ai-core",
                    "node_id": "node-2",
                    "status": "in_progress",
                    "best_quiz_score": 80,
                    "quiz_attempts_count": 2,
                    "notes": "node-2 本地笔记",
                    "submission_url": "https://github.com/local/node2",
                },
                {
                    "path_id": "ai-core",
                    "node_id": "node-3",
                    "status": "completed",
                    "notes": "node-3 完成笔记",
                },
                {
                    "path_id": "non-existent-path",
                    "node_id": "missing-node",
                    "status": "completed",
                    "best_quiz_score": 100,
                },
            ]
        },
    )
    assert sync_resp.status_code == 200
    assert sync_resp.json() == {"synced_count": 3}

    node1 = client.get("/api/learn/paths/ai-core/nodes/node-1", headers=user_a).json()["progress"]
    assert node1["status"] == "completed"
    assert node1["completed_at"] is not None
    assert node1["best_quiz_score"] == 100
    assert node1["quiz_attempts_count"] == 5
    assert node1["notes"] == "云端已有笔记\n\n---\n本地补充笔记"
    assert node1["submission_url"] == "https://github.com/cloud/repo/pull/1"

    node2 = client.get("/api/learn/paths/ai-core/nodes/node-2", headers=user_a).json()["progress"]
    assert node2["status"] == "in_progress"
    assert node2["completed_at"] is None
    assert node2["best_quiz_score"] == 80
    assert node2["quiz_attempts_count"] == 2
    assert node2["notes"] == "node-2 本地笔记"
    assert node2["submission_url"] == "https://github.com/local/node2"

    node3 = client.get("/api/learn/paths/ai-core/nodes/node-3", headers=user_a).json()["progress"]
    assert node3["status"] == "completed"
    assert node3["completed_at"] is not None
    assert node3["notes"] == "node-3 完成笔记"

    # Re-syncing identical local notes must deduplicate (no duplicate separator appended), while max score still upgrades.
    resync_resp = client.post(
        "/api/learn/progress/sync",
        headers=user_a,
        json={
            "items": [
                {
                    "path_id": "ai-core",
                    "node_id": "node-1",
                    "status": "not_started",
                    "notes": "本地补充笔记",
                },
                {
                    "path_id": "ai-core",
                    "node_id": "node-2",
                    "status": "completed",
                    "best_quiz_score": 95,
                    "quiz_attempts_count": 1,
                    "notes": "node-2 本地笔记",
                },
            ]
        },
    )
    assert resync_resp.status_code == 200
    node1_after = client.get("/api/learn/paths/ai-core/nodes/node-1", headers=user_a).json()["progress"]
    assert node1_after["notes"] == "云端已有笔记\n\n---\n本地补充笔记"
    node2_after = client.get("/api/learn/paths/ai-core/nodes/node-2", headers=user_a).json()["progress"]
    assert node2_after["status"] == "completed"
    assert node2_after["completed_at"] is not None
    assert node2_after["best_quiz_score"] == 95
    assert node2_after["quiz_attempts_count"] == 2
    assert node2_after["notes"] == "node-2 本地笔记"

    # Boundary / validation failures return 422 and do NOT partially persist valid items in the same batch.
    invalid_payloads = [
        {"items": "not-a-list"},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "status": "in_progress"}] * 101},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "status": "hacked"}]},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "best_quiz_score": 101}]},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "best_quiz_score": -1}]},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "best_quiz_score": True}]},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "quiz_attempts_count": 1001}]},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "quiz_attempts_count": -1}]},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "notes": "x" * 10001}]},
        {"items": [{"path_id": "ai-core", "node_id": "node-4", "submission_url": "javascript:alert(1)"}]},
        {
            "items": [
                {"path_id": "ai-core", "node_id": "node-4", "status": "completed"},
                {"path_id": "react-ai", "node_id": "react-1", "best_quiz_score": 999},
            ]
        },
    ]
    for bad_body in invalid_payloads:
        assert (
            client.post("/api/learn/progress/sync", headers=user_a, json=bad_body).status_code
            == 422
        )

    node4_after = client.get("/api/learn/paths/ai-core/nodes/node-4", headers=user_a).json()["progress"]
    assert node4_after["status"] == "not_started"


def test_quiz_generate_ai_and_builtin_fallback_grading_and_isolation(learn_env, monkeypatch: pytest.MonkeyPatch):
    client, _ = learn_env
    user_a = _user_headers(user_id="user-a", tenant_id="tenant-1")
    user_b = _user_headers(user_id="user-b", tenant_id="tenant-1")

    # 1. Mock AI quiz generation returning valid JSON.
    class FakeAiQuizLlm:
        async def ainvoke(self, _messages):
            return SimpleNamespace(
                content=json.dumps(
                    {
                        "questions": [
                            {
                                "question": "AI题1",
                                "options": ["A1", "B1", "C1", "D1"],
                                "correct_index": 2,
                                "explanation": "解释1",
                            },
                            {
                                "question": "AI题2",
                                "options": ["A2", "B2", "C2", "D2"],
                                "correct_index": 0,
                                "explanation": "解释2",
                            },
                        ]
                    },
                    ensure_ascii=False,
                )
            )

    monkeypatch.setattr(learn_service, "create_llm", lambda **_kwargs: FakeAiQuizLlm())

    gen_ai = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/generate",
        headers=user_a,
        json={"count": 2, "prefer_ai": True},
    )
    assert gen_ai.status_code == 200
    ai_payload = gen_ai.json()
    assert ai_payload["source"] == "ai"
    assert len(ai_payload["questions"]) == 2
    assert "correct_index" not in gen_ai.text
    assert "explanation" not in gen_ai.text

    # Reject invalid count & cross-user attempt submit.
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/generate",
        headers=user_a,
        json={"count": 6},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/generate",
        headers=user_a,
        json={"count": True},
    ).status_code == 422

    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_b,
        json={"attempt_id": ai_payload["attempt_id"], "answers": [2, 0]},
    ).status_code == 404

    # Invalid answer lengths / types / out-of-range indices -> 422.
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_a,
        json={"attempt_id": ai_payload["attempt_id"], "answers": [2]},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_a,
        json={"attempt_id": ai_payload["attempt_id"], "answers": [True, 0]},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_a,
        json={"attempt_id": ai_payload["attempt_id"], "answers": [2, 4]},
    ).status_code == 422

    # Valid submission: 2/2 -> 100, passed, auto advances not_started -> in_progress.
    submit_ai = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_a,
        json={"attempt_id": ai_payload["attempt_id"], "answers": [2, 0]},
    )
    assert submit_ai.status_code == 200
    sub_body = submit_ai.json()
    assert sub_body["score"] == 100
    assert sub_body["passed"] is True
    assert sub_body["correct_count"] == 2
    assert sub_body["total_count"] == 2
    assert sub_body["progress"]["status"] == "in_progress"
    assert sub_body["progress"]["best_quiz_score"] == 100
    assert sub_body["progress"]["quiz_attempts_count"] == 1

    # Duplicate submit returns 409.
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_a,
        json={"attempt_id": ai_payload["attempt_id"], "answers": [2, 0]},
    ).status_code == 409

    # 2. Malformed AI JSON triggers automatic builtin fallback.
    class BrokenAiQuizLlm:
        async def ainvoke(self, _messages):
            return SimpleNamespace(content="not valid json")

    monkeypatch.setattr(learn_service, "create_llm", lambda **_kwargs: BrokenAiQuizLlm())
    gen_fallback = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/generate",
        headers=user_a,
        json={"count": 3, "prefer_ai": True},
    )
    assert gen_fallback.status_code == 200
    fb_payload = gen_fallback.json()
    assert fb_payload["source"] == "builtin"
    assert len(fb_payload["questions"]) == 3

    # Submit failing attempt (0/3 -> 0) should NOT overwrite best_quiz_score=100.
    submit_fb = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/quiz/submit",
        headers=user_a,
        json={"attempt_id": fb_payload["attempt_id"], "answers": [0, 0, 0]},
    )
    assert submit_fb.status_code == 200
    fb_res = submit_fb.json()
    assert fb_res["score"] == 0
    assert fb_res["passed"] is False
    assert fb_res["progress"]["best_quiz_score"] == 100
    assert fb_res["progress"]["quiz_attempts_count"] == 2

    # Progress summary reflects completion and average quiz score (100 + 0) / 2 = 50.0.
    summary = client.get("/api/learn/progress/summary", headers=user_a).json()
    assert summary["total_nodes"] == 5
    assert summary["completed_nodes"] == 0
    assert summary["in_progress_nodes"] == 1
    assert summary["average_quiz_score"] == 50.0


def test_tutor_stream_rag_error_handling_and_history_clear(learn_env, monkeypatch: pytest.MonkeyPatch):
    client, _ = learn_env
    user_a = _user_headers(user_id="user-a", tenant_id="tenant-1", scopes=["knowledge:read"])
    user_b = _user_headers(user_id="user-b", tenant_id="tenant-1", scopes=["knowledge:read"])

    # Pre-stream validation checks -> 422 / 404.
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/tutor/stream",
        headers=user_a,
        json={"question": "   ", "mode": "free"},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/tutor/stream",
        headers=user_a,
        json={"question": "x" * 2001, "mode": "free"},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/node-1/tutor/stream",
        headers=user_a,
        json={"question": "讲解一下", "mode": "unknown"},
    ).status_code == 422
    assert client.post(
        "/api/learn/paths/ai-core/nodes/missing/tutor/stream",
        headers=user_a,
        json={"question": "讲解一下", "mode": "free"},
    ).status_code == 404

    async def fake_retrieve(_session, query, _context, top_k=4):
        assert "Prompt" in query
        assert top_k == 4
        return [
            {
                "chunk_id": "chunk-1",
                "text": "Schema 校验应在网关入口和模型输出边界同时进行。",
                "score": 0.91,
                "citation": {
                    "source_id": "src-1",
                    "document_id": "doc-1",
                    "source_locator": "manual.md#L10",
                },
                "metadata": {},
            }
        ]

    class FakeStreamingLlm:
        async def astream(self, messages):
            assert any("Schema 校验应在网关入口" in str(m.content) for m in messages)
            yield SimpleNamespace(content="第一段")
            yield SimpleNamespace(content=None)
            yield SimpleNamespace(content=[{"text": "第二段"}])

    monkeypatch.setattr(learn_service, "retrieve_authorized_chunks_from_db", fake_retrieve)
    monkeypatch.setattr(learn_service, "create_llm", lambda **_kwargs: FakeStreamingLlm())

    stream_resp = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/tutor/stream",
        headers=user_a,
        json={"question": "为什么需要结构化输出？", "mode": "explain", "use_knowledge_base": True},
    )
    assert stream_resp.status_code == 200
    assert stream_resp.headers["content-type"].startswith("text/event-stream")
    events = _parse_sse_events(stream_resp.text)
    assert events[0]["type"] == "citations"
    assert events[0]["citations"][0]["chunk_id"] == "chunk-1"
    assert [e["content"] for e in events if e["type"] == "delta"] == ["第一段", "第二段"]
    assert events[-1]["type"] == "done"
    assert events[-1]["content"] == "第一段第二段"
    assert events[-1]["message_id"]

    # Node detail now lists user and assistant messages in chronological order.
    detail_a = client.get("/api/learn/paths/ai-core/nodes/node-1", headers=user_a).json()
    assert [m["role"] for m in detail_a["tutor_messages"]] == ["user", "assistant"]
    assert detail_a["tutor_messages"][1]["citations"][0]["chunk_id"] == "chunk-1"

    # KB retrieval failure must NOT abort tutor streaming.
    class ResilientStreamingLlm:
        async def astream(self, messages):
            assert not any("Schema 校验应在网关入口" in str(m.content) for m in messages)
            yield SimpleNamespace(content="降级后的正常回答")

    async def broken_retrieve(*_args, **_kwargs):
        raise RuntimeError("pgvector connection refused")

    monkeypatch.setattr(learn_service, "retrieve_authorized_chunks_from_db", broken_retrieve)
    monkeypatch.setattr(learn_service, "create_llm", lambda **_kwargs: ResilientStreamingLlm())
    resilient_resp = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/tutor/stream",
        headers=user_b,
        json={"question": "继续讲解", "mode": "interview", "use_knowledge_base": True},
    )
    assert resilient_resp.status_code == 200
    resilient_events = _parse_sse_events(resilient_resp.text)
    assert resilient_events[-1]["type"] == "done"

    # LLM failure returns safe error message without leaking internal secret/traceback.
    class SecretLeakingLlm:
        async def astream(self, _messages):
            raise RuntimeError("Upstream error with sk-leak-123456")
            yield  # pragma: no cover

    monkeypatch.setattr(learn_service, "create_llm", lambda **_kwargs: SecretLeakingLlm())
    err_resp = client.post(
        "/api/learn/paths/ai-core/nodes/node-1/tutor/stream",
        headers=user_a,
        json={"question": "再来一次", "mode": "free", "use_knowledge_base": False},
    )
    assert err_resp.status_code == 200
    err_events = _parse_sse_events(err_resp.text)
    assert err_events[-1]["type"] == "error"
    assert err_events[-1]["message"] == learn_service.TUTOR_SAFE_ERROR_MESSAGE
    assert "sk-leak-123456" not in err_resp.text

    # Delete history only removes user_a's messages on node-1.
    del_resp = client.delete("/api/learn/paths/ai-core/nodes/node-1/tutor/history", headers=user_a)
    assert del_resp.status_code == 200
    assert del_resp.json()["ok"] is True
    assert del_resp.json()["deleted_count"] == 3  # 2 from first turn + 1 user msg from errored turn

    assert client.get("/api/learn/paths/ai-core/nodes/node-1", headers=user_a).json()["tutor_messages"] == []
    assert len(client.get("/api/learn/paths/ai-core/nodes/node-1", headers=user_b).json()["tutor_messages"]) == 2


def test_sql_migration_005_is_idempotent():
    """Verify sql/005_learn_tables.sql executes cleanly twice on an existing schema."""
    from pathlib import Path
    from sqlalchemy import text
    from app.models.tenant import Tenant, User

    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    SQLModel.metadata.create_all(engine, tables=[Tenant.__table__, User.__table__])
    sql_path = Path(__file__).resolve().parents[1] / "sql" / "005_learn_tables.sql"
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


@pytest.mark.skipif(not _HAS_REAL_CURRICULUM, reason="learn_curriculum.py not yet finalized by sibling agent")
def test_real_curriculum_smoke_integration():
    """Verify real curriculum module integrates cleanly, aligns frontend contract, and hides quiz answers."""
    import_model_modules()
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    SQLModel.metadata.create_all(engine)
    sync_session = sessionmaker(bind=engine, expire_on_commit=False)()
    async_adapter = _SyncAsAsyncSession(sync_session)

    app = FastAPI()
    app.include_router(routes_learn.router, prefix="/api")

    async def override_get_session():
        yield async_adapter

    app.dependency_overrides[routes_learn.get_session] = override_get_session
    client = TestClient(app)
    headers = _user_headers(user_id="smoke-user", tenant_id="tenant-1")

    try:
        paths_resp = client.get("/api/learn/paths", headers=headers)
        assert paths_resp.status_code == 200
        paths = paths_resp.json()["paths"]
        assert len(paths) == 7
        expected_counts = {
            "ai-maker-prologue": 6,
            "ai-work-mastery": 9,
            "react-ai-app": 7,
            "python-ai-system": 7,
            "multimodal-ai-app": 8,
            "agent-memory-evals": 7,
            "ai-security-scale": 7,
        }
        assert [p["id"] for p in paths] == list(expected_counts.keys())
        assert sum(p["total_nodes"] for p in paths) == 51
        for path in paths:
            expected_count = expected_counts[path["id"]]
            assert path["node_count"] == expected_count
            assert path["total_nodes"] == expected_count
            assert path["completed_count"] == 0
            assert path["in_progress_count"] == 0

        # Verify prologue path metadata and first node
        first_path_id = paths[0]["id"]
        assert first_path_id == "ai-maker-prologue"
        assert paths[0]["track"] == "prologue"
        assert paths[0]["title"] == "写代码之前与全栈初体验"
        assert paths[0]["level"] == "零基础起点 · 创客必修"
        assert paths[0]["estimated_hours"] == 4
        assert paths[0]["accent_color"] == "#d97706"
        assert paths[0]["tags"] == [
            "设计思维",
            "Gemini",
            "Bolt",
            "Cursor",
            "Kiro",
            "Supabase",
            "Cloudflare",
            "GitHub",
            "Netlify",
            "阿里云",
        ]

        graph = client.get(f"/api/learn/paths/{first_path_id}", headers=headers).json()
        assert len(graph["nodes"]) == expected_counts[first_path_id]
        assert graph["nodes"][0]["progress"]["status"] == "not_started"
        first_node_id = graph["nodes"][0]["id"]
        assert first_node_id == "pro-01-design-empathy"

        detail = client.get(f"/api/learn/paths/{first_path_id}/nodes/{first_node_id}", headers=headers)
        assert detail.status_code == 200
        detail_json = detail.json()
        assert detail_json["node"]["progress"]["status"] == "not_started"
        vg = detail_json["node"]["visual_guide"]
        assert vg is not None
        assert vg["analogy"]["headline"]
        assert vg["diagram"]["mermaid"]
        assert len(vg["case_studies"]) >= 2
        assert len(vg["when_to_use"]["use_when"]) >= 2
        assert len(vg["pitfall_compare"]) >= 2
        assert vg["ai_playbook"]["prompt_template"]
        assert "builtin_quiz" not in detail.text
        assert "correct_index" not in detail.text

        # Verify all 6 prologue nodes structure, branching, interactive demos, and keywords
        prologue_nodes_by_id = {n["id"]: n for n in graph["nodes"]}
        expected_prologue_specs = {
            "pro-01-design-empathy": {
                "title": "同理心与问题定义",
                "stage": "L1 · 写代码之前（设计思维）",
                "stage_order": 1,
                "difficulty": "beginner",
                "estimated_minutes": 25,
                "prerequisites": [],
            },
            "pro-02-ideate-prototype": {
                "title": "头脑风暴与假原型测试",
                "stage": "L1 · 写代码之前（设计思维）",
                "stage_order": 1,
                "difficulty": "beginner",
                "estimated_minutes": 30,
                "prerequisites": ["pro-01-design-empathy"],
            },
            "pro-03-editor-github": {
                "title": "AI 编辑器接力与 GitHub 存档",
                "stage": "L2 · 全栈工具链通电",
                "stage_order": 2,
                "difficulty": "beginner",
                "estimated_minutes": 35,
                "prerequisites": ["pro-02-ideate-prototype"],
            },
            "pro-04-data-storage": {
                "title": "Supabase 数据库与 Cloudflare 存储",
                "stage": "L2 · 全栈工具链通电",
                "stage_order": 2,
                "difficulty": "beginner",
                "estimated_minutes": 40,
                "prerequisites": ["pro-03-editor-github"],
            },
            "pro-05-deploy-netlify": {
                "title": "Netlify 自动化网站部署",
                "stage": "L3 · 真机发布上线",
                "stage_order": 3,
                "difficulty": "beginner",
                "estimated_minutes": 25,
                "prerequisites": ["pro-04-data-storage"],
                "branch_label": "路线 A · 零运维极速上线",
                "branch_outcome": "终局：5 分钟零运维上线首个全栈 Web MVP",
            },
            "pro-06-deploy-aliyun": {
                "title": "阿里云服务器与全栈上线",
                "stage": "L3 · 真机发布上线",
                "stage_order": 3,
                "difficulty": "intermediate",
                "estimated_minutes": 45,
                "prerequisites": ["pro-04-data-storage"],
                "branch_label": "路线 B · 独立服务器上线",
                "branch_outcome": "终局：掌控独立云主机跑通前后端全栈服务",
            },
        }
        assert list(prologue_nodes_by_id.keys()) == list(expected_prologue_specs.keys())
        for nid, spec in expected_prologue_specs.items():
            node_meta = prologue_nodes_by_id[nid]
            for field, expected_val in spec.items():
                assert node_meta[field] == expected_val
            n_resp = client.get(f"/api/learn/paths/{first_path_id}/nodes/{nid}", headers=headers)
            assert n_resp.status_code == 200
            n_obj = n_resp.json()["node"]
            n_vg = n_obj["visual_guide"]
            assert 3 <= len(n_vg["glossary"]) <= 4
            assert len(n_vg["real_cases"]) == 2
            assert len(n_vg["pitfall_compare"]) >= 2
            assert len(n_vg["when_to_use"]["use_when"]) >= 2
            assert len(n_vg["when_to_use"]["avoid_when"]) >= 2
            assert len(n_vg["case_studies"]) >= 2
            assert all(
                ce["language"] in {"typescript", "python", "json", "bash"}
                for ce in n_obj["code_examples"]
            )
            if nid in {"pro-02-ideate-prototype", "pro-04-data-storage"}:
                demo = n_vg.get("interactive_demo")
                assert demo is not None
                assert demo["kind"] == "pipeline-sandbox-sim"
                assert len(demo["scenarios"]) == 2

        for expected_nid, expected_kw in (
            ("pro-01-design-empathy", "同理心"),
            ("pro-02-ideate-prototype", "Gemini"),
            ("pro-02-ideate-prototype", "Bolt"),
            ("pro-03-editor-github", "Cursor"),
            ("pro-03-editor-github", "Kiro"),
            ("pro-03-editor-github", "GitHub"),
            ("pro-04-data-storage", "Supabase"),
            ("pro-04-data-storage", "Cloudflare"),
            ("pro-05-deploy-netlify", "Netlify"),
            ("pro-05-deploy-netlify", "GitHub"),
            ("pro-06-deploy-aliyun", "阿里云"),
        ):
            check_pro_detail = client.get(
                f"/api/learn/paths/{first_path_id}/nodes/{expected_nid}",
                headers=headers,
            )
            assert check_pro_detail.status_code == 200
            assert expected_kw in check_pro_detail.text

        # Keep full assertions for existing core path `ai-work-mastery`
        core_path_id = "ai-work-mastery"
        core_graph = client.get(f"/api/learn/paths/{core_path_id}", headers=headers).json()
        assert len(core_graph["nodes"]) == expected_counts[core_path_id]
        core_first_detail = client.get(
            f"/api/learn/paths/{core_path_id}/nodes/work-01-tool-map",
            headers=headers,
        )
        assert core_first_detail.status_code == 200
        assert any(
            "Orca" in cs.get("name", "")
            for cs in core_first_detail.json()["node"]["visual_guide"]["case_studies"]
        )

        nodes_by_id = {n["id"]: n for n in core_graph["nodes"]}
        assert "work-09-orca-multi-agent" in nodes_by_id
        assert nodes_by_id["work-09-orca-multi-agent"]["prerequisites"] == ["work-06-mcp-tools"]
        assert nodes_by_id["work-08-eval-guardrail"]["prerequisites"] == ["work-07-workflow-vs-agent"]

        for p_item in paths:
            p_graph = client.get(f"/api/learn/paths/{p_item['id']}", headers=headers).json()
            assert all(len(n["prerequisites"]) <= 1 for n in p_graph["nodes"])
            labeled_edges = [e for e in p_graph["edges"] if e.get("label")]
            outcomes = [n for n in p_graph["nodes"] if n.get("branch_outcome")]
            assert len(labeled_edges) == 2
            assert len(outcomes) == 2
            for p_node in p_graph["nodes"]:
                n_detail = client.get(
                    f"/api/learn/paths/{p_item['id']}/nodes/{p_node['id']}",
                    headers=headers,
                )
                assert n_detail.status_code == 200
                n_vg = n_detail.json()["node"]["visual_guide"]
                assert n_vg is not None
                assert n_vg["analogy"]["headline"]
                assert "flowchart TD" in n_vg["diagram"]["mermaid"]
                assert len(n_vg["case_studies"]) >= 1
                assert len(n_vg["when_to_use"]["use_when"]) >= 2
                assert len(n_vg["pitfall_compare"]) >= 2
                assert n_vg["ai_playbook"]["prompt_template"]
                assert "builtin_quiz" not in n_detail.text
                assert "correct_index" not in n_detail.text

        orca_detail = client.get(
            f"/api/learn/paths/{core_path_id}/nodes/work-09-orca-multi-agent",
            headers=headers,
        )
        assert orca_detail.status_code == 200
        orca_vg = orca_detail.json()["node"]["visual_guide"]
        assert orca_vg is not None
        assert "flowchart TD" in orca_vg["diagram"]["mermaid"]
        assert len(orca_vg["case_studies"]) >= 2
        assert "builtin_quiz" not in orca_detail.text
        assert "correct_index" not in orca_detail.text

        for expected_nid, expected_kw in (
            ("work-01-tool-map", "Antigravity"),
            ("work-01-tool-map", "Codex"),
            ("work-02-context-rule", "Trellis"),
            ("work-04-plan-verify", "Superpowers"),
            ("work-06-mcp-tools", "CodeGraph"),
        ):
            check_detail = client.get(
                f"/api/learn/paths/{core_path_id}/nodes/{expected_nid}",
                headers=headers,
            )
            assert check_detail.status_code == 200
            assert expected_kw in check_detail.text
            assert "flowchart TD" in check_detail.json()["node"]["visual_guide"]["diagram"]["mermaid"]

        # Unsubmitted pending quiz must not pollute recent_attempts
        gen_resp = client.post(
            f"/api/learn/paths/{first_path_id}/nodes/{first_node_id}/quiz/generate",
            headers=headers,
            json={"count": 3, "prefer_ai": False},
        )
        assert gen_resp.status_code == 200
        detail_before_submit = client.get(
            f"/api/learn/paths/{first_path_id}/nodes/{first_node_id}", headers=headers
        ).json()
        assert detail_before_submit["recent_attempts"] == []

        submit_resp = client.post(
            f"/api/learn/paths/{first_path_id}/nodes/{first_node_id}/quiz/submit",
            headers=headers,
            json={"attempt_id": gen_resp.json()["attempt_id"], "answers": [0, 0, 0]},
        )
        assert submit_resp.status_code == 200
        detail_after_submit = client.get(
            f"/api/learn/paths/{first_path_id}/nodes/{first_node_id}", headers=headers
        ).json()
        assert len(detail_after_submit["recent_attempts"]) == 1
    finally:
        sync_session.close()
        engine.dispose()


def test_tutor_prompt_includes_visual_protocol_and_visual_guide_summary():
    """Verify _build_tutor_messages injects rich visualization specs, safety constraints, and analogy/glossary."""
    from app.services import learn_service

    sample_node = {
        "id": "node-rich",
        "title": "仓库规范与 Trellis",
        "stage": "L1 · 基础",
        "difficulty": "beginner",
        "summary": "用渐进式披露控制上下文。",
        "content_markdown": "### 核心要点\n只保留入口指针。",
        "visual_guide": {
            "analogy": {"headline": "全量塞上下文就像把整座图书馆搬进考场"},
            "glossary": [
                {"term": "渐进式披露", "plain": "先看索引再按需读细节"},
                {"term": "状态文件化", "plain": "把结论写进 Git 文档"},
            ],
        },
    }

    messages = learn_service._build_tutor_messages(
        sample_node,
        "explain",
        "为什么不能把所有文档都贴进 AGENTS.md？",
        [],
    )
    assert len(messages) == 2
    sys_text = messages[0].content
    assert "```mermaid" in sys_text
    assert "```echarts" in sys_text
    assert "```learn-card" in sys_text
    assert "```followups" in sys_text
    assert "严禁输出 <script>" in sys_text
    assert "全量塞上下文就像把整座图书馆搬进考场" in sys_text
    assert "渐进式披露（先看索引再按需读细节）" in sys_text
