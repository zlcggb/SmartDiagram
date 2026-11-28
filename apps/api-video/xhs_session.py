"""小红书匿名会话：xhshow 签名 + activate 拿 web_session（用户无感）。"""
from __future__ import annotations

import binascii
import hashlib
import random
import re
import string
import time
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import requests
from xhshow import Xhshow

_EDITH = "https://edith.xiaohongshu.com"
_HOME = "https://www.xiaohongshu.com"


def xhs_captcha_user_message() -> str:
    """匿名 461 时对用户的说明（优先全站 Cookie，避免每人配一遍）。"""
    from cookie_store import platform_flags_from_path, resolve_effective_cookies_path

    path = resolve_effective_cookies_path()
    if path and platform_flags_from_path(Path(path)).get("has_xhs_web_session"):
        return (
            "小红书解析失败：当前全站/个人 Cookie 可能已过期。"
            "请联系管理员在「管理控制台 → 全站 Cookie」重新上传（在 xiaohongshu.com 登录后导出 Netscape cookies.txt）。"
        )
    return (
        "已自动尝试匿名解析（短链会展开），但小红书返回风控（HTTP 461，平台近年对机房/脚本 IP 加严，"
        "以前在家用 WiFi 能过、现在失败较常见）。"
        "请联系管理员在「管理控制台 → 全站 Cookie」上传一次小红书 cookies.txt，员工无需各自配置；"
        "本地开发也可登录 xiaohongshu.com 后勾选「读取浏览器登录态」重试。"
    )


_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

_xhshow = Xhshow()


def _get_a1_and_web_id() -> tuple[str, str]:
    def _rand(n: int) -> str:
        return "".join(random.choice(string.ascii_letters + string.digits) for _ in range(n))

    d = hex(int(time.time() * 1000))[2:] + _rand(30) + "5" + "0" + "000"
    g = (d + str(binascii.crc32(d.encode("utf-8"))))[:52]
    return g, hashlib.md5(g.encode("utf-8")).hexdigest()


def _cookie_dict(session: requests.Session) -> dict[str, str]:
    """同名 Cookie 取 xiaohongshu.com 域优先（Firefox 可能同时带 rednote 域）。"""
    best: dict[str, tuple[int, str]] = {}
    for c in session.cookies:
        dom = c.domain or ""
        score = (2 if "xiaohongshu.com" in dom else 0) + (1 if dom.startswith(".") else 0)
        prev = best.get(c.name)
        if prev is None or score >= prev[0]:
            best[c.name] = (score, c.value)
    return {name: val for name, (_, val) in best.items()}


def _merge_cookie_header(session: requests.Session, extra: str | None) -> None:
    if not extra:
        return
    for part in extra.split(";"):
        part = part.strip()
        if not part or "=" not in part:
            continue
        name, value = part.split("=", 1)
        session.cookies.set(name.strip(), value.strip(), domain=".xiaohongshu.com", path="/")


def _base_headers() -> dict[str, str]:
    return {
        "User-Agent": _UA,
        "Referer": f"{_HOME}/",
        "Origin": _HOME,
    }


def _skip_xhs_activate(browser: str | None, extra_cookie: str | None) -> bool:
    """浏览器/全站 cookies.txt 的 web_session 不能被 activate 覆盖，否则 feed 报「登录已过期」。"""
    if browser:
        return True
    if extra_cookie and "web_session=" in extra_cookie:
        return True
    from cookie_store import platform_flags_from_path, resolve_effective_cookies_path

    path = resolve_effective_cookies_path()
    return bool(path and platform_flags_from_path(Path(path)).get("has_xhs_web_session"))


def create_anonymous_session(
    extra_cookie: str | None = None,
    browser: str | None = None,
) -> requests.Session:
    """访问 explore；匿名态再 activate 拿 web_session。浏览器/cookies.txt 登录态禁止 activate 覆盖。"""
    session = requests.Session()
    session.trust_env = False
    from platform_cookies import prepare_session_cookies, resolve_cookies_file

    if browser or resolve_cookies_file():
        prepare_session_cookies(session, browser)
    elif extra_cookie:
        _merge_cookie_header(session, extra_cookie)
    else:
        prepare_session_cookies(session, None)

    cookies = _cookie_dict(session)
    a1 = web_id = ""
    if not cookies.get("a1"):
        a1, web_id = _get_a1_and_web_id()
        session.cookies.set("a1", a1, domain=".xiaohongshu.com", path="/")
        session.cookies.set("webId", web_id, domain=".xiaohongshu.com", path="/")

    from dns_fallback import resilient_session_get, resilient_session_post

    headers = _base_headers()
    proxies = {"http": None, "https": None}
    resilient_session_get(
        session,
        f"{_HOME}/explore",
        headers=headers,
        timeout=15,
        proxies=proxies,
    )

    if _skip_xhs_activate(browser, extra_cookie):
        return session

    uri = "/api/sns/web/v1/login/activate"
    cookies = _cookie_dict(session)
    cookies.setdefault("a1", a1 or cookies.get("a1", ""))
    cookies.setdefault("webId", web_id or cookies.get("webId", ""))
    signs = _xhshow.sign_headers_post(uri=uri, cookies=cookies, payload={})
    resp = resilient_session_post(
        session,
        f"{_EDITH}{uri}",
        data="{}",
        headers={**headers, "Content-Type": "application/json", **signs},
        timeout=15,
        proxies=proxies,
    )
    resp.raise_for_status()
    payload = resp.json()
    if not payload.get("success"):
        raise ValueError(f"小红书 activate 失败：{payload.get('msg') or payload}")
    data = payload.get("data") or {}
    if sess_id := data.get("session"):
        session.cookies.set("web_session", sess_id, domain=".xiaohongshu.com", path="/")
    return session


def parse_xhs_url(url: str) -> tuple[str, str, str]:
    parsed = urlparse(url.split("#")[0])
    qs = parse_qs(parsed.query)
    xsec_token = (qs.get("xsec_token") or [""])[0]
    xsec_source = (qs.get("xsec_source") or ["pc_feed"])[0]
    m = re.search(r"/(?:explore|discovery/item|user/profile/[^/]+)/([0-9a-f]+)", parsed.path, re.I)
    if not m:
        raise ValueError("无法从链接识别小红书笔记 ID。")
    return m.group(1), xsec_token, xsec_source


def fetch_note_card(session: requests.Session, note_id: str, xsec_token: str, xsec_source: str) -> dict:
    import json

    uri = "/api/sns/web/v1/feed"
    data = {
        "source_note_id": note_id,
        "image_formats": ["jpg", "webp", "avif"],
        "extra": {"need_body_topic": 1},
        "xsec_source": xsec_source,
        "xsec_token": xsec_token,
    }
    cookies = _cookie_dict(session)
    signs = _xhshow.sign_headers_post(uri=uri, cookies=cookies, payload=data)
    headers = {**_base_headers(), "Content-Type": "application/json", **signs}
    from dns_fallback import resilient_session_post

    resp = resilient_session_post(
        session,
        f"{_EDITH}{uri}",
        data=json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode(),
        headers=headers,
        timeout=20,
        proxies={"http": None, "https": None},
    )
    if resp.status_code == 461 or resp.headers.get("Verifytype"):
        raise ValueError(xhs_captcha_user_message())
    payload = resp.json()
    code = payload.get("code")
    if code == 300031:
        raise ValueError("xsec_token 已过期或笔记不可浏览，请重新从 App/网页「分享」复制完整链接。")
    if not payload.get("success"):
        if code in (-100, -101):
            raise ValueError(
                "小红书登录态无效或已过期。请在 Firefox 重新打开 xiaohongshu.com 并确认能浏览笔记，"
                "再勾选「读取浏览器登录态」；或导出 cookies.txt 到 backend/ 或管理台全站 Cookie。"
            )
        raise ValueError(f"小红书 feed 接口失败：{payload.get('msg') or code or payload}")
    items = (payload.get("data") or {}).get("items") or []
    if not items:
        raise ValueError(xhs_captcha_user_message())
    return items[0]["note_card"]


def _pick_master_url_from_stream_obj(stream: object) -> str | None:
    if not isinstance(stream, dict):
        return None
    for bucket in ("h264", "h265", "av1", "EF4", "HD", "SD"):
        for item in stream.get(bucket) or []:
            if not isinstance(item, dict):
                continue
            url = item.get("master_url") or item.get("masterUrl")
            if url:
                return url if str(url).startswith("http") else f"https:{url}"
    for items in stream.values():
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            url = item.get("master_url") or item.get("masterUrl")
            if url:
                return url if str(url).startswith("http") else f"https:{url}"
    return None


def video_url_from_note(note: dict) -> str | None:
    import json

    video = note.get("video") or {}
    consumer = video.get("consumer") or {}
    key = consumer.get("origin_video_key") or consumer.get("originVideoKey")
    if key:
        cdn = random.choice(
            [
                "https://sns-video-bd.xhscdn.com",
                "https://sns-video-qc.xhscdn.com",
                "https://sns-video-hw.xhscdn.com",
            ]
        )
        return f"{cdn}/{key}"

    media_v2 = video.get("media_v2")
    if media_v2:
        try:
            payload = json.loads(media_v2) if isinstance(media_v2, str) else media_v2
            url = _pick_master_url_from_stream_obj((payload or {}).get("stream"))
            if url:
                return url
        except (json.JSONDecodeError, TypeError, AttributeError):
            pass

    media = video.get("media") or {}
    url = _pick_master_url_from_stream_obj(media.get("stream"))
    if url:
        return url
    return None


def cookie_header(session: requests.Session) -> str:
    return "; ".join(f"{c.name}={c.value}" for c in session.cookies)
