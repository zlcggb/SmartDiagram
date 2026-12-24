"""Unified runtime AI quota enforcement and usage recording."""

from __future__ import annotations

from typing import Any
from uuid import uuid4

from fastapi import HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.tenant import User
from app.services.budget_service import evaluate_tenant_budget
from app.services.guest_quota_service import (
    consume_guest_ai_quota,
    consume_guest_popup_book_quota,
    consume_guest_sliding_limit,
    get_guest_ai_quota_status,
    get_guest_popup_book_quota_status,
)
from app.services.guest_quota_settings_service import (
    evaluate_guest_budget,
    get_guest_quota_settings,
)
from app.services.guest_usage_service import record_guest_ai_usage
from app.services.identity_service import ResolvedIdentity
from app.services.model_usage_service import (
    calculate_model_usage_cost,
    persist_model_usage_event,
    resolve_model_pricing,
)
from app.services.permission_service import permission_context_from_identity
from app.services.user_quota_service import evaluate_user_budget

USER_CALL_LIMIT_REASONS = {
    "user_daily_call_quota_exceeded",
    "user_popup_daily_limit_exceeded",
}


def extract_client_ip(request: Request) -> str:
    """Resolve client IP, preferring the first x-forwarded-for address."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        first = forwarded.split(",", 1)[0].strip()
        if first:
            return first
    if request.client and request.client.host:
        return request.client.host.strip() or "unknown"
    return "unknown"


async def enforce_ai_quota(
    session: AsyncSession,
    *,
    identity: ResolvedIdentity,
    client_ip: str,
    source: str,
    estimated_tokens: int = 2000,
    estimated_cost: float = 0.0,
    is_popup_book: bool = False,
    consume_call: bool = True,
) -> dict[str, Any]:
    """Enforce guest or registered-user quota limits before an AI operation."""
    runtime_guard = {
        "estimated_total_tokens": max(0, int(estimated_tokens)),
        "estimated_cost": max(0.0, float(estimated_cost)),
    }

    if identity.kind == "guest":
        guest_id = str(identity.guest_id or "").strip()
        if not guest_id:
            raise HTTPException(status_code=401, detail="guest_identity_missing")

        quota_settings = await get_guest_quota_settings(session)
        if is_popup_book:
            if consume_call:
                call_status = await consume_guest_popup_book_quota(
                    guest_id,
                    client_ip,
                    quota_settings=quota_settings,
                )
                if not call_status["allowed"]:
                    raise HTTPException(
                        status_code=429,
                        detail={"reason": "guest_popup_quota_exhausted", **call_status},
                    )
            else:
                call_status = await get_guest_popup_book_quota_status(
                    guest_id,
                    client_ip,
                    quota_settings=quota_settings,
                )
                if call_status["exhausted"]:
                    raise HTTPException(
                        status_code=429,
                        detail={"reason": "guest_popup_quota_exhausted", **call_status},
                    )
                plan_limit = max(5, int(quota_settings.get("popup_book_max_uses_per_guest") or 1) * 4)
                window_seconds = int(quota_settings.get("window_seconds") or settings.GUEST_AI_WINDOW_SECONDS)
                allowed_plan = await consume_guest_sliding_limit(
                    f"smartdiagram:guest:popup_plan:{guest_id}",
                    plan_limit,
                    window_seconds,
                )
                if not allowed_plan:
                    raise HTTPException(
                        status_code=429,
                        detail={
                            "reason": "guest_popup_plan_rate_limited",
                            "limit": plan_limit,
                            "window_seconds": window_seconds,
                        },
                    )
        else:
            if consume_call:
                call_status = await consume_guest_ai_quota(
                    guest_id,
                    client_ip,
                    quota_settings=quota_settings,
                )
                if not call_status["allowed"]:
                    raise HTTPException(
                        status_code=429,
                        detail={"reason": "guest_quota_exhausted", **call_status},
                    )
            else:
                call_status = await get_guest_ai_quota_status(
                    guest_id,
                    client_ip,
                    quota_settings=quota_settings,
                )

        guest_budget = await evaluate_guest_budget(
            session,
            guest_id,
            runtime_guard,
            quota_settings,
        )
        if not guest_budget["allowed"]:
            raise HTTPException(status_code=402, detail=guest_budget)

        return {
            "allowed": True,
            "kind": "guest",
            "source": source,
            "quota_settings": quota_settings,
            "call_quota": call_status,
            "budget": guest_budget,
        }

    permission_context = permission_context_from_identity(identity, {})
    tenant_budget = await evaluate_tenant_budget(session, permission_context, runtime_guard)
    if not tenant_budget["allowed"]:
        raise HTTPException(status_code=402, detail=tenant_budget)

    user_id = str(permission_context.get("user_id") or "")
    user_budget: dict[str, Any] | None = None
    if user_id:
        db_user = await session.get(User, user_id)
        if db_user:
            user_budget = await evaluate_user_budget(
                session,
                db_user,
                runtime_guard,
                is_popup_book=is_popup_book,
                check_only=not consume_call,
            )
            if not user_budget["allowed"]:
                reason = str(user_budget.get("reason") or "")
                status_code = 429 if reason in USER_CALL_LIMIT_REASONS else 402
                raise HTTPException(status_code=status_code, detail=user_budget)

    return {
        "allowed": True,
        "kind": "user",
        "source": source,
        "tenant_budget": tenant_budget,
        "user_budget": user_budget,
    }


async def record_ai_usage_event(
    session: AsyncSession,
    *,
    identity: ResolvedIdentity,
    client_ip: str,
    source: str,
    stage: str,
    model: str,
    route: str = "",
    project_id: str | None = None,
    input_tokens: int = 0,
    output_tokens: int = 0,
    total_tokens: int = 0,
    output_summary: str = "",
) -> None:
    """Persist priced AI usage event to guest or registered-user ledger."""
    pricing = await resolve_model_pricing(session, settings.MODEL_USAGE_PRICING_JSON)
    safe_input = max(0, int(input_tokens))
    safe_output = max(0, int(output_tokens))
    safe_total = max(0, int(total_tokens)) or (safe_input + safe_output)
    cost_info = calculate_model_usage_cost(
        model=model,
        input_tokens=safe_input,
        output_tokens=safe_output,
        cached_tokens=0,
        pricing=pricing,
    )
    estimated_cost = float(cost_info["estimated_cost"] or 0.0)

    if identity.kind == "guest":
        guest_id = str(identity.guest_id or "").strip()
        if not guest_id:
            return
        await record_guest_ai_usage(
            session,
            guest_id=guest_id,
            ip=client_ip,
            source=source,
            route=route or f"{source}:{stage}",
            estimated_total_tokens=safe_total,
            estimated_cost=estimated_cost,
        )
        return

    user = identity.user or {}
    tenant_id = str(user.get("tenant_id") or "default")
    user_id = str(user.get("id") or user.get("user_id") or "")
    if not user_id:
        return
    await persist_model_usage_event(
        session,
        tenant_id=tenant_id,
        user_id=user_id,
        pricing=pricing,
        payload={
            "external_event_id": f"{source}:{stage}:{uuid4().hex}",
            "project_id": project_id,
            "source": source,
            "stage": stage,
            "model": model,
            "status": "succeeded",
            "input_tokens": safe_input,
            "output_tokens": safe_output,
            "total_tokens": safe_total,
            "usage_available": bool(safe_total > 0 or safe_input > 0 or safe_output > 0),
            "output_summary": output_summary,
        },
    )
