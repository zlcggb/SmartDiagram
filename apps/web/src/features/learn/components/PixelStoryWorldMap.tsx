import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch';
import {
  getAdventurerRank,
  getStoryChapterByPathId,
  getStoryNodeMeta,
  STORY_BRIDGES,
  STORY_CHAPTER_REGIONS,
  STORY_NODE_META,
  STORY_WORLD_SIZE,
  type ChapterBiome,
  type PixelLandmarkKind,
  type StoryChapterRegion,
  type StoryNodeMeta,
} from '../lib/storyMapConfig';
import type {
  LearningNodeSummary,
  LearningPathSummary,
  NodeStatus,
  PathEdge,
  PathGraphResponse,
} from '../lib/types';
import {
  PixelAdventurerAvatar,
  PixelCloudSprite,
  PixelLandmarkSprite,
  PixelMiniIcon,
  PixelMountainSprite,
  PixelSailboatSprite,
  PixelSignpostSprite,
  PixelTreeSprite,
  PixelVictoryFlag,
} from './PixelSprites';

export interface PixelStoryWorldMapProps {
  paths: LearningPathSummary[];
  worldGraphs: Record<string, PathGraphResponse>;
  activePathId: string | null;
  selectedNodeId: string | null;
  focusChapterPathId?: string | null;
  focusTrigger?: number;
  loading?: boolean;
  onSelectQuestNode: (pathId: string, nodeId: string) => void;
  onSelectChapter?: (pathId: string) => void;
}

// ── 类型安全配置读取辅助（兼容 storyMapConfig 扩展字段） ────────────────────────

type UnknownRec = Record<string, unknown>;

function asRec(value: unknown): UnknownRec | null {
  if (typeof value === 'object' && value !== null) {
    return value as UnknownRec;
  }
  return null;
}

function readStr(rec: UnknownRec | null, keys: readonly string[]): string | undefined {
  if (!rec) return undefined;
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val;
    }
  }
  return undefined;
}

function readNum(rec: UnknownRec | null, keys: readonly string[]): number | undefined {
  if (!rec) return undefined;
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return undefined;
}

const VALID_LANDMARKS = new Set<PixelLandmarkKind>([
  'campfire',
  'draft_tent',
  'lighthouse',
  'workbench',
  'archive',
  'bridge_gate',
  'forge',
  'crystal',
  'watchtower',
  'treehouse',
  'castle',
  'rocket',
]);

interface NormalizedBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface NormalizedPalette {
  surface: string;
  surfaceAlt: string;
  sand: string;
  cliff: string;
  cliffDark: string;
  foam: string;
  accent: string;
}

const DEFAULT_BIOME_PALETTES: readonly NormalizedPalette[] = [
  // 1. 启航篝火绿洲
  {
    surface: '#93d86b',
    surfaceAlt: '#7bc454',
    sand: '#f6d88c',
    cliff: '#b57b4c',
    cliffDark: '#7a4b2a',
    foam: '#e6f9ff',
    accent: '#f59e0b',
  },
  // 2. 海岸蓝图晴湾
  {
    surface: '#a3df77',
    surfaceAlt: '#87ca5c',
    sand: '#fce29c',
    cliff: '#be8455',
    cliffDark: '#7d502e',
    foam: '#ecfeff',
    accent: '#0ea5e9',
  },
  // 3. 工坊原木高地
  {
    surface: '#8cd37a',
    surfaceAlt: '#71bc61',
    sand: '#eed090',
    cliff: '#a66f45',
    cliffDark: '#6b4223',
    foam: '#e0f7ff',
    accent: '#f97316',
  },
  // 4. 熔炉齿轮矿岛
  {
    surface: '#c4b89b',
    surfaceAlt: '#aea082',
    sand: '#e5cfa0',
    cliff: '#8c6b53',
    cliffDark: '#573f2f',
    foam: '#e6f8ff',
    accent: '#ea580c',
  },
  // 5. 水晶星辉苔原
  {
    surface: '#7cd4b8',
    surfaceAlt: '#5ec0a2',
    sand: '#d4eed9',
    cliff: '#6c7a96',
    cliffDark: '#444f66',
    foam: '#e0faff',
    accent: '#6366f1',
  },
  // 6. 感官翡翠密林
  {
    surface: '#6ec979',
    surfaceAlt: '#53b360',
    sand: '#e4d59a',
    cliff: '#8e6240',
    cliffDark: '#593b23',
    foam: '#e6f9ff',
    accent: '#10b981',
  },
  // 7. 护城星穹发射岛
  {
    surface: '#b6d5e8',
    surfaceAlt: '#97bfd9',
    sand: '#e5edf4',
    cliff: '#6d7f99',
    cliffDark: '#46546b',
    foam: '#f0fbff',
    accent: '#2563eb',
  },
];

function extractRegionBounds(region: StoryChapterRegion): NormalizedBounds {
  const b = asRec(region.bounds);
  return {
    x: readNum(b, ['x', 'left']) ?? 80,
    y: readNum(b, ['y', 'top']) ?? 80,
    width: readNum(b, ['width', 'w']) ?? 520,
    height: readNum(b, ['height', 'h']) ?? 360,
  };
}

function extractRegionPalette(
  region: StoryChapterRegion,
  index: number,
): NormalizedPalette {
  const fallback = DEFAULT_BIOME_PALETTES[index % DEFAULT_BIOME_PALETTES.length];
  const p = asRec(region.terrainPalette);
  return {
    surface:
      readStr(p, ['surface', 'land', 'ground', 'grass', 'fill', 'primary']) ??
      fallback.surface,
    surfaceAlt:
      readStr(p, ['surfaceAlt', 'landAlt', 'grassAlt', 'secondary']) ??
      fallback.surfaceAlt,
    sand: readStr(p, ['sand', 'shore', 'beach', 'rim']) ?? fallback.sand,
    cliff: readStr(p, ['cliff', 'cliffTop', 'rock', 'border']) ?? fallback.cliff,
    cliffDark:
      readStr(p, ['cliffDark', 'cliffShadow', 'shadow', 'depth']) ??
      fallback.cliffDark,
    foam: readStr(p, ['foam', 'wave', 'highlight']) ?? fallback.foam,
    accent: readStr(p, ['accent', 'badge', 'highlightColor']) ?? fallback.accent,
  };
}

function resolveBiomeKind(
  biome: ChapterBiome | string | undefined,
  index: number,
): 'camp' | 'coast' | 'workshop' | 'forge' | 'crystal' | 'forest' | 'citadel' {
  const raw = (biome ?? '').toLowerCase();
  if (raw.includes('coast') || raw.includes('beach') || raw.includes('harbor')) return 'coast';
  if (raw.includes('forge') || raw.includes('steam') || raw.includes('mine')) return 'forge';
  if (raw.includes('crystal') || raw.includes('magic') || raw.includes('memory')) return 'crystal';
  if (raw.includes('forest') || raw.includes('wood') || raw.includes('jungle')) return 'forest';
  if (
    raw.includes('castle') ||
    raw.includes('citadel') ||
    raw.includes('rocket') ||
    raw.includes('snow') ||
    raw.includes('sky')
  ) {
    return 'citadel';
  }
  if (raw.includes('work') || raw.includes('craft') || raw.includes('town')) return 'workshop';
  if (raw.includes('camp') || raw.includes('meadow')) return 'camp';

  const order: Array<'camp' | 'coast' | 'workshop' | 'forge' | 'crystal' | 'forest' | 'citadel'> = [
    'camp',
    'coast',
    'workshop',
    'forge',
    'crystal',
    'forest',
    'citadel',
  ];
  return order[index % order.length];
}

function inferLandmarkKind(meta: StoryNodeMeta, globalIdx: number): PixelLandmarkKind {
  const rec = asRec(meta);
  const candidate = readStr(rec, ['landmark', 'landmarkKind', 'kind', 'sprite']) as
    | PixelLandmarkKind
    | undefined;
  if (candidate && VALID_LANDMARKS.has(candidate)) {
    return candidate;
  }

  const text = `${meta.nodeId} ${meta.shortLabel}`.toLowerCase();
  if (text.includes('部署') || text.includes('rocket') || text.includes('发布') || text.includes('上线')) {
    return 'rocket';
  }
  if (text.includes('安全') || text.includes('护城') || text.includes('鉴权') || text.includes('堡')) {
    return 'castle';
  }
  if (text.includes('熔炉') || text.includes('并发') || text.includes('性能') || text.includes('后端')) {
    return 'forge';
  }
  if (text.includes('记忆') || text.includes('rag') || text.includes('向量') || text.includes('水晶')) {
    return 'crystal';
  }
  if (text.includes('视觉') || text.includes('语音') || text.includes('树') || text.includes('多模态')) {
    return 'treehouse';
  }
  if (text.includes('监控') || text.includes('评估') || text.includes('哨') || text.includes('测试')) {
    return 'watchtower';
  }
  if (text.includes('港') || text.includes('灯塔') || text.includes('网关') || text.includes('接口')) {
    return 'lighthouse';
  }
  if (text.includes('蓝图') || text.includes('草图') || text.includes('设计') || text.includes('ui')) {
    return 'draft_tent';
  }
  if (text.includes('档案') || text.includes('文档') || text.includes('规范') || text.includes('提示')) {
    return 'archive';
  }
  if (text.includes('跨') || text.includes('桥') || text.includes('mcp') || text.includes('集成')) {
    return 'bridge_gate';
  }
  if (text.includes('工坊') || text.includes('组件') || text.includes('实战')) {
    return 'workbench';
  }
  const cycle: readonly PixelLandmarkKind[] = [
    'campfire',
    'draft_tent',
    'workbench',
    'lighthouse',
    'archive',
    'bridge_gate',
    'forge',
    'crystal',
    'watchtower',
    'treehouse',
    'castle',
    'rocket',
  ];
  return cycle[globalIdx % cycle.length];
}

function getStatusLabel(status: NodeStatus): string {
  switch (status) {
    case 'completed':
      return '已掌握';
    case 'in_progress':
      return '学习中';
    case 'skipped':
      return '已跳过';
    default:
      return '待探索';
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// ── 像素岛屿静态地形与装饰层 ──────────────────────────────────────────────

interface IslandLayerProps {
  region: StoryChapterRegion;
  index: number;
  pathSummary?: LearningPathSummary;
  graph?: PathGraphResponse;
  regionNodes: StoryNodeMeta[];
  isActive: boolean;
  onSelectChapter: (pathId: string) => void;
}

const IslandRegionLayer = memo(function IslandRegionLayer({
  region,
  index,
  pathSummary,
  graph,
  regionNodes,
  isActive,
  onSelectChapter,
}: IslandLayerProps) {
  const bounds = useMemo(() => extractRegionBounds(region), [region]);
  const palette = useMemo(() => extractRegionPalette(region, index), [region, index]);
  const rec = asRec(region);
  const biomeKind = resolveBiomeKind(
    readStr(rec, ['biome']) as ChapterBiome | undefined,
    index,
  );
  const chapterNo =
    readNum(rec, ['chapterIndex', 'chapterNumber', 'chapterNo', 'order', 'index']) ?? index;
  const chapterTitle =
    readStr(rec, ['shortTitle', 'title', 'name']) ??
    pathSummary?.title ??
    graph?.path.title ??
    `第 ${chapterNo} 章`;

  const completedCount = useMemo(() => {
    if (graph?.nodes && graph.nodes.length > 0) {
      return graph.nodes.filter((n) => n.progress.status === 'completed').length;
    }
    return pathSummary?.completed_count ?? 0;
  }, [graph, pathSummary]);

  const totalCount = graph?.nodes?.length || pathSummary?.node_count || regionNodes.length;

  // 在岛屿边角选取安全装饰点位（与任一据点保持至少 74px 距离以免挡字）
  const decorSpots = useMemo(() => {
    const candidates = [
      { rx: 0.08, ry: 0.17, slot: 'tl' as const },
      { rx: 0.91, ry: 0.16, slot: 'tr' as const },
      { rx: 0.09, ry: 0.84, slot: 'bl' as const },
      { rx: 0.9, ry: 0.84, slot: 'br' as const },
      { rx: 0.52, ry: 0.13, slot: 'tc' as const },
    ];
    return candidates
      .map((c) => ({
        x: Math.round(bounds.x + bounds.width * c.rx),
        y: Math.round(bounds.y + bounds.height * c.ry),
        slot: c.slot,
      }))
      .filter((spot) =>
        regionNodes.every((n) => Math.hypot(n.x - spot.x, n.y - spot.y) > 74),
      );
  }, [bounds, regionNodes]);

  // 散落少量像素地砖/草丛小斑点
  const turfPatches = useMemo(() => {
    const patches: Array<{ x: number; y: number; w: number; h: number }> = [];
    const cols = 4;
    const rows = 3;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const px = Math.round(bounds.x + 36 + ((bounds.width - 72) / cols) * (c + 0.35));
        const py = Math.round(bounds.y + 34 + ((bounds.height - 68) / rows) * (r + 0.45));
        if (regionNodes.every((n) => Math.hypot(n.x - px, n.y - py) > 54)) {
          patches.push({ x: px, y: py, w: (c + r) % 2 === 0 ? 18 : 12, h: 6 });
        }
      }
    }
    return patches;
  }, [bounds, regionNodes]);

  const cliffHeight = 20;
  const cornerCut = 18;

  return (
    <div
      style={{
        left: bounds.x,
        top: bounds.y,
        width: bounds.width,
        height: bounds.height + cliffHeight,
      }}
      className="pointer-events-none absolute"
    >
      {/* 16-bit 阶梯切角像素岛体 SVG */}
      <svg
        width={bounds.width + 24}
        height={bounds.height + cliffHeight + 24}
        viewBox={`-12 -12 ${bounds.width + 24} ${bounds.height + cliffHeight + 24}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="absolute -left-3 -top-3 block overflow-visible"
      >
        {/* 白色像素海浪泡沫圈 */}
        <rect
          x={cornerCut - 8}
          y={-6}
          width={bounds.width - (cornerCut - 8) * 2}
          height={bounds.height + cliffHeight + 12}
          fill={palette.foam}
          opacity={0.78}
        />
        <rect
          x={-6}
          y={cornerCut - 6}
          width={bounds.width + 12}
          height={bounds.height + cliffHeight - (cornerCut - 6) * 2}
          fill={palette.foam}
          opacity={0.78}
        />

        {/* 深色像素悬崖底壁（制造岛屿立体厚度） */}
        <rect
          x={cornerCut}
          y={20}
          width={bounds.width - cornerCut * 2}
          height={bounds.height + cliffHeight - 20}
          fill={palette.cliffDark}
        />
        <rect
          x={0}
          y={cornerCut + 14}
          width={bounds.width}
          height={bounds.height + cliffHeight - cornerCut * 2 - 10}
          fill={palette.cliffDark}
        />

        {/* 中层暖色岩石崖面 */}
        <rect
          x={cornerCut}
          y={12}
          width={bounds.width - cornerCut * 2}
          height={bounds.height + cliffHeight - 20}
          fill={palette.cliff}
        />
        <rect
          x={0}
          y={cornerCut + 8}
          width={bounds.width}
          height={bounds.height + cliffHeight - cornerCut * 2 - 14}
          fill={palette.cliff}
        />

        {/* 崖壁竖向像素纹理条 */}
        {Array.from({ length: Math.max(4, Math.floor((bounds.width - 56) / 48)) }).map(
          (_, stripeIdx) => {
            const sx = 32 + stripeIdx * 48;
            return (
              <rect
                key={sx}
                x={sx}
                y={bounds.height - 2}
                width={10}
                height={14}
                fill={palette.cliffDark}
                opacity={0.48}
              />
            );
          },
        )}

        {/* 暖沙滩涂外圈像素轮廓 */}
        <rect
          x={cornerCut}
          y={0}
          width={bounds.width - cornerCut * 2}
          height={bounds.height}
          fill={palette.sand}
        />
        <rect
          x={0}
          y={cornerCut}
          width={bounds.width}
          height={bounds.height - cornerCut * 2}
          fill={palette.sand}
        />
        <rect
          x={8}
          y={8}
          width={bounds.width - 16}
          height={bounds.height - 16}
          fill={palette.sand}
        />

        {/* 生态地表主体 */}
        <rect
          x={cornerCut + 6}
          y={10}
          width={bounds.width - (cornerCut + 6) * 2}
          height={bounds.height - 20}
          fill={palette.surface}
        />
        <rect
          x={10}
          y={cornerCut + 6}
          width={bounds.width - 20}
          height={bounds.height - (cornerCut + 6) * 2}
          fill={palette.surface}
        />

        {/* 活跃章节高亮像素外框 */}
        {isActive && (
          <>
            <rect
              x={cornerCut}
              y={0}
              width={bounds.width - cornerCut * 2}
              height={4}
              fill={palette.accent}
            />
            <rect
              x={cornerCut}
              y={bounds.height - 4}
              width={bounds.width - cornerCut * 2}
              height={4}
              fill={palette.accent}
            />
          </>
        )}

        {/* 护城要塞或发射岛的像素城垛 */}
        {biomeKind === 'citadel' &&
          Array.from({ length: Math.max(4, Math.floor((bounds.width - 80) / 36)) }).map(
            (_, i) => (
              <rect
                key={i}
                x={44 + i * 36}
                y={2}
                width={16}
                height={6}
                fill="#e2e8f0"
                stroke="#475569"
                strokeWidth={2}
              />
            ),
          )}

        {/* 地表像素纹理小斑块 */}
        {turfPatches.map((p, patchIdx) => (
          <rect
            key={`${p.x}-${p.y}-${patchIdx}`}
            x={p.x - bounds.x}
            y={p.y - bounds.y}
            width={p.w}
            height={p.h}
            fill={palette.surfaceAlt}
            opacity={0.75}
          />
        ))}
      </svg>

      {/* 生态像素树木、矿山、路牌装饰 */}
      {decorSpots.map((spot) => {
        const relLeft = spot.x - bounds.x;
        const relTop = spot.y - bounds.y;
        return (
          <div
            key={spot.slot}
            style={{ left: relLeft, top: relTop, transform: 'translate(-50%, -50%)' }}
            aria-hidden="true"
            className="pointer-events-none absolute opacity-95"
          >
            {biomeKind === 'camp' &&
              (spot.slot === 'tr' ? (
                <PixelSignpostSprite variant="wood" size={26} />
              ) : (
                <PixelTreeSprite variant="palm" size={32} />
              ))}
            {biomeKind === 'coast' &&
              (spot.slot === 'tl' ? (
                <PixelTreeSprite variant="palm" size={34} />
              ) : (
                <PixelMountainSprite variant="rock" width={46} />
              ))}
            {biomeKind === 'workshop' &&
              (spot.slot === 'br' ? (
                <PixelSignpostSprite variant="wood" size={26} />
              ) : (
                <PixelTreeSprite variant="oak" size={32} />
              ))}
            {biomeKind === 'forge' &&
              (spot.slot === 'tr' || spot.slot === 'bl' ? (
                <PixelMountainSprite variant="gear_mine" width={52} />
              ) : (
                <PixelSignpostSprite variant="stone" size={26} />
              ))}
            {biomeKind === 'crystal' &&
              (spot.slot === 'tc' ? (
                <PixelSignpostSprite variant="gold" size={26} />
              ) : (
                <PixelTreeSprite variant="sakura" size={32} />
              ))}
            {biomeKind === 'forest' && <PixelTreeSprite variant="pine" size={34} />}
            {biomeKind === 'citadel' &&
              (spot.slot === 'tl' || spot.slot === 'tr' ? (
                <PixelMountainSprite variant="snow" width={50} />
              ) : (
                <PixelSignpostSprite variant="gold" size={26} />
              ))}
          </div>
        );
      })}

      {/* 章节岛屿横幅传送按钮（原生 <button>，min-height ≥ 44px） */}
      <div
        style={{ left: bounds.width / 2, top: -18, transform: 'translate(-50%, -50%)' }}
        className="pointer-events-auto absolute z-20"
      >
        <button
          type="button"
          onClick={() => onSelectChapter(region.pathId)}
          aria-pressed={isActive}
          aria-label={`第 ${chapterNo} 章 ${chapterTitle}，已完成 ${completedCount} 共 ${totalCount} 关，点击聚焦本岛`}
          className={`learn-pixel-no-pan learn-pixel-btn flex min-h-[44px] items-center gap-2 whitespace-nowrap px-3.5 py-1.5 text-xs font-bold tracking-tight ${
            isActive
              ? 'learn-pixel-box border-[#1d4ed8] bg-[#eff6ff] text-[#1e3a8a]'
              : 'learn-pixel-box bg-[#fffdf5] text-[#2c1e16] hover:bg-[#fef9c3]'
          }`}
        >
          <span
            style={{ backgroundColor: palette.accent }}
            className="inline-flex h-5 min-w-[26px] items-center justify-center border-2 border-[#2c1e16] px-1 text-[11px] font-extrabold text-white tabular-nums"
          >
            CH.{chapterNo}
          </span>
          <span className="max-w-[200px] truncate">{chapterTitle}</span>
          <span className="learn-pixel-tag bg-[#fef3c7] px-1.5 py-0.5 text-[11px] font-bold text-[#92400e] tabular-nums">
            {completedCount}/{totalCount}
          </span>
        </button>
      </div>
    </div>
  );
});

// ── 跨章故事桥梁组件（含悬停/键盘聚焦弹出剧情卡片） ───────────────────────────

interface NormalizedBridge {
  id: string;
  label: string;
  fromPos: { x: number; y: number };
  toPos: { x: number; y: number };
  fromPathId?: string;
  toPathId?: string;
  crisis: string;
  mission: string;
}

interface StoryBridgeSignProps {
  bridge: NormalizedBridge;
  isOpen: boolean;
  onOpen: (id: string) => void;
  onClose: (id: string) => void;
  onJumpToChapter?: (pathId: string) => void;
}

const StoryBridgeSign = memo(function StoryBridgeSign({
  bridge,
  isOpen,
  onOpen,
  onClose,
  onJumpToChapter,
}: StoryBridgeSignProps) {
  const midX = Math.round((bridge.fromPos.x + bridge.toPos.x) / 2);
  const midY = Math.round((bridge.fromPos.y + bridge.toPos.y) / 2);

  // 边界防裁切位置计算
  const placeBelow = midY < 300;
  const alignClass =
    midX < 250
      ? 'left-0'
      : midX > STORY_WORLD_SIZE.width - 250
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';

  const tooltipId = `pixel-bridge-tip-${bridge.id}`;

  return (
    <div
      style={{ left: midX, top: midY, transform: 'translate(-50%, -50%)' }}
      className={`learn-pixel-no-pan absolute ${isOpen ? 'z-40' : 'z-20'}`}
      onMouseEnter={() => onOpen(bridge.id)}
      onMouseLeave={() => onClose(bridge.id)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose(bridge.id);
        }
      }}
    >
      <button
        type="button"
        onFocus={() => onOpen(bridge.id)}
        onBlur={(e) => {
          if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node | null)) {
            onClose(bridge.id);
          }
        }}
        onClick={() => {
          if (bridge.toPathId && onJumpToChapter) {
            onJumpToChapter(bridge.toPathId);
          } else if (isOpen) {
            onClose(bridge.id);
          } else {
            onOpen(bridge.id);
          }
        }}
        aria-describedby={isOpen ? tooltipId : undefined}
        aria-label={`${bridge.label}：${bridge.crisis}。使命：${bridge.mission}`}
        className="learn-pixel-btn learn-pixel-box flex min-h-[44px] min-w-[44px] items-center gap-1.5 whitespace-nowrap bg-[#fffbeb] px-2.5 py-1.5 text-[11px] font-extrabold text-[#78350f] hover:bg-[#fef3c7]"
      >
        <PixelMiniIcon kind="bridge" size={20} />
        <span>{bridge.label}</span>
      </button>

      {/* 悬停或键盘聚焦弹出的跨章剧情羊皮纸卡片 */}
      {isOpen && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`learn-pixel-tooltip learn-pixel-box pointer-events-auto absolute w-[300px] bg-[#fffdf5] p-3 text-left text-xs text-[#2c1e16] ${alignClass} ${
            placeBelow ? 'top-[calc(100%+10px)]' : 'bottom-[calc(100%+10px)]'
          }`}
        >
          <div className="mb-1.5 flex items-center justify-between gap-2 border-b-2 border-[#e7d6b5] pb-1.5">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#78350f]">
              <PixelMiniIcon kind="bridge" size={16} />
              {bridge.label}
            </span>
            <span className="learn-pixel-tag bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400e]">
              跨章剧情
            </span>
          </div>
          <p className="mb-1.5 leading-relaxed text-[#4a3525]">
            <strong className="font-extrabold text-[#b91c1c]">⚠️ 遇到的麻烦：</strong>
            {bridge.crisis}
          </p>
          <p className="leading-relaxed text-[#1e3a8a]">
            <strong className="font-extrabold text-[#0369a1]">🧭 下章使命：</strong>
            {bridge.mission}
          </p>
          {bridge.toPathId && (
            <div className="mt-2 border-t border-[#efe2c6] pt-1.5 text-[11px] font-bold text-[#92400e]">
              点击路牌前往下一章大陆 →
            </div>
          )}
        </div>
      )}
    </div>
  );
});

// ── 单个关卡据点组件 ────────────────────────────────────────────────────────

interface QuestNodeMarkerProps {
  meta: StoryNodeMeta;
  orderNumber: number;
  landmarkKind: PixelLandmarkKind;
  fullTitle: string;
  chapterTitle: string;
  stageLabel: string;
  estimatedMinutes?: number;
  status: NodeStatus;
  accentColor?: string;
  isSelected: boolean;
  isRecommended: boolean;
  isHoveredOrFocused: boolean;
  isLoadingGraph: boolean;
  onOpenTip: (nodeId: string) => void;
  onCloseTip: (nodeId: string) => void;
  onSelect: (pathId: string, nodeId: string) => void;
}

const QuestNodeMarker = memo(function QuestNodeMarker({
  meta,
  orderNumber,
  landmarkKind,
  fullTitle,
  chapterTitle,
  stageLabel,
  estimatedMinutes,
  status,
  accentColor,
  isSelected,
  isRecommended,
  isHoveredOrFocused,
  isLoadingGraph,
  onOpenTip,
  onCloseTip,
  onSelect,
}: QuestNodeMarkerProps) {
  const numStr = String(orderNumber).padStart(2, '0');
  const statusText = getStatusLabel(status);
  const placeBelow = meta.y < 360;
  const alignClass =
    meta.x < 250
      ? 'left-0'
      : meta.x > STORY_WORLD_SIZE.width - 250
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';

  const tooltipId = `pixel-quest-tip-${meta.nodeId}`;

  const frameClass = isSelected
    ? 'border-[#1d4ed8] bg-[#eff6ff] ring-4 ring-[#60a5fa]/60'
    : isRecommended
      ? 'border-[#b45309] bg-[#fffbeb] ring-4 ring-[#fbbf24]/55'
      : status === 'completed'
        ? 'border-[#15803d] bg-[#f0fdf4]'
        : status === 'in_progress'
          ? 'border-[#0284c7] bg-[#f0f9ff]'
          : status === 'skipped'
            ? 'border-[#94a3b8] bg-[#f8fafc] opacity-85'
            : 'border-[#3e2723] bg-[#fffdf5]';

  return (
    <div
      style={{ left: meta.x, top: meta.y, transform: 'translate(-50%, -50%)' }}
      className={`learn-pixel-no-pan absolute ${
        isHoveredOrFocused ? 'z-40' : isRecommended || isSelected ? 'z-30' : 'z-20'
      }`}
      onMouseEnter={() => onOpenTip(meta.nodeId)}
      onMouseLeave={() => onCloseTip(meta.nodeId)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onCloseTip(meta.nodeId);
        }
      }}
    >
      {/* 驻留在推荐下一关上方的像素小创客主角 */}
      {isRecommended && (
        <div
          style={{ left: '50%', bottom: 'calc(100% - 4px)', transform: 'translateX(-50%)' }}
          className="pointer-events-none absolute z-30"
        >
          <PixelAdventurerAvatar size={38} showBubble />
        </div>
      )}

      <button
        type="button"
        onFocus={() => onOpenTip(meta.nodeId)}
        onBlur={(e) => {
          if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node | null)) {
            onCloseTip(meta.nodeId);
          }
        }}
        onClick={() => onSelect(meta.pathId, meta.nodeId)}
        aria-pressed={isSelected}
        aria-describedby={isHoveredOrFocused ? tooltipId : undefined}
        aria-label={`关卡 ${numStr} ${meta.shortLabel}（${fullTitle}），${chapterTitle}，状态：${statusText}${
          isRecommended ? '，当前主线推荐下一关' : ''
        }`}
        className="learn-pixel-node-btn group relative flex min-h-[56px] min-w-[56px] flex-col items-center focus:outline-none"
      >
        {/* 推荐关或选中关地面微光脉冲底座 */}
        {(isRecommended || isSelected) && (
          <span
            aria-hidden="true"
            className={`learn-pixel-sparkle pointer-events-none absolute top-1 h-12 w-14 rounded-none border-2 ${
              isSelected
                ? 'border-[#2563eb] bg-[#60a5fa]/25'
                : 'border-[#f59e0b] bg-[#fde047]/30'
            }`}
          />
        )}

        {/* 地标精灵与左编号/右状态角标 */}
        <div
          className={`relative flex h-12 w-12 items-center justify-center border-[3px] shadow-[3px_3px_0_#2c1e16] transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0.5 ${frameClass} ${
            isLoadingGraph ? 'animate-pulse' : ''
          }`}
        >
          <PixelLandmarkSprite
            kind={landmarkKind}
            status={status}
            accentColor={accentColor}
            size={40}
            isRecommended={isRecommended}
            isSelected={isSelected}
          />

          {/* 左上角 01~51 编号角标 */}
          <span className="absolute -left-2 -top-2 border-2 border-[#2c1e16] bg-[#fffbeb] px-1 text-[10px] font-black leading-tight text-[#2c1e16] tabular-nums shadow-[1px_1px_0_#2c1e16]">
            {numStr}
          </span>

          {/* 右上角状态角标（红旗/蓝火/石碑） */}
          {status === 'completed' && (
            <span className="absolute -right-2.5 -top-3">
              <PixelVictoryFlag size={22} />
            </span>
          )}
          {status === 'in_progress' && (
            <span
              aria-hidden="true"
              className="absolute -right-2 -top-2 border-2 border-[#1e3a8a] bg-[#e0f2fe] p-0.5 shadow-[1px_1px_0_#1e3a8a]"
            >
              <PixelMiniIcon kind="flame" size={14} />
            </span>
          )}
          {status === 'skipped' && (
            <span
              aria-hidden="true"
              className="absolute -right-2 -top-2 border-2 border-[#475569] bg-[#f1f5f9] p-0.5 shadow-[1px_1px_0_#475569]"
            >
              <PixelMiniIcon kind="stone" size={14} />
            </span>
          )}
        </div>

        {/* 紧凑像素铭牌 */}
        <span
          className={`mt-1 max-w-[116px] truncate border-2 px-1.5 py-0.5 text-[11px] font-extrabold leading-tight shadow-[2px_2px_0_rgba(44,30,22,0.85)] ${
            isSelected
              ? 'border-[#1d4ed8] bg-[#1e40af] text-white'
              : isRecommended
                ? 'border-[#78350f] bg-[#fef08a] text-[#451a03]'
                : status === 'completed'
                  ? 'border-[#166534] bg-[#dcfce7] text-[#14532d]'
                  : 'border-[#3e2723] bg-[#fffdf5] text-[#2c1e16]'
          }`}
        >
          {meta.shortLabel}
        </span>
      </button>

      {/* 悬停/聚焦弹出 8bitcn 风格羊皮纸任务简报卡 */}
      {isHoveredOrFocused && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`learn-pixel-tooltip learn-pixel-box pointer-events-auto absolute w-[308px] bg-[#fffdf5] p-3.5 text-left text-xs text-[#2c1e16] ${alignClass} ${
            placeBelow ? 'top-[calc(100%+10px)]' : 'bottom-[calc(100%+10px)]'
          }`}
        >
          <div className="mb-1.5 flex items-start justify-between gap-2 border-b-2 border-[#ead8b4] pb-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-[#78350f]">
                <span className="border border-[#78350f] bg-[#fef3c7] px-1 py-0.25 tabular-nums">
                  #{numStr}
                </span>
                <span className="truncate">{chapterTitle}</span>
                {stageLabel && <span className="text-[#92400e]">· {stageLabel}</span>}
              </div>
              <h4 className="mt-1 text-[13px] font-extrabold leading-snug text-[#1c1917]">
                {fullTitle}
              </h4>
            </div>
            <span
              className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-extrabold ${
                status === 'completed'
                  ? 'border-[#15803d] bg-[#dcfce7] text-[#166534]'
                  : status === 'in_progress'
                    ? 'border-[#0284c7] bg-[#e0f2fe] text-[#0369a1]'
                    : 'border-[#78716c] bg-[#f5f5f4] text-[#44403c]'
              }`}
            >
              {statusText}
            </span>
          </div>

          <div className="mb-2 flex items-center gap-3 text-[11px] font-semibold text-[#57534e]">
            {estimatedMinutes ? <span>⏱ 预计 {estimatedMinutes} 分钟</span> : <span>📜 冒险关卡</span>}
            {isRecommended && (
              <span className="font-extrabold text-[#b45309]">★ 主线推荐下一关</span>
            )}
          </div>

          <div className="space-y-1.5 text-[11.5px] leading-relaxed">
            <p className="text-[#44403c]">
              <strong className="font-extrabold text-[#c2410c]">🔥 为何要学：</strong>
              {meta.storyWhy}
            </p>
            <p className="text-[#1e3a8a]">
              <strong className="font-extrabold text-[#15803d]">🎁 通关收获：</strong>
              {meta.storyReward}
            </p>
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-[#efe2c6] pt-1.5 text-[11px] font-extrabold text-[#1d4ed8]">
            <span>点击打开讲义、代码与测验</span>
            <span aria-hidden="true">Enter / Click →</span>
          </div>
        </div>
      )}
    </div>
  );
});

interface OrderedQuestItem {
  meta: StoryNodeMeta;
  order: number;
  landmarkKind: PixelLandmarkKind;
}

interface RecommendedQuestInfo {
  pathId: string;
  nodeId: string;
  meta: StoryNodeMeta;
  order: number;
  allCompleted: boolean;
}

function computeRecommendedQuest(
  worldGraphs: Record<string, PathGraphResponse>,
  orderedQuests: OrderedQuestItem[],
  questOrderMap: Map<string, number>,
): RecommendedQuestInfo | null {
  for (const region of STORY_CHAPTER_REGIONS) {
    const graph = worldGraphs[region.pathId];
    if (!graph) continue;
    for (const recId of graph.recommended_node_ids ?? []) {
      const meta = getStoryNodeMeta(recId);
      const node = graph.nodes.find((n) => n.id === recId);
      if (
        meta &&
        (!node ||
          (node.progress.status !== 'completed' &&
            node.progress.status !== 'skipped'))
      ) {
        return {
          pathId: region.pathId,
          nodeId: recId,
          meta,
          order: questOrderMap.get(recId) ?? 1,
          allCompleted: false,
        };
      }
    }
  }

  for (const region of STORY_CHAPTER_REGIONS) {
    const graph = worldGraphs[region.pathId];
    if (graph) {
      for (const node of graph.nodes) {
        if (
          node.progress.status !== 'completed' &&
          node.progress.status !== 'skipped'
        ) {
          const meta = getStoryNodeMeta(node.id);
          if (meta) {
            return {
              pathId: region.pathId,
              nodeId: node.id,
              meta,
              order: questOrderMap.get(node.id) ?? 1,
              allCompleted: false,
            };
          }
        }
      }
    } else {
      const fallback = orderedQuests.find((q) => q.meta.pathId === region.pathId);
      if (fallback) {
        return {
          pathId: fallback.meta.pathId,
          nodeId: fallback.meta.nodeId,
          meta: fallback.meta,
          order: fallback.order,
          allCompleted: false,
        };
      }
    }
  }

  const first = orderedQuests[0];
  return first
    ? {
        pathId: first.meta.pathId,
        nodeId: first.meta.nodeId,
        meta: first.meta,
        order: first.order,
        allCompleted: true,
      }
    : null;
}

// ── 主世界地图组件 ──────────────────────────────────────────────────────────

export function PixelStoryWorldMap({
  paths,
  worldGraphs,
  activePathId,
  selectedNodeId,
  focusChapterPathId,
  focusTrigger,
  loading = false,
  onSelectQuestNode,
  onSelectChapter,
}: PixelStoryWorldMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const hasInitialFocusedRef = useRef(false);
  const lastFocusSigRef = useRef<string | null>(null);
  const lastScaleRef = useRef<number>(0.85);

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredBridgeId, setHoveredBridgeId] = useState<string | null>(null);
  const [currentScale, setCurrentScale] = useState<number>(0.85);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  const pathSummaryById = useMemo(() => {
    const map = new Map<string, LearningPathSummary>();
    for (const p of paths) {
      map.set(p.id, p);
    }
    return map;
  }, [paths]);

  const graphNodeById = useMemo(() => {
    const map = new Map<string, LearningNodeSummary>();
    for (const graph of Object.values(worldGraphs)) {
      for (const n of graph.nodes) {
        map.set(n.id, n);
      }
    }
    return map;
  }, [worldGraphs]);

  // 将 STORY_NODE_META 按章节顺序稳妥编排 01 ~ 51 号
  const orderedQuests = useMemo(() => {
    const allMeta = Object.values(STORY_NODE_META);
    const byPath = new Map<string, StoryNodeMeta[]>();
    for (const m of allMeta) {
      const list = byPath.get(m.pathId) ?? [];
      list.push(m);
      byPath.set(m.pathId, list);
    }

    const result: OrderedQuestItem[] = [];
    const seen = new Set<string>();
    let counter = 1;

    const pushMeta = (m: StoryNodeMeta) => {
      if (seen.has(m.nodeId)) return;
      seen.add(m.nodeId);
      const rec = asRec(m);
      const explicitOrder = readNum(rec, ['order', 'questNumber', 'number', 'index']);
      const order = explicitOrder ?? counter;
      result.push({
        meta: m,
        order,
        landmarkKind: inferLandmarkKind(m, counter - 1),
      });
      counter += 1;
    };

    for (const region of STORY_CHAPTER_REGIONS) {
      const group = byPath.get(region.pathId) ?? [];
      const graphOrderMap = new Map<string, number>();
      const gNodes = worldGraphs[region.pathId]?.nodes ?? [];
      gNodes.forEach((gn, idx) => graphOrderMap.set(gn.id, idx));

      group.sort((a, b) => {
        const oa = readNum(asRec(a), ['order', 'questNumber', 'number', 'index']);
        const ob = readNum(asRec(b), ['order', 'questNumber', 'number', 'index']);
        if (oa !== undefined && ob !== undefined && oa !== ob) return oa - ob;
        const ga = graphOrderMap.get(a.nodeId);
        const gb = graphOrderMap.get(b.nodeId);
        if (ga !== undefined && gb !== undefined && ga !== gb) return ga - gb;
        if (Math.abs(a.y - b.y) > 28) return a.y - b.y;
        return a.x - b.x;
      });
      for (const m of group) {
        pushMeta(m);
      }
    }

    // 兜底任何未匹配到 region 的节点
    for (const m of allMeta) {
      pushMeta(m);
    }
    return result;
  }, [worldGraphs]);

  const questOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of orderedQuests) {
      map.set(item.meta.nodeId, item.order);
    }
    return map;
  }, [orderedQuests]);

  // 规范化 6 座跨章桥梁
  const normalizedBridges = useMemo<NormalizedBridge[]>(() => {
    return STORY_BRIDGES.map((b, idx) => {
      const rec = asRec(b);
      const fromRec = asRec(b.fromPos);
      const toRec = asRec(b.toPos);
      const roman = ROMAN_NUMERALS[idx] ?? String(idx + 1);
      return {
        id: readStr(rec, ['id']) ?? `bridge-${idx + 1}`,
        label: readStr(rec, ['label', 'title', 'name', 'shortLabel']) ?? `跨海桥 ${roman}`,
        fromPos: {
          x: readNum(fromRec, ['x']) ?? 0,
          y: readNum(fromRec, ['y']) ?? 0,
        },
        toPos: {
          x: readNum(toRec, ['x']) ?? 0,
          y: readNum(toRec, ['y']) ?? 0,
        },
        fromPathId: readStr(rec, ['fromPathId', 'sourcePathId', 'fromChapterId']),
        toPathId: readStr(rec, ['toPathId', 'targetPathId', 'toChapterId']),
        crisis: b.crisis,
        mission: b.mission,
      };
    });
  }, []);

  // 计算全局推荐下一关（按 STORY_CHAPTER_REGIONS 顺序优先 recommended_node_ids[0]，次选首个非 completed 且非 skipped）
  const recommendedQuest = useMemo(
    () => computeRecommendedQuest(worldGraphs, orderedQuests, questOrderMap),
    [worldGraphs, orderedQuests, questOrderMap],
  );

  // 全局闯关统计与冒险者等级
  const adventureStats = useMemo(() => {
    const totalFromQuests = orderedQuests.length;
    const totalFromPaths = paths.reduce((acc, p) => acc + p.node_count, 0);
    const totalNodes = Math.max(totalFromQuests, totalFromPaths, 1);

    let completedFromGraphs = 0;
    let inProgressFromGraphs = 0;
    let loadedGraphCount = 0;
    for (const region of STORY_CHAPTER_REGIONS) {
      const g = worldGraphs[region.pathId];
      if (g) {
        loadedGraphCount += 1;
        completedFromGraphs += g.nodes.filter((n) => n.progress.status === 'completed').length;
        inProgressFromGraphs += g.nodes.filter((n) => n.progress.status === 'in_progress').length;
      }
    }
    const completedFromPaths = paths.reduce((acc, p) => acc + p.completed_count, 0);
    const inProgressFromPaths = paths.reduce((acc, p) => acc + p.in_progress_count, 0);
    const completedNodes =
      loadedGraphCount >= STORY_CHAPTER_REGIONS.length
        ? completedFromGraphs
        : Math.max(completedFromGraphs, completedFromPaths);
    const inProgressNodes =
      loadedGraphCount >= STORY_CHAPTER_REGIONS.length
        ? inProgressFromGraphs
        : Math.max(inProgressFromGraphs, inProgressFromPaths);

    const rawRank = getAdventurerRank(completedNodes, inProgressNodes, totalNodes);
    const xpPercent = rawRank.progressPercent;
    const rankBadge = `Lv.${rawRank.level}`;
    const rankTitle = rawRank.title.replace(/^Lv\.\d+\s*/, '') || '灵感学徒';

    return {
      totalNodes,
      completedNodes,
      xpPercent,
      rankTitle,
      rankBadge,
    };
  }, [orderedQuests.length, paths, worldGraphs]);

  // 汇总每个岛屿对应的连线与中间路牌
  const islandEdges = useMemo(() => {
    const items: Array<{
      id: string;
      from: StoryNodeMeta;
      to: StoryNodeMeta;
      completed: boolean;
      activeLead: boolean;
      branchLabel?: string;
    }> = [];

    for (const region of STORY_CHAPTER_REGIONS) {
      const graph = worldGraphs[region.pathId];
      if (!graph) continue;
      const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
      const recSet = new Set(graph.recommended_node_ids ?? []);

      for (const edge of graph.edges as PathEdge[]) {
        const fromMeta = getStoryNodeMeta(edge.source);
        const toMeta = getStoryNodeMeta(edge.target);
        if (!fromMeta || !toMeta) continue;
        const srcNode = nodeMap.get(edge.source);
        const tgtNode = nodeMap.get(edge.target);
        const srcDone = srcNode?.progress.status === 'completed';
        const tgtDone = tgtNode?.progress.status === 'completed';
        const tgtActive =
          tgtNode?.progress.status === 'in_progress' || recSet.has(edge.target);

        const branchLabel =
          (edge.label && edge.label.trim()) ||
          (tgtNode?.branch_label && tgtNode.branch_label.trim()) ||
          undefined;

        items.push({
          id: edge.id || `${edge.source}->${edge.target}`,
          from: fromMeta,
          to: toMeta,
          completed: Boolean(srcDone && tgtDone),
          activeLead: Boolean(srcDone && tgtActive),
          branchLabel,
        });
      }
    }
    return items;
  }, [worldGraphs]);

  // ── 相机平滑居中控制函数 ─────────────────────────────────────────────────

  const panToWorldCenter = useCallback(
    (worldX: number, worldY: number, scale: number, durationMs = 460) => {
      const el = containerRef.current;
      const api = transformRef.current;
      if (!el || !api) return;

      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (vw <= 0 || vh <= 0) return;

      const clampedScale = Math.max(0.32, Math.min(1.85, scale));
      const posX = vw / 2 - worldX * clampedScale;
      const posY = vh / 2 - worldY * clampedScale;
      const effectiveDuration = prefersReducedMotion() ? 0 : durationMs;

      api.setTransform(posX, posY, clampedScale, effectiveDuration, 'easeOut');
      lastScaleRef.current = clampedScale;
      setCurrentScale(clampedScale);
    },
    [],
  );

  const focusChapterIsland = useCallback(
    (pathId: string, durationMs = 520) => {
      const region = getStoryChapterByPathId(pathId);
      const el = containerRef.current;
      if (!region || !el) return;

      const bounds = extractRegionBounds(region);
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (vw <= 0 || vh <= 0) return;

      const fitScaleX = (vw - 120) / Math.max(bounds.width, 320);
      const fitScaleY = (vh - 140) / Math.max(bounds.height, 260);
      const naturalFit = Math.min(fitScaleX, fitScaleY);
      const targetScale = Math.max(0.55, Math.min(0.95, Math.max(0.85, naturalFit * 0.92)));
      const clampedScale = naturalFit < 0.85 ? Math.max(0.45, naturalFit) : targetScale;

      const cx = bounds.x + bounds.width / 2;
      const topHudOffset = vw < 680 ? 36 : 24;
      const cy = bounds.y + bounds.height / 2 - topHudOffset;
      panToWorldCenter(cx, cy, clampedScale, durationMs);

      const summary = pathSummaryById.get(pathId);
      const title =
        readStr(asRec(region), ['shortTitle', 'title']) ?? summary?.title ?? pathId;
      setLiveAnnouncement(`视角已移动至：${title}`);
    },
    [panToWorldCenter, pathSummaryById],
  );

  const fitWorldOverview = useCallback((durationMs = 460) => {
    const el = containerRef.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    if (vw <= 0 || vh <= 0) return;

    const scaleX = (vw - 48) / STORY_WORLD_SIZE.width;
    const scaleY = (vh - 48) / STORY_WORLD_SIZE.height;
    const fitScale = Math.max(0.32, Math.min(1.0, Math.min(scaleX, scaleY)));
    panToWorldCenter(
      STORY_WORLD_SIZE.width / 2,
      STORY_WORLD_SIZE.height / 2,
      fitScale,
      durationMs,
    );
    setLiveAnnouncement('已切换至 AI 创客大陆全景总览');
  }, [panToWorldCenter]);

  // 初次装载 worldGraphs 到位后，自动居中到推荐下一关所在章节岛屿
  useEffect(() => {
    if (hasInitialFocusedRef.current) return;
    const hasLoadedGraphs = Object.keys(worldGraphs).length > 0;
    if (!hasLoadedGraphs && loading) return;

    const targetPathId =
      activePathId ?? recommendedQuest?.pathId ?? STORY_CHAPTER_REGIONS[0]?.pathId;
    if (!targetPathId) return;

    const timer = window.setTimeout(() => {
      if (hasInitialFocusedRef.current) return;
      hasInitialFocusedRef.current = true;
      focusChapterIsland(targetPathId, hasLoadedGraphs ? 520 : 0);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [worldGraphs, loading, activePathId, recommendedQuest, focusChapterIsland]);

  // 监听外部章节标签点击触发的 focusChapterPathId + focusTrigger 变化
  useEffect(() => {
    if (!focusChapterPathId) return;
    const sig = `${focusChapterPathId}::${focusTrigger ?? ''}`;
    if (lastFocusSigRef.current === null && focusTrigger === undefined) {
      lastFocusSigRef.current = sig;
      return;
    }
    if (lastFocusSigRef.current === sig) return;
    lastFocusSigRef.current = sig;
    hasInitialFocusedRef.current = true;
    focusChapterIsland(focusChapterPathId, 520);
  }, [focusChapterPathId, focusTrigger, focusChapterIsland]);

  const handleSelectQuestNode = useCallback(
    (pathId: string, nodeId: string) => {
      setHoveredNodeId(null);
      setHoveredBridgeId(null);
      const meta = getStoryNodeMeta(nodeId);
      if (meta) {
        const nextScale = Math.max(currentScale, 0.9);
        panToWorldCenter(meta.x, meta.y, nextScale, 380);
      }
      onSelectQuestNode(pathId, nodeId);
    },
    [currentScale, panToWorldCenter, onSelectQuestNode],
  );

  const handleTeleportNextQuest = useCallback(() => {
    if (!recommendedQuest) return;
    panToWorldCenter(
      recommendedQuest.meta.x,
      recommendedQuest.meta.y,
      Math.max(0.92, currentScale),
      500,
    );
    onSelectQuestNode(recommendedQuest.pathId, recommendedQuest.nodeId);
  }, [recommendedQuest, currentScale, panToWorldCenter, onSelectQuestNode]);

  const handleLocateCurrent = useCallback(() => {
    if (selectedNodeId) {
      const selectedMeta = getStoryNodeMeta(selectedNodeId);
      if (selectedMeta) {
        panToWorldCenter(selectedMeta.x, selectedMeta.y, Math.max(0.92, currentScale), 460);
        setLiveAnnouncement(`已定位至当前选中关卡：${selectedMeta.shortLabel}`);
        return;
      }
    }
    if (recommendedQuest) {
      panToWorldCenter(
        recommendedQuest.meta.x,
        recommendedQuest.meta.y,
        Math.max(0.92, currentScale),
        460,
      );
      setLiveAnnouncement(`已定位至主线推荐关卡：${recommendedQuest.meta.shortLabel}`);
    }
  }, [selectedNodeId, recommendedQuest, currentScale, panToWorldCenter]);

  const handleChapterBannerClick = useCallback(
    (pathId: string) => {
      focusChapterIsland(pathId, 480);
      onSelectChapter?.(pathId);
    },
    [focusChapterIsland, onSelectChapter],
  );

  // 海洋动态小船与高空云朵（预先选在开阔海面位置）
  const oceanBoats = useMemo(
    () => [
      { x: 180, y: 1260, size: 44, delay: '0s' },
      { x: 1120, y: 1410, size: 40, delay: '-2.2s' },
      { x: 1620, y: 150, size: 42, delay: '-1.1s' },
      { x: 2490, y: 1360, size: 44, delay: '-3.4s' },
      { x: 760, y: 140, size: 38, delay: '-0.7s' },
    ],
    [],
  );

  const skyClouds = useMemo(
    () => [
      { x: 120, y: 90, w: 84, variant: 'wide' as const },
      { x: 960, y: 82, w: 72, variant: 'small' as const },
      { x: 1920, y: 96, w: 88, variant: 'wide' as const },
      { x: 2480, y: 180, w: 70, variant: 'small' as const },
      { x: 210, y: 1440, w: 76, variant: 'small' as const },
      { x: 1780, y: 1450, w: 92, variant: 'wide' as const },
    ],
    [],
  );

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="AI 创客大陆 16-bit 交互式闯关地图"
      className="learn-pixel-world-bg relative h-full w-full select-none overflow-hidden"
    >
      {/* 屏幕阅读器视角跳转播报 */}
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <TransformWrapper
        ref={transformRef}
        minScale={0.32}
        maxScale={1.85}
        initialScale={0.85}
        centerOnInit={false}
        limitToBounds={false}
        wheel={{ step: 0.12 }}
        doubleClick={{ disabled: true }}
        panning={{
          velocityDisabled: false,
          excluded: ['learn-pixel-no-pan'],
        }}
        onTransformed={(_, state) => {
          if (Math.abs(state.scale - lastScaleRef.current) > 0.005) {
            lastScaleRef.current = state.scale;
            setCurrentScale(state.scale);
          }
        }}
      >
        <TransformComponent
          wrapperStyle={{ width: '100%', height: '100%' }}
          contentStyle={{
            width: STORY_WORLD_SIZE.width,
            height: STORY_WORLD_SIZE.height,
          }}
        >
          <div
            style={
              {
                width: STORY_WORLD_SIZE.width,
                height: STORY_WORLD_SIZE.height,
              } satisfies CSSProperties
            }
            className="relative"
          >
            {/* ── Layer 1: 海图边框经纬线、罗盘与海上漂浮物 ── */}
            <svg
              width={STORY_WORLD_SIZE.width}
              height={STORY_WORLD_SIZE.height}
              viewBox={`0 0 ${STORY_WORLD_SIZE.width} ${STORY_WORLD_SIZE.height}`}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              {/* 海图复古经纬参考虚线 */}
              <g stroke="#ffffff" strokeOpacity={0.22} strokeWidth={2} strokeDasharray="8 12">
                <line x1={0} y1={390} x2={STORY_WORLD_SIZE.width} y2={390} />
                <line x1={0} y1={780} x2={STORY_WORLD_SIZE.width} y2={780} />
                <line x1={0} y1={1170} x2={STORY_WORLD_SIZE.width} y2={1170} />
                <line x1={670} y1={0} x2={670} y2={STORY_WORLD_SIZE.height} />
                <line x1={1340} y1={0} x2={1340} y2={STORY_WORLD_SIZE.height} />
                <line x1={2010} y1={0} x2={2010} y2={STORY_WORLD_SIZE.height} />
              </g>

              {/* 外圈像素海图内描边 */}
              <rect
                x={20}
                y={20}
                width={STORY_WORLD_SIZE.width - 40}
                height={STORY_WORLD_SIZE.height - 40}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.35}
                strokeWidth={4}
              />

              {/* 右上角像素罗盘玫瑰装饰 */}
              <g transform={`translate(${STORY_WORLD_SIZE.width - 140}, 115)`} opacity={0.9}>
                <rect x={-38} y={-38} width={76} height={76} fill="#fffdf5" fillOpacity={0.86} stroke="#3e2723" strokeWidth={4} />
                <rect x={-4} y={-28} width={8} height={56} fill="#0284c7" />
                <rect x={-28} y={-4} width={56} height={8} fill="#0284c7" />
                <rect x={-6} y={-28} width={12} height={14} fill="#ef4444" />
                <rect x={-6} y={-6} width={12} height={12} fill="#facc15" stroke="#2c1e16" strokeWidth={2} />
                <text
                  x={0}
                  y={-44}
                  textAnchor="middle"
                  fill="#1e3a8a"
                  fontSize={12}
                  fontWeight={900}
                >
                  N
                </text>
              </g>
            </svg>

            {/* 海面像素帆船 */}
            {oceanBoats.map((boat, idx) => (
              <div
                key={`boat-${idx}`}
                style={{
                  left: boat.x,
                  top: boat.y,
                  animationDelay: boat.delay,
                }}
                aria-hidden="true"
                className="learn-pixel-drift pointer-events-none absolute z-10"
              >
                <PixelSailboatSprite size={boat.size} />
              </div>
            ))}

            {/* ── Layer 2: 6 座跨章像素桥梁木栈道底图 ── */}
            <svg
              width={STORY_WORLD_SIZE.width}
              height={STORY_WORLD_SIZE.height}
              viewBox={`0 0 ${STORY_WORLD_SIZE.width} ${STORY_WORLD_SIZE.height}`}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
            >
              {normalizedBridges.map((bridge) => {
                const dx = bridge.toPos.x - bridge.fromPos.x;
                const dy = bridge.toPos.y - bridge.fromPos.y;
                const length = Math.max(40, Math.hypot(dx, dy));
                const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
                const fromGraph = bridge.fromPathId
                  ? worldGraphs[bridge.fromPathId]
                  : undefined;
                const unlocked = Boolean(
                  fromGraph?.nodes.some((n) => n.progress.status === 'completed'),
                );
                const plankCount = Math.max(4, Math.floor(length / 18));

                return (
                  <g
                    key={bridge.id}
                    transform={`translate(${bridge.fromPos.x}, ${bridge.fromPos.y}) rotate(${angle})`}
                  >
                    {/* 桥面两侧水波泡沫 */}
                    <rect
                      x={0}
                      y={-15}
                      width={length}
                      height={30}
                      fill="#e0f7ff"
                      fillOpacity={0.42}
                    />
                    {/* 桥身深棕外边框与底梁 */}
                    <rect
                      x={0}
                      y={-11}
                      width={length}
                      height={22}
                      fill="#3e2723"
                    />
                    <rect
                      x={2}
                      y={-8}
                      width={Math.max(4, length - 4)}
                      height={16}
                      fill={unlocked ? '#d97706' : '#c2854d'}
                    />
                    {/* 逐块像素木板缝隙与护栏木桩 */}
                    {Array.from({ length: plankCount }).map((_, pIdx) => {
                      const px = Math.round((pIdx * length) / plankCount);
                      return (
                        <g key={px}>
                          <rect x={px} y={-8} width={2} height={16} fill="#78350f" />
                          {pIdx % 2 === 0 && (
                            <>
                              <rect x={px - 2} y={-14} width={6} height={6} fill="#451a03" />
                              <rect x={px - 2} y={8} width={6} height={6} fill="#451a03" />
                            </>
                          )}
                        </g>
                      );
                    })}
                    {/* 中央金色引导线（已解锁时） */}
                    {unlocked && (
                      <rect
                        x={6}
                        y={-1}
                        width={Math.max(4, length - 12)}
                        height={2}
                        fill="#fef08a"
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* ── Layer 3: 7 座像素阶梯岛屿与生态装饰 ── */}
            {STORY_CHAPTER_REGIONS.map((region, idx) => {
              const regionNodes = orderedQuests
                .filter((q) => q.meta.pathId === region.pathId)
                .map((q) => q.meta);
              return (
                <IslandRegionLayer
                  key={region.pathId}
                  region={region}
                  index={idx}
                  pathSummary={pathSummaryById.get(region.pathId)}
                  graph={worldGraphs[region.pathId]}
                  regionNodes={regionNodes}
                  isActive={activePathId === region.pathId}
                  onSelectChapter={handleChapterBannerClick}
                />
              );
            })}

            {/* ── Layer 4: 岛内双层像素砖块路径 & 分叉路牌 ── */}
            <svg
              width={STORY_WORLD_SIZE.width}
              height={STORY_WORLD_SIZE.height}
              viewBox={`0 0 ${STORY_WORLD_SIZE.width} ${STORY_WORLD_SIZE.height}`}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
            >
              {islandEdges.map((edge) => {
                const { from, to, completed, activeLead } = edge;
                const midY = Math.round((from.y + to.y) / 2);
                const d =
                  Math.abs(from.x - to.x) < 12 || Math.abs(from.y - to.y) < 12
                    ? `M ${from.x} ${from.y} L ${to.x} ${to.y}`
                    : `M ${from.x} ${from.y} L ${from.x} ${midY} L ${to.x} ${midY} L ${to.x} ${to.y}`;

                const outerColor = completed
                  ? '#14532d'
                  : activeLead
                    ? '#92400e'
                    : '#57534e';
                const innerColor = completed
                  ? '#4ade80'
                  : activeLead
                    ? '#fbbf24'
                    : '#f5f5f4';

                return (
                  <g key={edge.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={outerColor}
                      strokeWidth={9}
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      strokeDasharray={completed || activeLead ? undefined : '10 8'}
                      opacity={completed || activeLead ? 0.92 : 0.55}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={innerColor}
                      strokeWidth={5}
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      strokeDasharray={completed || activeLead ? '10 4' : '10 8'}
                      className={activeLead ? 'learn-pixel-path-flow' : undefined}
                    />
                  </g>
                );
              })}
            </svg>

            {/* 支线路径中点微型像素木牌 */}
            {islandEdges
              .filter((e) => Boolean(e.branchLabel))
              .map((edge) => {
                const mx = Math.round((edge.from.x + edge.to.x) / 2);
                const my = Math.round((edge.from.y + edge.to.y) / 2);
                return (
                  <div
                    key={`branch-${edge.id}`}
                    style={{ left: mx, top: my, transform: 'translate(-50%, -50%)' }}
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10 border-2 border-[#451a03] bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#78350f] shadow-[2px_2px_0_#451a03]"
                  >
                    🪧 {edge.branchLabel}
                  </div>
                );
              })}

            {/* ── Layer 5: 6 座跨章桥梁路牌交互按钮 ── */}
            {normalizedBridges.map((bridge) => (
              <StoryBridgeSign
                key={bridge.id}
                bridge={bridge}
                isOpen={hoveredBridgeId === bridge.id}
                onOpen={(id) => {
                  setHoveredNodeId(null);
                  setHoveredBridgeId(id);
                }}
                onClose={(id) =>
                  setHoveredBridgeId((prev) => (prev === id ? null : prev))
                }
                onJumpToChapter={(pathId) => {
                  handleChapterBannerClick(pathId);
                }}
              />
            ))}

            {/* ── Layer 6: 51 个关卡据点（含小创客主角 & 悬停/聚焦羊皮纸简报卡） ── */}
            {orderedQuests.map(({ meta, order, landmarkKind }) => {
              const graph = worldGraphs[meta.pathId];
              const gNode = graphNodeById.get(meta.nodeId);
              const region = getStoryChapterByPathId(meta.pathId);
              const pathSummary = pathSummaryById.get(meta.pathId);
              const chapterTitle =
                readStr(asRec(region), ['shortTitle', 'title']) ??
                pathSummary?.title ??
                meta.pathId;
              const status: NodeStatus = gNode?.progress.status ?? 'not_started';
              const fullTitle =
                gNode?.title ??
                readStr(asRec(meta), ['title', 'fullTitle']) ??
                meta.shortLabel;
              const isRecommended =
                !recommendedQuest?.allCompleted &&
                recommendedQuest?.nodeId === meta.nodeId;

              return (
                <QuestNodeMarker
                  key={meta.nodeId}
                  meta={meta}
                  orderNumber={order}
                  landmarkKind={landmarkKind}
                  fullTitle={fullTitle}
                  chapterTitle={chapterTitle}
                  stageLabel={gNode?.stage ?? ''}
                  estimatedMinutes={gNode?.estimated_minutes}
                  status={status}
                  accentColor={pathSummary?.accent_color}
                  isSelected={selectedNodeId === meta.nodeId}
                  isRecommended={isRecommended}
                  isHoveredOrFocused={hoveredNodeId === meta.nodeId}
                  isLoadingGraph={loading && !graph}
                  onOpenTip={(id) => {
                    setHoveredBridgeId(null);
                    setHoveredNodeId(id);
                    const cEl = containerRef.current;
                    if (cEl && document.activeElement?.matches(':focus-visible')) {
                      const btnRect = document.activeElement.getBoundingClientRect();
                      const boxRect = cEl.getBoundingClientRect();
                      const outOfView =
                        btnRect.left < boxRect.left + 40 ||
                        btnRect.right > boxRect.right - 40 ||
                        btnRect.top < boxRect.top + 40 ||
                        btnRect.bottom > boxRect.bottom - 40;
                      if (outOfView) {
                        panToWorldCenter(meta.x, meta.y, Math.max(currentScale, 0.85), 280);
                      }
                    }
                  }}
                  onCloseTip={(id) =>
                    setHoveredNodeId((prev) => (prev === id ? null : prev))
                  }
                  onSelect={handleSelectQuestNode}
                />
              );
            })}

            {/* 漂浮在高空的像素云朵（置于最外空域装饰） */}
            {skyClouds.map((cloud, idx) => (
              <div
                key={`cloud-${idx}`}
                style={{ left: cloud.x, top: cloud.y }}
                aria-hidden="true"
                className="learn-pixel-drift pointer-events-none absolute z-10 opacity-85"
              >
                <PixelCloudSprite variant={cloud.variant} width={cloud.w} />
              </div>
            ))}
          </div>
        </TransformComponent>
      </TransformWrapper>

      {/* ── 视口悬浮 UI 1：左上角单行紧凑 8bitcn 创客进度 HUD ── */}
      <aside
        aria-label="创客冒险进度面板"
        className="learn-pixel-box pointer-events-auto absolute left-2.5 top-2.5 z-30 inline-flex max-w-[calc(100%-20px)] flex-wrap items-center gap-x-2 gap-y-1 bg-[#fffdf5]/95 px-2.5 py-1 text-[11px] text-[#2c1e16] backdrop-blur-xs"
      >
        <div className="flex items-center gap-1.5">
          <span className="border border-[#2c1e16] bg-[#fef08a] px-1 py-0 text-[10px] leading-4 font-black text-[#78350f]">
            {adventureStats.rankBadge}
          </span>
          <span className="font-extrabold tracking-tight text-[#1c1917] whitespace-nowrap">
            {adventureStats.rankTitle}
          </span>
        </div>

        {/* 紧凑内联像素进度条 */}
        <div className="flex items-center gap-1.5 border-l border-[#e7d6b5] pl-2">
          <div
            role="progressbar"
            aria-label="全大陆闯关进度"
            aria-valuenow={adventureStats.completedNodes}
            aria-valuemin={0}
            aria-valuemax={adventureStats.totalNodes}
            className="learn-pixel-xp-bar h-2 w-12 overflow-hidden border border-[#2c1e16] bg-[#efe2c6] sm:w-16"
          >
            <div
              style={{ width: `${adventureStats.xpPercent}%` }}
              className="learn-pixel-xp-fill h-full bg-[#10b981] transition-[width] duration-300"
            />
          </div>
          <span className="font-extrabold text-[#b45309] tabular-nums whitespace-nowrap">
            🚩 {adventureStats.completedNodes}/{adventureStats.totalNodes}
          </span>
        </div>

        {recommendedQuest && (
          <button
            type="button"
            onClick={handleTeleportNextQuest}
            aria-label={
              recommendedQuest.allCompleted
                ? `全大陆已通关，点击重温第 ${recommendedQuest.order} 关 ${recommendedQuest.meta.shortLabel}`
                : `传送至下一关 第 ${recommendedQuest.order} 关 ${recommendedQuest.meta.shortLabel}`
            }
            className="learn-pixel-btn inline-flex min-h-[24px] items-center gap-1 border-2 border-[#2c1e16] bg-[#fde047] px-2 py-0.5 text-[11px] font-extrabold text-[#451a03] shadow-[2px_2px_0_#2c1e16] hover:bg-[#facc15] whitespace-nowrap"
          >
            <span aria-hidden="true">⚡</span>
            <span>
              {recommendedQuest.allCompleted
                ? `重温 #${recommendedQuest.order}`
                : `下一关 #${recommendedQuest.order}`}
            </span>
          </button>
        )}
      </aside>

      {/* 顶部加载胶囊 */}
      {loading && (
        <div
          role="status"
          className="learn-pixel-box pointer-events-none absolute left-1/2 top-2.5 z-30 -translate-x-1/2 bg-[#fffdf5]/95 px-2.5 py-1 text-[11px] font-extrabold text-[#78350f]"
        >
          ⏳ 正在点亮各章航路与节点进度…
        </div>
      )}

      {/* ── 视口悬浮 UI 2：左下角紧凑像素图例条 ── */}
      <div
        role="region"
        aria-label="冒险地图图例"
        className="learn-pixel-box pointer-events-auto absolute bottom-2.5 left-2.5 z-30 hidden max-w-[calc(100%-240px)] flex-wrap items-center gap-x-2.5 gap-y-1 bg-[#fffdf5]/95 px-2.5 py-1 text-[11px] font-bold text-[#2c1e16] sm:flex"
      >
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center overflow-hidden">
            <PixelAdventurerAvatar size={15} showBubble={false} />
          </span>
          主线推荐
        </span>
        <span className="inline-flex items-center gap-1">
          <PixelVictoryFlag size={14} />
          已掌握
        </span>
        <span className="inline-flex items-center gap-1">
          <PixelMiniIcon kind="flame" size={13} />
          学习中
        </span>
        <span className="inline-flex items-center gap-1">
          <PixelMiniIcon kind="stone" size={13} />
          待探索
        </span>
        <span className="inline-flex items-center gap-1">
          <PixelMiniIcon kind="bridge" size={15} />
          跨章剧情
        </span>
      </div>

      {/* ── 视口悬浮 UI 3：右下角紧凑像素相机控制台 ── */}
      <div
        role="toolbar"
        aria-label="地图视角与缩放控制"
        className="learn-pixel-box pointer-events-auto absolute bottom-2.5 right-2.5 z-30 flex items-center gap-1 bg-[#fffdf5]/95 p-1"
      >
        <button
          type="button"
          onClick={() => transformRef.current?.zoomIn(0.24, prefersReducedMotion() ? 0 : 220)}
          aria-label="放大地图"
          className="learn-pixel-btn flex h-7 min-h-[28px] min-w-[28px] items-center justify-center border-2 border-[#2c1e16] bg-[#fffbeb] px-1.5 text-xs font-black text-[#2c1e16] hover:bg-[#fef3c7]"
        >
          ＋
        </button>
        <button
          type="button"
          onClick={() => transformRef.current?.zoomOut(0.24, prefersReducedMotion() ? 0 : 220)}
          aria-label="缩小地图"
          className="learn-pixel-btn flex h-7 min-h-[28px] min-w-[28px] items-center justify-center border-2 border-[#2c1e16] bg-[#fffbeb] px-1.5 text-xs font-black text-[#2c1e16] hover:bg-[#fef3c7]"
        >
          －
        </button>
        <button
          type="button"
          onClick={handleLocateCurrent}
          aria-label="定位当前关"
          className="learn-pixel-btn flex h-7 min-h-[28px] items-center gap-1 border-2 border-[#2c1e16] bg-[#e0f2fe] px-2 text-[11px] font-extrabold text-[#0c4a6e] hover:bg-[#bae6fd]"
        >
          <span aria-hidden="true">🎯</span>
          <span className="hidden md:inline">定位当前关</span>
        </button>
        <button
          type="button"
          onClick={() => fitWorldOverview(460)}
          aria-label="全景总览"
          className="learn-pixel-btn flex h-7 min-h-[28px] items-center gap-1 border-2 border-[#2c1e16] bg-[#dcfce7] px-2 text-[11px] font-extrabold text-[#14532d] hover:bg-[#bbf7d0]"
        >
          <span aria-hidden="true">🗺️</span>
          <span className="hidden md:inline">全景总览</span>
        </button>
        <span
          aria-label={`当前缩放比例 ${Math.round(currentScale * 100)}%`}
          className="hidden border-l border-[#e7d6b5] px-1.5 text-[10.5px] font-extrabold text-[#78350f] tabular-nums lg:inline"
        >
          {Math.round(currentScale * 100)}%
        </span>
      </div>
    </div>
  );
}
