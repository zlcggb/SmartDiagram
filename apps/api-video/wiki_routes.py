"""视频研报 LLM Wiki API（须登录，仅本人数据）。"""
from __future__ import annotations

import logging
import threading

from fastapi import APIRouter, Depends, HTTPException

import wiki_quota
import wiki_repo
import wiki_service
from session_auth import require_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/wiki", tags=["wiki"])


def _quota_http(e: wiki_quota.WikiQuotaExceeded) -> HTTPException:
    return HTTPException(
        status_code=429,
        detail={"code": "wiki_quota_exceeded", "message": str(e), **e.status},
    )


@router.get("/graph")
def api_wiki_graph(user: dict = Depends(require_user)):
    return wiki_repo.get_graph(str(user["id"]))


@router.get("/pages/{slug}")
def api_wiki_page(slug: str, user: dict = Depends(require_user)):
    page = wiki_repo.get_page(str(user["id"]), slug)
    if not page:
        raise HTTPException(status_code=404, detail="词条不存在")
    return page


@router.get("/usage")
def api_wiki_usage(user: dict = Depends(require_user)):
    uid = str(user["id"])
    return {
        "quota": wiki_quota.status(uid),
        "pending": len(wiki_repo.list_pending_analyses(uid)),
    }


@router.post("/ingest/{analysis_id}")
def api_wiki_ingest(analysis_id: str, force: bool = True, user: dict = Depends(require_user)):
    """手动编译单篇研报（默认 force，可重编译）。"""
    try:
        return wiki_service.ingest_analysis(str(user["id"]), analysis_id, force=force)
    except wiki_quota.WikiQuotaExceeded as e:
        raise _quota_http(e) from e
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from e


@router.post("/ingest-pending")
def api_wiki_ingest_pending(user: dict = Depends(require_user)):
    """历史回填：后台依次编译尚未入库的研报，额度用完即停。"""
    uid = str(user["id"])
    ids = wiki_repo.list_pending_analyses(uid)
    if not ids:
        return {"queued": 0}

    def _run() -> None:
        for aid in ids:
            try:
                wiki_service.ingest_analysis(uid, aid)
            except wiki_quota.WikiQuotaExceeded:
                logger.info("Wiki 回填因额度用完停止: user=%s", uid)
                return
            except Exception as e:  # noqa: BLE001
                logger.warning("Wiki 回填失败 %s: %s", aid, e)

    threading.Thread(target=_run, name=f"wiki-backfill-{uid[:8]}", daemon=True).start()
    return {"queued": len(ids)}
