"""FastAPI 入口：视频学习助手（解析 / 下载 / AI 总结 / 导图 / 测验 / 问答 / 学习库 / 管理）。"""
import os
import uuid
from typing import Optional

from env_loader import load_local_env

load_local_env()

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from auth_service import bootstrap_initial_admin
from db import close_pool, db_cursor, run_migrations
from downloader import classify_error, download_video, get_video_info
from url_normalize import extract_url_from_text
from proxy_config import ensure_proxy_env
from tasks import create_task, get_task, request_cancel, request_pause, request_resume
from ai_routes import router as ai_router
from media_routes import router as media_router
from auth_routes import router as auth_router
from admin_routes import router as admin_router
from library_routes import router as library_router
from docs_routes import router as docs_router
from coach_lab.routes import router as coach_lab_router
from wiki_routes import router as wiki_router
from community_routes import router as community_router
from session_auth import optional_user

logger = logging.getLogger(__name__)
ensure_proxy_env()


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        logger.info("正在执行视频助手 PostgreSQL 数据库迁移...")
        run_migrations()
        logger.info("数据库迁移已完成")
        admin_user = bootstrap_initial_admin()
        if admin_user:
            logger.info("超级管理员就绪: %s (%s)", admin_user.get("email"), admin_user.get("role"))
        try:
            with db_cursor() as cur:
                cur.execute(
                    """
                    UPDATE analyses
                    SET status = 'error', error = '服务异常重启，任务中断', finished_at = now()
                    WHERE status IN ('queued', 'transcribing', 'local_asr', 'analyzing_frames', 'summarizing')
                    """
                )
        except Exception as e:
            logger.debug("清理中断任务跳过: %s", e)
    except Exception as e:
        logger.error("数据库初始化启动失败: %s", e)

    import threading

    def _warm_platform_cookies() -> None:
        try:
            from platform_cookies import bilibili_cookie_status, refresh_anonymous_cookies

            refresh_anonymous_cookies(force=True)
            st = bilibili_cookie_status()
            logger.info(
                "B 站 Cookie 预热完成: user_file=%s anonymous_buvid=%s",
                st.get("user_cookies_configured"),
                st.get("anonymous_has_buvid"),
            )
            if not st.get("user_cookies_configured") and not st.get("anonymous_has_buvid"):
                logger.warning(
                    "未检测到 buvid 且未挂载 cookies.txt，B 站解析在云机房 IP 上可能 HTTP 412。"
                )
        except Exception as e:
            logger.warning("B 站匿名 Cookie 预热跳过: %s", e)

    threading.Thread(target=_warm_platform_cookies, daemon=True).start()

    yield

    close_pool()


app = FastAPI(title="SmartDiagram Video Assistant API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def attach_request_user_for_cookies(request: Request, call_next):
    """已登录用户的解析请求优先使用其上传的平台 Cookie，并缓存解析结果供依赖复用。"""
    from cookie_store import set_request_user_id
    from session_auth import (
        reset_request_resolved_user,
        resolve_user_from_bearer,
        set_request_resolved_user,
    )

    user = await asyncio.to_thread(
        resolve_user_from_bearer, request.headers.get("authorization")
    )
    set_request_user_id(user["id"] if user else None)
    user_token = set_request_resolved_user(user)
    try:
        return await call_next(request)
    finally:
        reset_request_resolved_user(user_token)
        set_request_user_id(None)

app.include_router(ai_router)
app.include_router(media_router)
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(library_router)
app.include_router(docs_router)
app.include_router(coach_lab_router)
app.include_router(community_router)
app.include_router(wiki_router)


ALLOWED_BROWSERS = {
    "brave",
    "chrome",
    "chromium",
    "edge",
    "firefox",
    "opera",
    "safari",
    "vivaldi",
}


def _normalize_browser(browser: Optional[str]) -> Optional[str]:
    if not browser:
        return None
    b = browser.strip().lower()
    if b not in ALLOWED_BROWSERS:
        raise HTTPException(status_code=400, detail=f"不支持的浏览器：{browser}")
    return b


class InfoRequest(BaseModel):
    url: str
    browser: Optional[str] = None


class DownloadRequest(BaseModel):
    url: str
    format_id: Optional[str] = None
    title: Optional[str] = None
    browser: Optional[str] = None


@app.get("/api/health")
def health():
    from cloud_asr import get_asr_provider, is_cloud_asr_available
    from llm_client import get_llm_model, get_llm_provider, is_configured
    from proxy_config import get_overseas_proxy
    from x_twmd import resolve_twmd_path
    from auth_service import is_auth_configured
    from db import is_app_db_configured, is_db_ready

    return {
        "status": "ok",
        "llm_configured": is_configured(),
        "llm_provider": get_llm_provider(),
        "llm_model": get_llm_model(),
        "cloud_asr_available": is_cloud_asr_available(),
        "asr_provider": get_asr_provider(),
        "overseas_proxy": get_overseas_proxy(),
        "twmd": resolve_twmd_path(),
        "auth_configured": is_auth_configured(),
        "app_db_configured": is_app_db_configured(),
        "db_ready": is_db_ready(),
        "database_type": "postgresql",
        "bilibili": _bilibili_cookie_status(),
        "xiaohongshu": _xiaohongshu_cookie_status(),
    }


def _bilibili_cookie_status():
    from platform_cookies import bilibili_cookie_status

    return bilibili_cookie_status()


def _xiaohongshu_cookie_status():
    from platform_cookies import xiaohongshu_cookie_status

    return xiaohongshu_cookie_status()


@app.post("/api/info")
def api_info(req: InfoRequest):
    raw_url = (req.url or "").strip()
    if not raw_url:
        raise HTTPException(status_code=400, detail="URL 不能为空")
    from url_normalize import normalize_url

    browser = _normalize_browser(req.browser)
    try:
        url = normalize_url(raw_url)
        return get_video_info(url, browser=browser)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=classify_error(e))


def _download_with_user_cookies(
    user_id: str | None,
    url: str,
    format_id: str | None,
    task_id: str,
    title: str | None,
    browser: str | None,
) -> None:
    from cookie_store import set_request_user_id

    set_request_user_id(user_id)
    try:
        download_video(url, format_id, task_id, title, browser)
    finally:
        set_request_user_id(None)


@app.post("/api/download")
def api_download(
    req: DownloadRequest,
    background: BackgroundTasks,
    user: Optional[dict] = Depends(optional_user),
):
    raw_url = (req.url or "").strip()
    if not raw_url:
        raise HTTPException(status_code=400, detail="URL 不能为空")
    extracted = extract_url_from_text(raw_url)
    url = extracted if extracted else raw_url
    browser = _normalize_browser(req.browser)
    task_id = uuid.uuid4().hex
    create_task(task_id, url, title=req.title)
    uid = user["id"] if user else None
    background.add_task(
        _download_with_user_cookies,
        uid,
        url,
        req.format_id,
        task_id,
        req.title,
        browser,
    )
    return {"task_id": task_id}


@app.get("/api/progress/{task_id}")
def api_progress(task_id: str):
    t = get_task(task_id)
    if not t:
        raise HTTPException(status_code=404, detail="任务不存在")
    return {
        "status": t["status"],
        "percent": t["percent"],
        "speed": t["speed"],
        "eta": t["eta"],
        "error": t["error"],
        "error_code": t.get("error_code"),
        "filename": t["filename"],
    }


_ACTIVE = {"queued", "downloading", "paused", "processing"}


def _require_active_task(task_id: str) -> dict:
    t = get_task(task_id)
    if not t:
        raise HTTPException(status_code=404, detail="任务不存在")
    if t["status"] not in _ACTIVE:
        raise HTTPException(status_code=409, detail="任务已结束，无法操作")
    return t


@app.post("/api/cancel/{task_id}")
def api_cancel(task_id: str):
    _require_active_task(task_id)
    request_cancel(task_id)
    return {"ok": True}


@app.post("/api/pause/{task_id}")
def api_pause(task_id: str):
    t = _require_active_task(task_id)
    if t["status"] not in ("downloading", "paused"):
        raise HTTPException(status_code=409, detail="仅下载阶段可暂停")
    request_pause(task_id)
    return {"ok": True}


@app.post("/api/resume/{task_id}")
def api_resume(task_id: str):
    t = _require_active_task(task_id)
    if t["status"] != "paused":
        raise HTTPException(status_code=409, detail="任务未处于暂停状态")
    request_resume(task_id)
    return {"ok": True}


@app.get("/api/file/{task_id}")
def api_file(task_id: str):
    t = get_task(task_id)
    if not t:
        raise HTTPException(status_code=404, detail="任务不存在")
    if t["status"] != "finished" or not t["filepath"]:
        raise HTTPException(status_code=409, detail="文件尚未就绪")
    if not os.path.exists(t["filepath"]):
        raise HTTPException(status_code=404, detail="文件已失效")
    return FileResponse(
        t["filepath"],
        filename=t["filename"] or "video.mp4",
        media_type="application/octet-stream",
    )
