export type Vec3 = [number, number, number];

export interface StreamingThreeLiveProgress {
  lineCount: number;
  byteCount: number;
  discoveredParts: string[];
  hasLighting: boolean;
  hasAnimation: boolean;
}

export interface ThreeLiveGltfScene {
  name?: string;
  nodes?: number[];
  extras?: Record<string, unknown>;
}

export interface ThreeLiveGltfNode {
  name?: string;
  mesh?: number;
  children?: number[];
  extras?: Record<string, unknown>;
  visible?: boolean;
  extensions?: Record<string, unknown>;
}

export type ThreeLiveAlphaMode = 'OPAQUE' | 'MASK' | 'BLEND';

export interface ThreeLiveMeshPrimitive {
  positions?: ArrayLike<number> | null;
  baseColor?: number[];
  alphaMode?: ThreeLiveAlphaMode | string;
  isTransmissive?: boolean;
}

export interface ThreeLiveGpuMesh {
  name?: string;
  nodeIndex?: number;
  transform?: ArrayLike<number>;
  primitives?: ThreeLiveMeshPrimitive[];
  extras?: Record<string, unknown>;
  visible?: boolean;
}

export interface ThreeLiveProjectedPoint {
  x: number;
  y: number;
  z: number;
  visible: boolean;
}

export interface ThreeLiveInternalViewer {
  gltf?: {
    scene?: number;
    scenes?: ThreeLiveGltfScene[];
    nodes?: ThreeLiveGltfNode[];
  } | null;
  json?: {
    scene?: number;
    scenes?: ThreeLiveGltfScene[];
    nodes?: ThreeLiveGltfNode[];
  } | null;
  meshes?: ThreeLiveGpuMesh[];
  worldMatrices?: ArrayLike<number>[];
  projectPointToScreen?: (point: Vec3, normal?: Vec3) => ThreeLiveProjectedPoint;
  setSelectedMesh?: (name: string) => void;
  setSelectedMeshes?: (names: string[]) => void;
  setCamera?: (theta?: number, phi?: number, distance?: number, zoom?: number) => void;
  updateMeshTransforms?: (transforms: Map<number, Float32Array> | Float32Array[]) => void;
  render?: () => void;
}

export interface TeardownMetric {
  label: string;
  value: string;
  unit?: string;
}

export interface TeardownSceneMeta {
  code?: string;
  title?: string;
  subtitle?: string;
  category?: string;
  summary?: string;
  metrics: TeardownMetric[];
}

export interface SceneAnnotationItem {
  id: string;
  nodeIndex: number;
  meshName: string;
  primaryMeshName?: string;
  meshNames: string[];
  meshIndices: number[];
  explodeOffset: Vec3;
  label: string;
  subtitle?: string;
  layer?: string;
  colorHex?: string;
  anchor: Vec3;
  isLabeled: boolean;
  isShell?: boolean;
}

export interface ProjectedAnnotationItem extends SceneAnnotationItem {
  indexBadge: number;
  side: 'left' | 'right';
  anchorX: number;
  anchorY: number;
  labelX: number;
  labelY: number;
  dockX: number;
  z: number;
}

export interface LayoutProjectedAnnotationsOptions {
  annotations: SceneAnnotationItem[];
  projectPoint: (point: Vec3) => ThreeLiveProjectedPoint | null | undefined;
  viewportWidth: number;
  viewportHeight: number;
  selectedMeshName?: string | null;
  explodeFactor?: number;
  maxCount?: number;
  cardWidth?: number;
  cardHeight?: number;
  padX?: number;
  padY?: number;
}

const MAX_DISCOVERED_PARTS = 18;
const MAX_FALLBACK_ANNOTATIONS = 10;
const MAX_DEFAULT_PROJECTED = 12;
const DEFAULT_CARD_WIDTH = 168;
const DEFAULT_CARD_HEIGHT = 34;
const DEFAULT_PAD_X = 16;
const DEFAULT_PAD_Y = 64;
const IDENTITY_MATRIX: readonly number[] = [
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
];

const TEXT_ENCODER = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const LIGHTING_RE =
  /(?:\b(?:HemisphereLight|DirectionalLight|AmbientLight|PointLight|SpotLight|RectAreaLight)\b|\bnew\s+(?:THREE\s*\.\s*)?[A-Z]\w*Light\b)/;
const ANIMATION_RE = /\buserData\s*(?:\.\s*animate|\[\s*(['"])animate\1\s*\])\s*=/;
const GENERATED_NODE_NAME_RE = /^(?:Mesh|Node)(?:_|$)/i;
const DECORATIVE_NAME_RE =
  /^(?:floor|ground|backdrop|stage|skybox|base_plate|grid_floor|floor_grid|floor_plane|plinth_tile|tile|tiles|led|led_strip|led_dot|screw|bolt|nut|washer|rivet|trim|frame_edge|decor|decoration|ornament|light|ambient_light|directional_light|hemisphere_light|point_light|spot_light)(?:[_-]?\d+)?$/i;
const DECORATIVE_PART_TOKEN_RE =
  /(?:^|_)(?:tile|tiles|floor_tile|led|led_strip|led_dot|screw|bolt|rivet|decor|decoration|ornament)(?:_|$|\d)/i;
const SHELL_NAME_RE =
  /shell|cover|housing|chassis|mask|enclosure|lid|case|cabinet|frame|bezel|shroud|outer|外壳|面罩|箱体|机箱|顶盖|背板|防护罩|壳体/i;

function computeUtf8ByteLength(text: string): number {
  if (!text) return 0;
  if (TEXT_ENCODER) return TEXT_ENCODER.encode(text).length;
  let bytes = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

function unescapeQuotedText(raw: string): string {
  return raw
    .replace(/\\(['"\\])/g, '$1')
    .replace(/\\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeHexColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : undefined;
}

function toTitleCase(raw: string): string {
  const spaced = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!spaced) return raw;
  return spaced
    .split(' ')
    .map((word) => (word ? `${word[0].toUpperCase()}${word.slice(1)}` : ''))
    .join(' ');
}

function pushUniqueLimited(target: string[], seen: Set<string>, value: string, limit: number): void {
  if (target.length >= limit) return;
  const cleaned = unescapeQuotedText(value);
  if (!cleaned || cleaned.includes('${')) return;
  if (seen.has(cleaned)) return;
  seen.add(cleaned);
  target.push(cleaned);
}

/**
 * Parse incremental streaming Three-Live JavaScript to surface live build progress.
 */
export function parseStreamingThreeLiveProgress(streamingCode: string): StreamingThreeLiveProgress {
  if (typeof streamingCode !== 'string' || !streamingCode) {
    return {
      lineCount: 0,
      byteCount: 0,
      discoveredParts: [],
      hasLighting: false,
      hasAnimation: false,
    };
  }

  const lineCount = streamingCode.split(/\r?\n/).length;
  const byteCount = computeUtf8ByteLength(streamingCode);
  const discoveredParts: string[] = [];
  const seen = new Set<string>();

  const labelDotRe = /\buserData\s*\.\s*label\s*=\s*(["'`])((?:\\.|(?!\1)[^\\\r\n])+)\1/g;
  const labelBracketRe =
    /\buserData\s*\[\s*(["'])label\1\s*\]\s*=\s*(["'`])((?:\\.|(?!\2)[^\\\r\n])+)\2/g;

  const labelMatches: Array<{ index: number; value: string }> = [];
  for (const match of streamingCode.matchAll(labelDotRe)) {
    if (match[2]) {
      labelMatches.push({ index: match.index ?? 0, value: match[2] });
    }
  }
  for (const match of streamingCode.matchAll(labelBracketRe)) {
    if (match[3]) {
      labelMatches.push({ index: match.index ?? 0, value: match[3] });
    }
  }
  labelMatches.sort((a, b) => a.index - b.index);
  for (const item of labelMatches) {
    pushUniqueLimited(discoveredParts, seen, item.value, MAX_DISCOVERED_PARTS);
  }

  if (discoveredParts.length === 0) {
    const nameAssignRe = /\.name\s*=\s*(["'`])((?:\\.|(?!\1)[^\\\r\n])+)\1/g;
    for (const match of streamingCode.matchAll(nameAssignRe)) {
      const candidate = match[2];
      if (!candidate) continue;
      const cleaned = unescapeQuotedText(candidate);
      if (!cleaned || cleaned.includes('${') || GENERATED_NODE_NAME_RE.test(cleaned)) {
        continue;
      }
      pushUniqueLimited(discoveredParts, seen, cleaned, MAX_DISCOVERED_PARTS);
    }
  }

  return {
    lineCount,
    byteCount,
    discoveredParts,
    hasLighting: LIGHTING_RE.test(streamingCode),
    hasAnimation: ANIMATION_RE.test(streamingCode),
  };
}

function unwrapInternalViewer(viewer: unknown): ThreeLiveInternalViewer | null {
  if (!viewer || typeof viewer !== 'object') return null;
  const candidate = viewer as Record<string, unknown>;
  if ('gltf' in candidate || 'json' in candidate || 'meshes' in candidate || 'worldMatrices' in candidate) {
    return candidate as ThreeLiveInternalViewer;
  }
  if (candidate.viewer && typeof candidate.viewer === 'object') {
    return candidate.viewer as ThreeLiveInternalViewer;
  }
  return null;
}

function resolveIsShell(
  extras: Record<string, unknown> | undefined,
  candidates: ReadonlyArray<string | undefined>,
): boolean {
  const cutaway = typeof extras?.cutaway === 'string' ? extras.cutaway.trim().toLowerCase() : '';
  if (cutaway === 'shell') return true;
  if (cutaway === 'core' || cutaway === 'internal' || cutaway === 'interior' || cutaway === 'inner') {
    return false;
  }
  return candidates.some((val) => typeof val === 'string' && val.length > 0 && SHELL_NAME_RE.test(val));
}

function isFiniteVec3(x: number, y: number, z: number): boolean {
  return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
}

function getMatrixTranslation(matrix: ArrayLike<number> | undefined): Vec3 | null {
  if (!matrix || matrix.length < 15) return null;
  const x = matrix[12];
  const y = matrix[13];
  const z = matrix[14];
  if (!isFiniteVec3(x, y, z)) return null;
  return [x, y, z];
}

interface IndexedGpuMesh {
  mesh: ThreeLiveGpuMesh;
  meshIndex: number;
}

const BASE_ANCHOR_NAME_RE = /(?:^|[_-])(?:base|floor|ground|plinth|stage|chassis_base)(?:$|[_-])/i;
const EXPLODE_AXIS_CLAMP = 4;

function parseExplodeOffset(value: unknown): { explicit: boolean; offset: Vec3 } {
  if (!Array.isArray(value) || value.length < 3) {
    return { explicit: false, offset: [0, 0, 0] };
  }
  const x = Number(value[0]);
  const y = Number(value[1]);
  const z = Number(value[2]);
  if (!isFiniteVec3(x, y, z)) {
    return { explicit: false, offset: [0, 0, 0] };
  }
  return {
    explicit: true,
    offset: [
      clamp(x, -EXPLODE_AXIS_CLAMP, EXPLODE_AXIS_CLAMP),
      clamp(y, -EXPLODE_AXIS_CLAMP, EXPLODE_AXIS_CLAMP),
      clamp(z, -EXPLODE_AXIS_CLAMP, EXPLODE_AXIS_CLAMP),
    ],
  };
}

function assignSmartExplodeOffsets(
  items: SceneAnnotationItem[],
  explicitFlags: readonly boolean[],
): void {
  if (items.length <= 1) return;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const item of items) {
    const [x, y, z] = item.anchor;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;
  const smallCluster = spanX < 0.25 && spanY < 0.25 && spanZ < 0.25;

  for (let i = 0; i < items.length; i += 1) {
    if (explicitFlags[i]) continue;
    const item = items[i];
    if (BASE_ANCHOR_NAME_RE.test(item.meshName)) {
      item.explodeOffset = [0, 0, 0];
      continue;
    }

    if (smallCluster) {
      const rank = i - (items.length - 1) / 2;
      item.explodeOffset = [0, clamp(rank * 0.45, -2.5, 2.5), clamp(rank * 0.35, -2.5, 2.5)];
      continue;
    }

    const dx = clamp((item.anchor[0] - cx) * 0.85, -EXPLODE_AXIS_CLAMP, EXPLODE_AXIS_CLAMP);
    const dy = clamp((item.anchor[1] - cy) * 0.85, -EXPLODE_AXIS_CLAMP, EXPLODE_AXIS_CLAMP);
    const dz = clamp((item.anchor[2] - cz) * 0.85, -EXPLODE_AXIS_CLAMP, EXPLODE_AXIS_CLAMP);

    if (Math.hypot(dx, dy, dz) < 0.08) {
      const rank = i - (items.length - 1) / 2;
      item.explodeOffset = [0, clamp(rank * 0.4, -2.5, 2.5), clamp(rank * 0.25, -2.5, 2.5)];
    } else {
      item.explodeOffset = [dx, dy, dz];
    }
  }
}

/**
 * Build a Map of meshIndex -> transformed 4x4 Float32Array matrix for interactive exploded-view separation.
 */
export function buildExplodedMeshTransforms(
  baseTransforms: ReadonlyMap<number, Float32Array>,
  annotations: readonly SceneAnnotationItem[],
  explodeFactor: number,
): Map<number, Float32Array> {
  const factor = Number.isFinite(explodeFactor) ? clamp(explodeFactor, 0, 1.5) : 0;
  const offsetByMeshIndex = new Map<number, Vec3>();

  if (factor > 0) {
    for (const item of annotations) {
      const [dx, dy, dz] = item.explodeOffset || [0, 0, 0];
      if (dx === 0 && dy === 0 && dz === 0) continue;
      for (const meshIdx of item.meshIndices || []) {
        if (!offsetByMeshIndex.has(meshIdx)) {
          offsetByMeshIndex.set(meshIdx, [dx, dy, dz]);
        }
      }
    }
  }

  const next = new Map<number, Float32Array>();
  for (const [meshIdx, base] of baseTransforms.entries()) {
    const copy = new Float32Array(base);
    if (factor > 0) {
      const offset = offsetByMeshIndex.get(meshIdx);
      if (offset) {
        copy[12] += offset[0] * factor;
        copy[13] += offset[1] * factor;
        copy[14] += offset[2] * factor;
      }
    }
    next.set(meshIdx, copy);
  }
  return next;
}

function collectSubtreeMeshes(
  nodeIndex: number,
  nodes: readonly ThreeLiveGltfNode[],
  meshesByNodeIndex: ReadonlyMap<number, IndexedGpuMesh[]>,
  visited: Set<number>,
  out: IndexedGpuMesh[],
): void {
  if (visited.has(nodeIndex) || nodeIndex < 0 || nodeIndex >= nodes.length) return;
  visited.add(nodeIndex);

  const directMeshes = meshesByNodeIndex.get(nodeIndex);
  if (directMeshes) {
    for (const entry of directMeshes) {
      if (entry.mesh.visible !== false) {
        out.push(entry);
      }
    }
  }

  const children = nodes[nodeIndex]?.children;
  if (!Array.isArray(children)) return;
  for (const childIdx of children) {
    if (typeof childIdx === 'number') {
      collectSubtreeMeshes(childIdx, nodes, meshesByNodeIndex, visited, out);
    }
  }
}

function computeAnchorFromMeshes(
  meshes: readonly ThreeLiveGpuMesh[],
  worldMatrices: readonly ArrayLike<number>[],
  fallbackNodeIndex: number,
): Vec3 {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let hasVertex = false;

  for (const mesh of meshes) {
    const meshNodeIdx = typeof mesh.nodeIndex === 'number' ? mesh.nodeIndex : fallbackNodeIndex;
    const matrix =
      mesh.transform && mesh.transform.length >= 16
        ? mesh.transform
        : worldMatrices[meshNodeIdx] && worldMatrices[meshNodeIdx].length >= 16
          ? worldMatrices[meshNodeIdx]
          : IDENTITY_MATRIX;

    const primitives = Array.isArray(mesh.primitives) ? mesh.primitives : [];
    for (const prim of primitives) {
      const pos = prim.positions;
      if (!pos || pos.length < 3) continue;
      const vertexCount = Math.floor(pos.length / 3);
      const vertexStep = vertexCount > 6000 ? Math.ceil(vertexCount / 3000) : 1;

      for (let v = 0; v < vertexCount; v += vertexStep) {
        const i = v * 3;
        const x = pos[i];
        const y = pos[i + 1];
        const z = pos[i + 2];
        const wx = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
        const wy = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
        const wz = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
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
    return [(minX + maxX) / 2, maxY + 0.08, (minZ + maxZ) / 2];
  }

  const wmTranslation = getMatrixTranslation(worldMatrices[fallbackNodeIndex]);
  if (wmTranslation) {
    return [wmTranslation[0], wmTranslation[1] + 0.12, wmTranslation[2]];
  }

  for (const mesh of meshes) {
    const meshTranslation = getMatrixTranslation(mesh.transform);
    if (meshTranslation) {
      return [meshTranslation[0], meshTranslation[1] + 0.12, meshTranslation[2]];
    }
  }

  return [0, 0.12, 0];
}

function isSemanticFallbackCandidate(
  name: string,
  node: ThreeLiveGltfNode,
  meshes: readonly ThreeLiveGpuMesh[],
): boolean {
  if (!name || GENERATED_NODE_NAME_RE.test(name)) return false;
  if (DECORATIVE_NAME_RE.test(name) || DECORATIVE_PART_TOKEN_RE.test(name)) return false;
  const hasInteractivity = Boolean(
    node.extras && typeof node.extras.interactivity === 'object' && node.extras.interactivity !== null,
  );
  if (meshes.length === 0 && !hasInteractivity) return false;
  return true;
}

/**
 * Extract 3D spatial annotation metadata and world-space anchor points from a Three-Live viewer.
 */
export function extractSceneAnnotations(viewer: unknown): SceneAnnotationItem[] {
  const internal = unwrapInternalViewer(viewer);
  if (!internal) return [];

  const nodes = Array.isArray(internal.gltf?.nodes) ? internal.gltf.nodes : [];
  const meshes = Array.isArray(internal.meshes) ? internal.meshes : [];
  const worldMatrices = Array.isArray(internal.worldMatrices) ? internal.worldMatrices : [];

  if (nodes.length === 0 && meshes.length === 0) return [];

  const meshesByNodeIndex = new Map<number, IndexedGpuMesh[]>();
  for (let meshIndex = 0; meshIndex < meshes.length; meshIndex += 1) {
    const mesh = meshes[meshIndex];
    if (typeof mesh.nodeIndex === 'number' && mesh.nodeIndex >= 0) {
      const existing = meshesByNodeIndex.get(mesh.nodeIndex);
      if (existing) existing.push({ mesh, meshIndex });
      else meshesByNodeIndex.set(mesh.nodeIndex, [{ mesh, meshIndex }]);
    }
  }

  const childNodeIndices = new Set<number>();
  const parentByNodeIndex = new Map<number, number>();
  for (let parentIdx = 0; parentIdx < nodes.length; parentIdx += 1) {
    const node = nodes[parentIdx];
    if (Array.isArray(node.children)) {
      for (const childIdx of node.children) {
        if (typeof childIdx === 'number') {
          childNodeIndices.add(childIdx);
          parentByNodeIndex.set(childIdx, parentIdx);
        }
      }
    }
  }

  const depthOfNode = (idx: number): number => {
    let depth = 0;
    let curr = idx;
    const seen = new Set<number>();
    while (parentByNodeIndex.has(curr) && !seen.has(curr)) {
      seen.add(curr);
      curr = parentByNodeIndex.get(curr)!;
      depth += 1;
    }
    return depth;
  };

  const labeledEntries: Array<{
    depth: number;
    item: SceneAnnotationItem;
    explicitExplode: boolean;
    subtreeEntries: IndexedGpuMesh[];
  }> = [];
  const fallbackCandidates: Array<{ score: number; depth: number; explicitExplode: boolean; item: SceneAnnotationItem }> = [];

  for (let nodeIndex = 0; nodeIndex < nodes.length; nodeIndex += 1) {
    const node = nodes[nodeIndex];
    if (!node || node.visible === false) continue;

    const subtreeEntries: IndexedGpuMesh[] = [];
    collectSubtreeMeshes(nodeIndex, nodes, meshesByNodeIndex, new Set<number>(), subtreeEntries);
    const subtreeMeshes = subtreeEntries.map((entry) => entry.mesh);
    const meshIndices = Array.from(new Set(subtreeEntries.map((entry) => entry.meshIndex)));

    const meshNames = Array.from(
      new Set(subtreeMeshes.map((m) => m.name?.trim() || '').filter(Boolean)),
    );
    const primaryMeshName = meshNames[0] || undefined;
    const nodeName = node.name?.trim() || '';
    const meshName = nodeName || primaryMeshName || `node_${nodeIndex}`;

    const extras = node.extras;
    const rawLabel = typeof extras?.label === 'string' ? extras.label.trim() : '';
    const parsedExplode = parseExplodeOffset(extras?.explodeOffset);

    if (rawLabel) {
      const subtitle =
        typeof extras?.subtitle === 'string' ? extras.subtitle.trim() || undefined : undefined;
      const layer =
        typeof extras?.layer === 'string' ? extras.layer.trim() || undefined : undefined;
      const colorHex = normalizeHexColor(extras?.colorHex);
      const anchor = computeAnchorFromMeshes(subtreeMeshes, worldMatrices, nodeIndex);
      const isShell = resolveIsShell(extras, [nodeName, primaryMeshName, ...meshNames, rawLabel, layer]);

      labeledEntries.push({
        depth: depthOfNode(nodeIndex),
        explicitExplode: parsedExplode.explicit,
        subtreeEntries,
        item: {
          id: `node-${nodeIndex}-${meshName}`,
          nodeIndex,
          meshName,
          primaryMeshName,
          meshNames,
          meshIndices,
          explodeOffset: parsedExplode.offset,
          label: rawLabel,
          subtitle,
          layer,
          colorHex,
          anchor,
          isLabeled: true,
          isShell,
        },
      });
      continue;
    }

    if (isSemanticFallbackCandidate(nodeName || primaryMeshName || '', node, subtreeMeshes)) {
      const isTopLevel = !childNodeIndices.has(nodeIndex);
      const hasInteractivity = Boolean(
        extras && typeof extras.interactivity === 'object' && extras.interactivity !== null,
      );
      const score =
        (hasInteractivity ? 100 : 0) +
        (isTopLevel ? 50 : 0) +
        (subtreeMeshes.length > 0 ? 20 : 0);

      const anchor = computeAnchorFromMeshes(subtreeMeshes, worldMatrices, nodeIndex);
      const fallbackName = nodeName || primaryMeshName || '';
      const fallbackLabel = toTitleCase(fallbackName);
      const isShell = resolveIsShell(extras, [
        nodeName,
        primaryMeshName,
        ...meshNames,
        fallbackLabel,
      ]);
      fallbackCandidates.push({
        score,
        depth: depthOfNode(nodeIndex),
        explicitExplode: parsedExplode.explicit,
        item: {
          id: `node-${nodeIndex}-${meshName}`,
          nodeIndex,
          meshName,
          primaryMeshName,
          meshNames,
          meshIndices,
          explodeOffset: parsedExplode.offset,
          label: fallbackLabel,
          anchor,
          isLabeled: false,
          isShell,
        },
      });
    }
  }

  if (labeledEntries.length > 0) {
    // Deepest labeled child nodes claim their own meshIndices first so parent/wrapper nodes
    // don't double-translate child meshes during exploded-view separation.
    const claimedMeshIndices = new Set<number>();
    const byDeepest = [...labeledEntries].sort(
      (a, b) => b.depth - a.depth || a.item.nodeIndex - b.item.nodeIndex,
    );
    for (const entry of byDeepest) {
      const exclusive: number[] = [];
      for (const idx of entry.item.meshIndices) {
        if (!claimedMeshIndices.has(idx)) {
          claimedMeshIndices.add(idx);
          exclusive.push(idx);
        }
      }
      entry.item.meshIndices = exclusive;
    }

    const items = labeledEntries.map((entry) => entry.item);
    const explicitFlags = labeledEntries.map((entry) => entry.explicitExplode);
    assignSmartExplodeOffsets(items, explicitFlags);
    return items;
  }

  if (fallbackCandidates.length > 0) {
    fallbackCandidates.sort((a, b) => b.score - a.score || a.item.nodeIndex - b.item.nodeIndex);
    const chosen = fallbackCandidates.slice(0, MAX_FALLBACK_ANNOTATIONS);
    const claimedMeshIndices = new Set<number>();
    const byDeepest = [...chosen].sort((a, b) => b.depth - a.depth || a.item.nodeIndex - b.item.nodeIndex);
    for (const entry of byDeepest) {
      const exclusive: number[] = [];
      for (const idx of entry.item.meshIndices) {
        if (!claimedMeshIndices.has(idx)) {
          claimedMeshIndices.add(idx);
          exclusive.push(idx);
        }
      }
      entry.item.meshIndices = exclusive;
    }
    const items = chosen.map((entry) => entry.item);
    const explicitFlags = chosen.map((entry) => entry.explicitExplode);
    assignSmartExplodeOffsets(items, explicitFlags);
    return items;
  }

  // Fallback when gltf.nodes is empty but meshes are populated
  const meshOnlyItems: SceneAnnotationItem[] = [];
  const meshOnlyExplicit: boolean[] = [];
  for (let i = 0; i < meshes.length; i += 1) {
    const mesh = meshes[i];
    if (!mesh || mesh.visible === false) continue;
    const rawLabel = typeof mesh.extras?.label === 'string' ? mesh.extras.label.trim() : '';
    const meshName = mesh.name?.trim() || `Mesh_${i}`;
    if (!rawLabel && (GENERATED_NODE_NAME_RE.test(meshName) || DECORATIVE_NAME_RE.test(meshName))) {
      continue;
    }
    const parsedExplode = parseExplodeOffset(mesh.extras?.explodeOffset);
    const anchor = computeAnchorFromMeshes([mesh], worldMatrices, mesh.nodeIndex ?? i);
    const label = rawLabel || toTitleCase(meshName);
    const layer = typeof mesh.extras?.layer === 'string' ? mesh.extras.layer.trim() || undefined : undefined;
    const isShell = resolveIsShell(mesh.extras, [meshName, label, layer]);
    meshOnlyItems.push({
      id: `mesh-${i}-${meshName}`,
      nodeIndex: typeof mesh.nodeIndex === 'number' ? mesh.nodeIndex : -1,
      meshName,
      primaryMeshName: meshName,
      meshNames: [meshName],
      meshIndices: [i],
      explodeOffset: parsedExplode.offset,
      label,
      subtitle:
        typeof mesh.extras?.subtitle === 'string' ? mesh.extras.subtitle.trim() || undefined : undefined,
      layer,
      colorHex: normalizeHexColor(mesh.extras?.colorHex),
      anchor,
      isLabeled: Boolean(rawLabel),
      isShell,
    });
    meshOnlyExplicit.push(parsedExplode.explicit);
  }

  const sliced = meshOnlyItems.slice(0, MAX_FALLBACK_ANNOTATIONS);
  assignSmartExplodeOffsets(sliced, meshOnlyExplicit.slice(0, sliced.length));
  return sliced;
}

interface StaticPartDraft {
  varName: string;
  meshName?: string;
  label?: string;
  subtitle?: string;
  layer?: string;
  colorHex?: string;
  cutaway?: string;
}

/**
 * Static code fallback extractor when runtime viewer fields are unavailable.
 */
export function extractAnnotationsFromCodeFallback(code: string): SceneAnnotationItem[] {
  if (typeof code !== 'string' || !code.trim()) return [];

  const drafts = new Map<string, StaticPartDraft>();
  const ensureDraft = (varName: string): StaticPartDraft => {
    const existing = drafts.get(varName);
    if (existing) return existing;
    const created: StaticPartDraft = { varName };
    drafts.set(varName, created);
    return created;
  };

  const nameRe = /([A-Za-z_$][\w$]*)\s*\.\s*name\s*=\s*(["'])((?:\\.|(?!\2)[^\\\r\n])+)\2/g;
  for (const match of code.matchAll(nameRe)) {
    const varName = match[1];
    const value = unescapeQuotedText(match[3] || '');
    if (!varName || varName === 'scene' || !value || value.includes('${')) continue;
    ensureDraft(varName).meshName = value;
  }

  const userDataPropRe =
    /([A-Za-z_$][\w$]*)\s*\.\s*userData\s*\.\s*(label|subtitle|layer|colorHex|cutaway)\s*=\s*(["'])((?:\\.|(?!\3)[^\\\r\n])+)\3/g;
  for (const match of code.matchAll(userDataPropRe)) {
    const varName = match[1];
    const field = match[2] as 'label' | 'subtitle' | 'layer' | 'colorHex' | 'cutaway';
    const value = unescapeQuotedText(match[4] || '');
    if (!varName || varName === 'scene' || !value || value.includes('${')) continue;
    const draft = ensureDraft(varName);
    if (field === 'colorHex') {
      draft.colorHex = normalizeHexColor(value);
    } else {
      draft[field] = value;
    }
  }

  const userDataBracketRe =
    /([A-Za-z_$][\w$]*)\s*\.\s*userData\s*\[\s*(["'])(label|subtitle|layer|colorHex|cutaway)\2\s*\]\s*=\s*(["'])((?:\\.|(?!\4)[^\\\r\n])+)\4/g;
  for (const match of code.matchAll(userDataBracketRe)) {
    const varName = match[1];
    const field = match[3] as 'label' | 'subtitle' | 'layer' | 'colorHex' | 'cutaway';
    const value = unescapeQuotedText(match[5] || '');
    if (!varName || varName === 'scene' || !value || value.includes('${')) continue;
    const draft = ensureDraft(varName);
    if (field === 'colorHex') {
      draft.colorHex = normalizeHexColor(value);
    } else {
      draft[field] = value;
    }
  }

  const results: SceneAnnotationItem[] = [];
  const seen = new Set<string>();

  for (const draft of drafts.values()) {
    if (!draft.label) continue;
    const meshName = draft.meshName || draft.varName;
    const dedupKey = `${meshName}::${draft.label}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const extras = draft.cutaway ? { cutaway: draft.cutaway } : undefined;
    const isShell = resolveIsShell(extras, [meshName, draft.label, draft.layer]);

    results.push({
      id: `code-${results.length}-${meshName}`,
      nodeIndex: -1,
      meshName,
      primaryMeshName: draft.meshName,
      meshNames: draft.meshName ? [draft.meshName] : [],
      meshIndices: [],
      explodeOffset: [0, 0, 0],
      label: draft.label,
      subtitle: draft.subtitle,
      layer: draft.layer,
      colorHex: draft.colorHex,
      anchor: [0, 0, 0],
      isLabeled: true,
      isShell,
    });
  }

  return results;
}

class JsLiteralReader {
  private readonly src: string;
  private pos: number;

  constructor(src: string, startIndex: number) {
    this.src = src;
    this.pos = startIndex;
  }

  private skipSpaceAndComments(): void {
    const len = this.src.length;
    while (this.pos < len) {
      const ch = this.src[this.pos];
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        this.pos += 1;
        continue;
      }
      if (ch === '/' && this.src[this.pos + 1] === '/') {
        this.pos += 2;
        while (this.pos < len && this.src[this.pos] !== '\n') {
          this.pos += 1;
        }
        continue;
      }
      if (ch === '/' && this.src[this.pos + 1] === '*') {
        const end = this.src.indexOf('*/', this.pos + 2);
        this.pos = end === -1 ? len : end + 2;
        continue;
      }
      break;
    }
  }

  private readString(): string | null {
    const quote = this.src[this.pos];
    if (quote !== '"' && quote !== "'" && quote !== '`') return null;
    this.pos += 1;
    let out = '';
    const len = this.src.length;
    while (this.pos < len) {
      const ch = this.src[this.pos];
      if (ch === '\\') {
        const next = this.src[this.pos + 1];
        if (next === undefined) {
          this.pos = len;
          break;
        }
        if (next === 'n') out += '\n';
        else if (next === 'r') out += '\r';
        else if (next === 't') out += '\t';
        else out += next;
        this.pos += 2;
        continue;
      }
      if (quote === '`' && ch === '$' && this.src[this.pos + 1] === '{') {
        return null;
      }
      if (ch === quote) {
        this.pos += 1;
        return out;
      }
      out += ch;
      this.pos += 1;
    }
    return null;
  }

  private readIdentifierOrNumber(): unknown {
    const rest = this.src.slice(this.pos);
    const numMatch = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
    if (numMatch) {
      this.pos += numMatch[0].length;
      const parsed = Number(numMatch[0]);
      return Number.isFinite(parsed) ? parsed : undefined;
    }
    const idMatch = /^[A-Za-z_$][\w$]*/.exec(rest);
    if (idMatch) {
      this.pos += idMatch[0].length;
      if (idMatch[0] === 'true') return true;
      if (idMatch[0] === 'false') return false;
      if (idMatch[0] === 'null' || idMatch[0] === 'undefined') return undefined;
      return idMatch[0];
    }
    return undefined;
  }

  readValue(depth = 0): unknown {
    if (depth > 8) return undefined;
    this.skipSpaceAndComments();
    if (this.pos >= this.src.length) return undefined;

    const ch = this.src[this.pos];
    if (ch === '"' || ch === "'" || ch === '`') {
      return this.readString() ?? undefined;
    }
    if (ch === '{') {
      return this.readObject(depth + 1);
    }
    if (ch === '[') {
      return this.readArray(depth + 1);
    }
    return this.readIdentifierOrNumber();
  }

  private readArray(depth: number): unknown[] | undefined {
    if (this.src[this.pos] !== '[') return undefined;
    this.pos += 1;
    const arr: unknown[] = [];
    const len = this.src.length;
    while (this.pos < len) {
      this.skipSpaceAndComments();
      if (this.src[this.pos] === ']') {
        this.pos += 1;
        return arr;
      }
      const prevPos = this.pos;
      const val = this.readValue(depth);
      arr.push(val);
      this.skipSpaceAndComments();
      if (this.src[this.pos] === ',') {
        this.pos += 1;
      } else if (this.src[this.pos] === ']') {
        this.pos += 1;
        return arr;
      } else if (this.pos === prevPos) {
        return undefined;
      } else {
        return undefined;
      }
    }
    return undefined;
  }

  readObject(depth = 0): Record<string, unknown> | undefined {
    this.skipSpaceAndComments();
    if (this.src[this.pos] !== '{') return undefined;
    this.pos += 1;
    const obj: Record<string, unknown> = {};
    const len = this.src.length;
    while (this.pos < len) {
      this.skipSpaceAndComments();
      if (this.src[this.pos] === '}') {
        this.pos += 1;
        return obj;
      }
      let key: string | null = null;
      const ch = this.src[this.pos];
      if (ch === '"' || ch === "'" || ch === '`') {
        key = this.readString();
      } else {
        const keyMatch = /^[A-Za-z_$][\w$]*/.exec(this.src.slice(this.pos));
        if (keyMatch) {
          key = keyMatch[0];
          this.pos += keyMatch[0].length;
        }
      }
      if (!key) return undefined;

      this.skipSpaceAndComments();
      if (this.src[this.pos] !== ':') return undefined;
      this.pos += 1;

      const value = this.readValue(depth + 1);
      if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
        obj[key] = value;
      }

      this.skipSpaceAndComments();
      if (this.src[this.pos] === ',') {
        this.pos += 1;
      } else if (this.src[this.pos] === '}') {
        this.pos += 1;
        return obj;
      } else {
        return undefined;
      }
    }
    return undefined;
  }
}

function normalizeStringField(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return undefined;
  const cleaned = unescapeQuotedText(value);
  return cleaned || undefined;
}

function normalizeTeardownMetrics(rawMetrics: unknown): TeardownMetric[] {
  const metrics: TeardownMetric[] = [];
  if (Array.isArray(rawMetrics)) {
    for (const entry of rawMetrics) {
      if (!entry || typeof entry !== 'object') continue;
      const record = entry as Record<string, unknown>;
      const label = normalizeStringField(record.label ?? record.name ?? record.key);
      const value = normalizeStringField(record.value ?? record.val);
      const unit = normalizeStringField(record.unit);
      if (!label || !value) continue;
      metrics.push(unit ? { label, value, unit } : { label, value });
    }
    return metrics;
  }
  if (rawMetrics && typeof rawMetrics === 'object') {
    for (const [k, v] of Object.entries(rawMetrics as Record<string, unknown>)) {
      const label = normalizeStringField(k);
      const value = normalizeStringField(v);
      if (!label || !value) continue;
      metrics.push({ label, value });
    }
  }
  return metrics;
}

function normalizeTeardownSceneMeta(raw: unknown): TeardownSceneMeta | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const code = normalizeStringField(record.code ?? record.modelCode ?? record.serial);
  const title = normalizeStringField(record.title ?? record.name);
  const subtitle = normalizeStringField(record.subtitle ?? record.tagline);
  const category = normalizeStringField(record.category ?? record.domain);
  const summary = normalizeStringField(record.summary ?? record.description);
  const metrics = normalizeTeardownMetrics(record.metrics ?? record.specs);

  if (!code && !title && !subtitle && !category && !summary && metrics.length === 0) {
    return null;
  }

  return {
    ...(code ? { code } : {}),
    ...(title ? { title } : {}),
    ...(subtitle ? { subtitle } : {}),
    ...(category ? { category } : {}),
    ...(summary ? { summary } : {}),
    metrics,
  };
}

function extractTeardownFromCodeFallback(code: string): TeardownSceneMeta | null {
  if (typeof code !== 'string' || !code.trim()) return null;

  const assignRe =
    /\bscene\s*\.\s*userData\s*(?:\.\s*teardown|\[\s*(["'])teardown\1\s*\])\s*=\s*\{/g;
  for (const match of code.matchAll(assignRe)) {
    const braceIdx = (match.index ?? 0) + match[0].length - 1;
    const reader = new JsLiteralReader(code, braceIdx);
    const parsed = reader.readObject();
    const normalized = normalizeTeardownSceneMeta(parsed);
    if (normalized) return normalized;
  }

  // Fallback for dotted assignments like scene.userData.teardown.title = '...'
  const propRe =
    /\bscene\s*\.\s*userData\s*\.\s*teardown\s*\.\s*(code|title|subtitle|category|summary)\s*=\s*(["'])((?:\\.|(?!\2)[^\\\r\n])+)\2/g;
  const draft: Record<string, string> = {};
  for (const match of code.matchAll(propRe)) {
    const field = match[1];
    const value = unescapeQuotedText(match[3] || '');
    if (field && value && !value.includes('${')) {
      draft[field] = value;
    }
  }
  return normalizeTeardownSceneMeta(draft);
}

/**
 * Extract Teardown product/machine metadata and technical metrics from runtime
 * `scene.extras.teardown` (on `viewer.json.scenes` or `viewer.gltf.scenes`)
 * or statically from `scene.userData.teardown` in source code.
 */
export function extractTeardownSceneMeta(
  viewer: unknown,
  fallbackCode?: string,
): TeardownSceneMeta | null {
  const internal = unwrapInternalViewer(viewer);
  const sceneContainers = [internal?.json, internal?.gltf];

  for (const container of sceneContainers) {
    const scenes = container?.scenes;
    if (!Array.isArray(scenes) || scenes.length === 0) continue;
    const idx =
      typeof container?.scene === 'number' &&
      container.scene >= 0 &&
      container.scene < scenes.length
        ? container.scene
        : 0;
    const primary = scenes[idx];
    const fromPrimary = normalizeTeardownSceneMeta(primary?.extras?.teardown);
    if (fromPrimary) return fromPrimary;
    for (const scene of scenes) {
      const fromAny = normalizeTeardownSceneMeta(scene?.extras?.teardown);
      if (fromAny) return fromAny;
    }
  }

  if (typeof fallbackCode === 'string' && fallbackCode.trim()) {
    return extractTeardownFromCodeFallback(fallbackCode);
  }
  return null;
}

export interface ComputeTeardownAlphaOverridesParams {
  annotations: readonly SceneAnnotationItem[];
  meshes: readonly ThreeLiveGpuMesh[];
  xrayEnabled: boolean;
  isolateEnabled: boolean;
  selectedMeshName?: string | null;
}

interface MeshBoundsMetrics {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  volume: number;
  span: number;
  valid: boolean;
}

function computeMeshBoundsMetrics(mesh: ThreeLiveGpuMesh | undefined): MeshBoundsMetrics {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let hasVertex = false;

  const matrix = mesh?.transform && mesh.transform.length >= 16 ? mesh.transform : IDENTITY_MATRIX;
  const primitives = Array.isArray(mesh?.primitives) ? mesh.primitives : [];

  for (const prim of primitives) {
    const pos = prim?.positions;
    if (!pos || pos.length < 3) continue;
    const vertexCount = Math.floor(pos.length / 3);
    const vertexStep = vertexCount > 3000 ? Math.ceil(vertexCount / 1500) : 1;
    for (let v = 0; v < vertexCount; v += vertexStep) {
      const i = v * 3;
      const x = pos[i];
      const y = pos[i + 1];
      const z = pos[i + 2];
      const wx = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
      const wy = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
      const wz = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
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

  if (!hasVertex) {
    return {
      minX: 0,
      minY: 0,
      minZ: 0,
      maxX: 0,
      maxY: 0,
      maxZ: 0,
      volume: 0,
      span: 0,
      valid: false,
    };
  }

  const dx = Math.max(0, maxX - minX);
  const dy = Math.max(0, maxY - minY);
  const dz = Math.max(0, maxZ - minZ);
  return {
    minX,
    minY,
    minZ,
    maxX,
    maxY,
    maxZ,
    volume: dx * dy * dz,
    span: Math.hypot(dx, dy, dz),
    valid: true,
  };
}

function computeCombinedMeshBounds(
  meshIndices: readonly number[],
  meshes: readonly ThreeLiveGpuMesh[],
): { volume: number; span: number; valid: boolean } {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let valid = false;

  for (const idx of meshIndices) {
    const mesh = meshes[idx];
    if (!mesh || mesh.visible === false) continue;
    const mName = mesh.name?.trim() || '';
    if (mName && DECORATIVE_NAME_RE.test(mName)) continue;
    const b = computeMeshBoundsMetrics(mesh);
    if (!b.valid) continue;
    valid = true;
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.minZ < minZ) minZ = b.minZ;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
    if (b.maxZ > maxZ) maxZ = b.maxZ;
  }

  if (!valid) return { volume: 0, span: 0, valid: false };
  const dx = Math.max(0, maxX - minX);
  const dy = Math.max(0, maxY - minY);
  const dz = Math.max(0, maxZ - minZ);
  return {
    volume: dx * dy * dz,
    span: Math.hypot(dx, dy, dz),
    valid: true,
  };
}

const ISOLATE_NON_SELECTED_ALPHA = 0.12;
const XRAY_SHELL_ALPHA = 0.2;

/**
 * Compute per-mesh opacity overrides for real-time X-Ray cutaway and Isolate focus modes.
 * Returns a Map from `meshIndex` to target alpha (`0..1`), or `null` to restore original opacity.
 */
export function computeTeardownAlphaOverrides(
  params: ComputeTeardownAlphaOverridesParams,
): Map<number, number | null> {
  const { annotations, meshes, xrayEnabled, isolateEnabled, selectedMeshName } = params;
  const overrides = new Map<number, number | null>();

  const allMeshIndices = new Set<number>();
  for (let i = 0; i < meshes.length; i += 1) {
    allMeshIndices.add(i);
  }
  for (const item of annotations) {
    for (const idx of item.meshIndices) {
      allMeshIndices.add(idx);
    }
  }

  for (const idx of allMeshIndices) {
    overrides.set(idx, null);
  }

  const trimmedSelection = selectedMeshName?.trim() || '';
  const selectedMeshIndices = new Set<number>();
  const selectedNameSet = new Set<string>();

  if (trimmedSelection) {
    selectedNameSet.add(trimmedSelection);
    for (const item of annotations) {
      if (isItemSelected(item, trimmedSelection)) {
        for (const idx of item.meshIndices) {
          selectedMeshIndices.add(idx);
        }
        if (item.meshName) selectedNameSet.add(item.meshName);
        if (item.primaryMeshName) selectedNameSet.add(item.primaryMeshName);
        for (const n of item.meshNames) {
          if (n) selectedNameSet.add(n);
        }
      }
    }
    for (let i = 0; i < meshes.length; i += 1) {
      const mName = meshes[i]?.name?.trim() || '';
      if (mName && selectedNameSet.has(mName)) {
        selectedMeshIndices.add(i);
      }
    }
  }

  const isolateActive = Boolean(isolateEnabled && trimmedSelection && selectedMeshIndices.size > 0);
  if (isolateActive) {
    for (const idx of allMeshIndices) {
      overrides.set(idx, selectedMeshIndices.has(idx) ? null : ISOLATE_NON_SELECTED_ALPHA);
    }
  }

  if (xrayEnabled) {
    const shellMeshIndices = new Set<number>();
    const annotatedMeshIndices = new Set<number>();

    for (const item of annotations) {
      for (const idx of item.meshIndices) {
        annotatedMeshIndices.add(idx);
        if (item.isShell) {
          shellMeshIndices.add(idx);
        }
      }
    }

    // Also inspect unannotated meshes for explicit cutaway/shell naming
    for (let i = 0; i < meshes.length; i += 1) {
      if (annotatedMeshIndices.has(i)) continue;
      const mesh = meshes[i];
      if (!mesh || mesh.visible === false) continue;
      const mName = mesh.name?.trim() || '';
      if (mName && DECORATIVE_NAME_RE.test(mName)) continue;
      if (resolveIsShell(mesh.extras, [mName])) {
        shellMeshIndices.add(i);
      }
    }

    // Fallback: pick largest-volume/span structural assembly when no shell part matched
    if (shellMeshIndices.size === 0) {
      let bestIndices: number[] = [];
      let bestVol = -1;
      let bestSpan = -1;

      for (const item of annotations) {
        if (item.meshIndices.length === 0) continue;
        if (DECORATIVE_NAME_RE.test(item.meshName)) continue;
        const bounds = computeCombinedMeshBounds(item.meshIndices, meshes);
        if (!bounds.valid) continue;
        if (
          bounds.volume > bestVol + 1e-9 ||
          (Math.abs(bounds.volume - bestVol) <= 1e-9 && bounds.span > bestSpan)
        ) {
          bestVol = bounds.volume;
          bestSpan = bounds.span;
          bestIndices = item.meshIndices;
        }
      }

      if (bestIndices.length === 0) {
        for (let i = 0; i < meshes.length; i += 1) {
          const mesh = meshes[i];
          if (!mesh || mesh.visible === false) continue;
          const mName = mesh.name?.trim() || '';
          if (mName && DECORATIVE_NAME_RE.test(mName)) continue;
          const bounds = computeMeshBoundsMetrics(mesh);
          if (!bounds.valid) continue;
          if (
            bounds.volume > bestVol + 1e-9 ||
            (Math.abs(bounds.volume - bestVol) <= 1e-9 && bounds.span > bestSpan)
          ) {
            bestVol = bounds.volume;
            bestSpan = bounds.span;
            bestIndices = [i];
          }
        }
      }

      for (const idx of bestIndices) {
        shellMeshIndices.add(idx);
      }
    }

    for (const idx of shellMeshIndices) {
      if (selectedMeshIndices.has(idx)) {
        overrides.set(idx, null);
      } else if (!isolateActive) {
        overrides.set(idx, XRAY_SHELL_ALPHA);
      }
    }
  }

  return overrides;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.min(max, Math.max(min, value));
}

function isItemSelected(item: SceneAnnotationItem, selectedMeshName?: string | null): boolean {
  if (!selectedMeshName) return false;
  if (item.meshName === selectedMeshName || item.primaryMeshName === selectedMeshName) {
    return true;
  }
  return item.meshNames.includes(selectedMeshName);
}

/**
 * Project 3D anchors to viewport coordinates and resolve 2D label collisions.
 */
interface ProjectedCandidate {
  item: SceneAnnotationItem;
  indexBadge: number;
  selected: boolean;
  anchorX: number;
  anchorY: number;
  z: number;
  priorityRank: number;
}

function relaxColumnPositions(
  columnItems: ProjectedCandidate[],
  minY: number,
  maxY: number,
  cardHeight: number,
): number[] {
  const count = columnItems.length;
  if (count === 0) return [];
  if (count === 1) {
    return [clamp(columnItems[0].anchorY, minY, maxY)];
  }

  const availableSpan = Math.max(0, maxY - minY);
  const idealStep = cardHeight + 8;
  const maxFittingStep = availableSpan / Math.max(1, count - 1);
  const stepY = Math.min(idealStep, Math.max(cardHeight, maxFittingStep));

  const ys = columnItems.map((entry) => clamp(entry.anchorY, minY, maxY));

  for (let i = 1; i < count; i += 1) {
    ys[i] = Math.max(ys[i], ys[i - 1] + stepY);
  }

  if (ys[count - 1] > maxY) {
    ys[count - 1] = maxY;
    for (let i = count - 2; i >= 0; i -= 1) {
      ys[i] = Math.min(ys[i], ys[i + 1] - stepY);
    }
  }

  if (ys[0] < minY) {
    ys[0] = minY;
    for (let i = 1; i < count; i += 1) {
      ys[i] = Math.min(maxY, Math.max(ys[i], ys[i - 1] + stepY));
    }
  }

  return ys.map((y) => clamp(y, minY, maxY));
}

/**
 * Project 3D anchors to viewport coordinates and lay out outer left/right callout rails
 * so labels never overlap each other or obscure the central 3D model.
 */
export function layoutProjectedAnnotations(
  options: LayoutProjectedAnnotationsOptions,
): ProjectedAnnotationItem[] {
  const {
    annotations,
    projectPoint,
    viewportWidth,
    viewportHeight,
    selectedMeshName = null,
    explodeFactor = 0,
    maxCount = MAX_DEFAULT_PROJECTED,
    cardWidth = DEFAULT_CARD_WIDTH,
    cardHeight = DEFAULT_CARD_HEIGHT,
    padX = DEFAULT_PAD_X,
    padY = DEFAULT_PAD_Y,
  } = options;

  if (
    !Array.isArray(annotations) ||
    annotations.length === 0 ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    return [];
  }

  const safeExplode = Number.isFinite(explodeFactor) ? clamp(explodeFactor, 0, 1.5) : 0;
  const stableBadgeById = new Map<string, number>();
  annotations.forEach((item, idx) => {
    stableBadgeById.set(item.id, idx + 1);
  });

  const projectedCandidates: ProjectedCandidate[] = [];

  for (let idx = 0; idx < annotations.length; idx += 1) {
    const item = annotations[idx];
    const [dx, dy, dz] = item.explodeOffset || [0, 0, 0];
    const worldPoint: Vec3 =
      safeExplode > 0
        ? [
            item.anchor[0] + dx * safeExplode,
            item.anchor[1] + dy * safeExplode,
            item.anchor[2] + dz * safeExplode,
          ]
        : item.anchor;

    const projected = projectPoint(worldPoint);
    if (!projected || !projected.visible) continue;
    if (
      !Number.isFinite(projected.x) ||
      !Number.isFinite(projected.y) ||
      !Number.isFinite(projected.z)
    ) {
      continue;
    }
    if (
      projected.x < -32 ||
      projected.x > viewportWidth + 32 ||
      projected.y < -32 ||
      projected.y > viewportHeight + 32
    ) {
      continue;
    }

    projectedCandidates.push({
      item,
      indexBadge: stableBadgeById.get(item.id) ?? idx + 1,
      selected: isItemSelected(item, selectedMeshName),
      anchorX: clamp(projected.x, 8, Math.max(8, viewportWidth - 8)),
      anchorY: clamp(projected.y, 8, Math.max(8, viewportHeight - 8)),
      z: projected.z,
      priorityRank: 0,
    });
  }

  if (projectedCandidates.length === 0) return [];

  projectedCandidates.sort((a, b) => {
    if (a.selected !== b.selected) return a.selected ? -1 : 1;
    if (a.item.isLabeled !== b.item.isLabeled) return a.item.isLabeled ? -1 : 1;
    return a.z - b.z;
  });

  const limited = projectedCandidates.slice(0, Math.max(0, maxCount));
  limited.forEach((entry, rank) => {
    entry.priorityRank = rank;
  });

  const halfW = cardWidth / 2;
  const halfH = cardHeight / 2;
  const minX =
    viewportWidth >= padX * 2 + cardWidth
      ? padX + halfW
      : Math.min(viewportWidth / 2, padX);
  const maxX =
    viewportWidth >= padX * 2 + cardWidth
      ? viewportWidth - padX - halfW
      : Math.max(viewportWidth / 2, viewportWidth - padX);
  const minY =
    viewportHeight >= padY * 2 + cardHeight
      ? padY + halfH
      : Math.min(viewportHeight / 2, padY);
  const maxY =
    viewportHeight >= padY * 2 + cardHeight
      ? viewportHeight - padY - halfH
      : Math.max(viewportHeight / 2, viewportHeight - padY);

  let minAnchorX = Infinity;
  let maxAnchorX = -Infinity;
  for (const entry of limited) {
    if (entry.anchorX < minAnchorX) minAnchorX = entry.anchorX;
    if (entry.anchorX > maxAnchorX) maxAnchorX = entry.anchorX;
  }

  const leftColumn: ProjectedCandidate[] = [];
  const rightColumn: ProjectedCandidate[] = [];

  if (limited.length === 1) {
    if (limited[0].anchorX <= viewportWidth * 0.5) {
      leftColumn.push(limited[0]);
    } else {
      rightColumn.push(limited[0]);
    }
  } else {
    const byX = [...limited].sort(
      (a, b) => a.anchorX - b.anchorX || a.anchorY - b.anchorY || a.priorityRank - b.priorityRank,
    );
    const maxPerSide = Math.ceil(byX.length / 2);
    const centerX = (minAnchorX + maxAnchorX) / 2;

    for (let i = 0; i < byX.length; i += 1) {
      const entry = byX[i];
      const preferLeft =
        Math.abs(entry.anchorX - centerX) < 12 ? i < maxPerSide : entry.anchorX <= centerX;
      if (preferLeft && leftColumn.length < maxPerSide) {
        leftColumn.push(entry);
      } else if (!preferLeft && rightColumn.length < maxPerSide) {
        rightColumn.push(entry);
      } else if (leftColumn.length <= rightColumn.length) {
        leftColumn.push(entry);
      } else {
        rightColumn.push(entry);
      }
    }
  }

  let leftRailX = minX;
  let rightRailX = maxX;
  if (viewportWidth >= cardWidth * 2 + padX * 2 + 120) {
    // Keep outer left & right rails outside the middle 60% hero subject ([0.20W .. 0.80W])
    const leftBoundHi = Math.max(minX, Math.min(maxX, viewportWidth * 0.2 - halfW));
    const rightBoundLo = Math.min(maxX, Math.max(minX, viewportWidth * 0.8 + halfW));
    const preferredLeft = Math.min(minAnchorX - halfW - 56, minX + 12);
    const preferredRight = Math.max(maxAnchorX + halfW + 56, maxX - 12);
    leftRailX = clamp(preferredLeft, minX, leftBoundHi);
    rightRailX = clamp(preferredRight, rightBoundLo, maxX);
    if (rightRailX - leftRailX < cardWidth + 24) {
      leftRailX = minX;
      rightRailX = maxX;
    }
  }

  leftColumn.sort((a, b) => a.anchorY - b.anchorY || a.priorityRank - b.priorityRank);
  rightColumn.sort((a, b) => a.anchorY - b.anchorY || a.priorityRank - b.priorityRank);

  let leftYs: number[];
  let rightYs: number[];
  if (rightRailX - leftRailX < cardWidth) {
    // Ultra-narrow viewport fallback: stack all labels non-overlapping in vertical sequence
    const combined = [...leftColumn, ...rightColumn].sort(
      (a, b) => a.anchorY - b.anchorY || a.priorityRank - b.priorityRank,
    );
    const combinedYs = relaxColumnPositions(combined, minY, maxY, cardHeight);
    const yByRank = new Map<number, number>();
    combined.forEach((entry, idx) => yByRank.set(entry.priorityRank, combinedYs[idx]));
    leftYs = leftColumn.map((entry) => yByRank.get(entry.priorityRank) ?? minY);
    rightYs = rightColumn.map((entry) => yByRank.get(entry.priorityRank) ?? minY);
  } else {
    leftYs = relaxColumnPositions(leftColumn, minY, maxY, cardHeight);
    rightYs = relaxColumnPositions(rightColumn, minY, maxY, cardHeight);
  }

  const laidOut: Array<{ rank: number; projected: ProjectedAnnotationItem }> = [];

  leftColumn.forEach((entry, idx) => {
    const labelX = leftRailX;
    const labelY = leftYs[idx];
    const dockX = clamp(labelX + halfW, padX, viewportWidth - padX);
    laidOut.push({
      rank: entry.priorityRank,
      projected: {
        ...entry.item,
        indexBadge: entry.indexBadge,
        side: 'left',
        anchorX: entry.anchorX,
        anchorY: entry.anchorY,
        labelX,
        labelY,
        dockX,
        z: entry.z,
      },
    });
  });

  rightColumn.forEach((entry, idx) => {
    const labelX = rightRailX;
    const labelY = rightYs[idx];
    const dockX = clamp(labelX - halfW, padX, viewportWidth - padX);
    laidOut.push({
      rank: entry.priorityRank,
      projected: {
        ...entry.item,
        indexBadge: entry.indexBadge,
        side: 'right',
        anchorX: entry.anchorX,
        anchorY: entry.anchorY,
        labelX,
        labelY,
        dockX,
        z: entry.z,
      },
    });
  });

  laidOut.sort((a, b) => a.rank - b.rank);
  return laidOut.map((entry) => entry.projected);
}
