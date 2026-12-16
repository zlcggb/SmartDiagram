import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Flame, Plus, Radar, Share2 } from "lucide-react";
import { API_BASE } from "@/shared/lib/config/apiBase";

export interface DesktopRadarDailyPick {
  id: string;
  repoName: string;
  dailyDeltaLabel: string | null;
  summaryZh: string;
  issueDate: string | null;
  safeRepoUrl: string | null;
}

export interface DesktopRadarShareItem {
  id: string;
  title: string;
  oneLiner: string;
  authorLabel: string;
  safeUrl: string | null;
}

export interface DesktopRadarSummary {
  issueDate: string | null;
  todayPick: DesktopRadarDailyPick | null;
  desktopShares: DesktopRadarShareItem[];
}

type WidgetState =
  | { status: "loading" }
  | { status: "ready"; summary: DesktopRadarSummary }
  | { status: "fallback" };

const REQUEST_TIMEOUT_MS = 5000;
const ISSUE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readText(record: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) return trimmed;
    }
  }
  return "";
}

function readFinitePositiveNumber(
  record: Record<string, unknown>,
  keys: readonly string[]
): number | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return null;
}

function hasControlChars(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function sanitizeHttpUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || hasControlChars(trimmed)) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname)) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatCompactStarDelta(value: number): string {
  if (value >= 1000) {
    const k = (value / 1000).toFixed(value >= 10_000 ? 0 : 1).replace(/\.0$/, "");
    return `今日 +${k}k`;
  }
  return `今日 +${Math.round(value)}`;
}

function formatIssueBadge(issueDate: string | null): string | null {
  if (!issueDate) return null;
  const match = issueDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return `${match[2]}-${match[3]}`;
  return null;
}

function buildDailyHref(issueDate: string | null): string {
  if (!issueDate || !ISSUE_DATE_PATTERN.test(issueDate)) {
    return "/learn/daily";
  }
  return `/learn/daily/${encodeURIComponent(issueDate)}`;
}

function normalizeTodayPick(
  rawPick: unknown,
  fallbackIssueDate: string | null
): DesktopRadarDailyPick | null {
  const record = asRecord(rawPick);
  if (!record) return null;

  const repoName = readText(record, [
    "repo_full_name",
    "full_name",
    "project_name",
    "repo_name",
    "name",
    "featured_name",
    "repo_key",
    "title"
  ]);
  if (!repoName) return null;

  const rawDeltaLabel = readText(record, [
    "gain_metric_label",
    "featured_gain_label",
    "daily_stars_label",
    "stars_delta_label",
    "growth_label",
    "delta_label",
    "metric_label",
    "badge"
  ]);
  const numericDelta = readFinitePositiveNumber(record, [
    "daily_stars_gain",
    "stars_today",
    "daily_stars",
    "stars_delta",
    "stars_24h"
  ]);
  const dailyDeltaLabel = rawDeltaLabel || (numericDelta ? formatCompactStarDelta(numericDelta) : null);

  const summaryZh =
    readText(record, [
      "summary_zh",
      "one_liner_zh",
      "one_liner",
      "featured_one_liner",
      "purpose_zh",
      "solves",
      "summary",
      "description_zh",
      "tagline",
      "description"
    ]) || "点击查看今日 AI 开源项目深度解析";

  const rawDate = readText(record, ["issue_date", "issueDate", "date"]);
  const issueDate = ISSUE_DATE_PATTERN.test(rawDate) ? rawDate : fallbackIssueDate;
  const id = readText(record, ["id", "repo_id", "slug"]) || repoName;

  return {
    id,
    repoName,
    dailyDeltaLabel,
    summaryZh,
    issueDate,
    safeRepoUrl: sanitizeHttpUrl(
      record.repo_url ?? record.html_url ?? record.url ?? record.github_url
    )
  };
}

function normalizeShareItem(rawItem: unknown, index: number): DesktopRadarShareItem | null {
  const record = asRecord(rawItem);
  if (!record) return null;

  const title = readText(record, ["title", "project_name", "name"]);
  const oneLiner = readText(record, [
    "one_liner",
    "summary",
    "intro",
    "description",
    "tagline"
  ]);
  if (!title && !oneLiner) return null;

  const nestedAuthor = asRecord(record.author);
  const authorLabel =
    readText(record, [
      "author_name",
      "sharer_name",
      "recommended_by",
      "contributor_name",
      "user_name"
    ]) ||
    (nestedAuthor ? readText(nestedAuthor, ["display_name", "name"]) : "") ||
    "团队成员";

  const id = readText(record, ["id", "share_id", "slug"]) || `share-${index}`;

  return {
    id,
    title: title || "团队推荐项目",
    oneLiner: oneLiner || "点击前往分享墙查看详情与模板",
    authorLabel,
    safeUrl: sanitizeHttpUrl(record.repo_url ?? record.project_url ?? record.url)
  };
}

function normalizeDesktopRadarSummary(rawPayload: unknown): DesktopRadarSummary | null {
  const root = asRecord(rawPayload);
  if (!root) return null;

  const nestedIssue = asRecord(root.latest_issue) ?? asRecord(root.daily);
  const rawIssueDate =
    readText(root, ["issue_date", "issueDate", "date"]) ||
    (nestedIssue ? readText(nestedIssue, ["issue_date", "issueDate", "date"]) : "");
  const issueDate = ISSUE_DATE_PATTERN.test(rawIssueDate) ? rawIssueDate : null;

  const pickList = Array.isArray(root.daily_items)
    ? root.daily_items
    : Array.isArray(root.daily_projects)
      ? root.daily_projects
      : null;

  const rawPick =
    root.today_pick ??
    root.todayPick ??
    root.daily_pick ??
    root.featured_item ??
    root.featured_project ??
    root.featured ??
    (pickList && pickList.length > 0 ? pickList[0] : null) ??
    (nestedIssue && readText(nestedIssue, ["featured_name", "featured_repo_key"]) ? nestedIssue : null);

  const todayPick = normalizeTodayPick(rawPick, issueDate);

  const rawShares =
    (Array.isArray(root.desktop_shares) && root.desktop_shares) ||
    (Array.isArray(root.desktopShares) && root.desktopShares) ||
    (Array.isArray(root.shares) && root.shares) ||
    (Array.isArray(root.team_shares) && root.team_shares) ||
    (Array.isArray(root.recent_shares) && root.recent_shares) ||
    [];

  const desktopShares = rawShares
    .map((item, index) => normalizeShareItem(item, index))
    .filter((item): item is DesktopRadarShareItem => item !== null)
    .slice(0, 2);

  return {
    issueDate: issueDate ?? todayPick?.issueDate ?? null,
    todayPick,
    desktopShares
  };
}

export function ProjectRadarWidget() {
  const [state, setState] = useState<WidgetState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    async function loadSummary() {
      try {
        const response = await fetch(`${API_BASE}/api/learn/radar/desktop-summary`, {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: controller.signal
        });
        if (!response.ok) {
          if (active) setState({ status: "fallback" });
          return;
        }
        const payload: unknown = await response.json();
        const summary = normalizeDesktopRadarSummary(payload);
        if (!active) return;
        if (summary) {
          setState({ status: "ready", summary });
        } else {
          setState({ status: "fallback" });
        }
      } catch {
        if (active) {
          setState({ status: "fallback" });
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    void loadSummary();

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const summary = state.status === "ready" ? state.summary : null;
  const issueDate = summary?.issueDate ?? summary?.todayPick?.issueDate ?? null;
  const issueBadge = formatIssueBadge(issueDate);
  const dailyHref = buildDailyHref(summary?.todayPick?.issueDate ?? issueDate);
  const hasAnyContent = Boolean(summary && (summary.todayPick || summary.desktopShares.length > 0));

  return (
    <article className="mac-desktop-widget mac-desktop-widget--radar" aria-label="项目精选小组件">
      <header className="mac-desktop-radar__header">
        <div className="mac-desktop-radar__title">
          <span className="mac-desktop-radar__badge-icon" aria-hidden="true">
            <Radar />
          </span>
          <strong>项目精选</strong>
          {issueBadge ? (
            <span className="mac-desktop-radar__issue" title={`日报期号 ${issueDate}`}>
              {issueBadge}
            </span>
          ) : null}
        </div>
        <div className="mac-desktop-radar__quick-actions">
          <Link
            to="/learn/shares?compose=1"
            className="mac-desktop-radar__pill mac-desktop-radar__pill--primary"
            aria-label="分享一个项目"
          >
            <Plus aria-hidden="true" />
            <span>分享</span>
          </Link>
          <Link
            to="/learn/daily"
            className="mac-desktop-radar__pill"
            aria-label="打开 AI 开源项目日报"
          >
            <span>日报</span>
          </Link>
        </div>
      </header>

      {state.status === "loading" ? (
        <div className="mac-desktop-radar__skeleton" aria-label="正在加载项目精选">
          <div className="mac-desktop-radar__skeleton-block" />
          <div className="mac-desktop-radar__skeleton-line" />
          <div className="mac-desktop-radar__skeleton-line is-short" />
        </div>
      ) : null}

      {state.status === "ready" && summary && hasAnyContent ? (
        <div className="mac-desktop-radar__body">
          {summary.todayPick ? (
            <section className="mac-desktop-radar__section" aria-label="今日推荐">
              <div className="mac-desktop-radar__section-label">
                <Flame aria-hidden="true" />
                <span>今日推荐</span>
              </div>
              <Link
                to={dailyHref}
                className="mac-desktop-radar__pick"
                aria-label={`查看今日推荐项目：${summary.todayPick.repoName}`}
              >
                <div className="mac-desktop-radar__pick-top">
                  <strong title={summary.todayPick.repoName}>{summary.todayPick.repoName}</strong>
                  {summary.todayPick.dailyDeltaLabel ? (
                    <span className="mac-desktop-radar__delta">
                      {summary.todayPick.dailyDeltaLabel}
                    </span>
                  ) : null}
                </div>
                <p>{summary.todayPick.summaryZh}</p>
              </Link>
            </section>
          ) : null}

          {summary.desktopShares.length > 0 ? (
            <section className="mac-desktop-radar__section" aria-label="桌面分享">
              <div className="mac-desktop-radar__section-label">
                <Share2 aria-hidden="true" />
                <span>桌面分享</span>
              </div>
              <div className="mac-desktop-radar__shares">
                {summary.desktopShares.map((item) => (
                  <Link
                    key={item.id}
                    to="/learn/shares"
                    className="mac-desktop-radar__share"
                    aria-label={`查看团队分享：${item.title}`}
                  >
                    <div className="mac-desktop-radar__share-top">
                      <strong title={item.title}>{item.title}</strong>
                      <span className="mac-desktop-radar__author" title={`推荐人：${item.authorLabel}`}>
                        {item.authorLabel}
                      </span>
                    </div>
                    <p>{item.oneLiner}</p>
                  </Link>
                ))}
              </div>
            </section>
          ) : (
            <Link to="/learn/shares?compose=1" className="mac-desktop-radar__empty-hint">
              <span>团队还没有置顶分享，抢先分享一个好项目</span>
              <ArrowUpRight aria-hidden="true" />
            </Link>
          )}
        </div>
      ) : null}

      {state.status === "fallback" || (state.status === "ready" && !hasAnyContent) ? (
        <div className="mac-desktop-radar__fallback">
          <p className="mac-desktop-radar__fallback-copy">
            每日精选 AI 开源项目洞察，与团队同步实用工具与同款模板。
          </p>
          <div className="mac-desktop-radar__fallback-links">
            <Link to="/learn/daily" className="mac-desktop-radar__fallback-card">
              <span>进入项目日报</span>
              <ArrowUpRight aria-hidden="true" />
            </Link>
            <Link to="/learn/shares?compose=1" className="mac-desktop-radar__fallback-card">
              <span>分享一个项目</span>
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </article>
  );
}
