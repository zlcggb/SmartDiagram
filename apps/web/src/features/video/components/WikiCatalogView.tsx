import { useMemo, useState } from 'react';
import { ArrowUpDown, Search, X } from 'lucide-react';
import type { WikiNode } from '../lib/types';

interface WikiCatalogViewProps {
  nodes: WikiNode[];
  selectedSlug: string | null;
  query: string;
  onQueryChange: (query: string) => void;
  onSelect: (slug: string) => void;
}

type FilterMode = 'all' | 'shared' | 'conflict';
type SortMode = 'videos' | 'updated';

function parseTimeMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function WikiCatalogView({
  nodes,
  selectedSlug,
  query,
  onQueryChange,
  onSelect,
}: WikiCatalogViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortBy, setSortBy] = useState<SortMode>('videos');

  const counts = useMemo(
    () => ({
      all: nodes.length,
      shared: nodes.filter((n) => n.video_count >= 2).length,
      conflict: nodes.filter((n) => n.conflict_count > 0).length,
    }),
    [nodes],
  );

  const visibleNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = nodes.filter((n) => {
      if (filter === 'shared' && n.video_count < 2) return false;
      if (filter === 'conflict' && n.conflict_count <= 0) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        (n.definition ? n.definition.toLowerCase().includes(q) : false)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'updated') {
        const diff = parseTimeMs(b.updated_at) - parseTimeMs(a.updated_at);
        if (diff !== 0) return diff;
      }
      return b.video_count - a.video_count || b.version - a.version || a.title.localeCompare(b.title);
    });
  }, [nodes, filter, sortBy, query]);

  const filterOptions: Array<{ id: FilterMode; label: string; count: number }> = [
    { id: 'all', label: '全部', count: counts.all },
    { id: 'shared', label: '跨视频枢纽', count: counts.shared },
    { id: 'conflict', label: '存在矛盾', count: counts.conflict },
  ];

  return (
    <div className="flex h-full flex-col bg-[#fbfbfd]">
      {/* 顶栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 focus-within:border-[#0071e3]/50">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="搜索词条或定义…"
              className="w-40 bg-transparent px-2 text-[12px] text-slate-700 outline-none placeholder:text-slate-400 sm:w-48"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="清空搜索"
                className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="inline-flex rounded-full bg-slate-100 p-0.5">
            {filterOptions.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {opt.label}
                  <span className="ml-1 text-[10.5px] opacity-60 tabular-nums">{opt.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white p-0.5 text-[11.5px]">
          <ArrowUpDown className="ml-2 h-3 w-3 text-slate-400" />
          <button
            type="button"
            onClick={() => setSortBy('videos')}
            className={`rounded-full px-2.5 py-1 font-medium transition ${
              sortBy === 'videos' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            按视频数
          </button>
          <button
            type="button"
            onClick={() => setSortBy('updated')}
            className={`rounded-full px-2.5 py-1 font-medium transition ${
              sortBy === 'updated' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            按最近更新
          </button>
        </div>
      </div>

      {/* 卡片网格 */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {visibleNodes.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
            <p className="text-[13px] text-slate-500">没有符合条件的词条</p>
            {(query || filter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange('');
                  setFilter('all');
                }}
                className="mt-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11.5px] font-medium text-slate-600 hover:bg-slate-50"
              >
                重置筛选
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleNodes.map((node) => {
              const isSelected = selectedSlug === node.slug;
              const shared = node.video_count >= 2;
              const hasConflict = node.conflict_count > 0;
              const dateLabel = formatShortDate(node.updated_at);
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onSelect(node.slug)}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-[#0071e3] bg-[#0071e3]/[0.04] ring-2 ring-[#0071e3]/20'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[14px] font-semibold leading-snug text-slate-900 group-hover:text-[#0071e3]">
                        {node.title}
                      </h4>
                      {hasConflict && (
                        <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[10.5px] font-medium text-[#ff3b30] tabular-nums">
                          {node.conflict_count} 处矛盾
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-2 line-clamp-2 text-[12px] leading-relaxed ${
                        node.definition?.trim() ? 'text-slate-600' : 'text-slate-400'
                      }`}
                    >
                      {node.definition?.trim() || '暂无一句话定义，点击查看详情'}
                    </p>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium tabular-nums ${
                          shared
                            ? 'bg-[#0071e3]/10 text-[#0071e3]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {node.video_count} 个视频
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-slate-500 tabular-nums">
                        v{node.version}
                      </span>
                    </div>
                    {dateLabel && <span className="text-[10.5px] text-slate-400 tabular-nums">{dateLabel}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
