"""Business logic for AI Learning Radar: daily GitHub AI issues & team project shares."""

from __future__ import annotations

from collections import defaultdict, deque
from copy import deepcopy
from datetime import datetime, timezone
import re
from time import monotonic
from typing import Any
from urllib.parse import urlparse
import weakref

from fastapi import Request
from sqlalchemy import delete, desc, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from app.core.config import settings
from app.models.common import utc_now
from app.models.learn_radar import LearnDailyIssue, LearnProjectShare, LearnProjectShareLike
from app.models.tenant import User
from app.services.learn_radar_image_service import is_safe_radar_asset_key
from app.services.learn_radar_seed import ensure_seed_data
from app.services.platform_admin_service import user_has_platform_admin_role
from app.services.profile_service import avatar_url_from_preferences

MAX_ISSUE_IMPORT_BYTES = 256 * 1024  # 256 KB
MAX_ISSUE_ITEMS = 10
MIN_STAR_THRESHOLD = 1000

MAX_SHARE_TITLE_LENGTH = 80
MAX_SHARE_ONE_LINER_LENGTH = 160
MAX_SHARE_URL_LENGTH = 500
MAX_SHARE_WHY_LENGTH = 300
MAX_SHARE_TAGS = 5
MAX_SHARE_TAG_LENGTH = 24

ISSUE_DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_DAILY_GAIN_STR_PATTERN = re.compile(
    r"^\+?([\d,]+)(?:\s*(?:stars?\s*today|today|stars?))?$",
    re.IGNORECASE,
)
_TOTAL_STARS_K_PATTERN = re.compile(r"^([\d,]+(?:\.\d+)?)\s*k$", re.IGNORECASE)
_TOTAL_STARS_INT_PATTERN = re.compile(r"^\+?([\d,]+)(?:\s*stars?)?$", re.IGNORECASE)
_GITHUB_SEGMENT_PATTERN = re.compile(r"^[A-Za-z0-9._-]+$")

_GITHUB_RESERVED_TOP_SEGMENTS = frozenset(
    {
        "about",
        "collections",
        "customer-stories",
        "enterprise",
        "events",
        "explore",
        "features",
        "issues",
        "login",
        "marketplace",
        "notifications",
        "orgs",
        "pricing",
        "pulls",
        "search",
        "settings",
        "signup",
        "sponsors",
        "topics",
        "trending",
        "users",
    }
)

SHARE_CATEGORIES = (
    "Agent",
    "RAG",
    "AI 应用",
    "开发工具",
    "模型与推理",
    "其他",
)

_SHARE_CATEGORY_ALIASES = {
    "agent": "Agent",
    "agents": "Agent",
    "rag": "RAG",
    "ai 应用": "AI 应用",
    "ai应用": "AI 应用",
    "ai app": "AI 应用",
    "ai_app": "AI 应用",
    "应用": "AI 应用",
    "开发工具": "开发工具",
    "devtools": "开发工具",
    "dev tools": "开发工具",
    "tools": "开发工具",
    "模型与推理": "模型与推理",
    "model": "模型与推理",
    "models": "模型与推理",
    "inference": "模型与推理",
    "其他": "其他",
    "other": "其他",
}

ADMIN_ROLES = frozenset({"admin", "owner", "platform_admin"})

# Sliding window write rate limits: action -> (max_requests, window_seconds)
WRITE_RATE_LIMITS: dict[str, tuple[int, int]] = {
    "create_share": (20, 60),
    "toggle_like": (60, 60),
    "delete_share": (30, 60),
    "import_issue": (20, 60),
    "delete_issue": (20, 60),
    "generate_issue": (5, 300),
    "generate_image": (30, 300),
}

_rate_buckets: dict[str, deque[float]] = defaultdict(deque)
_seeded_binds: weakref.WeakSet[Any] = weakref.WeakSet()


class RadarNotFoundError(ValueError):
    """Raised when a daily issue or project share does not exist."""


class RadarValidationError(ValueError):
    """Raised when caller input violates validation or normalization rules."""


class RadarPermissionError(PermissionError):
    """Raised when caller lacks ownership or admin privileges."""


class RadarPayloadTooLargeError(ValueError):
    """Raised when an import payload exceeds the 256KB limit."""


class RadarRateLimitError(RuntimeError):
    """Raised when write rate limit is exceeded."""

    def __init__(self, message: str = "rate_limit_exceeded", *, retry_after: int = 1) -> None:
        super().__init__(message)
        self.retry_after = max(1, int(retry_after))


def reset_rate_limiter() -> None:
    """Clear all in-memory sliding-window rate-limit buckets (for tests)."""

    _rate_buckets.clear()


def reset_seed_tracking() -> None:
    """Clear per-engine seed tracking state (for tests)."""

    _seeded_binds.clear()


def check_write_rate_limit(
    action: str,
    user_id_or_ip: str,
    *,
    limit: int | None = None,
    window_seconds: int | None = None,
) -> None:
    """Enforce an in-memory sliding-window rate limit keyed by action:user_id_or_ip."""

    default_limit, default_window = WRITE_RATE_LIMITS.get(action, (20, 60))
    max_requests = default_limit if limit is None else limit
    window = default_window if window_seconds is None else window_seconds
    if max_requests <= 0 or window <= 0:
        return

    identifier = (user_id_or_ip or "unknown").strip() or "unknown"
    key = f"{action}:{identifier}"
    now = monotonic()
    bucket = _rate_buckets[key]
    while bucket and now - bucket[0] >= window:
        bucket.popleft()
    if len(bucket) >= max_requests:
        retry_after = max(1, int(window - (now - bucket[0])) + 1)
        raise RadarRateLimitError("rate_limit_exceeded", retry_after=retry_after)
    bucket.append(now)


def _session_bind_key(session: AsyncSession) -> Any | None:
    bind = None
    if hasattr(session, "get_bind"):
        try:
            bind = session.get_bind()
        except Exception:
            bind = None
    elif hasattr(session, "_sync") and hasattr(session._sync, "get_bind"):
        try:
            bind = session._sync.get_bind()
        except Exception:
            bind = None
    return bind


async def _ensure_seeded_once(session: AsyncSession) -> None:
    bind = _session_bind_key(session)
    if bind is not None:
        try:
            if bind in _seeded_binds:
                return
        except TypeError:
            bind = None

    await ensure_seed_data(session)
    if bind is not None:
        try:
            _seeded_binds.add(bind)
        except TypeError:
            pass


def _extract_user_roles(user: dict[str, Any] | None) -> set[str]:
    if not user:
        return set()
    roles = {str(role).strip().lower() for role in (user.get("roles") or []) if str(role).strip()}
    single_role = str(user.get("role") or "").strip().lower()
    if single_role:
        roles.add(single_role)
    return roles


def extract_user_id(user: dict[str, Any] | None) -> str:
    if not user:
        return ""
    return str(user.get("id") or user.get("user_id") or "").strip()


async def is_admin_user(user: dict[str, Any] | None, session: AsyncSession) -> bool:
    """Return True if the verified user carries admin/owner/platform_admin role."""

    if not user:
        return False
    roles = _extract_user_roles(user)
    if roles & ADMIN_ROLES:
        return True
    try:
        return await user_has_platform_admin_role(user, session)
    except Exception:
        return False


def mask_author_name(user: dict[str, Any] | None) -> str:
    """Resolve display author name, strictly masking email addresses if fallback is used."""

    if not user:
        return "团队成员"
    display_name = str(user.get("display_name") or "").strip()
    if display_name and "@" not in display_name:
        return display_name[:MAX_SHARE_TITLE_LENGTH]

    raw_source = display_name if (display_name and "@" in display_name) else str(user.get("email") or "").strip()
    if not raw_source:
        return "团队成员"

    prefix = raw_source.split("@", 1)[0].strip()
    if not prefix:
        return "团队成员"
    if len(prefix) > 3:
        return f"{prefix[:2]}***"
    if len(prefix) >= 2:
        return f"{prefix[0]}***"
    return f"{prefix}***"


def validate_issue_date(raw_date: Any) -> str:
    """Validate YYYY-MM-DD format and calendar validity."""

    if not isinstance(raw_date, str):
        raise RadarValidationError("invalid_issue_date")
    cleaned = raw_date.strip()
    if not ISSUE_DATE_PATTERN.fullmatch(cleaned):
        raise RadarValidationError("invalid_issue_date")
    try:
        datetime.strptime(cleaned, "%Y-%m-%d")
    except ValueError as exc:
        raise RadarValidationError("invalid_issue_date") from exc
    return cleaned


def validate_http_url(raw_url: Any, *, field_name: str = "project_url") -> str:
    """Allow only clean http:// or https:// URLs with a valid hostname."""

    if not isinstance(raw_url, str):
        raise RadarValidationError(f"invalid_{field_name}")
    cleaned = raw_url.strip()
    if not cleaned or len(cleaned) > MAX_SHARE_URL_LENGTH:
        raise RadarValidationError(f"invalid_{field_name}")
    if any(ch.isspace() or ord(ch) < 32 for ch in cleaned):
        raise RadarValidationError(f"invalid_{field_name}")

    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in {"http", "https"}:
        raise RadarValidationError(f"invalid_{field_name}")
    if not parsed.netloc or not parsed.hostname:
        raise RadarValidationError(f"invalid_{field_name}")
    if parsed.username is not None or parsed.password is not None:
        raise RadarValidationError(f"invalid_{field_name}")
    return cleaned


def extract_github_repo_full_name(url: str) -> str:
    """Extract 'owner/repo' from a GitHub URL, or return empty string for non-GitHub URLs."""

    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if host not in {"github.com", "www.github.com"}:
        return ""
    segments = [seg.strip() for seg in parsed.path.split("/") if seg.strip()]
    if len(segments) < 2:
        return ""
    owner, repo = segments[0], segments[1]
    if owner.lower() in _GITHUB_RESERVED_TOP_SEGMENTS:
        return ""
    if repo.lower().endswith(".git"):
        repo = repo[:-4]
    if not owner or not repo:
        return ""
    if not _GITHUB_SEGMENT_PATTERN.fullmatch(owner) or not _GITHUB_SEGMENT_PATTERN.fullmatch(repo):
        return ""
    return f"{owner}/{repo}"


def _normalize_share_category(raw_category: Any) -> str:
    if raw_category is None:
        return "其他"
    if not isinstance(raw_category, str):
        raise RadarValidationError("invalid_category")
    cleaned = raw_category.strip()
    if not cleaned:
        raise RadarValidationError("invalid_category")
    canonical = _SHARE_CATEGORY_ALIASES.get(cleaned.lower())
    if canonical in SHARE_CATEGORIES:
        return canonical
    raise RadarValidationError("invalid_category")


def validate_share_payload(payload: dict[str, Any]) -> dict[str, Any]:
    """Validate and normalize team project share creation inputs."""

    raw_title = payload.get("title")
    if not isinstance(raw_title, str):
        raise RadarValidationError("invalid_title")
    title = " ".join(raw_title.strip().split())
    if not title or len(title) > MAX_SHARE_TITLE_LENGTH:
        raise RadarValidationError("invalid_title_length")

    raw_one_liner = payload.get("one_liner")
    if not isinstance(raw_one_liner, str):
        raise RadarValidationError("invalid_one_liner")
    one_liner = " ".join(raw_one_liner.strip().split())
    if not one_liner or len(one_liner) > MAX_SHARE_ONE_LINER_LENGTH:
        raise RadarValidationError("invalid_one_liner_length")

    project_url = validate_http_url(payload.get("project_url"), field_name="project_url")
    repo_full_name = extract_github_repo_full_name(project_url)
    category = _normalize_share_category(payload.get("category"))

    raw_tags = payload.get("tags", [])
    if raw_tags is None:
        raw_tags = []
    if not isinstance(raw_tags, list):
        raise RadarValidationError("invalid_tags")
    tags: list[str] = []
    seen_tags: set[str] = set()
    for entry in raw_tags:
        if not isinstance(entry, str):
            raise RadarValidationError("invalid_tags")
        tag = entry.strip()
        if not tag:
            continue
        if len(tag) > MAX_SHARE_TAG_LENGTH:
            raise RadarValidationError("tag_too_long")
        key = tag.lower()
        if key not in seen_tags:
            seen_tags.add(key)
            tags.append(tag)
        if len(tags) > MAX_SHARE_TAGS:
            raise RadarValidationError("too_many_tags")

    raw_why = payload.get("why_recommend", "")
    if raw_why is None:
        why_recommend = ""
    elif isinstance(raw_why, str):
        why_recommend = raw_why.strip()
        if len(why_recommend) > MAX_SHARE_WHY_LENGTH:
            raise RadarValidationError("why_recommend_too_long")
    else:
        raise RadarValidationError("invalid_why_recommend")

    return {
        "title": title,
        "one_liner": one_liner,
        "project_url": project_url,
        "repo_full_name": repo_full_name,
        "category": category,
        "tags": tags,
        "why_recommend": why_recommend,
    }


def _sanitize_cover_image_url(raw_url: Any) -> str | None:
    if not isinstance(raw_url, str):
        return None
    cleaned = raw_url.strip()
    if not cleaned or len(cleaned) > MAX_SHARE_URL_LENGTH:
        return None
    if any(ch.isspace() or ord(ch) < 32 for ch in cleaned):
        return None
    prefix = "/api/learn/radar/assets/"
    if cleaned.startswith(prefix):
        asset_key = cleaned[len(prefix) :]
        return cleaned if is_safe_radar_asset_key(asset_key) else None
    try:
        return validate_http_url(cleaned, field_name="cover_image_url")
    except RadarValidationError:
        return None


def _build_default_what_it_is(
    *,
    name: str,
    category: str,
    language: str,
    one_liner: str,
    solves: str,
    highlights: list[str],
) -> str:
    lang_text = f"基于 {language} 实现的" if language else "开源"
    core_summary = one_liner.rstrip("。.") or f"面向{category}场景的工程组件"
    solve_part = solves.rstrip("。.") or f"帮助开发者在{category}方向快速落地稳定工作流"
    highlight_part = f"，核心特性包括{'、'.join(highlights[:2])}" if highlights else ""
    text = f"{name} 是一款{lang_text} {category} 开源项目，定位于「{core_summary}」。它重点解决{solve_part}{highlight_part}，便于工程团队直接集成至现有技术栈。"
    return text[:260]


def _build_default_use_cases(
    *,
    name: str,
    category: str,
    one_liner: str,
    solves: str,
    try_scenario: str,
) -> list[dict[str, str]]:
    scenario_one = try_scenario or f"在现有研发或业务系统中快速验证 {name} 的核心{category}能力。"
    problem_text = solves or one_liner or f"简化 {category} 工程集成复杂度"
    return [
        {
            "title": f"{name} 快速原型与能力验证",
            "scenario": scenario_one[:160],
            "workflow": f"按照仓库 README 初始化运行环境与最小配置，将 {name} 作为独立服务或依赖模块接入现有流程。",
            "outcome": f"高效验证可行性并解决「{problem_text[:80]}」核心痛点，缩短从调研到 Demo 的周期。",
        },
        {
            "title": f"{name} 生产级工作流集成与团队协作",
            "scenario": f"在团队多成员协作或生产业务链路中稳定复用 {name} 的 {category} 能力。",
            "workflow": f"结合项目鉴权、日志观测与异常处理规范封装适配层，为 {name} 补充自动化回归测试与参数限流。",
            "outcome": "形成可观测、可回滚的标准化技术组件，显著降低后续迭代与维护成本。",
        },
    ]


def _normalize_use_cases(
    raw_use_cases: Any,
    *,
    name: str,
    category: str,
    one_liner: str,
    solves: str,
    try_scenario: str,
) -> list[dict[str, str]]:
    normalized: list[dict[str, str]] = []
    if isinstance(raw_use_cases, list):
        for entry in raw_use_cases:
            if not isinstance(entry, dict):
                continue
            title = " ".join(str(entry.get("title") or "").split())[:100]
            scenario = " ".join(str(entry.get("scenario") or "").split())[:240]
            workflow = " ".join(str(entry.get("workflow") or "").split())[:320]
            outcome = " ".join(str(entry.get("outcome") or "").split())[:240]
            if not any((title, scenario, workflow, outcome)):
                continue
            normalized.append(
                {
                    "title": title or f"{name} 实战场景 {len(normalized) + 1}",
                    "scenario": scenario or (try_scenario or f"{name} 典型应用环境"),
                    "workflow": workflow or f"参考 {name} 官方文档完成接入配置与流程编排。",
                    "outcome": outcome or (solves or one_liner or f"提升 {category} 链路交付效率。"),
                }
            )
            if len(normalized) >= 3:
                break
    if not normalized:
        return _build_default_use_cases(
            name=name,
            category=category,
            one_liner=one_liner,
            solves=solves,
            try_scenario=try_scenario,
        )
    return normalized


def _build_default_ai_import_prompt(*, name: str, repo_url: str, language: str, category: str) -> str:
    lang_hint = f"（主要语言：{language}）" if language else ""
    target_url = repo_url or "GitHub 仓库"
    return (
        f"请帮我将开源项目 {name}{lang_hint}（{target_url}）安全集成到当前项目中：\n"
        f"1. 先查阅仓库 README 与依赖清单，核对当前项目的运行时版本、环境变量及端口冲突；\n"
        f"2. 在现有{category}相关模块中设计最小解耦适配层，不直接修改无关业务代码；\n"
        f"3. 列出必需配置项（禁止硬编码密钥），编写最小可运行集成示例并运行单元测试或构建命令验证通过。"
    )


def _build_default_case_output_prompt(
    *,
    name: str,
    repo_url: str,
    category: str,
    solves: str,
    try_scenario: str,
) -> str:
    focus = try_scenario or solves or f"{category}场景落地"
    return (
        f"基于开源项目 {name}（{repo_url}）的核心能力，请为我推演一套可落地的业务技术方案：\n"
        f"目标场景：{focus}\n"
        "请输出：1) 适用边界与技术选型理由；2) 系统集成架构与关键数据流；"
        "3) 潜在性能/安全风险及兜底策略；4) 从 PoC 到上线的分阶段验收清单。"
    )


def _build_default_cover_image_prompt(*, name: str, category: str, one_liner: str, repo_key: str) -> str:
    concept = one_liner or repo_key or name
    return f"Isometric modular {category} architecture diagram for {name}: {concept}"[:360]


def normalize_issue_item(raw: dict[str, Any]) -> dict[str, Any]:
    """Normalize and backfill all DailyIssueItem fields (backward-compatible with legacy records)."""

    daily_gain_raw = raw.get("daily_stars_gain")
    gain_verified = (
        bool(raw.get("gain_verified"))
        and isinstance(daily_gain_raw, int)
        and not isinstance(daily_gain_raw, bool)
        and daily_gain_raw > 0
    )
    daily_gain = daily_gain_raw if gain_verified else None
    gain_label = f"GitHub Trending 日榜 +{daily_gain}" if gain_verified else "未核实"
    role = str(raw.get("role") or "list")
    if role not in {"featured", "runner_up", "list"}:
        role = "list"

    repo_key = str(raw.get("repo_key") or "")
    name = str(raw.get("name") or "") or (repo_key.split("/")[-1] if repo_key else "AI Project")
    repo_url = str(raw.get("repo_url") or "")
    category = str(raw.get("category") or "AI 应用")
    language = str(raw.get("language") or "")
    one_liner = str(raw.get("one_liner") or "") or name
    solves = str(raw.get("solves") or "")
    try_scenario = str(raw.get("try_scenario") or "")
    highlights = [str(item) for item in (raw.get("highlights") or []) if str(item).strip()]

    raw_what = raw.get("what_it_is")
    what_it_is = (
        " ".join(str(raw_what).split())[:400]
        if isinstance(raw_what, str) and raw_what.strip()
        else _build_default_what_it_is(
            name=name,
            category=category,
            language=language,
            one_liner=one_liner,
            solves=solves,
            highlights=highlights,
        )
    )

    use_cases = _normalize_use_cases(
        raw.get("use_cases"),
        name=name,
        category=category,
        one_liner=one_liner,
        solves=solves,
        try_scenario=try_scenario,
    )

    raw_import_prompt = raw.get("ai_import_prompt")
    ai_import_prompt = (
        str(raw_import_prompt).strip()[:2400]
        if isinstance(raw_import_prompt, str) and raw_import_prompt.strip()
        else _build_default_ai_import_prompt(
            name=name,
            repo_url=repo_url,
            language=language,
            category=category,
        )
    )

    raw_case_prompt = raw.get("case_output_prompt")
    case_output_prompt = (
        str(raw_case_prompt).strip()[:2400]
        if isinstance(raw_case_prompt, str) and raw_case_prompt.strip()
        else _build_default_case_output_prompt(
            name=name,
            repo_url=repo_url,
            category=category,
            solves=solves,
            try_scenario=try_scenario,
        )
    )

    cover_image_url = _sanitize_cover_image_url(raw.get("cover_image_url"))

    raw_cover_prompt = raw.get("cover_image_prompt")
    cover_image_prompt = (
        " ".join(str(raw_cover_prompt).split())[:420]
        if isinstance(raw_cover_prompt, str) and raw_cover_prompt.strip()
        else _build_default_cover_image_prompt(
            name=name,
            category=category,
            one_liner=one_liner,
            repo_key=repo_key,
        )
    )

    return {
        "rank": int(raw.get("rank") or 0),
        "repo_key": repo_key,
        "name": name,
        "repo_url": repo_url,
        "category": category,
        "language": language,
        "total_stars": int(raw.get("total_stars") or 0),
        "daily_stars_gain": daily_gain,
        "gain_metric_label": str(raw.get("gain_metric_label") or gain_label) if gain_verified else "未核实",
        "gain_verified": gain_verified,
        "one_liner": one_liner,
        "what_it_is": what_it_is,
        "solves": solves,
        "try_scenario": try_scenario,
        "highlights": highlights,
        "use_cases": use_cases,
        "ai_import_prompt": ai_import_prompt,
        "case_output_prompt": case_output_prompt,
        "cover_image_url": cover_image_url,
        "cover_image_prompt": cover_image_prompt,
        "role": role,
    }


def _serialize_issue_item(raw: dict[str, Any]) -> dict[str, Any]:
    return normalize_issue_item(raw)


def _find_featured_and_runners(
    items: list[dict[str, Any]],
    featured_repo_key: str,
    runner_up_repo_keys: list[str],
) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    featured_item: dict[str, Any] | None = None
    for item in items:
        if item["repo_key"] == featured_repo_key or item["role"] == "featured":
            featured_item = item
            break
    if featured_item is None and items:
        featured_item = items[0]

    runner_keys_set = set(runner_up_repo_keys)
    runner_up_items: list[dict[str, Any]] = []
    for item in items:
        if featured_item is not None and item["repo_key"] == featured_item["repo_key"]:
            continue
        if item["repo_key"] in runner_keys_set or item["role"] == "runner_up":
            runner_up_items.append(item)
    return featured_item, runner_up_items


def serialize_issue_summary(issue: LearnDailyIssue) -> dict[str, Any]:
    items = [_serialize_issue_item(item) for item in (issue.items_json or [])]
    featured_item, _ = _find_featured_and_runners(
        items,
        issue.featured_repo_key,
        list(issue.runner_up_repo_keys_json or []),
    )
    return {
        "id": issue.id,
        "issue_date": issue.issue_date,
        "title": issue.title,
        "subtitle": issue.subtitle,
        "source_mode": issue.source_mode,
        "item_count": len(items),
        "featured_repo_key": issue.featured_repo_key or (featured_item["repo_key"] if featured_item else ""),
        "featured_name": featured_item["name"] if featured_item else "",
        "featured_one_liner": featured_item["one_liner"] if featured_item else "",
        "featured_gain_label": featured_item["gain_metric_label"] if featured_item else "",
        "created_at": issue.created_at.isoformat() if issue.created_at else "",
    }


def serialize_issue_detail(issue: LearnDailyIssue) -> dict[str, Any]:
    items = [_serialize_issue_item(item) for item in (issue.items_json or [])]
    runner_keys = [str(key) for key in (issue.runner_up_repo_keys_json or [])]
    featured_item, runner_up_items = _find_featured_and_runners(
        items,
        issue.featured_repo_key,
        runner_keys,
    )
    return {
        "id": issue.id,
        "issue_date": issue.issue_date,
        "title": issue.title,
        "subtitle": issue.subtitle,
        "summary": issue.summary,
        "methodology_note": issue.methodology_note,
        "source_mode": issue.source_mode,
        "featured_repo_key": issue.featured_repo_key or (featured_item["repo_key"] if featured_item else ""),
        "runner_up_repo_keys": runner_keys,
        "items": items,
        "featured_item": featured_item,
        "runner_up_items": runner_up_items,
        "created_at": issue.created_at.isoformat() if issue.created_at else "",
        "updated_at": issue.updated_at.isoformat() if issue.updated_at else "",
    }


def serialize_project_share(
    share: LearnProjectShare,
    *,
    current_user_id: str | None,
    is_admin: bool,
    liked_share_ids: set[str],
) -> dict[str, Any]:
    can_delete = bool(
        current_user_id
        and (is_admin or (share.author_user_id is not None and share.author_user_id == current_user_id))
    )
    liked_by_me = bool(current_user_id and share.id in liked_share_ids)
    return {
        "id": share.id,
        "title": share.title,
        "one_liner": share.one_liner,
        "project_url": share.project_url,
        "category": share.category,
        "tags": [str(tag) for tag in (share.tags_json or [])],
        "why_recommend": share.why_recommend,
        "repo_full_name": share.repo_full_name,
        "author_name": share.author_name,
        "author_avatar_url": share.author_avatar_url,
        "likes_count": int(share.likes_count or 0),
        "liked_by_me": liked_by_me,
        "can_delete": can_delete,
        "pinned": bool(share.pinned),
        "created_at": share.created_at.isoformat() if share.created_at else "",
    }


async def _load_liked_share_ids(
    session: AsyncSession,
    share_ids: list[str],
    current_user_id: str | None,
) -> set[str]:
    if not current_user_id or not share_ids:
        return set()
    rows = (
        await session.execute(
            select(LearnProjectShareLike.share_id).where(
                LearnProjectShareLike.user_id == current_user_id,
                LearnProjectShareLike.share_id.in_(share_ids),
            )
        )
    ).all()
    return {str(row[0]) for row in rows if row and row[0]}


async def get_desktop_summary(
    session: AsyncSession,
    *,
    current_user_id: str | None = None,
    is_admin: bool = False,
) -> dict[str, Any]:
    await _ensure_seeded_once(session)

    latest_issue = (
        await session.execute(
            select(LearnDailyIssue).order_by(desc(LearnDailyIssue.issue_date)).limit(1)
        )
    ).scalars().first()

    latest_summary: dict[str, Any] | None = None
    featured_item: dict[str, Any] | None = None
    if latest_issue is not None:
        latest_summary = serialize_issue_summary(latest_issue)
        detail = serialize_issue_detail(latest_issue)
        featured_item = detail["featured_item"]

    recent_rows = list(
        (
            await session.execute(
                select(LearnProjectShare)
                .order_by(desc(LearnProjectShare.pinned), desc(LearnProjectShare.created_at))
                .limit(3)
            )
        )
        .scalars()
        .all()
    )
    total_shares_raw = (
        await session.execute(select(func.count()).select_from(LearnProjectShare))
    ).scalar()
    total_shares = int(total_shares_raw or 0)

    liked_ids = await _load_liked_share_ids(
        session,
        [row.id for row in recent_rows],
        current_user_id,
    )
    recent_shares = [
        serialize_project_share(
            row,
            current_user_id=current_user_id,
            is_admin=is_admin,
            liked_share_ids=liked_ids,
        )
        for row in recent_rows
    ]

    return {
        "latest_issue": latest_summary,
        "featured_item": featured_item,
        "recent_shares": recent_shares,
        "total_shares": total_shares,
    }


async def list_issues(session: AsyncSession) -> dict[str, Any]:
    await _ensure_seeded_once(session)
    rows = list(
        (
            await session.execute(
                select(LearnDailyIssue).order_by(desc(LearnDailyIssue.issue_date))
            )
        )
        .scalars()
        .all()
    )
    return {
        "issues": [serialize_issue_summary(row) for row in rows],
    }


async def get_latest_issue(session: AsyncSession) -> dict[str, Any]:
    await _ensure_seeded_once(session)
    row = (
        await session.execute(
            select(LearnDailyIssue).order_by(desc(LearnDailyIssue.issue_date)).limit(1)
        )
    ).scalars().first()
    if row is None:
        raise RadarNotFoundError("daily_issue_not_found")
    return serialize_issue_detail(row)


async def get_issue_by_date(session: AsyncSession, issue_date: str) -> dict[str, Any]:
    validated_date = validate_issue_date(issue_date)
    await _ensure_seeded_once(session)
    row = (
        await session.execute(
            select(LearnDailyIssue).where(LearnDailyIssue.issue_date == validated_date)
        )
    ).scalars().first()
    if row is None:
        raise RadarNotFoundError("daily_issue_not_found")
    return serialize_issue_detail(row)


async def list_shares(
    session: AsyncSession,
    *,
    category: str | None = None,
    q: str | None = None,
    sort: str | None = "latest",
    current_user_id: str | None = None,
    is_admin: bool = False,
) -> dict[str, Any]:
    await _ensure_seeded_once(session)

    sort_key = (sort or "latest").strip().lower()
    if sort_key not in {"latest", "popular"}:
        raise RadarValidationError("invalid_sort")

    stmt = select(LearnProjectShare)
    if sort_key == "popular":
        stmt = stmt.order_by(
            desc(LearnProjectShare.likes_count),
            desc(LearnProjectShare.pinned),
            desc(LearnProjectShare.created_at),
        )
    else:
        stmt = stmt.order_by(
            desc(LearnProjectShare.pinned),
            desc(LearnProjectShare.created_at),
        )

    rows = list((await session.execute(stmt)).scalars().all())

    category_filter = (category or "").strip()
    if category_filter and category_filter.lower() not in {"all", "全部"}:
        canonical = _SHARE_CATEGORY_ALIASES.get(category_filter.lower(), category_filter)
        rows = [
            row
            for row in rows
            if row.category == canonical or row.category.lower() == category_filter.lower()
        ]

    query_text = (q or "").strip().lower()
    if query_text:
        rows = [
            row
            for row in rows
            if (
                query_text in (row.title or "").lower()
                or query_text in (row.one_liner or "").lower()
                or query_text in (row.repo_full_name or "").lower()
                or any(query_text in str(tag).lower() for tag in (row.tags_json or []))
            )
        ]

    liked_ids = await _load_liked_share_ids(
        session,
        [row.id for row in rows],
        current_user_id,
    )
    shares = [
        serialize_project_share(
            row,
            current_user_id=current_user_id,
            is_admin=is_admin,
            liked_share_ids=liked_ids,
        )
        for row in rows
    ]
    return {
        "shares": shares,
        "total": len(shares),
    }


async def _resolve_author_avatar_url(
    session: AsyncSession,
    user: dict[str, Any],
    user_id: str,
) -> str | None:
    raw_avatar = str(user.get("avatar_url") or "").strip()
    if raw_avatar:
        if raw_avatar.startswith("/api/"):
            return raw_avatar[:MAX_SHARE_URL_LENGTH]
        try:
            return validate_http_url(raw_avatar, field_name="avatar_url")
        except RadarValidationError:
            return None

    if not user_id:
        return None
    try:
        db_user = await session.get(User, user_id)
    except Exception:
        return None
    if db_user is None:
        return None
    return avatar_url_from_preferences(db_user.id, db_user.preferences_json)


async def create_share(
    session: AsyncSession,
    *,
    user: dict[str, Any],
    payload: dict[str, Any],
    is_admin: bool,
) -> dict[str, Any]:
    await _ensure_seeded_once(session)
    validated = validate_share_payload(payload)
    user_id = extract_user_id(user)
    if not user_id:
        raise RadarPermissionError("login_required")

    tenant_id = str(user.get("tenant_id") or "default").strip() or "default"
    author_name = mask_author_name(user)
    author_avatar_url = await _resolve_author_avatar_url(session, user, user_id)
    now = utc_now()

    share = LearnProjectShare(
        tenant_id=tenant_id,
        author_user_id=user_id,
        author_name=author_name,
        author_avatar_url=author_avatar_url,
        title=validated["title"],
        one_liner=validated["one_liner"],
        project_url=validated["project_url"],
        repo_full_name=validated["repo_full_name"],
        category=validated["category"],
        tags_json=validated["tags"],
        why_recommend=validated["why_recommend"],
        likes_count=0,
        pinned=False,
        created_at=now,
        updated_at=now,
    )
    session.add(share)
    await session.flush()
    await session.commit()
    await session.refresh(share)

    return serialize_project_share(
        share,
        current_user_id=user_id,
        is_admin=is_admin,
        liked_share_ids=set(),
    )


async def toggle_share_like(
    session: AsyncSession,
    *,
    share_id: str,
    user: dict[str, Any],
) -> dict[str, Any]:
    await _ensure_seeded_once(session)
    user_id = extract_user_id(user)
    if not user_id:
        raise RadarPermissionError("login_required")

    share = await session.get(LearnProjectShare, share_id)
    if share is None:
        raise RadarNotFoundError("share_not_found")

    existing_like = (
        await session.execute(
            select(LearnProjectShareLike).where(
                LearnProjectShareLike.share_id == share.id,
                LearnProjectShareLike.user_id == user_id,
            )
        )
    ).scalars().first()

    if existing_like is not None:
        await session.delete(existing_like)
        share.likes_count = max(0, int(share.likes_count or 0) - 1)
        share.updated_at = utc_now()
        liked = False
    else:
        like_row = LearnProjectShareLike(share_id=share.id, user_id=user_id)
        session.add(like_row)
        try:
            await session.flush()
            share.likes_count = int(share.likes_count or 0) + 1
            share.updated_at = utc_now()
            liked = True
        except IntegrityError:
            await session.rollback()
            share = await session.get(LearnProjectShare, share_id)
            if share is None:
                raise RadarNotFoundError("share_not_found")
            liked = True

    await session.commit()
    await session.refresh(share)
    return {
        "share_id": share.id,
        "liked": liked,
        "likes_count": int(share.likes_count or 0),
    }


async def delete_share(
    session: AsyncSession,
    *,
    share_id: str,
    user: dict[str, Any],
    is_admin: bool,
) -> dict[str, Any]:
    await _ensure_seeded_once(session)
    user_id = extract_user_id(user)
    if not user_id:
        raise RadarPermissionError("login_required")

    share = await session.get(LearnProjectShare, share_id)
    if share is None:
        raise RadarNotFoundError("share_not_found")

    if not is_admin and share.author_user_id != user_id:
        raise RadarPermissionError("share_delete_forbidden")

    await session.execute(
        delete(LearnProjectShareLike).where(LearnProjectShareLike.share_id == share.id)
    )
    await session.delete(share)
    await session.commit()
    return {
        "deleted": True,
        "id": share_id,
    }


def _first_non_empty(raw: dict[str, Any], *keys: str) -> Any:
    for key in keys:
        value = raw.get(key)
        if value is not None and value != "":
            return value
    return None


def _parse_total_stars(value: Any) -> int:
    if value is None or isinstance(value, bool):
        return 0
    if isinstance(value, (int, float)):
        return max(0, int(value))
    if isinstance(value, str):
        text = value.strip()
        if not text:
            return 0
        match_k = _TOTAL_STARS_K_PATTERN.fullmatch(text)
        if match_k:
            try:
                return max(0, int(float(match_k.group(1).replace(",", "")) * 1000))
            except ValueError:
                return 0
        match_int = _TOTAL_STARS_INT_PATTERN.fullmatch(text)
        if match_int:
            try:
                return max(0, int(match_int.group(1).replace(",", "")))
            except ValueError:
                return 0
    return 0


def _parse_daily_stars_gain(value: Any) -> int | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value > 0 else None
    if isinstance(value, float):
        if value.is_integer() and value > 0:
            return int(value)
        return None
    if isinstance(value, str):
        text = value.strip()
        if not text:
            return None
        match = _DAILY_GAIN_STR_PATTERN.fullmatch(text)
        if not match:
            return None
        try:
            parsed = int(match.group(1).replace(",", ""))
            return parsed if parsed > 0 else None
        except ValueError:
            return None
    return None


def _normalize_import_category(raw_category: Any) -> str:
    if isinstance(raw_category, str) and raw_category.strip():
        cleaned = raw_category.strip()
        canonical = _SHARE_CATEGORY_ALIASES.get(cleaned.lower())
        if canonical:
            return canonical
        return cleaned[:40]
    return "AI 应用"


def _normalize_highlights(raw_highlights: Any) -> list[str]:
    if raw_highlights is None:
        return []
    if isinstance(raw_highlights, str):
        parts = [line.strip(" -•\t") for line in raw_highlights.splitlines() if line.strip(" -•\t")]
        return [part[:120] for part in parts[:5]]
    if isinstance(raw_highlights, list):
        cleaned = [str(item).strip()[:120] for item in raw_highlights if str(item).strip()]
        return cleaned[:5]
    return []


def normalize_issue_import_payload(raw_payload: Any) -> tuple[dict[str, Any], dict[str, int]]:
    """Adapt native SmartDiagram or GithubTrending JSON payloads into canonical DailyIssue data."""

    if isinstance(raw_payload, list):
        payload: dict[str, Any] = {"items": raw_payload}
    elif isinstance(raw_payload, dict):
        if isinstance(raw_payload.get("data"), dict) and not any(
            key in raw_payload for key in ("items", "repos", "projects", "repositories", "list")
        ):
            payload = {**raw_payload, **raw_payload["data"]}
        else:
            payload = raw_payload
    else:
        raise RadarValidationError("json_object_required")

    raw_date = _first_non_empty(payload, "issue_date", "date")
    if raw_date is not None:
        issue_date = validate_issue_date(raw_date)
    else:
        raw_timestamp = _first_non_empty(payload, "generated_at", "updated_at", "created_at")
        if isinstance(raw_timestamp, str) and len(raw_timestamp.strip()) >= 10:
            issue_date = validate_issue_date(raw_timestamp.strip()[:10])
        else:
            issue_date = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    raw_items = _first_non_empty(payload, "items", "repos", "projects", "repositories", "list", "data")
    if not isinstance(raw_items, list) or not raw_items:
        raise RadarValidationError("items_required")

    total_raw_count = len(raw_items)
    filtered_low_star_count = 0
    eligible_items: list[dict[str, Any]] = []
    seen_repo_keys: set[str] = set()

    for entry in raw_items:
        if not isinstance(entry, dict):
            raise RadarValidationError("invalid_item_entry")

        raw_url = _first_non_empty(entry, "repo_url", "html_url", "url", "link")
        repo_url = validate_http_url(raw_url, field_name="item_url")

        url_repo_key = extract_github_repo_full_name(repo_url)
        explicit_repo_key = _first_non_empty(entry, "repo_key", "full_name", "repo_full_name", "name_with_owner")
        author_owner = _first_non_empty(entry, "author", "owner")
        raw_name = _first_non_empty(entry, "name", "title", "repo_name")

        if isinstance(explicit_repo_key, str) and explicit_repo_key.strip():
            repo_key = explicit_repo_key.strip()[:200]
        elif url_repo_key:
            repo_key = url_repo_key[:200]
        elif isinstance(author_owner, str) and author_owner.strip() and isinstance(raw_name, str) and raw_name.strip():
            repo_key = f"{author_owner.strip()}/{raw_name.strip()}"[:200]
        elif isinstance(raw_name, str) and raw_name.strip():
            repo_key = raw_name.strip()[:200]
        else:
            raise RadarValidationError("item_repo_key_required")

        if isinstance(raw_name, str) and raw_name.strip():
            name = raw_name.strip()[:100]
        else:
            name = repo_key.split("/")[-1][:100]

        total_stars = _parse_total_stars(
            _first_non_empty(entry, "total_stars", "stargazers_count", "stars", "star_count")
        )
        if total_stars <= MIN_STAR_THRESHOLD:
            filtered_low_star_count += 1
            continue

        dedup_key = repo_key.lower()
        if dedup_key in seen_repo_keys:
            continue
        seen_repo_keys.add(dedup_key)

        raw_gain = _first_non_empty(
            entry,
            "daily_stars_gain",
            "stars_today",
            "today_stars",
            "starsToday",
            "todayStars",
            "added_stars",
        )
        daily_stars_gain = _parse_daily_stars_gain(raw_gain)
        if daily_stars_gain is not None:
            gain_verified = True
            gain_metric_label = f"GitHub Trending 日榜 +{daily_stars_gain}"
        else:
            gain_verified = False
            gain_metric_label = "未核实"

        category = _normalize_import_category(
            _first_non_empty(entry, "category", "direction", "topic")
        )
        language_raw = _first_non_empty(entry, "language", "lang")
        language = str(language_raw).strip()[:40] if language_raw is not None else ""

        one_liner_raw = _first_non_empty(entry, "one_liner", "description", "summary")
        one_liner = str(one_liner_raw).strip()[:240] if one_liner_raw is not None else name
        if not one_liner:
            one_liner = name

        solves_raw = _first_non_empty(entry, "solves", "problem")
        solves = str(solves_raw).strip()[:300] if solves_raw is not None else ""

        try_scenario_raw = _first_non_empty(entry, "try_scenario", "use_case")
        try_scenario = str(try_scenario_raw).strip()[:300] if try_scenario_raw is not None else ""

        highlights = _normalize_highlights(_first_non_empty(entry, "highlights", "features"))

        eligible_items.append(
            normalize_issue_item(
                {
                    "rank": 0,
                    "repo_key": repo_key,
                    "name": name,
                    "repo_url": repo_url,
                    "category": category,
                    "language": language,
                    "total_stars": total_stars,
                    "daily_stars_gain": daily_stars_gain,
                    "gain_metric_label": gain_metric_label,
                    "gain_verified": gain_verified,
                    "one_liner": one_liner,
                    "what_it_is": _first_non_empty(entry, "what_it_is", "whatItIs"),
                    "solves": solves,
                    "try_scenario": try_scenario,
                    "highlights": highlights,
                    "use_cases": _first_non_empty(entry, "use_cases", "useCases"),
                    "ai_import_prompt": _first_non_empty(entry, "ai_import_prompt", "aiImportPrompt"),
                    "case_output_prompt": _first_non_empty(entry, "case_output_prompt", "caseOutputPrompt"),
                    "cover_image_url": _first_non_empty(entry, "cover_image_url", "coverImageUrl"),
                    "cover_image_prompt": _first_non_empty(entry, "cover_image_prompt", "coverImagePrompt"),
                    "role": "list",
                }
            )
        )

    if not eligible_items:
        raise RadarValidationError("no_eligible_items")

    eligible_items.sort(
        key=lambda item: (
            1 if item["gain_verified"] else 0,
            item["daily_stars_gain"] or 0,
            item["total_stars"],
        ),
        reverse=True,
    )

    eligible_count = len(eligible_items)
    top_items = deepcopy(eligible_items[:MAX_ISSUE_ITEMS])
    for index, item in enumerate(top_items, start=1):
        item["rank"] = index

    requested_featured = str(_first_non_empty(payload, "featured_repo_key") or "").strip().lower()
    featured_index = 0
    if requested_featured:
        for idx, item in enumerate(top_items):
            if item["repo_key"].lower() == requested_featured:
                featured_index = idx
                break

    top_items[featured_index]["role"] = "featured"
    featured_repo_key = top_items[featured_index]["repo_key"]

    runner_up_repo_keys: list[str] = []
    for idx, item in enumerate(top_items):
        if idx == featured_index:
            continue
        if len(runner_up_repo_keys) < 2:
            item["role"] = "runner_up"
            runner_up_repo_keys.append(item["repo_key"])
        else:
            item["role"] = "list"

    raw_title = _first_non_empty(payload, "title")
    title = (
        str(raw_title).strip()[:200]
        if raw_title is not None and str(raw_title).strip()
        else f"AI 开源趋势日报 · {issue_date}"
    )

    raw_subtitle = _first_non_empty(payload, "subtitle")
    subtitle = (
        str(raw_subtitle).strip()[:300]
        if raw_subtitle is not None and str(raw_subtitle).strip()
        else "聚焦总 Star > 1,000 的高增长 AI 开源项目，严格区分可核实日增与未核实指标"
    )

    raw_summary = _first_non_empty(payload, "summary")
    summary = (
        str(raw_summary).strip()
        if raw_summary is not None and str(raw_summary).strip()
        else f"本期共保留 {len(top_items)} 个总 Star > 1,000 的项目，重点推荐 {top_items[featured_index]['name']}。"
    )

    raw_methodology = _first_non_empty(payload, "methodology_note")
    methodology_note = (
        str(raw_methodology).strip()
        if raw_methodology is not None and str(raw_methodology).strip()
        else "入选基线：GitHub 总 Star > 1,000；可核实日增项目按日增降序排前，未核实项目标为「未核实」按总 Star 降序单列，最多保留 10 项。"
    )

    raw_source_mode = _first_non_empty(payload, "source_mode")
    source_mode = (
        str(raw_source_mode).strip()[:64]
        if raw_source_mode is not None and str(raw_source_mode).strip()
        else "imported_json"
    )

    verified_count = sum(1 for item in top_items if item["gain_verified"])
    unverified_count = len(top_items) - verified_count
    truncated_count = max(0, eligible_count - len(top_items))

    normalized_issue = {
        "issue_date": issue_date,
        "title": title,
        "subtitle": subtitle,
        "summary": summary,
        "methodology_note": methodology_note,
        "source_mode": source_mode,
        "featured_repo_key": featured_repo_key,
        "runner_up_repo_keys": runner_up_repo_keys,
        "items": top_items,
    }
    stats = {
        "total_raw_count": total_raw_count,
        "filtered_low_star_count": filtered_low_star_count,
        "kept_count": len(top_items),
        "verified_count": verified_count,
        "unverified_count": unverified_count,
        "truncated_count": truncated_count,
    }
    return normalized_issue, stats


parse_total_stars = _parse_total_stars
parse_daily_stars_gain = _parse_daily_stars_gain
normalize_import_category = _normalize_import_category


def is_local_open_generate_allowed(request: Request) -> bool:
    """Allow unauthenticated live generation only on local loopback when explicitly enabled."""

    if not settings.LEARN_RADAR_LOCAL_OPEN_GENERATE:
        return False
    client = getattr(request, "client", None)
    if client is None:
        return False
    host = (client.host or "").strip()
    return host in {"127.0.0.1", "::1"}


async def _upsert_issue_record(
    session: AsyncSession,
    normalized: dict[str, Any],
    *,
    actor_user_id: str | None = None,
) -> tuple[LearnDailyIssue, bool]:
    issue_date = normalized["issue_date"]
    now = utc_now()
    existing = (
        await session.execute(
            select(LearnDailyIssue).where(LearnDailyIssue.issue_date == issue_date)
        )
    ).scalars().first()

    existed = existing is not None
    if existing is not None:
        existing.title = normalized["title"]
        existing.subtitle = normalized["subtitle"]
        existing.summary = normalized["summary"]
        existing.methodology_note = normalized["methodology_note"]
        existing.source_mode = normalized["source_mode"]
        existing.featured_repo_key = normalized["featured_repo_key"]
        existing.runner_up_repo_keys_json = normalized["runner_up_repo_keys"]
        existing.items_json = normalized["items"]
        existing.updated_at = now
        flag_modified(existing, "runner_up_repo_keys_json")
        flag_modified(existing, "items_json")
        record = existing
    else:
        record = LearnDailyIssue(
            issue_date=issue_date,
            title=normalized["title"],
            subtitle=normalized["subtitle"],
            summary=normalized["summary"],
            methodology_note=normalized["methodology_note"],
            source_mode=normalized["source_mode"],
            featured_repo_key=normalized["featured_repo_key"],
            runner_up_repo_keys_json=normalized["runner_up_repo_keys"],
            items_json=normalized["items"],
            created_by_user_id=actor_user_id,
            created_at=now,
            updated_at=now,
        )
        session.add(record)

    await session.flush()
    await session.commit()
    await session.refresh(record)
    return record, existed


async def import_daily_issue(
    session: AsyncSession,
    *,
    raw_payload: Any,
    actor_user: dict[str, Any],
) -> dict[str, Any]:
    await _ensure_seeded_once(session)
    normalized, stats = normalize_issue_import_payload(raw_payload)
    issue_date = normalized["issue_date"]
    actor_user_id = extract_user_id(actor_user) or None
    record, existed = await _upsert_issue_record(
        session,
        normalized,
        actor_user_id=actor_user_id,
    )

    action_word = "更新" if existed else "导入"
    notice = (
        f"已{action_word} {issue_date} 日报：原始 {stats['total_raw_count']} 项，"
        f"过滤 {stats['filtered_low_star_count']} 项（≤1,000 Star），"
        f"保留 {stats['kept_count']} 项"
        f"（可核实日增 {stats['verified_count']} 项，未核实 {stats['unverified_count']} 项）"
    )
    if stats["truncated_count"] > 0:
        notice += f"，超出上限已截取前 {stats['kept_count']} 项"

    return {
        "issue": serialize_issue_detail(record),
        "normalized_notice": notice,
    }


async def get_live_issue_if_ready(
    session: AsyncSession,
    issue_date: str,
) -> dict[str, Any] | None:
    """Return existing live_daily issue detail if already generated for issue_date."""

    validated_date = validate_issue_date(issue_date)
    await _ensure_seeded_once(session)
    existing = (
        await session.execute(
            select(LearnDailyIssue).where(LearnDailyIssue.issue_date == validated_date)
        )
    ).scalars().first()
    if (
        existing is not None
        and existing.source_mode == "live_daily"
        and existing.items_json
    ):
        return serialize_issue_detail(existing)
    return None


async def upsert_generated_issue(
    session: AsyncSession,
    issue_payload: dict[str, Any],
    *,
    actor_user_id: str | None = None,
) -> dict[str, Any]:
    """Persist an AI-generated live daily issue payload into learn_daily_issues."""

    await _ensure_seeded_once(session)
    normalized, _ = normalize_issue_import_payload(
        {
            **issue_payload,
            "source_mode": issue_payload.get("source_mode") or "live_daily",
        }
    )
    record, _ = await _upsert_issue_record(
        session,
        normalized,
        actor_user_id=actor_user_id,
    )
    return serialize_issue_detail(record)


async def get_issue_item_by_rank(
    session: AsyncSession,
    issue_date: str,
    rank: int,
) -> dict[str, Any]:
    """Fetch and normalize a single issue item by date and 1-based rank."""

    validated_date = validate_issue_date(issue_date)
    if rank < 1:
        raise RadarValidationError("invalid_item_rank")
    await _ensure_seeded_once(session)

    existing = (
        await session.execute(
            select(LearnDailyIssue).where(LearnDailyIssue.issue_date == validated_date)
        )
    ).scalars().first()
    if existing is None:
        raise RadarNotFoundError("daily_issue_not_found")

    detail = serialize_issue_detail(existing)
    for item in detail["items"]:
        if int(item.get("rank") or 0) == rank:
            return item
    raise RadarNotFoundError("issue_item_not_found")


async def update_issue_item_cover_image(
    session: AsyncSession,
    issue_date: str,
    rank: int,
    cover_image_url: str,
) -> dict[str, Any]:
    """Persist a generated cover_image_url onto a specific rank item of an issue."""

    validated_date = validate_issue_date(issue_date)
    if rank < 1:
        raise RadarValidationError("invalid_item_rank")
    await _ensure_seeded_once(session)

    safe_url = _sanitize_cover_image_url(cover_image_url)
    if not safe_url:
        raise RadarValidationError("invalid_cover_image_url")

    existing = (
        await session.execute(
            select(LearnDailyIssue).where(LearnDailyIssue.issue_date == validated_date)
        )
    ).scalars().first()
    if existing is None:
        raise RadarNotFoundError("daily_issue_not_found")

    updated_items = deepcopy(list(existing.items_json or []))
    target_idx: int | None = None
    for idx, entry in enumerate(updated_items):
        if isinstance(entry, dict) and int(entry.get("rank") or 0) == rank:
            target_idx = idx
            break

    if target_idx is None:
        raise RadarNotFoundError("issue_item_not_found")

    updated_items[target_idx]["cover_image_url"] = safe_url
    existing.items_json = updated_items
    existing.updated_at = utc_now()
    flag_modified(existing, "items_json")

    await session.flush()
    await session.commit()
    await session.refresh(existing)

    updated_item = normalize_issue_item(updated_items[target_idx])
    return {
        "issue_date": validated_date,
        "rank": rank,
        "repo_key": updated_item["repo_key"],
        "cover_image_url": updated_item["cover_image_url"],
        "item": updated_item,
    }


async def delete_daily_issue(
    session: AsyncSession,
    *,
    issue_date: str,
) -> dict[str, Any]:
    validated_date = validate_issue_date(issue_date)
    await _ensure_seeded_once(session)

    existing = (
        await session.execute(
            select(LearnDailyIssue).where(LearnDailyIssue.issue_date == validated_date)
        )
    ).scalars().first()
    if existing is None:
        raise RadarNotFoundError("daily_issue_not_found")

    await session.delete(existing)
    await session.commit()
    return {
        "deleted": True,
        "issue_date": validated_date,
    }
