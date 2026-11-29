"""Wiki 编译器：研报 → 概念操作集（create / append / conflict）。

纯逻辑，不触库；LLM 通过 ``llm_json(messages) -> dict`` 注入，便于测试。
写库见 ``wiki_repo.apply_ops``。
"""
from __future__ import annotations

import re
from typing import Callable

from wiki_schema import (
    ASK_SYSTEM,
    ASK_USER,
    CONFLICT_SYSTEM,
    CONFLICT_USER,
    CONSOLIDATE_SYSTEM,
    CONSOLIDATE_USER,
    EXPLORE_SYSTEM,
    EXPLORE_USER,
    EXTRACT_SYSTEM,
    EXTRACT_USER,
    GLOBAL_CONFLICT_SYSTEM,
    GLOBAL_CONFLICT_USER,
    MAX_CLAIMS,
    MAX_CONCEPTS,
    MAX_CROSS_LINKS,
)

MAX_ASK_NEIGHBORS = 8
MAX_ASK_HISTORY = 6
MAX_EXPLORE_NODES = 15

LlmJson = Callable[[list], dict]


def slugify(name: str) -> str:
    s = re.sub(r"[^\w\s-]", "", (name or "").strip().lower())
    return re.sub(r"[\s_-]+", "-", s).strip("-")


def _extract(report: dict, catalog: list[dict], llm_json: LlmJson) -> list[dict]:
    key_points = "\n".join(f"- {p}" for p in report.get("key_points") or []) or "（无）"
    chapters = "\n".join(
        f"{c.get('seconds', 0)}|{c.get('title', '')}|{c.get('summary', '')}"
        for c in report.get("chapters") or []
    ) or "（无）"
    cat = "\n".join(
        f"{c['slug']}|{c['title']}|{c.get('definition', '')}" for c in catalog
    ) or "（空）"
    user = EXTRACT_USER.format(
        title=report.get("title", ""),
        tldr=report.get("tldr", ""),
        key_points=key_points,
        chapters=chapters,
        catalog=cat,
        max_concepts=MAX_CONCEPTS,
    )
    data = llm_json(
        [{"role": "system", "content": EXTRACT_SYSTEM}, {"role": "user", "content": user}]
    )
    raw = data.get("concepts") if isinstance(data, dict) else None
    return raw if isinstance(raw, list) else []


def _normalize_concepts(raw: list, catalog: list[dict]) -> list[dict]:
    known = {c["slug"] for c in catalog}
    seen: set[str] = set()
    out: list[dict] = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        match = item.get("match_slug")
        slug = match if isinstance(match, str) and match in known else slugify(name)
        if not slug or slug in seen:
            continue
        seen.add(slug)
        claims = []
        for cl in item.get("claims") or []:
            if not isinstance(cl, dict) or not str(cl.get("text") or "").strip():
                continue
            try:
                ts = max(0, int(cl.get("ts_seconds") or 0))
            except (TypeError, ValueError):
                ts = 0
            claims.append({"text": str(cl["text"]).strip(), "ts_seconds": ts})
            if len(claims) >= MAX_CLAIMS:
                break
        related = [
            r for r in (item.get("related_slugs") or [])
            if isinstance(r, str) and r in known and r != slug
        ][:3]
        out.append(
            {
                "slug": slug,
                "related": related,
                "title": name or slug,
                "definition": str(item.get("definition") or "").strip(),
                "is_new": slug not in known,
                "claims": claims,
                "conflicts": [],
            }
        )
        if len(out) >= MAX_CONCEPTS:
            break
    return out


def _detect_conflicts(
    concepts: list[dict], existing_claims: dict[str, list[dict]], llm_json: LlmJson
) -> None:
    """对已有词条的新论点做一次批量矛盾检测，结果原地写入 concepts[*].conflicts。"""
    by_slug = {c["slug"]: c for c in concepts}
    blocks = []
    for c in concepts:
        old = existing_claims.get(c["slug"]) or []
        if c["is_new"] or not old or not c["claims"]:
            continue
        olds = "\n".join(
            f"  [{o['id']}]《{o.get('video_title', '')}》{o['claim']}" for o in old
        )
        news = "\n".join(f"  ({i}) {cl['text']}" for i, cl in enumerate(c["claims"]))
        blocks.append(f"### {c['slug']}\n既有论点：\n{olds}\n新论点：\n{news}")
    if not blocks:
        return
    data = llm_json(
        [
            {"role": "system", "content": CONFLICT_SYSTEM},
            {"role": "user", "content": CONFLICT_USER.format(blocks="\n\n".join(blocks))},
        ]
    )
    for item in (data.get("conflicts") if isinstance(data, dict) else None) or []:
        if not isinstance(item, dict):
            continue
        c = by_slug.get(item.get("slug"))
        idx = item.get("new_claim_index")
        src = item.get("existing_source_id")
        valid_src = {o["id"] for o in existing_claims.get(item.get("slug"), [])}
        if (
            c is None
            or not isinstance(idx, int)
            or not 0 <= idx < len(c["claims"])
            or src not in valid_src
        ):
            continue
        c["conflicts"].append(
            {
                "claim_index": idx,
                "existing_source_id": src,
                "reason": str(item.get("reason") or "").strip(),
            }
        )


def build_ops(
    report: dict,
    *,
    catalog: list[dict],
    existing_claims: dict[str, list[dict]],
    llm_json: LlmJson,
    skip_conflicts: bool = False,
) -> dict:
    """分析阶段：抽取概念 → 对比目录 → （可选）冲突检测。最多 2 次 LLM 调用。

    链接：本研报核心概念（第 1 个）→ 其余概念（星型）；
    另加 LLM 判定的「与已有词条相关」边，把不同视频的知识连成网。
    """
    concepts = _normalize_concepts(_extract(report, catalog, llm_json), catalog)
    if not skip_conflicts:
        _detect_conflicts(concepts, existing_claims, llm_json)
    slugs = [c["slug"] for c in concepts]
    links = [(slugs[0], s) for s in slugs[1:]] if slugs else []
    for c in concepts:
        links += [(c["slug"], r) for r in c["related"] if r not in slugs]
    return {"concepts": concepts, "links": links}


def _clean_merges(raw_merges: object, catalog_map: dict[str, dict]) -> list[dict]:
    """清洗并校验词条合并指令，防止循环、自合并与重复合并。"""
    if not isinstance(raw_merges, list):
        return []
    targets_used: set[str] = set()
    merged_used: set[str] = set()
    merges: list[dict] = []

    for item in raw_merges:
        if not isinstance(item, dict):
            continue
        target = item.get("target_slug")
        if not isinstance(target, str) or target not in catalog_map:
            continue
        if target in targets_used or target in merged_used:
            continue

        raw_list = item.get("merge_slugs")
        if not isinstance(raw_list, list):
            continue
        clean_slugs: list[str] = []
        for s in raw_list:
            if (
                not isinstance(s, str)
                or s not in catalog_map
                or s == target
                or s in targets_used
                or s in merged_used
                or s in clean_slugs
            ):
                continue
            clean_slugs.append(s)

        if not clean_slugs:
            continue

        targets_used.add(target)
        merged_used.update(clean_slugs)
        base = catalog_map[target]
        merged_title = str(item.get("merged_title") or "").strip() or str(
            base.get("title") or target
        )
        merged_def = str(item.get("merged_definition") or "").strip() or str(
            base.get("definition") or ""
        )
        merges.append(
            {
                "target_slug": target,
                "merge_slugs": clean_slugs,
                "merged_title": merged_title,
                "merged_definition": merged_def,
            }
        )
    return merges


def _clean_cross_links(
    raw_links: object, known: set[str], redirect: dict[str, str]
) -> list[dict]:
    """清洗跨视频关联边，处理合并重定向、防自环、无向去重并限制上限。"""
    if not isinstance(raw_links, list):
        return []
    cross_links: list[dict] = []
    seen_pairs: set[tuple[str, str]] = set()

    for item in raw_links:
        if not isinstance(item, dict):
            continue
        raw_from = item.get("from_slug")
        raw_to = item.get("to_slug")
        if (
            not isinstance(raw_from, str)
            or not isinstance(raw_to, str)
            or raw_from not in known
            or raw_to not in known
        ):
            continue
        src = redirect.get(raw_from, raw_from)
        dst = redirect.get(raw_to, raw_to)
        if src == dst:
            continue
        pair = (min(src, dst), max(src, dst))
        if pair in seen_pairs:
            continue
        seen_pairs.add(pair)
        cross_links.append(
            {
                "from_slug": src,
                "to_slug": dst,
                "reason": str(item.get("reason") or "").strip(),
            }
        )
        if len(cross_links) >= MAX_CROSS_LINKS:
            break
    return cross_links


def build_consolidation_ops(catalog: list[dict], llm_json: LlmJson) -> dict:
    """全量整理阶段：识别同义词条合并与跨视频强关联。最多 1 次 LLM 调用。"""
    if len(catalog) < 2:
        return {"merges": [], "cross_links": []}
    catalog_map = {
        c["slug"]: c
        for c in catalog
        if isinstance(c, dict) and isinstance(c.get("slug"), str) and c["slug"]
    }
    if len(catalog_map) < 2:
        return {"merges": [], "cross_links": []}

    cat_text = "\n".join(
        f"{slug}|{c.get('title', '')}|{c.get('definition', '')}|{int(c.get('video_count') or 0)}"
        for slug, c in catalog_map.items()
    )
    data = llm_json(
        [
            {"role": "system", "content": CONSOLIDATE_SYSTEM},
            {"role": "user", "content": CONSOLIDATE_USER.format(catalog=cat_text)},
        ]
    )
    if not isinstance(data, dict):
        return {"merges": [], "cross_links": []}

    merges = _clean_merges(data.get("merges"), catalog_map)
    redirect = {ms: m["target_slug"] for m in merges for ms in m["merge_slugs"]}
    cross_links = _clean_cross_links(
        data.get("cross_links"), set(catalog_map.keys()), redirect
    )
    return {"merges": merges, "cross_links": cross_links}


def detect_cross_video_conflicts(
    pages_with_claims: list[dict], llm_json: LlmJson
) -> list[dict]:
    """全量跨视频冲突检测：过滤同视频论点，仅保留不同视频来源间的实质矛盾。"""
    claims_by_slug: dict[str, dict[str, dict]] = {}
    blocks: list[str] = []

    for page in pages_with_claims or []:
        if not isinstance(page, dict):
            continue
        slug = page.get("slug")
        raw_claims = page.get("claims") or []
        if not isinstance(slug, str) or not slug or not isinstance(raw_claims, list):
            continue
        valid_claims = [
            cl
            for cl in raw_claims
            if isinstance(cl, dict) and cl.get("id") and cl.get("video_id")
        ]
        if len({str(cl["video_id"]) for cl in valid_claims}) < 2:
            continue
        claims_by_slug[slug] = {str(cl["id"]): cl for cl in valid_claims}
        lines = "\n".join(
            f"  [{cl['id']}|{cl['video_id']}]《{cl.get('video_title', '')}》{cl.get('claim', '')}"
            for cl in valid_claims
        )
        blocks.append(f"### {slug}\n{lines}")

    if not blocks:
        return []

    data = llm_json(
        [
            {"role": "system", "content": GLOBAL_CONFLICT_SYSTEM},
            {
                "role": "user",
                "content": GLOBAL_CONFLICT_USER.format(blocks="\n\n".join(blocks)),
            },
        ]
    )
    raw_conflicts = data.get("conflicts") if isinstance(data, dict) else None
    if not isinstance(raw_conflicts, list):
        return []

    out: list[dict] = []
    seen_pairs: set[tuple[str, str]] = set()
    for item in raw_conflicts:
        if not isinstance(item, dict):
            continue
        slug = item.get("slug")
        src_a = item.get("source_a_id")
        src_b = item.get("source_b_id")
        if (
            not isinstance(slug, str)
            or not isinstance(src_a, str)
            or not isinstance(src_b, str)
        ):
            continue
        claim_map = claims_by_slug.get(slug)
        if not claim_map:
            continue
        ca = claim_map.get(src_a)
        cb = claim_map.get(src_b)
        if not ca or not cb or str(ca["video_id"]) == str(cb["video_id"]):
            continue
        pair = (min(src_a, src_b), max(src_a, src_b))
        if pair in seen_pairs:
            continue
        seen_pairs.add(pair)
        out.append(
            {
                "slug": slug,
                "source_a_id": src_a,
                "source_b_id": src_b,
                "analysis_id": cb["analysis_id"],
                "reason": str(item.get("reason") or "").strip(),
            }
        )
    return out


def build_ask_messages(
    page: dict,
    neighbors: list[dict],
    question: str,
    history: list[dict] | None = None,
) -> tuple[list[dict], list[dict]]:
    """构造词条追问对话消息与 1-based 引用索引表。"""
    sources = page.get("sources") or []
    citations = [
        {
            "index": i,
            "source_id": s["id"],
            "video_id": s["video_id"],
            "analysis_id": s["analysis_id"],
            "video_title": s.get("video_title", ""),
            "ts_seconds": int(s.get("ts_seconds") or 0),
            "claim": s["claim"],
        }
        for i, s in enumerate(sources, start=1)
    ]
    id_to_idx = {c["source_id"]: c["index"] for c in citations}

    claims_text = "\n".join(
        f"[{c['index']}]"
        + (f"《{c['video_title']}》" if c["video_title"] else " ")
        + f"{c['claim']}"
        for c in citations
    ) or "（暂无来源论点）"

    conflict_lines = []
    for cf in page.get("conflicts") or []:
        if not isinstance(cf, dict):
            continue
        ia = id_to_idx.get(cf.get("source_a_id"))
        ib = id_to_idx.get(cf.get("source_b_id"))
        la = f"[{ia}]" if ia is not None else str(cf.get("source_a_id") or "?")
        lb = f"[{ib}]" if ib is not None else str(cf.get("source_b_id") or "?")
        reason = str(cf.get("reason") or "").strip()
        conflict_lines.append(f"- 论点 {la} 与 {lb} 分歧：{reason}")
    conflicts_text = "\n".join(conflict_lines) or "（无）"

    neighbor_lines = [
        f"- {n.get('title') or n.get('slug') or ''}: {n.get('definition') or ''}"
        for n in [item for item in (neighbors or []) if isinstance(item, dict)][
            :MAX_ASK_NEIGHBORS
        ]
    ]
    neighbors_text = "\n".join(neighbor_lines) or "（无）"

    valid_history = [
        {"role": h["role"], "content": h["content"]}
        for h in (history or [])
        if isinstance(h, dict)
        and h.get("role") in ("user", "assistant")
        and isinstance(h.get("content"), str)
        and h["content"].strip()
    ]
    recent_history = valid_history[-MAX_ASK_HISTORY:]

    user_content = ASK_USER.format(
        title=page.get("title") or page.get("slug") or "",
        definition=page.get("definition") or "（暂无定义）",
        claims=claims_text,
        conflicts=conflicts_text,
        neighbors=neighbors_text,
        question=question,
    )
    messages = [
        {"role": "system", "content": ASK_SYSTEM},
        *recent_history,
        {"role": "user", "content": user_content},
    ]
    return messages, citations


def _tokenize_intent(intent: str) -> list[str]:
    """将用户探索话题切分为英文词及中文 2-gram，便于关键词降级匹配。"""
    tokens: list[str] = []
    seen: set[str] = set()
    for chunk in re.findall(r"[A-Za-z0-9_+-]{2,}|[\u4e00-\u9fff]+", intent.lower()):
        if re.fullmatch(r"[\u4e00-\u9fff]+", chunk):
            candidates = [chunk] if len(chunk) >= 2 else []
            if len(chunk) > 2:
                candidates.extend(chunk[i : i + 2] for i in range(len(chunk) - 1))
        else:
            candidates = [chunk]
        for tok in candidates:
            if tok and tok not in seen:
                seen.add(tok)
                tokens.append(tok)
    return tokens


def fallback_explore_subgraph(
    catalog: list[dict], intent: str, max_items: int = 12
) -> dict:
    """无 LLM 或 LLM 返回空时的关键词匹配降级方案。"""
    clean_intent = (intent or "").strip()
    if not catalog or not clean_intent:
        return {"summary": "", "focus_slug": None, "slugs": [], "mode": "keyword"}

    tokens = _tokenize_intent(clean_intent)
    intent_lower = clean_intent.lower()
    scored: list[tuple[int, int, str]] = []
    for item in catalog:
        if not isinstance(item, dict) or not item.get("slug"):
            continue
        title = str(item.get("title") or "").lower()
        defn = str(item.get("definition") or "").lower()
        score = 5 if intent_lower in title else 0
        for tok in tokens:
            if tok in title:
                score += 3
            elif tok in defn:
                score += 1
        if score > 0:
            scored.append((score, int(item.get("video_count") or 0), str(item["slug"])))

    scored.sort(key=lambda x: (-x[0], -x[1], x[2]))
    slugs = [s for _, _, s in scored[:max_items]]
    if not slugs:
        return {
            "summary": f"未在现有词条中直接匹配到「{clean_intent}」，可尝试切换全图或换个关键词。",
            "focus_slug": None,
            "slugs": [],
            "mode": "keyword",
        }
    return {
        "summary": f"按关键词筛选出 {len(slugs)} 个与「{clean_intent}」相关的核心词条，点击节点可继续向外展开。",
        "focus_slug": slugs[0],
        "slugs": slugs,
        "mode": "keyword",
    }


def build_explore_subgraph(
    catalog: list[dict], intent: str, llm_json: LlmJson
) -> dict:
    """根据用户话题或想法挑选相关子图，并严格校验 slug 存在于目录中。"""
    clean_intent = (intent or "").strip()
    catalog_map = {
        c["slug"]: c
        for c in (catalog or [])
        if isinstance(c, dict) and isinstance(c.get("slug"), str) and c["slug"]
    }
    if not catalog_map or not clean_intent:
        return {"summary": "", "focus_slug": None, "slugs": [], "mode": "keyword"}

    cat_text = "\n".join(
        f"{slug}|{c.get('title', '')}|{c.get('definition', '')}|{int(c.get('video_count') or 0)}"
        for slug, c in catalog_map.items()
    )
    data = llm_json(
        [
            {"role": "system", "content": EXPLORE_SYSTEM},
            {
                "role": "user",
                "content": EXPLORE_USER.format(intent=clean_intent, catalog=cat_text),
            },
        ]
    )
    raw_slugs = data.get("slugs") if isinstance(data, dict) else None
    slugs: list[str] = []
    if isinstance(raw_slugs, list):
        for s in raw_slugs:
            if isinstance(s, str) and s in catalog_map and s not in slugs:
                slugs.append(s)
                if len(slugs) >= MAX_EXPLORE_NODES:
                    break

    if not slugs:
        return fallback_explore_subgraph(list(catalog_map.values()), clean_intent)

    raw_focus = data.get("focus_slug") if isinstance(data, dict) else None
    focus_slug = raw_focus if isinstance(raw_focus, str) and raw_focus in slugs else slugs[0]
    summary = (
        str(data.get("summary") or "").strip() if isinstance(data, dict) else ""
    ) or f"围绕「{clean_intent}」聚合出 {len(slugs)} 个关联概念。"
    return {
        "summary": summary,
        "focus_slug": focus_slug,
        "slugs": slugs,
        "mode": "ai",
    }
