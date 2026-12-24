import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Image as ImageIcon, Loader2, XCircle } from 'lucide-react';
import type { PopupGeneratedAsset, PopupGenerationJob } from '../model/types';

function formatElapsed(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

interface GenerationProgressBoardProps {
  isGenerating: boolean;
  progress: { done: number; total: number } | null;
  jobs: PopupGenerationJob[];
  assets: PopupGeneratedAsset[];
  startedAt: number | null;
  onSelectAsset?: (asset: PopupGeneratedAsset) => void;
}

const CHECKER_BG = {
  backgroundColor: '#1f1914',
  backgroundImage:
    'linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.06) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
} as const;

export function GenerationProgressBoard({
  isGenerating,
  progress,
  jobs,
  assets,
  startedAt,
  onSelectAsset,
}: GenerationProgressBoardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isGenerating || !startedAt) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isGenerating, startedAt]);

  const total = progress?.total ?? jobs.length;
  const done = progress?.done ?? jobs.filter((j) => j.status === 'done' || j.status === 'failed').length;
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const elapsedSec = startedAt ? Math.max(0, Math.floor((nowMs - startedAt) / 1000)) : 0;
  const etaSec =
    isGenerating && done > 0 && done < total && elapsedSec > 0
      ? Math.max(2, Math.round((elapsedSec / done) * (total - done)))
      : null;

  const runningCount = jobs.filter((j) => j.status === 'running').length;

  return (
    <div className="space-y-3">
      {/* 总进度卡 */}
      <div className="rounded-xl border border-[#efd08e]/22 bg-[#1c1510]/90 p-3">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 font-medium text-[#f7ebd3]">
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#efd08e]" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span>{isGenerating ? '正在绘制 3D 立体书' : '本次绘制已完成'}</span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#efd08e] tabular-nums">
            {pct}%
          </span>
        </div>

        <div className="mb-2 h-2 overflow-hidden rounded-full bg-[#f3e6cb]/12">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#b85a35] via-[#d4a353] to-[#f1d593] transition-all duration-500"
            style={{ width: `${Math.max(isGenerating ? 6 : 0, pct)}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#f3e6cb]/68 tabular-nums">
          <span>
            已完成 <b className="text-[#f7ebd3]">{done}</b> / {total} 组
            {isGenerating && runningCount > 0 ? ` · ${runningCount} 路并发绘制中` : ''}
          </span>
          <span className="inline-flex items-center gap-1 text-[#efd08e]/85">
            <Clock className="h-3 w-3" />
            <span>{formatElapsed(elapsedSec)}</span>
            {etaSec !== null && <span className="text-[#f3e6cb]/55">· 约剩 {etaSec}s</span>}
          </span>
        </div>
      </div>

      {/* 已生成图片实时画廊 */}
      {assets.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[#efd08e]/16 bg-black/24 p-2.5">
          <div className="flex items-center justify-between text-[10px] text-[#efd08e]/85">
            <span className="inline-flex items-center gap-1 font-medium">
              <ImageIcon className="h-3 w-3" />
              <span>已绘制素材 ({assets.length})</span>
            </span>
            <span className="text-[#f3e6cb]/45">点击跳转对应章</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {assets.map((asset) => {
              const isOpaque = asset.kind === 'page' || asset.kind === 'cover';
              return (
                <button
                  key={asset.url}
                  type="button"
                  onClick={() => onSelectAsset?.(asset)}
                  className="group overflow-hidden rounded-lg border border-[#efd08e]/20 bg-[#17120e] text-left transition hover:border-[#efd08e]/70"
                >
                  <div
                    className={`relative flex items-center justify-center overflow-hidden ${
                      asset.kind === 'cover' ? 'aspect-[4/3]' : 'aspect-[4/3]'
                    }`}
                    style={isOpaque ? undefined : CHECKER_BG}
                  >
                    <img
                      src={asset.url}
                      alt={asset.name}
                      className={`h-full w-full transition duration-300 group-hover:scale-105 ${
                        isOpaque ? 'object-cover' : 'object-contain p-1.5'
                      }`}
                    />
                  </div>
                  <div className="truncate border-t border-[#efd08e]/10 px-1.5 py-1 text-[10px] text-[#f3e6cb]/80">
                    {asset.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 并行任务队列状态清单 */}
      {jobs.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-[#efd08e]/15 bg-black/22 p-2.5">
          <div className="text-[10px] font-medium text-[#f3e6cb]/65">任务队列</div>
          <ul className="space-y-1">
            {jobs.map((job) => (
              <li
                key={job.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-[10px] transition ${
                  job.status === 'running'
                    ? 'border-[#d4a353]/55 bg-[#d4a353]/12 text-[#f7ebd3]'
                    : job.status === 'done'
                      ? 'border-emerald-400/20 bg-emerald-500/[0.06] text-[#f3e6cb]/82'
                      : job.status === 'failed'
                        ? 'border-red-400/25 bg-red-500/10 text-red-200'
                        : 'border-white/5 bg-white/[0.02] text-[#f3e6cb]/48'
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  {job.status === 'running' ? (
                    <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[#efd08e]" />
                  ) : job.status === 'done' ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                  ) : job.status === 'failed' ? (
                    <XCircle className="h-3 w-3 shrink-0 text-red-300" />
                  ) : (
                    <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#f3e6cb]/25" />
                  )}
                  <span className="truncate">{job.label}</span>
                </span>
                <span className="shrink-0 font-mono text-[9px] tabular-nums opacity-80">
                  {job.status === 'running'
                    ? '绘制中'
                    : job.status === 'done' && job.durationMs
                      ? `${(job.durationMs / 1000).toFixed(1)}s`
                      : job.status === 'failed'
                        ? '已跳过'
                        : '排队中'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
