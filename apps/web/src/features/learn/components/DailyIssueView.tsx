import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  Check,
  Copy,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  fetchDailyIssueByDate,
  fetchLatestDailyIssue,
  isSafeHttpUrl,
  type DailyIssueDetail,
  type DailyIssueItem,
  type DailyIssueSummary,
  type ProjectShareItem,
} from '../lib/radarApi';
import { RadarProjectCard } from './RadarProjectCard';
import { ShareCardStudio } from './ShareCardStudio';

export interface DailyIssueViewProps {
  issueDate?: string;
  issues: DailyIssueSummary[];
  loadingIssues?: boolean;
  refreshKey?: number;
  canGenerateImage?: boolean;
  onNotify: (message: string) => void;
  onIssueLoaded?: (issue: DailyIssueDetail) => void;
}

function resolveGainDisplay(item: DailyIssueItem): { label: string; verified: boolean } {
  const verified = Boolean(item.gain_verified);
  const rawLabel = (item.gain_metric_label ?? '').trim();
  if (verified) {
    if (rawLabel) return { label: rawLabel, verified: true };
    if (typeof item.daily_stars_gain === 'number' && Number.isFinite(item.daily_stars_gain)) {
      return {
        label: `GitHub Trending 日榜 +${item.daily_stars_gain.toLocaleString('en-US')}`,
        verified: true,
      };
    }
  }
  return { label: '未核实', verified: false };
}

function formatSourceModeBadge(sourceMode: string): string {
  const normalized = (sourceMode || '').trim().toLowerCase();
  if (normalized === 'live_daily') return 'AI 实时采集';
  if (normalized === 'live_daily_auto') return '自动实时日报';
  if (normalized === 'seed' || normalized === 'curated_seed') return '官方精选期次';
  if (normalized === 'imported_json' || normalized === 'manual_import') return '管理员导入';
  if (normalized === 'github_trending') return 'Trending 同步';
  return sourceMode || '日报期次';
}

function resolveFeaturedAndRunners(issue: DailyIssueDetail): {
  featured: DailyIssueItem | null;
  runners: DailyIssueItem[];
} {
  const featured =
    issue.featured_item ??
    issue.items.find((item) => item.repo_key === issue.featured_repo_key) ??
    issue.items.find((item) => item.role === 'featured') ??
    issue.items[0] ??
    null;

  const runnerCandidates =
    issue.runner_up_items && issue.runner_up_items.length > 0
      ? issue.runner_up_items
      : issue.items.filter(
          (item) =>
            item.repo_key !== featured?.repo_key &&
            (issue.runner_up_repo_keys.includes(item.repo_key) || item.role === 'runner_up'),
        );

  const runners: DailyIssueItem[] = [];
  const seen = new Set<string>(featured ? [featured.repo_key] : []);
  for (const item of [...runnerCandidates, ...issue.items]) {
    if (seen.has(item.repo_key)) continue;
    seen.add(item.repo_key);
    runners.push(item);
    if (runners.length >= 2) break;
  }

  return { featured, runners };
}

function isSameDailyItem(a: DailyIssueItem, b: DailyIssueItem): boolean {
  if (a.repo_key && b.repo_key && a.repo_key === b.repo_key) {
    return true;
  }
  return a.rank > 0 && a.rank === b.rank;
}

function updateIssueItemImmutable(
  issue: DailyIssueDetail,
  updatedItem: DailyIssueItem,
): DailyIssueDetail {
  const nextItems = issue.items.map((entry) =>
    isSameDailyItem(entry, updatedItem) ? updatedItem : entry,
  );
  const nextFeatured =
    issue.featured_item && isSameDailyItem(issue.featured_item, updatedItem)
      ? updatedItem
      : issue.featured_item;
  const nextRunners = issue.runner_up_items.map((entry) =>
    isSameDailyItem(entry, updatedItem) ? updatedItem : entry,
  );

  return {
    ...issue,
    items: nextItems,
    featured_item: nextFeatured,
    runner_up_items: nextRunners,
  };
}

function dailyItemToShareCardItem(item: DailyIssueItem, issueDate: string): ProjectShareItem {
  const gain = resolveGainDisplay(item);
  const whatItIs = item.what_it_is?.trim() ?? '';
  const solves = item.solves?.trim() ?? '';
  const tryScenario = item.try_scenario?.trim() ?? '';

  const whyParts: string[] = [];
  if (whatItIs && whatItIs !== item.one_liner?.trim()) {
    whyParts.push(whatItIs);
  }
  if (solves && solves !== whatItIs) {
    whyParts.push(solves);
  }
  if (tryScenario) {
    whyParts.push(`值得尝试：${tryScenario}`);
  }

  return {
    id: `daily-${issueDate}-${item.repo_key}`,
    title: item.name,
    one_liner: item.one_liner,
    project_url: item.repo_url,
    category: item.category || 'AI 应用',
    tags: [item.language, gain.label, ...item.highlights].filter(Boolean).slice(0, 5),
    why_recommend: whyParts.join(' · ') || item.one_liner,
    repo_full_name: item.repo_key,
    author_name: `AI 开源日报 · ${issueDate}`,
    author_avatar_url: null,
    likes_count: item.total_stars,
    liked_by_me: false,
    can_delete: false,
    pinned: item.role === 'featured',
    created_at: issueDate,
  };
}

export function DailyIssueView({
  issueDate,
  issues,
  loadingIssues = false,
  refreshKey = 0,
  canGenerateImage = true,
  onNotify,
  onIssueLoaded,
}: DailyIssueViewProps) {
  const navigate = useNavigate();
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedLink, setCopiedLink] = useState(false);
  const [singleCardTarget, setSingleCardTarget] = useState<DailyIssueItem | null>(null);

  const singleDialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const singleDialogTitleId = useId();
  const issueSelectId = useId();

  const requestKey = `${issueDate ?? 'latest'}:${refreshKey}:${reloadTick}`;
  const [loadResult, setLoadResult] = useState<{
    key: string;
    issue: DailyIssueDetail | null;
    error: string | null;
    notFound: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = issueDate ? fetchDailyIssueByDate(issueDate) : fetchLatestDailyIssue();

    loader
      .then((detail) => {
        if (cancelled) return;
        setLoadResult({ key: requestKey, issue: detail, error: null, notFound: false });
        onIssueLoaded?.(detail);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : '加载开源日报失败';
        const notFound = /not\s*found|不存在|404/i.test(message);
        setLoadResult({ key: requestKey, issue: null, error: message, notFound });
      });

    return () => {
      cancelled = true;
    };
  }, [issueDate, requestKey, onIssueLoaded]);

  useEffect(() => {
    const dialog = singleDialogRef.current;
    if (!dialog) return;
    if (singleCardTarget) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [singleCardTarget]);

  const isLoading = loadResult === null || loadResult.key !== requestKey;
  const issue = loadResult?.key === requestKey ? loadResult.issue : null;
  const loadError = loadResult?.key === requestKey ? loadResult.error : null;
  const isNotFound = loadResult?.key === requestKey ? loadResult.notFound : false;

  const resolvedDate = issue?.issue_date || issueDate || '';
  const fixedUrl = useMemo(() => {
    if (!resolvedDate) {
      return typeof window !== 'undefined' ? `${window.location.origin}/learn/daily` : '/learn/daily';
    }
    const path = `/learn/daily/${encodeURIComponent(resolvedDate)}`;
    return typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
  }, [resolvedDate]);

  const handleCopyFixedUrl = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fixedUrl);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopiedLink(true);
      onNotify('已复制本期固定链接');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      onNotify(`请手动复制固定链接：${fixedUrl}`);
    }
  }, [fixedUrl, onNotify]);

  const handleItemUpdated = useCallback(
    (updatedItem: DailyIssueItem) => {
      if (!issue) return;
      const nextIssue = updateIssueItemImmutable(issue, updatedItem);
      setLoadResult((prev) => {
        if (!prev || prev.key !== requestKey || !prev.issue) return prev;
        return {
          ...prev,
          issue: updateIssueItemImmutable(prev.issue, updatedItem),
        };
      });
      onIssueLoaded?.(nextIssue);
    },
    [issue, onIssueLoaded, requestKey],
  );

  const categories = useMemo(() => {
    if (!issue?.items?.length) return [];
    const counts = new Map<string, number>();
    for (const item of issue.items) {
      const cat = item.category?.trim() || 'AI 应用';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [issue]);

  const activeCategory = useMemo(() => {
    if (selectedCategory === 'all') return 'all';
    return categories.some((c) => c.name === selectedCategory) ? selectedCategory : 'all';
  }, [selectedCategory, categories]);

  const filteredItems = useMemo(() => {
    if (!issue?.items?.length) return [];
    if (activeCategory === 'all') return issue.items;
    return issue.items.filter((item) => (item.category?.trim() || 'AI 应用') === activeCategory);
  }, [issue, activeCategory]);

  const { featured, runners } = useMemo(
    () => (issue ? resolveFeaturedAndRunners(issue) : { featured: null, runners: [] }),
    [issue],
  );

  const singleSharePreview = useMemo(
    () =>
      singleCardTarget && issue
        ? dailyItemToShareCardItem(singleCardTarget, issue.issue_date)
        : null,
    [singleCardTarget, issue],
  );

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = singleDialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-3 py-24 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#0071e3]" aria-hidden="true" />
        <p className="text-[13.5px]">正在加载 AI 开源日报数据…</p>
      </div>
    );
  }

  if (isNotFound || (!issue && loadError)) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[17px] font-bold text-slate-900">
            {isNotFound && issueDate
              ? `未找到期号 ${issueDate} 的开源日报`
              : '无法加载当前日报'}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
            {loadError || '该期次可能尚未发布或已被归档，你可以返回查看最新一期开源日报。'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {issueDate && (
              <button
                type="button"
                onClick={() => navigate('/learn/daily')}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0071e3] px-4 text-[13px] font-semibold text-white transition hover:bg-[#0077ed]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>查看最新一期</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setReloadTick((n) => n + 1)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>重新加载</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!issue) return null;

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-6 pb-10">
      {/* 期次控制与固定链接栏 */}
      <section
        aria-label="期次控制与固定链接"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs sm:px-5"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-[#0071e3]">
              <CalendarDays className="h-3 w-3" aria-hidden="true" />
              <span>期号 {issue.issue_date}</span>
            </span>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              {formatSourceModeBadge(issue.source_mode)}
            </span>
            <span className="text-[11.5px] text-slate-400 tabular-nums">
              共 {issue.items.length} 项精选
            </span>
          </div>

          <h1 className="text-[19px] font-bold tracking-tight text-slate-900 sm:text-[22px]">
            {issue.title}
          </h1>
          {issue.subtitle && (
            <p className="text-[13px] leading-relaxed text-slate-600">{issue.subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor={issueSelectId} className="sr-only">
              切换历史日报期次
            </label>
            <select
              id={issueSelectId}
              value={issue.issue_date}
              disabled={loadingIssues || issues.length === 0}
              onChange={(e) => {
                const targetDate = e.target.value;
                if (targetDate) {
                  navigate(`/learn/daily/${encodeURIComponent(targetDate)}`);
                }
              }}
              className="min-h-[38px] max-w-[230px] cursor-pointer truncate rounded-xl border border-slate-200 bg-slate-50 px-3 text-[12.5px] font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-[#0071e3] disabled:opacity-60"
            >
              {issues.length === 0 ? (
                <option value={issue.issue_date}>
                  {issue.issue_date} · {issue.title}
                </option>
              ) : (
                issues.map((item) => (
                  <option key={item.id} value={item.issue_date}>
                    {item.issue_date} · {item.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyFixedUrl()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
            )}
            <span>{copiedLink ? '已复制链接' : '复制本期固定链接'}</span>
          </button>
        </div>
      </section>

      {/* 上半区双栏：左 7（1 推荐 + 2 备选）/ 右 5（分享图工坊） */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <section aria-label="今日推荐与备选焦点" className="space-y-4 lg:col-span-7">
          {/* 今日推荐主卡 */}
          {featured ? (
            <RadarProjectCard
              item={featured}
              issueDate={issue.issue_date}
              variant="featured"
              canGenerateImage={canGenerateImage}
              onNotify={onNotify}
              onItemUpdated={handleItemUpdated}
              onOpenShareCard={setSingleCardTarget}
            />
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center text-[13px] text-slate-500">
              本期暂无今日推荐项目
            </div>
          )}

          {/* 2 个备选副卡 */}
          {runners.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[12.5px] font-bold tracking-wider text-slate-500 uppercase">
                  今日备选推荐（{runners.length} 项）
                </h2>
              </div>

              <div className="learn-radar-runner-grid">
                {runners.map((item, idx) => (
                  <RadarProjectCard
                    key={item.repo_key}
                    item={item}
                    issueDate={issue.issue_date}
                    variant="runner_up"
                    runnerUpIndex={idx + 1}
                    canGenerateImage={canGenerateImage}
                    className="learn-radar-runner-card"
                    onNotify={onNotify}
                    onItemUpdated={handleItemUpdated}
                    onOpenShareCard={setSingleCardTarget}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 右侧：精选分享图工坊 */}
        <div className="lg:sticky lg:top-4 lg:col-span-5">
          <ShareCardStudio
            mode="daily"
            issue={issue}
            shareUrl={fixedUrl}
            onNotify={onNotify}
          />
        </div>
      </div>

      {/* 下半区：完整日报榜单（最多 10 项） */}
      <section aria-label="完整日报榜单" className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-900 text-white">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[17px] font-bold tracking-tight text-slate-900">
                完整日报榜单（{issue.items.length} / 10 项）
              </h2>
              <p className="text-[12px] text-slate-500">
                按「可核实日榜净增优先，未核实按总 Star 单列」规则严选，含实战案例与 AI 导入提示词
              </p>
            </div>
          </div>
        </div>

        {/* 置顶榜单口径说明条 */}
        <div
          role="note"
          className="flex flex-wrap items-start gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-[12.5px] text-slate-600 shadow-2xs"
        >
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <span className="font-semibold text-slate-900">榜单数据口径说明：</span>
            <span>
              {issue.methodology_note ||
                '入选项目均满足总 Star > 1,000，每期最多保留 10 项；GitHub Trending 日榜净增与未核实日增条目严格分区标示、互不混排。'}
            </span>
          </div>
        </div>

        {/* 方向筛选胶囊 */}
        {categories.length > 1 && (
          <div
            role="group"
            aria-label="按技术方向筛选榜单"
            className="learn-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            <button
              type="button"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] transition ${
                activeCategory === 'all'
                  ? 'border-slate-900 bg-slate-900 font-semibold text-white'
                  : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              <span>全部</span>
              <span className="tabular-nums opacity-75">{issue.items.length}</span>
            </button>

            {categories.map((cat) => {
              const active = activeCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] transition ${
                    active
                      ? 'border-[#0071e3] bg-[#0071e3] font-semibold text-white'
                      : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="tabular-nums opacity-75">{cat.count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 榜单项目卡片列表 */}
        <ol className="space-y-4">
          {filteredItems.map((item) => (
            <li key={item.repo_key}>
              <RadarProjectCard
                item={item}
                issueDate={issue.issue_date}
                variant="list"
                canGenerateImage={canGenerateImage}
                onNotify={onNotify}
                onItemUpdated={handleItemUpdated}
                onOpenShareCard={setSingleCardTarget}
              />
            </li>
          ))}
        </ol>
      </section>

      {/* 单条项目分享图工坊弹窗 */}
      <dialog
        ref={singleDialogRef}
        aria-labelledby={singleDialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          setSingleCardTarget(null);
        }}
        onClose={() => {
          if (singleCardTarget) setSingleCardTarget(null);
        }}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isPointerOutsideDialog(e);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideRef.current && isPointerOutsideDialog(e)) {
            setSingleCardTarget(null);
          }
          pressedOutsideRef.current = false;
        }}
        className="learn-radar-dialog m-auto w-[min(760px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div className="min-w-0">
              <h1
                id={singleDialogTitleId}
                className="truncate text-[15px] font-bold tracking-tight text-slate-900"
              >
                单条项目卡片工坊 · {singleCardTarget?.name ?? ''}
              </h1>
              <p className="truncate text-[11.5px] text-slate-500">
                可切换画幅、下载高清图，或一键导入 SmartDiagram 信息图画布
              </p>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => setSingleCardTarget(null)}
              aria-label="关闭单条项目卡片工坊"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="learn-panel-scroll min-h-0 flex-1 bg-[#f5f5f7] p-4 sm:p-5">
            {singleSharePreview && (
              <ShareCardStudio
                key={singleSharePreview.id}
                mode="share"
                share={singleSharePreview}
                shareUrl={
                  isSafeHttpUrl(singleSharePreview.project_url)
                    ? singleSharePreview.project_url
                    : fixedUrl
                }
                onNotify={onNotify}
                compact
              />
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
