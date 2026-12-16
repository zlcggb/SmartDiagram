/* eslint-disable react-refresh/only-export-components */
import type { JSX } from 'react';

export interface PixelSceneRenderProps {
  frameIndex?: number;
  animate?: boolean;
}

export type PixelSceneComponent = (props: PixelSceneRenderProps) => JSX.Element;

const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

interface PixelBadgeProps {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  bg: string;
  border: string;
  textColor?: string;
  fontSize?: number;
}

/** 16-bit 像素风短文本徽章（仅承载极短标识符如 GIT/.env/RLS/R2/URL/F5/✓/✕） */
function PixelBadge({
  x,
  y,
  w,
  h,
  text,
  bg,
  border,
  textColor = '#f8fafc',
  fontSize = 7,
}: PixelBadgeProps) {
  return (
    <g>
      <rect x={x + 1} y={y + 1} width={w} height={h} fill="#020617" opacity={0.55} />
      <rect x={x} y={y} width={w} height={h} fill={bg} />
      <rect x={x} y={y} width={w} height={1} fill={border} />
      <rect x={x} y={y + h - 1} width={w} height={1} fill={border} />
      <rect x={x} y={y} width={1} height={h} fill={border} />
      <rect x={x + w - 1} y={y} width={1} height={h} fill={border} />
      <text
        x={x + w / 2}
        y={y + h / 2 + fontSize * 0.35}
        fill={textColor}
        fontSize={fontSize}
        fontFamily={FONT_MONO}
        fontWeight="bold"
        textAnchor="middle"
      >
        {text}
      </text>
    </g>
  );
}

interface PixelPanelProps {
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  border?: string;
  headerColor?: string;
  headerHeight?: number;
}

/** 带像素高光与投影的 16-bit 面板框 */
function PixelPanel({
  x,
  y,
  w,
  h,
  fill = '#1e293b',
  border = '#475569',
  headerColor,
  headerHeight = 10,
}: PixelPanelProps) {
  return (
    <g>
      <rect x={x + 2} y={y + 2} width={w} height={h} fill="#020617" opacity={0.6} />
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      <rect x={x} y={y} width={w} height={1} fill={border} />
      <rect x={x} y={y + h - 1} width={w} height={1} fill="#0f172a" />
      <rect x={x} y={y} width={1} height={h} fill={border} />
      <rect x={x + w - 1} y={y} width={1} height={h} fill="#0f172a" />
      {headerColor && (
        <g>
          <rect x={x + 1} y={y + 1} width={w - 2} height={headerHeight} fill={headerColor} />
          <rect x={x + 4} y={y + 4} width={3} height={3} fill="#ef4444" />
          <rect x={x + 9} y={y + 4} width={3} height={3} fill="#f59e0b" />
          <rect x={x + 14} y={y + 4} width={3} height={3} fill="#22c55e" />
        </g>
      )}
    </g>
  );
}

interface PixelKeyProps {
  x: number;
  y: number;
  color?: string;
  highlight?: string;
}

/** 16-bit 钥匙图标 */
function PixelKey({ x, y, color = '#f59e0b', highlight = '#fef08a' }: PixelKeyProps) {
  return (
    <g>
      <rect x={x} y={y + 2} width={8} height={8} fill={color} />
      <rect x={x + 1} y={y + 3} width={6} height={2} fill={highlight} />
      <rect x={x + 2} y={y + 5} width={3} height={3} fill="#0f172a" />
      <rect x={x + 8} y={y + 5} width={10} height={3} fill={color} />
      <rect x={x + 8} y={y + 5} width={10} height={1} fill={highlight} />
      <rect x={x + 13} y={y + 8} width={2} height={3} fill={color} />
      <rect x={x + 16} y={y + 8} width={2} height={4} fill={color} />
    </g>
  );
}

interface PixelLockProps {
  x: number;
  y: number;
  locked?: boolean;
  color?: string;
  shackleColor?: string;
}

/** 16-bit 挂锁（支持上锁 / 打开状态） */
function PixelLock({
  x,
  y,
  locked = true,
  color = '#10b981',
  shackleColor = '#cbd5e1',
}: PixelLockProps) {
  return (
    <g>
      {locked ? (
        <g>
          <rect x={x + 3} y={y} width={6} height={2} fill={shackleColor} />
          <rect x={x + 2} y={y + 1} width={2} height={5} fill={shackleColor} />
          <rect x={x + 8} y={y + 1} width={2} height={5} fill={shackleColor} />
        </g>
      ) : (
        <g>
          <rect x={x + 5} y={y - 2} width={6} height={2} fill={shackleColor} />
          <rect x={x + 4} y={y - 1} width={2} height={4} fill={shackleColor} />
          <rect x={x + 10} y={y - 1} width={2} height={7} fill={shackleColor} />
        </g>
      )}
      <rect x={x} y={y + 5} width={12} height={9} fill={color} />
      <rect x={x + 1} y={y + 5} width={10} height={1} fill="#ecfdf5" opacity={0.45} />
      <rect x={x + 5} y={y + 8} width={2} height={4} fill="#022c22" />
    </g>
  );
}

interface PixelCloudProps {
  x: number;
  y: number;
  color?: string;
  shade?: string;
}

/** 16-bit 像素云 */
function PixelCloud({ x, y, color = '#38bdf8', shade = '#0284c7' }: PixelCloudProps) {
  return (
    <g>
      <rect x={x + 8} y={y} width={16} height={6} fill={color} />
      <rect x={x + 4} y={y + 4} width={24} height={6} fill={color} />
      <rect x={x} y={y + 8} width={32} height={8} fill={color} />
      <rect x={x + 2} y={y + 14} width={28} height={2} fill={shade} />
    </g>
  );
}

interface PixelGridBgProps {
  w: number;
  h: number;
  bg?: string;
  grid?: string;
  step?: number;
}

/** 16-bit 像素网格背景 */
function PixelGridBg({ w, h, bg = '#0f172a', grid = '#1e293b', step = 16 }: PixelGridBgProps) {
  const vLines: number[] = [];
  const hLines: number[] = [];
  for (let x = step; x < w; x += step) vLines.push(x);
  for (let y = step; y < h; y += step) hLines.push(y);
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill={bg} />
      {vLines.map((x) => (
        <rect key={`v-${x}`} x={x} y={0} width={1} height={h} fill={grid} opacity={0.55} />
      ))}
      {hLines.map((y) => (
        <rect key={`h-${y}`} x={0} y={y} width={w} height={1} fill={grid} opacity={0.55} />
      ))}
    </g>
  );
}

interface QuadrantSlotProps {
  x: number;
  y: number;
  w: number;
  h: number;
  active: boolean;
  accent: string;
  anim: boolean;
  children: JSX.Element;
}

/** 主沙盘四象限容器，控制各象限的聚焦点亮与暗化 */
function QuadrantSlot({ x, y, w, h, active, accent, anim, children }: QuadrantSlotProps) {
  return (
    <g opacity={active ? 1 : 0.34}>
      <rect x={x} y={y} width={w} height={h} fill="#111827" opacity={0.85} />
      <rect x={x} y={y} width={w} height={2} fill={active ? accent : '#334155'} />
      <rect x={x} y={y + h - 2} width={w} height={2} fill={active ? accent : '#334155'} />
      <rect x={x} y={y} width={2} height={h} fill={active ? accent : '#334155'} />
      <rect x={x + w - 2} y={y} width={2} height={h} fill={active ? accent : '#334155'} />
      {active && (
        <g>
          <rect x={x + 2} y={y + 2} width={6} height={2} fill={accent} />
          <rect x={x + w - 8} y={y + 2} width={6} height={2} fill={accent} />
          <rect x={x + 2} y={y + h - 4} width={6} height={2} fill={accent} />
          <rect x={x + w - 8} y={y + h - 4} width={6} height={2} fill={accent} />
          {anim && (
            <rect x={x} y={y} width={w} height={h} fill="none" stroke={accent} strokeWidth={1} opacity={0.5}>
              <animate attributeName="opacity" values="0.2;0.75;0.2" dur="1.8s" repeatCount="indefinite" />
            </rect>
          )}
        </g>
      )}
      {children}
    </g>
  );
}

// ============================================================================
// Pro-03: AI 编辑器接力与 GitHub 存档（9 幅场景）
// ============================================================================

/** 1. Pro-03 主沙盘：四象限（Bolt→本地IDE、三工位接力、.gitignore防盗门、GitHub时光树） */
function Pro03IllustrationScene({ frameIndex, animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  const allLit = frameIndex === undefined || frameIndex === 4;
  const q0 = allLit || frameIndex === 0;
  const q1 = allLit || frameIndex === 1;
  const q2 = allLit || frameIndex === 2;
  const q3 = allLit || frameIndex === 3;

  return (
    <svg
      viewBox="0 0 320 178"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={320} h={178} bg="#0b1220" grid="#17233a" />

      {/* 象限间中心串联管道 */}
      <rect x={156} y={48} width={8} height={4} fill={allLit ? '#38bdf8' : '#334155'} />
      <rect x={156} y={128} width={8} height={4} fill={allLit ? '#10b981' : '#334155'} />
      <rect x={78} y={87} width={4} height={6} fill={allLit ? '#f59e0b' : '#334155'} />
      <rect x={238} y={87} width={4} height={6} fill={allLit ? '#a855f7' : '#334155'} />

      {/* Q0 左上 (中心 80,50): Bolt 沙箱打包进本地目录 */}
      <QuadrantSlot x={6} y={8} w={148} h={78} active={q0} accent="#38bdf8" anim={anim}>
        <g>
          {/* 左侧云端原型盒 */}
          <PixelPanel x={16} y={24} w={42} h={42} fill="#172554" border="#38bdf8" headerColor="#1d4ed8" />
          <rect x={24} y={40} width={26} height={4} fill="#93c5fd" />
          <rect x={24} y={48} width={18} height={4} fill="#60a5fa" />
          <rect x={24} y={56} width={22} height={4} fill="#38bdf8" />
          {/* 移动中的代码包裹 */}
          <rect x={68} y={41} width={16} height={14} fill="#fbbf24" />
          <rect x={70} y={43} width={12} height={2} fill="#fef3c7" />
          <rect x={75} y={41} width={2} height={14} fill="#b45309" />
          {anim && (
            <rect x={66} y={44} width={4} height={4} fill="#38bdf8">
              <animate attributeName="x" values="60;90;60" dur="1.6s" repeatCount="indefinite" />
            </rect>
          )}
          {/* 右侧本地文件夹工作台 */}
          <rect x={96} y={28} width={20} height={6} fill="#0284c7" />
          <PixelPanel x={96} y={34} w={46} h={34} fill="#0f172a" border="#38bdf8" />
          <PixelBadge x={103} y={44} w={32} h={14} text="IDE" bg="#0369a1" border="#7dd3fc" fontSize={8} />
        </g>
      </QuadrantSlot>

      {/* Q1 右上 (中心 240,50): Kiro / Cursor / Antigravity 三工位接力 */}
      <QuadrantSlot x={166} y={8} w={148} h={78} active={q1} accent="#a855f7" anim={anim}>
        <g>
          {/* 工位 1: Kiro 规格勾卡 */}
          <PixelPanel x={174} y={22} w={38} h={48} fill="#2e1065" border="#a855f7" headerColor="#6b21a8" />
          <rect x={180} y={37} width={6} height={6} fill="#22c55e" />
          <rect x={189} y={39} width={18} height={3} fill="#e9d5ff" />
          <rect x={180} y={47} width={6} height={6} fill="#22c55e" />
          <rect x={189} y={49} width={16} height={3} fill="#d8b4fe" />
          <PixelBadge x={177} y={56} w={32} h={10} text="KIRO" bg="#581c87" border="#c084fc" fontSize={6} />

          {/* 工位 2: Cursor 精细局部 Diff */}
          <PixelPanel x={221} y={22} w={38} h={48} fill="#0c4a6e" border="#38bdf8" headerColor="#0369a1" />
          <rect x={226} y={37} width={22} height={3} fill="#64748b" />
          <rect x={226} y={43} width={26} height={4} fill="#22c55e" />
          <rect x={226} y={50} width={18} height={3} fill="#64748b" />
          <PixelBadge x={223} y={56} w={34} h={10} text="CUR" bg="#075985" border="#7dd3fc" fontSize={6} />

          {/* 工位 3: Antigravity 真浏览器验收 */}
          <PixelPanel x={268} y={22} w={38} h={48} fill="#064e3b" border="#10b981" headerColor="#047857" />
          <rect x={274} y={38} width={26} height={14} fill="#0f172a" />
          <PixelBadge x={279} y={40} w={16} h={10} text="✓" bg="#16a34a" border="#86efac" fontSize={7} />
          <PixelBadge x={271} y={56} w={32} h={10} text="AGY" bg="#065f46" border="#6ee7b7" fontSize={6} />

          {/* 接力流动光点 */}
          <rect x={213} y={44} width={7} height={3} fill="#c084fc" />
          <rect x={260} y={44} width={7} height={3} fill="#38bdf8" />
          {anim && (
            <rect x={190} y={16} width={6} height={4} fill="#fde047">
              <animate attributeName="x" values="190;238;284;190" dur="2.1s" repeatCount="indefinite" />
            </rect>
          )}
        </g>
      </QuadrantSlot>

      {/* Q2 左下 (中心 80,130): .gitignore 防盗铁门拦住 .env 与爬虫 */}
      <QuadrantSlot x={6} y={92} w={148} h={78} active={q2} accent="#f59e0b" anim={anim}>
        <g>
          {/* 左侧本地钥匙与爬虫阻止 */}
          <PixelPanel x={14} y={108} w={46} h={48} fill="#1e293b" border="#f59e0b" />
          <PixelKey x={20} y={115} color="#fbbf24" highlight="#fef08a" />
          <PixelBadge x={18} y={133} w={38} h={14} text=".env" bg="#78350f" border="#fcd34d" fontSize={7} />
          {/* 红色爬虫从右企图偷窃被挡 */}
          <rect x={118} y={138} width={12} height={10} fill="#ef4444" />
          <rect x={115} y={141} width={3} height={4} fill="#fca5a5" />
          <rect x={130} y={141} width={3} height={4} fill="#fca5a5" />
          <rect x={120} y={141} width={2} height={2} fill="#fef08a" />
          <rect x={126} y={141} width={2} height={2} fill="#fef08a" />
          <PixelBadge x={112} y={114} w={30} h={13} text="✕" bg="#991b1b" border="#fca5a5" fontSize={8} />
          {anim && (
            <rect x={102} y={141} width={10} height={3} fill="#ef4444">
              <animate attributeName="x" values="112;92;112" dur="1.1s" repeatCount="indefinite" />
            </rect>
          )}
          {/* 中央 .gitignore 红黄警卫铁门 */}
          <rect x={70} y={102} width={18} height={60} fill="#334155" />
          <rect x={72} y={104} width={14} height={56} fill="#0f172a" />
          <rect x={74} y={106} width={2} height={52} fill="#f59e0b" />
          <rect x={79} y={106} width={2} height={52} fill="#f59e0b" />
          <rect x={84} y={106} width={2} height={52} fill="#f59e0b" />
          <PixelBadge x={64} y={124} w={30} h={13} text="GIT" bg="#b45309" border="#fde68a" fontSize={7} />
        </g>
      </QuadrantSlot>

      {/* Q3 右下 (中心 240,130): GitHub 时光树与云端保险箱 */}
      <QuadrantSlot x={166} y={92} w={148} h={78} active={q3} accent="#10b981" anim={anim}>
        <g>
          {/* 时光树横轴节点 */}
          <rect x={180} y={134} width={90} height={4} fill="#10b981" />
          <rect x={180} y={128} width={14} height={14} fill="#059669" />
          <PixelBadge x={177} y={145} w={20} h={11} text="v1" bg="#064e3b" border="#34d399" fontSize={6} />
          <rect x={214} y={128} width={14} height={14} fill="#10b981" />
          <PixelBadge x={211} y={145} w={20} h={11} text="v2" bg="#065f46" border="#6ee7b7" fontSize={6} />
          <rect x={248} y={128} width={14} height={14} fill="#34d399" />
          <PixelBadge x={245} y={145} w={20} h={11} text="v3" bg="#047857" border="#a7f3d0" fontSize={6} />

          {/* 上方试错分支与回滚弧线 */}
          <rect x={222} y={110} width={4} height={18} fill="#f43f5e" />
          <rect x={222} y={106} width={28} height={4} fill="#f43f5e" />
          <PixelBadge x={246} y={100} w={18} h={12} text="✕" bg="#9f1239" border="#fda4af" fontSize={7} />
          {anim && (
            <rect x={240} y={114} width={5} height={5} fill="#38bdf8">
              <animate attributeName="x" values="244;218;244" dur="1.4s" repeatCount="indefinite" />
              <animate attributeName="y" values="108;132;108" dur="1.4s" repeatCount="indefinite" />
            </rect>
          )}

          {/* 右侧云端保险箱 */}
          <PixelCloud x={274} y={106} color="#34d399" shade="#059669" />
          <PixelPanel x={276} y={126} w={30} h={28} fill="#064e3b" border="#6ee7b7" />
          <PixelLock x={285} y={132} locked color="#fbbf24" />
        </g>
      </QuadrantSlot>

      {/* 第五幕中心联动枢纽 */}
      <g>
        <rect x={144} y={77} width={32} height={24} fill={allLit ? '#0284c7' : '#1e293b'} />
        <rect x={146} y={79} width={28} height={20} fill="#0f172a" />
        <PixelBadge
          x={148}
          y={82}
          w={24}
          h={14}
          text="GIT"
          bg={allLit ? '#059669' : '#334155'}
          border={allLit ? '#6ee7b7' : '#64748b'}
          fontSize={7}
        />
        {allLit && anim && (
          <g>
            <rect x={80} y={48} width={5} height={5} fill="#fde047">
              <animateMotion path="M 0 0 L 160 0 L 160 80 L 0 80 Z" dur="3.6s" repeatCount="indefinite" />
            </rect>
            <rect x={158} y={88} width={4} height={4} fill="#38bdf8">
              <animate attributeName="opacity" values="0.3;1;0.3" dur="1.1s" repeatCount="indefinite" />
            </rect>
          </g>
        )}
      </g>
    </svg>
  );
}

/** 2. Pro-03 Case 1 Before: 没建 Git 存档，AI 改坏支付按钮导致白屏与 Ctrl+Z 失效 */
function Pro03Case1BeforeScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#17111a" grid="#2a1c2e" />

      {/* 顶部空 Git 存档槽位 */}
      <rect x={82} y={18} width={44} height={28} fill="#1f1726" stroke="#ef4444" strokeDasharray="3 2" strokeWidth={1.5} />
      <PixelBadge x={88} y={24} w={32} h={14} text="0 GIT" bg="#7f1d1d" border="#fca5a5" fontSize={6} />

      {/* 左侧编辑器面板 + 失效的 Ctrl+Z 键盘键 */}
      <PixelPanel x={14} y={22} w={80} h={118} fill="#1e293b" border="#64748b" headerColor="#334155" />
      <rect x={22} y={42} width={54} height={5} fill="#94a3b8" />
      <rect x={22} y={52} width={42} height={5} fill="#64748b" />
      <rect x={22} y={62} width={62} height={8} fill="#ef4444" opacity={0.85} />
      <rect x={22} y={74} width={50} height={8} fill="#f97316" opacity={0.85} />
      <rect x={22} y={88} width={38} height={5} fill="#475569" />

      {/* Ctrl+Z 按键闪烁失效 */}
      <PixelPanel x={22} y={110} w={64} h={22} fill="#334155" border="#ef4444" />
      <PixelBadge x={25} y={114} w={42} h={13} text="CTRL+Z" bg="#450a0a" border="#f87171" fontSize={6} />
      <PixelBadge x={70} y={114} w={13} h={13} text="✕" bg="#dc2626" border="#fecaca" fontSize={7} />
      {anim && (
        <rect x={22} y={110} width={64} height={22} fill="#ef4444" opacity={0.2}>
          <animate attributeName="opacity" values="0;0.4;0" dur="0.9s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 断裂红烟连接线 */}
      <rect x={95} y={70} width={8} height={4} fill="#ef4444" />
      <rect x={107} y={76} width={8} height={4} fill="#f97316" />
      {anim && (
        <rect x={101} y={64} width={4} height={4} fill="#fde047">
          <animate attributeName="y" values="66;54;66" dur="0.7s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.2;1" dur="0.7s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 右侧惨白碎裂白屏窗口 */}
      <PixelPanel x={118} y={18} w={108} h={124} fill="#f8fafc" border="#ef4444" headerColor="#991b1b" />
      {/* 像素白屏裂痕 */}
      <rect x={160} y={32} width={3} height={18} fill="#64748b" />
      <rect x={163} y={48} width={12} height={3} fill="#64748b" />
      <rect x={172} y={51} width={3} height={24} fill="#64748b" />
      <rect x={144} y={56} width={18} height={3} fill="#94a3b8" />
      {/* 炸裂红叹号 */}
      <rect x={166} y={62} width={12} height={22} fill="#ef4444" />
      <rect x={170} y={65} width={4} height={10} fill="#fef2f2" />
      <rect x={170} y={78} width={4} height={4} fill="#fef2f2" />

      {/* 底部崩裂的支付按钮残骸 */}
      <rect x={136} y={102} width={34} height={22} fill="#cbd5e1" />
      <rect x={174} y={106} width={36} height={20} fill="#fca5a5" />
      <PixelBadge x={178} y={109} w={28} h={13} text="✕" bg="#b91c1c" border="#fecaca" fontSize={8} />
    </svg>
  );
}

/** 3. Pro-03 Case 1 After: Git Commit 节点树 + 10 秒读档复活，支付按钮绿灯上线 */
function Pro03Case1AfterScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#0a1622" grid="#13293d" />

      {/* 上部 Git Commit 时光轨道 */}
      <PixelPanel x={12} y={14} w={216} h={64} fill="#0f1e2e" border="#10b981" />
      <rect x={30} y={46} width={158} height={4} fill="#10b981" />

      {/* 节点 v1, v2, v3 */}
      <rect x={34} y={38} width={16} height={16} fill="#059669" />
      <PixelBadge x={31} y={58} w={22} h={12} text="v1" bg="#064e3b" border="#34d399" fontSize={6} />

      <rect x={98} y={38} width={16} height={16} fill="#10b981" />
      <PixelBadge x={95} y={58} w={22} h={12} text="v2" bg="#065f46" border="#6ee7b7" fontSize={6} />

      {/* 分支试错改歪被拦截回滚 */}
      <rect x={136} y={24} width={4} height={22} fill="#f43f5e" />
      <rect x={136} y={22} width={34} height={4} fill="#f43f5e" />
      <PixelBadge x={166} y={18} w={18} h={13} text="✕" bg="#9f1239" border="#fda4af" fontSize={7} />

      {/* 从坏分支回滚到 v2 绿灯 */}
      <rect x={116} y={28} width={18} height={3} fill="#38bdf8" />
      <rect x={112} y={31} width={4} height={8} fill="#38bdf8" />
      {anim && (
        <rect x={156} y={21} width={6} height={6} fill="#38bdf8">
          <animate attributeName="x" values="160;104;160" dur="1.7s" repeatCount="indefinite" />
          <animate attributeName="y" values="21;42;21" dur="1.7s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 右侧云端 GitHub 保险箱 */}
      <PixelCloud x={190} y={26} color="#34d399" shade="#059669" />
      <PixelLock x={200} y={46} locked color="#fbbf24" />

      {/* 左下终端回退命令条 */}
      <PixelPanel x={14} y={88} w={98} h={58} fill="#0f172a" border="#38bdf8" headerColor="#0369a1" />
      <PixelBadge x={24} y={108} w={34} h={14} text="GIT" bg="#0284c7" border="#bae6fd" fontSize={7} />
      <rect x={64} y={111} width={38} height={4} fill="#38bdf8" />
      <rect x={24} y={128} width={78} height={6} fill="#10b981" />
      {anim && (
        <rect x={24} y={128} width={22} height={6} fill="#bef264">
          <animate attributeName="x" values="24;80;24" dur="1.4s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 右下完整复活的网页与亮绿支付按钮 */}
      <PixelPanel x={124} y={88} w={102} h={58} fill="#1e293b" border="#22c55e" headerColor="#15803d" />
      <rect x={134} y={105} width={52} height={8} fill="#334155" />
      <rect x={134} y={117} width={38} height={6} fill="#475569" />
      <PixelBadge x={178} y={115} w={38} h={20} text="✓" bg="#16a34a" border="#86efac" fontSize={10} />
      {anim && (
        <rect x={178} y={115} width={38} height={20} fill="#86efac" opacity={0.15}>
          <animate attributeName="opacity" values="0.05;0.35;0.05" dur="1.3s" repeatCount="indefinite" />
        </rect>
      )}
    </svg>
  );
}

/** 4. Pro-03 Case 2 Before: 对话框一口气塞 400 字需求，AI 漏项还把已有页面改乱 */
function Pro03Case2BeforeScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#1a1218" grid="#2d1d29" />

      {/* 左侧塞满密密麻麻需求砖块的超载对话框 */}
      <PixelPanel x={12} y={18} w={92} h={124} fill="#1f2937" border="#f59e0b" headerColor="#b45309" />
      <rect x={20} y={36} width={76} height={6} fill="#fbbf24" />
      <rect x={20} y={46} width={68} height={6} fill="#f59e0b" />
      <rect x={20} y={56} width={74} height={6} fill="#fb923c" />
      <rect x={20} y={66} width={76} height={6} fill="#ef4444" />
      <rect x={20} y={76} width={64} height={6} fill="#f87171" />
      <rect x={20} y={86} width={74} height={6} fill="#fb923c" />
      <rect x={20} y={96} width={70} height={6} fill="#f59e0b" />
      <rect x={20} y={106} width={52} height={6} fill="#ef4444" />
      <PixelBadge x={20} y={118} w={74} h={16} text="400+ !" bg="#7f1d1d" border="#fca5a5" fontSize={7} />

      {/* 乱射出的冲突红线 */}
      <rect x={106} y={48} width={14} height={3} fill="#ef4444" />
      <rect x={106} y={80} width={14} height={3} fill="#f59e0b" />
      <rect x={106} y={112} width={14} height={3} fill="#ef4444" />
      {anim && (
        <rect x={106} y={64} width={6} height={6} fill="#fca5a5">
          <animate attributeName="x" values="104;122;104" dur="0.8s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 右侧改乱错位的记账页面 */}
      <PixelPanel x={122} y={18} w={106} h={124} fill="#1e293b" border="#ef4444" headerColor="#991b1b" />
      {/* 歪斜互相压盖的卡片 */}
      <rect x={132} y={36} width={52} height={24} fill="#475569" />
      <rect x={162} y={46} width={56} height={26} fill="#f59e0b" opacity={0.85} />
      <rect x={144} y={60} width={44} height={18} fill="#ef4444" opacity={0.9} />
      {/* 漏掉的筛选按钮变成虚线红叉 */}
      <rect x={130} y={102} width={40} height={28} fill="#0f172a" stroke="#ef4444" strokeDasharray="3 2" strokeWidth={1.5} />
      <PixelBadge x={136} y={109} w={28} h={14} text="✕" bg="#991b1b" border="#fecaca" fontSize={8} />
      {/* 溢出的统计柱 */}
      <rect x={184} y={96} width={14} height={48} fill="#ef4444" />
      <rect x={204} y={88} width={14} height={56} fill="#f97316" />
    </svg>
  );
}

/** 5. Pro-03 Case 2 After: Kiro 拆勾 + Cursor 精细局部修 + Antigravity 验货推 GitHub */
function Pro03Case2AfterScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#0a1524" grid="#162742" />

      {/* 工位 1: Kiro 规格拆小钩子 */}
      <PixelPanel x={12} y={16} w={62} h={74} fill="#2e1065" border="#a855f7" headerColor="#7e22ce" />
      <rect x={18} y={34} width={8} height={8} fill="#22c55e" />
      <rect x={30} y={36} width={36} height={4} fill="#e9d5ff" />
      <rect x={18} y={46} width={8} height={8} fill="#22c55e" />
      <rect x={30} y={48} width={32} height={4} fill="#d8b4fe" />
      <rect x={18} y={58} width={8} height={8} fill="#a855f7" />
      <rect x={30} y={60} width={28} height={4} fill="#c084fc" />
      <PixelBadge x={21} y={72} w={44} h={12} text="KIRO" bg="#581c87" border="#d8b4fe" fontSize={7} />

      {/* 流水线箭头 1->2 */}
      <rect x={76} y={50} width={12} height={4} fill="#a855f7" />

      {/* 工位 2: Cursor 行内精准 Diff 局部修改 */}
      <PixelPanel x={89} y={16} w={62} h={74} fill="#082f49" border="#38bdf8" headerColor="#0369a1" />
      <rect x={95} y={34} width={44} height={4} fill="#64748b" />
      <rect x={95} y={42} width={50} height={6} fill="#16a34a" />
      <rect x={95} y={52} width={48} height={6} fill="#ef4444" opacity={0.65} />
      <rect x={95} y={62} width={38} height={4} fill="#64748b" />
      <PixelBadge x={97} y={72} w={46} h={12} text="CURSOR" bg="#0c4a6e" border="#7dd3fc" fontSize={6} />

      {/* 流水线箭头 2->3 */}
      <rect x={153} y={50} width={12} height={4} fill="#38bdf8" />

      {/* 工位 3: Antigravity 真浏览器点击验货 */}
      <PixelPanel x={166} y={16} w={62} h={74} fill="#022c22" border="#10b981" headerColor="#047857" />
      <rect x={173} y={34} width={48} height={30} fill="#0f172a" />
      <rect x={178} y={39} width={18} height={7} fill="#38bdf8" />
      <PixelBadge x={198} y={39} w={18} h={12} text="✓" bg="#16a34a" border="#86efac" fontSize={7} />
      <PixelBadge x={178} y={72} w={38} h={12} text="AGY" bg="#065f46" border="#6ee7b7" fontSize={7} />

      {anim && (
        <rect x={40} y={10} width={6} height={4} fill="#fde047">
          <animate attributeName="x" values="40;118;194;40" dur="2.2s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 下半部：左侧整洁运行结果 + 右侧推上 GitHub 云库 */}
      <PixelPanel x={14} y={102} w={106} h={46} fill="#1e293b" border="#10b981" />
      <rect x={22} y={110} width={22} height={9} fill="#38bdf8" />
      <rect x={48} y={110} width={22} height={9} fill="#a855f7" />
      <rect x={22} y={124} width={48} height={16} fill="#0f172a" />
      <rect x={76} y={110} width={36} height={30} fill="#065f46" />
      <rect x={80} y={124} width={8} height={14} fill="#34d399" />
      <rect x={92} y={116} width={8} height={22} fill="#6ee7b7" />
      <rect x={104} y={120} width={6} height={18} fill="#10b981" />

      {/* 传送带推上 GitHub */}
      <rect x={124} y={124} width={34} height={4} fill="#22c55e" />
      {anim && (
        <rect x={126} y={123} width={6} height={6} fill="#86efac">
          <animate attributeName="x" values="124;156;124" dur="1.2s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelPanel x={162} y={102} w={64} h={46} fill="#064e3b" border="#34d399" />
      <PixelCloud x={178} y={106} color="#34d399" shade="#059669" />
      <PixelBadge x={172} y={127} w={44} h={14} text="GIT ✓" bg="#047857" border="#a7f3d0" fontSize={7} />
    </svg>
  );
}

/** 6. Pro-03 Compare 1: 文件夹复制备份灾难 vs Git 精确存档连接部署 */
function Pro03Compare1Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      {/* 左区：暖红踩坑 (0..98) */}
      <rect x={0} y={0} width={98} height={200} fill="#220f16" />
      <rect x={16} y={0} width={1} height={200} fill="#3f1722" opacity={0.5} />
      <rect x={48} y={0} width={1} height={200} fill="#3f1722" opacity={0.5} />
      <rect x={80} y={0} width={1} height={200} fill="#3f1722" opacity={0.5} />

      {/* 混乱堆叠的“最终版”文件夹 */}
      <rect x={16} y={32} width={38} height={26} fill="#9a3412" />
      <rect x={16} y={27} width={16} height={5} fill="#c2410c" />
      <rect x={30} y={48} width={42} height={28} fill="#b91c1c" />
      <rect x={30} y={43} width={18} height={5} fill="#dc2626" />
      <rect x={20} y={68} width={44} height={28} fill="#dc2626" />
      <rect x={20} y={63} width={20} height={5} fill="#ef4444" />
      <rect x={40} y={84} width={44} height={28} fill="#991b1b" />
      <PixelBadge x={44} y={92} w={36} h={13} text="v99?" bg="#450a0a" border="#fca5a5" fontSize={7} />
      {anim && (
        <rect x={42} y={82} width={40} height={28} fill="none" stroke="#fca5a5" strokeWidth={1}>
          <animate attributeName="opacity" values="0.2;0.9;0.2" dur="1s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 硬盘爆红条 & 叉 */}
      <PixelPanel x={14} y={128} w={70} h={20} fill="#1f1215" border="#ef4444" />
      <rect x={18} y={133} width={62} height={10} fill="#ef4444" />
      <PixelBadge x={34} y={158} w={30} h={16} text="✕" bg="#b91c1c" border="#fecaca" fontSize={10} />

      {/* 中间分界线 */}
      <rect x={98} y={0} width={4} height={200} fill="#0f172a" />
      <rect x={99} y={0} width={2} height={200} fill="#475569" />

      {/* 右区：翠绿稳妥 (102..200) */}
      <rect x={102} y={0} width={98} height={200} fill="#091c19" />
      <rect x={128} y={0} width={1} height={200} fill="#113831" opacity={0.5} />
      <rect x={164} y={0} width={1} height={200} fill="#113831" opacity={0.5} />

      {/* 顶部 .gitignore 绿盾牌 */}
      <PixelBadge x={122} y={24} w={58} h={16} text="GIT" bg="#065f46" border="#34d399" fontSize={8} />

      {/* 垂直精确节点提交树 */}
      <rect x={149} y={44} width={4} height={92} fill="#10b981" />
      <rect x={135} y={54} width={32} height={16} fill="#064e3b" />
      <PixelBadge x={137} y={55} w={28} h={14} text="v1" bg="#059669" border="#6ee7b7" fontSize={7} />
      <rect x={135} y={82} width={32} height={16} fill="#064e3b" />
      <PixelBadge x={137} y={83} w={28} h={14} text="v2" bg="#10b981" border="#a7f3d0" fontSize={7} />
      <rect x={135} y={110} width={32} height={16} fill="#064e3b" />
      <PixelBadge x={137} y={111} w={28} h={14} text="v3" bg="#059669" border="#6ee7b7" fontSize={7} />

      {anim && (
        <rect x={148} y={46} width={6} height={6} fill="#bef264">
          <animate attributeName="y" values="56;118;56" dur="2s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 底部云部署串联与绿勾 */}
      <PixelCloud x={135} y={140} color="#34d399" shade="#059669" />
      <PixelBadge x={136} y={164} w={30} h={16} text="✓" bg="#15803d" border="#86efac" fontSize={10} />
    </svg>
  );
}

/** 7. Pro-03 Compare 2: 漏配 .gitignore 导致 .env 密钥推上公开库被盗刷 vs 铁门防盗 */
function Pro03Compare2Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      {/* 左区：暖红踩坑 */}
      <rect x={0} y={0} width={98} height={200} fill="#230e15" />

      {/* 敞开的公开仓库门 */}
      <PixelCloud x={32} y={20} color="#f87171" shade="#b91c1c" />
      <rect x={24} y={42} width={50} height={20} fill="#7f1d1d" />
      <rect x={28} y={45} width={42} height={14} fill="#0f172a" />
      {/* 无阻拦传送出 .env 钥匙 */}
      <PixelKey x={38} y={74} color="#fbbf24" highlight="#fef08a" />
      <PixelBadge x={28} y={90} w={42} h={14} text=".env" bg="#991b1b" border="#fca5a5" fontSize={7} />
      {anim && (
        <rect x={46} y={62} width={6} height={6} fill="#fbbf24">
          <animate attributeName="y" values="88;48;88" dur="1.1s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 爬虫小怪抢走密钥，额度归零炸红 */}
      <rect x={20} y={120} width={14} height={10} fill="#ef4444" />
      <rect x={23} y={123} width={2} height={2} fill="#fef08a" />
      <rect x={29} y={123} width={2} height={2} fill="#fef08a" />
      <rect x={64} y={120} width={14} height={10} fill="#ef4444" />
      <rect x={67} y={123} width={2} height={2} fill="#fef08a" />
      <rect x={73} y={123} width={2} height={2} fill="#fef08a" />

      <PixelPanel x={14} y={142} w={70} h={18} fill="#1f1215" border="#ef4444" />
      <rect x={18} y={146} width={62} height={10} fill="#7f1d1d" />
      <PixelBadge x={28} y={166} w={42} h={14} text="0$ ✕" bg="#b91c1c" border="#fecaca" fontSize={7} />

      {/* 分界线 */}
      <rect x={98} y={0} width={4} height={200} fill="#0f172a" />

      {/* 右区：翠绿稳妥 */}
      <rect x={102} y={0} width={98} height={200} fill="#081c18" />
      <PixelCloud x={135} y={20} color="#34d399" shade="#059669" />

      {/* 铁闸门 .gitignore */}
      <rect x={114} y={56} width={74} height={18} fill="#1e293b" />
      <rect x={118} y={58} width={66} height={14} fill="#0f172a" />
      <rect x={122} y={58} width={3} height={14} fill="#f59e0b" />
      <rect x={177} y={58} width={3} height={14} fill="#f59e0b" />
      <PixelBadge x={128} y={58} w={46} h={14} text="GIT" bg="#b45309" border="#fde68a" fontSize={7} />

      {/* .env 钥匙安稳留在本地金库内 */}
      <PixelPanel x={116} y={98} w={70} h={52} fill="#064e3b" border="#34d399" />
      <PixelKey x={124} y={108} color="#fbbf24" highlight="#fef08a" />
      <PixelLock x={162} y={107} locked color="#10b981" />
      <PixelBadge x={126} y={128} w={50} h={14} text=".env" bg="#022c22" border="#6ee7b7" fontSize={7} />
      {anim && (
        <rect x={148} y={84} width={6} height={6} fill="#fbbf24">
          <animate attributeName="y" values="94;78;94" dur="1.3s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelBadge x={136} y={164} w={30} h={16} text="✓" bg="#15803d" border="#86efac" fontSize={10} />
    </svg>
  );
}

/** 8. Pro-03 Study 1: Cursor & Kiro & Antigravity 现代本地 AI 编辑器接力阵营 */
function Pro03Study1Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={200} h={200} bg="#0d1526" grid="#182542" />

      {/* 上半区：三大专业工作台 */}
      {/* Kiro */}
      <PixelPanel x={12} y={20} w={52} h={74} fill="#2e1065" border="#a855f7" headerColor="#6b21a8" />
      <rect x={18} y={36} width={7} height={7} fill="#22c55e" />
      <rect x={28} y={38} width={28} height={4} fill="#e9d5ff" />
      <rect x={18} y={48} width={7} height={7} fill="#22c55e" />
      <rect x={28} y={50} width={24} height={4} fill="#d8b4fe" />
      <PixelBadge x={18} y={66} w={40} h={14} text="KIRO" bg="#581c87" border="#c084fc" fontSize={7} />

      {/* Cursor */}
      <PixelPanel x={74} y={20} w={52} h={74} fill="#0c4a6e" border="#38bdf8" headerColor="#0369a1" />
      <rect x={80} y={37} width={38} height={4} fill="#94a3b8" />
      <rect x={80} y={45} width={40} height={6} fill="#22c55e" />
      <rect x={80} y={55} width={30} height={4} fill="#94a3b8" />
      <PixelBadge x={80} y={66} w={40} h={14} text="CUR" bg="#075985" border="#7dd3fc" fontSize={7} />

      {/* Antigravity */}
      <PixelPanel x={136} y={20} w={52} h={74} fill="#064e3b" border="#10b981" headerColor="#047857" />
      <rect x={142} y={36} width={40} height={22} fill="#0f172a" />
      <PixelBadge x={152} y={40} w={20} h={13} text="✓" bg="#16a34a" border="#86efac" fontSize={8} />
      <PixelBadge x={142} y={66} w={40} h={14} text="AGY" bg="#065f46" border="#6ee7b7" fontSize={7} />

      {/* 连接线与动画粒子 */}
      <rect x={64} y={52} width={10} height={4} fill="#a855f7" />
      <rect x={126} y={52} width={10} height={4} fill="#38bdf8" />
      {anim && (
        <rect x={34} y={13} width={6} height={4} fill="#fde047">
          <animate attributeName="x" values="34;98;160;34" dur="2.1s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 汇聚箭头向下整理复杂工程 */}
      <rect x={98} y={98} width={4} height={20} fill="#38bdf8" />
      <rect x={92} y={114} width={16} height={4} fill="#38bdf8" />

      {/* 下半区：从混乱网页单框卡顿转为清晰全盘树 */}
      <PixelPanel x={16} y={124} w={168} h={58} fill="#1e293b" border="#ef4444" />
      <rect x={24} y={134} width={34} height={38} fill="#7f1d1d" />
      <PixelBadge x={27} y={146} w={28} h={14} text="✕" bg="#991b1b" border="#fca5a5" fontSize={8} />
      <rect x={66} y={148} width={18} height={4} fill="#38bdf8" />
      <rect x={92} y={134} width={84} height={38} fill="#064e3b" />
      <rect x={100} y={142} width={32} height={6} fill="#34d399" />
      <rect x={100} y={152} width={42} height={6} fill="#6ee7b7" />
      <PixelBadge x={148} y={145} w={22} h={16} text="✓" bg="#16a34a" border="#86efac" fontSize={9} />
    </svg>
  );
}

/** 9. Pro-03 Study 2: GitHub + Git 时光机与云端自动发车枢纽 */
function Pro03Study2Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={200} h={200} bg="#0a1622" grid="#14293d" />

      {/* 上中区：Commit 胶囊链通向右上 GitHub 云金库 */}
      <rect x={24} y={54} width={96} height={4} fill="#10b981" />
      <rect x={24} y={46} width={16} height={18} fill="#059669" />
      <PixelBadge x={20} y={68} w={24} h={12} text="v1" bg="#064e3b" border="#34d399" fontSize={6} />
      <rect x={60} y={46} width={16} height={18} fill="#10b981" />
      <PixelBadge x={56} y={68} w={24} h={12} text="v2" bg="#065f46" border="#6ee7b7" fontSize={6} />
      <rect x={96} y={46} width={16} height={18} fill="#34d399" />
      <PixelBadge x={92} y={68} w={24} h={12} text="v3" bg="#047857" border="#a7f3d0" fontSize={6} />

      {/* 右上 GitHub 云端金库 */}
      <PixelPanel x={126} y={18} w={60} h={66} fill="#064e3b" border="#34d399" />
      <PixelCloud x={140} y={24} color="#34d399" shade="#059669" />
      <PixelBadge x={135} y={48} w={42} h={16} text="GIT" bg="#047857" border="#6ee7b7" fontSize={8} />
      {anim && (
        <rect x={28} y={53} width={6} height={6} fill="#fde047">
          <animate attributeName="x" values="28;132;28" dur="2.2s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 左下：没备份的孤立电脑冒红火花 */}
      <PixelPanel x={14} y={120} w={66} h={58} fill="#1f1722" border="#ef4444" headerColor="#991b1b" />
      <rect x={24} y={138} width={46} height={24} fill="#450a0a" />
      <PixelBadge x={34} y={142} w={26} h={15} text="✕" bg="#b91c1c" border="#fecaca" fontSize={9} />

      {/* 右下：云端枢纽自动向下游部署传出通道 */}
      <rect x={154} y={84} width={4} height={36} fill="#38bdf8" />
      {anim && (
        <rect x={153} y={86} width={6} height={6} fill="#7dd3fc">
          <animate attributeName="y" values="86;118;86" dur="1.4s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelPanel x={112} y={120} w={74} h={58} fill="#0f2942" border="#38bdf8" headerColor="#0284c7" />
      <rect x={122} y={138} width={30} height={8} fill="#38bdf8" />
      <rect x={122} y={150} width={22} height={8} fill="#34d399" />
      <PixelBadge x={156} y={140} w={22} h={18} text="✓" bg="#16a34a" border="#86efac" fontSize={9} />
    </svg>
  );
}

// ============================================================================
// Pro-04: Supabase 数据库与 Cloudflare 存储（9 幅场景）
// ============================================================================

/** 10. Pro-04 主沙盘：四象限（Mock肥皂泡、Supabase+RLS、Cloudflare R2、URL串联密钥锁后端） */
function Pro04IllustrationScene({ frameIndex, animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  const allLit = frameIndex === undefined || frameIndex === 4;
  const q0 = allLit || frameIndex === 0;
  const q1 = allLit || frameIndex === 1;
  const q2 = allLit || frameIndex === 2;
  const q3 = allLit || frameIndex === 3;

  return (
    <svg
      viewBox="0 0 320 178"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={320} h={178} bg="#09131e" grid="#132338" />

      {/* 象限串联线 */}
      <rect x={156} y={48} width={8} height={4} fill={allLit ? '#10b981' : '#334155'} />
      <rect x={156} y={128} width={8} height={4} fill={allLit ? '#f59e0b' : '#334155'} />
      <rect x={78} y={87} width={4} height={6} fill={allLit ? '#f59e0b' : '#334155'} />
      <rect x={238} y={87} width={4} height={6} fill={allLit ? '#38bdf8' : '#334155'} />

      {/* Q0 左上 (中心 80,50): 按 F5 就破灭的 Mock 肥皂泡 */}
      <QuadrantSlot x={6} y={8} w={148} h={78} active={q0} accent="#f43f5e" anim={anim}>
        <g>
          <PixelPanel x={16} y={20} w={74} h={54} fill="#1f1726" border="#f43f5e" headerColor="#be123c" />
          <PixelBadge x={24} y={36} w={24} h={14} text="F5" bg="#9f1239" border="#fda4af" fontSize={7} />
          <rect x={54} y={38} width={28} height={4} fill="#fda4af" opacity={0.45} />
          <rect x={54} y={46} width={22} height={4} fill="#fda4af" opacity={0.3} />
          {/* 破灭的肥皂泡 */}
          <rect x={102} y={26} width={20} height={20} fill="none" stroke="#fda4af" strokeDasharray="3 2" strokeWidth={1.5} />
          <rect x={128} y={44} width={16} height={16} fill="none" stroke="#fb7185" strokeDasharray="2 2" strokeWidth={1.5} />
          <PixelBadge x={104} y={56} w={36} h={14} text="[]" bg="#881337" border="#fecdd3" fontSize={7} />
          {anim && (
            <rect x={109} y={33} width={6} height={6} fill="#fda4af">
              <animate attributeName="opacity" values="0.9;0.1;0.9" dur="1.2s" repeatCount="indefinite" />
            </rect>
          )}
        </g>
      </QuadrantSlot>

      {/* Q1 右上 (中心 240,50): Supabase 翡翠 Postgres 柜 + RLS 工牌锁 */}
      <QuadrantSlot x={166} y={8} w={148} h={78} active={q1} accent="#10b981" anim={anim}>
        <g>
          <PixelPanel x={176} y={18} w={86} h={58} fill="#052e23" border="#10b981" headerColor="#047857" />
          <rect x={182} y={33} width={50} height={6} fill="#34d399" />
          <rect x={182} y={43} width={50} height={6} fill="#10b981" />
          <rect x={182} y={53} width={50} height={6} fill="#059669" />
          <PixelLock x={238} y={30} locked color="#fbbf24" />
          <PixelLock x={238} y={48} locked color="#34d399" />
          <PixelBadge x={270} y={26} w={36} h={15} text="RLS" bg="#065f46" border="#6ee7b7" fontSize={7} />
          <PixelBadge x={270} y={48} w={36} h={15} text="SQL" bg="#064e3b" border="#34d399" fontSize={7} />
          {anim && (
            <rect x={182} y={33} width={10} height={6} fill="#fef08a" opacity={0.6}>
              <animate attributeName="x" values="182;222;182" dur="1.6s" repeatCount="indefinite" />
            </rect>
          )}
        </g>
      </QuadrantSlot>

      {/* Q2 左下 (中心 80,130): Cloudflare R2 橙金恒温大仓库 */}
      <QuadrantSlot x={6} y={92} w={148} h={78} active={q2} accent="#f59e0b" anim={anim}>
        <g>
          {/* 像素图片方块传向 R2 大仓 */}
          <PixelPanel x={16} y={114} w={34} h={34} fill="#1e293b" border="#38bdf8" />
          <rect x={22} y={128} width={8} height={12} fill="#22c55e" />
          <rect x={30} y={124} width={12} height={16} fill="#38bdf8" />
          <rect x={36} y={118} width={6} height={6} fill="#fde047" />
          <rect x={54} y={129} width={16} height={4} fill="#f59e0b" />
          {anim && (
            <rect x={54} y={128} width={6} height={6} fill="#fde047">
              <animate attributeName="x" values="52;74;52" dur="1.3s" repeatCount="indefinite" />
            </rect>
          )}
          {/* R2 大仓库 */}
          <PixelPanel x={76} y={106} w={68} h={52} fill="#451a03" border="#f59e0b" headerColor="#b45309" />
          <PixelBadge x={92} y={122} w={36} h={16} text="R2" bg="#d97706" border="#fde68a" fontSize={8} />
          <PixelBadge x={88} y={141} w={44} h={11} text="CDN 0$" bg="#78350f" border="#fcd34d" fontSize={6} />
        </g>
      </QuadrantSlot>

      {/* Q3 右下 (中心 240,130): 表只存短 URL + 密钥死守后端 */}
      <QuadrantSlot x={166} y={92} w={148} h={78} active={q3} accent="#38bdf8" anim={anim}>
        <g>
          {/* 轻量表行只留短 URL */}
          <PixelPanel x={176} y={108} w={74} h={48} fill="#0f2942" border="#38bdf8" headerColor="#0284c7" />
          <rect x={182} y={125} width={22} height={5} fill="#93c5fd" />
          <PixelBadge x={208} y={121} w={36} h={12} text="URL" bg="#0369a1" border="#bae6fd" fontSize={7} />
          <rect x={182} y={139} width={22} height={5} fill="#34d399" />
          <PixelBadge x={208} y={136} w={36} h={12} text="✓" bg="#15803d" border="#86efac" fontSize={7} />

          {/* 密钥守在后端隔离墙内 */}
          <PixelPanel x={260} y={106} w={46} h={52} fill="#1f1726" border="#ef4444" />
          <PixelKey x={266} y={114} color="#fbbf24" highlight="#fef08a" />
          <PixelBadge x={264} y={136} w={38} h={14} text="KEY" bg="#991b1b" border="#fca5a5" fontSize={7} />
        </g>
      </QuadrantSlot>

      {/* 第五幕中心联动枢纽：URL 牵线 */}
      <g>
        <rect x={142} y={77} width={36} height={24} fill={allLit ? '#0284c7' : '#1e293b'} />
        <rect x={144} y={79} width={32} height={20} fill="#0f172a" />
        <PixelBadge
          x={146}
          y={82}
          w={28}
          h={14}
          text="URL"
          bg={allLit ? '#d97706' : '#334155'}
          border={allLit ? '#fde68a' : '#64748b'}
          fontSize={7}
        />
        {allLit && anim && (
          <rect x={80} y={128} width={6} height={6} fill="#38bdf8">
            <animateMotion path="M 0 0 L 0 -80 L 160 -80 L 160 0 Z" dur="3.6s" repeatCount="indefinite" />
          </rect>
        )}
      </g>
    </svg>
  );
}

/** 11. Pro-04 Case 1 Before: 本地假数组一按 F5 刷新全蒸发，换手机只剩出厂默认 */
function Pro04Case1BeforeScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#1a1119" grid="#2e1b2c" />

      {/* 左侧浏览器：用户写了新笔记 + 上方 F5 按键 */}
      <PixelBadge x={40} y={18} w={42} h={18} text="F5" bg="#dc2626" border="#fecaca" fontSize={9} />
      <PixelPanel x={14} y={42} w={92} h={98} fill="#1e293b" border="#f43f5e" headerColor="#9f1239" />
      <rect x={22} y={60} width={76} height={16} fill="#334155" />
      <rect x={26} y={64} width={44} height={4} fill="#cbd5e1" />
      <rect x={22} y={82} width={76} height={16} fill="#334155" />
      <rect x={26} y={86} width={52} height={4} fill="#cbd5e1" />
      <rect x={22} y={104} width={76} height={18} fill="#fbbf24" opacity={0.28} />
      <PixelBadge x={26} y={107} w={48} h={12} text="MOCK" bg="#92400e" border="#fde68a" fontSize={6} />

      {/* 刷新蒸发连接线 */}
      <rect x={110} y={84} width={14} height={4} fill="#f43f5e" />
      {anim && (
        <rect x={112} y={76} width={6} height={6} fill="#fda4af">
          <animate attributeName="y" values="82;48;82" dur="1.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.1;1" dur="1.2s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 右侧换手机屏幕：笔记泡沫破灭，回归出厂空/默认 */}
      <PixelPanel x={130} y={20} w={94} h={124} fill="#0f172a" border="#ef4444" headerColor="#7f1d1d" />
      {/* 破裂泡泡 */}
      <rect x={146} y={42} width={28} height={24} fill="none" stroke="#fda4af" strokeDasharray="3 2" strokeWidth={1.5} />
      <rect x={180} y={54} width={26} height={20} fill="none" stroke="#fb7185" strokeDasharray="2 2" strokeWidth={1.5} />
      {anim && (
        <rect x={156} y={50} width={8} height={8} fill="#fb7185">
          <animate attributeName="opacity" values="0.85;0.1;0.85" dur="1s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelBadge x={148} y={82} w={58} h={15} text="EMPTY []" bg="#450a0a" border="#fca5a5" fontSize={7} />
      <PixelBadge x={156} y={110} w={42} h={18} text="✕" bg="#b91c1c" border="#fecaca" fontSize={10} />
    </svg>
  );
}

/** 12. Pro-04 Case 1 After: Supabase 真表 + RLS 隔离，多端实时同步 */
function Pro04Case1AfterScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#081816" grid="#102f2a" />

      {/* 上中：Supabase 翡翠真数据库 + RLS */}
      <PixelPanel x={44} y={12} w={152} h={66} fill="#052e23" border="#10b981" headerColor="#047857" />
      <PixelBadge x={52} y={28} w={30} h={13} text="SQL" bg="#064e3b" border="#6ee7b7" fontSize={7} />
      <PixelBadge x={88} y={28} w={32} h={13} text="RLS" bg="#065f46" border="#a7f3d0" fontSize={7} />
      {/* 业务员A 与 业务员B 行隔离 */}
      <rect x={52} y={46} width={104} height={10} fill="#0284c7" />
      <PixelLock x={164} y={44} locked color="#38bdf8" />
      <rect x={52} y={60} width={104} height={10} fill="#d97706" />
      <PixelLock x={164} y={58} locked color="#fbbf24" />

      {/* 双向同步数据线 */}
      <rect x={68} y={78} width={4} height={22} fill="#38bdf8" />
      <rect x={168} y={78} width={4} height={22} fill="#34d399" />
      {anim && (
        <g>
          <rect x={67} y={80} width={6} height={6} fill="#7dd3fc">
            <animate attributeName="y" values="80;96;80" dur="1.3s" repeatCount="indefinite" />
          </rect>
          <rect x={167} y={96} width={6} height={6} fill="#a7f3d0">
            <animate attributeName="y" values="96;80;96" dur="1.3s" repeatCount="indefinite" />
          </rect>
        </g>
      )}

      {/* 左下：业务员 A 电脑端实时同步 */}
      <PixelPanel x={14} y={98} w={92} h={50} fill="#0f2942" border="#38bdf8" headerColor="#0284c7" />
      <rect x={22} y={114} width={48} height={6} fill="#38bdf8" />
      <rect x={22} y={124} width={40} height={6} fill="#7dd3fc" />
      <PixelBadge x={76} y={116} w={22} h={18} text="✓" bg="#16a34a" border="#86efac" fontSize={9} />

      {/* 右下：同一业务员手机端实时同步，他人互不串门 */}
      <PixelPanel x={134} y={98} w={92} h={50} fill="#064e3b" border="#10b981" headerColor="#059669" />
      <rect x={142} y={114} width={48} height={6} fill="#34d399" />
      <rect x={142} y={124} width={40} height={6} fill="#6ee7b7" />
      <PixelBadge x={196} y={116} w={22} h={18} text="✓" bg="#16a34a" border="#86efac" fontSize={9} />
    </svg>
  );
}

/** 13. Pro-04 Case 2 Before: 原图爆红被刷万次，天价出库流量账单爆炸 */
function Pro04Case2BeforeScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#1d1115" grid="#331c23" />

      {/* 左上：高分辨作品集图库 */}
      <PixelPanel x={14} y={20} w={76} h={66} fill="#1e293b" border="#f59e0b" headerColor="#b45309" />
      <rect x={22} y={38} width={28} height={24} fill="#38bdf8" />
      <rect x={54} y={38} width={28} height={24} fill="#f59e0b" />
      <PixelBadge x={24} y={66} w={54} h={13} text="5MB x3" bg="#78350f" border="#fde68a" fontSize={6} />

      {/* 中间狂刷下载红色浪潮 */}
      <rect x={96} y={40} width={38} height={4} fill="#ef4444" />
      <rect x={96} y={54} width={46} height={4} fill="#f97316" />
      <rect x={96} y={68} width={38} height={4} fill="#ef4444" />
      {anim && (
        <rect x={96} y={52} width={8} height={8} fill="#fde047">
          <animate attributeName="x" values="94;142;94" dur="0.7s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 左下：卡死加载圈 */}
      <PixelPanel x={16} y={102} w={92} h={42} fill="#1f1722" border="#ef4444" />
      <rect x={28} y={114} width={18} height={18} fill="none" stroke="#f87171" strokeDasharray="5 3" strokeWidth={2} />
      <PixelBadge x={54} y={115} w={46} h={15} text="SLOW" bg="#7f1d1d" border="#fca5a5" fontSize={7} />

      {/* 右侧：红爆流量计费柱 + 账单爆表 */}
      <PixelPanel x={150} y={16} w={78} h={128} fill="#2a1017" border="#ef4444" headerColor="#991b1b" />
      <rect x={168} y={34} width={18} height={52} fill="#ef4444" />
      <rect x={192} y={42} width={18} height={44} fill="#f97316" />
      {anim && (
        <rect x={168} y={34} width={18} height={14} fill="#fef08a">
          <animate attributeName="opacity" values="0.2;0.85;0.2" dur="0.6s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelBadge x={158} y={96} w={62} h={18} text="$$$" bg="#b91c1c" border="#fecaca" fontSize={9} />
      <PixelBadge x={172} y={120} w={34} h={16} text="✕" bg="#7f1d1d" border="#fca5a5" fontSize={9} />
    </svg>
  );
}

/** 14. Pro-04 Case 2 After: 限时预签名直传 R2 + CDN 加速 + Supabase 仅存短 URL，账单接近零 */
function Pro04Case2AfterScene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={240} h={160} bg="#091620" grid="#142b3d" />

      {/* 左上：前端上传 + 限时 60s 通行证直传 */}
      <PixelPanel x={12} y={18} w={62} h={58} fill="#1e293b" border="#38bdf8" />
      <rect x={20} y={26} width={22} height={20} fill="#38bdf8" />
      <PixelBadge x={46} y={24} w={24} h={13} text="60s" bg="#b45309" border="#fde68a" fontSize={6} />
      <PixelBadge x={18} y={52} w={50} h={14} text="PUT" bg="#0369a1" border="#bae6fd" fontSize={7} />

      {/* 中上：Cloudflare R2 橙金仓库 */}
      <rect x={76} y={44} width={14} height={4} fill="#f59e0b" />
      {anim && (
        <rect x={76} y={43} width={6} height={6} fill="#fde047">
          <animate attributeName="x" values="74;94;74" dur="1s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelPanel x={92} y={16} w={64} h={62} fill="#451a03" border="#f59e0b" headerColor="#d97706" />
      <PixelBadge x={106} y={32} w={36} h={18} text="R2" bg="#b45309" border="#fde68a" fontSize={9} />
      <PixelBadge x={101} y={55} w={46} h={14} text="S3" bg="#78350f" border="#fcd34d" fontSize={7} />

      {/* 右上：CDN 全球边缘加速派图 */}
      <rect x={158} y={44} width={12} height={4} fill="#22c55e" />
      <PixelPanel x={172} y={16} w={56} h={62} fill="#064e3b" border="#10b981" headerColor="#059669" />
      <PixelBadge x={180} y={32} w={40} h={15} text="CDN" bg="#047857" border="#6ee7b7" fontSize={8} />
      <PixelBadge x={186} y={52} w={28} h={16} text="✓" bg="#16a34a" border="#86efac" fontSize={9} />

      {/* 左下：Supabase 表里只存短短 URL */}
      <PixelPanel x={14} y={96} w={110} h={50} fill="#052e23" border="#10b981" headerColor="#047857" />
      <rect x={22} y={114} width={44} height={6} fill="#34d399" />
      <PixelBadge x={72} y={110} w={44} h={14} text="URL" bg="#0284c7" border="#bae6fd" fontSize={7} />
      <rect x={22} y={128} width={44} height={6} fill="#10b981" />
      <PixelBadge x={72} y={126} w={44} h={14} text="URL" bg="#0284c7" border="#bae6fd" fontSize={7} />

      {/* 右下：百 GB 流量账单依然几乎为零 */}
      <PixelPanel x={136} y={96} w={92} h={50} fill="#0f2942" border="#22c55e" />
      <rect x={144} y={132} width={34} height={6} fill="#22c55e" />
      <PixelBadge x={144} y={108} w={42} h={16} text="0$" bg="#15803d" border="#86efac" fontSize={8} />
      <PixelBadge x={194} y={110} w={26} h={20} text="✓" bg="#16a34a" border="#bbf7d0" fontSize={10} />
    </svg>
  );
}

/** 15. Pro-04 Compare 1: 关掉 RLS 与前端放超级密钥 F12 偷光 vs 必开 RLS 死守后端 */
function Pro04Compare1Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      {/* 左区：暖红踩坑 (0..98) */}
      <rect x={0} y={0} width={98} height={200} fill="#240e16" />

      {/* 关掉的破锁 + 暴露在前端的 KEY */}
      <PixelPanel x={14} y={24} w={70} h={48} fill="#1f1215" border="#ef4444" />
      <PixelLock x={22} y={32} locked={false} color="#ef4444" shackleColor="#fca5a5" />
      <PixelBadge x={42} y={34} w={36} h={14} text="OFF" bg="#991b1b" border="#fecaca" fontSize={7} />

      {/* 超级密钥裸露在前端代码里 */}
      <PixelPanel x={14} y={82} w={70} h={34} fill="#450a0a" border="#f59e0b" />
      <PixelKey x={20} y={88} color="#fbbf24" highlight="#fef08a" />
      <PixelBadge x={44} y={88} w={34} h={14} text="KEY" bg="#b91c1c" border="#fecaca" fontSize={7} />

      {/* 黑客按 F12 直接吸光全库 */}
      <PixelBadge x={20} y={128} w={32} h={14} text="F12" bg="#991b1b" border="#fca5a5" fontSize={7} />
      <rect x={58} y={120} width={6} height={36} fill="#ef4444" />
      {anim && (
        <rect x={58} y={120} width={6} height={8} fill="#fef08a">
          <animate attributeName="y" values="118;152;118" dur="0.9s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelBadge x={34} y={164} w={30} h={16} text="✕" bg="#b91c1c" border="#fecaca" fontSize={10} />

      {/* 中间分界线 */}
      <rect x={98} y={0} width={4} height={200} fill="#0f172a" />

      {/* 右区：翠绿稳妥 (102..200) */}
      <rect x={102} y={0} width={98} height={200} fill="#081c18" />

      {/* 必开 RLS 铁门 */}
      <PixelPanel x={116} y={24} w={70} h={48} fill="#052e23" border="#10b981" />
      <PixelLock x={124} y={34} locked color="#10b981" />
      <PixelBadge x={144} y={36} w={36} h={14} text="RLS" bg="#065f46" border="#6ee7b7" fontSize={7} />

      {/* 超级 KEY 严锁后端，前端只拿 ANON */}
      <PixelPanel x={116} y={82} w={70} h={34} fill="#064e3b" border="#38bdf8" />
      <PixelKey x={122} y={88} color="#fbbf24" highlight="#fef08a" />
      <PixelBadge x={144} y={88} w={36} h={14} text=".env" bg="#047857" border="#a7f3d0" fontSize={6} />

      {/* 越权请求 403 被门拦截 */}
      <PixelBadge x={118} y={132} w={34} h={14} text="403" bg="#991b1b" border="#fca5a5" fontSize={7} />
      <rect x={156} y={126} width={4} height={28} fill="#10b981" />
      <PixelBadge x={164} y={132} w={20} h={14} text="✓" bg="#15803d" border="#86efac" fontSize={8} />
      {anim && (
        <rect x={150} y={136} width={6} height={6} fill="#f87171">
          <animate attributeName="x" values="146;154;146" dur="0.9s" repeatCount="indefinite" />
        </rect>
      )}
      <PixelBadge x={136} y={164} w={30} h={16} text="✓" bg="#15803d" border="#86efac" fontSize={10} />
    </svg>
  );
}

/** 16. Pro-04 Compare 2: Base64 巨石硬塞进表卡爆 vs R2 存文件表里只留短 URL */
function Pro04Compare2Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      {/* 左区：暖红踩坑 */}
      <rect x={0} y={0} width={98} height={200} fill="#230e15" />

      {/* Base64 像素巨石硬塞窄管道 */}
      <rect x={22} y={24} width={54} height={46} fill="#b91c1c" />
      <rect x={26} y={28} width={46} height={8} fill="#ef4444" />
      <PixelBadge x={28} y={42} w={42} h={15} text="B64!" bg="#450a0a" border="#fca5a5" fontSize={7} />

      {/* 被撑变形卡死的窄数据库管 */}
      <rect x={36} y={76} width={26} height={40} fill="#7f1d1d" />
      <rect x={22} y={90} width={54} height={16} fill="#ef4444" />
      {anim && (
        <rect x={44} y={70} width={10} height={10} fill="#fbbf24">
          <animate attributeName="y" values="68;82;68" dur="0.7s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 数据库 100% 爆红 */}
      <PixelPanel x={14} y={128} w={70} h={22} fill="#1f1215" border="#ef4444" />
      <rect x={18} y={133} width={62} height={12} fill="#ef4444" />
      <PixelBadge x={34} y={162} w={30} h={16} text="✕" bg="#b91c1c" border="#fecaca" fontSize={10} />

      {/* 中间分界线 */}
      <rect x={98} y={0} width={4} height={200} fill="#0f172a" />

      {/* 右区：翠绿稳妥 */}
      <rect x={102} y={0} width={98} height={200} fill="#081c18" />

      {/* 大文件分流直进 R2 仓库 */}
      <PixelPanel x={116} y={24} w={70} h={46} fill="#451a03" border="#f59e0b" headerColor="#b45309" />
      <PixelBadge x={130} y={42} w={42} h={16} text="R2" bg="#d97706" border="#fde68a" fontSize={8} />

      {/* 换出轻盈短链接 URL 丝滑入库 */}
      <rect x={149} y={74} width={4} height={44} fill="#38bdf8" />
      <PixelBadge x={128} y={88} w={46} h={15} text="URL" bg="#0284c7" border="#bae6fd" fontSize={7} />
      {anim && (
        <rect x={148} y={74} width={6} height={6} fill="#7dd3fc">
          <animate attributeName="y" values="74;118;74" dur="1.4s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 轻盈的 Supabase 绿表秒开 */}
      <PixelPanel x={116} y={122} w={70} h={28} fill="#052e23" border="#10b981" />
      <rect x={124} y={132} width={38} height={6} fill="#34d399" />
      <PixelBadge x={136} y={162} w={30} h={16} text="✓" bg="#15803d" border="#86efac" fontSize={10} />
    </svg>
  );
}

/** 17. Pro-04 Study 1: Supabase 一体化全栈 Postgres 后端大厦 */
function Pro04Study1Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={200} h={200} bg="#091815" grid="#112e27" />

      {/* 上半区：开箱即用的 Supabase 一体化全栈底座 */}
      <PixelPanel x={16} y={16} w={168} h={94} fill="#052e23" border="#10b981" headerColor="#047857" />

      {/* DB 模块 */}
      <PixelPanel x={24} y={36} w={44} h={64} fill="#064e3b" border="#34d399" />
      <rect x={30} y={46} width={32} height={6} fill="#34d399" />
      <rect x={30} y={56} width={32} height={6} fill="#10b981" />
      <PixelBadge x={30} y={74} w={32} h={14} text="DB" bg="#022c22" border="#6ee7b7" fontSize={7} />

      {/* 中间 AUTH + RLS 双核 */}
      <PixelPanel x={76} y={36} w={48} h={28} fill="#0f2942" border="#38bdf8" />
      <PixelBadge x={82} y={43} w={36} h={14} text="AUTH" bg="#0284c7" border="#bae6fd" fontSize={6} />

      <PixelPanel x={76} y={70} w={48} h={30} fill="#064e3b" border="#fbbf24" />
      <PixelBadge x={82} y={78} w={36} h={14} text="RLS" bg="#b45309" border="#fde68a" fontSize={7} />

      {/* 右侧自动吐出 API 接口 */}
      <PixelPanel x={132} y={36} w={44} h={64} fill="#064e3b" border="#34d399" />
      <PixelBadge x={138} y={46} w={32} h={14} text="API" bg="#059669" border="#a7f3d0" fontSize={7} />
      <PixelBadge x={141} y={72} w={26} h={16} text="✓" bg="#16a34a" border="#86efac" fontSize={9} />

      {anim && (
        <rect x={68} y={49} width={6} height={4} fill="#fde047">
          <animate attributeName="x" values="64;132;64" dur="1.8s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 下半区：散落手搓后端零件堆对比 */}
      <PixelPanel x={16} y={126} w={168} h={58} fill="#1f1722" border="#f59e0b" />
      <rect x={28} y={142} width={22} height={18} fill="#7f1d1d" />
      <rect x={58} y={150} width={26} height={14} fill="#9a3412" />
      <rect x={92} y={138} width={24} height={22} fill="#78350f" />
      <PixelBadge x={128} y={144} w={44} h={16} text="2 WKS?" bg="#991b1b" border="#fca5a5" fontSize={6} />
    </svg>
  );
}

/** 18. Pro-04 Study 2: Cloudflare R2 零出库费与全球边缘 CDN + Supabase 黄金搭档 */
function Pro04Study2Scene({ animate }: PixelSceneRenderProps) {
  const anim = animate !== false;
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-full w-full"
    >
      <PixelGridBg w={200} h={200} bg="#0b1422" grid="#16263d" />

      {/* 上半区：R2 大仓 + 全球 CDN 节点免出库费高速飞奔 */}
      <PixelPanel x={16} y={16} w={168} h={94} fill="#2d1806" border="#f59e0b" headerColor="#b45309" />
      <PixelPanel x={24} y={38} w={56} h={60} fill="#451a03" border="#fbbf24" />
      <PixelBadge x={34} y={48} w={36} h={16} text="R2" bg="#d97706" border="#fde68a" fontSize={8} />
      <PixelBadge x={32} y={70} w={40} h={14} text="0$" bg="#15803d" border="#86efac" fontSize={7} />

      {/* 边缘 CDN 加速节点 */}
      <rect x={82} y={64} width={22} height={4} fill="#38bdf8" />
      <PixelPanel x={108} y={38} w={68} h={60} fill="#0f2942" border="#38bdf8" />
      <PixelBadge x={118} y={46} w={48} h={14} text="CDN" bg="#0284c7" border="#bae6fd" fontSize={7} />
      <PixelBadge x={128} y={68} w={28} h={16} text="✓" bg="#16a34a" border="#86efac" fontSize={9} />
      {anim && (
        <rect x={82} y={63} width={6} height={6} fill="#7dd3fc">
          <animate attributeName="x" values="80;112;80" dur="1.2s" repeatCount="indefinite" />
        </rect>
      )}

      {/* 左下：传统存储出库收费站 */}
      <PixelPanel x={16} y={126} w={76} h={58} fill="#230e15" border="#ef4444" />
      <rect x={24} y={138} width={60} height={8} fill="#ef4444" />
      <PixelBadge x={30} y={154} w={48} h={16} text="$$$ ✕" bg="#991b1b" border="#fca5a5" fontSize={7} />

      {/* 右下：Supabase + R2 通过 URL 牵线黄金搭档 */}
      <PixelPanel x={104} y={126} w={80} h={58} fill="#052e23" border="#10b981" />
      <PixelBadge x={112} y={136} w={28} h={14} text="DB" bg="#047857" border="#6ee7b7" fontSize={7} />
      <rect x={142} y={142} width={10} height={3} fill="#fbbf24" />
      <PixelBadge x={154} y={136} w={24} h={14} text="R2" bg="#d97706" border="#fde68a" fontSize={7} />
      <PixelBadge x={118} y={158} w={52} h={15} text="URL ✓" bg="#0369a1" border="#bae6fd" fontSize={7} />
    </svg>
  );
}

export const PIXEL_SCENES_PRO_03_04: Readonly<Record<string, PixelSceneComponent>> = {
  '/learn/illustrations/pro-03-editor-github.webp': Pro03IllustrationScene,
  '/learn/cases/pro-03-editor-github/case-1-before.webp': Pro03Case1BeforeScene,
  '/learn/cases/pro-03-editor-github/case-1-after.webp': Pro03Case1AfterScene,
  '/learn/cases/pro-03-editor-github/case-2-before.webp': Pro03Case2BeforeScene,
  '/learn/cases/pro-03-editor-github/case-2-after.webp': Pro03Case2AfterScene,
  '/learn/cases/pro-03-editor-github/compare-1.webp': Pro03Compare1Scene,
  '/learn/cases/pro-03-editor-github/compare-2.webp': Pro03Compare2Scene,
  '/learn/cases/pro-03-editor-github/study-1.webp': Pro03Study1Scene,
  '/learn/cases/pro-03-editor-github/study-2.webp': Pro03Study2Scene,
  '/learn/illustrations/pro-04-data-storage.webp': Pro04IllustrationScene,
  '/learn/cases/pro-04-data-storage/case-1-before.webp': Pro04Case1BeforeScene,
  '/learn/cases/pro-04-data-storage/case-1-after.webp': Pro04Case1AfterScene,
  '/learn/cases/pro-04-data-storage/case-2-before.webp': Pro04Case2BeforeScene,
  '/learn/cases/pro-04-data-storage/case-2-after.webp': Pro04Case2AfterScene,
  '/learn/cases/pro-04-data-storage/compare-1.webp': Pro04Compare1Scene,
  '/learn/cases/pro-04-data-storage/compare-2.webp': Pro04Compare2Scene,
  '/learn/cases/pro-04-data-storage/study-1.webp': Pro04Study1Scene,
  '/learn/cases/pro-04-data-storage/study-2.webp': Pro04Study2Scene,
};
