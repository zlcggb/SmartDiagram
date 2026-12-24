import * as THREE from 'three';
import {
  BLOCK_DEPTH,
  BOARD_CENTER,
  HINGE_HEIGHT,
  PAGE_DEPTH,
  PAGE_WIDTH,
  PAPER_BED,
  SPINE_RADIUS,
  STRIPS,
  clamp,
  srgb,
  surfaceHeight,
} from './constants';
import { coverFrame, coverPageFrame, pagePose, setFrame, sheetHeight } from './fold';
import { makeKit, type Kit } from './kit';
import { paintedPage } from './textures';
import type { PopupBookSpec } from '../model/types';

function makePageBlock(parent: THREE.Object3D, side: number, layers = 10) {
  const vertices: number[] = [];
  const levels: number[] = [];
  const colors: number[] = [];
  const palette = ['#cbb78b', '#d4c196', '#c5b084'].map(srgb);
  const lineCol = srgb('#9e8860');

  function vertex(u: number, z: number, level: number, col: THREE.Color): void {
    vertices.push(
      side * PAGE_WIDTH * u,
      PAPER_BED + (BLOCK_DEPTH * level) / layers,
      z * PAGE_DEPTH + 0.044 * Math.sin(Math.PI * u) + 0.015 * u * side,
    );
    levels.push(level);
    colors.push(col.r, col.g, col.b);
  }
  function edge(a: [number, number], b: [number, number], low: number, high: number, col: THREE.Color): void {
    for (const [pt, h] of [
      [a, low], [b, low], [b, high], [a, low], [b, high], [a, high],
    ] as [[number, number], number][]) {
      vertex(pt[0], pt[1], h, col);
    }
  }
  const outline: [number, number][] = [];
  for (let i = 0; i <= STRIPS; i++) outline.push([i / STRIPS, -1]);
  for (let i = STRIPS; i >= 0; i--) outline.push([i / STRIPS, 1]);
  if (side > 0) outline.reverse();

  for (let layer = 0; layer < layers; layer++) {
    const fill = palette[layer % palette.length];
    for (let k = 0; k < outline.length; k++) {
      const a = outline[k];
      const b = outline[(k + 1) % outline.length];
      edge(a, b, layer, layer + 0.84, fill);
      edge(a, b, layer + 0.84, layer + 1, lineCol);
    }
  }
  const geometry = new THREE.BufferGeometry();
  const points = new THREE.Float32BufferAttribute(vertices, 3);
  geometry.setAttribute('position', points);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.receiveShadow = true;
  parent.add(mesh);
  const perLayer = points.count / layers;
  let prevAmt = -1;
  let prevClos = -1;

  const setBlock = (share: number, closure: number): void => {
    const amount = share * layers;
    if (amount === prevAmt && closure === prevClos) return;
    prevAmt = amount;
    prevClos = closure;
    mesh.visible = amount > 0.01;
    const count = Math.ceil(amount) * perLayer;
    geometry.setDrawRange(0, count);
    for (let i = 0; i < count; i++) {
      const u = Math.abs(points.getX(i)) / PAGE_WIDTH;
      const depth = (Math.min(levels[i], amount) * BLOCK_DEPTH) / layers;
      points.setY(i, PAPER_BED + depth * (u + (1 - u) * closure) - 0.0015);
    }
    points.needsUpdate = true;
  };
  return {
    setBlock,
    dispose: () => {
      geometry.dispose();
      mat.dispose();
    },
  };
}

function makeSpine(root: THREE.Object3D) {
  const steps = 20;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) positions.push(0, 0, -3.439, 0, 0, 3.439);
  positions.push(0, HINGE_HEIGHT, -3.439, 0, HINGE_HEIGHT, 3.439);
  const cap = 2 * (steps + 1);
  for (let i = 0; i < steps; i++) {
    const a = 2 * i;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, cap, a, a + 2, cap + 1, a + 3, a + 1);
  }
  const geometry = new THREE.BufferGeometry();
  const points = new THREE.Float32BufferAttribute(positions, 3);
  geometry.setAttribute('position', points);
  geometry.setIndex(indices);
  const mat = new THREE.MeshStandardMaterial({
    color: srgb('#54211b'),
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  root.add(mesh);
  let previous: number | null = null;
  const bend = (angle: number): void => {
    if (angle === previous) return;
    previous = angle;
    mesh.visible = !!angle;
    if (!angle) return;
    for (let i = 0; i <= steps; i++) {
      const a = (angle * i) / steps;
      const x = SPINE_RADIUS * Math.sin(a);
      const y = HINGE_HEIGHT - SPINE_RADIUS * Math.cos(a);
      points.setXYZ(2 * i, x, y, -3.439);
      points.setXYZ(2 * i + 1, x, y, 3.439);
    }
    points.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  };
  return {
    bend,
    dispose: () => {
      geometry.dispose();
      mat.dispose();
    },
  };
}

export interface BookHandle {
  pages: THREE.Group;
  display: (position: number, closure?: number, edge?: 'front' | 'back') => void;
  dispose: () => void;
}

export function makeBook(
  root: THREE.Object3D,
  spec: PopupBookSpec,
  jackets: [THREE.CanvasTexture, THREE.CanvasTexture],
  arts: (HTMLImageElement | null)[] = [],
): BookHandle {
  const k: Kit = makeKit(root);
  const maps = new Map<number, THREE.CanvasTexture>();
  const stacks: THREE.Group[] = [];
  const blocks: ReturnType<typeof makePageBlock>[] = [];
  const boardGeos: THREE.BufferGeometry[] = [];
  const boardMats: THREE.Material[] = [];
  const pages = k.group(root);
  pages.matrixAutoUpdate = false;
  const entries = spec.chapters;
  const last = Math.max(1, entries.length - 1);

  function paper(index: number): THREE.CanvasTexture {
    const safeIdx = clamp(index, 0, Math.max(0, entries.length - 1));
    if (!maps.has(safeIdx)) {
      maps.set(
        safeIdx,
        paintedPage(entries[safeIdx], safeIdx, entries.length, spec.theme, arts[safeIdx] ?? null),
      );
    }
    return maps.get(safeIdx)!;
  }

  function profile(u: number): number {
    return surfaceHeight(u * PAGE_WIDTH) - 0.03;
  }

  function makeLeaf(side: number, y: number, texture: THREE.CanvasTexture) {
    const p: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const nx = STRIPS;
    for (let j = 0; j <= 1; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = i / nx;
        p.push(
          side * PAGE_WIDTH * u,
          y + profile(u),
          (j * 2 - 1) * PAGE_DEPTH + 0.044 * Math.sin(u * Math.PI) + 0.015 * u * side,
        );
        uv.push((1 + side * u) / 2, 1 - j);
      }
    }
    for (let i = 0; i < nx; i++) {
      const a = i;
      const b = i + 1;
      const c = i + nx + 1;
      const d = c + 1;
      if (side === 1) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texture,
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = true;
    boardGeos.push(g);
    boardMats.push(m);
    return o;
  }

  function flattenWhenClosed(mesh: THREE.Mesh) {
    const flat = (mesh.geometry.attributes.position as THREE.BufferAttribute).clone();
    for (let i = 0; i < flat.count; i++) {
      const u = Math.min(1, Math.abs(flat.getX(i)) / PAGE_WIDTH);
      flat.setY(i, flat.getY(i) - profile(u));
    }
    mesh.geometry.morphAttributes.position = [flat];
    mesh.updateMorphTargets();
    return mesh;
  }

  const coverHex = spec.theme.cover || '#1a2b25';
  for (const s of [-1, 1]) {
    const stack = k.group(root);
    stacks.push(stack);
    k.box(stack, s * BOARD_CENTER, -0.342, 0, 6.16, 0.135, 6.84, '#473628');
    k.box(stack, s * BOARD_CENTER, -0.395, 0, 6.2, 0.055, 6.89, coverHex);
    const print = new THREE.PlaneGeometry(6.2, 6.89);
    print.rotateX(-Math.PI / 2);
    print.rotateZ(Math.PI);
    const bMat = new THREE.MeshStandardMaterial({
      map: jackets[s < 0 ? 0 : 1],
      roughness: 0.85,
      metalness: 0.04,
    });
    const board = new THREE.Mesh(print, bMat);
    board.position.set(s * BOARD_CENTER, -0.424, 0);
    stack.add(board);
    boardGeos.push(print);
    boardMats.push(bMat);
    k.box(stack, s * 3.052, -0.276, 0, 6.18, 0.035, 6.86, '#9c784c');
    blocks.push(makePageBlock(stack, s, 10));
  }

  const spine = makeSpine(root);
  k.box(root, 0, -0.34, 0, 0.17, 0.17, 6.83, '#4f3b2b');
  const ribbon = k.box(root, 0.34, -0.402, 3.5, 0.22, 0.03, 0.92, '#8f2e23');
  ribbon.rotation.y = -0.14;

  const baseLeaves = [-1, 1].map((side) => flattenWhenClosed(makeLeaf(side, 0, paper(0))));
  pages.add(...baseLeaves);
  const turning = [
    makeLeaf(1, 0, paper(0)),
    makeLeaf(-1, 0, paper(Math.min(entries.length - 1, 1))),
  ];
  turning.forEach((m) => {
    (m.material as THREE.MeshStandardMaterial).side = THREE.FrontSide;
    m.castShadow = true;
  });
  pages.add(...turning);

  const seam = k.group(root, 0, PAPER_BED - 0.03, 0);
  for (let z = -3.15; z < 3.15; z += 0.38) {
    k.rod(seam, [-0.05, 0.085, z], [0.05, 0.088, z + 0.035], 0.012, '#967d56', 5);
  }

  function display(position: number, closure = 0, edge: 'front' | 'back' = 'front'): void {
    for (let i = 0; i < 2; i++) {
      setFrame(stacks[i], coverFrame(i === 0 ? -1 : 1, edge, closure));
    }
    spine.bend((edge === 'front' ? -1 : 1) * Math.PI * closure);
    const progress = clamp(position / last, 0, 1);

    pages.matrix.identity();
    if (!closure) {
      pages.matrix.elements[1] = ((0.5 - progress) * BLOCK_DEPTH) / PAGE_WIDTH;
      pages.matrix.elements[13] = PAPER_BED - 0.03;
    }
    pages.matrixWorldNeedsUpdate = true;

    ribbon.scale.z = 1 - closure;
    ribbon.position.z = 3.5 - 0.38 * closure;
    ribbon.visible = closure < 0.98;
    seam.visible = closure < 0.03;

    const lo = Math.floor(position);
    const f = position - lo;
    const moving = f > 0;

    baseLeaves.forEach((m, i) => {
      const side = i === 0 ? -1 : 1;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.map = paper(moving && side === 1 ? Math.min(entries.length - 1, lo + 1) : lo);
      const share = side === -1 ? 0.22 + 0.56 * progress : 0.78 - 0.56 * progress;
      blocks[i].setBlock(share, closure);
      const pose = closure
        ? coverPageFrame(side, edge, closure, share)
        : pagePose(side, false, moving ? f : side === 1 ? 1 : 0);
      setFrame(m, pose);
      if (m.morphTargetInfluences) m.morphTargetInfluences[0] = 1 - pose.arch;
    });

    turning.forEach((m, i) => {
      m.visible = moving;
      if (!moving) return;
      const side = i === 0 ? 1 : -1;
      const pose = pagePose(side, true, f);
      (m.material as THREE.MeshStandardMaterial).map = paper(Math.min(entries.length - 1, lo + i));
      setFrame(m, pose);
      const pAttr = m.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j <= 1; j++) {
        for (let sIdx = 0; sIdx <= STRIPS; sIdx++) {
          const u = sIdx / STRIPS;
          const x = side * PAGE_WIDTH * u;
          const z =
            (j * 2 - 1) * PAGE_DEPTH +
            0.044 * Math.sin(u * Math.PI) +
            (0.015 * side + pose.edgeShift) * u;
          pAttr.setXYZ(j * (STRIPS + 1) + sIdx, x, sheetHeight(x, pose), z);
        }
      }
      pAttr.needsUpdate = true;
      m.geometry.computeVertexNormals();
      m.geometry.computeBoundingSphere();
    });
  }

  function dispose(): void {
    maps.forEach((tx) => tx.dispose());
    maps.clear();
    blocks.forEach((b) => b.dispose());
    spine.dispose();
    boardGeos.forEach((g) => g.dispose());
    boardMats.forEach((m) => m.dispose());
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && !boardGeos.includes((obj as THREE.Mesh).geometry)) {
        const mesh = obj as THREE.Mesh;
        if (mesh.parent && stacks.includes(mesh.parent as THREE.Group)) {
          mesh.geometry.dispose();
        }
      }
    });
    stacks.forEach((s) => root.remove(s));
    root.remove(pages);
    root.remove(seam);
    k.disposeMaterials();
  }

  return { pages, display, dispose };
}
