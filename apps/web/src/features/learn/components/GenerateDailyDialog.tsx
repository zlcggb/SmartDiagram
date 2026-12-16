import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  FileCode2,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  Rocket,
  Sparkles,
  StopCircle,
  X,
} from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import {
  AuthRequiredError,
  streamGenerateDailyIssue,
  type DailyIssueDetail,
  type GenerateDailyIssuePayload,
  type RadarGenerateStreamEvent,
} from '../lib/radarApi';

export interface GenerateDailyDialogProps {
  open: boolean;
  defaultDate?: string;
  imageModelName?: string;
  onClose: () => void;
  onGenerated: (issue: DailyIssueDetail, notice?: string) => void;
}

const TOPIC_OPTIONS = [
  'Agent',
  'RAG',
  'MCP',
  'AI 应用',
  '开发工具',
  '模型与推理',
] as const;

const IMAGE_STRATEGY_OPTIONS = [
  { value: 3, label: 'Top 3 精选自动生图（推荐，约 35s）' },
  { value: 0, label: '仅生成文字研报（约 15s）' },
  { value: 5, label: 'Top 5 精选生图' },
  { value: 10, label: '全部 10 项全量生图' },
] as const;

type PipelineStageId =
  | 'collecting'
  | 'reading_repos'
  | 'ai_analyzing'
  | 'generating_images'
  | 'saving';

const PIPELINE_STAGES: ReadonlyArray<{ id: PipelineStageId; label: string }> = [
  { id: 'collecting', label: '抓取 GitHub Trending' },
  { id: 'reading_repos', label: '读取真实 README' },
  { id: 'ai_analyzing', label: 'AI 深度拆解案例与提示词' },
  { id: 'generating_images', label: 'AI 绘制概念配图' },
  { id: 'saving', label: '落库发布' },
] as const;

const STAGE_ORDER: Record<PipelineStageId | 'done', number> = {
  collecting: 0,
  reading_repos: 1,
  ai_analyzing: 2,
  generating_images: 3,
  saving: 4,
  done: 5,
};

function getLocalTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeStageKey(rawStage?: string): PipelineStageId | 'done' {
  const normalized = (rawStage || '').trim().toLowerCase();
  if (normalized === 'done' || normalized === 'completed') return 'done';
  if (normalized === 'saving' || normalized === 'persisting') return 'saving';
  if (normalized === 'generating_images' || normalized === 'images') return 'generating_images';
  if (normalized === 'ai_analyzing' || normalized === 'analyzing' || normalized === 'curating') {
    return 'ai_analyzing';
  }
  if (normalized === 'reading_repos' || normalized === 'reading_readme' || normalized === 'readme') {
    return 'reading_repos';
  }
  return 'collecting';
}

function resolveStreamPercent(
  evt: RadarGenerateStreamEvent,
  stageKey: PipelineStageId | 'done',
): number {
  const raw = evt as RadarGenerateStreamEvent & { progress?: unknown };
  if (typeof evt.percent === 'number' && Number.isFinite(evt.percent)) {
    return Math.max(0, Math.min(100, Math.round(evt.percent)));
  }
  if (typeof raw.progress === 'number' && Number.isFinite(raw.progress)) {
    return Math.max(0, Math.min(100, Math.round(raw.progress)));
  }
  const fallback: Record<PipelineStageId | 'done', number> = {
    collecting: 15,
    reading_repos: 35,
    ai_analyzing: 62,
    generating_images: 82,
    saving: 95,
    done: 100,
  };
  return fallback[stageKey];
}

function isAbortException(err: unknown): boolean {
  return err instanceof DOMException
    ? err.name === 'AbortError'
    : err instanceof Error && err.name === 'AbortError';
}

function isPointerOutsideElement(
  e: React.PointerEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement | null,
): boolean {
  if (!dialog) return false;
  const rect = dialog.getBoundingClientRect();
  return (
    e.clientX < rect.left ||
    e.clientX > rect.right ||
    e.clientY < rect.top ||
    e.clientY > rect.bottom
  );
}

interface GeneratedResultState {
  issue: DailyIssueDetail;
  reused: boolean;
  message: string;
  stats?: Record<string, number>;
}

export function GenerateDailyDialog({
  open,
  defaultDate,
  imageModelName,
  onClose,
  onGenerated,
}: GenerateDailyDialogProps) {
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const initialDate = useMemo(
    () => (defaultDate && /^\d{4}-\d{2}-\d{2}$/.test(defaultDate) ? defaultDate : getLocalTodayDateString()),
    [defaultDate],
  );

  const [issueDate, setIssueDate] = useState(initialDate);
  const [selectedTopics, setSelectedTopics] = useState<string[]>(() => [...TOPIC_OPTIONS]);
  const [imageCount, setImageCount] = useState<number>(3);
  const [force, setForce] = useState(false);

  const [running, setRunning] = useState(false);
  const [percent, setPercent] = useState(0);
  const [currentStage, setCurrentStage] = useState<PipelineStageId | 'done'>('collecting');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedResult, setCompletedResult] = useState<GeneratedResultState | null>(null);

  const titleId = useId();
  const dateInputId = useId();
  const topicsLabelId = useId();
  const strategySelectId = useId();
  const forceCheckboxId = useId();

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

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, []);

  const allTopicsSelected = selectedTopics.length === TOPIC_OPTIONS.length;

  const toggleTopic = (topic: string) => {
    if (running) return;
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic],
    );
  };

  const handleSelectAllTopics = () => {
    if (running) return;
    setSelectedTopics((prev) =>
      prev.length === TOPIC_OPTIONS.length ? [] : [...TOPIC_OPTIONS],
    );
  };

  const handleAbortStream = () => {
    if (!running) return;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  };

  const handleRequestClose = useCallback(() => {
    if (running) return;
    if (completedResult) {
      onGenerated(completedResult.issue, completedResult.message);
      setCompletedResult(null);
      return;
    }
    setErrorMessage(null);
    onClose();
  }, [completedResult, onClose, onGenerated, running]);

  const startGenerate = async () => {
    if (running) return;
    const trimmedDate = issueDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      setErrorMessage('请选择有效的目标日期（YYYY-MM-DD）');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setRunning(true);
    setErrorMessage(null);
    setCompletedResult(null);
    setPercent(6);
    setCurrentStage('collecting');
    setStatusMessage('正在建立实时生成连接，准备抓取 GitHub Trending…');

    const focusTopics =
      selectedTopics.length > 0 && selectedTopics.length < TOPIC_OPTIONS.length
        ? selectedTopics
        : undefined;

    const payload: GenerateDailyIssuePayload = {
      issue_date: trimmedDate,
      force,
      generate_images_count: imageCount,
      focus_topics: focusTopics,
    };

    let donePayload: GeneratedResultState | null = null;
    let streamReportedError: string | null = null;

    try {
      const returnedIssue = await streamGenerateDailyIssue(payload, {
        signal: controller.signal,
        onStage: (evt) => {
          const nextStage = normalizeStageKey(evt.stage);
          const nextPct = resolveStreamPercent(evt, nextStage);
          setCurrentStage(nextStage);
          setPercent((prev) => Math.max(prev, nextPct));
          if (evt.message?.trim()) {
            setStatusMessage(evt.message.trim());
          }
        },
        onDone: (evt) => {
          const rawEvt = evt as RadarGenerateStreamEvent & { reused?: boolean };
          setCurrentStage('done');
          setPercent(100);
          const finalMsg =
            evt.message?.trim() ||
            (rawEvt.reused
              ? `已复用 ${trimmedDate} 当日高质量开源日报`
              : `已成功生成 ${trimmedDate} AI 开源日报`);
          setStatusMessage(finalMsg);
          if (evt.issue) {
            donePayload = {
              issue: evt.issue,
              reused: Boolean(rawEvt.reused),
              message: finalMsg,
              stats: evt.stats,
            };
          }
        },
        onError: (msg) => {
          streamReportedError = msg;
          setErrorMessage(msg);
        },
      });

      const resolvedResult: GeneratedResultState | null =
        donePayload ??
        (returnedIssue
          ? {
              issue: returnedIssue,
              reused: false,
              message: `已成功生成 ${returnedIssue.issue_date} AI 开源日报`,
            }
          : null);

      if (resolvedResult) {
        setCompletedResult(resolvedResult);
      } else if (!streamReportedError) {
        setErrorMessage('流式生成结束但未返回完整日报数据，请检查后重试');
      }
    } catch (err) {
      if (isAbortException(err) || controller.signal.aborted) {
        setStatusMessage('已手动取消本次实时生成，表单参数已为你保留');
        setErrorMessage(null);
      } else if (err instanceof AuthRequiredError) {
        setErrorMessage('需要登录管理员账号或已授权身份后才能执行实时生成，参数已保留。');
        openLogin(err.message);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : '实时生成 AI 开源日报失败，请稍后重试',
        );
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setRunning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void startGenerate();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !running && !completedResult) {
      e.preventDefault();
      void startGenerate();
    }
  };

  const generatedImagesCount = useMemo(() => {
    if (!completedResult) return 0;
    const statsCount = completedResult.stats?.images ?? completedResult.stats?.generated_images;
    if (typeof statsCount === 'number' && Number.isFinite(statsCount)) {
      return statsCount;
    }
    return completedResult.issue.items.filter((item) => Boolean(item.cover_image_url)).length;
  }, [completedResult]);

  const candidateCount = useMemo(() => {
    if (!completedResult?.stats) return null;
    const raw =
      completedResult.stats.candidates ??
      completedResult.stats.collected ??
      completedResult.stats.shortlist;
    return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
  }, [completedResult]);

  const activeStageIndex = STAGE_ORDER[currentStage];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: running ? 'none' : 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        if (!running) {
          handleRequestClose();
        }
      }}
      onClose={() => {
        if (open && !running) {
          handleRequestClose();
        }
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointerOutsideElement(e, dialogRef.current);
      }}
      onPointerUp={(e) => {
        if (!running && pressedOutsideRef.current && isPointerOutsideElement(e, dialogRef.current)) {
          handleRequestClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="learn-radar-dialog m-auto w-[min(680px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90dvh] flex-col">
        {/* 头部 */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1
                id={titleId}
                className="truncate text-[16px] font-bold tracking-tight text-slate-900"
              >
                实时采集并生成 AI 开源日报
              </h1>
              <p className="truncate text-[12px] text-slate-500">
                实时拉取 GitHub Trending 与 README，自动拆解实战案例、导入提示词与概念配图
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={running}
            onClick={handleRequestClose}
            aria-label="关闭实时生成日报弹窗"
            title={running ? '生成进行中，请点击底部「取消生成」中断任务' : '关闭'}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* 主体区域 */}
        <div className="learn-panel-scroll min-h-0 flex-1 space-y-4 px-6 py-5">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 生成成功战果卡片 */}
          {completedResult ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/55 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[15.5px] font-bold text-slate-900">
                        {completedResult.issue.title}
                      </h2>
                      {completedResult.reused && (
                        <span className="rounded-full border border-emerald-300 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                          复用当日已有实时期次
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12.5px] text-slate-600">{completedResult.message}</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-emerald-200/70 bg-white px-3 py-2.5">
                    <div className="text-[11px] font-medium text-slate-500">目标期号</div>
                    <div className="mt-0.5 font-mono text-[14px] font-bold text-slate-900 tabular-nums">
                      {completedResult.issue.issue_date}
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-200/70 bg-white px-3 py-2.5">
                    <div className="text-[11px] font-medium text-slate-500">入选精选项目</div>
                    <div className="mt-0.5 font-mono text-[14px] font-bold text-slate-900 tabular-nums">
                      {completedResult.issue.items.length} 项
                      {candidateCount !== null && (
                        <span className="ml-1 text-[11px] font-normal text-slate-500">
                          / 候选 {candidateCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="col-span-2 rounded-xl border border-emerald-200/70 bg-white px-3 py-2.5 sm:col-span-1">
                    <div className="text-[11px] font-medium text-slate-500">已生成概念配图</div>
                    <div className="mt-0.5 font-mono text-[14px] font-bold text-[#0071e3] tabular-nums">
                      {generatedImagesCount} 张
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setCompletedResult(null);
                    setPercent(0);
                    setStatusMessage('');
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>再生成其他期次</span>
                </button>

                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    const target = completedResult;
                    setCompletedResult(null);
                    onGenerated(target.issue, target.message);
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0071e3] px-5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0077ed]"
                >
                  <Rocket className="h-4 w-4" aria-hidden="true" />
                  <span>立即查看本期日报</span>
                </button>
              </div>
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              {/* 期号日期与强制重抓 */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="learn-radar-field space-y-1.5">
                  <label
                    htmlFor={dateInputId}
                    className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-800"
                  >
                    <CalendarDays className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
                    <span>目标期号日期</span>
                  </label>
                  <input
                    id={dateInputId}
                    type="date"
                    required
                    disabled={running}
                    value={issueDate}
                    onChange={(e) => {
                      setIssueDate(e.target.value);
                      setErrorMessage(null);
                    }}
                    onKeyDown={handleInputKeyDown}
                    className="min-h-[40px] w-full rounded-xl border border-slate-300/90 bg-[#f8fafc] px-3 font-mono text-[13px] text-slate-900 outline-none transition focus:border-[#0071e3] focus:bg-white focus:ring-2 focus:ring-[#0071e3]/15 disabled:opacity-60"
                  />
                </div>

                {/* 生图策略 */}
                <div className="learn-radar-field space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={strategySelectId}
                      className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-800"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
                      <span>概念配图生成策略</span>
                    </label>
                    {imageModelName && (
                      <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                        {imageModelName}
                      </span>
                    )}
                  </div>
                  <select
                    id={strategySelectId}
                    disabled={running}
                    value={String(imageCount)}
                    onChange={(e) => setImageCount(Number.parseInt(e.target.value, 10) || 0)}
                    onKeyDown={handleInputKeyDown}
                    className="min-h-[40px] w-full cursor-pointer rounded-xl border border-slate-300/90 bg-[#f8fafc] px-3 text-[12.5px] font-medium text-slate-800 outline-none transition focus:border-[#0071e3] focus:bg-white focus:ring-2 focus:ring-[#0071e3]/15 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {IMAGE_STRATEGY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={String(opt.value)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 聚焦主题方向 */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    id={topicsLabelId}
                    className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-800"
                  >
                    <Layers className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
                    <span>聚焦技术方向</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">
                      {selectedTopics.length === 0 || allTopicsSelected
                        ? '当前：全方向均衡覆盖'
                        : `已定向聚焦 ${selectedTopics.length} 个方向`}
                    </span>
                    <button
                      type="button"
                      disabled={running}
                      onClick={handleSelectAllTopics}
                      className="cursor-pointer text-[11.5px] font-semibold text-[#0071e3] hover:underline disabled:opacity-50"
                    >
                      {allTopicsSelected ? '清空重选' : '全选覆盖'}
                    </button>
                  </div>
                </div>

                <div
                  role="group"
                  aria-labelledby={topicsLabelId}
                  className="flex flex-wrap items-center gap-2"
                >
                  {TOPIC_OPTIONS.map((topic) => {
                    const active = selectedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        disabled={running}
                        aria-pressed={active}
                        onClick={() => toggleTopic(topic)}
                        className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                          active
                            ? 'border-[#0071e3] bg-[#0071e3]/10 font-semibold text-[#0071e3]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                        }`}
                      >
                        {active && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                        <span>{topic}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 强制重新抓取复选框 */}
              <div className="rounded-2xl border border-slate-200/85 bg-[#f8fafc] px-3.5 py-2.5">
                <div className="flex items-start gap-2.5">
                  <input
                    id={forceCheckboxId}
                    type="checkbox"
                    disabled={running}
                    checked={force}
                    onChange={(e) => setForce(e.target.checked)}
                    onKeyDown={handleInputKeyDown}
                    className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 text-[#0071e3] focus:ring-[#0071e3]"
                  />
                  <label
                    htmlFor={forceCheckboxId}
                    className="cursor-pointer select-none text-[12.5px] leading-snug text-slate-700"
                  >
                    <span className="font-semibold text-slate-900">
                      强制重新抓取覆盖当日已有期次
                    </span>
                    <span className="block text-[11.5px] text-slate-500">
                      默认若当日已存在实时采集日报则直接秒级复用；勾选后将重新请求 GitHub Trending 并覆盖生成
                    </span>
                  </label>
                </div>
              </div>

              {/* 实时进度与阶段徽章 */}
              {(running || statusMessage) && (
                <section
                  aria-live="polite"
                  aria-label="实时生成进度"
                  className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {running ? (
                        <Loader2
                          className="h-4 w-4 shrink-0 animate-spin text-[#0071e3]"
                          aria-hidden="true"
                        />
                      ) : (
                        <FileCode2
                          className="h-4 w-4 shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate text-[12.5px] font-semibold text-slate-800">
                        {statusMessage || '准备就绪'}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[12px] font-bold text-[#0071e3] tabular-nums">
                      {percent}%
                    </span>
                  </div>

                  {/* 进度条 */}
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    aria-label="日报实时生成进度"
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                  >
                    <div
                      className="learn-radar-progress-fill h-full rounded-full bg-[#0071e3]"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  {/* 5 阶段流式状态徽章 */}
                  <ol className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {PIPELINE_STAGES.map((stage, idx) => {
                      const isDone = activeStageIndex > idx || currentStage === 'done';
                      const isCurrent = running && activeStageIndex === idx;
                      return (
                        <li
                          key={stage.id}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            isDone
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : isCurrent
                                ? 'border-[#0071e3]/35 bg-[#0071e3]/10 font-semibold text-[#0071e3]'
                                : 'border-slate-200 bg-slate-50 text-slate-400'
                          }`}
                        >
                          {isDone ? (
                            <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                          ) : isCurrent ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" aria-hidden="true" />
                          )}
                          <span>{stage.label}</span>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

              {/* 底部操作条 */}
              <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                {running ? (
                  <button
                    type="button"
                    onClick={handleAbortStream}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-[13px] font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    <StopCircle className="h-4 w-4" aria-hidden="true" />
                    <span>取消生成</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleRequestClose}
                      className="inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      关闭
                    </button>

                    <button
                      type="submit"
                      autoFocus
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0071e3] px-5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0077ed]"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>开始实时检索并生成</span>
                    </button>
                  </>
                )}
              </footer>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}
