"""Wiki 编译编排：校验 → 幂等占位 → 扣额度 → 编译 → 写库；全量整理与词条流式问答。"""
from __future__ import annotations

import logging
import os
import threading
from typing import Iterator

import llm_client
import wiki_quota
import wiki_repo
from db import db_cursor
from wiki_compiler import (
    build_ask_messages,
    build_consolidation_ops,
    build_explore_subgraph,
    build_ops,
    detect_cross_video_conflicts,
    fallback_explore_subgraph,
)

logger = logging.getLogger(__name__)


def _llm_json(messages: list) -> dict:
    """调用大模型返回结构化 JSON 字典。"""
    data = llm_client.chat_json(messages, temperature=0.2, max_tokens=4096)
    return data if isinstance(data, dict) else {}


def _load_report(user_id: str, analysis_id: str) -> dict:
    """读取并校验指定用户的已完成研报记录。"""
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
    user_id: str,
    analysis_id: str,
    *,
    force: bool = False,
    is_admin: bool = False,
    skip_conflicts: bool = False,
    llm_json=None,
) -> dict:
    """把一篇研报编译进用户 Wiki。返回 {status: done|skipped, concepts, quota}。"""
    report = _load_report(user_id, analysis_id)
    if not wiki_repo.try_begin_ingest(user_id, analysis_id, force):
        return {"status": "skipped", "concepts": 0}
    try:
        quota = wiki_quota.consume(user_id, is_admin=is_admin)
    except wiki_quota.WikiQuotaExceeded:
        wiki_repo.finish_ingest(analysis_id, error="quota_exceeded")
        raise
    try:
        existing_claims = {} if skip_conflicts else wiki_repo.load_existing_claims(user_id, analysis_id)
        ops = build_ops(
            report["result"],
            catalog=wiki_repo.load_catalog(user_id),
            existing_claims=existing_claims,
            llm_json=llm_json or _llm_json,
            skip_conflicts=skip_conflicts,
        )
        wiki_repo.apply_ops(user_id, analysis_id, report["video_id"], ops)
    except Exception as e:  # noqa: BLE001
        wiki_repo.finish_ingest(analysis_id, error=str(e))
        raise
    wiki_repo.finish_ingest(analysis_id)
    return {"status": "done", "concepts": len(ops["concepts"]), "quota": quota}


def consolidate_wiki(user_id: str, llm_json=None) -> dict:
    """全局整理用户 Wiki：合并同义词条、建立跨界全局关联、检测跨视频冲突。"""
    fn = llm_json or _llm_json
    pages = wiki_repo.load_pages_for_consolidation(user_id)
    if len(pages) >= 2:
        c_ops = build_consolidation_ops(pages, fn)
        merges = c_ops.get("merges") or []
        cross_links = c_ops.get("cross_links") or []
    else:
        merges, cross_links = [], []
    apply_res = wiki_repo.apply_consolidation(user_id, merges, cross_links)

    pages_with_claims = wiki_repo.load_cross_video_claims(user_id)
    if pages_with_claims:
        conflicts = detect_cross_video_conflicts(pages_with_claims, fn)
    else:
        conflicts = []
    conflict_count = wiki_repo.replace_cross_video_conflicts(user_id, conflicts)
    return {
        "merged": int(apply_res.get("merged", 0)),
        "linked": int(apply_res.get("linked", 0)),
        "conflicts": int(conflict_count),
    }


def ask_wiki_stream(
    user_id: str,
    slug: str,
    question: str,
    history: list[dict] | None = None,
) -> Iterator[dict]:
    """基于单个词条及其邻接概念进行流式 RAG 问答，依次产出 citations / delta / done 或 error。"""
    try:
        page = wiki_repo.get_page(user_id, slug)
        if not page:
            yield {"event": "error", "message": "词条不存在"}
            return

        related_slugs = [r["slug"] for r in (page.get("related") or []) if r.get("slug")]
        neighbors = wiki_repo.get_neighbor_definitions(user_id, related_slugs)
        messages, citations = build_ask_messages(page, neighbors, question, history)
        yield {"event": "citations", "citations": citations}

        parts: list[str] = []
        for chunk in llm_client.chat_stream(messages, temperature=0.3, max_tokens=2048):
            if chunk:
                parts.append(chunk)
                yield {"event": "delta", "delta": chunk}
        answer = "".join(parts)
        yield {"event": "done", "answer": answer}
    except Exception as e:  # noqa: BLE001
        logger.warning("Wiki 词条流式问答异常 slug=%s: %s", slug, e)
        yield {"event": "error", "message": str(e)}


def explore_wiki(user_id: str, intent: str, llm_json=None) -> dict:
    """根据用户话题/想法提取聚焦子图；AI 不可用或异常时自动降级到关键词匹配。"""
    clean_intent = (intent or "").strip()
    catalog = wiki_repo.load_pages_for_consolidation(user_id)
    if not catalog or not clean_intent:
        return {
            "intent": clean_intent,
            "summary": "",
            "focus_slug": None,
            "slugs": [],
            "mode": "keyword",
        }
    if llm_json is not None or llm_client.is_configured():
        try:
            res = build_explore_subgraph(catalog, clean_intent, llm_json or _llm_json)
            return {"intent": clean_intent, **res}
        except Exception as e:  # noqa: BLE001
            logger.warning("Wiki AI 聚焦探索失败，已降级关键词匹配: %s", e)
    res = fallback_explore_subgraph(catalog, clean_intent)
    return {"intent": clean_intent, **res}


def auto_enabled() -> bool:
    return os.environ.get("VIDEO_WIKI_AUTO", "1").strip().lower() not in ("0", "false", "off", "")


def schedule_auto_ingest(analysis_id: str) -> None:
    """研报完成后异步编译；任何失败只记日志，不影响研报主流程。"""
    if not auto_enabled():
        return

    def _run() -> None:
        try:
            with db_cursor() as cur:
                cur.execute(
                    """
                    SELECT a.user_id, u.role
                    FROM analyses a
                    LEFT JOIN users u ON u.id = a.user_id
                    WHERE a.id = %s
                    """,
                    (analysis_id,),
                )
                row = cur.fetchone()
            if row and row["user_id"]:  # 游客研报 user_id 为空，不入 Wiki
                ingest_analysis(
                    str(row["user_id"]),
                    analysis_id,
                    is_admin=(row.get("role") == "admin"),
                )
        except wiki_quota.WikiQuotaExceeded:
            logger.info("Wiki 自动编译跳过（额度用完）: %s", analysis_id)
        except Exception as e:  # noqa: BLE001
            logger.warning("Wiki 自动编译失败 %s: %s", analysis_id, e)

    threading.Thread(target=_run, name=f"wiki-ingest-{analysis_id[:8]}", daemon=True).start()
