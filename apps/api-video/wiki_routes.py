"""视频研报 LLM Wiki API（须登录，仅本人数据）。"""
from __future__ import annotations

import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

import llm_client
import wiki_jobs
import wiki_quota
import wiki_repo
import wiki_service
from session_auth import require_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/wiki", tags=["wiki"])


class WikiHistoryMessage(BaseModel):
    """词条问答历史消息体。"""

    role: str
    content: str


class WikiAskRequest(BaseModel):
    """词条流式问答请求体。"""

    slug: str
    question: str
    history: Optional[list[WikiHistoryMessage]] = None


class WikiExploreRequest(BaseModel):
    """按话题/想法聚焦展开子图请求体。"""

    intent: str


def _quota_http(e: wiki_quota.WikiQuotaExceeded) -> HTTPException:
    return HTTPException(
        status_code=429,
        detail={"code": "wiki_quota_exceeded", "message": str(e), **e.status},
    )


@router.get("/graph")
def api_wiki_graph(user: dict = Depends(require_user)):
    """获取当前用户的 Wiki 概念节点与关联边图谱。"""
    return wiki_repo.get_graph(str(user["id"]))


@router.get("/pages/{slug}")
def api_wiki_page(slug: str, user: dict = Depends(require_user)):
    """获取单个 Wiki 词条详情（定义、论点来源、矛盾、关联词条）。"""
    page = wiki_repo.get_page(str(user["id"]), slug)
    if not page:
        raise HTTPException(status_code=404, detail="词条不存在")
    return page


@router.get("/usage")
def api_wiki_usage(user: dict = Depends(require_user)):
    """获取当前用户 Wiki 编译额度、待编译数、总研报数、管理员标识与后台任务状态。"""
    uid = str(user["id"])
    is_admin = user.get("role") == "admin"
    all_items = wiki_repo.list_ingest_items(uid, limit=500)
    return {
        "quota": wiki_quota.status(uid, is_admin=is_admin),
        "pending": len(wiki_repo.list_pending_analyses(uid)),
        "total_analyses": len(all_items),
        "is_admin": is_admin,
        "job": wiki_jobs.get_job_status(uid),
    }


@router.get("/job")
def api_wiki_job(user: dict = Depends(require_user)):
    """查询当前用户 Wiki 后台批量编译或全局整理任务进度。"""
    return wiki_jobs.get_job_status(str(user["id"]))


@router.get("/ingest-items")
def api_wiki_ingest_items(
    limit: int = Query(default=200, ge=1, le=500),
    user: dict = Depends(require_user),
):
    """列出当前用户全部已完成研报及其 Wiki 编译状态明细。"""
    return {"items": wiki_repo.list_ingest_items(str(user["id"]), limit=limit)}


@router.post("/ingest/{analysis_id}")
def api_wiki_ingest(analysis_id: str, force: bool = True, user: dict = Depends(require_user)):
    """手动编译单篇研报（默认 force，可重编译并执行单篇冲突检测）。"""
    is_admin = user.get("role") == "admin"
    try:
        return wiki_service.ingest_analysis(
            str(user["id"]),
            analysis_id,
            force=force,
            is_admin=is_admin,
            skip_conflicts=False,
        )
    except wiki_quota.WikiQuotaExceeded as e:
        raise _quota_http(e) from e
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from e


@router.post("/ingest-pending")
def api_wiki_ingest_pending(force_all: bool = False, user: dict = Depends(require_user)):
    """并发批量编译待入库（或管理员全量重编）研报，并在阶段 2 自动全局整理。"""
    is_admin = user.get("role") == "admin"
    if force_all and not is_admin:
        raise HTTPException(
            status_code=403,
            detail={"code": "forbidden", "message": "仅管理员可执行全量重编译"},
        )
    uid = str(user["id"])
    started, queued, job = wiki_jobs.start_batch_ingest(
        uid,
        force_all=force_all,
        is_admin=is_admin,
    )
    return {"queued": queued, "started": started, "job": job}


@router.post("/job/cancel")
def api_wiki_job_cancel(user: dict = Depends(require_user)):
    """请求停止当前正在运行的 Wiki 批量编译任务。"""
    return {"ok": True, "job": wiki_jobs.request_cancel(str(user["id"]))}


@router.post("/consolidate")
def api_wiki_consolidate(user: dict = Depends(require_user)):
    """手动触发全量 Wiki 知识整理（同义合并、跨界链接与跨视频冲突检测）。"""
    started, job = wiki_jobs.start_consolidation_job(str(user["id"]))
    return {"started": started, "job": job}


@router.post("/ask/stream")
def api_wiki_ask_stream(req: WikiAskRequest, user: dict = Depends(require_user)):
    """围绕指定词条及其关联网络进行 SSE 流式问答。"""
    if not llm_client.is_configured():
        raise HTTPException(
            status_code=503,
            detail={
                "code": "llm_not_configured",
                "message": "AI 问答未启用：服务端未配置大模型 API Key。",
            },
        )
    slug = (req.slug or "").strip()
    if not slug:
        raise HTTPException(status_code=400, detail="词条标识不能为空")
    question = (req.question or "").strip()
    if not question:
        raise HTTPException(status_code=400, detail="问题不能为空")
    if len(question) > 2000:
        raise HTTPException(status_code=400, detail="问题过长（最多 2000 字）")

    history = (
        [{"role": h.role, "content": h.content} for h in req.history]
        if req.history
        else None
    )
    uid = str(user["id"])

    def event_gen():
        try:
            for item in wiki_service.ask_wiki_stream(uid, slug, question, history):
                yield f"data: {json.dumps(item, ensure_ascii=False)}\n\n"
        except Exception as e:  # noqa: BLE001
            yield f"data: {json.dumps({'event': 'error', 'message': str(e)}, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_gen(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/explore")
def api_wiki_explore(req: WikiExploreRequest, user: dict = Depends(require_user)):
    """根据用户话题/想法挑选相关概念子图（不消耗 Wiki 编译额度）。"""
    intent = (req.intent or "").strip()
    if not intent:
        raise HTTPException(status_code=400, detail="请输入想探索的话题或想法")
    if len(intent) > 300:
        raise HTTPException(status_code=400, detail="探索话题过长（最多 300 字）")
    return wiki_service.explore_wiki(str(user["id"]), intent)
