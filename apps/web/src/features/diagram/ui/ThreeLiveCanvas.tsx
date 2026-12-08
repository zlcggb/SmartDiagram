import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Focus,
  Info,
  Layers,
  Loader2,
  Moon,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Scan,
  ShieldAlert,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { ThreeLiveElement as ThreeLiveRuntime } from 'three-live';
import 'three-live/studio';
import { useT } from '@/app/i18n';
import {
  useChatStore,
  type CanvasPhase,
  type ThinkingStep,
} from '@/features/diagram/model/chatStore';
import { ENABLE_THREE_LIVE_CANVAS } from '@/shared/lib/config/diagramAgents';
import {
  normalizeThreeLiveCodeClient,
  registerThreeLiveSnapshotProvider,
  validateThreeLiveCodeClient,
} from '@/features/diagram/lib/threeLiveSafety';
import {
  buildExplodedMeshTransforms,
  computeTeardownAlphaOverrides,
  extractAnnotationsFromCodeFallback,
  extractSceneAnnotations,
  extractTeardownSceneMeta,
  layoutProjectedAnnotations,
  parseStreamingThreeLiveProgress,
  type ProjectedAnnotationItem,
  type SceneAnnotationItem,
  type TeardownSceneMeta,
  type ThreeLiveInternalViewer,
} from '@/features/diagram/lib/threeLiveAnnotations';

import {
  prepareThreeLiveSandboxForCode,
  THREE_LIVE_KITS,
  type ThreeLiveKitId,
  type ThreeLiveSandboxRuntime,
} from '@/features/diagram/lib/threeLiveKitLoader';

type ThreeLiveExposureSpread = HTMLAttributes<ThreeLiveElement>;

type ThreeLiveStaticRuntime = ThreeLiveSandboxRuntime;

interface ModuleActiveEventDetail {
  modulePath?: string;
  active?: boolean;
}

interface ThreeLiveErrorDetail {
  error?: unknown;
  message?: string;
  stage?: string;
}

interface ThreeLiveCapabilityDeniedDetail {
  capability?: string;
  action?: string;
  reason?: string;
}

type ProgressStageStatus = 'done' | 'active' | 'pending';

interface ProgressStageItem {
  id: 'intent' | 'script' | 'safety' | 'qa' | 'compile';
  label: string;
  status: ProgressStageStatus;
}

interface AnnotationGroup {
  layer: string;
  items: SceneAnnotationItem[];
}

type AnnotationMode = 'rail' | 'focus' | 'hidden';
type TeardownViewId = 'hero' | 'front' | 'side' | 'top34';
type OperationSpeed = 0.5 | 1 | 2;

interface TeardownViewPreset {
  id: TeardownViewId;
  label: string;
  shortcut: '1' | '2' | '3' | '4';
  thetaDeg: number;
  phiDeg: number;
  zoom: number;
}

interface PrimitiveOpacitySnapshot {
  baseColor: [number, number, number, number];
  alphaMode: string | undefined;
}

const TEARDOWN_ACCENT = '#e3562a';
const CALLOUT_CARD_WIDTH = 168;
const CALLOUT_CARD_HEIGHT = 34;
const CALLOUT_HALF_W = CALLOUT_CARD_WIDTH / 2;
const CALLOUT_HALF_H = CALLOUT_CARD_HEIGHT / 2;
const PROJECTION_EPSILON = 0.25;
const STAGE_ORDER: readonly ProgressStageItem['id'][] = [
  'intent',
  'script',
  'safety',
  'qa',
  'compile',
];

const TEARDOWN_VIEWS: readonly TeardownViewPreset[] = [
  { id: 'hero', label: 'HERO', shortcut: '1', thetaDeg: 36, phiDeg: 24, zoom: 1.05 },
  { id: 'front', label: 'FRONT', shortcut: '2', thetaDeg: 0, phiDeg: 8, zoom: 1.05 },
  { id: 'side', label: 'SIDE', shortcut: '3', thetaDeg: 90, phiDeg: 8, zoom: 1.05 },
  { id: 'top34', label: 'TOP ¾', shortcut: '4', thetaDeg: 28, phiDeg: 60, zoom: 1.0 },
];

const KIT_META_BY_ID = new Map(THREE_LIVE_KITS.map((k) => [k.id, k]));

function computeLeaderElbowX(item: ProjectedAnnotationItem): number {
  const rawElbowX = item.dockX + (item.side === 'left' ? 14 : -14);
  return item.side === 'left'
    ? Math.min(rawElbowX, (item.dockX + item.anchorX) / 2)
    : Math.max(rawElbowX, (item.dockX + item.anchorX) / 2);
}

function applyTeardownAlphaOverridesToViewer(
  internal: ThreeLiveInternalViewer,
  baseSnapshots: ReadonlyMap<number, PrimitiveOpacitySnapshot[]>,
  annotations: readonly SceneAnnotationItem[],
  xrayEnabled: boolean,
  isolateEnabled: boolean,
  selectedMeshName: string | null,
): void {
  const meshes = Array.isArray(internal.meshes) ? internal.meshes : [];
  if (meshes.length === 0 || baseSnapshots.size === 0) return;

  const overrides = computeTeardownAlphaOverrides({
    annotations,
    meshes,
    xrayEnabled,
    isolateEnabled,
    selectedMeshName,
  });

  for (const [meshIdx, targetAlpha] of overrides.entries()) {
    const mesh = meshes[meshIdx];
    const snapshots = baseSnapshots.get(meshIdx);
    if (!mesh || !Array.isArray(mesh.primitives) || !snapshots) continue;

    for (let p = 0; p < mesh.primitives.length; p += 1) {
      const prim = mesh.primitives[p];
      const snap = snapshots[p];
      if (!prim || !snap) continue;

      if (targetAlpha === null) {
        if (Array.isArray(prim.baseColor) && prim.baseColor.length >= 4) {
          prim.baseColor[0] = snap.baseColor[0];
          prim.baseColor[1] = snap.baseColor[1];
          prim.baseColor[2] = snap.baseColor[2];
          prim.baseColor[3] = snap.baseColor[3];
        } else {
          prim.baseColor = [...snap.baseColor];
        }
        prim.alphaMode = snap.alphaMode;
      } else {
        const nextAlpha = Math.min(snap.baseColor[3], targetAlpha);
        if (Array.isArray(prim.baseColor) && prim.baseColor.length >= 4) {
          prim.baseColor[3] = nextAlpha;
        } else {
          prim.baseColor = [snap.baseColor[0], snap.baseColor[1], snap.baseColor[2], nextAlpha];
        }
        prim.alphaMode = 'BLEND';
      }
    }
  }

  internal.render?.();
}

let sandboxAssetsConfigured = false;

function configureThreeLiveSandboxAssets(): void {
  if (sandboxAssetsConfigured || typeof window === 'undefined') return;
  const origin = window.location.origin;
  const runtime = ThreeLiveRuntime as unknown as ThreeLiveStaticRuntime;
  runtime.sandboxEngineSrc = `${origin}/three-live-assets/three-live.min.js`;
  runtime.sandboxIframeSrc = `${origin}/three-live-assets/three-live-sandbox.html`;
  sandboxAssetsConfigured = true;
}

function getLastLines(text: string, maxLines: number): string {
  if (!text) return '';
  const lines = text.split(/\r?\n/);
  if (lines.length <= maxLines) return text;
  return lines.slice(-maxLines).join('\n');
}

function matchesSelectedAnnotation(
  item: SceneAnnotationItem,
  selectedMeshName: string | null,
): boolean {
  if (!selectedMeshName) return false;
  if (item.meshName === selectedMeshName || item.primaryMeshName === selectedMeshName) {
    return true;
  }
  return item.meshNames.includes(selectedMeshName);
}

function areProjectionsEqual(
  prev: readonly ProjectedAnnotationItem[],
  next: readonly ProjectedAnnotationItem[],
): boolean {
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i += 1) {
    const a = prev[i];
    const b = next[i];
    if (
      a.id !== b.id ||
      a.side !== b.side ||
      a.indexBadge !== b.indexBadge ||
      Math.abs(a.anchorX - b.anchorX) >= PROJECTION_EPSILON ||
      Math.abs(a.anchorY - b.anchorY) >= PROJECTION_EPSILON ||
      Math.abs(a.labelX - b.labelX) >= PROJECTION_EPSILON ||
      Math.abs(a.labelY - b.labelY) >= PROJECTION_EPSILON ||
      Math.abs(a.dockX - b.dockX) >= PROJECTION_EPSILON
    ) {
      return false;
    }
  }
  return true;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

async function compositeAnnotationsOnSnapshot(
  baseBlob: Blob,
  projections: readonly ProjectedAnnotationItem[],
  viewportWidth: number,
  viewportHeight: number,
  isLight: boolean,
  selectedMeshName: string | null,
): Promise<Blob> {
  if (
    projections.length === 0 ||
    typeof createImageBitmap !== 'function' ||
    typeof document === 'undefined'
  ) {
    return baseBlob;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(baseBlob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return baseBlob;

    ctx.drawImage(bitmap, 0, 0);

    const scaleX = viewportWidth > 0 ? bitmap.width / viewportWidth : 1;
    const scaleY = viewportHeight > 0 ? bitmap.height / viewportHeight : 1;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    for (const item of projections) {
      const selected = matchesSelectedAnnotation(item, selectedMeshName);
      const markerColor = selected
        ? TEARDOWN_ACCENT
        : item.colorHex || (isLight ? '#64748b' : '#94a3b8');
      const elbowX = computeLeaderElbowX(item);

      // Elbow leader line docking cleanly into the side edge of the outer callout card
      ctx.beginPath();
      ctx.moveTo(item.anchorX, item.anchorY);
      ctx.lineTo(elbowX, item.labelY);
      ctx.lineTo(item.dockX, item.labelY);
      ctx.strokeStyle = selected
        ? TEARDOWN_ACCENT
        : isLight
          ? 'rgba(41, 37, 36, 0.45)'
          : 'rgba(212, 212, 216, 0.48)';
      ctx.lineWidth = selected ? 1.35 : 0.9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Compact 3-4px technical anchor dot on 3D geometry
      ctx.beginPath();
      ctx.arc(item.anchorX, item.anchorY, selected ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fillStyle = selected
        ? TEARDOWN_ACCENT
        : item.colorHex || (isLight ? '#44403c' : '#cbd5e1');
      ctx.fill();
      ctx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.85)' : 'rgba(11, 12, 14, 0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Minimal technical card aligned strictly to [labelX - 84, labelY - 17, 168, 34]
      const boxW = CALLOUT_CARD_WIDTH;
      const boxH = CALLOUT_CARD_HEIGHT;
      const boxX = item.labelX - CALLOUT_HALF_W;
      const boxY = item.labelY - CALLOUT_HALF_H;

      ctx.save();
      ctx.shadowColor = isLight ? 'rgba(28, 25, 23, 0.08)' : 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
      drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 4);
      ctx.fillStyle = isLight ? 'rgba(248, 247, 244, 0.92)' : 'rgba(18, 20, 26, 0.9)';
      ctx.fill();
      ctx.restore();

      drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 4);
      ctx.strokeStyle = selected
        ? TEARDOWN_ACCENT
        : isLight
          ? 'rgba(168, 162, 158, 0.65)'
          : 'rgba(82, 82, 91, 0.72)';
      ctx.lineWidth = selected ? 1.2 : 0.9;
      ctx.stroke();

      // 6x6px industrial square color marker
      ctx.fillStyle = markerColor;
      ctx.fillRect(boxX + 8, boxY + (item.subtitle ? 8 : 14), 6, 6);

      // Uppercase / tabular label text
      ctx.fillStyle = isLight ? '#1c1917' : '#f4f4f5';
      ctx.font = '600 10.5px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const titleText = `${String(item.indexBadge).padStart(2, '0')} · ${item.label.toUpperCase()}`;
      ctx.fillText(
        titleText,
        boxX + 19,
        boxY + (item.subtitle ? 11.5 : boxH / 2),
        boxW - 27,
      );

      if (item.subtitle) {
        ctx.fillStyle = isLight ? '#78716c' : '#a1a1aa';
        ctx.font = '400 9px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(item.subtitle, boxX + 19, boxY + 24, boxW - 27);
      }
    }

    ctx.restore();

    const composited = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
    return composited ?? baseBlob;
  } catch {
    return baseBlob;
  } finally {
    bitmap?.close?.();
  }
}

function buildProgressStages(params: {
  steps: readonly ThinkingStep[];
  canvasPhase: CanvasPhase;
  streamingCode: string;
  isStreaming: boolean;
  isCompiling: boolean;
  isSceneLoaded: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
}): ProgressStageItem[] {
  const {
    steps,
    canvasPhase,
    streamingCode,
    isStreaming,
    isCompiling,
    isSceneLoaded,
    t,
  } = params;

  const stepMap = new Map<string, ThinkingStep['status']>();
  for (const step of steps) {
    if (step.id) stepMap.set(step.id, step.status);
  }

  const hasScriptStarted =
    streamingCode.length > 0 ||
    canvasPhase === 'generating' ||
    canvasPhase === 'done' ||
    stepMap.has('llm') ||
    stepMap.has('generating');
  const hasSafetyStarted =
    stepMap.has('designer') ||
    stepMap.get('generating') === 'completed';
  const hasQaStarted =
    stepMap.has('validator') ||
    stepMap.has('repair') ||
    stepMap.has('consistency') ||
    stepMap.has('export');

  let activeIndex = 0;
  if (!isStreaming) {
    activeIndex = isCompiling ? 4 : isSceneLoaded ? 5 : 4;
  } else if (hasQaStarted) {
    activeIndex = 3;
  } else if (
    hasSafetyStarted &&
    (stepMap.get('designer') === 'running' || stepMap.get('generating') === 'completed')
  ) {
    activeIndex = 2;
  } else if (hasScriptStarted) {
    activeIndex = 1;
  } else {
    activeIndex = 0;
  }

  const labels: Record<ProgressStageItem['id'], string> = {
    intent: t('threeLive.progress.stageIntent'),
    script: t('threeLive.progress.stageScript'),
    safety: t('threeLive.progress.stageSafety'),
    qa: t('threeLive.progress.stageQa'),
    compile: t('threeLive.progress.stageCompile'),
  };

  return STAGE_ORDER.map((id, idx) => ({
    id,
    label: labels[id],
    status: idx < activeIndex ? 'done' : idx === activeIndex ? 'active' : 'pending',
  }));
}

interface SourceCodeViewerProps {
  code: string;
  isLight: boolean;
  isEn: boolean;
  copied: boolean;
  onCopy: () => void;
  onClose?: () => void;
  maxHeightClass?: string;
}

function SourceCodeViewer({
  code,
  isLight,
  isEn,
  copied,
  onCopy,
  onClose,
  maxHeightClass = 'max-h-72',
}: SourceCodeViewerProps) {
  return (
    <div
      className={`rounded-xl border shadow-lg overflow-hidden ${
        isLight
          ? 'border-slate-200 bg-white/95 text-slate-800'
          : 'border-slate-700/80 bg-slate-900/95 text-slate-100'
      }`}
    >
      <div
        className={`flex items-center justify-between px-3 py-2 border-b text-xs ${
          isLight ? 'border-slate-200 bg-slate-50/90' : 'border-slate-800 bg-slate-950/70'
        }`}
      >
        <span className="font-medium flex items-center gap-1.5">
          <Code2 className="w-3.5 h-3.5 text-sky-500" />
          {isEn ? 'Three-Live Source (Read-only)' : 'Three-Live 源码（只读）'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCopy}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
              isLight
                ? 'hover:bg-slate-200/70 text-slate-600'
                : 'hover:bg-slate-800 text-slate-300'
            }`}
          >
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            {copied ? (isEn ? 'Copied' : '已复制') : isEn ? 'Copy' : '复制'}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close source' : '关闭源码'}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? 'hover:bg-slate-200/70 text-slate-500'
                  : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <pre
        className={`p-3 overflow-auto text-[11px] leading-relaxed font-mono select-text ${maxHeightClass} ${
          isLight ? 'bg-slate-50/50 text-slate-800' : 'bg-slate-950/60 text-slate-200'
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface StreamingProgressHudProps {
  isLight: boolean;
  isUpdating: boolean;
  elapsedSeconds: string;
  stages: readonly ProgressStageItem[];
  streamingCode: string;
  lineCount: number;
  byteCount: number;
  discoveredParts: readonly string[];
  hasLighting: boolean;
  hasAnimation: boolean;
  showLiveCode: boolean;
  onToggleLiveCode: () => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}

function StreamingProgressHud({
  isLight,
  isUpdating,
  elapsedSeconds,
  stages,
  streamingCode,
  lineCount,
  byteCount,
  discoveredParts,
  hasLighting,
  hasAnimation,
  showLiveCode,
  onToggleLiveCode,
  t,
}: StreamingProgressHudProps) {
  const kb = (byteCount / 1024).toFixed(1);
  const tailCode = useMemo(() => getLastLines(streamingCode, 12), [streamingCode]);

  return (
    <div
      className={`w-full max-w-xl rounded-2xl border p-5 backdrop-blur-xl shadow-2xl transition-all duration-300 pointer-events-auto ${
        isLight
          ? 'border-white/80 bg-white/78 text-slate-800 shadow-[0_20px_50px_rgba(15,23,42,0.12)]'
          : 'border-slate-700/70 bg-slate-900/78 text-slate-100 shadow-[0_20px_50px_rgba(2,6,23,0.6)]'
      }`}
    >
      {/* Header row with spinner & live elapsed timer */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/12 text-sky-500 shrink-0">
            <Loader2 className="w-4.5 h-4.5 animate-spin" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight truncate flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>
                {isUpdating
                  ? t('threeLive.progress.updating')
                  : t('threeLive.progress.building')}
              </span>
            </p>
            <p
              className={`text-[11px] tabular-nums mt-0.5 ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {byteCount > 0
                ? t('threeLive.progress.streamMetrics', { lines: lineCount, kb })
                : t('threeLive.progress.waitingChunks')}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium tabular-nums border ${
            isLight
              ? 'border-sky-200/80 bg-sky-50/90 text-sky-700'
              : 'border-sky-500/30 bg-sky-500/15 text-sky-300'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
          {t('threeLive.progress.elapsed', { seconds: elapsedSeconds })}
        </span>
      </div>

      {/* 5-stage pipeline indicator */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-5 gap-1.5">
        {stages.map((stage) => {
          const isDone = stage.status === 'done';
          const isActive = stage.status === 'active';
          return (
            <div
              key={stage.id}
              className={`flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] transition-colors ${
                isActive
                  ? isLight
                    ? 'border-sky-300 bg-sky-50/90 text-sky-800 shadow-xs'
                    : 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                  : isDone
                    ? isLight
                      ? 'border-emerald-200/80 bg-emerald-50/75 text-emerald-800'
                      : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                    : isLight
                      ? 'border-slate-200/70 bg-slate-50/60 text-slate-400'
                      : 'border-slate-800 bg-slate-950/40 text-slate-500'
              }`}
            >
              <span className="flex items-center justify-center w-4 h-4 rounded-full shrink-0">
                {isDone ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : isActive ? (
                  <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50" />
                )}
              </span>
              <span className="font-medium leading-tight">{stage.label}</span>
            </div>
          );
        })}
      </div>

      {/* Discovered 3D parts chips + detected capabilities */}
      {(discoveredParts.length > 0 || hasLighting || hasAnimation) && (
        <div
          className={`mt-3.5 pt-3 border-t space-y-2 ${
            isLight ? 'border-slate-200/70' : 'border-slate-800/80'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className={`font-medium ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              {t('threeLive.progress.discoveredParts')} ({discoveredParts.length})
            </span>
            <div className="flex items-center gap-1.5">
              {hasLighting && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    isLight
                      ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                  }`}
                >
                  <Sun className="w-2.5 h-2.5" />
                  {t('threeLive.progress.lightingReady')}
                </span>
              )}
              {hasAnimation && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    isLight
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                      : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/25'
                  }`}
                >
                  {t('threeLive.progress.animationReady')}
                </span>
              )}
            </div>
          </div>

          {discoveredParts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-0.5">
              {discoveredParts.map((part, idx) => {
                const isLatest = idx === discoveredParts.length - 1;
                return (
                  <span
                    key={`${part}-${idx}`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                      isLatest
                        ? isLight
                          ? 'border-sky-300 bg-sky-50 text-sky-800'
                          : 'border-sky-400/40 bg-sky-500/20 text-sky-200'
                        : isLight
                          ? 'border-slate-200/80 bg-white/80 text-slate-700'
                          : 'border-slate-700/80 bg-slate-800/75 text-slate-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isLatest ? 'bg-sky-500 animate-pulse' : 'bg-emerald-500/80'
                      }`}
                    />
                    <span className="max-w-[140px] truncate">{part}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Collapsible live 12-line script stream preview */}
      {streamingCode.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={onToggleLiveCode}
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
              isLight
                ? 'text-slate-600 hover:text-slate-900'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-sky-500" />
            <span>
              {showLiveCode
                ? t('threeLive.progress.hideLiveCode')
                : t('threeLive.progress.toggleLiveCode')}
            </span>
            {showLiveCode ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showLiveCode && (
            <pre
              className={`mt-2 p-2.5 rounded-xl border text-[10.5px] leading-relaxed font-mono overflow-x-auto max-h-44 select-text ${
                isLight
                  ? 'border-slate-200/80 bg-slate-50/90 text-slate-700'
                  : 'border-slate-800 bg-slate-950/85 text-slate-300'
              }`}
            >
              <code>{tailCode}</code>
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

export default function ThreeLiveCanvas() {
  const {
    canvasCode,
    isStreaming,
    streamStartTime,
    streamingCode,
    canvasPhase,
    messages,
    canvasRenderRevision,
    canvasMode,
    setCanvasMode,
    selectedNode,
    setSelectedNode,
    canvasValidation,
  } = useChatStore();
  const { t, locale } = useT();
  const isEn = locale === 'en';
  const isLight = canvasMode === 'light';

  const tr = useCallback(
    (zh: string, en: string) => (isEn ? en : zh),
    [isEn],
  );

  const tTeardown = useCallback(
    (
      suffix: string,
      zh: string,
      en: string,
      values?: Record<string, string | number>,
    ) => {
      const key = `threeLive.teardown.${suffix}`;
      const translated = t(key, values);
      if (translated && translated !== key) return translated;
      const template = isEn ? en : zh;
      if (!values) return template;
      return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));
    },
    [isEn, t],
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<ThreeLiveElement | null>(null);
  const execSeqRef = useRef(0);
  const interactTimerRef = useRef<number | null>(null);
  const prevSelectedNodeRef = useRef(selectedNode);

  const [moduleActive, setModuleActive] = useState(() => {
    if (typeof document === 'undefined') return true;
    const host = document.querySelector('[data-keepalive-module="/diagram"]');
    return host ? host.getAttribute('data-active') === 'true' : true;
  });
  const [isPageHidden, setIsPageHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [hasNonZeroSize, setHasNonZeroSize] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [annotationMode, setAnnotationMode] = useState<AnnotationMode>('rail');
  const [hoveredAnnotationId, setHoveredAnnotationId] = useState<string | null>(null);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [activeView, setActiveView] = useState<TeardownViewId | null>(null);
  const [xrayEnabled, setXrayEnabled] = useState(false);
  const [isolateEnabled, setIsolateEnabled] = useState(false);
  const [autoTour, setAutoTour] = useState(false);
  const [tourStageLabel, setTourStageLabel] = useState('');
  const [isOperationPlaying, setIsOperationPlaying] = useState(false);
  const [operationSpeed, setOperationSpeed] = useState<OperationSpeed>(1);
  const [hudHidden, setHudHidden] = useState(false);
  const [runtimeTeardownMeta, setRuntimeTeardownMeta] = useState<TeardownSceneMeta | null>(null);
  const [activeKits, setActiveKits] = useState<ThreeLiveKitId[]>([]);
  const [showDirectory, setShowDirectory] = useState(false);
  const [showLiveCode, setShowLiveCode] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [showBlockedSource, setShowBlockedSource] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedMeshName, setSelectedMeshName] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [viewportEpoch, setViewportEpoch] = useState(0);
  const [restoreRevision, setRestoreRevision] = useState(0);
  const [isCompiling, setIsCompiling] = useState(false);
  const [isSceneLoaded, setIsSceneLoaded] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [capabilityDeniedMsg, setCapabilityDeniedMsg] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<SceneAnnotationItem[]>([]);
  const [projectedAnnotations, setProjectedAnnotations] = useState<ProjectedAnnotationItem[]>([]);
  const [isInteracting, setIsInteracting] = useState(false);
  const [showWarningsPanel, setShowWarningsPanel] = useState(false);
  const [streamTimer, setStreamTimer] = useState<{ origin: number; now: number } | null>(null);

  const annotationsRef = useRef<SceneAnnotationItem[]>([]);
  const projectedAnnotationsRef = useRef<ProjectedAnnotationItem[]>([]);
  const annotationModeRef = useRef<AnnotationMode>(annotationMode);
  const explodeFactorRef = useRef(explodeFactor);
  const baseTransformsRef = useRef<Map<number, Float32Array>>(new Map());
  const basePrimitivesRef = useRef<Map<number, PrimitiveOpacitySnapshot[]>>(new Map());
  const isLightRef = useRef(isLight);
  const selectedMeshNameRef = useRef(selectedMeshName);
  const autoTourRef = useRef(autoTour);
  const operationSpeedRef = useRef(operationSpeed);
  const operationDirectionRef = useRef<1 | -1>(1);
  const normalizedCodeRef = useRef('');

  useEffect(() => {
    annotationsRef.current = annotations;
  }, [annotations]);

  useEffect(() => {
    projectedAnnotationsRef.current = projectedAnnotations;
  }, [projectedAnnotations]);

  useEffect(() => {
    annotationModeRef.current = annotationMode;
  }, [annotationMode]);

  useEffect(() => {
    explodeFactorRef.current = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    isLightRef.current = isLight;
  }, [isLight]);

  useEffect(() => {
    selectedMeshNameRef.current = selectedMeshName;
  }, [selectedMeshName]);

  useEffect(() => {
    autoTourRef.current = autoTour;
  }, [autoTour]);

  useEffect(() => {
    operationSpeedRef.current = operationSpeed;
  }, [operationSpeed]);

  const normalizedCode = useMemo(
    () => normalizeThreeLiveCodeClient(canvasCode),
    [canvasCode],
  );

  useEffect(() => {
    normalizedCodeRef.current = normalizedCode;
  }, [normalizedCode]);

  const staticTeardownMeta = useMemo(
    () => extractTeardownSceneMeta(null, normalizedCode),
    [normalizedCode],
  );
  const teardownMeta = runtimeTeardownMeta ?? staticTeardownMeta;

  const clientValidation = useMemo(
    () => (normalizedCode ? validateThreeLiveCodeClient(normalizedCode) : null),
    [normalizedCode],
  );

  const hasRuntimeAnnotations = annotations.length > 0;

  const mergedValidation = useMemo(() => {
    const storeBlocked = Boolean(canvasValidation?.blocked);
    const storeErrors =
      canvasValidation && !canvasValidation.ok ? canvasValidation.errors : [];
    const storeWarnings = canvasValidation?.warnings ?? [];
    const clientErrors =
      clientValidation && !clientValidation.ok ? clientValidation.errors : [];
    const clientWarnings = clientValidation?.warnings ?? [];

    const errors = Array.from(new Set([...storeErrors, ...clientErrors]));
    // Filter out fixed headless CLI camera/contrast notes ([TL303]/[TL601]) and suppress static
    // userData.label reminders once runtime annotations are successfully extracted from glTF nodes.
    const warnings = Array.from(new Set([...storeWarnings, ...clientWarnings])).filter((item) => {
      const trimmed = item.trim();
      if (trimmed.startsWith('[TL303]') || trimmed.startsWith('[TL601]')) return false;
      if (hasRuntimeAnnotations && trimmed.includes('userData.label')) return false;
      return true;
    });
    const blocked = storeBlocked || Boolean(clientValidation?.blocked);
    const nonSecurityIssues = blocked ? [] : [...errors, ...warnings];

    return {
      blocked,
      errors,
      warnings,
      nonSecurityIssues,
    };
  }, [canvasValidation, clientValidation, hasRuntimeAnnotations]);

  const showStreamingFullPlaceholder =
    isStreaming && !normalizedCode && !mergedValidation.blocked;
  const isSecurityBlocked = !showStreamingFullPlaceholder && mergedValidation.blocked;
  const shouldMountViewport =
    ENABLE_THREE_LIVE_CANVAS &&
    moduleActive &&
    !isSecurityBlocked &&
    Boolean(normalizedCode);

  if (shouldMountViewport) {
    configureThreeLiveSandboxAssets();
  }

  const latestAssistantSteps = useMemo<ThinkingStep[]>(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.role === 'assistant') {
        return messages[i]?.steps ?? [];
      }
    }
    return [];
  }, [messages]);

  const streamingProgress = useMemo(
    () => parseStreamingThreeLiveProgress(streamingCode),
    [streamingCode],
  );

  const progressStages = useMemo(
    () =>
      buildProgressStages({
        steps: latestAssistantSteps,
        canvasPhase,
        streamingCode,
        isStreaming,
        isCompiling,
        isSceneLoaded,
        t,
      }),
    [
      latestAssistantSteps,
      canvasPhase,
      streamingCode,
      isStreaming,
      isCompiling,
      isSceneLoaded,
      t,
    ],
  );

  // Live 200ms timer while streaming
  useEffect(() => {
    if (!isStreaming) {
      const resetTimer = window.setTimeout(() => {
        setStreamTimer(null);
      }, 0);
      return () => window.clearTimeout(resetTimer);
    }
    const origin = streamStartTime ?? Date.now();
    const initTimer = window.setTimeout(() => {
      setStreamTimer({ origin, now: Date.now() });
    }, 0);
    const interval = window.setInterval(() => {
      setStreamTimer({ origin, now: Date.now() });
    }, 200);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [isStreaming, streamStartTime]);

  const elapsedSeconds = streamTimer
    ? Math.max(0, (streamTimer.now - streamTimer.origin) / 1000).toFixed(1)
    : '0.0';

  const exposureProps = useMemo(
    () => ({ exposure: isLight ? '1.28' : '1.08' }) as unknown as ThreeLiveExposureSpread,
    [isLight],
  );

  const codeFallbackAnnotations = useMemo(
    () => extractAnnotationsFromCodeFallback(normalizedCode),
    [normalizedCode],
  );

  const directoryAnnotations = useMemo(
    () => (annotations.length > 0 ? annotations : codeFallbackAnnotations),
    [annotations, codeFallbackAnnotations],
  );

  const groupedDirectory = useMemo<AnnotationGroup[]>(() => {
    const groups = new Map<string, SceneAnnotationItem[]>();
    const defaultLayer = t('threeLive.directory.defaultLayer');
    for (const item of directoryAnnotations) {
      const layer = item.layer || defaultLayer;
      const list = groups.get(layer);
      if (list) list.push(item);
      else groups.set(layer, [item]);
    }
    return Array.from(groups.entries()).map(([layer, items]) => ({ layer, items }));
  }, [directoryAnnotations, t]);

  const selectedAnnotation = useMemo(
    () =>
      annotations.find((item) => matchesSelectedAnnotation(item, selectedMeshName)) ?? null,
    [annotations, selectedMeshName],
  );

  const selectedHighlightMesh =
    selectedAnnotation?.primaryMeshName ||
    selectedAnnotation?.meshName ||
    selectedMeshName ||
    '';

  const reprojectAnnotations = useCallback(() => {
    if (annotationModeRef.current === 'hidden' || annotationsRef.current.length === 0) {
      if (projectedAnnotationsRef.current.length > 0) {
        setProjectedAnnotations([]);
      }
      return;
    }

    const viewerEl = viewerRef.current;
    const internal = (viewerEl as unknown as { viewer?: ThreeLiveInternalViewer } | null)?.viewer;
    if (!viewerEl || !internal || typeof internal.projectPointToScreen !== 'function') {
      return;
    }

    const rect = viewerEl.getBoundingClientRect();
    const fallbackRect = containerRef.current?.getBoundingClientRect();
    const width = rect.width || fallbackRect?.width || 0;
    const height = rect.height || fallbackRect?.height || 0;
    if (width <= 0 || height <= 0) return;

    const next = layoutProjectedAnnotations({
      annotations: annotationsRef.current,
      projectPoint: (point) => internal.projectPointToScreen?.(point),
      viewportWidth: width,
      viewportHeight: height,
      selectedMeshName: selectedMeshNameRef.current,
      explodeFactor: explodeFactorRef.current,
      cardWidth: CALLOUT_CARD_WIDTH,
      cardHeight: CALLOUT_CARD_HEIGHT,
      padX: 16,
      padY: 72,
    });

    if (!areProjectionsEqual(projectedAnnotationsRef.current, next)) {
      setProjectedAnnotations(next);
    }
  }, []);

  const bumpInteractionWindow = useCallback((durationMs = 520) => {
    setIsInteracting(true);
    if (interactTimerRef.current !== null) {
      window.clearTimeout(interactTimerRef.current);
    }
    interactTimerRef.current = window.setTimeout(() => {
      setIsInteracting(false);
      interactTimerRef.current = null;
    }, durationMs);
  }, []);

  const stopAutoTour = useCallback(() => {
    setAutoTour((prev) => (prev ? false : prev));
    setTourStageLabel((prev) => (prev ? '' : prev));
  }, []);

  const syncAnnotationsFromViewer = useCallback(() => {
    const viewerEl = viewerRef.current;
    const internal = (viewerEl as unknown as { viewer?: ThreeLiveInternalViewer } | null)?.viewer;
    const extracted = internal ? extractSceneAnnotations(internal) : [];
    const meta = extractTeardownSceneMeta(internal, normalizedCodeRef.current);

    // Snapshot original base mesh transforms and primitive materials for 60fps explode / X-Ray / Isolate
    const baseMap = new Map<number, Float32Array>();
    const primMap = new Map<number, PrimitiveOpacitySnapshot[]>();
    const meshes = Array.isArray(internal?.meshes) ? internal.meshes : [];
    for (let i = 0; i < meshes.length; i += 1) {
      const mesh = meshes[i];
      const mat = mesh?.transform;
      if (mat && mat.length >= 16) {
        baseMap.set(i, new Float32Array(Array.from(mat).slice(0, 16)));
      }
      if (Array.isArray(mesh?.primitives)) {
        primMap.set(
          i,
          mesh.primitives.map((prim) => {
            const c = prim?.baseColor;
            const alphaVal = c && c.length >= 4 ? Number(c[3]) : 1;
            const baseColor: [number, number, number, number] =
              c && c.length >= 4
                ? [
                    Number(c[0]) || 0,
                    Number(c[1]) || 0,
                    Number(c[2]) || 0,
                    Number.isFinite(alphaVal) ? alphaVal : 1,
                  ]
                : [
                    Number(c?.[0] ?? 0.8),
                    Number(c?.[1] ?? 0.8),
                    Number(c?.[2] ?? 0.8),
                    1,
                  ];
            return {
              baseColor,
              alphaMode: typeof prim?.alphaMode === 'string' ? prim.alphaMode : undefined,
            };
          }),
        );
      }
    }

    stopAutoTour();
    baseTransformsRef.current = baseMap;
    basePrimitivesRef.current = primMap;
    explodeFactorRef.current = 0;
    operationDirectionRef.current = 1;
    setExplodeFactor(0);
    setIsOperationPlaying(false);
    setXrayEnabled(false);
    setIsolateEnabled(false);
    setActiveView(null);
    setHoveredAnnotationId(null);
    setRuntimeTeardownMeta(meta);

    setAnnotations(extracted);
    annotationsRef.current = extracted;
    window.requestAnimationFrame(() => {
      reprojectAnnotations();
    });
  }, [reprojectAnnotations, stopAutoTour]);

  const applyExplodeValue = useCallback(
    (rawFactor: number) => {
      const clamped = Math.max(0, Math.min(1, Number.isFinite(rawFactor) ? rawFactor : 0));
      explodeFactorRef.current = clamped;
      setExplodeFactor(clamped);

      const viewerEl = viewerRef.current;
      const internal = (viewerEl as unknown as { viewer?: ThreeLiveInternalViewer } | null)?.viewer;
      if (!internal) return;

      if (clamped > 0.001) {
        viewerEl?.pauseAnimation?.();
      } else if (!document.hidden) {
        viewerEl?.playAnimation?.();
      }

      if (baseTransformsRef.current.size > 0 && annotationsRef.current.length > 0) {
        const explodedMap = buildExplodedMeshTransforms(
          baseTransformsRef.current,
          annotationsRef.current,
          clamped,
        );
        if (typeof internal.updateMeshTransforms === 'function') {
          internal.updateMeshTransforms(explodedMap);
        } else if (Array.isArray(internal.meshes)) {
          for (const [meshIdx, matrix] of explodedMap.entries()) {
            const target = internal.meshes[meshIdx]?.transform;
            if (target && 'set' in target && typeof (target as Float32Array).set === 'function') {
              (target as Float32Array).set(matrix);
            }
          }
        }
        internal.render?.();
      }

      window.requestAnimationFrame(() => {
        reprojectAnnotations();
      });
    },
    [reprojectAnnotations],
  );

  const applyCameraView = useCallback(
    (preset: TeardownViewPreset, options?: { fromTour?: boolean }) => {
      if (!options?.fromTour) {
        stopAutoTour();
      }
      setActiveView(preset.id);
      const viewerEl = viewerRef.current;
      const internal = (viewerEl as unknown as { viewer?: ThreeLiveInternalViewer } | null)?.viewer;
      if (internal && typeof internal.setCamera === 'function') {
        internal.setCamera(preset.thetaDeg, preset.phiDeg, undefined, preset.zoom);
        internal.render?.();
      } else if (viewerEl) {
        viewerEl.setAttribute(
          'camera-orbit',
          `${preset.thetaDeg}deg ${preset.phiDeg}deg auto`,
        );
      }
      bumpInteractionWindow(760);
    },
    [bumpInteractionWindow, stopAutoTour],
  );

  // Sync multi-mesh group highlighting directly on internal viewer when selectedMeshName changes
  useEffect(() => {
    const viewerEl = viewerRef.current;
    const internal = (viewerEl as unknown as { viewer?: ThreeLiveInternalViewer } | null)?.viewer;
    if (!internal) return;
    if (!selectedMeshName) {
      internal.setSelectedMeshes?.([]);
      return;
    }
    if (selectedAnnotation && selectedAnnotation.meshNames.length > 0) {
      internal.setSelectedMeshes?.(selectedAnnotation.meshNames);
    } else {
      internal.setSelectedMesh?.(selectedMeshName);
    }
  }, [selectedMeshName, selectedAnnotation, isSceneLoaded]);

  // Apply real-time X-Ray & Isolate opacity overrides directly to WebGL2 primitive materials
  useEffect(() => {
    if (!isSceneLoaded) return;
    const viewerEl = viewerRef.current;
    const internal = (viewerEl as unknown as { viewer?: ThreeLiveInternalViewer } | null)?.viewer;
    if (!internal) return;
    applyTeardownAlphaOverridesToViewer(
      internal,
      basePrimitivesRef.current,
      annotations,
      xrayEnabled,
      isolateEnabled,
      selectedMeshName,
    );
  }, [isSceneLoaded, annotations, xrayEnabled, isolateEnabled, selectedMeshName]);

  // Clear local mesh highlight if selectedNode is dismissed from AINodeOptimizeOverlay
  useEffect(() => {
    const prev = prevSelectedNodeRef.current;
    prevSelectedNodeRef.current = selectedNode;
    if (prev && !selectedNode && selectedMeshNameRef.current) {
      window.requestAnimationFrame(() => {
        setSelectedMeshName(null);
      });
    }
  }, [selectedNode]);

  // Keep exposure attribute synchronized on theme change
  useEffect(() => {
    const viewerEl = viewerRef.current;
    if (!viewerEl) return;
    viewerEl.setAttribute('exposure', isLight ? '1.28' : '1.08');
  }, [isLight, shouldMountViewport, viewportEpoch]);

  // Reproject whenever annotation mode, selection, HUD visibility, or loaded state changes
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      reprojectAnnotations();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [annotationMode, selectedMeshName, isSceneLoaded, annotations, hudHidden, reprojectAnnotations]);

  const handleCopySource = useCallback(async () => {
    const content = normalizedCode || canvasCode;
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  }, [canvasCode, normalizedCode]);

  const handleResetCamera = useCallback(
    (options?: { keepTour?: boolean }) => {
      if (!options?.keepTour) {
        stopAutoTour();
      }
      setActiveView(null);
      viewerRef.current?.resetCamera?.();
      bumpInteractionWindow(560);
    },
    [bumpInteractionWindow, stopAutoTour],
  );

  const handleClearSelectedMesh = useCallback(() => {
    stopAutoTour();
    setSelectedMeshName(null);
    setSelectedNode(null);
  }, [setSelectedNode, stopAutoTour]);

  const handleSelectAnnotation = useCallback(
    (item: SceneAnnotationItem) => {
      stopAutoTour();
      setSelectedMeshName(item.meshName);
      setSelectedNode({
        id: item.meshName,
        text: item.label || item.meshName,
        type: 'three_live',
      });
    },
    [setSelectedNode, stopAutoTour],
  );

  const handleToggleXray = useCallback(() => {
    stopAutoTour();
    setXrayEnabled((prev) => !prev);
  }, [stopAutoTour]);

  const handleToggleIsolate = useCallback(() => {
    stopAutoTour();
    const next = !isolateEnabled;
    setIsolateEnabled(next);
    if (next && !selectedMeshName && annotations.length > 0) {
      const primary = annotations.find((item) => !item.isShell) ?? annotations[0];
      if (primary) {
        setSelectedMeshName(primary.meshName);
      }
    }
  }, [annotations, isolateEnabled, selectedMeshName, stopAutoTour]);

  const handleToggleAutoTour = useCallback(() => {
    if (autoTour) {
      stopAutoTour();
      return;
    }
    setIsOperationPlaying(false);
    setAutoRotate(false);
    setAutoTour(true);
  }, [autoTour, stopAutoTour]);

  const handleToggleOperationPlay = useCallback(() => {
    stopAutoTour();
    setIsOperationPlaying((prev) => {
      const next = !prev;
      if (next) {
        if (explodeFactorRef.current >= 0.98) {
          operationDirectionRef.current = -1;
        } else if (explodeFactorRef.current <= 0.02) {
          operationDirectionRef.current = 1;
        }
      }
      return next;
    });
  }, [stopAutoTour]);

  const handleCycleOperationSpeed = useCallback(() => {
    setOperationSpeed((prev) => (prev === 0.5 ? 1 : prev === 1 ? 2 : 0.5));
  }, []);

  const handleResetAll = useCallback(() => {
    stopAutoTour();
    setIsOperationPlaying(false);
    setXrayEnabled(false);
    setIsolateEnabled(false);
    setSelectedMeshName(null);
    setSelectedNode(null);
    applyExplodeValue(0);
    handleResetCamera({ keepTour: true });
  }, [applyExplodeValue, handleResetCamera, setSelectedNode, stopAutoTour]);

  const handleOptimizeAppleLight = useCallback(() => {
    if (isStreaming || !normalizedCode) return;
    stopAutoTour();
    setCanvasMode('light');
    window.dispatchEvent(
      new CustomEvent('send-ai-message', {
        detail: {
          text: t('threeLive.restyle.prompt'),
          currentEngine: 'three_live',
        },
      }),
    );
  }, [isStreaming, normalizedCode, setCanvasMode, stopAutoTour, t]);

  const handleCycleAnnotationMode = useCallback(() => {
    setAnnotationMode((prev) =>
      prev === 'rail' ? 'focus' : prev === 'focus' ? 'hidden' : 'rail',
    );
  }, []);

  const handleReinitViewport = useCallback(() => {
    stopAutoTour();
    setContextLost(false);
    setRuntimeError(null);
    setCapabilityDeniedMsg(null);
    setSelectedMeshName(null);
    setHoveredAnnotationId(null);
    setExplodeFactor(0);
    explodeFactorRef.current = 0;
    setIsOperationPlaying(false);
    setXrayEnabled(false);
    setIsolateEnabled(false);
    setActiveView(null);
    setRuntimeTeardownMeta(null);
    baseTransformsRef.current = new Map();
    basePrimitivesRef.current = new Map();
    setAnnotations([]);
    setProjectedAnnotations([]);
    setViewportEpoch((prev) => prev + 1);
  }, [stopAutoTour]);

  // Clear selected node when leaving or unmounting the 3D canvas
  useEffect(() => {
    return () => {
      if (interactTimerRef.current !== null) {
        window.clearTimeout(interactTimerRef.current);
      }
      setSelectedNode(null);
    };
  }, [setSelectedNode]);

  // KeepAlive active module tracking for releasing WebGL2 context when backgrounded
  useEffect(() => {
    const handleModuleActive = (event: Event) => {
      const detail = (event as CustomEvent<ModuleActiveEventDetail>).detail;
      if (detail?.modulePath === '/diagram') {
        setModuleActive(Boolean(detail.active));
      }
    };
    window.addEventListener('smartdiagram:module-active', handleModuleActive);
    return () => {
      window.removeEventListener('smartdiagram:module-active', handleModuleActive);
    };
  }, []);

  // Pause rotation and animation when document becomes hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      const hidden = document.hidden;
      setIsPageHidden(hidden);
      const viewer = viewerRef.current;
      if (!viewer) return;
      if (hidden) {
        viewer.pauseAnimation?.();
        viewer.pause?.();
      } else {
        viewer.playAnimation?.();
        viewer.play?.();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Track viewport container dimensions to prevent 0x0 WebGL framebuffer compilation & reproject labels
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setHasNonZeroSize(width > 0 && height > 0);
      }
      reprojectAnnotations();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [reprojectAnnotations]);

  // Register PNG snapshot provider (with optional spatial annotations composited) for ExportButton
  useEffect(() => {
    if (!shouldMountViewport || contextLost) {
      registerThreeLiveSnapshotProvider(null);
      return;
    }

    registerThreeLiveSnapshotProvider(async () => {
      const viewer = viewerRef.current;
      if (!viewer || typeof viewer.toBlob !== 'function') return null;
      try {
        const baseBlob = await viewer.toBlob({ mimeType: 'image/png' });
        if (!baseBlob) return null;

        if (annotationModeRef.current === 'hidden' || projectedAnnotationsRef.current.length === 0) {
          return baseBlob;
        }

        const snapshotItems =
          annotationModeRef.current === 'rail'
            ? projectedAnnotationsRef.current
            : projectedAnnotationsRef.current.filter((item) =>
                matchesSelectedAnnotation(item, selectedMeshNameRef.current),
              );
        if (snapshotItems.length === 0) {
          return baseBlob;
        }

        const rect = viewer.getBoundingClientRect();
        const fallbackRect = containerRef.current?.getBoundingClientRect();
        const viewportWidth = rect.width || fallbackRect?.width || 0;
        const viewportHeight = rect.height || fallbackRect?.height || 0;
        if (viewportWidth <= 0 || viewportHeight <= 0) {
          return baseBlob;
        }

        return await compositeAnnotationsOnSnapshot(
          baseBlob,
          snapshotItems,
          viewportWidth,
          viewportHeight,
          isLightRef.current,
          selectedMeshNameRef.current,
        );
      } catch {
        return null;
      }
    });

    return () => {
      registerThreeLiveSnapshotProvider(null);
    };
  }, [shouldMountViewport, contextLost, viewportEpoch]);

  // Bind native DOM events on <three-live> (React 19 safe custom event listeners)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!shouldMountViewport || !viewer) return;

    const handlePointerDown = () => {
      stopAutoTour();
      setActiveView(null);
      if (interactTimerRef.current !== null) {
        window.clearTimeout(interactTimerRef.current);
        interactTimerRef.current = null;
      }
      setIsInteracting(true);
    };

    const handlePointerEnd = () => {
      bumpInteractionWindow(480);
    };

    const handleWheel = () => {
      stopAutoTour();
      setActiveView(null);
      bumpInteractionWindow(480);
    };

    const handleCameraChange = () => {
      reprojectAnnotations();
    };

    const handleMeshClick = (event: Event) => {
      stopAutoTour();
      const detail = (event as CustomEvent<ThreeLiveMeshClickDetail>).detail;
      const clickedName = detail?.meshName?.trim();
      const clickedNodeIdx = detail?.nodeIndex;
      if (!clickedName && typeof clickedNodeIdx !== 'number') return;

      const matched = annotationsRef.current.find(
        (item) =>
          (clickedName &&
            (item.meshName === clickedName ||
              item.primaryMeshName === clickedName ||
              item.meshNames.includes(clickedName))) ||
          (typeof clickedNodeIdx === 'number' && item.nodeIndex === clickedNodeIdx),
      );

      if (matched) {
        setSelectedMeshName(matched.meshName);
        setSelectedNode({
          id: matched.meshName,
          text: matched.label || matched.meshName,
          type: 'three_live',
        });
      } else if (clickedName) {
        setSelectedMeshName(clickedName);
        setSelectedNode({
          id: clickedName,
          text: clickedName,
          type: 'three_live',
        });
      }
    };

    const handleContextLost = (event: Event) => {
      stopAutoTour();
      const detail = (event as CustomEvent<{ originalEvent?: Event }>).detail;
      detail?.originalEvent?.preventDefault?.();
      setContextLost(true);
    };

    const handleContextRestored = () => {
      setContextLost(false);
      setRuntimeError(null);
      setRestoreRevision((prev) => prev + 1);
    };

    const handleLoad = () => {
      setIsCompiling(false);
      setIsSceneLoaded(true);
      setRuntimeError(null);
      setCapabilityDeniedMsg(null);
      syncAnnotationsFromViewer();
    };

    const handleError = (event: Event) => {
      const detail = (event as CustomEvent<ThreeLiveErrorDetail>).detail;
      setIsCompiling(false);
      const rawMessage = detail?.message;
      const fallback =
        detail?.error instanceof Error ? detail.error.message : undefined;
      setRuntimeError(
        rawMessage ||
          fallback ||
          tr('3D 场景渲染或脚本执行失败', 'Failed to compile or render 3D scene'),
      );
    };

    const handleCapabilityDenied = (event: Event) => {
      const detail = (event as CustomEvent<ThreeLiveCapabilityDeniedDetail>).detail;
      const cap = detail?.capability || 'unknown';
      const action = detail?.action ? ` (${detail.action})` : '';
      const reason = detail?.reason ? `: ${detail.reason}` : '';
      setCapabilityDeniedMsg(
        tr(
          `沙盒权限拦截 [${cap}${action}]${reason}`,
          `Sandbox capability denied [${cap}${action}]${reason}`,
        ),
      );
    };

    viewer.addEventListener('pointerdown', handlePointerDown);
    viewer.addEventListener('pointerup', handlePointerEnd);
    viewer.addEventListener('pointercancel', handlePointerEnd);
    viewer.addEventListener('wheel', handleWheel, { passive: true });
    viewer.addEventListener('camera-change', handleCameraChange);
    viewer.addEventListener('meshclick', handleMeshClick);
    viewer.addEventListener('three-context-lost', handleContextLost);
    viewer.addEventListener('three-context-restored', handleContextRestored);
    viewer.addEventListener('three-load', handleLoad);
    viewer.addEventListener('three-error', handleError);
    viewer.addEventListener('three-capability-denied', handleCapabilityDenied);

    return () => {
      viewer.removeEventListener('pointerdown', handlePointerDown);
      viewer.removeEventListener('pointerup', handlePointerEnd);
      viewer.removeEventListener('pointercancel', handlePointerEnd);
      viewer.removeEventListener('wheel', handleWheel);
      viewer.removeEventListener('camera-change', handleCameraChange);
      viewer.removeEventListener('meshclick', handleMeshClick);
      viewer.removeEventListener('three-context-lost', handleContextLost);
      viewer.removeEventListener('three-context-restored', handleContextRestored);
      viewer.removeEventListener('three-load', handleLoad);
      viewer.removeEventListener('three-error', handleError);
      viewer.removeEventListener('three-capability-denied', handleCapabilityDenied);
    };
  }, [
    shouldMountViewport,
    viewportEpoch,
    setSelectedNode,
    tr,
    reprojectAnnotations,
    syncAnnotationsFromViewer,
    stopAutoTour,
    bumpInteractionWindow,
  ]);

  // Execute verified Three-Live script only on stable non-streaming code
  useEffect(() => {
    if (
      !shouldMountViewport ||
      !hasNonZeroSize ||
      isStreaming ||
      isSecurityBlocked ||
      contextLost ||
      !normalizedCode
    ) {
      return;
    }

    const viewer = viewerRef.current;
    if (!viewer) return;

    configureThreeLiveSandboxAssets();
    const seq = ++execSeqRef.current;
    let cancelled = false;

    const execute = async () => {
      await Promise.resolve();
      if (cancelled || seq !== execSeqRef.current) return;

      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;

      stopAutoTour();
      setIsOperationPlaying(false);
      setIsCompiling(true);
      setIsSceneLoaded(false);
      setRuntimeError(null);
      setCapabilityDeniedMsg(null);
      setSelectedMeshName(null);
      setRuntimeTeardownMeta(null);
      setAnnotations([]);
      setProjectedAnnotations([]);

      try {
        const loadedKits = await prepareThreeLiveSandboxForCode(
          ThreeLiveRuntime as unknown as ThreeLiveStaticRuntime,
          normalizedCode,
        );
        if (cancelled || seq !== execSeqRef.current) return;
        setActiveKits(loadedKits);

        await viewer.executeScript(normalizedCode);
        if (cancelled || seq !== execSeqRef.current) return;
        setIsCompiling(false);
        setIsSceneLoaded(true);
        syncAnnotationsFromViewer();
      } catch (err: unknown) {
        if (cancelled || seq !== execSeqRef.current) return;
        setIsCompiling(false);
        setRuntimeError(err instanceof Error ? err.message : String(err));
      }
    };

    void execute();

    return () => {
      cancelled = true;
    };
  }, [
    shouldMountViewport,
    hasNonZeroSize,
    isStreaming,
    isSecurityBlocked,
    contextLost,
    normalizedCode,
    canvasRenderRevision,
    viewportEpoch,
    restoreRevision,
    syncAnnotationsFromViewer,
    stopAutoTour,
  ]);

  // Playable bottom OPERATION explode timeline animation loop
  useEffect(() => {
    if (
      !isOperationPlaying ||
      autoTour ||
      !shouldMountViewport ||
      !isSceneLoaded ||
      contextLost ||
      isStreaming ||
      isPageHidden ||
      !moduleActive ||
      annotations.length <= 1
    ) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      let next = explodeFactorRef.current + dt * 0.34 * operationSpeedRef.current * operationDirectionRef.current;
      if (next >= 1) {
        next = 1;
        operationDirectionRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        operationDirectionRef.current = 1;
      }
      applyExplodeValue(next);
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [
    isOperationPlaying,
    autoTour,
    shouldMountViewport,
    isSceneLoaded,
    contextLost,
    isStreaming,
    isPageHidden,
    moduleActive,
    annotations.length,
    applyExplodeValue,
  ]);

  // Auto-Tour multi-stage orchestrator (Views -> Explode 68% -> X-Ray -> Core Isolate -> Assemble)
  useEffect(() => {
    if (
      !autoTour ||
      !shouldMountViewport ||
      !isSceneLoaded ||
      contextLost ||
      isStreaming ||
      isPageHidden ||
      !moduleActive
    ) {
      return;
    }

    const timers = new Set<number>();
    let tweenFrameId = 0;
    let cancelled = false;

    const cleanup = () => {
      cancelled = true;
      for (const id of timers) {
        window.clearTimeout(id);
      }
      timers.clear();
      if (tweenFrameId) {
        window.cancelAnimationFrame(tweenFrameId);
        tweenFrameId = 0;
      }
    };

    const schedule = (delayMs: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!cancelled) fn();
      }, delayMs);
      timers.add(id);
    };

    const tweenExplode = (targetFactor: number, durationMs: number) => {
      if (tweenFrameId) {
        window.cancelAnimationFrame(tweenFrameId);
        tweenFrameId = 0;
      }
      const startFactor = explodeFactorRef.current;
      if (Math.abs(targetFactor - startFactor) < 0.005 || durationMs <= 0) {
        applyExplodeValue(targetFactor);
        return;
      }
      const startedAt = performance.now();
      const step = (now: number) => {
        if (cancelled) return;
        const progress = Math.min(1, (now - startedAt) / durationMs);
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        applyExplodeValue(startFactor + (targetFactor - startFactor) * eased);
        if (progress < 1) {
          tweenFrameId = window.requestAnimationFrame(step);
        } else {
          tweenFrameId = 0;
        }
      };
      tweenFrameId = window.requestAnimationFrame(step);
    };

    const runCycle = () => {
      if (cancelled) return;
      const items = annotationsRef.current;
      const coreParts = items.filter((item) => !item.isShell);
      const focusCandidates = (coreParts.length > 0 ? coreParts : items).slice(0, 3);

      // Stage 1: Hero overview
      setTourStageLabel(tTeardown('tourStageHero', '全景', 'HERO'));
      setIsolateEnabled(false);
      setXrayEnabled(false);
      setSelectedMeshName(null);
      applyCameraView(TEARDOWN_VIEWS[0], { fromTour: true });
      tweenExplode(0, 650);

      // Stage 2: Exploded 68%
      schedule(1700, () => {
        setTourStageLabel(tTeardown('tourStageExplode', '拆解 68%', 'EXPLODE 68%'));
        tweenExplode(0.68, 1300);
      });

      // Stage 3: X-Ray Cutaway + Top 3/4 view
      schedule(3500, () => {
        setTourStageLabel(tTeardown('tourStageXray', '透视', 'X-RAY'));
        setXrayEnabled(true);
        applyCameraView(TEARDOWN_VIEWS[3], { fromTour: true });
      });

      // Stage 4: Isolate sequence across top core parts
      let cursor = 5500;
      focusCandidates.forEach((part, idx) => {
        schedule(cursor, () => {
          setTourStageLabel(part.label);
          setSelectedMeshName(part.meshName);
          setIsolateEnabled(true);
          applyCameraView(
            idx % 2 === 0 ? TEARDOWN_VIEWS[1] : TEARDOWN_VIEWS[0],
            { fromTour: true },
          );
        });
        cursor += 2100;
      });

      // Stage 5: Assemble back cleanly
      const assembleAt = focusCandidates.length > 0 ? cursor + 200 : 5600;
      schedule(assembleAt, () => {
        setTourStageLabel(tTeardown('tourStageAssemble', '合拢', 'ASSEMBLE'));
        setIsolateEnabled(false);
        setXrayEnabled(false);
        setSelectedMeshName(null);
        applyCameraView(TEARDOWN_VIEWS[2], { fromTour: true });
        tweenExplode(0, 1200);
      });

      // Loop cycle
      schedule(assembleAt + 2000, runCycle);
    };

    schedule(0, runCycle);

    return () => {
      cleanup();
    };
  }, [
    autoTour,
    shouldMountViewport,
    isSceneLoaded,
    contextLost,
    isStreaming,
    isPageHidden,
    moduleActive,
    applyCameraView,
    applyExplodeValue,
    tTeardown,
  ]);

  // Global Teardown Console keyboard shortcuts (Space, H, 1-4, X, I, R)
  useEffect(() => {
    if (!moduleActive || !shouldMountViewport || isStreaming || contextLost) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toUpperCase() || '';
      if (
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        Boolean(target?.isContentEditable) ||
        Boolean(target?.closest?.('[contenteditable="true"]'))
      ) {
        return;
      }

      const key = event.key;
      if (key === ' ' || event.code === 'Space') {
        if (
          tagName === 'BUTTON' ||
          tagName === 'A' ||
          target?.getAttribute?.('role') === 'button'
        ) {
          return;
        }
        event.preventDefault();
        if (autoTourRef.current) {
          stopAutoTour();
        } else if (annotationsRef.current.length > 1) {
          setIsOperationPlaying((prev) => {
            const next = !prev;
            if (next) {
              if (explodeFactorRef.current >= 0.98) {
                operationDirectionRef.current = -1;
              } else if (explodeFactorRef.current <= 0.02) {
                operationDirectionRef.current = 1;
              }
            }
            return next;
          });
        } else {
          handleToggleAutoTour();
        }
        return;
      }

      if (key === 'h' || key === 'H') {
        setHudHidden((prev) => !prev);
        return;
      }

      if (!isSceneLoaded) return;

      if (key === '1' || key === '2' || key === '3' || key === '4') {
        const preset = TEARDOWN_VIEWS[Number(key) - 1];
        if (preset) {
          applyCameraView(preset);
        }
        return;
      }

      if (key === 'x' || key === 'X') {
        handleToggleXray();
        return;
      }

      if (key === 'i' || key === 'I') {
        handleToggleIsolate();
        return;
      }

      if (key === 'r' || key === 'R') {
        handleResetAll();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    moduleActive,
    shouldMountViewport,
    isStreaming,
    contextLost,
    isSceneLoaded,
    stopAutoTour,
    handleToggleAutoTour,
    applyCameraView,
    handleToggleXray,
    handleToggleIsolate,
    handleResetAll,
  ]);

  const effectiveAutoRotate = autoRotate && !isPageHidden;

  // Run projection rAF loop ONLY while autoRotate or user interaction is active (0 overhead when idle)
  useEffect(() => {
    if (
      !shouldMountViewport ||
      annotationMode === 'hidden' ||
      !isSceneLoaded ||
      isPageHidden ||
      !moduleActive ||
      annotations.length === 0 ||
      (!effectiveAutoRotate && !isInteracting)
    ) {
      return;
    }

    let frameId = 0;
    const tick = () => {
      reprojectAnnotations();
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [
    shouldMountViewport,
    annotationMode,
    isSceneLoaded,
    isPageHidden,
    moduleActive,
    annotations.length,
    effectiveAutoRotate,
    isInteracting,
    reprojectAnnotations,
  ]);

  const studioBgClass = isLight
    ? 'bg-gradient-to-b from-[#f4f3ef] via-[#ebe9e3] to-[#e2dfd7] text-stone-900'
    : 'bg-gradient-to-b from-[#0b0c0e] via-[#0e1014] to-[#111318] text-zinc-100';

  // Feature flag disabled fallback — never instantiate WebGL2
  if (!ENABLE_THREE_LIVE_CANVAS) {
    const rawPreview = normalizedCode || canvasCode;
    return (
      <div
        ref={containerRef}
        className={`w-full h-full flex items-center justify-center p-6 overflow-auto ${studioBgClass}`}
      >
        <div
          className={`w-full max-w-2xl rounded-2xl border p-6 shadow-xl backdrop-blur-md space-y-4 ${
            isLight
              ? 'border-slate-200 bg-white/90 text-slate-800'
              : 'border-slate-800 bg-slate-900/90 text-slate-100'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-500 shrink-0">
              <Box className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="text-sm font-semibold">
                {tr('3D 空间场景画布（实验特性未开启）', '3D Spatial Canvas (Experimental Flag Disabled)')}
              </h3>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {tr(
                  '当前环境未开启实验性 WebGL2 3D 沙盒渲染。如需启用，请配置环境变量 VITE_ENABLE_THREE_LIVE_CANVAS=true 后重启前端服务。',
                  'Experimental WebGL2 3D sandbox rendering is currently disabled. Set VITE_ENABLE_THREE_LIVE_CANVAS=true to enable interactive rendering.',
                )}
              </p>
            </div>
          </div>

          {rawPreview && (
            <SourceCodeViewer
              code={rawPreview}
              isLight={isLight}
              isEn={isEn}
              copied={copied}
              onCopy={() => void handleCopySource()}
              maxHeightClass="max-h-80"
            />
          )}
        </div>
      </div>
    );
  }

  // Security gate rejection card — never execute blocked code
  if (isSecurityBlocked) {
    const rawPreview = normalizedCode || canvasCode;
    return (
      <div
        ref={containerRef}
        className={`w-full h-full flex items-center justify-center p-6 overflow-auto ${studioBgClass}`}
      >
        <div
          className={`w-full max-w-2xl rounded-2xl border p-6 shadow-xl backdrop-blur-md space-y-4 ${
            isLight
              ? 'border-red-200 bg-red-50/95 text-red-950'
              : 'border-red-500/30 bg-red-950/35 text-red-100'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                isLight ? 'bg-red-100 text-red-600' : 'bg-red-500/20 text-red-400'
              }`}
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <h3 className="text-sm font-semibold">
                {tr('3D 脚本未通过安全门禁校验', '3D Script Blocked by Security Gate')}
              </h3>
              <p className={`text-xs ${isLight ? 'text-red-800/80' : 'text-red-200/80'}`}>
                {tr(
                  '为确保沙盒隔离安全，以下脚本已被禁止在 3D 视口中编译执行：',
                  'Execution in the 3D sandbox has been blocked due to the following security checks:',
                )}
              </p>
              {mergedValidation.errors.length > 0 && (
                <ul className="space-y-1 pt-1 text-xs list-disc list-inside">
                  {mergedValidation.errors.map((err, index) => (
                    <li key={`${err}-${index}`} className="break-words">
                      {err}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {rawPreview && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowBlockedSource((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  isLight
                    ? 'border-red-200 bg-white hover:bg-red-100/60 text-red-900'
                    : 'border-red-500/30 bg-slate-900/70 hover:bg-red-950/60 text-red-100'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                {showBlockedSource
                  ? tr('收起只读源码', 'Hide Read-only Source')
                  : tr('展开只读源码', 'Inspect Read-only Source')}
              </button>

              {showBlockedSource && (
                <SourceCodeViewer
                  code={rawPreview}
                  isLight={isLight}
                  isEn={isEn}
                  copied={copied}
                  onCopy={() => void handleCopySource()}
                  maxHeightClass="max-h-72"
                />
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Streaming initial state (before stable code is finalized)
  if (showStreamingFullPlaceholder) {
    return (
      <div
        ref={containerRef}
        className={`w-full h-full relative flex items-center justify-center p-6 overflow-auto ${studioBgClass}`}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-80"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.95) 0%, rgba(226, 232, 240, 0.45) 60%, rgba(203, 213, 225, 0.45) 100%)'
              : 'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.14), transparent 60%)',
          }}
        />
        <div className="relative z-10 w-full flex justify-center">
          <StreamingProgressHud
            isLight={isLight}
            isUpdating={false}
            elapsedSeconds={elapsedSeconds}
            stages={progressStages}
            streamingCode={streamingCode}
            lineCount={streamingProgress.lineCount}
            byteCount={streamingProgress.byteCount}
            discoveredParts={streamingProgress.discoveredParts}
            hasLighting={streamingProgress.hasLighting}
            hasAnimation={streamingProgress.hasAnimation}
            showLiveCode={showLiveCode}
            onToggleLiveCode={() => setShowLiveCode((prev) => !prev)}
            t={t}
          />
        </div>
      </div>
    );
  }

  // Empty state (no script yet)
  if (!normalizedCode) {
    return (
      <div
        ref={containerRef}
        className={`w-full h-full flex items-center justify-center p-6 ${studioBgClass}`}
      >
        <div className="text-center space-y-2 max-w-sm">
          <div className="mx-auto w-11 h-11 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
            <Box className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium">
            {tr('3D 空间场景画布已就绪', '3D Spatial Viewport Ready')}
          </p>
          <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            {tr(
              '在左侧输入场景描述（如建筑结构、机械零件或空间拓扑）即可生成可交互 3D 模型',
              'Describe a 3D model or spatial assembly in the chat to generate an interactive WebGL2 scene',
            )}
          </p>
        </div>
      </div>
    );
  }

  const selectedLabel =
    selectedAnnotation?.label || selectedMeshName || '';

  return (
    <div
      ref={containerRef}
      className={`w-full h-full relative overflow-hidden select-none transition-colors duration-300 ${studioBgClass}`}
    >
      {/* Teardown studio cyclorama floor vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 82% 68% at 50% 44%, rgba(255, 255, 255, 0.72) 0%, rgba(235, 233, 227, 0.35) 58%, rgba(226, 223, 215, 0.65) 100%)'
            : 'radial-gradient(ellipse 82% 68% at 50% 45%, rgba(227, 86, 42, 0.045) 0%, rgba(17, 19, 24, 0.45) 56%, rgba(11, 12, 14, 0.86) 100%)',
        }}
      />

      {/* Minimal floating restore pill when Console HUD is hidden (H) */}
      {hudHidden && (
        <div className="absolute top-3 right-3 z-30 pointer-events-auto">
          <button
            type="button"
            onClick={() => setHudHidden(false)}
            title={tTeardown('restoreHud', '显示控制台 (H)', 'Show HUD (H)')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-mono font-medium backdrop-blur-md shadow-md transition-colors cursor-pointer ${
              isLight
                ? 'border-stone-300/90 bg-[#f8f7f4]/90 hover:bg-white text-stone-800'
                : 'border-zinc-700/80 bg-[#12141a]/90 hover:bg-[#1a1d26] text-zinc-100'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-[#e3562a]" />
            <span>{tTeardown('restoreHud', '显示控制台 (H)', 'Show HUD (H)')}</span>
          </button>
        </div>
      )}

      {/* Top Teardown Console HUD (Left: Nameplate/Badges | Center: Auto-Tour | Right: Views/X-Ray/Isolate/Tools) */}
      {!hudHidden && (
        <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          {/* Left Status + Machine Nameplate + Kits + Restyle + QA + Selection */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium backdrop-blur-md shadow-sm ${
                isLight
                  ? 'border-stone-300/85 bg-[#f8f7f4]/88 text-stone-700'
                  : 'border-zinc-700/80 bg-[#12141a]/85 text-zinc-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  contextLost
                    ? 'bg-amber-500'
                    : runtimeError || capabilityDeniedMsg
                      ? 'bg-red-500'
                      : isCompiling || isStreaming
                        ? 'bg-[#e3562a] animate-pulse'
                        : isSceneLoaded
                          ? 'bg-emerald-500'
                          : 'bg-stone-400'
                }`}
              />
              <span className="font-mono text-[10.5px] tracking-tight">Three-Live WebGL2</span>
            </div>

            {teardownMeta && (teardownMeta.code || teardownMeta.title) && (
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] backdrop-blur-md shadow-sm max-w-[260px] ${
                  isLight
                    ? 'border-stone-300/85 bg-[#f8f7f4]/90 text-stone-800'
                    : 'border-zinc-700/80 bg-[#12141a]/88 text-zinc-100'
                }`}
              >
                {teardownMeta.code && (
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#e3562a] shrink-0">
                    {teardownMeta.code}
                  </span>
                )}
                {teardownMeta.code && teardownMeta.title && (
                  <span className={`text-[10px] ${isLight ? 'text-stone-400' : 'text-zinc-600'}`}>
                    /
                  </span>
                )}
                {teardownMeta.title && (
                  <span className="font-semibold text-[11px] truncate">{teardownMeta.title}</span>
                )}
              </div>
            )}

            {activeKits.length > 0 && (
              <div
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium backdrop-blur-md shadow-sm ${
                  isLight
                    ? 'border-indigo-200/80 bg-indigo-50/85 text-indigo-700'
                    : 'border-indigo-500/35 bg-indigo-950/60 text-indigo-200'
                }`}
              >
                <span>
                  {t('threeLive.kits.activeBadge', {
                    kits: activeKits
                      .map((id) => {
                        const meta = KIT_META_BY_ID.get(id);
                        return meta ? (isEn ? meta.labelEn : meta.labelZh) : id;
                      })
                      .join(' · '),
                  })}
                </span>
              </div>
            )}

            {!isStreaming && Boolean(normalizedCode) && (
              <button
                type="button"
                onClick={handleOptimizeAppleLight}
                title={t('threeLive.restyle.title')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium backdrop-blur-md shadow-sm transition-colors cursor-pointer ${
                  isLight
                    ? 'border-stone-300/85 bg-[#f8f7f4]/88 hover:bg-white text-stone-700'
                    : 'border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200'
                }`}
              >
                <Sparkles className="w-3 h-3 text-[#e3562a]" />
                <span>{t('threeLive.restyle.button')}</span>
              </button>
            )}

            {mergedValidation.nonSecurityIssues.length > 0 && !contextLost && !runtimeError && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowWarningsPanel((prev) => !prev)}
                  aria-expanded={showWarningsPanel}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium backdrop-blur-md shadow-sm transition-colors cursor-pointer ${
                    isLight
                      ? 'border-amber-200 bg-amber-50/90 hover:bg-amber-100/90 text-amber-800'
                      : 'border-amber-500/35 bg-amber-950/60 hover:bg-amber-900/60 text-amber-200'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3 text-amber-500" />
                  <span>
                    {tr(
                      `${mergedValidation.nonSecurityIssues.length} 条构图提示`,
                      `${mergedValidation.nonSecurityIssues.length} QA notes`,
                    )}
                  </span>
                </button>
                {showWarningsPanel && (
                  <div
                    className={`absolute left-0 top-9 w-80 max-w-[calc(100vw-3rem)] rounded-xl border p-3 text-xs shadow-xl backdrop-blur-md z-30 space-y-1.5 ${
                      isLight
                        ? 'border-amber-200 bg-white/95 text-amber-950'
                        : 'border-amber-500/35 bg-slate-900/95 text-amber-100'
                    }`}
                  >
                    {mergedValidation.nonSecurityIssues.slice(0, 5).map((issue, idx) => (
                      <p key={`${issue}-${idx}`} className="leading-relaxed break-words">
                        • {issue}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selectedMeshName && (
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium backdrop-blur-md shadow-sm ${
                  isLight
                    ? 'border-[#e3562a]/40 bg-[#fff5f2]/95 text-[#9a3412]'
                    : 'border-[#e3562a]/45 bg-[#e3562a]/15 text-orange-200'
                }`}
              >
                <span className="max-w-[160px] truncate">
                  {tr('选中部件', 'Selected')}: {selectedLabel}
                </span>
                <button
                  type="button"
                  onClick={handleClearSelectedMesh}
                  aria-label={tr('清除选中部件', 'Clear selected mesh')}
                  className="p-0.5 rounded-full hover:bg-[#e3562a]/20 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Auto-Tour Capsule (stays inline with left status pills so it never collides with Export menu) */}
            {isSceneLoaded && !contextLost && !isStreaming && !isCompiling && !runtimeError && (
              <button
                type="button"
                data-testid="teardown-tour-toggle"
                onClick={handleToggleAutoTour}
                aria-pressed={autoTour}
                title={tTeardown(
                  'autoTourTitle',
                  '开启或暂停自动拆解巡礼（任意手动操作即接管）',
                  'Start or pause Auto Teardown Tour (manual interaction takes over)',
                )}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold backdrop-blur-md shadow-md transition-all cursor-pointer ${
                  autoTour
                    ? 'border-[#e3562a] bg-[#e3562a] text-white shadow-[0_4px_16px_rgba(227,86,42,0.35)]'
                    : isLight
                      ? 'border-stone-300/90 bg-[#f8f7f4]/92 hover:bg-white text-stone-800'
                      : 'border-zinc-700/80 bg-[#12141a]/90 hover:bg-[#1a1d25] text-zinc-100'
                }`}
              >
                {autoTour ? (
                  <Pause className="w-3 h-3 fill-current" />
                ) : (
                  <Play className="w-3 h-3 fill-current text-[#e3562a]" />
                )}
                <span className="tracking-tight whitespace-nowrap">
                  {autoTour
                    ? tTeardown('autoTourActive', '巡礼中', 'Touring')
                    : tTeardown('autoTourStart', '自动巡礼', 'Auto Tour')}
                </span>
                {autoTour && tourStageLabel && (
                  <span className="ml-0.5 pl-1.5 border-l border-white/35 font-mono text-[10px] uppercase tracking-wider max-w-[110px] truncate">
                    {tourStageLabel}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Right Console Toolbar: VIEWS + X-RAY + ISOLATE + Utilities */}
          <div
            className={`ml-auto flex flex-wrap items-center gap-1 p-1 rounded-full border backdrop-blur-md shadow-md pointer-events-auto ${
              isLight
                ? 'border-stone-300/90 bg-[#f8f7f4]/90 text-stone-700'
                : 'border-zinc-700/80 bg-[#12141a]/88 text-zinc-200'
            }`}
          >
            {/* Camera View Presets (1-4) */}
            <div
              className={`inline-flex items-center gap-0.5 pr-1 mr-0.5 border-r ${
                isLight ? 'border-stone-300/80' : 'border-zinc-700/80'
              }`}
              role="group"
              aria-label={tTeardown('viewsLabel', '视角', 'VIEWS')}
            >
              {TEARDOWN_VIEWS.map((preset) => {
                const isActive = activeView === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyCameraView(preset)}
                    aria-pressed={isActive}
                    title={`${preset.label} (${preset.shortcut})`}
                    className={`px-2 py-1 rounded-full font-mono text-[10px] font-semibold tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#e3562a] text-white shadow-xs'
                        : isLight
                          ? 'hover:bg-stone-200/70 text-stone-600'
                          : 'hover:bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* X-Ray & Isolate Mode Toggles */}
            <button
              type="button"
              onClick={handleToggleXray}
              aria-pressed={xrayEnabled}
              title={tTeardown('xrayTitle', '外壳透视 (X)', 'X-Ray Shell Cutaway (X)')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
                xrayEnabled
                  ? 'bg-[#e3562a]/15 text-[#e3562a] ring-1 ring-[#e3562a]/50'
                  : isLight
                    ? 'hover:bg-stone-200/70 text-stone-600'
                    : 'hover:bg-zinc-800 text-zinc-300'
              }`}
            >
              <Scan className="w-3 h-3" />
              <span>{tTeardown('xray', '透视', 'X-RAY')}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleIsolate}
              aria-pressed={isolateEnabled}
              title={tTeardown('isolateTitle', '隔离选中部件 (I)', 'Isolate Selected Part (I)')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
                isolateEnabled
                  ? 'bg-[#e3562a]/15 text-[#e3562a] ring-1 ring-[#e3562a]/50'
                  : isLight
                    ? 'hover:bg-stone-200/70 text-stone-600'
                    : 'hover:bg-zinc-800 text-zinc-300'
              }`}
            >
              <Focus className="w-3 h-3" />
              <span>{tTeardown('isolate', '隔离', 'ISOLATE')}</span>
            </button>

            <span
              className={`h-4 w-px mx-0.5 ${isLight ? 'bg-stone-300/80' : 'bg-zinc-700/80'}`}
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={handleResetAll}
              title={tr('重置视角与装配件 (R)', 'Reset Camera & Assembly (R)')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                isLight ? 'hover:bg-stone-200/70 text-stone-700' : 'hover:bg-zinc-800 text-zinc-200'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{tr('重置', 'Reset')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopAutoTour();
                setAutoRotate((prev) => !prev);
              }}
              title={tr('自动旋转开关', 'Toggle Auto-Rotate')}
              aria-pressed={autoRotate}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                autoRotate
                  ? isLight
                    ? 'bg-stone-200/90 text-stone-900'
                    : 'bg-zinc-700 text-white'
                  : isLight
                    ? 'hover:bg-stone-200/70 text-stone-500'
                    : 'hover:bg-zinc-800 text-zinc-400'
              }`}
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">{tr('旋转', 'Spin')}</span>
            </button>

            <button
              type="button"
              onClick={handleCycleAnnotationMode}
              title={t('threeLive.annotations.cycleTitle')}
              aria-pressed={annotationMode !== 'hidden'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                annotationMode !== 'hidden'
                  ? isLight
                    ? 'bg-stone-200/80 text-stone-900'
                    : 'bg-zinc-700/80 text-zinc-100'
                  : isLight
                    ? 'hover:bg-stone-200/70 text-stone-500'
                    : 'hover:bg-zinc-800 text-zinc-400'
              }`}
            >
              {annotationMode === 'hidden' ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span className="hidden xl:inline">
                {annotationMode === 'rail'
                  ? t('threeLive.annotations.modeRail')
                  : annotationMode === 'focus'
                    ? t('threeLive.annotations.modeFocus')
                    : t('threeLive.annotations.modeHidden')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowDirectory((prev) => !prev)}
              title={t('threeLive.directory.title')}
              aria-pressed={showDirectory}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                showDirectory
                  ? isLight
                    ? 'bg-stone-900 text-white'
                    : 'bg-zinc-100 text-zinc-900'
                  : isLight
                    ? 'hover:bg-stone-200/70 text-stone-700'
                    : 'hover:bg-zinc-800 text-zinc-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {t('threeLive.directory.button', { count: directoryAnnotations.length })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCanvasMode(isLight ? 'dark' : 'light')}
              title={t('threeLive.theme.toggleTitle')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                isLight ? 'hover:bg-stone-200/70 text-stone-700' : 'hover:bg-zinc-800 text-zinc-200'
              }`}
            >
              {isLight ? (
                <Moon className="w-3.5 h-3.5 text-stone-600" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowSource((prev) => !prev)}
              title={tr('显示/隐藏源码', 'Show/Hide Source')}
              aria-pressed={showSource}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                showSource
                  ? isLight
                    ? 'bg-stone-900 text-white'
                    : 'bg-zinc-100 text-zinc-900'
                  : isLight
                    ? 'hover:bg-stone-200/70 text-stone-700'
                    : 'hover:bg-zinc-800 text-zinc-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setHudHidden(true)}
              title={tTeardown('hideHudTitle', '隐藏 HUD 面板 (H)', 'Hide Console HUD (H)')}
              aria-label={tTeardown('hideHudTitle', '隐藏 HUD 面板 (H)', 'Hide Console HUD (H)')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                isLight ? 'hover:bg-stone-200/70 text-stone-500' : 'hover:bg-zinc-800 text-zinc-400'
              }`}
            >
              H
            </button>
          </div>
        </div>
      )}

      {/* Main <three-live> viewport — unmounted when KeepAlive module is inactive */}
      {shouldMountViewport && (
        <three-live
          key={viewportEpoch}
          ref={viewerRef}
          className="relative z-10 block h-full w-full outline-none"
          sandbox="iframe"
          allow-client-scripts=""
          camera-controls=""
          auto-rotate={effectiveAutoRotate ? '' : undefined}
          {...exposureProps}
          shadow-maps="pcf"
          shadow-intensity={isLight ? '0.44' : '0.65'}
          shadow-softness="0.92"
          ar=""
          ar-modes="quick-look scene-viewer webxr"
          tone-mapping="neutral"
          selected-mesh={selectedHighlightMesh}
          outline-selected=""
          outline-color="#e3562a"
        />
      )}

      {/* 3D Spatial Technical Leader Callouts Overlay (outer left/right rails + 3-4px geometry dots) */}
      {!hudHidden &&
        shouldMountViewport &&
        annotationMode !== 'hidden' &&
        isSceneLoaded &&
        !contextLost &&
        !isStreaming &&
        projectedAnnotations.length > 0 && (() => {
          const activeFocusId =
            hoveredAnnotationId ||
            projectedAnnotations.find((item) => matchesSelectedAnnotation(item, selectedMeshName))
              ?.id ||
            null;
          const hasFocus = activeFocusId !== null;
          const visibleCallouts =
            annotationMode === 'rail'
              ? projectedAnnotations
              : projectedAnnotations.filter((item) => item.id === activeFocusId);

          return (
            <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden">
              {/* Thin 0.9px SVG elbow leader lines docking strictly to rail card edges */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {visibleCallouts.map((item) => {
                  const selected =
                    matchesSelectedAnnotation(item, selectedMeshName) ||
                    item.id === hoveredAnnotationId;
                  const dimmed = hasFocus && !selected;
                  const elbowX = computeLeaderElbowX(item);
                  const lineStroke = selected
                    ? TEARDOWN_ACCENT
                    : isLight
                      ? 'rgba(41, 37, 36, 0.44)'
                      : 'rgba(212, 212, 216, 0.46)';
                  return (
                    <polyline
                      key={`leader-${item.id}`}
                      points={`${item.anchorX},${item.anchorY} ${elbowX},${item.labelY} ${item.dockX},${item.labelY}`}
                      fill="none"
                      stroke={lineStroke}
                      strokeOpacity={dimmed ? 0.22 : selected ? 0.98 : 0.78}
                      strokeWidth={selected ? 1.35 : 0.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
              </svg>

              {/* Small 3px-4px anchor dots directly on 3D geometry */}
              {projectedAnnotations.map((item) => {
                const selected =
                  matchesSelectedAnnotation(item, selectedMeshName) ||
                  item.id === hoveredAnnotationId;
                const dimmed = hasFocus && !selected;
                const dotColor = selected
                  ? TEARDOWN_ACCENT
                  : item.colorHex || (isLight ? '#44403c' : '#cbd5e1');
                return (
                  <button
                    key={`pin-${item.id}`}
                    type="button"
                    aria-label={`${item.indexBadge}. ${item.label}`}
                    onMouseEnter={() => setHoveredAnnotationId(item.id)}
                    onMouseLeave={() =>
                      setHoveredAnnotationId((prev) => (prev === item.id ? null : prev))
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      handleSelectAnnotation(item);
                    }}
                    style={{
                      left: `${item.anchorX}px`,
                      top: `${item.anchorY}px`,
                      transform: 'translate(-50%, -50%)',
                      opacity: dimmed ? 0.38 : 1,
                    }}
                    className="pointer-events-auto absolute w-3.5 h-3.5 flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none"
                  >
                    <span
                      className="block rounded-full transition-all duration-150"
                      style={{
                        width: selected ? '6px' : '4px',
                        height: selected ? '6px' : '4px',
                        backgroundColor: dotColor,
                        boxShadow: selected
                          ? '0 0 0 2.5px rgba(227, 86, 42, 0.28)'
                          : isLight
                            ? '0 0 0 1px rgba(255, 255, 255, 0.85)'
                            : '0 0 0 1px rgba(11, 12, 14, 0.85)',
                      }}
                    />
                  </button>
                );
              })}

              {/* Non-overlapping outer left/right rail callout cards (strictly 168x34 at labelX-84, labelY-17) */}
              {visibleCallouts.map((item) => {
                const selected =
                  matchesSelectedAnnotation(item, selectedMeshName) ||
                  item.id === hoveredAnnotationId;
                const dimmed = hasFocus && !selected;
                const markerColor = selected
                  ? TEARDOWN_ACCENT
                  : item.colorHex || (isLight ? '#64748b' : '#94a3b8');
                return (
                  <div
                    key={`card-${item.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${item.indexBadge}. ${item.label}`}
                    onMouseEnter={() => setHoveredAnnotationId(item.id)}
                    onMouseLeave={() =>
                      setHoveredAnnotationId((prev) => (prev === item.id ? null : prev))
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      handleSelectAnnotation(item);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        event.stopPropagation();
                        handleSelectAnnotation(item);
                      }
                    }}
                    style={{
                      left: `${item.labelX - CALLOUT_HALF_W}px`,
                      top: `${item.labelY - CALLOUT_HALF_H}px`,
                      width: `${CALLOUT_CARD_WIDTH}px`,
                      height: `${CALLOUT_CARD_HEIGHT}px`,
                      opacity: dimmed ? 0.44 : 1,
                    }}
                    className={`box-border pointer-events-auto absolute rounded-[4px] border px-2 flex flex-col justify-center text-left backdrop-blur-md transition-colors duration-150 cursor-pointer outline-none ${
                      isLight
                        ? 'bg-[#f8f7f4]/92 hover:bg-white text-stone-900 border-stone-300/90 shadow-[0_2px_10px_rgba(28,25,23,0.06)]'
                        : 'bg-[#12141a]/88 hover:bg-[#191c24] text-zinc-100 border-zinc-700/80 shadow-[0_4px_14px_rgba(0,0,0,0.45)]'
                    } ${
                      selected
                        ? 'border-[#e3562a] ring-1 ring-[#e3562a]/45 z-10'
                        : 'focus-visible:ring-1 focus-visible:ring-[#e3562a]/60'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-1.5 h-1.5 shrink-0 rounded-[1px]"
                        style={{ backgroundColor: markerColor }}
                      />
                      <span className="text-[10.5px] font-semibold tracking-[0.02em] uppercase tabular-nums truncate leading-tight">
                        {String(item.indexBadge).padStart(2, '0')} · {item.label}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p
                        className={`pl-3 text-[9px] font-mono truncate leading-tight mt-0.5 ${
                          isLight ? 'text-stone-500' : 'text-zinc-400'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}

      {/* Bottom-center Playable OPERATION Explode Timeline */}
      {!hudHidden &&
        shouldMountViewport &&
        isSceneLoaded &&
        !contextLost &&
        !isStreaming &&
        !isCompiling &&
        !runtimeError &&
        !capabilityDeniedMsg &&
        annotations.length > 1 && (
          <div
            className={`absolute left-1/2 -translate-x-1/2 z-20 transition-all duration-200 ${
              selectedNode ? 'bottom-24' : 'bottom-6'
            }`}
          >
            <div
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full border backdrop-blur-xl shadow-lg ${
                isLight
                  ? 'border-stone-300/90 bg-[#f8f7f4]/92 text-stone-800 shadow-[0_8px_24px_rgba(28,25,23,0.1)]'
                  : 'border-zinc-700/80 bg-[#12141a]/90 text-zinc-100 shadow-[0_10px_28px_rgba(0,0,0,0.55)]'
              }`}
            >
              <button
                type="button"
                onClick={handleToggleOperationPlay}
                aria-pressed={isOperationPlaying}
                aria-label={tTeardown(
                  'operationPlayTitle',
                  '播放或暂停拆解动画 (Space)',
                  'Play or pause explode timeline (Space)',
                )}
                title={tTeardown(
                  'operationPlayTitle',
                  '播放或暂停拆解动画 (Space)',
                  'Play or pause explode timeline (Space)',
                )}
                className="w-7 h-7 rounded-full bg-[#e3562a] hover:bg-[#cf4a20] text-white flex items-center justify-center shrink-0 shadow-sm transition-colors cursor-pointer"
              >
                {isOperationPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>

              <span className="hidden sm:inline font-mono text-[10px] font-bold tracking-wider uppercase whitespace-nowrap pl-0.5">
                {tTeardown('operationLabel', '拆解时间轴', 'OPERATION')}
              </span>

              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(explodeFactor * 100)}
                aria-label={t('threeLive.explode.label')}
                onPointerDown={() => {
                  stopAutoTour();
                  setIsOperationPlaying(false);
                }}
                onChange={(event) => {
                  stopAutoTour();
                  setIsOperationPlaying(false);
                  applyExplodeValue(Number(event.target.value) / 100);
                }}
                className="w-24 sm:w-36 h-1.5 accent-[#e3562a] cursor-pointer"
              />

              <span className="w-9 text-right font-mono text-[11px] font-semibold tabular-nums">
                {Math.round(explodeFactor * 100)}%
              </span>

              <button
                type="button"
                onClick={handleCycleOperationSpeed}
                title={tTeardown('speedTitle', '切换播放倍速', 'Cycle playback speed')}
                className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                  isLight
                    ? 'border-stone-300/80 bg-white/80 hover:bg-white text-stone-700'
                    : 'border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200'
                }`}
              >
                {operationSpeed}×
              </button>

              <button
                type="button"
                onClick={() => {
                  stopAutoTour();
                  setIsOperationPlaying(false);
                  applyExplodeValue(explodeFactor > 0.01 ? 0 : 0.68);
                }}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  explodeFactor > 0.01
                    ? isLight
                      ? 'bg-stone-200/90 hover:bg-stone-300/80 text-stone-800'
                      : 'bg-zinc-700 hover:bg-zinc-600 text-zinc-100'
                    : isLight
                      ? 'bg-[#e3562a]/10 hover:bg-[#e3562a]/18 text-[#c2411c] border border-[#e3562a]/30'
                      : 'bg-[#e3562a]/20 hover:bg-[#e3562a]/30 text-orange-200 border border-[#e3562a]/40'
                }`}
              >
                {explodeFactor > 0.01
                  ? t('threeLive.explode.collapse')
                  : t('threeLive.explode.expand')}
              </button>
            </div>
          </div>
        )}

      {/* Left-top floating Parts Structure Directory + 01 OVERVIEW Technical Specs */}
      {!hudHidden && showDirectory && !showStreamingFullPlaceholder && (
        <div
          className={`absolute top-16 left-3 z-20 w-76 max-w-[calc(100%-1.5rem)] max-h-[60vh] flex flex-col rounded-xl border backdrop-blur-xl shadow-xl overflow-hidden ${
            isLight
              ? 'border-stone-300/90 bg-[#f8f7f4]/94 text-stone-800 shadow-[0_14px_34px_rgba(28,25,23,0.12)]'
              : 'border-zinc-700/80 bg-[#12141a]/92 text-zinc-100 shadow-[0_14px_34px_rgba(0,0,0,0.6)]'
          }`}
        >
          <div
            className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
              isLight ? 'border-stone-200 bg-stone-100/80' : 'border-zinc-800 bg-[#0b0c0e]/70'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Layers className="w-3.5 h-3.5 text-[#e3562a] shrink-0" />
              <span className="text-xs font-semibold truncate">
                {t('threeLive.directory.title')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDirectory(false)}
              aria-label={t('common.close')}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? 'hover:bg-stone-200/70 text-stone-500'
                  : 'hover:bg-zinc-800 text-zinc-400'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2.5 overflow-y-auto space-y-3">
            {/* 01 OVERVIEW Teardown Technical Specifications */}
            {(teardownMeta || directoryAnnotations.length > 0) && (
              <div
                className={`rounded-lg border p-2.5 space-y-2 ${
                  isLight
                    ? 'border-stone-200/90 bg-white/80'
                    : 'border-zinc-800 bg-zinc-900/75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-[#e3562a]">
                    <Info className="w-3 h-3" />
                    {tTeardown('overviewTitle', '01 总览规格', '01 OVERVIEW')}
                  </span>
                  {teardownMeta?.code && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                        isLight
                          ? 'bg-stone-100 text-stone-600'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {teardownMeta.code}
                    </span>
                  )}
                </div>

                {teardownMeta?.title && (
                  <div>
                    <p className="text-xs font-semibold leading-snug">{teardownMeta.title}</p>
                    {(teardownMeta.subtitle || teardownMeta.summary) && (
                      <p
                        className={`text-[10.5px] leading-snug mt-0.5 ${
                          isLight ? 'text-stone-500' : 'text-zinc-400'
                        }`}
                      >
                        {teardownMeta.subtitle || teardownMeta.summary}
                      </p>
                    )}
                  </div>
                )}

                {teardownMeta && teardownMeta.metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {teardownMeta.metrics.slice(0, 6).map((metric, idx) => (
                      <div
                        key={`${metric.label}-${idx}`}
                        className={`rounded-md border px-2 py-1 ${
                          isLight
                            ? 'border-stone-200/80 bg-stone-50/70'
                            : 'border-zinc-800 bg-zinc-950/60'
                        }`}
                      >
                        <p
                          className={`text-[9px] font-mono uppercase tracking-wider truncate ${
                            isLight ? 'text-stone-500' : 'text-zinc-400'
                          }`}
                        >
                          {metric.label}
                        </p>
                        <p className="text-[11px] font-mono font-semibold tabular-nums truncate">
                          {metric.value}
                          {metric.unit ? (
                            <span
                              className={`ml-0.5 text-[9.5px] font-normal ${
                                isLight ? 'text-stone-500' : 'text-zinc-400'
                              }`}
                            >
                              {metric.unit}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className={`flex items-center justify-between pt-1 border-t font-mono text-[10px] ${
                    isLight
                      ? 'border-stone-200/70 text-stone-500'
                      : 'border-zinc-800 text-zinc-400'
                  }`}
                >
                  <span>
                    {tTeardown('assembliesCount', '装配单元', 'ASSEMBLIES')}:{' '}
                    <strong className={isLight ? 'text-stone-800' : 'text-zinc-100'}>
                      {directoryAnnotations.length}
                    </strong>
                  </span>
                  <span>
                    {tTeardown('shellsCount', '外壳层', 'SHELLS')}:{' '}
                    <strong className={isLight ? 'text-stone-800' : 'text-zinc-100'}>
                      {directoryAnnotations.filter((item) => item.isShell).length}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            {groupedDirectory.length === 0 ? (
              <p
                className={`px-2 py-4 text-center text-xs ${
                  isLight ? 'text-stone-500' : 'text-zinc-400'
                }`}
              >
                {t('threeLive.directory.empty')}
              </p>
            ) : (
              groupedDirectory.map((group) => (
                <div key={group.layer} className="space-y-1">
                  <p
                    className={`px-2 text-[10px] font-mono font-semibold tracking-wider uppercase ${
                      isLight ? 'text-stone-500' : 'text-zinc-400'
                    }`}
                  >
                    {group.layer}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const selected = matchesSelectedAnnotation(item, selectedMeshName);
                      const accent = selected
                        ? TEARDOWN_ACCENT
                        : item.colorHex || (isLight ? '#64748b' : '#94a3b8');
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectAnnotation(item)}
                          className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                            selected
                              ? isLight
                                ? 'border-[#e3562a]/60 bg-[#fff5f2] text-stone-900'
                                : 'border-[#e3562a]/60 bg-[#e3562a]/15 text-zinc-100'
                              : isLight
                                ? 'border-transparent hover:border-stone-200 hover:bg-stone-100/80 text-stone-700'
                                : 'border-transparent hover:border-zinc-700/80 hover:bg-zinc-800/70 text-zinc-200'
                          }`}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-[1px] mt-1.5 shrink-0"
                            style={{ backgroundColor: accent }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium truncate">{item.label}</p>
                            {item.subtitle && (
                              <p
                                className={`text-[10.5px] font-mono truncate mt-0.5 ${
                                  isLight ? 'text-stone-500' : 'text-zinc-400'
                                }`}
                              >
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {groupedDirectory.length > 0 && (
            <div
              className={`px-3.5 py-2 border-t text-[10px] ${
                isLight
                  ? 'border-stone-200 bg-stone-100/70 text-stone-500'
                  : 'border-zinc-800 bg-[#0b0c0e]/50 text-zinc-400'
              }`}
            >
              {t('threeLive.directory.hint')}
            </div>
          )}
        </div>
      )}

      {/* Streaming live HUD when updating an existing 3D scene */}
      {isStreaming && !contextLost && (
        <div className="absolute inset-x-4 top-16 z-[25] flex justify-center pointer-events-none">
          <StreamingProgressHud
            isLight={isLight}
            isUpdating={true}
            elapsedSeconds={elapsedSeconds}
            stages={progressStages}
            streamingCode={streamingCode}
            lineCount={streamingProgress.lineCount}
            byteCount={streamingProgress.byteCount}
            discoveredParts={streamingProgress.discoveredParts}
            hasLighting={streamingProgress.hasLighting}
            hasAnimation={streamingProgress.hasAnimation}
            showLiveCode={showLiveCode}
            onToggleLiveCode={() => setShowLiveCode((prev) => !prev)}
            t={t}
          />
        </div>
      )}

      {/* Compiling progress pill after stream ends */}
      {!isStreaming && isCompiling && !contextLost && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-medium backdrop-blur-md shadow-lg ${
              isLight
                ? 'border-sky-200 bg-white/90 text-slate-800'
                : 'border-sky-500/30 bg-slate-900/90 text-slate-100'
            }`}
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
            <span>{t('threeLive.progress.compilingHint')}</span>
          </div>
        </div>
      )}

      {/* WebGL context lost recovery overlay */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-slate-950/65 backdrop-blur-sm">
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl text-center space-y-4 ${
              isLight
                ? 'border-slate-200 bg-white text-slate-800'
                : 'border-slate-700 bg-slate-900 text-slate-100'
            }`}
          >
            <div className="mx-auto w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold">
                {tr('WebGL2 3D 上下文已暂停或丢失', 'WebGL2 3D Context Lost')}
              </h4>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {tr(
                  '浏览器回收了当前 GPU 渲染上下文，可点击下方按钮重新初始化视口。',
                  'The browser reclaimed the GPU rendering context. Reinitialize the viewport to restore the scene.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReinitViewport}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {tr('重新初始化 3D 视口', 'Reinitialize 3D Viewport')}
            </button>
          </div>
        </div>
      )}

      {/* Runtime / sandbox capability error overlay */}
      {!contextLost && (runtimeError || capabilityDeniedMsg) && (
        <div className="absolute inset-x-4 bottom-4 z-20 flex justify-center pointer-events-none">
          <div
            className={`w-full max-w-xl rounded-2xl border p-4 shadow-xl backdrop-blur-md pointer-events-auto space-y-2.5 ${
              isLight
                ? 'border-red-200 bg-red-50/95 text-red-900'
                : 'border-red-500/30 bg-red-950/80 text-red-100'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold">
                    {capabilityDeniedMsg
                      ? tr('3D 沙盒能力受限', '3D Sandbox Capability Denied')
                      : tr('3D 场景执行失败', '3D Scene Execution Failed')}
                  </p>
                  <p className="text-xs break-words opacity-90">
                    {capabilityDeniedMsg || runtimeError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReinitViewport}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-white border border-red-200 hover:bg-red-100 text-red-800'
                    : 'bg-slate-900/80 border border-red-500/30 hover:bg-red-900/50 text-red-100'
                }`}
              >
                <RefreshCw className="w-3 h-3" />
                {tr('重试', 'Retry')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating read-only source drawer */}
      {!hudHidden && showSource && (
        <div className="absolute top-16 right-3 z-20 w-[min(32rem,calc(100%-1.5rem))]">
          <SourceCodeViewer
            code={normalizedCode}
            isLight={isLight}
            isEn={isEn}
            copied={copied}
            onCopy={() => void handleCopySource()}
            onClose={() => setShowSource(false)}
            maxHeightClass="max-h-[55vh]"
          />
        </div>
      )}
    </div>
  );
}
