"""AI Learning Path API routes."""

from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.logger import logger
from app.services.identity_service import require_request_identity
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
    update_node_progress,
    validate_tutor_payload,
)
from app.services.permission_service import permission_context_from_identity

router = APIRouter(prefix="/learn", tags=["learn"])


def _identity_context(request: Request) -> dict[str, Any]:
    identity = require_request_identity(request)
    context = permission_context_from_identity(identity, {})
    if identity.kind == "guest":
        owner_id = f"guest:{identity.guest_id}"
        user_id = None
    else:
        raw_user_id = str((identity.user or {}).get("id") or context.get("user_id") or "")
        owner_id = f"user:{raw_user_id}"
        user_id = raw_user_id or None
    return {
        **context,
        "owner_id": owner_id,
        "learn_user_id": user_id,
    }


def _raise_learn_error(exc: Exception) -> None:
    if isinstance(exc, PermissionError):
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
    context = _identity_context(request)
    return await list_paths(session, context)


@router.get("/paths/{path_id}")
async def get_learn_path_detail(
    path_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _identity_context(request)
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
    context = _identity_context(request)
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
    context = _identity_context(request)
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
    context = _identity_context(request)
    return await get_progress_summary(session, context)


@router.post("/paths/{path_id}/nodes/{node_id}/tutor/stream")
async def post_learn_tutor_stream(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _identity_context(request)
    body = await _read_json_dict(request)
    try:
        validated = validate_tutor_payload(path_id, node_id, body)
    except (PermissionError, ValueError) as exc:
        _raise_learn_error(exc)

    async def events():
        queue: asyncio.Queue[dict[str, Any] | None] = asyncio.Queue()

        async def progress(event: dict[str, Any]) -> None:
            await queue.put(event)

        async def run() -> None:
            try:
                await stream_tutor_reply(session, context, path_id, node_id, validated, progress)
            except Exception:
                await session.rollback()
                logger.exception("learn tutor stream failed")
                await progress({"type": "error", "message": TUTOR_SAFE_ERROR_MESSAGE})
            finally:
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
    context = _identity_context(request)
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
    context = _identity_context(request)
    body = await _read_json_dict(request, allow_empty=True)
    try:
        return await generate_quiz(session, context, path_id, node_id, body)
    except (PermissionError, ValueError) as exc:
        await session.rollback()
        _raise_learn_error(exc)


@router.post("/paths/{path_id}/nodes/{node_id}/quiz/submit")
async def post_learn_quiz_submit(
    path_id: str,
    node_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    context = _identity_context(request)
    body = await _read_json_dict(request)
    try:
        return await submit_quiz(session, context, path_id, node_id, body)
    except (PermissionError, ValueError) as exc:
        await session.rollback()
        _raise_learn_error(exc)
