"""Model catalog query and admin policy management routes."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.db import get_session
from app.core.llm import list_available_models
from app.models.common import utc_now
from app.models.model_catalog import PlatformModelCatalog
from app.services.auth_service import bearer_token_from_header, verify_auth_token
from app.services.identity_service import resolve_request_identity
from app.services.model_access_service import (
    ACCESS_TIERS,
    ensure_seed_catalog,
    list_authorized_models,
    serialize_catalog_entry,
)
from app.services.platform_admin_service import user_has_platform_admin_role

router = APIRouter(tags=["models"])


class ModelCatalogUpsertIn(BaseModel):
    display_name: str = Field(default="", max_length=160)
    description: str = Field(default="", max_length=280)
    access_tier: str = Field(default="admin")
    is_default: bool = False
    enabled: bool = True
    sort_order: int = 100


async def _require_verified_admin(
    request: Request,
    session: AsyncSession,
) -> dict[str, Any]:
    token = bearer_token_from_header(request.headers.get("authorization"))
    user = verify_auth_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="authentication_required")

    roles = {str(r).strip().lower() for r in (user.get("roles") or []) if str(r).strip()}
    if "admin" not in roles and "owner" not in roles:
        if not await user_has_platform_admin_role(user, session):
            raise HTTPException(status_code=403, detail="admin_role_required")
    return user


@router.get("/models/available")
async def get_available_models(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """List models authorized for the current caller (guest/user/pro/admin)."""

    identity = resolve_request_identity(request)
    return await list_authorized_models(identity, session)


@router.get("/admin/models")
async def list_admin_models(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """List all catalog model entries for platform admins."""

    await _require_verified_admin(request, session)
    return {
        "models": await ensure_seed_catalog(session),
        "env_default_model": settings.MODEL_ID,
    }


@router.get("/admin/models/upstream")
async def list_upstream_models(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """List upstream OpenAI-compatible models plus env default for admin discovery."""

    await _require_verified_admin(request, session)
    upstream = await list_available_models()
    return {
        **upstream,
        "env_default_model": settings.MODEL_ID,
    }


@router.put("/admin/models/{model_id:path}")
async def upsert_admin_model(
    model_id: str,
    body: ModelCatalogUpsertIn,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """Create or update model access tier, visibility, and default assignment."""

    actor = await _require_verified_admin(request, session)

    normalized_model_id = model_id.strip()
    if not normalized_model_id or len(normalized_model_id) > 160:
        raise HTTPException(status_code=400, detail="invalid_model_id")

    access_tier = str(body.access_tier or "").strip().lower()
    if access_tier not in ACCESS_TIERS:
        raise HTTPException(status_code=400, detail="invalid_access_tier")

    await ensure_seed_catalog(session)

    now = utc_now()
    is_default = bool(body.is_default)
    enabled = bool(body.enabled)
    if is_default:
        enabled = True
        access_tier = "public"
        await session.execute(
            update(PlatformModelCatalog)
            .where(PlatformModelCatalog.model_id != normalized_model_id)
            .values(is_default=False, updated_at=now)
        )

    row = (
        await session.execute(
            select(PlatformModelCatalog).where(
                PlatformModelCatalog.model_id == normalized_model_id
            )
        )
    ).scalars().first()
    if row is None:
        row = PlatformModelCatalog(model_id=normalized_model_id, created_at=now)
        session.add(row)

    actor_id = str(actor.get("email") or actor.get("id") or actor.get("user_id") or "")
    row.display_name = body.display_name.strip()[:160]
    row.description = body.description.strip()[:280]
    row.access_tier = access_tier
    row.is_default = is_default
    row.enabled = enabled
    row.sort_order = int(body.sort_order)
    row.updated_by = actor_id
    row.updated_at = now

    await session.commit()
    return {"model": serialize_catalog_entry(row)}


@router.delete("/admin/models/{model_id:path}")
async def delete_admin_model(
    model_id: str,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """Delete a non-default model entry from the platform catalog."""

    await _require_verified_admin(request, session)

    normalized_model_id = model_id.strip()
    if normalized_model_id == settings.MODEL_ID:
        raise HTTPException(status_code=400, detail="cannot_delete_default_model")

    await ensure_seed_catalog(session)

    row = (
        await session.execute(
            select(PlatformModelCatalog).where(
                PlatformModelCatalog.model_id == normalized_model_id
            )
        )
    ).scalars().first()
    if row is None:
        raise HTTPException(status_code=404, detail="model_not_found")
    if row.is_default:
        raise HTTPException(status_code=400, detail="cannot_delete_default_model")

    await session.delete(row)
    await session.commit()
    return {"deleted": normalized_model_id}
