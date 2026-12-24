"""AI Popup Book API routes (/api/popup-books/*)."""

from __future__ import annotations

import asyncio
from typing import Any, Literal

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.db import async_session, get_session
from app.core.logger import logger
from app.services.guest_quota_settings_service import get_guest_quota_settings
from app.services.guest_session_service import verify_guest_session_token
from app.services.identity_service import (
    ResolvedIdentity,
    enforce_browser_origin,
    resolve_request_identity,
)
from app.services.learn_radar_service import extract_user_id
from app.services.object_storage import get_object_storage
from app.services.popup_book_pipeline import generate_book_stream, plan_book, plan_book_stream
from app.services.popup_book_service import (
    MAX_ASSET_UPLOAD_BYTES,
    PopupBookError,
    PopupBookValidationError,
    claim_guest_books,
    create_book,
    delete_book,
    generate_cover_image_with_usage,
    generate_layer_image_with_usage,
    get_owned_book,
    get_public_book_by_slug,
    is_allowed_image_url,
    is_safe_popup_asset_key,
    list_user_books,
    normalize_upload_image_preserving_alpha,
    record_generation_log,
    sanitize_image_data_url,
    serialize_book,
    store_popup_asset_bytes,
    toggle_share,
    update_book,
)
from app.services.quota_guard_service import (
    enforce_ai_quota,
    extract_client_ip,
    record_ai_usage_event,
)

router = APIRouter(prefix="/popup-books", tags=["popup-books"])


def _check_origin(request: Request) -> None:
    if request.headers.get("origin") or request.headers.get("referer"):
        enforce_browser_origin(request)


def _require_logged_in_user(request: Request, *, check_origin: bool = False) -> tuple[str, str]:
    if check_origin:
        _check_origin(request)
    try:
        identity = resolve_request_identity(request)
    except Exception as exc:
        raise HTTPException(status_code=401, detail="login_required") from exc
    if identity is None or identity.kind != "user" or not identity.user:
        raise HTTPException(status_code=401, detail="login_required")
    user_id = extract_user_id(identity.user)
    if not user_id:
        raise HTTPException(status_code=401, detail="login_required")
    tenant_id = str(identity.user.get("tenant_id") or "default")
    return user_id, tenant_id


def _require_book_principal(
    request: Request,
    *,
    check_origin: bool = False,
) -> tuple[ResolvedIdentity, str, str]:
    if check_origin:
        _check_origin(request)
    try:
        identity = resolve_request_identity(request)
    except Exception as exc:
        raise HTTPException(status_code=401, detail="login_required") from exc
    if identity is None:
        raise HTTPException(status_code=401, detail="login_required")
    if identity.kind == "user":
        if not identity.user:
            raise HTTPException(status_code=401, detail="login_required")
        user_id = extract_user_id(identity.user)
        if not user_id:
            raise HTTPException(status_code=401, detail="login_required")
        tenant_id = str(identity.user.get("tenant_id") or "default")
        return identity, user_id, tenant_id
    if identity.kind == "guest":
        guest_id = str(identity.guest_id or "").strip()
        if not guest_id:
            raise HTTPException(status_code=401, detail="login_required")
        return identity, f"guest:{guest_id}", "guest-pool"
    raise HTTPException(status_code=401, detail="login_required")


async def _enforce_guest_chapter_limit(
    session: AsyncSession,
    identity: ResolvedIdentity,
    chapter_count: int,
    plan: dict[str, Any] | None = None,
) -> None:
    if identity.kind != "guest":
        return
    guest_cfg = await get_guest_quota_settings(session)
    max_ch = int(guest_cfg.get("popup_book_max_chapters", 1) or 1)
    plan_chapters = (
        plan.get("chapters")
        if isinstance(plan, dict) and isinstance(plan.get("chapters"), list)
        else []
    )
    if chapter_count > max_ch or len(plan_chapters) > max_ch:
        raise HTTPException(
            status_code=403,
            detail={"reason": "guest_chapter_limit_exceeded", "max_chapters": max_ch},
        )


def _usage_tokens_or_default(
    usage_meta: dict[str, Any],
    *,
    default_model: str,
    default_input: int,
    default_output: int,
) -> tuple[str, int, int, int]:
    model = str(usage_meta.get("model") or default_model).strip() or default_model
    raw_total = int(usage_meta.get("total_tokens") or 0)
    if raw_total > 0:
        return (
            model,
            int(usage_meta.get("input_tokens") or 0),
            int(usage_meta.get("output_tokens") or 0),
            raw_total,
        )
    return model, default_input, default_output, default_input + default_output


def _raise_domain_error(exc: PopupBookError) -> None:
    raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


class CreateBookPayload(BaseModel):
    title: str = Field(default="未命名立体书", max_length=120)
    spec_json: dict[str, Any] | None = None


class UpdateBookPayload(BaseModel):
    title: str | None = Field(default=None, max_length=120)
    spec_json: dict[str, Any] | None = None
    cover_url: str | None = Field(default=None, max_length=500)


class PlanBookPayload(BaseModel):
    topic: str = Field(min_length=1, max_length=400)
    chapter_count: int = Field(default=2, ge=1, le=6)
    photo_mode: Literal["redraw", "cutout"] = "redraw"
    style_preset: Literal["auto", "watercolor", "ink", "dunhuang", "papercraft"] = "auto"
    uploaded_urls: list[str] = Field(default_factory=list, max_length=6)
    image_data_urls: list[str] = Field(default_factory=list, max_length=6)


class GenerateBookPayload(BaseModel):
    topic: str = Field(min_length=1, max_length=400)
    chapter_count: int = Field(default=2, ge=1, le=6)
    photo_mode: Literal["redraw", "cutout"] = "redraw"
    style_preset: Literal["auto", "watercolor", "ink", "dunhuang", "papercraft"] = "auto"
    bgm: str | None = Field(default=None, max_length=64)
    uploaded_urls: list[str] = Field(default_factory=list, max_length=6)
    plan: dict[str, Any] | None = None


class LayerImagePayload(BaseModel):
    prompt: str = Field(min_length=1, max_length=600)


class SharePayload(BaseModel):
    enabled: bool = True


class ClaimGuestBooksPayload(BaseModel):
    guest_token: str = Field(min_length=1, max_length=2048)


@router.get("")
async def api_list_books(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _identity, owner_id, _tenant_id = _require_book_principal(request)
    items = await list_user_books(session, owner_id)
    return {"items": items}


@router.post("")
async def api_create_book(
    payload: CreateBookPayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _identity, owner_id, tenant_id = _require_book_principal(request, check_origin=True)
    try:
        book = await create_book(
            session,
            owner_user_id=owner_id,
            tenant_id=tenant_id,
            title=payload.title,
            spec_json=payload.spec_json,
        )
        return serialize_book(book)
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)


@router.post("/claim-guest")
async def api_claim_guest_books(
    payload: ClaimGuestBooksPayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    user_id, tenant_id = _require_logged_in_user(request, check_origin=True)
    guest_info = verify_guest_session_token(payload.guest_token.strip())
    if not guest_info or not guest_info.get("guest_id"):
        raise HTTPException(status_code=400, detail="invalid_guest_token")
    claimed = await claim_guest_books(
        session,
        guest_id=str(guest_info["guest_id"]),
        target_user_id=user_id,
        target_tenant_id=tenant_id,
    )
    return {"claimed": claimed}


@router.post("/plan")
async def api_plan_book(
    payload: PlanBookPayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    identity, _owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    client_ip = extract_client_ip(request)
    await _enforce_guest_chapter_limit(session, identity, payload.chapter_count)
    await enforce_ai_quota(
        session,
        identity=identity,
        client_ip=client_ip,
        source="popup_book",
        estimated_tokens=3500,
        is_popup_book=True,
        consume_call=False,
    )
    try:
        for url in payload.uploaded_urls:
            if not is_allowed_image_url(url):
                raise PopupBookValidationError("uploaded_url_not_allowed")
        remaining = max(0, 6 - len(payload.uploaded_urls))
        clean_data_urls = [
            sanitize_image_data_url(durl, max_side=1024)
            for durl in payload.image_data_urls[:remaining]
        ]
        vlm_usage: dict[str, Any] = {}
        plan = await plan_book(
            topic=payload.topic,
            chapter_count=payload.chapter_count,
            uploaded_urls=payload.uploaded_urls,
            image_data_urls=clean_data_urls,
            photo_mode=payload.photo_mode,
            style_preset=payload.style_preset,
            usage_out=vlm_usage,
        )
        default_vlm_model = (settings.POPUP_BOOK_VLM_MODEL or settings.MODEL_ID).strip()
        model, inp, out, tot = _usage_tokens_or_default(
            vlm_usage,
            default_model=default_vlm_model,
            default_input=1200,
            default_output=1500,
        )
        try:
            await record_ai_usage_event(
                session,
                identity=identity,
                client_ip=client_ip,
                source="popup_book",
                stage="plan",
                model=model,
                route="/api/popup-books/plan",
                input_tokens=inp,
                output_tokens=out,
                total_tokens=tot,
                output_summary=payload.topic[:120],
            )
            await session.commit()
        except Exception as exc:  # noqa: BLE001
            logger.warning(f"Failed to record popup book plan usage: {exc}")
            await session.rollback()
        return {"plan": plan.model_dump()}
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)


@router.post("/plan/stream")
async def api_plan_book_stream(
    payload: PlanBookPayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    identity, _owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    client_ip = extract_client_ip(request)
    await _enforce_guest_chapter_limit(session, identity, payload.chapter_count)
    await enforce_ai_quota(
        session,
        identity=identity,
        client_ip=client_ip,
        source="popup_book",
        estimated_tokens=3500,
        is_popup_book=True,
        consume_call=False,
    )
    try:
        for url in payload.uploaded_urls:
            if not is_allowed_image_url(url):
                raise PopupBookValidationError("uploaded_url_not_allowed")
        remaining = max(0, 6 - len(payload.uploaded_urls))
        clean_data_urls = [
            sanitize_image_data_url(durl, max_side=1024)
            for durl in payload.image_data_urls[:remaining]
        ]
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)

    await session.commit()

    async def _stream():
        vlm_usage: dict[str, Any] = {}
        finished_ok = False
        async for chunk in plan_book_stream(
            topic=payload.topic,
            chapter_count=payload.chapter_count,
            uploaded_urls=payload.uploaded_urls,
            image_data_urls=clean_data_urls,
            photo_mode=payload.photo_mode,
            style_preset=payload.style_preset,
            usage_out=vlm_usage,
        ):
            if chunk.startswith("event: done\n"):
                finished_ok = True
            yield chunk

        if finished_ok:
            default_vlm_model = (settings.POPUP_BOOK_VLM_MODEL or settings.MODEL_ID).strip()
            model, inp, out, tot = _usage_tokens_or_default(
                vlm_usage,
                default_model=default_vlm_model,
                default_input=1200,
                default_output=1500,
            )
            try:
                async with async_session() as log_session:
                    await record_ai_usage_event(
                        log_session,
                        identity=identity,
                        client_ip=client_ip,
                        source="popup_book",
                        stage="plan",
                        model=model,
                        route="/api/popup-books/plan/stream",
                        input_tokens=inp,
                        output_tokens=out,
                        total_tokens=tot,
                        output_summary=payload.topic[:120],
                    )
                    await log_session.commit()
            except Exception as exc:  # noqa: BLE001
                logger.warning(f"Failed to record popup book plan stream usage: {exc}")

    return StreamingResponse(
        _stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/public/{slug}")
async def api_get_public_book(
    slug: str,
    session: AsyncSession = Depends(get_session),
):
    try:
        book = await get_public_book_by_slug(session, slug)
        return {
            "id": book.id,
            "title": book.title,
            "spec_json": book.spec_json,
            "cover_url": book.cover_url,
            "share_slug": book.share_slug,
            "updated_at": book.updated_at.isoformat() if book.updated_at else "",
        }
    except PopupBookError as exc:
        _raise_domain_error(exc)


@router.get("/assets/{asset_key:path}")
async def api_get_asset(
    asset_key: str,
    request: Request,
):
    _check_origin(request)
    if not is_safe_popup_asset_key(asset_key):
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


@router.get("/{book_id}")
async def api_get_book(
    book_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _identity, owner_id, _tenant_id = _require_book_principal(request)
    try:
        book = await get_owned_book(session, book_id, owner_id)
        return serialize_book(book)
    except PopupBookError as exc:
        _raise_domain_error(exc)


@router.put("/{book_id}")
async def api_update_book(
    book_id: str,
    payload: UpdateBookPayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _identity, owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    try:
        book = await get_owned_book(session, book_id, owner_id)
        updated = await update_book(
            session,
            book,
            title=payload.title,
            spec_json=payload.spec_json,
            cover_url=payload.cover_url,
        )
        return serialize_book(updated)
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)


@router.delete("/{book_id}")
async def api_delete_book(
    book_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _identity, owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    try:
        book = await get_owned_book(session, book_id, owner_id)
        await delete_book(session, book)
        return {"deleted": True, "id": book_id}
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)


@router.post("/{book_id}/assets")
async def api_upload_asset(
    book_id: str,
    request: Request,
    file: UploadFile = File(...),
    session: AsyncSession = Depends(get_session),
):
    _identity, owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    try:
        book = await get_owned_book(session, book_id, owner_id)
        raw = await file.read(MAX_ASSET_UPLOAD_BYTES + 1)
        if len(raw) > MAX_ASSET_UPLOAD_BYTES:
            raise PopupBookValidationError("image_too_large")
        normalized, ext, content_type = normalize_upload_image_preserving_alpha(
            raw,
            max_side=1600,
            prefer_format="PNG",
        )
        key, url = await store_popup_asset_bytes(book.id, normalized, ext, content_type)
        return {"key": key, "url": url, "content_type": content_type, "size": len(normalized)}
    except PopupBookError as exc:
        _raise_domain_error(exc)


@router.post("/{book_id}/generate/stream")
async def api_generate_stream(
    book_id: str,
    payload: GenerateBookPayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    identity, owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    client_ip = extract_client_ip(request)
    try:
        book = await get_owned_book(session, book_id, owner_id)
        for url in payload.uploaded_urls:
            if not is_allowed_image_url(url):
                raise PopupBookValidationError("uploaded_url_not_allowed")
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)

    await _enforce_guest_chapter_limit(session, identity, payload.chapter_count, payload.plan)
    await enforce_ai_quota(
        session,
        identity=identity,
        client_ip=client_ip,
        source="popup_book",
        estimated_tokens=8000,
        is_popup_book=True,
        consume_call=True,
    )
    await session.commit()

    return StreamingResponse(
        generate_book_stream(
            book_id=book.id,
            user_id=owner_id,
            topic=payload.topic,
            chapter_count=payload.chapter_count,
            uploaded_urls=payload.uploaded_urls,
            photo_mode=payload.photo_mode,
            style_preset=payload.style_preset,
            bgm=payload.bgm,
            confirmed_plan=payload.plan,
            identity=identity,
            client_ip=client_ip,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/{book_id}/layers/image")
async def api_generate_layer_image(
    book_id: str,
    payload: LayerImagePayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    identity, owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    client_ip = extract_client_ip(request)
    try:
        book = await get_owned_book(session, book_id, owner_id)
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)

    await enforce_ai_quota(
        session,
        identity=identity,
        client_ip=client_ip,
        source="popup_book",
        estimated_tokens=1500,
        is_popup_book=True,
        consume_call=True,
    )
    try:
        result, usage_meta = await generate_layer_image_with_usage(book.id, payload.prompt)
        if identity.kind == "user":
            await record_generation_log(session, user_id=owner_id, book_id=book.id, kind="layer_image")
        default_img_model = (settings.POPUP_BOOK_IMAGE_MODEL or settings.LEARN_RADAR_IMAGE_MODEL).strip()
        model, inp, out, tot = _usage_tokens_or_default(
            usage_meta,
            default_model=default_img_model,
            default_input=200,
            default_output=1200,
        )
        try:
            await record_ai_usage_event(
                session,
                identity=identity,
                client_ip=client_ip,
                source="popup_book",
                stage="layer_image",
                model=model,
                route=f"/api/popup-books/{book.id}/layers/image",
                project_id=book.id,
                input_tokens=inp,
                output_tokens=out,
                total_tokens=tot,
                output_summary=payload.prompt[:120],
            )
            await session.commit()
        except Exception as exc:  # noqa: BLE001
            logger.warning(f"Failed to record popup book layer image usage for {book.id}: {exc}")
            await session.rollback()
        return result
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)


@router.post("/{book_id}/cover/image")
async def api_generate_cover_image(
    book_id: str,
    payload: LayerImagePayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    identity, owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    client_ip = extract_client_ip(request)
    try:
        book = await get_owned_book(session, book_id, owner_id)
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)

    await enforce_ai_quota(
        session,
        identity=identity,
        client_ip=client_ip,
        source="popup_book",
        estimated_tokens=1500,
        is_popup_book=True,
        consume_call=True,
    )
    try:
        result, usage_meta = await generate_cover_image_with_usage(book.id, payload.prompt)
        if identity.kind == "user":
            await record_generation_log(session, user_id=owner_id, book_id=book.id, kind="cover_image")
        default_img_model = (settings.POPUP_BOOK_IMAGE_MODEL or settings.LEARN_RADAR_IMAGE_MODEL).strip()
        model, inp, out, tot = _usage_tokens_or_default(
            usage_meta,
            default_model=default_img_model,
            default_input=200,
            default_output=1200,
        )
        try:
            await record_ai_usage_event(
                session,
                identity=identity,
                client_ip=client_ip,
                source="popup_book",
                stage="cover_image",
                model=model,
                route=f"/api/popup-books/{book.id}/cover/image",
                project_id=book.id,
                input_tokens=inp,
                output_tokens=out,
                total_tokens=tot,
                output_summary=payload.prompt[:120],
            )
            await session.commit()
        except Exception as exc:  # noqa: BLE001
            logger.warning(f"Failed to record popup book cover image usage for {book.id}: {exc}")
            await session.rollback()
        return result
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)


@router.post("/{book_id}/share")
async def api_share_book(
    book_id: str,
    payload: SharePayload,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    _identity, owner_id, _tenant_id = _require_book_principal(request, check_origin=True)
    try:
        book = await get_owned_book(session, book_id, owner_id)
        updated = await toggle_share(session, book, payload.enabled)
        return serialize_book(updated)
    except PopupBookError as exc:
        await session.rollback()
        _raise_domain_error(exc)
