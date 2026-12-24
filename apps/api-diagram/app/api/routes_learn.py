"""AI Learning Path API routes."""

from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.db import async_session, get_session
from app.core.logger import logger
from app.services.identity_service import (
    ResolvedIdentity,
    enforce_browser_origin,
    require_request_identity,
    resolve_request_identity,
)
from app.services.learn_service import (
    LearnConflictError,
    LearnNotFoundError,
    LearnValidationError,
    TUTOR_SAFE_ERROR_MESSAGE,
    delete_tutor_history,
    generate_quiz,
    get_node_detail,
    get_path_detail,
    get_progress_summary,
    list_paths,
    stream_tutor_reply,
    submit_quiz,
    sync_local_progress,
    update_node_progress,
    validate_tutor_payload,
)
from app.services.permission_service import permission_context_from_identity
from app.services.quota_guard_service import (
    enforce_ai_quota,
    extract_client_ip,
    record_ai_usage_event,
)

router = APIRouter(prefix="/learn", tags=["learn"])


def _build_user_context(identity) -> dict[str, Any]:
    context = permission_context_from_identity(identity, {})
    raw_user_id = str((identity.user or {}).get("id") or context.get("user_id") or "")
    return {
        **context,
        "owner_id": f"user:{raw_user_id}",
        "learn_user_id": raw_user_id or None,
        "is_authenticated_user": True,
    }


def _optional_user_context(request: Request) -> dict[str, Any]:
    if request.headers.get("origin") or request.headers.get("referer"):
        enforce_browser_origin(request)
    try:
        identity = resolve_request_identity(request)
    except Exception:
        identity = None
    if identity is not None and identity.kind == "user":
        return _build_user_context(identity)
    return {"is_authenticated_user": False}


def _require_user_context(request: Request) -> dict[str, Any]:
    identity = require_request_identity(request)
    if identity.kind != "user":
        raise HTTPException(status_code=401, detail="authentication_required")
    return _build_user_context(identity)


def _raise_learn_error(exc: Exception) -> None:
    if isinstance(exc, PermissionError):
        if str(exc) == "authentication_required":
            raise HTTPException(status_code=401, detail="authentication_required") from exc
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    if isinstance(exc, LearnNotFoundError):
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    if isinstance(exc, LearnConflictError):
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    if isinstance(exc, LearnValidationError):
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    raise HTTPException(status_code=400, detail=str(exc)) from exc


async def _read_json_dict(request: Request, *, allow_empty: bool = False) -> dict[str, Any]:
    raw = await request.body()
    if not raw.strip():
        if allow_empty:
            return {}
        raise HTTPException(status_code=422, detail="json_body_required")
    try:
        parsed = json.loads(raw)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="invalid_json_body") from exc
    if not isinstance(parsed, dict):
        raise HTTPException(status_code=422, detail="json_object_required")
    return parsed


async def _drain_sse(queue: asyncio.Queue, run):
    task = asyncio.create_task(run())
    try:
        while (event := await queue.get()) is not None:
            yield f"data: {json.dumps(event, ensure_ascii=False, default=str)}\n\n"
    finally:
        if not task.done():
            task.cancel()


def _sse_response(events) -> StreamingResponse:
    return StreamingResponse(
        events,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/paths")
async def get_learn_paths(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _optional_user_context(request)
    return await list_paths(session, context)


@router.get("/paths/{path_id}")
async def get_learn_path_detail(
    path_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _optional_user_context(request)
    try:
        return await get_path_detail(session, context, path_id)
    except (PermissionError, ValueError) as exc:
        _raise_learn_error(exc)


@router.get("/paths/{path_id}/nodes/{node_id}")
async def get_learn_node_detail(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _optional_user_context(request)
    try:
        return await get_node_detail(session, context, path_id, node_id)
    except (PermissionError, ValueError) as exc:
        _raise_learn_error(exc)


@router.post("/paths/{path_id}/nodes/{node_id}/progress")
async def post_learn_node_progress(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _require_user_context(request)
    body = await _read_json_dict(request, allow_empty=True)
    try:
        return await update_node_progress(session, context, path_id, node_id, body)
    except (PermissionError, ValueError) as exc:
        await session.rollback()
        _raise_learn_error(exc)


@router.get("/progress/summary")
async def get_learn_progress_summary(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _optional_user_context(request)
    return await get_progress_summary(session, context)


@router.post("/progress/sync")
async def post_learn_progress_sync(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _require_user_context(request)
    body = await _read_json_dict(request)
    try:
        return await sync_local_progress(session, context, body)
    except (PermissionError, ValueError) as exc:
        await session.rollback()
        _raise_learn_error(exc)


async def _enforce_learn_quota(
    session: AsyncSession,
    *,
    identity: ResolvedIdentity,
    client_ip: str,
    estimated_tokens: int,
) -> bool:
    try:
        await enforce_ai_quota(
            session,
            identity=identity,
            client_ip=client_ip,
            source="learn",
            estimated_tokens=estimated_tokens,
        )
        return True
    except HTTPException:
        raise
    except AttributeError as exc:
        if "get_bind" not in str(exc):
            raise
        logger.warning("learn quota guard skipped on session stub without get_bind: %s", exc)
        try:
            await session.rollback()
        except Exception:
            pass
        return False


async def _record_learn_usage(
    *,
    identity: ResolvedIdentity,
    client_ip: str,
    stage: str,
    model: str,
    route: str,
    input_tokens: int,
    output_tokens: int,
) -> None:
    try:
        async with async_session() as usage_session:
            await record_ai_usage_event(
                usage_session,
                identity=identity,
                client_ip=client_ip,
                source="learn",
                stage=stage,
                model=model,
                route=route,
                input_tokens=input_tokens,
                output_tokens=output_tokens,
            )
            await usage_session.commit()
    except Exception as exc:
        logger.warning("learn usage recording skipped (%s): %s", stage, exc)


@router.post("/paths/{path_id}/nodes/{node_id}/tutor/stream")
async def post_learn_tutor_stream(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    identity = require_request_identity(request)
    if identity.kind != "user":
        raise HTTPException(status_code=401, detail="authentication_required")
    context = _build_user_context(identity)
    body = await _read_json_dict(request)
    try:
        validated = validate_tutor_payload(path_id, node_id, body)
    except (PermissionError, ValueError) as exc:
        _raise_learn_error(exc)

    client_ip = extract_client_ip(request)
    quota_active = await _enforce_learn_quota(
        session,
        identity=identity,
        client_ip=client_ip,
        estimated_tokens=2500,
    )

    async def events():
        queue: asyncio.Queue[dict[str, Any] | None] = asyncio.Queue()

        async def progress(event: dict[str, Any]) -> None:
            await queue.put(event)

        async def run() -> None:
            succeeded = False
            try:
                await stream_tutor_reply(session, context, path_id, node_id, validated, progress)
                succeeded = True
            except Exception:
                await session.rollback()
                logger.exception("learn tutor stream failed")
                await progress({"type": "error", "message": TUTOR_SAFE_ERROR_MESSAGE})
            finally:
                if succeeded and quota_active:
                    await _record_learn_usage(
                        identity=identity,
                        client_ip=client_ip,
                        stage="tutor",
                        model=settings.MODEL_ID,
                        route=f"/learn/paths/{path_id}/nodes/{node_id}/tutor/stream",
                        input_tokens=800,
                        output_tokens=1200,
                    )
                await queue.put(None)

        async for frame in _drain_sse(queue, run):
            yield frame

    return _sse_response(events())


@router.delete("/paths/{path_id}/nodes/{node_id}/tutor/history")
async def delete_learn_tutor_history(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _require_user_context(request)
    try:
        return await delete_tutor_history(session, context, path_id, node_id)
    except (PermissionError, ValueError) as exc:
        await session.rollback()
        _raise_learn_error(exc)


@router.post("/paths/{path_id}/nodes/{node_id}/quiz/generate")
async def post_learn_quiz_generate(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    if request.headers.get("origin") or request.headers.get("referer"):
        enforce_browser_origin(request)
    try:
        identity = resolve_request_identity(request)
    except Exception:
        identity = None
    is_user = identity is not None and identity.kind == "user"
    context = _build_user_context(identity) if is_user else {"is_authenticated_user": False}
    body = await _read_json_dict(request, allow_empty=True)
    will_use_ai = is_user and bool(body.get("prefer_ai", True))
    client_ip = extract_client_ip(request)
    quota_active = False
    if will_use_ai and identity is not None:
        quota_active = await _enforce_learn_quota(
            session,
            identity=identity,
            client_ip=client_ip,
            estimated_tokens=2000,
        )
    try:
        result = await generate_quiz(session, context, path_id, node_id, body)
    except (PermissionError, ValueError) as exc:
        await session.rollback()
        _raise_learn_error(exc)
    if (
        quota_active
        and identity is not None
        and isinstance(result, dict)
        and result.get("source") == "ai"
    ):
        await _record_learn_usage(
            identity=identity,
            client_ip=client_ip,
            stage="quiz",
            model=settings.MODEL_ID,
            route=f"/learn/paths/{path_id}/nodes/{node_id}/quiz/generate",
            input_tokens=600,
            output_tokens=900,
        )
    return result


@router.post("/paths/{path_id}/nodes/{node_id}/quiz/submit")
async def post_learn_quiz_submit(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _optional_user_context(request)
    body = await _read_json_dict(request)
    try:
        return await submit_quiz(session, context, path_id, node_id, body)
    except (PermissionError, ValueError) as exc:
        await session.rollback()
        _raise_learn_error(exc)
