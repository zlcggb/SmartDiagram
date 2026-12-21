import { useEffect, useId, useRef, useState } from 'react';
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Expand,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  StoryPinTone,
  VisualGlossaryItem,
  VisualIllustration,
  VisualStoryBeam,
  VisualStoryFrame,
  VisualStoryPin,
} from '../lib/types';
import { RoughBracket, RoughInlineText, RoughStructuredCopy } from './RoughNotePrimitives';

const MIN_FRAME_DURATION_MS = 5200;
const TICK_INTERVAL_MS = 100;

type PlaybackMode = 'playing' | 'selected' | 'paused';

function isSafeIllustrationSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/learn/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\');
  }
  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
  return false;
}

const PIN_TONE_STYLES: Record<
  StoryPinTone,
  {
    stroke: string;
    dot: string;
    activeBorder: string;
    activeBg: string;
    activeText: string;
    idleBorder: string;
    subText: string;
  }
> = {
  blue: {
    stroke: '#0071e3',
    dot: '#0071e3',
    activeBorder: 'border-[#0071e3] ring-2 ring-[#0071e3]/20',
    activeBg: 'bg-white',
    activeText: 'text-[#005bb5]',
    idleBorder: 'border-slate-300/90',
    subText: 'text-slate-600',
  },
  teal: {
    stroke: '#0f766e',
    dot: '#0f766e',
    activeBorder: 'border-[#0f766e] ring-2 ring-[#0f766e]/20',
    activeBg: 'bg-white',
    activeText: 'text-[#0f766e]',
    idleBorder: 'border-slate-300/90',
    subText: 'text-slate-600',
  },
  green: {
    stroke: '#16a34a',
    dot: '#16a34a',
    activeBorder: 'border-emerald-600 ring-2 ring-emerald-500/20',
    activeBg: 'bg-white',
    activeText: 'text-emerald-700',
    idleBorder: 'border-slate-300/90',
    subText: 'text-slate-600',
  },
  amber: {
    stroke: '#d97706',
    dot: '#d97706',
    activeBorder: 'border-amber-500 ring-2 ring-amber-400/25',
    activeBg: 'bg-white',
    activeText: 'text-amber-800',
    idleBorder: 'border-slate-300/90',
    subText: 'text-slate-600',
  },
  red: {
    stroke: '#dc2626',
    dot: '#dc2626',
    activeBorder: 'border-rose-500 ring-2 ring-rose-500/20',
    activeBg: 'bg-white',
    activeText: 'text-rose-700',
    idleBorder: 'border-slate-300/90',
    subText: 'text-slate-600',
  },
};

function computeBeamCurve(beam: VisualStoryBeam) {
  const x1 = beam.fromX * 10;
  const y1 = beam.fromY * 5.58;
  const x2 = beam.toX * 10;
  const y2 = beam.toY * 5.58;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const arc = Math.max(36, Math.min(92, dist * 0.24));
  const cx = (x1 + x2) / 2;
  const rawCy = Math.min(y1, y2) - arc;
  const cy = rawCy < 28 ? Math.max(y1, y2) + Math.min(54, arc * 0.7) : rawCy;
  const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
  return { d, x1, y1, x2, y2, midX, midY };
}

interface StoryCameraResolved {
  s: number;
  tx: number;
  ty: number;
  transform: string;
}

function resolveStoryCamera(camera?: VisualStoryFrame['camera']): StoryCameraResolved {
  const s = Math.max(1, camera?.scale ?? 1);
  if (s <= 1.001) {
    return { s: 1, tx: 0, ty: 0, transform: 'translate3d(0%, 0%, 0) scale(1)' };
  }
  const ox = camera?.originX ?? 50;
  const oy = camera?.originY ?? 50;
  const maxShift = 50 * (s - 1);
  const rawTx = (50 - ox) * (s - 1) * 1.35;
  const rawTy = (50 - oy) * (s - 1) * 1.35;
  const tx = Math.max(-maxShift, Math.min(maxShift, rawTx));
  const ty = Math.max(-maxShift, Math.min(maxShift, rawTy));
  return {
    s,
    tx,
    ty,
    transform: `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${s.toFixed(3)})`,
  };
}

function projectStoryPoint(
  x: number,
  y: number,
  cam: StoryCameraResolved,
): { x: number; y: number; inBounds: boolean } {
  const rawX = 50 + (x - 50) * cam.s + cam.tx;
  const rawY = 50 + (y - 50) * cam.s + cam.ty;
  const inBounds = rawX >= 4 && rawX <= 96 && rawY >= 5 && rawY <= 95;
  return {
    x: Math.max(7, Math.min(93, rawX)),
    y: Math.max(8, Math.min(92, rawY)),
    inBounds,
  };
}

function getSafePinTransform(px: number): string {
  if (px <= 28) return 'translate(-12%, -50%)';
  if (px >= 72) return 'translate(-88%, -50%)';
  return 'translate(-50%, -50%)';
}

function StoryDialogueBar({
  frame,
  compact = false,
}: {
  frame: VisualStoryFrame;
  compact?: boolean;
}) {
  const bubble = frame.bubble;
  if (!bubble) return null;

  const isBad = bubble.tone === 'bad';
  const isGood = bubble.tone === 'good';

  return (
    <div
      key={`${frame.id}-${bubble.speaker}`}
      className={`learn-story-bubble-enter flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-xl border px-3.5 py-2 ${
        isBad
          ? 'border-rose-200/90 bg-rose-50/55'
          : isGood
            ? 'border-emerald-200/90 bg-emerald-50/50'
            : 'border-[#0071e3]/25 bg-[#f4f9ff]'
      }`}
    >
      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={`text-[12px] font-bold ${
            isBad ? 'text-rose-700' : isGood ? 'text-emerald-700' : 'text-[#0071e3]'
          }`}
        >
          {bubble.speaker}
        </span>
        {bubble.statusTag && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${
              isBad
                ? 'bg-rose-100 text-rose-700'
                : isGood
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-[#0071e3]/12 text-[#0071e3]'
            }`}
          >
            {bubble.statusTag}
          </span>
        )}
      </div>

      <p className={`min-w-0 flex-1 font-medium text-slate-800 ${compact ? 'text-[12.5px]' : 'text-[13.5px]'}`}>
        “<RoughInlineText text={bubble.text} defaultTone={isBad ? 'coral' : isGood ? 'mint' : 'yellow'} />”
      </p>
    </div>
  );
}

interface StoryStageCanvasProps {
  src: string;
  alt: string;
  pins: VisualStoryPin[];
  currentFrame: VisualStoryFrame | null;
  animate: boolean;
  isLargeModal?: boolean;
  onImageError: () => void;
  onSelectPin: (pin: VisualStoryPin) => void;
}

function StoryStageCanvas({
  src,
  alt,
  pins,
  currentFrame,
  animate,
  isLargeModal = false,
  onImageError,
  onSelectPin,
}: StoryStageCanvasProps) {
  const uid = useId().replace(/:/g, '');
  const maskId = `learn-spot-mask-${uid}`;
  const blurId = `learn-spot-blur-${uid}`;

  const activeSet = new Set(currentFrame?.active_pin_ids ?? []);
  const hasActiveFilter = activeSet.size > 0;
  const isPanoramicAllActive = !hasActiveFilter || activeSet.size >= pins.length;
  const cam = resolveStoryCamera(currentFrame?.camera);
  const spotlight = currentFrame?.spotlight;
  const beams = currentFrame?.beams ?? [];
  const alertBox = currentFrame?.alert_box;

  const projectedPins = pins
    .map((pin) => {
      const isHighlighted = isPanoramicAllActive || activeSet.has(pin.id);
      const isFocusedPin = hasActiveFilter && activeSet.has(pin.id) && activeSet.size < pins.length;
      const anchor = projectStoryPoint(pin.x, pin.y, cam);
      const labelTarget = projectStoryPoint(pin.x, pin.labelY ?? pin.y, cam);
      return {
        pin,
        tone: PIN_TONE_STYLES[pin.tone ?? 'blue'],
        isHighlighted,
        isFocusedPin,
        anchor,
        labelPos: labelTarget,
      };
    })
    .filter((item) => item.isHighlighted || isPanoramicAllActive || (item.anchor.inBounds && item.labelPos.inBounds));

  const projectedAlertLabel = (() => {
    if (!alertBox?.label) return null;
    const bottomY = Math.min(94, alertBox.y + alertBox.h / 2 - 1);
    const pos = projectStoryPoint(alertBox.x, bottomY, cam);
    return {
      x: Math.max(14, Math.min(86, pos.x)),
      y: Math.max(12, Math.min(91, pos.y)),
      label: alertBox.label,
      isBad: alertBox.tone === 'bad',
    };
  })();

  const projectedBeamLabels = beams
    .map((beam, idx) => {
      if (!beam.label) return null;
      const { midX, midY } = computeBeamCurve(beam);
      const pos = projectStoryPoint(midX / 10, midY / 5.58, cam);
      return {
        key: `${currentFrame?.id ?? 'f'}-${idx}-${beam.label}`,
        x: Math.max(16, Math.min(84, pos.x)),
        y: Math.max(12, Math.min(90, pos.y)),
        label: beam.label,
        color: beam.color ?? '#0071e3',
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div
      className="relative aspect-[1400/781] w-full overflow-hidden bg-[#f8fafc] select-none"
    >
      {/* 镜头运镜容器：通过单一 translate3d + scale 矩阵保证四角永不露边并丝滑摇镜 */}
      <div
        className="learn-story-camera relative h-full w-full"
        style={{
          transformOrigin: '50% 50%',
          transform: cam.transform,
        }}
      >
        <img
          src={src}
          alt={alt}
          onError={onImageError}
          draggable={false}
          className="block h-full w-full object-cover"
        />

        {/* 内层纯图形特效（聚光灯 + 克制取景框 + 流光线条，不含任何缩小文字） */}
        <svg
          viewBox="0 0 1000 558"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <filter id={blurId} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="22" />
            </filter>
            {spotlight && (
              <mask id={maskId}>
                <rect x="0" y="0" width="1000" height="558" fill="white" />
                <g
                  className="learn-story-spotlight-pos"
                  style={{
                    transform: `translate(${(spotlight.x * 10).toFixed(1)}px, ${(spotlight.y * 5.58).toFixed(1)}px)`,
                  }}
                >
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={spotlight.rx * 10}
                    ry={spotlight.ry * 5.58}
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
              height="558"
              fill="rgba(15, 23, 42, 0.34)"
              mask={`url(#${maskId})`}
            />
          )}

          {/* 2. 克制细描边静态取景框（无闪烁） */}
          {alertBox && (() => {
            const w = alertBox.w * 10;
            const h = alertBox.h * 5.58;
            const x = alertBox.x * 10 - w / 2;
            const y = alertBox.y * 5.58 - h / 2;
            const isBad = alertBox.tone === 'bad';
            const strokeColor = isBad ? '#ef4444' : '#10b981';
            const fillColor = isBad ? 'rgba(239, 68, 68, 0.05)' : 'rgba(16, 185, 129, 0.06)';
            return (
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx="16"
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth="2.2"
                strokeDasharray={isBad ? '8 6' : '12 5'}
              />
            );
          })()}

          {/* 3. 动态流光曲线（仅自动播放态流动，静止查看时安静稳定） */}
          {beams.map((beam, idx) => {
            const color = beam.color ?? '#0071e3';
            const { d, x1, y1, x2, y2 } = computeBeamCurve(beam);

            return (
              <g key={`beam-${currentFrame?.id ?? 'f'}-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity="0.16"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray="10 7"
                  className={animate ? 'learn-story-beam-line' : undefined}
                />
                <circle cx={x1} cy={y1} r="4.5" fill={color} stroke="#ffffff" strokeWidth="1.5" />
                <circle cx={x2} cy={y2} r="4.5" fill={color} stroke="#ffffff" strokeWidth="1.5" />

                {animate && (
                  <>
                    <circle r="7" fill={color} opacity="0.28">
                      <animateMotion dur="2.1s" repeatCount="indefinite" path={d} />
                    </circle>
                    <circle r="4" fill="#ffffff" stroke={color} strokeWidth="2">
                      <animateMotion dur="2.1s" repeatCount="indefinite" path={d} />
                    </circle>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 外层 1:1 物理像素引线与稳定靶心 */}
      <svg
        viewBox="0 0 1000 558"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        aria-hidden="true"
      >
        {projectedPins.map(({ pin, tone, isHighlighted, anchor, labelPos }) => {
          const anchorX = anchor.x * 10;
          const anchorY = anchor.y * 5.58;
          const labelY = labelPos.y * 5.58;
          const showStem = Math.abs(labelY - anchorY) > 16;

          return (
            <g key={`pin-svg-${pin.id}`} opacity={isHighlighted ? 1 : 0.55}>
              {showStem && (
                <line
                  x1={anchorX}
                  y1={labelY}
                  x2={anchorX}
                  y2={anchorY}
                  stroke="#ffffff"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  opacity="0.72"
                />
              )}
              {showStem && (
                <line
                  x1={anchorX}
                  y1={labelY}
                  x2={anchorX}
                  y2={anchorY}
                  stroke={tone.stroke}
                  strokeWidth={isHighlighted ? '2.2' : '1.5'}
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                />
              )}
              {isHighlighted && (
                <circle
                  cx={anchorX}
                  cy={anchorY}
                  r="9.5"
                  fill={tone.dot}
                  opacity="0.2"
                />
              )}
              <circle
                cx={anchorX}
                cy={anchorY}
                r={isHighlighted ? '5.5' : '4'}
                fill={tone.dot}
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>

      {/* 外层 1:1 高清大字号 HTML 胶囊（绝不缩放模糊、绝不闪烁、防裁切） */}
      {projectedBeamLabels.map((item) => (
        <span
          key={item.key}
          style={{
            left: `${item.x.toFixed(2)}%`,
            top: `${item.y.toFixed(2)}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className={`pointer-events-none absolute z-15 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-900/90 px-2.5 py-1 font-semibold whitespace-nowrap text-white shadow-md backdrop-blur-xs transition-[left,top,opacity] duration-500 ${
            isLargeModal ? 'text-[13.5px]' : 'text-[12px]'
          }`}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/50"
            style={{ backgroundColor: item.color }}
          />
          <span>{item.label}</span>
        </span>
      ))}

      {projectedAlertLabel && (
        <span
          style={{
            left: `${projectedAlertLabel.x.toFixed(2)}%`,
            top: `${projectedAlertLabel.y.toFixed(2)}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className={`pointer-events-none absolute z-15 rounded-full border px-3 py-1 font-bold whitespace-nowrap shadow-md backdrop-blur-xs transition-[left,top,opacity] duration-500 ${
            isLargeModal ? 'text-[14px]' : 'text-[12.5px]'
          } ${
            projectedAlertLabel.isBad
              ? 'border-rose-200 bg-white/95 text-rose-700'
              : 'border-emerald-200 bg-white/95 text-emerald-700'
          }`}
        >
          {projectedAlertLabel.label}
        </span>
      )}

      {projectedPins.map(({ pin, tone, isHighlighted, isFocusedPin, labelPos }) => (
        <button
          key={pin.id}
          type="button"
          onClick={() => onSelectPin(pin)}
          title={pin.sublabel ? `${pin.label}：${pin.sublabel}` : pin.label}
          style={{
            left: `${labelPos.x.toFixed(2)}%`,
            top: `${labelPos.y.toFixed(2)}%`,
            transform: getSafePinTransform(labelPos.x),
          }}
          className={`absolute cursor-pointer rounded-full border px-3 py-1 text-left backdrop-blur-xs transition-all duration-500 ${
            isFocusedPin
              ? `z-20 ${tone.activeBg} ${tone.activeBorder} shadow-lg opacity-100`
              : isHighlighted
                ? `z-15 ${tone.activeBg} ${tone.activeBorder} shadow-md opacity-100`
                : `z-10 ${tone.idleBorder} bg-white/92 shadow-xs opacity-78 hover:opacity-100`
          }`}
        >
          <span
            className={`flex items-center gap-1.5 whitespace-nowrap font-bold leading-tight ${
              isLargeModal
                ? isFocusedPin ? 'text-[14.5px]' : 'text-[13.5px]'
                : isFocusedPin ? 'text-[13px]' : 'text-[12px]'
            } ${isHighlighted ? tone.activeText : 'text-slate-700'}`}
          >
            {isFocusedPin && (
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: tone.dot }}
              />
            )}
            <span>{pin.label}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/* ── 1. 科普场景插画 + 分幕动画故事讲解剧场 ───────────────────────────── */

export interface StoryIllustrationCardProps {
  illustration: VisualIllustration;
}

export function StoryIllustrationCard({ illustration }: StoryIllustrationCardProps) {
  const frames = Array.isArray(illustration.story_frames) ? illustration.story_frames : [];
  const pins = Array.isArray(illustration.pins) ? illustration.pins : [];
  const hasStory = frames.length > 0;

  const [playback, setPlayback] = useState<{ idx: number; elapsedMs: number }>({
    idx: 0,
    elapsedMs: 0,
  });
  const [mode, setMode] = useState<PlaybackMode>('selected');
  const isPlaying = mode === 'playing';
  const animate = isPlaying;
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const dialogTitleId = useId();

  const safeSrc = isSafeIllustrationSrc(illustration.src || '') ? illustration.src.trim() : '';
  const legacyHighlights =
    !hasStory && pins.length === 0 && Array.isArray(illustration.highlights)
      ? illustration.highlights.filter((item) => item.trim().length > 0)
      : [];

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

  const safeFrameIdx = hasStory ? Math.min(playback.idx, frames.length - 1) : 0;
  const elapsedMs = playback.elapsedMs;
  const currentFrame = hasStory ? frames[safeFrameIdx] : null;

  const frameDurationMs = Math.max(
    MIN_FRAME_DURATION_MS,
    Math.ceil((currentFrame?.narration.length ?? 0) / 7) * 1000,
  );

  useEffect(() => {
    if (!currentFrame || mode === 'paused') return;

    const speech = voiceEnabled && speechSupported ? window.speechSynthesis : null;
    let narrationFinished = !speech;
    let utterance: SpeechSynthesisUtterance | undefined;

    if (speech) {
      utterance = new SpeechSynthesisUtterance(
        `${currentFrame.short_tab}。${currentFrame.narration}`,
      );
      utterance.lang = 'zh-CN';
      utterance.rate = 1.05;
      const finishNarration = () => {
        narrationFinished = true;
      };
      utterance.onend = finishNarration;
      utterance.onerror = finishNarration;
      speech.speak(utterance);
    }

    const startedAt = performance.now();
    const timer = isPlaying
      ? window.setInterval(() => {
          const elapsed = performance.now() - startedAt;
          // Keep the frame visible until the narration ends, with a timeout for stalled voices.
          const speechTimedOut = elapsed >= Math.max(45000, frameDurationMs * 3);
          if (elapsed >= frameDurationMs && (narrationFinished || speechTimedOut)) {
            window.clearInterval(timer);
            setPlayback({ idx: (safeFrameIdx + 1) % frames.length, elapsedMs: 0 });
            return;
          }

          setPlayback({ idx: safeFrameIdx, elapsedMs: Math.min(elapsed, frameDurationMs) });
        }, TICK_INTERVAL_MS)
      : undefined;

    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      if (utterance && speech && !narrationFinished) speech.cancel();
    };
  }, [currentFrame, frameDurationMs, frames.length, isPlaying, mode, safeFrameIdx, speechSupported, voiceEnabled]);

  // 弹窗开启控制
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (zoomOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [zoomOpen]);

  if (!safeSrc && !illustration.caption) return null;

  const jumpToFrame = (idx: number) => {
    if (!hasStory) return;
    const clamped = ((idx % frames.length) + frames.length) % frames.length;
    setPlayback({ idx: clamped, elapsedMs: 0 });
    setMode('selected');
  };

  const togglePlayback = () => {
    setPlayback((prev) => ({ idx: prev.idx, elapsedMs: 0 }));
    setMode(isPlaying ? 'paused' : 'playing');
  };

  const handleSelectPin = (pin: VisualStoryPin) => {
    if (typeof pin.frameIndex === 'number') jumpToFrame(pin.frameIndex);
  };

  const toggleVoice = () => {
    if (!voiceEnabled && mode === 'paused') setMode('selected');
    setVoiceEnabled(!voiceEnabled);
  };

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

  const progressPct = hasStory
    ? Math.min(1, elapsedMs / frameDurationMs)
    : 0;

  return (
    <section
      aria-label={hasStory ? '动画故事小剧场' : '一图建立直觉'}
      className="learn-motion-stage overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
    >
      {/* 顶栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Clapperboard className="h-4 w-4 shrink-0 text-[#0071e3]" />
          <span className="truncate text-[13px] font-semibold text-slate-800">
            {hasStory
              ? `插画讲解 · ${frames.length} 幕`
              : '先看懂画面：生活场景图解'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {hasStory && speechSupported && (
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={voiceEnabled}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition ${
                voiceEnabled
                  ? 'bg-[#0071e3]/12 text-[#0071e3]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>语音讲解</span>
            </button>
          )}

          {safeSrc && !imageError && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Expand className="h-3.5 w-3.5" />
              <span>{hasStory ? '大屏剧场' : '放大看图'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 图上标注 + 分幕动画舞台 */}
      {safeSrc && !imageError && (
        <div className="border-b border-slate-100">
          <StoryStageCanvas
            src={safeSrc}
            alt={illustration.alt || '课程科普场景图解'}
            pins={pins}
            currentFrame={currentFrame}
            animate={animate}
            onImageError={() => setImageError(true)}
            onSelectPin={handleSelectPin}
          />
        </div>
      )}

      {/* 底部：故事讲堂字幕台 & 分幕切换 */}
      {hasStory && currentFrame ? (
        <div className="bg-white">
          {/* 细长平滑进度条 */}
          <div className="h-[3px] w-full bg-slate-100">
            <div
              className="h-full origin-left bg-[#0071e3] transition-transform duration-100 ease-linear"
              style={{ transform: `scaleX(${progressPct})` }}
            />
          </div>

          <div className="space-y-3 px-4 py-3.5">
            {/* 控制头栏 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-[#0071e3]/10 px-2 py-0.5 text-[11.5px] font-semibold text-[#0071e3]">
                  {currentFrame.act_label}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => jumpToFrame(safeFrameIdx - 1)}
                  aria-label="上一幕"
                  className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={togglePlayback}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3 w-3 text-[#0071e3]" />
                      <span>暂停</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 text-[#0071e3]" />
                      <span>自动播</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => jumpToFrame(safeFrameIdx + 1)}
                  aria-label="下一幕"
                  className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* 角色开口台词 + 故事旁白字幕 */}
            <div className="space-y-2">
              <StoryDialogueBar frame={currentFrame} compact />
              <div className="learn-note-paper flex items-stretch gap-2 rounded-xl border border-slate-200/80 bg-[#fffef9] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-800">
                <RoughBracket tone="yellow" />
                <p className="min-w-0 flex-1">
                  <RoughInlineText text={currentFrame.narration} defaultTone="yellow" />
                </p>
              </div>
            </div>

            {/* 分幕快捷章节条 */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="故事分幕导航">
              {frames.map((frame, idx) => {
                const selected = idx === safeFrameIdx;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    aria-current={selected || undefined}
                    onClick={() => jumpToFrame(idx)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition ${
                      selected
                        ? 'border-[#0071e3] bg-[#0071e3] text-white shadow-2xs'
                        : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {frame.short_tab}
                  </button>
                );
              })}
              <span className="ml-auto text-[11px] text-slate-400">
                提示：直接点击图上任意名牌也能看对应戏份
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* 仅静态图片或旧 highlights 降级视图 */
        <div className="space-y-2.5 px-4 py-3.5">
          {illustration.caption && (
            <p className="text-[13.5px] leading-relaxed text-slate-700">
              <RoughInlineText text={illustration.caption} defaultTone="yellow" />
            </p>
          )}

          {legacyHighlights.length > 0 && (
            <ul className="flex flex-wrap gap-2 pt-0.5">
              {legacyHighlights.map((item, idx) => (
                <li
                  key={`hl-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-slate-700"
                >
                  <Sparkles className="h-3 w-3 shrink-0 text-[#0071e3]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* 大屏剧场沉浸弹窗 */}
      {safeSrc && !imageError && (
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
          className="learn-motion-stage learn-mermaid-dialog m-auto max-h-[92dvh] w-[min(94vw,1040px)] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-0 shadow-2xl backdrop:bg-slate-900/55 backdrop:backdrop-blur-xs"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
            <h4 id={dialogTitleId} className="truncate text-[14px] font-semibold text-slate-900">
              {hasStory && currentFrame
                ? `${currentFrame.act_label} · 动画故事大屏剧场`
                : illustration.alt || '场景科普插画'}
            </h4>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="关闭大屏剧场弹窗"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[82dvh] overflow-y-auto bg-[#f8fafc]">
            <div className="mx-auto max-w-4xl p-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <StoryStageCanvas
                  src={safeSrc}
                  alt={illustration.alt || '课程科普场景图解'}
                  pins={pins}
                  currentFrame={currentFrame}
                  animate={animate}
                  isLargeModal
                  onImageError={() => setImageError(true)}
                  onSelectPin={handleSelectPin}
                />

                {hasStory && currentFrame ? (
                  <div className="space-y-3 border-t border-slate-100 bg-white px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {frames.map((frame, idx) => (
                          <button
                            key={`modal-tab-${frame.id}`}
                            type="button"
                            onClick={() => jumpToFrame(idx)}
                            aria-current={idx === safeFrameIdx || undefined}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[12px] font-medium transition ${
                              idx === safeFrameIdx
                                ? 'border-[#0071e3] bg-[#0071e3] text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {frame.short_tab}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => jumpToFrame(safeFrameIdx - 1)}
                          aria-label="上一幕"
                          className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={togglePlayback}
                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          <span>{isPlaying ? '暂停' : '自动播'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpToFrame(safeFrameIdx + 1)}
                          aria-label="下一幕"
                          className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <StoryDialogueBar frame={currentFrame} />

                    <p className="learn-note-paper rounded-xl border border-slate-200/75 bg-[#fffef9] px-3.5 py-2.5 text-[14px] leading-relaxed text-slate-800">
                      <RoughInlineText text={currentFrame.narration} defaultTone="yellow" />
                    </p>
                  </div>
                ) : (
                  illustration.caption && (
                    <p className="border-t border-slate-100 bg-white px-5 py-3 text-center text-[13px] text-slate-600">
                      {illustration.caption}
                    </p>
                  )
                )}
              </div>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}

/* ── 2. 黑话翻译官（支持点击翻面自测的大白话术语闪卡）──────────────────── */

export interface PlainGlossarySectionProps {
  items: VisualGlossaryItem[];
}

export function PlainGlossarySection({ items }: PlainGlossarySectionProps) {
  const [hiddenMap, setHiddenMap] = useState<Record<number, boolean>>({});

  if (!Array.isArray(items) || items.length === 0) return null;

  const allHidden = items.every((_, idx) => Boolean(hiddenMap[idx]));

  const toggleAll = () => {
    if (allHidden) {
      setHiddenMap({});
      return;
    }
    const next: Record<number, boolean> = {};
    items.forEach((_, idx) => {
      next[idx] = true;
    });
    setHiddenMap(next);
  };

  return (
    <section aria-label="先把黑话翻译成人话" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpenText className="h-4 w-4 text-[#0071e3]" />
          <h2 className="text-[16px] font-semibold tracking-tight text-slate-900">
            先把黑话翻译成人话
          </h2>
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-600 transition hover:border-[#0071e3]/40 hover:text-[#0071e3]"
        >
          {allHidden ? '👁️ 一键全部揭晓人话' : '🃏 盖住自测记忆（点击卡片翻开）'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 @[480px]:grid-cols-2">
        {items.map((item, idx) => {
          const isMasked = Boolean(hiddenMap[idx]);
          return (
            <button
              key={`${item.term}-${idx}`}
              type="button"
              aria-pressed={!isMasked}
              onClick={() =>
                setHiddenMap((prev) => ({ ...prev, [idx]: !prev[idx] }))
              }
              className={`flex w-full cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-300 ${
                isMasked
                  ? 'border-dashed border-[#0071e3]/35 bg-[#f4f9ff]/60 hover:border-[#0071e3] hover:bg-[#f4f9ff]'
                  : 'learn-note-paper border-slate-200/80 bg-[#fffef9] hover:border-slate-300/90 hover:shadow-xs'
              }`}
            >
              <span className="block w-full">
                <span className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md bg-[#0071e3]/10 px-2 py-0.5 text-[12px] font-semibold text-[#0071e3]">
                    {item.term}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {isMasked ? '点击翻面看人话' : '点击盖住'}
                  </span>
                </span>

                {isMasked ? (
                  <span className="mt-3 block text-[13px] font-medium text-[#0071e3]">
                    🤔 先想一想它用大白话怎么说？点我揭晓答案…
                  </span>
                ) : (
                  <span className="learn-deck-card-enter mt-2.5 block text-[13.5px] font-medium leading-relaxed text-slate-800">
                    <RoughStructuredCopy text={item.plain} tone="info" compact />
                  </span>
                )}
              </span>

              {!isMasked && item.analogy && (
                <span className="learn-deck-card-enter mt-2.5 block w-full rounded-lg border border-dashed border-amber-200/90 bg-amber-50/55 px-2.5 py-1.5 text-[12px] leading-relaxed text-slate-700">
                  <span className="font-semibold text-amber-900">💡 好比：</span>
                  <RoughInlineText text={item.analogy} defaultTone="yellow" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
