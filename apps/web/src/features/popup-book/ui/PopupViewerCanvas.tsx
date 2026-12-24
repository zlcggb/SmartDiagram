import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Feather,
  List,
  MapPin,
  MapPinOff,
  RotateCcw,
  X,
} from 'lucide-react';
import { PopupBookViewer, type CoverState, type PinOverlayItem } from '../engine/PopupBookViewer';
import { stageBackground } from '../engine/textures';
import type { PopupBookLocale, PopupBookSpec, PopupHotspot, PopupLayer } from '../model/types';

interface PopupViewerCanvasProps {
  spec: PopupBookSpec;
  locale?: PopupBookLocale;
  editable?: boolean;
  startCovered?: boolean;
  activeChapterIndex?: number;
  chapterJumpSeq?: number;
  selectedLayerId?: string | null;
  onChapterChange?: (index: number) => void;
  onCoverChange?: (cover: CoverState) => void;
  onSelectLayer?: (layerId: string | null, chapterIndex: number) => void;
  /** 左上角返回按钮回调；不传则不显示 */
  onBack?: () => void;
  /** 右上角额外操作按钮（如复制并编辑、保存状态、AI 生成） */
  toolbarExtra?: ReactNode;
  /** 编辑模式下左右悬浮抽屉占用的宽度（px），悬浮文字与控件会避让 */
  insetLeft?: number;
  insetRight?: number;
  /** 为 true 时自动合上书展示封面（编辑封面时实时预览），变回 false 时翻开 */
  coverPreview?: boolean;
}

const glassBtn =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-[#efd08e]/25 bg-[#15110d]/60 px-3.5 text-xs text-[#f3e6cb] backdrop-blur-md transition hover:border-[#efd08e]/70 hover:text-[#efd08e]';

const VIEWER_COPY: Record<
  PopupBookLocale,
  {
    stageAria: string;
    back: string;
    pins: string;
    hidePins: string;
    showPins: string;
    resetView: string;
    chapters: string;
    frontCover: string;
    backCover: string;
    closeBack: string;
    chapterLabel: string;
    hintFront: string;
    hintBack: string;
    hintSpread: string;
    atFront: string;
    toLastPage: string;
    closeToFront: string;
    prevChapter: string;
    atBack: string;
    openFirst: string;
    closeToBack: string;
    nextChapter: string;
    timelineAria: string;
    openBook: string;
    frontFooter: string;
    backEyebrow: string;
    backToLast: string;
    backToFront: string;
    backFooter: string;
    hotspotKind: string;
    closeModal: string;
  }
> = {
  zh: {
    stageAria: '3D 立体书互动舞台',
    back: '返回',
    pins: '标注',
    hidePins: '隐藏标注点',
    showPins: '显示标注点',
    resetView: '重置视角',
    chapters: '章节',
    frontCover: '封面',
    backCover: '封底',
    closeBack: '合上封底',
    chapterLabel: '本章',
    hintFront: '向右翻开 · 或点书本',
    hintBack: '已合上封底 · 向左翻回',
    hintSpread: '拖书页翻页 · 滚轮缩放',
    atFront: '已在封面',
    toLastPage: '翻回末页',
    closeToFront: '合上回到封面',
    prevChapter: '上一章',
    atBack: '已合上封底',
    openFirst: '翻开第 1 章',
    closeToBack: '合上封底',
    nextChapter: '下一章',
    timelineAria: '翻页进度',
    openBook: '翻开立体书',
    frontFooter: 'AI 立体书工坊 · 互动 3D 立体书',
    backEyebrow: 'THE END · 全书完',
    backToLast: '翻回末页',
    backToFront: '回到封面',
    backFooter: 'AI 立体书工坊 · 感谢阅读',
    hotspotKind: '立体器物',
    closeModal: '关闭',
  },
  en: {
    stageAria: 'Interactive 3D Pop-up Book Stage',
    back: 'Back',
    pins: 'Pins',
    hidePins: 'Hide pins',
    showPins: 'Show pins',
    resetView: 'Reset View',
    chapters: 'Chapters',
    frontCover: 'Cover',
    backCover: 'Back',
    closeBack: 'Close Book',
    chapterLabel: 'Story',
    hintFront: 'Turn right · or click book',
    hintBack: 'Closed · turn left to reopen',
    hintSpread: 'Drag pages · scroll to zoom',
    atFront: 'At front cover',
    toLastPage: 'Back to last spread',
    closeToFront: 'Close to front cover',
    prevChapter: 'Previous chapter',
    atBack: 'At back cover',
    openFirst: 'Open chapter 1',
    closeToBack: 'Close to back cover',
    nextChapter: 'Next chapter',
    timelineAria: 'Reading progress',
    openBook: 'Open Pop-up Book',
    frontFooter: 'AI Pop-up Studio · Interactive 3D Edition',
    backEyebrow: 'THE END',
    backToLast: 'Last Page',
    backToFront: 'Front Cover',
    backFooter: 'AI Pop-up Studio · Thank You for Reading',
    hotspotKind: 'Pop-up Detail',
    closeModal: 'Close',
  },
};

export function PopupViewerCanvas({
  spec,
  locale = 'zh',
  editable = false,
  startCovered = false,
  activeChapterIndex = 0,
  chapterJumpSeq,
  selectedLayerId = null,
  onChapterChange,
  onCoverChange,
  onSelectLayer,
  onBack,
  toolbarExtra,
  insetLeft = 0,
  insetRight = 0,
  coverPreview = false,
}: PopupViewerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewerRef = useRef<PopupBookViewer | null>(null);
  const rebuildTimerRef = useRef<number | null>(null);
  const specRef = useRef(spec);
  const mountedSpecKeyRef = useRef<string>('');

  const [pins, setPins] = useState<PinOverlayItem[]>([]);
  const [showHotspotPins, setShowHotspotPins] = useState(true);
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [timeline, setTimeline] = useState(startCovered ? -1 : 0);
  const [coverState, setCoverState] = useState<CoverState>(startCovered ? 'front' : null);
  const isClosed = coverState !== null;
  const [hotspotModal, setHotspotModal] = useState<{
    hotspot: PopupHotspot;
    layer: PopupLayer;
    chapterTitle: string;
  } | null>(null);

  const copy = VIEWER_COPY[locale];
  const localeRef = useRef(locale);
  const onChapterChangeRef = useRef(onChapterChange);
  const onCoverChangeRef = useRef(onCoverChange);
  const onSelectLayerRef = useRef(onSelectLayer);
  const coverStateRef = useRef<CoverState>(coverState);
  useEffect(() => {
    specRef.current = spec;
    localeRef.current = locale;
    onChapterChangeRef.current = onChapterChange;
    onCoverChangeRef.current = onCoverChange;
    onSelectLayerRef.current = onSelectLayer;
    coverStateRef.current = coverState;
  });

  // Initialize viewer once per mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    mountedSpecKeyRef.current = JSON.stringify(specRef.current);

    const viewer = new PopupBookViewer(canvas, specRef.current, {
      editable,
      startCovered,
      locale: localeRef.current,
      onPinsUpdate: (nextPins) => setPins(nextPins),
      onPageChange: (idx, _prog, tl) => {
        setChapterIdx(idx);
        setTimeline(tl);
        onChapterChangeRef.current?.(idx);
      },
      onCoverChange: (next) => {
        setCoverState(next);
        coverStateRef.current = next;
        onCoverChangeRef.current?.(next);
      },
      onSelectLayer: (layerId, idx) => {
        onSelectLayerRef.current?.(layerId, idx);
      },
      onHotspot: (hotspot, layer, idx) => {
        const ch = specRef.current.chapters[idx];
        setHotspotModal({
          hotspot,
          layer,
          chapterTitle: ch?.title || '',
        });
      },
    });
    viewerRef.current = viewer;

    return () => {
      if (rebuildTimerRef.current) window.clearTimeout(rebuildTimerRef.current);
      viewer.dispose();
      viewerRef.current = null;
    };
  }, [editable, startCovered]);

  // Debounce spec rebuilds (300ms) so dragging sliders stays silky
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const serialized = JSON.stringify(spec);
    if (serialized === mountedSpecKeyRef.current) return;
    mountedSpecKeyRef.current = serialized;

    if (rebuildTimerRef.current) window.clearTimeout(rebuildTimerRef.current);
    rebuildTimerRef.current = window.setTimeout(() => {
      rebuildTimerRef.current = null;
      viewer.setSpec(spec);
    }, 300);
  }, [spec]);

  // Sync external chapter jump
  const lastJumpSeqRef = useRef(chapterJumpSeq);
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const seqChanged = chapterJumpSeq !== undefined && chapterJumpSeq !== lastJumpSeqRef.current;
    if (chapterJumpSeq !== undefined) lastJumpSeqRef.current = chapterJumpSeq;
    if (seqChanged || Math.abs(activeChapterIndex - chapterIdx) >= 1) {
      viewer.goToChapter(activeChapterIndex);
    }
    // Intentionally react only to external activeChapterIndex / chapterJumpSeq changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapterIndex, chapterJumpSeq]);

  // Sync selected layer highlight
  useEffect(() => {
    viewerRef.current?.setSelectedLayer(selectedLayerId);
  }, [selectedLayerId]);

  useEffect(() => {
    viewerRef.current?.setLocale(locale);
  }, [locale]);

  useEffect(() => {
    viewerRef.current?.setPaused(!!hotspotModal);
  }, [hotspotModal]);

  // 封面预览：合上 / 翻开
  const coverPreviewRef = useRef(false);
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || coverPreview === coverPreviewRef.current) return;
    coverPreviewRef.current = coverPreview;
    if (coverPreview) viewer.closeToFront();
    else if (coverStateRef.current === 'front') viewer.openCover();
  }, [coverPreview]);

  const currentChapter = spec.chapters[Math.min(chapterIdx, Math.max(0, spec.chapters.length - 1))];
  const maxIdx = Math.max(0, spec.chapters.length - 1);
  const total = spec.chapters.length;

  const handlePrev = () => {
    setChapterMenuOpen(false);
    if (coverState === 'front') return;
    if (coverState === 'back') {
      viewerRef.current?.openCover();
      return;
    }
    if (chapterIdx <= 0) {
      viewerRef.current?.closeToFront();
      return;
    }
    viewerRef.current?.goToChapter(chapterIdx - 1);
  };

  const handleNext = () => {
    setChapterMenuOpen(false);
    if (coverState === 'back') return;
    if (coverState === 'front') {
      viewerRef.current?.openCover();
      return;
    }
    if (chapterIdx >= maxIdx) {
      viewerRef.current?.closeToBack();
      return;
    }
    viewerRef.current?.goToChapter(chapterIdx + 1);
  };

  const navRef = useRef({ handlePrev, handleNext, blocked: false });
  useEffect(() => {
    navRef.current = { handlePrev, handleNext, blocked: !!hotspotModal };
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (navRef.current.blocked || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navRef.current.handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navRef.current.handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const jumpTo = (idx: number) => {
    setChapterMenuOpen(false);
    viewerRef.current?.goToChapter(idx);
  };

  const prevLabel =
    coverState === 'front'
      ? copy.atFront
      : coverState === 'back'
        ? copy.toLastPage
        : chapterIdx <= 0
          ? copy.closeToFront
          : copy.prevChapter;
  const nextLabel =
    coverState === 'back'
      ? copy.atBack
      : coverState === 'front'
        ? copy.openFirst
        : chapterIdx >= maxIdx
          ? copy.closeToBack
          : copy.nextChapter;
  const pagerHint =
    coverState === 'front'
      ? copy.hintFront
      : coverState === 'back'
        ? copy.hintBack
        : copy.hintSpread;
  const pagerLabel =
    coverState === 'front'
      ? copy.frontCover
      : coverState === 'back'
        ? copy.backCover
        : `${String(chapterIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  return (
    <div
      className="@container relative h-full w-full overflow-hidden select-none"
      style={{ background: stageBackground(spec.theme), color: '#f3e6cb' }}
    >
      {/* 3D Canvas Stage */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label={copy.stageAria}
        className="absolute inset-0 block h-full w-full cursor-grab outline-none touch-none active:cursor-grabbing"
      />

      {/* Hotspot pins */}
      {showHotspotPins && !isClosed && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {pins.map(
            (pin) =>
              pin.visible && (
                <button
                  key={pin.key}
                  type="button"
                  aria-label={pin.title}
                  style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                  onMouseEnter={() => viewerRef.current?.setHighlightedLayer(pin.layerId)}
                  onMouseLeave={() => viewerRef.current?.setHighlightedLayer(null)}
                  onClick={() => {
                    const ch = spec.chapters[pin.chapterIndex];
                    const layer = ch?.layers.find((l) => l.id === pin.layerId);
                    if (!layer) return;
                    if (editable) {
                      onSelectLayer?.(layer.id, pin.chapterIndex);
                    } else if (layer.hotspot) {
                      setHotspotModal({ hotspot: layer.hotspot, layer, chapterTitle: ch.title });
                    }
                  }}
                  className={`group pointer-events-auto absolute inline-flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-150 ${
                    pin.highlighted
                      ? 'z-20 h-6 border border-[#ffe3a8] bg-[#9e3628]/92 px-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.45)] backdrop-blur-md'
                      : 'h-3 w-3 border border-[#fff8e6]/85 bg-[#efd08e]/90 p-0 shadow-[0_0_8px_rgba(239,208,142,0.85)] hover:z-20 hover:h-6 hover:w-auto hover:border-[#ffe3a8] hover:bg-[#9e3628]/92 hover:px-2.5 hover:shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:backdrop-blur-md'
                  }`}
                >
                  {pin.highlighted && <span className="mr-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ffe3a8]" />}
                  <span
                    className={`overflow-hidden whitespace-nowrap text-[11px] font-medium text-[#fff6e6] transition-all ${
                      pin.highlighted
                        ? 'max-w-[140px] opacity-100'
                        : 'max-w-0 opacity-0 group-hover:max-w-[140px] group-hover:opacity-100'
                    }`}
                  >
                    {pin.title}
                  </span>
                </button>
              ),
          )}
        </div>
      )}

      {/* Floating overlay (avoids editor drawers via insets) */}
      <div
        className="@container pointer-events-none absolute inset-y-0 z-20 transition-[left,right] duration-300"
        style={{ left: insetLeft, right: insetRight }}
      >
        {/* Top row */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <div className="pointer-events-auto flex min-w-0 items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                title={copy.back}
                aria-label={copy.back}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#efd08e]/30 bg-[#15110d]/60 text-[#f3e6cb] backdrop-blur-md transition hover:border-[#efd08e]/70 hover:text-[#efd08e]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            {!isClosed && (
              <span className="truncate font-serif text-[17px] font-semibold tracking-wide text-[#f3e6cb] [text-shadow:0_2px_10px_rgba(0,0,0,0.45)]">
                {spec.title}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex shrink-0 items-start gap-2">
            {toolbarExtra}
            {!isClosed && (
              <>
              <button
                type="button"
                onClick={() => setShowHotspotPins((v) => !v)}
                title={showHotspotPins ? copy.hidePins : copy.showPins}
                aria-label={showHotspotPins ? copy.hidePins : copy.showPins}
                className={`${glassBtn} @max-xl:w-9 @max-xl:justify-center @max-xl:px-0`}
              >
                {showHotspotPins ? <MapPin className="h-3.5 w-3.5" /> : <MapPinOff className="h-3.5 w-3.5" />}
                <span className="@max-xl:hidden">{copy.pins}</span>
              </button>
              <button
                type="button"
                onClick={() => viewerRef.current?.resetView()}
                title={copy.resetView}
                className={`${glassBtn} @max-xl:w-9 @max-xl:justify-center @max-xl:px-0`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="@max-xl:hidden">{copy.resetView}</span>
              </button>
              <div className="relative -mt-4">
                <button
                  type="button"
                  onClick={() => setChapterMenuOpen((v) => !v)}
                  aria-expanded={chapterMenuOpen}
                  className="inline-flex items-center gap-1.5 bg-[#9e3628] px-3.5 pt-6 pb-4 text-xs font-medium text-[#fff6e6] shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition hover:bg-[#b23f2f]"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)' }}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>{copy.chapters}</span>
                </button>
                {chapterMenuOpen && (
                  <div className="absolute top-full right-0 mt-2 w-60 overflow-hidden rounded-xl border border-[#efd08e]/25 bg-[#15110d]/92 p-1.5 shadow-2xl backdrop-blur-md">
                    <button
                      type="button"
                      onClick={() => {
                        setChapterMenuOpen(false);
                        viewerRef.current?.closeToFront();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#f3e6cb]/85 transition hover:bg-white/5 hover:text-[#efd08e]"
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#efd08e]/80" />
                      <span className="font-serif text-[13px]">{copy.frontCover}</span>
                    </button>
                    <div className="my-1 h-px bg-[#efd08e]/12" />
                    {spec.chapters.map((ch, idx) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => jumpTo(idx)}
                        className={`flex w-full items-baseline gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition ${
                          idx === chapterIdx
                            ? 'bg-[#d4a353]/20 text-[#efd08e]'
                            : 'text-[#f3e6cb]/85 hover:bg-white/5'
                        }`}
                      >
                        <span className="font-mono text-[10px] opacity-70">{String(idx + 1).padStart(2, '0')}</span>
                        <span className="truncate font-serif text-[13px]">{ch.title}</span>
                      </button>
                    ))}
                    <div className="my-1 h-px bg-[#efd08e]/12" />
                    <button
                      type="button"
                      onClick={() => {
                        setChapterMenuOpen(false);
                        viewerRef.current?.closeToBack();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#f3e6cb]/85 transition hover:bg-white/5 hover:text-[#efd08e]"
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#efd08e]/80" />
                      <span className="font-serif text-[13px]">{copy.closeBack}</span>
                    </button>
                  </div>
                )}
              </div>
              </>
            )}
          </div>
        </div>

        {/* Chapter heading */}
        {currentChapter && !isClosed && (
          <div className="mt-2 max-w-[min(640px,70%)] px-5 [text-shadow:0_2px_14px_rgba(0,0,0,0.55)]">
            {currentChapter.kicker && (
              <div className="mb-1.5 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.16em] text-[#efd08e] uppercase">
                <span className="h-px w-7 shrink-0 bg-[#efd08e]/70" />
                <span className="truncate">{currentChapter.kicker}</span>
              </div>
            )}
            <h2
              className="font-serif leading-tight font-semibold text-[#fbf1dc]"
              style={{ fontSize: 'clamp(22px, 3.4cqw, 40px)' }}
            >
              {currentChapter.title}
            </h2>
            {currentChapter.place && (
              <div
                className="mt-1 font-serif font-medium text-[#f3e6cb]/85 italic"
                style={{ fontSize: 'clamp(13px, 1.5cqw, 17px)' }}
              >
                {currentChapter.place}
              </div>
            )}
          </div>
        )}

        {/* Bottom-left chapter intro */}
        {currentChapter?.desc && !isClosed && (
          <div className="absolute bottom-5 left-5 max-w-[min(440px,42%)] [text-shadow:0_2px_12px_rgba(0,0,0,0.6)] @max-3xl:hidden">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-[#efd08e] uppercase">
              <Feather className="h-3.5 w-3.5" />
              <span>{copy.chapterLabel}</span>
            </div>
            <p className="line-clamp-4 font-serif text-[15px] leading-relaxed text-[#f6ead2]/92">{currentChapter.desc}</p>
          </div>
        )}

        {/* Bottom-right pager (always visible across front cover, pages, and back cover) */}
        <div className="pointer-events-auto absolute right-5 bottom-5 w-[min(340px,calc(100%-40px))] rounded-2xl border border-[#efd08e]/22 bg-[#15110d]/62 px-4 pt-2.5 pb-2.5 backdrop-blur-md @max-5xl:right-1/2 @max-5xl:translate-x-1/2">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-[#f3e6cb]/70 uppercase">
            <span className="truncate">{pagerHint}</span>
            <span className="shrink-0 pl-2 text-[#efd08e]">{pagerLabel}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrev}
              disabled={coverState === 'front'}
              title={prevLabel}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#efd08e]/30 text-[#f3e6cb] transition hover:border-[#efd08e] hover:text-[#efd08e] disabled:opacity-30"
              aria-label={prevLabel}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="relative flex-1 pt-0.5">
              <input
                type="range"
                min={-1}
                max={maxIdx + 1}
                step={0.01}
                value={timeline}
                onChange={(e) => viewerRef.current?.setTimeline(Number(e.target.value))}
                onPointerUp={(e) =>
                  viewerRef.current?.commitTimeline(Number((e.target as HTMLInputElement).value))
                }
                onTouchEnd={(e) =>
                  viewerRef.current?.commitTimeline(Number((e.target as HTMLInputElement).value))
                }
                onKeyUp={(e) =>
                  viewerRef.current?.commitTimeline(Number((e.target as HTMLInputElement).value))
                }
                aria-label={copy.timelineAria}
                className="relative z-10 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#f3e6cb]/20 accent-[#efd08e]"
              />
              <div className="mt-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => viewerRef.current?.closeToFront()}
                  className={`text-[9px] leading-none tracking-wider transition ${
                    coverState === 'front'
                      ? 'font-medium text-[#efd08e]'
                      : 'text-[#f3e6cb]/50 hover:text-[#efd08e]'
                  }`}
                >
                  {copy.frontCover}
                </button>
                <div className="pointer-events-none relative mx-2 h-1.5 flex-1">
                  {spec.chapters.map((ch, idx) => (
                    <span
                      key={ch.id}
                      className={`absolute top-0 h-1.5 w-px -translate-x-1/2 ${
                        timeline >= idx - 0.05 ? 'bg-[#efd08e]' : 'bg-[#f3e6cb]/35'
                      }`}
                      style={{ left: `${((idx + 1) / (maxIdx + 2)) * 100}%` }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => viewerRef.current?.closeToBack()}
                  className={`text-[9px] leading-none tracking-wider transition ${
                    coverState === 'back'
                      ? 'font-medium text-[#efd08e]'
                      : 'text-[#f3e6cb]/50 hover:text-[#efd08e]'
                  }`}
                >
                  {copy.backCover}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              disabled={coverState === 'back'}
              title={nextLabel}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#efd08e]/30 text-[#f3e6cb] transition hover:border-[#efd08e] hover:text-[#efd08e] disabled:opacity-30"
              aria-label={nextLabel}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Closed front cover gate */}
        {coverState === 'front' && (
          <>
            <div className="absolute inset-x-0 top-6 px-6 text-center @max-5xl:top-16">
              <p
                className="font-serif text-[#f6e3b4] italic [text-shadow:0_2px_12px_rgba(0,0,0,0.5)]"
                style={{ fontSize: 'clamp(18px, 2.6cqw, 30px)' }}
              >
                {spec.subtitle || spec.title}
              </p>
            </div>
            <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 @max-5xl:bottom-[122px]">
              <button
                type="button"
                onClick={() => viewerRef.current?.openCover()}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[#efd08e]/55 bg-[#15110d]/55 px-6 py-2.5 font-serif text-[15px] tracking-[0.1em] text-[#fbf1dc] italic backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[#efd08e] hover:bg-[#15110d]/75"
              >
                <BookOpen className="h-4 w-4 text-[#efd08e]" />
                {copy.openBook}
              </button>
              <span className="font-serif text-[11px] text-[#f3e6cb]/55 italic @max-5xl:hidden">
                {copy.frontFooter}
              </span>
            </div>
          </>
        )}

        {/* Closed back cover gate */}
        {coverState === 'back' && (
          <>
            <div className="absolute inset-x-0 top-6 px-6 text-center @max-5xl:top-16">
              <div className="mb-1 font-mono text-[11px] tracking-[0.2em] text-[#efd08e] uppercase">
                {copy.backEyebrow}
              </div>
              <p
                className="font-serif text-[#f6e3b4] italic [text-shadow:0_2px_12px_rgba(0,0,0,0.5)]"
                style={{ fontSize: 'clamp(18px, 2.4cqw, 28px)' }}
              >
                {spec.title}
              </p>
            </div>
            <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 @max-5xl:bottom-[122px]">
              <div className="pointer-events-auto flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => viewerRef.current?.openCover()}
                  className="inline-flex items-center gap-2 rounded-full border border-[#efd08e]/55 bg-[#15110d]/60 px-5 py-2.5 font-serif text-[14px] tracking-[0.08em] text-[#fbf1dc] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[#efd08e] hover:bg-[#15110d]/80"
                >
                  <BookOpen className="h-4 w-4 text-[#efd08e]" />
                  {copy.backToLast}
                </button>
                <button
                  type="button"
                  onClick={() => viewerRef.current?.closeToFront(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#efd08e]/30 bg-[#15110d]/55 px-4 py-2.5 text-xs text-[#f3e6cb] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[#efd08e]/75 hover:text-[#efd08e]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {copy.backToFront}
                </button>
              </div>
              <span className="font-serif text-[11px] text-[#f3e6cb]/55 italic @max-5xl:hidden">
                {copy.backFooter}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Hotspot story modal (reader mode) */}
      {hotspotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-5 backdrop-blur-sm"
          onClick={() => setHotspotModal(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border-2 border-[#bfa57a] bg-[#f2e4c6] p-6 text-[#271f17] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setHotspotModal(null)}
              aria-label={copy.closeModal}
              className="absolute top-3.5 right-3.5 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#271f17]/20 bg-[#271f17]/5 text-[#271f17] hover:bg-[#9e3628]/15 hover:text-[#9e3628]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mb-1 text-[11px] font-semibold tracking-[0.12em] text-[#9e3628]">
              {hotspotModal.chapterTitle} · {copy.hotspotKind}
            </div>
            <h3 className="mb-2.5 font-serif text-xl font-semibold text-[#271f17]">{hotspotModal.hotspot.title}</h3>
            <p className="mb-3.5 text-sm leading-relaxed text-[#3a3025]">{hotspotModal.hotspot.body}</p>
            {hotspotModal.hotspot.meta && (
              <div className="border-t border-dashed border-[#665847]/40 pt-2.5 text-xs text-[#665847]">
                {hotspotModal.hotspot.meta}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
