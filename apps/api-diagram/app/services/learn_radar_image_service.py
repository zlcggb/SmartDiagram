"""AI concept illustration generation and R2/local object persistence for Learn Radar."""

from __future__ import annotations

import asyncio
import base64
import hashlib
from io import BytesIO
import re
from typing import Any
from urllib.parse import urlparse

import httpx
from PIL import Image, ImageOps

from app.core.config import settings
from app.services.object_storage import get_object_storage

_RADAR_ASSET_KEY_PATTERN = re.compile(r"^learn-radar/[0-9A-Za-z_-]+/[0-9A-Za-z_-]+\.(webp|png)$")
_MAX_DOWNLOAD_IMAGE_BYTES = 20 * 1024 * 1024  # 20 MB


class RadarImageGenerationError(RuntimeError):
    """Raised when AI concept image generation or persistence fails."""


def is_safe_radar_asset_key(key: str) -> bool:
    """Strictly validate Learn Radar asset storage keys to block path traversal."""

    if not isinstance(key, str) or not key:
        return False
    if ".." in key or "\\" in key or key.startswith("/"):
        return False
    if any(ord(ch) < 32 for ch in key):
        return False
    return bool(_RADAR_ASSET_KEY_PATTERN.fullmatch(key))


def _sanitize_key_segment(raw: str, *, fallback: str = "item", max_length: int = 48) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "-", (raw or "").strip())
    cleaned = re.sub(r"-{2,}", "-", cleaned).strip("-_")
    if not cleaned:
        return fallback
    return cleaned[:max_length].strip("-_") or fallback


def _normalized_openai_base_url() -> str:
    base_url = (settings.OPENAI_BASE_URL or "").strip().rstrip("/")
    for suffix in ("/chat/completions", "/completions"):
        if base_url.lower().endswith(suffix):
            base_url = base_url[: -len(suffix)].rstrip("/")
            break
    return base_url


def build_concept_image_prompt(item: dict[str, Any]) -> str:
    """Build a strict text-free editorial isometric technical illustration prompt."""

    name = " ".join(str(item.get("name") or item.get("repo_key") or "AI Project").split())[:80]
    category = " ".join(str(item.get("category") or "AI").split())[:40]
    raw_concept = (
        item.get("cover_image_prompt")
        or item.get("one_liner")
        or item.get("what_it_is")
        or name
    )
    concept = " ".join(str(raw_concept).split())[:420]
    return (
        f"Clean modern editorial isometric technical illustration representing {name} ({category}): "
        f"{concept}. Soft warm-white paper background (#F7F8FA), subtle cobalt blue and slate accents, "
        "crisp geometric modular shapes, studio lighting. "
        "Strict requirement: NO text, NO words, NO letters, NO numbers, NO watermark."
    )


def convert_image_bytes_to_webp(raw_bytes: bytes) -> bytes:
    """Normalize arbitrary image bytes to <=1024x1024 RGB WebP bytes."""

    if not raw_bytes:
        raise RadarImageGenerationError("empty_image_bytes")
    try:
        with Image.open(BytesIO(raw_bytes)) as opened:
            img = ImageOps.exif_transpose(opened)
            if img.mode in {"RGBA", "LA"} or (img.mode == "P" and "transparency" in img.info):
                rgba = img.convert("RGBA")
                background = Image.new("RGBA", rgba.size, (247, 248, 250, 255))
                img = Image.alpha_composite(background, rgba).convert("RGB")
            elif img.mode != "RGB":
                img = img.convert("RGB")

            if img.width > 1024 or img.height > 1024:
                img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)

            output = BytesIO()
            img.save(output, format="WEBP", quality=86, method=4)
            return output.getvalue()
    except RadarImageGenerationError:
        raise
    except Exception as exc:
        raise RadarImageGenerationError(f"invalid_image_payload: {exc}") from exc


def build_radar_asset_url(storage_key: str, *, storage: Any | None = None) -> str:
    """Return R2/S3 public URL when configured, otherwise proxy via Learn Radar asset route."""

    target_storage = storage or get_object_storage()
    public_base = (settings.S3_PUBLIC_BASE_URL or "").strip().rstrip("/")
    backend_name = str(getattr(target_storage, "backend_name", "")).lower()
    if backend_name in {"s3", "r2"} and public_base:
        return f"{public_base}/{storage_key}"
    return f"/api/learn/radar/assets/{storage_key}"


def _extract_download_url(entry: dict[str, Any]) -> str:
    url = str(entry.get("url") or "").strip()
    if not url:
        return ""
    parsed = urlparse(url)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        raise RadarImageGenerationError("invalid_generated_image_url")
    return url


async def generate_and_store_item_image(item: dict[str, Any], issue_date: str) -> str:
    """Generate a concept illustration for one issue item and persist it as WebP."""

    api_key = (settings.OPENAI_API_KEY or "").strip()
    base_url = _normalized_openai_base_url()
    if not api_key or not base_url:
        raise RadarImageGenerationError("image_generation_api_key_missing")

    prompt = build_concept_image_prompt(item)
    endpoint = f"{base_url}/images/generations"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    body = {
        "model": settings.LEARN_RADAR_IMAGE_MODEL,
        "prompt": prompt,
        "size": "1024x1024",
        "n": 1,
    }

    try:
        async with httpx.AsyncClient(timeout=90.0, follow_redirects=True) as client:
            response = await client.post(endpoint, headers=headers, json=body)
            response.raise_for_status()
            payload = response.json()
            data_list = payload.get("data") if isinstance(payload, dict) else None
            if not isinstance(data_list, list) or not data_list or not isinstance(data_list[0], dict):
                raise RadarImageGenerationError("empty_image_generation_data")

            first = data_list[0]
            b64_raw = first.get("b64_json")
            if isinstance(b64_raw, str) and b64_raw.strip():
                raw_bytes = base64.b64decode(b64_raw.strip())
            else:
                download_url = _extract_download_url(first)
                if not download_url:
                    raise RadarImageGenerationError("missing_image_bytes_and_url")
                img_resp = await client.get(download_url)
                img_resp.raise_for_status()
                raw_bytes = img_resp.content
                if len(raw_bytes) > _MAX_DOWNLOAD_IMAGE_BYTES:
                    raise RadarImageGenerationError("downloaded_image_too_large")
    except RadarImageGenerationError:
        raise
    except httpx.HTTPStatusError as exc:
        raise RadarImageGenerationError(
            f"image_generation_http_{exc.response.status_code}"
        ) from exc
    except Exception as exc:
        raise RadarImageGenerationError(f"image_generation_failed: {exc}") from exc

    webp_bytes = await asyncio.to_thread(convert_image_bytes_to_webp, raw_bytes)

    safe_date = _sanitize_key_segment(issue_date, fallback="undated", max_length=32)
    slug_src = str(item.get("repo_key") or item.get("name") or "project")
    safe_slug = _sanitize_key_segment(slug_src, fallback="item", max_length=48)
    short_hash = hashlib.sha256(webp_bytes).hexdigest()[:12]
    storage_key = f"learn-radar/{safe_date}/{safe_slug}-{short_hash}.webp"
    if not is_safe_radar_asset_key(storage_key):
        raise RadarImageGenerationError("unsafe_generated_storage_key")

    storage = get_object_storage()
    await asyncio.to_thread(
        storage.put_object,
        storage_key,
        webp_bytes,
        content_type="image/webp",
        cache_control="public, max-age=31536000, immutable",
    )
    return build_radar_asset_url(storage_key, storage=storage)
