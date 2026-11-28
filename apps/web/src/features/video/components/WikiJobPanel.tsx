import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronUp,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type { WikiIngestItem, WikiJobStatus } from '../lib/types';

interface WikiJobPanelProps {
  job: WikiJobStatus | null;
  items: WikiIngestItem[] | null;
  showItems: boolean;
  onToggleItems: () => void;
  onCancel: () => void;
  onRetryOne: (analysisId: string) => void;
  retryingId: string | null;
}

const STATUS_BADGE: Record<WikiIngestItem['status'], { label: string; className: string }> = {
  done: { label: '已完成', className: 'bg-emerald-50 text-emerald-700 border-emerald-200/70' },
  running: { label: '编译中', className: 'bg-[#0071e3]/10 text-[#0071e3] border-[#0071e3]/20' },
  pending: { label: '待编译', className: 'bg-slate-100 text-slate-600 border-slate-200/80' },
  error: { label: '失败', className: 'bg-rose-50 text-rose-600 border-rose-200/80' },
};

function actionLabel(status: WikiIngestItem['status'], isRetrying: boolean): string {
  if (isRetrying || status === 'running') return '编译中…';
  if (status === 'error') return '重试';
  if (status === 'pending') return '编译';
  return '重编';
}

export function WikiJobPanel({
  job,
  items,
  showItems,
  onToggleItems,
  onCancel,
  onRetryOne,
  retryingId,
}: WikiJobPanelProps) {
  const [dismissedKey, setDismissedKey] = useState('');

  const bannerKey = useMemo(() => {
    if (!job) return '';
    const c = job.consolidation;
    return [
      job.stage,
      job.total,
      job.done,
      job.failed,
      job.message,
      c ? `${c.merged}-${c.linked}-${c.conflicts}` : '',
    ].join('|');
  }, [job]);

  const counts = useMemo(() => {
    const summary = { done: 0, running: 0, pending: 0, error: 0 };
    if (!items) return summary;
    for (const item of items) {
      summary[item.status] += 1;
    }
    return summary;
  }, [items]);

  const showBanner = Boolean(job && job.stage !== 'idle' && (job.running || dismissedKey !== bannerKey));

  if (!showBanner && !showItems) return null;

  const pct = job ? Math.min(100, Math.round(((job.done + job.failed) / Math.max(job.total, 1)) * 100)) : 0;

  return (
    <div className="mt-2.5 space-y-2.5">
      {showBanner && job && (
        <>
          {job.stage === 'extracting' && (
            <div className="rounded-2xl border border-[#0071e3]/20 bg-[#0071e3]/[0.04] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0071e3]" />
                  <span className="text-[12.5px] font-semibold text-slate-900 tabular-nums">
                    并发编译中 {job.done}/{job.total}
                  </span>
                  {job.failed > 0 && (
                    <span className="text-[12px] font-medium text-[#ff3b30] tabular-nums">
                      · {job.failed} 失败
                    </span>
                  )}
                  <span className="rounded-full bg-[#0071e3]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#0071e3] tabular-nums">
                    ×{job.concurrency}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">{pct}%</span>
                  <button
                    type="button"
                    onClick={onCancel}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                    停止
                  </button>
                </div>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className="h-full rounded-full bg-[#0071e3] transition-all duration-300"
                  style={{ width: `${Math.max(pct, 4)}%` }}
                />
              </div>

              {job.running_titles.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {job.running_titles.slice(0, 4).map((title, idx) => (
                    <span
                      key={`${title}-${idx}`}
                      title={title}
                      className="inline-flex max-w-[220px] items-center gap-1 truncate rounded-full border border-[#0071e3]/15 bg-white px-2.5 py-0.5 text-[11px] text-slate-600"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#0071e3]" />
                      <span className="truncate">{title}</span>
                    </span>
                  ))}
                  {job.running_titles.length > 4 && (
                    <span className="text-[11px] text-slate-400">+{job.running_titles.length - 4} 篇</span>
                  )}
                </div>
              )}
            </div>
          )}

          {job.stage === 'consolidating' && (
            <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-indigo-600" />
                  <span className="text-[12.5px] font-medium text-indigo-950">
                    百科总编正在全局归并同义词条、织网与检测矛盾…
                  </span>
                </div>
                {job.running && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-50"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                    停止
                  </button>
                )}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
                <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#0071e3] via-indigo-500 to-violet-500" />
              </div>
            </div>
          )}

          {job.stage === 'done' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-2.5 text-[12px] text-emerald-900">
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="font-medium">
                  {job.total > 0 ? `编译完成 ${job.done}/${job.total}` : '全局整理完成'}
                </span>
                {job.failed > 0 && (
                  <span className="font-medium text-rose-600 tabular-nums">· {job.failed} 篇失败</span>
                )}
                {job.consolidation && (
                  <span className="text-emerald-700 tabular-nums">
                    · 合并词条 {job.consolidation.merged} · 新增跨视频连线 {job.consolidation.linked} · 检出矛盾{' '}
                    {job.consolidation.conflicts}
                  </span>
                )}
                {job.message && !job.consolidation && (
                  <span className="text-emerald-700">· {job.message}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDismissedKey(bannerKey)}
                aria-label="关闭提示"
                className="rounded-full p-1 text-emerald-600/80 transition hover:bg-emerald-100 hover:text-emerald-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {(job.stage === 'cancelled' || job.stage === 'error') && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-[12px] ${
                job.stage === 'error'
                  ? 'border-rose-200 bg-rose-50/90 text-rose-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <AlertCircle
                  className={`h-4 w-4 shrink-0 ${job.stage === 'error' ? 'text-rose-600' : 'text-slate-400'}`}
                />
                <span>
                  {job.message || (job.stage === 'error' ? '编译任务执行失败' : '编译任务已停止')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDismissedKey(bannerKey)}
                aria-label="关闭提示"
                className="rounded-full p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </>
      )}

      {showItems && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[12.5px] font-semibold text-slate-900">研报编译清单</span>
              {items && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                    已完成 {counts.done}
                  </span>
                  {counts.running > 0 && (
                    <span className="rounded-full bg-[#0071e3]/10 px-2 py-0.5 text-[#0071e3]">
                      编译中 {counts.running}
                    </span>
                  )}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                    待编译 {counts.pending}
                  </span>
                  {counts.error > 0 && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-600">
                      失败 {counts.error}
                    </span>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleItems}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              收起
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
          </div>

          {items === null ? (
            <div className="flex items-center justify-center gap-2 py-6 text-[12px] text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              加载研报清单…
            </div>
          ) : items.length === 0 ? (
            <div className="py-6 text-center text-[12px] text-slate-400">暂无视频研报记录</div>
          ) : (
            <ul className="max-h-[240px] divide-y divide-slate-100 overflow-y-auto">
              {items.map((item) => {
                const badge = STATUS_BADGE[item.status];
                const isRetrying = retryingId === item.analysis_id;
                const busy = isRetrying || item.status === 'running';
                return (
                  <li
                    key={item.analysis_id}
                    className="flex items-center justify-between gap-3 px-4 py-2 transition hover:bg-slate-50/70"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[12.5px] font-medium text-slate-800">
                          {item.title || '未命名研报'}
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      {item.status === 'error' && item.error && (
                        <p title={item.error} className="mt-0.5 truncate text-[11px] text-rose-600">
                          {item.error}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {item.concepts_count > 0 ? `${item.concepts_count} 个概念` : '—'}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRetryOne(item.analysis_id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          item.status === 'error'
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {busy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3 w-3" />
                        )}
                        {actionLabel(item.status, isRetrying)}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
