import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Code2,
  ExternalLink,
  Loader2,
  Maximize2,
  X,
} from 'lucide-react';
import { parseSafeEChartsOption } from '../lib/tutorBlocks';

export interface InlineEChartsCardProps {
  rawJson: string;
  title?: string;
  onOpenInDiagram?: (code: string, title?: string) => void;
}

export function InlineEChartsCard({
  rawJson,
  title,
  onOpenInDiagram,
}: InlineEChartsCardProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const modalStageRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  const dialogTitleId = useId();
  const [showSource, setShowSource] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [chartReady, setChartReady] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const parsed = useMemo(() => parseSafeEChartsOption(rawJson), [rawJson]);
  const displayTitle = title?.trim() || (parsed.ok ? parsed.title : undefined) || '数据对比图表';
  const formattedJson = useMemo(() => {
    if (parsed.ok) {
      return JSON.stringify(parsed.option, null, 2);
    }
    return rawJson.trim();
  }, [parsed, rawJson]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || !parsed.ok || showSource) {
      return;
    }

    let disposed = false;
    let instance: { setOption: (opt: Record<string, unknown>, opts?: Record<string, unknown>) => void; resize: () => void; dispose: () => void } | null = null;
    let observer: ResizeObserver | null = null;
    let rafId = 0;

    setChartReady(false);
    setRuntimeError(null);

    void (async () => {
      try {
        const echartsMod = await import('echarts');
        if (disposed || !stageRef.current) return;

        instance = echartsMod.init(stageRef.current, undefined, { renderer: 'canvas' });
        instance.setOption(parsed.option, { notMerge: true });
        setChartReady(true);

        observer = new ResizeObserver(() => {
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(() => {
            if (!disposed) {
              instance?.resize();
            }
          });
        });
        observer.observe(stageRef.current);
      } catch (err: unknown) {
        if (disposed) return;
        setRuntimeError(err instanceof Error ? err.message : 'ECharts 渲染异常');
      }
    })();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
      instance?.dispose();
    };
  }, [parsed, showSource]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!zoomOpen) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    const modalEl = modalStageRef.current;
    if (!modalEl || !parsed.ok) return;

    let disposed = false;
    let modalInstance: { setOption: (opt: Record<string, unknown>, opts?: Record<string, unknown>) => void; resize: () => void; dispose: () => void } | null = null;
    let observer: ResizeObserver | null = null;
    let rafId = 0;

    void (async () => {
      try {
        const echartsMod = await import('echarts');
        if (disposed || !modalStageRef.current) return;
        modalInstance = echartsMod.init(modalStageRef.current, undefined, { renderer: 'canvas' });
        modalInstance.setOption(parsed.option, { notMerge: true });
        observer = new ResizeObserver(() => {
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(() => {
            if (!disposed) modalInstance?.resize();
          });
        });
        observer.observe(modalStageRef.current);
      } catch {
        // 大图弹窗失败时静默降级
      }
    })();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
      modalInstance?.dispose();
    };
  }, [zoomOpen, parsed]);

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>): boolean => {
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

  const hasError = !parsed.ok || Boolean(runtimeError);

  return (
    <section
      aria-label={displayTitle}
      className="my-2.5 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <BarChart3 className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
          <h3 className="truncate text-[12.5px] font-semibold text-slate-800">{displayTitle}</h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setShowSource((prev) => !prev)}
            aria-pressed={showSource}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Code2 className="h-3 w-3" />
            <span>{showSource ? '看图' : '源码'}</span>
          </button>

          <button
            type="button"
            disabled={!parsed.ok || hasError}
            onClick={() => setZoomOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-[#0071e3] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Maximize2 className="h-3 w-3" />
            <span>大图</span>
          </button>

          {onOpenInDiagram && parsed.ok && (
            <button
              type="button"
              onClick={() => onOpenInDiagram(formattedJson, displayTitle)}
              title="在 SmartDiagram 智能画布中继续编辑与导出"
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#0071e3]/25 bg-[#0071e3]/8 px-2 py-1 text-[11px] font-medium text-[#0071e3] transition hover:bg-[#0071e3]/15"
            >
              <ExternalLink className="h-3 w-3" />
              <span>去画布编辑</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative bg-white p-3">
        {!hasError && !showSource && (
          <div className="relative">
            {!chartReady && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-white/90 text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-[#0071e3]" />
                <span className="text-[12px]">正在渲染数据图表…</span>
              </div>
            )}
            <div ref={stageRef} className="h-[260px] w-full" />
          </div>
        )}

        {(showSource || hasError) && (
          <div className="space-y-2">
            {hasError && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/75 px-3 py-2 text-[12px] text-amber-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  图表安全校验或渲染降级（{!parsed.ok ? parsed.error : runtimeError}），已展示清洗后配置源码：
                </span>
              </div>
            )}
            <pre className="max-h-64 overflow-auto rounded-lg border border-slate-800/80 bg-[#0d1117] p-3 font-mono text-[11.5px] leading-relaxed text-slate-200">
              <code>{formattedJson}</code>
            </pre>
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          setZoomOpen(false);
        }}
        onClose={() => {
          if (zoomOpen) setZoomOpen(false);
        }}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isPointerOutsideDialog(e);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideRef.current && isPointerOutsideDialog(e)) {
            setZoomOpen(false);
          }
          pressedOutsideRef.current = false;
        }}
        className="learn-mermaid-dialog m-auto w-[min(920px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#0071e3]/10 text-[#0071e3]">
                <BarChart3 className="h-4 w-4" />
              </span>
              <h1
                id={dialogTitleId}
                className="truncate text-[15px] font-bold tracking-tight text-slate-900"
              >
                {displayTitle}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {onOpenInDiagram && parsed.ok && (
                <button
                  type="button"
                  onClick={() => {
                    setZoomOpen(false);
                    onOpenInDiagram(formattedJson, displayTitle);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0071e3] px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#0077ed]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>送入智能画布编辑</span>
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => setZoomOpen(false)}
                aria-label="关闭大图预览"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="learn-panel-scroll min-h-0 flex-1 bg-[#fafbfd] p-5">
            <div ref={modalStageRef} className="h-[460px] w-full" />
          </div>
        </div>
      </dialog>
    </section>
  );
}
