"""Repair Agent for deterministic output correction and Phase B Three-Live repair."""

from typing import Any

from langchain_core.messages import AIMessage

from app.agents.validator_agent import extract_final_code_from_state
from app.core.config import settings
from app.core.logger import logger
from app.services.output_repair import repair_output, repair_three_live_common_typos, strip_three_live_wrappers
from app.services.output_validation import validate_output
from app.state.state import AgentState


def _build_skipped_security_result(
    engine: str,
    prior_validation: dict[str, Any],
    memory_context: dict[str, Any],
    permission_context: dict[str, Any],
    existing_validation_errors: list[Any],
) -> dict[str, Any]:
    errors = list(prior_validation.get("errors") or [])
    memory_context["repair"] = {
        "status": "failed",
        "engine_type": engine,
        "repaired": False,
        "applied_rules": [],
        "errors": errors,
        "validation": prior_validation,
        "repaired_code": "",
        "note": "Repair skipped because validation marked output non-repairable.",
    }
    return {
        "memory_context": memory_context,
        "validation_errors": existing_validation_errors,
        "audit_events": [
            {
                "type": "repair.output.checked",
                "actor_user_id": permission_context.get("user_id"),
                "tenant_id": permission_context.get("tenant_id"),
                "project_id": permission_context.get("project_id"),
                "message": "Repair Agent skipped non-repairable output.",
                "metadata": {
                    "status": "failed",
                    "engine_type": engine,
                    "repaired": False,
                    "applied_rules": [],
                    "validation": prior_validation,
                    "errors": errors,
                },
            }
        ],
        "tool_calls": [
            {
                "tool_name": "repair.output",
                "status": "failed",
                "input_summary": f"engine={engine or 'unknown'}",
                "output_summary": "; ".join(errors[:2]) or "non-repairable block",
            }
        ],
    }


async def _attempt_three_live_llm_repair(
    state: AgentState,
    candidate_code: str,
    three_live_qa: dict[str, Any],
    permission_context: dict[str, Any],
) -> tuple[bool, str, dict[str, Any], list[dict[str, Any]], list[dict[str, Any]]]:
    """Run at most 1 targeted LLM repair round for Three-Live CLI/VLM issues."""

    from app.agents.three_live_agent import repair_three_live_scene_with_llm
    from app.services.three_live_cli_service import ThreeLiveCliError, validate_scene

    cli_qa = three_live_qa.get("cli") if isinstance(three_live_qa.get("cli"), dict) else {}
    vlm_qa = three_live_qa.get("vlm") if isinstance(three_live_qa.get("vlm"), dict) else {}
    cli_errors = [str(e) for e in (cli_qa.get("errors") or []) if str(e).strip()]
    vlm_issues = [item for item in (vlm_qa.get("issues") or []) if isinstance(item, dict)]

    three_live_qa["llm_repair_attempted"] = True
    extra_audit_events: list[dict[str, Any]] = []
    extra_tool_calls: list[dict[str, Any]] = []

    try:
        llm_code = await repair_three_live_scene_with_llm(
            state=state,
            failed_code=candidate_code,
            cli_errors=cli_errors,
            vlm_issues=vlm_issues,
        )
        llm_code, _ = strip_three_live_wrappers(llm_code)
        llm_code, _ = repair_three_live_common_typos(llm_code)
    except Exception as exc:
        logger.warning(f"Three-Live LLM repair failed: {exc}")
        recheck = {
            "ok": False,
            "engine_type": "three_live",
            "errors": cli_errors + [f"Three-Live LLM repair invocation failed: {exc}"],
            "warnings": [],
            "repairable": True,
        }
        extra_tool_calls.append(
            {
                "tool_name": "repair.three_live_llm",
                "status": "failed",
                "input_summary": f"cli_errors={len(cli_errors)}, vlm_issues={len(vlm_issues)}",
                "output_summary": f"error: {exc}",
            }
        )
        extra_audit_events.append(
            {
                "type": "repair.three_live_llm.checked",
                "actor_user_id": permission_context.get("user_id"),
                "tenant_id": permission_context.get("tenant_id"),
                "project_id": permission_context.get("project_id"),
                "message": "Three-Live LLM targeted repair failed during invocation.",
                "metadata": {"ok": False, "error": str(exc)},
            }
        )
        return False, candidate_code, recheck, extra_audit_events, extra_tool_calls

    static_recheck: dict[str, Any] = dict(validate_output("three_live", llm_code))
    recheck_errors = list(static_recheck.get("errors") or [])
    recheck_warnings = list(static_recheck.get("warnings") or [])

    if static_recheck["ok"]:
        try:
            cli_recheck = await validate_scene(
                llm_code,
                timeout_seconds=settings.THREE_LIVE_CLI_TIMEOUT_SECONDS,
            )
            if cli_recheck.get("available"):
                recheck_errors.extend(
                    str(item) for item in (cli_recheck.get("errors") or []) if str(item).strip()
                )
                recheck_warnings.extend(
                    str(item) for item in (cli_recheck.get("warnings") or []) if str(item).strip()
                )
                three_live_qa["cli_recheck"] = cli_recheck
        except (ThreeLiveCliError, Exception) as exc:
            logger.warning(f"Three-Live CLI recheck after LLM repair degraded: {exc}")
            recheck_warnings.append(f"Three-Live CLI recheck skipped: {exc}")

    recheck_ok = not recheck_errors
    hard_blocked = (not static_recheck.get("ok", True)) and (
        not static_recheck.get("repairable", True)
    )
    final_recheck = {
        **static_recheck,
        "ok": recheck_ok,
        "errors": recheck_errors,
        "warnings": recheck_warnings,
        "repairable": False if hard_blocked else bool(recheck_errors),
    }
    extra_tool_calls.append(
        {
            "tool_name": "repair.three_live_llm",
            "status": "succeeded" if recheck_ok else "failed",
            "input_summary": f"cli_errors={len(cli_errors)}, vlm_issues={len(vlm_issues)}",
            "output_summary": "ok" if recheck_ok else "; ".join(recheck_errors[:2]),
        }
    )
    extra_audit_events.append(
        {
            "type": "repair.three_live_llm.checked",
            "actor_user_id": permission_context.get("user_id"),
            "tenant_id": permission_context.get("tenant_id"),
            "project_id": permission_context.get("project_id"),
            "message": "Repair Agent completed targeted Three-Live LLM repair round.",
            "metadata": {
                "ok": recheck_ok,
                "errors": recheck_errors,
                "warnings": recheck_warnings,
            },
        }
    )
    return recheck_ok, llm_code if recheck_ok else candidate_code, final_recheck, extra_audit_events, extra_tool_calls


async def repair_agent_node(state: AgentState) -> dict:
    """Repair common output-structure issues and optional Phase B Three-Live defects."""

    engine = state.get("engine_type") or state.get("current_engine") or ""
    code = extract_final_code_from_state(state)
    memory_context = dict(state.get("memory_context", {}) or {})
    permission_context = state.get("permission_context", {}) or {}
    prior_validation = (memory_context.get("validation") or {}).get("result") or {}

    if (
        prior_validation
        and prior_validation.get("ok") is False
        and prior_validation.get("repairable") is False
    ):
        return _build_skipped_security_result(
            engine=engine,
            prior_validation=prior_validation,
            memory_context=memory_context,
            permission_context=permission_context,
            existing_validation_errors=list(state.get("validation_errors", []) or []),
        )

    repair: dict[str, Any] = dict(repair_output(engine, code))
    repair_validation = repair.get("validation") or {}
    if repair_validation.get("ok") is False and repair_validation.get("repairable") is False:
        return _build_skipped_security_result(
            engine=engine,
            prior_validation=repair_validation,
            memory_context=memory_context,
            permission_context=permission_context,
            existing_validation_errors=list(state.get("validation_errors", []) or []),
        )

    extra_audit_events: list[dict[str, Any]] = []
    extra_tool_calls: list[dict[str, Any]] = []
    three_live_qa = dict(memory_context.get("three_live_qa") or {})
    cli_qa = three_live_qa.get("cli") if isinstance(three_live_qa.get("cli"), dict) else {}
    vlm_qa = three_live_qa.get("vlm") if isinstance(three_live_qa.get("vlm"), dict) else {}
    vlm_issues = [item for item in (vlm_qa.get("issues") or []) if isinstance(item, dict)]
    has_non_framing_vlm_blocking = bool(
        settings.THREE_LIVE_VLM_CHECK_ENABLED
        and (
            any(
                str(item.get("severity") or "").lower() in {"blocking", "error", "high", "critical"}
                and str(item.get("type") or "").strip().lower() != "framing"
                for item in vlm_issues
            )
            or (vlm_qa.get("ok") is False and not vlm_issues)
        )
    )
    has_cli_or_vlm_failure = bool(cli_qa.get("errors")) or has_non_framing_vlm_blocking

    if (
        engine == "three_live"
        and settings.THREE_LIVE_CLI_ENABLED
        and not three_live_qa.get("llm_repair_attempted")
        and has_cli_or_vlm_failure
    ):
        candidate_code = repair["content"] if repair["repaired"] else code
        (
            llm_ok,
            updated_code,
            recheck_validation,
            extra_audit_events,
            extra_tool_calls,
        ) = await _attempt_three_live_llm_repair(
            state=state,
            candidate_code=candidate_code,
            three_live_qa=three_live_qa,
            permission_context=permission_context,
        )
        memory_context["three_live_qa"] = three_live_qa
        if llm_ok:
            applied_rules = list(repair.get("applied_rules") or []) + ["three_live.llm_targeted_repair"]
            repair = {
                "ok": True,
                "repaired": True,
                "engine_type": engine,
                "content": updated_code,
                "applied_rules": list(dict.fromkeys(applied_rules)),
                "validation": recheck_validation,
                "errors": [],
            }
        else:
            combined_errors = list(dict.fromkeys(list(prior_validation.get("errors") or []) + list(recheck_validation.get("errors") or [])))
            repair = {
                "ok": False,
                "repaired": False,
                "engine_type": engine,
                "content": code,
                "applied_rules": list(repair.get("applied_rules") or []),
                "validation": recheck_validation,
                "errors": combined_errors,
            }
    elif not repair["repaired"] and prior_validation.get("ok") is False:
        repair = {
            **repair,
            "ok": False,
            "validation": prior_validation,
            "errors": list(dict.fromkeys(list(repair.get("errors") or []) + list(prior_validation.get("errors") or []))),
        }

    memory_context["repair"] = {
        "status": "repaired" if repair["repaired"] else ("passed" if repair["ok"] else "failed"),
        "engine_type": engine,
        "repaired": repair["repaired"],
        "applied_rules": repair["applied_rules"],
        "errors": repair["errors"],
        "validation": repair["validation"],
        "repaired_code": repair["content"] if repair["repaired"] else "",
        "note": (
            f"Repair Agent applied {len(repair['applied_rules'])} repair rules."
            if repair["repaired"]
            else "Repair Agent did not apply a repair."
        ),
    }
    if repair["repaired"]:
        memory_context["validation"] = {
            "status": "passed",
            "code_present": True,
            "result": {"type": "validation", **repair["validation"]},
            "source": "repair_agent",
        }

    validation_errors_out = (
        []
        if repair["repaired"]
        else (
            [
                {
                    "code": "output.validation",
                    "message": message,
                    "severity": "error",
                    "repairable": bool(repair["validation"].get("repairable", True)),
                }
                for message in repair["errors"]
            ]
            if repair["errors"]
            else list(state.get("validation_errors", []) or [])
        )
    )

    result: dict[str, Any] = {
        "memory_context": memory_context,
        "validation_errors": validation_errors_out,
        "audit_events": [
            *extra_audit_events,
            {
                "type": "repair.output.checked",
                "actor_user_id": permission_context.get("user_id"),
                "tenant_id": permission_context.get("tenant_id"),
                "project_id": permission_context.get("project_id"),
                "message": "Repair Agent evaluated output correction.",
                "metadata": {
                    "status": memory_context["repair"]["status"],
                    "engine_type": engine,
                    "repaired": repair["repaired"],
                    "applied_rules": repair["applied_rules"],
                    "validation": repair["validation"],
                    "errors": repair["errors"],
                },
            },
        ],
        "tool_calls": [
            *extra_tool_calls,
            {
                "tool_name": "repair.output",
                "status": "succeeded" if repair["ok"] else "failed",
                "input_summary": f"engine={engine or 'unknown'}",
                "output_summary": (
                    f"repaired=True, rules={len(repair['applied_rules'])}"
                    if repair["repaired"]
                    else "; ".join(repair["errors"][:2]) or "no repair needed"
                ),
            },
        ],
    }
    if repair["repaired"]:
        result["messages"] = [
            AIMessage(
                content=(
                    "<design_concept>"
                    "Repair Agent corrected output issues."
                    "</design_concept>"
                    f"<code>{repair['content']}</code>"
                )
            )
        ]
    return result
