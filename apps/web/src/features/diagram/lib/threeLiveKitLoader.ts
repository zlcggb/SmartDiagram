export type ThreeLiveKitId =
  | 'electronics'
  | 'mechanical'
  | 'industrial'
  | 'architecture'
  | 'science'
  | 'cad'
  | 'procedural';

export interface ThreeLiveKitMeta {
  id: ThreeLiveKitId;
  labelZh: string;
  labelEn: string;
  assetFile: string;
  detect: RegExp;
}

export interface ThreeLiveSandboxRuntime {
  sandboxEngineSrc?: string;
  sandboxEngineSource?: string;
  sandboxIframeSrc?: string;
}

export interface ThreeLiveOfflineBundleSources {
  baseEngineSource: string;
  studioSource: string;
  kitSources: string[];
  requiredKits: ThreeLiveKitId[];
}

const BASE_ENGINE_ASSET_FILE = 'three-live.min.js';
const STUDIO_PLUGIN_ASSET_FILE = 'three-live-studio.min.js';
const SANDBOX_IFRAME_ASSET_FILE = 'three-live-sandbox.html';

export const THREE_LIVE_KITS: readonly ThreeLiveKitMeta[] = [
  {
    id: 'electronics',
    labelZh: '电子硬件与 PCB 套件',
    labelEn: 'Electronics Kit',
    assetFile: 'three-live-kit-electronics.min.js',
    detect: /\bTHREE\s*\.\s*Electronics\b/,
  },
  {
    id: 'mechanical',
    labelZh: '机械传动与紧固件套件',
    labelEn: 'Mechanical Kit',
    assetFile: 'three-live-kit-mechanical.min.js',
    detect: /\bTHREE\s*\.\s*Mechanical\b/,
  },
  {
    id: 'industrial',
    labelZh: '工业设备与管路套件',
    labelEn: 'Industrial Kit',
    assetFile: 'three-live-kit-industrial.min.js',
    detect: /\bTHREE\s*\.\s*Industrial\b/,
  },
  {
    id: 'architecture',
    labelZh: '建筑空间构件套件',
    labelEn: 'Architecture Kit',
    assetFile: 'three-live-kit-architecture.min.js',
    detect: /\bTHREE\s*\.\s*Architecture\b/,
  },
  {
    id: 'science',
    labelZh: '科学可视化套件',
    labelEn: 'Science Kit',
    assetFile: 'three-live-kit-science.min.js',
    detect: /\bTHREE\s*\.\s*Science\b/,
  },
  {
    id: 'cad',
    labelZh: 'CAD 放样扫掠与 CSG 布尔',
    labelEn: 'CAD & CSG Extension',
    assetFile: 'three-live-cad.min.js',
    detect:
      /\bTHREE\s*\.\s*(?:Path|Shape|ShapeGeometry|ExtrudeGeometry|SweepGeometry|HelixCurve3|HelixGeometry|LoftGeometry|PatternInstancer|Pattern|TextGeometry|CSG)\b|\buserData\s*\.\s*csg\b/,
  },
  {
    id: 'procedural',
    labelZh: '程序化 PBR 纹理与辅助工具',
    labelEn: 'Procedural & Textures Extension',
    assetFile: 'three-live-procedural.min.js',
    detect:
      /\bTHREE\s*\.\s*(?:Box3|Sphere|CanvasTexture|ImprovedNoise|SimplexNoise|SpriteMaterial|Sprite|LineCurve|QuadraticBezierCurve|CubicBezierCurve|SplineCurve|EllipseCurve|ArcCurve|CurvePath|GridHelper|AxesHelper|ArrowHelper|Box3Helper|BoxHelper|ProceduralTexture)\b|\buserData\s*\.\s*xr\s*\.\s*material\b/,
  },
] as const;

const KIT_BY_ID = new Map<ThreeLiveKitId, ThreeLiveKitMeta>(
  THREE_LIVE_KITS.map((kit) => [kit.id, kit]),
);

const assetSourceCache = new Map<string, Promise<string>>();

/**
 * Strip JS line/block comments while respecting string and template literals
 * so commented-out kit references do not trigger unnecessary asset downloads.
 */
export function stripCommentsForKitDetection(code: string): string {
  if (typeof code !== 'string' || !code) return '';
  return code.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,
    (match) => (match.startsWith('/') ? ' ' : match),
  );
}

/**
 * Detect which optional Three-Live kit/extension bundles a scene script uses.
 */
export function detectRequiredThreeLiveKits(code: string): ThreeLiveKitId[] {
  const stripped = stripCommentsForKitDetection(code);
  if (!stripped.trim()) return [];

  const required: ThreeLiveKitId[] = [];
  for (const kit of THREE_LIVE_KITS) {
    if (kit.detect.test(stripped)) {
      required.push(kit.id);
    }
  }
  return required;
}

function buildAssetUrl(origin: string, assetFile: string): string {
  const normalizedOrigin = origin.replace(/\/+$/, '');
  return `${normalizedOrigin}/three-live-assets/${assetFile}`;
}

function fetchAssetSourceCached(url: string, fetchImpl: typeof fetch): Promise<string> {
  const cached = assetSourceCache.get(url);
  if (cached) {
    return cached;
  }

  const pending = (async () => {
    try {
      const response = await fetchImpl(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch Three-Live sandbox asset ${url}: HTTP ${response.status}`);
      }
      const text = await response.text();
      if (!text) {
        throw new Error(`Received empty Three-Live sandbox asset: ${url}`);
      }
      return text;
    } catch (error) {
      assetSourceCache.delete(url);
      throw error;
    }
  })();

  assetSourceCache.set(url, pending);
  return pending;
}

/**
 * Configure Three-Live static runtime URLs and, when optional kits are detected,
 * compose an inline `sandboxEngineSource` combining `three-live.min.js` with the
 * matched kit bundles so sandboxed Worker execution has zero extra script latency.
 */
export async function prepareThreeLiveSandboxForCode(
  runtime: ThreeLiveSandboxRuntime,
  code: string,
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<ThreeLiveKitId[]> {
  runtime.sandboxEngineSrc = buildAssetUrl(origin, BASE_ENGINE_ASSET_FILE);
  runtime.sandboxIframeSrc = buildAssetUrl(origin, SANDBOX_IFRAME_ASSET_FILE);

  const requiredKits = detectRequiredThreeLiveKits(code);
  if (requiredKits.length === 0) {
    runtime.sandboxEngineSource = undefined;
    return [];
  }

  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch implementation is required to load Three-Live kit assets');
  }

  const baseUrl = runtime.sandboxEngineSrc;
  const kitUrls = requiredKits.map((kitId) => {
    const meta = KIT_BY_ID.get(kitId);
    if (!meta) {
      throw new Error(`Unknown Three-Live kit id: ${kitId}`);
    }
    return buildAssetUrl(origin, meta.assetFile);
  });

  const [baseSource, ...kitSources] = await Promise.all([
    fetchAssetSourceCached(baseUrl, fetchImpl),
    ...kitUrls.map((url) => fetchAssetSourceCached(url, fetchImpl)),
  ]);

  runtime.sandboxEngineSource = [baseSource, ...kitSources].join('\n;\n');
  return requiredKits;
}

/**
 * Fetch and cache the base Three-Live engine, optional studio plugin, and matched
 * kit sources in parallel for building standalone offline HTML teardown exports.
 */
export async function fetchThreeLiveOfflineBundleSources(
  code: string,
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<ThreeLiveOfflineBundleSources> {
  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch implementation is required to load Three-Live offline bundle assets');
  }

  const requiredKits = detectRequiredThreeLiveKits(code);
  const baseUrl = buildAssetUrl(origin, BASE_ENGINE_ASSET_FILE);
  const studioUrl = buildAssetUrl(origin, STUDIO_PLUGIN_ASSET_FILE);
  const kitUrls = requiredKits.map((kitId) => {
    const meta = KIT_BY_ID.get(kitId);
    if (!meta) {
      throw new Error(`Unknown Three-Live kit id: ${kitId}`);
    }
    return buildAssetUrl(origin, meta.assetFile);
  });

  const [baseEngineSource, studioSource, ...kitSources] = await Promise.all([
    fetchAssetSourceCached(baseUrl, fetchImpl),
    fetchAssetSourceCached(studioUrl, fetchImpl).catch(() => ''),
    ...kitUrls.map((url) => fetchAssetSourceCached(url, fetchImpl)),
  ]);

  return {
    baseEngineSource,
    studioSource,
    kitSources,
    requiredKits,
  };
}
