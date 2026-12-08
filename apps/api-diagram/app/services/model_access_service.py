"""Model catalog seeding, caller tier resolution, BYOK URL guard, and chat authorization."""

from __future__ import annotations

import ipaddress
import socket
from dataclasses import dataclass
from datetime import datetime
from typing import Any
from urllib.parse import urlparse

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.logger import logger
from app.models.common import utc_now
from app.models.model_catalog import PlatformModelCatalog
from app.models.tenant import User
from app.services.account_profile_service import get_account_tier
from app.services.platform_admin_service import user_has_platform_admin_role

ACCESS_TIERS = ("public", "registered", "pro", "admin")
CALLER_RANK_WEIGHT = {"guest": 0, "registered": 1, "pro": 2, "admin": 3}
TIER_MIN_WEIGHT = {"public": 0, "registered": 1, "pro": 2, "admin": 3}

_DEFAULT_MODEL_DESCRIPTION = "全员默认高速轻量模型"


@dataclass
class CatalogEntry:
    """In-memory representation of a catalog row for DB-unavailable fallback."""

    model_id: str
    display_name: str = ""
    description: str = ""
    access_tier: str = "admin"
    is_default: bool = False
    enabled: bool = True
    sort_order: int = 100
    updated_by: str = ""
    updated_at: datetime | str | None = None


def friendly_default_display_name(model_id: str) -> str:
    """Return a friendly display label for the built-in default model."""

    if model_id == "gemini-3.8-flash-high":
        return "Gemini 3.8 Flash (默认)"
    return model_id


def serialize_catalog_entry(
    row: PlatformModelCatalog | CatalogEntry | dict[str, Any],
) -> dict[str, Any]:
    """Serialize a catalog ORM row, CatalogEntry, or dict to API payload format."""

    if isinstance(row, dict):
        model_id = str(row.get("model_id") or "")
        display_name = str(row.get("display_name") or "")
        description = str(row.get("description") or "")
        access_tier = str(row.get("access_tier") or "admin")
        is_default = bool(row.get("is_default", False))
        enabled = bool(row.get("enabled", True))
        raw_sort_order = row.get("sort_order")
        sort_order = int(raw_sort_order if raw_sort_order is not None else 100)
        updated_by = str(row.get("updated_by") or "")
        updated_at_raw = row.get("updated_at")
    else:
        model_id = str(row.model_id or "")
        display_name = str(row.display_name or "")
        description = str(row.description or "")
        access_tier = str(row.access_tier or "admin")
        is_default = bool(row.is_default)
        enabled = bool(row.enabled)
        sort_order = int(row.sort_order if row.sort_order is not None else 100)
        updated_by = str(row.updated_by or "")
        updated_at_raw = row.updated_at

    if isinstance(updated_at_raw, datetime):
        updated_at = updated_at_raw.isoformat()
    elif isinstance(updated_at_raw, str):
        updated_at = updated_at_raw
    else:
        updated_at = ""

    return {
        "model_id": model_id,
        "display_name": display_name,
        "description": description,
        "access_tier": access_tier if access_tier in ACCESS_TIERS else "admin",
        "is_default": is_default,
        "enabled": enabled,
        "sort_order": sort_order,
        "updated_by": updated_by,
        "updated_at": updated_at,
    }


def _fallback_default_entry() -> dict[str, Any]:
    model_id = settings.MODEL_ID
    return serialize_catalog_entry(
        CatalogEntry(
            model_id=model_id,
            display_name=friendly_default_display_name(model_id),
            description=_DEFAULT_MODEL_DESCRIPTION,
            access_tier="public",
            is_default=True,
            enabled=True,
            sort_order=10,
            updated_by="",
            updated_at=None,
        )
    )


def _catalog_select():
    return select(PlatformModelCatalog).order_by(
        PlatformModelCatalog.is_default.desc(),
        PlatformModelCatalog.sort_order.asc(),
        PlatformModelCatalog.created_at.asc(),
    )


async def ensure_seed_catalog(session: AsyncSession | None) -> list[dict[str, Any]]:
    """Load the model catalog, seeding the default public model if empty."""

    if session is None:
        return [_fallback_default_entry()]

    try:
        rows = list((await session.execute(_catalog_select())).scalars().all())
        if rows:
            return [serialize_catalog_entry(row) for row in rows]

        now = utc_now()
        seed = PlatformModelCatalog(
            model_id=settings.MODEL_ID,
            display_name=friendly_default_display_name(settings.MODEL_ID),
            description=_DEFAULT_MODEL_DESCRIPTION,
            access_tier="public",
            is_default=True,
            enabled=True,
            sort_order=10,
            updated_by="",
            created_at=now,
            updated_at=now,
        )
        session.add(seed)
        try:
            await session.flush()
            await session.commit()
            return [serialize_catalog_entry(seed)]
        except IntegrityError:
            await session.rollback()
            rows = list((await session.execute(_catalog_select())).scalars().all())
            if rows:
                return [serialize_catalog_entry(row) for row in rows]
            return [_fallback_default_entry()]
    except Exception as exc:
        logger.warning(f"Model catalog DB query failed, using fallback default: {exc}")
        try:
            await session.rollback()
        except Exception:
            pass
        return [_fallback_default_entry()]


async def resolve_caller_rank(
    identity: Any | None,
    session: AsyncSession | None,
) -> tuple[str, bool]:
    """Resolve (caller_rank, is_admin) strictly from a verified ResolvedIdentity."""

    if identity is None or getattr(identity, "kind", None) != "user":
        return ("guest", False)

    raw_user = getattr(identity, "user", None)
    user = raw_user if isinstance(raw_user, dict) else {}
    roles = {str(r).strip().lower() for r in (user.get("roles") or []) if str(r).strip()}
    user_id = str(user.get("id") or user.get("user_id") or "").strip()

    if "admin" in roles or "owner" in roles or "platform_admin" in roles:
        return ("admin", True)

    if session is not None and user:
        try:
            if await user_has_platform_admin_role(user, session):
                return ("admin", True)
        except Exception as exc:
            logger.warning(f"Platform admin role lookup skipped: {exc}")

    account_tier = str(user.get("account_tier") or "").strip().lower()
    if account_tier not in {"pro", "enterprise"} and session is not None and user_id:
        try:
            db_user = await session.get(User, user_id)
            if db_user is not None and getattr(db_user, "status", "active") == "active":
                direct_tier = getattr(db_user, "account_tier", None)
                if isinstance(direct_tier, str) and direct_tier.strip():
                    account_tier = direct_tier.strip().lower()
                else:
                    account_tier = get_account_tier(db_user)
        except Exception as exc:
            logger.warning(f"User account_tier lookup skipped: {exc}")

    if account_tier in {"pro", "enterprise"}:
        return ("pro", False)

    return ("registered", False)


def _invalid_base_url_error() -> HTTPException:
    return HTTPException(status_code=400, detail={"reason": "invalid_custom_base_url"})


def _is_disallowed_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped is not None:
        ip_obj = ip_obj.ipv4_mapped
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_reserved
        or ip_obj.is_multicast
        or ip_obj.is_unspecified
        or not ip_obj.is_global
    )


def validate_custom_byok_base_url(base_url: str, *, is_admin: bool = False) -> str:
    """Validate custom BYOK base_url against SSRF targets for non-admin callers."""

    cleaned = str(base_url or "").strip()
    if not cleaned or any(ord(ch) < 32 for ch in cleaned):
        raise _invalid_base_url_error()

    parsed = urlparse(cleaned)
    scheme = (parsed.scheme or "").lower()
    allowed_schemes = {"https", "http"} if is_admin else {"https"}
    if scheme not in allowed_schemes:
        raise _invalid_base_url_error()

    if (
        not parsed.netloc
        or not parsed.hostname
        or "@" in parsed.netloc
        or parsed.username is not None
        or parsed.password is not None
    ):
        raise _invalid_base_url_error()

    try:
        _ = parsed.port
    except ValueError as exc:
        raise _invalid_base_url_error() from exc

    hostname = parsed.hostname.lower().rstrip(".")
    if not hostname:
        raise _invalid_base_url_error()

    if not is_admin:
        if (
            hostname == "localhost"
            or hostname.endswith(".localhost")
            or hostname.endswith(".local")
            or hostname.endswith(".internal")
            or hostname == "metadata.google.internal"
        ):
            raise _invalid_base_url_error()

        try:
            literal_ip = ipaddress.ip_address(hostname)
        except ValueError:
            literal_ip = None

        if literal_ip is not None:
            if _is_disallowed_ip(literal_ip):
                raise _invalid_base_url_error()
        else:
            try:
                addr_infos = socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)
            except OSError:
                addr_infos = []

            for info in addr_infos:
                sockaddr = info[4]
                if not sockaddr:
                    continue
                ip_str = str(sockaddr[0]).split("%", 1)[0]
                try:
                    resolved_ip = ipaddress.ip_address(ip_str)
                except ValueError:
                    continue
                if _is_disallowed_ip(resolved_ip):
                    raise _invalid_base_url_error()

    return cleaned


def _resolve_default_entry(catalog: list[dict[str, Any]]) -> dict[str, Any]:
    enabled_entries = [entry for entry in catalog if entry.get("enabled", True)]
    default_row = next(
        (entry for entry in enabled_entries if entry.get("is_default")),
        None,
    )
    if default_row is None and enabled_entries:
        default_row = enabled_entries[0]
    if default_row is None:
        default_row = _fallback_default_entry()
    return default_row


async def list_authorized_models(
    identity: Any | None,
    session: AsyncSession | None,
) -> dict[str, Any]:
    """List enabled models authorized for the current caller."""

    catalog = await ensure_seed_catalog(session)
    caller_rank, is_admin = await resolve_caller_rank(identity, session)
    default_row = _resolve_default_entry(catalog)
    default_model_id = str(default_row.get("model_id") or settings.MODEL_ID)

    caller_weight = CALLER_RANK_WEIGHT.get(caller_rank, 0)
    authorized_list = [
        entry
        for entry in catalog
        if entry.get("enabled", True)
        and caller_weight >= TIER_MIN_WEIGHT.get(str(entry.get("access_tier") or "admin"), 3)
    ]
    if default_row and all(item.get("model_id") != default_model_id for item in authorized_list):
        authorized_list.insert(0, default_row)

    return {
        "default_model": default_model_id,
        "caller_tier": caller_rank,
        "is_admin": is_admin,
        "models": authorized_list,
    }


async def sanitize_and_authorize_model_config(
    raw_config: Any,
    identity: Any | None,
    session: AsyncSession | None = None,
) -> dict[str, str]:
    """Validate and authorize incoming chat model_config against catalog & BYOK rules."""

    config = raw_config if isinstance(raw_config, dict) else {}
    api_key = str(config.get("api_key") or "").strip()
    base_url = str(config.get("base_url") or "").strip()
    model_id = str(config.get("model_id") or "").strip()

    caller_rank, is_admin = await resolve_caller_rank(identity, session)

    if api_key:
        safe_base_url = (
            validate_custom_byok_base_url(base_url, is_admin=is_admin)
            if base_url
            else ""
        )
        return {
            "api_key": api_key,
            "base_url": safe_base_url,
            "model_id": model_id or settings.MODEL_ID,
        }

    if base_url and not is_admin:
        raise HTTPException(
            status_code=403,
            detail={"reason": "custom_base_url_requires_api_key"},
        )

    catalog = await ensure_seed_catalog(session)
    default_row = _resolve_default_entry(catalog)
    default_model_id = str(default_row.get("model_id") or settings.MODEL_ID)

    if not model_id:
        resolved_model_id = (
            default_model_id if default_model_id != settings.MODEL_ID else ""
        )
        return {
            "api_key": "",
            "base_url": "",
            "model_id": resolved_model_id,
        }

    if is_admin:
        return {
            "api_key": "",
            "base_url": "",
            "model_id": model_id,
        }

    if model_id == default_model_id:
        return {
            "api_key": "",
            "base_url": "",
            "model_id": model_id,
        }

    matched = next(
        (
            entry
            for entry in catalog
            if entry.get("enabled", True) and entry.get("model_id") == model_id
        ),
        None,
    )
    if matched is None:
        raise HTTPException(
            status_code=403,
            detail={
                "reason": "model_access_denied",
                "model_id": model_id,
                "default_model": default_model_id,
            },
        )

    caller_weight = CALLER_RANK_WEIGHT.get(caller_rank, 0)
    required_weight = TIER_MIN_WEIGHT.get(str(matched.get("access_tier") or "admin"), 3)
    if caller_weight < required_weight:
        raise HTTPException(
            status_code=403,
            detail={
                "reason": "model_access_denied",
                "model_id": model_id,
                "default_model": default_model_id,
            },
        )

    return {
        "api_key": "",
        "base_url": "",
        "model_id": model_id,
    }
