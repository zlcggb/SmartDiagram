"""Wiki 编译编排：校验 → 幂等占位 → 扣额度 → 编译 → 写库。"""
from __future__ import annotations

import logging
import os
import threading

import llm_client
import wiki_quota
import wiki_repo
from db import db_cursor
from wiki_compiler import build_ops

logger = logging.getLogger(__name__)


def _llm_json(messages: list) -> dict:
    data = llm_client.chat_json(messages, temperature=0.2, max_tokens=2048)
    return data if isinstance(data, dict) else {}


def _load_report(user_id: str, analysis_id: str) -> dict:
    with db_cursor() as cur:
        cur.execute(
            "SELECT video_id, status, result FROM analyses WHERE id = %s AND user_id = %s",
            (analysis_id, user_id),
        )
        row = cur.fetchone()
    if not row:
        raise LookupError("研报不存在")
    if row["status"] != "done" or not row["result"]:
        raise ValueError("研报尚未完成")
    return {"video_id": str(row["video_id"]), "result": row["result"]}


def ingest_analysis(
    user_id: str, analysis_id: str, *, force: bool = False, llm_json=None
) -> dict:
    """把一篇研报编译进用户 Wiki。返回 {status: done|skipped, concepts, quota}。"""
    report = _load_report(user_id, analysis_id)
    if not wiki_repo.try_begin_ingest(user_id, analysis_id, force):
        return {"status": "skipped", "concepts": 0}
    try:
        quota = wiki_quota.consume(user_id)
    except wiki_quota.WikiQuotaExceeded:
        wiki_repo.finish_ingest(analysis_id, error="quota_exceeded")
        raise
    try:
        ops = build_ops(
            report["result"],
            catalog=wiki_repo.load_catalog(user_id),
            existing_claims=wiki_repo.load_existing_claims(user_id, analysis_id),
            llm_json=llm_json or _llm_json,
        )
        wiki_repo.apply_ops(user_id, analysis_id, report["video_id"], ops)
    except Exception as e:  # noqa: BLE001
        wiki_repo.finish_ingest(analysis_id, error=str(e))
        raise
    wiki_repo.finish_ingest(analysis_id)
    return {"status": "done", "concepts": len(ops["concepts"]), "quota": quota}


def auto_enabled() -> bool:
    return os.environ.get("VIDEO_WIKI_AUTO", "1").strip().lower() not in ("0", "false", "off", "")


def schedule_auto_ingest(analysis_id: str) -> None:
    """研报完成后异步编译；任何失败只记日志，不影响研报主流程。"""
    if not auto_enabled():
        return

    def _run() -> None:
        try:
            with db_cursor() as cur:
                cur.execute("SELECT user_id FROM analyses WHERE id = %s", (analysis_id,))
                row = cur.fetchone()
            if row and row["user_id"]:  # 游客研报 user_id 为空，不入 Wiki
                ingest_analysis(str(row["user_id"]), analysis_id)
        except wiki_quota.WikiQuotaExceeded:
            logger.info("Wiki 自动编译跳过（额度用完）: %s", analysis_id)
        except Exception as e:  # noqa: BLE001
            logger.warning("Wiki 自动编译失败 %s: %s", analysis_id, e)

    threading.Thread(target=_run, name=f"wiki-ingest-{analysis_id[:8]}", daemon=True).start()
