import {
  fetchThreeLiveOfflineBundleSources,
  type ThreeLiveKitId,
} from './threeLiveKitLoader.ts';
import { normalizeThreeLiveCodeClient } from './threeLiveSafety.ts';

export type TeardownLocale = 'zh' | 'en';

export interface TeardownMetricItem {
  label: string;
  value: string;
}

export interface TeardownMetadata {
  code?: string;
  category?: string;
  title?: string;
  summary?: string;
  metrics: TeardownMetricItem[];
}

export interface BuildTeardownStandaloneHtmlOptions {
  code: string;
  baseEngineSource: string;
  studioSource?: string;
  kitSources?: readonly string[];
  requiredKits?: readonly ThreeLiveKitId[];
  title?: string;
  designConcept?: string;
  locale?: TeardownLocale;
  generatedAt?: string;
}

export interface CreateTeardownStandaloneHtmlOptions {
  code: string;
  title?: string;
  designConcept?: string;
  locale?: TeardownLocale;
  origin?: string;
  fetchImpl?: typeof fetch;
  generatedAt?: string;
}

interface StaticTeardownBundleMeta {
  title: string;
  designConcept: string;
  locale: TeardownLocale;
  generatedAt: string;
  requiredKits: ThreeLiveKitId[];
  extractedTeardown: TeardownMetadata;
  specMetrics: TeardownMetricItem[];
}

const MAX_SPEC_METRICS = 4;

/**
 * Escape HTML special characters for safe interpolation inside text nodes and attributes.
 * Note: '>' is escaped to '&gt;' so sequences such as '-->' are neutralized cleanly.
 */
export function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Neutralize closing script tags inside embedded <script> payloads while preserving valid JS.
 */
export function escapeInlineScript(source: string): string {
  return String(source ?? '').replace(/<\/script/gi, '<\\/script');
}

/**
 * Serialize JSON safely for embedding inside <script type="application/json">.
 */
export function escapeInlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function cleanDesignConceptSummary(rawConcept: string | undefined): string {
  if (!rawConcept || typeof rawConcept !== 'string') return '';
  const cleaned = rawConcept
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*>+\s?/gm, ' ')
    .replace(/[#*_`]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= 220) return cleaned;
  return `${cleaned.slice(0, 217).trimEnd()}...`;
}

function deriveTitleFromDesignConcept(rawConcept: string | undefined): string {
  const cleaned = cleanDesignConceptSummary(rawConcept);
  if (!cleaned) return '';
  const firstClause = cleaned.split(/(?:[。！？\n—–]|(?<!\d)\.(?!\d)|!|\?)/)[0]?.trim() || '';
  if (!firstClause) return '';
  return firstClause.length > 48 ? `${firstClause.slice(0, 45).trimEnd()}...` : firstClause;
}

function extractBalancedBlock(source: string, openIdx: number, openChar: string, closeChar: string): string | null {
  if (openIdx < 0 || source[openIdx] !== openChar) return null;
  let depth = 0;
  let quote: string | null = null;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = openIdx; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === '\n' || ch === '\r') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }

    if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openIdx, i + 1);
      }
    }
  }
  return null;
}

function evaluateSimpleArithmetic(expr: string, specScalars: Record<string, number>): number | null {
  const substituted = expr.replace(/\bSPEC\s*\.\s*([A-Za-z_$][\w$]*)/g, (_, key: string) => {
    const val = specScalars[key];
    return typeof val === 'number' && Number.isFinite(val) ? String(val) : 'NaN';
  });
  if (/[^0-9.+\-*/()\s]/.test(substituted) || substituted.includes('NaN')) {
    return null;
  }

  let pos = 0;
  const skipWs = () => {
    while (pos < substituted.length && /\s/.test(substituted[pos])) pos += 1;
  };
  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      skipWs();
      const op = substituted[pos];
      if (op !== '+' && op !== '-') break;
      pos += 1;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };
  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;
    while (true) {
      skipWs();
      const op = substituted[pos];
      if (op !== '*' && op !== '/') break;
      pos += 1;
      const right = parseFactor();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  };
  const parseFactor = (): number | null => {
    skipWs();
    const ch = substituted[pos];
    if (ch === '+' || ch === '-') {
      pos += 1;
      const inner = parseFactor();
      if (inner === null) return null;
      return ch === '-' ? -inner : inner;
    }
    if (ch === '(') {
      pos += 1;
      const inner = parseExpr();
      skipWs();
      if (inner === null || substituted[pos] !== ')') return null;
      pos += 1;
      return inner;
    }
    const match = substituted.slice(pos).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
    if (!match) return null;
    pos += match[0].length;
    const num = Number(match[0]);
    return Number.isFinite(num) ? num : null;
  };

  const result = parseExpr();
  skipWs();
  if (result === null || pos !== substituted.length || !Number.isFinite(result)) {
    return null;
  }
  return Math.round(result * 10000) / 10000;
}

function resolveTemplateOrQuotedValue(rawValue: string, specScalars: Record<string, number>): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\(['"\\])/g, '$1').trim();
  }
  if (trimmed.startsWith('`') && trimmed.endsWith('`')) {
    const inner = trimmed.slice(1, -1);
    return inner
      .replace(/\$\{([^}]+)\}/g, (_, expr: string) => {
        const evaluated = evaluateSimpleArithmetic(expr, specScalars);
        if (evaluated !== null) return String(evaluated);
        return expr.replace(/\bSPEC\s*\.\s*/g, '').trim();
      })
      .replace(/\s+/g, ' ')
      .trim();
  }
  return trimmed;
}

function parseSpecBlock(code: string): {
  scalars: Record<string, number>;
  metrics: TeardownMetricItem[];
} {
  const scalars: Record<string, number> = {};
  const metrics: TeardownMetricItem[] = [];
  const specMatch = code.match(/\bconst\s+SPEC\s*=\s*\{/);
  if (!specMatch || specMatch.index === undefined) {
    return { scalars, metrics };
  }
  const openIdx = code.indexOf('{', specMatch.index);
  const block = extractBalancedBlock(code, openIdx, '{', '}');
  if (!block) return { scalars, metrics };

  const entryRe = /([A-Za-z_$][\w$]*)\s*:\s*([-+]?\d+(?:\.\d+)?)/g;
  for (const match of block.matchAll(entryRe)) {
    const key = match[1];
    const num = Number(match[2]);
    if (!key || !Number.isFinite(num)) continue;
    scalars[key] = num;
    if (metrics.length < MAX_SPEC_METRICS && !/explode|step|clearance|seam/i.test(key)) {
      const readableKey = key
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/_/g, ' ')
        .toUpperCase();
      metrics.push({ label: readableKey, value: String(num) });
    }
  }

  return { scalars, metrics };
}

function extractStaticTeardownMetadata(
  code: string,
  designConcept?: string,
  explicitTitle?: string,
  locale: TeardownLocale = 'en',
): { extractedTeardown: TeardownMetadata; specMetrics: TeardownMetricItem[]; resolvedTitle: string } {
  const { scalars, metrics: specMetrics } = parseSpecBlock(code);
  const defaultTitle = locale === 'zh' ? '3D 工程拆解图谱' : '3D Engineering Teardown';

  const teardownMatch = code.match(/\bscene\s*\.\s*userData\s*\.\s*teardown\s*=\s*\{/);
  let extractedCode: string | undefined;
  let extractedCategory: string | undefined;
  let extractedTitle: string | undefined;
  let extractedSummary: string | undefined;
  const extractedMetrics: TeardownMetricItem[] = [];

  if (teardownMatch && teardownMatch.index !== undefined) {
    const openIdx = code.indexOf('{', teardownMatch.index);
    const block = extractBalancedBlock(code, openIdx, '{', '}');
    if (block) {
      const readField = (field: 'code' | 'category' | 'title' | 'summary'): string | undefined => {
        const re = new RegExp(
          `\\b${field}\\s*:\\s*("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\`(?:\\\\.|[^\`\\\\])*\`)`,
        );
        const match = block.match(re);
        if (!match?.[1]) return undefined;
        const resolved = resolveTemplateOrQuotedValue(match[1], scalars);
        return resolved || undefined;
      };

      extractedCode = readField('code');
      extractedCategory = readField('category');
      extractedTitle = readField('title');
      extractedSummary = readField('summary');

      const metricsStart = block.search(/\bmetrics\s*:\s*\[/);
      if (metricsStart >= 0) {
        const arrOpen = block.indexOf('[', metricsStart);
        const arrBlock = extractBalancedBlock(block, arrOpen, '[', ']');
        if (arrBlock) {
          const itemRe =
            /\{\s*label\s*:\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)\s*,\s*value\s*:\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)\s*,?\s*\}/g;
          for (const itemMatch of arrBlock.matchAll(itemRe)) {
            const label = resolveTemplateOrQuotedValue(itemMatch[1] || '', scalars);
            const value = resolveTemplateOrQuotedValue(itemMatch[2] || '', scalars);
            if (label && value) {
              extractedMetrics.push({ label, value });
            }
          }
        }
      }
    }
  }

  const conceptSummary = cleanDesignConceptSummary(designConcept);
  const conceptTitle = deriveTitleFromDesignConcept(designConcept);
  const resolvedTitle = explicitTitle?.trim() || extractedTitle || conceptTitle || defaultTitle;

  return {
    extractedTeardown: {
      code: extractedCode || 'TD-01',
      category: extractedCategory || (locale === 'zh' ? '3D 结构拆解' : 'SPATIAL ASSEMBLY'),
      title: resolvedTitle,
      summary: extractedSummary || conceptSummary || undefined,
      metrics: extractedMetrics,
    },
    specMetrics,
    resolvedTitle,
  };
}

function buildInlineRuntimeScript(): string {
  // Using String.raw avoids double-escaping regexes while preserving exact JS literals.
  return String.raw`
(function () {
  'use strict';

  var I18N = {
    en: {
      autoTourActive: 'AUTO TOUR · CLICK TO TAKE OVER',
      autoTourResume: 'RESUME TOUR',
      hudHide: 'HIDE HUD',
      hudShow: 'SHOW HUD',
      overviewCode: '01',
      overviewTitle: 'OVERVIEW',
      subsystemsCode: '02',
      subsystemsTitle: 'SUBSYSTEMS',
      viewsCode: '03',
      viewsTitle: 'VIEWS',
      displayCode: '04',
      displayTitle: 'DISPLAY',
      operationCode: '05',
      operationTitle: 'OPERATION',
      viewHero: 'HERO',
      viewFront: 'FRONT',
      viewSide: 'SIDE',
      viewTop: 'TOP 3/4',
      btnLabels: 'LABELS',
      btnXray: 'X-RAY',
      btnIsolate: 'ISOLATE',
      btnExploded: 'EXPLODED',
      btnOrbit: 'ORBIT',
      btnTheme: 'THEME',
      btnReset: 'RESET',
      shellTag: 'SHELL',
      noSubsystems: 'No labeled subsystems detected',
      statusCompiling: 'COMPILING WEBGL2 SCENE...',
      statusReady: 'WEBGL2 READY · 60FPS',
      statusError: 'SCENE EXECUTION ERROR',
      phaseHero: 'HERO',
      phaseExplode: 'EXPLODE',
      phaseXray: 'X-RAY',
      phaseIsolate: 'ISOLATE',
      phaseAssemble: 'ASSEMBLE',
      phaseManual: 'MANUAL',
      partsUnit: 'PARTS',
      kitsPrefix: 'KITS'
    },
    zh: {
      autoTourActive: '巡礼演示中 · 点击接管',
      autoTourResume: '恢复巡礼',
      hudHide: '隐藏面板',
      hudShow: '显示面板',
      overviewCode: '01',
      overviewTitle: '技术总览',
      subsystemsCode: '02',
      subsystemsTitle: '核心子系统',
      viewsCode: '03',
      viewsTitle: '工程视角',
      displayCode: '04',
      displayTitle: '显示控制',
      operationCode: '05',
      operationTitle: '拆解时序',
      viewHero: '标准轴测',
      viewFront: '正视',
      viewSide: '侧视',
      viewTop: '俯视 3/4',
      btnLabels: '标注',
      btnXray: '透视',
      btnIsolate: '隔离',
      btnExploded: '爆炸拆解',
      btnOrbit: '旋转',
      btnTheme: '主题',
      btnReset: '复位',
      shellTag: '外壳',
      noSubsystems: '未检测到带标注的子系统部件',
      statusCompiling: '正在编译 WebGL2 3D 场景...',
      statusReady: 'WEBGL2 就绪 · 60FPS',
      statusError: '场景脚本执行失败',
      phaseHero: '主视角',
      phaseExplode: '分层拆解',
      phaseXray: '外壳透视',
      phaseIsolate: '部件聚焦',
      phaseAssemble: '合拢归位',
      phaseManual: '自由操控',
      partsUnit: '部件',
      kitsPrefix: '工程库'
    }
  };

  var VIEW_PRESETS = {
    hero: { theta: 34, phi: 22, zoom: 1.0 },
    front: { theta: 0, phi: 6, zoom: 1.08 },
    side: { theta: 90, phi: 8, zoom: 1.08 },
    top: { theta: 38, phi: 62, zoom: 1.04 }
  };

  var SHELL_NAME_RE = /(?:^|[_\s-])(outer_?housing|housing|shell|cover|bezel|lid|mask|enclosure|shroud|hood|casing|outer_?case|shield)(?:$|[_\s-\d])|外壳|外罩|机壳|保护壳|护罩|保护罩|面罩|盖板|顶盖/i;
  var GENERATED_NAME_RE = /^(?:Mesh|Node)(?:_|$)/i;
  var DECORATIVE_NAME_RE = /^(?:floor|ground|backdrop|stage|skybox|base_plate|grid_floor|floor_grid|floor_plane|plinth_tile|tile|tiles|led|led_strip|led_dot|screw|bolt|nut|washer|rivet|trim|frame_edge|decor|decoration|ornament|light|ambient_light|directional_light|hemisphere_light|point_light|spot_light)(?:[_-]?\d+)?$/i;
  var BASE_ANCHOR_RE = /(?:^|[_-])(?:base|floor|ground|plinth|stage|chassis_base)(?:$|[_-])/i;
  var IDENTITY_MAT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  var TOUR_DURATION_SEC = 24;
  var IDLE_RESUME_MS = 25000;

  function clamp(v, min, max) {
    if (min > max) return (min + max) / 2;
    return Math.min(max, Math.max(min, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep01(t) {
    var x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function isFiniteVec3(x, y, z) {
    return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
  }

  function toTitleCase(raw) {
    var spaced = String(raw || '')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!spaced) return raw || 'Part';
    return spaced.split(' ').map(function (w) {
      return w ? w[0].toUpperCase() + w.slice(1) : '';
    }).join(' ');
  }

  function parseExplodeOffset(val) {
    if (!Array.isArray(val) || val.length < 3) {
      return { explicit: false, offset: [0, 0, 0] };
    }
    var x = Number(val[0]);
    var y = Number(val[1]);
    var z = Number(val[2]);
    if (!isFiniteVec3(x, y, z)) {
      return { explicit: false, offset: [0, 0, 0] };
    }
    return {
      explicit: true,
      offset: [clamp(x, -4, 4), clamp(y, -4, 4), clamp(z, -4, 4)]
    };
  }

  function hasShellCutaway(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (obj.extras && obj.extras.cutaway === 'shell') return true;
    if (obj.userData && obj.userData.cutaway === 'shell') return true;
    return false;
  }

  function matchesShellName(name, label) {
    return SHELL_NAME_RE.test(String(name || '')) || SHELL_NAME_RE.test(String(label || ''));
  }

  function parseMeta() {
    var el = document.getElementById('tl-meta');
    if (!el || !el.textContent) {
      return {
        title: '3D Engineering Teardown',
        designConcept: '',
        locale: 'en',
        generatedAt: '',
        requiredKits: [],
        extractedTeardown: { code: 'TD-01', category: 'SPATIAL ASSEMBLY', title: '3D Engineering Teardown', metrics: [] },
        specMetrics: []
      };
    }
    try {
      return JSON.parse(el.textContent);
    } catch (_) {
      return {
        title: '3D Engineering Teardown',
        designConcept: '',
        locale: 'en',
        generatedAt: '',
        requiredKits: [],
        extractedTeardown: { code: 'TD-01', category: 'SPATIAL ASSEMBLY', title: '3D Engineering Teardown', metrics: [] },
        specMetrics: []
      };
    }
  }

  var meta = parseMeta();
  var text = I18N[meta.locale === 'zh' ? 'zh' : 'en'];

  // Configure Three-Live sandboxEngineSource from single embedded script elements without duplicating payloads
  var TL = typeof customElements !== 'undefined' ? customElements.get('three-live') : null;
  var engineChunks = ['tl-engine-base', 'tl-engine-studio', 'tl-engine-kits']
    .map(function (id) {
      var node = document.getElementById(id);
      return node && node.textContent ? node.textContent : '';
    })
    .filter(function (chunk) {
      return chunk.trim().length > 0;
    });

  if (TL && engineChunks.length > 0) {
    TL.sandboxEngineSource = engineChunks.join('\n;\n');
  }

  var sceneCodeEl = document.getElementById('tl-scene-code');
  var sceneCode = sceneCodeEl && sceneCodeEl.textContent ? sceneCodeEl.textContent : '';

  var viewerEl = document.getElementById('viewer');
  var statusDotEl = document.getElementById('tl-status-dot');
  var statusTextEl = document.getElementById('tl-status-text');
  var badgeCodeEl = document.getElementById('tl-badge-code');
  var categoryEl = document.getElementById('tl-category');
  var titleEl = document.getElementById('tl-title');
  var summaryEl = document.getElementById('tl-summary');
  var metricsEl = document.getElementById('tl-metrics');
  var subsystemsListEl = document.getElementById('tl-subsystems-list');
  var subsystemsCountEl = document.getElementById('tl-subsystems-count');
  var tourPillEl = document.getElementById('tl-tour-pill');
  var tourDotEl = document.getElementById('tl-tour-dot');
  var tourTextEl = document.getElementById('tl-tour-text');
  var explodeSliderEl = document.getElementById('tl-explode-slider');
  var explodePctEl = document.getElementById('tl-explode-pct');
  var playBtnEl = document.getElementById('tl-btn-play');
  var phaseLabelEl = document.getElementById('tl-phase-label');
  var tourProgressEl = document.getElementById('tl-tour-progress');
  var leadersSvgEl = document.getElementById('tl-leaders');
  var pinsLayerEl = document.getElementById('tl-pins');
  var hudRestoreBtnEl = document.getElementById('tl-hud-restore');
  var hudHideBtnEl = document.getElementById('tl-hud-hide');
  var errorBannerEl = document.getElementById('tl-error-banner');

  var state = {
    loaded: false,
    subsystems: [],
    shellMeshIndices: new Set(),
    baseTransforms: new Map(),
    primitiveSnapshots: [],
    selectedId: null,
    activeView: 'hero',
    labelsVisible: true,
    xrayActive: false,
    isolateActive: false,
    orbitActive: false,
    theme: 'light',
    hudHidden: false,
    targetExplode: 0,
    currentExplode: 0,
    autoTour: true,
    tourElapsed: 0,
    tourStageKey: '',
    tourFocusId: null,
    playbackSpeed: 1,
    lastUserActivityAt: performance.now(),
    needsProjection: false,
    lastProjectedSig: ''
  };

  function getInternalViewer() {
    return viewerEl && viewerEl.viewer ? viewerEl.viewer : null;
  }

  function snapshotSceneState(internal) {
    var baseMap = new Map();
    var primSnaps = [];
    var meshes = Array.isArray(internal.meshes) ? internal.meshes : [];

    for (var i = 0; i < meshes.length; i += 1) {
      var mesh = meshes[i];
      if (mesh && mesh.transform && mesh.transform.length >= 16) {
        baseMap.set(i, new Float32Array(Array.prototype.slice.call(mesh.transform, 0, 16)));
      }
      var meshPrims = [];
      var prims = mesh && Array.isArray(mesh.primitives) ? mesh.primitives : [];
      for (var p = 0; p < prims.length; p += 1) {
        var prim = prims[p];
        var bc = prim && prim.baseColor && prim.baseColor.length >= 4
          ? [prim.baseColor[0], prim.baseColor[1], prim.baseColor[2], prim.baseColor[3]]
          : [0.8, 0.8, 0.8, 1];
        meshPrims.push({
          baseColor: bc,
          alphaMode: prim ? prim.alphaMode : undefined
        });
      }
      primSnaps.push(meshPrims);
    }

    state.baseTransforms = baseMap;
    state.primitiveSnapshots = primSnaps;
  }

  function collectSubtreeMeshes(nodeIdx, nodes, meshesByNode, visited, out) {
    if (visited.has(nodeIdx) || nodeIdx < 0 || nodeIdx >= nodes.length) return;
    visited.add(nodeIdx);
    var direct = meshesByNode.get(nodeIdx);
    if (direct) {
      for (var i = 0; i < direct.length; i += 1) {
        if (direct[i].mesh.visible !== false) out.push(direct[i]);
      }
    }
    var children = nodes[nodeIdx] && nodes[nodeIdx].children;
    if (Array.isArray(children)) {
      for (var c = 0; c < children.length; c += 1) {
        if (typeof children[c] === 'number') {
          collectSubtreeMeshes(children[c], nodes, meshesByNode, visited, out);
        }
      }
    }
  }

  function computeAnchor(meshes, worldMatrices, fallbackNodeIdx) {
    var minX = Infinity, minY = Infinity, minZ = Infinity;
    var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    var hasVertex = false;

    for (var m = 0; m < meshes.length; m += 1) {
      var mesh = meshes[m];
      var nodeIdx = typeof mesh.nodeIndex === 'number' ? mesh.nodeIndex : fallbackNodeIdx;
      var mat = mesh.transform && mesh.transform.length >= 16
        ? mesh.transform
        : (worldMatrices[nodeIdx] && worldMatrices[nodeIdx].length >= 16 ? worldMatrices[nodeIdx] : IDENTITY_MAT);
      var prims = Array.isArray(mesh.primitives) ? mesh.primitives : [];
      for (var p = 0; p < prims.length; p += 1) {
        var pos = prims[p] && prims[p].positions;
        if (!pos || pos.length < 3) continue;
        var count = Math.floor(pos.length / 3);
        var step = count > 6000 ? Math.ceil(count / 3000) : 1;
        for (var v = 0; v < count; v += step) {
          var idx = v * 3;
          var x = pos[idx], y = pos[idx + 1], z = pos[idx + 2];
          var wx = mat[0] * x + mat[4] * y + mat[8] * z + mat[12];
          var wy = mat[1] * x + mat[5] * y + mat[9] * z + mat[13];
          var wz = mat[2] * x + mat[6] * y + mat[10] * z + mat[14];
          if (!isFiniteVec3(wx, wy, wz)) continue;
          hasVertex = true;
          if (wx < minX) minX = wx;
          if (wy < minY) minY = wy;
          if (wz < minZ) minZ = wz;
          if (wx > maxX) maxX = wx;
          if (wy > maxY) maxY = wy;
          if (wz > maxZ) maxZ = wz;
        }
      }
    }

    if (hasVertex) {
      return [(minX + maxX) / 2, maxY + 0.06, (minZ + maxZ) / 2];
    }
    var wm = worldMatrices[fallbackNodeIdx];
    if (wm && wm.length >= 15 && isFiniteVec3(wm[12], wm[13], wm[14])) {
      return [wm[12], wm[13] + 0.1, wm[14]];
    }
    return [0, 0.1, 0];
  }

  function assignSmartExplodeOffsets(items, explicitFlags) {
    if (items.length <= 1) return;
    var minX = Infinity, minY = Infinity, minZ = Infinity;
    var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (var i = 0; i < items.length; i += 1) {
      var a = items[i].anchor;
      if (a[0] < minX) minX = a[0];
      if (a[1] < minY) minY = a[1];
      if (a[2] < minZ) minZ = a[2];
      if (a[0] > maxX) maxX = a[0];
      if (a[1] > maxY) maxY = a[1];
      if (a[2] > maxZ) maxZ = a[2];
    }
    var cx = (minX + maxX) / 2;
    var cy = (minY + maxY) / 2;
    var cz = (minZ + maxZ) / 2;
    var smallCluster = (maxX - minX) < 0.25 && (maxY - minY) < 0.25 && (maxZ - minZ) < 0.25;

    for (var j = 0; j < items.length; j += 1) {
      if (explicitFlags[j]) continue;
      var item = items[j];
      if (BASE_ANCHOR_RE.test(item.meshName)) {
        item.explodeOffset = [0, 0, 0];
        continue;
      }
      if (smallCluster) {
        var rank = j - (items.length - 1) / 2;
        item.explodeOffset = [0, clamp(rank * 0.45, -2.5, 2.5), clamp(rank * 0.35, -2.5, 2.5)];
        continue;
      }
      var dx = clamp((item.anchor[0] - cx) * 0.85, -4, 4);
      var dy = clamp((item.anchor[1] - cy) * 0.85, -4, 4);
      var dz = clamp((item.anchor[2] - cz) * 0.85, -4, 4);
      if (Math.hypot(dx, dy, dz) < 0.08) {
        var r = j - (items.length - 1) / 2;
        item.explodeOffset = [0, clamp(r * 0.4, -2.5, 2.5), clamp(r * 0.25, -2.5, 2.5)];
      } else {
        item.explodeOffset = [dx, dy, dz];
      }
    }
  }

  function extractSubsystems(internal) {
    var json = internal.gltf || internal.scene || {};
    var nodes = Array.isArray(internal.scene && internal.scene.nodes)
      ? internal.scene.nodes
      : Array.isArray(json.nodes)
        ? json.nodes
        : [];
    var meshes = Array.isArray(internal.meshes) ? internal.meshes : [];
    var worldMatrices = Array.isArray(internal.worldMatrices) ? internal.worldMatrices : [];

    var shellSet = new Set();
    for (var mIdx = 0; mIdx < meshes.length; mIdx += 1) {
      var meshObj = meshes[mIdx];
      if (hasShellCutaway(meshObj) || matchesShellName(meshObj && meshObj.name, meshObj && meshObj.extras && meshObj.extras.label)) {
        shellSet.add(mIdx);
      }
    }

    var meshesByNode = new Map();
    for (var i = 0; i < meshes.length; i += 1) {
      var m = meshes[i];
      if (typeof m.nodeIndex === 'number' && m.nodeIndex >= 0) {
        var bucket = meshesByNode.get(m.nodeIndex);
        if (bucket) bucket.push({ mesh: m, meshIndex: i });
        else meshesByNode.set(m.nodeIndex, [{ mesh: m, meshIndex: i }]);
      }
    }

    var childSet = new Set();
    var parentMap = new Map();
    for (var pIdx = 0; pIdx < nodes.length; pIdx += 1) {
      var children = nodes[pIdx] && nodes[pIdx].children;
      if (Array.isArray(children)) {
        for (var c = 0; c < children.length; c += 1) {
          if (typeof children[c] === 'number') {
            childSet.add(children[c]);
            parentMap.set(children[c], pIdx);
          }
        }
      }
    }

    function nodeDepth(idx) {
      var d = 0, curr = idx, seen = new Set();
      while (parentMap.has(curr) && !seen.has(curr)) {
        seen.add(curr);
        curr = parentMap.get(curr);
        d += 1;
      }
      return d;
    }

    var labeled = [];
    var fallback = [];

    for (var nodeIdx = 0; nodeIdx < nodes.length; nodeIdx += 1) {
      var node = nodes[nodeIdx];
      if (!node || node.visible === false) continue;

      var subtreeEntries = [];
      collectSubtreeMeshes(nodeIdx, nodes, meshesByNode, new Set(), subtreeEntries);
      var subtreeMeshes = subtreeEntries.map(function (e) { return e.mesh; });
      var meshIndices = Array.from(new Set(subtreeEntries.map(function (e) { return e.meshIndex; })));
      var meshNames = Array.from(new Set(subtreeMeshes.map(function (mm) { return (mm.name || '').trim(); }).filter(Boolean)));
      var nodeName = (node.name || '').trim();
      var primaryMeshName = meshNames[0] || undefined;
      var meshName = nodeName || primaryMeshName || ('node_' + nodeIdx);
      var extras = node.extras || {};
      var rawLabel = typeof extras.label === 'string' ? extras.label.trim() : '';
      var parsedExplode = parseExplodeOffset(extras.explodeOffset);
      var nodeIsShell = hasShellCutaway(node) || matchesShellName(meshName, rawLabel);

      if (nodeIsShell) {
        for (var sm = 0; sm < meshIndices.length; sm += 1) shellSet.add(meshIndices[sm]);
      }

      if (rawLabel) {
        labeled.push({
          depth: nodeDepth(nodeIdx),
          explicitExplode: parsedExplode.explicit,
          item: {
            id: 'node-' + nodeIdx + '-' + meshName,
            indexBadge: 0,
            nodeIndex: nodeIdx,
            meshName: meshName,
            primaryMeshName: primaryMeshName,
            meshNames: meshNames,
            meshIndices: meshIndices,
            explodeOffset: parsedExplode.offset,
            label: rawLabel,
            subtitle: typeof extras.subtitle === 'string' ? extras.subtitle.trim() : '',
            layer: typeof extras.layer === 'string' ? extras.layer.trim() : '',
            colorHex: typeof extras.colorHex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(extras.colorHex.trim()) ? extras.colorHex.trim() : '#e3562a',
            isShell: nodeIsShell,
            anchor: computeAnchor(subtreeMeshes, worldMatrices, nodeIdx),
            isLabeled: true
          }
        });
        continue;
      }

      var candidateName = nodeName || primaryMeshName || '';
      var hasInteractivity = Boolean(extras && typeof extras.interactivity === 'object' && extras.interactivity !== null);
      if (candidateName && !GENERATED_NAME_RE.test(candidateName) && !DECORATIVE_NAME_RE.test(candidateName) && (subtreeMeshes.length > 0 || hasInteractivity)) {
        var score = (hasInteractivity ? 100 : 0) + (!childSet.has(nodeIdx) ? 50 : 0) + (subtreeMeshes.length > 0 ? 20 : 0);
        fallback.push({
          score: score,
          depth: nodeDepth(nodeIdx),
          explicitExplode: parsedExplode.explicit,
          item: {
            id: 'node-' + nodeIdx + '-' + meshName,
            indexBadge: 0,
            nodeIndex: nodeIdx,
            meshName: meshName,
            primaryMeshName: primaryMeshName,
            meshNames: meshNames,
            meshIndices: meshIndices,
            explodeOffset: parsedExplode.offset,
            label: toTitleCase(candidateName),
            subtitle: '',
            layer: '',
            colorHex: nodeIsShell ? '#64748b' : '#e3562a',
            isShell: nodeIsShell,
            anchor: computeAnchor(subtreeMeshes, worldMatrices, nodeIdx),
            isLabeled: false
          }
        });
      }
    }

    var chosen = [];
    if (labeled.length > 0) {
      chosen = labeled;
    } else if (fallback.length > 0) {
      fallback.sort(function (a, b) { return b.score - a.score || a.item.nodeIndex - b.item.nodeIndex; });
      chosen = fallback.slice(0, 10);
    }

    if (chosen.length > 0) {
      var claimed = new Set();
      var byDeepest = chosen.slice().sort(function (a, b) {
        return b.depth - a.depth || a.item.nodeIndex - b.item.nodeIndex;
      });
      for (var k = 0; k < byDeepest.length; k += 1) {
        var exclusive = [];
        var ids = byDeepest[k].item.meshIndices;
        for (var j = 0; j < ids.length; j += 1) {
          if (!claimed.has(ids[j])) {
            claimed.add(ids[j]);
            exclusive.push(ids[j]);
          }
        }
        byDeepest[k].item.meshIndices = exclusive;
      }

      var items = chosen.map(function (c, idx) {
        c.item.indexBadge = idx + 1;
        return c.item;
      });
      var explicitFlags = chosen.map(function (c) { return c.explicitExplode; });
      assignSmartExplodeOffsets(items, explicitFlags);
      state.subsystems = items;
      state.shellMeshIndices = shellSet;
      return;
    }

    // Mesh-level fallback
    var meshItems = [];
    var meshExplicit = [];
    for (var mi = 0; mi < meshes.length; mi += 1) {
      var gm = meshes[mi];
      if (!gm || gm.visible === false) continue;
      var gmName = (gm.name || '').trim() || ('Mesh_' + mi);
      var gmLabel = gm.extras && typeof gm.extras.label === 'string' ? gm.extras.label.trim() : '';
      if (!gmLabel && (GENERATED_NAME_RE.test(gmName) || DECORATIVE_NAME_RE.test(gmName))) continue;
      var gmExplode = parseExplodeOffset(gm.extras && gm.extras.explodeOffset);
      var gmIsShell = shellSet.has(mi) || hasShellCutaway(gm) || matchesShellName(gmName, gmLabel);
      if (gmIsShell) shellSet.add(mi);
      meshItems.push({
        id: 'mesh-' + mi + '-' + gmName,
        indexBadge: meshItems.length + 1,
        nodeIndex: typeof gm.nodeIndex === 'number' ? gm.nodeIndex : -1,
        meshName: gmName,
        primaryMeshName: gmName,
        meshNames: [gmName],
        meshIndices: [mi],
        explodeOffset: gmExplode.offset,
        label: gmLabel || toTitleCase(gmName),
        subtitle: gm.extras && typeof gm.extras.subtitle === 'string' ? gm.extras.subtitle.trim() : '',
        layer: gm.extras && typeof gm.extras.layer === 'string' ? gm.extras.layer.trim() : '',
        colorHex: '#e3562a',
        isShell: gmIsShell,
        anchor: computeAnchor([gm], worldMatrices, gm.nodeIndex != null ? gm.nodeIndex : mi),
        isLabeled: Boolean(gmLabel)
      });
      meshExplicit.push(gmExplode.explicit);
      if (meshItems.length >= 10) break;
    }
    assignSmartExplodeOffsets(meshItems, meshExplicit);
    state.subsystems = meshItems;
    state.shellMeshIndices = shellSet;
  }

  function renderOverview(internal) {
    if (!internal && state.loaded) return;
    var gltfJson = (internal && (internal.gltf || internal.scene)) || {};
    var sceneExtras = gltfJson.scenes && gltfJson.scenes[0] && gltfJson.scenes[0].extras;
    var runtimeTd = (sceneExtras && sceneExtras.teardown) || (internal && internal.scene && internal.scene.userData && internal.scene.userData.teardown) || null;
    var fallbackTd = meta.extractedTeardown || {};

    var tdCode = (runtimeTd && runtimeTd.code) || fallbackTd.code || 'TD-01';
    var tdCat = (runtimeTd && runtimeTd.category) || fallbackTd.category || '';
    var tdTitle = (runtimeTd && runtimeTd.title) || fallbackTd.title || meta.title || '3D Engineering Teardown';
    var tdSummary = (runtimeTd && runtimeTd.summary) || fallbackTd.summary || '';
    var tdMetrics = (runtimeTd && Array.isArray(runtimeTd.metrics) && runtimeTd.metrics.length > 0)
      ? runtimeTd.metrics
      : (Array.isArray(fallbackTd.metrics) && fallbackTd.metrics.length > 0 ? fallbackTd.metrics : (meta.specMetrics || []));

    if (badgeCodeEl) badgeCodeEl.textContent = String(tdCode);
    if (categoryEl) categoryEl.textContent = String(tdCat || (meta.requiredKits && meta.requiredKits.length > 0 ? (text.kitsPrefix + ': ' + meta.requiredKits.join(', ').toUpperCase()) : 'THREE-LIVE'));
    if (titleEl) titleEl.textContent = String(tdTitle);
    document.title = String(tdTitle) + ' — Teardown';

    if (summaryEl) {
      summaryEl.textContent = tdSummary || '';
      summaryEl.style.display = tdSummary ? 'block' : 'none';
    }

    if (metricsEl) {
      metricsEl.innerHTML = '';
      var items = tdMetrics.slice(0, 4);
      if (state.subsystems.length > 0 && items.length < 4) {
        items.push({ label: text.partsUnit, value: String(state.subsystems.length) });
      }
      for (var i = 0; i < items.length; i += 1) {
        var row = document.createElement('div');
        row.className = 'tl-spec-row';
        var k = document.createElement('span');
        k.className = 'tl-spec-key';
        k.textContent = String(items[i].label || '');
        var v = document.createElement('span');
        v.className = 'tl-spec-val';
        v.textContent = String(items[i].value || '');
        row.appendChild(k);
        row.appendChild(v);
        metricsEl.appendChild(row);
      }
    }
  }

  function renderSubsystemsList() {
    if (!subsystemsListEl) return;
    subsystemsListEl.innerHTML = '';
    if (subsystemsCountEl) {
      subsystemsCountEl.textContent = String(state.subsystems.length).padStart(2, '0');
    }

    if (state.subsystems.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'tl-empty';
      empty.textContent = text.noSubsystems;
      subsystemsListEl.appendChild(empty);
      return;
    }

    for (var i = 0; i < state.subsystems.length; i += 1) {
      (function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tl-sub-item' + (state.selectedId === item.id ? ' is-selected' : '');
        btn.dataset.subId = item.id;

        var left = document.createElement('span');
        left.className = 'tl-sub-idx';
        left.textContent = String(item.indexBadge).padStart(2, '0');

        var swatch = document.createElement('span');
        swatch.className = 'tl-sub-swatch';
        swatch.style.backgroundColor = item.colorHex || '#e3562a';

        var body = document.createElement('span');
        body.className = 'tl-sub-body';
        var nameEl = document.createElement('span');
        nameEl.className = 'tl-sub-name';
        nameEl.textContent = item.label;
        body.appendChild(nameEl);
        if (item.subtitle) {
          var subEl = document.createElement('span');
          subEl.className = 'tl-sub-desc';
          subEl.textContent = item.subtitle;
          body.appendChild(subEl);
        }

        btn.appendChild(left);
        btn.appendChild(swatch);
        btn.appendChild(body);

        if (item.isShell) {
          var tag = document.createElement('span');
          tag.className = 'tl-shell-tag';
          tag.textContent = text.shellTag;
          btn.appendChild(tag);
        }

        btn.addEventListener('click', function () {
          takeOverByUser();
          selectSubsystem(state.selectedId === item.id ? null : item.id);
        });
        subsystemsListEl.appendChild(btn);
      })(state.subsystems[i]);
    }
  }

  function applyExplodeTransforms(internal) {
    if (!internal || state.baseTransforms.size === 0) return;
    var factor = clamp(state.currentExplode, 0, 1.5);
    var offsetByMeshIdx = new Map();
    if (factor > 0.0005) {
      for (var i = 0; i < state.subsystems.length; i += 1) {
        var item = state.subsystems[i];
        var off = item.explodeOffset || [0, 0, 0];
        if (off[0] === 0 && off[1] === 0 && off[2] === 0) continue;
        for (var j = 0; j < item.meshIndices.length; j += 1) {
          var idx = item.meshIndices[j];
          if (!offsetByMeshIdx.has(idx)) offsetByMeshIdx.set(idx, off);
        }
      }
    }

    var nextTransforms = new Map();
    state.baseTransforms.forEach(function (base, meshIdx) {
      var copy = new Float32Array(base);
      if (factor > 0.0005) {
        var delta = offsetByMeshIdx.get(meshIdx);
        if (delta) {
          copy[12] += delta[0] * factor;
          copy[13] += delta[1] * factor;
          copy[14] += delta[2] * factor;
        }
      }
      nextTransforms.set(meshIdx, copy);
    });

    if (typeof internal.updateMeshTransforms === 'function') {
      internal.updateMeshTransforms(nextTransforms);
    } else if (Array.isArray(internal.meshes)) {
      nextTransforms.forEach(function (mat, meshIdx) {
        var target = internal.meshes[meshIdx] && internal.meshes[meshIdx].transform;
        if (target && typeof target.set === 'function') target.set(mat);
      });
    }
  }

  function applyMaterialStates(internal) {
    var meshes = internal && Array.isArray(internal.meshes) ? internal.meshes : [];
    if (meshes.length === 0 || state.primitiveSnapshots.length === 0) return;

    var selectedSub = null;
    if (state.selectedId) {
      for (var i = 0; i < state.subsystems.length; i += 1) {
        if (state.subsystems[i].id === state.selectedId) {
          selectedSub = state.subsystems[i];
          break;
        }
      }
    }
    var selectedMeshSet = new Set(selectedSub ? selectedSub.meshIndices : []);
    var isolateMode = state.isolateActive && selectedSub !== null;

    for (var mIdx = 0; mIdx < meshes.length; mIdx += 1) {
      var mesh = meshes[mIdx];
      var snaps = state.primitiveSnapshots[mIdx];
      var prims = mesh && Array.isArray(mesh.primitives) ? mesh.primitives : [];
      if (!snaps || prims.length === 0) continue;

      var isSelected = selectedMeshSet.has(mIdx);
      var isShell = state.shellMeshIndices.has(mIdx);

      for (var p = 0; p < prims.length; p += 1) {
        var prim = prims[p];
        var snap = snaps[p];
        if (!prim || !snap) continue;

        if (!prim.baseColor || prim.baseColor.length < 4) {
          prim.baseColor = [snap.baseColor[0], snap.baseColor[1], snap.baseColor[2], snap.baseColor[3]];
        }

        var origAlpha = snap.baseColor[3];
        if (isolateMode) {
          if (isSelected) {
            prim.baseColor[3] = origAlpha;
            prim.alphaMode = snap.alphaMode;
          } else {
            prim.baseColor[3] = Math.min(origAlpha, 0.12);
            prim.alphaMode = 'BLEND';
          }
        } else if (state.xrayActive && isShell) {
          prim.baseColor[3] = Math.min(origAlpha, 0.20);
          prim.alphaMode = 'BLEND';
        } else {
          prim.baseColor[3] = origAlpha;
          prim.alphaMode = snap.alphaMode;
        }
      }
    }

    if (selectedSub) {
      if (typeof internal.setSelectedMeshes === 'function') {
        internal.setSelectedMeshes(selectedSub.meshNames);
      } else if (typeof internal.setSelectedMesh === 'function') {
        internal.setSelectedMesh(selectedSub.primaryMeshName || selectedSub.meshName);
      }
    } else {
      if (typeof internal.setSelectedMeshes === 'function') {
        internal.setSelectedMeshes([]);
      } else if (typeof internal.setSelectedMesh === 'function') {
        internal.setSelectedMesh('');
      }
    }
  }

  function applySceneRender(forceRender) {
    var internal = getInternalViewer();
    if (!internal) return;
    applyExplodeTransforms(internal);
    applyMaterialStates(internal);
    if (forceRender && typeof internal.render === 'function') {
      internal.render();
    }
    state.needsProjection = true;
  }

  function setCameraView(viewKey) {
    var preset = VIEW_PRESETS[viewKey];
    if (!preset) return;
    state.activeView = viewKey;
    var internal = getInternalViewer();
    if (internal && typeof internal.setCamera === 'function') {
      internal.setCamera(preset.theta, preset.phi, undefined, preset.zoom);
    }
    syncUiControls();
    state.needsProjection = true;
  }

  function selectSubsystem(id) {
    state.selectedId = id;
    if (!id && state.isolateActive) {
      state.isolateActive = false;
    }
    applySceneRender(true);
    syncUiControls();
    renderSubsystemsList();
  }

  function toggleXray() {
    state.xrayActive = !state.xrayActive;
    applySceneRender(true);
    syncUiControls();
  }

  function toggleIsolate() {
    if (!state.isolateActive) {
      if (!state.selectedId && state.subsystems.length > 0) {
        var firstCore = state.subsystems.find(function (s) { return !s.isShell; }) || state.subsystems[0];
        state.selectedId = firstCore.id;
      }
      if (state.selectedId) {
        state.isolateActive = true;
      }
    } else {
      state.isolateActive = false;
    }
    applySceneRender(true);
    syncUiControls();
    renderSubsystemsList();
  }

  function toggleLabels() {
    state.labelsVisible = !state.labelsVisible;
    state.needsProjection = true;
    syncUiControls();
  }

  function toggleOrbit() {
    state.orbitActive = !state.orbitActive;
    if (viewerEl) {
      if (state.orbitActive) viewerEl.setAttribute('auto-rotate', '');
      else viewerEl.removeAttribute('auto-rotate');
    }
    syncUiControls();
  }

  function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', state.theme);
    if (viewerEl) {
      viewerEl.setAttribute('exposure', state.theme === 'light' ? '1.22' : '1.06');
    }
    syncUiControls();
  }

  function toggleHud(forceHidden) {
    state.hudHidden = typeof forceHidden === 'boolean' ? forceHidden : !state.hudHidden;
    document.body.classList.toggle('is-hud-hidden', state.hudHidden);
    if (hudRestoreBtnEl) {
      hudRestoreBtnEl.style.display = state.hudHidden ? 'inline-flex' : 'none';
    }
  }

  function resetAll() {
    state.selectedId = null;
    state.xrayActive = false;
    state.isolateActive = false;
    state.targetExplode = 0;
    state.activeView = 'hero';
    var internal = getInternalViewer();
    if (internal && typeof internal.setCamera === 'function') {
      internal.setCamera(VIEW_PRESETS.hero.theta, VIEW_PRESETS.hero.phi, undefined, VIEW_PRESETS.hero.zoom);
    } else if (viewerEl && typeof viewerEl.resetCamera === 'function') {
      viewerEl.resetCamera();
    }
    applySceneRender(true);
    syncUiControls();
    renderSubsystemsList();
  }

  function takeOverByUser() {
    state.lastUserActivityAt = performance.now();
    if (state.autoTour) {
      state.autoTour = false;
      state.tourFocusId = null;
      syncUiControls();
    }
  }

  function resumeAutoTour() {
    state.autoTour = true;
    state.tourStageKey = '';
    state.lastUserActivityAt = performance.now();
    syncUiControls();
  }

  function relaxColumnYs(items, minY, maxY, stepH) {
    if (items.length === 0) return [];
    if (items.length === 1) return [clamp(items[0].anchorY, minY, maxY)];
    var span = Math.max(0, maxY - minY);
    var step = Math.min(stepH, Math.max(22, span / Math.max(1, items.length - 1)));
    var ys = items.map(function (it) { return clamp(it.anchorY, minY, maxY); });
    for (var i = 1; i < ys.length; i += 1) {
      ys[i] = Math.max(ys[i], ys[i - 1] + step);
    }
    if (ys[ys.length - 1] > maxY) {
      ys[ys.length - 1] = maxY;
      for (var j = ys.length - 2; j >= 0; j -= 1) {
        ys[j] = Math.min(ys[j], ys[j + 1] - step);
      }
    }
    if (ys[0] < minY) {
      ys[0] = minY;
      for (var k = 1; k < ys.length; k += 1) {
        ys[k] = Math.min(maxY, Math.max(ys[k], ys[k - 1] + step));
      }
    }
    return ys.map(function (y) { return clamp(y, minY, maxY); });
  }

  function projectCallouts() {
    if (!leadersSvgEl || !pinsLayerEl) return;
    if (!state.labelsVisible || !state.loaded || state.subsystems.length === 0) {
      if (state.lastProjectedSig !== 'empty') {
        leadersSvgEl.innerHTML = '';
        pinsLayerEl.innerHTML = '';
        state.lastProjectedSig = 'empty';
      }
      return;
    }

    var internal = getInternalViewer();
    if (!internal || typeof internal.projectPointToScreen !== 'function' || !viewerEl) return;

    var rect = viewerEl.getBoundingClientRect();
    var vw = rect.width;
    var vh = rect.height;
    if (vw <= 0 || vh <= 0) return;

    var projected = [];
    for (var i = 0; i < state.subsystems.length; i += 1) {
      var item = state.subsystems[i];
      var off = item.explodeOffset || [0, 0, 0];
      var wp = [
        item.anchor[0] + off[0] * state.currentExplode,
        item.anchor[1] + off[1] * state.currentExplode,
        item.anchor[2] + off[2] * state.currentExplode
      ];
      var pt = internal.projectPointToScreen(wp);
      if (!pt || !pt.visible || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
      if (pt.x < 12 || pt.x > vw - 12 || pt.y < 12 || pt.y > vh - 12) continue;
      projected.push({
        item: item,
        anchorX: pt.x,
        anchorY: pt.y,
        z: pt.z,
        selected: state.selectedId === item.id,
        pulsing: state.autoTour && state.tourFocusId === item.id
      });
    }

    if (projected.length === 0) {
      if (state.lastProjectedSig !== 'empty') {
        leadersSvgEl.innerHTML = '';
        pinsLayerEl.innerHTML = '';
        state.lastProjectedSig = 'empty';
      }
      return;
    }

    var compactViewport = vw < 760;
    var consoleClearanceRight = (!state.hudHidden && vw >= 920) ? 330 : 24;
    var padLeft = 20;
    var padRight = consoleClearanceRight;
    var minY = 74;
    var maxY = Math.max(minY + 40, vh - 96);

    var leftCol = [];
    var rightCol = [];
    var midX = (vw - consoleClearanceRight + padLeft) * 0.52;

    for (var p = 0; p < projected.length; p += 1) {
      var entry = projected[p];
      if (entry.anchorX <= midX || compactViewport) leftCol.push(entry);
      else rightCol.push(entry);
    }
    leftCol.sort(function (a, b) { return a.anchorY - b.anchorY; });
    rightCol.sort(function (a, b) { return a.anchorY - b.anchorY; });

    var leftYs = relaxColumnYs(leftCol, minY, maxY, 28);
    var rightYs = relaxColumnYs(rightCol, minY, maxY, 28);

    var sigParts = [];
    var svgParts = [];
    var pinsFrag = document.createDocumentFragment();

    function buildEntry(entry, side, labelY) {
      var isSel = entry.selected || entry.pulsing;
      var accent = entry.item.colorHex || '#e3562a';
      var dockX = side === 'left'
        ? clamp(padLeft + 132, padLeft + 80, vw * 0.36)
        : clamp(vw - padRight - 132, vw * 0.56, vw - padRight - 16);
      var elbowX = side === 'left' ? dockX + 18 : dockX - 18;
      var ax = Math.round(entry.anchorX * 10) / 10;
      var ay = Math.round(entry.anchorY * 10) / 10;
      var ly = Math.round(labelY * 10) / 10;
      var dx = Math.round(dockX * 10) / 10;
      var ex = Math.round(elbowX * 10) / 10;

      sigParts.push(entry.item.id + ':' + ax + ',' + ay + ',' + ly + ',' + (isSel ? 1 : 0) + ',' + (entry.pulsing ? 1 : 0));

      if (!compactViewport) {
        svgParts.push(
          '<polyline points="' + ax + ',' + ay + ' ' + ex + ',' + ly + ' ' + dx + ',' + ly + '" fill="none" stroke="' +
          (isSel ? accent : 'currentColor') + '" stroke-opacity="' + (isSel ? '0.92' : '0.42') +
          '" stroke-width="' + (isSel ? '1.6' : '1') + '" stroke-linecap="round" stroke-linejoin="round" />'
        );
      }

      var pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'tl-pin' + (isSel ? ' is-active' : '') + (entry.pulsing ? ' is-pulsing' : '');
      pinBtn.style.left = ax + 'px';
      pinBtn.style.top = ay + 'px';
      pinBtn.style.setProperty('--pin-accent', accent);
      pinBtn.title = entry.item.label;
      pinBtn.setAttribute('aria-label', entry.item.label);
      pinBtn.innerHTML = '<span class="tl-pin-sq">■</span>';
      pinBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        takeOverByUser();
        selectSubsystem(state.selectedId === entry.item.id ? null : entry.item.id);
      });
      pinsFrag.appendChild(pinBtn);

      if (!compactViewport) {
        var tagBtn = document.createElement('button');
        tagBtn.type = 'button';
        tagBtn.className = 'tl-callout' + (side === 'left' ? ' is-left' : ' is-right') + (isSel ? ' is-active' : '');
        tagBtn.style.left = dx + 'px';
        tagBtn.style.top = ly + 'px';
        tagBtn.style.setProperty('--pin-accent', accent);

        var numSpan = document.createElement('span');
        numSpan.className = 'tl-callout-num';
        numSpan.textContent = String(entry.item.indexBadge).padStart(2, '0');
        var lblSpan = document.createElement('span');
        lblSpan.className = 'tl-callout-lbl';
        lblSpan.textContent = entry.item.label;
        tagBtn.appendChild(numSpan);
        tagBtn.appendChild(lblSpan);
        tagBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          takeOverByUser();
          selectSubsystem(state.selectedId === entry.item.id ? null : entry.item.id);
        });
        pinsFrag.appendChild(tagBtn);
      }
    }

    for (var li = 0; li < leftCol.length; li += 1) {
      buildEntry(leftCol[li], 'left', leftYs[li]);
    }
    for (var ri = 0; ri < rightCol.length; ri += 1) {
      buildEntry(rightCol[ri], 'right', rightYs[ri]);
    }

    var sig = sigParts.join('|') + '::' + (compactViewport ? '1' : '0') + '::' + (state.hudHidden ? '1' : '0');
    if (sig === state.lastProjectedSig) return;
    state.lastProjectedSig = sig;
    leadersSvgEl.innerHTML = svgParts.join('');
    pinsLayerEl.innerHTML = '';
    pinsLayerEl.appendChild(pinsFrag);
  }

  function syncUiControls() {
    var pct = Math.round(clamp(state.targetExplode, 0, 1) * 100);
    if (explodeSliderEl && Number(explodeSliderEl.value) !== pct) {
      explodeSliderEl.value = String(pct);
    }
    if (explodePctEl) {
      explodePctEl.textContent = pct + '%';
    }

    if (tourPillEl) {
      tourPillEl.classList.toggle('is-active', state.autoTour);
    }
    if (tourDotEl) {
      tourDotEl.style.display = state.autoTour ? 'inline-block' : 'none';
    }
    if (tourTextEl) {
      tourTextEl.textContent = state.autoTour ? text.autoTourActive : ('▶ ' + text.autoTourResume);
    }
    if (playBtnEl) {
      playBtnEl.textContent = state.autoTour ? '❚❚' : '▶';
      playBtnEl.setAttribute('aria-pressed', state.autoTour ? 'true' : 'false');
    }

    var viewBtns = document.querySelectorAll('[data-view]');
    for (var i = 0; i < viewBtns.length; i += 1) {
      var b = viewBtns[i];
      b.classList.toggle('is-active', b.getAttribute('data-view') === state.activeView);
    }

    var toggleMap = {
      labels: state.labelsVisible,
      xray: state.xrayActive,
      isolate: state.isolateActive,
      exploded: state.targetExplode > 0.05,
      orbit: state.orbitActive,
      theme: state.theme === 'dark'
    };
    Object.keys(toggleMap).forEach(function (key) {
      var btn = document.getElementById('tl-toggle-' + key);
      if (btn) btn.classList.toggle('is-active', Boolean(toggleMap[key]));
    });

    var speedBtns = document.querySelectorAll('[data-speed]');
    for (var s = 0; s < speedBtns.length; s += 1) {
      var sb = speedBtns[s];
      sb.classList.toggle('is-active', Number(sb.getAttribute('data-speed')) === state.playbackSpeed);
    }

    if (phaseLabelEl && !state.autoTour) {
      phaseLabelEl.textContent = text.phaseManual;
    }
  }

  function stepAutoTour(dt) {
    state.tourElapsed = (state.tourElapsed + dt * state.playbackSpeed) % TOUR_DURATION_SEC;
    var t = state.tourElapsed;

    if (tourProgressEl) {
      tourProgressEl.style.width = ((t / TOUR_DURATION_SEC) * 100).toFixed(2) + '%';
    }

    var stageKey = '';
    var internal = getInternalViewer();
    var coreSubs = state.subsystems.filter(function (s) { return !s.isShell; });
    if (coreSubs.length === 0) coreSubs = state.subsystems;

    if (t < 3.5) {
      stageKey = 'hero';
      state.targetExplode = 0;
      if (state.tourStageKey !== stageKey) {
        state.xrayActive = false;
        state.isolateActive = false;
        state.selectedId = null;
        state.tourFocusId = null;
        setCameraView('hero');
        applySceneRender(true);
        renderSubsystemsList();
        if (phaseLabelEl) phaseLabelEl.textContent = text.phaseHero;
      }
    } else if (t < 7.5) {
      stageKey = 'explode';
      var p = smoothstep01((t - 3.5) / 3.2);
      state.targetExplode = lerp(0, 0.85, p);
      if (state.tourStageKey !== stageKey) {
        state.xrayActive = false;
        state.isolateActive = false;
        state.selectedId = null;
        state.tourFocusId = null;
        if (internal && typeof internal.setCamera === 'function') {
          internal.setCamera(48, 28, undefined, 0.94);
        }
        applySceneRender(true);
        renderSubsystemsList();
        if (phaseLabelEl) phaseLabelEl.textContent = text.phaseExplode;
      }
    } else if (t < 11.0) {
      stageKey = 'xray';
      state.targetExplode = 0.65;
      if (state.tourStageKey !== stageKey) {
        state.xrayActive = state.shellMeshIndices.size > 0;
        state.isolateActive = false;
        state.selectedId = null;
        state.tourFocusId = null;
        state.activeView = state.shellMeshIndices.size > 0 ? 'front' : 'top';
        if (internal && typeof internal.setCamera === 'function') {
          internal.setCamera(22, 34, undefined, 1.04);
        }
        applySceneRender(true);
        renderSubsystemsList();
        if (phaseLabelEl) phaseLabelEl.textContent = text.phaseXray;
      }
    } else if (t < 20.5) {
      var focusList = coreSubs.slice(0, Math.min(4, coreSubs.length));
      if (focusList.length > 0) {
        var span = 9.5 / focusList.length;
        var slot = Math.min(focusList.length - 1, Math.floor((t - 11.0) / span));
        var targetSub = focusList[slot];
        stageKey = 'isolate:' + targetSub.id;
        state.targetExplode = 0.72;
        if (state.tourStageKey !== stageKey) {
          state.xrayActive = false;
          state.isolateActive = true;
          state.selectedId = targetSub.id;
          state.tourFocusId = targetSub.id;
          var tourViews = ['hero', 'side', 'top', 'front'];
          var chosenView = tourViews[slot % tourViews.length];
          setCameraView(chosenView);
          applySceneRender(true);
          renderSubsystemsList();
          if (phaseLabelEl) phaseLabelEl.textContent = text.phaseIsolate + ' · ' + targetSub.label;
        }
      } else {
        stageKey = 'isolate:none';
        state.targetExplode = 0.55;
        if (state.tourStageKey !== stageKey) {
          setCameraView('side');
        }
      }
    } else {
      stageKey = 'assemble';
      var pAsm = smoothstep01((t - 20.5) / 2.8);
      state.targetExplode = lerp(0.72, 0, pAsm);
      if (state.tourStageKey !== stageKey) {
        state.xrayActive = false;
        state.isolateActive = false;
        state.selectedId = null;
        state.tourFocusId = null;
        setCameraView('hero');
        applySceneRender(true);
        renderSubsystemsList();
        if (phaseLabelEl) phaseLabelEl.textContent = text.phaseAssemble;
      }
    }

    state.tourStageKey = stageKey;
    syncUiControls();
  }

  var lastTick = performance.now();
  function tick(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
    lastTick = now;

    if (state.loaded && !document.hidden) {
      if (state.autoTour) {
        stepAutoTour(dt);
      } else if (now - state.lastUserActivityAt >= IDLE_RESUME_MS) {
        resumeAutoTour();
      }

      var diff = state.targetExplode - state.currentExplode;
      if (Math.abs(diff) > 0.001) {
        state.currentExplode += diff * Math.min(1, dt * 8 * state.playbackSpeed);
        if (Math.abs(state.targetExplode - state.currentExplode) <= 0.001) {
          state.currentExplode = state.targetExplode;
        }
        var internal = getInternalViewer();
        if (internal) {
          applyExplodeTransforms(internal);
          if (typeof internal.render === 'function') internal.render();
        }
        state.needsProjection = true;
      }

      if (state.needsProjection || state.autoTour || state.orbitActive) {
        projectCallouts();
        state.needsProjection = false;
      }
    }

    requestAnimationFrame(tick);
  }

  function handleSceneLoaded() {
    if (state.loaded) return;
    var internal = getInternalViewer();
    if (!internal) return;
    state.loaded = true;
    snapshotSceneState(internal);
    extractSubsystems(internal);
    renderOverview(internal);
    renderSubsystemsList();
    applySceneRender(true);
    syncUiControls();
    state.needsProjection = true;
    if (statusDotEl) statusDotEl.className = 'tl-status-dot is-ready';
    if (statusTextEl) statusTextEl.textContent = text.statusReady;
  }

  // Bind UI controls
  document.querySelectorAll('[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      takeOverByUser();
      setCameraView(btn.getAttribute('data-view'));
    });
  });

  var toggleBind = {
    labels: toggleLabels,
    xray: toggleXray,
    isolate: toggleIsolate,
    exploded: function () {
      state.targetExplode = state.targetExplode > 0.05 ? 0 : 1;
      syncUiControls();
    },
    orbit: toggleOrbit,
    theme: toggleTheme
  };
  Object.keys(toggleBind).forEach(function (key) {
    var el = document.getElementById('tl-toggle-' + key);
    if (el) {
      el.addEventListener('click', function () {
        takeOverByUser();
        toggleBind[key]();
      });
    }
  });

  var resetBtnEl = document.getElementById('tl-btn-reset');
  if (resetBtnEl) {
    resetBtnEl.addEventListener('click', function () {
      takeOverByUser();
      resetAll();
    });
  }

  if (tourPillEl) {
    tourPillEl.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (state.autoTour) {
        takeOverByUser();
      } else {
        resumeAutoTour();
      }
    });
  }

  if (playBtnEl) {
    playBtnEl.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (state.autoTour) {
        takeOverByUser();
      } else {
        resumeAutoTour();
      }
    });
  }

  if (explodeSliderEl) {
    explodeSliderEl.addEventListener('input', function () {
      takeOverByUser();
      state.targetExplode = clamp(Number(explodeSliderEl.value) / 100, 0, 1);
      syncUiControls();
    });
  }

  document.querySelectorAll('[data-speed]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.lastUserActivityAt = performance.now();
      state.playbackSpeed = Number(btn.getAttribute('data-speed')) || 1;
      syncUiControls();
    });
  });

  if (hudHideBtnEl) {
    hudHideBtnEl.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleHud(true);
    });
  }
  if (hudRestoreBtnEl) {
    hudRestoreBtnEl.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleHud(false);
    });
  }

  // User takeover on pointer / wheel / keydown
  function isTourControlTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest('#tl-tour-pill') ||
      target.closest('#tl-btn-play') ||
      target.closest('#tl-hud-hide') ||
      target.closest('#tl-hud-restore')
    );
  }

  window.addEventListener('pointerdown', function (ev) {
    if (isTourControlTarget(ev.target)) return;
    takeOverByUser();
  }, true);

  window.addEventListener('wheel', function () {
    takeOverByUser();
  }, { passive: true });

  window.addEventListener('resize', function () {
    state.needsProjection = true;
  });

  window.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' && ev.target.type !== 'range') return;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return;

    var key = ev.key;
    if (key === ' ') {
      ev.preventDefault();
      if (state.autoTour) takeOverByUser();
      else resumeAutoTour();
      return;
    }

    takeOverByUser();

    if (key === 'h' || key === 'H') {
      toggleHud();
    } else if (key === '1') {
      setCameraView('hero');
    } else if (key === '2') {
      setCameraView('front');
    } else if (key === '3') {
      setCameraView('side');
    } else if (key === '4') {
      setCameraView('top');
    } else if (key === 'x' || key === 'X') {
      toggleXray();
    } else if (key === 'i' || key === 'I') {
      toggleIsolate();
    } else if (key === 'r' || key === 'R') {
      resetAll();
    }
  });

  // Initial overview population before executing scene script
  renderOverview(null);
  syncUiControls();

  if (viewerEl) {
    viewerEl.addEventListener('three-load', function () {
      handleSceneLoaded();
    });
    viewerEl.addEventListener('camera-change', function () {
      state.needsProjection = true;
    });
    viewerEl.addEventListener('meshclick', function (ev) {
      var detail = ev && ev.detail ? ev.detail : null;
      var clickedName = detail && detail.meshName ? String(detail.meshName).trim() : '';
      var clickedNodeIdx = detail && typeof detail.nodeIndex === 'number' ? detail.nodeIndex : -1;
      var match = state.subsystems.find(function (item) {
        return (clickedName && (item.meshName === clickedName || item.primaryMeshName === clickedName || item.meshNames.indexOf(clickedName) >= 0)) ||
          (clickedNodeIdx >= 0 && item.nodeIndex === clickedNodeIdx);
      });
      if (match) {
        takeOverByUser();
        selectSubsystem(match.id);
      }
    });
    viewerEl.addEventListener('three-error', function (ev) {
      var msg = (ev && ev.detail && ev.detail.message) || text.statusError;
      if (statusDotEl) statusDotEl.className = 'tl-status-dot is-error';
      if (statusTextEl) statusTextEl.textContent = text.statusError;
      if (errorBannerEl) {
        errorBannerEl.textContent = String(msg);
        errorBannerEl.style.display = 'block';
      }
    });

    if (typeof viewerEl.executeScript === 'function' && sceneCode.trim()) {
      viewerEl.executeScript(sceneCode).then(function () {
        handleSceneLoaded();
      }).catch(function (err) {
        var msg = (err && err.message) || String(err || text.statusError);
        if (statusDotEl) statusDotEl.className = 'tl-status-dot is-error';
        if (statusTextEl) statusTextEl.textContent = text.statusError;
        if (errorBannerEl) {
          errorBannerEl.textContent = msg;
          errorBannerEl.style.display = 'block';
        }
      });
    }
  }

  requestAnimationFrame(tick);
})();
`;
}

/**
 * Deterministically build an offline, single-file interactive Teardown HTML document
 * for a Three-Live 3D scene script. Zero external requests, file:// friendly.
 */
export function buildTeardownStandaloneHtml(options: BuildTeardownStandaloneHtmlOptions): string {
  const normalizedCode = normalizeThreeLiveCodeClient(options.code) || String(options.code ?? '').trim();
  const locale: TeardownLocale = options.locale === 'zh' ? 'zh' : 'en';
  const requiredKits = Array.isArray(options.requiredKits) ? [...options.requiredKits] : [];
  const kitSources = Array.isArray(options.kitSources)
    ? options.kitSources.filter((src) => typeof src === 'string' && src.trim().length > 0)
    : [];
  const studioSource = typeof options.studioSource === 'string' ? options.studioSource : '';
  const generatedAt = options.generatedAt?.trim() || '';

  const { extractedTeardown, specMetrics, resolvedTitle } = extractStaticTeardownMetadata(
    normalizedCode,
    options.designConcept,
    options.title,
    locale,
  );

  const staticMeta: StaticTeardownBundleMeta = {
    title: resolvedTitle,
    designConcept: cleanDesignConceptSummary(options.designConcept),
    locale,
    generatedAt,
    requiredKits,
    extractedTeardown,
    specMetrics,
  };

  const labels =
    locale === 'zh'
      ? {
          autoTourActive: '巡礼演示中 · 点击接管',
          overviewCode: '01',
          overviewTitle: '技术总览',
          subsystemsCode: '02',
          subsystemsTitle: '核心子系统',
          viewsCode: '03',
          viewsTitle: '工程视角',
          displayCode: '04',
          displayTitle: '显示控制',
          operationCode: '05',
          operationTitle: '拆解时序',
          viewHero: '标准轴测',
          viewFront: '正视',
          viewSide: '侧视',
          viewTop: '俯视 3/4',
          btnLabels: '标注',
          btnXray: '透视',
          btnIsolate: '隔离',
          btnExploded: '爆炸拆解',
          btnOrbit: '旋转',
          btnTheme: '主题',
          btnReset: '复位',
          hudHide: '隐藏面板',
          hudShow: '显示面板',
          compiling: '正在编译 WebGL2 3D 场景...',
          phaseHero: '主视角',
          shortcutsHint: 'Space 暂停 · 1-4 视角 · X 透视 · I 隔离 · H 面板 · R 复位',
        }
      : {
          autoTourActive: 'AUTO TOUR · CLICK TO TAKE OVER',
          overviewCode: '01',
          overviewTitle: 'OVERVIEW',
          subsystemsCode: '02',
          subsystemsTitle: 'SUBSYSTEMS',
          viewsCode: '03',
          viewsTitle: 'VIEWS',
          displayCode: '04',
          displayTitle: 'DISPLAY',
          operationCode: '05',
          operationTitle: 'OPERATION',
          viewHero: 'HERO',
          viewFront: 'FRONT',
          viewSide: 'SIDE',
          viewTop: 'TOP 3/4',
          btnLabels: 'LABELS',
          btnXray: 'X-RAY',
          btnIsolate: 'ISOLATE',
          btnExploded: 'EXPLODED',
          btnOrbit: 'ORBIT',
          btnTheme: 'THEME',
          btnReset: 'RESET',
          hudHide: 'HIDE HUD',
          hudShow: 'SHOW HUD',
          compiling: 'COMPILING WEBGL2 SCENE...',
          phaseHero: 'HERO',
          shortcutsHint: 'Space Tour · 1-4 Views · X X-Ray · I Isolate · H HUD · R Reset',
        };

  const optionalStudioTag = studioSource.trim()
    ? `\n  <script id="tl-engine-studio">${escapeInlineScript(studioSource)}</script>`
    : '';
  const optionalKitsTag =
    kitSources.length > 0
      ? `\n  <script id="tl-engine-kits">${escapeInlineScript(kitSources.join('\n;\n'))}</script>`
      : '';

  const safeTitle = escapeHtml(resolvedTitle);
  const safeBadge = escapeHtml(extractedTeardown.code || 'TD-01');
  const safeCategory = escapeHtml(
    extractedTeardown.category || (locale === 'zh' ? '3D 结构拆解' : 'SPATIAL ASSEMBLY'),
  );
  const safeSummary = escapeHtml(extractedTeardown.summary || '');
  const safeDate = escapeHtml(generatedAt);

  return `<!DOCTYPE html>
<html lang="${locale === 'zh' ? 'zh-CN' : 'en'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none';" />
  <title>${safeTitle} — Teardown</title>
  <style>
    :root {
      --bg-stage: radial-gradient(ellipse 78% 68% at 50% 44%, #f9f8f5 0%, #f4f3ef 54%, #e4e0d8 100%);
      --grid-line: rgba(24, 24, 27, 0.045);
      --panel-bg: rgba(250, 249, 246, 0.84);
      --panel-border: rgba(24, 24, 27, 0.12);
      --panel-shadow: 0 12px 32px rgba(24, 24, 27, 0.08);
      --text-primary: #141416;
      --text-secondary: #52525b;
      --text-muted: #71717a;
      --btn-bg: rgba(255, 255, 255, 0.72);
      --btn-hover: rgba(255, 255, 255, 0.96);
      --accent: #e3562a;
      --accent-soft: rgba(227, 86, 42, 0.14);
      --pin-bg: #141416;
      --pin-fg: #ffffff;
      --font-mono: ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace;
      --font-sans: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;
    }

    body[data-theme="dark"] {
      --bg-stage: radial-gradient(ellipse 78% 68% at 50% 44%, #181a20 0%, #0e1014 58%, #0b0c0e 100%);
      --grid-line: rgba(244, 243, 239, 0.055);
      --panel-bg: rgba(15, 17, 21, 0.84);
      --panel-border: rgba(244, 243, 239, 0.13);
      --panel-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
      --text-primary: #f4f3ef;
      --text-secondary: #a1a1aa;
      --text-muted: #71717a;
      --btn-bg: rgba(28, 31, 38, 0.82);
      --btn-hover: rgba(42, 46, 56, 0.96);
      --pin-bg: #f4f3ef;
      --pin-fg: #0b0c0e;
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: var(--bg-stage);
      color: var(--text-primary);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      user-select: none;
    }

    .tl-stage {
      position: relative;
      width: 100%;
      height: 100%;
      background: var(--bg-stage);
    }

    .tl-grid-bg {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
        linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
      background-size: 36px 36px;
      mask-image: radial-gradient(ellipse 85% 75% at 50% 48%, #000 45%, transparent 100%);
    }

    #viewer {
      position: relative;
      z-index: 1;
      display: block;
      width: 100%;
      height: 100%;
      outline: none;
    }

    .tl-overlay {
      position: absolute;
      inset: 0;
      z-index: 5;
      pointer-events: none;
      overflow: hidden;
      color: var(--text-secondary);
    }

    .tl-leaders {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    .tl-pins {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .tl-pin {
      position: absolute;
      transform: translate(-50%, -50%);
      pointer-events: auto;
      width: 18px;
      height: 18px;
      padding: 0;
      border: 1.5px solid var(--pin-fg);
      border-radius: 3px;
      background: var(--pin-bg);
      color: var(--pin-fg);
      font-size: 8px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
      transition: transform 0.16s ease, background-color 0.16s ease;
    }
    .tl-pin:hover, .tl-pin.is-active {
      background: var(--pin-accent, var(--accent));
      color: #ffffff;
      transform: translate(-50%, -50%) scale(1.18);
      z-index: 8;
    }
    .tl-pin.is-pulsing::after {
      content: '';
      position: absolute;
      inset: -6px;
      border-radius: 5px;
      border: 1.5px solid var(--accent);
      animation: tlPulseRing 1.4s cubic-bezier(0.2, 0.8, 0.2, 1) infinite;
    }
    @keyframes tlPulseRing {
      0% { transform: scale(0.85); opacity: 0.9; }
      100% { transform: scale(1.65); opacity: 0; }
    }

    .tl-callout {
      position: absolute;
      transform: translate(-50%, -50%);
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 184px;
      padding: 3px 8px 3px 5px;
      border-radius: 5px;
      border: 1px solid var(--panel-border);
      background: var(--panel-bg);
      backdrop-filter: blur(10px);
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 10.5px;
      line-height: 1.25;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
      transition: border-color 0.16s ease, transform 0.16s ease;
    }
    .tl-callout.is-left { transform: translate(-100%, -50%); }
    .tl-callout.is-right { transform: translate(0, -50%); }
    .tl-callout:hover, .tl-callout.is-active {
      border-color: var(--pin-accent, var(--accent));
      z-index: 8;
    }
    .tl-callout-num {
      font-size: 9px;
      font-weight: 700;
      padding: 1px 4px;
      border-radius: 3px;
      background: var(--pin-accent, var(--accent));
      color: #ffffff;
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }
    .tl-callout-lbl {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-weight: 500;
    }

    /* HUD Containers */
    .tl-hud-item {
      transition: opacity 0.22s ease, transform 0.22s ease;
    }
    body.is-hud-hidden .tl-hud-item {
      opacity: 0;
      pointer-events: none !important;
      transform: translateY(4px);
    }

    /* Top-left machine header */
    .tl-header {
      position: absolute;
      top: 16px;
      left: 16px;
      z-index: 10;
      max-width: min(360px, calc(100vw - 32px));
      padding: 11px 14px;
      border-radius: 10px;
      border: 1px solid var(--panel-border);
      background: var(--panel-bg);
      backdrop-filter: blur(14px);
      box-shadow: var(--panel-shadow);
    }
    .tl-header-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 5px;
    }
    .tl-header-badges {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .tl-code-badge {
      display: inline-flex;
      align-items: center;
      padding: 2px 7px;
      border-radius: 4px;
      background: var(--accent);
      color: #ffffff;
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }
    .tl-category {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.07em;
      color: var(--text-secondary);
      text-transform: uppercase;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tl-title {
      margin: 0;
      font-size: 15px;
      font-weight: 650;
      letter-spacing: -0.015em;
      line-height: 1.25;
      color: var(--text-primary);
    }
    .tl-status-row {
      margin-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }
    .tl-status-left {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .tl-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: #f59e0b;
      flex-shrink: 0;
    }
    .tl-status-dot.is-ready { background: #10b981; }
    .tl-status-dot.is-error { background: #ef4444; }

    /* Top-center Auto-Tour Pill */
    .tl-tour-pill {
      position: absolute;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 12;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 14px;
      border-radius: 999px;
      border: 1px solid var(--panel-border);
      background: var(--panel-bg);
      backdrop-filter: blur(14px);
      box-shadow: var(--panel-shadow);
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.06em;
      cursor: pointer;
      white-space: nowrap;
      transition: border-color 0.18s ease, background-color 0.18s ease;
    }
    .tl-tour-pill.is-active {
      border-color: rgba(227, 86, 42, 0.45);
    }
    .tl-tour-pill:hover {
      border-color: var(--accent);
    }
    .tl-tour-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--accent);
      box-shadow: 0 0 0 0 rgba(227, 86, 42, 0.55);
      animation: tlDotPulse 1.6s infinite;
    }
    @keyframes tlDotPulse {
      0% { box-shadow: 0 0 0 0 rgba(227, 86, 42, 0.55); }
      70% { box-shadow: 0 0 0 7px rgba(227, 86, 42, 0); }
      100% { box-shadow: 0 0 0 0 rgba(227, 86, 42, 0); }
    }

    /* Right-side numbered console cards */
    .tl-console {
      position: absolute;
      top: 16px;
      right: 16px;
      bottom: 84px;
      z-index: 10;
      width: 296px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
      padding-right: 2px;
    }
    .tl-console::-webkit-scrollbar { width: 4px; }
    .tl-console::-webkit-scrollbar-thumb {
      background: var(--panel-border);
      border-radius: 999px;
    }

    .tl-card {
      border-radius: 10px;
      border: 1px solid var(--panel-border);
      background: var(--panel-bg);
      backdrop-filter: blur(14px);
      box-shadow: var(--panel-shadow);
      padding: 10px 12px;
      flex-shrink: 0;
    }
    .tl-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--text-secondary);
    }
    .tl-card-num {
      color: var(--accent);
      margin-right: 6px;
      font-variant-numeric: tabular-nums;
    }
    .tl-summary {
      margin: 0 0 8px 0;
      font-size: 11.5px;
      line-height: 1.48;
      color: var(--text-secondary);
    }
    .tl-specs {
      display: grid;
      grid-template-columns: 1fr;
      gap: 4px;
    }
    .tl-spec-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      padding: 3px 0;
      border-top: 1px dashed var(--panel-border);
      font-family: var(--font-mono);
      font-size: 10.5px;
      font-variant-numeric: tabular-nums;
    }
    .tl-spec-key { color: var(--text-muted); }
    .tl-spec-val { color: var(--text-primary); font-weight: 600; text-align: right; }

    .tl-subsystems-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-height: 210px;
      overflow-y: auto;
    }
    .tl-sub-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 5px 7px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-primary);
      text-align: left;
      cursor: pointer;
      transition: background-color 0.14s ease, border-color 0.14s ease;
    }
    .tl-sub-item:hover {
      background: var(--btn-bg);
      border-color: var(--panel-border);
    }
    .tl-sub-item.is-selected {
      background: var(--accent-soft);
      border-color: rgba(227, 86, 42, 0.55);
    }
    .tl-sub-idx {
      font-family: var(--font-mono);
      font-size: 9.5px;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }
    .tl-sub-swatch {
      width: 7px;
      height: 7px;
      border-radius: 2px;
      flex-shrink: 0;
    }
    .tl-sub-body {
      min-width: 0;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .tl-sub-name {
      font-size: 11.5px;
      font-weight: 550;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tl-sub-desc {
      font-size: 10px;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tl-shell-tag {
      font-family: var(--font-mono);
      font-size: 8.5px;
      font-weight: 700;
      padding: 1px 4px;
      border-radius: 3px;
      border: 1px solid var(--panel-border);
      color: var(--text-muted);
      flex-shrink: 0;
    }
    .tl-empty {
      padding: 8px 4px;
      font-size: 11px;
      color: var(--text-muted);
      text-align: center;
    }

    .tl-grid-4 {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 5px;
    }
    .tl-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 5px;
    }
    .tl-ctrl-btn {
      padding: 6px 4px;
      border-radius: 6px;
      border: 1px solid var(--panel-border);
      background: var(--btn-bg);
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.04em;
      cursor: pointer;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: all 0.14s ease;
    }
    .tl-ctrl-btn:hover {
      background: var(--btn-hover);
      border-color: var(--text-muted);
    }
    .tl-ctrl-btn.is-active {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .tl-btn-mini {
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid var(--panel-border);
      background: var(--btn-bg);
      color: var(--text-secondary);
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .tl-btn-mini:hover {
      color: var(--text-primary);
      border-color: var(--text-muted);
    }

    /* Bottom-center 05 OPERATION timeline */
    .tl-operation {
      position: absolute;
      left: 50%;
      bottom: 18px;
      transform: translateX(-50%);
      z-index: 12;
      width: min(560px, calc(100vw - 32px));
      padding: 9px 14px 11px;
      border-radius: 12px;
      border: 1px solid var(--panel-border);
      background: var(--panel-bg);
      backdrop-filter: blur(14px);
      box-shadow: var(--panel-shadow);
    }
    .tl-op-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .tl-op-tag {
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--text-secondary);
      white-space: nowrap;
    }
    .tl-op-tag span { color: var(--accent); margin-right: 4px; }
    .tl-play-btn {
      width: 26px;
      height: 26px;
      border-radius: 6px;
      border: 1px solid var(--panel-border);
      background: var(--btn-bg);
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 10px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .tl-play-btn:hover { border-color: var(--accent); color: var(--accent); }
    .tl-slider {
      flex: 1;
      min-width: 80px;
      accent-color: var(--accent);
      cursor: pointer;
      height: 4px;
    }
    .tl-pct {
      width: 38px;
      text-align: right;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--text-primary);
    }
    .tl-speed-group {
      display: inline-flex;
      border-radius: 6px;
      border: 1px solid var(--panel-border);
      overflow: hidden;
      flex-shrink: 0;
    }
    .tl-speed-btn {
      padding: 3px 6px;
      border: none;
      background: var(--btn-bg);
      color: var(--text-secondary);
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
    }
    .tl-speed-btn + .tl-speed-btn {
      border-left: 1px solid var(--panel-border);
    }
    .tl-speed-btn.is-active {
      background: var(--accent);
      color: #ffffff;
    }
    .tl-op-subrow {
      margin-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-family: var(--font-mono);
      font-size: 9px;
      color: var(--text-muted);
    }
    .tl-progress-track {
      position: relative;
      height: 2px;
      margin-top: 6px;
      border-radius: 999px;
      background: var(--panel-border);
      overflow: hidden;
    }
    .tl-progress-fill {
      height: 100%;
      width: 0%;
      background: var(--accent);
      transition: width 0.08s linear;
    }

    .tl-hud-restore {
      position: absolute;
      top: 16px;
      right: 16px;
      z-index: 20;
      display: none;
      align-items: center;
      gap: 6px;
      padding: 6px 11px;
      border-radius: 999px;
      border: 1px solid var(--panel-border);
      background: var(--panel-bg);
      backdrop-filter: blur(12px);
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: var(--panel-shadow);
    }

    .tl-error-banner {
      display: none;
      position: absolute;
      left: 50%;
      top: 64px;
      transform: translateX(-50%);
      z-index: 30;
      max-width: min(520px, calc(100vw - 32px));
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid rgba(239, 68, 68, 0.45);
      background: rgba(254, 242, 242, 0.94);
      color: #991b1b;
      font-family: var(--font-mono);
      font-size: 11px;
    }

    @media (max-width: 920px) {
      .tl-console {
        width: 244px;
        top: 64px;
      }
      .tl-tour-pill {
        top: auto;
        bottom: 84px;
      }
    }
    @media (max-width: 680px) {
      .tl-console {
        display: none;
      }
      .tl-header {
        max-width: calc(100vw - 32px);
      }
    }
  </style>
</head>
<body data-theme="light">
  <div class="tl-stage">
    <div class="tl-grid-bg"></div>

    <three-live id="viewer" sandbox="worker" allow-client-scripts camera-controls shadow-maps="pcf" shadow-intensity="0.44" shadow-softness="0.92" tone-mapping="neutral" exposure="1.22" outline-selected outline-color="#e3562a"></three-live>

    <div id="tl-overlay" class="tl-overlay">
      <svg id="tl-leaders" class="tl-leaders"></svg>
      <div id="tl-pins" class="tl-pins"></div>
    </div>

    <header class="tl-header tl-hud-item">
      <div class="tl-header-top">
        <div class="tl-header-badges">
          <span id="tl-badge-code" class="tl-code-badge">${safeBadge}</span>
          <span id="tl-category" class="tl-category">${safeCategory}</span>
        </div>
        <button id="tl-hud-hide" type="button" class="tl-btn-mini" title="H">${escapeHtml(labels.hudHide)}</button>
      </div>
      <h1 id="tl-title" class="tl-title">${safeTitle}</h1>
      <div class="tl-status-row">
        <span class="tl-status-left">
          <span id="tl-status-dot" class="tl-status-dot"></span>
          <span id="tl-status-text">${escapeHtml(labels.compiling)}</span>
        </span>
        ${safeDate ? `<span>${safeDate}</span>` : ''}
      </div>
    </header>

    <button id="tl-tour-pill" type="button" class="tl-tour-pill tl-hud-item is-active">
      <span id="tl-tour-dot" class="tl-tour-dot"></span>
      <span id="tl-tour-text">${escapeHtml(labels.autoTourActive)}</span>
    </button>

    <aside class="tl-console tl-hud-item">
      <section class="tl-card">
        <div class="tl-card-head">
          <span><span class="tl-card-num">${labels.overviewCode}</span>${escapeHtml(labels.overviewTitle)}</span>
        </div>
        <p id="tl-summary" class="tl-summary">${safeSummary}</p>
        <div id="tl-metrics" class="tl-specs"></div>
      </section>

      <section class="tl-card">
        <div class="tl-card-head">
          <span><span class="tl-card-num">${labels.subsystemsCode}</span>${escapeHtml(labels.subsystemsTitle)}</span>
          <span id="tl-subsystems-count" class="tl-card-num">00</span>
        </div>
        <div id="tl-subsystems-list" class="tl-subsystems-list"></div>
      </section>

      <section class="tl-card">
        <div class="tl-card-head">
          <span><span class="tl-card-num">${labels.viewsCode}</span>${escapeHtml(labels.viewsTitle)}</span>
          <span>1–4</span>
        </div>
        <div class="tl-grid-4">
          <button type="button" class="tl-ctrl-btn is-active" data-view="hero">${escapeHtml(labels.viewHero)}</button>
          <button type="button" class="tl-ctrl-btn" data-view="front">${escapeHtml(labels.viewFront)}</button>
          <button type="button" class="tl-ctrl-btn" data-view="side">${escapeHtml(labels.viewSide)}</button>
          <button type="button" class="tl-ctrl-btn" data-view="top">${escapeHtml(labels.viewTop)}</button>
        </div>
      </section>

      <section class="tl-card">
        <div class="tl-card-head">
          <span><span class="tl-card-num">${labels.displayCode}</span>${escapeHtml(labels.displayTitle)}</span>
          <button id="tl-btn-reset" type="button" class="tl-btn-mini" title="R">${escapeHtml(labels.btnReset)}</button>
        </div>
        <div class="tl-grid-3">
          <button id="tl-toggle-labels" type="button" class="tl-ctrl-btn is-active">${escapeHtml(labels.btnLabels)}</button>
          <button id="tl-toggle-xray" type="button" class="tl-ctrl-btn" title="X">${escapeHtml(labels.btnXray)}</button>
          <button id="tl-toggle-isolate" type="button" class="tl-ctrl-btn" title="I">${escapeHtml(labels.btnIsolate)}</button>
          <button id="tl-toggle-exploded" type="button" class="tl-ctrl-btn">${escapeHtml(labels.btnExploded)}</button>
          <button id="tl-toggle-orbit" type="button" class="tl-ctrl-btn">${escapeHtml(labels.btnOrbit)}</button>
          <button id="tl-toggle-theme" type="button" class="tl-ctrl-btn">${escapeHtml(labels.btnTheme)}</button>
        </div>
      </section>
    </aside>

    <div class="tl-operation tl-hud-item">
      <div class="tl-op-row">
        <span class="tl-op-tag"><span>${labels.operationCode}</span>${escapeHtml(labels.operationTitle)}</span>
        <button id="tl-btn-play" type="button" class="tl-play-btn" aria-pressed="true" title="Space">❚❚</button>
        <input id="tl-explode-slider" class="tl-slider" type="range" min="0" max="100" step="1" value="0" aria-label="Explode factor" />
        <span id="tl-explode-pct" class="tl-pct">0%</span>
        <div class="tl-speed-group">
          <button type="button" class="tl-speed-btn" data-speed="0.5">0.5×</button>
          <button type="button" class="tl-speed-btn is-active" data-speed="1">1×</button>
          <button type="button" class="tl-speed-btn" data-speed="2">2×</button>
        </div>
      </div>
      <div class="tl-op-subrow">
        <span id="tl-phase-label">${escapeHtml(labels.phaseHero)}</span>
        <span>${escapeHtml(labels.shortcutsHint)}</span>
      </div>
      <div class="tl-progress-track">
        <div id="tl-tour-progress" class="tl-progress-fill"></div>
      </div>
    </div>

    <button id="tl-hud-restore" type="button" class="tl-hud-restore">${escapeHtml(labels.hudShow)} (H)</button>
    <div id="tl-error-banner" class="tl-error-banner"></div>
  </div>

  <script id="tl-engine-base">${escapeInlineScript(options.baseEngineSource)}</script>${optionalStudioTag}${optionalKitsTag}
  <script id="tl-scene-code" type="text/plain">${escapeInlineScript(normalizedCode)}</script>
  <script id="tl-meta" type="application/json">${escapeInlineJson(staticMeta)}</script>
  <script id="tl-boot">${escapeInlineScript(buildInlineRuntimeScript())}</script>
</body>
</html>`;
}

/**
 * Normalize Three-Live code, fetch required offline runtime assets in parallel,
 * and compose a standalone single-file HTML teardown bundle.
 */
export async function createTeardownStandaloneHtml(
  options: CreateTeardownStandaloneHtmlOptions,
): Promise<string> {
  const normalizedCode = normalizeThreeLiveCodeClient(options.code);
  if (!normalizedCode) {
    throw new Error('Three-Live scene code is empty');
  }

  const sources = await fetchThreeLiveOfflineBundleSources(
    normalizedCode,
    options.origin,
    options.fetchImpl,
  );

  return buildTeardownStandaloneHtml({
    code: normalizedCode,
    baseEngineSource: sources.baseEngineSource,
    studioSource: sources.studioSource,
    kitSources: sources.kitSources,
    requiredKits: sources.requiredKits,
    title: options.title,
    designConcept: options.designConcept,
    locale: options.locale,
    generatedAt: options.generatedAt ?? new Date().toISOString().slice(0, 10),
  });
}
