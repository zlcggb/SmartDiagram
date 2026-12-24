import * as THREE from 'three';
import {
  ARCH_TABLE,
  BASE_HEIGHT,
  BLOCK_DEPTH,
  BOW_TABLE,
  FACE_OFFSET,
  GLOW_FADE_CLOSURE,
  HINGE_HEIGHT,
  MAX_FOLDED_RELIEF,
  PAGE_DEPTH,
  PAGE_WIDTH,
  PAPER_BED,
  STACK_GAP,
  STRIPS,
  clamp,
  sampleTable,
} from './constants';

export interface PagePose {
  angle: number;
  moving?: boolean;
  x?: number;
  y: number;
  arch: number;
  bow: number;
  offset: number;
  edgeShift: number;
}

export function pagePose(side: number, moving: boolean, f: number): PagePose {
  const angle = moving ? Math.PI * (side === 1 ? f : f - 1) : 0;
  const cosine = Math.cos(angle);
  return {
    angle,
    moving,
    arch: cosine,
    bow: moving ? side * Math.sin(Math.PI * f) : 0,
    y: moving
      ? BASE_HEIGHT - FACE_OFFSET * Math.abs(cosine)
      : BASE_HEIGHT - STACK_GAP * (side === 1 ? 1 - f : f),
    offset: moving ? FACE_OFFSET : 0,
    edgeShift: moving ? 0.015 * (Math.cos(Math.PI * f) - side) : 0,
  };
}

export function sheetHeight(x: number, pose: PagePose): number {
  return (
    sampleTable(ARCH_TABLE, x) * pose.arch +
    sampleTable(BOW_TABLE, x) * pose.bow +
    pose.offset
  );
}

export function setFrame(object: THREE.Object3D, pose: PagePose): void {
  object.rotation.z = pose.angle;
  object.position.x = pose.x || 0;
  object.position.y = pose.y;
}

export function coverFrame(
  side: number,
  edge: 'front' | 'back',
  closed: number,
  height = 0,
): PagePose {
  const moving = side === (edge === 'front' ? -1 : 1);
  const angle = moving ? side * Math.PI * closed : 0;
  return {
    angle,
    x: (HINGE_HEIGHT - height) * Math.sin(angle),
    y: HINGE_HEIGHT + (height - HINGE_HEIGHT) * Math.cos(angle),
    arch: 1 - closed,
    bow: 0,
    offset: 0,
    edgeShift: 0,
  };
}

export function coverPageFrame(
  side: number,
  edge: 'front' | 'back',
  closed: number,
  share: number,
): PagePose {
  const pose = coverFrame(side, edge, closed, PAPER_BED + share * BLOCK_DEPTH * closed);
  pose.arch = 2 * share * (1 - closed);
  return pose;
}

type FoldVertex = [number, number, number, number, number, number, number, number];

function cutPolygon(polygon: FoldVertex[], x: number, keepRight: boolean): FoldVertex[] {
  const out: FoldVertex[] = [];
  let a = polygon[polygon.length - 1];
  let aIn = keepRight ? a[0] >= x : a[0] <= x;
  for (const b of polygon) {
    const bIn = keepRight ? b[0] >= x : b[0] <= x;
    if (aIn !== bIn) {
      const t = (x - a[0]) / (b[0] - a[0]);
      out.push(a.map((val, idx) => val + t * (b[idx] - val)) as FoldVertex);
    }
    if (bIn) out.push(b);
    a = b;
    aIn = bIn;
  }
  return out;
}

function splitGeometry(
  mesh: THREE.Mesh,
  relativeToRoot: THREE.Matrix4,
  bySide: boolean,
  anchorSide: number,
  emit: (side: number, a: FoldVertex, b: FoldVertex, c: FoldVertex) => void,
): void {
  const geo = mesh.geometry;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  const col = geo.attributes.color as THREE.BufferAttribute | undefined;
  const p = new THREE.Vector3();
  const vertices: FoldVertex[] = [];
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(relativeToRoot);
    vertices.push([
      p.x,
      p.y,
      p.z,
      uv ? uv.getX(i) : 0,
      uv ? uv.getY(i) : 0,
      col ? col.getX(i) : 1,
      col ? col.getY(i) : 1,
      col ? col.getZ(i) : 1,
    ]);
  }
  const indices = geo.index ? geo.index.array : null;
  const count = indices ? indices.length : pos.count;
  const step = PAGE_WIDTH / STRIPS;
  const order = relativeToRoot.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];

  function emitPolygon(poly: FoldVertex[]): void {
    if (poly.length < 3) return;
    const side = bySide
      ? poly.reduce((s, v) => s + v[0], 0) < 0
        ? -1
        : 1
      : anchorSide;
    for (let j = 1; j < poly.length - 1; j++) {
      emit(side, poly[0], poly[j], poly[j + 1]);
    }
  }

  for (let i = 0; i < count; i += 3) {
    let poly: FoldVertex[] = order.map((j) => vertices[indices ? indices[i + j] : i + j]);
    const min = Math.min(poly[0][0], poly[1][0], poly[2][0]);
    const max = Math.max(poly[0][0], poly[1][0], poly[2][0]);
    for (let j = Math.floor(min / step) + 1; j * step < max - 1e-7; j++) {
      const x = j * step;
      emitPolygon(cutPolygon(poly, x, false));
      poly = cutPolygon(poly, x, true);
    }
    emitPolygon(poly);
  }
}

interface FoldMeshRecord {
  geom: THREE.BufferGeometry;
  rest: Float32Array;
  output: THREE.BufferAttribute;
  flatX: Float32Array;
  relief: Float32Array;
  layer: Float32Array;
}

interface FoldPiece {
  meshes: FoldMeshRecord[];
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxHeight: number;
  foldStart: number;
  foldEnd: number;
  hingeZ: number;
  forward: number;
  reach: number;
}

export interface FoldFace {
  side: number;
  group: THREE.Group;
  pieces: FoldPiece[];
  glows: THREE.Mesh[];
}

function prepareFoldMesh(
  original: THREE.Mesh,
  points: FoldVertex[],
  faceGroup: THREE.Group,
): FoldMeshRecord {
  const geom = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const hasUV = !!original.geometry.attributes.uv;
  const hasCol = !!original.geometry.attributes.color;
  for (const v of points) {
    positions.push(v[0], v[1], v[2]);
    if (hasUV) uvs.push(v[3], v[4]);
    if (hasCol) colors.push(v[5], v[6], v[7]);
  }
  const rest = new Float32Array(positions);
  const output = new THREE.BufferAttribute(rest.slice(), 3);
  output.setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute('position', output);
  if (uvs.length) geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colors.length) geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geom, original.material);
  mesh.castShadow = original.castShadow;
  mesh.receiveShadow = original.receiveShadow;
  mesh.customDepthMaterial = original.customDepthMaterial;
  mesh.frustumCulled = false;
  faceGroup.add(mesh);
  return {
    geom,
    rest,
    output,
    flatX: new Float32Array(0),
    relief: new Float32Array(0),
    layer: new Float32Array(0),
  };
}

export function prepareFolds(anchors: THREE.Object3D[], root: THREE.Object3D): FoldFace[] {
  const sides: FoldFace[] = [-1, 1].map((side) => ({
    side,
    group: new THREE.Group(),
    pieces: [],
    glows: [],
  }));
  sides.forEach((s) => {
    s.group.visible = false;
    root.add(s.group);
  });
  root.updateMatrixWorld(true);
  const inverseRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  for (const anchor of anchors) {
    anchor.updateMatrixWorld(true);
    const pieces: FoldPiece[] = sides.map(() => ({
      meshes: [],
      minX: Infinity,
      maxX: -Infinity,
      minZ: Infinity,
      maxZ: -Infinity,
      maxHeight: 0,
      foldStart: 0,
      foldEnd: 1,
      hingeZ: 0,
      forward: -1,
      reach: 1,
    }));

    anchor.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh || obj.userData.hitOnly) return;
      const m = obj as THREE.Mesh;
      const rel = new THREE.Matrix4().multiplyMatrices(inverseRoot, m.matrixWorld);
      if (m.userData.halo) {
        const face = sides[anchor.position.x < 0 ? 0 : 1];
        const glow = new THREE.Mesh(m.geometry, m.material);
        glow.matrixAutoUpdate = false;
        glow.matrix.copy(rel);
        glow.matrix.elements[13] -= BASE_HEIGHT;
        glow.visible = false;
        face.group.add(glow);
        face.glows.push(glow);
        return;
      }
      const lists: [FoldVertex[], FoldVertex[]] = [[], []];
      splitGeometry(
        m,
        rel,
        !!anchor.userData.hingedAtSpine,
        Math.sign(anchor.position.x) || 1,
        (side, a, b, c) => {
          lists[side === 1 ? 1 : 0].push(a, b, c);
        },
      );
      lists.forEach((list, idx) => {
        if (!list.length) return;
        const part = pieces[idx];
        for (const [x, y, z] of list) {
          part.minX = Math.min(part.minX, x);
          part.maxX = Math.max(part.maxX, x);
          part.minZ = Math.min(part.minZ, z);
          part.maxZ = Math.max(part.maxZ, z);
          part.maxHeight = Math.max(
            part.maxHeight,
            y - BASE_HEIGHT - sampleTable(ARCH_TABLE, x),
          );
        }
        part.meshes.push(prepareFoldMesh(m, list, sides[idx].group));
      });
    });

    pieces.forEach((piece, idx) => {
      if (!piece.meshes.length) return;
      const side = sides[idx].side;
      const hingeZ = anchor.position.z;
      const forward = PAGE_DEPTH + hingeZ >= piece.maxHeight * 0.44 ? -1 : 1;
      const near = side === 1 ? 0.014 : -PAGE_WIDTH + 0.014;
      const far = side === 1 ? PAGE_WIDTH - 0.014 : -0.014;
      const pin = clamp(anchor.position.x, near, far);
      const radius = Math.min(1, Math.abs(pin) / (PAGE_WIDTH * 0.85));
      const edgeWeight = radius * radius * (3 - 2 * radius);
      piece.foldStart = 0.035 + 0.345 * edgeWeight;
      piece.foldEnd = 0.58 + 0.38 * edgeWeight;
      const scaleLeft =
        piece.minX < pin ? Math.min(1, (pin - near) / (pin - piece.minX)) : 1;
      const scaleRight =
        piece.maxX > pin ? Math.min(1, (far - pin) / (piece.maxX - pin)) : 1;
      const landingEdge =
        forward === 1 && hingeZ < -2.1 ? -1.52 : forward * (PAGE_DEPTH - 0.035);
      const reach = Math.min(
        1,
        ((landingEdge - hingeZ) * forward) / Math.max(0.01, piece.maxHeight),
      );
      const depthRange = Math.max(0.01, piece.maxZ - piece.minZ);

      for (const m of piece.meshes) {
        const count = m.rest.length / 3;
        m.flatX = new Float32Array(count);
        m.relief = new Float32Array(count);
        m.layer = new Float32Array(count);
        for (let j = 0; j < count; j++) {
          const x = m.rest[3 * j];
          const y = m.rest[3 * j + 1];
          const z = m.rest[3 * j + 2];
          m.flatX[j] = pin + (x - pin) * (x < pin ? scaleLeft : scaleRight);
          m.relief[j] = y - BASE_HEIGHT - sampleTable(ARCH_TABLE, x);
          const depth = (z - piece.minZ) / depthRange;
          m.layer[j] =
            0.002 +
            (0.002 * (hingeZ + PAGE_DEPTH)) / (2 * PAGE_DEPTH) +
            0.005 * (forward === 1 ? 1 - depth : depth);
        }
      }
      piece.hingeZ = hingeZ;
      piece.forward = forward;
      piece.reach = reach;
      sides[idx].pieces.push(piece);
    });
  }
  return sides;
}

export function foldSide(face: FoldFace, pose: PagePose, closure: number): void {
  setFrame(face.group, pose);
  const opening = (1 - closure) * Math.PI;
  face.group.visible = opening * PAGE_WIDTH > STACK_GAP * 0.5;
  for (const glow of face.glows) glow.visible = closure < GLOW_FADE_CLOSURE;
  const wedge = opening < Math.PI / 2 ? Math.tan(opening) : Infinity;

  for (const part of face.pieces) {
    const { hingeZ, forward, reach } = part;
    const t = clamp(
      (closure - part.foldStart) / (part.foldEnd - part.foldStart),
      0,
      1,
    );
    const angle = (t * t * (3 - 2 * t) * Math.PI) / 2;
    const down = Math.sin(angle);
    const up = Math.cos(angle);
    for (const m of part.meshes) {
      const out = m.output.array as Float32Array;
      const rest = m.rest;
      for (let i = 0, j = 0; i < rest.length; i += 3, j++) {
        const x = rest[i] + (m.flatX[j] - rest[i]) * down;
        const dz = rest[i + 2] - hingeZ;
        const h = m.relief[j];
        const z = hingeZ + dz * up + forward * Math.max(0, h) * down * reach;
        const tabDepth = Math.min(0, h) * up * (1 - down);
        const openHeight = Math.max(tabDepth, h * up - forward * dz * down * up * up);
        const clearance = Number.isFinite(wedge) ? Math.abs(x) * wedge : Infinity;
        const raised = Math.min(openHeight, clearance);
        const printRoom = STACK_GAP * 0.45 + Math.max(0, clearance * 0.75 - raised);
        const lift =
          raised + m.layer[j] * down * Math.min(1, printRoom / MAX_FOLDED_RELIEF);
        out[i] = x;
        out[i + 1] = sheetHeight(x, pose) + lift;
        out[i + 2] = z + pose.edgeShift * Math.min(1, Math.abs(x) / PAGE_WIDTH);
      }
      m.output.needsUpdate = true;
      m.geom.computeVertexNormals();
    }
  }
}

export function disposeFolds(faces: FoldFace[] | null): void {
  if (!faces) return;
  for (const face of faces) {
    if (face.group.parent) face.group.parent.remove(face.group);
    for (const piece of face.pieces) {
      for (const m of piece.meshes) {
        m.geom.dispose();
      }
    }
  }
}
