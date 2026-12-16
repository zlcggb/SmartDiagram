import { memo, useMemo } from 'react';
import type { PixelLandmarkKind } from '../lib/storyMapConfig';
import type { NodeStatus } from '../lib/types';

/**
 * 像素矩阵渲染辅助：将同一行连续相同的非透明像素合并为单个整数 <rect>，
 * 统一开启 shapeRendering="crispEdges" 保持纯正 16-bit 硬边缘像素质感。
 */
interface PixelRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

function compilePixelGrid(
  rows: readonly string[],
  palette: Record<string, string>,
): PixelRect[] {
  const rects: PixelRect[] = [];
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = palette[ch];
      if (!fill || ch === '.' || ch === ' ') {
        x += 1;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) {
        w += 1;
      }
      rects.push({ x, y, w, fill });
      x += w;
    }
  }
  return rects;
}

interface PixelGridSvgProps {
  rows: readonly string[];
  palette: Record<string, string>;
  width?: number;
  height?: number;
  viewWidth?: number;
  viewHeight?: number;
  className?: string;
  decorative?: boolean;
  label?: string;
}

const PixelGridSvg = memo(function PixelGridSvg({
  rows,
  palette,
  width = 48,
  height = 48,
  viewWidth = 24,
  viewHeight = 24,
  className,
  decorative = true,
  label,
}: PixelGridSvgProps) {
  const rects = useMemo(() => compilePixelGrid(rows, palette), [rows, palette]);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      shapeRendering="crispEdges"
      className={className}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
    >
      {rects.map((r) => (
        <rect
          key={`${r.x}-${r.y}-${r.w}`}
          x={r.x}
          y={r.y}
          width={r.w}
          height={1}
          fill={r.fill}
        />
      ))}
    </svg>
  );
});

// ═══════════════════════════════════════════════════════════════════════════
// 12 种 16-bit 关卡地标像素矩阵 (24×24 整数网格)
// ═══════════════════════════════════════════════════════════════════════════

const LANDMARK_GRIDS: Record<PixelLandmarkKind, readonly string[]> = {
  // 1. 篝火营地
  campfire: [
    '........................',
    '............L...........',
    '.........s.....L........',
    '...........O............',
    '..........OYO...........',
    '.........OOYYO..........',
    '.........ORWYO.s........',
    '........OORWWOO.........',
    '........ORWWWWRO........',
    '.......OORWWWWROO.......',
    '.......ORRYWWYYRO.......',
    '.......ORRRRRRRRO.......',
    '........ORRRRRRO........',
    '.....bb..OOOOOO..bb.....',
    '....bBBb.bBBBBb.bBBb....',
    '.....bBBbBBBBBBbBBb.....',
    '......bBBBBooBBBBb......',
    '....gg.bBBooooBBb.gg....',
    '...gGGgbBBboobBBbgGGg...',
    '..gGGGgGGGGggGGGGgGGGg..',
    '..gGGggGGGGGGGGGgggGGg..',
    '...ggg.ggggggggg..ggg...',
    '........................',
    '........................',
  ],

  // 2. 蓝图帐篷
  draft_tent: [
    '........................',
    '............FF..........',
    '............FFF.........',
    '............K...........',
    '...........KKK..........',
    '..........KAAAK.........',
    '.........KAAWAAK........',
    '........KAAWWWAAK.......',
    '.......KAAAWWWAAAK......',
    '......KAAWWAAAWWAAK.....',
    '.....KAAWWAAAAAWWAAK....',
    '....KAAWWAAKKKAAAWAAK...',
    '...KAAAWWAKDDDKAAAWAAK..',
    '..KAAAWWAAKDDDKAAAWWAAK.',
    '.KAAAWWAAAKDDDKAAAWWWAAK',
    '.KKKKKKKAAKDDDKAAKKKKKKK',
    '..b...KAAAKDDDKAAAK...b.',
    '.bbb..KAAAKDDDKAAAK..bbb',
    '......KKKKKKKKKKKKK.....',
    '....gggggggggggggggg....',
    '...gGGGGGGGGGGGGGGGGg...',
    '........................',
    '........................',
    '........................',
  ],

  // 3. 海岸灯塔
  lighthouse: [
    '........................',
    '....L......KK......L....',
    '...LL.....KFFK.....LL...',
    '.........KLLLLK.........',
    '........KLLWWLLK........',
    '........KLLWWLLK........',
    '........KKKKKKKK........',
    '.......KDDDDDDDDK.......',
    '........KWWWWWWK........',
    '........KRRRRRRK........',
    '........KRRRRRRK........',
    '.......KWWWWWWWWK.......',
    '.......KWWKDDKWWK.......',
    '.......KRRRRRRRRK.......',
    '.......KRRRRRRRRK.......',
    '......KWWWWWWWWWWK......',
    '......KWWWWKKWWWWK......',
    '.....KRRRRKDDKRRRRK.....',
    '....gKRRRRKDDKRRRRKg....',
    '...gGKKKKKKKKKKKKKKGg...',
    '..gGGGGGGGGGGGGGGGGGGg..',
    '..gggggggggggggggggggg..',
    '........................',
    '........................',
  ],

  // 4. 像素工坊
  workbench: [
    '........................',
    '...............KKK......',
    '..............KGGGK.....',
    '.....KKKKKKKK.KGGGK.....',
    '....KRRRRRRRRKKGGGK.....',
    '...KRRRRRRRRRRRGGGK.....',
    '..KRRRRRRRRRRRRRRKK.....',
    '.KRRRRRRRRRRRRRRRRRK....',
    '.KKKKKKKKKKKKKKKKKKK....',
    '..KWWWWWWWKWWWWWWWK.....',
    '..KWWLLLWWKWWAAAWWK.....',
    '..KWWLLLWWKWWAAAWWK.....',
    '..KWWWWWWWKWWWWWWWK.....',
    '..KWWbbbbbbbbbbbWWK.....',
    '..KWWbBBBBBBBBBbWWK.....',
    '..KWWbBBKKKKKBBbWWK.....',
    '..KWWbBBKGGGKBBbWWK.....',
    '..KWWbBBKGGGKBBbWWK.....',
    '..KWWbBBBBBBBBBbWWK.....',
    '..KKKKKKKKKKKKKKKKK.....',
    '..ggggggggggggggggg.....',
    '........................',
    '........................',
    '........................',
  ],

  // 5. 档案木屋
  archive: [
    '........................',
    '...........KK...........',
    '..........KRRK..........',
    '.........KRRRRK.........',
    '........KRRRRRRK........',
    '.......KRRRLLRRRK.......',
    '......KRRRLWWLRRRK......',
    '.....KRRRRLWWLRRRRK.....',
    '....KRRRRRRRRRRRRRRK....',
    '...KRRRRRRRRRRRRRRRRK...',
    '..KKKKKKKKKKKKKKKKKKKK..',
    '...KBBBBBBBBBBBBBBBBK...',
    '...KBBKLLKBBBBKLLKBBK...',
    '...KBBKLLKBBBBKLLKBBK...',
    '...KBBKKKKBBBBKKKKBBK...',
    '...KBBBBBBKKKKBBBBBBK...',
    '...KBBBBBKDDDDKBBBBBK...',
    '...KBBBBBKDDDDKBBBBBK...',
    '...KBBBBBKDDLDKBBBBBK...',
    '...KKKKKKKKKKKKKKKKKK...',
    '..gggggGGGGGGGGGGggggg..',
    '........................',
    '........................',
    '........................',
  ],

  // 6. 跨海牌坊
  bridge_gate: [
    '........................',
    '..K..................K..',
    '.KAK..KKKKKKKKKKKK..KAK.',
    '..KKKKKKKKKKKKKKKKKKKK..',
    '...KRRRRRRRRRRRRRRRRK...',
    '....KKKKKKKKKKKKKKKK....',
    '..KKKRRRRKLLLLKRRRRKKK..',
    '..KRRRRRRKLLLLKRRRRRRK..',
    '...KKRRKKKWWWWKKKRRKK...',
    '....KRRK........KRRK....',
    '...LKRRKL......LKRRKL...',
    '...LKRRKL......LKRRKL...',
    '....KRRK........KRRK....',
    '....KRRK........KRRK....',
    '....KRRK........KRRK....',
    '....KRRK........KRRK....',
    '...KGGGGK......KGGGGK...',
    '...KGGGGK......KGGGGK...',
    '..KGGGGGGK....KGGGGGGK..',
    '..KKKKKKKK....KKKKKKKK..',
    '........................',
    '........................',
    '........................',
    '........................',
  ],

  // 7. 蒸汽动力熔炉
  forge: [
    '...............s..ss....',
    '..............ss.s..s...',
    '.............s..........',
    '............KKKK........',
    '............KLLK........',
    '......KKKKKKKLLK........',
    '.....KGGGGGGKLLK........',
    '....KGGGGGGGGGGGK.......',
    '...KGGGGGKKKKGGGGK......',
    '..KLLGGGGKDDKGGGGGK.....',
    '.KLLLKGGGKKKKGGGGGGK....',
    '.KLWLKGGGGGGGGGGGGGK....',
    '.KLLLKGGKKKKKKGGGGGK....',
    '..KLLKGGKOOOOOKGGGGK....',
    '...KKGGGKOYYOOKGGGGK....',
    '...KGGGGKOYWYOOKGGGK....',
    '...KGGGGKOOYYOOKGGGK....',
    '...KGGGGKOOOOOOKGGGK....',
    '...KGGGGKKKKKKKKGGGK....',
    '..KGGGGGGGGGGGGGGGGGK...',
    '..KKKKKKKKKKKKKKKKKKK...',
    '........................',
    '........................',
    '........................',
  ],

  // 8. 记忆水晶碑
  crystal: [
    '...........s............',
    '..........sWs...........',
    '...........s............',
    '...........K............',
    '..........KAK...........',
    '.........KAAWK..........',
    '........KAAWWAK.........',
    '........KAAWWAK.........',
    '..s....KAAAWWAAK....s...',
    '.sWs...KAAAWWAAK...sWs..',
    '..s....KAAAWAAAK........',
    '.......KAAAAWAAK........',
    '.......KAAAAAAAK........',
    '......KAAKAAAKAAK.......',
    '......KAAKAAAKAAK.......',
    '......KAAKAAAKAAK.......',
    '.....KGGGGGGGGGGGK......',
    '....KGGGGGGGGGGGGGK.....',
    '...KGGggggGGGGggggGK....',
    '...KKKKKKKKKKKKKKKKK....',
    '..ggggggggggggggggggg...',
    '........................',
    '........................',
    '........................',
  ],

  // 9. 哨兵高塔
  watchtower: [
    '............KKK.........',
    '...........KFFFK........',
    '...........KFFFK........',
    '...........K............',
    '.....KK..KKK..KK........',
    '.....KK..KKK..KK........',
    '.....KKKKKKKKKKKK.......',
    '.....KGGGGGGGGGGK.......',
    '......KGGKLLKGGK........',
    '......KGGKLLKGGK........',
    '......KGGKKKKGGK........',
    '......KGGGGGGGGK........',
    '......KGGGKKGGGK........',
    '......KGGGLLGGGK........',
    '......KGGGGGGGGK........',
    '......KGGGGGGGGK........',
    '.....KGGGGKKGGGGK.......',
    '.....KGGGKDDKGGGK.......',
    '....KGGGGKDDKGGGGK......',
    '....KKKKKKKKKKKKKK......',
    '...gggggggggggggggg.....',
    '........................',
    '........................',
    '........................',
  ],

  // 10. 感官树屋
  treehouse: [
    '........KKKKKKKK........',
    '......KKGGGGGGGGKK......',
    '.....KGGGGGGGGGGGGK.....',
    '....KGGGGGGGGGGGGGGK....',
    '...KGGGGKKKKKKKKGGGGK...',
    '...KGGGKBBBBBBBBKGGGK...',
    '..KGGGGKBKLLKBBBKGGGGK..',
    '..KGGGGKBKLLKBBBKGGGGK..',
    '...KGGGKBBBBBBBBKGGGK...',
    '...KGGGKKKKKKKKKKGGGK...',
    '....KKGGGKKBBKKGGGKK....',
    '......KKKKBBBBKKKK......',
    '.........KBBBBK..L......',
    '.........KBBBBK..L......',
    '.........KBBBBK..L......',
    '.........KBBBBK..L......',
    '........KBBBBBBK.L......',
    '.......KBBBBBBBBK.......',
    '......KBBKBBBBKBBK......',
    '.....gggggggggggggg.....',
    '........................',
    '........................',
    '........................',
    '........................',
  ],

  // 11. 护城城堡
  castle: [
    '...........K............',
    '..........KFFK..........',
    '..........K.............',
    '...K......KK......K.....',
    '..KAK....KAAK....KAK....',
    '.KAAAK..KAAAAK..KAAAK...',
    '.KKKKK..KKKKKK..KKKKK...',
    '.KGGGK..KGGGGK..KGGGK...',
    '.KGLGK..KGLLGK..KGLGK...',
    '.KGGGK..KGGGGK..KGGGK...',
    '.KKKKKKKKKKKKKKKKKKKK...',
    '.KGGGGGGGGGGGGGGGGGGK...',
    '.KGGGKKKKGGGGKKKKGGGK...',
    '.KGGGGGGGGKKGGGGGGGGK...',
    '.KGGGGGGGKDDKGGGGGGGK...',
    '.KGGGGGGKDDDDKGGGGGGK...',
    '.KGGGGGGKDDDDKGGGGGGK...',
    '.KGGGGGGKDDDDKGGGGGGK...',
    '.KGGGGGGKDDDDKGGGGGGK...',
    '.KKKKKKKKKKKKKKKKKKKK...',
    '.gggggggggggggggggggg...',
    '........................',
    '........................',
    '........................',
  ],

  // 12. 发射高塔
  rocket: [
    '...........KK...........',
    '..........KRRK..........',
    '.........KRRRRK.........',
    '.........KWWWWK.........',
    '....KKK..KWWWWK.........',
    '....KGGKKKWWWWK.........',
    '....KGG..KWAAWK.........',
    '....KGG..KWAWWK.........',
    '....KGG..KWWWWK.........',
    '....KGGKKKWWWWK.........',
    '....KGG..KWWWWK.........',
    '....KGG.KRRRRRRK........',
    '....KGG.KRWWWWWRK.......',
    '....KGG.KRKWWKWRK.......',
    '....KGG.KK.KK.KK........',
    '....KGG....OO...........',
    '....KGG...OYYO..........',
    '...KGGGG..OYWO..........',
    '...KGGGG.sOYYOs.........',
    '..KKKKKKKKKKKKKKKK......',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
};

function buildLandmarkPalette(
  kind: PixelLandmarkKind,
  status: NodeStatus,
  accentColor?: string,
): Record<string, string> {
  const isDone = status === 'completed';
  const isActive = status === 'in_progress';
  const isSkipped = status === 'skipped';

  const outline = isSkipped ? '#64748b' : '#2c1e16';
  const gold = isDone ? '#facc15' : isActive ? '#38bdf8' : isSkipped ? '#cbd5e1' : '#fbbf24';
  const accent = isSkipped
    ? '#94a3b8'
    : isDone
      ? '#f59e0b'
      : isActive
        ? '#0ea5e9'
        : accentColor || '#3b82f6';
  const flameOrange = isSkipped ? '#94a3b8' : isDone ? '#f59e0b' : '#f97316';
  const flameYellow = isSkipped ? '#cbd5e1' : isDone ? '#fef08a' : '#fde047';
  const sparkle = isDone ? '#fde047' : isActive ? '#38bdf8' : '#e0f2fe';
  const grassDark = isSkipped ? '#94a3b8' : '#3a7d44';
  const grassLight = isSkipped ? '#cbd5e1' : '#58a95c';

  const base: Record<string, string> = {
    K: outline,
    W: '#ffffff',
    D: isSkipped ? '#475569' : '#4a3525',
    O: flameOrange,
    Y: flameYellow,
    L: gold,
    s: sparkle,
    g: grassDark,
    G: grassLight,
    b: isSkipped ? '#64748b' : '#6d4c3d',
    B: isSkipped ? '#94a3b8' : '#9c6b4b',
    R: isSkipped ? '#94a3b8' : isDone ? '#e11d48' : '#dc2626',
    F: isDone ? '#facc15' : isActive ? '#38bdf8' : '#ef4444',
    A: accent,
  };

  if (kind === 'forge' || kind === 'watchtower' || kind === 'castle' || kind === 'bridge_gate') {
    base.G = isSkipped ? '#cbd5e1' : '#94a3b8';
    base.g = isSkipped ? '#94a3b8' : '#64748b';
  }
  if (kind === 'workbench' || kind === 'rocket') {
    base.G = isSkipped ? '#94a3b8' : '#94a3b8';
    base.g = '#475569';
  }
  if (kind === 'treehouse') {
    base.G = isSkipped ? '#94a3b8' : '#2e8b57';
    base.g = isSkipped ? '#64748b' : '#1f623d';
  }
  if (kind === 'crystal') {
    base.A = isDone ? '#38bdf8' : isActive ? '#06b6d4' : accentColor || '#6366f1';
  }

  return base;
}

export interface PixelLandmarkSpriteProps {
  kind: PixelLandmarkKind;
  status: NodeStatus;
  accentColor?: string;
  size?: number;
  isRecommended?: boolean;
  isSelected?: boolean;
}

/**
 * 16-bit 关卡地标像素精灵：支持 12 种冒险地标与节点 4 态视觉变化。
 */
export const PixelLandmarkSprite = memo(function PixelLandmarkSprite({
  kind,
  status,
  accentColor,
  size = 46,
}: PixelLandmarkSpriteProps) {
  const rows = LANDMARK_GRIDS[kind] ?? LANDMARK_GRIDS.campfire;
  const palette = useMemo(
    () => buildLandmarkPalette(kind, status, accentColor),
    [kind, status, accentColor],
  );

  return (
    <PixelGridSvg
      rows={rows}
      palette={palette}
      width={size}
      height={size}
      viewWidth={24}
      viewHeight={24}
      className="block shrink-0"
      decorative
    />
  );
});

// ═══════════════════════════════════════════════════════════════════════════
// 小创客主角、胜利红旗与环境装饰精灵
// ═══════════════════════════════════════════════════════════════════════════

const ADVENTURER_GRID: readonly string[] = [
  '........KKKK........',
  '.......KYYYYK.......',
  '......KYYYYYYK......',
  '......KBBBBBBK......',
  '.....KBBCCCCBBK.....',
  '.....KBCWWWWCBK.....',
  '.....KBBBBBBBBK.....',
  '......KSSSSSSK......',
  '......KSKSSKSK......',
  '.......KSSSSK.......',
  '......KKRRRRKK......',
  '.....KRRBBBBBRK.....',
  '....KRRKBBBBKRRK....',
  '....KR.KBBBBK.RK....',
  '.......KBBBBK.......',
  '......KDDDDDDK......',
  '......KDD..DDK......',
  '......KDD..DDK......',
  '.....KKK....KKK.....',
  '....................',
];

const ADVENTURER_PALETTE: Record<string, string> = {
  K: '#2c1e16',
  Y: '#fbbf24', // 暖金头发
  B: '#2563eb', // 蓝色护目镜带与背包肩带
  C: '#38bdf8', // 护目镜镜片
  W: '#e0f2fe', // 镜片反光
  S: '#fcd3a1', // 肤色
  R: '#ef4444', // 红色冒险斗篷
  D: '#334155', // 深蓝冒险长靴
};

const EXCLAMATION_GRID: readonly string[] = [
  '.KKKKKKK.',
  'KYYYYYYYK',
  'KYWWWWWYY',
  'KYWWKWWYK',
  'KYWWKWWYK',
  'KYWWKWWYK',
  'KYWWWWWYY',
  'KYWWKWWYK',
  'KYWWWWWYY',
  '.KKKKKKK.',
  '...KKK...',
  '....K....',
];

const EXCLAMATION_PALETTE: Record<string, string> = {
  K: '#2c1e16',
  Y: '#facc15',
  W: '#fffbeb',
};

export interface PixelAdventurerAvatarProps {
  size?: number;
  showBubble?: boolean;
  className?: string;
}

/**
 * 16-bit 像素小创客主角：戴蓝色护目镜与红斗篷，头顶跳动金色 `!` 任务气泡。
 */
export const PixelAdventurerAvatar = memo(function PixelAdventurerAvatar({
  size = 38,
  showBubble = true,
  className = '',
}: PixelAdventurerAvatarProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative flex flex-col items-center ${className}`}
    >
      {showBubble && (
        <div className="learn-pixel-bob mb-0.5">
          <PixelGridSvg
            rows={EXCLAMATION_GRID}
            palette={EXCLAMATION_PALETTE}
            width={18}
            height={22}
            viewWidth={9}
            viewHeight={12}
            decorative
          />
        </div>
      )}
      <div className="learn-pixel-bob-subtle relative">
        <PixelGridSvg
          rows={ADVENTURER_GRID}
          palette={ADVENTURER_PALETTE}
          width={size}
          height={size}
          viewWidth={20}
          viewHeight={20}
          decorative
        />
        <span className="mx-auto -mt-1 block h-1.5 w-5 rounded-full bg-slate-900/20" />
      </div>
    </div>
  );
});

const VICTORY_FLAG_GRID: readonly string[] = [
  '...K............',
  '..KYK...........',
  '..KYYK..........',
  '...KKRRRRRRK....',
  '...KRRRRRRRRRK..',
  '...KRRRRWRRRRK..',
  '...KRRRRRRRRK...',
  '...KRRRRRRK.....',
  '...KK...........',
  '...KK...........',
  '...KK...........',
  '...KK...........',
  '...KK...........',
  '...KK...........',
  '..KGGK..........',
  '.KGGGGK.........',
];

const VICTORY_FLAG_PALETTE: Record<string, string> = {
  K: '#2c1e16',
  Y: '#facc15',
  R: '#ef4444',
  W: '#fde047',
  G: '#94a3b8',
};

export interface PixelVictoryFlagProps {
  size?: number;
  className?: string;
}

/**
 * 已通关关卡插上的飘扬红旗 + 金色像素星。
 */
export const PixelVictoryFlag = memo(function PixelVictoryFlag({
  size = 24,
  className = '',
}: PixelVictoryFlagProps) {
  return (
    <span aria-hidden="true" className={`learn-pixel-flag-wave inline-block ${className}`}>
      <PixelGridSvg
        rows={VICTORY_FLAG_GRID}
        palette={VICTORY_FLAG_PALETTE}
        width={size}
        height={size}
        viewWidth={16}
        viewHeight={16}
        decorative
      />
    </span>
  );
});

// ── 像素环境装饰精灵 ──────────────────────────────────────────────────────

const TREE_GRIDS: Record<'pine' | 'palm' | 'oak' | 'sakura', readonly string[]> = {
  pine: [
    '.......KK.......',
    '......KGGK......',
    '.....KGGGGK.....',
    '....KGGLLGGK....',
    '.....KKGGKK.....',
    '....KGGGGGGK....',
    '...KGGGGGGGGK...',
    '..KGGGLLGGGGGK..',
    '....KKGGGGKK....',
    '...KGGGGGGGGK...',
    '..KGGGGGGGGGGK..',
    '.KGGGGGGGGGGGGK.',
    '.KKKKKKKKKKKKKK.',
    '......KBBK......',
    '......KBBK......',
    '......KBBK......',
    '.....KKKKKK.....',
  ],
  palm: [
    '....KK....KK....',
    '..KKGGK..KGGKK..',
    '.KGGGGKKKKGGGGK.',
    'KGG..KGGGGK..GGK',
    'K...KGG..GGK...K',
    '...KGG.KK.GGK...',
    '..KGG.KBBK.GGK..',
    '......KBBK......',
    '.....KBBBBK.....',
    '.....KBBBBK.....',
    '......KBBK......',
    '......KBBK......',
    '.....KBBBBK.....',
    '.....KBBBBK.....',
    '....KBBBBBBK....',
    '....KKKKKKKK....',
    '................',
  ],
  oak: [
    '....KKKKKKKK....',
    '..KKGGGGGGGGKK..',
    '.KGGGGLLGGGGGGK.',
    'KGGGGGGGGGGGGGGK',
    'KGGGLLGGGGLLGGGK',
    'KGGGGGGGGGGGGGGK',
    '.KGGGGGGGGGGGGK.',
    '..KKKKKBBKKKKK..',
    '......KBBK......',
    '......KBBK......',
    '......KBBK......',
    '.....KBBBBK.....',
    '....KKKKKKKK....',
    '................',
    '................',
    '................',
    '................',
  ],
  sakura: [
    '....KKKKKKKK....',
    '..KKGGGGGGGGKK..',
    '.KGGGGLLGGGGGGK.',
    'KGGGGGGGGGGGGGGK',
    'KGGLLGGGGGGLLGGK',
    'KGGGGGGGGGGGGGGK',
    '.KGGGGGGGGGGGGK.',
    '..KKKKKBBKKKKK..',
    '......KBBK......',
    '......KBBK......',
    '.....KBBBBK.....',
    '....KKKKKKKK....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
};

export interface PixelTreeSpriteProps {
  variant?: 'pine' | 'palm' | 'oak' | 'sakura';
  size?: number;
  className?: string;
}

export const PixelTreeSprite = memo(function PixelTreeSprite({
  variant = 'oak',
  size = 34,
  className = '',
}: PixelTreeSpriteProps) {
  const palette = useMemo((): Record<string, string> => {
    if (variant === 'sakura') {
      return { K: '#3b2436', G: '#f472b6', L: '#fbcfe8', B: '#6d4c3d' };
    }
    if (variant === 'palm') {
      return { K: '#2c1e16', G: '#4ade80', L: '#86efac', B: '#8b5a2b' };
    }
    if (variant === 'pine') {
      return { K: '#1d3528', G: '#2f855a', L: '#68d391', B: '#6d4c3d' };
    }
    return { K: '#243b24', G: '#43a047', L: '#81c784', B: '#6d4c3d' };
  }, [variant]);

  return (
    <PixelGridSvg
      rows={TREE_GRIDS[variant]}
      palette={palette}
      width={size}
      height={Math.round((size * 17) / 16)}
      viewWidth={16}
      viewHeight={17}
      className={className}
      decorative
    />
  );
});

const CLOUD_GRIDS: Record<'small' | 'wide', readonly string[]> = {
  small: [
    '......KKKKKK............',
    '....KKWWWWWWKK..........',
    '...KWWWWWWWWWWKKK.......',
    '..KWWWWWWWWWWWWWWKK.....',
    '.KWWWWWWWWWWWWWWWWWK....',
    '.KWWSSSSSSSSSSSSSSWK....',
    '..KKKKKKKKKKKKKKKKK.....',
  ],
  wide: [
    '........KKKKKK..............',
    '......KKWWWWWWKK............',
    '....KKWWWWWWWWWWKKK.........',
    '...KWWWWWWWWWWWWWWWKK.......',
    '..KWWWWWWWWWWWWWWWWWWKK.....',
    '.KWWWWWWWWWWWWWWWWWWWWWK....',
    '.KWWSSSSSSSSSSSSSSSSSSWK....',
    '..KKKKKKKKKKKKKKKKKKKKK.....',
  ],
};

const CLOUD_PALETTE: Record<string, string> = {
  K: '#8ecae6',
  W: '#ffffff',
  S: '#e0f4ff',
};

export interface PixelCloudSpriteProps {
  variant?: 'small' | 'wide';
  width?: number;
  className?: string;
}

export const PixelCloudSprite = memo(function PixelCloudSprite({
  variant = 'small',
  width = 72,
  className = '',
}: PixelCloudSpriteProps) {
  const rows = CLOUD_GRIDS[variant];
  const vw = variant === 'wide' ? 28 : 24;
  const vh = rows.length;
  return (
    <PixelGridSvg
      rows={rows}
      palette={CLOUD_PALETTE}
      width={width}
      height={Math.round((width * vh) / vw)}
      viewWidth={vw}
      viewHeight={vh}
      className={className}
      decorative
    />
  );
});

const SAILBOAT_GRID: readonly string[] = [
  '..........K.............',
  '.........KWK............',
  '........KWWWK...........',
  '.......KWRRRWK..........',
  '......KWWWWWWWK.........',
  '.....KWRRRRRRRWK........',
  '....KWWWWWWWWWWWK.......',
  '..........K.............',
  '..KKKKKKKKKKKKKKKKKK....',
  '.KBBBBBBBBBBBBBBBBBBK...',
  '..KDDDDDDDDDDDDDDDDK....',
  '.sKKKKKKKKKKKKKKKKKKs...',
  'ss.ssssss.ssssss.ssss...',
];

const SAILBOAT_PALETTE: Record<string, string> = {
  K: '#2c1e16',
  W: '#ffffff',
  R: '#ef4444',
  B: '#b45309',
  D: '#78350f',
  s: '#e0f7ff',
};

export interface PixelSailboatSpriteProps {
  size?: number;
  className?: string;
}

export const PixelSailboatSprite = memo(function PixelSailboatSprite({
  size = 44,
  className = '',
}: PixelSailboatSpriteProps) {
  return (
    <PixelGridSvg
      rows={SAILBOAT_GRID}
      palette={SAILBOAT_PALETTE}
      width={size}
      height={Math.round((size * 13) / 24)}
      viewWidth={24}
      viewHeight={13}
      className={className}
      decorative
    />
  );
});

const MOUNTAIN_GRIDS: Record<'rock' | 'snow' | 'gear_mine', readonly string[]> = {
  rock: [
    '.........KKKK...........',
    '........KLLLLK..........',
    '.......KLLGGGGK.........',
    '......KLLGGGGGGK........',
    '.....KLLGGGGGGGGK.......',
    '....KLLGGGGGGGGGGK......',
    '...KLLGGGGGGGGGGGGK.....',
    '..KLLGGGGGGGGGGGGGGK....',
    '.KLLGGGGGGGGGGGGGGGGK...',
    '.KKKKKKKKKKKKKKKKKKKK...',
  ],
  snow: [
    '.........KKKK...........',
    '........KWWWWK..........',
    '.......KWWWWWWK.........',
    '......KWWWSWWWWK........',
    '.....KLLGGGGGGGGK.......',
    '....KLLGGGGGGGGGGK......',
    '...KLLGGGGGGGGGGGGK.....',
    '..KLLGGGGGGGGGGGGGGK....',
    '.KLLGGGGGGGGGGGGGGGGK...',
    '.KKKKKKKKKKKKKKKKKKKK...',
  ],
  gear_mine: [
    '.......KK....KK.........',
    '......KYYK..KYYK........',
    '....KKYYYYKKYYYYKK......',
    '...KYYKKKKKKKKKKYYK.....',
    '..KYYKGGGGGGGGGGKYYK....',
    '..KYYKGGKKKKKKGGKYYK....',
    '...KYYKGGKDDKGGKYYK.....',
    '....KKGGGGKKGGGGKK......',
    '..KLLGGGGGGGGGGGGLLK....',
    '..KKKKKKKKKKKKKKKKKK....',
  ],
};

export interface PixelMountainSpriteProps {
  variant?: 'rock' | 'snow' | 'gear_mine';
  width?: number;
  className?: string;
}

export const PixelMountainSprite = memo(function PixelMountainSprite({
  variant = 'rock',
  width = 52,
  className = '',
}: PixelMountainSpriteProps) {
  const palette = useMemo<Record<string, string>>(
    () => ({
      K: '#334155',
      G: '#64748b',
      L: '#94a3b8',
      W: '#ffffff',
      S: '#bae6fd',
      Y: '#f59e0b',
      D: '#1e293b',
    }),
    [],
  );

  return (
    <PixelGridSvg
      rows={MOUNTAIN_GRIDS[variant]}
      palette={palette}
      width={width}
      height={Math.round((width * 10) / 24)}
      viewWidth={24}
      viewHeight={10}
      className={className}
      decorative
    />
  );
});

const SIGNPOST_GRID: readonly string[] = [
  '......KKKK......',
  '..KKKKKKKKKKKK..',
  '.KBBBBBBBBBBBBK.',
  '.KBWWWWWWWWWWBK.',
  '.KBBBBBBBBBBBBK.',
  '..KKKKKKKKKKKK..',
  '......KDDK......',
  '......KDDK......',
  '......KDDK......',
  '.....KDDDDK.....',
  '....KKKKKKKK....',
];

export interface PixelSignpostSpriteProps {
  variant?: 'wood' | 'stone' | 'gold';
  size?: number;
  className?: string;
}

export const PixelSignpostSprite = memo(function PixelSignpostSprite({
  variant = 'wood',
  size = 26,
  className = '',
}: PixelSignpostSpriteProps) {
  const palette = useMemo((): Record<string, string> => {
    if (variant === 'stone') {
      return { K: '#334155', B: '#94a3b8', D: '#64748b', W: '#e2e8f0' };
    }
    if (variant === 'gold') {
      return { K: '#451a03', B: '#fbbf24', D: '#b45309', W: '#fffbeb' };
    }
    return { K: '#2c1e16', B: '#c2854d', D: '#7c4d25', W: '#fef3c7' };
  }, [variant]);

  return (
    <PixelGridSvg
      rows={SIGNPOST_GRID}
      palette={palette}
      width={size}
      height={Math.round((size * 11) / 16)}
      viewWidth={16}
      viewHeight={11}
      className={className}
      decorative
    />
  );
});

/**
 * 像素状态徽章与小图例图标（确保 HUD / 图例与世界地图视觉语言 100% 统一）。
 */
const MINI_LEGEND_GRIDS: Record<'flame' | 'stone' | 'bridge', readonly string[]> = {
  flame: [
    '.....K.....',
    '....KBK....',
    '...KBWBK...',
    '..KBBWBKK..',
    '..KBBWWBK..',
    '...KBBBK...',
    '....KKK....',
  ],
  stone: [
    '...KKKKK...',
    '..KGGGGGK..',
    '.KGGLLLGGK.',
    '.KGGGGGGGK.',
    '.KGGGGGGGK.',
    '.KDDDDDDDK.',
    '.KKKKKKKKK.',
  ],
  bridge: [
    '...........',
    '.KKKKKKKKK.',
    'KBBBBBBBBBK',
    '.K.K...K.K.',
    '.K.K...K.K.',
    '.KKK...KKK.',
    '...........',
  ],
};

export interface PixelMiniIconProps {
  kind: 'flame' | 'stone' | 'bridge';
  size?: number;
  className?: string;
}

export const PixelMiniIcon = memo(function PixelMiniIcon({
  kind,
  size = 18,
  className = '',
}: PixelMiniIconProps) {
  const palette = useMemo((): Record<string, string> => {
    if (kind === 'flame') {
      return { K: '#1e3a8a', B: '#0ea5e9', W: '#e0f2fe' };
    }
    if (kind === 'stone') {
      return { K: '#334155', G: '#cbd5e1', L: '#f8fafc', D: '#64748b' };
    }
    return { K: '#2c1e16', B: '#d97706' };
  }, [kind]);

  return (
    <PixelGridSvg
      rows={MINI_LEGEND_GRIDS[kind]}
      palette={palette}
      width={size}
      height={Math.round((size * 7) / 11)}
      viewWidth={11}
      viewHeight={7}
      className={className}
      decorative
    />
  );
});
