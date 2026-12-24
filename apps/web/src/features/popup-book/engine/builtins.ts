import * as THREE from 'three';
import { canvasTexture } from './kit';

function inkPath(
  c: CanvasRenderingContext2D,
  coords: [number, number][],
  fill?: string,
  stroke?: string,
  lineWidth = 1.5,
): void {
  c.beginPath();
  coords.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.stroke();
  }
}

export function drawUmbrellaLadyCanvas(): HTMLCanvasElement {
  const can = document.createElement('canvas');
  can.width = 340;
  can.height = 480;
  const c = can.getContext('2d')!;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  c.save();
  c.translate(182, 134);
  c.rotate(-0.16);
  c.strokeStyle = '#4e3520';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(0, -48);
  c.lineTo(0, 140);
  c.stroke();
  c.beginPath();
  c.moveTo(-124, 18);
  c.quadraticCurveTo(0, -86, 124, 18);
  c.quadraticCurveTo(62, 6, 0, 16);
  c.quadraticCurveTo(-62, 6, -124, 18);
  c.closePath();
  const ug = c.createLinearGradient(-110, -50, 110, 20);
  ug.addColorStop(0, '#9e3426');
  ug.addColorStop(0.48, '#c84d37');
  ug.addColorStop(1, '#7e261b');
  c.fillStyle = ug;
  c.fill();
  c.strokeStyle = '#2d1c14';
  c.lineWidth = 3.5;
  c.stroke();
  c.strokeStyle = 'rgba(239, 208, 142, 0.55)';
  c.lineWidth = 2;
  for (const dx of [-88, -52, -22, 0, 22, 52, 88]) {
    c.beginPath();
    c.moveTo(0, -36);
    c.lineTo(dx, 14);
    c.stroke();
  }
  c.fillStyle = 'rgba(248, 226, 178, 0.72)';
  for (const [mx, my] of [[-48, -10], [-22, -22], [32, -14], [58, -4]]) {
    c.beginPath();
    c.arc(mx, my, 5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  inkPath(c, [[122, 265], [202, 265], [228, 456], [96, 456]], '#2f5852', '#231b15', 3.5);
  c.strokeStyle = 'rgba(20, 38, 35, 0.55)';
  c.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(162 + i * 10, 270);
    c.lineTo(162 + i * 17, 454);
    c.stroke();
  }
  inkPath(c, [[99, 434], [225, 434], [228, 456], [96, 456]], '#b88b44', '#231b15', 2.5);
  inkPath(c, [[128, 194], [194, 194], [212, 272], [114, 272]], '#dfd1b4', '#231b15', 3.5);
  inkPath(c, [[144, 194], [162, 232], [180, 194], [170, 194], [162, 216], [154, 194]], '#517a72', '#231b15', 2);
  inkPath(c, [[122, 254], [202, 254], [205, 274], [119, 274]], '#a83b2c', '#231b15', 2.5);
  c.strokeStyle = '#c85a43';
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(124, 238);
  c.quadraticCurveTo(78, 290, 88, 365);
  c.stroke();
  inkPath(c, [[168, 206], [198, 216], [192, 254], [160, 246]], '#e6dac0', '#231b15', 3);

  c.fillStyle = '#ebd4b5';
  c.strokeStyle = '#231b15';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(158, 168, 19, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  inkPath(c, [[137, 168], [136, 146], [154, 132], [178, 140], [180, 162], [168, 154], [146, 156]], '#221e1b', '#171412', 2);
  c.fillStyle = '#221e1b';
  c.beginPath();
  c.arc(162, 130, 14, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e5b85c';
  c.beginPath();
  c.arc(146, 134, 5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#e5b85c';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(146, 134);
  c.lineTo(132, 158);
  c.stroke();

  return can;
}

export function drawLanternLadyCanvas(): HTMLCanvasElement {
  const can = document.createElement('canvas');
  can.width = 360;
  can.height = 480;
  const c = can.getContext('2d')!;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  inkPath(c, [[108, 232], [202, 232], [236, 456], [76, 456]], '#a63829', '#231914', 3.5);
  c.strokeStyle = 'rgba(58, 16, 12, 0.45)';
  c.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(155 + i * 11, 240);
    c.lineTo(155 + i * 19, 454);
    c.stroke();
  }
  c.fillStyle = 'rgba(239, 202, 122, 0.55)';
  for (const [fx, fy] of [[135, 320], [175, 355], [125, 395], [188, 415]]) {
    c.beginPath();
    c.arc(fx, fy, 7, 0, Math.PI * 2);
    c.fill();
  }
  inkPath(c, [[114, 188], [196, 188], [224, 276], [196, 286], [182, 228], [128, 228], [110, 286], [86, 272]], '#2c4d54', '#231914', 3.5);
  inkPath(c, [[122, 218], [188, 218], [192, 240], [118, 240]], '#d9a84e', '#231914', 2.5);

  c.fillStyle = '#efd7b8';
  c.strokeStyle = '#231914';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(156, 160, 20, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#201b18';
  c.beginPath();
  c.arc(156, 126, 22, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(156, 145, 23, Math.PI, 0);
  c.fill();
  c.fillStyle = '#d4473a';
  c.beginPath();
  c.arc(172, 122, 8, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#f0c465';
  c.beginPath();
  c.arc(140, 124, 5, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = '#5c3c22';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(196, 236);
  c.lineTo(288, 178);
  c.stroke();
  c.strokeStyle = '#d9a84e';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(284, 180);
  c.lineTo(284, 228);
  c.stroke();
  inkPath(c, [[246, 248], [278, 224], [316, 238], [336, 224], [328, 252], [338, 274], [314, 262], [278, 276]], '#f4a83e', '#5a2216', 3);
  c.fillStyle = '#fff0b8';
  c.beginPath();
  c.arc(282, 248, 16, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#8f251b';
  c.beginPath();
  c.arc(262, 246, 3.5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#c83b2b';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(284, 276);
  c.lineTo(284, 316);
  c.stroke();

  return can;
}

function drawMountainBackdropCanvas(): HTMLCanvasElement {
  const can = document.createElement('canvas');
  can.width = 960;
  can.height = 420;
  const c = can.getContext('2d')!;
  inkPath(
    c,
    [[0, 420], [110, 220], [230, 120], [360, 240], [500, 60], [640, 210], [790, 140], [960, 420]],
    '#7c9a8b',
    '#4f6b61',
    4,
  );
  inkPath(
    c,
    [[500, 60], [450, 290], [520, 420], [960, 420], [790, 140], [640, 210]],
    '#5c7c72',
  );
  inkPath(
    c,
    [[140, 420], [260, 250], [390, 310], [540, 200], [700, 330], [820, 420]],
    'rgba(223, 210, 181, 0.32)',
  );
  return can;
}

function drawArchBridgeCanvas(): HTMLCanvasElement {
  const can = document.createElement('canvas');
  can.width = 640;
  can.height = 360;
  const c = can.getContext('2d')!;
  c.beginPath();
  c.moveTo(40, 340);
  c.quadraticCurveTo(320, 40, 600, 340);
  c.lineTo(480, 340);
  c.quadraticCurveTo(320, 150, 160, 340);
  c.closePath();
  c.fillStyle = '#8e8878';
  c.fill();
  c.strokeStyle = '#4e493e';
  c.lineWidth = 6;
  c.stroke();

  c.strokeStyle = '#b9b19e';
  c.lineWidth = 10;
  c.beginPath();
  c.moveTo(60, 318);
  c.quadraticCurveTo(320, 32, 580, 318);
  c.stroke();
  c.strokeStyle = '#6c685b';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(150, 340);
  c.quadraticCurveTo(320, 134, 490, 340);
  c.stroke();
  return can;
}

function drawNightSkylineCanvas(): HTMLCanvasElement {
  const can = document.createElement('canvas');
  can.width = 960;
  can.height = 420;
  const c = can.getContext('2d')!;
  inkPath(
    c,
    [
      [0, 420], [0, 260], [110, 260], [110, 180], [200, 180], [240, 120], [320, 180],
      [380, 180], [380, 220], [430, 130], [530, 130], [580, 220], [660, 180],
      [740, 160], [820, 240], [960, 240], [960, 420],
    ],
    '#2c3845',
    '#1b232b',
    4,
  );
  c.fillStyle = '#f2c56b';
  for (const [wx, wy] of [[150, 230], [270, 210], [455, 190], [495, 190], [720, 220], [860, 290]]) {
    c.fillRect(wx, wy, 18, 28);
  }
  c.fillStyle = '#f2cf84';
  c.beginPath();
  c.arc(760, 92, 48, 0, Math.PI * 2);
  c.fill();
  return can;
}

const BUILTIN_DRAWERS: Record<string, () => HTMLCanvasElement> = {
  'builtin:umbrella-lady': drawUmbrellaLadyCanvas,
  'builtin:lantern-lady': drawLanternLadyCanvas,
  'builtin:mountains': drawMountainBackdropCanvas,
  'builtin:bridge': drawArchBridgeCanvas,
  'builtin:night-skyline': drawNightSkylineCanvas,
};

export function createBuiltinTexture(id: string): THREE.CanvasTexture | null {
  const drawer = BUILTIN_DRAWERS[id];
  if (!drawer) return null;
  return canvasTexture(drawer());
}

export function isBuiltinImage(url: string): boolean {
  return url in BUILTIN_DRAWERS;
}

export const BUILTIN_ASSET_OPTIONS = [
  { id: 'builtin:umbrella-lady', label: '执伞仕女（示例立牌）' },
  { id: 'builtin:lantern-lady', label: '提灯仕女（示例立牌）' },
  { id: 'builtin:mountains', label: '远山剪纸（示例背景）' },
  { id: 'builtin:bridge', label: '青石拱桥（示例前景）' },
  { id: 'builtin:night-skyline', label: '夜色城阙（示例背景）' },
];
