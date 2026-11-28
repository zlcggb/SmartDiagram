"""小红书解析：服务端 activate 匿名 Cookie + feed API（ReaJason 思路），XHS-Downloader 兜底。"""
from __future__ import annotations

import asyncio
import contextvars
import json
import os
import re
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from platform_cookies import prepare_session_cookies

from xhs_session import (
    cookie_header,
    create_anonymous_session,
    fetch_note_card,
    parse_xhs_url,
    video_url_from_note,
)

_BACKEND_DIR = Path(__file__).resolve().parent
_VENDOR_DIR = _BACKEND_DIR / "vendor" / "XHS-Downloader"
if not _VENDOR_DIR.is_dir():
    _VENDOR_DIR = _BACKEND_DIR.parent / "vendor" / "XHS-Downloader"
if _VENDOR_DIR.is_dir() and str(_VENDOR_DIR) not in sys.path:
    sys.path.insert(0, str(_VENDOR_DIR))

DOWNLOAD_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Referer": "https://www.xiaohongshu.com/",
}

_XHS_HOSTS = ("xiaohongshu.com", "xhslink.com", "xhslink.cn", "rednote.com")
_XHS_SHORT_LINK_MARKERS = ("xhslink.com", "xhslink.cn")

_XHS_CACHE: dict[str, tuple[float, dict]] = {}
_XHS_CACHE_TTL = 300.0


def is_xhs_short_link(url: str) -> bool:
    low = (url or "").lower()
    return any(m in low for m in _XHS_SHORT_LINK_MARKERS)


_XHS_LOGIN_HINT = (
    "小红书短链未能打开笔记（跳转到了登录页）。"
    "请在 App 或网页端点「分享」→「复制链接」，粘贴含 discovery/item 或 explore、"
    "且带 xsec_token 参数的完整链接；也可先在浏览器登录 xiaohongshu.com 后勾选「读取浏览器登录态」再试。"
)
_XHS_TOKEN_HINT = (
    "链接缺少 xsec_token（小红书校验参数）。"
    "请勿只粘贴 xhslink 短链：在分享菜单选「复制链接」，应类似 "
    "https://www.xiaohongshu.com/discovery/item/…?…xsec_token=…"
)


def is_xhs_url(url: str) -> bool:
    low = (url or "").lower()
    return any(h in low for h in _XHS_HOSTS)


def _user_cookie_header(browser: str | None = None) -> str | None:
    import requests

    session = requests.Session()
    session.trust_env = False
    prepare_session_cookies(session, browser)
    parts = [
        f"{c.name}={c.value}"
        for c in session.cookies
        if "xiaohongshu" in (c.domain or "") or "rednote" in (c.domain or "")
    ]
    return "; ".join(parts) if parts else None


def _pick_video_url(download_addrs) -> str | None:
    if not download_addrs:
        return None
    if isinstance(download_addrs, str):
        urls = [u for u in download_addrs.split() if u.startswith("http")]
        return urls[0] if urls else None
    if isinstance(download_addrs, (list, tuple)):
        for item in download_addrs:
            if isinstance(item, str) and item.startswith("http"):
                return item
    return None


def _extract_via_api(url: str, browser: str | None = None) -> dict:
    note_id, xsec_token, xsec_source = parse_xhs_url(url)
    if not xsec_token:
        raise ValueError("链接缺少 xsec_token，请用 App/网页「分享」复制完整链接。")
    last_err: Exception | None = None
    for attempt in range(3):
        try:
            session = create_anonymous_session(browser=browser)
            note = fetch_note_card(session, note_id, xsec_token, xsec_source)
            break
        except ValueError as e:
            last_err = e
            msg = str(e)
            if attempt >= 2 or ("461" not in msg and "风控" not in msg and "未返回" not in msg):
                raise
            time.sleep(0.4 + attempt * 0.3)
    else:
        raise last_err  # type: ignore[misc]
    if (note.get("type") or "").lower() not in ("video",):
        raise ValueError(f"该笔记为「{note.get('type') or '非视频'}」，当前仅支持视频。")
    video_url = normalize_xhs_media_url(video_url_from_note(note) or "")
    if not video_url:
        raise ValueError("小红书 API 未返回视频地址。")
    user = note.get("user") or {}
    cover = note.get("cover") or {}
    thumb = cover.get("url_default") or cover.get("url")
    return {
        "note_id": note_id,
        "title": note.get("title") or note.get("desc") or "小红书视频",
        "thumbnail": thumb,
        "video_url": video_url,
        "webpage_url": url,
        "uploader": user.get("nickname") or user.get("nick_name"),
    }


async def _extract_via_xhs_downloader(url: str, cookie: str) -> dict:
    from source import XHS  # type: ignore[import-not-found]

    async with XHS(
        download_record=False,
        record_data=False,
        video_download=False,
        image_download=False,
        cookie=cookie,
        timeout=15,
        max_retry=2,
    ) as xhs:
        rows = await xhs.extract(url, download=False)
    if not rows or not (rows[0] or {}).get("作品ID"):
        raise ValueError("XHS-Downloader 未返回数据")
    item = rows[0]
    if item.get("作品类型") != "视频":
        raise ValueError(f"该笔记为「{item.get('作品类型') or '非视频'}」。")
    video_url = normalize_xhs_media_url(_pick_video_url(item.get("下载地址")) or "")
    if not video_url:
        raise ValueError("XHS-Downloader 未返回视频地址")
    return {
        "note_id": item.get("作品ID"),
        "title": item.get("作品标题") or item.get("作品描述") or "小红书视频",
        "thumbnail": item.get("作品封面"),
        "video_url": video_url,
        "webpage_url": url,
        "uploader": item.get("作者昵称"),
    }


def _is_xhs_login_url(url: str) -> bool:
    low = (url or "").lower()
    return "xiaohongshu.com" in low and ("/login" in low or "redirectpath" in low)


def _looks_like_xhs_note_url(url: str) -> bool:
    low = (url or "").lower()
    if _is_xhs_login_url(url):
        return False
    return "/discovery/item/" in low or "/explore/" in low


def _guard_xhs_note_url(url: str) -> str:
    if _is_xhs_login_url(url):
        raise ValueError(_XHS_LOGIN_HINT)
    return url


def _pick_best_xhs_redirect(resp, default: str) -> str:
    candidates: list[str] = []
    for r in resp.history:
        loc = r.headers.get("Location")
        if loc:
            candidates.append(loc)
        if r.url:
            candidates.append(str(r.url))
    if resp.url:
        candidates.append(str(resp.url))
    for u in reversed(candidates):
        if _looks_like_xhs_note_url(u):
            return u.split("#")[0]
    return default.split("#")[0]


def _load_xhs_converter():
    """直接加载 vendor converter，避免 import source 拉起 fastmcp 等 CLI 依赖。"""
    import importlib.util

    path = _VENDOR_DIR / "source" / "expansion" / "converter.py"
    if not path.is_file():
        raise ImportError(f"未找到 XHS Converter: {path}")
    spec = importlib.util.spec_from_file_location("_xhs_html_converter", path)
    if spec is None or spec.loader is None:
        raise ImportError("无法加载 XHS Converter")
    mod = importlib.util.module_from_spec(spec)
    # 注意：converter.py 依赖 lxml，若当前环境未安装则会抛出 ImportError/ModuleNotFoundError
    spec.loader.exec_module(mod)
    return mod.Converter


_INITIAL_STATE_SCRIPT_RE = re.compile(
    r"<script[^>]*>\s*window\.__INITIAL_STATE__\s*=\s*(.*?)</script>",
    re.DOTALL | re.IGNORECASE,
)
_JS_UNDEFINED_RE = re.compile(
    r'("(?:\\.|[^"\\])*")|(?<=[:\[,])\s*\bundefined\b'
)


def _parse_note_from_initial_state_html(html: str) -> dict | None:
    """零第三方依赖解析笔记页内嵌的 window.__INITIAL_STATE__。"""
    if not html or not isinstance(html, str):
        return None
    match = _INITIAL_STATE_SCRIPT_RE.search(html)
    if not match:
        return None
    raw_json = match.group(1).strip().rstrip(";").strip()
    if not raw_json:
        return None

    cleaned = _JS_UNDEFINED_RE.sub(
        lambda m: m.group(1) if m.group(1) is not None else "null",
        raw_json,
    )
    try:
        state = json.loads(cleaned)
    except json.JSONDecodeError:
        try:
            state, _ = json.JSONDecoder().raw_decode(cleaned)
        except (json.JSONDecodeError, ValueError):
            return None

    if not isinstance(state, dict):
        return None

    note_section = state.get("note")
    if isinstance(note_section, dict):
        detail_map = note_section.get("noteDetailMap")
        if isinstance(detail_map, dict):
            for entry in detail_map.values():
                if isinstance(entry, dict):
                    note_obj = entry.get("note")
                    if isinstance(note_obj, dict) and note_obj:
                        return note_obj
        fallback_note = note_section.get("note")
        if isinstance(fallback_note, dict) and fallback_note:
            return fallback_note

    note_data = state.get("noteData")
    if isinstance(note_data, dict):
        inner_note = note_data.get("note")
        if isinstance(inner_note, dict) and inner_note:
            return inner_note
        if note_data:
            return note_data

    return None


def _extract_via_note_html(url: str, browser: str | None = None) -> dict:
    """笔记页 window.__INITIAL_STATE__ 解析（feed 空数据时的兜底）。"""
    from dns_fallback import resilient_session_get
    from xhs_session import xhs_captcha_user_message

    try:
        Converter = _load_xhs_converter()
    except (ImportError, ModuleNotFoundError):
        Converter = None

    session = create_anonymous_session(browser=browser)
    resp = resilient_session_get(
        session,
        url,
        headers={**DOWNLOAD_HEADERS, "Referer": url.split("?")[0]},
        timeout=25,
        allow_redirects=True,
        proxies={"http": None, "https": None},
    )
    resp.raise_for_status()

    if _is_xhs_login_url(str(resp.url)):
        raise ValueError(xhs_captcha_user_message())

    note = None
    if Converter is not None:
        try:
            note = Converter().run(resp.text)
        except (ImportError, ModuleNotFoundError):
            note = None
    if not note:
        note = _parse_note_from_initial_state_html(resp.text)
    if not note:
        raise ValueError(xhs_captcha_user_message())

    note_id, _, _ = parse_xhs_url(url)
    if not note_id:
        note_id = note.get("noteId") or note.get("id") or ""
    ntype = (note.get("type") or "").lower()
    if ntype and ntype not in ("video", "note") and not note.get("video"):
        raise ValueError(f"该笔记为「{note.get('type') or '非视频'}」，当前仅支持视频。")
    video_url = normalize_xhs_media_url(video_url_from_note(note) or "")
    if not video_url:
        raise ValueError("笔记页未找到视频地址（可能为图文笔记）。")

    user = note.get("user") or {}
    cover = note.get("cover") or {}
    thumb = cover.get("url_default") or cover.get("url") or cover.get("urlDefault")
    title = (note.get("title") or "").strip() or (note.get("desc") or "").strip() or "小红书视频"
    return {
        "note_id": note_id,
        "title": title[:200],
        "thumbnail": thumb,
        "video_url": video_url,
        "webpage_url": url.split("#")[0],
        "uploader": user.get("nickname") or user.get("nickName"),
    }


async def _expand_xhslink_via_downloader(short_url: str, cookie: str) -> str | None:
    from source import XHS  # type: ignore[import-not-found]

    async with XHS(
        download_record=False,
        record_data=False,
        video_download=False,
        image_download=False,
        cookie=cookie,
        timeout=15,
        max_retry=2,
    ) as xhs:
        links = await xhs.extract_links(short_url)
    for link in links or []:
        if _looks_like_xhs_note_url(link):
            return link.split("#")[0]
    return None


def _current_cache_user_scope() -> str:
    try:
        from cookie_store import get_request_user_id

        return get_request_user_id() or ""
    except Exception:
        return ""


def extract_xiaohongshu(url: str, browser: str | None = None) -> dict:
    """解析小红书视频笔记（带 5 分钟 TTL 内存缓存）。"""
    url = (url or "").strip()
    if is_xhs_short_link(url):
        url = resolve_xhs_share_url(url, browser=browser)
    else:
        url = _guard_xhs_note_url(url)

    cache_key = f"{url}::{browser or ''}::{_current_cache_user_scope()}"
    cached = _XHS_CACHE.get(cache_key)
    if cached and (time.monotonic() - cached[0]) < _XHS_CACHE_TTL:
        return dict(cached[1])

    try:
        info = _extract_via_api(url, browser=browser)
        _XHS_CACHE[cache_key] = (time.monotonic(), info)
        return dict(info)
    except Exception as api_err:
        import concurrent.futures

        def _run_limited(fn, timeout: float = 28.0):
            ctx = contextvars.copy_context()
            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
                fut = pool.submit(ctx.run, fn)
                return fut.result(timeout=timeout)

        fallbacks = [
            lambda: _extract_via_note_html(url, browser=browser),
            # 第三方 Downloader 偶发长时间阻塞或缺少可选依赖（rich/aiofiles），限时且优雅捕获 ImportError
            lambda: asyncio.run(
                _extract_via_xhs_downloader(
                    url, cookie_header(create_anonymous_session(browser=browser))
                )
            ),
        ]
        for fb in fallbacks:
            try:
                info = _run_limited(fb, 28.0)
                _XHS_CACHE[cache_key] = (time.monotonic(), info)
                return dict(info)
            except (concurrent.futures.TimeoutError, ImportError, Exception):
                continue
        raise api_err from None


def resolve_xhs_share_url(url: str, browser: str | None = None) -> str:
    """xhslink 短链跟跳（匿名 activate + Cookie，保留 xsec_token）。"""
    if not is_xhs_short_link(url):
        return _guard_xhs_note_url(url)

    from dns_fallback import resilient_session_get

    session = create_anonymous_session(browser=browser)
    resp = resilient_session_get(
        session,
        url,
        headers=DOWNLOAD_HEADERS,
        timeout=20,
        allow_redirects=True,
        proxies={"http": None, "https": None},
    )
    final = _pick_best_xhs_redirect(resp, resp.url or url)
    final = _guard_xhs_note_url(final)

    qs = parse_qs(urlparse(final).query)
    if not qs.get("xsec_token"):
        cookie = cookie_header(session)
        try:
            expanded = asyncio.run(_expand_xhslink_via_downloader(url, cookie))
            if expanded:
                final = _guard_xhs_note_url(expanded)
                qs = parse_qs(urlparse(final).query)
        except (ImportError, Exception):
            pass

    if not qs.get("xsec_token"):
        if "xsec_token" in parse_qs(urlparse(url).query):
            token = parse_qs(urlparse(url).query)["xsec_token"][0]
            sep = "&" if "?" in final else "?"
            final = f"{final}{sep}xsec_token={token}"
        else:
            raise ValueError(_XHS_TOKEN_HINT)
    return final.split("#")[0]


def normalize_xhs_media_url(url: str) -> str:
    """CDN 直链统一为 https（feed 有时返回 http，且 yt-dlp generic 易 503）。"""
    u = (url or "").strip()
    if u.startswith("http://"):
        u = "https://" + u[len("http://") :]
    elif u.startswith("//"):
        u = "https:" + u
    return u


def xhs_request_headers(browser: str | None = None) -> dict[str, str]:
    session = create_anonymous_session(browser=browser)
    headers = dict(DOWNLOAD_HEADERS)
    cookie = cookie_header(session)
    if cookie:
        headers["Cookie"] = cookie
    return headers


def download_xhs_media_to_file(
    video_url: str,
    dest_path: str,
    *,
    browser: str | None = None,
    task_id: str | None = None,
) -> None:
    """CDN 直链下载（DoH + Cookie），供视频下载与转写复用。"""
    import requests
    from dns_fallback import resilient_session_get
    from tasks import is_cancel_requested, update_task, wait_while_paused

    url = normalize_xhs_media_url(video_url)
    headers = xhs_request_headers(browser)
    sess = requests.Session()
    sess.trust_env = False
    proxies = {"http": None, "https": None}
    part_path = f"{dest_path}.part"
    downloaded = 0
    t0 = time.time()
    try:
        with resilient_session_get(
            sess,
            url,
            headers=headers,
            stream=True,
            timeout=120,
            allow_redirects=True,
            proxies=proxies,
        ) as resp:
            resp.raise_for_status()
            total = int(resp.headers.get("Content-Length") or 0)
            if task_id:
                update_task(task_id, status="downloading", percent=0.0)
            with open(part_path, "wb") as out:
                for chunk in resp.iter_content(chunk_size=65536):
                    if task_id and is_cancel_requested(task_id):
                        from yt_dlp.utils import DownloadCancelled

                        raise DownloadCancelled()
                    if task_id and wait_while_paused(task_id):
                        from yt_dlp.utils import DownloadCancelled

                        raise DownloadCancelled()
                    if not chunk:
                        continue
                    out.write(chunk)
                    downloaded += len(chunk)
                    if task_id and total > 0:
                        dt = time.time() - t0
                        spd = downloaded / dt if dt > 0.5 else None
                        pct = min(99.0, downloaded / total * 100.0)
                        eta = int((total - downloaded) / spd) if spd and spd > 0 else None
                        update_task(
                            task_id,
                            status="downloading",
                            percent=round(pct, 1),
                            speed=spd,
                            eta=eta,
                        )
        size = os.path.getsize(part_path) if os.path.isfile(part_path) else 0
        if size < 1024:
            raise ValueError("小红书视频下载为空，链接可能已过期，请重新分享复制链接。")
        os.replace(part_path, dest_path)
    except Exception:
        if os.path.isfile(part_path):
            try:
                os.remove(part_path)
            except OSError:
                pass
        raise
