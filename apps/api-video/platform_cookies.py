"""服务端自动获取国内平台匿名 Cookie（用户无感，不等于登录账号）。

公开视频常只需 buvid3 / ttwid 等匿名指纹即可通过反爬；会员/私有内容仍需用户 cookies.txt。
"""
from __future__ import annotations

import os
import time
from datetime import datetime, timezone
from http.cookiejar import Cookie, MozillaCookieJar
from pathlib import Path

import requests

_BACKEND_DIR = Path(__file__).resolve().parent
_ANON_COOKIE_FILE = _BACKEND_DIR / ".anonymous_cookies.txt"
_DEFAULT_COOKIES_FILE = _BACKEND_DIR / "cookies.txt"
_COOKIES_FILE_ENV = os.environ.get("COOKIES_FILE")
_TTL_SECONDS = int(os.environ.get("ANON_COOKIE_TTL", "3600"))

_UA_DESKTOP = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
_UA_MOBILE = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 "
    "(KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1"
)

# 访问顺序：B 站导航接口会下发 buvid；抖音首页会下发 ttwid 等
_BILIBILI_SEED_URLS = (
    "https://www.bilibili.com/",
    "https://api.bilibili.com/x/web-interface/nav",
)
_DOUYIN_SEED_URLS = (
    "https://www.douyin.com/",
    "https://www.iesdouyin.com/",
)
_XHS_SEED_URLS = (
    "https://www.xiaohongshu.com/explore",
)
_TIKTOK_SEED_URLS = (
    "https://www.tiktok.com/",
)


def _chrome_like_headers(*, mobile: bool = False) -> dict[str, str]:
    if mobile:
        return {
            "User-Agent": _UA_MOBILE,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9",
            "Referer": "https://www.bilibili.com/",
        }
    return {
        "User-Agent": _UA_DESKTOP,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        "Referer": "https://www.bilibili.com/",
        "sec-ch-ua": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": '"Windows"',
    }


def _direct_session() -> requests.Session:
    session = requests.Session()
    session.trust_env = False
    session.headers.update(_chrome_like_headers())
    return session


def _is_fresh() -> bool:
    if not _ANON_COOKIE_FILE.is_file():
        return False
    return time.time() - _ANON_COOKIE_FILE.stat().st_mtime < _TTL_SECONDS


def _cookie_to_jar_entry(jar: MozillaCookieJar, c: requests.cookies.Cookie) -> None:
    domain = c.domain or ""
    jar.set_cookie(
        Cookie(
            version=0,
            name=c.name,
            value=c.value,
            port=None,
            port_specified=False,
            domain=domain,
            domain_specified=bool(domain),
            domain_initial_dot=domain.startswith("."),
            path=c.path or "/",
            path_specified=bool(c.path),
            secure=bool(c.secure),
            expires=c.expires,
            discard=False,
            comment=None,
            comment_url=None,
            rest={},
            rfc2109=False,
        )
    )


def _save_netscape(session: requests.Session, path: Path) -> None:
    jar = MozillaCookieJar(str(path))
    for c in session.cookies:
        _cookie_to_jar_entry(jar, c)
    jar.save(ignore_discard=True, ignore_expires=True)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


def _seed_urls(session: requests.Session, urls: tuple[str, ...], *, mobile: bool = False) -> None:
    from dns_fallback import resilient_session_get

    headers = _chrome_like_headers(mobile=mobile)
    proxies = {"http": None, "https": None}
    for url in urls:
        try:
            resilient_session_get(
                session,
                url,
                headers=headers,
                timeout=15,
                allow_redirects=True,
                proxies=proxies,
            )
        except requests.RequestException:
            continue


def _cookie_names_in_file(path: Path) -> set[str]:
    if not path.is_file():
        return set()
    jar = MozillaCookieJar(str(path))
    try:
        jar.load(ignore_discard=True, ignore_expires=True)
    except Exception:
        return set()
    return {c.name for c in jar if c.name}


def _session_has_bilibili_buvid(session: requests.Session) -> bool:
    for c in session.cookies:
        if (c.name or "").lower().startswith("buvid"):
            return True
    return False


def _merge_session_cookies(into: requests.Session, donor: requests.Session) -> None:
    for c in donor.cookies:
        into.cookies.set(
            c.name,
            c.value,
            domain=c.domain,
            path=c.path or "/",
        )


def _seed_xiaohongshu_anonymous(session: requests.Session) -> None:
    """写入小红书 activate 匿名 web_session（与 B 站 buvid 同理，用户无感）。"""
    try:
        from xhs_session import create_anonymous_session

        xhs = create_anonymous_session(None)
        _merge_session_cookies(session, xhs)
    except Exception:
        return


def _seed_bilibili(session: requests.Session) -> None:
    """B 站匿名指纹：桌面 + 移动各访问一轮，提高云机房 IP 拿到 buvid 的概率。"""
    _seed_urls(session, _BILIBILI_SEED_URLS)
    if not _session_has_bilibili_buvid(session):
        _seed_urls(session, _BILIBILI_SEED_URLS, mobile=True)


def refresh_anonymous_cookies(*, force: bool = False) -> str:
    """拉取 B 站 / 抖音 / 小红书匿名 Cookie 并写入 Netscape 文件。"""
    if not force and _is_fresh():
        return str(_ANON_COOKIE_FILE)

    session = _direct_session()
    _seed_bilibili(session)
    _seed_urls(session, _DOUYIN_SEED_URLS, mobile=True)
    _seed_urls(session, _TIKTOK_SEED_URLS, mobile=True)
    _seed_urls(session, _XHS_SEED_URLS)
    _seed_xiaohongshu_anonymous(session)
    _save_netscape(session, _ANON_COOKIE_FILE)
    return str(_ANON_COOKIE_FILE)


def bilibili_cookie_status() -> dict:
    """运维诊断：线上 B 站 412 时先看 /api/health 的 bilibili 字段。"""
    from cookie_store import admin_cookie_status, effective_cookie_source

    cookies_path = resolve_cookies_file()
    anon_path = _ANON_COOKIE_FILE if _ANON_COOKIE_FILE.is_file() else None
    anon_names = _cookie_names_in_file(_ANON_COOKIE_FILE) if anon_path else set()
    has_buvid = any(n.lower().startswith("buvid") for n in anon_names)
    admin_st = admin_cookie_status()
    source = effective_cookie_source(None)
    return {
        "user_cookies_configured": bool(cookies_path),
        "cookies_path_kind": source,
        "anonymous_cookie_file": anon_path.name if anon_path else None,
        "anonymous_has_buvid": has_buvid,
        "anonymous_cookie_names": sorted(anon_names)[:12],
        "admin_configured": admin_st.get("admin_configured"),
        "production_hint": (
            "云服务器 IP 常被 B 站风控；管理员可在后台上传全站 cookies.txt，"
            "用户也可在头像菜单上传个人 Cookie（仅作用于本人解析）。"
            if not cookies_path
            else f"已配置 Cookie（来源：{source}）；412 时请重新导出并上传。"
        ),
    }


def xiaohongshu_cookie_status() -> dict:
    """运维诊断：小红书 461 / 风控时看 /api/health 的 xiaohongshu 字段。"""
    from cookie_store import admin_cookie_status, effective_cookie_source, platform_flags_from_path

    cookies_path = resolve_cookies_file()
    anon_flags = platform_flags_from_path(_ANON_COOKIE_FILE) if _ANON_COOKIE_FILE.is_file() else {}
    eff_flags = platform_flags_from_path(Path(cookies_path)) if cookies_path else {}
    admin_st = admin_cookie_status()
    source = effective_cookie_source(None)
    admin_platforms = admin_st.get("platforms") or {}
    return {
        "user_cookies_configured": bool(cookies_path),
        "cookies_path_kind": source,
        "anonymous_cookie_file": _ANON_COOKIE_FILE.name if _ANON_COOKIE_FILE.is_file() else None,
        "anonymous_has_web_session": bool(anon_flags.get("has_xhs_web_session")),
        "effective_has_web_session": bool(eff_flags.get("has_xhs_web_session")),
        "admin_configured": admin_st.get("admin_configured"),
        "admin_has_xiaohongshu": bool(admin_platforms.get("has_xiaohongshu")),
        "admin_has_xhs_web_session": bool(admin_platforms.get("has_xhs_web_session")),
        "production_hint": (
            "默认会先匿名 activate + 短链展开；平台加严后可能 HTTP 461。"
            "管理员在「全站 Cookie」上传在 xiaohongshu.com 登录后导出的 cookies.txt（含 web_session）即可全员可用，员工无需各自配置。"
            if not eff_flags.get("has_xhs_web_session")
            else f"已配置小红书登录态（来源：{source}）；仍失败时请重新导出并上传全站 Cookie。"
        ),
    }


def get_anonymous_cookie_file(*, refresh: bool = False) -> str | None:
    try:
        return refresh_anonymous_cookies(force=refresh)
    except OSError:
        return None


def resolve_cookies_file() -> str | None:
    """有效 cookies 路径：用户上传 > 管理员全站 > 环境变量/legacy 文件。"""
    from cookie_store import resolve_effective_cookies_path

    return resolve_effective_cookies_path()


def _load_jar_into_session(session: requests.Session, path: str) -> None:
    jar = MozillaCookieJar(path)
    try:
        jar.load(ignore_discard=True, ignore_expires=True)
    except Exception:
        return
    for c in jar:
        session.cookies.set(c.name, c.value, domain=c.domain, path=c.path)


def _load_browser_into_session(session: requests.Session, browser: str) -> bool:
    """从 Firefox 等浏览器读取 Cookie 写入 Session（与 yt-dlp 同源）。"""
    try:
        from yt_dlp.cookies import YDLLogger, extract_cookies_from_browser
    except ImportError:
        return False
    try:
        jar = extract_cookies_from_browser(browser, None, YDLLogger())
    except Exception:
        return False
    for c in jar:
        session.cookies.set(c.name, c.value, domain=c.domain, path=c.path)
    return True


def prepare_session_cookies(session: requests.Session, browser: str | None = None) -> str:
    """为请求准备 Cookie：匿名底稿 → 全站/个人文件 → 浏览器（后者覆盖同名项）。"""
    session.cookies.clear()
    load_anonymous_into_session(session)
    file_path = resolve_cookies_file()
    if file_path:
        _load_jar_into_session(session, file_path)
    if browser and _load_browser_into_session(session, browser):
        if file_path:
            return "browser+file"
        return "browser"
    if file_path:
        return "file"
    return "anonymous"


def netscape_cookie_header(path: str | None = None) -> str:
    """从 Netscape cookies 文件生成 Cookie 请求头（TikTok CDN 等必需）。"""
    use = path or resolve_cookies_file() or get_anonymous_cookie_file()
    if not use or not os.path.isfile(use):
        return ""
    jar = MozillaCookieJar(use)
    try:
        jar.load(ignore_discard=True, ignore_expires=True)
    except Exception:
        return ""
    return "; ".join(f"{c.name}={c.value}" for c in jar if c.name and c.value)


def load_anonymous_into_session(session: requests.Session) -> None:
    """把匿名 Cookie 载入已有 requests.Session（与 cookies.txt 并存时后者优先）。"""
    # 仅读已有文件，不在 import/首请求路径上触发 refresh（由 lifespan 后台预热）。
    path = str(_ANON_COOKIE_FILE) if _ANON_COOKIE_FILE.is_file() else None
    if not path or not os.path.isfile(path):
        return
    jar = MozillaCookieJar(path)
    try:
        jar.load(ignore_discard=True, ignore_expires=True)
    except Exception:
        return
    for c in jar:
        if c.name not in session.cookies:
            session.cookies.set(c.name, c.value, domain=c.domain, path=c.path)


def _verify_bilibili_site_cookies() -> dict:
    """探测当前全站默认 B 站 Cookie 登录态与大会员状态。"""
    from dns_fallback import resilient_session_get

    sess = requests.Session()
    sess.trust_env = False
    prepare_session_cookies(sess, None)
    has_buvid = _session_has_bilibili_buvid(sess)
    headers = {
        **_chrome_like_headers(),
        "Accept": "application/json, text/plain, */*",
        "Origin": "https://www.bilibili.com",
    }
    try:
        resp = resilient_session_get(
            sess,
            "https://api.bilibili.com/x/web-interface/nav",
            headers=headers,
            proxies={"http": None, "https": None},
            timeout=10,
        )
    except requests.RequestException as exc:
        return {
            "ok": False,
            "logged_in": False,
            "is_vip": False,
            "uname": "",
            "has_buvid": has_buvid,
            "message": f"B 站探活请求失败（{type(exc).__name__}），请检查服务器网络或稍后重试。",
        }

    status_code = getattr(resp, "status_code", 0)
    if status_code == 412:
        return {
            "ok": False,
            "logged_in": False,
            "is_vip": False,
            "uname": "",
            "has_buvid": has_buvid,
            "status_code": 412,
            "message": "B 站返回 HTTP 412（风控拦截），当前 IP 或匿名指纹被拒绝，请重新导出并上传全站 cookies.txt。",
        }
    if status_code != 200:
        return {
            "ok": False,
            "logged_in": False,
            "is_vip": False,
            "uname": "",
            "has_buvid": has_buvid,
            "status_code": status_code,
            "message": f"B 站探活返回 HTTP {status_code}，请检查 Cookie 或网络状态。",
        }

    try:
        payload = resp.json()
    except ValueError:
        return {
            "ok": False,
            "logged_in": False,
            "is_vip": False,
            "uname": "",
            "has_buvid": has_buvid,
            "message": "B 站返回非 JSON 响应，可能被风控或代理拦截。",
        }

    if not isinstance(payload, dict):
        return {
            "ok": False,
            "logged_in": False,
            "is_vip": False,
            "uname": "",
            "has_buvid": has_buvid,
            "message": "B 站返回异常数据结构，请稍后重试。",
        }

    code = payload.get("code")
    data = payload.get("data") if isinstance(payload.get("data"), dict) else {}
    if code == 0 and data.get("isLogin"):
        is_vip = bool(data.get("vipStatus"))
        uname = str(data.get("uname") or "")
        vip_label = "大会员有效" if is_vip else "普通登录态（非大会员）"
        return {
            "ok": True,
            "logged_in": True,
            "is_vip": is_vip,
            "uname": uname,
            "has_buvid": has_buvid,
            "message": f"B 站登录态有效（{vip_label}）。",
        }

    return {
        "ok": False,
        "logged_in": False,
        "is_vip": False,
        "uname": "",
        "has_buvid": has_buvid,
        "message": (
            "当前仅匿名指纹可用（未登录），可正常看公开视频，但大会员或高画质需登录 Cookie。"
            if has_buvid
            else "当前未登录且未检测到匿名指纹（仅匿名指纹可用时可看公开视频，大会员或高画质需登录 Cookie；若遇 HTTP 412 请上传全站 cookies.txt）。"
        ),
    }


def _verify_xiaohongshu_site_cookies() -> dict:
    """探测当前全站默认小红书 web_session 登录态是否有效。"""
    from cookie_store import platform_flags_from_path
    from dns_fallback import resilient_session_get

    cookies_path = resolve_cookies_file()
    eff_flags = platform_flags_from_path(Path(cookies_path)) if cookies_path else {}
    anon_flags = platform_flags_from_path(_ANON_COOKIE_FILE) if _ANON_COOKIE_FILE.is_file() else {}
    if not (eff_flags.get("has_xhs_web_session") or anon_flags.get("has_xhs_web_session")):
        return {
            "ok": False,
            "logged_in": False,
            "message": "当前全站 Cookie 未包含小红书 web_session 登录态，遇到 HTTP 461 风控时需上传含 web_session 的 cookies.txt。",
        }

    sess = requests.Session()
    sess.trust_env = False
    prepare_session_cookies(sess, None)
    # 兼容仅带 www.xiaohongshu.com 域名的 Cookie，确保 edith.xiaohongshu.com 能收到
    for c in list(sess.cookies):
        dom = (c.domain or "").lower()
        if dom in ("www.xiaohongshu.com", "xiaohongshu.com"):
            sess.cookies.set(c.name, c.value, domain=".xiaohongshu.com", path=c.path or "/")

    headers = {
        "User-Agent": _UA_DESKTOP,
        "Referer": "https://www.xiaohongshu.com/",
        "Origin": "https://www.xiaohongshu.com",
        "Accept": "application/json, text/plain, */*",
    }
    try:
        resp = resilient_session_get(
            sess,
            "https://edith.xiaohongshu.com/api/sns/web/v2/user/me",
            headers=headers,
            proxies={"http": None, "https": None},
            timeout=10,
        )
    except requests.RequestException as exc:
        return {
            "ok": False,
            "logged_in": False,
            "message": f"小红书探活请求失败（{type(exc).__name__}），请检查服务器网络或稍后重试。",
        }

    status_code = getattr(resp, "status_code", 0)
    if status_code in (461, 401):
        return {
            "ok": False,
            "logged_in": False,
            "status_code": status_code,
            "message": f"小红书登录态已过期或触发风控（HTTP {status_code}），请重新导出含 web_session 的 cookies.txt 并上传。",
        }
    if status_code != 200:
        return {
            "ok": False,
            "logged_in": False,
            "status_code": status_code,
            "message": f"小红书探活返回 HTTP {status_code}，请检查 Cookie 或网络状态。",
        }

    try:
        payload = resp.json()
    except ValueError:
        return {
            "ok": False,
            "logged_in": False,
            "message": "小红书返回非 JSON 响应，可能已触发风控验证。",
        }

    if not isinstance(payload, dict):
        return {
            "ok": False,
            "logged_in": False,
            "message": "小红书返回异常数据结构，登录态校验未通过。",
        }

    code = payload.get("code")
    data = payload.get("data")
    if code in (-100, -101):
        return {
            "ok": False,
            "logged_in": False,
            "message": "小红书登录态已过期或触发风控，请重新导出含 web_session 的 cookies.txt 并上传。",
        }

    if bool(payload.get("success")) and isinstance(data, dict) and len(data) > 0 and not data.get("guest"):
        nickname = str(data.get("nickname") or data.get("nick_name") or "").strip()
        return {
            "ok": True,
            "logged_in": True,
            "nickname": nickname,
            "message": "小红书登录态有效（user/me 验证通过）。",
        }

    return {
        "ok": False,
        "logged_in": False,
        "message": (
            "小红书当前仅返回匿名 guest 状态，登录态已过期或未登录，遇到 HTTP 461 风控时请重新上传含有效 web_session 的 cookies.txt。"
            if isinstance(data, dict) and data.get("guest")
            else "小红书登录态已过期或触发风控，请重新导出含 web_session 的 cookies.txt 并上传。"
        ),
    }


def verify_site_platform_cookies() -> dict:
    """一键探活全站默认生效的平台 Cookie（仅测全站配置，不受当前用户个人覆盖干扰）。"""
    from cookie_store import effective_cookie_source, get_request_user_id, set_request_user_id

    prev_uid = get_request_user_id()
    set_request_user_id(None)
    try:
        source = effective_cookie_source(None)
        bili_res = _verify_bilibili_site_cookies()
        xhs_res = _verify_xiaohongshu_site_cookies()
    finally:
        set_request_user_id(prev_uid)

    return {
        "checked_at": datetime.now(timezone.utc).isoformat(),
        "effective_source": source,
        "bilibili": bili_res,
        "xiaohongshu": xhs_res,
    }
