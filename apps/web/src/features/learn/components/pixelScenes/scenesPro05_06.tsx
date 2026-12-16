import type { JSX, ReactNode } from 'react';

export interface PixelSceneRenderProps {
  frameIndex?: number;
  animate?: boolean;
}

export type PixelSceneComponent = (props: PixelSceneRenderProps) => JSX.Element;

const PALETTE = {
  bgDeep: '#0f172a',
  bgPanel: '#162033',
  bgGrid: '#1e293b',
  bgBad: '#2b1218',
  bgBadGrid: '#421922',
  bgGood: '#0d2923',
  bgGoodGrid: '#143d34',
  borderMuted: '#334155',
  borderBright: '#64748b',
  red: '#ef4444',
  redDark: '#991b1b',
  redLight: '#fca5a5',
  amber: '#f59e0b',
  amberDark: '#92400e',
  amberLight: '#fde68a',
  green: '#10b981',
  greenDark: '#065f46',
  greenLight: '#6ee7b7',
  teal: '#14b8a6',
  tealDark: '#115e59',
  tealLight: '#5eead4',
  blue: '#38bdf8',
  blueMid: '#0284c7',
  blueDark: '#0c4a6e',
  blueLight: '#bae6fd',
  slate: '#94a3b8',
  slateLight: '#e2e8f0',
  white: '#f8fafc',
  orange: '#f97316',
  orangeDark: '#9a3412',
} as const;

interface BadgeProps {
  x: number;
  y: number;
  text: string;
  bg?: string;
  fg?: string;
  border?: string;
  width?: number;
}

function renderBadge({
  x,
  y,
  text,
  bg = '#0f172a',
  fg = '#f8fafc',
  border = '#475569',
  width,
}: BadgeProps): JSX.Element {
  const w = width ?? Math.max(20, text.length * 6 + 8);
  const h = 12;
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill={border} />
      <rect x={x - w / 2 + 1} y={y - h / 2 + 1} width={w - 2} height={h - 2} fill={bg} />
      <text
        x={x}
        y={y + 3}
        fill={fg}
        fontSize="7"
        fontFamily="monospace"
        fontWeight="bold"
        textAnchor="middle"
      >
        {text}
      </text>
    </g>
  );
}

function renderLock(x: number, y: number, locked = true, animate = true): JSX.Element {
  const body = locked ? PALETTE.green : PALETTE.red;
  const hi = locked ? PALETTE.greenLight : PALETTE.redLight;
  const dark = locked ? PALETTE.greenDark : PALETTE.redDark;
  return (
    <g transform={`translate(${x}, ${y})`}>
      {locked ? (
        <path d="M3 6 V3 H4 V2 H8 V3 H9 V6 H7 V4 H5 V6 Z" fill={hi} />
      ) : (
        <path d="M2 5 V2 H3 V1 H7 V2 H8 V3 H6 V3 H4 V5 Z" fill={hi} />
      )}
      <rect x="1" y="6" width="10" height="8" fill={dark} />
      <rect x="2" y="7" width="8" height="6" fill={body} />
      <rect x="2" y="7" width="8" height="1" fill={hi} />
      <rect x="5" y="9" width="2" height="3" fill={PALETTE.bgDeep} />
      {animate && locked && (
        <rect x="2" y="7" width="2" height="2" fill={PALETTE.white} opacity="0.6">
          <animate attributeName="opacity" values="0.2;0.9;0.2" dur="1.8s" repeatCount="indefinite" />
        </rect>
      )}
    </g>
  );
}

function renderContainer({
  x,
  y,
  w = 34,
  h = 20,
  color = PALETTE.blueMid,
  hi = PALETTE.blue,
  dark = PALETTE.blueDark,
  tag,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: string;
  hi?: string;
  dark?: string;
  tag?: string;
}): JSX.Element {
  const ribs = [4, 9, 14, 19, 24, 29, 34, 39, 44, 49, 54, 59].filter((rx) => rx < w - 3);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={dark} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} fill={color} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={2} fill={hi} />
      {ribs.map((rx) => (
        <rect key={rx} x={x + rx} y={y + 4} width="2" height={h - 7} fill={dark} opacity="0.55" />
      ))}
      {tag &&
        renderBadge({
          x: x + w / 2,
          y: y + h / 2,
          text: tag,
          bg: PALETTE.bgDeep,
          fg: PALETTE.white,
          border: hi,
        })}
    </g>
  );
}

function renderWhale(x: number, y: number, animate = true): JSX.Element {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="4" y="8" width="28" height="10" fill={PALETTE.blueMid} />
      <rect x="6" y="6" width="22" height="2" fill={PALETTE.blue} />
      <rect x="6" y="16" width="24" height="3" fill={PALETTE.blueLight} />
      <rect x="0" y="5" width="6" height="4" fill={PALETTE.blueMid} />
      <rect x="0" y="3" width="3" height="2" fill={PALETTE.blue} />
      <rect x="4" y="3" width="3" height="2" fill={PALETTE.blue} />
      <rect x="26" y="11" width="2" height="2" fill={PALETTE.bgDeep} />
      <rect x="17" y="1" width="2" height="4" fill={PALETTE.tealLight} />
      <rect x="14" y="0" width="2" height="2" fill={PALETTE.blueLight} />
      <rect x="20" y="0" width="2" height="2" fill={PALETTE.blueLight} />
      {animate && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values={`${x} ${y};${x} ${y - 2};${x} ${y}`}
          dur="2.2s"
          repeatCount="indefinite"
        />
      )}
    </g>
  );
}

function renderCrawler(x: number, y: number, animate = true): JSX.Element {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="3" y="2" width="10" height="7" fill={PALETTE.redDark} />
      <rect x="4" y="3" width="8" height="5" fill={PALETTE.red} />
      <rect x="5" y="4" width="2" height="2" fill={PALETTE.amberLight} />
      <rect x="9" y="4" width="2" height="2" fill={PALETTE.amberLight} />
      <rect x="1" y="4" width="2" height="2" fill={PALETTE.red} />
      <rect x="13" y="4" width="2" height="2" fill={PALETTE.red} />
      <rect x="2" y="9" width="2" height="3" fill={PALETTE.red} />
      <rect x="6" y="9" width="2" height="3" fill={PALETTE.red} />
      <rect x="12" y="9" width="2" height="3" fill={PALETTE.red} />
      {animate && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values={`${x} ${y};${x + 2} ${y - 1};${x} ${y}`}
          dur="0.9s"
          repeatCount="indefinite"
        />
      )}
    </g>
  );
}

function renderGear(cx: number, cy: number, color: string = PALETTE.amber, dark: string = PALETTE.amberDark): JSX.Element {
  return (
    <g transform={`translate(${cx - 9}, ${cy - 9})`}>
      <rect x="7" y="0" width="4" height="18" fill={dark} />
      <rect x="0" y="7" width="18" height="4" fill={dark} />
      <rect x="3" y="3" width="12" height="12" fill={dark} />
      <rect x="4" y="4" width="10" height="10" fill={color} />
      <rect x="7" y="7" width="4" height="4" fill={PALETTE.bgDeep} />
    </g>
  );
}

function renderServerBox({
  x,
  y,
  w = 48,
  h = 62,
  border = PALETTE.borderBright,
  ledColor = PALETTE.green,
  tag,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  border?: string;
  ledColor?: string;
  tag?: string;
}): JSX.Element {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={PALETTE.bgDeep} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} fill={border} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill={PALETTE.bgPanel} />
      {[8, 20, 32].map((dy) => (
        <g key={dy}>
          <rect x={x + 6} y={y + dy} width={w - 12} height="8" fill={PALETTE.bgDeep} />
          <rect x={x + 8} y={y + dy + 2} width={Math.max(8, w - 24)} height="3" fill={PALETTE.borderMuted} />
          <rect x={x + w - 12} y={y + dy + 2} width="4" height="3" fill={ledColor} />
        </g>
      ))}
      {tag &&
        renderBadge({
          x: x + w / 2,
          y: y + h - 9,
          text: tag,
          bg: PALETTE.bgDeep,
          fg: PALETTE.white,
          border,
        })}
    </g>
  );
}

function renderBrowserCard({
  x,
  y,
  w = 56,
  h = 44,
  barColor = PALETTE.teal,
  screenColor = PALETTE.bgDeep,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  barColor?: string;
  screenColor?: string;
  children?: ReactNode;
}): JSX.Element {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={PALETTE.borderBright} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} fill={screenColor} />
      <rect x={x + 1} y={y + 1} width={w - 2} height="8" fill={barColor} />
      <rect x={x + 3} y={y + 3} width="3" height="3" fill={PALETTE.white} opacity="0.85" />
      <rect x={x + 8} y={y + 3} width="3" height="3" fill={PALETTE.white} opacity="0.55" />
      <rect x={x + 13} y={y + 3} width="3" height="3" fill={PALETTE.white} opacity="0.35" />
      {children}
    </g>
  );
}

function renderSmoke(x: number, y: number, animate = true): JSX.Element {
  return (
    <g>
      <rect x={x} y={y} width="8" height="6" fill={PALETTE.slate} opacity="0.65">
        {animate && (
          <animate attributeName="y" values={`${y};${y - 12};${y}`} dur="1.8s" repeatCount="indefinite" />
        )}
        {animate && (
          <animate attributeName="opacity" values="0.7;0.1;0.7" dur="1.8s" repeatCount="indefinite" />
        )}
      </rect>
      <rect x={x + 6} y={y - 6} width="10" height="7" fill={PALETTE.borderBright} opacity="0.55">
        {animate && (
          <animate attributeName="y" values={`${y - 6};${y - 18};${y - 6}`} dur="2.1s" repeatCount="indefinite" />
        )}
      </rect>
    </g>
  );
}

function renderBgGrid(
  id: string,
  w: number,
  h: number,
  bg: string = PALETTE.bgDeep,
  grid: string = PALETTE.bgGrid,
  step = 16,
): JSX.Element {
  return (
    <>
      <defs>
        <pattern id={id} width={step} height={step} patternUnits="userSpaceOnUse">
          <rect width={step} height={step} fill={bg} />
          <path d={`M ${step} 0 L 0 0 0 ${step}`} fill="none" stroke={grid} strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={w} height={h} fill={`url(#${id})`} />
    </>
  );
}

function renderQuadCard({
  x,
  y,
  w = 146,
  h = 76,
  active,
  accent,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  active: boolean;
  accent: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <g opacity={active ? 1 : 0.34}>
      <rect x={x} y={y} width={w} height={h} fill={active ? accent : PALETTE.borderMuted} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill={PALETTE.bgPanel} />
      <rect x={x + 2} y={y + 2} width={w - 4} height="3" fill={active ? accent : PALETTE.borderMuted} opacity="0.7" />
      {children}
    </g>
  );
}

function renderCompareSplitFrame({
  idPrefix,
  animate,
  leftChildren,
  rightChildren,
}: {
  idPrefix: string;
  animate: boolean;
  leftChildren: ReactNode;
  rightChildren: ReactNode;
}): JSX.Element {
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern id={`${idPrefix}-bad`} width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill={PALETTE.bgBad} />
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke={PALETTE.bgBadGrid} strokeWidth="1" />
        </pattern>
        <pattern id={`${idPrefix}-good`} width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill={PALETTE.bgGood} />
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke={PALETTE.bgGoodGrid} strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="98" height="200" fill={`url(#${idPrefix}-bad)`} />
      <rect x="102" y="0" width="98" height="200" fill={`url(#${idPrefix}-good)`} />
      <rect x="4" y="4" width="90" height="4" fill={PALETTE.red} />
      <rect x="106" y="4" width="90" height="4" fill={PALETTE.green} />
      {renderBadge({ x: 18, y: 18, text: '✕', bg: PALETTE.redDark, fg: PALETTE.white, border: PALETTE.red, width: 18 })}
      {renderBadge({ x: 182, y: 18, text: '✓', bg: PALETTE.greenDark, fg: PALETTE.white, border: PALETTE.green, width: 18 })}
      {leftChildren}
      {rightChildren}
      <rect x="98" y="0" width="4" height="200" fill={PALETTE.bgDeep} />
      <rect x="99" y="8" width="2" height="184" fill={PALETTE.slate} opacity="0.65" />
      <rect x="95" y="92" width="10" height="16" fill={PALETTE.bgDeep} />
      <rect x="96" y="93" width="8" height="14" fill={PALETTE.amber} />
      <rect x="98" y="95" width="4" height="10" fill={PALETTE.bgDeep} />
      {animate && (
        <rect x="99" y="16" width="2" height="12" fill={PALETTE.amberLight}>
          <animate attributeName="y" values="16;172;16" dur="2.6s" repeatCount="indefinite" />
        </rect>
      )}
    </svg>
  );
}

function renderStudySplitFrame({
  idPrefix,
  stageAccent,
  stageChildren,
  problemChildren,
}: {
  idPrefix: string;
  stageAccent: string;
  stageChildren: ReactNode;
  problemChildren: ReactNode;
}): JSX.Element {
  return (
    <svg
      viewBox="0 0 200 200"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid(idPrefix, 200, 200)}
      <rect x="10" y="12" width="180" height="106" fill={stageAccent} />
      <rect x="12" y="14" width="176" height="102" fill={PALETTE.bgPanel} />
      {stageChildren}
      <rect x="10" y="128" width="180" height="60" fill={PALETTE.redDark} />
      <rect x="12" y="130" width="176" height="56" fill={PALETTE.bgBad} />
      {problemChildren}
    </svg>
  );
}

/* ============================================================================
 * NODE 5: pro-05-deploy-netlify (9 scenes)
 * ========================================================================== */

function renderPro05Illustration({ frameIndex, animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  const activeMode = frameIndex === undefined ? 4 : frameIndex;
  const isAll = activeMode === 4;
  const isQuadActive = (idx: number): boolean => isAll || activeMode === idx;

  return (
    <svg
      viewBox="0 0 320 178"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p05-hero-grid', 320, 178)}

      {/* Q1 (center 80,50): Git Push -> Netlify Build */}
      {renderQuadCard({
        x: 7,
        y: 12,
        active: isQuadActive(0),
        accent: PALETTE.teal,
        children: (
          <>
            <rect x="18" y="28" width="28" height="24" fill={PALETTE.bgDeep} />
            <rect x="20" y="30" width="24" height="20" fill={PALETTE.slateLight} />
            <rect x="24" y="34" width="16" height="4" fill={PALETTE.bgDeep} />
            <rect x="24" y="40" width="10" height="4" fill={PALETTE.blueMid} />
            {renderBadge({ x: 32, y: 62, text: 'GIT', bg: PALETTE.bgDeep, fg: PALETTE.tealLight, border: PALETTE.teal })}

            <rect x="48" y="45" width="52" height="6" fill={PALETTE.borderMuted} />
            <rect x="48" y="47" width="52" height="2" fill={PALETTE.teal} />
            <rect x="64" y="35" width="12" height="10" fill={PALETTE.blue}>
              {shouldAnimate && (
                <animate attributeName="x" values="52;92;52" dur="2.2s" repeatCount="indefinite" />
              )}
            </rect>

            <polygon points="124,24 142,42 124,60 106,42" fill={PALETTE.tealDark} />
            <polygon points="124,28 138,42 124,56 110,42" fill={PALETTE.teal} />
            <rect x="120" y="38" width="8" height="8" fill={PALETTE.white} />
            {renderBadge({ x: 124, y: 68, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
          </>
        ),
      })}

      {/* Q2 (center 240,50): Cloud Storefront + HTTPS Lock */}
      {renderQuadCard({
        x: 167,
        y: 12,
        active: isQuadActive(1),
        accent: PALETTE.green,
        children: (
          <>
            {renderBrowserCard({
              x: 196,
              y: 24,
              w: 88,
              h: 52,
              barColor: PALETTE.greenDark,
              children: (
                <>
                  {[0, 12, 24, 36, 48, 60, 72].map((dx, i) => (
                    <rect
                      key={dx}
                      x={200 + dx}
                      y={35}
                      width="10"
                      height="6"
                      fill={i % 2 === 0 ? PALETTE.teal : PALETTE.white}
                    />
                  ))}
                  <rect x="206" y="46" width="32" height="22" fill={PALETTE.blueDark} />
                  <rect x="244" y="46" width="32" height="10" fill={PALETTE.green} />
                  <rect x="244" y="60" width="24" height="8" fill={PALETTE.slate} />
                </>
              ),
            })}
            {renderLock(176, 32, true, shouldAnimate)}
            {renderBadge({ x: 182, y: 56, text: 'TLS', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
            <rect x="292" y="34" width="6" height="6" fill={PALETTE.tealLight}>
              {shouldAnimate && (
                <animate attributeName="opacity" values="0.2;1;0.2" dur="1.4s" repeatCount="indefinite" />
              )}
            </rect>
            <rect x="300" y="30" width="4" height="14" fill={PALETTE.teal} opacity="0.6" />
          </>
        ),
      })}

      {/* Q3 (center 80,130): _redirects Railway Switch */}
      {renderQuadCard({
        x: 7,
        y: 92,
        active: isQuadActive(2),
        accent: PALETTE.blue,
        children: (
          <>
            <rect x="18" y="138" width="54" height="5" fill={PALETTE.blue} />
            <rect x="72" y="138" width="48" height="4" fill={PALETTE.redDark} opacity="0.7" />
            {renderBadge({ x: 134, y: 140, text: '404', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red })}
            <rect x="115" y="135" width="4" height="10" fill={PALETTE.red} />

            <polygon points="62,138 112,110 116,115 66,143" fill={PALETTE.green} />
            <rect x="112" y="108" width="32" height="6" fill={PALETTE.green} />
            {renderBadge({ x: 128, y: 102, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}

            <g>
              <rect x="26" y="126" width="22" height="12" fill={PALETTE.amber} />
              <rect x="28" y="128" width="8" height="5" fill={PALETTE.bgDeep} />
              <rect x="38" y="128" width="8" height="5" fill={PALETTE.bgDeep} />
              {shouldAnimate && (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0 0; 34 0; 76 -26; 34 0; 0 0"
                  dur="3.4s"
                  repeatCount="indefinite"
                />
              )}
            </g>
            {renderBadge({ x: 36, y: 156, text: '/ID', bg: PALETTE.bgDeep, fg: PALETTE.amberLight, border: PALETTE.amber })}
          </>
        ),
      })}

      {/* Q4 (center 240,130): ENV Vault + Atomic Rollback */}
      {renderQuadCard({
        x: 167,
        y: 92,
        active: isQuadActive(3),
        accent: PALETTE.amber,
        children: (
          <>
            <rect x="176" y="114" width="38" height="36" fill={PALETTE.amberDark} />
            <rect x="178" y="116" width="34" height="32" fill={PALETTE.amber} />
            <rect x="182" y="120" width="26" height="24" fill={PALETTE.bgDeep} />
            {renderBadge({ x: 195, y: 132, text: 'ENV', bg: PALETTE.bgPanel, fg: PALETTE.amberLight, border: PALETTE.amber })}

            <rect x="224" y="124" width="22" height="20" fill={PALETTE.greenDark} />
            {renderBadge({ x: 235, y: 134, text: 'V1', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight })}
            <rect x="252" y="124" width="22" height="20" fill={PALETTE.greenDark} />
            {renderBadge({ x: 263, y: 134, text: 'V2', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight })}
            <rect x="280" y="124" width="22" height="20" fill={PALETTE.redDark} />
            {renderBadge({ x: 291, y: 134, text: 'V3', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight })}

            <path d="M 291 120 V 108 H 263 V 120" fill="none" stroke={PALETTE.tealLight} strokeWidth="2" />
            <polygon points="260,118 266,118 263,123" fill={PALETTE.tealLight} />
            {shouldAnimate && (
              <rect x="260" y="107" width="6" height="4" fill={PALETTE.white}>
                <animate attributeName="x" values="288;260;288" dur="2.2s" repeatCount="indefinite" />
              </rect>
            )}
          </>
        ),
      })}

      {isAll && (
        <g>
          <path d="M 153 50 H 167" stroke={PALETTE.tealLight} strokeWidth="2" />
          <path d="M 80 88 V 92" stroke={PALETTE.blue} strokeWidth="2" />
          <path d="M 240 88 V 92" stroke={PALETTE.green} strokeWidth="2" />
          <path d="M 153 130 H 167" stroke={PALETTE.amber} strokeWidth="2" />
          <rect x="148" y="79" width="24" height="20" fill={PALETTE.bgDeep} />
          <polygon points="160,81 170,89 160,97 150,89" fill={PALETTE.teal} />
          <rect x="158" y="87" width="4" height="4" fill={PALETTE.white} />
          {shouldAnimate && (
            <rect x="157" y="86" width="6" height="6" fill={PALETTE.tealLight} opacity="0.5">
              <animate attributeName="opacity" values="0.2;0.9;0.2" dur="1.5s" repeatCount="indefinite" />
            </rect>
          )}
        </g>
      )}
    </svg>
  );
}

function renderPro05Case1Before({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p05-c1b-grid', 240, 160, PALETTE.bgBad, PALETTE.bgBadGrid)}

      {renderBrowserCard({
        x: 16,
        y: 30,
        w: 68,
        h: 52,
        barColor: PALETTE.amberDark,
        children: (
          <>
            <rect x="24" y="45" width="24" height="8" fill={PALETTE.slateLight} />
            <rect x="24" y="57" width="40" height="14" fill={PALETTE.amber} />
          </>
        ),
      })}
      <rect x="26" y="94" width="28" height="20" fill={PALETTE.amberDark} />
      <rect x="28" y="96" width="24" height="16" fill={PALETTE.amber} />
      <rect x="38" y="96" width="4" height="16" fill={PALETTE.bgDeep} />
      {renderBadge({ x: 40, y: 124, text: 'ZIP', bg: PALETTE.amberDark, fg: PALETTE.amberLight, border: PALETTE.amber })}

      <rect x="92" y="68" width="54" height="16" fill={PALETTE.bgDeep} />
      <rect x="92" y="70" width="54" height="12" fill={PALETTE.borderMuted} />
      {renderBadge({ x: 119, y: 56, text: 'FTP', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red })}

      <g>
        <rect x="114" y="74" width="8" height="6" fill={PALETTE.amber} />
        {shouldAnimate && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 6 38; 6 38"
            dur="1.6s"
            repeatCount="indefinite"
          />
        )}
      </g>
      {renderBadge({ x: 120, y: 118, text: '✕', bg: PALETTE.redDark, fg: PALETTE.white, border: PALETTE.red, width: 18 })}

      {renderBrowserCard({
        x: 156,
        y: 28,
        w: 70,
        h: 86,
        barColor: PALETTE.redDark,
        children: (
          <>
            <rect x="162" y="42" width="24" height="16" fill={PALETTE.red} />
            <rect x="192" y="42" width="26" height="26" fill={PALETTE.borderMuted} />
            <rect x="162" y="64" width="22" height="20" fill={PALETTE.bgBadGrid} />
            <path d="M 164 46 L 180 62 L 172 78 L 210 98" stroke={PALETTE.redLight} strokeWidth="2" fill="none" />
            {renderBadge({ x: 191, y: 96, text: 'ERR', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight })}
          </>
        ),
      })}
      <rect x="184" y="14" width="14" height="10" fill={PALETTE.red}>
        {shouldAnimate && (
          <animate attributeName="opacity" values="1;0.2;1" dur="0.8s" repeatCount="indefinite" />
        )}
      </rect>
      {renderBadge({ x: 191, y: 130, text: 'DOWN', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red })}
    </svg>
  );
}

function renderPro05Case1After({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p05-c1a-grid', 240, 160, PALETTE.bgGood, PALETTE.bgGoodGrid)}

      {renderBrowserCard({
        x: 14,
        y: 26,
        w: 62,
        h: 52,
        barColor: PALETTE.blueDark,
        children: (
          <>
            <rect x="20" y="40" width="30" height="4" fill={PALETTE.slate} />
            <rect x="20" y="48" width="20" height="4" fill={PALETTE.tealLight} />
            <rect x="20" y="56" width="38" height="12" fill={PALETTE.green} />
          </>
        ),
      })}
      <rect x="22" y="102" width="18" height="16" fill={PALETTE.white} />
      <rect x="40" y="105" width="5" height="9" fill={PALETTE.slateLight} />
      <rect x="24" y="104" width="14" height="4" fill={PALETTE.amber} />
      <rect x="27" y="92" width="2" height="7" fill={PALETTE.white} opacity="0.65">
        {shouldAnimate && (
          <animate attributeName="y" values="94;88;94" dur="1.8s" repeatCount="indefinite" />
        )}
      </rect>
      <rect x="33" y="90" width="2" height="8" fill={PALETTE.white} opacity="0.65">
        {shouldAnimate && (
          <animate attributeName="y" values="90;84;90" dur="2.1s" repeatCount="indefinite" />
        )}
      </rect>

      <rect x="80" y="66" width="36" height="8" fill={PALETTE.tealDark} />
      <rect x="80" y="68" width="36" height="4" fill={PALETTE.teal} />
      {renderBadge({ x: 98, y: 54, text: 'GIT', bg: PALETTE.bgDeep, fg: PALETTE.tealLight, border: PALETTE.teal })}

      <rect x="118" y="34" width="44" height="62" fill={PALETTE.bgPanel} />
      <rect x="120" y="36" width="40" height="58" fill={PALETTE.tealDark} />
      <polygon points="140,42 152,54 140,66 128,54" fill={PALETTE.teal} />
      {renderBadge({ x: 140, y: 80, text: '✓', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 22 })}

      <rect x="114" y="108" width="22" height="14" fill={PALETTE.borderMuted} />
      {renderBadge({ x: 125, y: 115, text: 'V1', bg: PALETTE.bgDeep, fg: PALETTE.slateLight, border: PALETTE.slate, width: 18 })}
      <rect x="142" y="108" width="22" height="14" fill={PALETTE.greenDark} />
      {renderBadge({ x: 153, y: 115, text: 'V2', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 18 })}

      <rect x="176" y="24" width="48" height="96" fill={PALETTE.borderBright} />
      <rect x="179" y="28" width="42" height="86" fill={PALETTE.bgDeep} />
      <rect x="183" y="36" width="34" height="18" fill={PALETTE.tealDark} />
      <rect x="183" y="60" width="34" height="16" fill={PALETTE.green} />
      {renderLock(194, 14, true, shouldAnimate)}
      {renderBadge({ x: 200, y: 100, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}

      {shouldAnimate && (
        <rect x="84" y="67" width="6" height="6" fill={PALETTE.white}>
          <animate attributeName="x" values="82;166;82" dur="2.2s" repeatCount="indefinite" />
        </rect>
      )}
    </svg>
  );
}

function renderPro05Case2Before({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p05-c2b-grid', 240, 160)}

      {renderBrowserCard({
        x: 16,
        y: 16,
        w: 66,
        h: 42,
        barColor: PALETTE.greenDark,
        children: (
          <>
            <rect x="22" y="29" width="24" height="6" fill={PALETTE.green} />
            <rect x="22" y="38" width="52" height="12" fill={PALETTE.tealDark} />
          </>
        ),
      })}
      {renderBadge({ x: 94, y: 37, text: '✓', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green, width: 18 })}

      <rect x="14" y="108" width="134" height="6" fill={PALETTE.borderBright} />
      <rect x="14" y="110" width="134" height="2" fill={PALETTE.blue} />

      <rect x="150" y="54" width="74" height="78" fill={PALETTE.redDark} />
      <rect x="154" y="58" width="66" height="70" fill={PALETTE.bgBad} />
      {renderBadge({ x: 187, y: 82, text: '404', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 38 })}
      {renderBadge({ x: 187, y: 106, text: '✕', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red, width: 20 })}

      <g>
        <rect x="64" y="92" width="38" height="16" fill={PALETTE.amber} />
        <rect x="68" y="95" width="10" height="6" fill={PALETTE.bgDeep} />
        {renderBadge({ x: 88, y: 82, text: '/123', bg: PALETTE.bgDeep, fg: PALETTE.amberLight, border: PALETTE.amber })}
        {shouldAnimate && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 44 0; 40 0; 0 0"
            dur="2.2s"
            repeatCount="indefinite"
          />
        )}
      </g>

      <rect x="144" y="88" width="6" height="6" fill={PALETTE.red}>
        {shouldAnimate && (
          <animate attributeName="opacity" values="0.1;1;0.1" dur="0.7s" repeatCount="indefinite" />
        )}
      </rect>
      <rect x="142" y="100" width="6" height="6" fill={PALETTE.amber} />
    </svg>
  );
}

function renderPro05Case2After({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p05-c2a-grid', 240, 160, PALETTE.bgGood, PALETTE.bgGoodGrid)}

      <rect x="14" y="106" width="76" height="6" fill={PALETTE.blue} />
      <rect x="90" y="108" width="54" height="4" fill={PALETTE.redDark} opacity="0.5" />
      {renderBadge({ x: 144, y: 128, text: '404', bg: PALETTE.bgDeep, fg: PALETTE.slate, border: PALETTE.redDark })}

      <polygon points="84,106 144,64 148,70 88,112" fill={PALETTE.green} />
      <rect x="144" y="64" width="24" height="6" fill={PALETTE.green} />

      <rect x="104" y="68" width="32" height="22" fill={PALETTE.bgPanel} />
      <rect x="106" y="70" width="28" height="18" fill={PALETTE.tealDark} />
      {renderBadge({ x: 120, y: 79, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}

      {renderBrowserCard({
        x: 162,
        y: 24,
        w: 66,
        h: 76,
        barColor: PALETTE.greenDark,
        children: (
          <>
            <rect x="168" y="38" width="54" height="12" fill={PALETTE.teal} />
            <rect x="168" y="56" width="32" height="8" fill={PALETTE.blueLight} />
            <rect x="168" y="68" width="54" height="16" fill={PALETTE.green} />
            {renderBadge({ x: 195, y: 88, text: '✓', bg: PALETTE.greenDark, fg: PALETTE.white, border: PALETTE.greenLight, width: 20 })}
          </>
        ),
      })}

      <g>
        <rect x="24" y="90" width="30" height="16" fill={PALETTE.blue} />
        <rect x="28" y="94" width="8" height="6" fill={PALETTE.white} />
        {renderBadge({ x: 39, y: 82, text: '/123', bg: PALETTE.bgDeep, fg: PALETTE.blueLight, border: PALETTE.blue })}
        {shouldAnimate && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 62 0; 118 -40; 62 0; 0 0"
            dur="3s"
            repeatCount="indefinite"
          />
        )}
      </g>
    </svg>
  );
}

function renderPro05Compare1({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderCompareSplitFrame({
    idPrefix: 'p05-cmp1',
    animate: shouldAnimate,
    leftChildren: (
      <g>
        <rect x="20" y="98" width="58" height="50" fill={PALETTE.bgDeep} />
        <rect x="22" y="100" width="54" height="46" fill={PALETTE.redDark} />
        {renderBadge({ x: 49, y: 114, text: 'GIT', bg: PALETTE.bgDeep, fg: PALETTE.redLight, border: PALETTE.red })}
        {renderBadge({ x: 49, y: 134, text: 'ENV', bg: PALETTE.amber, fg: PALETTE.bgDeep, border: PALETTE.amberLight })}

        {renderCrawler(41, 48, shouldAnimate)}
        <path d="M 49 66 V 98" stroke={PALETTE.redLight} strokeWidth="2" strokeDasharray="3 3" />
        {shouldAnimate && (
          <rect x="46" y="88" width="6" height="6" fill={PALETTE.amberLight}>
            <animate attributeName="y" values="98;64;98" dur="1.4s" repeatCount="indefinite" />
          </rect>
        )}
        {renderBadge({ x: 49, y: 172, text: 'LEAK', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight })}
      </g>
    ),
    rightChildren: (
      <g>
        <rect x="122" y="42" width="58" height="40" fill={PALETTE.bgDeep} />
        <rect x="124" y="44" width="54" height="36" fill={PALETTE.tealDark} />
        {renderBadge({ x: 151, y: 62, text: 'GIT', bg: PALETTE.bgDeep, fg: PALETTE.tealLight, border: PALETTE.teal })}

        <rect x="120" y="104" width="62" height="52" fill={PALETTE.greenDark} />
        <rect x="122" y="106" width="58" height="48" fill={PALETTE.bgPanel} />
        {renderLock(145, 112, true, shouldAnimate)}
        {renderBadge({ x: 151, y: 138, text: 'ENV', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}

        <path d="M 151 82 V 104" stroke={PALETTE.greenLight} strokeWidth="2" />
        {shouldAnimate && (
          <rect x="148" y="86" width="6" height="6" fill={PALETTE.greenLight}>
            <animate attributeName="y" values="102;82;102" dur="1.6s" repeatCount="indefinite" />
          </rect>
        )}
        {renderBadge({ x: 151, y: 172, text: 'SAFE', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
      </g>
    ),
  });
}

function renderPro05Compare2({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderCompareSplitFrame({
    idPrefix: 'p05-cmp2',
    animate: shouldAnimate,
    leftChildren: (
      <g>
        <rect x="20" y="124" width="56" height="30" fill={PALETTE.bgPanel} />
        {renderBadge({ x: 48, y: 139, text: 'PUSH', bg: PALETTE.amberDark, fg: PALETTE.amberLight, border: PALETTE.amber })}
        <path d="M 48 122 V 92" stroke={PALETTE.amber} strokeWidth="2" strokeDasharray="3 3" />

        <rect x="18" y="38" width="62" height="52" fill={PALETTE.redDark} />
        <rect x="20" y="40" width="58" height="48" fill={PALETTE.bgDeep} />
        {renderBadge({ x: 49, y: 56, text: 'WAIT', bg: PALETTE.amberDark, fg: PALETTE.amberLight, border: PALETTE.amber })}
        {renderBadge({ x: 49, y: 76, text: 'FAIL', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight })}
        {shouldAnimate && (
          <rect x="70" y="42" width="6" height="6" fill={PALETTE.red}>
            <animate attributeName="opacity" values="1;0.2;1" dur="0.7s" repeatCount="indefinite" />
          </rect>
        )}
        {renderBadge({ x: 49, y: 172, text: '404', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red })}
      </g>
    ),
    rightChildren: (
      <g>
        <rect x="122" y="110" width="58" height="44" fill={PALETTE.greenDark} />
        <rect x="124" y="112" width="54" height="40" fill={PALETTE.bgPanel} />
        {renderBadge({ x: 151, y: 124, text: 'BUILD', bg: PALETTE.bgDeep, fg: PALETTE.greenLight, border: PALETTE.green })}
        {renderBadge({ x: 151, y: 142, text: '✓', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 22 })}

        <path d="M 151 110 V 88" stroke={PALETTE.greenLight} strokeWidth="2" />
        <rect x="120" y="38" width="62" height="48" fill={PALETTE.tealDark} />
        <rect x="122" y="40" width="58" height="44" fill={PALETTE.bgPanel} />
        {renderBadge({ x: 151, y: 56, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
        {renderLock(145, 66, true, shouldAnimate)}
        {renderBadge({ x: 151, y: 172, text: 'OK', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
      </g>
    ),
  });
}

function renderPro05Study1({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderStudySplitFrame({
    idPrefix: 'p05-st1-grid',
    stageAccent: PALETTE.borderBright,
    stageChildren: (
      <g>
        <rect x="20" y="48" width="32" height="32" fill={PALETTE.blueDark} />
        {renderBadge({ x: 36, y: 64, text: 'GIT', bg: PALETTE.bgDeep, fg: PALETTE.blueLight, border: PALETTE.blue })}

        <path d="M 52 54 H 126" stroke={PALETTE.green} strokeWidth="3" />
        {renderBrowserCard({
          x: 128,
          y: 24,
          w: 52,
          h: 42,
          barColor: PALETTE.greenDark,
          children: (
            <>
              {renderLock(148, 38, true, shouldAnimate)}
              {renderBadge({ x: 154, y: 58, text: 'LIVE', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
            </>
          ),
        })}

        <path d="M 68 54 V 92 H 92" stroke={PALETTE.teal} strokeWidth="2" />
        {renderBrowserCard({
          x: 92,
          y: 74,
          w: 56,
          h: 34,
          barColor: PALETTE.tealDark,
          children: renderBadge({ x: 120, y: 96, text: 'PR', bg: PALETTE.bgDeep, fg: PALETTE.tealLight, border: PALETTE.teal }),
        })}

        {shouldAnimate && (
          <rect x="56" y="52" width="6" height="4" fill={PALETTE.white}>
            <animate attributeName="x" values="54;122;54" dur="2.2s" repeatCount="indefinite" />
          </rect>
        )}
      </g>
    ),
    problemChildren: (
      <g>
        {renderServerBox({ x: 24, y: 136, w: 44, h: 44, border: PALETTE.amberDark, ledColor: PALETTE.red, tag: 'VPS' })}
        {renderGear(100, 158, PALETTE.amber, PALETTE.amberDark)}
        {renderLock(132, 150, false, false)}
        {renderBadge({ x: 164, y: 158, text: 'MANUAL', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red })}
      </g>
    ),
  });
}

function renderPro05Study2({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderStudySplitFrame({
    idPrefix: 'p05-st2-grid',
    stageAccent: PALETTE.teal,
    stageChildren: (
      <g>
        <rect x="26" y="34" width="148" height="4" fill={PALETTE.borderBright} />
        <g>
          <polygon points="94,22 104,22 99,32" fill={PALETTE.greenLight} />
          {renderBadge({ x: 99, y: 20, text: 'LIVE', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
          {shouldAnimate && (
            <animateTransform
              attributeName="transform"
              type="translate"
              values="52 0; 0 0; 0 0; 52 0"
              dur="3.2s"
              repeatCount="indefinite"
            />
          )}
        </g>

        <rect x="24" y="48" width="42" height="54" fill={PALETTE.greenDark} />
        <rect x="26" y="50" width="38" height="50" fill={PALETTE.bgDeep} />
        {renderBadge({ x: 45, y: 66, text: 'V1', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
        {renderBadge({ x: 45, y: 86, text: '✓', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 18 })}

        <rect x="78" y="48" width="42" height="54" fill={PALETTE.green} />
        <rect x="80" y="50" width="38" height="50" fill={PALETTE.bgDeep} />
        {renderBadge({ x: 99, y: 66, text: 'V2', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight })}
        {renderBadge({ x: 99, y: 86, text: '✓', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 18 })}

        <rect x="132" y="48" width="42" height="54" fill={PALETTE.red} />
        <rect x="134" y="50" width="38" height="50" fill={PALETTE.bgBad} />
        {renderBadge({ x: 153, y: 66, text: 'V3', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red })}
        {renderBadge({ x: 153, y: 86, text: '✕', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 18 })}
      </g>
    ),
    problemChildren: (
      <g>
        <rect x="28" y="140" width="60" height="36" fill={PALETTE.greenDark} />
        <rect x="88" y="140" width="60" height="36" fill={PALETTE.redDark} />
        {renderBadge({ x: 118, y: 158, text: 'HALF', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight })}
        {renderBadge({ x: 168, y: 158, text: '✕', bg: PALETTE.redDark, fg: PALETTE.white, border: PALETTE.red, width: 18 })}
      </g>
    ),
  });
}

/* ============================================================================
 * NODE 6: pro-06-deploy-aliyun (9 scenes)
 * ========================================================================== */

function renderPro06Illustration({ frameIndex, animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  const activeMode = frameIndex === undefined ? 4 : frameIndex;
  const isAll = activeMode === 4;
  const isQuadActive = (idx: number): boolean => isAll || activeMode === idx;

  return (
    <svg
      viewBox="0 0 320 178"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p06-hero-grid', 320, 178)}

      {/* Q1 (center 80,50): Aliyun Security Group Wall (80/443 open, 8000 welded shut) */}
      {renderQuadCard({
        x: 7,
        y: 12,
        active: isQuadActive(0),
        accent: PALETTE.orange,
        children: (
          <>
            <rect x="64" y="16" width="22" height="66" fill={PALETTE.borderMuted} />
            <rect x="66" y="18" width="18" height="22" fill={PALETTE.greenDark} />
            {renderBadge({ x: 75, y: 29, text: '443', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 28 })}
            <rect x="66" y="50" width="18" height="24" fill={PALETTE.redDark} />
            {renderBadge({ x: 75, y: 62, text: '8000', bg: PALETTE.bgDeep, fg: PALETTE.redLight, border: PALETTE.red, width: 30 })}
            <path d="M 64 50 L 86 74 M 86 50 L 64 74" stroke={PALETTE.red} strokeWidth="2" />

            <path d="M 18 29 H 138" stroke={PALETTE.greenLight} strokeWidth="2" />
            {shouldAnimate && (
              <rect x="24" y="27" width="6" height="4" fill={PALETTE.white}>
                <animate attributeName="x" values="20;132;20" dur="2s" repeatCount="indefinite" />
              </rect>
            )}
            {renderCrawler(24, 54, shouldAnimate)}
            {renderBadge({ x: 120, y: 44, text: '80/443', bg: PALETTE.bgDeep, fg: PALETTE.greenLight, border: PALETTE.green })}
          </>
        ),
      })}

      {/* Q2 (center 240,50): Nginx / Caddy Reverse Proxy */}
      {renderQuadCard({
        x: 167,
        y: 12,
        active: isQuadActive(1),
        accent: PALETTE.teal,
        children: (
          <>
            {renderLock(176, 32, true, shouldAnimate)}
            <rect x="200" y="24" width="38" height="50" fill={PALETTE.tealDark} />
            <rect x="202" y="26" width="34" height="46" fill={PALETTE.bgDeep} />
            {renderBadge({ x: 219, y: 44, text: 'NGX', bg: PALETTE.teal, fg: PALETTE.bgDeep, border: PALETTE.tealLight })}
            {renderBadge({ x: 219, y: 60, text: 'TLS', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}

            <path d="M 238 38 H 264" stroke={PALETTE.greenLight} strokeWidth="2" />
            {renderBadge({ x: 286, y: 38, text: 'UI', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
            <path d="M 238 60 H 264" stroke={PALETTE.blue} strokeWidth="2" />
            {renderBadge({ x: 286, y: 60, text: 'API', bg: PALETTE.blueDark, fg: PALETTE.blueLight, border: PALETTE.blue })}
          </>
        ),
      })}

      {/* Q3 (center 80,130): Docker Whale + Container onto Aliyun ECS */}
      {renderQuadCard({
        x: 7,
        y: 92,
        active: isQuadActive(2),
        accent: PALETTE.blue,
        children: (
          <>
            {renderWhale(18, 134, shouldAnimate)}
            {renderContainer({ x: 22, y: 108, w: 42, h: 22, tag: 'APP' })}
            <path d="M 68 130 H 90" stroke={PALETTE.blueLight} strokeWidth="2" />
            <polygon points="88,126 94,130 88,134" fill={PALETTE.blueLight} />
            {renderServerBox({ x: 96, y: 102, w: 48, h: 58, border: PALETTE.orange, ledColor: PALETTE.green, tag: 'ECS' })}
          </>
        ),
      })}

      {/* Q4 (center 240,130): Host .env + /health Pulse + Restart Guard */}
      {renderQuadCard({
        x: 167,
        y: 92,
        active: isQuadActive(3),
        accent: PALETTE.green,
        children: (
          <>
            <rect x="176" y="114" width="36" height="40" fill={PALETTE.amberDark} />
            <rect x="178" y="116" width="32" height="36" fill={PALETTE.bgDeep} />
            {renderBadge({ x: 194, y: 128, text: 'ENV', bg: PALETTE.amber, fg: PALETTE.bgDeep, border: PALETTE.amberLight })}
            {renderBadge({ x: 194, y: 144, text: '600', bg: PALETTE.bgPanel, fg: PALETTE.amberLight, border: PALETTE.amberDark })}

            <rect x="224" y="108" width="78" height="48" fill={PALETTE.borderBright} />
            <rect x="226" y="110" width="74" height="44" fill={PALETTE.bgDeep} />
            <polyline
              points="230,132 244,132 250,118 256,144 262,126 268,132 294,132"
              fill="none"
              stroke={PALETTE.greenLight}
              strokeWidth="2"
            />
            {shouldAnimate && (
              <rect x="290" y="114" width="6" height="6" fill={PALETTE.green}>
                <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" repeatCount="indefinite" />
              </rect>
            )}
            {renderBadge({ x: 252, y: 146, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
          </>
        ),
      })}

      {isAll && (
        <g>
          <path d="M 153 50 H 167" stroke={PALETTE.tealLight} strokeWidth="2" />
          <path d="M 80 88 V 92" stroke={PALETTE.orange} strokeWidth="2" />
          <path d="M 240 88 V 92" stroke={PALETTE.green} strokeWidth="2" />
          <path d="M 153 130 H 167" stroke={PALETTE.blue} strokeWidth="2" />
          <rect x="148" y="79" width="24" height="20" fill={PALETTE.bgDeep} />
          <rect x="150" y="81" width="20" height="16" fill={PALETTE.orange} />
          <rect x="154" y="85" width="12" height="8" fill={PALETTE.bgDeep} />
        </g>
      )}
    </svg>
  );
}

function renderPro06Case1Before({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p06-c1b-grid', 240, 160, PALETTE.bgBad, PALETTE.bgBadGrid)}

      <rect x="14" y="18" width="68" height="46" fill={PALETTE.bgDeep} />
      <rect x="16" y="20" width="64" height="42" fill={PALETTE.bgPanel} />
      {[0, 6, 12, 18, 24, 30].map((dx, i) => (
        <rect key={dx} x={22 + dx} y={34 - (i % 3) * 4} width="4" height={10 + (i % 3) * 6} fill={PALETTE.blue} />
      ))}
      {renderBadge({ x: 48, y: 54, text: '10s ✕', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 38 })}

      <rect x="96" y="28" width="124" height="110" fill={PALETTE.borderMuted} />
      <rect x="98" y="30" width="120" height="106" fill={PALETTE.bgPanel} />
      {renderSmoke(138, 20, shouldAnimate)}
      {renderSmoke(168, 16, shouldAnimate)}

      {renderGear(136, 72, PALETTE.amber, PALETTE.amberDark)}
      {renderGear(154, 78, PALETTE.red, PALETTE.redDark)}
      {renderGear(178, 66, PALETTE.blue, PALETTE.blueDark)}

      <rect x="144" y="68" width="6" height="6" fill={PALETTE.amberLight}>
        {shouldAnimate && (
          <animate attributeName="opacity" values="0.2;1;0.2" dur="0.6s" repeatCount="indefinite" />
        )}
      </rect>
      {renderBadge({ x: 158, y: 114, text: 'CONFLICT', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red, width: 58 })}
      {renderBadge({ x: 202, y: 44, text: '✕', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 18 })}
    </svg>
  );
}

function renderPro06Case1After({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p06-c1a-grid', 240, 160, PALETTE.bgGood, PALETTE.bgGoodGrid)}

      {renderWhale(16, 96, shouldAnimate)}
      {renderContainer({ x: 20, y: 54, w: 68, h: 34, tag: 'DOCKER' })}
      <rect x="26" y="122" width="54" height="16" fill={PALETTE.amberDark} />
      {renderBadge({ x: 53, y: 130, text: 'ENV', bg: PALETTE.bgDeep, fg: PALETTE.amberLight, border: PALETTE.amber })}

      <path d="M 90 72 H 114" stroke={PALETTE.tealLight} strokeWidth="2" />
      <rect x="114" y="42" width="48" height="72" fill={PALETTE.tealDark} />
      <rect x="116" y="44" width="44" height="68" fill={PALETTE.bgPanel} />
      {renderLock(132, 48, true, shouldAnimate)}
      {renderBadge({ x: 138, y: 76, text: '443', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
      {renderBadge({ x: 138, y: 96, text: 'ECS', bg: PALETTE.orangeDark, fg: PALETTE.amberLight, border: PALETTE.orange })}

      <path d="M 164 72 H 178" stroke={PALETTE.greenLight} strokeWidth="2" />
      {renderBrowserCard({
        x: 178,
        y: 32,
        w: 50,
        h: 84,
        barColor: PALETTE.greenDark,
        children: (
          <>
            <rect x="184" y="46" width="38" height="8" fill={PALETTE.green} />
            <rect x="198" y="58" width="10" height="8" fill={PALETTE.blue} />
            <rect x="184" y="72" width="14" height="8" fill={PALETTE.teal} />
            <rect x="208" y="72" width="14" height="8" fill={PALETTE.teal} />
            {renderBadge({ x: 203, y: 102, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
          </>
        ),
      })}
    </svg>
  );
}

function renderPro06Case2Before({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p06-c2b-grid', 240, 160, PALETTE.bgBad, PALETTE.bgBadGrid)}

      {renderCrawler(18, 48, shouldAnimate)}
      {renderCrawler(24, 90, shouldAnimate)}
      <path d="M 42 78 H 146" stroke={PALETTE.red} strokeWidth="3" strokeDasharray="4 4" />
      {shouldAnimate && (
        <rect x="44" y="75" width="8" height="6" fill={PALETTE.redLight}>
          <animate attributeName="x" values="42;142;42" dur="1.3s" repeatCount="indefinite" />
        </rect>
      )}

      <rect x="88" y="24" width="36" height="28" fill={PALETTE.borderMuted} />
      <rect x="88" y="108" width="36" height="28" fill={PALETTE.borderMuted} />
      {renderBadge({ x: 106, y: 38, text: 'OPEN', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight })}
      {renderBadge({ x: 106, y: 78, text: '8000', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red, width: 34 })}
      {renderLock(100, 114, false, false)}

      {renderServerBox({ x: 152, y: 32, w: 68, h: 94, border: PALETTE.red, ledColor: PALETTE.red, tag: 'API' })}
      {renderBadge({ x: 186, y: 138, text: 'CRASH', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 44 })}
    </svg>
  );
}

function renderPro06Case2After({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return (
    <svg
      viewBox="0 0 240 160"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {renderBgGrid('p06-c2a-grid', 240, 160, PALETTE.bgGood, PALETTE.bgGoodGrid)}

      {renderBrowserCard({
        x: 12,
        y: 24,
        w: 44,
        h: 38,
        barColor: PALETTE.greenDark,
        children: renderLock(28, 38, true, shouldAnimate),
      })}
      {renderCrawler(20, 96, shouldAnimate)}

      <rect x="74" y="18" width="36" height="124" fill={PALETTE.borderBright} />
      <rect x="76" y="20" width="32" height="36" fill={PALETTE.greenDark} />
      {renderBadge({ x: 92, y: 38, text: '80/443', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 38 })}

      <rect x="76" y="84" width="32" height="44" fill={PALETTE.bgDeep} />
      {renderBadge({ x: 92, y: 106, text: '8000', bg: PALETTE.redDark, fg: PALETTE.redLight, border: PALETTE.red, width: 32 })}
      <path d="M 76 84 L 108 128 M 108 84 L 76 128" stroke={PALETTE.red} strokeWidth="2" />

      <path d="M 56 38 H 146" stroke={PALETTE.greenLight} strokeWidth="2" />
      <rect x="132" y="20" width="94" height="54" fill={PALETTE.tealDark} />
      <rect x="134" y="22" width="90" height="50" fill={PALETTE.bgPanel} />
      {renderBadge({ x: 158, y: 40, text: 'NGX', bg: PALETTE.teal, fg: PALETTE.bgDeep, border: PALETTE.tealLight })}
      <path d="M 176 40 H 192" stroke={PALETTE.blueLight} strokeWidth="2" />
      {renderBadge({ x: 208, y: 40, text: '8000', bg: PALETTE.blueDark, fg: PALETTE.blueLight, border: PALETTE.blue })}
      {renderBadge({ x: 179, y: 60, text: 'INTERNAL', bg: PALETTE.bgDeep, fg: PALETTE.tealLight, border: PALETTE.teal, width: 54 })}

      <rect x="132" y="88" width="94" height="54" fill={PALETTE.green} />
      <rect x="134" y="90" width="90" height="50" fill={PALETTE.bgDeep} />
      <polyline
        points="138,116 154,116 160,100 166,128 172,110 178,116 202,116"
        fill="none"
        stroke={PALETTE.greenLight}
        strokeWidth="2"
      />
      {renderBadge({ x: 162, y: 130, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
      <rect x="206" y="96" width="12" height="12" fill={PALETTE.amberLight} />
      <rect x="210" y="96" width="8" height="8" fill={PALETTE.bgDeep} />
      {shouldAnimate && (
        <rect x="214" y="124" width="6" height="6" fill={PALETTE.green}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.1s" repeatCount="indefinite" />
        </rect>
      )}
    </svg>
  );
}

function renderPro06Compare1({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderCompareSplitFrame({
    idPrefix: 'p06-cmp1',
    animate: shouldAnimate,
    leftChildren: (
      <g>
        <rect x="16" y="34" width="66" height="44" fill={PALETTE.redDark} />
        <rect x="18" y="36" width="62" height="40" fill={PALETTE.bgDeep} />
        {renderBadge({ x: 49, y: 50, text: '1-65535', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 48 })}
        {renderLock(43, 58, false, false)}

        {renderContainer({ x: 22, y: 96, w: 54, h: 48, color: PALETTE.redDark, hi: PALETTE.red, dark: PALETTE.bgDeep })}
        {renderBadge({ x: 49, y: 110, text: 'IMG', bg: PALETTE.bgDeep, fg: PALETTE.redLight, border: PALETTE.red })}
        {renderBadge({ x: 49, y: 130, text: 'ENV', bg: PALETTE.amber, fg: PALETTE.bgDeep, border: PALETTE.amberLight })}
        {renderBadge({ x: 49, y: 172, text: 'EXPOSED', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 54 })}
      </g>
    ),
    rightChildren: (
      <g>
        <rect x="118" y="34" width="66" height="44" fill={PALETTE.greenDark} />
        <rect x="120" y="36" width="62" height="40" fill={PALETTE.bgDeep} />
        {renderBadge({ x: 151, y: 50, text: '80/443', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 44 })}
        {renderLock(145, 58, true, shouldAnimate)}

        {renderContainer({ x: 122, y: 92, w: 58, h: 24, tag: 'IMG' })}
        <rect x="126" y="128" width="50" height="26" fill={PALETTE.amberDark} />
        <rect x="128" y="130" width="46" height="22" fill={PALETTE.bgDeep} />
        {renderBadge({ x: 151, y: 141, text: 'ENV', bg: PALETTE.amber, fg: PALETTE.bgDeep, border: PALETTE.amberLight })}
        <path d="M 151 128 V 116" stroke={PALETTE.amberLight} strokeWidth="2" />
        {renderBadge({ x: 151, y: 172, text: 'LOCKED', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green, width: 48 })}
      </g>
    ),
  });
}

function renderPro06Compare2({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderCompareSplitFrame({
    idPrefix: 'p06-cmp2',
    animate: shouldAnimate,
    leftChildren: (
      <g>
        {renderBrowserCard({
          x: 18,
          y: 34,
          w: 62,
          h: 40,
          barColor: PALETTE.redDark,
          children: renderBadge({ x: 49, y: 58, text: 'SSH ✕', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 40 }),
        })}
        <path d="M 49 74 V 104" stroke={PALETTE.red} strokeWidth="2" strokeDasharray="3 3" />
        <rect x="44" y="84" width="10" height="6" fill={PALETTE.bgBad} />

        {renderServerBox({ x: 22, y: 104, w: 54, h: 50, border: PALETTE.redDark, ledColor: PALETTE.red, tag: 'DEAD' })}
        {renderBadge({ x: 49, y: 172, text: 'OFF', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight })}
      </g>
    ),
    rightChildren: (
      <g>
        {renderBrowserCard({
          x: 120,
          y: 34,
          w: 62,
          h: 34,
          barColor: PALETTE.borderMuted,
          children: renderBadge({ x: 151, y: 54, text: 'SSH', bg: PALETTE.bgDeep, fg: PALETTE.slate, border: PALETTE.slate }),
        })}

        <rect x="118" y="84" width="66" height="72" fill={PALETTE.green} />
        <rect x="120" y="86" width="62" height="68" fill={PALETTE.bgPanel} />
        {renderBadge({ x: 151, y: 100, text: 'COMPOSE', bg: PALETTE.blueDark, fg: PALETTE.blueLight, border: PALETTE.blue, width: 52 })}
        <polyline
          points="126,128 138,128 143,116 148,138 153,122 158,128 176,128"
          fill="none"
          stroke={PALETTE.greenLight}
          strokeWidth="2"
        />
        {renderBadge({ x: 151, y: 144, text: '200', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
        {shouldAnimate && (
          <rect x="172" y="90" width="6" height="6" fill={PALETTE.green}>
            <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" repeatCount="indefinite" />
          </rect>
        )}
        {renderBadge({ x: 151, y: 172, text: '24x7', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
      </g>
    ),
  });
}

function renderPro06Study1({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderStudySplitFrame({
    idPrefix: 'p06-st1-grid',
    stageAccent: PALETTE.blue,
    stageChildren: (
      <g>
        {renderBadge({ x: 100, y: 28, text: 'YAML', bg: PALETTE.blueDark, fg: PALETTE.blueLight, border: PALETTE.blue })}
        {renderContainer({ x: 22, y: 48, w: 56, h: 24, tag: 'LOCAL' })}
        {renderContainer({ x: 22, y: 76, w: 56, h: 24, color: PALETTE.tealDark, hi: PALETTE.teal, dark: PALETTE.bgDeep, tag: 'API' })}

        <path d="M 80 72 H 120" stroke={PALETTE.greenLight} strokeWidth="3" />
        <polygon points="118,67 126,72 118,77" fill={PALETTE.greenLight} />
        {shouldAnimate && (
          <rect x="84" y="70" width="8" height="4" fill={PALETTE.white}>
            <animate attributeName="x" values="82;114;82" dur="1.8s" repeatCount="indefinite" />
          </rect>
        )}

        {renderContainer({ x: 126, y: 48, w: 56, h: 24, tag: 'ECS' })}
        {renderContainer({ x: 126, y: 76, w: 56, h: 24, color: PALETTE.tealDark, hi: PALETTE.teal, dark: PALETTE.bgDeep, tag: 'API' })}
      </g>
    ),
    problemChildren: (
      <g>
        {renderBadge({ x: 44, y: 158, text: 'PC ✓', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}
        {renderGear(100, 158, PALETTE.red, PALETTE.redDark)}
        {renderBadge({ x: 156, y: 158, text: 'SRV ✕', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 44 })}
      </g>
    ),
  });
}

function renderPro06Study2({ animate = true }: PixelSceneRenderProps): JSX.Element {
  const shouldAnimate = animate !== false;
  return renderStudySplitFrame({
    idPrefix: 'p06-st2-grid',
    stageAccent: PALETTE.teal,
    stageChildren: (
      <g>
        {renderBrowserCard({
          x: 18,
          y: 42,
          w: 40,
          h: 42,
          barColor: PALETTE.greenDark,
          children: renderLock(32, 58, true, shouldAnimate),
        })}

        <rect x="70" y="26" width="22" height="78" fill={PALETTE.borderBright} />
        {renderBadge({ x: 81, y: 64, text: '443', bg: PALETTE.green, fg: PALETTE.bgDeep, border: PALETTE.greenLight, width: 28 })}
        <path d="M 58 64 H 104" stroke={PALETTE.greenLight} strokeWidth="2" />

        <rect x="104" y="38" width="36" height="52" fill={PALETTE.tealDark} />
        {renderBadge({ x: 122, y: 56, text: 'PROXY', bg: PALETTE.teal, fg: PALETTE.bgDeep, border: PALETTE.tealLight, width: 34 })}
        {renderBadge({ x: 122, y: 74, text: 'TLS', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green })}

        <path d="M 140 50 H 152" stroke={PALETTE.greenLight} strokeWidth="2" />
        <path d="M 140 80 H 152" stroke={PALETTE.blue} strokeWidth="2" />
        {renderBadge({ x: 168, y: 50, text: 'UI', bg: PALETTE.greenDark, fg: PALETTE.greenLight, border: PALETTE.green, width: 28 })}
        {renderBadge({ x: 168, y: 80, text: '8000', bg: PALETTE.blueDark, fg: PALETTE.blueLight, border: PALETTE.blue, width: 32 })}
      </g>
    ),
    problemChildren: (
      <g>
        {renderBadge({ x: 58, y: 158, text: ':8000', bg: PALETTE.red, fg: PALETTE.white, border: PALETTE.redLight, width: 44 })}
        {renderCrawler(122, 152, shouldAnimate)}
        {renderLock(160, 150, false, false)}
      </g>
    ),
  });
}

/* ============================================================================
 * Registry: 18 scenes for pro-05-deploy-netlify & pro-06-deploy-aliyun
 * ========================================================================== */

export const PIXEL_SCENES_PRO_05_06: Readonly<Record<string, PixelSceneComponent>> = {
  '/learn/illustrations/pro-05-deploy-netlify.webp': renderPro05Illustration,
  '/learn/cases/pro-05-deploy-netlify/case-1-before.webp': renderPro05Case1Before,
  '/learn/cases/pro-05-deploy-netlify/case-1-after.webp': renderPro05Case1After,
  '/learn/cases/pro-05-deploy-netlify/case-2-before.webp': renderPro05Case2Before,
  '/learn/cases/pro-05-deploy-netlify/case-2-after.webp': renderPro05Case2After,
  '/learn/cases/pro-05-deploy-netlify/compare-1.webp': renderPro05Compare1,
  '/learn/cases/pro-05-deploy-netlify/compare-2.webp': renderPro05Compare2,
  '/learn/cases/pro-05-deploy-netlify/study-1.webp': renderPro05Study1,
  '/learn/cases/pro-05-deploy-netlify/study-2.webp': renderPro05Study2,

  '/learn/illustrations/pro-06-deploy-aliyun.webp': renderPro06Illustration,
  '/learn/cases/pro-06-deploy-aliyun/case-1-before.webp': renderPro06Case1Before,
  '/learn/cases/pro-06-deploy-aliyun/case-1-after.webp': renderPro06Case1After,
  '/learn/cases/pro-06-deploy-aliyun/case-2-before.webp': renderPro06Case2Before,
  '/learn/cases/pro-06-deploy-aliyun/case-2-after.webp': renderPro06Case2After,
  '/learn/cases/pro-06-deploy-aliyun/compare-1.webp': renderPro06Compare1,
  '/learn/cases/pro-06-deploy-aliyun/compare-2.webp': renderPro06Compare2,
  '/learn/cases/pro-06-deploy-aliyun/study-1.webp': renderPro06Study1,
  '/learn/cases/pro-06-deploy-aliyun/study-2.webp': renderPro06Study2,
};
