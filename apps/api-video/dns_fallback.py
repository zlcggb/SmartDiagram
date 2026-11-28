"""系统 DNS 不可用时的 DoH（DNS over HTTPS）回退。

部分网络（如路由器/运营商 DNS 无响应）会导致 Python/requests 解析失败，而浏览器因 DoH 仍可访问 B 站/小红书。
在首次连接因解析失败报错时，通过阿里/Cloudflare DoH 解析 IP 并临时 patch socket.getaddrinfo 后重试。
"""
from __future__ import annotations

import os
import socket
import threading
import time
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
from contextlib import contextmanager
from typing import Callable
from urllib.parse import urlparse

import requests

_REAL_GETADDRINFO = socket.getaddrinfo
_PATCH_LOCK = threading.Lock()
_PATCH_DEPTH = 0
_DOH_FETCH = threading.local()

# 仅用字面量 IP，避免 DoH 自身还要解析域名；国内网络优先阿里 223.5.5.5
_DOH_PROVIDERS: tuple[tuple[str, dict], ...] = (
    (
        "https://223.5.5.5/resolve",
        {"accept": "application/dns-json", "Host": "dns.alidns.com"},
    ),
    (
        "https://1.1.1.1/dns-query",
        {"accept": "application/dns-json"},
    ),
)

_RESOLVE_CACHE: dict[str, tuple[float, list[str]]] = {}
_SYSTEM_DNS_OK: dict[str, bool] = {}
_PLATFORM_DOH_ONLY: bool | None = None
_CACHE_TTL = float(os.environ.get("DOH_CACHE_TTL", "300"))
_PROBE_TIMEOUT = float(os.environ.get("DNS_PROBE_TIMEOUT", "3"))

_BILI_HOST_MARKERS = (
    "bilibili.com",
    "bilivideo.com",
    "hdslb.com",
    "bilicdn",
    "b23.tv",
)
_XHS_HOST_MARKERS = (
    "xiaohongshu.com",
    "xhslink.com",
    "xhslink.cn",
    "rednote.com",
    "xhscdn.com",
)


def _is_bilibili_host(hostname: str) -> bool:
    host = (hostname or "").lower()
    return any(m in host for m in _BILI_HOST_MARKERS)


def _is_platform_host(hostname: str) -> bool:
    host = (hostname or "").lower()
    if _is_bilibili_host(host):
        return True
    return any(m in host for m in _XHS_HOST_MARKERS)


def _platform_doh_only() -> bool:
    """本机若解析不了 B 站/小红书主域，后续国内平台请求一律走 DoH。"""
    global _PLATFORM_DOH_ONLY
    if _PLATFORM_DOH_ONLY is not None:
        return _PLATFORM_DOH_ONLY
    force = (os.environ.get("BILIBILI_FORCE_DOH") or os.environ.get("PLATFORM_FORCE_DOH") or "").strip().lower()
    if force in ("1", "true", "yes"):
        _PLATFORM_DOH_ONLY = True
        return True
    _PLATFORM_DOH_ONLY = not (
        _system_dns_works("api.bilibili.com") and _system_dns_works("www.xiaohongshu.com")
    )
    return _PLATFORM_DOH_ONLY


def _bilibili_doh_only() -> bool:
    return _platform_doh_only()


def _system_dns_works(hostname: str) -> bool:
    host = (hostname or "").strip().rstrip(".")
    if not host:
        return True
    cached = _SYSTEM_DNS_OK.get(host)
    if cached is not None:
        return cached

    def _probe() -> None:
        _REAL_GETADDRINFO(host, 443, type=socket.SOCK_STREAM)

    ok = False
    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            pool.submit(_probe).result(timeout=_PROBE_TIMEOUT)
        ok = True
    except (FuturesTimeoutError, OSError):
        ok = False
    _SYSTEM_DNS_OK[host] = ok
    return ok


def _doh_enabled() -> bool:
    v = (os.environ.get("DOH_FALLBACK") or "1").strip().lower()
    return v not in ("0", "false", "no", "off")


def is_dns_resolution_error(exc: BaseException) -> bool:
    """requests / urllib3 链路上的「无法解析主机名」类错误。"""
    seen: set[int] = set()
    cur: BaseException | None = exc
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        if isinstance(cur, socket.gaierror):
            return True
        msg = str(cur).lower()
        if "getaddrinfo failed" in msg or "failed to resolve" in msg or "nameresolutionerror" in msg:
            return True
        cur = cur.__cause__ or cur.__context__
    return False


def _pick_a_records(answer: list[dict]) -> list[str]:
    ips: list[str] = []
    for item in answer or []:
        if item.get("type") == 1 and item.get("data"):
            ips.append(str(item["data"]))
    return ips


def resolve_ipv4_via_doh(hostname: str) -> list[str]:
    """经 DoH 解析 A 记录；带简单 TTL 缓存。"""
    host = (hostname or "").strip().rstrip(".")
    if not host:
        return []

    now = time.monotonic()
    cached = _RESOLVE_CACHE.get(host)
    if cached and cached[0] > now:
        return list(cached[1])

    proxies = {"http": None, "https": None}
    last_err: Exception | None = None
    for base, headers in _DOH_PROVIDERS:
        try:
            # DoH 请求本身必须走系统 DNS / 字面量 IP，不可再进入 patch（否则递归 → MemoryError）
            _DOH_FETCH.active = True
            try:
                resp = requests.get(
                    base,
                    params={"name": host, "type": "A"},
                    headers=headers,
                    timeout=8,
                    proxies=proxies,
                )
            finally:
                _DOH_FETCH.active = False
            resp.raise_for_status()
            payload = resp.json()
            if payload.get("Status") not in (0, None):
                continue
            ips = _pick_a_records(payload.get("Answer") or [])
            if ips:
                _RESOLVE_CACHE[host] = (now + _CACHE_TTL, ips)
                return ips
        except Exception as e:  # noqa: BLE001
            last_err = e
            continue

    if last_err:
        raise ConnectionError(f"DoH 无法解析 {host}: {last_err}") from last_err
    return []


def _patched_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    if getattr(_DOH_FETCH, "active", False):
        return _REAL_GETADDRINFO(host, port, family, type, proto, flags)
    try:
        return _REAL_GETADDRINFO(host, port, family, type, proto, flags)
    except socket.gaierror:
        ips = resolve_ipv4_via_doh(str(host))
        if not ips:
            raise
        return _REAL_GETADDRINFO(ips[0], port, family, type, proto, flags)


@contextmanager
def doh_getaddrinfo_patch():
    global _PATCH_DEPTH
    with _PATCH_LOCK:
        _PATCH_DEPTH += 1
        if _PATCH_DEPTH == 1:
            socket.getaddrinfo = _patched_getaddrinfo  # type: ignore[assignment]
    try:
        yield
    finally:
        with _PATCH_LOCK:
            _PATCH_DEPTH -= 1
            if _PATCH_DEPTH == 0:
                socket.getaddrinfo = _REAL_GETADDRINFO


def _resilient_session_request(
    session: requests.Session,
    method: str,
    url: str,
    *,
    is_dns_error: Callable[[BaseException], bool] | None = None,
    **kwargs,
) -> requests.Response:
    """session.get/post：系统 DNS 不可用或解析失败时用 DoH。"""
    checker = is_dns_error or is_dns_resolution_error
    host = hostname_from_url(url) or ""
    use_doh = _doh_enabled() and host and (
        (_is_platform_host(host) and _platform_doh_only()) or not _system_dns_works(host)
    )
    call = getattr(session, method.lower())
    if use_doh:
        with doh_getaddrinfo_patch():
            return call(url, **kwargs)
    try:
        return call(url, **kwargs)
    except requests.RequestException as exc:
        if not _doh_enabled() or not checker(exc):
            raise
    with doh_getaddrinfo_patch():
        return call(url, **kwargs)


def resilient_session_get(
    session: requests.Session,
    url: str,
    *,
    is_dns_error: Callable[[BaseException], bool] | None = None,
    **kwargs,
) -> requests.Response:
    return _resilient_session_request(session, "get", url, is_dns_error=is_dns_error, **kwargs)


def resilient_session_post(
    session: requests.Session,
    url: str,
    *,
    is_dns_error: Callable[[BaseException], bool] | None = None,
    **kwargs,
) -> requests.Response:
    return _resilient_session_request(session, "post", url, is_dns_error=is_dns_error, **kwargs)


def resilient_requests_get(url: str, **kwargs) -> requests.Response:
    session = requests.Session()
    session.trust_env = kwargs.pop("trust_env", False)
    return resilient_session_get(session, url, **kwargs)


def hostname_from_url(url: str) -> str | None:
    return urlparse(url).hostname
