import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { readAuthSession } from '@/shared/lib/config/auth';
import {
  cancelWikiJob,
  consolidateWiki,
  fetchWikiGraph,
  fetchWikiIngestItems,
  fetchWikiJob,
  fetchWikiPage,
  fetchWikiUsage,
  ingestWikiAnalysis,
  ingestWikiPending,
} from '../lib/api';
import type {
  WikiChatMessage,
  WikiGraph,
  WikiIngestItem,
  WikiJobStatus,
  WikiPage,
  WikiSource,
  WikiUsage,
} from '../lib/types';
import { WikiGraphCanvas } from '../components/WikiGraphCanvas';
import { WikiCatalogView } from '../components/WikiCatalogView';
import { WikiJobPanel } from '../components/WikiJobPanel';
import { WikiAskPanel } from '../components/WikiAskPanel';
import { useVideoDialog } from '../components/VideoDialog';

type WikiViewMode = 'graph' | 'catalog';

const EMPTY_MESSAGES: WikiChatMessage[] = [];

function errMsg(err: unknown, fallback: string): string {
  return (err instanceof Error && err.message) || fallback;
}

function fmtTs(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

const TimeChip: React.FC<{ s: WikiSource; onOpen: (s: WikiSource) => void }> = ({ s, onOpen }) => (
  <button
    type="button"
    onClick={() => onOpen(s)}
    title="跳转到视频对应时间点"
    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0071e3]/8 px-1.5 py-0.5 font-mono text-[11px] text-[#0071e3] hover:bg-[#0071e3]/15"
  >
    ▶ {fmtTs(s.ts_seconds)}
  </button>
);

const Stat: React.FC<{ label: string; value: number; tone?: string }> = ({ label, value, tone }) => (
  <div className="flex items-baseline gap-1">
    <span className={`text-[15px] font-semibold tabular-nums ${tone || 'text-slate-900'}`}>{value}</span>
    <span className="text-[11px] text-slate-500">{label}</span>
  </div>
);

export const VideoWikiPage: React.FC = () => {
  const navigate = useNavigate();
  const { confirm, notify, dialogElement } = useVideoDialog();
  const loggedIn = Boolean(readAuthSession());

  const [viewMode, setViewMode] = useState<WikiViewMode>('graph');
  const [graph, setGraph] = useState<WikiGraph | null>(null);
  const [usage, setUsage] = useState<WikiUsage | null>(null);
  const [job, setJob] = useState<WikiJobStatus | null>(null);
  const [ingestItems, setIngestItems] = useState<WikiIngestItem[] | null>(null);
  const [showItems, setShowItems] = useState(false);

  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState<WikiPage | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(loggedIn);
  const [submitting, setSubmitting] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [chatBySlug, setChatBySlug] = useState<Record<string, WikiChatMessage[]>>({});

  // 记录上一次观察到的任务状态，仅在异步回调与事件中读写
  const jobTrackerRef = useRef<{ running: boolean; completed: number }>({
    running: false,
    completed: 0,
  });

  const applyJobState = useCallback((nextJob: WikiJobStatus | null) => {
    jobTrackerRef.current = {
      running: Boolean(nextJob?.running),
      completed: nextJob ? nextJob.done + nextJob.failed : 0,
    };
    setJob(nextJob);
  }, []);

  const refreshGraphAndUsage = useCallback(
    async (opts: { includeItems?: boolean; selectedSlug?: string | null } = {}) => {
      try {
        const [g, u] = await Promise.all([fetchWikiGraph(), fetchWikiUsage()]);
        setGraph(g);
        setUsage(u);
        if (opts.includeItems) {
          const res = await fetchWikiIngestItems();
          setIngestItems(res.items);
        }
        if (opts.selectedSlug) {
          const p = await fetchWikiPage(opts.selectedSlug);
          setPage(p);
        }
      } catch {
        // 轮询期间静默忽略刷新抖动
      }
    },
    [],
  );

  const loadInitial = useCallback(
    (isCancelled: () => boolean = () => false) =>
      Promise.all([fetchWikiGraph(), fetchWikiUsage()])
        .then(([g, u]) => {
          if (isCancelled()) return;
          setGraph(g);
          setUsage(u);
          applyJobState(u.job ?? null);
        })
        .catch((err) => notify(errMsg(err, '加载知识网络失败'), 'error'))
        .finally(() => {
          if (!isCancelled()) setLoading(false);
        }),
    [notify, applyJobState],
  );

  useEffect(() => {
    if (!loggedIn) return;
    let cancelled = false;
    void loadInitial(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loggedIn, loadInitial]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    fetchWikiPage(selected)
      .then((p) => {
        if (!cancelled) setPage(p);
      })
      .catch((err) => notify(errMsg(err, '加载词条失败'), 'error'));
    return () => {
      cancelled = true;
    };
  }, [selected, notify]);

  // 实时轮询后台编译/整理任务进度并同步图谱生长
  const jobRunning = Boolean(job?.running);
  useEffect(() => {
    if (!loggedIn || !jobRunning) return;
    const timer = setInterval(() => {
      void fetchWikiJob()
        .then((nextJob) => {
          const prev = jobTrackerRef.current;
          const nextCompleted = nextJob.done + nextJob.failed;
          const progressed = nextCompleted > prev.completed;
          const finished = prev.running && !nextJob.running;

          jobTrackerRef.current = {
            running: nextJob.running,
            completed: nextCompleted,
          };
          setJob(nextJob);

          if (progressed || finished) {
            void refreshGraphAndUsage({
              includeItems: showItems,
              selectedSlug: finished ? selected : null,
            });
          }
        })
        .catch(() => {
          // 忽略单次轮询网络抖动
        });
    }, 2500);

    return () => clearInterval(timer);
  }, [loggedIn, jobRunning, showItems, selected, refreshGraphAndUsage]);

  const shownPage = selected && page?.slug === selected ? page : null;

  const sourceById = useMemo(() => {
    const m = new Map<string, WikiSource>();
    shownPage?.sources.forEach((s) => m.set(s.id, s));
    return m;
  }, [shownPage]);

  // 按视频分组来源，组内按时间排序
  const sourcesByVideo = useMemo(() => {
    const groups = new Map<string, { title: string; items: WikiSource[] }>();
    shownPage?.sources.forEach((s) => {
      const g = groups.get(s.video_id) ?? { title: s.video_title || '未命名视频', items: [] };
      g.items.push(s);
      groups.set(s.video_id, g);
    });
    groups.forEach((g) => g.items.sort((a, b) => a.ts_seconds - b.ts_seconds));
    return [...groups.values()];
  }, [shownPage]);

  const stats = useMemo(() => {
    const nodes = graph?.nodes ?? [];
    return {
      concepts: nodes.length,
      shared: nodes.filter((n) => n.video_count >= 2).length,
      conflicts: nodes.reduce((sum, n) => sum + n.conflict_count, 0),
      top: [...nodes].sort((a, b) => b.video_count - a.video_count || b.version - a.version).slice(0, 8),
      conflicted: nodes.filter((n) => n.conflict_count > 0),
    };
  }, [graph]);

  const openByAnalysisAndTime = useCallback(
    (analysisId: string, tsSeconds: number) => {
      const t = tsSeconds > 0 ? `&t=${tsSeconds}` : '';
      navigate(`/video?analysis=${encodeURIComponent(analysisId)}${t}`);
    },
    [navigate],
  );

  const openSource = (s: WikiSource) => {
    openByAnalysisAndTime(s.analysis_id, s.ts_seconds);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    const hit = q && graph?.nodes.find((n) => n.title.toLowerCase().includes(q));
    if (hit) setSelected(hit.slug);
  };

  const handleToggleItems = () => {
    const nextShow = !showItems;
    setShowItems(nextShow);
    if (nextShow) {
      void fetchWikiIngestItems()
        .then((res) => setIngestItems(res.items))
        .catch((err) => notify(errMsg(err, '加载研报清单失败'), 'error'));
    }
  };

  const handleIngestPending = async (forceAll = false) => {
    if (forceAll) {
      const ok = await confirm({
        title: '全量重编确认',
        message: '将重新编译全部历史视频研报并重建概念关联，可能需要一定时间。确定继续吗？',
        confirmText: '开始重编',
        cancelText: '取消',
        danger: false,
      });
      if (!ok) return;
    }

    setSubmitting(true);
    try {
      const res = await ingestWikiPending(forceAll);
      applyJobState(res.job);
      if (res.queued > 0) {
        notify(`已启动后台并发编译，共 ${res.queued} 篇研报`, 'info');
      } else {
        notify('没有需要编译的研报', 'info');
      }
      if (showItems) {
        void fetchWikiIngestItems()
          .then((list) => setIngestItems(list.items))
          .catch(() => {});
      }
    } catch (err) {
      notify(errMsg(err, '触发编译失败'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConsolidate = async () => {
    setSubmitting(true);
    try {
      const res = await consolidateWiki();
      applyJobState(res.job);
      notify(res.started ? '百科总编已开始全局整理' : '当前已有整理任务在运行', 'info');
    } catch (err) {
      notify(errMsg(err, '触发全局整理失败'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelJob = async () => {
    try {
      const res = await cancelWikiJob();
      applyJobState(res.job);
      notify('已请求停止当前任务', 'info');
      void refreshGraphAndUsage({ includeItems: showItems });
    } catch (err) {
      notify(errMsg(err, '停止任务失败'), 'error');
    }
  };

  const handleRetryOne = async (analysisId: string) => {
    setRetryingId(analysisId);
    try {
      const res = await ingestWikiAnalysis(analysisId);
      notify(
        res.status === 'done' ? `编译完成，提取 ${res.concepts} 个概念` : '该研报无新概念可提取，已跳过',
        res.status === 'done' ? 'success' : 'info',
      );
      await refreshGraphAndUsage({ includeItems: true, selectedSlug: selected });
    } catch (err) {
      notify(errMsg(err, '单篇编译失败'), 'error');
      void fetchWikiIngestItems()
        .then((list) => setIngestItems(list.items))
        .catch(() => {});
    } finally {
      setRetryingId(null);
    }
  };

  const handleUpdateMessages = useCallback(
    (slug: string, updater: (prev: WikiChatMessage[]) => WikiChatMessage[]) => {
      setChatBySlug((prev) => {
        const current = prev[slug] ?? EMPTY_MESSAGES;
        return { ...prev, [slug]: updater(current) };
      });
    },
    [],
  );

  if (!loggedIn) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0071e3]/10 text-2xl">🕸️</div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">学习知识网络</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
          登录后，每一份视频研报都会被自动编译为概念词条，
          <br />
          跨视频的相同概念会自动汇聚，不同观点会被并列标注。
        </p>
      </div>
    );
  }

  const empty = !loading && graph && graph.nodes.length === 0;
  const isAdmin = Boolean(usage?.is_admin);
  const unlimited = Boolean(usage?.quota.unlimited || isAdmin);
  const canConsolidate = Boolean(graph && graph.nodes.length >= 2 && !jobRunning);
  const canForceAll = Boolean(isAdmin && (usage?.total_analyses ?? 0) > 0);
  const showPrimaryBtn = Boolean(jobRunning || (usage && usage.pending > 0));

  const primaryBtnLabel = jobRunning
    ? job?.stage === 'consolidating'
      ? '整理中…'
      : `编译中 ${job?.done ?? 0}/${job?.total ?? 0}`
    : submitting
      ? '提交中…'
      : `编译 ${usage?.pending ?? 0} 篇研报`;

  return (
    <div className="mx-auto flex h-[calc(100vh-112px)] min-h-[560px] w-full min-w-0 max-w-[1400px] flex-col px-4 py-4">
      {dialogElement}

      {/* 顶栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0">
            <h2 className="text-[19px] font-semibold tracking-tight text-slate-900">学习知识网络</h2>
            <p className="text-[12px] text-slate-500">每份研报在入库时被编译为概念词条，越学越成体系。</p>
          </div>
          <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-[12px]">
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`rounded-full px-3 py-1 font-medium transition ${
                viewMode === 'graph' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              🕸️ 知识图谱
            </button>
            <button
              type="button"
              onClick={() => setViewMode('catalog')}
              className={`rounded-full px-3 py-1 font-medium transition ${
                viewMode === 'catalog' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              📖 词条目录
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Stat label="概念" value={stats.concepts} />
          <Stat label="跨视频" value={stats.shared} tone="text-[#0071e3]" />
          <Stat label="矛盾" value={stats.conflicts} tone={stats.conflicts ? 'text-[#ff3b30]' : undefined} />
          {usage && (
            <span className="text-[11px] text-slate-400">
              {unlimited ? '管理员无限制' : `今日编译 ${usage.quota.used}/${usage.quota.limit}`}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleItems}
              className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                showItems
                  ? 'border-[#0071e3]/40 bg-[#0071e3]/8 text-[#0071e3]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              编译清单
            </button>

            {canConsolidate && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConsolidate()}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                全局整理
              </button>
            )}

            {canForceAll && (
              <button
                type="button"
                disabled={submitting || jobRunning}
                onClick={() => void handleIngestPending(true)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                全量重编
              </button>
            )}

            {showPrimaryBtn && (
              <button
                type="button"
                disabled={submitting || jobRunning}
                onClick={() => void handleIngestPending(false)}
                className="rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white shadow-sm transition hover:bg-[#0077ed] disabled:opacity-50"
              >
                {primaryBtnLabel}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 进度与编译清单 */}
      <WikiJobPanel
        job={job}
        items={ingestItems}
        showItems={showItems}
        onToggleItems={handleToggleItems}
        onCancel={() => void handleCancelJob()}
        onRetryOne={(id) => void handleRetryOne(id)}
        retryingId={retryingId}
      />

      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        {/* 主视图：图谱 / 目录 */}
        <div className="relative min-h-[360px] min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-[#fbfbfd]">
          {loading ? (
            <div className="flex h-full items-center justify-center text-[13px] text-slate-400">加载中…</div>
          ) : empty ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="text-3xl">🌱</div>
              <p className="mt-3 text-[13px] text-slate-500">还没有词条。分析新视频后会自动生成。</p>
              {usage && usage.pending > 0 && (
                <p className="mt-1 text-[12px] text-slate-400">已有 {usage.pending} 篇历史研报，可点击右上角按钮编译。</p>
              )}
            </div>
          ) : (
            graph &&
            (viewMode === 'graph' ? (
              <>
                <WikiGraphCanvas graph={graph} selectedSlug={selected} query={query} onSelect={setSelected} />
                <form
                  onSubmit={handleSearch}
                  className="absolute left-3 top-3 z-10 flex items-center rounded-full border border-slate-200 bg-white/90 px-3 py-1 shadow-sm backdrop-blur"
                >
                  <span className="text-[12px] text-slate-400">⌕</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="搜索概念，回车定位"
                    className="w-40 bg-transparent px-2 py-0.5 text-[12px] text-slate-700 outline-none placeholder:text-slate-400"
                  />
                </form>
                <div className="absolute bottom-3 left-3 z-10 flex items-center gap-3 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-[11px] text-slate-500 shadow-sm backdrop-blur">
                  <span className="flex items-center gap-1">
                    <i className="inline-block h-2.5 w-2.5 rounded-full border border-[#d2d2d7] bg-white" />
                    单视频
                  </span>
                  <span className="flex items-center gap-1">
                    <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#0071e3]" />
                    跨视频共享
                  </span>
                  <span className="flex items-center gap-1">
                    <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#ff3b30]" />
                    存在矛盾
                  </span>
                </div>
              </>
            ) : (
              <WikiCatalogView
                nodes={graph.nodes}
                selectedSlug={selected}
                query={query}
                onQueryChange={setQuery}
                onSelect={setSelected}
              />
            ))
          )}
        </div>

        {/* 右侧词条详情与 AI 提问面板 */}
        <aside className="flex min-h-[420px] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white lg:min-h-0 lg:w-[420px] lg:shrink-0">
          {!shownPage ? (
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
              <div>
                <h3 className="text-[13px] font-semibold text-slate-900">核心概念</h3>
                <p className="mt-0.5 text-[11px] text-slate-400">按出现的视频数排序，点击查看词条</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {stats.top.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelected(n.slug)}
                      className={`rounded-full px-2.5 py-1 text-[12px] transition-colors ${
                        n.video_count >= 2
                          ? 'bg-[#0071e3]/10 text-[#0071e3] hover:bg-[#0071e3]/15'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {n.title}
                      {n.video_count >= 2 && <span className="ml-1 opacity-70">×{n.video_count}</span>}
                    </button>
                  ))}
                  {stats.top.length === 0 && <span className="text-[12px] text-slate-400">暂无</span>}
                </div>
              </div>
              {stats.conflicted.length > 0 && (
                <div>
                  <h3 className="text-[13px] font-semibold text-[#ff3b30]">待辨析的矛盾</h3>
                  <div className="mt-2 space-y-1">
                    {stats.conflicted.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => setSelected(n.slug)}
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12px] text-slate-700 hover:bg-red-50"
                      >
                        <span>{n.title}</span>
                        <span className="text-[11px] text-[#ff3b30]">{n.conflict_count} 处</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
                <b className="text-slate-600">怎么读这张图</b>
                <br />
                每份研报以核心概念为中心向外辐射；同一概念在多个视频中出现时会变蓝并成为枢纽，把不同视频的知识连成一张网。
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              {/* 顶部标题 */}
              <div className="shrink-0 border-b border-slate-100 bg-white px-5 pb-3 pt-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[17px] font-semibold tracking-tight text-slate-900">{shownPage.title}</h3>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-full px-2 text-[16px] leading-6 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="关闭词条"
                  >
                    ×
                  </button>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                    {sourcesByVideo.length} 个视频
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                    {shownPage.sources.length} 条论点
                  </span>
                  {shownPage.conflicts.length > 0 && (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-[#ff3b30]">
                      {shownPage.conflicts.length} 处矛盾
                    </span>
                  )}
                </div>
              </div>

              {/* 中间滚动区 */}
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
                {shownPage.definition && (
                  <p className="rounded-xl bg-[#f5f5f7] px-3.5 py-3 text-[13px] leading-relaxed text-slate-700">
                    {shownPage.definition}
                  </p>
                )}

                {shownPage.conflicts.length > 0 && (
                  <section>
                    <h4 className="text-[12px] font-semibold text-[#ff3b30]">观点分歧 · 双方均保留</h4>
                    <div className="mt-2 space-y-2">
                      {shownPage.conflicts.map((c) => {
                        const a = c.source_a_id ? sourceById.get(c.source_a_id) : undefined;
                        const b = c.source_b_id ? sourceById.get(c.source_b_id) : undefined;
                        return (
                          <div key={c.id} className="overflow-hidden rounded-xl border border-red-100">
                            {c.reason && (
                              <div className="bg-red-50 px-3 py-1.5 text-[11px] text-[#c4271f]">{c.reason}</div>
                            )}
                            {[a, b].map(
                              (s, i) =>
                                s && (
                                  <div
                                    key={s.id}
                                    className={`flex gap-2 px-3 py-2 ${i === 1 ? 'border-t border-dashed border-red-100' : ''}`}
                                  >
                                    <span className="mt-0.5 h-4 w-4 shrink-0 rounded bg-slate-100 text-center text-[10px] font-bold leading-4 text-slate-500">
                                      {i === 0 ? 'A' : 'B'}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-[12.5px] leading-relaxed text-slate-700">{s.claim}</p>
                                      <div className="mt-1 flex items-center gap-1.5">
                                        <TimeChip s={s} onOpen={openSource} />
                                        <span className="truncate text-[11px] text-slate-400">{s.video_title}</span>
                                      </div>
                                    </div>
                                  </div>
                                ),
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section>
                  <h4 className="text-[12px] font-semibold text-slate-500">论点与证据</h4>
                  <div className="mt-2 space-y-3">
                    {sourcesByVideo.map((g) => (
                      <div key={g.title + g.items[0].id} className="rounded-xl border border-slate-100">
                        <div className="truncate border-b border-slate-100 px-3 py-1.5 text-[11px] font-medium text-slate-500">
                          📺 {g.title}
                        </div>
                        <ul className="divide-y divide-slate-50">
                          {g.items.map((s) => (
                            <li key={s.id} className="flex gap-2 px-3 py-2">
                              <TimeChip s={s} onOpen={openSource} />
                              <span className="text-[12.5px] leading-relaxed text-slate-700">{s.claim}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>

                {shownPage.related.length > 0 && (
                  <section>
                    <h4 className="text-[12px] font-semibold text-slate-500">关联概念</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {shownPage.related.map((r) => (
                        <button
                          key={r.slug}
                          type="button"
                          onClick={() => setSelected(r.slug)}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-[12px] text-slate-700 hover:bg-slate-200"
                        >
                          {r.title}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* 底部固定 AI 问答 */}
              <WikiAskPanel
                key={shownPage.slug}
                page={shownPage}
                messages={chatBySlug[shownPage.slug] ?? EMPTY_MESSAGES}
                onUpdateMessages={(updater) => handleUpdateMessages(shownPage.slug, updater)}
                onOpenCitation={openByAnalysisAndTime}
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
