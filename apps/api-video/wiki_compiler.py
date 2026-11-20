"""Wiki 编译器：研报 → 概念操作集（create / append / conflict）。

纯逻辑，不触库；LLM 通过 ``llm_json(messages) -> dict`` 注入，便于测试。
写库见 ``wiki_repo.apply_ops``。
"""
from __future__ import annotations

import re
from typing import Callable

from wiki_schema import (
    CONFLICT_SYSTEM,
    CONFLICT_USER,
    EXTRACT_SYSTEM,
    EXTRACT_USER,
    MAX_CLAIMS,
    MAX_CONCEPTS,
)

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
) -> dict:
    """分析阶段：抽取概念 → 对比目录 → 冲突检测。最多 2 次 LLM 调用。

    链接：本研报核心概念（第 1 个）→ 其余概念（星型）；
    另加 LLM 判定的「与已有词条相关」边，把不同视频的知识连成网。
    """
    concepts = _normalize_concepts(_extract(report, catalog, llm_json), catalog)
    _detect_conflicts(concepts, existing_claims, llm_json)
    slugs = [c["slug"] for c in concepts]
    links = [(slugs[0], s) for s in slugs[1:]]
    for c in concepts:
        links += [(c["slug"], r) for r in c["related"] if r not in slugs]
    return {"concepts": concepts, "links": links}
