"""Validator Agent for deterministic diagram output checks and Phase B Three-Live QA."""

import json
import re
from typing import Any

from langchain_core.messages import AIMessage

from app.core.config import settings
from app.core.logger import logger
from app.services.output_validation import validate_output
from app.state.state import AgentState


CODE_BLOCK_RE = re.compile(r"<code>(.*?)</code>", re.DOTALL | re.IGNORECASE)
JS_FENCE_BLOCK_RE = re.compile(r"```(?:javascript|js)\b\s*([\s\S]*?)```", re.IGNORECASE)


def extract_final_code_from_state(state: AgentState) -> str:
    """Extract the latest diagram code emitted by a chart agent."""

    for message in reversed(list(state.get("messages", []))):
        if not isinstance(message, AIMessage):
            continue
        content = str(message.content or "")
        matches = CODE_BLOCK_RE.findall(content)
        if matches:
            return matches[-1].strip()
        fence_matches = JS_FENCE_BLOCK_RE.findall(content)
        if fence_matches:
            return fence_matches[-1].strip()
    return ""


async def _run_three_live_phase_b_qa(
    state: AgentState,
    code: str,
    validation: dict[str, Any],
    memory_context: dict[str, Any],
    permission_context: dict[str, Any],
) -> tuple[dict[str, Any], list[dict[str, Any]], list[dict[str, Any]]]:
    """Run optional headless three-live-cli validation and 4-view VLM inspection."""

    from app.services.three_live_cli_service import (
        ThreeLiveCliError,
        render_quad_view,
        validate_scene,
    )

    errors = list(validation.get("errors") or [])
    warnings = list(validation.get("warnings") or [])
    extra_audit_events: list[dict[str, Any]] = []
    extra_tool_calls: list[dict[str, Any]] = []
    three_live_qa: dict[str, Any] = dict(memory_context.get("three_live_qa") or {})
    three_live_qa.setdefault("llm_repair_attempted", False)

    cli_available = False
    try:
        cli_result = await validate_scene(
            code,
            timeout_seconds=settings.THREE_LIVE_CLI_TIMEOUT_SECONDS,
        )
        cli_available = bool(cli_result.get("available"))
        cli_errors = [
            str(item) for item in (cli_result.get("errors") or []) if str(item).strip()
        ]
        cli_warnings = [
            str(item) for item in (cli_result.get("warnings") or []) if str(item).strip()
        ]
        if cli_available:
            errors.extend(cli_errors)
            warnings.extend(cli_warnings)
            cli_ok = bool(cli_result.get("ok", not cli_errors)) and not cli_errors
        else:
            cli_ok = True
            if cli_warnings:
                warnings.extend(cli_warnings)
            else:
                warnings.append("Three-Live CLI binary is unavailable; CLI validation skipped.")

        three_live_qa["cli"] = {
            "available": cli_available,
            "ok": cli_ok,
            "errors": cli_errors,
            "warnings": cli_warnings,
            "diagnostics": cli_result.get("diagnostics") or [],
            "summary": cli_result.get("summary") or "",
            "duration_ms": cli_result.get("duration_ms"),
        }
        raw_summary = cli_result.get("summary")
        if isinstance(raw_summary, dict):
            summary_text = json.dumps(raw_summary, ensure_ascii=False) if raw_summary else ""
        else:
            summary_text = str(raw_summary or "").strip()

        extra_tool_calls.append(
            {
                "tool_name": "three_live_cli.validate",
                "status": ("succeeded" if cli_ok else "failed") if cli_available else "skipped",
                "input_summary": f"bytes={len(code.encode('utf-8'))}",
                "output_summary": (
                    (summary_text or ("ok" if cli_ok else "; ".join(cli_errors[:2])))
                    if cli_available
                    else "cli unavailable"
                ),
            }
        )
        extra_audit_events.append(
            {
                "type": "validator.three_live_cli.checked",
                "actor_user_id": permission_context.get("user_id"),
                "tenant_id": permission_context.get("tenant_id"),
                "project_id": permission_context.get("project_id"),
                "message": "Validator Agent ran Three-Live CLI validation.",
                "metadata": three_live_qa["cli"],
            }
        )
    except (ThreeLiveCliError, Exception) as exc:
        logger.warning(f"Three-Live CLI validation degraded with warning: {exc}")
        warnings.append(f"Three-Live CLI validation skipped: {exc}")
        three_live_qa["cli"] = {"available": False, "ok": True, "errors": [], "warnings": [str(exc)]}
        extra_tool_calls.append(
            {
                "tool_name": "three_live_cli.validate",
                "status": "skipped",
                "input_summary": f"bytes={len(code.encode('utf-8'))}",
                "output_summary": f"degraded: {exc}",
            }
        )

    if cli_available and not errors and settings.THREE_LIVE_VLM_CHECK_ENABLED:
        try:
            from app.agents.three_live_agent import review_quad_view_with_vlm

            quad_png_bytes, render_meta = await render_quad_view(
                code,
                timeout_seconds=settings.THREE_LIVE_CLI_TIMEOUT_SECONDS,
            )
            extra_tool_calls.append(
                {
                    "tool_name": "three_live_cli.render_quad",
                    "status": "succeeded",
                    "input_summary": "view=quad, 1024x1024",
                    "output_summary": f"bytes={len(quad_png_bytes)}",
                }
            )
            vlm_result = await review_quad_view_with_vlm(state, code, quad_png_bytes)
            vlm_issues = [
                item for item in (vlm_result.get("issues") or []) if isinstance(item, dict)
            ]
            blocking_messages: list[str] = []
            for issue in vlm_issues:
                severity = str(issue.get("severity") or "warning").lower()
                issue_type = str(issue.get("type") or "spatial").strip().lower()
                mesh_name = str(issue.get("mesh") or "").strip()
                desc = str(issue.get("description") or "").strip()
                formatted = (
                    f"[VLM_{issue_type.upper()}] ({mesh_name}) {desc}"
                    if mesh_name
                    else f"[VLM_{issue_type.upper()}] {desc}"
                ).strip()
                # Headless CLI renders with a fixed [0, 2, 5] camera, whereas the Web
                # <three-live> viewport auto-fits camera distance to the full bounding box.
                # Downgrade VLM "framing" notes to non-blocking warnings so valid taller/wider
                # assemblies never trigger a redundant full-script LLM rewrite.
                if severity in {"blocking", "error", "high", "critical"} and issue_type != "framing":
                    blocking_messages.append(formatted)
                else:
                    warnings.append(formatted)

            if not vlm_result.get("ok", True) and not blocking_messages:
                has_non_framing_vlm_issue = any(
                    str(item.get("type") or "").strip().lower() != "framing"
                    and str(item.get("severity") or "").strip().lower()
                    in {"blocking", "error", "high", "critical"}
                    for item in vlm_issues
                )
                if has_non_framing_vlm_issue or not vlm_issues:
                    blocking_messages.append(
                        f"[VLM_SPATIAL] {vlm_result.get('summary') or 'Quad-view VLM check failed.'}"
                    )

            errors.extend(blocking_messages)
            vlm_ok = not blocking_messages
            three_live_qa["render"] = render_meta
            three_live_qa["vlm"] = {
                "ok": vlm_ok,
                "issues": vlm_issues,
                "summary": vlm_result.get("summary") or "",
            }
            extra_tool_calls.append(
                {
                    "tool_name": "three_live.vlm_review",
                    "status": "succeeded" if vlm_ok else "failed",
                    "input_summary": f"png_bytes={len(quad_png_bytes)}",
                    "output_summary": (
                        vlm_result.get("summary")
                        or ("ok" if vlm_ok else "; ".join(blocking_messages[:2]))
                    ),
                }
            )
            extra_audit_events.append(
                {
                    "type": "validator.three_live_vlm.checked",
                    "actor_user_id": permission_context.get("user_id"),
                    "tenant_id": permission_context.get("tenant_id"),
                    "project_id": permission_context.get("project_id"),
                    "message": "Validator Agent completed 4-view VLM inspection.",
                    "metadata": three_live_qa["vlm"],
                }
            )
        except (ThreeLiveCliError, Exception) as exc:
            logger.warning(f"Three-Live VLM check degraded with warning: {exc}")
            warnings.append(f"Three-Live VLM check skipped: {exc}")
            three_live_qa["vlm"] = {"ok": True, "issues": [], "summary": f"degraded: {exc}"}
            extra_tool_calls.append(
                {
                    "tool_name": "three_live.vlm_review",
                    "status": "skipped",
                    "input_summary": "view=quad",
                    "output_summary": f"degraded: {exc}",
                }
            )

    memory_context["three_live_qa"] = three_live_qa
    hard_blocked = (not validation.get("ok", True)) and (not validation.get("repairable", True))
    updated_validation = {
        **validation,
        "ok": not errors,
        "errors": errors,
        "warnings": warnings,
        "repairable": False if hard_blocked else bool(errors),
    }
    return updated_validation, extra_audit_events, extra_tool_calls


async def validator_agent_node(state: AgentState) -> dict:
    """Validate the final generated diagram payload and optional Phase B Three-Live QA."""

    engine = state.get("engine_type") or state.get("current_engine") or ""
    code = extract_final_code_from_state(state)
    validation: dict[str, Any] = dict(validate_output(engine, code))
    memory_context = dict(state.get("memory_context", {}) or {})
    permission_context = state.get("permission_context", {}) or {}
    extra_audit_events: list[dict[str, Any]] = []
    extra_tool_calls: list[dict[str, Any]] = []

    if engine == "three_live" and validation["ok"] and settings.THREE_LIVE_CLI_ENABLED:
        validation, extra_audit_events, extra_tool_calls = await _run_three_live_phase_b_qa(
            state=state,
            code=code,
            validation=validation,
            memory_context=memory_context,
            permission_context=permission_context,
        )

    validation_event = {"type": "validation", **validation}
    memory_context["validation"] = {
        "status": "passed" if validation["ok"] else "failed",
        "code_present": bool(code),
        "result": validation_event,
    }

    return {
        "memory_context": memory_context,
        "validation_errors": [
            {
                "code": "output.validation",
                "message": message,
                "severity": "error",
                "repairable": validation["repairable"],
            }
            for message in validation["errors"]
        ],
        "audit_events": [
            *extra_audit_events,
            {
                "type": "validator.output.checked",
                "actor_user_id": permission_context.get("user_id"),
                "tenant_id": permission_context.get("tenant_id"),
                "project_id": permission_context.get("project_id"),
                "message": "Validator Agent checked generated diagram output.",
                "metadata": validation_event,
            },
        ],
        "tool_calls": [
            *extra_tool_calls,
            {
                "tool_name": "validator.output",
                "status": "succeeded" if validation["ok"] else "failed",
                "input_summary": f"engine={engine or 'unknown'}",
                "output_summary": "ok" if validation["ok"] else "; ".join(validation["errors"][:2]),
            },
        ],
    }
