import * as THREE from 'three';
import { canvasTexture } from './kit';
import { shadeHex } from './textures';
import type { PopupBookLocale, PopupBookSpec, PopupCoverFoil, PopupCoverLayout } from '../model/types';

const W = 1024;
const H = 1140;
const SERIF = '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif';

const FOIL_STOPS: Record<PopupCoverFoil, string[]> = {
  gold: ['#8a6420', '#f7de92', '#c79a3f', '#fff2c4', '#a87a2c'],
  silver: ['#6d7278', '#eef1f4', '#a9afb5', '#ffffff', '#80868c'],
  copper: ['#6e3a1f', '#f2b88f', '#b06a3f', '#ffdcc2', '#7d4326'],
  ink: ['#1f1a16', '#4a4038', '#2a231d', '#5a4e44', '#1f1a16'],
};

type CoverSpec = Pick<PopupBookSpec, 'title' | 'subtitle' | 'theme' | 'cover'>;

export function resolveCoverLayout(spec: CoverSpec, hasArt: boolean): PopupCoverLayout {
  const wanted = spec.cover?.layout;
  if (wanted === 'classic') return 'classic';
  if (!hasArt) return 'classic';
  return wanted ?? 'fullbleed';
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 亚麻布纹：底色 + 细密经纬线噪点 */
function drawCloth(c: CanvasRenderingContext2D, base: string): void {
  const grad = c.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, shadeHex(base, 1.1));
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, shadeHex(base, 0.74));
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);
  const rand = seededRand(7741);
  for (let i = 0; i < 9000; i++) {
    const light = rand() > 0.5;
    c.fillStyle = light ? 'rgba(255, 246, 225, 0.05)' : 'rgba(0, 0, 0, 0.07)';
    if (rand() > 0.5) c.fillRect(rand() * W, rand() * H, 3 + rand() * 9, 1);
    else c.fillRect(rand() * W, rand() * H, 1, 3 + rand() * 9);
  }
}

function foilFill(c: CanvasRenderingContext2D, foil: PopupCoverFoil, y0: number, y1: number): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  const stops = FOIL_STOPS[foil];
  stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
  return g;
}

/** 书脊压痕：靠书脊一侧的凹槽阴影与烫印细线 */
function drawHinge(c: CanvasRenderingContext2D, isBack: boolean, foil: PopupCoverFoil): void {
  const x0 = isBack ? W : 0;
  const dir = isBack ? -1 : 1;
  const g = c.createLinearGradient(x0, 0, x0 + dir * 120, 0);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.08)');
  g.addColorStop(0.7, 'rgba(255, 240, 210, 0.08)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = g;
  c.fillRect(isBack ? W - 120 : 0, 0, 120, H);
  c.fillStyle = foilFill(c, foil, 0, H);
  c.globalAlpha = 0.7;
  c.fillRect(x0 + dir * 92 - (isBack ? 3 : 0), 0, 3, H);
  c.globalAlpha = 1;
}

function strokeFoilRect(c: CanvasRenderingContext2D, foil: PopupCoverFoil, inset: number, width: number, alpha = 1): void {
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = foilFill(c, foil, 0, H);
  c.lineWidth = width;
  c.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  c.restore();
}

/** 四角烫金角花：双线直角 + 卷草弧 + 圆点 */
function drawCorners(c: CanvasRenderingContext2D, foil: PopupCoverFoil, inset: number, size = 92): void {
  const corners: [number, number, number, number][] = [
    [inset, inset, 1, 1],
    [W - inset, inset, -1, 1],
    [inset, H - inset, 1, -1],
    [W - inset, H - inset, -1, -1],
  ];
  c.save();
  c.strokeStyle = foilFill(c, foil, 0, H);
  c.fillStyle = foilFill(c, foil, 0, H);
  c.lineCap = 'round';
  for (const [x, y, sx, sy] of corners) {
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x + sx * size, y + sy * 14);
    c.lineTo(x + sx * 14, y + sy * 14);
    c.lineTo(x + sx * 14, y + sy * size);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x + sx * 14, y + sy * 14, size * 0.42, sy > 0 ? (sx > 0 ? 0 : Math.PI / 2) : sx > 0 ? -Math.PI / 2 : Math.PI, sy > 0 ? (sx > 0 ? Math.PI / 2 : Math.PI) : sx > 0 ? 0 : -Math.PI / 2);
    c.stroke();
    c.beginPath();
    c.arc(x + sx * 30, y + sy * 30, 6, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(x + sx * (size + 8), y + sy * 14, 4, 0, Math.PI * 2);
    c.arc(x + sx * 14, y + sy * (size + 8), 4, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function splitTitle(text: string): string[] {
  const t = text.trim();
  if (/\s/.test(t)) {
    const words = t.split(/\s+/);
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  const chars = Array.from(t);
  const mid = Math.ceil(chars.length / 2);
  return [chars.slice(0, mid).join(''), chars.slice(mid).join('')];
}

/** 自动缩放书名：单行放不下则拆两行 */
function fitTitle(
  c: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  start: number,
  min: number,
): { lines: string[]; size: number } {
  const measure = (lines: string[], size: number) => {
    c.font = `700 ${size}px ${SERIF}`;
    return Math.max(...lines.map((l) => c.measureText(l).width));
  };
  for (let size = start; size >= min; size -= 4) {
    if (measure([text], size) <= maxW) return { lines: [text], size };
  }
  const two = splitTitle(text);
  for (let size = start; size >= min * 0.8; size -= 4) {
    if (measure(two, size) <= maxW) return { lines: two, size };
  }
  return { lines: two, size: Math.round(min * 0.8) };
}

/** 烫金压凹文字：下压阴影 + 金箔渐变 + 细高光 */
function drawFoilText(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  foil: PopupCoverFoil,
  weight = 700,
  italic = false,
  maxW?: number,
): void {
  c.save();
  c.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${SERIF}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(0, 0, 0, 0.5)';
  c.fillText(text, x + 1.5, y + 3, maxW);
  c.fillStyle = foilFill(c, foil, y - size * 0.6, y + size * 0.6);
  c.fillText(text, x, y, maxW);
  if (foil !== 'ink') {
    c.globalAlpha = 0.35;
    c.strokeStyle = '#fffaf0';
    c.lineWidth = Math.max(0.8, size / 90);
    c.strokeText(text, x - 0.5, y - 1, maxW);
  }
  c.restore();
}

function drawTitleBlock(
  c: CanvasRenderingContext2D,
  title: string,
  centerY: number,
  maxW: number,
  foil: PopupCoverFoil,
  start = 112,
): number {
  const { lines, size } = fitTitle(c, title || '立体书', maxW, start, 60);
  const lh = size * 1.12;
  const top = centerY - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => drawFoilText(c, ln, W / 2, top + i * lh, size, foil));
  return top + (lines.length - 1) * lh + size / 2;
}

function drawDivider(c: CanvasRenderingContext2D, y: number, foil: PopupCoverFoil, half = 120): void {
  c.save();
  c.strokeStyle = foilFill(c, foil, y - 8, y + 8);
  c.fillStyle = foilFill(c, foil, y - 8, y + 8);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(W / 2 - half, y);
  c.lineTo(W / 2 - 16, y);
  c.moveTo(W / 2 + 16, y);
  c.lineTo(W / 2 + half, y);
  c.stroke();
  c.beginPath();
  c.moveTo(W / 2, y - 9);
  c.lineTo(W / 2 + 9, y);
  c.lineTo(W / 2, y + 9);
  c.lineTo(W / 2 - 9, y);
  c.closePath();
  c.fill();
  c.restore();
}

function drawImageCover(c: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawSubtitle(c: CanvasRenderingContext2D, text: string, y: number, color: string, backing = false): void {
  if (!text) return;
  c.save();
  c.font = `italic 500 34px ${SERIF}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (backing) {
    // 半透明深色飘带衬底，保证压在浅色插画上仍可读
    const clipped = text.slice(0, 40);
    const tw = Math.min(760, c.measureText(clipped).width) + 96;
    c.fillStyle = 'rgba(16, 12, 8, 0.58)';
    c.beginPath();
    c.roundRect(W / 2 - tw / 2, y - 34, tw, 68, 34);
    c.fill();
  }
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 10;
  c.fillStyle = color;
  c.fillText(text.slice(0, 40), W / 2, y, 760);
  c.restore();
}

function frontFullbleed(c: CanvasRenderingContext2D, spec: CoverSpec, art: HTMLImageElement, foil: PopupCoverFoil): void {
  drawImageCover(c, art, 0, 0, W, H);
  // 顶部与底部压暗，保证烫金书名与副标题可读
  const top = c.createLinearGradient(0, 0, 0, 440);
  top.addColorStop(0, 'rgba(12, 9, 6, 0.72)');
  top.addColorStop(0.6, 'rgba(12, 9, 6, 0.3)');
  top.addColorStop(1, 'rgba(12, 9, 6, 0)');
  c.fillStyle = top;
  c.fillRect(0, 0, W, 440);
  const bottom = c.createLinearGradient(0, H - 260, 0, H);
  bottom.addColorStop(0, 'rgba(12, 9, 6, 0)');
  bottom.addColorStop(1, 'rgba(12, 9, 6, 0.62)');
  c.fillStyle = bottom;
  c.fillRect(0, H - 260, W, 260);
  const vig = c.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 820);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
  c.fillStyle = vig;
  c.fillRect(0, 0, W, H);

  strokeFoilRect(c, foil, 40, 3, 0.9);
  strokeFoilRect(c, foil, 52, 1.5, 0.7);
  drawCorners(c, foil, 40);
  drawFoilText(c, 'ILLUSTRATED  POP-UP  BOOK', W / 2, 112, 22, foil, 600);
  const titleBottom = drawTitleBlock(c, spec.title, 200, 780, foil);
  drawDivider(c, titleBottom + 34, foil);
  drawSubtitle(c, spec.subtitle || '', H - 108, '#fbefd6', true);
}

function frontFramed(c: CanvasRenderingContext2D, spec: CoverSpec, art: HTMLImageElement, foil: PopupCoverFoil): void {
  drawCloth(c, spec.theme.cover || '#1b2d27');
  strokeFoilRect(c, foil, 40, 3);
  strokeFoilRect(c, foil, 56, 1.5, 0.75);
  drawCorners(c, foil, 40);
  const titleBottom = drawTitleBlock(c, spec.title, 168, 720, foil, 96);
  drawDivider(c, titleBottom + 30, foil, 100);

  // 拱形画窗
  const x = 172;
  const w = W - x * 2;
  const y = Math.max(300, titleBottom + 70);
  const h = 960 - y;
  const r = w / 2;
  const path = new Path2D();
  path.moveTo(x, y + r);
  path.arc(x + r, y + r, r, Math.PI, 0);
  path.lineTo(x + w, y + h);
  path.lineTo(x, y + h);
  path.closePath();
  c.save();
  c.clip(path);
  drawImageCover(c, art, x, y, w, h);
  const inner = c.createLinearGradient(0, y, 0, y + h);
  inner.addColorStop(0, 'rgba(0, 0, 0, 0.18)');
  inner.addColorStop(0.3, 'rgba(0, 0, 0, 0)');
  inner.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
  c.fillStyle = inner;
  c.fillRect(x, y, w, h);
  c.restore();
  c.save();
  c.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  c.lineWidth = 10;
  c.stroke(path);
  c.strokeStyle = foilFill(c, foil, y, y + h);
  c.lineWidth = 5;
  c.stroke(path);
  c.restore();

  drawSubtitle(c, spec.subtitle || '', 1028, shadeHex(FOIL_STOPS[foil][3], 1));
}

function frontClassic(c: CanvasRenderingContext2D, spec: CoverSpec, foil: PopupCoverFoil): void {
  const paper = spec.theme.paper || '#eadbc0';
  const ink = spec.theme.ink || '#241c14';
  drawCloth(c, spec.theme.cover || '#1b2d27');
  strokeFoilRect(c, foil, 40, 3);
  strokeFoilRect(c, foil, 56, 1.5, 0.75);
  drawCorners(c, foil, 40);

  // 中央竖排题签
  const chars = Array.from((spec.title || '立体书').trim()).slice(0, 7);
  const step = chars.length <= 4 ? 108 : chars.length <= 5 ? 90 : 76;
  const size = chars.length <= 4 ? 82 : chars.length <= 5 ? 68 : 58;
  const labelH = Math.max(420, chars.length * step + 90);
  const lx = W / 2 - 122;
  const ly = 150;
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.35)';
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  c.fillStyle = paper;
  c.fillRect(lx, ly, 244, labelH);
  c.restore();
  c.strokeStyle = foilFill(c, foil, ly, ly + labelH);
  c.lineWidth = 4;
  c.strokeRect(lx + 12, ly + 12, 220, labelH - 24);
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `700 ${size}px ${SERIF}`;
  const startY = ly + labelH / 2 - ((chars.length - 1) * step) / 2;
  chars.forEach((ch, idx) => c.fillText(ch, W / 2, startY + idx * step));

  // 朱砂印
  const sy = ly + labelH + 44;
  c.fillStyle = '#9e3628';
  c.fillRect(W / 2 - 38, sy, 76, 76);
  c.strokeStyle = paper;
  c.lineWidth = 3;
  c.strokeRect(W / 2 - 31, sy + 7, 62, 62);
  c.fillStyle = paper;
  c.font = `700 28px ${SERIF}`;
  c.fillText('立体', W / 2, sy + 39);

  drawDivider(c, 960, foil, 150);
  drawFoilText(c, (spec.subtitle || 'INTERACTIVE POP-UP BOOK').slice(0, 40), W / 2, 1020, 32, foil, 500, true, 760);
}

function backCover(c: CanvasRenderingContext2D, spec: CoverSpec, foil: PopupCoverFoil, locale: PopupBookLocale): void {
  drawCloth(c, spec.theme.cover || '#1b2d27');
  strokeFoilRect(c, foil, 56, 1.5, 0.6);
  // 中央圆形徽记
  const cx = W / 2;
  const cy = H / 2 - 30;
  c.save();
  c.strokeStyle = foilFill(c, foil, cy - 110, cy + 110);
  c.lineWidth = 3;
  c.beginPath();
  c.arc(cx, cy, 104, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(cx, cy, 90, 0, Math.PI * 2);
  c.stroke();
  c.restore();
  const badge = (
    spec.cover?.monogram ||
    Array.from((spec.title || (locale === 'en' ? 'B' : '书')).trim())[0] ||
    'U'
  ).slice(0, 2);
  const colophon =
    spec.cover?.colophon ||
    (locale === 'en'
      ? 'AI POP-UP STUDIO · INTERACTIVE EDITION'
      : 'AI 立体书工坊 · INTERACTIVE POP-UP EDITION');
  drawFoilText(c, badge, cx, cy + 4, badge.length > 1 ? 74 : 96, foil);
  drawDivider(c, cy + 160, foil, 90);
  drawFoilText(c, (spec.title || '').slice(0, 26), cx, cy + 215, 30, foil, 600, false, 640);
  drawFoilText(c, colophon, cx, H - 110, 18, foil, 500, false, 760);
}

export function createCoverTexture(
  spec: CoverSpec,
  isBack: boolean,
  art: HTMLImageElement | null = null,
  locale: PopupBookLocale = 'zh',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const foil: PopupCoverFoil = spec.cover?.foil ?? 'gold';
  const hasArt = !!art && art.naturalWidth > 0;

  if (isBack) {
    backCover(c, spec, foil, locale);
  } else {
    const layout = resolveCoverLayout(spec, hasArt);
    if (layout === 'fullbleed' && art) frontFullbleed(c, spec, art, foil);
    else if (layout === 'framed' && art) frontFramed(c, spec, art, foil);
    else frontClassic(c, spec, foil);
  }
  drawHinge(c, isBack, foil);
  return canvasTexture(canvas);
}
