"""Wiki 编译独立额度：按登录用户每日计数，与研报/问答额度分开。

- 每次编译（含手动回填）消耗 1 次；上限 VIDEO_WIKI_DAILY_LIMIT（默认 30）。
- 原子计数：INSERT ... ON CONFLICT 带 WHERE 上限判断，超限不返回行。
"""
from __future__ import annotations

import os

from db import db_cursor


class WikiQuotaExceeded(RuntimeError):
    def __init__(self, status: dict):
        super().__init__("今日 Wiki 编译额度已用完，明天会重置")
        self.status = status


def daily_limit() -> int:
    try:
        return max(0, int(os.environ.get("VIDEO_WIKI_DAILY_LIMIT", "30")))
    except ValueError:
        return 30


def status(user_id: str, is_admin: bool = False) -> dict:
    """查询用户今日 Wiki 编译额度状态。"""
    limit = daily_limit()
    with db_cursor() as cur:
        cur.execute(
            "SELECT count FROM wiki_usage WHERE user_id = %s AND day = CURRENT_DATE",
            (user_id,),
        )
        row = cur.fetchone()
    used = int(row["count"]) if row else 0
    return {
        "limit": limit,
        "used": used,
        "remaining": 999999 if is_admin else max(0, limit - used),
        "unlimited": bool(is_admin),
    }


def consume(user_id: str, is_admin: bool = False) -> dict:
    """原子扣减今日 Wiki 编译额度；管理员不设上限但仍记录用量。"""
    limit = daily_limit()
    with db_cursor() as cur:
        if is_admin:
            cur.execute(
                """
                INSERT INTO wiki_usage (user_id, day, count)
                VALUES (%s, CURRENT_DATE, 1)
                ON CONFLICT (user_id, day)
                DO UPDATE SET count = wiki_usage.count + 1, updated_at = now()
                RETURNING count
                """,
                (user_id,),
            )
            row = cur.fetchone()
            used = int(row["count"]) if row else 1
            return {
                "limit": limit,
                "used": used,
                "remaining": 999999,
                "unlimited": True,
            }

        cur.execute(
            """
            INSERT INTO wiki_usage (user_id, day, count)
            SELECT %s, CURRENT_DATE, 1 WHERE %s > 0
            ON CONFLICT (user_id, day)
            DO UPDATE SET count = wiki_usage.count + 1, updated_at = now()
            WHERE wiki_usage.count < %s
            RETURNING count
            """,
            (user_id, limit, limit),
        )
        row = cur.fetchone()
    if not row:
        raise WikiQuotaExceeded(status(user_id, is_admin=False))
    used = int(row["count"])
    return {
        "limit": limit,
        "used": used,
        "remaining": max(0, limit - used),
        "unlimited": False,
    }
