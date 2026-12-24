import type { PopupBookSpec } from '../model/types';

const DEFAULT_MEDIAPIPE_BASE =
  ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_PUBLIC_FILE_BASE) ||
  'https://file-smartdiagram.unilumin-gtm.com';

const MEDIAPIPE_BASE_URL = `${DEFAULT_MEDIAPIPE_BASE.replace(/\/+$/, '')}/mediapipe`;
const SEGMENTER_MODEL_URL =
  ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_POPUP_SEGMENTER_MODEL_URL) ||
  '/popup-book/models/magic_touch.tflite';

interface InteractiveSegmenterInstance {
  segment: (
    image: HTMLImageElement | HTMLCanvasElement,
    roi: { keypoint: { x: number; y: number } },
  ) => {
    categoryMask?: {
      width: number;
      height: number;
      getAsUint8Array: () => Uint8Array;
    };
    confidenceMasks?: Array<{
      width: number;
      height: number;
      getAsFloat32Array: () => Float32Array;
    }>;
  };
  close?: () => void;
}

let segmenterPromise: Promise<InteractiveSegmenterInstance> | null = null;
let segmenterInstance: InteractiveSegmenterInstance | null = null;

async function getSegmenter(): Promise<InteractiveSegmenterInstance> {
  if (segmenterInstance) return segmenterInstance;
  if (segmenterPromise) return segmenterPromise;

  segmenterPromise = (async () => {
    const nativeImport = new Function('url', 'return import(url)') as (url: string) => Promise<Record<string, unknown>>;
    const vision = await nativeImport(`${MEDIAPIPE_BASE_URL}/vision_bundle.mjs`);
    const FilesetResolver = vision.FilesetResolver as {
      forVisionTasks: (wasmPath: string) => Promise<unknown>;
    };
    const InteractiveSegmenter = vision.InteractiveSegmenter as {
      createFromOptions: (fileset: unknown, opts: Record<string, unknown>) => Promise<InteractiveSegmenterInstance>;
    };
    const fileset = await FilesetResolver.forVisionTasks(`${MEDIAPIPE_BASE_URL}/wasm`);
    const instance = await InteractiveSegmenter.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: SEGMENTER_MODEL_URL,
        delegate: 'CPU',
      },
      outputCategoryMask: true,
      outputConfidenceMasks: true,
    });
    segmenterInstance = instance;
    return instance;
  })();

  try {
    return await segmenterPromise;
  } catch (err) {
    segmenterPromise = null;
    throw err;
  }
}

function loadCorsImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(url) && !url.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('无法加载待抠图源图片'));
    img.src = url;
  });
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export interface CutoutResult {
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
  fgRatio: number;
}

/**
 * 使用本地部署的 MediaPipe magic_touch.tflite 对图片执行交互式主体抠图，
 * 合成透明 alpha 并按前景包围盒裁剪（留 8px 边距）。
 */
export async function segmentImageAtPoint(
  imageUrl: string,
  point: [number, number],
): Promise<CutoutResult> {
  const [segmenter, img] = await Promise.all([getSegmenter(), loadCorsImage(imageUrl)]);

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  // 限制工作分辨率在 1024px 以内提升速度与稳定性
  const scale = Math.min(1, 1024 / Math.max(naturalW, naturalH));
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wCtx = work.getContext('2d');
  if (!wCtx) throw new Error('浏览器不支持 Canvas 2D');
  wCtx.drawImage(img, 0, 0, w, h);

  const kpX = clamp(point[0], 0.01, 0.99);
  const kpY = clamp(point[1], 0.01, 0.99);
  const result = segmenter.segment(work, { keypoint: { x: kpX, y: kpY } });

  const imgData = wCtx.getImageData(0, 0, w, h);
  const pixels = imgData.data;

  // MediaPipe InteractiveSegmenter: confidenceMasks[0] 或 categoryMask（0=背景, >0=前景）
  const confMask = result.confidenceMasks?.[0];
  const catMask = result.categoryMask;
  const useConf = !!confMask && confMask.width === w && confMask.height === h;
  const confData = useConf ? confMask.getAsFloat32Array() : null;
  const catData = !confData && catMask ? catMask.getAsUint8Array() : null;

  if (!confData && !catData) {
    throw new Error('抠图模型未返回有效遮罩');
  }

  // 如果 confidenceMasks 有值且点击点像素概率 < 0.5，说明 mask 索引可能与背景相反（兼容不同模型输出）
  let invertConf = false;
  if (confData) {
    const cx = Math.min(w - 1, Math.max(0, Math.round(kpX * (w - 1))));
    const cy = Math.min(h - 1, Math.max(0, Math.round(kpY * (h - 1))));
    if (confData[cy * w + cx] < 0.45) {
      invertConf = true;
    }
  }

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let fgPixels = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      let alpha = 0;
      if (confData) {
        const raw = invertConf ? 1 - confData[idx] : confData[idx];
        // 柔和羽化边缘，避免锯齿
        alpha = raw <= 0.32 ? 0 : raw >= 0.68 ? 255 : Math.round(((raw - 0.32) / 0.36) * 255);
      } else if (catData) {
        const mw = catMask!.width;
        const mh = catMask!.height;
        const mx = Math.min(mw - 1, Math.floor((x / w) * mw));
        const my = Math.min(mh - 1, Math.floor((y / h) * mh));
        alpha = catData[my * mw + mx] > 0 ? 255 : 0;
      }
      pixels[idx * 4 + 3] = alpha;
      if (alpha > 20) {
        fgPixels++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  if (maxX < minX || maxY < minY || fgPixels < 32) {
    throw new Error('未能识别主体区域，请换个位置点击重试');
  }

  const pad = 8;
  const cx0 = Math.max(0, minX - pad);
  const cy0 = Math.max(0, minY - pad);
  const cw = Math.min(w - cx0, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy0, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const outCtx = out.getContext('2d')!;
  outCtx.drawImage(work, cx0, cy0, cw, ch, 0, 0, cw, ch);

  const blob = await new Promise<Blob>((resolve, reject) => {
    out.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 编码失败'))), 'image/png');
  });

  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    width: cw,
    height: ch,
    fgRatio: fgPixels / (w * h),
  };
}

export function findNeedsCutoutLayers(
  spec: PopupBookSpec,
): Array<{ chapterIndex: number; layerId: string; sourceUrl: string; point: [number, number] }> {
  const pending: Array<{ chapterIndex: number; layerId: string; sourceUrl: string; point: [number, number] }> = [];
  spec.chapters.forEach((ch, chapterIndex) => {
    ch.layers.forEach((layer) => {
      if (layer.needsCutout && (layer.sourceAssetUrl || layer.imageUrl)) {
        pending.push({
          chapterIndex,
          layerId: layer.id,
          sourceUrl: layer.sourceAssetUrl || layer.imageUrl,
          point: layer.cutoutPoint || [0.5, 0.55],
        });
      }
    });
  });
  return pending;
}
