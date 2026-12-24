import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Captions,
  ChevronLeft,
  ChevronRight,
  Feather,
  List,
  MapPin,
  MapPinOff,
  MoreHorizontal,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PopupBookViewer, type CoverState, type PinOverlayItem } from '../engine/PopupBookViewer';
import { PopupSoundscape, renderSoundscapeWavBase64 } from '../engine/sound';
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
  /** 窄容器下折叠进“更多”菜单的额外操作项 */
  toolbarOverflowExtra?: ReactNode;
  /** 编辑模式下左右悬浮抽屉占用的宽度（px），悬浮文字与控件会避让 */
  insetLeft?: number;
  insetRight?: number;
  /** 为 true 时自动合上书展示封面（编辑封面时实时预览），变回 false 时翻开 */
  coverPreview?: boolean;
}

const glassBtn =
  'inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#f3e6cb]/15 bg-[#161310]/78 px-3 text-xs text-[#f3e6cb] backdrop-blur-md transition-colors hover:border-[#efd08e]/50 hover:text-[#efd08e] @md:h-9';

const overflowItemBtn =
  'flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#f3e6cb] transition-colors hover:bg-white/5 hover:text-[#efd08e]';

interface LaidOutPin extends PinOverlayItem {
  labelX: number;
  labelY: number;
  w: number;
  h: number;
}

function clampNum(v: number, min: number, max: number): number {
  if (max < min) return (min + max) / 2;
  return Math.min(max, Math.max(min, v));
}

function estimateLabelWidth(title: string): number {
  let width = 0;
  for (const ch of title) {
    width += ch.charCodeAt(0) > 127 ? 11 : 6.5;
  }
  return clampNum(width + 20, 58, 128);
}

/** 对展开的热点文字标签做轻量 2D 碰撞避让，避免互相重叠或侵入标题/控制栏 */
function layoutPinLabels(
  pins: PinOverlayItem[],
  stageW: number,
  stageH: number,
  reserveBottom: number,
): LaidOutPin[] {
  const gapX = 8;
  const gapY = 6;
  const estH = 26;
  const padX = 10;
  const minY = Math.min(148, Math.max(64, stageH * 0.16));
  const maxY = Math.max(minY + estH, stageH - reserveBottom);

  const items: LaidOutPin[] = pins
    .filter((p) => p.visible)
    .map((p) => {
      const w = estimateLabelWidth(p.title);
      return {
        ...p,
        w,
        h: estH,
        labelX: clampNum(p.x, w / 2 + padX, stageW - w / 2 - padX),
        labelY: clampNum(p.y - 18, minY, maxY),
      };
    });

  for (let pass = 0; pass < 8; pass++) {
    items.sort((a, b) => a.labelY - b.labelY || a.labelX - b.labelX);
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const overlapX = (a.w + b.w) / 2 + gapX - Math.abs(b.labelX - a.labelX);
        const overlapY = (a.h + b.h) / 2 + gapY - Math.abs(b.labelY - a.labelY);
        if (overlapX > 0 && overlapY > 0) {
          const pushY = overlapY / 2 + 0.5;
          const prevAY = a.labelY;
          const prevBY = b.labelY;
          a.labelY = clampNum(a.labelY - pushY, minY, maxY);
          b.labelY = clampNum(b.labelY + pushY, minY, maxY);

          const movedY = Math.abs(a.labelY - prevAY) + Math.abs(b.labelY - prevBY);
          if (movedY < overlapY * 0.6) {
            const dir = b.labelX >= a.labelX ? 1 : -1;
            const pushX = overlapX / 2 + 1;
            a.labelX = clampNum(a.labelX - dir * pushX, a.w / 2 + padX, stageW - a.w / 2 - padX);
            b.labelX = clampNum(b.labelX + dir * pushX, b.w / 2 + padX, stageW - b.w / 2 - padX);
          }
        }
      }
    }
  }
  return items;
}

const VIEWER_COPY: Record<
  PopupBookLocale,
  {
    stageAria: string;
    back: string;
    pins: string;
    hidePins: string;
    showPins: string;
    textToggle: string;
    textToggleLong: string;
    hideText: string;
    showText: string;
    musicOn: string;
    musicOff: string;
    resetView: string;
    chapters: string;
    frontCover: string;
    backCover: string;
    closeBack: string;
    chapterLabel: string;
    hintFront: string;
    hintBack: string;
    hintSpread: string;
    hintSpreadTouch: string;
    readerToolbarAria: string;
    moreActions: string;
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
    textToggle: '文字',
    textToggleLong: '显示文字',
    hideText: '隐藏文字',
    showText: '显示文字',
    musicOn: '关闭音乐',
    musicOff: '开启音乐',
    resetView: '重置视角',
    chapters: '章节',
    frontCover: '封面',
    backCover: '封底',
    closeBack: '合上封底',
    chapterLabel: '本章',
    hintFront: '向右翻开 · 或点书本',
    hintBack: '已合上封底 · 向左翻回',
    hintSpread: '拖书页翻页 · 滚轮缩放',
    hintSpreadTouch: '拖书页翻页 · 双指缩放',
    readerToolbarAria: '阅读器工具栏',
    moreActions: '更多操作',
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
    textToggle: 'Text',
    textToggleLong: 'Show text',
    hideText: 'Hide text',
    showText: 'Show text',
    musicOn: 'Mute music',
    musicOff: 'Play music',
    resetView: 'Reset View',
    chapters: 'Chapters',
    frontCover: 'Cover',
    backCover: 'Back',
    closeBack: 'Close Book',
    chapterLabel: 'Story',
    hintFront: 'Turn right · or click book',
    hintBack: 'Closed · turn left to reopen',
    hintSpread: 'Drag pages · scroll to zoom',
    hintSpreadTouch: 'Drag pages · pinch to zoom',
    readerToolbarAria: 'Reader controls',
    moreActions: 'More actions',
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
  toolbarOverflowExtra,
  insetLeft = 0,
  insetRight = 0,
  coverPreview = false,
}: PopupViewerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<PopupBookViewer | null>(null);
  const soundRef = useRef<PopupSoundscape | null>(null);
  const rebuildTimerRef = useRef<number | null>(null);
  const specRef = useRef(spec);
  const mountedSpecKeyRef = useRef<string>('');
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const [pins, setPins] = useState<PinOverlayItem[]>([]);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 390, h: 844 });
  const recordMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('record') === '1';
  const recordLabels =
    typeof window === 'undefined' ||
    new URLSearchParams(window.location.search).get('labels') !== '0';
  const [showHotspotPins, setShowHotspotPins] = useState(recordMode ? recordLabels : true);
  const [showStoryText, setShowStoryText] = useState(true);
  const [musicOn, setMusicOn] = useState(!editable && !recordMode);
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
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

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const sync = () => setIsTouchDevice(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (recordMode) return;
    const sound = new PopupSoundscape(specRef.current.bgm);
    soundRef.current = sound;
    if (!editable) {
      sound.start();
    } else {
      sound.setMuted(true);
    }
    return () => {
      sound.dispose();
      soundRef.current = null;
    };
  }, [editable, recordMode]);

  useEffect(() => {
    soundRef.current?.setBgm(spec.bgm);
  }, [spec.bgm]);

  useEffect(() => {
    if (!recordMode) return;
    const win = window as unknown as Record<string, unknown>;
    win.__popupDirector = {
      isReady: () => Boolean(viewerRef.current?.isReady()),
      chapterCount: () => specRef.current.chapters.length,
      renderFrame: (timeline: number, motionSeconds: number) => {
        viewerRef.current?.renderDeterministicFrame(timeline, motionSeconds);
      },
      renderAudioWav: (
        totalSeconds: number,
        chapterSwitches: Array<{ time: number; chapter: number }>,
        pageTurnTimes: number[],
      ) =>
        renderSoundscapeWavBase64({
          totalSeconds,
          chapterSwitches,
          pageTurnTimes,
        }),
    };
    return () => {
      delete win.__popupDirector;
    };
  }, [recordMode]);

  useEffect(() => {
    soundRef.current?.setChapter(chapterIdx);
  }, [chapterIdx]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const syncSize = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setStageSize({ w: r.width, h: r.height });
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!chapterMenuOpen && !moreMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setChapterMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setChapterMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onEscape);
    };
  }, [chapterMenuOpen, moreMenuOpen]);

  // Initialize viewer once per mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    mountedSpecKeyRef.current = JSON.stringify(specRef.current);

    const viewer = new PopupBookViewer(canvas, specRef.current, {
      editable,
      startCovered,
      deterministic: recordMode,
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
        soundRef.current?.playChime();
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
  }, [editable, startCovered, recordMode]);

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

  const handleToggleMusic = () => {
    setMusicOn((prev) => {
      const next = !prev;
      soundRef.current?.setMuted(!next);
      return next;
    });
  };

  const handlePrev = () => {
    setChapterMenuOpen(false);
    setMoreMenuOpen(false);
    if (coverState === 'front') return;
    soundRef.current?.playPageTurn();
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
    setMoreMenuOpen(false);
    if (coverState === 'back') return;
    soundRef.current?.playPageTurn();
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
    setMoreMenuOpen(false);
    soundRef.current?.playPageTurn();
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
        : isTouchDevice
          ? copy.hintSpreadTouch
          : copy.hintSpread;
  const pagerLabel =
    coverState === 'front'
      ? copy.frontCover
      : coverState === 'back'
        ? copy.backCover
        : `${String(chapterIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  const hasDesc = Boolean(currentChapter?.desc);
  const isNarrowStage = stageSize.w < 768;
  const reserveBottom =
    isNarrowStage && showStoryText && hasDesc ? (recordMode ? 124 : 210) : recordMode ? 48 : 120;
  const laidOutPins =
    showHotspotPins && !isClosed && showStoryText
      ? layoutPinLabels(pins, stageSize.w, stageSize.h, reserveBottom)
      : [];

  return (
    <div
      ref={stageRef}
      className={`@container overflow-hidden select-none ${
        recordMode ? 'fixed inset-0 z-[9999]' : 'relative h-full w-full'
      }`}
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
          {showStoryText ? (
            <>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {laidOutPins.map((pin) => {
                  const dist = Math.hypot(pin.labelX - pin.x, pin.labelY - pin.y);
                  if (dist <= 10) return null;
                  return (
                    <g key={`leader-${pin.key}`}>
                      <line
                        x1={pin.x}
                        y1={pin.y}
                        x2={pin.labelX}
                        y2={pin.labelY}
                        stroke="rgba(239, 208, 142, 0.45)"
                        strokeWidth="1"
                      />
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r="3"
                        fill="rgba(239, 208, 142, 0.9)"
                        stroke="rgba(22, 19, 16, 0.75)"
                        strokeWidth="1"
                      />
                    </g>
                  );
                })}
              </svg>
              {laidOutPins.map((pin) => (
                <button
                  key={pin.key}
                  type="button"
                  aria-label={pin.title}
                  style={{ left: `${pin.labelX}px`, top: `${pin.labelY}px` }}
                  onMouseEnter={() => viewerRef.current?.setHighlightedLayer(pin.layerId)}
                  onMouseLeave={() => viewerRef.current?.setHighlightedLayer(null)}
                  onClick={() => {
                    const ch = spec.chapters[pin.chapterIndex];
                    const layer = ch?.layers.find((l) => l.id === pin.layerId);
                    if (!layer) return;
                    if (editable) {
                      onSelectLayer?.(layer.id, pin.chapterIndex);
                    } else if (layer.hotspot) {
                      soundRef.current?.playChime();
                      setHotspotModal({ hotspot: layer.hotspot, layer, chapterTitle: ch.title });
                    }
                  }}
                  className={`pointer-events-auto absolute inline-flex max-w-[128px] -translate-x-1/2 -translate-y-1/2 items-center truncate rounded-lg border px-2 py-1 text-[11px] leading-none font-medium backdrop-blur-sm transition-[background-color,border-color,color] duration-150 ${
                    pin.highlighted
                      ? 'z-20 border-[#ffe3a8] bg-[#9e3628]/92 text-[#fff6e6]'
                      : 'border-[#efd08e]/35 bg-[#161310]/86 text-[#f7ebd3] hover:z-20 hover:border-[#efd08e]/75 hover:bg-[#2a2118]/92'
                  }`}
                >
                  <span className="truncate">{pin.title}</span>
                </button>
              ))}
            </>
          ) : (
            pins.map(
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
                        soundRef.current?.playChime();
                        setHotspotModal({ hotspot: layer.hotspot, layer, chapterTitle: ch.title });
                      }
                    }}
                    className={`group pointer-events-auto absolute inline-flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-[transform,background-color,border-color,opacity] duration-150 ${
                      pin.highlighted
                        ? 'z-20 h-6 border border-[#ffe3a8] bg-[#9e3628]/92 px-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.45)] backdrop-blur-md'
                        : 'h-3 w-3 border border-[#fff8e6]/85 bg-[#efd08e]/90 p-0 shadow-[0_0_8px_rgba(239,208,142,0.85)] hover:z-20 hover:h-6 hover:w-auto hover:border-[#ffe3a8] hover:bg-[#9e3628]/92 hover:px-2.5 hover:shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:backdrop-blur-md'
                    }`}
                  >
                    {pin.highlighted && <span className="mr-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ffe3a8]" />}
                    <span
                      className={`overflow-hidden whitespace-nowrap text-[11px] font-medium text-[#fff6e6] transition-opacity ${
                        pin.highlighted
                          ? 'max-w-[140px] opacity-100'
                          : 'max-w-0 opacity-0 group-hover:max-w-[140px] group-hover:opacity-100'
                      }`}
                    >
                      {pin.title}
                    </span>
                  </button>
                ),
            )
          )}
        </div>
      )}

      {/* Floating overlay (avoids editor drawers via insets) */}
      <div
        className="@container pointer-events-none absolute inset-y-0 z-20 transition-[left,right] duration-300"
        style={{ left: insetLeft, right: insetRight }}
      >
        {/* Top row */}
        {!recordMode && (
        <div className="flex items-start justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] @md:gap-3 @md:px-5 @md:pt-4">
          <div className="pointer-events-auto flex min-w-0 items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                title={copy.back}
                aria-label={copy.back}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f3e6cb]/15 bg-[#161310]/78 text-[#f3e6cb] backdrop-blur-md transition-colors hover:border-[#efd08e]/50 hover:text-[#efd08e] @md:h-9 @md:w-9"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            {!isClosed && (
              <span className="truncate font-serif text-[17px] font-medium tracking-wide text-[#f3e6cb] [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] @max-md:hidden">
                {spec.title}
              </span>
            )}
          </div>

          <div
            ref={toolbarRef}
            role="toolbar"
            aria-label={copy.readerToolbarAria}
            className="pointer-events-auto flex shrink-0 items-center gap-1.5 @md:items-start @md:gap-2"
          >
            <button
              type="button"
              aria-pressed={musicOn}
              onClick={handleToggleMusic}
              title={musicOn ? copy.musicOn : copy.musicOff}
              aria-label={musicOn ? copy.musicOn : copy.musicOff}
              className={`${glassBtn} w-10 justify-center px-0 @md:w-9 ${
                musicOn ? 'border-[#efd08e]/45 text-[#efd08e]' : ''
              }`}
            >
              {musicOn ? (
                <Volume2 className="h-4 w-4 @md:h-3.5 @md:w-3.5" />
              ) : (
                <VolumeX className="h-4 w-4 @md:h-3.5 @md:w-3.5" />
              )}
            </button>
            {!isClosed && (
              <button
                type="button"
                aria-pressed={showStoryText}
                onClick={() => setShowStoryText((v) => !v)}
                title={showStoryText ? copy.hideText : copy.showText}
                aria-label={showStoryText ? copy.hideText : copy.showText}
                className={`${glassBtn} px-2.5 @md:px-3 ${
                  showStoryText ? 'border-[#efd08e]/50 bg-[#d4a353]/18 text-[#efd08e]' : ''
                }`}
              >
                <Captions className="h-4 w-4 shrink-0 @md:h-3.5 @md:w-3.5" />
                <span className="max-[369px]:hidden @xl:hidden">{copy.textToggle}</span>
                <span className="hidden @xl:inline">{copy.textToggleLong}</span>
              </button>
            )}
            {toolbarExtra}
            {!isClosed && (
              <>
                <button
                  type="button"
                  aria-pressed={showHotspotPins}
                  onClick={() => setShowHotspotPins((v) => !v)}
                  title={showHotspotPins ? copy.hidePins : copy.showPins}
                  aria-label={showHotspotPins ? copy.hidePins : copy.showPins}
                  className={`${glassBtn} @max-md:hidden @max-xl:w-9 @max-xl:justify-center @max-xl:px-0 ${
                    showHotspotPins ? 'border-[#efd08e]/45 text-[#efd08e]' : ''
                  }`}
                >
                  {showHotspotPins ? <MapPin className="h-4 w-4" /> : <MapPinOff className="h-4 w-4" />}
                  <span className="@max-xl:hidden">{copy.pins}</span>
                </button>
                <button
                  type="button"
                  onClick={() => viewerRef.current?.resetView()}
                  title={copy.resetView}
                  aria-label={copy.resetView}
                  className={`${glassBtn} @max-md:hidden @max-xl:w-9 @max-xl:justify-center @max-xl:px-0`}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="@max-xl:hidden">{copy.resetView}</span>
                </button>
              </>
            )}
            {(!isClosed || toolbarOverflowExtra) && (
              <div className="relative @md:hidden">
                <button
                  type="button"
                  aria-label={copy.moreActions}
                  aria-haspopup="menu"
                  aria-expanded={moreMenuOpen}
                  onClick={() => {
                    setChapterMenuOpen(false);
                    setMoreMenuOpen((v) => !v);
                  }}
                  className={`${glassBtn} w-10 justify-center px-0`}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
                {moreMenuOpen && (
                  <div
                    role="menu"
                    aria-label={copy.moreActions}
                    className="absolute top-full right-0 z-30 mt-2 w-52 overflow-hidden rounded-xl border border-[#f3e6cb]/15 bg-[#161310]/95 p-1.5 backdrop-blur-md"
                  >
                    {!isClosed && (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowHotspotPins((v) => !v);
                            setMoreMenuOpen(false);
                          }}
                          className={overflowItemBtn}
                        >
                          {showHotspotPins ? (
                            <MapPinOff className="h-4 w-4 shrink-0 text-[#f3e6cb]/70" />
                          ) : (
                            <MapPin className="h-4 w-4 shrink-0 text-[#efd08e]" />
                          )}
                          <span>{showHotspotPins ? copy.hidePins : copy.showPins}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            viewerRef.current?.resetView();
                            setMoreMenuOpen(false);
                          }}
                          className={overflowItemBtn}
                        >
                          <RotateCcw className="h-4 w-4 shrink-0 text-[#f3e6cb]/70" />
                          <span>{copy.resetView}</span>
                        </button>
                      </>
                    )}
                    {toolbarOverflowExtra && (
                      <div
                        onClick={() => setMoreMenuOpen(false)}
                        className="flex flex-col"
                      >
                        {!isClosed && <div className="my-1 h-px bg-[#f3e6cb]/10" />}
                        {toolbarOverflowExtra}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {!isClosed && (
              <div className="relative @max-md:-mt-3 @md:-mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setChapterMenuOpen((v) => !v);
                  }}
                  aria-expanded={chapterMenuOpen}
                  className="inline-flex items-center gap-1.5 bg-[#9e3628] px-3 pt-4 pb-3.5 text-xs font-medium text-[#fff6e6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:bg-[#b23f2f] @md:px-3.5 @md:pt-6 @md:pb-4"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)' }}
                >
                  <List className="h-4 w-4 @md:h-3.5 @md:w-3.5" />
                  <span>{copy.chapters}</span>
                </button>
                {chapterMenuOpen && (
                  <div className="absolute top-full right-0 z-30 mt-2 max-h-[60dvh] w-60 overflow-y-auto rounded-xl border border-[#f3e6cb]/15 bg-[#161310]/95 p-1.5 backdrop-blur-md">
                    <button
                      type="button"
                      onClick={() => {
                        setChapterMenuOpen(false);
                        viewerRef.current?.closeToFront();
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#f3e6cb]/85 transition-colors hover:bg-white/5 hover:text-[#efd08e]"
                    >
                      <BookOpen className="h-4 w-4 shrink-0 text-[#efd08e]/80" />
                      <span className="font-serif text-[13px]">{copy.frontCover}</span>
                    </button>
                    <div className="my-1 h-px bg-[#f3e6cb]/10" />
                    {spec.chapters.map((ch, idx) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => jumpTo(idx)}
                        className={`flex min-h-[40px] w-full items-baseline gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                          idx === chapterIdx
                            ? 'bg-[#d4a353]/18 text-[#efd08e]'
                            : 'text-[#f3e6cb]/85 hover:bg-white/5'
                        }`}
                      >
                        <span className="font-mono text-[10px] tabular-nums opacity-70">{String(idx + 1).padStart(2, '0')}</span>
                        <span className="truncate font-serif text-[13px]">{ch.title}</span>
                      </button>
                    ))}
                    <div className="my-1 h-px bg-[#f3e6cb]/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setChapterMenuOpen(false);
                        viewerRef.current?.closeToBack();
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#f3e6cb]/85 transition-colors hover:bg-white/5 hover:text-[#efd08e]"
                    >
                      <BookOpen className="h-4 w-4 shrink-0 text-[#efd08e]/80" />
                      <span className="font-serif text-[13px]">{copy.closeBack}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        )}

        {/* Chapter heading */}
        {currentChapter && !isClosed && (
          <div className={`${recordMode ? 'px-7 pt-7' : 'mt-3 px-4'} max-w-[min(640px,88%)] [text-shadow:0_2px_14px_rgba(0,0,0,0.55)] @md:mt-2 @md:max-w-[min(640px,70%)] ${recordMode ? '@md:px-7 @md:pt-7' : '@md:px-5'}`}>
            {currentChapter.kicker && (
              <div className="mb-1.5 flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[#efd08e]">
                <span className="h-px w-6 shrink-0 bg-[#efd08e]/65" />
                <span className="truncate tabular-nums">{currentChapter.kicker}</span>
              </div>
            )}
            <h2
              className="font-serif leading-tight font-medium text-[#fbf1dc] [text-wrap:balance]"
              style={{ fontSize: 'clamp(22px, 3.4cqw, 40px)' }}
            >
              {currentChapter.title}
            </h2>
            {currentChapter.place && (
              <div
                className="mt-1 font-serif font-normal text-[#f3e6cb]/75"
                style={{ fontSize: 'clamp(13px, 1.5cqw, 17px)' }}
              >
                {currentChapter.place}
              </div>
            )}
          </div>
        )}

        {/* Bottom-left chapter intro (desktop) */}
        {showStoryText && currentChapter?.desc && !isClosed && (
          <div
            className={`absolute [text-shadow:0_2px_12px_rgba(0,0,0,0.6)] @max-3xl:hidden ${
              recordMode
                ? 'bottom-7 left-7 max-w-[min(460px,44%)]'
                : 'bottom-5 left-5 max-w-[min(440px,42%)]'
            }`}
          >
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] tracking-[0.08em] text-[#efd08e]">
              <Feather className="h-3.5 w-3.5" />
              <span>{copy.chapterLabel}</span>
            </div>
            <p
              className={`font-serif leading-relaxed text-[#f6ead2]/90 [text-wrap:pretty] ${
                recordMode ? 'text-[14px]' : 'line-clamp-4 text-[15px]'
              }`}
            >
              {currentChapter.desc}
            </p>
          </div>
        )}

        {/* Mobile chapter story card (above bottom pager) */}
        {showStoryText && currentChapter?.desc && !isClosed && (
          <div
            className={`pointer-events-auto absolute left-1/2 w-[min(360px,calc(100%-24px))] -translate-x-1/2 rounded-xl border border-[#f3e6cb]/12 bg-[#161310]/82 px-3.5 py-2.5 backdrop-blur-md @3xl:hidden ${
              recordMode
                ? 'bottom-6'
                : 'bottom-[calc(max(0.875rem,env(safe-area-inset-bottom))+104px)]'
            }`}
          >
            <p className="max-h-[72px] overflow-y-auto font-serif text-[13px] leading-relaxed text-[#f6ead2]/92 [text-wrap:pretty]">
              {currentChapter.desc}
            </p>
          </div>
        )}

        {/* Bottom-right pager (always visible across front cover, pages, and back cover) */}
        {!recordMode && (
        <div className="pointer-events-auto absolute right-5 bottom-[max(0.875rem,env(safe-area-inset-bottom))] w-[min(360px,calc(100%-24px))] rounded-2xl border border-[#f3e6cb]/12 bg-[#161310]/82 px-3.5 py-2.5 backdrop-blur-md @md:w-[min(340px,calc(100%-40px))] @max-5xl:right-1/2 @max-5xl:translate-x-1/2">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#f3e6cb]/65">
            <span className="truncate">{pagerHint}</span>
            <span className="shrink-0 pl-2 text-[#efd08e] tabular-nums">{pagerLabel}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrev}
              disabled={coverState === 'front'}
              title={prevLabel}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f3e6cb]/18 text-[#f3e6cb] transition-colors hover:border-[#efd08e]/60 hover:text-[#efd08e] disabled:opacity-30 @md:h-8 @md:w-8"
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
              <div className="mt-1.5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => viewerRef.current?.closeToFront()}
                  className={`text-[11px] leading-none transition-colors ${
                    coverState === 'front'
                      ? 'font-medium text-[#efd08e]'
                      : 'text-[#f3e6cb]/55 hover:text-[#efd08e]'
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
                  className={`text-[11px] leading-none transition-colors ${
                    coverState === 'back'
                      ? 'font-medium text-[#efd08e]'
                      : 'text-[#f3e6cb]/55 hover:text-[#efd08e]'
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
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f3e6cb]/18 text-[#f3e6cb] transition-colors hover:border-[#efd08e]/60 hover:text-[#efd08e] disabled:opacity-30 @md:h-8 @md:w-8"
              aria-label={nextLabel}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        )}

        {/* Closed front cover gate */}
        {coverState === 'front' && (
          <>
            {!recordMode && (
            <div className="absolute inset-x-0 top-6 px-6 text-center @max-5xl:top-[calc(max(0.75rem,env(safe-area-inset-top))+56px)]">
              <p
                className="font-serif text-[#f6e3b4] [text-wrap:balance] [text-shadow:0_2px_12px_rgba(0,0,0,0.5)]"
                style={{ fontSize: 'clamp(18px, 2.6cqw, 30px)' }}
              >
                {spec.subtitle || spec.title}
              </p>
            </div>
            )}
            {!recordMode && (
            <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 @max-5xl:bottom-[calc(max(0.875rem,env(safe-area-inset-bottom))+108px)]">
              <button
                type="button"
                onClick={() => {
                  soundRef.current?.playPageTurn();
                  viewerRef.current?.openCover();
                }}
                className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#efd08e]/35 bg-[#9e3628] px-6 py-2.5 font-serif text-[15px] font-medium tracking-[0.04em] text-[#fff6e6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:bg-[#b23f2f]"
              >
                <BookOpen className="h-4 w-4 text-[#ffe3a8]" />
                {copy.openBook}
              </button>
              <span className="font-serif text-[11px] text-[#f3e6cb]/55 @max-5xl:hidden">
                {copy.frontFooter}
              </span>
            </div>
            )}
          </>
        )}

        {/* Closed back cover gate */}
        {coverState === 'back' && (
          <>
            <div className="absolute inset-x-0 top-6 px-6 text-center @max-5xl:top-[calc(max(0.75rem,env(safe-area-inset-top))+56px)]">
              <div className="mb-1 font-mono text-[11px] tracking-[0.12em] text-[#efd08e]">
                {copy.backEyebrow}
              </div>
              <p
                className="font-serif text-[#f6e3b4] [text-wrap:balance] [text-shadow:0_2px_12px_rgba(0,0,0,0.5)]"
                style={{ fontSize: 'clamp(18px, 2.4cqw, 28px)' }}
              >
                {spec.title}
              </p>
            </div>
            {!recordMode && (
            <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 @max-5xl:bottom-[calc(max(0.875rem,env(safe-area-inset-bottom))+108px)]">
              <div className="pointer-events-auto flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundRef.current?.playPageTurn();
                    viewerRef.current?.openCover();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#efd08e]/35 bg-[#9e3628] px-5 py-2.5 font-serif text-[14px] font-medium text-[#fff6e6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:bg-[#b23f2f]"
                >
                  <BookOpen className="h-4 w-4 text-[#ffe3a8]" />
                  {copy.backToLast}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundRef.current?.playPageTurn();
                    viewerRef.current?.closeToFront(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#f3e6cb]/18 bg-[#161310]/80 px-4 py-2.5 text-xs text-[#f3e6cb] backdrop-blur-md transition-colors hover:border-[#efd08e]/50 hover:text-[#efd08e]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {copy.backToFront}
                </button>
              </div>
              <span className="font-serif text-[11px] text-[#f3e6cb]/55 @max-5xl:hidden">
                {copy.backFooter}
              </span>
            </div>
            )}
          </>
        )}
      </div>

      {/* Hotspot story modal (reader mode) */}
      {hotspotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => setHotspotModal(null)}
        >
          <div
            className="relative max-h-[82dvh] w-full max-w-md overflow-y-auto rounded-2xl border-2 border-[#bfa57a] bg-[#f2e4c6] p-5 text-[#271f17] sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setHotspotModal(null)}
              aria-label={copy.closeModal}
              className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#271f17]/15 bg-[#271f17]/5 text-[#271f17] transition-colors hover:bg-[#9e3628]/15 hover:text-[#9e3628]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mb-1 pr-10 text-[11px] font-medium tracking-[0.06em] text-[#9e3628]">
              {hotspotModal.chapterTitle} · {copy.hotspotKind}
            </div>
            <h3 className="mb-2.5 pr-8 font-serif text-xl font-medium text-[#271f17] [text-wrap:balance]">{hotspotModal.hotspot.title}</h3>
            <p className="mb-3.5 text-sm leading-relaxed text-[#3a3025] [text-wrap:pretty]">{hotspotModal.hotspot.body}</p>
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
