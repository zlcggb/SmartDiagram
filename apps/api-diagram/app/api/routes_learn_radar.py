"""AI Learning Radar API routes: daily AI GitHub issues & team project shares."""

from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.db import async_session, get_session
from app.core.logger import logger
from app.services.identity_service import (
    ResolvedIdentity,
    enforce_browser_origin,
    resolve_request_identity,
)
from app.services.learn_radar_collector import (
    RadarCollectorError,
    generate_live_daily_issue_stream,
)
from app.services.learn_radar_image_service import (
    RadarImageGenerationError,
    generate_and_store_item_image,
    is_safe_radar_asset_key,
)
from app.services.learn_radar_service import (
    MAX_ISSUE_IMPORT_BYTES,
    MAX_ISSUE_ITEMS,
    RadarNotFoundError,
    RadarPayloadTooLargeError,
    RadarPermissionError,
    RadarRateLimitError,
    RadarValidationError,
    check_write_rate_limit,
    create_share,
    delete_daily_issue,
    delete_share,
    extract_user_id,
    get_desktop_summary,
    get_issue_by_date,
    get_issue_item_by_rank,
    get_latest_issue,
    import_daily_issue,
    is_admin_user,
    is_local_open_generate_allowed,
    list_issues,
    list_shares,
    toggle_share_like,
    update_issue_item_cover_image,
    validate_issue_date,
)
from app.services.object_storage import get_object_storage
from app.services.quota_guard_service import (
    enforce_ai_quota,
    extract_client_ip,
    record_ai_usage_event,
)

router = APIRouter(prefix="/learn/radar", tags=["learn-radar"])


def _check_optional_origin(request: Request) -> None:
    if request.headers.get("origin") or request.headers.get("referer"):
        enforce_browser_origin(request)


async def _optional_user_context(
    request: Request,
    session: AsyncSession,
) -> tuple[str | None, bool]:
    _check_optional_origin(request)
    try:
        identity = resolve_request_identity(request)
    except Exception:
        identity = None

    if identity is None or identity.kind != "user" or not identity.user:
        return None, False

    user_id = extract_user_id(identity.user)
    if not user_id:
        return None, False
    admin = await is_admin_user(identity.user, session)
    return user_id, admin


def _require_user_identity(request: Request) -> dict[str, Any]:
    enforce_browser_origin(request)
    identity = resolve_request_identity(request)
    if identity is None:
        raise HTTPException(status_code=401, detail="authentication_required")
    if identity.kind != "user" or not identity.user:
        raise HTTPException(status_code=403, detail="login_required")
    return identity.user


async def _require_admin_identity(
    request: Request,
    session: AsyncSession,
) -> dict[str, Any]:
    user = _require_user_identity(request)
    if not await is_admin_user(user, session):
        raise HTTPException(status_code=403, detail="admin_role_required")
    return user


def _rate_limit_identifier(request: Request, user: dict[str, Any] | None) -> str:
    user_id = extract_user_id(user)
    if user_id:
        return user_id
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def _raise_radar_error(exc: Exception) -> None:
    if isinstance(exc, RadarRateLimitError):
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"Retry-After": str(exc.retry_after)},
        ) from exc
    if isinstance(exc, RadarPayloadTooLargeError):
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    if isinstance(exc, (RadarPermissionError, PermissionError)):
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    if isinstance(exc, RadarNotFoundError):
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    if isinstance(exc, RadarValidationError):
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    raise HTTPException(status_code=400, detail=str(exc)) from exc


async def _read_json_payload(
    request: Request,
    *,
    max_bytes: int | None = None,
    require_dict: bool = True,
    allow_empty: bool = False,
) -> Any:
    if max_bytes is not None:
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > max_bytes:
                    raise HTTPException(status_code=413, detail="payload_too_large")
            except ValueError:
                pass

    raw = await request.body()
    if max_bytes is not None and len(raw) > max_bytes:
        raise HTTPException(status_code=413, detail="payload_too_large")
    if not raw.strip():
        if allow_empty:
            return {} if require_dict else None
        raise HTTPException(status_code=422, detail="json_body_required")
    try:
        parsed = json.loads(raw)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="invalid_json_body") from exc
    if require_dict and not isinstance(parsed, dict):
        raise HTTPException(status_code=422, detail="json_object_required")
    return parsed


@router.get("/capabilities")
async def get_radar_capabilities(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    current_user_id, is_admin = await _optional_user_context(request, session)
    return {
        "can_generate_issue": bool(is_admin or is_local_open_generate_allowed(request)),
        "can_generate_item_image": bool(current_user_id is not None),
        "can_import_issue": bool(is_admin),
        "auto_scheduler_enabled": bool(settings.LEARN_RADAR_AUTO_GENERATE_ENABLED),
        "image_model": settings.LEARN_RADAR_IMAGE_MODEL,
    }


@router.get("/desktop-summary")
async def get_radar_desktop_summary(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    current_user_id, is_admin = await _optional_user_context(request, session)
    return await get_desktop_summary(
        session,
        current_user_id=current_user_id,
        is_admin=is_admin,
    )


@router.get("/issues")
async def get_radar_issues(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _check_optional_origin(request)
    return await list_issues(session)


@router.get("/issues/latest")
async def get_radar_latest_issue(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _check_optional_origin(request)
    try:
        return await get_latest_issue(session)
    except RadarNotFoundError as exc:
        _raise_radar_error(exc)


async def _enforce_radar_quota(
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
            source="learn_radar",
            estimated_tokens=estimated_tokens,
        )
        return True
    except HTTPException:
        raise
    except AttributeError as exc:
        if "get_bind" not in str(exc):
            raise
        logger.warning("learn radar quota guard skipped on session stub without get_bind: %s", exc)
        try:
            await session.rollback()
        except Exception:
            pass
        return False


async def _record_radar_usage(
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
                source="learn_radar",
                stage=stage,
                model=model,
                route=route,
                input_tokens=input_tokens,
                output_tokens=output_tokens,
            )
            await usage_session.commit()
    except Exception as exc:
        logger.warning("learn radar usage recording skipped (%s): %s", stage, exc)


@router.post("/issues/generate/stream")
async def post_radar_issue_generate_stream(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    enforce_browser_origin(request)
    try:
        identity = resolve_request_identity(request)
    except Exception:
        identity = None

    actor_user: dict[str, Any] | None = None
    is_admin = False
    if identity is not None and identity.kind == "user" and identity.user:
        actor_user = identity.user
        is_admin = await is_admin_user(actor_user, session)

    if not is_admin and not is_local_open_generate_allowed(request):
        if identity is None:
            raise HTTPException(status_code=401, detail="authentication_required")
        if identity.kind != "user" or not identity.user:
            raise HTTPException(status_code=403, detail="login_required")
        raise HTTPException(status_code=403, detail="admin_role_required")

    try:
        check_write_rate_limit("generate_issue", _rate_limit_identifier(request, actor_user))
    except RadarRateLimitError as exc:
        _raise_radar_error(exc)

    body = await _read_json_payload(request, require_dict=True, allow_empty=True)
    raw_date = body.get("issue_date")
    issue_date: str | None = None
    if raw_date is not None and str(raw_date).strip():
        try:
            issue_date = validate_issue_date(raw_date)
        except RadarValidationError as exc:
            _raise_radar_error(exc)

    raw_topics = body.get("focus_topics")
    focus_topics: list[str] | None = None
    if raw_topics is not None:
        if not isinstance(raw_topics, list) or any(not isinstance(item, str) for item in raw_topics):
            raise HTTPException(status_code=422, detail="invalid_focus_topics")
        focus_topics = [item.strip() for item in raw_topics if item.strip()][:8]

    force = bool(body.get("force", False))
    raw_img_count = body.get("generate_images_count", 3)
    if isinstance(raw_img_count, bool) or not isinstance(raw_img_count, int):
        raise HTTPException(status_code=422, detail="invalid_generate_images_count")
    if raw_img_count < 0 or raw_img_count > MAX_ISSUE_ITEMS:
        raise HTTPException(status_code=422, detail="invalid_generate_images_count")

    actor_user_id = extract_user_id(actor_user) or None
    client_ip = extract_client_ip(request)
    quota_active = False
    if identity is not None:
        quota_active = await _enforce_radar_quota(
            session,
            identity=identity,
            client_ip=client_ip,
            estimated_tokens=6000,
        )

    async def event_stream():
        should_record_usage = False
        try:
            async for event in generate_live_daily_issue_stream(
                session,
                issue_date=issue_date,
                focus_topics=focus_topics,
                force=force,
                generate_images_count=raw_img_count,
                actor_user_id=actor_user_id,
            ):
                if event.get("type") == "done" and not event.get("reused"):
                    should_record_usage = True
                yield f"data: {json.dumps(event, ensure_ascii=False, default=str)}\n\n"
        except RadarCollectorError as exc:
            await session.rollback()
            yield (
                "data: "
                + json.dumps(
                    {"type": "error", "stage": "error", "message": str(exc)},
                    ensure_ascii=False,
                )
                + "\n\n"
            )
        except Exception:
            await session.rollback()
            logger.exception("Learn Radar live daily issue stream failed")
            yield (
                "data: "
                + json.dumps(
                    {
                        "type": "error",
                        "stage": "error",
                        "message": "AI 开源日报实时生成失败，请稍后重试。",
                    },
                    ensure_ascii=False,
                )
                + "\n\n"
            )
        finally:
            if should_record_usage and quota_active and identity is not None:
                await _record_radar_usage(
                    identity=identity,
                    client_ip=client_ip,
                    stage="daily_issue",
                    model=settings.MODEL_ID,
                    route="/learn/radar/issues/generate/stream",
                    input_tokens=4000,
                    output_tokens=4000,
                )

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/issues/{issue_date}")
async def get_radar_issue_by_date(
    issue_date: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _check_optional_origin(request)
    try:
        return await get_issue_by_date(session, issue_date)
    except (RadarNotFoundError, RadarValidationError) as exc:
        _raise_radar_error(exc)


@router.post("/issues/import", status_code=201)
async def post_radar_issue_import(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    admin_user = await _require_admin_identity(request, session)
    try:
        check_write_rate_limit("import_issue", _rate_limit_identifier(request, admin_user))
        raw_payload = await _read_json_payload(
            request,
            max_bytes=MAX_ISSUE_IMPORT_BYTES,
            require_dict=False,
        )
        return await import_daily_issue(
            session,
            raw_payload=raw_payload,
            actor_user=admin_user,
        )
    except (
        RadarRateLimitError,
        RadarPayloadTooLargeError,
        RadarValidationError,
        RadarPermissionError,
    ) as exc:
        await session.rollback()
        _raise_radar_error(exc)


@router.delete("/issues/{issue_date}")
async def delete_radar_issue(
    issue_date: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    admin_user = await _require_admin_identity(request, session)
    try:
        check_write_rate_limit("delete_issue", _rate_limit_identifier(request, admin_user))
        return await delete_daily_issue(session, issue_date=issue_date)
    except (
        RadarRateLimitError,
        RadarValidationError,
        RadarNotFoundError,
    ) as exc:
        await session.rollback()
        _raise_radar_error(exc)


@router.post("/issues/{issue_date}/items/{rank}/generate-image")
async def post_radar_item_generate_image(
    issue_date: str,
    rank: int,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    enforce_browser_origin(request)
    identity = resolve_request_identity(request)
    if identity is None:
        raise HTTPException(status_code=401, detail="authentication_required")
    if identity.kind != "user" or not identity.user:
        raise HTTPException(status_code=403, detail="login_required")
    user = identity.user
    try:
        check_write_rate_limit("generate_image", _rate_limit_identifier(request, user))
        validated_date = validate_issue_date(issue_date)
        if rank < 1:
            raise RadarValidationError("invalid_item_rank")
        body = await _read_json_payload(request, require_dict=True, allow_empty=True)
        force = bool(body.get("force", False))
        item = await get_issue_item_by_rank(session, validated_date, rank)
        if item.get("cover_image_url") and not force:
            return {
                "issue_date": validated_date,
                "rank": rank,
                "repo_key": item["repo_key"],
                "cover_image_url": item["cover_image_url"],
                "item": item,
            }
        client_ip = extract_client_ip(request)
        quota_active = False
        if identity.kind == "user":
            quota_active = await _enforce_radar_quota(
                session,
                identity=identity,
                client_ip=client_ip,
                estimated_tokens=1500,
            )
        cover_url = await generate_and_store_item_image(item, validated_date)
        result = await update_issue_item_cover_image(
            session,
            validated_date,
            rank,
            cover_url,
        )
        if quota_active:
            await _record_radar_usage(
                identity=identity,
                client_ip=client_ip,
                stage="item_image",
                model=settings.LEARN_RADAR_IMAGE_MODEL,
                route=f"/learn/radar/issues/{validated_date}/items/{rank}/generate-image",
                input_tokens=200,
                output_tokens=1200,
            )
        return result
    except (
        RadarRateLimitError,
        RadarValidationError,
        RadarNotFoundError,
        RadarPermissionError,
    ) as exc:
        await session.rollback()
        _raise_radar_error(exc)
    except RadarImageGenerationError as exc:
        await session.rollback()
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/assets/{asset_key:path}")
async def get_radar_asset(
    asset_key: str,
    request: Request,
):
    _check_optional_origin(request)
    if not is_safe_radar_asset_key(asset_key):
        raise HTTPException(status_code=404, detail="asset_not_found")
    storage = get_object_storage()
    try:
        data = await asyncio.to_thread(storage.get_object, asset_key)
    except (FileNotFoundError, ValueError, OSError) as exc:
        raise HTTPException(status_code=404, detail="asset_not_found") from exc
    media_type = "image/png" if asset_key.endswith(".png") else "image/webp"
    return Response(
        content=data,
        media_type=media_type,
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/shares")
async def get_radar_shares(
    request: Request,
    category: str | None = Query(default=None),
    q: str | None = Query(default=None),
    sort: str = Query(default="latest"),
    session: AsyncSession = Depends(get_session),
):
    current_user_id, is_admin = await _optional_user_context(request, session)
    try:
        return await list_shares(
            session,
            category=category,
            q=q,
            sort=sort,
            current_user_id=current_user_id,
            is_admin=is_admin,
        )
    except RadarValidationError as exc:
        _raise_radar_error(exc)


@router.post("/shares", status_code=201)
async def post_radar_share(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    user = _require_user_identity(request)
    try:
        check_write_rate_limit("create_share", _rate_limit_identifier(request, user))
        body = await _read_json_payload(request, require_dict=True)
        is_admin = await is_admin_user(user, session)
        return await create_share(
            session,
            user=user,
            payload=body,
            is_admin=is_admin,
        )
    except (
        RadarRateLimitError,
        RadarValidationError,
        RadarPermissionError,
        PermissionError,
    ) as exc:
        await session.rollback()
        _raise_radar_error(exc)


@router.post("/shares/{share_id}/like")
async def post_radar_share_like(
    share_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    user = _require_user_identity(request)
    try:
        check_write_rate_limit("toggle_like", _rate_limit_identifier(request, user))
        return await toggle_share_like(session, share_id=share_id, user=user)
    except (
        RadarRateLimitError,
        RadarNotFoundError,
        RadarPermissionError,
        PermissionError,
    ) as exc:
        await session.rollback()
        _raise_radar_error(exc)


@router.delete("/shares/{share_id}")
async def delete_radar_share(
    share_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    user = _require_user_identity(request)
    try:
        check_write_rate_limit("delete_share", _rate_limit_identifier(request, user))
        is_admin = await is_admin_user(user, session)
        return await delete_share(
            session,
            share_id=share_id,
            user=user,
            is_admin=is_admin,
        )
    except (
        RadarRateLimitError,
        RadarNotFoundError,
        RadarPermissionError,
        PermissionError,
    ) as exc:
        await session.rollback()
        _raise_radar_error(exc)
