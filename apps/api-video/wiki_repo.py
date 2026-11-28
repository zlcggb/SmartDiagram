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
        # 按 slug 排序后写入 wiki_pages，避免多篇并发编译以相反顺序加锁引发死锁
        for c in sorted(ops["concepts"], key=lambda item: item["slug"]):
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

        for a, b in sorted(ops["links"]):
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
                (sorted(touched, key=str),),
            )


def list_all_done_analyses(user_id: str, limit: int = 500) -> list[str]:
    """按创建时间升序返回用户全部已完成研报 id。"""
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT id FROM analyses
            WHERE user_id = %s AND status = 'done' AND result IS NOT NULL
            ORDER BY created_at ASC LIMIT %s
            """,
            (user_id, limit),
        )
        return [r["id"] for r in cur.fetchall()]


def list_ingest_items(user_id: str, limit: int = 200) -> list[dict]:
    """列出用户全部已完成研报及其 Wiki 编译状态与抽取词条数。"""
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT a.id AS analysis_id,
                   a.video_id::text AS video_id,
                   COALESCE(NULLIF(a.result->>'title', ''), NULLIF(v.title, ''), '未命名视频') AS title,
                   a.created_at,
                   COALESCE(l.status, 'pending') AS status,
                   l.error,
                   (
                       SELECT count(DISTINCT s.page_id)
                       FROM wiki_page_sources s
                       JOIN wiki_pages p ON p.id = s.page_id
                       WHERE s.analysis_id = a.id AND p.user_id = %s
                   ) AS concepts_count
            FROM analyses a
            JOIN videos v ON v.id = a.video_id
            LEFT JOIN wiki_ingest_log l ON l.analysis_id = a.id
            WHERE a.user_id = %s AND a.status = 'done' AND a.result IS NOT NULL
            ORDER BY a.created_at DESC
            LIMIT %s
            """,
            (user_id, user_id, limit),
        )
        return [
            {
                "analysis_id": r["analysis_id"],
                "video_id": str(r["video_id"]),
                "title": r["title"] or "未命名视频",
                "created_at": r["created_at"].isoformat() if r["created_at"] else None,
                "status": r["status"],
                "concepts_count": int(r["concepts_count"]),
                "error": r["error"],
            }
            for r in cur.fetchall()
        ]


# ───────── 全局整理与跨视频冲突 ─────────

def load_pages_for_consolidation(user_id: str) -> list[dict]:
    """加载用户全量词条摘要，用于全局合并与跨界关联分析。"""
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT p.slug, p.title, p.definition,
                   (SELECT count(DISTINCT s.video_id) FROM wiki_page_sources s
                     WHERE s.page_id = p.id) AS video_count
            FROM wiki_pages p
            WHERE p.user_id = %s
            ORDER BY video_count DESC, p.updated_at DESC
            """,
            (user_id,),
        )
        return [
            {
                "slug": r["slug"],
                "title": r["title"],
                "definition": r["definition"] or "",
                "video_count": int(r["video_count"]),
            }
            for r in cur.fetchall()
        ]


def load_cross_video_claims(user_id: str) -> list[dict]:
    """筛选至少来自 2 个不同视频的词条及其最近论点，用于跨视频冲突检测。"""
    with db_cursor() as cur:
        cur.execute(
            """
            WITH multi_pages AS (
                SELECT p.id, p.slug
                FROM wiki_pages p
                JOIN wiki_page_sources s ON s.page_id = p.id
                WHERE p.user_id = %s
                GROUP BY p.id, p.slug
                HAVING count(DISTINCT s.video_id) >= 2
            ),
            ranked AS (
                SELECT mp.slug, s.id, s.video_id, s.analysis_id,
                       COALESCE(v.title, '') AS video_title, s.claim,
                       row_number() OVER (PARTITION BY mp.id ORDER BY s.created_at DESC, s.ts_seconds ASC) AS rn
                FROM multi_pages mp
                JOIN wiki_page_sources s ON s.page_id = mp.id
                JOIN videos v ON v.id = s.video_id
            )
            SELECT slug, id, video_id, analysis_id, video_title, claim
            FROM ranked
            WHERE rn <= 20
            ORDER BY slug, rn
            """,
            (user_id,),
        )
        grouped: dict[str, list[dict]] = {}
        for r in cur.fetchall():
            grouped.setdefault(r["slug"], []).append(
                {
                    "id": str(r["id"]),
                    "video_id": str(r["video_id"]),
                    "analysis_id": r["analysis_id"],
                    "video_title": r["video_title"] or "",
                    "claim": r["claim"],
                }
            )
        return [{"slug": slug, "claims": claims} for slug, claims in grouped.items()]


def apply_consolidation(user_id: str, merges: list[dict], cross_links: list[dict]) -> dict:
    """单事务执行全量词条合并与全局跨界关联重建。"""
    actual_merged = 0
    actual_linked = 0
    with db_cursor() as cur:
        # 1) 合并同义/重复词条
        for m in merges or []:
            if not isinstance(m, dict):
                continue
            target_slug = str(m.get("target_slug") or "").strip()
            if not target_slug:
                continue
            raw_sources = []
            for s in m.get("merge_slugs") or []:
                ss = str(s or "").strip()
                if ss and ss != target_slug and ss not in raw_sources:
                    raw_sources.append(ss)
            if not raw_sources:
                continue

            cur.execute(
                "SELECT slug, id FROM wiki_pages WHERE user_id = %s AND slug = ANY(%s)",
                (user_id, [target_slug] + raw_sources),
            )
            slug_map = {r["slug"]: r["id"] for r in cur.fetchall()}
            target_id = slug_map.get(target_slug)
            if not target_id:
                continue
            src_ids = [slug_map[s] for s in raw_sources if s in slug_map]
            if not src_ids:
                continue

            cur.execute(
                "UPDATE wiki_page_sources SET page_id = %s WHERE page_id = ANY(%s)",
                (target_id, src_ids),
            )
            cur.execute(
                "UPDATE wiki_conflicts SET page_id = %s WHERE page_id = ANY(%s)",
                (target_id, src_ids),
            )

            # 迁移视频共现链接（去除自环与主键冲突）
            cur.execute(
                """
                INSERT INTO wiki_links (user_id, from_page, to_page, analysis_id)
                SELECT user_id,
                       CASE WHEN from_page = ANY(%s) THEN %s ELSE from_page END,
                       CASE WHEN to_page = ANY(%s) THEN %s ELSE to_page END,
                       analysis_id
                FROM wiki_links
                WHERE user_id = %s
                  AND (from_page = ANY(%s) OR to_page = ANY(%s))
                  AND (CASE WHEN from_page = ANY(%s) THEN %s ELSE from_page END)
                   <> (CASE WHEN to_page = ANY(%s) THEN %s ELSE to_page END)
                ON CONFLICT DO NOTHING
                """,
                (
                    src_ids, target_id,
                    src_ids, target_id,
                    user_id,
                    src_ids, src_ids,
                    src_ids, target_id,
                    src_ids, target_id,
                ),
            )
            cur.execute(
                """
                DELETE FROM wiki_links
                WHERE user_id = %s AND (from_page = ANY(%s) OR to_page = ANY(%s))
                """,
                (user_id, src_ids, src_ids),
            )

            # 迁移全局链接（去除自环与主键冲突）
            cur.execute(
                """
                INSERT INTO wiki_global_links (user_id, from_page, to_page, reason)
                SELECT user_id,
                       CASE WHEN from_page = ANY(%s) THEN %s ELSE from_page END,
                       CASE WHEN to_page = ANY(%s) THEN %s ELSE to_page END,
                       reason
                FROM wiki_global_links
                WHERE user_id = %s
                  AND (from_page = ANY(%s) OR to_page = ANY(%s))
                  AND (CASE WHEN from_page = ANY(%s) THEN %s ELSE from_page END)
                   <> (CASE WHEN to_page = ANY(%s) THEN %s ELSE to_page END)
                ON CONFLICT DO NOTHING
                """,
                (
                    src_ids, target_id,
                    src_ids, target_id,
                    user_id,
                    src_ids, src_ids,
                    src_ids, target_id,
                    src_ids, target_id,
                ),
            )
            cur.execute(
                """
                DELETE FROM wiki_global_links
                WHERE user_id = %s AND (from_page = ANY(%s) OR to_page = ANY(%s))
                """,
                (user_id, src_ids, src_ids),
            )

            # 删除源词条并更新目标词条
            cur.execute(
                "DELETE FROM wiki_pages WHERE user_id = %s AND id = ANY(%s)",
                (user_id, src_ids),
            )
            merged_title = str(m.get("merged_title") or "").strip()
            merged_def = str(m.get("merged_definition") or "").strip()
            cur.execute(
                """
                UPDATE wiki_pages
                SET title = COALESCE(NULLIF(%s, ''), title),
                    definition = COALESCE(NULLIF(%s, ''), definition),
                    version = version + 1,
                    updated_at = now()
                WHERE id = %s AND user_id = %s
                """,
                (merged_title, merged_def, target_id, user_id),
            )
            actual_merged += len(src_ids)

        # 2) 重建全局跨界关联边
        cur.execute("DELETE FROM wiki_global_links WHERE user_id = %s", (user_id,))
        if cross_links:
            cur.execute("SELECT slug, id FROM wiki_pages WHERE user_id = %s", (user_id,))
            all_pages = {r["slug"]: r["id"] for r in cur.fetchall()}
            seen_pairs: set[tuple[str, str]] = set()
            for link in cross_links:
                if not isinstance(link, dict):
                    continue
                from_id = all_pages.get(str(link.get("from_slug") or "").strip())
                to_id = all_pages.get(str(link.get("to_slug") or "").strip())
                if not from_id or not to_id or str(from_id) == str(to_id):
                    continue
                a, b = (str(from_id), str(to_id))
                pair = (a, b) if a < b else (b, a)
                if pair in seen_pairs:
                    continue
                seen_pairs.add(pair)
                reason = str(link.get("reason") or "").strip()
                cur.execute(
                    """
                    INSERT INTO wiki_global_links (user_id, from_page, to_page, reason)
                    VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING
                    """,
                    (user_id, pair[0], pair[1], reason),
                )
                actual_linked += 1

    return {"merged": actual_merged, "linked": actual_linked}


def replace_cross_video_conflicts(user_id: str, conflicts: list[dict]) -> int:
    """清理旧的跨视频未决冲突并写入新检测到的冲突（来源对无向去重）。"""
    inserted = 0
    with db_cursor() as cur:
        # 清理 source_a 与 source_b 来自不同 video_id 的未决跨视频冲突，避免重复累积
        cur.execute(
            """
            DELETE FROM wiki_conflicts c
            USING wiki_pages p, wiki_page_sources sa, wiki_page_sources sb
            WHERE c.page_id = p.id
              AND p.user_id = %s
              AND c.status = 'open'
              AND c.source_a_id = sa.id
              AND c.source_b_id = sb.id
              AND sa.video_id <> sb.video_id
            """,
            (user_id,),
        )
        if not conflicts:
            return 0

        # 记录仍然保留的冲突来源对（如已解决的冲突），避免重复插入
        cur.execute(
            """
            SELECT c.source_a_id::text AS a, c.source_b_id::text AS b
            FROM wiki_conflicts c
            JOIN wiki_pages p ON p.id = c.page_id
            WHERE p.user_id = %s AND c.source_a_id IS NOT NULL AND c.source_b_id IS NOT NULL
            """,
            (user_id,),
        )
        seen_pairs: set[tuple[str, str]] = set()
        for r in cur.fetchall():
            a, b = r["a"], r["b"]
            seen_pairs.add((a, b) if a < b else (b, a))

        cur.execute("SELECT slug, id FROM wiki_pages WHERE user_id = %s", (user_id,))
        page_by_slug = {r["slug"]: str(r["id"]) for r in cur.fetchall()}

        cur.execute(
            """
            SELECT s.id::text AS id, s.page_id::text AS page_id, s.analysis_id
            FROM wiki_page_sources s
            JOIN wiki_pages p ON p.id = s.page_id
            WHERE p.user_id = %s
            """,
            (user_id,),
        )
        source_map = {
            r["id"]: {"page_id": r["page_id"], "analysis_id": r["analysis_id"]}
            for r in cur.fetchall()
        }

        for cf in conflicts:
            if not isinstance(cf, dict):
                continue
            slug = str(cf.get("slug") or "").strip()
            page_id = page_by_slug.get(slug)
            sa_id = str(cf.get("source_a_id") or "").strip()
            sb_id = str(cf.get("source_b_id") or "").strip()
            if not page_id or not sa_id or not sb_id or sa_id == sb_id:
                continue
            sa_info = source_map.get(sa_id)
            sb_info = source_map.get(sb_id)
            if not sa_info or not sb_info:
                continue
            if sa_info["page_id"] != page_id or sb_info["page_id"] != page_id:
                continue
            pair = (sa_id, sb_id) if sa_id < sb_id else (sb_id, sa_id)
            if pair in seen_pairs:
                continue
            seen_pairs.add(pair)

            raw_aid = str(cf.get("analysis_id") or "").strip()
            valid_aids = {sa_info["analysis_id"], sb_info["analysis_id"]}
            analysis_id = raw_aid if raw_aid in valid_aids else sb_info["analysis_id"]
            reason = str(cf.get("reason") or "").strip()

            cur.execute(
                """
                INSERT INTO wiki_conflicts (page_id, analysis_id, source_a_id, source_b_id, reason)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (page_id, analysis_id, sa_id, sb_id, reason),
            )
            inserted += 1

    return inserted


# ───────── 读取 ─────────

def get_graph(user_id: str) -> dict:
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT p.id, p.slug, p.title, p.definition, p.version, p.updated_at,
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
                "definition": r["definition"] or "",
                "version": r["version"],
                "video_count": int(r["video_count"]),
                "conflict_count": int(r["conflict_count"]),
                "updated_at": r["updated_at"].isoformat() if r["updated_at"] else None,
            }
            for r in cur.fetchall()
        ]
        # 视频共现边（无向去重，weight = 支撑该关系的研报数）
        cur.execute(
            """
            SELECT LEAST(from_page::text, to_page::text) AS a,
                   GREATEST(from_page::text, to_page::text) AS b,
                   count(DISTINCT analysis_id) AS weight
            FROM wiki_links
            WHERE user_id = %s AND from_page <> to_page
            GROUP BY 1, 2
            """,
            (user_id,),
        )
        edges = [
            {
                "source": r["a"],
                "target": r["b"],
                "weight": int(r["weight"]),
                "kind": "video",
                "reason": "",
            }
            for r in cur.fetchall()
        ]
        # 全局跨界关联边（无向去重）
        cur.execute(
            """
            SELECT LEAST(from_page::text, to_page::text) AS a,
                   GREATEST(from_page::text, to_page::text) AS b,
                   MAX(COALESCE(reason, '')) AS reason
            FROM wiki_global_links
            WHERE user_id = %s AND from_page <> to_page
            GROUP BY 1, 2
            """,
            (user_id,),
        )
        edges.extend(
            {
                "source": r["a"],
                "target": r["b"],
                "weight": 1,
                "kind": "global",
                "reason": r["reason"] or "",
            }
            for r in cur.fetchall()
        )
    return {"nodes": nodes, "edges": edges}


def get_neighbor_definitions(user_id: str, slugs: list[str]) -> list[dict]:
    """批量查询相邻词条的定义摘要（问答上下文扩展用）。"""
    clean = [str(s).strip() for s in dict.fromkeys(slugs or []) if str(s or "").strip()]
    if not clean:
        return []
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT slug, title, definition
            FROM wiki_pages
            WHERE user_id = %s AND slug = ANY(%s)
            """,
            (user_id, clean),
        )
        return [
            {
                "slug": r["slug"],
                "title": r["title"],
                "definition": r["definition"] or "",
            }
            for r in cur.fetchall()
        ]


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
            SELECT DISTINCT slug, title FROM (
                SELECT p.slug, p.title
                FROM wiki_pages p
                JOIN wiki_links l ON l.user_id = %(u)s
                  AND ((l.from_page = %(p)s AND l.to_page = p.id)
                    OR (l.to_page = %(p)s AND l.from_page = p.id))
                WHERE p.user_id = %(u)s AND p.id <> %(p)s
                UNION
                SELECT p.slug, p.title
                FROM wiki_pages p
                JOIN wiki_global_links g ON g.user_id = %(u)s
                  AND ((g.from_page = %(p)s AND g.to_page = p.id)
                    OR (g.to_page = %(p)s AND g.from_page = p.id))
                WHERE p.user_id = %(u)s AND p.id <> %(p)s
            ) t
            ORDER BY title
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
