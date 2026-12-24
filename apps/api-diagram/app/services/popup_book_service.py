"""AI Popup Book service: validation, alpha-safe asset storage, CRUD, VLM planning, and transparent PNG generation."""

from __future__ import annotations

import asyncio
import base64
from datetime import timedelta
from io import BytesIO
import ipaddress
import json
import re
import secrets
from typing import Any, Literal
from urllib.parse import urlparse
import uuid

import httpx
from PIL import Image, ImageOps
from pydantic import BaseModel, Field, ValidationError, field_validator
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.logger import logger
from app.models.common import utc_now
from app.models.popup_book import PopupBook, PopupBookGenerationLog
from app.services.object_storage import get_object_storage

_ASSET_KEY_RE = re.compile(r"^popup-books/[0-9A-Za-z_-]+/[0-9A-Za-z_-]+\.(webp|png)$")
_SAMPLE_URL_RE = re.compile(r"^/popup-book/samples/[a-z0-9-]+/[a-z0-9_-]+\.(webp|png)$")
_BUILTIN_RE = re.compile(r"^builtin:[a-z0-9-]+$")
_HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
_BOOK_ASSET_PATH_PREFIX = "/api/popup-books/assets/"

MAX_SPEC_BYTES = 512 * 1024  # 512 KB
MAX_ASSET_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_DOWNLOAD_IMAGE_BYTES = 20 * 1024 * 1024  # 20 MB
ALLOWED_UPLOAD_FORMATS = {"PNG", "JPEG", "WEBP"}
VALID_STATUSES = {"draft", "generating", "ready", "failed"}
DEFAULT_THEME = {
    "paper": "#dfd0aa",
    "ink": "#2d241b",
    "accent": "#c89749",
    "cover": "#1a2d27",
}
STANDEE_PROMPT_SUFFIX = (
    "paper-craft pop-up book standee illustration, single isolated subject centered with clean edges, "
    "slightly thick matte cardstock cutout aesthetic, transparent background, "
    "strict requirement: no text, no letters, no numbers, no words, no watermark, no frame."
)


class PopupBookError(RuntimeError):
    status_code = 400


class PopupBookValidationError(PopupBookError):
    status_code = 400


class PopupBookNotFoundError(PopupBookError):
    status_code = 404


class PopupBookPermissionError(PopupBookError):
    status_code = 403


class PopupBookRateLimitError(PopupBookError):
    status_code = 429


class PopupBookGenerationError(PopupBookError):
    status_code = 502


def is_safe_popup_asset_key(key: str) -> bool:
    """Strictly validate popup-book object keys to prevent path traversal."""

    if not isinstance(key, str) or not key:
        return False
    if ".." in key or "\\" in key or key.startswith("/"):
        return False
    if any(ord(ch) < 32 for ch in key):
        return False
    return bool(_ASSET_KEY_RE.fullmatch(key))


def is_allowed_image_url(url: str) -> bool:
    """Allow only builtin:*, this module's asset URL, or configured S3_PUBLIC_BASE_URL prefix."""

    if not isinstance(url, str):
        return False
    cleaned = url.strip()
    if not cleaned:
        return True
    if _BUILTIN_RE.fullmatch(cleaned):
        return True
    if _SAMPLE_URL_RE.fullmatch(cleaned):
        return True
    if cleaned.startswith(_BOOK_ASSET_PATH_PREFIX):
        key = cleaned[len(_BOOK_ASSET_PATH_PREFIX) :]
        return is_safe_popup_asset_key(key)
    public_base = (settings.S3_PUBLIC_BASE_URL or "").strip().rstrip("/")
    if public_base and cleaned.startswith(f"{public_base}/"):
        key = cleaned[len(public_base) + 1 :]
        return is_safe_popup_asset_key(key)
    return False


class PopupHotspotModel(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    body: str = Field(default="", max_length=600)
    meta: str | None = Field(default=None, max_length=120)


class PopupThemeModel(BaseModel):
    paper: str = "#dfd0aa"
    ink: str = "#2d241b"
    accent: str = "#c89749"
    cover: str = "#1a2d27"

    @field_validator("paper", "ink", "accent", "cover")
    @classmethod
    def check_hex(cls, value: str) -> str:
        val = (value or "").strip()
        if not _HEX_COLOR_RE.fullmatch(val):
            raise ValueError("theme color must be #RRGGBB")
        return val


class PopupLayerModel(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    name: str = Field(default="图层", min_length=1, max_length=60)
    imageUrl: str = Field(default="", max_length=500)
    sourceAssetUrl: str | None = Field(default=None, max_length=500)
    needsCutout: bool | None = None
    cutoutPoint: tuple[float, float] | None = None
    x: float = Field(ge=-1.0, le=1.0)
    depth: float = Field(ge=0.0, le=1.0)
    height: float = Field(ge=0.4, le=3.2)
    yaw: float | None = Field(default=0.0, ge=-3.15, le=3.15)
    hang: float | None = Field(default=None, ge=0.0, le=2.6)
    motion: Literal["none", "sway", "float", "bob"] | None = "none"
    hotspot: PopupHotspotModel | None = None

    @field_validator("imageUrl")
    @classmethod
    def check_image_url(cls, value: str) -> str:
        cleaned = (value or "").strip()
        if not is_allowed_image_url(cleaned):
            raise ValueError("imageUrl is not allowed")
        return cleaned

    @field_validator("sourceAssetUrl")
    @classmethod
    def check_source_asset_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if cleaned and not is_allowed_image_url(cleaned):
            raise ValueError("sourceAssetUrl is not allowed")
        return cleaned or None

    @field_validator("cutoutPoint")
    @classmethod
    def check_cutout_point(cls, value: tuple[float, float] | None) -> tuple[float, float] | None:
        if value is None:
            return None
        px, py = value
        if not (0.0 <= px <= 1.0 and 0.0 <= py <= 1.0):
            raise ValueError("cutoutPoint coordinates must be in [0, 1]")
        return (round(float(px), 4), round(float(py), 4))


class PopupChapterModel(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    kicker: str = Field(default="", max_length=80)
    title: str = Field(default="未命名章节", min_length=1, max_length=80)
    place: str = Field(default="", max_length=80)
    desc: str = Field(default="", max_length=400)
    pageArt: str | None = Field(default=None, max_length=500)
    layers: list[PopupLayerModel] = Field(default_factory=list, max_length=12)

    @field_validator("pageArt")
    @classmethod
    def _check_page_art(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not is_allowed_image_url(cleaned):
            raise ValueError("pageArt is not allowed")
        return cleaned


class PopupCoverModel(BaseModel):
    art: str | None = Field(default=None, max_length=500)
    layout: Literal["fullbleed", "framed", "classic"] | None = None
    foil: Literal["gold", "silver", "copper", "ink"] | None = None

    @field_validator("art")
    @classmethod
    def _check_art(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not is_allowed_image_url(cleaned):
            raise ValueError("cover.art is not allowed")
        return cleaned


class PopupBookSpecModel(BaseModel):
    version: Literal[1] = 1
    title: str = Field(default="未命名立体书", min_length=1, max_length=120)
    subtitle: str | None = Field(default=None, max_length=120)
    bgm: str | None = Field(default=None, max_length=64)
    theme: PopupThemeModel = Field(default_factory=PopupThemeModel)
    cover: PopupCoverModel | None = None
    chapters: list[PopupChapterModel] = Field(min_length=1, max_length=8)


def validate_spec(raw_spec: Any) -> dict[str, Any]:
    """Validate BookSpec structure, limits, byte size, and URL allowlist."""

    if not isinstance(raw_spec, dict):
        raise PopupBookValidationError("spec_json must be an object")
    encoded = json.dumps(raw_spec, ensure_ascii=False).encode("utf-8")
    if len(encoded) > MAX_SPEC_BYTES:
        raise PopupBookValidationError("spec_json exceeds 512KB limit")
    try:
        model = PopupBookSpecModel.model_validate(raw_spec)
    except ValidationError as exc:
        raise PopupBookValidationError(f"invalid_spec: {exc.errors()[:3]}") from exc
    return model.model_dump(exclude_none=True)


def default_book_spec(title: str = "未命名立体书") -> dict[str, Any]:
    return {
        "version": 1,
        "title": title[:120] or "未命名立体书",
        "subtitle": "上传图片 · AI 自动生成立体书",
        "theme": dict(DEFAULT_THEME),
        "chapters": [
            {
                "id": f"ch-{uuid.uuid4().hex[:8]}",
                "kicker": "CHAPTER 01 / 01",
                "title": "第一章",
                "place": "",
                "desc": "在右侧面板添加图层，或使用「AI 生成立体书」一键创作。",
                "layers": [],
            }
        ],
    }


def build_popup_asset_url(storage_key: str, *, storage: Any | None = None) -> str:
    target_storage = storage or get_object_storage()
    public_base = (settings.S3_PUBLIC_BASE_URL or "").strip().rstrip("/")
    backend_name = str(getattr(target_storage, "backend_name", "")).lower()
    if backend_name in {"s3", "r2"} and public_base:
        return f"{public_base}/{storage_key}"
    return f"{_BOOK_ASSET_PATH_PREFIX}{storage_key}"


def has_transparent_pixels(raw_bytes: bytes, *, min_ratio: float = 0.02) -> bool:
    """Return True if the image has meaningful alpha transparency."""

    try:
        with Image.open(BytesIO(raw_bytes)) as opened:
            if opened.mode not in {"RGBA", "LA"} and not (
                opened.mode == "P" and "transparency" in opened.info
            ):
                return False
            alpha = opened.convert("RGBA").getchannel("A")
            hist = alpha.histogram()
            total = opened.width * opened.height
            if total <= 0:
                return False
            transparent_count = sum(hist[:128])
            return (transparent_count / total) >= min_ratio
    except Exception:
        return False


def normalize_upload_image_preserving_alpha(
    raw_bytes: bytes,
    *,
    max_side: int = 1600,
    prefer_format: Literal["PNG", "WEBP"] = "PNG",
) -> tuple[bytes, str, str]:
    """Validate and normalize image bytes WITHOUT flattening alpha transparency."""

    if not raw_bytes:
        raise PopupBookValidationError("empty_image_bytes")
    if len(raw_bytes) > MAX_ASSET_UPLOAD_BYTES:
        raise PopupBookValidationError("image_too_large")
    try:
        with Image.open(BytesIO(raw_bytes)) as opened:
            fmt = (opened.format or "").upper()
            if fmt not in ALLOWED_UPLOAD_FORMATS:
                raise PopupBookValidationError(f"unsupported_image_format:{fmt or 'unknown'}")
            opened.verify()

        with Image.open(BytesIO(raw_bytes)) as opened:
            img = ImageOps.exif_transpose(opened)
            has_alpha = img.mode in {"RGBA", "LA"} or (
                img.mode == "P" and "transparency" in img.info
            )
            img = img.convert("RGBA") if has_alpha else img.convert("RGB")
            if max(img.width, img.height) > max_side:
                img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)

            buf = BytesIO()
            if has_alpha:
                if prefer_format == "WEBP":
                    img.save(buf, format="WEBP", lossless=True, method=4)
                    return buf.getvalue(), "webp", "image/webp"
                img.save(buf, format="PNG", optimize=True)
                return buf.getvalue(), "png", "image/png"
            else:
                img.save(buf, format="WEBP", quality=88, method=4)
                return buf.getvalue(), "webp", "image/webp"
    except PopupBookValidationError:
        raise
    except Exception as exc:
        raise PopupBookValidationError(f"invalid_image_payload:{exc}") from exc


def sanitize_key_segment(raw: str, *, fallback: str = "book", max_length: int = 48) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "-", (raw or "").strip())
    cleaned = re.sub(r"-{2,}", "-", cleaned).strip("-_")
    if not cleaned:
        return fallback
    return cleaned[:max_length].strip("-_") or fallback


async def store_popup_asset_bytes(
    book_id: str,
    content: bytes,
    ext: Literal["png", "webp"],
    content_type: str,
) -> tuple[str, str]:
    safe_book = sanitize_key_segment(book_id, fallback="book")
    key = f"popup-books/{safe_book}/{uuid.uuid4().hex}.{ext}"
    if not is_safe_popup_asset_key(key):
        raise PopupBookValidationError("unsafe_storage_key")
    storage = get_object_storage()
    await asyncio.to_thread(
        storage.put_object,
        key,
        content,
        content_type,
        "public, max-age=31536000, immutable",
    )
    return key, build_popup_asset_url(key, storage=storage)


async def load_asset_as_data_url(asset_url: str, *, max_side: int = 1024) -> str | None:
    """Read an uploaded book asset back from object storage and resize to <=1024 JPEG/PNG data URL."""

    key = _extract_asset_key_from_url(asset_url)
    if not key or not is_safe_popup_asset_key(key):
        return None
    storage = get_object_storage()
    try:
        raw = await asyncio.to_thread(storage.get_object, key)
    except Exception as exc:
        logger.warning(f"Failed to read popup asset {key} for VLM: {exc}")
        return None

    try:
        with Image.open(BytesIO(raw)) as opened:
            img = ImageOps.exif_transpose(opened)
            if img.mode in {"RGBA", "LA"}:
                bg = Image.new("RGBA", img.size, (240, 236, 224, 255))
                img = Image.alpha_composite(bg, img.convert("RGBA")).convert("RGB")
            elif img.mode != "RGB":
                img = img.convert("RGB")
            if max(img.width, img.height) > max_side:
                img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
            buf = BytesIO()
            img.save(buf, format="JPEG", quality=82)
            encoded = base64.b64encode(buf.getvalue()).decode("ascii")
            return f"data:image/jpeg;base64,{encoded}"
    except Exception as exc:
        logger.warning(f"Failed to convert popup asset {key} for VLM: {exc}")
        return None


_DATA_URL_IMAGE_RE = re.compile(
    r"^data:image/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$",
    re.IGNORECASE,
)
MAX_DATA_URL_CHARS = 6 * 1024 * 1024


def sanitize_image_data_url(raw_data_url: str, *, max_side: int = 1024) -> str:
    """Validate a client-provided image data URL, decode via PIL, resize, and re-encode as clean JPEG data URL."""

    if not isinstance(raw_data_url, str):
        raise PopupBookValidationError("invalid_image_data_url")
    cleaned = raw_data_url.strip()
    if not cleaned or len(cleaned) > MAX_DATA_URL_CHARS:
        raise PopupBookValidationError("invalid_image_data_url")
    match = _DATA_URL_IMAGE_RE.fullmatch(cleaned)
    if not match:
        raise PopupBookValidationError("invalid_image_data_url")
    try:
        raw_bytes = base64.b64decode(re.sub(r"\s+", "", match.group(2)), validate=True)
    except Exception as exc:
        raise PopupBookValidationError("invalid_image_data_url") from exc
    if not raw_bytes or len(raw_bytes) > MAX_ASSET_UPLOAD_BYTES:
        raise PopupBookValidationError("invalid_image_data_url")

    try:
        with Image.open(BytesIO(raw_bytes)) as opened:
            fmt = (opened.format or "").upper()
            if fmt not in ALLOWED_UPLOAD_FORMATS:
                raise PopupBookValidationError("invalid_image_data_url")
            opened.verify()

        with Image.open(BytesIO(raw_bytes)) as opened:
            img = ImageOps.exif_transpose(opened)
            if img.mode in {"RGBA", "LA"} or (img.mode == "P" and "transparency" in img.info):
                bg = Image.new("RGBA", img.size, (240, 236, 224, 255))
                img = Image.alpha_composite(bg, img.convert("RGBA")).convert("RGB")
            elif img.mode != "RGB":
                img = img.convert("RGB")
            if max(img.width, img.height) > max_side:
                img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
            buf = BytesIO()
            img.save(buf, format="JPEG", quality=82)
            encoded = base64.b64encode(buf.getvalue()).decode("ascii")
            return f"data:image/jpeg;base64,{encoded}"
    except PopupBookValidationError:
        raise
    except Exception as exc:
        raise PopupBookValidationError("invalid_image_data_url") from exc


def _extract_asset_key_from_url(url: str) -> str | None:
    cleaned = (url or "").strip()
    if cleaned.startswith(_BOOK_ASSET_PATH_PREFIX):
        return cleaned[len(_BOOK_ASSET_PATH_PREFIX) :]
    public_base = (settings.S3_PUBLIC_BASE_URL or "").strip().rstrip("/")
    if public_base and cleaned.startswith(f"{public_base}/"):
        return cleaned[len(public_base) + 1 :]
    return None


def serialize_book(book: PopupBook) -> dict[str, Any]:
    return {
        "id": book.id,
        "tenant_id": book.tenant_id,
        "owner_user_id": book.owner_user_id,
        "title": book.title,
        "spec_json": book.spec_json,
        "cover_url": book.cover_url,
        "status": book.status,
        "share_slug": book.share_slug,
        "is_public": book.is_public,
        "created_at": book.created_at.isoformat() if book.created_at else "",
        "updated_at": book.updated_at.isoformat() if book.updated_at else "",
    }


def serialize_book_summary(book: PopupBook) -> dict[str, Any]:
    spec = book.spec_json or {}
    chapters = spec.get("chapters") if isinstance(spec, dict) else []
    chapter_count = len(chapters) if isinstance(chapters, list) else 0
    layer_count = 0
    if isinstance(chapters, list):
        for ch in chapters:
            if isinstance(ch, dict) and isinstance(ch.get("layers"), list):
                layer_count += len(ch["layers"])
    return {
        "id": book.id,
        "title": book.title,
        "cover_url": book.cover_url,
        "status": book.status,
        "share_slug": book.share_slug,
        "is_public": book.is_public,
        "chapter_count": chapter_count,
        "layer_count": layer_count,
        "created_at": book.created_at.isoformat() if book.created_at else "",
        "updated_at": book.updated_at.isoformat() if book.updated_at else "",
    }


async def list_user_books(session: AsyncSession, owner_user_id: str) -> list[dict[str, Any]]:
    stmt = (
        select(PopupBook)
        .where(PopupBook.owner_user_id == owner_user_id)
        .order_by(PopupBook.updated_at.desc())
        .limit(100)
    )
    rows = (await session.execute(stmt)).scalars().all()
    return [serialize_book_summary(row) for row in rows]


async def get_owned_book(
    session: AsyncSession,
    book_id: str,
    owner_user_id: str,
) -> PopupBook:
    row = await session.get(PopupBook, book_id)
    if not row:
        raise PopupBookNotFoundError("book_not_found")
    if row.owner_user_id != owner_user_id:
        raise PopupBookPermissionError("forbidden")
    return row


async def create_book(
    session: AsyncSession,
    *,
    owner_user_id: str,
    tenant_id: str,
    title: str = "未命名立体书",
    spec_json: dict[str, Any] | None = None,
) -> PopupBook:
    cleaned_title = (title or "未命名立体书").strip()[:120] or "未命名立体书"
    spec = validate_spec(spec_json) if spec_json is not None else default_book_spec(cleaned_title)
    initial_cover = ((spec.get("cover") or {}).get("art")) or None
    now = utc_now()
    book = PopupBook(
        tenant_id=tenant_id or "default",
        owner_user_id=owner_user_id,
        title=spec.get("title") or cleaned_title,
        spec_json=spec,
        cover_url=initial_cover,
        status="draft",
        is_public=False,
        created_at=now,
        updated_at=now,
    )
    session.add(book)
    await session.commit()
    await session.refresh(book)
    return book


async def update_book(
    session: AsyncSession,
    book: PopupBook,
    *,
    title: str | None = None,
    spec_json: dict[str, Any] | None = None,
    cover_url: str | None = None,
) -> PopupBook:
    if spec_json is not None:
        validated = validate_spec(spec_json)
        book.spec_json = validated
        if title is None:
            book.title = (validated.get("title") or book.title)[:120]
        cover_art = (validated.get("cover") or {}).get("art")
        if cover_url is None and cover_art:
            book.cover_url = cover_art
    if title is not None:
        cleaned = title.strip()[:120]
        if cleaned:
            book.title = cleaned
    if cover_url is not None:
        if cover_url and not is_allowed_image_url(cover_url):
            raise PopupBookValidationError("cover_url is not allowed")
        book.cover_url = cover_url or None
    book.updated_at = utc_now()
    session.add(book)
    await session.commit()
    await session.refresh(book)
    return book


async def claim_guest_books(
    session: AsyncSession,
    *,
    guest_id: str,
    target_user_id: str,
    target_tenant_id: str,
) -> int:
    cleaned_guest_id = (guest_id or "").strip()
    if not cleaned_guest_id or not target_user_id:
        return 0
    guest_owner = f"guest:{cleaned_guest_id}"
    stmt = select(PopupBook).where(PopupBook.owner_user_id == guest_owner)
    rows = (await session.execute(stmt)).scalars().all()
    if not rows:
        return 0
    now = utc_now()
    for row in rows:
        row.owner_user_id = target_user_id
        row.tenant_id = target_tenant_id or "default"
        row.updated_at = now
        session.add(row)
    await session.commit()
    return len(rows)


def collect_book_asset_keys(book: PopupBook) -> list[str]:
    """Extract unique, safe object storage keys belonging strictly to this book."""

    safe_book = sanitize_key_segment(book.id, fallback="book")
    prefix = f"popup-books/{safe_book}/"
    candidates: list[str | None] = [book.cover_url]

    spec = book.spec_json if isinstance(book.spec_json, dict) else {}
    cover = spec.get("cover")
    if isinstance(cover, dict):
        candidates.append(cover.get("art"))

    chapters = spec.get("chapters")
    if isinstance(chapters, list):
        for ch in chapters:
            if not isinstance(ch, dict):
                continue
            candidates.append(ch.get("pageArt"))
            layers = ch.get("layers")
            if isinstance(layers, list):
                for layer in layers:
                    if not isinstance(layer, dict):
                        continue
                    candidates.append(layer.get("imageUrl"))
                    candidates.append(layer.get("sourceAssetUrl"))

    seen: set[str] = set()
    keys: list[str] = []
    for raw_url in candidates:
        if not isinstance(raw_url, str) or not raw_url.strip():
            continue
        key = _extract_asset_key_from_url(raw_url)
        if not key or not key.startswith(prefix) or not is_safe_popup_asset_key(key):
            continue
        if key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


async def delete_book(session: AsyncSession, book: PopupBook) -> None:
    book_id = book.id
    keys = collect_book_asset_keys(book)
    await session.delete(book)
    await session.commit()
    if not keys:
        return
    try:
        storage = get_object_storage()
    except Exception as exc:  # noqa: BLE001
        logger.warning(f"Failed to init object storage while deleting book {book_id}: {exc}")
        return
    for key in keys:
        try:
            await asyncio.to_thread(storage.delete_object, key)
        except Exception as exc:  # noqa: BLE001
            logger.warning(f"Failed to delete popup asset {key} for book {book_id}: {exc}")


async def toggle_share(session: AsyncSession, book: PopupBook, enabled: bool) -> PopupBook:
    book.is_public = bool(enabled)
    if enabled and not book.share_slug:
        book.share_slug = secrets.token_urlsafe(8).replace("-", "").replace("_", "")[:12].lower()
    book.updated_at = utc_now()
    session.add(book)
    await session.commit()
    await session.refresh(book)
    return book


async def get_public_book_by_slug(session: AsyncSession, slug: str) -> PopupBook:
    cleaned = (slug or "").strip()
    if not cleaned or len(cleaned) > 64:
        raise PopupBookNotFoundError("book_not_found")
    stmt = select(PopupBook).where(
        PopupBook.share_slug == cleaned,
        PopupBook.is_public.is_(True),
    )
    row = (await session.execute(stmt)).scalar_one_or_none()
    if not row:
        raise PopupBookNotFoundError("book_not_found")
    return row


async def check_daily_generation_limit(session: AsyncSession, user_id: str) -> int:
    """Return current 24h count or raise 429 if limit reached."""

    limit = max(1, int(settings.POPUP_BOOK_DAILY_LIMIT))
    cutoff = utc_now() - timedelta(hours=24)
    stmt = select(func.count(PopupBookGenerationLog.id)).where(
        PopupBookGenerationLog.user_id == user_id,
        PopupBookGenerationLog.created_at >= cutoff,
    )
    used = int((await session.execute(stmt)).scalar_one() or 0)
    if used >= limit:
        raise PopupBookRateLimitError(f"daily_generation_limit_reached:{used}/{limit}")
    return used


async def record_generation_log(
    session: AsyncSession,
    *,
    user_id: str,
    book_id: str | None,
    kind: str = "generate",
) -> None:
    session.add(
        PopupBookGenerationLog(
            user_id=user_id,
            book_id=book_id,
            kind=kind[:32],
            created_at=utc_now(),
        )
    )
    await session.commit()


def _normalized_openai_base_url() -> str:
    base_url = (settings.OPENAI_BASE_URL or "").strip().rstrip("/")
    for suffix in ("/chat/completions", "/completions"):
        if base_url.lower().endswith(suffix):
            base_url = base_url[: -len(suffix)].rstrip("/")
            break
    return base_url


def _is_safe_download_url(url: str) -> bool:
    parsed = urlparse(url)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        return False
    host = (parsed.hostname or "").strip().lower()
    if not host or host == "localhost" or host.endswith(".local"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass
    return True


def _to_non_neg_int(value: Any) -> int:
    try:
        return max(0, int(value or 0))
    except (TypeError, ValueError):
        return 0


def _normalize_image_usage(raw_usage: Any) -> dict[str, int]:
    if not isinstance(raw_usage, dict):
        return {}
    input_tokens = _to_non_neg_int(raw_usage.get("input_tokens") or raw_usage.get("prompt_tokens"))
    output_tokens = _to_non_neg_int(raw_usage.get("output_tokens") or raw_usage.get("completion_tokens"))
    total_tokens = _to_non_neg_int(raw_usage.get("total_tokens"))
    if total_tokens <= 0 and (input_tokens > 0 or output_tokens > 0):
        total_tokens = input_tokens + output_tokens
    if input_tokens <= 0 and output_tokens <= 0 and total_tokens <= 0:
        return {}
    return {
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "total_tokens": total_tokens,
    }


async def _request_generated_image_with_usage(
    payloads: list[dict[str, Any]],
) -> tuple[bytes, dict[str, int]]:
    """POST to the image gateway, trying each payload in order on HTTP 400; return (bytes, usage)."""

    api_key = (settings.OPENAI_API_KEY or "").strip()
    base_url = _normalized_openai_base_url()
    if not api_key or not base_url:
        raise PopupBookGenerationError("image_generation_api_key_missing")
    endpoint = f"{base_url}/images/generations"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=120.0, follow_redirects=True) as client:
        resp = None
        for idx, payload in enumerate(payloads):
            resp = await client.post(endpoint, headers=headers, json=payload)
            if resp.status_code == 400 and idx < len(payloads) - 1:
                logger.info("Image gateway returned 400; retrying with fallback params.")
                continue
            break
        assert resp is not None
        if resp.status_code >= 400:
            raise PopupBookGenerationError(
                f"image_generation_failed:{resp.status_code}:{resp.text[:240]}"
            )
        data = resp.json()
        usage = _normalize_image_usage(data.get("usage")) if isinstance(data, dict) else {}
        entries = data.get("data") if isinstance(data, dict) else None
        if not isinstance(entries, list) or not entries or not isinstance(entries[0], dict):
            raise PopupBookGenerationError("empty_image_generation_data")

        first = entries[0]
        b64_raw = first.get("b64_json")
        if isinstance(b64_raw, str) and b64_raw.strip():
            raw_bytes = base64.b64decode(b64_raw.strip())
        else:
            dl_url = str(first.get("url") or "").strip()
            if not _is_safe_download_url(dl_url):
                raise PopupBookGenerationError("invalid_generated_image_url")
            dl_resp = await client.get(dl_url)
            dl_resp.raise_for_status()
            if len(dl_resp.content) > MAX_DOWNLOAD_IMAGE_BYTES:
                raise PopupBookGenerationError("generated_image_too_large")
            raw_bytes = dl_resp.content

    if len(raw_bytes) > MAX_DOWNLOAD_IMAGE_BYTES:
        raise PopupBookGenerationError("generated_image_too_large")
    return raw_bytes, usage


async def _request_generated_image(payloads: list[dict[str, Any]]) -> bytes:
    """POST to the image gateway, trying each payload in order on HTTP 400; return raw image bytes."""

    raw_bytes, _usage = await _request_generated_image_with_usage(payloads)
    return raw_bytes


async def _generate_transparent_standee_bytes_with_usage(
    prompt: str,
) -> tuple[bytes, bool, dict[str, Any]]:
    model = (settings.POPUP_BOOK_IMAGE_MODEL or settings.LEARN_RADAR_IMAGE_MODEL).strip()
    full_prompt = f"{prompt.strip()[:600]}. {STANDEE_PROMPT_SUFFIX}"
    raw_bytes, usage = await _request_generated_image_with_usage(
        [
            {
                "model": model,
                "prompt": full_prompt,
                "size": "1024x1024",
                "background": "transparent",
                "output_format": "png",
                "n": 1,
            },
            {"model": model, "prompt": full_prompt, "size": "1024x1024", "n": 1},
        ]
    )

    is_alpha = has_transparent_pixels(raw_bytes)
    normalized, ext, mime = normalize_upload_image_preserving_alpha(
        raw_bytes,
        max_side=1024,
        prefer_format="PNG",
    )
    return normalized, is_alpha and ext == "png" and mime == "image/png", {"model": model, **usage}


async def generate_transparent_standee_bytes(prompt: str) -> tuple[bytes, bool]:
    """Generate a 1024x1024 transparent PNG standee image.

    Returns (png_or_webp_bytes, has_alpha_transparency).
    Falls back cleanly if gateway rejects `background`/`output_format` with HTTP 400.
    """

    normalized, is_alpha_png, _usage = await _generate_transparent_standee_bytes_with_usage(prompt)
    return normalized, is_alpha_png


COVER_PROMPT_SUFFIX = (
    "Vertical storybook cover illustration, rich and polished, centered composition with the main subjects "
    "in the lower two thirds; the top third is a calm softly textured area reserved for a title. "
    "No text, no letters, no title, no watermark, no border, no frame, no book mockup."
)


async def generate_cover_image_with_usage(
    book_id: str,
    prompt: str,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Generate an opaque portrait cover illustration and return (result, usage_meta)."""

    model = (settings.POPUP_BOOK_IMAGE_MODEL or settings.LEARN_RADAR_IMAGE_MODEL).strip()
    full_prompt = f"{prompt.strip()[:600]}. {COVER_PROMPT_SUFFIX}"
    raw_bytes, usage = await _request_generated_image_with_usage(
        [
            {"model": model, "prompt": full_prompt, "size": "1024x1536", "n": 1},
            {"model": model, "prompt": full_prompt, "size": "1024x1024", "n": 1},
        ]
    )
    normalized, ext, content_type = normalize_upload_image_preserving_alpha(
        raw_bytes,
        max_side=1280,
        prefer_format="WEBP",
    )
    _key, url = await store_popup_asset_bytes(book_id, normalized, ext, content_type)
    return {"url": url}, {"model": model, **usage}


async def generate_and_store_cover_image(book_id: str, prompt: str) -> dict[str, Any]:
    """Generate an opaque portrait cover illustration and store it in object storage."""

    result, _usage = await generate_cover_image_with_usage(book_id, prompt)
    return result


async def generate_layer_image_with_usage(
    book_id: str,
    prompt: str,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Generate a single standee layer image and return (result, usage_meta)."""

    img_bytes, has_alpha, usage_meta = await _generate_transparent_standee_bytes_with_usage(prompt)
    ext: Literal["png", "webp"] = "png" if has_alpha else "webp"
    content_type = "image/png" if has_alpha else "image/webp"
    if not has_alpha:
        # Ensure ext/content_type matches actual encoded payload from normalize_upload_image_preserving_alpha
        with Image.open(BytesIO(img_bytes)) as opened:
            actual_fmt = (opened.format or "PNG").upper()
            ext = "png" if actual_fmt == "PNG" else "webp"
            content_type = "image/png" if ext == "png" else "image/webp"
    _key, url = await store_popup_asset_bytes(book_id, img_bytes, ext, content_type)
    if has_alpha:
        return {"imageUrl": url, "needsCutout": False}, usage_meta
    return (
        {
            "imageUrl": url,
            "sourceAssetUrl": url,
            "needsCutout": True,
            "cutoutPoint": [0.5, 0.55],
        },
        usage_meta,
    )


async def generate_and_store_layer_image(book_id: str, prompt: str) -> dict[str, Any]:
    """Generate a single standee layer image and store it in object storage."""

    result, _usage = await generate_layer_image_with_usage(book_id, prompt)
    return result


def _extract_json_object(raw: str) -> dict[str, Any]:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```[a-zA-Z0-9_-]*\s*", "", text)
        text = re.sub(r"\s*```$", "", text).strip()
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass
    start = text.find("{")
    end = text.rfind("}")
    if start >= 0 and end > start:
        parsed = json.loads(text[start : end + 1])
        if isinstance(parsed, dict):
            return parsed
    raise ValueError("LLM reply does not contain a valid JSON object")
