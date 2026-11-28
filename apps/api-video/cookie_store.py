"""平台 Cookie 文件存储：管理员全站默认 + 用户个人覆盖（Netscape cookies.txt）。"""
from __future__ import annotations

import os
import tempfile
import uuid
from contextvars import ContextVar
from datetime import datetime, timezone
from http.cookiejar import MozillaCookieJar
from pathlib import Path

_BACKEND_DIR = Path(__file__).resolve().parent
_DEFAULT_COOKIES_FILE = _BACKEND_DIR / "cookies.txt"
_COOKIES_FILE_ENV = os.environ.get("COOKIES_FILE")

# 固定相对 backend 目录，避免相对存储路径导致目录嵌套漂移
COOKIES_ROOT = Path(
    os.environ.get("PLATFORM_COOKIES_DIR", str(_BACKEND_DIR / "data" / "platform_cookies"))
)

ADMIN_COOKIE_FILE = COOKIES_ROOT / "admin.cookies.txt"
USER_COOKIES_DIR = COOKIES_ROOT / "users"

MAX_COOKIE_BYTES = 512 * 1024

_request_user_id: ContextVar[str | None] = ContextVar("request_user_id", default=None)


def _migrate_legacy_admin_cookie_file() -> None:
    """旧版误写到嵌套 data 目录下的全站 Cookie 迁回标准路径。"""
    legacy = _BACKEND_DIR / "backend" / "data" / "platform_cookies" / "admin.cookies.txt"
    if not legacy.is_file() or ADMIN_COOKIE_FILE.is_file():
        return
    ADMIN_COOKIE_FILE.parent.mkdir(parents=True, exist_ok=True)
    legacy.replace(ADMIN_COOKIE_FILE)


def set_request_user_id(user_id: str | None) -> None:
    _request_user_id.set(user_id)


def get_request_user_id() -> str | None:
    return _request_user_id.get()


def _ensure_dirs() -> None:
    COOKIES_ROOT.mkdir(parents=True, exist_ok=True)
    USER_COOKIES_DIR.mkdir(parents=True, exist_ok=True)


def _safe_user_id(user_id: str) -> str:
    if not isinstance(user_id, str) or not user_id.strip():
        raise ValueError("user_id 不能为空")
    try:
        return str(uuid.UUID(user_id))
    except (ValueError, AttributeError, TypeError):
        return str(uuid.uuid5(uuid.NAMESPACE_DNS, user_id))


def user_cookies_path(user_id: str) -> Path:
    return USER_COOKIES_DIR / f"{_safe_user_id(user_id)}.cookies.txt"


def _file_meta(path: Path) -> dict | None:
    if not path.is_file():
        return None
    st = path.stat()
    return {
        "configured": True,
        "updated_at": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(),
        "size_bytes": st.st_size,
    }


def cookie_jar_platform_flags(jar: MozillaCookieJar) -> dict[str, bool]:
    has_bili = False
    has_xhs = False
    has_xhs_web_session = False
    for c in jar:
        domain = (c.domain or "").lower()
        name = (c.name or "").lower()
        if "bilibili" in domain:
            has_bili = True
        if "xiaohongshu" in domain or "rednote" in domain:
            has_xhs = True
            if name == "web_session" and (c.value or "").strip():
                has_xhs_web_session = True
    return {
        "has_bilibili": has_bili,
        "has_xiaohongshu": has_xhs,
        "has_xhs_web_session": has_xhs_web_session,
    }


def platform_flags_from_path(path: Path) -> dict[str, bool]:
    if not path.is_file():
        return {
            "has_bilibili": False,
            "has_xiaohongshu": False,
            "has_xhs_web_session": False,
        }
    jar = MozillaCookieJar(str(path))
    try:
        jar.load(ignore_discard=True, ignore_expires=True)
    except Exception:
        return {
            "has_bilibili": False,
            "has_xiaohongshu": False,
            "has_xhs_web_session": False,
        }
    return cookie_jar_platform_flags(jar)


def validate_netscape_cookie_file(content: bytes) -> None:
    if not content or not content.strip():
        raise ValueError("文件为空")
    if len(content) > MAX_COOKIE_BYTES:
        raise ValueError(f"文件超过 {MAX_COOKIE_BYTES // 1024} KB 上限")
    text = content.decode("utf-8", errors="replace")
    if "# Netscape HTTP Cookie File" not in text and "# HTTP Cookie File" not in text:
        if not any(
            m in text
            for m in (
                "bilibili.com",
                "xiaohongshu.com",
                "rednote.com",
            )
        ):
            raise ValueError(
                "请上传 Netscape 格式的 cookies.txt（扩展导出），"
                "且需包含 bilibili.com 或 xiaohongshu.com 域名"
            )
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(mode="wb", suffix=".cookies.txt", delete=False) as tmp:
            tmp.write(content)
            tmp_path = tmp.name
        jar = MozillaCookieJar(tmp_path)
        jar.load(ignore_discard=True, ignore_expires=True)
    except Exception as e:
        raise ValueError(f"cookies.txt 格式无法解析：{e}") from e
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
    flags = cookie_jar_platform_flags(jar)
    if not flags["has_bilibili"] and not flags["has_xiaohongshu"]:
        raise ValueError(
            "文件中未找到 bilibili.com 或 xiaohongshu.com 相关 Cookie。"
            "请在浏览器打开对应站点并登录（小红书需含 web_session）后重新导出。"
        )


def _write_atomic(path: Path, content: bytes) -> None:
    _ensure_dirs()
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(content)
    try:
        os.chmod(tmp, 0o600)
    except OSError:
        pass
    tmp.replace(path)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


def save_admin_cookies(content: bytes) -> dict:
    validate_netscape_cookie_file(content)
    _write_atomic(ADMIN_COOKIE_FILE, content)
    return admin_cookie_status()


def save_user_cookies(user_id: str, content: bytes) -> dict:
    validate_netscape_cookie_file(content)
    path = user_cookies_path(user_id)
    _write_atomic(path, content)
    return user_cookie_status(user_id)


def delete_admin_cookies() -> dict:
    if ADMIN_COOKIE_FILE.is_file():
        ADMIN_COOKIE_FILE.unlink(missing_ok=True)
    return admin_cookie_status()


def delete_user_cookies(user_id: str) -> dict:
    path = user_cookies_path(user_id)
    if path.is_file():
        path.unlink(missing_ok=True)
    return user_cookie_status(user_id)


def admin_cookie_status() -> dict:
    _migrate_legacy_admin_cookie_file()
    meta = _file_meta(ADMIN_COOKIE_FILE)
    platforms = (
        platform_flags_from_path(ADMIN_COOKIE_FILE)
        if meta
        else {"has_bilibili": False, "has_xiaohongshu": False, "has_xhs_web_session": False}
    )
    return {
        "admin_configured": bool(meta),
        "admin": meta or {"configured": False},
        "platforms": platforms,
    }


def admin_cookie_management_status() -> dict:
    """管理台 Cookie 页：全站文件 + 匿名池 + 员工默认解析态（不含个人覆盖）。"""
    from platform_cookies import (
        _ANON_COOKIE_FILE,
        bilibili_cookie_status,
        xiaohongshu_cookie_status,
    )

    base = admin_cookie_status()
    anon_meta = _file_meta(_ANON_COOKIE_FILE)
    anon_platforms = (
        platform_flags_from_path(_ANON_COOKIE_FILE)
        if anon_meta
        else {"has_bilibili": False, "has_xiaohongshu": False, "has_xhs_web_session": False}
    )
    prev_uid = get_request_user_id()
    set_request_user_id(None)
    try:
        bili_runtime = bilibili_cookie_status()
        xhs_runtime = xiaohongshu_cookie_status()
    finally:
        set_request_user_id(prev_uid)

    effective_source = effective_cookie_source(None)
    return {
        **base,
        "effective_source": effective_source,
        "anonymous_pool": {
            "configured": bool(anon_meta),
            "updated_at": (anon_meta or {}).get("updated_at"),
            "size_bytes": (anon_meta or {}).get("size_bytes"),
            "platforms": anon_platforms,
        },
        "runtime": {
            "bilibili": bili_runtime,
            "xiaohongshu": xhs_runtime,
        },
        "guides": {},
    }


def user_cookie_status(user_id: str) -> dict:
    user_path = user_cookies_path(user_id)
    user_meta = _file_meta(user_path)
    admin_meta = _file_meta(ADMIN_COOKIE_FILE)
    effective = effective_cookie_source(user_id)
    return {
        "user_configured": bool(user_meta),
        "user": user_meta or {"configured": False},
        "admin_configured": bool(admin_meta),
        "effective_source": effective,
        "hint": _hint_for_effective(effective),
    }


def effective_cookie_source(user_id: str | None = None) -> str:
    uid = user_id or get_request_user_id()
    if uid:
        if user_cookies_path(uid).is_file():
            return "user"
    if ADMIN_COOKIE_FILE.is_file():
        return "admin"
    if _COOKIES_FILE_ENV and os.path.isfile(_COOKIES_FILE_ENV):
        return "env_file"
    if _DEFAULT_COOKIES_FILE.is_file():
        return "legacy_file"
    return "anonymous"


def _hint_for_effective(source: str) -> str:
    if source == "user":
        return "当前解析将使用您上传的个人 Cookie（优先于管理员全站配置）。"
    if source == "admin":
        return "当前解析使用管理员配置的全站 Cookie。"
    if source in ("env_file", "legacy_file"):
        return "当前解析使用服务器上的 cookies 文件（运维挂载）。"
    return (
        "未配置 Cookie，将使用匿名指纹自动解析；"
        "云服务器或小红书风控较严时可能失败，可联系管理员配置全站 Cookie。"
    )


def resolve_effective_cookies_path() -> str | None:
    """优先级：当前用户上传 > 管理员全站 > COOKIES_FILE > backend/cookies.txt。"""
    uid = get_request_user_id()
    if uid:
        up = user_cookies_path(uid)
        if up.is_file():
            return str(up)
    if ADMIN_COOKIE_FILE.is_file():
        return str(ADMIN_COOKIE_FILE)
    if _COOKIES_FILE_ENV and os.path.isfile(_COOKIES_FILE_ENV):
        return _COOKIES_FILE_ENV
    if _DEFAULT_COOKIES_FILE.is_file():
        return str(_DEFAULT_COOKIES_FILE)
    return None
