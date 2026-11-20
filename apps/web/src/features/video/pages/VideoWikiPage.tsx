import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { readAuthSession } from '@/shared/lib/config/auth';
import { fetchWikiGraph, fetchWikiPage, fetchWikiUsage, ingestWikiPending } from '../lib/api';
import type { WikiGraph, WikiPage, WikiSource, WikiUsage } from '../lib/types';
import { WikiGraphCanvas } from '../components/WikiGraphCanvas';
import { useVideoDialog } from '../components/VideoDialog';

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
  const { notify, dialogElement } = useVideoDialog();
  const loggedIn = Boolean(readAuthSession());

  const [graph, setGraph] = useState<WikiGraph | null>(null);
  const [usage, setUsage] = useState<WikiUsage | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState<WikiPage | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(loggedIn);
  const [ingesting, setIngesting] = useState(false);

  const load = useCallback(
    (isCancelled: () => boolean = () => false) =>
      Promise.all([fetchWikiGraph(), fetchWikiUsage()])
        .then(([g, u]) => {
          if (isCancelled()) return;
          setGraph(g);
          setUsage(u);
        })
        .catch((err) => notify(errMsg(err, '加载知识网络失败'), 'error'))
        .finally(() => {
          if (!isCancelled()) setLoading(false);
        }),
    [notify],
  );

  useEffect(() => {
    if (!loggedIn) return;
    let cancelled = false;
    void load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loggedIn, load]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    fetchWikiPage(selected)
      .then((p) => !cancelled && setPage(p))
      .catch((err) => notify(errMsg(err, '加载词条失败'), 'error'));
    return () => {
      cancelled = true;
    };
  }, [selected, notify]);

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

  const openSource = (s: WikiSource) => {
    const t = s.ts_seconds > 0 ? `&t=${s.ts_seconds}` : '';
    navigate(`/video?analysis=${encodeURIComponent(s.analysis_id)}${t}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    const hit = q && graph?.nodes.find((n) => n.title.toLowerCase().includes(q));
    if (hit) setSelected(hit.slug);
  };

  const handleIngestPending = async () => {
    setIngesting(true);
    try {
      const { queued } = await ingestWikiPending();
      notify(queued ? `已开始后台编译 ${queued} 篇研报，稍后自动刷新` : '没有待编译的研报', 'info');
      if (queued) setTimeout(() => void load(), Math.min(60, 12 * queued) * 1000);
    } catch (err) {
      notify(errMsg(err, '触发失败'), 'error');
    } finally {
      setIngesting(false);
    }
  };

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

  return (
    <div className="mx-auto flex h-[calc(100vh-112px)] min-h-[560px] w-full min-w-0 max-w-[1400px] flex-col px-4 py-4">
      {dialogElement}

      {/* 顶栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[19px] font-semibold tracking-tight text-slate-900">学习知识网络</h2>
          <p className="text-[12px] text-slate-500">每份研报在入库时被编译为概念词条，越学越成体系。</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Stat label="概念" value={stats.concepts} />
          <Stat label="跨视频" value={stats.shared} tone="text-[#0071e3]" />
          <Stat label="矛盾" value={stats.conflicts} tone={stats.conflicts ? 'text-[#ff3b30]' : undefined} />
          {usage && (
            <span className="text-[11px] text-slate-400">
              今日编译 {usage.quota.used}/{usage.quota.limit}
            </span>
          )}
          {usage && usage.pending > 0 && (
            <button
              type="button"
              disabled={ingesting}
              onClick={() => void handleIngestPending()}
              className="rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white shadow-sm hover:bg-[#0077ed] disabled:opacity-50"
            >
              {ingesting ? '提交中…' : `编译 ${usage.pending} 篇研报`}
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        {/* 图谱 */}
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
            graph && (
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
            )
          )}
        </div>

        {/* 侧栏 */}
        <aside className="w-full min-w-0 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white lg:w-[400px] lg:shrink-0">
          {!shownPage ? (
            <div className="space-y-5 p-5">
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
            <div>
              <div className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 px-5 pb-3 pt-4 backdrop-blur">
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

              <div className="space-y-5 px-5 py-4">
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
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
