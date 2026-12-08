import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Code2,
  ExternalLink,
  GitBranch,
  Loader2,
  Maximize2,
  X,
} from 'lucide-react';
import { normalizeMermaidCode } from '../../../shared/lib/mermaidSanitizer';
import type { VisualDiagram } from '../lib/types';

export interface MermaidDiagramCardProps {
  diagram: VisualDiagram;
  compact?: boolean;
  onOpenInDiagram?: (cleanedCode: string) => void;
}

type RenderState =
  | { source: string; status: 'ready' }
  | { source: string; status: 'error'; message: string };

let mermaidQueue: Promise<void> = Promise.resolve();
let mermaidCardSeq = 0;

const DANGEROUS_SVG_TAGS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'frame',
  'frameset',
  'meta',
  'link',
]);

const URI_ATTRIBUTE_NAMES = new Set([
  'href',
  'xlink:href',
  'src',
  'action',
  'formaction',
  'poster',
  'data',
  'codebase',
]);

function stripCssCommentsAndControls(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u001F\u007F]+/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
}

function isSafeSvgHref(rawValue: string): boolean {
  // eslint-disable-next-line no-control-regex
  const normalized = rawValue.replace(/[\u0000-\u0020]+/g, '').trim();
  if (!normalized) return false;
  if (normalized.startsWith('#')) return true;
  if (/^https?:\/\//i.test(normalized)) {
    try {
      const parsed = new URL(normalized);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
  return false;
}

function hasUnsafeCssExpression(text: string): boolean {
  const cleaned = stripCssCommentsAndControls(text);
  return /(?:javascript|vbscript)\s*:|expression\s*\(|@import/i.test(cleaned);
}

function sanitizeSvgSubtree(element: Element): void {
  // 先拷贝属性快照，避免迭代时修改 NamedNodeMap 导致遗漏
  for (const attr of Array.from(element.attributes)) {
    const attrName = attr.name.toLowerCase();
    const localName = attr.localName.toLowerCase();

    if (attrName.startsWith('on')) {
      element.removeAttributeNode(attr);
      continue;
    }

    if (URI_ATTRIBUTE_NAMES.has(attrName) || URI_ATTRIBUTE_NAMES.has(localName)) {
      if (!isSafeSvgHref(attr.value)) {
        element.removeAttributeNode(attr);
      }
      continue;
    }

    if (attrName === 'style' && hasUnsafeCssExpression(attr.value)) {
      element.removeAttributeNode(attr);
    }
  }

  for (const child of Array.from(element.children)) {
    const tag = child.tagName.toLowerCase();
    if (DANGEROUS_SVG_TAGS.has(tag)) {
      child.remove();
      continue;
    }
    if (tag === 'style' && hasUnsafeCssExpression(child.textContent ?? '')) {
      child.remove();
      continue;
    }
    sanitizeSvgSubtree(child);
  }
}

function parseAndSanitizeSvg(svgString: string): SVGSVGElement | null {
  const trimmed = svgString.trim();
  if (!trimmed) return null;

  const xmlDoc = new DOMParser().parseFromString(trimmed, 'image/svg+xml');
  let root: Element | null = null;
  if (!xmlDoc.querySelector('parsererror') && xmlDoc.documentElement?.tagName.toLowerCase() === 'svg') {
    root = xmlDoc.documentElement;
  } else {
    // Mermaid v11 部分图表会输出 HTML 实体或非自闭合标签导致 XML 严格解析报错，回退至 DOMParser html 模式提取 svg 并做严格节点树净化
    const htmlDoc = new DOMParser().parseFromString(trimmed, 'text/html');
    const htmlSvg = htmlDoc.body.querySelector('svg');
    if (htmlSvg && htmlSvg.tagName.toLowerCase() === 'svg') {
      root = htmlSvg;
    }
  }

  if (!root) {
    return null;
  }

  sanitizeSvgSubtree(root);
  const imported = document.importNode(root, true);
  if (imported.tagName.toLowerCase() !== 'svg') {
    return null;
  }

  // 防止宽型横向流程图在窄抽屉中被压缩成扁条导致字号过小，保留最小可读宽度并允许横向滚动
  const viewBoxRaw = imported.getAttribute('viewBox') ?? '';
  const viewBoxParts = viewBoxRaw.trim().split(/[\s,]+/);
  const vbWidth = viewBoxParts.length === 4 ? Number(viewBoxParts[2]) : NaN;
  if (Number.isFinite(vbWidth) && vbWidth > 620) {
    (imported as unknown as SVGSVGElement).style.minWidth = `${Math.round(vbWidth * 0.78)}px`;
  }

  return imported as unknown as SVGSVGElement;
}

function cleanupMermaidTempNodes(uniqueId: string): void {
  document.getElementById(`d${uniqueId}`)?.remove();
  document.getElementById(uniqueId)?.remove();
}

export function MermaidDiagramCard({
  diagram,
  compact = false,
  onOpenInDiagram,
}: MermaidDiagramCardProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const modalStageRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const sanitizedSvgRef = useRef<SVGSVGElement | null>(null);
  const pressedOutsideRef = useRef(false);

  const dialogTitleId = useId();
  const [renderState, setRenderState] = useState<RenderState | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [showSource, setShowSource] = useState(false);

  const cleaned = useMemo(
    () => normalizeMermaidCode(diagram.mermaid || ''),
    [diagram.mermaid],
  );

  useEffect(() => {
    if (!cleaned) {
      sanitizedSvgRef.current = null;
      stageRef.current?.replaceChildren();
      return;
    }

    let cancelled = false;
    const uniqueId = `learn-mmd-${++mermaidCardSeq}`;

    const runTask = mermaidQueue.then(async () => {
      if (cancelled) return;
      try {
        const mMod = await import('mermaid');
        if (cancelled) return;
        const mermaid = mMod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          htmlLabels: false,
          flowchart: { htmlLabels: false, curve: 'basis', padding: 14 },
          themeVariables: {
            primaryColor: '#eff6ff',
            primaryBorderColor: '#3b82f6',
            primaryTextColor: '#0f172a',
            lineColor: '#64748b',
            secondaryColor: '#f8fafc',
            tertiaryColor: '#f1f5f9',
            fontFamily: '"SF Pro Text", "PingFang SC", sans-serif',
            fontSize: '13px',
          },
        });

        const { svg } = await mermaid.render(uniqueId, cleaned);
        if (cancelled) return;

        const sanitized = parseAndSanitizeSvg(svg);
        if (!sanitized) {
          throw new Error('流程图 SVG 安全校验未通过');
        }

        sanitizedSvgRef.current = sanitized;
        if (stageRef.current) {
          const cloned = document.importNode(sanitized, true);
          stageRef.current.replaceChildren(cloned);
        }
        setRenderState({ source: cleaned, status: 'ready' });
      } catch (err) {
        cleanupMermaidTempNodes(uniqueId);
        if (cancelled) return;
        sanitizedSvgRef.current = null;
        stageRef.current?.replaceChildren();
        setRenderState({
          source: cleaned,
          status: 'error',
          message: err instanceof Error ? err.message : '流程图渲染失败',
        });
      }
    });

    mermaidQueue = runTask.catch(() => undefined);

    return () => {
      cancelled = true;
      cleanupMermaidTempNodes(uniqueId);
    };
  }, [cleaned]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const modalStage = modalStageRef.current;
    if (!dialog) return;

    if (zoomOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (modalStage && sanitizedSvgRef.current) {
        const cloned = document.importNode(sanitizedSvgRef.current, true);
        modalStage.replaceChildren(cloned);
      }
    } else {
      modalStage?.replaceChildren();
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [zoomOpen, renderState]);

  const isEmpty = !cleaned;
  const isLoading = !isEmpty && renderState?.source !== cleaned;
  const isError = !isEmpty && renderState?.source === cleaned && renderState.status === 'error';
  const isReady = !isEmpty && renderState?.source === cleaned && renderState.status === 'ready';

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

  return (
    <section
      aria-label={diagram.title || '一图看懂流程'}
      className={`overflow-hidden rounded-xl border border-slate-200/80 bg-white ${
        compact ? 'my-2.5 shadow-2xs' : ''
      }`}
    >
      {/* 极简图注顶栏 */}
      <div
        className={`flex items-center justify-between gap-2 border-b border-slate-100 ${
          compact ? 'bg-slate-50/70 px-3 py-2' : 'px-4 py-2.5'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
          <h3 className="truncate text-[12.5px] font-semibold text-slate-800">
            {diagram.title || '一图看懂流程'}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {cleaned && (
            <button
              type="button"
              onClick={() => setShowSource((prev) => !prev)}
              aria-pressed={showSource}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Code2 className="h-3 w-3" />
              <span>{showSource ? '看图' : '源码'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={!isReady}
            onClick={() => setZoomOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-[#0071e3] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Maximize2 className="h-3 w-3" />
            <span>大图</span>
          </button>
          {onOpenInDiagram && cleaned && (
            <button
              type="button"
              onClick={() => onOpenInDiagram(cleaned)}
              title="在 SmartDiagram 智能画布中继续编辑与导出"
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#0071e3]/25 bg-[#0071e3]/8 px-2 py-1 text-[11px] font-medium text-[#0071e3] transition hover:bg-[#0071e3]/15"
            >
              <ExternalLink className="h-3 w-3" />
              <span>去画布编辑</span>
            </button>
          )}
        </div>
      </div>

      {/* 图解舞台 / 源码 / 降级回退 */}
      <div className={`relative bg-white ${compact ? 'p-3' : 'p-4'}`}>
        {isLoading && (
          <div
            className={`flex flex-col items-center justify-center gap-2 text-slate-400 ${
              compact ? 'min-h-[120px]' : 'min-h-[160px]'
            }`}
          >
            <Loader2 className="h-5 w-5 animate-spin text-[#0071e3]" />
            <span className="text-[12px]">正在绘制流程图…</span>
          </div>
        )}

        <div
          ref={stageRef}
          className={`learn-mermaid-stage overflow-x-auto ${
            !isReady || showSource ? 'hidden' : 'block'
          }`}
        />

        {(showSource || isError || isEmpty) && (
          <div className="space-y-2.5">
            {isError && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[12px] text-amber-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  图解渲染降级（{renderState?.status === 'error' ? renderState.message : '语法未兼容'}），已展示结构源码供阅读：
                </span>
              </div>
            )}
            {isEmpty ? (
              <div className="px-3 py-4 text-center text-[12.5px] text-slate-500">
                暂无流程图源码，请参考下方导读说明。
              </div>
            ) : (
              <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800/80 bg-[#0d1117] p-3 font-mono text-[11.5px] leading-relaxed text-slate-200">
                <code>{cleaned}</code>
              </pre>
            )}
          </div>
        )}
      </div>

      {/* 底部导读图注 */}
      {diagram.caption && (
        <div className="border-t border-slate-100 px-4 py-2.5 text-[12px] leading-relaxed text-slate-500">
          {diagram.caption}
        </div>
      )}

      {/* 原生模态大图预览弹窗 */}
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
        className="learn-mermaid-dialog m-auto w-[min(980px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#0071e3]/10 text-[#0071e3]">
                <GitBranch className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h1
                  id={dialogTitleId}
                  className="truncate text-[15px] font-bold tracking-tight text-slate-900"
                >
                  {diagram.title || '架构与流程图解'}
                </h1>
                {diagram.caption && (
                  <p className="truncate text-[11.5px] text-slate-500">{diagram.caption}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {onOpenInDiagram && cleaned && (
                <button
                  type="button"
                  onClick={() => {
                    setZoomOpen(false);
                    onOpenInDiagram(cleaned);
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

          <div className="learn-panel-scroll min-h-0 flex-1 bg-[#fafbfd] p-6">
            <div ref={modalStageRef} className="learn-mermaid-modal-stage" />
          </div>
        </div>
      </dialog>
    </section>
  );
}
