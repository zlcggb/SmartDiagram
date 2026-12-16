import { useEffect, useId, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  CaseCamera,
  CaseFrameMotion,
  CaseTone,
} from '../lib/caseMotions/index.ts';
import type { CaseFrameAspect, CaseStory, CaseStoryFrame } from '../lib/caseStories';
import { hasPixelScene, PixelDynamicScene } from './pixelScenes';
import { RoughBracket, RoughStructuredCopy } from './RoughNotePrimitives';

interface CaseStoryDeckProps {
  title: string;
  stories: CaseStory[];
}

type FrameTone = NonNullable<CaseStoryFrame['tone']>;

const CAPTION_TONES = {
  neutral: 'text-slate-600',
  problem: 'text-rose-700',
  solution: 'text-emerald-800',
};

const TONE_PALETTE: Record<
  CaseTone,
  {
    hex: string;
    boxFill: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
  }
> = {
  blue: {
    hex: '#0071e3',
    boxFill: 'rgba(0, 113, 227, 0.09)',
    badgeBg: 'bg-sky-50/95',
    badgeBorder: 'border-sky-200',
    badgeText: 'text-[#005bb5]',
  },
  teal: {
    hex: '#0f766e',
    boxFill: 'rgba(15, 118, 110, 0.09)',
    badgeBg: 'bg-teal-50/95',
    badgeBorder: 'border-teal-200',
    badgeText: 'text-teal-800',
  },
  amber: {
    hex: '#d97706',
    boxFill: 'rgba(217, 119, 6, 0.1)',
    badgeBg: 'bg-amber-50/95',
    badgeBorder: 'border-amber-200',
    badgeText: 'text-amber-800',
  },
  green: {
    hex: '#16a34a',
    boxFill: 'rgba(22, 163, 74, 0.09)',
    badgeBg: 'bg-emerald-50/95',
    badgeBorder: 'border-emerald-200',
    badgeText: 'text-emerald-800',
  },
  red: {
    hex: '#dc2626',
    boxFill: 'rgba(220, 38, 38, 0.09)',
    badgeBg: 'bg-rose-50/95',
    badgeBorder: 'border-rose-200',
    badgeText: 'text-rose-700',
  },
};

const ARROW_BUTTON =
  'grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:cursor-default disabled:text-slate-300 disabled:hover:bg-white';

const TICK_MS = 80;

interface ComputedCamera {
  s: number;
  tx: number;
  ty: number;
  transform: string;
}

function resolveCamera(
  camera: CaseCamera | undefined,
  fallbackFocus: CaseStoryFrame['focus'],
): ComputedCamera {
  const effective: CaseCamera = camera ?? (
    fallbackFocus === 'left'
      ? { scale: 1.18, x: 26, y: 50 }
      : fallbackFocus === 'right'
        ? { scale: 1.18, x: 74, y: 50 }
        : fallbackFocus === 'detail'
          ? { scale: 1.09, x: 50, y: 50 }
          : { scale: 1, x: 50, y: 50 }
  );

  const s = Math.max(1, effective.scale);
  if (s <= 1.001) {
    return { s: 1, tx: 0, ty: 0, transform: 'translate3d(0%, 0%, 0) scale(1)' };
  }
  const maxShift = 50 * (s - 1);
  const rawTx = (50 - effective.x) * (s - 1) * 1.35;
  const rawTy = (50 - effective.y) * (s - 1) * 1.35;
  const tx = Math.max(-maxShift, Math.min(maxShift, rawTx));
  const ty = Math.max(-maxShift, Math.min(maxShift, rawTy));
  return {
    s,
    tx,
    ty,
    transform: `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${s.toFixed(3)})`,
  };
}

function projectPoint(x: number, y: number, cam: ComputedCamera): { x: number; y: number } {
  const px = 50 + (x - 50) * cam.s + cam.tx;
  const py = 50 + (y - 50) * cam.s + cam.ty;
  return {
    x: Math.max(6, Math.min(94, px)),
    y: Math.max(8, Math.min(92, py)),
  };
}

function getCalloutAnchorRatio(x: number): number {
  if (x <= 26) return 0.14;
  if (x >= 74) return 0.86;
  return 0.5;
}

function getCalloutTransform(x: number): string {
  const ratio = Math.round(getCalloutAnchorRatio(x) * 100);
  return `translate(-${ratio}%, -50%)`;
}

interface ProjectedCallout {
  label: string;
  tone: CaseTone;
  ax: number;
  ay: number;
  lx: number;
  ly: number;
}

interface BoxRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function estimateCalloutRect(
  lx: number,
  ly: number,
  label: string,
  stageW: number,
  stageH: number,
  isModal: boolean,
): { rect: BoxRect; wPct: number; hPct: number } {
  const fontPx = isModal ? 12 : 10.5;
  const maxPillPx = isModal ? 240 : Math.min(220, stageW * 0.56);
  const rawPx = label.length * fontPx + 26;
  const lines = rawPx > maxPillPx ? 2 : 1;
  const pillW = Math.min(rawPx, maxPillPx);
  const pillH = lines === 2 ? (isModal ? 38 : 32) : (isModal ? 26 : 22);
  const wPct = (pillW / stageW) * 100;
  const hPct = (pillH / stageH) * 100;
  const ratio = getCalloutAnchorRatio(lx);
  return {
    wPct,
    hPct,
    rect: {
      left: lx - wPct * ratio,
      right: lx + wPct * (1 - ratio),
      top: ly - hPct / 2,
      bottom: ly + hPct / 2,
    },
  };
}

function rectsOverlap(a: BoxRect, b: BoxRect, padX = 2, padY = 2.5): boolean {
  return !(
    a.right + padX <= b.left ||
    b.right + padX <= a.left ||
    a.bottom + padY <= b.top ||
    b.bottom + padY <= a.top
  );
}

function clampCalloutPosition(
  lx: number,
  ly: number,
  label: string,
  stageW: number,
  stageH: number,
  isModal: boolean,
): { lx: number; ly: number } {
  const { wPct, hPct } = estimateCalloutRect(lx, ly, label, stageW, stageH, isModal);
  const ratio = getCalloutAnchorRatio(lx);
  const minX = Math.max(6, wPct * ratio + 3);
  const maxX = Math.min(94, 100 - wPct * (1 - ratio) - 3);
  let nx = Math.max(minX, Math.min(maxX, lx));
  let ny = Math.max(hPct / 2 + 4, Math.min(100 - hPct / 2 - 5, ly));

  // 避开右上角缩放按钮（非 modal）与左下角页码角标
  const { rect } = estimateCalloutRect(nx, ny, label, stageW, stageH, isModal);
  if (!isModal && rect.right > 86 && rect.top < 17) {
    ny = Math.max(ny, 17 + hPct / 2 + 1.5);
  }
  if (rect.left < 20 && rect.bottom > 83) {
    ny = Math.min(ny, 83 - hPct / 2 - 1.5);
  }
  nx = Math.max(minX, Math.min(maxX, nx));
  ny = Math.max(hPct / 2 + 4, Math.min(100 - hPct / 2 - 5, ny));
  return { lx: nx, ly: ny };
}

function resolveCalloutCollisions(
  items: ProjectedCallout[],
  stageW: number,
  stageH: number,
  isModal: boolean,
  initialBlockers: BoxRect[] = [],
): ProjectedCallout[] {
  const placed: ProjectedCallout[] = [];
  const placedRects: BoxRect[] = [...initialBlockers];

  for (const item of items) {
    let { lx, ly } = clampCalloutPosition(item.lx, item.ly, item.label, stageW, stageH, isModal);
    let est = estimateCalloutRect(lx, ly, item.label, stageW, stageH, isModal);

    // 若与已放置胶囊重叠，尝试垂直错行（优先往画布内部或锚点另一侧移动）
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const hitIdx = placedRects.findIndex((r) => rectsOverlap(est.rect, r));
      if (hitIdx < 0) break;

      const blocker = placedRects[hitIdx];
      const step = est.hPct + 3.5;
      const pushDownY = blocker.bottom + est.hPct / 2 + 3.2;
      const pushUpY = blocker.top - est.hPct / 2 - 3.2;

      const canDown = pushDownY + est.hPct / 2 <= 94;
      const canUp = pushUpY - est.hPct / 2 >= 6;

      if (canDown && (!canUp || ly >= blocker.top || ly < 45)) {
        ly = Math.max(ly + step * 0.65, pushDownY);
      } else if (canUp) {
        ly = Math.min(ly - step * 0.65, pushUpY);
      } else {
        ly = Math.min(92 - est.hPct / 2, ly + step);
      }

      const clamped = clampCalloutPosition(lx, ly, item.label, stageW, stageH, isModal);
      lx = clamped.lx;
      ly = clamped.ly;
      est = estimateCalloutRect(lx, ly, item.label, stageW, stageH, isModal);
    }

    placed.push({ ...item, lx, ly });
    placedRects.push(est.rect);
  }

  return placed;
}

function getKenBurnsClass(playing: boolean, drift?: CaseCamera['drift']): string {
  if (!playing || drift === 'none') return '';
  if (drift === 'left') return 'learn-case-kb-left';
  if (drift === 'right') return 'learn-case-kb-right';
  return 'learn-case-kb-in';
}

function computeArrowCurve(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  vh: number,
) {
  const scaleY = vh / 100;
  const x1 = fromX * 10;
  const y1 = fromY * scaleY;
  const x2 = toX * 10;
  const y2 = toY * scaleY;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const arc = Math.max(36, Math.min(96, dist * 0.22));
  const cx = (x1 + x2) / 2;
  const rawCy = Math.min(y1, y2) - arc;
  const cy = rawCy < 34 ? Math.max(y1, y2) + Math.min(54, arc * 0.72) : rawCy;
  const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
  return { d, x1, y1, x2, y2, midX, midY };
}

function CaseImage({
  src,
  className,
  frameIndex = 0,
  animate = true,
}: {
  src: string;
  className: string;
  frameIndex?: number;
  animate?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (hasPixelScene(src)) {
    return (
      <PixelDynamicScene
        src={src}
        frameIndex={frameIndex}
        animate={animate}
        className={className}
      />
    );
  }
  if (failed) return null;

  return (
    <img
      alt=""
      src={src}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const FRAME_BADGE_TONE: Record<FrameTone, CaseTone> = {
  neutral: 'blue',
  problem: 'red',
  solution: 'green',
};

function MotionBadge({
  badge,
  tone = 'neutral',
  className = '',
}: {
  badge?: string;
  tone?: FrameTone;
  className?: string;
}) {
  if (!badge) return null;
  const palette = TONE_PALETTE[FRAME_BADGE_TONE[tone]];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${palette.badgeBg} ${palette.badgeBorder} ${palette.badgeText} ${className}`}
    >
      {badge}
    </span>
  );
}

interface CaseStageCanvasProps {
  src: string;
  aspect: CaseFrameAspect;
  frameIndex: number;
  totalFrames: number;
  focus: CaseStoryFrame['focus'];
  tone: CaseStoryFrame['tone'];
  motion?: CaseFrameMotion;
  playing: boolean;
  isModal?: boolean;
  onOpenZoom?: () => void;
}

function CaseStageCanvas({
  src,
  aspect,
  frameIndex,
  totalFrames,
  focus,
  tone,
  motion,
  playing,
  isModal = false,
  onOpenZoom,
}: CaseStageCanvasProps) {
  const uid = useId().replace(/:/g, '');
  const maskId = `learn-case-spot-${uid}`;
  const blurId = `learn-case-blur-${uid}`;
  const frameBoxRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({
    w: isModal ? 560 : 360,
    h: aspect === '1/1' ? (isModal ? 560 : 360) : (isModal ? 370 : 240),
  });

  useEffect(() => {
    const el = frameBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspect, isModal]);

  const isSquare = aspect === '1/1';
  const vh = isSquare ? 1000 : 662;
  const scaleY = vh / 100;
  const cam = resolveCamera(motion?.camera, focus);
  const spotlight = motion?.spotlight;
  const focusBox = motion?.focusBox;
  const arrow = motion?.arrow;
  const callouts = motion?.callouts ?? [];

  const defaultTone: CaseTone =
    tone === 'problem' ? 'red' : tone === 'solution' ? 'green' : 'blue';
  const kbClass = getKenBurnsClass(playing, motion?.camera?.drift);

  const rawProjectedCallouts: ProjectedCallout[] = callouts.map((item) => {
    const anchor = projectPoint(item.x, item.y, cam);
    const rawLabelX = item.labelX ?? item.x;
    const rawLabelY = item.labelY ?? (item.y > 52 ? item.y - 16 : item.y + 16);
    const labelPos = projectPoint(rawLabelX, rawLabelY, cam);
    return {
      label: item.label,
      tone: item.tone ?? defaultTone,
      ax: anchor.x,
      ay: anchor.y,
      lx: labelPos.x,
      ly: labelPos.y,
    };
  });

  const arrowBlockers: BoxRect[] = [];
  let projectedArrowBadge: { x: number; y: number; label: string; color: string } | null = null;
  if (arrow?.label) {
    const curve = computeArrowCurve(arrow.fromX, arrow.fromY, arrow.toX, arrow.toY, vh);
    const arrowMid = projectPoint(curve.midX / 10, curve.midY / scaleY, cam);
    const aw = Math.min(50, ((arrow.label.length * 11 + 24) / stageSize.w) * 100);
    const ah = (24 / stageSize.h) * 100;
    const clampedAx = Math.max(aw / 2 + 4, Math.min(100 - aw / 2 - 4, arrowMid.x));
    const clampedAy = Math.max(ah / 2 + 4, Math.min(100 - ah / 2 - 4, arrowMid.y));
    projectedArrowBadge = {
      x: clampedAx,
      y: clampedAy,
      label: arrow.label,
      color: TONE_PALETTE[arrow.tone ?? defaultTone].hex,
    };
    arrowBlockers.push({
      left: clampedAx - aw / 2,
      right: clampedAx + aw / 2,
      top: clampedAy - ah / 2,
      bottom: clampedAy + ah / 2,
    });
  }

  let projectedFocusBadge: { x: number; y: number; label: string; color: string } | null = null;
  if (focusBox?.label) {
    const rawBoxLeft = Math.max(4, focusBox.x - focusBox.w / 2 + 2);
    const rawBoxBottom = Math.min(95, focusBox.y + focusBox.h / 2 - 2);
    const projectedPos = projectPoint(rawBoxLeft, rawBoxBottom, cam);
    const fw = Math.min(44, ((focusBox.label.length * 10.5 + 18) / stageSize.w) * 100);
    const fh = (22 / stageSize.h) * 100;
    const safeX = Math.max(5, Math.min(100 - fw - 4, projectedPos.x));
    const safeY = Math.max(8, Math.min(82, projectedPos.y));
    projectedFocusBadge = {
      x: safeX,
      y: safeY,
      label: focusBox.label,
      color: TONE_PALETTE[focusBox.tone].hex,
    };
    arrowBlockers.push({
      left: safeX,
      right: safeX + fw,
      top: safeY - fh,
      bottom: safeY,
    });
  }

  const projectedCallouts = resolveCalloutCollisions(
    rawProjectedCallouts,
    stageSize.w,
    stageSize.h,
    isModal,
    arrowBlockers,
  );

  const frameStyle = isSquare
    ? isModal
      ? 'relative mx-auto aspect-square w-full max-w-[540px] overflow-hidden rounded-xl bg-slate-900/5 shadow-sm ring-1 ring-slate-900/10'
      : 'relative mx-auto aspect-square w-full max-w-[356px] @[720px]:max-w-[388px] overflow-hidden rounded-xl bg-slate-900/5 shadow-xs ring-1 ring-slate-900/10'
    : isModal
      ? 'relative mx-auto aspect-[758/502] w-full max-w-[820px] overflow-hidden rounded-xl bg-slate-100 shadow-sm ring-1 ring-slate-900/10'
      : 'relative aspect-[758/502] w-full overflow-hidden bg-slate-100';

  return (
    <div
      className={
        isSquare && !isModal
          ? 'relative flex items-center justify-center bg-gradient-to-br from-slate-100/90 via-slate-50 to-slate-200/60 p-2 @[720px]:min-h-[300px] @[720px]:p-3'
          : isModal
            ? 'relative flex items-center justify-center bg-slate-100/80 p-3 @[720px]:p-5'
            : 'relative flex items-center justify-center bg-slate-100'
      }
    >
      <div ref={frameBoxRef} className={frameStyle + ' select-none'}>
        {/* Layer 1: 运镜容器（同图切幕不卸载，平滑推拉摇移） */}
        <div
          className="learn-story-camera relative h-full w-full"
          style={{
            transformOrigin: '50% 50%',
            transform: cam.transform,
          }}
        >
          {/* 跨图切换时柔和淡入 + 播放态极轻呼吸漂移 */}
          <div
            key={`${src}-${playing ? frameIndex : 'idle'}`}
            className={`learn-case-shot relative h-full w-full ${kbClass}`}
          >
            <CaseImage key={src} src={src} frameIndex={frameIndex} animate className="block h-full w-full object-cover" />

            {/* 内层 SVG 特效：紧贴画面真实实体坐标 */}
            <svg
              viewBox={`0 0 1000 ${vh}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <filter id={blurId} x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="24" />
                </filter>
                {spotlight && (
                  <mask id={maskId}>
                    <rect x="0" y="0" width="1000" height={vh} fill="white" />
                    <g
                      className="learn-story-spotlight-pos"
                      style={{
                        transform: `translate(${(spotlight.x * 10).toFixed(1)}px, ${(spotlight.y * scaleY).toFixed(1)}px)`,
                      }}
                    >
                      <ellipse
                        cx={0}
                        cy={0}
                        rx={spotlight.rx * 10}
                        ry={spotlight.ry * scaleY}
                        fill="black"
                        filter={`url(#${blurId})`}
                      />
                    </g>
                  </mask>
                )}
              </defs>

              {/* 1. 柔和聚光灯暗场遮罩 */}
              {spotlight && (
                <rect
                  x="0"
                  y="0"
                  width="1000"
                  height={vh}
                  fill="rgba(15, 23, 42, 0.34)"
                  mask={`url(#${maskId})`}
                />
              )}

              {/* 2. 重点框选（红框警示 / 绿框验收 / 蓝框亮点） */}
              {focusBox && (() => {
                const palette = TONE_PALETTE[focusBox.tone];
                const bw = focusBox.w * 10;
                const bh = focusBox.h * scaleY;
                const bx = focusBox.x * 10 - bw / 2;
                const by = focusBox.y * scaleY - bh / 2;

                return (
                  <g key={`box-${frameIndex}`} className="learn-story-pulse">
                    <rect
                      x={bx}
                      y={by}
                      width={bw}
                      height={bh}
                      rx="14"
                      fill={palette.boxFill}
                      stroke={palette.hex}
                      strokeWidth="3"
                      strokeDasharray={focusBox.tone === 'red' ? '9 6' : '12 5'}
                    />
                  </g>
                );
              })()}

              {/* 3. 动态能量流向曲线 */}
              {arrow && (() => {
                const color = TONE_PALETTE[arrow.tone ?? defaultTone].hex;
                const { d, x1, y1, x2, y2 } = computeArrowCurve(
                  arrow.fromX,
                  arrow.fromY,
                  arrow.toX,
                  arrow.toY,
                  vh,
                );

                return (
                  <g key={`arrow-${frameIndex}`}>
                    <path d={d} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" opacity="0.18" />
                    <path
                      d={d}
                      fill="none"
                      stroke={color}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray="10 7"
                      className="learn-story-beam-line"
                    />
                    <circle cx={x1} cy={y1} r="4.5" fill={color} stroke="#ffffff" strokeWidth="1.5" />
                    <circle cx={x2} cy={y2} r="6.5" fill={color} opacity="0.28" className="learn-story-pulse" />
                    <circle cx={x2} cy={y2} r="4" fill={color} stroke="#ffffff" strokeWidth="1.5" />
                    <circle r="7.5" fill={color} opacity="0.32">
                      <animateMotion dur="1.7s" repeatCount="indefinite" path={d} />
                    </circle>
                    <circle r="4.5" fill="#ffffff" stroke={color} strokeWidth="2">
                      <animateMotion dur="1.7s" repeatCount="indefinite" path={d} />
                    </circle>
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>

        {/* Layer 2: 投影同步外层（1:1 锐利引线、呼吸靶心与中文标注胶囊） */}
        {projectedCallouts.length > 0 && (
          <>
            <svg
              viewBox={`0 0 1000 ${vh}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full"
              aria-hidden="true"
            >
              {projectedCallouts.map((item, idx) => {
                const color = TONE_PALETTE[item.tone].hex;
                const ax = item.ax * 10;
                const ay = item.ay * scaleY;
                const lx = item.lx * 10;
                const ly = item.ly * scaleY;
                const showStem = Math.hypot(lx - ax, ly - ay) > 18;

                return (
                  <g key={`callout-svg-${frameIndex}-${idx}`}>
                    {showStem && (
                      <line
                        x1={ax}
                        y1={ay}
                        x2={lx}
                        y2={ly}
                        stroke="#ffffff"
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                    )}
                    {showStem && (
                      <line
                        x1={ax}
                        y1={ay}
                        x2={lx}
                        y2={ly}
                        stroke={color}
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        strokeLinecap="round"
                      />
                    )}
                    <circle
                      cx={ax}
                      cy={ay}
                      r="10"
                      fill="none"
                      stroke={color}
                      strokeWidth="2.2"
                      className="learn-story-ripple"
                    />
                    <circle cx={ax} cy={ay} r="9" fill={color} opacity="0.22" />
                    <circle cx={ax} cy={ay} r="5" fill={color} stroke="#ffffff" strokeWidth="2" />
                  </g>
                );
              })}
            </svg>

            {projectedCallouts.map((item, idx) => {
              const color = TONE_PALETTE[item.tone].hex;
              return (
                <div
                  key={`callout-pill-${frameIndex}-${idx}-${item.label}`}
                  style={{
                    left: `${item.lx.toFixed(2)}%`,
                    top: `${item.ly.toFixed(2)}%`,
                    transform: getCalloutTransform(item.lx),
                    animationDelay: `${140 + idx * 110}ms`,
                  }}
                  className={`learn-case-callout-enter pointer-events-none absolute z-20 border border-white/25 bg-slate-950/88 shadow-[0_6px_18px_rgba(15,23,42,0.35)] backdrop-blur-xs ${
                    isModal
                      ? 'max-w-[240px] rounded-full px-2.5 py-1'
                      : 'max-w-[210px] rounded-full px-2 py-0.5'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full ring-2 ring-white/40"
                      style={{ backgroundColor: color }}
                    />
                    <span
                      className={`leading-tight font-semibold text-white ${
                        isModal ? 'text-[12px] whitespace-nowrap' : 'text-[10.5px] whitespace-nowrap'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* Layer 2 高清角标：focusBox 标签与 arrow 流动标签 */}
        {projectedFocusBadge && (
          <span
            key={`focus-badge-${frameIndex}-${projectedFocusBadge.label}`}
            style={{
              left: `${projectedFocusBadge.x.toFixed(2)}%`,
              top: `${projectedFocusBadge.y.toFixed(2)}%`,
              transform: 'translate(0, -100%)',
              backgroundColor: projectedFocusBadge.color,
            }}
            className="learn-case-caption-enter pointer-events-none absolute z-15 rounded-full px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap text-white shadow-sm"
          >
            {projectedFocusBadge.label}
          </span>
        )}

        {projectedArrowBadge && (
          <span
            key={`arrow-badge-${frameIndex}-${projectedArrowBadge.label}`}
            style={{
              left: `${projectedArrowBadge.x.toFixed(2)}%`,
              top: `${projectedArrowBadge.y.toFixed(2)}%`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: projectedArrowBadge.color,
            }}
            className="learn-case-caption-enter pointer-events-none absolute z-15 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold whitespace-nowrap text-white shadow-md ring-1 ring-white/30"
          >
            {projectedArrowBadge.label}
          </span>
        )}

        {onOpenZoom && !isModal && (
          <button
            type="button"
            onClick={onOpenZoom}
            aria-label="放大查看案例画面与标注"
            title="放大查看"
            className="absolute top-2.5 right-2.5 z-20 grid h-7 w-7 cursor-pointer place-items-center rounded-full border border-white/20 bg-slate-950/70 text-white shadow-sm backdrop-blur-xs transition hover:bg-slate-950/90"
          >
            <Expand aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}

        <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 rounded bg-slate-950/80 px-2 py-1 text-[11px] font-medium tabular-nums text-white backdrop-blur-xs">
          <span className="sr-only">第 </span>{frameIndex + 1}<span aria-hidden="true"> / </span>
          <span className="sr-only"> 幕，共 </span>{totalFrames}<span className="sr-only"> 幕</span>
        </span>
      </div>
    </div>
  );
}

function CaseStoryPlayer({ story }: { story: CaseStory }) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const dialogTitleId = useId();

  const frame = story.frames[frameIndex];
  const lastFrame = frameIndex === story.frames.length - 1;
  const duration = Math.max(4600, Math.ceil(frame.text.length / 7) * 1000);

  useEffect(() => {
    if (!playing) return;

    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      if (elapsed >= duration) {
        window.clearInterval(timer);
        setElapsedMs(0);
        if (lastFrame) {
          setPlaying(false);
        } else {
          setFrameIndex((prev) => prev + 1);
        }
        return;
      }
      setElapsedMs(elapsed);
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [duration, frameIndex, lastFrame, playing]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (zoomOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [zoomOpen]);

  function selectFrame(index: number) {
    setPlaying(false);
    setElapsedMs(0);
    setFrameIndex(index);
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      setElapsedMs(0);
      return;
    }
    setElapsedMs(0);
    if (lastFrame) setFrameIndex(0);
    setPlaying(true);
  }

  function isPointerOutsideDialog(e: React.PointerEvent<HTMLDialogElement>): boolean {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  }

  const focus = frame.focus ?? 'wide';
  const aspect = frame.aspect ?? '3/2';
  const canNavigate = story.frames.length > 1;
  const PlaybackIcon = playing ? Pause : lastFrame ? RotateCcw : Play;
  const progressPct = playing ? Math.min(1, elapsedMs / duration) : 0;
  const bracketTone =
    frame.tone === 'problem' ? 'coral' : frame.tone === 'solution' ? 'mint' : 'sky';
  const copyTone =
    frame.tone === 'problem' ? 'bad' : frame.tone === 'solution' ? 'good' : 'info';
  const noteCardToneClass =
    frame.tone === 'problem'
      ? 'border-rose-200/75 bg-rose-50/45'
      : frame.tone === 'solution'
        ? 'border-emerald-200/75 bg-emerald-50/40'
        : 'border-sky-200/75 bg-sky-50/40';

  return (
    <article className="learn-motion-stage overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className={frame.src ? 'grid @[720px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]' : undefined}>
        {frame.src && (
          <CaseStageCanvas
            src={frame.src}
            aspect={aspect}
            frameIndex={frameIndex}
            totalFrames={story.frames.length}
            focus={focus}
            tone={frame.tone}
            motion={frame.motion}
            playing={playing}
            onOpenZoom={() => setZoomOpen(true)}
          />
        )}

        <div className="learn-note-paper flex min-w-0 flex-col gap-3 border-t border-slate-100 bg-[#fffef9] p-4 @[720px]:border-t-0 @[720px]:border-l @[720px]:p-5">
          <h3 className="text-[15px] leading-snug font-semibold text-slate-900">{story.title}</h3>
          <div
            key={`caption-${frameIndex}`}
            aria-live={playing ? 'off' : 'polite'}
            className="learn-case-caption-enter space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <p className={'text-[12px] font-semibold ' + CAPTION_TONES[frame.tone ?? 'neutral']}>
                {frame.label}
              </p>
              <MotionBadge badge={frame.motion?.badge} tone={frame.tone} className="text-[10.5px]" />
            </div>
            <div
              className={`flex items-stretch gap-2 rounded-xl border px-3 py-2.5 text-[13px] leading-relaxed text-slate-700 ${noteCardToneClass}`}
            >
              <RoughBracket tone={bracketTone} />
              <div className="min-w-0 flex-1">
                <RoughStructuredCopy text={frame.text} tone={copyTone} compact />
              </div>
            </div>
          </div>
          {story.source && (
            <a
              href={story.source.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit max-w-full items-center gap-1.5 text-xs font-medium text-[#005bb5] hover:underline"
            >
              <span className="truncate">{story.source.label}</span>
              <ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0" />
            </a>
          )}
          {canNavigate && (
            <div className="mt-auto flex items-center gap-1.5 pt-1">
              <button
                type="button"
                aria-label="上一幕"
                disabled={frameIndex === 0}
                className={ARROW_BUTTON}
                onClick={() => selectFrame(frameIndex - 1)}
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={togglePlayback}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0071e3] px-3 text-[12px] font-semibold whitespace-nowrap text-white hover:bg-[#0063c7]"
              >
                <PlaybackIcon aria-hidden="true" className="h-3.5 w-3.5" />
                {playing ? '暂停' : lastFrame ? '重播' : '播放案例'}
              </button>
              <button
                type="button"
                aria-label="下一幕"
                disabled={lastFrame}
                className={ARROW_BUTTON}
                onClick={() => selectFrame(frameIndex + 1)}
              >
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {canNavigate && (
        <>
          <div className="h-[2.5px] w-full bg-slate-100">
            <div
              className="h-full origin-left bg-[#0071e3] transition-transform duration-100 ease-linear"
              style={{ transform: `scaleX(${progressPct})` }}
            />
          </div>
          <div role="group" aria-label="选择案例分幕" className="flex flex-wrap gap-1.5 border-t border-slate-200 bg-white px-3 py-2.5">
            {story.frames.map((item, index) => {
              const style = index === frameIndex
                ? 'bg-[#0071e3]/10 font-semibold text-[#005bb5]'
                : 'text-slate-600 hover:bg-slate-100';

              return (
                <button
                  type="button"
                  key={item.label}
                  aria-current={index === frameIndex || undefined}
                  onClick={() => selectFrame(index)}
                  className={'min-h-8 cursor-pointer rounded-md px-2.5 text-xs font-medium transition-colors ' + style}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {frame.src && (
        <dialog
          ref={dialogRef}
          aria-labelledby={dialogTitleId}
          onClose={() => setZoomOpen(false)}
          onPointerDown={(e) => {
            pressedOutsideRef.current = e.target === dialogRef.current && isPointerOutsideDialog(e);
          }}
          onPointerUp={(e) => {
            const shouldClose =
              pressedOutsideRef.current && e.target === dialogRef.current && isPointerOutsideDialog(e);
            pressedOutsideRef.current = false;
            if (shouldClose) setZoomOpen(false);
          }}
          className="learn-motion-stage learn-mermaid-dialog m-auto max-h-[92dvh] w-[min(94vw,960px)] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-0 shadow-2xl backdrop:bg-slate-900/55 backdrop:backdrop-blur-xs"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
            <h4 id={dialogTitleId} className="truncate text-[14px] font-semibold text-slate-900">
              {story.title} · {frame.label}
            </h4>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="关闭大图剧场"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[82dvh] overflow-y-auto bg-white">
            <CaseStageCanvas
              src={frame.src}
              aspect={aspect}
              frameIndex={frameIndex}
              totalFrames={story.frames.length}
              focus={focus}
              tone={frame.tone}
              motion={frame.motion}
              playing={playing}
              isModal
            />

            <div className="learn-note-paper space-y-3 border-t border-slate-100 bg-[#fffef9] px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={'text-[12.5px] font-semibold ' + CAPTION_TONES[frame.tone ?? 'neutral']}>
                    {frame.label}
                  </span>
                  <MotionBadge badge={frame.motion?.badge} tone={frame.tone} className="text-[11px]" />
                </div>

                {canNavigate && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="上一幕"
                      disabled={frameIndex === 0}
                      className={ARROW_BUTTON}
                      onClick={() => selectFrame(frameIndex - 1)}
                    >
                      <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={togglePlayback}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0071e3] px-3 text-[12px] font-semibold whitespace-nowrap text-white hover:bg-[#0063c7]"
                    >
                      <PlaybackIcon aria-hidden="true" className="h-3.5 w-3.5" />
                      {playing ? '暂停' : lastFrame ? '重播' : '播放案例'}
                    </button>
                    <button
                      type="button"
                      aria-label="下一幕"
                      disabled={lastFrame}
                      className={ARROW_BUTTON}
                      onClick={() => selectFrame(frameIndex + 1)}
                    >
                      <ChevronRight aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div
                className={`flex items-stretch gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-700 ${noteCardToneClass}`}
              >
                <RoughBracket tone={bracketTone} />
                <div className="min-w-0 flex-1">
                  <RoughStructuredCopy text={frame.text} tone={copyTone} compact />
                </div>
              </div>

              {canNavigate && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {story.frames.map((item, index) => (
                    <button
                      type="button"
                      key={`modal-frame-${item.label}`}
                      onClick={() => selectFrame(index)}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        index === frameIndex
                          ? 'bg-[#0071e3] text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </dialog>
      )}
    </article>
  );
}

export function CaseStoryDeck({ title, stories }: CaseStoryDeckProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const available = stories.filter((story) => story.frames.length > 0);
  const activeIndex = Math.min(selectedIndex, available.length - 1);
  const active = available[activeIndex];
  if (!active) return null;

  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-[16px] font-semibold text-slate-900">{title}</h2>
      {available.length > 1 && (
        <div role="group" aria-label={'选择' + title} className="flex flex-wrap gap-2">
          {available.map((story, index) => {
            const style = activeIndex === index
              ? 'border-[#0071e3]/50 bg-[#0071e3]/6 font-semibold text-[#004e98]'
              : 'border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-50';

            return (
              <button
                type="button"
                key={story.title + '-' + index}
                aria-pressed={activeIndex === index}
                onClick={() => setSelectedIndex(index)}
                className={'flex min-h-[56px] min-w-0 flex-1 basis-[190px] cursor-pointer items-center gap-2.5 rounded-lg border p-1.5 pr-3 text-left text-[12px] leading-snug ' + style}
              >
                {story.cover && (
                  <span className="aspect-[3/2] w-[60px] shrink-0 overflow-hidden rounded bg-slate-100">
                    <CaseImage key={story.cover} src={story.cover} animate={false} className="h-full w-full object-cover" />
                  </span>
                )}
                <span className="min-w-0 break-words">{story.title}</span>
              </button>
            );
          })}
        </div>
      )}
      <CaseStoryPlayer key={active.title + '-' + activeIndex} story={active} />
    </section>
  );
}
