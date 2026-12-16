import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  RefreshCw,
  Rocket,
  Sparkles,
  Star,
  Terminal,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import { compileRadarItemCaseToInfographicDsl } from '../lib/infographicCompiler';
import { openInfographicInDiagram } from '../lib/openInDiagram';
import {
  AuthRequiredError,
  generateDailyItemImage,
  isSafeHttpUrl,
  type DailyIssueItem,
} from '../lib/radarApi';
import { hasAsciiControlChar } from '../lib/radarTypes';

export interface RadarProjectCardProps {
  item: DailyIssueItem;
  issueDate: string;
  variant: 'featured' | 'runner_up' | 'list';
  canGenerateImage?: boolean;
  runnerUpIndex?: number;
  className?: string;
  onNotify: (message: string) => void;
  onItemUpdated: (updatedItem: DailyIssueItem) => void;
  onOpenShareCard: (item: DailyIssueItem) => void;
}

type WorkbenchTab = 'cases' | 'prompt';

const RADAR_ASSET_PATH_RE = /^\/api\/learn\/radar\/assets\/[A-Za-z0-9._~!$&'()*+,;=:@%/-]+$/;

function resolveSafeCoverImageUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || hasAsciiControlChar(trimmed)) return null;
  if (isSafeHttpUrl(trimmed)) {
    return trimmed;
  }
  if (
    trimmed.startsWith('/api/learn/radar/assets/') &&
    RADAR_ASSET_PATH_RE.test(trimmed) &&
    !trimmed.includes('..') &&
    !trimmed.includes('//')
  ) {
    return trimmed;
  }
  return null;
}

function formatStarsCompact(stars: number): string {
  const safe = Number.isFinite(stars) ? Math.max(0, stars) : 0;
  if (safe >= 1000) {
    const k = safe / 1000;
    return k >= 100 ? `${Math.round(k)}k` : `${k.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(safe));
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

function buildFallbackCaseOutputPrompt(item: DailyIssueItem): string {
  const safeUrl = isSafeHttpUrl(item.repo_url) ? item.repo_url : `https://github.com/${item.repo_key}`;
  const firstCase = item.use_cases?.[0];
  return [
    `请基于开源项目 ${item.name}（${safeUrl}）为我生成一份可落地的业务方案与系统架构拆解：`,
    `1. 核心定位：${item.what_it_is || item.one_liner}`,
    `2. 解决痛点：${item.solves || item.one_liner}`,
    firstCase
      ? `3. 参考实战案例「${firstCase.title}」：场景=${firstCase.scenario}；接入=${firstCase.workflow}；预期产出=${firstCase.outcome}`
      : `3. 试玩验证方向：${item.try_scenario || '围绕官方 QuickStart 示例完成端到端跑通'}`,
    '请输出：适配我当前业务的落地方案、关键模块调用链、风险排查清单与首日 POC 验证步骤。',
  ].join('\n');
}

function buildFallbackAiImportPrompt(item: DailyIssueItem): string {
  const safeUrl = isSafeHttpUrl(item.repo_url) ? item.repo_url : `https://github.com/${item.repo_key}`;
  return [
    `我准备将开源项目 ${item.name}（${item.repo_key}）引入当前工程：`,
    `- 仓库地址：${safeUrl}`,
    `- 项目定位：${item.what_it_is || item.one_liner}`,
    `- 解决的问题：${item.solves || item.one_liner}`,
    '',
    '请你按以下顺序帮我评估并接入当前代码库：',
    '1. 结合当前项目的技术栈与目录结构，给出最小侵入式的集成切入点与依赖选型建议；',
    '2. 说明需要的环境变量、鉴权配置与边界风险（含降级回退策略）；',
    '3. 生成可直接运行的最小 PoC 适配代码及验证命令。',
  ].join('\n');
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (!text.trim() || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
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

export function RadarProjectCard({
  item,
  issueDate,
  variant,
  canGenerateImage = true,
  runnerUpIndex,
  className = '',
  onNotify,
  onItemUpdated,
  onOpenShareCard,
}: RadarProjectCardProps) {
  const navigate = useNavigate();

  const [expanded, setExpanded] = useState(() => variant === 'featured');
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('cases');
  const [generatingImg, setGeneratingImg] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [copiedCasePrompt, setCopiedCasePrompt] = useState(false);
  const [copiedAiPrompt, setCopiedAiPrompt] = useState(false);

  const casesTabRef = useRef<HTMLButtonElement | null>(null);
  const promptTabRef = useRef<HTMLButtonElement | null>(null);
  const previewDialogRef = useRef<HTMLDialogElement | null>(null);
  const previewPressedOutsideRef = useRef(false);

  const casesTabId = useId();
  const promptTabId = useId();
  const casesPanelId = useId();
  const promptPanelId = useId();
  const previewTitleId = useId();

  useEffect(() => {
    const dialog = previewDialogRef.current;
    if (!dialog) return;
    if (previewOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [previewOpen]);

  const safeCoverUrl = useMemo(
    () => resolveSafeCoverImageUrl(item.cover_image_url),
    [item.cover_image_url],
  );
  const hasVisibleCover = Boolean(safeCoverUrl && failedImageUrl !== safeCoverUrl);
  const safeRepoUrl = isSafeHttpUrl(item.repo_url) ? item.repo_url.trim() : null;
  const gain = useMemo(() => resolveGainDisplay(item), [item]);

  const useCases = useMemo(
    () => (Array.isArray(item.use_cases) ? item.use_cases.filter(Boolean) : []),
    [item.use_cases],
  );
  const caseCount = useCases.length;

  const casePromptText = useMemo(
    () => (item.case_output_prompt || '').trim() || buildFallbackCaseOutputPrompt(item),
    [item],
  );
  const aiImportPromptText = useMemo(
    () => (item.ai_import_prompt || '').trim() || buildFallbackAiImportPrompt(item),
    [item],
  );
  const aiImportLineCount = useMemo(
    () => aiImportPromptText.split('\n').length,
    [aiImportPromptText],
  );

  const whatItIsText = (item.what_it_is || '').trim() || item.one_liner;
  const solvesText = (item.solves || '').trim() || item.one_liner;
  const tryScenarioText =
    (item.try_scenario || '').trim() ||
    item.highlights?.[0]?.trim() ||
    '结合官方 QuickStart 文档在本地或沙箱环境跑通核心能力。';

  const handleGenerateImage = useCallback(
    async (force: boolean) => {
      if (generatingImg || !issueDate) return;
      setGeneratingImg(true);
      setImageError(null);
      try {
        const res = await generateDailyItemImage(issueDate, item.rank, { force });
        setFailedImageUrl(null);
        onItemUpdated(res.item);
        onNotify(
          force
            ? `已为「${item.name}」重绘 AI 概念配图`
            : `已为「${item.name}」生成 AI 概念配图`,
        );
      } catch (err) {
        if (err instanceof AuthRequiredError) {
          usePlatformAuth.getState().openLogin('登录后即可为项目生成 AI 概念配图');
          onNotify('登录后即可为项目生成 AI 概念配图');
        } else {
          const message = err instanceof Error ? err.message : '生成 AI 概念配图失败，请稍后重试';
          setImageError(message);
          onNotify(message);
        }
      } finally {
        setGeneratingImg(false);
      }
    },
    [generatingImg, issueDate, item.name, item.rank, onItemUpdated, onNotify],
  );

  const handleCopyCasePrompt = useCallback(async () => {
    const ok = await copyToClipboard(casePromptText);
    if (ok) {
      setCopiedCasePrompt(true);
      onNotify('已复制案例推演提示词，可直接粘贴给 AI 助手产出详细方案');
      window.setTimeout(() => setCopiedCasePrompt(false), 2200);
    } else {
      onNotify('当前环境不支持自动写入剪贴板，请手动选中复制');
    }
  }, [casePromptText, onNotify]);

  const handleCopyAiPrompt = useCallback(async () => {
    const ok = await copyToClipboard(aiImportPromptText);
    if (ok) {
      setCopiedAiPrompt(true);
      onNotify('已复制 AI 导入提示词！可直接粘给 Cursor / Claude / Antigravity 按项目上下文接入');
      window.setTimeout(() => setCopiedAiPrompt(false), 2200);
    } else {
      onNotify('当前环境不支持自动写入剪贴板，请手动选中代码块复制');
    }
  }, [aiImportPromptText, onNotify]);

  const handleOpenCaseInfographic = useCallback(() => {
    const code = compileRadarItemCaseToInfographicDsl(item, 'list-column-vertical-icon-arrow');
    openInfographicInDiagram(navigate, {
      code,
      title: `${item.name} · 实战案例拆解`,
      sourceLabel: `AI 开源日报 · ${issueDate}`,
      summaryNote: '已将项目定位、解决痛点、实战案例与试玩场景编译为可编辑信息图。',
    });
  }, [item, issueDate, navigate]);

  const handleOpenSummaryInfographic = useCallback(() => {
    const code = compileRadarItemCaseToInfographicDsl(item, 'list-grid-badge-card');
    openInfographicInDiagram(navigate, {
      code,
      title: `${item.name} · 项目速览`,
      sourceLabel: `AI 开源日报 · ${issueDate}`,
      summaryNote: '已生成项目结构化卡片网格信息图，可在画布中自由调整排版与导出。',
    });
  }, [item, issueDate, navigate]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      let nextTab: WorkbenchTab = activeTab;
      if (e.key === 'Home') {
        nextTab = 'cases';
      } else if (e.key === 'End') {
        nextTab = 'prompt';
      } else {
        nextTab = activeTab === 'cases' ? 'prompt' : 'cases';
      }
      setActiveTab(nextTab);
      if (nextTab === 'cases') {
        casesTabRef.current?.focus();
      } else {
        promptTabRef.current?.focus();
      }
    }
  };

  const renderRankBadge = () => {
    if (variant === 'featured') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-2.5 py-0.5 text-[11.5px] font-bold text-white">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>#1 今日推荐</span>
        </span>
      );
    }
    if (variant === 'runner_up') {
      const idx = runnerUpIndex ?? (item.rank > 1 ? item.rank - 1 : 1);
      return (
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
          备选 #{idx}
        </span>
      );
    }
    const rankNum = item.rank > 0 ? item.rank : 1;
    return (
      <span
        className={`inline-flex items-center rounded-lg px-2 py-0.5 font-mono text-[11.5px] font-bold tabular-nums ${
          rankNum === 1
            ? 'bg-[#0071e3] text-white'
            : rankNum <= 3
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700'
        }`}
      >
        TOP {rankNum}
      </span>
    );
  };

  const renderVisualMedia = (mode: 'banner' | 'compact' | 'side') => {
    if (hasVisibleCover && safeCoverUrl) {
      return (
        <div
          className={`learn-radar-image-frame group relative overflow-hidden border border-slate-200/85 bg-slate-100 ${
            mode === 'banner'
              ? 'aspect-video w-full rounded-2xl'
              : mode === 'compact'
                ? 'aspect-video w-full rounded-xl'
                : 'aspect-video w-full rounded-xl md:w-64 md:shrink-0'
          }`}
        >
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            aria-label={`放大查看「${item.name}」AI 概念配图`}
            className="block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3]"
          >
            <img
              src={safeCoverUrl}
              alt={`${item.name} AI 架构与核心概念配图`}
              loading={variant === 'featured' ? 'eager' : 'lazy'}
              decoding="async"
              onError={() => setFailedImageUrl(safeCoverUrl)}
              className="h-full w-full object-cover"
            />
          </button>

          {/* 右上角轻量编辑动作：放大提示 + 重绘配图 */}
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/40 bg-slate-900/65 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
              <Sparkles className="h-2.5 w-2.5 text-sky-300" aria-hidden="true" />
              <span>AI 概念图</span>
            </span>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                aria-label={`放大预览「${item.name}」配图`}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-slate-900/65 text-white opacity-90 backdrop-blur-sm transition hover:bg-slate-900/85"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {canGenerateImage && (
                <button
                  type="button"
                  disabled={generatingImg}
                  onClick={() => void handleGenerateImage(true)}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-white/30 bg-slate-900/70 px-2.5 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-slate-900/90 disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {generatingImg ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{generatingImg ? '重绘中…' : '重绘配图'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    // 无封面配图时：克制浅色工程纹理占位条 + 一键 AI 生成配图
    return (
      <div
        className={`learn-radar-paper-grid flex flex-col justify-between gap-2.5 rounded-2xl border border-dashed border-slate-300/90 p-3.5 ${
          mode === 'side' ? 'w-full md:w-64 md:shrink-0' : 'w-full'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-slate-200/90 bg-white text-[#0071e3] shadow-2xs">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[12px] font-semibold text-slate-800">
                  {item.category || 'AI 开源'} · 概念视觉图
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-500">
                生成专属极简架构概念插画，直观看懂项目核心原理
              </p>
            </div>
          </div>

          {canGenerateImage && (
            <button
              type="button"
              disabled={generatingImg}
              onClick={() => void handleGenerateImage(false)}
              className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#0071e3]/25 bg-white px-3 text-[12px] font-semibold text-[#0071e3] shadow-2xs transition hover:border-[#0071e3]/45 hover:bg-[#0071e3]/5 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {generatingImg ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{generatingImg ? '生成配图中…' : '✨ AI 生成配图'}</span>
            </button>
          )}
        </div>

        {imageError && (
          <p role="alert" className="text-[11.5px] font-medium text-rose-600">
            {imageError}
          </p>
        )}
      </div>
    );
  };

  const renderWorkbench = () => {
    const toggleLabel =
      caseCount > 0
        ? `查看实战案例 & AI 导入提示词（${caseCount} 个案例）`
        : '查看实战案例 & AI 导入提示词';

    return (
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        {variant !== 'featured' ? (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[12.5px] font-semibold transition ${
              expanded
                ? 'border-[#0071e3]/25 bg-[#0071e3]/6 text-[#0071e3]'
                : 'border-slate-200/90 bg-[#f8fafc] text-slate-700 hover:border-slate-300 hover:bg-slate-100/80'
            }`}
          >
            <span className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" aria-hidden="true" />
              <span>{expanded ? '收起实战案例与 AI 导入工作台' : toggleLabel}</span>
            </span>
            {expanded ? (
              <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            )}
          </button>
        ) : (
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold tracking-wide text-slate-500 uppercase">
              <Layers className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
              <span>实战工作台 · 案例拆解与 AI 接入</span>
            </span>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-medium text-slate-500 transition hover:text-slate-800"
            >
              <span>{expanded ? '收起面板' : '展开面板'}</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        )}

        <div className="learn-collapsible" data-open={expanded ? 'true' : 'false'}>
          <div>
            <div className="pt-3">
              {/* 内部双 Tab：严格 WAI-ARIA tablist / tab 语义 */}
              <div
                role="tablist"
                aria-label={`${item.name} 实战工作台标签页`}
                className="learn-radar-tabs flex items-center gap-1 border-b border-slate-200/85"
              >
                <button
                  ref={casesTabRef}
                  id={casesTabId}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'cases'}
                  tabIndex={activeTab === 'cases' ? 0 : -1}
                  onClick={() => setActiveTab('cases')}
                  onKeyDown={handleTabKeyDown}
                  className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 px-3 py-2 text-[12.5px] font-semibold transition ${
                    activeTab === 'cases'
                      ? 'text-[#0071e3]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>📌 实战案例</span>
                  {caseCount > 0 && (
                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-slate-600 tabular-nums">
                      {caseCount}
                    </span>
                  )}
                </button>

                <button
                  ref={promptTabRef}
                  id={promptTabId}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'prompt'}
                  tabIndex={activeTab === 'prompt' ? 0 : -1}
                  onClick={() => setActiveTab('prompt')}
                  onKeyDown={handleTabKeyDown}
                  className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 px-3 py-2 text-[12.5px] font-semibold transition ${
                    activeTab === 'prompt'
                      ? 'text-[#0071e3]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>🤖 AI 导入提示词</span>
                </button>
              </div>

              {/* TabPanel 1：实战案例 */}
              <div
                id={casesPanelId}
                role="tabpanel"
                aria-labelledby={casesTabId}
                hidden={activeTab !== 'cases'}
                tabIndex={activeTab === 'cases' ? 0 : undefined}
              >
                <div className="space-y-3 pt-3.5">
                  {useCases.length > 0 ? (
                    <div
                      className={`grid grid-cols-1 gap-3 ${
                        useCases.length > 1 ? 'md:grid-cols-2' : ''
                      }`}
                    >
                      {useCases.map((uc, idx) => (
                        <div
                          key={`${item.repo_key}-uc-${idx}`}
                          className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-[#f8fafc] p-3.5"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start gap-2">
                              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-900 font-mono text-[10.5px] font-bold text-white tabular-nums">
                                {idx + 1}
                              </span>
                              <h4 className="text-[13px] leading-snug font-bold text-slate-900">
                                {uc.title || `实战场景 ${idx + 1}`}
                              </h4>
                            </div>

                            <dl className="space-y-2 text-[12px] leading-relaxed">
                              <div className="rounded-xl border border-slate-200/60 bg-white px-2.5 py-2">
                                <dt className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                                  <Briefcase className="h-3 w-3 text-[#0071e3]" aria-hidden="true" />
                                  <span>业务场景</span>
                                </dt>
                                <dd className="mt-0.5 text-slate-700">{uc.scenario}</dd>
                              </div>

                              <div className="rounded-xl border border-slate-200/60 bg-white px-2.5 py-2">
                                <dt className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                                  <Wrench className="h-3 w-3 text-sky-600" aria-hidden="true" />
                                  <span>接入做法</span>
                                </dt>
                                <dd className="mt-0.5 text-slate-700">{uc.workflow}</dd>
                              </div>

                              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-2.5 py-2">
                                <dt className="flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                                  <Rocket className="h-3 w-3" aria-hidden="true" />
                                  <span>产出效果</span>
                                </dt>
                                <dd className="mt-0.5 text-emerald-950">{uc.outcome}</dd>
                              </div>
                            </dl>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-3.5 text-[12.5px] leading-relaxed text-slate-600">
                      <p className="font-semibold text-slate-800">快速实战切入建议</p>
                      <p className="mt-1">{tryScenarioText}</p>
                    </div>
                  )}

                  {/* 案例区操作条 */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5">
                    <span className="text-[11.5px] text-slate-500">
                      想结合自身业务出落地架构或汇报图解？
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyCasePrompt()}
                        className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-[12px] font-semibold transition ${
                          copiedCasePrompt
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {copiedCasePrompt ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
                        )}
                        <span>{copiedCasePrompt ? '已复制推演提示词' : '复制案例推演提示词'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenCaseInfographic}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0071e3] px-3 text-[12px] font-semibold text-white shadow-2xs transition hover:bg-[#0077ed]"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>转 /diagram 生成案例图</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* TabPanel 2：AI 导入提示词 */}
              <div
                id={promptPanelId}
                role="tabpanel"
                aria-labelledby={promptTabId}
                hidden={activeTab !== 'prompt'}
                tabIndex={activeTab === 'prompt' ? 0 : undefined}
              >
                <div className="space-y-3 pt-3.5">
                  <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0d1117] shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#161b22] px-3.5 py-2">
                      <div className="flex items-center gap-2">
                        <Terminal className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        <span className="font-mono text-[11.5px] font-semibold text-slate-200">
                          AI 导入提示词 · {item.repo_key}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                          {aiImportLineCount} 行
                        </span>
                      </div>

                      <span className="text-[11px] text-slate-400">
                        附仓库地址与工程约束，粘给 Cursor / Claude / Antigravity 即用
                      </span>
                    </div>

                    <div className="learn-code-surface">
                      <pre className="learn-radar-prompt-pre">{aiImportPromptText}</pre>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] text-slate-500">
                      提示：粘贴到正在开发的仓库对话中，AI 会结合你当前的依赖与目录给出最小接入补丁。
                    </p>

                    <button
                      type="button"
                      onClick={() => void handleCopyAiPrompt()}
                      className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-4 text-[12.5px] font-semibold shadow-2xs transition ${
                        copiedAiPrompt
                          ? 'border border-emerald-300 bg-emerald-600 text-white'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {copiedAiPrompt ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bot className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                      )}
                      <span>
                        {copiedAiPrompt
                          ? '已复制！去粘贴给 AI 编码助手'
                          : '一键复制提示词（粘贴给 AI 导入项目）'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderKnowledgeGrid = () => (
    <div
      className={`mt-3.5 grid grid-cols-1 gap-2.5 ${
        variant === 'featured' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
      }`}
    >
      <div className="rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-3">
        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-900">
          <Compass className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" aria-hidden="true" />
          <span>它到底是什么</span>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{whatItIsText}</p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-3">
        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-900">
          <Wrench className="h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
          <span>有什么用 / 解决什么</span>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{solvesText}</p>
      </div>

      <div
        className={`rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-3 ${
          variant === 'featured' ? 'sm:col-span-2' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-900">
          <Rocket className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>立即试玩场景</span>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{tryScenarioText}</p>
      </div>
    </div>
  );

  const renderFooterActions = () => (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
      <div className="flex flex-wrap items-center gap-2">
        {safeRepoUrl ? (
          <a
            href={safeRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-[12px] font-semibold text-white transition hover:bg-slate-800"
          >
            <span>前往 GitHub</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="inline-flex min-h-[36px] items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-[12px] text-slate-400">
            仓库链接暂不可用
          </span>
        )}

        <button
          type="button"
          onClick={() => onOpenShareCard(item)}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          <ImageIcon className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
          <span>生成分享卡片</span>
        </button>

        <button
          type="button"
          onClick={handleOpenSummaryInfographic}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#0071e3]/25 bg-[#0071e3]/8 px-3 text-[12px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3]/14"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>转信息图</span>
        </button>
      </div>

      {item.language && (
        <span className="font-mono text-[11px] text-slate-400">
          {item.repo_key} · {item.language}
        </span>
      )}
    </div>
  );

  const cardSurfaceClass =
    variant === 'featured'
      ? 'relative overflow-hidden rounded-3xl border border-[#0071e3]/30 bg-white p-5 shadow-xs sm:p-6'
      : variant === 'runner_up'
        ? 'flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300 sm:p-5'
        : `rounded-2xl border bg-white p-4 shadow-2xs transition hover:border-slate-300 sm:p-5 ${
            item.role === 'featured' || item.rank === 1
              ? 'border-[#0071e3]/30'
              : 'border-slate-200/90'
          }`;

  return (
    <>
      <article
        data-expanded={expanded ? 'true' : 'false'}
        className={`${cardSurfaceClass} ${className}`.trim()}
      >
        {variant === 'featured' && (
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#0071e3]" />
        )}

        {/* 顶部标签与热度指标 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {renderRankBadge()}
            <span className="inline-flex items-center rounded-full border border-[#0071e3]/20 bg-[#0071e3]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#0071e3]">
              {item.category || 'AI 应用'}
            </span>
            {item.language && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                {item.language}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11.5px] font-bold text-slate-800 tabular-nums">
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-hidden="true" />
              <span>{formatStarsCompact(item.total_stars)}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                gain.verified
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
              }`}
            >
              {gain.verified && <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />}
              <span>{gain.label}</span>
            </span>
          </div>
        </div>

        {/* 标题与定位：根据 variant 适配图文排布 */}
        {variant === 'list' ? (
          <div className="mt-3.5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h3 className="text-[18px] font-bold tracking-tight text-slate-900">{item.name}</h3>
                <span className="font-mono text-[12px] text-slate-400">{item.repo_key}</span>
              </div>
              <p className="mt-1.5 text-[14px] leading-relaxed font-semibold text-slate-800">
                {item.one_liner}
              </p>

              {item.highlights && item.highlights.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {item.highlights.map((hl) => (
                    <span
                      key={hl}
                      className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-600"
                    >
                      {hl}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {renderVisualMedia('side')}
          </div>
        ) : (
          <>
            <div className="mt-3.5">
              {renderVisualMedia(variant === 'featured' ? 'banner' : 'compact')}
            </div>

            <div className="mt-3.5">
              {variant === 'featured' ? (
                <h2 className="text-[22px] font-bold tracking-tight text-slate-900 sm:text-[24px]">
                  {item.name}
                </h2>
              ) : (
                <h3 className="text-[17px] font-bold tracking-tight text-slate-900">{item.name}</h3>
              )}
              <p className="mt-0.5 font-mono text-[12px] text-slate-500">{item.repo_key}</p>
              <p
                className={`mt-2 leading-relaxed font-semibold text-slate-800 ${
                  variant === 'featured' ? 'text-[15.5px]' : 'text-[13.5px]'
                }`}
              >
                {item.one_liner}
              </p>
            </div>
          </>
        )}

        {/* 高信息密度解构区 */}
        {renderKnowledgeGrid()}

        {/* 亮点标签（featured / runner_up 放于解构区下） */}
        {variant !== 'list' && item.highlights && item.highlights.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {item.highlights.map((hl) => (
              <span
                key={hl}
                className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11.5px] font-medium text-slate-600"
              >
                {hl}
              </span>
            ))}
          </div>
        )}

        {/* 可切换实战工作台 */}
        {renderWorkbench()}

        {/* 底部动作条 */}
        {renderFooterActions()}
      </article>

      {/* AI 概念配图高清放大预览原生弹窗 */}
      <dialog
        ref={previewDialogRef}
        aria-labelledby={previewTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          setPreviewOpen(false);
        }}
        onClose={() => {
          if (previewOpen) setPreviewOpen(false);
        }}
        onPointerDown={(e) => {
          previewPressedOutsideRef.current = isPointerOutsideElement(e, previewDialogRef.current);
        }}
        onPointerUp={(e) => {
          if (
            previewPressedOutsideRef.current &&
            isPointerOutsideElement(e, previewDialogRef.current)
          ) {
            setPreviewOpen(false);
          }
          previewPressedOutsideRef.current = false;
        }}
        className="learn-radar-dialog m-auto w-[min(920px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60 backdrop:backdrop-blur-[3px]"
      >
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div className="min-w-0">
              <h1
                id={previewTitleId}
                className="truncate text-[15.5px] font-bold tracking-tight text-slate-900"
              >
                {item.name} · AI 概念架构视觉图
              </h1>
              <p className="truncate font-mono text-[11.5px] text-slate-500">{item.repo_key}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canGenerateImage && (
                <button
                  type="button"
                  disabled={generatingImg}
                  onClick={() => void handleGenerateImage(true)}
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                >
                  {generatingImg ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0071e3]" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
                  )}
                  <span>{generatingImg ? '重绘中…' : '重新绘制'}</span>
                </button>
              )}

              <button
                type="button"
                autoFocus
                onClick={() => setPreviewOpen(false)}
                aria-label="关闭概念配图预览"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="learn-panel-scroll min-h-0 flex-1 bg-[#f5f5f7] p-4 sm:p-5">
            {safeCoverUrl && (
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
                <img
                  src={safeCoverUrl}
                  alt={`${item.name} 高清 AI 概念配图`}
                  className="mx-auto max-h-[68dvh] w-full object-contain"
                />
              </div>
            )}

            {item.cover_image_prompt?.trim() && (
              <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-[12px] leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">构图提示词摘要：</span>
                <span>{item.cover_image_prompt}</span>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
