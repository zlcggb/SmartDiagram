"""Wiki 仓储层：编译结果写库（幂等）与图谱/页面读取。所有查询均按 user_id 隔离。"""
from __future__ import annotations

from db import db_cursor

CATALOG_LIMIT = 200
CLAIMS_PER_PAGE = 10
RUNNING_TTL_MIN = 10


# ───────── 编译前读取 ─────────

def load_catalog(user_id: str) -> list[dict]:
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT slug, title, definition FROM wiki_pages
            WHERE user_id = %s ORDER BY updated_at DESC LIMIT %s
            """,
            (user_id, CATALOG_LIMIT),
        )
        return [dict(r) for r in cur.fetchall()]


def load_existing_claims(user_id: str, exclude_analysis_id: str) -> dict[str, list[dict]]:
    """每个词条最近 N 条既有论点（排除正在重编译的研报自身）。"""
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT slug, id, claim, video_title FROM (
              SELECT p.slug, s.id, s.claim, v.title AS video_title,
                     row_number() OVER (PARTITION BY p.id ORDER BY s.created_at DESC) AS rn
              FROM wiki_pages p
              JOIN wiki_page_sources s ON s.page_id = p.id
              JOIN videos v ON v.id = s.video_id
              WHERE p.user_id = %s AND s.analysis_id <> %s
            ) t WHERE rn <= %s
            """,
            (user_id, exclude_analysis_id, CLAIMS_PER_PAGE),
        )
        out: dict[str, list[dict]] = {}
        for r in cur.fetchall():
            out.setdefault(r["slug"], []).append(
                {"id": str(r["id"]), "claim": r["claim"], "video_title": r["video_title"] or ""}
            )
        return out


# ───────── 编译日志（幂等） ─────────

def try_begin_ingest(user_id: str, analysis_id: str, force: bool) -> bool:
    """占位 running；已完成（非 force）或他处正在运行则返回 False。"""
    with db_cursor() as cur:
        cur.execute(
            """
            INSERT INTO wiki_ingest_log (analysis_id, user_id, status)
            VALUES (%s, %s, 'running')
            ON CONFLICT (analysis_id) DO UPDATE
              SET status = 'running', error = NULL, updated_at = now()
              WHERE (%s AND wiki_ingest_log.status <> 'running')
                 OR wiki_ingest_log.status = 'error'
                 OR (wiki_ingest_log.status = 'running'
                     AND wiki_ingest_log.updated_at < now() - make_interval(mins => %s))
            RETURNING analysis_id
            """,
            (analysis_id, user_id, force, RUNNING_TTL_MIN),
        )
        return cur.fetchone() is not None


def finish_ingest(analysis_id: str, error: str | None = None) -> None:
    with db_cursor() as cur:
        cur.execute(
            "UPDATE wiki_ingest_log SET status = %s, error = %s, updated_at = now() WHERE analysis_id = %s",
            ("error" if error else "done", (error or "")[:500] or None, analysis_id),
        )


def list_pending_analyses(user_id: str, limit: int = 200) -> list[str]:
    """已完成但尚未编译进 Wiki 的研报 id（历史回填用，旧→新）。"""
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT a.id FROM analyses a
            LEFT JOIN wiki_ingest_log l ON l.analysis_id = a.id AND l.status = 'done'
            WHERE a.user_id = %s AND a.status = 'done' AND a.result IS NOT NULL
              AND l.analysis_id IS NULL
            ORDER BY a.created_at ASC LIMIT %s
            """,
            (user_id, limit),
        )
        return [r["id"] for r in cur.fetchall()]


# ───────── 写入 ─────────

def apply_ops(user_id: str, analysis_id: str, video_id: str, ops: dict) -> None:
    """单事务写入：先清该研报旧贡献再写，重复执行结果一致。"""
    with db_cursor() as cur:
        cur.execute("DELETE FROM wiki_conflicts WHERE analysis_id = %s", (analysis_id,))
        cur.execute("DELETE FROM wiki_links WHERE analysis_id = %s", (analysis_id,))
        cur.execute(
            """
            DELETE FROM wiki_page_sources s USING wiki_pages p
            WHERE s.page_id = p.id AND p.user_id = %s AND s.analysis_id = %s
            RETURNING s.page_id
            """,
            (user_id, analysis_id),
        )
        touched = {r["page_id"] for r in cur.fetchall()}

        page_ids: dict[str, str] = {}
        for c in ops["concepts"]:
            cur.execute(
                """
                INSERT INTO wiki_pages (user_id, slug, title, definition)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (user_id, slug) DO UPDATE
                  SET version = wiki_pages.version + 1,
                      updated_at = now(),
                      definition = COALESCE(NULLIF(wiki_pages.definition, ''), EXCLUDED.definition)
                RETURNING id
                """,
                (user_id, c["slug"], c["title"], c["definition"]),
            )
            page_id = cur.fetchone()["id"]
            page_ids[c["slug"]] = page_id
            touched.discard(page_id)

            new_src: list = []
            for cl in c["claims"]:
                cur.execute(
                    """
                    INSERT INTO wiki_page_sources (page_id, video_id, analysis_id, ts_seconds, claim)
                    VALUES (%s, %s, %s, %s, %s) RETURNING id
                    """,
                    (page_id, video_id, analysis_id, cl["ts_seconds"], cl["text"]),
                )
                new_src.append(cur.fetchone()["id"])
            for cf in c["conflicts"]:
                cur.execute(
                    """
                    INSERT INTO wiki_conflicts (page_id, analysis_id, source_a_id, source_b_id, reason)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (page_id, analysis_id, cf["existing_source_id"],
                     new_src[cf["claim_index"]], cf["reason"]),
                )

        # related 边可能指向本次未写入的已有词条，按 slug 补查 id
        missing = {s for pair in ops["links"] for s in pair} - page_ids.keys()
        if missing:
            cur.execute(
                "SELECT slug, id FROM wiki_pages WHERE user_id = %s AND slug = ANY(%s)",
                (user_id, list(missing)),
            )
            page_ids.update({r["slug"]: r["id"] for r in cur.fetchall()})

        for a, b in ops["links"]:
            if a not in page_ids or b not in page_ids:
                continue
            cur.execute(
                """
                INSERT INTO wiki_links (user_id, from_page, to_page, analysis_id)
                VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING
                """,
                (user_id, page_ids[a], page_ids[b], analysis_id),
            )

        # 重编译后不再被本研报引用、且已无任何来源的页面一并清理
        if touched:
            cur.execute(
                """
                DELETE FROM wiki_pages p
                WHERE p.id = ANY(%s)
                  AND NOT EXISTS (SELECT 1 FROM wiki_page_sources s WHERE s.page_id = p.id)
                """,
                (list(touched),),
            )


# ───────── 读取 ─────────

def get_graph(user_id: str) -> dict:
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT p.id, p.slug, p.title, p.version,
                   (SELECT count(DISTINCT s.video_id) FROM wiki_page_sources s
                     WHERE s.page_id = p.id) AS video_count,
                   (SELECT count(*) FROM wiki_conflicts c
                     WHERE c.page_id = p.id AND c.status = 'open') AS conflict_count
            FROM wiki_pages p WHERE p.user_id = %s ORDER BY p.updated_at DESC
            """,
            (user_id,),
        )
        nodes = [
            {
                "id": str(r["id"]),
                "slug": r["slug"],
                "title": r["title"],
                "version": r["version"],
                "video_count": int(r["video_count"]),
                "conflict_count": int(r["conflict_count"]),
            }
            for r in cur.fetchall()
        ]
        # 无向去重，weight = 支撑该关系的研报数
        cur.execute(
            """
            SELECT LEAST(from_page::text, to_page::text) AS a,
                   GREATEST(from_page::text, to_page::text) AS b,
                   count(DISTINCT analysis_id) AS weight
            FROM wiki_links WHERE user_id = %s GROUP BY 1, 2
            """,
            (user_id,),
        )
        edges = [
            {"source": r["a"], "target": r["b"], "weight": int(r["weight"])}
            for r in cur.fetchall()
        ]
    return {"nodes": nodes, "edges": edges}


def get_page(user_id: str, slug: str) -> dict | None:
    with db_cursor() as cur:
        cur.execute(
            "SELECT id, slug, title, definition, version, updated_at FROM wiki_pages WHERE user_id = %s AND slug = %s",
            (user_id, slug),
        )
        page = cur.fetchone()
        if not page:
            return None
        pid = page["id"]
        cur.execute(
            """
            SELECT s.id, s.claim, s.ts_seconds, s.video_id, s.analysis_id, s.created_at,
                   v.title AS video_title
            FROM wiki_page_sources s JOIN videos v ON v.id = s.video_id
            WHERE s.page_id = %s ORDER BY s.created_at, s.ts_seconds
            """,
            (pid,),
        )
        sources = [
            {
                "id": str(r["id"]),
                "claim": r["claim"],
                "ts_seconds": r["ts_seconds"],
                "video_id": str(r["video_id"]),
                "analysis_id": r["analysis_id"],
                "video_title": r["video_title"] or "",
            }
            for r in cur.fetchall()
        ]
        cur.execute(
            "SELECT id, source_a_id, source_b_id, reason, status FROM wiki_conflicts WHERE page_id = %s ORDER BY created_at",
            (pid,),
        )
        conflicts = [
            {
                "id": str(r["id"]),
                "source_a_id": str(r["source_a_id"]) if r["source_a_id"] else None,
                "source_b_id": str(r["source_b_id"]) if r["source_b_id"] else None,
                "reason": r["reason"],
                "status": r["status"],
            }
            for r in cur.fetchall()
        ]
        cur.execute(
            """
            SELECT DISTINCT p.slug, p.title FROM wiki_pages p
            JOIN wiki_links l ON (l.from_page = %(p)s AND l.to_page = p.id)
                              OR (l.to_page = %(p)s AND l.from_page = p.id)
            WHERE p.user_id = %(u)s ORDER BY p.title
            """,
            {"p": pid, "u": user_id},
        )
        related = [dict(r) for r in cur.fetchall()]
    return {
        "slug": page["slug"],
        "title": page["title"],
        "definition": page["definition"],
        "version": page["version"],
        "updated_at": page["updated_at"].isoformat() if page["updated_at"] else None,
        "sources": sources,
        "conflicts": conflicts,
        "related": related,
    }
