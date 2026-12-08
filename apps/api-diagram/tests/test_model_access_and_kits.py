"""Pytest suite for Model Catalog Access Control, SSRF/BYOK safety, and Three-Live on-demand Engineering Kits."""

from __future__ import annotations

import asyncio
import socket
import sys
from pathlib import Path
from types import SimpleNamespace
from typing import Any

_BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.agents.three_live_kits_catalog import build_ondemand_kits_guidance
from app.core.config import settings
from app.core.db import get_session
from app.main import app
from app.services import model_access_service
from app.services.auth_service import issue_auth_session
from app.services.identity_service import ResolvedIdentity
from app.services.model_access_service import (
    sanitize_and_authorize_model_config,
    validate_custom_byok_base_url,
)
from app.services.three_live_cli_service import is_cli_available, validate_scene


def _user_identity(
    *,
    user_id: str = "u-1",
    roles: list[str] | None = None,
    account_tier: str = "free",
) -> ResolvedIdentity:
    return ResolvedIdentity(
        kind="user",
        token="tok",
        user={
            "id": user_id,
            "user_id": user_id,
            "email": f"{user_id}@smartdiagram.local",
            "tenant_id": "local",
            "roles": roles or ["member"],
            "account_tier": account_tier,
        },
    )


def _guest_identity() -> ResolvedIdentity:
    return ResolvedIdentity(kind="guest", token="gtok", guest_id="guest-123")


def _mock_public_dns(monkeypatch: pytest.MonkeyPatch) -> None:
    def _fake_getaddrinfo(host: Any, port: Any, *args: Any, **kwargs: Any):
        if str(host).lower() == "api.openai.com":
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("104.18.32.47", 0))]
        return []

    monkeypatch.setattr(model_access_service.socket, "getaddrinfo", _fake_getaddrinfo)


def test_byok_base_url_blocks_private_loopback_and_http_for_non_admin(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _mock_public_dns(monkeypatch)
    # Public HTTPS allowed for non-admin
    assert (
        validate_custom_byok_base_url("https://api.openai.com/v1", is_admin=False)
        == "https://api.openai.com/v1"
    )

    blocked_urls = [
        "http://api.openai.com/v1",
        "https://localhost:8080/v1",
        "http://127.0.0.1:8000/v1",
        "https://169.254.169.254/latest/meta-data",
        "https://10.0.0.5/v1",
        "https://192.168.1.10/v1",
        "https://user:pass@api.openai.com/v1",
    ]
    for bad in blocked_urls:
        with pytest.raises(HTTPException) as exc:
            validate_custom_byok_base_url(bad, is_admin=False)
        assert exc.value.status_code == 400
        assert exc.value.detail["reason"] == "invalid_custom_base_url"

    # Admins can use http for local Ollama/vLLM debugging
    assert (
        validate_custom_byok_base_url("http://127.0.0.1:11434/v1", is_admin=True)
        == "http://127.0.0.1:11434/v1"
    )


def test_platform_model_access_gate_blocks_escalation_and_empty_key_base_url(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    fake_catalog = [
        {
            "model_id": settings.MODEL_ID,
            "display_name": "Gemini 3.8 Flash (默认)",
            "description": "Default fast model",
            "access_tier": "public",
            "is_default": True,
            "enabled": True,
            "sort_order": 10,
            "updated_by": "",
            "updated_at": "",
        },
        {
            "model_id": "gemini-2.5-pro",
            "display_name": "Gemini 2.5 Pro",
            "description": "Pro users",
            "access_tier": "pro",
            "is_default": False,
            "enabled": True,
            "sort_order": 20,
            "updated_by": "",
            "updated_at": "",
        },
        {
            "model_id": "gpt-5.6-sol",
            "display_name": "GPT-5.6 Sol",
            "description": "Admin flagship",
            "access_tier": "admin",
            "is_default": False,
            "enabled": True,
            "sort_order": 30,
            "updated_by": "",
            "updated_at": "",
        },
    ]

    async def fake_seed(_session: Any) -> list[dict[str, Any]]:
        return fake_catalog

    monkeypatch.setattr(model_access_service, "ensure_seed_catalog", fake_seed)
    _mock_public_dns(monkeypatch)

    guest = _guest_identity()
    member = _user_identity(roles=["member"], account_tier="free")
    pro_user = _user_identity(roles=["member"], account_tier="pro")
    admin_user = _user_identity(roles=["admin"], account_tier="enterprise")

    # 1. Empty api_key + custom base_url blocked for non-admin (never leak server OPENAI_API_KEY)
    with pytest.raises(HTTPException) as exc_base:
        asyncio.run(
            sanitize_and_authorize_model_config(
                {"api_key": "", "base_url": "https://evil.example/v1", "model_id": settings.MODEL_ID},
                guest,
                session=None,
            )
        )
    assert exc_base.value.status_code == 403
    assert exc_base.value.detail["reason"] == "custom_base_url_requires_api_key"

    # 2. Guest & free member blocked from admin or pro models without personal key
    for caller in (guest, member):
        with pytest.raises(HTTPException) as exc_deny:
            asyncio.run(
                sanitize_and_authorize_model_config(
                    {"api_key": "", "base_url": "", "model_id": "gpt-5.6-sol"},
                    caller,
                    session=None,
                )
            )
        assert exc_deny.value.status_code == 403
        assert exc_deny.value.detail["reason"] == "model_access_denied"

        ok_pub = asyncio.run(
            sanitize_and_authorize_model_config(
                {"api_key": "", "base_url": "", "model_id": settings.MODEL_ID},
                caller,
                session=None,
            )
        )
        assert ok_pub["model_id"] == settings.MODEL_ID
        assert ok_pub["base_url"] == ""

    # 3. Pro user can access "pro" model but not "admin" model
    ok_pro = asyncio.run(
        sanitize_and_authorize_model_config(
            {"api_key": "", "base_url": "", "model_id": "gemini-2.5-pro"},
            pro_user,
            session=None,
        )
    )
    assert ok_pro["model_id"] == "gemini-2.5-pro"

    with pytest.raises(HTTPException) as exc_pro_deny:
        asyncio.run(
            sanitize_and_authorize_model_config(
                {"api_key": "", "base_url": "", "model_id": "gpt-5.6-sol"},
                pro_user,
                session=None,
            )
        )
    assert exc_pro_deny.value.status_code == 403

    # 4. Admin can access admin models & even ad-hoc platform models (and empty base_url is stripped)
    ok_admin = asyncio.run(
        sanitize_and_authorize_model_config(
            {"api_key": "", "base_url": "https://ignored.example/v1", "model_id": "gpt-5.6-sol"},
            admin_user,
            session=None,
        )
    )
    assert ok_admin == {"api_key": "", "base_url": "", "model_id": "gpt-5.6-sol"}

    # 5. BYOK with valid personal key & HTTPS base_url allowed for regular users
    ok_byok = asyncio.run(
        sanitize_and_authorize_model_config(
            {"api_key": "sk-user-key-123", "base_url": "https://api.openai.com/v1", "model_id": "gpt-4o"},
            member,
            session=None,
        )
    )
    assert ok_byok["api_key"] == "sk-user-key-123"
    assert ok_byok["model_id"] == "gpt-4o"


def test_routes_models_endpoints_and_admin_mutations(monkeypatch: pytest.MonkeyPatch) -> None:
    store: dict[str, dict[str, Any]] = {
        settings.MODEL_ID: {
            "model_id": settings.MODEL_ID,
            "display_name": "Gemini 3.8 Flash (默认)",
            "description": "Default fast model",
            "access_tier": "public",
            "is_default": True,
            "enabled": True,
            "sort_order": 10,
            "updated_by": "",
            "updated_at": "",
        }
    }

    async def fake_ensure_seed(_session: Any) -> list[dict[str, Any]]:
        return sorted(
            store.values(),
            key=lambda x: (not x["is_default"], x["sort_order"], x["model_id"]),
        )

    class _FakeExecResult:
        def __init__(self, value: Any = None) -> None:
            self._value = value

        def scalars(self) -> "_FakeExecResult":
            return self

        def first(self) -> Any:
            return self._value

        def all(self) -> list[Any]:
            return list(self._value) if isinstance(self._value, list) else []

    class _FakeAsyncSession:
        def __init__(self) -> None:
            self._added: list[Any] = []

        async def execute(self, statement: Any) -> _FakeExecResult:
            sql_str = str(statement)
            if sql_str.lstrip().upper().startswith("UPDATE"):
                for item in store.values():
                    item["is_default"] = False
                return _FakeExecResult(None)
            compiled = statement.compile()
            params = getattr(compiled, "params", {}) or {}
            if len(params) == 0:
                rendered = str(compiled)
            for key, entry in store.items():
                if any(val == key for val in params.values()):
                    return _FakeExecResult(
                        SimpleNamespace(
                            id=entry["model_id"],
                            model_id=entry["model_id"],
                            display_name=entry["display_name"],
                            description=entry["description"],
                            access_tier=entry["access_tier"],
                            is_default=entry["is_default"],
                            enabled=entry["enabled"],
                            sort_order=entry["sort_order"],
                            updated_by=entry["updated_by"],
                            created_at=None,
                            updated_at=None,
                        )
                    )
            return _FakeExecResult(None)

        async def get(self, _model: Any, _pk: Any) -> None:
            return None

        def add(self, obj: Any) -> None:
            self._added.append(obj)

        async def delete(self, obj: Any) -> None:
            store.pop(getattr(obj, "model_id", ""), None)

        async def commit(self) -> None:
            for obj in self._added:
                store[obj.model_id] = {
                    "model_id": obj.model_id,
                    "display_name": obj.display_name,
                    "description": obj.description,
                    "access_tier": obj.access_tier,
                    "is_default": obj.is_default,
                    "enabled": obj.enabled,
                    "sort_order": obj.sort_order,
                    "updated_by": obj.updated_by,
                    "updated_at": "2026-12-08T00:00:00Z",
                }
            self._added.clear()

    fake_session = _FakeAsyncSession()

    async def fake_override_get_session():
        yield fake_session

    monkeypatch.setattr(model_access_service, "ensure_seed_catalog", fake_ensure_seed)
    monkeypatch.setattr(
        model_access_service,
        "user_has_platform_admin_role",
        lambda *_a, **_kw: asyncio.sleep(0, result=False),
    )

    from app.api import routes_models

    monkeypatch.setattr(routes_models, "ensure_seed_catalog", fake_ensure_seed)
    monkeypatch.setattr(
        routes_models,
        "user_has_platform_admin_role",
        lambda *_a, **_kw: asyncio.sleep(0, result=False),
    )

    app.dependency_overrides[get_session] = fake_override_get_session
    try:
        client = TestClient(app)

        admin_token = issue_auth_session(
            {"id": "admin-1", "email": "admin@local", "tenant_id": "local", "roles": ["admin"]}
        )["access_token"]
        member_token = issue_auth_session(
            {"id": "user-1", "email": "user@local", "tenant_id": "local", "roles": ["member"]}
        )["access_token"]

        # Member cannot call admin mutation endpoint
        forbidden = client.put(
            "/api/admin/models/gpt-5.6-sol",
            headers={"Authorization": f"Bearer {member_token}"},
            json={"access_tier": "admin"},
        )
        assert forbidden.status_code == 403

        # Admin adds private flagship model
        added = client.put(
            "/api/admin/models/gpt-5.6-sol",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "display_name": "GPT-5.6 Sol 旗舰",
                "description": "High-reasoning flagship",
                "access_tier": "admin",
                "is_default": False,
                "enabled": True,
                "sort_order": 20,
            },
        )
        assert added.status_code == 200
        assert added.json()["model"]["access_tier"] == "admin"

        # Guest / Member only see public default model
        guest_avail = client.get("/api/models/available")
        assert guest_avail.status_code == 200
        assert [m["model_id"] for m in guest_avail.json()["models"]] == [settings.MODEL_ID]

        member_avail = client.get(
            "/api/models/available",
            headers={"Authorization": f"Bearer {member_token}"},
        )
        assert member_avail.status_code == 200
        assert [m["model_id"] for m in member_avail.json()["models"]] == [settings.MODEL_ID]

        # Admin sees both default & private model
        admin_avail = client.get(
            "/api/models/available",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert admin_avail.status_code == 200
        admin_ids = [m["model_id"] for m in admin_avail.json()["models"]]
        assert set(admin_ids) == {settings.MODEL_ID, "gpt-5.6-sol"}
        assert admin_avail.json()["is_admin"] is True

        # Cannot delete default model
        del_def = client.delete(
            f"/api/admin/models/{settings.MODEL_ID}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert del_def.status_code == 400

        # Can delete custom admin model
        del_ok = client.delete(
            "/api/admin/models/gpt-5.6-sol",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert del_ok.status_code == 200
    finally:
        app.dependency_overrides.clear()


def test_ondemand_kits_catalog_and_real_cli_validation() -> None:
    kits_led, doc_led = build_ondemand_kits_guidance(
        "LED 显示屏箱体五层硬件结构爆炸拆解（面罩/灯板模组/接收卡/电源/压铸铝箱体）"
    )
    assert "cad" in kits_led
    assert "electronics" in kits_led
    assert "THREE.Electronics.PcbBoardGeometry" in doc_led
    assert "THREE.CSG.subtract" in doc_led

    kits_gear, doc_gear = build_ondemand_kits_guidance("行星齿轮减速箱机械装配图")
    assert "mechanical" in kits_gear
    assert "THREE.Mechanical.SpurGearGeometry" in doc_gear

    if not is_cli_available():
        pytest.skip("three-live-cli unavailable on host")

    combined_kit_scene = """
const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.2);
const key = new THREE.DirectionalLight(0xffffff, 1.35);
key.position.set(6, 12, 8);
scene.add(hemi, key);

const frameMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.35 });
const pcbMat = new THREE.MeshStandardMaterial({ color: 0x059669, metalness: 0.1, roughness: 0.45 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.25 });

const outer = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.2), frameMat);
const hole = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.4), frameMat);
const chassis = THREE.CSG.subtract(outer, hole);
chassis.name = "die_cast_frame";
chassis.position.set(0, 1.0, 0);
chassis.userData.label = "压铸铝箱体";
chassis.userData.explodeOffset = [0, 0, -0.8];
scene.add(chassis);

const pcb = new THREE.Mesh(
  new THREE.Electronics.PcbBoardGeometry({ width: 0.72, length: 0.72, thickness: 0.02, cornerRadius: 0.02 }),
  pcbMat
);
pcb.name = "receiver_pcb";
pcb.rotation.x = Math.PI / 2;
pcb.position.set(0, 1.0, 0.12);
pcb.userData.label = "接收控制卡";
pcb.userData.explodeOffset = [0, 0, 0.5];
scene.add(pcb);

const heatsink = new THREE.Mesh(
  new THREE.Electronics.HeatsinkGeometry({ width: 0.4, depth: 0.4, baseThickness: 0.02, finHeight: 0.08, finCount: 9 }),
  metalMat
);
heatsink.name = "psu_heatsink";
heatsink.rotation.x = -Math.PI / 2;
heatsink.position.set(0, 1.0, -0.15);
heatsink.userData.label = "散热鳍片";
heatsink.userData.explodeOffset = [0, 0, -1.2];
scene.add(heatsink);

const bolt = new THREE.Mesh(new THREE.Mechanical.BoltGeometry({ diameter: 0.04, length: 0.12 }), metalMat);
bolt.name = "fastener_bolt";
bolt.position.set(0.55, 1.55, 0.05);
scene.add(bolt);
""".strip()

    cli_res = asyncio.run(validate_scene(combined_kit_scene))
    assert cli_res["available"] is True
    assert cli_res["ok"] is True
    assert cli_res["errors"] == []
    assert cli_res["summary"].get("meshCount", 0) >= 4


def test_repair_three_live_preserves_kits_and_flags_matrix4_setposition(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from langchain_core.messages import HumanMessage
    from app.agents import three_live_agent

    captured: list[Any] = []

    class _MockRepairLLM:
        async def ainvoke(self, messages: Any) -> Any:
            captured.append(messages)
            return type(
                "Resp",
                (),
                {
                    "content": (
                        "<design_concept>Fixed PatternInstancer</design_concept>"
                        "<code>const pcb = new THREE.Mesh(new THREE.Electronics.PcbBoardGeometry({ scale: 15 }), "
                        "new THREE.MeshStandardMaterial({ color: 0x059669 })); scene.add(pcb);</code>"
                    )
                },
            )()

    monkeypatch.setattr(three_live_agent, "create_llm_for_agent", lambda *_args, **_kwargs: _MockRepairLLM())

    failed_code = """
const pcb = new THREE.Mesh(new THREE.Electronics.PcbBoardGeometry({ scale: 15 }), new THREE.MeshStandardMaterial({ color: 0x059669 }));
const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xffffff }), 2);
const dummyMatrix = new THREE.Matrix4();
dummyMatrix.setPosition(0, 0.2, 0);
inst.setMatrixAt(0, dummyMatrix);
scene.add(pcb, inst);
""".strip()

    state: dict[str, Any] = {
        "messages": [HumanMessage(content="@3d LED 显示屏模组爆炸图")],
    }
    repaired = asyncio.run(
        three_live_agent.repair_three_live_scene_with_llm(
            state,
            failed_code,
            ["[TL100] Three.js script error: TypeError: not a callable function"],
            [],
        )
    )
    assert "THREE.Electronics.PcbBoardGeometry" in repaired
    assert len(captured) == 1
    system_prompt_sent = str(captured[0][0].content)
    repair_human_sent = str(captured[0][1].content)
    assert "THREE.Electronics.PcbBoardGeometry" in system_prompt_sent
    assert "THREE.Matrix4.setPosition() does NOT exist" in repair_human_sent
    assert "THREE.PatternInstancer" in repair_human_sent
    assert "Preserve existing Three-Live engineering kit calls" in repair_human_sent


def test_repair_three_live_common_typos_and_design_optimization() -> None:
    from app.agents.design_agent import optimize_diagram_design
    from app.services.output_repair import repair_output, repair_three_live_common_typos

    sample = (
        '// color comment: 0f43f5e should stay untouched\n'
        'const hemi = new THREE.HemisphereLight(0xffffff, 0e2e8f0, 1.2);\n'
        'const labelStr = "0f43f5e";\n'
        'const validBin = 0b10101;\n'
        'const validOct = 0o12345;\n'
        'const validExp = 0e12345;\n'
        'const validDec = 0123456;\n'
        'const validHex = 0xf43f5e;\n'
        'const powerOutMat = new THREE.MeshStandardMaterial({ color: 0f43f5e, roughness: 0.3 });\n'
        'const powerBox = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), powerOutMat);\n'
        'powerBox.position.set(0, 0.2, 0);\n'
        'powerBox.userData.label = "电源模块";\n'
        'scene.add(hemi, powerBox);\n'
    )
    repaired, rules = repair_three_live_common_typos(sample)
    assert rules == ["three_live.fix_hex_literal_typo"]
    assert "// color comment: 0f43f5e should stay untouched" in repaired
    assert 'const labelStr = "0f43f5e";' in repaired
    assert "const validBin = 0b10101;" in repaired
    assert "const validOct = 0o12345;" in repaired
    assert "const validExp = 0e12345;" in repaired
    assert "const validDec = 0123456;" in repaired
    assert "const validHex = 0xf43f5e;" in repaired
    assert "(0xffffff, 0xe2e8f0, 1.2)" in repaired
    assert "{ color: 0xf43f5e, roughness: 0.3 }" in repaired

    designed, design_rules, design_status = optimize_diagram_design("three_live", sample)
    assert design_status == "optimized"
    assert "three_live.fix_hex_literal_typo" in design_rules
    assert "{ color: 0xf43f5e, roughness: 0.3 }" in designed

    repaired_out = repair_output("three_live", sample)
    assert repaired_out["ok"] is True

    if is_cli_available():
        cli_res = asyncio.run(validate_scene(designed))
        assert cli_res["ok"] is True, cli_res["errors"]


def test_three_live_teardown_prompt_contract() -> None:
    from app.agents.three_live_agent import SYSTEM_PROMPT

    for token in (
        "const SPEC = {",
        ">= 0.002m",
        "CylinderGeometry(2.6, 2.8, 0.06)",
        "groundBase",
        "y = 0",
        "0xe3562a",
        "#e3562a",
        "0x0f766e",
        "0x15803d",
        "0x64748b",
        "scene.userData.teardown",
        'cutaway = "shell"',
        "X-RAY",
        "Nothing Dead-Still",
        "scene.userData.animate",
    ):
        assert token in SYSTEM_PROMPT, f"Missing Teardown contract token: {token}"


def test_repair_three_live_preserves_teardown_and_cutaway_metadata(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from langchain_core.messages import HumanMessage
    from app.agents import three_live_agent

    captured: list[Any] = []

    class _MockRepairLLM:
        async def ainvoke(self, messages: Any) -> Any:
            captured.append(messages)
            return type(
                "Resp",
                (),
                {
                    "content": (
                        "<design_concept>Preserved teardown metadata</design_concept>"
                        "<code>scene.userData.teardown = { code: 'TD-01' };</code>"
                    )
                },
            )()

    monkeypatch.setattr(three_live_agent, "create_llm_for_agent", lambda *_args, **_kwargs: _MockRepairLLM())

    asyncio.run(
        three_live_agent.repair_three_live_scene_with_llm(
            {"messages": [HumanMessage(content="@3d 伺服执行器拆解")]},
            "const SPEC = { stroke: 0.18 };",
            ["[TL303] Bounds check"],
            [],
        )
    )
    assert len(captured) == 1
    repair_human_sent = str(captured[0][1].content)
    for token in (
        "scene.userData.teardown",
        "part.userData.cutaway",
        'cutaway = "shell"',
        "const SPEC",
        "scene.userData.animate",
        "0xe3562a",
        "y = 0",
    ):
        assert token in repair_human_sent, f"Missing repair preservation token: {token}"


def test_stream_loop_guard_separates_token_chunks_from_control_events() -> None:
    from app.services.runtime_guard_service import RuntimeGuardError, StreamLoopGuard

    guard = StreamLoopGuard(max_events=100, max_agent_repeats=5, max_token_chunks=60000)
    guard.observe_event({"event": "on_chain_start", "name": "router"})
    for _ in range(10000):
        guard.observe_event({"event": "on_chat_model_stream", "name": "ChatOpenAI"})
    guard.observe_event({"event": "on_chain_end", "name": "router"})

    assert guard.token_chunk_count == 10000
    assert guard.control_event_count == 2
    assert guard.event_count == 10002

    control_guard = StreamLoopGuard(max_events=2, max_agent_repeats=5, max_token_chunks=100)
    control_guard.observe_event({"event": "on_chain_start", "name": "router"})
    control_guard.observe_event({"event": "on_chat_model_stream", "name": "ChatOpenAI"})
    control_guard.observe_event({"event": "on_chain_end", "name": "router"})
    with pytest.raises(RuntimeGuardError, match="Agent stream event limit exceeded"):
        control_guard.observe_event({"event": "on_chain_stream", "name": "router"})

    token_guard = StreamLoopGuard(max_events=100, max_agent_repeats=5, max_token_chunks=3)
    for _ in range(3):
        token_guard.observe_event({"event": "on_chat_model_stream", "name": "ChatOpenAI"})
    with pytest.raises(RuntimeGuardError, match="Agent token stream chunk limit exceeded"):
        token_guard.observe_event({"event": "on_chat_model_stream", "name": "ChatOpenAI"})


def test_upstream_model_filter_excludes_non_chat_endpoints(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.core import llm as llm_module

    assert llm_module.is_chat_capable_model_id("gpt-6-luna") is True
    assert llm_module.is_chat_capable_model_id("gpt-6.2-sol") is True
    assert llm_module.is_chat_capable_model_id("kimi-k3.1-pro") is True
    assert llm_module.is_chat_capable_model_id("gemini-3.8-flash-high") is True

    assert llm_module.is_chat_capable_model_id("gpt-image-2.6") is False
    assert llm_module.is_chat_capable_model_id("gemini-3.8-flash-tts") is False
    assert llm_module.is_chat_capable_model_id("gpt-live-1.1") is False
    assert llm_module.is_chat_capable_model_id("text-embedding-3-large") is False
    assert llm_module.is_chat_capable_model_id("tts-1") is False

    monkeypatch.setitem(
        llm_module._MODEL_CATALOG_CACHE,
        "at",
        float("inf"),
    )
    monkeypatch.setitem(
        llm_module._MODEL_CATALOG_CACHE,
        "models",
        [
            "gemini-3.8-flash-high",
            "gemini-3.8-flash-tts",
            "gpt-6-luna",
            "gpt-6.2-sol",
            "gpt-image-2.6",
            "gpt-live-1.1",
            "kimi-k3.1-pro",
        ],
    )
    result = asyncio.run(llm_module.list_available_models())
    assert "gpt-6-luna" in result["models"]
    assert "kimi-k3.1-pro" in result["models"]
    assert "gpt-image-2.6" not in result["models"]
    assert "gemini-3.8-flash-tts" not in result["models"]
    assert "gpt-live-1.1" not in result["models"]
    assert set(result["filtered_non_chat_models"]) >= {
        "gpt-image-2.6",
        "gemini-3.8-flash-tts",
        "gpt-live-1.1",
    }


