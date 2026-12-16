"""Live dual-source GitHub AI collector, README reader, and two-step LLM analyzer."""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
import html
import json
import math
import re
from typing import Any, AsyncIterator

import httpx
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.llm import create_llm, extract_text_content
from app.core.logger import logger
from app.services.learn_radar_image_service import generate_and_store_item_image
from app.services.learn_radar_service import (
    MAX_ISSUE_ITEMS,
    MIN_STAR_THRESHOLD,
    SHARE_CATEGORIES,
    get_live_issue_if_ready,
    normalize_import_category,
    normalize_issue_item,
    parse_daily_stars_gain,
    parse_total_stars,
    upsert_generated_issue,
    validate_issue_date,
)

SHORTLIST_CANDIDATE_COUNT = 16
README_FETCH_LIMIT_CHARS = 3200
STEP_A_README_CHARS = 600
STEP_B_README_CHARS = 2400

_GITHUB_HEADERS = {
    "User-Agent": "SmartDiagram-LearnRadar/2.0 (+https://github.com)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}

_ARTICLE_BLOCK_RE = re.compile(
    r"<article\b[^>]*class=[\"'][^\"']*\bBox-row\b[^\"']*[\"'][^>]*>(.*?)</article>",
    re.IGNORECASE | re.DOTALL,
)
_H2_REPO_LINK_RE = re.compile(
    r"<h2\b[^>]*>.*?<a\b[^>]*href=[\"']/([^/\"'\s?#]+/[^/\"'\s?#]+)[\"']",
    re.IGNORECASE | re.DOTALL,
)
_DESC_P_RE = re.compile(r"<p\b[^>]*>(.*?)</p>", re.IGNORECASE | re.DOTALL)
_LANG_SPAN_RE = re.compile(
    r"itemprop=[\"']programmingLanguage[\"'][^>]*>(.*?)</span>",
    re.IGNORECASE | re.DOTALL,
)
_STARGAZERS_LINK_RE = re.compile(
    r"<a\b[^>]*href=[\"']/[^\"']+/stargazers[\"'][^>]*>(.*?)</a>",
    re.IGNORECASE | re.DOTALL,
)
_STARS_TODAY_RE = re.compile(r"([\d,]+)\s*stars?\s*today", re.IGNORECASE)
_HTML_TAG_RE = re.compile(r"<[^>]+>")
_MARKDOWN_BADGE_LINE_RE = re.compile(r"^\s*(?:!\[[^\]]*\]\([^)]+\)|\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)|<img\b[^>]*>)\s*$")
_REPO_KEY_RE = re.compile(r"^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$")

_AI_KEYWORDS: tuple[str, ...] = (
    "ai",
    "agent",
    "agents",
    "llm",
    "rag",
    "mcp",
    "gpt",
    "claude",
    "gemini",
    "openai",
    "anthropic",
    "langchain",
    "langgraph",
    "vllm",
    "llama",
    "ollama",
    "diffusion",
    "embedding",
    "vector",
    "inference",
    "transformer",
    "transformers",
    "copilot",
    "coding",
    "workflow",
    "multimodal",
    "reasoning",
    "prompt",
    "eval",
    "autonomous",
    "memory",
    "ocr",
    "asr",
    "tts",
    "qdrant",
    "dify",
)


class RadarCollectorError(RuntimeError):
    """Raised when live GitHub collection cannot produce eligible candidates."""


def _strip_html(fragment: str) -> str:
    if not fragment:
        return ""
    without_tags = _HTML_TAG_RE.sub(" ", fragment)
    return " ".join(html.unescape(without_tags).split())


def parse_github_trending_html(
    html_text: str,
    *,
    default_language: str = "",
) -> list[dict[str, Any]]:
    """Extract normalized repository candidates from GitHub Trending HTML."""

    if not html_text:
        return []

    items: list[dict[str, Any]] = []
    for article_html in _ARTICLE_BLOCK_RE.findall(html_text):
        repo_match = _H2_REPO_LINK_RE.search(article_html)
        if not repo_match:
            continue
        repo_key = repo_match.group(1).strip()
        if not _REPO_KEY_RE.fullmatch(repo_key):
            continue

        desc_match = _DESC_P_RE.search(article_html)
        description = _strip_html(desc_match.group(1)) if desc_match else ""

        lang_match = _LANG_SPAN_RE.search(article_html)
        language = _strip_html(lang_match.group(1)) if lang_match else default_language
        language = language[:40]

        stars_match = _STARGAZERS_LINK_RE.search(article_html)
        total_stars = parse_total_stars(_strip_html(stars_match.group(1))) if stars_match else 0

        article_text = _strip_html(article_html)
        gain_match = _STARS_TODAY_RE.search(article_text)
        daily_stars_gain = parse_daily_stars_gain(gain_match.group(1)) if gain_match else None
        gain_verified = daily_stars_gain is not None and daily_stars_gain > 0

        items.append(
            {
                "repo_key": repo_key,
                "name": repo_key.split("/", 1)[1],
                "repo_url": f"https://github.com/{repo_key}",
                "description": description[:400],
                "language": language,
                "total_stars": total_stars,
                "daily_stars_gain": daily_stars_gain if gain_verified else None,
                "gain_verified": gain_verified,
                "gain_metric_label": (
                    f"GitHub Trending 日榜 +{daily_stars_gain}" if gain_verified else "未核实"
                ),
                "topics": [],
                "source": "github_trending",
            }
        )

    return items


async def fetch_github_trending(
    client: httpx.AsyncClient,
    language: str = "",
) -> list[dict[str, Any]]:
    """Fetch and parse GitHub Trending daily page for overall or a specific language."""

    cleaned_lang = re.sub(r"[^A-Za-z0-9_+-]", "", (language or "").strip().lower())
    url = (
        f"https://github.com/trending/{cleaned_lang}?since=daily"
        if cleaned_lang
        else "https://github.com/trending?since=daily"
    )
    default_lang = cleaned_lang.capitalize() if cleaned_lang else ""
    if cleaned_lang == "typescript":
        default_lang = "TypeScript"
    elif cleaned_lang == "python":
        default_lang = "Python"

    try:
        response = await client.get(url, headers=_GITHUB_HEADERS)
        response.raise_for_status()
        return parse_github_trending_html(response.text, default_language=default_lang)
    except Exception as exc:
        logger.warning(f"GitHub Trending fetch failed ({url}): {exc}")
        return []


def _sanitize_focus_topics(focus_topics: list[str] | None) -> list[str]:
    if not focus_topics:
        return []
    cleaned: list[str] = []
    seen: set[str] = set()
    for raw in focus_topics:
        token = re.sub(r"[^A-Za-z0-9\u4e00-\u9fff_-]+", " ", str(raw or "")).strip()
        if not token:
            continue
        key = token.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(token[:32])
        if len(cleaned) >= 6:
            break
    return cleaned


async def fetch_github_ai_search(
    client: httpx.AsyncClient,
    focus_topics: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Query GitHub Search API for active (>1000 star, pushed in last 30d) AI projects.

    Search results NEVER carry verified daily star gains (`gain_verified=False`).
    """

    since_date = (datetime.now(timezone.utc) - timedelta(days=30)).strftime("%Y-%m-%d")
    topics = _sanitize_focus_topics(focus_topics)
    terms = topics if topics else ["ai", "agent", "rag", "mcp", "llm"]
    topic_expr = " OR ".join(f'"{t}"' if " " in t else t for t in terms[:5])
    query = f"({topic_expr}) stars:>1000 pushed:>={since_date}"

    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "SmartDiagram-LearnRadar/2.0",
    }
    if settings.GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"

    try:
        response = await client.get(
            "https://api.github.com/search/repositories",
            params={"q": query, "sort": "stars", "order": "desc", "per_page": 20},
            headers=headers,
        )
        response.raise_for_status()
        payload = response.json()
    except Exception as exc:
        logger.warning(f"GitHub Search API fetch failed: {exc}")
        return []

    results: list[dict[str, Any]] = []
    for raw in (payload.get("items") or [])[:20]:
        if not isinstance(raw, dict):
            continue
        repo_key = str(raw.get("full_name") or "").strip()
        if not _REPO_KEY_RE.fullmatch(repo_key):
            continue
        total_stars = parse_total_stars(raw.get("stargazers_count"))
        repo_url = str(raw.get("html_url") or f"https://github.com/{repo_key}").strip()
        description = " ".join(str(raw.get("description") or "").split())[:400]
        language = str(raw.get("language") or "").strip()[:40]
        topics_list = [str(t).strip() for t in (raw.get("topics") or []) if str(t).strip()][:8]

        results.append(
            {
                "repo_key": repo_key,
                "name": str(raw.get("name") or repo_key.split("/", 1)[1]).strip()[:100],
                "repo_url": repo_url,
                "description": description,
                "language": language,
                "total_stars": total_stars,
                "daily_stars_gain": None,
                "gain_verified": False,
                "gain_metric_label": "未核实",
                "topics": topics_list,
                "source": "github_search",
            }
        )
    return results


def _score_candidate(
    repo: dict[str, Any],
    focus_topics: list[str] | None = None,
) -> float:
    text_blob = " ".join(
        [
            str(repo.get("repo_key") or ""),
            str(repo.get("description") or ""),
            " ".join(str(t) for t in (repo.get("topics") or [])),
        ]
    ).lower()

    ai_hits = sum(1 for kw in _AI_KEYWORDS if re.search(rf"\b{re.escape(kw)}\b", text_blob))
    focus_hits = 0
    for topic in _sanitize_focus_topics(focus_topics):
        if topic.lower() in text_blob:
            focus_hits += 1

    gain = repo.get("daily_stars_gain") or 0
    verified_bonus = 40.0 + min(40.0, math.log10(gain + 1) * 14.0) if repo.get("gain_verified") else 0.0
    star_bonus = min(24.0, math.log10(max(1, int(repo.get("total_stars") or 0))) * 5.0)
    relevance_bonus = min(36.0, ai_hits * 7.5 + focus_hits * 10.0)
    return verified_bonus + relevance_bonus + star_bonus


def merge_and_filter_candidates(
    trending_repos: list[dict[str, Any]],
    search_repos: list[dict[str, Any]],
    *,
    focus_topics: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Merge Trending & Search repos, deduplicate preferring verified gains, and filter <= 1000 stars."""

    merged_by_key: dict[str, dict[str, Any]] = {}

    for entry in trending_repos:
        repo_key = str(entry.get("repo_key") or "").strip()
        if not repo_key:
            continue
        dedup_key = repo_key.lower()
        total_stars = parse_total_stars(entry.get("total_stars"))
        daily_gain = parse_daily_stars_gain(entry.get("daily_stars_gain")) if entry.get("gain_verified") else None
        gain_verified = daily_gain is not None and daily_gain > 0

        existing = merged_by_key.get(dedup_key)
        if existing is None:
            merged_by_key[dedup_key] = {
                "repo_key": repo_key,
                "name": str(entry.get("name") or repo_key.split("/", 1)[-1]),
                "repo_url": str(entry.get("repo_url") or f"https://github.com/{repo_key}"),
                "description": str(entry.get("description") or "").strip(),
                "language": str(entry.get("language") or "").strip(),
                "total_stars": total_stars,
                "daily_stars_gain": daily_gain if gain_verified else None,
                "gain_verified": gain_verified,
                "gain_metric_label": (
                    f"GitHub Trending 日榜 +{daily_gain}" if gain_verified else "未核实"
                ),
                "topics": list(entry.get("topics") or []),
                "source": "github_trending",
            }
        else:
            existing["total_stars"] = max(existing["total_stars"], total_stars)
            if not existing["description"] and entry.get("description"):
                existing["description"] = str(entry["description"]).strip()
            if not existing["language"] and entry.get("language"):
                existing["language"] = str(entry["language"]).strip()
            if gain_verified and (
                not existing["gain_verified"] or (daily_gain or 0) > (existing["daily_stars_gain"] or 0)
            ):
                existing["daily_stars_gain"] = daily_gain
                existing["gain_verified"] = True
                existing["gain_metric_label"] = f"GitHub Trending 日榜 +{daily_gain}"

    for entry in search_repos:
        repo_key = str(entry.get("repo_key") or "").strip()
        if not repo_key:
            continue
        dedup_key = repo_key.lower()
        total_stars = parse_total_stars(entry.get("total_stars"))
        existing = merged_by_key.get(dedup_key)
        if existing is None:
            # Enforce strictly unverified gain metrics for GitHub Search API items.
            merged_by_key[dedup_key] = {
                "repo_key": repo_key,
                "name": str(entry.get("name") or repo_key.split("/", 1)[-1]),
                "repo_url": str(entry.get("repo_url") or f"https://github.com/{repo_key}"),
                "description": str(entry.get("description") or "").strip(),
                "language": str(entry.get("language") or "").strip(),
                "total_stars": total_stars,
                "daily_stars_gain": None,
                "gain_verified": False,
                "gain_metric_label": "未核实",
                "topics": list(entry.get("topics") or []),
                "source": "github_search",
            }
        else:
            existing["total_stars"] = max(existing["total_stars"], total_stars)
            if not existing["description"] and entry.get("description"):
                existing["description"] = str(entry["description"]).strip()
            if not existing["language"] and entry.get("language"):
                existing["language"] = str(entry["language"]).strip()
            if entry.get("topics"):
                merged_topics = list(dict.fromkeys([*existing["topics"], *entry["topics"]]))
                existing["topics"] = merged_topics[:10]

    eligible = [
        item for item in merged_by_key.values() if int(item.get("total_stars") or 0) > MIN_STAR_THRESHOLD
    ]
    eligible.sort(
        key=lambda item: (
            _score_candidate(item, focus_topics),
            1 if item["gain_verified"] else 0,
            item["daily_stars_gain"] or 0,
            item["total_stars"],
        ),
        reverse=True,
    )
    return eligible


async def collect_candidate_repos(
    focus_topics: list[str] | None = None,
    *,
    client: httpx.AsyncClient | None = None,
) -> list[dict[str, Any]]:
    """Collect and merge candidate repos from GitHub Trending + Search API."""

    owns_client = client is None
    if client is None:
        client = httpx.AsyncClient(timeout=15.0, follow_redirects=True)

    try:
        trending_all, trending_py, trending_ts, search_ai = await asyncio.gather(
            fetch_github_trending(client, ""),
            fetch_github_trending(client, "python"),
            fetch_github_trending(client, "typescript"),
            fetch_github_ai_search(client, focus_topics),
        )
    finally:
        if owns_client:
            await client.aclose()

    candidates = merge_and_filter_candidates(
        [*trending_all, *trending_py, *trending_ts],
        search_ai,
        focus_topics=focus_topics,
    )
    if not candidates:
        raise RadarCollectorError(
            "无法从 GitHub 采集到符合条件（总 Star > 1,000）的候选项目，请检查网络连通性或配置 GITHUB_TOKEN 后重试。"
        )
    return candidates


def _clean_readme_excerpt(raw_markdown: str, *, limit: int = README_FETCH_LIMIT_CHARS) -> str:
    if not raw_markdown:
        return ""
    cleaned_lines: list[str] = []
    for line in raw_markdown.splitlines():
        if _MARKDOWN_BADGE_LINE_RE.match(line):
            continue
        stripped = re.sub(r"<[^>]+>", " ", line).strip()
        if not stripped:
            if cleaned_lines and cleaned_lines[-1] != "":
                cleaned_lines.append("")
            continue
        cleaned_lines.append(stripped)
        if sum(len(item) + 1 for item in cleaned_lines) >= limit + 400:
            break
    text = "\n".join(cleaned_lines).strip()
    return text[:limit]


async def fetch_repo_readme(
    client: httpx.AsyncClient,
    repo_key: str,
) -> str:
    """Fetch the first ~3200 chars of a repo's README.md from raw.githubusercontent.com."""

    for branch in ("HEAD", "main", "master"):
        url = f"https://raw.githubusercontent.com/{repo_key}/{branch}/README.md"
        try:
            response = await client.get(
                url,
                headers={"User-Agent": "SmartDiagram-LearnRadar/2.0"},
                timeout=6.0,
            )
            if response.status_code == 200 and response.text.strip():
                excerpt = _clean_readme_excerpt(response.text, limit=README_FETCH_LIMIT_CHARS)
                if excerpt:
                    return excerpt
        except Exception:
            continue
    return ""


async def enrich_candidates_with_readme(
    candidates: list[dict[str, Any]],
    *,
    limit: int = SHORTLIST_CANDIDATE_COUNT,
    client: httpx.AsyncClient | None = None,
) -> list[dict[str, Any]]:
    """Select top N candidates and concurrently fetch their README excerpts."""

    shortlist = [dict(item) for item in candidates[:limit]]
    semaphore = asyncio.Semaphore(6)
    owns_client = client is None
    if client is None:
        client = httpx.AsyncClient(timeout=8.0, follow_redirects=True)

    async def _fetch_one(candidate: dict[str, Any]) -> None:
        async with semaphore:
            readme = await fetch_repo_readme(client, candidate["repo_key"])
        candidate["readme_excerpt"] = readme or candidate.get("description") or candidate["name"]

    try:
        await asyncio.gather(*[_fetch_one(item) for item in shortlist])
    finally:
        if owns_client:
            await client.aclose()

    return shortlist


def _try_loads_json(snippet: str) -> Any | None:
    cleaned = snippet.strip()
    if not cleaned:
        return None
    for candidate in (cleaned, re.sub(r",(\s*[}\]])", r"\1", cleaned)):
        try:
            return json.loads(candidate, strict=False)
        except ValueError:
            continue
    return None


def _extract_json_from_llm(raw_text: str) -> Any:
    text = (raw_text or "").strip()
    if not text:
        raise ValueError("empty_llm_output")

    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fence_match:
        fenced = _try_loads_json(fence_match.group(1))
        if fenced is not None:
            return fenced
        text = fence_match.group(1).strip()

    direct = _try_loads_json(text)
    if direct is not None:
        return direct

    obj_start, obj_end = text.find("{"), text.rfind("}")
    arr_start, arr_end = text.find("["), text.rfind("]")

    spans: list[tuple[int, int]] = []
    if arr_start != -1 and arr_end > arr_start:
        spans.append((arr_start, arr_end))
    if obj_start != -1 and obj_end > obj_start:
        spans.append((obj_start, obj_end))
    spans.sort(key=lambda pair: pair[0])

    for start, end in spans:
        sliced = _try_loads_json(text[start : end + 1])
        if sliced is not None:
            return sliced

    raise ValueError("unparseable_llm_json")


def _sort_radar_items(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(
        items,
        key=lambda item: (
            1 if item.get("gain_verified") else 0,
            item.get("daily_stars_gain") or 0,
            int(item.get("total_stars") or 0),
        ),
        reverse=True,
    )


async def _step_a_curate_issue(
    llm: Any,
    shortlist: list[dict[str, Any]],
    *,
    issue_date: str,
    focus_topics: list[str] | None = None,
) -> dict[str, Any]:
    candidate_map = {item["repo_key"].lower(): item for item in shortlist}
    target_count = min(MAX_ISSUE_ITEMS, len(shortlist))

    compact_candidates = [
        {
            "repo_key": item["repo_key"],
            "language": item.get("language") or "",
            "total_stars": item["total_stars"],
            "daily_stars_gain": item.get("daily_stars_gain"),
            "gain_verified": bool(item.get("gain_verified")),
            "description": item.get("description") or "",
            "readme_excerpt": str(item.get("readme_excerpt") or "")[:STEP_A_README_CHARS],
        }
        for item in shortlist
    ]

    topic_hint = (
        f"用户特别关注方向：{', '.join(_sanitize_focus_topics(focus_topics))}。"
        if focus_topics
        else "优先兼顾 Agent、RAG、AI 应用、模型与推理、开发工具五大方向。"
    )
    system_prompt = (
        "你是资深 AI 开源技术编辑，负责编纂《AI 开源趋势日报》。"
        "请从给定候选仓库中精选最具工程实战价值的项目（严格只允许返回候选池里存在的 repo_key），"
        "并返回严格 JSON 对象（不要任何多余说明文字）：\n"
        "{\n"
        '  "title": "日报主标题",\n'
        '  "subtitle": "一句话副标题",\n'
        '  "summary": "100-180字本期导读总结",\n'
        '  "featured_repo_key": "owner/repo",\n'
        '  "runner_up_repo_keys": ["owner/repo2", "owner/repo3"],\n'
        '  "selected_repo_keys": ["owner/repo1", ... 共10个（候选不足10个则全选）]\n'
        "}"
    )
    user_prompt = (
        f"日期：{issue_date}\n{topic_hint}\n"
        f"请从以下 {len(compact_candidates)} 个候选中选出 {target_count} 个项目：\n"
        f"{json.dumps(compact_candidates, ensure_ascii=False)}"
    )

    parsed: dict[str, Any] = {}
    try:
        response = await llm.ainvoke(
            [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt),
            ]
        )
        raw_json = _extract_json_from_llm(extract_text_content(response.content))
        if isinstance(raw_json, dict):
            parsed = raw_json
    except Exception as exc:
        logger.warning(f"Learn Radar Step A LLM curation failed, using heuristic fallback: {exc}")

    selected_keys: list[str] = []
    seen: set[str] = set()
    for raw_key in parsed.get("selected_repo_keys") or []:
        canonical = candidate_map.get(str(raw_key or "").strip().lower())
        if canonical and canonical["repo_key"].lower() not in seen:
            seen.add(canonical["repo_key"].lower())
            selected_keys.append(canonical["repo_key"])
        if len(selected_keys) >= target_count:
            break

    for candidate in shortlist:
        if len(selected_keys) >= target_count:
            break
        key_lower = candidate["repo_key"].lower()
        if key_lower not in seen:
            seen.add(key_lower)
            selected_keys.append(candidate["repo_key"])

    selected_candidates = [candidate_map[k.lower()] for k in selected_keys]
    selected_candidates = _sort_radar_items(selected_candidates)
    ordered_keys = [c["repo_key"] for c in selected_candidates]
    ordered_set = {k.lower() for k in ordered_keys}

    raw_featured = str(parsed.get("featured_repo_key") or "").strip().lower()
    featured_repo_key = (
        candidate_map[raw_featured]["repo_key"]
        if raw_featured in ordered_set
        else ordered_keys[0]
    )

    runner_up_repo_keys: list[str] = []
    for rk in parsed.get("runner_up_repo_keys") or []:
        rk_lower = str(rk or "").strip().lower()
        if rk_lower in ordered_set and rk_lower != featured_repo_key.lower():
            canonical_key = candidate_map[rk_lower]["repo_key"]
            if canonical_key not in runner_up_repo_keys:
                runner_up_repo_keys.append(canonical_key)
        if len(runner_up_repo_keys) >= 2:
            break
    for key in ordered_keys:
        if len(runner_up_repo_keys) >= 2:
            break
        if key != featured_repo_key and key not in runner_up_repo_keys:
            runner_up_repo_keys.append(key)

    return {
        "title": str(parsed.get("title") or "").strip() or f"AI 开源趋势日报 · {issue_date}",
        "subtitle": (
            str(parsed.get("subtitle") or "").strip()
            or "聚焦总 Star > 1,000 的高增长 AI 开源项目，严格区分可核实日增与未核实指标"
        ),
        "summary": (
            str(parsed.get("summary") or "").strip()
            or f"本期精选 {len(selected_candidates)} 个高热度 AI 开源项目，重点拆解其核心架构、落地实战与一键 AI 接入工作流。"
        ),
        "featured_repo_key": featured_repo_key,
        "runner_up_repo_keys": runner_up_repo_keys,
        "selected_candidates": selected_candidates,
    }


def _infer_category_from_candidate(candidate: dict[str, Any]) -> str:
    blob = " ".join(
        [
            str(candidate.get("repo_key") or ""),
            str(candidate.get("description") or ""),
            " ".join(str(t) for t in (candidate.get("topics") or [])),
        ]
    ).lower()
    if any(w in blob for w in ("rag", "vector", "retrieval", "qdrant", "milvus", "chroma", "embedding")):
        return "RAG"
    if any(w in blob for w in ("vllm", "llama", "inference", "quantization", "gguf", "tensor", "gpu")):
        return "模型与推理"
    if any(w in blob for w in ("agent", "langgraph", "autogen", "crewai", "browser-use", "mcp")):
        return "Agent"
    if any(w in blob for w in ("cli", "ide", "sdk", "lint", "aider", "cline", "debug", "devtools")):
        return "开发工具"
    return "AI 应用"


def _build_fallback_draft(candidate: dict[str, Any]) -> dict[str, Any]:
    repo_key = candidate["repo_key"]
    name = candidate.get("name") or repo_key.split("/", 1)[-1]
    description = str(candidate.get("description") or "").strip()
    category = _infer_category_from_candidate(candidate)
    one_liner = description[:160] if description else f"{name} 是一个高热度的开源 {category} 项目。"
    return {
        "repo_key": repo_key,
        "name": name,
        "category": category,
        "one_liner": one_liner,
        "solves": f"帮助团队解决在 {category} 方向落地时面临的集成复杂度与工程效率问题。",
        "try_scenario": f"适合在需要快速构建或增强 {category} 能力的业务系统与研发工作流中试用。",
        "highlights": [
            f"GitHub 社区高关注度项目（{candidate.get('total_stars', 0):,} Stars）",
            f"基于 {candidate.get('language') or '主流技术栈'} 构建，便于二次扩展",
            "提供标准仓库文档与可集成工程能力",
        ],
    }


async def _step_b_analyze_batch(
    llm: Any,
    batch: list[dict[str, Any]],
    *,
    allow_split_retry: bool = True,
) -> dict[str, dict[str, Any]]:
    batch_input = [
        {
            "repo_key": item["repo_key"],
            "name": item["name"],
            "repo_url": item["repo_url"],
            "language": item.get("language") or "",
            "total_stars": item["total_stars"],
            "description": item.get("description") or "",
            "readme_excerpt": str(item.get("readme_excerpt") or "")[:STEP_B_README_CHARS],
        }
        for item in batch
    ]
    categories_text = "/".join(SHARE_CATEGORIES)
    system_prompt = (
        "你是顶级的 AI 工程架构师与技术实战导师。请严格基于提供的仓库 README 摘录与元信息，为每个项目输出结构化实战拆解 JSON 数组。\n"
        f"每个元素必须包含字段：repo_key, name, category (必须属于: {categories_text}), one_liner (中文一句话定位), "
        "what_it_is (80~160字中文：讲清它到底是什么形态的工具/框架、核心架构机制与定位), "
        "solves (核心痛点), try_scenario (适用场景), highlights (3~4条精炼特性数组), "
        'use_cases (精确2个结构化实战案例对象数组，每个含 title, scenario, workflow, outcome), '
        "ai_import_prompt (给 AI 编程助手的一键项目导入提示词，必须包含真实 repo_url、基于 README 的安装/配置步骤及集成测试要求), "
        "case_output_prompt (给 AI 的业务案例推演与架构方案输出提示词), "
        "cover_image_prompt (英文概念插画描述，严禁含任何文字/字母/水印词汇要求)。\n"
        "严格要求：仅输出合法 JSON 数组（字符串内换行使用 \\n 转义，勿输出多余说明或未转义引号），禁止编造不存在的安装命令或虚构数据。"
    )
    user_prompt = f"请拆解以下 {len(batch_input)} 个开源项目：\n{json.dumps(batch_input, ensure_ascii=False)}"

    parsed_list: list[Any] = []
    parse_error: Exception | None = None
    try:
        response = await llm.ainvoke(
            [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt),
            ]
        )
        raw_json = _extract_json_from_llm(extract_text_content(response.content))
        if isinstance(raw_json, list):
            parsed_list = raw_json
        elif isinstance(raw_json, dict) and isinstance(raw_json.get("items"), list):
            parsed_list = raw_json["items"]
    except Exception as exc:
        parse_error = exc
        logger.warning(f"Learn Radar Step B batch analysis failed: {exc}")

    mapped: dict[str, dict[str, Any]] = {}
    for entry in parsed_list:
        if not isinstance(entry, dict):
            continue
        rk = str(entry.get("repo_key") or "").strip().lower()
        if rk:
            mapped[rk] = entry

    if allow_split_retry and len(batch) > 1 and (parse_error is not None or len(mapped) < len(batch)):
        missing = [item for item in batch if item["repo_key"].lower() not in mapped]
        if missing and isinstance(parse_error, ValueError):
            mid = (len(missing) + 1) // 2
            sub_batches = [missing[:mid], missing[mid:]] if mid < len(missing) else [missing]
            retry_results = await asyncio.gather(
                *[_step_b_analyze_batch(llm, sub, allow_split_retry=False) for sub in sub_batches if sub]
            )
            for res in retry_results:
                mapped.update(res)

    return mapped


def _enforce_ground_truth_and_defaults(
    candidate: dict[str, Any],
    llm_draft: dict[str, Any] | None,
) -> dict[str, Any]:
    """Merge LLM editorial content while strictly overriding verified metrics from GitHub."""

    draft = llm_draft if isinstance(llm_draft, dict) else {}
    fallback = _build_fallback_draft(candidate)

    raw_category = draft.get("category") or fallback["category"]
    category = normalize_import_category(raw_category)
    if category not in SHARE_CATEGORIES:
        category = fallback["category"]

    name = str(draft.get("name") or "").strip()[:100] or candidate["name"]
    one_liner = str(draft.get("one_liner") or "").strip()[:240] or fallback["one_liner"]
    solves = str(draft.get("solves") or "").strip()[:300] or fallback["solves"]
    try_scenario = str(draft.get("try_scenario") or "").strip()[:300] or fallback["try_scenario"]

    raw_highlights = draft.get("highlights")
    highlights = (
        [str(h).strip()[:120] for h in raw_highlights if str(h).strip()][:4]
        if isinstance(raw_highlights, list)
        else []
    )
    if len(highlights) < 2:
        highlights = fallback["highlights"]

    what_it_is = " ".join(str(draft.get("what_it_is") or "").split())[:400]
    if len(what_it_is) < 25:
        what_it_is = ""

    ai_import_prompt = str(draft.get("ai_import_prompt") or "").strip()
    if len(ai_import_prompt) < 30 or candidate["repo_url"] not in ai_import_prompt:
        if ai_import_prompt and len(ai_import_prompt) >= 30:
            ai_import_prompt = f"参考开源仓库：{candidate['repo_url']}\n{ai_import_prompt}"
        else:
            ai_import_prompt = ""

    case_output_prompt = str(draft.get("case_output_prompt") or "").strip()
    if len(case_output_prompt) < 25:
        case_output_prompt = ""

    cover_image_prompt = " ".join(str(draft.get("cover_image_prompt") or "").split())[:420]

    # Strict anti-hallucination overwrite for factual metrics & repository identifiers
    verified = bool(candidate.get("gain_verified"))
    daily_gain = candidate.get("daily_stars_gain") if verified else None
    gain_label = f"GitHub Trending 日榜 +{daily_gain}" if verified else "未核实"
    language = str(candidate.get("language") or "").strip() or str(draft.get("language") or "").strip()[:40]

    return normalize_issue_item(
        {
            "rank": 0,
            "repo_key": candidate["repo_key"],
            "name": name,
            "repo_url": candidate["repo_url"],
            "category": category,
            "language": language,
            "total_stars": int(candidate["total_stars"]),
            "daily_stars_gain": daily_gain,
            "gain_metric_label": gain_label,
            "gain_verified": verified,
            "one_liner": one_liner,
            "what_it_is": what_it_is,
            "solves": solves,
            "try_scenario": try_scenario,
            "highlights": highlights,
            "use_cases": draft.get("use_cases"),
            "ai_import_prompt": ai_import_prompt,
            "case_output_prompt": case_output_prompt,
            "cover_image_url": None,
            "cover_image_prompt": cover_image_prompt,
            "role": "list",
        }
    )


async def generate_live_daily_issue_stream(
    session: AsyncSession,
    *,
    issue_date: str | None = None,
    focus_topics: list[str] | None = None,
    force: bool = False,
    generate_images_count: int = 3,
    actor_user_id: str | None = None,
) -> AsyncIterator[dict[str, Any]]:
    """Orchestrate dual-source collection, README fetch, LLM deep dive, image gen & persistence."""

    target_date = (
        validate_issue_date(issue_date)
        if issue_date is not None and str(issue_date).strip()
        else datetime.now().strftime("%Y-%m-%d")
    )
    image_limit = max(0, min(MAX_ISSUE_ITEMS, int(generate_images_count)))

    if not force:
        existing_live = await get_live_issue_if_ready(session, target_date)
        if existing_live is not None:
            yield {
                "type": "stage",
                "stage": "saving",
                "progress": 95,
                "message": f"检测到 {target_date} 已存在实时日报，正在直接复用...",
            }
            yield {
                "type": "done",
                "stage": "done",
                "progress": 100,
                "message": "AI 开源日报已就绪（复用当日缓存）",
                "issue": existing_live,
                "reused": True,
            }
            return

    yield {
        "type": "stage",
        "stage": "collecting",
        "progress": 15,
        "message": "正在实时采集 GitHub Trending 与 AI 高星项目...",
    }
    candidates = await collect_candidate_repos(focus_topics=focus_topics)

    yield {
        "type": "stage",
        "stage": "reading_repos",
        "progress": 35,
        "message": f"已初筛 {min(SHORTLIST_CANDIDATE_COUNT, len(candidates))} 个候选项目，正在并发抓取 README 源码文档...",
    }
    shortlist = await enrich_candidates_with_readme(candidates, limit=SHORTLIST_CANDIDATE_COUNT)

    yield {
        "type": "stage",
        "stage": "ai_analyzing",
        "progress": 62,
        "message": "AI 正在精选 Top 10 并撰写实战案例、架构解析与接入提示词...",
    }
    llm = create_llm(temperature=0.25, max_tokens=16384)
    curation = await _step_a_curate_issue(
        llm,
        shortlist,
        issue_date=target_date,
        focus_topics=focus_topics,
    )
    selected_candidates: list[dict[str, Any]] = curation["selected_candidates"]
    mid = (len(selected_candidates) + 1) // 2
    batch_one = selected_candidates[:mid]
    batch_two = selected_candidates[mid:]

    if batch_two:
        draft_one, draft_two = await asyncio.gather(
            _step_b_analyze_batch(llm, batch_one),
            _step_b_analyze_batch(llm, batch_two),
        )
        all_drafts = {**draft_one, **draft_two}
    else:
        all_drafts = await _step_b_analyze_batch(llm, batch_one)

    final_items = [
        _enforce_ground_truth_and_defaults(
            candidate,
            all_drafts.get(candidate["repo_key"].lower()),
        )
        for candidate in selected_candidates
    ]
    final_items = _sort_radar_items(final_items)
    for idx, item in enumerate(final_items, start=1):
        item["rank"] = idx

    # Assign featured and runner_up roles deterministically
    featured_key_lower = str(curation.get("featured_repo_key") or "").lower()
    featured_idx = 0
    for idx, item in enumerate(final_items):
        if item["repo_key"].lower() == featured_key_lower:
            featured_idx = idx
            break

    final_items[featured_idx]["role"] = "featured"
    featured_repo_key = final_items[featured_idx]["repo_key"]
    runner_up_repo_keys: list[str] = []
    for idx, item in enumerate(final_items):
        if idx == featured_idx:
            continue
        if len(runner_up_repo_keys) < 2:
            item["role"] = "runner_up"
            runner_up_repo_keys.append(item["repo_key"])
        else:
            item["role"] = "list"

    if image_limit > 0 and final_items:
        target_image_count = min(image_limit, len(final_items))
        yield {
            "type": "stage",
            "stage": "generating_images",
            "progress": 82,
            "message": f"正在为前 {target_image_count} 个重磅项目生成概念插画...",
        }
        img_sem = asyncio.Semaphore(3)

        async def _gen_image_safe(item: dict[str, Any]) -> None:
            async with img_sem:
                try:
                    item["cover_image_url"] = await generate_and_store_item_image(
                        item,
                        target_date,
                    )
                except Exception as exc:
                    logger.warning(
                        f"Learn Radar cover image generation skipped for {item.get('repo_key')}: {exc}"
                    )

        await asyncio.gather(*[_gen_image_safe(item) for item in final_items[:target_image_count]])
    else:
        yield {
            "type": "stage",
            "stage": "generating_images",
            "progress": 82,
            "message": "已跳过概念图批量生成，准备落库...",
        }

    yield {
        "type": "stage",
        "stage": "saving",
        "progress": 95,
        "message": "正在持久化保存今日 AI 开源日报...",
    }
    issue_payload = {
        "issue_date": target_date,
        "title": curation["title"],
        "subtitle": curation["subtitle"],
        "summary": curation["summary"],
        "methodology_note": (
            "双源实时采集：GitHub Trending 日榜 + GitHub Search API（近 30 天活跃且总 Star > 1,000）。"
            "仅 Trending 日榜项目标记可核实日增并按日增降序排前；其余高热项目标记「未核实」并按总 Star 降序单列，绝不混排。"
        ),
        "source_mode": "live_daily",
        "featured_repo_key": featured_repo_key,
        "runner_up_repo_keys": runner_up_repo_keys,
        "items": final_items,
    }
    saved_detail = await upsert_generated_issue(
        session,
        issue_payload,
        actor_user_id=actor_user_id,
    )
    yield {
        "type": "done",
        "stage": "done",
        "progress": 100,
        "message": "AI 开源日报生成完成",
        "issue": saved_detail,
        "reused": False,
    }


async def generate_live_daily_issue(
    session: AsyncSession,
    *,
    issue_date: str | None = None,
    focus_topics: list[str] | None = None,
    force: bool = False,
    generate_images_count: int = 3,
    actor_user_id: str | None = None,
) -> dict[str, Any]:
    """Run live daily issue generation to completion and return DailyIssueDetail."""

    final_issue: dict[str, Any] | None = None
    async for event in generate_live_daily_issue_stream(
        session,
        issue_date=issue_date,
        focus_topics=focus_topics,
        force=force,
        generate_images_count=generate_images_count,
        actor_user_id=actor_user_id,
    ):
        if event.get("type") == "done" and isinstance(event.get("issue"), dict):
            final_issue = event["issue"]
    if final_issue is None:
        raise RadarCollectorError("live_daily_issue_generation_incomplete")
    return final_issue
