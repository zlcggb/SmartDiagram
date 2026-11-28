"""Wiki 并发批量编译与全量整理任务引擎（按 user_id 隔离内存态任务）。"""
from __future__ import annotations

import concurrent.futures
import logging
import os
import threading

import wiki_quota
import wiki_repo
import wiki_service

logger = logging.getLogger(__name__)

_lock = threading.Lock()
_jobs: dict[str, dict] = {}


def get_concurrency() -> int:
    """读取批量编译并发度环境变量 VIDEO_WIKI_CONCURRENCY（默认 4，限制在 1..8）。"""
    raw = os.environ.get("VIDEO_WIKI_CONCURRENCY", "4")
    try:
        val = int(str(raw).strip())
    except (TypeError, ValueError):
        val = 4
    return max(1, min(8, val))


def _idle_status() -> dict:
    """构造空闲默认任务状态。"""
    return {
        "running": False,
        "stage": "idle",
        "total": 0,
        "done": 0,
        "failed": 0,
        "running_titles": [],
        "concurrency": get_concurrency(),
        "message": "",
        "consolidation": None,
    }


def _snapshot(job: dict | None) -> dict:
    """生成只含对外标准字段的状态副本，避免外部读写竞态。"""
    if not job:
        return _idle_status()
    consolidation = job.get("consolidation")
    return {
        "running": bool(job["running"]),
        "stage": str(job["stage"]),
        "total": int(job["total"]),
        "done": int(job["done"]),
        "failed": int(job["failed"]),
        "running_titles": list(job["running_titles"]),
        "concurrency": int(job["concurrency"]),
        "message": str(job["message"]),
        "consolidation": dict(consolidation) if isinstance(consolidation, dict) else None,
    }


def get_job_status(user_id: str) -> dict:
    """获取指定用户当前的 Wiki 批量任务或整理任务状态。"""
    with _lock:
        return _snapshot(_jobs.get(user_id))


def request_cancel(user_id: str) -> dict:
    """请求取消正在运行的批量编译任务（不中断已完成单篇，仅停止调度剩余篇）。"""
    with _lock:
        job = _jobs.get(user_id)
        if job and job.get("running"):
            job["cancel_requested"] = True
            job["message"] = "正在停止剩余任务…"
        return _snapshot(job)


def start_batch_ingest(
    user_id: str,
    *,
    force_all: bool = False,
    is_admin: bool = False,
) -> tuple[bool, int, dict]:
    """启动两阶段并发批量编译：阶段 1 并发抽取（跳冲突），阶段 2 全局合并与跨视频查冲突。"""
    with _lock:
        existing = _jobs.get(user_id)
        if existing and existing.get("running"):
            return False, 0, _snapshot(existing)

    ids = (
        wiki_repo.list_all_done_analyses(user_id)
        if force_all
        else wiki_repo.list_pending_analyses(user_id)
    )
    if not ids:
        return False, 0, get_job_status(user_id)

    items = wiki_repo.list_ingest_items(user_id, limit=max(500, len(ids)))
    titles_map = {it["analysis_id"]: it["title"] for it in items}
    concurrency = get_concurrency()
    total = len(ids)

    with _lock:
        existing = _jobs.get(user_id)
        if existing and existing.get("running"):
            return False, 0, _snapshot(existing)
        job = {
            "running": True,
            "stage": "extracting",
            "total": total,
            "done": 0,
            "failed": 0,
            "running_titles": [],
            "concurrency": concurrency,
            "message": f"正在并发编译 {total} 篇研报（并发度 {concurrency}）…",
            "consolidation": None,
            "cancel_requested": False,
            "quota_stopped": False,
        }
        _jobs[user_id] = job
        initial_snap = _snapshot(job)

    def _run() -> None:
        active_titles: dict[str, str] = {}
        stop_flag = threading.Event()

        def _process_one(aid: str) -> None:
            if stop_flag.is_set():
                return
            with _lock:
                if job["cancel_requested"] or job["quota_stopped"]:
                    stop_flag.set()
                    return
                active_titles[aid] = titles_map.get(aid) or f"研报 {aid[:8]}"
                job["running_titles"] = list(active_titles.values())
            try:
                wiki_service.ingest_analysis(
                    user_id,
                    aid,
                    force=force_all,
                    is_admin=is_admin,
                    skip_conflicts=True,
                )
                with _lock:
                    job["done"] += 1
            except wiki_quota.WikiQuotaExceeded:
                stop_flag.set()
                with _lock:
                    job["quota_stopped"] = True
                    job["failed"] += 1
                    job["message"] = "今日编译额度已用完，已停止剩余任务"
            except Exception as e:  # noqa: BLE001
                logger.warning("Wiki 批量编译失败 %s: %s", aid, e)
                with _lock:
                    job["failed"] += 1
            finally:
                with _lock:
                    active_titles.pop(aid, None)
                    job["running_titles"] = list(active_titles.values())

        try:
            with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as executor:
                pending_futures: set[concurrent.futures.Future] = set()
                for aid in ids:
                    if stop_flag.is_set():
                        break
                    with _lock:
                        if job["cancel_requested"] or job["quota_stopped"]:
                            stop_flag.set()
                            break
                    pending_futures.add(executor.submit(_process_one, aid))

                while pending_futures:
                    done_set, pending_futures = concurrent.futures.wait(
                        pending_futures,
                        timeout=0.3,
                        return_when=concurrent.futures.FIRST_COMPLETED,
                    )
                    for fut in done_set:
                        try:
                            fut.result()
                        except Exception:  # noqa: BLE001
                            pass
                    with _lock:
                        should_stop = job["cancel_requested"] or job["quota_stopped"]
                    if should_stop:
                        stop_flag.set()
                        for fut in list(pending_futures):
                            if fut.cancel():
                                pending_futures.discard(fut)

            with _lock:
                cancelled = bool(job["cancel_requested"])
                quota_stopped = bool(job["quota_stopped"])
                done_cnt = int(job["done"])
                failed_cnt = int(job["failed"])
                job["running_titles"] = []

            if cancelled:
                with _lock:
                    job["stage"] = "cancelled"
                    job["message"] = f"已停止（已完成 {done_cnt}/{total} 篇）"
                    job["running"] = False
                return

            if done_cnt == 0:
                with _lock:
                    job["stage"] = "error"
                    if not quota_stopped:
                        job["message"] = f"编译失败（{failed_cnt} 篇失败）"
                    job["running"] = False
                return

            # 阶段 2：全量整理（同义词条合并 + 全局跨界关联 + 跨视频冲突检测）
            with _lock:
                job["stage"] = "consolidating"
                job["message"] = "正在整理全局知识网络与检测跨视频冲突…"

            consolidation = wiki_service.consolidate_wiki(user_id)
            merged = int(consolidation.get("merged", 0))
            linked = int(consolidation.get("linked", 0))
            conflicts = int(consolidation.get("conflicts", 0))

            with _lock:
                job["consolidation"] = consolidation
                job["stage"] = "done"
                if quota_stopped:
                    job["message"] = (
                        f"今日编译额度已用完（已编译 {done_cnt}/{total} 篇，"
                        f"合并 {merged} 个词条、新增 {linked} 条关联、发现 {conflicts} 处冲突）"
                    )
                elif failed_cnt > 0:
                    job["message"] = (
                        f"编译完成：成功 {done_cnt} 篇、失败 {failed_cnt} 篇"
                        f"（合并 {merged} 个词条、新增 {linked} 条关联、发现 {conflicts} 处冲突）"
                    )
                else:
                    job["message"] = (
                        f"编译完成：共 {done_cnt} 篇研报，"
                        f"合并 {merged} 个词条、新增 {linked} 条跨界关联、发现 {conflicts} 处冲突"
                    )
                job["running"] = False
        except Exception as e:  # noqa: BLE001
            logger.exception("Wiki 批量任务异常 user=%s", user_id)
            with _lock:
                job["stage"] = "error"
                job["message"] = f"批量编译异常：{e}"
                job["running_titles"] = []
                job["running"] = False
        finally:
            with _lock:
                job["running_titles"] = []
                job["running"] = False

    threading.Thread(
        target=_run,
        name=f"wiki-batch-{user_id[:8]}",
        daemon=True,
    ).start()
    return True, total, initial_snap


def start_consolidation_job(user_id: str) -> tuple[bool, dict]:
    """独立触发阶段 2 全局整理任务（合并词条、重建全局边、检测跨视频冲突）。"""
    with _lock:
        existing = _jobs.get(user_id)
        if existing and existing.get("running"):
            return False, _snapshot(existing)
        job = {
            "running": True,
            "stage": "consolidating",
            "total": 0,
            "done": 0,
            "failed": 0,
            "running_titles": [],
            "concurrency": get_concurrency(),
            "message": "正在全局整理知识网络与检测跨视频冲突…",
            "consolidation": None,
            "cancel_requested": False,
            "quota_stopped": False,
        }
        _jobs[user_id] = job
        initial_snap = _snapshot(job)

    def _run() -> None:
        try:
            consolidation = wiki_service.consolidate_wiki(user_id)
            merged = int(consolidation.get("merged", 0))
            linked = int(consolidation.get("linked", 0))
            conflicts = int(consolidation.get("conflicts", 0))
            with _lock:
                job["consolidation"] = consolidation
                job["stage"] = "done"
                job["message"] = (
                    f"全局整理完成：合并 {merged} 个词条、新增 {linked} 条关联、发现 {conflicts} 处冲突"
                )
                job["running"] = False
        except Exception as e:  # noqa: BLE001
            logger.exception("Wiki 全局整理异常 user=%s", user_id)
            with _lock:
                job["stage"] = "error"
                job["message"] = f"全局整理失败：{e}"
                job["running"] = False
        finally:
            with _lock:
                job["running"] = False

    threading.Thread(
        target=_run,
        name=f"wiki-consolidate-{user_id[:8]}",
        daemon=True,
    ).start()
    return True, initial_snap
