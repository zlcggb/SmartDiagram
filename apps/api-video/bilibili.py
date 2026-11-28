"""B 站视频解析：匿名 try_look + 非 WBI playurl（绕过 yt-dlp 412）。

公开投稿：匿名 Cookie + playurl?try_look=1 通常可拿到 720P/1080P，无需登录。
大会员专享 / 充电专属：仍需用户浏览器 Cookie（含有效大会员或 UP 主权限）。
"""
from __future__ import annotations

import re
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

import requests

from dns_fallback import is_dns_resolution_error, resilient_session_get
from platform_cookies import (
    get_anonymous_cookie_file,
    load_anonymous_into_session,
    prepare_session_cookies,
    resolve_cookies_file,
)

_VIEW_API = "https://api.bilibili.com/x/web-interface/view"
_PLAYURL_API = "https://api.bilibili.com/x/player/playurl"

_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
DOWNLOAD_HEADERS = {
    "User-Agent": _UA,
    "Referer": "https://www.bilibili.com/",
}

def _new_session() -> requests.Session:
    """为单次请求创建独立 Session（禁止继承系统代理），避免并发 Cookie 串号。"""
    s = requests.Session()
    s.trust_env = False
    return s

_LOGIN_HINT_MEMBER = (
    "该视频含大会员专享清晰度或内容。请在浏览器用有效大会员（或对该片有权限的账号）登录 bilibili.com 后，"
    "导出 cookies.txt：线上请在管理控制台或头像菜单「平台 Cookie」上传；本机开发可勾选「读取浏览器登录态」或放到 backend/cookies.txt。"
)
_LOGIN_HINT_LOW = (
    "当前匿名仅解析到较低清晰度。若需更高画质，可在浏览器登录 B 站后导出 cookies.txt，"
    "或勾选「读取浏览器登录态」。"
)

_BVID_RE = re.compile(r"BV[0-9A-Za-z]{10}", re.I)
_AVID_RE = re.compile(r"av(\d+)", re.I)

# B 站 qn 与清晰度对照（accept_description 缺失时的兜底）
_QN_LABELS: dict[int, str] = {
    127: "8K",
    120: "4K",
    116: "1080P60",
    112: "1080P+",
    80: "1080P",
    64: "720P",
    32: "480P",
    16: "360P",
}


def is_bilibili_url(url: str) -> bool:
    low = (url or "").lower()
    return "bilibili.com" in low or "b23.tv" in low


# 跟踪参数易触发风控，与社区 yt-dlp/B站插件实践一致
_BILI_TRACKING_QUERY_KEYS = frozenset(
    k.lower()
    for k in (
        "share_source",
        "vd_source",
        "spm_id_from",
        "spm_id",
        "trackid",
        "source",
        "from",
        "unique_k",
    )
)


def clean_bilibili_page_url(url: str) -> str:
    """去掉 B 站 URL 上的跟踪 query，保留 bvid / p 等必要参数。"""
    if not url:
        return url
    parsed = urlparse(url.strip())
    if "bilibili.com" not in (parsed.netloc or "").lower():
        return url.strip()
    qs = parse_qs(parsed.query, keep_blank_values=False)
    filtered = {k: v for k, v in qs.items() if k.lower() not in _BILI_TRACKING_QUERY_KEYS}
    new_query = urlencode(filtered, doseq=True)
    path = parsed.path or ""
    if re.search(r"/video/BV[0-9A-Za-z]{10}/?$", path, re.I):
        path = path.rstrip("/")
    return urlunparse(
        (parsed.scheme or "https", parsed.netloc, path, parsed.params, new_query, "")
    )


def _request_headers() -> dict[str, str]:
    return {
        **DOWNLOAD_HEADERS,
        "Accept": "application/json, text/plain, */*",
        "Origin": "https://www.bilibili.com",
        "Sec-Fetch-Dest": "empty",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "same-site",
    }


def extract_bvid(url: str) -> str | None:
    if not url:
        return None
    m = _BVID_RE.search(url)
    if m:
        return m.group(0)
    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    for key in ("bvid",):
        if key in qs and qs[key]:
            cand = qs[key][0]
            if _BVID_RE.fullmatch(cand):
                return cand
    return None


def extract_avid(url: str) -> int | None:
    m = _AVID_RE.search(url or "")
    return int(m.group(1)) if m else None


def _reload_anonymous_cookies(session: requests.Session, *, force_refresh: bool = False) -> None:
    get_anonymous_cookie_file(refresh=force_refresh)
    load_anonymous_into_session(session)


def _api_get(
    session: requests.Session | str,
    url: str | dict | None = None,
    params: dict | None = None,
    *,
    _retried: bool = False,
) -> dict:
    # 兼容 transcript.py 等旧调用方以 (url, params) 形式直接调用
    if isinstance(session, str):
        params = url if isinstance(url, dict) else params
        url = session
        session = _new_session()
        prepare_session_cookies(session, None)
    if not isinstance(url, str) or not url:
        raise ValueError("B 站接口 URL 不能为空")

    try:
        resp = resilient_session_get(
            session,
            url,
            params=params,
            headers=_request_headers(),
            timeout=20,
            proxies={"http": None, "https": None},
        )
        if resp.status_code == 412 and not _retried and not resolve_cookies_file():
            _reload_anonymous_cookies(session, force_refresh=True)
            prepare_session_cookies(session, None)
            return _api_get(session, url, params, _retried=True)
        resp.raise_for_status()
        data = resp.json()
    except requests.HTTPError as e:
        if e.response is not None and e.response.status_code == 412:
            raise ValueError(
                "B 站 HTTP 412（反爬校验）。公开视频请重试；仍失败请将浏览器导出的 cookies.txt "
                "上传到管理台/个人 Cookie 或放到服务器 cookies.txt（线上站点无法读取您本机 Firefox/Chrome）。"
            ) from e
        raise ValueError(f"B 站接口请求失败：{e}") from e
    except requests.RequestException as e:
        if is_dns_resolution_error(e):
            raise ValueError(
                "无法解析 B 站域名（本机 DNS 异常，浏览器可能因 DoH 仍能打开 B 站）。"
                "请检查服务器 DNS（如 223.5.5.5、119.29.29.29）后重试；"
                "项目已启用 DoH 回退，若仍失败请设置环境变量 BILIBILI_FORCE_DOH=1 再试。"
            ) from e
        raise ValueError(f"B 站接口请求失败：{e}") from e
    except ValueError as e:
        raise ValueError(f"B 站接口请求失败：{e}") from e
    code = data.get("code")
    if code == -412 and not _retried and not resolve_cookies_file():
        _reload_anonymous_cookies(session, force_refresh=True)
        prepare_session_cookies(session, None)
        return _api_get(session, url, params, _retried=True)
    if code != 0:
        msg = data.get("message") or "未知错误"
        if code == -412:
            raise ValueError(
                "B 站 API -412（请求被风控）。请导出 bilibili.com 的 cookies.txt 并上传到管理台/"
                "个人 Cookie 后重试；或更换出口 IP。"
            )
        bvid_hint = (params or {}).get("bvid") if isinstance(params, dict) else None
        if msg in ("请求错误", "请求出错") and bvid_hint:
            raise ValueError(
                f"B 站返回错误：{msg}（BV={bvid_hint}）。请核对地址栏 BV 号是否一致（勿多/少字符）；"
                "分享链可直接粘贴，无需去掉 ?share_source= 等参数。"
            )
        raise ValueError(f"B 站返回错误：{msg}")
    return data.get("data") or {}


def _warm_session(session: requests.Session | str, page_url: str | None = None) -> None:
    if isinstance(session, str):
        page_url = session
        session = _new_session()
    if not page_url:
        return
    try:
        resilient_session_get(
            session,
            page_url,
            headers=DOWNLOAD_HEADERS,
            timeout=15,
            proxies={"http": None, "https": None},
        )
    except requests.RequestException:
        pass


def _stream_url(item: dict) -> str | None:
    return item.get("baseUrl") or ((item.get("backupUrl") or [None])[0])


def _videos_by_qn(videos: list[dict]) -> dict[int, dict]:
    """同一 qn 可能有多条编码（AVC/HEVC），取带宽最高的一条。"""
    by_qn: dict[int, dict] = {}
    for v in videos:
        qn = v.get("id")
        if qn is None or not _stream_url(v):
            continue
        prev = by_qn.get(qn)
        if not prev or (v.get("bandwidth") or 0) > (prev.get("bandwidth") or 0):
            by_qn[qn] = v
    return by_qn


def _build_quality_options(play_data: dict) -> list[dict]:
    """从 playurl 的 DASH 流构建可选清晰度列表。"""
    dash = play_data.get("dash") or {}
    by_qn = _videos_by_qn(dash.get("video") or [])
    if not by_qn:
        return []

    accept_q = play_data.get("accept_quality") or []
    accept_desc = play_data.get("accept_description") or []
    desc_by_qn = dict(zip(accept_q, accept_desc))

    options: list[dict] = []
    for qn in sorted(by_qn, reverse=True):
        v = by_qn[qn]
        label = desc_by_qn.get(qn) or _QN_LABELS.get(qn)
        if not label and v.get("height"):
            label = f"{v['height']}p"
        label = label or f"qn{qn}"
        options.append(
            {
                "format_id": f"bilibili_qn_{qn}",
                "quality": label,
                "qn": qn,
                "height": v.get("height"),
                "ext": "mp4",
                "filesize": v.get("size"),
            }
        )
    return options


def parse_bilibili_qn(format_id: str | None) -> int | None:
    """从 format_id（如 bilibili_qn_64）解析 qn；None 表示取最高可用。"""
    if not format_id or format_id == "bilibili_best":
        return None
    if format_id.startswith("bilibili_qn_"):
        try:
            return int(format_id.rsplit("_", 1)[-1])
        except ValueError:
            return None
    return None


def _pick_streams(play_data: dict, qn: int | None = None) -> tuple[str, str | None]:
    """从 playurl 响应中取指定清晰度（qn）的视频流 + 音频流 URL。"""
    dash = play_data.get("dash") or {}
    by_qn = _videos_by_qn(dash.get("video") or [])
    audios = dash.get("audio") or []

    if by_qn:
        if qn is not None and qn in by_qn:
            chosen = by_qn[qn]
        elif qn is not None:
            # 匿名 Cookie 可能拿不到请求的档位，降到不高于 qn 的最高档
            lower = [q for q in by_qn if q <= qn]
            chosen = by_qn[max(lower)] if lower else by_qn[max(by_qn)]
        else:
            chosen = by_qn[max(by_qn)]
        v_url = _stream_url(chosen)
        a_url = None
        if audios:
            best_a = max(audios, key=lambda x: x.get("bandwidth") or 0)
            a_url = _stream_url(best_a)
        if v_url:
            return v_url, a_url

    durl = play_data.get("durl") or []
    if durl and durl[0].get("url"):
        return durl[0]["url"], None
    raise ValueError("未从 B 站 playurl 取得可下载地址（可能需大会员或登录）。")


def _has_premium_only_label(play_data: dict) -> bool:
    """accept 列表里是否标明大会员专享清晰度。"""
    for desc in play_data.get("accept_description") or []:
        if desc and "大会员" in str(desc):
            return True
    return False


def _fetch_play_data(
    session: requests.Session,
    bvid: str,
    cid: int,
    *,
    logged_in: bool,
    qn: int = 127,
    fnval: int = 4048,
    fourk: int | None = 1,
    platform: str | None = None,
    high_quality: int | None = None,
) -> dict:
    """拉 playurl（非 WBI，避免 412）。

    匿名用户加 try_look=1 可不登录拿到 720P/1080P（公开投稿）；
    登录态用 fnval=4048 拿 DASH 多档；prefer_muxed 时先以 fnval=1 尝试有声 MP4 合并流。
    """
    params: dict = {
        "bvid": bvid,
        "cid": cid,
        "qn": qn,
        "fnval": fnval,
    }
    if fourk is not None:
        params["fourk"] = fourk
    if platform is not None:
        params["platform"] = platform
    if high_quality is not None:
        params["high_quality"] = high_quality
    if not logged_in:
        params["try_look"] = 1
    return _api_get(session, _PLAYURL_API, params)


def _extract_durl_url(play_data: dict) -> str | None:
    """从 playurl 的 durl 列表中提取首段直链 URL。"""
    durl = play_data.get("durl") or []
    if not durl or not isinstance(durl[0], dict):
        return None
    item = durl[0]
    url = item.get("url")
    if url:
        return url
    backup = item.get("backup_url") or item.get("backupUrl") or []
    return backup[0] if backup else None


def _build_extract_result(
    *,
    bvid: str,
    cid: int,
    view: dict,
    page_url: str,
    video_url: str,
    audio_url: str | None,
    audio_urls: list[str],
    qualities: list[dict],
    selected_qn: int | None,
    play: dict,
    login_source: str,
) -> dict:
    max_qn = max((q["qn"] for q in qualities), default=(selected_qn or 0))
    login_hint = None
    if _has_premium_only_label(play) and login_source == "anonymous":
        login_hint = _LOGIN_HINT_MEMBER
    elif login_source == "anonymous" and 0 < max_qn < 64:
        login_hint = _LOGIN_HINT_LOW

    return {
        "bvid": bvid,
        "cid": cid,
        "title": (view.get("title") or "").strip() or str(bvid),
        "thumbnail": view.get("pic"),
        "duration": view.get("duration"),
        "uploader": (view.get("owner") or {}).get("name"),
        "video_url": video_url,
        "audio_url": audio_url,
        "audio_urls": audio_urls or ([audio_url] if audio_url else []),
        "webpage_url": page_url,
        "qualities": qualities,
        "selected_qn": selected_qn,
        "login_hint": login_hint,
    }


def extract_bilibili(
    url: str,
    page: int = 1,
    qn: int | None = None,
    browser: str | None = None,
    *,
    prefer_muxed: bool = False,
) -> dict:
    """解析 B 站视频，返回统一下载/播放信息（支持并发 Cookie 隔离与有声合并流优先）。"""
    url = clean_bilibili_page_url(url)
    get_anonymous_cookie_file(refresh=False)
    session = _new_session()
    login_source = prepare_session_cookies(session, browser)
    bvid = extract_bvid(url)
    avid = extract_avid(url)
    page_url = url
    if bvid:
        page_url = f"https://www.bilibili.com/video/{bvid}"
    _warm_session(session, page_url)

    params: dict = {}
    if bvid:
        params["bvid"] = bvid
    elif avid:
        params["aid"] = avid
    else:
        raise ValueError("无法从链接识别 B 站 BV 号或 av 号。")

    view = _api_get(session, _VIEW_API, params)
    pages = view.get("pages") or [{"cid": view.get("cid"), "page": 1}]
    cid = None
    for p in pages:
        if int(p.get("page") or 1) == page:
            cid = p.get("cid")
            break
    if not cid:
        cid = view.get("cid")
    if not cid:
        raise ValueError("无法取得视频分 P 的 cid。")

    bvid = view.get("bvid") or bvid
    logged_in = login_source != "anonymous"

    if prefer_muxed:
        req_qn = qn if qn is not None else 127
        for extra in ({"platform": "html5", "high_quality": 1}, {}):
            try:
                muxed_play = _fetch_play_data(
                    session,
                    bvid,
                    cid,
                    logged_in=logged_in,
                    qn=req_qn,
                    fnval=1,
                    fourk=None,
                    platform=extra.get("platform"),
                    high_quality=extra.get("high_quality"),
                )
                durl_url = _extract_durl_url(muxed_play)
                if durl_url:
                    return _build_extract_result(
                        bvid=bvid,
                        cid=cid,
                        view=view,
                        page_url=page_url,
                        video_url=durl_url,
                        audio_url=None,
                        audio_urls=[],
                        qualities=_build_quality_options(muxed_play),
                        selected_qn=muxed_play.get("quality") or qn,
                        play=muxed_play,
                        login_source=login_source,
                    )
            except Exception:
                continue

    play = _fetch_play_data(session, bvid, cid, logged_in=logged_in)
    qualities = _build_quality_options(play)
    if not qualities:
        raise ValueError("未获取到可下载的清晰度（高画质可能需要登录或大会员）。")

    selected_qn = qn
    if selected_qn is None:
        selected_qn = qualities[0]["qn"]
    video_url, audio_url = _pick_streams(play, selected_qn)
    audio_urls: list[str] = []
    dash = play.get("dash") or {}
    for a in dash.get("audio") or []:
        u = _stream_url(a)
        if u and u not in audio_urls:
            audio_urls.append(u)
        for bu in a.get("backupUrl") or []:
            if bu and bu not in audio_urls:
                audio_urls.append(bu)

    return _build_extract_result(
        bvid=bvid,
        cid=cid,
        view=view,
        page_url=page_url,
        video_url=video_url,
        audio_url=audio_url,
        audio_urls=audio_urls,
        qualities=qualities,
        selected_qn=selected_qn,
        play=play,
        login_source=login_source,
    )
