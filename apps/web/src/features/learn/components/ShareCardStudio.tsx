import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  FileCode2,
  FileText,
  LayoutGrid,
  Loader2,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  INFOGRAPHIC_TEMPLATE_PRESETS,
  compileDailyIssueToInfographicDsl,
  compileProjectShareToInfographicDsl,
  type InfographicPresetId,
} from '../lib/infographicCompiler';
import { openInfographicInDiagram } from '../lib/openInDiagram';
import type { DailyIssueDetail, ProjectShareItem } from '../lib/radarTypes';
import {
  SHARE_CARD_DIMENSIONS,
  downloadHtmlFile,
  downloadPngFile,
  downloadSvgFile,
  renderDailyShareSvg,
  renderProjectShareSvg,
  renderStandaloneShareHtml,
  svgToPngDataUrl,
  type ShareCardAspect,
} from '../lib/shareCardRenderer';

export type ShareCardStudioProps =
  | {
      mode: 'daily';
      issue: DailyIssueDetail;
      shareUrl: string;
      onNotify?: (message: string) => void;
      compact?: boolean;
    }
  | {
      mode: 'share';
      share: ProjectShareItem;
      shareUrl: string;
      onNotify?: (message: string) => void;
      compact?: boolean;
    };

const ASPECT_OPTIONS: ReadonlyArray<{ id: ShareCardAspect; label: string }> = [
  { id: 'vertical', label: '3:4 竖图' },
  { id: 'square', label: '1:1 方图' },
  { id: 'preview', label: '16:9 预览' },
];

function sanitizeDownloadBasename(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^A-Za-z0-9\u4e00-\u9fa5._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || 'smartdiagram-share';
}

export function ShareCardStudio(props: ShareCardStudioProps) {
  const { shareUrl, onNotify, compact = false } = props;
  const navigate = useNavigate();

  const [aspect, setAspect] = useState<ShareCardAspect>('vertical');
  const [templateId, setTemplateId] = useState<InfographicPresetId>('list-grid-badge-card');
  const [scope, setScope] = useState<'top3' | 'top6'>('top3');
  const [pngState, setPngState] = useState<{ svg: string; dataUrl: string } | null>(null);
  const [pngError, setPngError] = useState<{ svg: string; message: string } | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [longPressOpen, setLongPressOpen] = useState(false);

  const longPressDialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const longPressTitleId = useId();

  const rendered = useMemo(() => {
    if (props.mode === 'daily') {
      return renderDailyShareSvg(props.issue, aspect, shareUrl);
    }
    return renderProjectShareSvg(props.share, aspect, shareUrl);
  }, [props, aspect, shareUrl]);

  const svgDataUri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(rendered.svg)}`,
    [rendered.svg],
  );

  useEffect(() => {
    let cancelled = false;
    svgToPngDataUrl(rendered.svg, rendered.width, rendered.height, 3)
      .then((dataUrl) => {
        if (cancelled) return;
        setPngState({ svg: rendered.svg, dataUrl });
      })
      .catch((err) => {
        if (cancelled) return;
        setPngError({
          svg: rendered.svg,
          message: err instanceof Error ? err.message : '生成 3x 高清 PNG 失败',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [rendered.svg, rendered.width, rendered.height]);

  useEffect(() => {
    const dialog = longPressDialogRef.current;
    if (!dialog) return;
    if (longPressOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [longPressOpen]);

  const currentPngDataUrl = pngState?.svg === rendered.svg ? pngState.dataUrl : null;
  const currentPngError = pngError?.svg === rendered.svg ? pngError.message : null;
  const isGeneratingPng = !currentPngDataUrl && !currentPngError;

  const downloadFilenameBase = useMemo(() => {
    if (props.mode === 'daily') {
      return sanitizeDownloadBasename(`ai-radar-${props.issue.issue_date || 'daily'}-${aspect}`);
    }
    return sanitizeDownloadBasename(`team-share-${props.share.title || props.share.id}-${aspect}`);
  }, [props, aspect]);

  const previewAlt =
    props.mode === 'daily'
      ? `${props.issue.title || 'AI 开源日报'} ${SHARE_CARD_DIMENSIONS[aspect].label} 分享卡片预览`
      : `${props.share.title} ${SHARE_CARD_DIMENSIONS[aspect].label} 分享卡片预览`;

  const handleDownloadPng = async () => {
    if (exportingPng) return;
    if (currentPngDataUrl) {
      downloadPngFile(currentPngDataUrl, `${downloadFilenameBase}.png`);
      onNotify?.('已下载 3x 超清 PNG 分享图');
      return;
    }
    setExportingPng(true);
    try {
      const dataUrl = await svgToPngDataUrl(rendered.svg, rendered.width, rendered.height, 3);
      setPngState({ svg: rendered.svg, dataUrl });
      downloadPngFile(dataUrl, `${downloadFilenameBase}.png`);
      onNotify?.('已下载 3x 超清 PNG 分享图');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导出 PNG 失败';
      setPngError({ svg: rendered.svg, message: msg });
      onNotify?.(msg);
    } finally {
      setExportingPng(false);
    }
  };

  const handleDownloadSvg = () => {
    downloadSvgFile(rendered.svg, `${downloadFilenameBase}.svg`);
    onNotify?.('已下载矢量 SVG 分享图');
  };

  const handleDownloadHtml = () => {
    const html = renderStandaloneShareHtml(rendered, {
      title:
        props.mode === 'daily'
          ? props.issue.title || `AI 开源日报 · ${props.issue.issue_date}`
          : props.share.title || '团队项目分享',
      subtitle:
        props.mode === 'daily'
          ? `${SHARE_CARD_DIMENSIONS[aspect].label} · 可离线双击打开与导出 3x PNG`
          : props.share.one_liner,
      shareUrl,
      filenameBase: downloadFilenameBase,
      issueDate: props.mode === 'daily' ? props.issue.issue_date : undefined,
    });
    downloadHtmlFile(html, `${downloadFilenameBase}.html`);
    onNotify?.('已下载可独立离线打开的 HTML + SVG 文件');
  };

  const handleOpenTemplateInDiagram = () => {
    const preset =
      INFOGRAPHIC_TEMPLATE_PRESETS.find((item) => item.id === templateId) ??
      INFOGRAPHIC_TEMPLATE_PRESETS[0]!;

    if (props.mode === 'daily') {
      const code = compileDailyIssueToInfographicDsl(props.issue, templateId, scope);
      openInfographicInDiagram(navigate, {
        code,
        title: props.issue.title || `AI 开源日报 · ${props.issue.issue_date}`,
        sourceLabel: 'AI 开源日报',
        summaryNote: `已按「${preset.title}」模板导入${scope === 'top6' ? ' Top 6 精选' : ' 1 推荐 + 2 备选'}。`,
      });
      return;
    }

    const code = compileProjectShareToInfographicDsl([props.share], templateId, props.share.title);
    openInfographicInDiagram(navigate, {
      code,
      title: props.share.title,
      sourceLabel: '团队项目分享',
      summaryNote: `已按「${preset.title}」模板生成可编辑项目卡片。`,
    });
  };

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = longPressDialogRef.current;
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
    <section
      aria-label="精选分享图工坊"
      className={`rounded-2xl border border-slate-200/90 bg-white shadow-xs ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      {/* 顶栏与画幅切换 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-xl bg-[#0071e3]/10 text-[#0071e3]">
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[14px] font-bold tracking-tight text-slate-900">
              精选分享图工坊
            </h2>
            <p className="text-[11.5px] text-slate-500">
              纯矢量高清排版 · 微信转发 / 同款信息图编辑
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="选择分享图画幅"
          className="inline-flex items-center gap-0.5 rounded-full border border-slate-200/90 bg-slate-100/90 p-0.5"
        >
          {ASPECT_OPTIONS.map((item) => {
            const active = aspect === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setAspect(item.id)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] whitespace-nowrap transition ${
                  active
                    ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                    : 'font-medium text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 预览画布（仅用 img 渲染 Data URI，严禁 innerHTML / dangerouslySetInnerHTML） */}
      <div className="learn-radar-paper-grid relative mt-3.5 flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-200/80 p-3 sm:p-4">
        <img
          src={currentPngDataUrl || svgDataUri}
          alt={previewAlt}
          width={rendered.width}
          height={rendered.height}
          className={`learn-longpress-img h-auto w-auto max-w-full rounded-xl border border-slate-200/80 bg-white object-contain shadow-sm ${
            compact ? 'max-h-[40dvh]' : 'max-h-[380px]'
          }`}
        />

        <span className="absolute right-2.5 bottom-2.5 rounded-full border border-slate-200/90 bg-white/90 px-2 py-0.5 font-mono text-[10.5px] font-medium text-slate-600 tabular-nums backdrop-blur">
          {rendered.width}×{rendered.height}
          {currentPngDataUrl
            ? ` · 3x PNG (${rendered.width * 3}×${rendered.height * 3})`
            : ' · 矢量 SVG'}
        </span>
      </div>

      {currentPngError && (
        <p role="status" className="mt-2 text-[11.5px] text-amber-700">
          3x PNG 预渲染回退为矢量预览：{currentPngError}
        </p>
      )}

      {/* 导出按钮组（触控高度 >= 44px，支持 3x PNG / 独立 HTML+SVG / 矢量 SVG / 手机长按存图） */}
      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void handleDownloadPng()}
          disabled={exportingPng}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50 px-3 text-[12.5px] font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {exportingPng ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#0071e3]" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4 text-[#0071e3]" aria-hidden="true" />
          )}
          <span>下载 3x PNG</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadHtml}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50 px-3 text-[12.5px] font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
        >
          <FileText className="h-4 w-4 text-[#BF4520]" aria-hidden="true" />
          <span>下载独立 HTML</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50 px-3 text-[12.5px] font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
        >
          <FileCode2 className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <span>下载矢量 SVG</span>
        </button>

        <button
          type="button"
          onClick={() => setLongPressOpen(true)}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50 px-3 text-[12.5px] font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
        >
          <Smartphone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>手机长按保存</span>
        </button>
      </div>

      {/* SmartDiagram 同款模板信息图联动区 */}
      <div className="mt-4 rounded-2xl border border-[#0071e3]/15 bg-[#f8fbff] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#0071e3]" aria-hidden="true" />
            <h3 className="text-[12.5px] font-bold text-slate-900">用同款信息图模板再创作</h3>
          </div>

          {props.mode === 'daily' && (
            <div
              role="group"
              aria-label="导入画布项目范围"
              className="inline-flex items-center gap-0.5 rounded-full border border-slate-200/90 bg-white p-0.5"
            >
              <button
                type="button"
                aria-pressed={scope === 'top3'}
                onClick={() => setScope('top3')}
                className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] transition ${
                  scope === 'top3'
                    ? 'bg-[#0071e3] font-semibold text-white'
                    : 'font-medium text-slate-600 hover:text-slate-900'
                }`}
              >
                1 推荐 + 2 备选
              </button>
              <button
                type="button"
                aria-pressed={scope === 'top6'}
                onClick={() => setScope('top6')}
                className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] transition ${
                  scope === 'top6'
                    ? 'bg-[#0071e3] font-semibold text-white'
                    : 'font-medium text-slate-600 hover:text-slate-900'
                }`}
              >
                精选 Top 6
              </button>
            </div>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {INFOGRAPHIC_TEMPLATE_PRESETS.map((preset) => {
            const active = preset.id === templateId;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTemplateId(preset.id)}
                className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-[#0071e3] bg-white shadow-2xs ring-1 ring-[#0071e3]/20'
                    : 'border-slate-200/80 bg-white/70 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="text-[11.5px] font-semibold text-slate-900">{preset.title}</div>
                <div className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-slate-500">
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleOpenTemplateInDiagram}
          className="mt-3 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0071e3] px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0077ed] active:scale-[0.99]"
        >
          <span>用同款模板编辑信息图</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* 手机端 / 微信长按保存原生 Modal */}
      <dialog
        ref={longPressDialogRef}
        aria-labelledby={longPressTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          setLongPressOpen(false);
        }}
        onClose={() => {
          if (longPressOpen) setLongPressOpen(false);
        }}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isPointerOutsideDialog(e);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideRef.current && isPointerOutsideDialog(e)) {
            setLongPressOpen(false);
          }
          pressedOutsideRef.current = false;
        }}
        className="learn-radar-dialog m-auto w-[min(560px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1
                  id={longPressTitleId}
                  className="truncate text-[15px] font-bold tracking-tight text-slate-900"
                >
                  长按保存高清分享图（{SHARE_CARD_DIMENSIONS[aspect].label}）
                </h1>
                <p className="truncate text-[11.5px] text-slate-500">
                  在手机浏览器或微信中长按下方图片，即可保存到相册或转发给好友
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => setLongPressOpen(false)}
              aria-label="关闭长按保存弹窗"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="learn-panel-scroll flex min-h-0 flex-1 flex-col items-center gap-3 bg-[#f5f5f2] p-4 sm:p-5">
            {isGeneratingPng && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11.5px] text-slate-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0071e3]" aria-hidden="true" />
                <span>正在合成 3x 超清 PNG，完成后可直接长按存图…</span>
              </div>
            )}

            <img
              src={currentPngDataUrl || svgDataUri}
              alt={previewAlt}
              width={rendered.width}
              height={rendered.height}
              className="learn-longpress-img h-auto max-h-[68dvh] w-full max-w-[390px] rounded-2xl border border-slate-200 bg-white object-contain shadow-sm"
            />

            <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-[12px] text-slate-600">
              <span>
                {currentPngDataUrl
                  ? `3x 超清输出 (${rendered.width * 3}×${rendered.height * 3}) · 手机微信/相册保存后小字依然清晰`
                  : '当前展示矢量图，手机端长按或桌面下载保存'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <FileText className="h-3.5 w-3.5 text-[#BF4520]" aria-hidden="true" />
                  <span>下载独立 HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadPng()}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg bg-[#0071e3] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0077ed]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>下载 3x PNG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
