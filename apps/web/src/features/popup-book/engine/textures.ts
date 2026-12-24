import * as THREE from 'three';
import { canvasTexture } from './kit';
import type { PopupBookSpec, PopupChapter, PopupTheme } from '../model/types';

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

export function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function paintedPage(
  chapter: PopupChapter,
  index: number,
  total: number,
  theme: PopupTheme,
  art: HTMLImageElement | null = null,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1520;
  canvas.height = 800;
  const c = canvas.getContext('2d')!;
  const w = 1900;
  const h = 1000;
  c.scale(0.8, 0.8);

  const paper = theme.paper || '#dfd0aa';
  const ink = theme.ink || '#534735';
  const accent = theme.accent || '#8d7851';

  // 旧宣纸底色
  c.fillStyle = paper;
  c.fillRect(0, 0, w, h);

  // 茶色边缘暗角
  const edgeVig = c.createRadialGradient(w / 2, h / 2, 420, w / 2, h / 2, 1120);
  edgeVig.addColorStop(0, 'rgba(92, 70, 38, 0)');
  edgeVig.addColorStop(1, 'rgba(82, 60, 30, 0.22)');
  c.fillStyle = edgeVig;
  c.fillRect(0, 0, w, h);

  c.strokeStyle = shadeHex(accent, 0.85);
  c.lineWidth = 2;
  c.strokeRect(25, 23, w - 50, h - 46);
  c.strokeRect(35, 33, w - 70, h - 66);

  // 手绘不规则版画内框
  const deckle: [number, number][] = [
    [66, 66], [455, 55], [674, 74], [938, 58], [1255, 65], [1510, 54], [1830, 72],
    [1858, 239], [1846, 474], [1860, 704], [1815, 854], [1600, 878], [1380, 866],
    [1150, 895], [865, 874], [692, 888], [454, 886], [206, 862], [52, 834], [58, 584], [46, 336],
  ];
  const innerTint = index % 2 === 1 ? shadeHex(paper, 1.03) : shadeHex(paper, 1.05);
  inkPath(c, deckle, innerTint, shadeHex(accent, 0.72), 2);

  // 柔和纸面暖光晕染（替代生硬网格线）
  c.save();
  c.clip();
  if (art && art.naturalWidth > 0) {
    // 跨页印刷插画：按 cover 铺满内框，书脊处自然切分到左右两页
    const boxX = 46;
    const boxY = 54;
    const boxW = w - 92;
    const boxH = 842;
    const scale = Math.max(boxW / art.naturalWidth, boxH / art.naturalHeight);
    const dw = art.naturalWidth * scale;
    const dh = art.naturalHeight * scale;
    c.drawImage(art, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
    // 轻微纸色罩染，让插画像印在纸上而不是贴上去的照片
    c.fillStyle = paper;
    c.globalAlpha = 0.12;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    const artVig = c.createRadialGradient(w / 2, h / 2, 360, w / 2, h / 2, 1080);
    artVig.addColorStop(0, 'rgba(60, 44, 24, 0)');
    artVig.addColorStop(1, 'rgba(60, 44, 24, 0.22)');
    c.fillStyle = artVig;
    c.fillRect(0, 0, w, h);
  } else {
    const warmGlow = c.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, 920);
    warmGlow.addColorStop(0, 'rgba(255, 250, 232, 0.34)');
    warmGlow.addColorStop(0.65, 'rgba(248, 234, 198, 0.12)');
    warmGlow.addColorStop(1, 'rgba(130, 96, 54, 0.08)');
    c.fillStyle = warmGlow;
    c.fillRect(0, 0, w, h);
  }
  c.restore();
  if (art && art.naturalWidth > 0) {
    inkPath(c, deckle, undefined, shadeHex(accent, 0.72), 2.5);
  }

  // 中缝装订压痕阴影
  const binding = c.createLinearGradient(w * 0.46, 0, w * 0.54, 0);
  const stops: [number, number][] = [
    [0, 0], [0.36, 0.06], [0.485, 0.26], [0.5, 0.45], [0.515, 0.16], [0.68, 0.05], [1, 0],
  ];
  for (const [t, alpha] of stops) {
    binding.addColorStop(t, `rgba(54, 38, 19, ${alpha})`);
  }
  c.fillStyle = binding;
  c.fillRect(w * 0.46, 24, w * 0.08, h - 50);

  // 页码落款
  c.fillStyle = ink;
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.font = 'italic 25px "Noto Serif SC", Georgia, serif';
  c.fillText(chapter.place || chapter.title || '', 76, 940, 820);
  c.textAlign = 'right';
  c.font = '20px monospace';
  const numStr = `${String(index + 1).padStart(2, '0')} / ${String(Math.max(1, total)).padStart(2, '0')}`;
  c.fillText(`${chapter.title || ''} · ${numStr}`, w - 76, 940, 760);

  // 确定性纸张纤维噪点
  let seed = 932 + index * 17;
  function rand(): number {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 16000; i++) {
    c.fillStyle = rand() > 0.5 ? 'rgba(58, 45, 24, 0.075)' : 'rgba(255, 248, 220, 0.12)';
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 2.2, 1);
  }
  return canvasTexture(canvas);
}

export function loadArtImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(url) && !url.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** 预加载每章的跨页印刷插画，索引与 chapters 对齐，失败或缺省为 null */
export function loadPageArts(spec: PopupBookSpec): Promise<(HTMLImageElement | null)[]> {
  return Promise.all(
    spec.chapters.map((ch) => (ch.pageArt ? loadArtImage(ch.pageArt) : Promise.resolve(null))),
  );
}

/** 由封面主题色派生舞台背景（深色径向渐变） */
export function stageBackground(theme: PopupTheme): string {
  const base = theme.cover || '#1d1814';
  return `radial-gradient(ellipse at 50% 46%, ${shadeHex(base, 0.62)} 0%, ${shadeHex(base, 0.36)} 58%, ${shadeHex(base, 0.2)} 100%)`;
}
