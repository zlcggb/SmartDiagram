import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import type { LearningPathSummary, ProgressOverviewResponse } from '../lib/types';

export interface ProgressOverviewModalProps {
  open: boolean;
  overview: ProgressOverviewResponse | null;
  paths: LearningPathSummary[];
  activePathId: string | null;
  loading: boolean;
  onClose: () => void;
  onSelectPath: (pathId: string) => void;
  onJumpToNode: (pathId: string, nodeId: string) => void;
}

function calcCompletionPercent(rate: number, completed: number, total: number): number {
  if (total > 0) {
    return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
  }
  const normalized = rate > 1 ? rate : rate * 100;
  return Math.min(100, Math.max(0, Math.round(normalized)));
}

export function ProgressOverviewModal({
  open,
  overview,
  paths,
  activePathId,
  loading,
  onClose,
  onSelectPath,
  onJumpToNode,
}: ProgressOverviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const pathItems = overview?.paths?.length ? overview.paths : paths;
  const totalNodes =
    overview?.total_nodes ?? pathItems.reduce((acc, p) => acc + p.node_count, 0);
  const completedNodes =
    overview?.completed_nodes ?? pathItems.reduce((acc, p) => acc + p.completed_count, 0);
  const inProgressNodes =
    overview?.in_progress_nodes ?? pathItems.reduce((acc, p) => acc + p.in_progress_count, 0);
  const totalPercent = calcCompletionPercent(
    overview?.completion_rate ?? 0,
    completedNodes,
    totalNodes,
  );
  const avgQuizScore = overview?.average_quiz_score ?? null;
  const nextRecommended = overview?.next_recommended ?? [];

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="learn-overview-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointerOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isPointerOutsideDialog(e)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[min(760px,calc(100vw-24px))] max-h-[min(86dvh,780px)] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/35 backdrop:backdrop-blur-[2px] overscroll-contain"
    >
      <div className="flex max-h-[min(86dvh,780px)] flex-col">
        {/* 头部 */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <h1
                id="learn-overview-title"
                className="text-[16px] font-bold tracking-tight text-slate-900"
              >
                SmartDiagram 工程学习总览
              </h1>
              <p className="text-[12px] text-slate-500">
                追踪全路径掌握进度、随堂考核表现与下一步推荐任务
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭学习总览弹窗"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* 主体滚动区 */}
        <div className="learn-panel-scroll min-h-0 flex-1 space-y-6 px-6 py-5 overscroll-contain">
          {loading && !overview ? (
            <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#0071e3]" />
              <span>正在汇总学习进度…</span>
            </div>
          ) : (
            <>
              {/* 总览统计卡片 */}
              <section aria-label="全局学习统计" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/85 bg-[#f8fafc] p-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-slate-500">
                    <span>已掌握节点</span>
                    <CheckCircle2 className="h-4 w-4 text-[#10b981]" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-[24px] font-bold tracking-tight text-slate-900 tabular-nums">
                      {completedNodes}
                    </span>
                    <span className="text-[13px] text-slate-400 tabular-nums">/ {totalNodes}</span>
                  </div>
                  <div className="mt-1 text-[11.5px] text-slate-500">
                    进行中 {inProgressNodes} 个节点
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/85 bg-[#f8fafc] p-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-slate-500">
                    <span>总完成度</span>
                    <Layers className="h-4 w-4 text-[#0071e3]" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-[24px] font-bold tracking-tight text-[#0071e3] tabular-nums">
                      {totalPercent}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#0071e3] transition-all duration-300"
                      style={{ width: `${totalPercent}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/85 bg-[#f8fafc] p-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-slate-500">
                    <span>平均测验分</span>
                    <Award className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-[24px] font-bold tracking-tight text-slate-900 tabular-nums">
                      {avgQuizScore !== null ? Math.round(avgQuizScore) : '—'}
                    </span>
                    {avgQuizScore !== null && (
                      <span className="text-[12.5px] text-slate-500">分</span>
                    )}
                  </div>
                  <div className="mt-1 text-[11.5px] text-slate-500">
                    {avgQuizScore !== null ? '基于历史随堂测验最高分' : '完成任意随堂测验后显示'}
                  </div>
                </div>
              </section>

              {/* 3 条路径进度条 */}
              <section aria-label="学习路径进度" className="space-y-2.5">
                <h2 className="text-[13px] font-semibold text-slate-900">学习路径进度</h2>
                <div className="space-y-2.5">
                  {pathItems.map((path) => {
                    const percent = calcCompletionPercent(
                      path.completion_rate,
                      path.completed_count,
                      path.node_count,
                    );
                    const isCurrent = path.id === activePathId;
                    const barColor = path.accent_color || '#0071e3';

                    return (
                      <button
                        key={path.id}
                        type="button"
                        onClick={() => {
                          onSelectPath(path.id);
                          onClose();
                        }}
                        className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                          isCurrent
                            ? 'border-[#0071e3]/45 bg-[#f4f9ff]/70'
                            : 'border-slate-200/85 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: barColor }}
                            />
                            <span className="truncate text-[13.5px] font-semibold text-slate-900">
                              {path.title}
                            </span>
                            {isCurrent && (
                              <span className="shrink-0 rounded-full bg-[#0071e3]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0071e3]">
                                当前
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-[12px] font-semibold text-slate-700 tabular-nums">
                            <span>
                              {path.completed_count}/{path.node_count}
                            </span>
                            <span className="text-[#0071e3]">{percent}%</span>
                          </div>
                        </div>

                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${percent}%`, backgroundColor: barColor }}
                          />
                        </div>

                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="truncate">{path.subtitle}</span>
                          <span className="shrink-0 tabular-nums">预计 {path.estimated_hours}h</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 推荐下一步学习卡片列表 */}
              <section aria-label="推荐下一步学习" className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                  <Sparkles className="h-4 w-4 text-[#0071e3]" />
                  <span>推荐下一步学习</span>
                </div>

                {nextRecommended.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-[12.5px] text-slate-500">
                    太棒了！当前所有前置节点已全部完成或暂无待解锁节点。
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {nextRecommended.map((item) => (
                      <button
                        key={`${item.path_id}-${item.node_id}`}
                        type="button"
                        onClick={() => onJumpToNode(item.path_id, item.node_id)}
                        className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left transition hover:border-[#0071e3]/50 hover:bg-[#f4f9ff]/60 hover:shadow-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                            <span className="truncate">{item.path_title}</span>
                            <span>·</span>
                            <span className="shrink-0">{item.stage}</span>
                          </div>
                          <div className="mt-1 truncate text-[13.5px] font-semibold text-slate-900 group-hover:text-[#0071e3]">
                            {item.node_title}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                            <Clock className="h-3 w-3" />
                            <span>预计 {item.estimated_minutes} min</span>
                          </div>
                        </div>

                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition group-hover:bg-[#0071e3] group-hover:text-white">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
