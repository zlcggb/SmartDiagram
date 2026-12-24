import * as THREE from 'three';

export const PAGE_WIDTH = 6.05;
export const PAGE_DEPTH = 3.33;
export const STRIPS = 24;
export const STACK_GAP = 0.003;
export const FACE_OFFSET = 0.002;
export const MAX_FOLDED_RELIEF = 0.009;
export const GLOW_FADE_CLOSURE = 0.04;

export const BOARD_CENTER = 3.052;
export const PAPER_BED = -0.2545;
export const BLOCK_DEPTH = 0.39;
export const HINGE_HEIGHT = PAPER_BED + (BLOCK_DEPTH + 0.003) / 2;
export const SPINE_RADIUS = HINGE_HEIGHT + 0.398;

export function srgb(hex: string): THREE.Color {
  return new THREE.Color(hex).convertSRGBToLinear();
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function surfaceHeight(x: number): number {
  const u = Math.min(1, Math.abs(x) / PAGE_WIDTH);
  return 0.03 + 0.5 * BLOCK_DEPTH * u;
}

export const BASE_HEIGHT = surfaceHeight(0);

export const ARCH_TABLE: number[] = [];
export const BOW_TABLE: number[] = [];
for (let i = 0; i <= STRIPS; i++) {
  ARCH_TABLE.push(surfaceHeight((PAGE_WIDTH * i) / STRIPS) - BASE_HEIGHT);
  BOW_TABLE.push(0.11 * Math.sin((Math.PI * i) / STRIPS));
}

export function sampleTable(table: number[], x: number): number {
  const u = Math.min(STRIPS, (Math.abs(x) * STRIPS) / PAGE_WIDTH);
  const i = Math.min(STRIPS - 1, Math.floor(u));
  return table[i] + (table[i + 1] - table[i]) * (u - i);
}
