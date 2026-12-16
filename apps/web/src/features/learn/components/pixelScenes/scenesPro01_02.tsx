/* eslint-disable react-refresh/only-export-components */
import { useId, type ReactElement, type ReactNode } from 'react';

export interface PixelSceneRenderProps {
  frameIndex?: number;
  animate?: boolean;
}

export type PixelSceneComponent = (props: PixelSceneRenderProps) => ReactElement;

/* ========================================================================== *
 * 16-bit 像素积木原语库（纯矢量矩形栅格 + SVG 原生动态）
 * ========================================================================== */

interface PxSvgProps {
  width: number;
  height: number;
  children: ReactNode;
}

function PxSvg({ width, height, children }: PxSvgProps) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      width="100%"
      height="100%"
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      {children}
    </svg>
  );
}

interface PxWorkshopBgProps {
  w: number;
  h: number;
  wall: string;
  tile: string;
  desk?: string;
  deskTop?: string;
  deskY?: number;
}

function PxWorkshopBg({ w, h, wall, tile, desk, deskTop, deskY }: PxWorkshopBgProps) {
  const step = 16;
  const dots: Array<{ x: number; y: number }> = [];
  for (let x = 4; x < w; x += step) {
    for (let y = 4; y < (deskY ?? h); y += step) {
      dots.push({ x, y });
    }
  }
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill={wall} />
      {dots.map((d) => (
        <rect key={`${d.x}-${d.y}`} x={d.x} y={d.y} width={2} height={2} fill={tile} opacity={0.65} />
      ))}
      {/* 右上像素窗框微光 */}
      <rect x={w - 38} y={6} width={28} height={18} fill="#FFFFFF" opacity={0.35} />
      <rect x={w - 25} y={6} width={2} height={18} fill={tile} opacity={0.5} />
      <rect x={w - 38} y={14} width={28} height={2} fill={tile} opacity={0.5} />
      {deskY !== undefined && desk && deskTop && (
        <g>
          <rect x={0} y={deskY - 2} width={w} height={4} fill={deskTop} />
          <rect x={0} y={deskY + 2} width={w} height={h - deskY - 2} fill={desk} />
          <rect x={0} y={deskY - 4} width={w} height={2} fill="#334155" opacity={0.18} />
        </g>
      )}
    </g>
  );
}

interface PxPanelProps {
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  border?: string;
  header?: string;
  shadow?: string;
}

function PxPanel({
  x,
  y,
  w,
  h,
  fill = '#FFFFFF',
  border = '#1E293B',
  header,
  shadow = '#CBD5E1',
}: PxPanelProps) {
  return (
    <g>
      <rect x={x + 2} y={y + 2} width={w} height={h} fill={shadow} opacity={0.6} />
      <rect x={x} y={y} width={w} height={h} fill={border} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill={fill} />
      {header && (
        <g>
          <rect x={x + 2} y={y + 2} width={w - 4} height={8} fill={header} />
          <rect x={x + 4} y={y + 4} width={4} height={4} fill="#FFFFFF" opacity={0.85} />
          <rect x={x + 10} y={y + 4} width={4} height={4} fill="#FFFFFF" opacity={0.55} />
        </g>
      )}
    </g>
  );
}

interface PxBadgeProps {
  x: number;
  y: number;
  text: string;
  bg?: string;
  fg?: string;
  border?: string;
  w?: number;
}

function PxBadge({
  x,
  y,
  text,
  bg = '#0F172A',
  fg = '#FFFFFF',
  border = '#0F172A',
  w,
}: PxBadgeProps) {
  const width = w ?? Math.max(22, text.length * 6 + 8);
  return (
    <g>
      <rect x={x - width / 2} y={y - 7} width={width} height={14} fill={border} />
      <rect x={x - width / 2 + 1} y={y - 6} width={width - 2} height={12} fill={bg} />
      <text
        x={x}
        y={y + 3}
        fill={fg}
        fontSize={8}
        fontWeight="bold"
        fontFamily="'Courier New', ui-monospace, monospace"
        textAnchor="middle"
      >
        {text}
      </text>
    </g>
  );
}

interface PxPersonProps {
  x: number;
  y: number;
  shirt?: string;
  hair?: string;
  mood?: 'happy' | 'worried' | 'thinking' | 'silent' | 'neutral';
  scale?: number;
  flip?: boolean;
  animate?: boolean;
  bobDelay?: string;
}

function PxPerson({
  x,
  y,
  shirt = '#3B82F6',
  hair = '#334155',
  mood = 'neutral',
  scale = 1,
  flip = false,
  animate = true,
  bobDelay = '0s',
}: PxPersonProps) {
  const sx = flip ? -scale : scale;
  return (
    <g transform={`translate(${x} ${y}) scale(${sx} ${scale})`}>
      <g>
        {animate && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -1.5; 0 0"
            dur="2.2s"
            begin={bobDelay}
            repeatCount="indefinite"
          />
        )}
        {/* 轮廓与头发 */}
        <rect x={-9} y={-22} width={18} height={16} fill="#1E293B" />
        <rect x={-7} y={-20} width={14} height={6} fill={hair} />
        <rect x={-7} y={-18} width={4} height={2} fill="#FFFFFF" opacity={0.25} />
        {/* 脸部 */}
        <rect x={-7} y={-14} width={14} height={8} fill="#FDE6C4" />
        {/* 眼睛 */}
        {mood === 'happy' ? (
          <>
            <rect x={-5} y={-12} width={4} height={2} fill="#1E293B" />
            <rect x={1} y={-12} width={4} height={2} fill="#1E293B" />
          </>
        ) : (
          <>
            <rect x={-4} y={-12} width={2} height={3} fill="#1E293B" />
            <rect x={2} y={-12} width={2} height={3} fill="#1E293B" />
          </>
        )}
        {/* 表情嘴巴 */}
        {mood === 'worried' && (
          <>
            <rect x={-5} y={-14} width={3} height={1} fill="#991B1B" />
            <rect x={2} y={-14} width={3} height={1} fill="#991B1B" />
            <rect x={-3} y={-8} width={6} height={2} fill="#EF4444" />
          </>
        )}
        {mood === 'happy' && <rect x={-3} y={-8} width={6} height={2} fill="#10B981" />}
        {mood === 'thinking' && <rect x={-2} y={-8} width={4} height={2} fill="#64748B" />}
        {mood === 'silent' && (
          <g>
            <rect x={-5} y={-9} width={10} height={3} fill="#F59E0B" />
            <rect x={-3} y={-8} width={2} height={1} fill="#1E293B" />
            <rect x={1} y={-8} width={2} height={1} fill="#1E293B" />
          </g>
        )}
        {mood === 'neutral' && <rect x={-2} y={-8} width={4} height={1.5} fill="#94A3B8" />}
        {/* 身体躯干 */}
        <rect x={-10} y={-6} width={20} height={14} fill="#1E293B" />
        <rect x={-8} y={-4} width={16} height={10} fill={shirt} />
        <rect x={-6} y={-2} width={4} height={6} fill="#FFFFFF" opacity={0.22} />
      </g>
    </g>
  );
}

/* 16-bit 纯方块图标库（中心点 0,0，半径约 8~10） */
function PxCheck({ x, y, color = '#10B981', size = 2 }: { x: number; y: number; color?: string; size?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-3 * size} y={0} width={size} height={size} fill={color} />
      <rect x={-2 * size} y={size} width={size} height={size} fill={color} />
      <rect x={-size} y={2 * size} width={size} height={size} fill={color} />
      <rect x={0} y={size} width={size} height={size} fill={color} />
      <rect x={size} y={0} width={size} height={size} fill={color} />
      <rect x={2 * size} y={-size} width={size} height={size} fill={color} />
      <rect x={3 * size} y={-2 * size} width={size} height={size} fill={color} />
    </g>
  );
}

function PxCross({ x, y, color = '#EF4444', size = 2 }: { x: number; y: number; color?: string; size?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-2, -1, 0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={i * size} y={i * size} width={size} height={size} fill={color} />
          <rect x={i * size} y={-i * size} width={size} height={size} fill={color} />
        </g>
      ))}
    </g>
  );
}

function PxBulb({ x, y, color = '#FACC15', animate = true }: { x: number; y: number; color?: string; animate?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-6} y={-8} width={12} height={10} fill="#1E293B" />
      <rect x={-4} y={-6} width={8} height={6} fill={color} />
      <rect x={-2} y={-5} width={2} height={3} fill="#FFFFFF" opacity={0.85} />
      <rect x={-4} y={2} width={8} height={4} fill="#94A3B8" />
      <rect x={-2} y={6} width={4} height={2} fill="#475569" />
      {animate && (
        <g>
          <rect x={-10} y={-4} width={2} height={2} fill={color}>
            <animate attributeName="opacity" values="0.2;1;0.2" dur="1.4s" repeatCount="indefinite" />
          </rect>
          <rect x={8} y={-4} width={2} height={2} fill={color}>
            <animate attributeName="opacity" values="0.2;1;0.2" dur="1.4s" begin="0.4s" repeatCount="indefinite" />
          </rect>
          <rect x={-1} y={-12} width={2} height={2} fill={color}>
            <animate attributeName="opacity" values="0.2;1;0.2" dur="1.4s" begin="0.8s" repeatCount="indefinite" />
          </rect>
        </g>
      )}
    </g>
  );
}

function PxBolt({ x, y, color = '#FACC15', scale = 1 }: { x: number; y: number; color?: string; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-1} y={-10} width={6} height={4} fill="#1E293B" />
      <rect x={-4} y={-6} width={7} height={4} fill="#1E293B" />
      <rect x={-6} y={-2} width={12} height={4} fill="#1E293B" />
      <rect x={-2} y={2} width={7} height={4} fill="#1E293B" />
      <rect x={-4} y={6} width={5} height={4} fill="#1E293B" />
      <rect x={0} y={-8} width={4} height={4} fill={color} />
      <rect x={-3} y={-4} width={5} height={4} fill={color} />
      <rect x={-4} y={-1} width={8} height={2} fill={color} />
      <rect x={-1} y={1} width={5} height={4} fill={color} />
      <rect x={-3} y={5} width={3} height={3} fill={color} />
    </g>
  );
}

function PxGeminiStar({
  x,
  y,
  scale = 1,
  animate = true,
}: {
  x: number;
  y: number;
  scale?: number;
  animate?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g>
        {animate && (
          <animateTransform
            attributeName="transform"
            type="scale"
            values="1;1.12;1"
            dur="2s"
            repeatCount="indefinite"
          />
        )}
        <rect x={-2} y={-12} width={4} height={24} fill="#2563EB" />
        <rect x={-12} y={-2} width={24} height={4} fill="#2563EB" />
        <rect x={-6} y={-6} width={12} height={12} fill="#38BDF8" />
        <rect x={-4} y={-4} width={8} height={8} fill="#FFFFFF" />
        <rect x={-2} y={-10} width={4} height={4} fill="#93C5FD" />
        <rect x={-2} y={6} width={4} height={4} fill="#93C5FD" />
        <rect x={-10} y={-2} width={4} height={4} fill="#93C5FD" />
        <rect x={6} y={-2} width={4} height={4} fill="#93C5FD" />
      </g>
    </g>
  );
}

function PxMagnifier({ x, y, glass = '#BAE6FD', rim = '#1E293B' }: { x: number; y: number; glass?: string; rim?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-8} y={-8} width={12} height={12} fill={rim} />
      <rect x={-6} y={-6} width={8} height={8} fill={glass} />
      <rect x={-5} y={-5} width={3} height={2} fill="#FFFFFF" />
      <rect x={2} y={2} width={4} height={4} fill={rim} />
      <rect x={5} y={5} width={4} height={4} fill="#92400E" />
      <rect x={7} y={7} width={3} height={3} fill="#D97706" />
    </g>
  );
}

function PxArrowRight({ x, y, color = '#0284C7', w = 14 }: { x: number; y: number; color?: string; w?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-2} width={w - 4} height={4} fill={color} />
      <rect x={w / 2 - 6} y={-5} width={3} height={10} fill={color} />
      <rect x={w / 2 - 3} y={-3} width={3} height={6} fill={color} />
      <rect x={w / 2} y={-1} width={2} height={2} fill={color} />
    </g>
  );
}

function PxCursor({ x, y, color = '#FFFFFF' }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={2} height={10} fill="#0F172A" />
      <rect x={2} y={2} width={2} height={8} fill="#0F172A" />
      <rect x={4} y={4} width={2} height={6} fill="#0F172A" />
      <rect x={6} y={6} width={2} height={4} fill="#0F172A" />
      <rect x={1} y={2} width={2} height={6} fill={color} />
      <rect x={3} y={4} width={2} height={4} fill={color} />
      <rect x={5} y={6} width={2} height={2} fill={color} />
    </g>
  );
}

function PxCompareSplit({
  h = 200,
  animate = true,
}: {
  h?: number;
  animate?: boolean;
}) {
  return (
    <g>
      {/* 左侧暖红踩坑背景 0..98 */}
      <rect x={0} y={0} width={98} height={h} fill="#FFF1F2" />
      <rect x={0} y={0} width={98} height={16} fill="#FFE4E6" />
      {/* 右侧翠绿稳妥背景 102..200 */}
      <rect x={102} y={0} width={98} height={h} fill="#ECFDF5" />
      <rect x={102} y={0} width={98} height={16} fill="#D1FAE5" />
      {/* 纹理点阵 */}
      {[28, 60, 92, 124, 156, 184].map((py) => (
        <g key={py}>
          <rect x={12} y={py} width={2} height={2} fill="#FECDD3" />
          <rect x={52} y={py} width={2} height={2} fill="#FECDD3" />
          <rect x={82} y={py} width={2} height={2} fill="#FECDD3" />
          <rect x={114} y={py} width={2} height={2} fill="#A7F3D0" />
          <rect x={148} y={py} width={2} height={2} fill="#A7F3D0" />
          <rect x={182} y={py} width={2} height={2} fill="#A7F3D0" />
        </g>
      ))}
      {/* 顶部小标签 ✕ vs ✓ */}
      <PxCross x={16} y={8} color="#E11D48" size={1.5} />
      <PxCheck x={184} y={8} color="#059669" size={1.5} />
      {/* 中央像素分割带 98..102 */}
      <rect x={98} y={0} width={4} height={h} fill="#1E293B" />
      <rect x={99} y={8} width={2} height={h - 16} fill="#94A3B8" strokeDasharray="4 4" />
      <PxBadge x={100} y={100} text="VS" bg="#1E293B" fg="#FACC15" w={22} />
      {animate && (
        <rect x={99} y={16} width={2} height={10} fill="#FACC15">
          <animate attributeName="y" values="16;174;16" dur="3.4s" repeatCount="indefinite" />
        </rect>
      )}
    </g>
  );
}

/* ========================================================================== *
 * Node 1: pro-01-design-empathy (9 幅)
 * ========================================================================== */

/** 1. 主沙盘 /learn/illustrations/pro-01-design-empathy.webp (320x178) */
function Pro01MainScene({ frameIndex, animate = true }: PixelSceneRenderProps) {
  const uid = useId();
  const isAnim = animate !== false;
  const activeQuad = frameIndex === undefined ? 4 : frameIndex;
  const isAll = activeQuad >= 4;
  const quadActive = (idx: number) => isAll || activeQuad === idx;

  const quads = [
    { idx: 0, x: 8, y: 8, w: 146, h: 76, tone: '#EF4444', bg: '#FFF1F2' },
    { idx: 1, x: 166, y: 8, w: 146, h: 76, tone: '#0284C7', bg: '#F0F9FF' },
    { idx: 2, x: 8, y: 94, w: 146, h: 76, tone: '#D97706', bg: '#FFFBEB' },
    { idx: 3, x: 166, y: 94, w: 146, h: 76, tone: '#10B981', bg: '#ECFDF5' },
  ];

  return (
    <PxSvg width={320} height={178}>
      <PxWorkshopBg w={320} h={178} wall="#FFF9F0" tile="#E8DFCE" />
      {/* 轨道连线骨架 (中心穿过 160, 89) */}
      <rect x={80} y={48} width={160} height={4} fill="#CBD5E1" />
      <rect x={238} y={50} width={4} height={80} fill="#CBD5E1" />
      <rect x={80} y={128} width={160} height={4} fill="#CBD5E1" />
      <rect x={78} y={50} width={4} height={80} fill="#CBD5E1" />

      {/* 象限 1 (中心 80,50)：先停手刹车 */}
      <g opacity={quadActive(0) ? 1 : 0.38}>
        <PxPanel x={quads[0].x} y={quads[0].y} w={quads[0].w} h={quads[0].h} fill={quads[0].bg} border={quadActive(0) ? quads[0].tone : '#64748B'} />
        {/* 创客收手 + 笔记本锁定 */}
        <PxPerson x={42} y={54} shirt="#3B82F6" mood="thinking" animate={isAnim} />
        <PxPanel x={64} y={32} w={42} h={32} fill="#1E293B" header="#334155" shadow="#FCA5A5" />
        <rect x={68} y={44} width={22} height={3} fill="#94A3B8" />
        <rect x={68} y={50} width={16} height={3} fill="#94A3B8" />
        {/* 红八角停手牌 */}
        <rect x={114} y={24} width={26} height={26} fill="#991B1B" />
        <rect x={116} y={26} width={22} height={22} fill="#EF4444" />
        {/* 像素停手掌 */}
        <rect x={122} y={32} width={10} height={10} fill="#FFFFFF" />
        <rect x={122} y={28} width={2} height={4} fill="#FFFFFF" />
        <rect x={126} y={27} width={2} height={5} fill="#FFFFFF" />
        <rect x={130} y={28} width={2} height={4} fill="#FFFFFF" />
        <PxBadge x={126} y={62} text="0 CODE" bg="#991B1B" fg="#FFFFFF" w={44} />
        {!isAll && activeQuad === 0 && isAnim && (
          <rect x={8} y={8} width={146} height={76} fill="none" stroke="#EF4444" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* 象限 2 (中心 240,50)：同理心现场访谈 */}
      <g opacity={quadActive(1) ? 1 : 0.38}>
        <PxPanel x={quads[1].x} y={quads[1].y} w={quads[1].w} h={quads[1].h} fill={quads[1].bg} border={quadActive(1) ? quads[1].tone : '#64748B'} />
        {/* 左调研者 + 放大镜 */}
        <PxPerson x={200} y={58} shirt="#0EA5E9" mood="happy" animate={isAnim} bobDelay="0.3s" />
        <PxMagnifier x={222} y={42} />
        {/* 右真实用户 + 痛点云 */}
        <PxPerson x={278} y={58} shirt="#F59E0B" hair="#451A03" mood="worried" flip animate={isAnim} />
        <PxPanel x={246} y={20} w={36} h={20} fill="#FFFFFF" border="#F59E0B" />
        <rect x={252} y={26} width={24} height={3} fill="#EF4444" />
        <rect x={252} y={31} width={16} height={3} fill="#F59E0B" />
        {/* 声波接收 */}
        <rect x={234} y={44} width={3} height={8} fill="#0284C7">
          {isAnim && <animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" repeatCount="indefinite" />}
        </rect>
        <rect x={240} y={42} width={3} height={12} fill="#38BDF8">
          {isAnim && <animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" begin="0.3s" repeatCount="indefinite" />}
        </rect>
        <PxBadge x={240} y={70} text="3~5 USER" bg="#0369A1" fg="#FFFFFF" w={52} />
        {!isAll && activeQuad === 1 && isAnim && (
          <rect x={166} y={8} width={146} height={76} fill="none" stroke="#0284C7" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* 象限 3 (中心 80,130)：POV 一句话漏斗 */}
      <g opacity={quadActive(2) ? 1 : 0.38}>
        <PxPanel x={quads[2].x} y={quads[2].y} w={quads[2].w} h={quads[2].h} fill={quads[2].bg} border={quadActive(2) ? quads[2].tone : '#64748B'} />
        {/* 顶部 3 碎片入漏斗 */}
        <rect x={44} y={102} width={14} height={8} fill="#3B82F6" />
        <rect x={73} y={100} width={14} height={8} fill="#F59E0B" />
        <rect x={102} y={102} width={14} height={8} fill="#EF4444" />
        {/* 像素大漏斗 */}
        <rect x={50} y={114} width={60} height={8} fill="#0F172A" />
        <rect x={52} y={116} width={56} height={4} fill="#0EA5E9" />
        <rect x={62} y={122} width={36} height={8} fill="#0F172A" />
        <rect x={64} y={122} width={32} height={6} fill="#38BDF8" />
        <rect x={72} y={130} width={16} height={10} fill="#0F172A" />
        <rect x={74} y={130} width={12} height={8} fill="#0284C7" />
        {/* 输出唯一黄金 POV 卡片 */}
        <PxPanel x={44} y={142} w={72} h={20} fill="#FEF3C7" border="#D97706" />
        <PxBadge x={80} y={152} text="POV LOCK" bg="#D97706" fg="#FFFFFF" w={58} />
        {isAnim && (
          <rect x={77} y={134} width={6} height={6} fill="#FACC15">
            <animate attributeName="y" values="114;140;114" dur="1.8s" repeatCount="indefinite" />
          </rect>
        )}
        {!isAll && activeQuad === 2 && isAnim && (
          <rect x={8} y={94} width={146} height={76} fill="none" stroke="#D97706" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* 象限 4 (中心 240,130)：伪需求止损天平与通关 */}
      <g opacity={quadActive(3) ? 1 : 0.38}>
        <PxPanel x={quads[3].x} y={quads[3].y} w={quads[3].w} h={quads[3].h} fill={quads[3].bg} border={quadActive(3) ? quads[3].tone : '#64748B'} />
        {/* 左路：伪需求气泡 + 止损红叉 */}
        <PxPanel x={182} y={106} w={46} h={42} fill="#FFE4E6" border="#EF4444" />
        <PxBadge x={205} y={118} text="FAKE" bg="#E11D48" fg="#FFFFFF" w={32} />
        <PxCross x={205} y={136} color="#E11D48" size={2} />
        {/* 右路：真刚需 + 绿灯通关 */}
        <PxPanel x={246} y={106} w={54} h={42} fill="#D1FAE5" border="#10B981" />
        <PxBadge x={273} y={118} text="PAIN" bg="#059669" fg="#FFFFFF" w={36} />
        <PxCheck x={273} y={136} color="#059669" size={2} />
        <PxArrowRight x={237} y={128} color="#10B981" w={10} />
        <PxBadge x={240} y={158} text="FILTER OK" bg="#065F46" fg="#A7F3D0" w={62} />
        {!isAll && activeQuad === 3 && isAnim && (
          <rect x={166} y={94} width={146} height={76} fill="none" stroke="#10B981" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* 中心枢纽齿轮 */}
      <g transform="translate(160 89)">
        <rect x={-10} y={-10} width={20} height={20} fill="#0F172A" />
        <rect x={-8} y={-8} width={16} height={16} fill={isAll ? '#10B981' : '#F59E0B'} />
        <rect x={-3} y={-3} width={6} height={6} fill="#FFFFFF" />
      </g>

      {/* 第5幕全亮联动能量流 */}
      {isAll && isAnim && (
        <g>
          <path
            id={`${uid}-flow`}
            d="M 80 50 L 240 50 L 240 130 L 80 130 Z"
            fill="none"
            stroke="#10B981"
            strokeWidth={2}
            strokeDasharray="6 6"
            opacity={0.75}
          />
          <rect x={-4} y={-4} width={8} height={8} fill="#FACC15" stroke="#0F172A" strokeWidth={1.5}>
            <animateMotion dur="3.8s" repeatCount="indefinite">
              <mpath href={`#${uid}-flow`} />
            </animateMotion>
          </rect>
        </g>
      )}
    </PxSvg>
  );
}

/** 2. pro-01 Case 1 Before (240x160): 18 页重负 + 第 3 天卡死登录 */
function Pro01Case1Before({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#FEF3C7" tile="#FDE68A" desk="#B45309" deskTop="#D97706" deskY={120} />
      {/* 左上日历牌 DAY 3 */}
      <PxPanel x={12} y={10} w={50} h={24} fill="#FFFFFF" border="#78350F" header="#DC2626" />
      <PxBadge x={37} y={26} text="DAY 3" bg="#FEF2F2" fg="#991B1B" border="#FEF2F2" w={40} />

      {/* 左侧阿哲抱头崩溃 + 登录屏 */}
      <PxPerson x={42} y={96} shirt="#3B82F6" mood="worried" animate={isAnim} />
      {/* 汗珠掉落 */}
      {isAnim && (
        <rect x={54} y={78} width={3} height={4} fill="#38BDF8">
          <animate attributeName="y" values="76;88;76" dur="1.1s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0;1" dur="1.1s" repeatCount="indefinite" />
        </rect>
      )}
      <PxPanel x={62} y={64} w={58} h={52} fill="#1E293B" header="#DC2626" shadow="#78350F" />
      <PxBadge x={91} y={80} text="LOGIN" bg="#334155" fg="#F8FAFC" w={42} />
      {/* 红锁头卡死 */}
      <rect x={85} y={90} width={12} height={12} fill="#EF4444" />
      <rect x={88} y={86} width={6} height={4} fill="none" stroke="#FCA5A5" strokeWidth={2} />
      <rect x={70} y={106} width={42} height={4} fill="#334155" />
      <rect x={70} y={106} width={8} height={4} fill="#EF4444">
        {isAnim && <animate attributeName="opacity" values="1;0.3;1" dur="0.9s" repeatCount="indefinite" />}
      </rect>

      {/* 右侧：压顶的 18 页界面草稿堆 */}
      <g>
        {isAnim && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 1 -1.5; 0 0"
            dur="2.4s"
            repeatCount="indefinite"
          />
        )}
        {/* 多层堆叠卡片墙 */}
        {[
          { x: 138, y: 28, c: '#E0E7FF', h: '#6366F1' },
          { x: 146, y: 38, c: '#FCE7F3', h: '#EC4899' },
          { x: 154, y: 48, c: '#DCFCE7', h: '#22C55E' },
          { x: 132, y: 58, c: '#FFEDD5', h: '#F97316' },
          { x: 162, y: 66, c: '#E0F2FE', h: '#0284C7' },
          { x: 140, y: 78, c: '#FFFFFF', h: '#475569' },
        ].map((card, i) => (
          <g key={i}>
            <PxPanel x={card.x} y={card.y} w={62} h={34} fill={card.c} border="#334155" header={card.h} />
            <rect x={card.x + 8} y={card.y + 14} width={22} height={4} fill="#94A3B8" />
            <rect x={card.x + 8} y={card.y + 22} width={38} height={4} fill="#CBD5E1" />
          </g>
        ))}
      </g>
      <PxBadge x={170} y={24} text="18P !!" bg="#B45309" fg="#FEF08A" border="#451A03" w={52} />
      <PxBadge x={174} y={136} text="2 MONTH" bg="#991B1B" fg="#FFFFFF" w={56} />
    </PxSvg>
  );
}

/** 3. pro-01 Case 1 After (240x160): 聊 4 位同事 -> 砍成 1 页 10s 翻译报错 */
function Pro01Case1After({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#ECFDF5" tile="#D1FAE5" desk="#0F766E" deskTop="#14B8A6" deskY={122} />
      {/* 左侧 4 位同事访谈现场 + 红字报错 */}
      <PxPerson x={24} y={84} shirt="#F59E0B" hair="#451A03" mood="worried" scale={0.78} animate={isAnim} />
      <PxPerson x={48} y={92} shirt="#EC4899" hair="#1E293B" mood="neutral" scale={0.78} animate={isAnim} bobDelay="0.3s" />
      <PxPerson x={72} y={84} shirt="#6366F1" hair="#334155" mood="worried" flip scale={0.78} animate={isAnim} bobDelay="0.6s" />
      <PxPerson x={92} y={98} shirt="#0EA5E9" hair="#0F172A" mood="happy" flip scale={0.82} animate={isAnim} bobDelay="0.9s" />

      {/* 终端红字错误弹窗 */}
      <PxPanel x={18} y={22} w={76} h={36} fill="#0F172A" border="#1E293B" header="#EF4444" />
      <rect x={24} y={35} width={44} height={3} fill="#F87171" />
      <rect x={24} y={42} width={30} height={3} fill="#FCA5A5" />
      <PxBadge x={72} y={44} text="ERR!" bg="#991B1B" fg="#FECACA" w={32} />

      {/* 中间 POV 漏斗剪裁转化 */}
      <PxBadge x={115} y={44} text="18→1" bg="#0284C7" fg="#FFFFFF" w={36} />
      <PxArrowRight x={115} y={76} color="#0D9488" w={18} />
      <PxBadge x={115} y={102} text="POV" bg="#F59E0B" fg="#FFFFFF" w={32} />

      {/* 右侧极简单页产品：传截图 -> 出白话步骤 */}
      <PxPanel x={138} y={16} w={90} h={108} fill="#FFFFFF" border="#0F766E" header="#10B981" shadow="#99F6E4" />
      <PxBadge x={183} y={34} text="1P · 10s" bg="#065F46" fg="#A7F3D0" w={56} />
      {/* 上区：报错截图拖入槽 */}
      <rect x={148} y={46} width={70} height={24} fill="#FEF2F2" stroke="#EF4444" strokeWidth={1.5} strokeDasharray="3 2" />
      <rect x={156} y={54} width={36} height={3} fill="#EF4444" />
      <rect x={156} y={60} width={22} height={3} fill="#FCA5A5" />
      {/* 转化箭头 */}
      <rect x={181} y={72} width={4} height={8} fill="#10B981">
        {isAnim && <animate attributeName="opacity" values="0.3;1;0.3" dur="1s" repeatCount="indefinite" />}
      </rect>
      {/* 下区：翠绿白话步骤卡 */}
      <rect x={148} y={82} width={70} height={32} fill="#ECFDF5" stroke="#10B981" strokeWidth={1.5} />
      <rect x={154} y={90} width={40} height={3} fill="#059669" />
      <rect x={154} y={98} width={32} height={3} fill="#34D399" />
      <PxCheck x={206} y={98} color="#059669" size={2} />
      <PxBadge x={183} y={138} text="3 DAYS OK" bg="#059669" fg="#FFFFFF" w={68} />
    </PxSvg>
  );
}

/** 4. pro-01 Case 2 Before (240x160): 群里 30 赞 -> 上线 DAU 只有 2 */
function Pro01Case2Before({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#FDF2F8" tile="#FBCFE8" desk="#9D174D" deskTop="#DB2777" deskY={122} />
      {/* 左侧微信问卷手机大屏：30 礼貌点赞 */}
      <PxPanel x={16} y={18} w={84} h={104} fill="#F8FAFC" border="#1E293B" header="#10B981" />
      <PxBadge x={58} y={36} text="30 👍" bg="#DCFCE7" fg="#065F46" border="#10B981" w={48} />
      {[52, 72, 92].map((cy, idx) => (
        <g key={cy}>
          <rect x={24} y={cy} width={66} height={14} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
          <rect x={28} y={cy + 4} width={34} height={3} fill="#94A3B8" />
          <rect x={70} y={cy + 3} width={14} height={8} fill="#FDE047" />
          {isAnim && (
            <rect x={76} y={cy - 4} width={4} height={4} fill="#FACC15">
              <animate attributeName="y" values={`${cy};${cy - 10};${cy}`} dur="1.6s" begin={`${idx * 0.4}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0;1" dur="1.6s" begin={`${idx * 0.4}s`} repeatCount="indefinite" />
            </rect>
          )}
        </g>
      ))}

      {/* 中间箭头 */}
      <PxArrowRight x={115} y={70} color="#DB2777" w={16} />

      {/* 右侧真实日活监控：DAU: 2 */}
      <PxPanel x={130} y={18} w={94} h={104} fill="#1E293B" border="#0F172A" header="#E11D48" />
      <PxBadge x={177} y={36} text="DAU: 2" bg="#991B1B" fg="#FECACA" w={54} />
      {/* 期待 30 虚线 vs 现实 2 矮柱 */}
      <rect x={144} y={54} width={66} height={1} fill="#94A3B8" strokeDasharray="3 2" />
      <rect x={152} y={56} width={14} height={48} fill="#334155" stroke="#64748B" strokeDasharray="2 2" />
      <rect x={182} y={96} width={16} height={8} fill="#EF4444">
        {isAnim && <animate attributeName="opacity" values="0.4;1;0.4" dur="1s" repeatCount="indefinite" />}
      </rect>
      <PxPerson x={208} y={96} shirt="#EC4899" hair="#451A03" mood="worried" flip scale={0.85} animate={isAnim} />
      <PxBadge x={177} y={138} text="NO REAL USE" bg="#E11D48" fg="#FFFFFF" w={72} />
    </PxSvg>
  );
}

/** 5. pro-01 Case 2 After (240x160): 15m 访谈挖出 40m 贴图痛 -> 5 店主转同行 */
function Pro01Case2After({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#F0FDF4" tile="#BBF7D0" desk="#065F46" deskTop="#10B981" deskY={124} />
      {/* 左区：15m 语音访谈 + 店主 40m 苦贴标签 */}
      <PxPerson x={28} y={62} shirt="#EC4899" hair="#451A03" mood="thinking" scale={0.85} animate={isAnim} />
      <PxBadge x={30} y={24} text="15m 🎙" bg="#0284C7" fg="#FFFFFF" w={44} />
      <PxPanel x={14} y={76} w={84} h={46} fill="#FFFBEB" border="#D97706" />
      <PxBadge x={56} y={88} text="40m PAIN" bg="#D97706" fg="#FFFFFF" w={60} />
      {/* 手贴歪斜格子 */}
      <rect x={22} y={98} width={14} height={14} fill="#FDE68A" stroke="#92400E" />
      <rect x={40} y={100} width={14} height={14} fill="#FCA5A5" stroke="#991B1B" />
      <rect x={58} y={98} width={14} height={14} fill="#FDE68A" stroke="#92400E" />
      <PxPerson x={84} y={108} shirt="#F97316" mood="worried" flip scale={0.75} animate={isAnim} />

      {/* 中间流转 */}
      <PxArrowRight x={110} y={70} color="#059669" w={16} />

      {/* 右区：一键贴九宫格参数角标 + 5 店主转发 */}
      <PxPanel x={122} y={18} w={68} h={98} fill="#FFFFFF" border="#059669" header="#10B981" />
      {/* 3x3 实拍图+亮绿角标 */}
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <g key={`${r}-${c}`}>
            <rect x={130 + c * 18} y={32 + r * 18} width={15} height={15} fill="#E0F2FE" stroke="#64748B" />
            <rect x={130 + c * 18} y={32 + r * 18} width={7} height={5} fill="#10B981">
              {isAnim && (
                <animate
                  attributeName="opacity"
                  values="0.5;1;0.5"
                  dur="1.5s"
                  begin={`${(r + c) * 0.15}s`}
                  repeatCount="indefinite"
                />
              )}
            </rect>
          </g>
        )),
      )}
      <rect x={130} y={90} width={52} height={4} fill="#059669" />
      <rect x={130} y={98} width={38} height={4} fill="#6EE7B7" />

      {/* 右侧 5 店主转发行列 */}
      <PxPanel x={196} y={22} w={34} h={94} fill="#ECFDF5" border="#059669" />
      {[34, 52, 70, 88, 104].map((py, idx) => (
        <g key={py}>
          <rect x={202} y={py} width={10} height={10} fill="#10B981" />
          <PxCheck x={220} y={py + 5} color="#059669" size={1.2} />
          {isAnim && idx < 3 && (
            <rect x={224} y={py + 3} width={4} height={4} fill="#FACC15">
              <animate attributeName="x" values="222;232;222" dur="1.4s" begin={`${idx * 0.25}s`} repeatCount="indefinite" />
            </rect>
          )}
        </g>
      ))}
      <PxBadge x={176} y={138} text="5 → 15+ SHARE" bg="#059669" fg="#FFFFFF" w={84} />
    </PxSvg>
  );
}

/** 6. pro-01 Compare 1 (200x200): 写两周才问 vs 1小时先访谈用 POV 锁死 */
function Pro01Compare1({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxCompareSplit animate={isAnim} />
      {/* 左边踩坑：刚想就干两周 */}
      <PxBulb x={26} y={38} animate={isAnim} />
      <PxBadge x={64} y={38} text="14d" bg="#E11D48" fg="#FFFFFF" w={32} />
      <PxPanel x={14} y={56} w={70} h={42} fill="#1E293B" header="#EF4444" />
      <rect x={20} y={70} width={58} height={6} fill="#94A3B8" />
      <rect x={20} y={80} width={36} height={6} fill="#475569" />
      {/* 两周后朋友离开 0 USE */}
      <PxPerson x={28} y={138} shirt="#64748B" mood="worried" scale={0.8} animate={isAnim} />
      <PxPerson x={68} y={138} shirt="#F97316" mood="neutral" flip scale={0.8} animate={isAnim} />
      <PxBadge x={49} y={168} text="0 USE ✕" bg="#991B1B" fg="#FECACA" w={62} />

      {/* 右边稳妥：1小时问3~5人 + POV锁死 */}
      <PxBadge x={151} y={34} text="1h · 3~5" bg="#0284C7" fg="#FFFFFF" w={62} />
      <PxPerson x={126} y={72} shirt="#0EA5E9" mood="happy" scale={0.78} animate={isAnim} />
      <PxMagnifier x={150} y={62} />
      <PxPerson x={174} y={72} shirt="#F59E0B" mood="worried" flip scale={0.78} animate={isAnim} />
      {/* 下方 POV 锁扣 */}
      <PxPanel x={114} y={108} w={74} h={52} fill="#FFFFFF" border="#059669" header="#10B981" />
      <PxBadge x={151} y={132} text="POV" bg="#F59E0B" fg="#FFFFFF" w={38} />
      <PxCheck x={151} y={150} color="#059669" size={2} />
      {isAnim && (
        <rect x={114} y={108} width={74} height={52} fill="none" stroke="#10B981" strokeWidth={2}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.5s" repeatCount="indefinite" />
        </rect>
      )}
      <PxBadge x={151} y={174} text="SAVE 100h" bg="#065F46" fg="#A7F3D0" w={72} />
    </PxSvg>
  );
}

/** 7. pro-01 Compare 2 (200x200): 问每月10块买吗 vs 追问上周怎么弄 */
function Pro01Compare2({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxCompareSplit animate={isAnim} />
      {/* 左边踩坑：扩音器推销 $10? -> 礼貌泡泡破裂 */}
      <PxPerson x={26} y={56} shirt="#E11D48" mood="happy" scale={0.8} animate={isAnim} />
      <PxBadge x={64} y={40} text="$10?" bg="#E11D48" fg="#FFFFFF" w={38} />
      <PxPerson x={72} y={66} shirt="#64748B" mood="happy" flip scale={0.8} animate={isAnim} />
      {/* 虚伪夸赞气泡 */}
      <PxPanel x={20} y={106} w={58} h={30} fill="#FFFFFF" border="#F43F5E" />
      <PxBadge x={49} y={121} text="OK 👍" bg="#FFE4E6" fg="#E11D48" border="#FFE4E6" w={46} />
      {/* 实收 ¥0 */}
      <PxPanel x={22} y={148} w={54} h={28} fill="#1E293B" border="#991B1B" />
      <PxBadge x={49} y={162} text="$0 ✕" bg="#991B1B" fg="#FECACA" w={44} />

      {/* 右边稳妥：只问上周真实耗时与笨办法 */}
      <PxBadge x={151} y={32} text="LAST WK" bg="#0284C7" fg="#FFFFFF" w={58} />
      <PxPerson x={126} y={66} shirt="#0EA5E9" mood="thinking" scale={0.8} animate={isAnim} />
      <PxMagnifier x={152} y={56} />
      <PxPerson x={176} y={66} shirt="#10B981" mood="worried" flip scale={0.8} animate={isAnim} />
      {/* 真实 Excel 土办法证物 */}
      <PxPanel x={114} y={104} w={74} h={42} fill="#FFFFFF" border="#059669" header="#10B981" />
      <PxBadge x={136} y={126} text="XLS" bg="#059669" fg="#FFFFFF" w={32} />
      <PxBadge x={168} y={126} text="2h" bg="#F59E0B" fg="#FFFFFF" w={26} />
      <PxCheck x={151} y={162} color="#059669" size={2.2} />
      <PxBadge x={151} y={180} text="FACT" bg="#065F46" fg="#A7F3D0" w={48} />
    </PxSvg>
  );
}

/** 8. pro-01 Study 1 (200x200): Stanford d.school 锤子钉子 vs 前两步独立观察皱眉 */
function Pro01Study1({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxWorkshopBg w={200} h={200} wall="#F0F9FF" tile="#BAE6FD" />
      {/* 左上：拿着锤子看啥都像钉子 */}
      <PxPanel x={10} y={14} w={84} h={70} fill="#FFF1F2" border="#EF4444" header="#EF4444" />
      {/* 像素铁锤 */}
      <rect x={28} y={34} width={22} height={10} fill="#475569" />
      <rect x={36} y={44} width={6} height={22} fill="#B45309" />
      {/* 钉子 */}
      <rect x={64} y={48} width={12} height={4} fill="#64748B" />
      <rect x={68} y={52} width={4} height={14} fill="#64748B" />
      <PxCross x={24} y={64} color="#E11D48" size={1.6} />

      {/* 右上：1.同理心 + 2.POV 独立前置 */}
      <PxPanel x={106} y={14} w={84} h={70} fill="#EFF6FF" border="#2563EB" header="#2563EB" />
      <PxBadge x={148} y={38} text="1. EMP" bg="#0284C7" fg="#FFFFFF" w={54} />
      <PxBadge x={148} y={56} text="2. POV" bg="#2563EB" fg="#FFFFFF" w={54} />
      <PxBadge x={148} y={74} text="NO CODE" bg="#1E293B" fg="#FACC15" w={58} />

      {/* 下半区：放大镜照出用户皱眉那一秒 -> 黄金灯泡 */}
      <PxPanel x={14} y={98} w={172} h={86} fill="#ECFDF5" border="#059669" header="#10B981" />
      <PxPerson x={52} y={150} shirt="#F59E0B" hair="#451A03" mood="worried" scale={1.15} animate={isAnim} />
      {/* 皱眉闪烁红标 */}
      {isAnim && (
        <rect x={46} y={118} width={12} height={4} fill="#EF4444">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" repeatCount="indefinite" />
        </rect>
      )}
      <PxMagnifier x={94} y={138} />
      <PxArrowRight x={122} y={142} color="#059669" w={14} />
      <PxBulb x={154} y={140} animate={isAnim} />
      <PxBadge x={154} y={170} text="INSIGHT" bg="#065F46" fg="#A7F3D0" w={56} />
    </PxSvg>
  );
}

/** 9. pro-01 Study 2 (200x200): The Mom Test 妈妈善意夸奖 vs 3铁律与花200元事实 */
function Pro01Study2({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxWorkshopBg w={200} h={200} wall="#FFFBEB" tile="#FDE68A" />
      {/* 左上：亲友礼貌 100x 夸赞 */}
      <PxPanel x={10} y={14} w={84} h={70} fill="#FFF1F2" border="#F43F5E" header="#F43F5E" />
      <PxPerson x={34} y={60} shirt="#EC4899" hair="#64748B" mood="happy" scale={0.88} animate={isAnim} />
      <PxBadge x={68} y={44} text="100x" bg="#FFE4E6" fg="#E11D48" border="#F43F5E" w={36} />
      <PxCross x={68} y={66} color="#E11D48" size={1.6} />

      {/* 右上：3 条访谈铁律 */}
      <PxPanel x={106} y={14} w={84} h={70} fill="#EFF6FF" border="#2563EB" header="#2563EB" />
      <PxBadge x={148} y={38} text="1. LIFE" bg="#0284C7" fg="#FFFFFF" w={56} />
      <PxBadge x={148} y={56} text="2. PAST" bg="#2563EB" fg="#FFFFFF" w={56} />
      <PxBadge x={148} y={74} text="3. LISTEN" bg="#0F766E" fg="#FFFFFF" w={62} />

      {/* 下半区：重量天平 — 轻飘100赞 vs 沉甸甸 ¥200 XLS 砖 */}
      <PxPanel x={14} y={98} w={172} h={86} fill="#ECFDF5" border="#059669" header="#10B981" />
      {/* 天平底座与斜杆 */}
      <rect x={96} y={136} width={8} height={34} fill="#334155" />
      <rect x={82} y={168} width={36} height={6} fill="#1E293B" />
      {/* 向右重倾斜的秤杆 */}
      <line x1={38} y1={130} x2={162} y2={148} stroke="#1E293B" strokeWidth={4} />
      {/* 左盘轻飘虚夸 */}
      <PxBadge x={46} y={120} text="NICE?" bg="#FECDD3" fg="#991B1B" border="#EF4444" w={44} />
      {/* 右盘真金白银 ¥200 */}
      <PxPanel x={122} y={136} w={56} h={34} fill="#FEF3C7" border="#D97706" />
      <PxBadge x={150} y={150} text="¥200" bg="#059669" fg="#FFFFFF" w={42} />
      {isAnim && (
        <rect x={164} y={130} width={6} height={6} fill="#FACC15">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.1s" repeatCount="indefinite" />
        </rect>
      )}
    </PxSvg>
  );
}

/* ========================================================================== *
 * Node 2: pro-02-ideate-prototype (9 幅)
 * ========================================================================== */

/** 10. 主沙盘 /learn/illustrations/pro-02-ideate-prototype.webp (320x178) */
function Pro02MainScene({ frameIndex, animate = true }: PixelSceneRenderProps) {
  const uid = useId();
  const isAnim = animate !== false;
  const activeQuad = frameIndex === undefined ? 4 : frameIndex;
  const isAll = activeQuad >= 4;
  const quadActive = (idx: number) => isAll || activeQuad === idx;

  const quads = [
    { idx: 0, x: 8, y: 8, w: 146, h: 76, tone: '#2563EB', bg: '#EFF6FF' },
    { idx: 1, x: 166, y: 8, w: 146, h: 76, tone: '#F59E0B', bg: '#FFFBEB' },
    { idx: 2, x: 8, y: 94, w: 146, h: 76, tone: '#0EA5E9', bg: '#F0F9FF' },
    { idx: 3, x: 166, y: 94, w: 146, h: 76, tone: '#10B981', bg: '#ECFDF5' },
  ];

  return (
    <PxSvg width={320} height={178}>
      <PxWorkshopBg w={320} h={178} wall="#F0F9FF" tile="#DBEAFE" />
      {/* 轨道连线骨架 */}
      <rect x={80} y={48} width={160} height={4} fill="#CBD5E1" />
      <rect x={238} y={50} width={4} height={80} fill="#CBD5E1" />
      <rect x={80} y={128} width={160} height={4} fill="#CBD5E1" />
      <rect x={78} y={50} width={4} height={80} fill="#CBD5E1" />

      {/* Q1 (中心 80,50)：Gemini 发散 3 选 1 */}
      <g opacity={quadActive(0) ? 1 : 0.38}>
        <PxPanel x={quads[0].x} y={quads[0].y} w={quads[0].w} h={quads[0].h} fill={quads[0].bg} border={quadActive(0) ? quads[0].tone : '#64748B'} />
        <PxGeminiStar x={36} y={46} scale={1.1} animate={isAnim} />
        {/* 3 张界面草图，选第 3 张精简卡 */}
        <PxPanel x={64} y={18} w={34} h={24} fill="#E2E8F0" border="#94A3B8" />
        <PxPanel x={64} y={46} w={34} h={24} fill="#E2E8F0" border="#94A3B8" />
        <PxPanel x={106} y={24} w={40} h={38} fill="#FFFFFF" border="#10B981" header="#10B981" />
        <PxCheck x={126} y={48} color="#059669" size={1.6} />
        <PxBadge x={126} y={72} text="3 → 1" bg="#2563EB" fg="#FFFFFF" w={44} />
        {!isAll && activeQuad === 0 && isAnim && (
          <rect x={8} y={8} width={146} height={76} fill="none" stroke="#2563EB" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* Q2 (中心 240,50)：Bolt 10 分钟搭假原型 */}
      <g opacity={quadActive(1) ? 1 : 0.38}>
        <PxPanel x={quads[1].x} y={quads[1].y} w={quads[1].w} h={quads[1].h} fill={quads[1].bg} border={quadActive(1) ? quads[1].tone : '#64748B'} />
        <PxBolt x={190} y={44} scale={1.15} />
        {/* 无真实 DB 标识 */}
        <PxBadge x={190} y={68} text="NO DB" bg="#FEF2F2" fg="#DC2626" border="#EF4444" w={42} />
        {/* 可点击浏览器沙箱假原型 */}
        <PxPanel x={218} y={18} w={84} h={46} fill="#FFFFFF" border="#D97706" header="#F59E0B" />
        <rect x={226} y={32} width={28} height={6} fill="#FDE68A" />
        <rect x={226} y={42} width={28} height={6} fill="#BFDBFE" />
        <rect x={226} y={52} width={28} height={6} fill="#BBF7D0" />
        <PxBadge x={278} y={46} text="MOCK" bg="#D97706" fg="#FFFFFF" w={36} />
        <PxBadge x={260} y={72} text="10m LIVE" bg="#92400E" fg="#FEF08A" w={56} />
        {!isAll && activeQuad === 1 && isAnim && (
          <rect x={166} y={8} width={146} height={76} fill="none" stroke="#F59E0B" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* Q3 (中心 80,130)：闭嘴看真人试玩 30 秒 */}
      <g opacity={quadActive(2) ? 1 : 0.38}>
        <PxPanel x={quads[2].x} y={quads[2].y} w={quads[2].w} h={quads[2].h} fill={quads[2].bg} border={quadActive(2) ? quads[2].tone : '#64748B'} />
        {/* 闭嘴观察的创客 */}
        <PxPerson x={34} y={142} shirt="#0284C7" mood="silent" animate={isAnim} />
        {/* 用户独自在屏幕点击测试 */}
        <PxPanel x={58} y={108} w={48} h={38} fill="#FFFFFF" border="#0EA5E9" header="#0EA5E9" />
        <rect x={64} y={122} width={36} height={6} fill="#BAE6FD" />
        <rect x={64} y={132} width={22} height={6} fill="#10B981" />
        <PxCursor x={82} y={130} />
        {isAnim && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; -6 -4; 0 0" dur="1.8s" repeatCount="indefinite" />
            <circle cx={84} cy={132} r={2} fill="#F59E0B" />
          </g>
        )}
        <PxPerson x={128} y={142} shirt="#10B981" hair="#451A03" mood="thinking" flip animate={isAnim} />
        <PxBadge x={82} y={158} text="SILENT 30s" bg="#0369A1" fg="#FFFFFF" w={68} />
        {!isAll && activeQuad === 2 && isAnim && (
          <rect x={8} y={94} width={146} height={76} fill="none" stroke="#0EA5E9" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* Q4 (中心 240,130)：快速重来 或 进真代码工程 */}
      <g opacity={quadActive(3) ? 1 : 0.38}>
        <PxPanel x={quads[3].x} y={quads[3].y} w={quads[3].w} h={quads[3].h} fill={quads[3].bg} border={quadActive(3) ? quads[3].tone : '#64748B'} />
        {/* 左分支：10分钟不顺直接作废重来 */}
        <PxPanel x={176} y={104} w={54} h={42} fill="#FFF1F2" border="#F43F5E" />
        <PxBadge x={203} y={118} text="10m ↺" bg="#E11D48" fg="#FFFFFF" w={44} />
        <PxCross x={203} y={134} color="#E11D48" size={1.6} />
        {/* 右分支：通关导出真工程 */}
        <PxPanel x={242} y={104} w={60} h={42} fill="#D1FAE5" border="#059669" />
        <PxBadge x={272} y={118} text="PASS" bg="#059669" fg="#FFFFFF" w={44} />
        <PxCheck x={272} y={134} color="#059669" size={1.8} />
        <PxBadge x={240} y={158} text="SHIP / REDO" bg="#065F46" fg="#A7F3D0" w={76} />
        {!isAll && activeQuad === 3 && isAnim && (
          <rect x={166} y={94} width={146} height={76} fill="none" stroke="#10B981" strokeWidth={2}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      {/* 中心枢纽节点 */}
      <g transform="translate(160 89)">
        <rect x={-10} y={-10} width={20} height={20} fill="#0F172A" />
        <rect x={-8} y={-8} width={16} height={16} fill={isAll ? '#10B981' : '#3B82F6'} />
        <rect x={-3} y={-3} width={6} height={6} fill="#FFFFFF" />
      </g>

      {/* 第5幕全亮闭环联动 */}
      {isAll && isAnim && (
        <g>
          <path
            id={`${uid}-loop`}
            d="M 80 50 L 240 50 L 240 130 L 80 130 Z"
            fill="none"
            stroke="#2563EB"
            strokeWidth={2}
            strokeDasharray="6 6"
            opacity={0.75}
          />
          <rect x={-4} y={-4} width={8} height={8} fill="#FACC15" stroke="#0F172A" strokeWidth={1.5}>
            <animateMotion dur="3.6s" repeatCount="indefinite">
              <mpath href={`#${uid}-loop`} />
            </animateMotion>
          </rect>
        </g>
      )}
    </PxSvg>
  );
}

/** 11. pro-02 Case 1 Before (240x160): 销售车内手机误触 PC 日历大表格 */
function Pro02Case1Before({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#E2E8F0" tile="#CBD5E1" desk="#334155" deskTop="#475569" deskY={124} />
      {/* 汽车方向盘剪影 */}
      <circle cx={38} cy={112} r={22} fill="none" stroke="#1E293B" strokeWidth={6} />
      <rect x={18} y={110} width={40} height={4} fill="#1E293B" />
      <PxPerson x={42} y={78} shirt="#0EA5E9" mood="worried" animate={isAnim} />
      {/* 汽车车标 */}
      <PxBadge x={36} y={24} text="IN CAR" bg="#334155" fg="#F8FAFC" w={48} />

      {/* 右侧传统 PC 大表格塞进手机 */}
      <PxPanel x={106} y={14} w={122} h={112} fill="#FFFFFF" border="#1E293B" header="#64748B" />
      {/* 左 1/3 日历 */}
      <rect x={112} y={26} width={34} height={92} fill="#F1F5F9" stroke="#CBD5E1" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2].map((c) => (
          <rect key={`${r}-${c}`} x={115 + c * 9} y={32 + r * 14} width={7} height={10} fill="#CBD5E1" />
        )),
      )}
      {/* 右 2/3 密密麻麻多列表格 */}
      {[0, 1, 2, 3, 4].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`t-${r}-${c}`} x={150 + c * 18} y={28 + r * 16} width={15} height={10} fill="#E2E8F0" stroke="#94A3B8" />
        )),
      )}
      {/* 红叉误触点 */}
      <PxCross x={184} y={66} color="#EF4444" size={3} />
      {isAnim && (
        <rect x={176} y={58} width={16} height={16} fill="none" stroke="#EF4444" strokeWidth={2}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="0.9s" repeatCount="indefinite" />
        </rect>
      )}
      <PxBadge x={167} y={140} text="TINY GRID ✕" bg="#DC2626" fg="#FFFFFF" w={80} />
    </PxSvg>
  );
}

/** 12. pro-02 Case 1 After (240x160): Gemini 3选1 + Bolt 12m 大录音键变3卡 -> 追问何时上线 */
function Pro02Case1After({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#ECFEFF" tile="#CFFAFE" desk="#0F766E" deskTop="#14B8A6" deskY={126} />
      {/* 左侧 Gemini 3选1 + Bolt 12m */}
      <PxGeminiStar x={30} y={34} scale={0.95} animate={isAnim} />
      <PxBadge x={34} y={62} text="3 → 1" bg="#2563EB" fg="#FFFFFF" w={42} />
      <PxBolt x={28} y={96} />
      <PxBadge x={48} y={96} text="12m" bg="#D97706" fg="#FFFFFF" w={32} />

      {/* 中间手机大屏：超大录音按钮 + 3 张客户资料假卡 */}
      <PxPanel x={80} y={14} w={86} h={116} fill="#FFFFFF" border="#0F172A" header="#0EA5E9" />
      {/* 超大麦克风录音球 */}
      <rect x={107} y={28} width={32} height={32} fill="#059669" />
      <rect x={109} y={30} width={28} height={28} fill="#10B981" />
      {/* 像素麦克风 */}
      <rect x={120} y={35} width={6} height={10} fill="#FFFFFF" />
      <rect x={118} y={46} width={10} height={2} fill="#FFFFFF" />
      <rect x={122} y={48} width={2} height={4} fill="#FFFFFF" />
      {isAnim && (
        <rect x={104} y={25} width={38} height={38} fill="none" stroke="#34D399" strokeWidth={2}>
          <animate attributeName="opacity" values="0.1;1;0.1" dur="1.2s" repeatCount="indefinite" />
        </rect>
      )}
      {/* 变出 3 张假客户卡 */}
      {[68, 86, 104].map((cy, idx) => (
        <g key={cy}>
          <rect x={90} y={cy} width={66} height={14} fill="#ECFDF5" stroke="#10B981" />
          <rect x={94} y={cy + 4} width={26} height={3} fill="#059669" />
          <rect x={128} y={cy + 4} width={20} height={3} fill="#6EE7B7" />
          {isAnim && (
            <rect x={148} y={cy + 4} width={4} height={4} fill="#10B981">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="1.4s" begin={`${idx * 0.25}s`} repeatCount="indefinite" />
            </rect>
          )}
        </g>
      ))}

      {/* 右侧两位业务员停车场试按拍手 */}
      <PxPerson x={196} y={64} shirt="#0EA5E9" mood="happy" scale={0.85} animate={isAnim} />
      <PxPerson x={220} y={98} shirt="#10B981" hair="#451A03" mood="happy" flip scale={0.85} animate={isAnim} bobDelay="0.4s" />
      <PxCheck x={208} y={32} color="#059669" size={2} />
      <PxBadge x={206} y={140} text="LIVE ?" bg="#059669" fg="#FFFFFF" w={54} />
    </PxSvg>
  );
}

/** 13. pro-02 Case 2 Before (240x160): 若直接建真库需两周 + 多步骤向导翻页烦 */
function Pro02Case2Before({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#FFF7ED" tile="#FED7AA" desk="#9A3412" deskTop="#EA580C" deskY={122} />
      {/* 左侧重装两周陷阱：DB+后端锁 */}
      <PxPanel x={12} y={24} w={82} h={88} fill="#FEF2F2" border="#EF4444" header="#DC2626" />
      <PxBadge x={53} y={44} text="DB + API" bg="#991B1B" fg="#FFFFFF" w={62} />
      <rect x={24} y={60} width={58} height={12} fill="#CBD5E1" stroke="#475569" />
      <rect x={24} y={76} width={58} height={12} fill="#CBD5E1" stroke="#475569" />
      <PxBadge x={53} y={100} text="2 WEEK" bg="#DC2626" fg="#FEF08A" w={56} />

      {/* 右侧多步翻页向导 + 3 设计师皱眉 */}
      <PxPanel x={108} y={18} w={118} h={96} fill="#FFFFFF" border="#1E293B" header="#F59E0B" />
      {/* 重叠三步骤弹窗 */}
      <PxPanel x={116} y={32} w={50} h={34} fill="#FEF3C7" border="#D97706" />
      <PxBadge x={141} y={49} text="STEP 1" bg="#F59E0B" fg="#FFFFFF" w={40} />
      <PxPanel x={140} y={40} w={50} h={34} fill="#FEF3C7" border="#D97706" />
      <PxBadge x={165} y={57} text="STEP 2" bg="#EA580C" fg="#FFFFFF" w={40} />
      <PxPanel x={166} y={48} w={52} h={34} fill="#FEE2E2" border="#DC2626" />
      <PxBadge x={192} y={65} text="NEXT →" bg="#DC2626" fg="#FFFFFF" w={44} />

      {/* 3 位设计师摇头吐槽 */}
      <PxPerson x={132} y={102} shirt="#EC4899" mood="worried" scale={0.72} animate={isAnim} />
      <PxPerson x={168} y={102} shirt="#6366F1" mood="worried" scale={0.72} animate={isAnim} bobDelay="0.3s" />
      <PxPerson x={204} y={102} shirt="#0EA5E9" mood="worried" flip scale={0.72} animate={isAnim} bobDelay="0.6s" />
      <PxBadge x={167} y={140} text="TOO SLOW ✕" bg="#991B1B" fg="#FFFFFF" w={82} />
    </PxSvg>
  );
}

/** 14. pro-02 Case 2 After (240x160): 15m 扔掉旧向导 -> 15m 单页实时算价 + 导出代码 */
function Pro02Case2After({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={240} height={160}>
      <PxWorkshopBg w={240} h={160} wall="#F0FDF4" tile="#BBF7D0" desk="#065F46" deskTop="#10B981" deskY={126} />
      {/* 左侧果断扔掉旧版 (只花 15m) */}
      <PxPanel x={12} y={24} w={62} h={92} fill="#FFF1F2" border="#F43F5E" header="#E11D48" />
      <PxBadge x={43} y={44} text="15m OLD" bg="#E11D48" fg="#FFFFFF" w={48} />
      {/* 像素垃圾桶 */}
      <rect x={29} y={76} width={28} height={28} fill="#475569" />
      <rect x={25} y={72} width={36} height={4} fill="#1E293B" />
      <PxCross x={43} y={90} color="#FECACA" size={2} />
      {isAnim && (
        <rect x={38} y={56} width={10} height={10} fill="#FDE68A" stroke="#D97706">
          <animate attributeName="y" values="52;70;52" dur="1.4s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 中间 Bolt 15m 单页实时算价 */}
      <PxBolt x={86} y={74} />
      <PxPanel x={98} y={16} w={84} h={104} fill="#FFFFFF" border="#059669" header="#10B981" />
      <PxBadge x={140} y={34} text="15m 1-PAGE" bg="#065F46" fg="#A7F3D0" w={68} />
      {/* 可改数字行 */}
      <rect x={106} y={48} width={44} height={8} fill="#E0F2FE" />
      <rect x={154} y={48} width={20} height={8} fill="#FEF3C7" stroke="#D97706" />
      <rect x={106} y={62} width={44} height={8} fill="#E0F2FE" />
      <rect x={154} y={62} width={20} height={8} fill="#FEF3C7" stroke="#D97706" />
      {/* 实时总价大绿标 */}
      <PxBadge x={140} y={92} text="TOTAL: ¥✓" bg="#059669" fg="#FFFFFF" w={68} />
      {isAnim && (
        <rect x={154} y={48} width={20} height={8} fill="none" stroke="#10B981" strokeWidth={1.5}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.1s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 右侧 3 设计师点赞 + ZIP 下载真代码 */}
      <PxPerson x={208} y={56} shirt="#10B981" mood="happy" scale={0.85} animate={isAnim} />
      <PxCheck x={208} y={24} color="#059669" size={2} />
      <PxBadge x={208} y={96} text="ZIP ↓" bg="#2563EB" fg="#FFFFFF" w={44} />
      <PxBadge x={158} y={140} text="1 DAY DONE" bg="#059669" fg="#FFFFFF" w={82} />
    </PxSvg>
  );
}

/** 15. pro-02 Compare 1 (200x200): Bolt 硬上全套真库支付 vs 先砍 1 动作 + 假数据 */
function Pro02Compare1({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxCompareSplit animate={isAnim} />
      {/* 左半边：硬要全套 LOGIN+DB+PAY */}
      <PxBadge x={49} y={32} text="ALL IN 1" bg="#E11D48" fg="#FFFFFF" w={62} />
      <PxPanel x={12} y={48} w={74} h={58} fill="#1E293B" border="#991B1B" />
      <PxBadge x={32} y={64} text="AUTH" bg="#475569" fg="#FFFFFF" w={32} />
      <PxBadge x={66} y={64} text="DB" bg="#475569" fg="#FFFFFF" w={26} />
      <PxBadge x={32} y={88} text="PAY" bg="#475569" fg="#FFFFFF" w={30} />
      <PxBadge x={66} y={88} text="AI" bg="#475569" fg="#FFFFFF" w={26} />
      {/* 爆出错卡死 */}
      <PxBadge x={49} y={136} text="ENV ERR!" bg="#DC2626" fg="#FEF08A" w={66} />
      <PxCross x={49} y={164} color="#E11D48" size={2.2} />
      {isAnim && (
        <rect x={12} y={48} width={74} height={58} fill="none" stroke="#EF4444" strokeWidth={2}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="0.9s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 右半边：Gemini 砍剩 1 动作 + Bolt 假数据 10m 点通 */}
      <PxGeminiStar x={126} y={36} scale={0.85} animate={isAnim} />
      <PxBadge x={162} y={36} text="1 ACT" bg="#2563EB" fg="#FFFFFF" w={44} />
      <PxPanel x={114} y={60} w={74} h={64} fill="#FFFFFF" border="#059669" header="#10B981" />
      <PxBadge x={151} y={84} text="MOCK x3" bg="#F59E0B" fg="#FFFFFF" w={56} />
      <PxBolt x={132} y={108} scale={0.8} />
      <PxCheck x={164} y={108} color="#059669" size={1.8} />
      <PxBadge x={151} y={156} text="10m LIVE ✓" bg="#059669" fg="#FFFFFF" w={74} />
    </PxSvg>
  );
}

/** 16. pro-02 Compare 2 (200x200): 在旁剧透指点点哪里 vs 忍住闭嘴看卡壳盲区 */
function Pro02Compare2({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxCompareSplit animate={isAnim} />
      {/* 左半边：站在旁边喊点右上角 */}
      <PxPerson x={28} y={56} shirt="#E11D48" mood="happy" scale={0.82} animate={isAnim} />
      <PxBadge x={64} y={40} text="CLICK →" bg="#E11D48" fg="#FFFFFF" w={52} />
      <PxPanel x={14} y={88} w={70} h={52} fill="#FFFFFF" border="#E11D48" header="#F43F5E" />
      <PxCursor x={64} y={114} color="#FDE047" />
      {/* 隐藏真盲区报错 */}
      <PxCross x={36} y={120} color="#EF4444" size={2} />
      <PxBadge x={49} y={164} text="CHEAT ✕" bg="#991B1B" fg="#FECACA" w={58} />

      {/* 右半边：闭嘴发链接，用户卡住 10s 暴露盲区 */}
      <PxPerson x={126} y={56} shirt="#0284C7" mood="silent" scale={0.82} animate={isAnim} />
      <PxPerson x={174} y={56} shirt="#10B981" mood="thinking" flip scale={0.82} animate={isAnim} />
      <PxPanel x={114} y={88} w={74} h={52} fill="#FFFFFF" border="#059669" header="#10B981" />
      <PxBadge x={136} y={116} text="10s ?" bg="#F59E0B" fg="#FFFFFF" w={36} />
      <PxMagnifier x={166} y={118} />
      {isAnim && (
        <rect x={118} y={104} width={36} height={24} fill="none" stroke="#F59E0B" strokeWidth={2}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.1s" repeatCount="indefinite" />
        </rect>
      )}
      <PxBadge x={151} y={164} text="SPOT BUG ✓" bg="#059669" fg="#FFFFFF" w={72} />
    </PxSvg>
  );
}

/** 17. pro-02 Study 1 (200x200): Google Gemini 拆 3 方案砍掉 80% 菜单 */
function Pro02Study1({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxWorkshopBg w={200} h={200} wall="#EFF6FF" tile="#BFDBFE" />
      {/* 左上：模糊输入出平庸 10 菜单模板 */}
      <PxPanel x={10} y={14} w={84} h={70} fill="#FFF1F2" border="#EF4444" header="#EF4444" />
      <PxBadge x={52} y={38} text="10 MENU" bg="#991B1B" fg="#FFFFFF" w={56} />
      <rect x={20} y={52} width={64} height={18} fill="#E2E8F0" />
      <PxCross x={52} y={62} color="#E11D48" size={1.8} />

      {/* 右上：Gemini 拆出 3 方案并砍掉 80% */}
      <PxPanel x={106} y={14} w={84} h={70} fill="#EFF6FF" border="#2563EB" header="#2563EB" />
      <PxGeminiStar x={128} y={48} scale={0.95} animate={isAnim} />
      <PxBadge x={164} y={40} text="-80%" bg="#F59E0B" fg="#FFFFFF" w={38} />
      <PxBadge x={164} y={62} text="SPEC" bg="#059669" fg="#FFFFFF" w={38} />

      {/* 下半区：3 条路对比 -> 精准命中红心 */}
      <PxPanel x={14} y={98} w={172} h={86} fill="#ECFDF5" border="#059669" header="#10B981" />
      <PxBadge x={44} y={120} text="PLAN A" bg="#E2E8F0" fg="#64748B" w={44} />
      <PxBadge x={44} y={140} text="PLAN B" bg="#E2E8F0" fg="#64748B" w={44} />
      <PxBadge x={44} y={162} text="PLAN C ✓" bg="#059669" fg="#FFFFFF" w={54} />
      <PxArrowRight x={96} y={162} color="#059669" w={24} />
      {/* 原型靶心 */}
      <circle cx={146} cy={144} r={22} fill="#FFFFFF" stroke="#059669" strokeWidth={3} />
      <circle cx={146} cy={144} r={12} fill="#FEF08A" stroke="#F59E0B" strokeWidth={2} />
      <circle cx={146} cy={144} r={4} fill="#EF4444">
        {isAnim && <animate attributeName="r" values="4;6;4" dur="1.2s" repeatCount="indefinite" />}
      </circle>
    </PxSvg>
  );
}

/** 18. pro-02 Study 2 (200x200): Bolt.new 浏览器沙箱 10 分钟出链 + 导包 */
function Pro02Study2({ animate = true }: PixelSceneRenderProps) {
  const isAnim = animate !== false;
  return (
    <PxSvg width={200} height={200}>
      <PxWorkshopBg w={200} h={200} wall="#FEFCE8" tile="#FEF08A" />
      {/* 左上：传统本地装 Node / 打包 / 域名高墙劝退 */}
      <PxPanel x={10} y={14} w={84} h={70} fill="#FFF1F2" border="#EF4444" header="#EF4444" />
      <PxBadge x={34} y={38} text="NODE" bg="#475569" fg="#FFFFFF" w={34} />
      <PxBadge x={72} y={38} text="NPM" bg="#475569" fg="#FFFFFF" w={30} />
      <PxBadge x={34} y={62} text="VITE" bg="#475569" fg="#FFFFFF" w={34} />
      <PxCross x={72} y={62} color="#E11D48" size={1.8} />

      {/* 右上：WebContainers 浏览器沙箱 + 一键下载代码 */}
      <PxPanel x={106} y={14} w={84} h={70} fill="#EFF6FF" border="#2563EB" header="#0284C7" />
      <PxBolt x={128} y={48} scale={0.95} />
      <PxBadge x={164} y={42} text="LIVE" bg="#10B981" fg="#FFFFFF" w={36} />
      <PxBadge x={164} y={64} text="ZIP ↓" bg="#2563EB" fg="#FFFFFF" w={38} />

      {/* 下半区：想法 -> 10m 可点试玩链接 -> 零包袱重来 */}
      <PxPanel x={14} y={98} w={172} h={86} fill="#ECFDF5" border="#059669" header="#10B981" />
      <PxBulb x={40} y={142} animate={isAnim} />
      <PxArrowRight x={70} y={142} color="#D97706" w={18} />
      <PxBadge x={106} y={136} text="10m URL" bg="#F59E0B" fg="#FFFFFF" w={52} />
      <PxCursor x={118} y={148} />
      <PxBadge x={156} y={142} text="↺ REDO" bg="#065F46" fg="#A7F3D0" w={48} />
      {isAnim && (
        <rect x={80} y={124} width={52} height={24} fill="none" stroke="#10B981" strokeWidth={1.5}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.3s" repeatCount="indefinite" />
        </rect>
      )}
    </PxSvg>
  );
}

/* ========================================================================== *
 * 18 键名注册映射表
 * ========================================================================== */

export const PIXEL_SCENES_PRO_01_02: Readonly<Record<string, PixelSceneComponent>> = {
  // Node 1: pro-01-design-empathy (9)
  '/learn/illustrations/pro-01-design-empathy.webp': Pro01MainScene,
  '/learn/cases/pro-01-design-empathy/case-1-before.webp': Pro01Case1Before,
  '/learn/cases/pro-01-design-empathy/case-1-after.webp': Pro01Case1After,
  '/learn/cases/pro-01-design-empathy/case-2-before.webp': Pro01Case2Before,
  '/learn/cases/pro-01-design-empathy/case-2-after.webp': Pro01Case2After,
  '/learn/cases/pro-01-design-empathy/compare-1.webp': Pro01Compare1,
  '/learn/cases/pro-01-design-empathy/compare-2.webp': Pro01Compare2,
  '/learn/cases/pro-01-design-empathy/study-1.webp': Pro01Study1,
  '/learn/cases/pro-01-design-empathy/study-2.webp': Pro01Study2,

  // Node 2: pro-02-ideate-prototype (9)
  '/learn/illustrations/pro-02-ideate-prototype.webp': Pro02MainScene,
  '/learn/cases/pro-02-ideate-prototype/case-1-before.webp': Pro02Case1Before,
  '/learn/cases/pro-02-ideate-prototype/case-1-after.webp': Pro02Case1After,
  '/learn/cases/pro-02-ideate-prototype/case-2-before.webp': Pro02Case2Before,
  '/learn/cases/pro-02-ideate-prototype/case-2-after.webp': Pro02Case2After,
  '/learn/cases/pro-02-ideate-prototype/compare-1.webp': Pro02Compare1,
  '/learn/cases/pro-02-ideate-prototype/compare-2.webp': Pro02Compare2,
  '/learn/cases/pro-02-ideate-prototype/study-1.webp': Pro02Study1,
  '/learn/cases/pro-02-ideate-prototype/study-2.webp': Pro02Study2,
};
