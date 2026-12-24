import { readAuthSession } from '@/shared/lib/config/auth';
import { API_BASE, enterpriseHeaders } from '@/shared/lib/config/enterpriseContext';
import { ensureGuestSession } from '@/shared/lib/config/guestSession';
import type {
  PopupBookRecord,
  PopupBookSpec,
  PopupBookSummary,
  PopupGenerationJobKind,
  PopupPhotoMode,
  PopupPlanBook,
  PopupPlanThinking,
  PopupStylePreset,
} from '../model/types';

const POPUP_API_PREFIX = `${API_BASE}/api/popup-books`;

const QUOTA_ERROR_MESSAGES: Record<string, string> = {
  guest_popup_quota_exhausted: '访客免费体验次数已用完，登录后即可继续创作并永久保存作品',
  guest_popup_plan_rate_limited: '构思大纲太频繁啦，请稍后再试或登录后继续',
  guest_chapter_limit_exceeded: '访客体验版支持 1 章立体书，登录后即可创作多章节长篇绘本',
  user_popup_daily_limit_exceeded: '今日立体书生成次数已达上限，明天会自动重置',
  user_daily_call_quota_exceeded: '今日 AI 调用次数已达上限，明天会自动重置',
  guest_quota_exhausted: '访客今日免费 AI 体验次数已用完，请登录后继续',
};

export class PopupAuthRequiredError extends Error {
  constructor(message = '请先登录后再进行此操作') {
    super(message);
    this.name = 'PopupAuthRequiredError';
  }
}

export class PopupQuotaExceededError extends Error {
  readonly reason?: string;
  readonly status: number;

  constructor(message: string, status: number, reason?: string) {
    super(message);
    this.name = 'PopupQuotaExceededError';
    this.status = status;
    this.reason = reason;
  }
}

interface ParsedErrorInfo {
  message: string;
  reason?: string;
  structured: boolean;
}

async function extractErrorInfo(response: Response): Promise<ParsedErrorInfo> {
  const fallback = `请求失败（HTTP ${response.status}）`;
  const text = await response.text().catch(() => '');
  if (!text.trim()) return { message: fallback, structured: false };
  try {
    const body = JSON.parse(text) as { detail?: unknown; message?: unknown; reason?: unknown };
    if (body.detail && typeof body.detail === 'object') {
      const detailObj = body.detail as { reason?: unknown; message?: unknown; detail?: unknown };
      const reason =
        typeof detailObj.reason === 'string' && detailObj.reason.trim()
          ? detailObj.reason.trim()
          : undefined;
      const rawMsg =
        typeof detailObj.message === 'string' && detailObj.message.trim()
          ? detailObj.message.trim()
          : typeof detailObj.detail === 'string' && detailObj.detail.trim()
            ? detailObj.detail.trim()
            : undefined;
      return {
        message: (reason && QUOTA_ERROR_MESSAGES[reason]) || rawMsg || fallback,
        reason,
        structured: Boolean(reason),
      };
    }
    if (typeof body.detail === 'string' && body.detail.trim()) {
      const detailStr = body.detail.trim();
      if (detailStr in QUOTA_ERROR_MESSAGES) {
        return { message: QUOTA_ERROR_MESSAGES[detailStr], reason: detailStr, structured: true };
      }
      return { message: detailStr, structured: false };
    }
    if (typeof body.reason === 'string' && body.reason.trim()) {
      const reason = body.reason.trim();
      const rawMsg = typeof body.message === 'string' && body.message.trim() ? body.message.trim() : undefined;
      return {
        message: QUOTA_ERROR_MESSAGES[reason] || rawMsg || fallback,
        reason,
        structured: true,
      };
    }
    if (typeof body.message === 'string' && body.message.trim()) {
      const messageStr = body.message.trim();
      if (messageStr in QUOTA_ERROR_MESSAGES) {
        return { message: QUOTA_ERROR_MESSAGES[messageStr], reason: messageStr, structured: true };
      }
      return { message: messageStr, structured: false };
    }
  } catch {
    if (!text.trim().startsWith('<') && text.length <= 240) {
      return { message: text.trim(), structured: false };
    }
  }
  return { message: fallback, structured: false };
}

async function extractError(response: Response): Promise<string> {
  return (await extractErrorInfo(response)).message;
}

async function throwResponseError(response: Response): Promise<never> {
  if (response.status === 401) throw new PopupAuthRequiredError();
  const info = await extractErrorInfo(response);
  if (response.status === 429 || response.status === 402 || info.structured) {
    throw new PopupQuotaExceededError(info.message, response.status, info.reason);
  }
  throw new Error(info.message);
}

async function ensurePopupHeaders(json = true, isUpload = false): Promise<Record<string, string>> {
  if (!readAuthSession()) {
    try {
      await ensureGuestSession();
    } catch (err) {
      const detail = err instanceof Error && err.message.trim() ? `（${err.message.trim()}）` : '';
      throw new Error(`初始化访客体验会话失败，请稍后重试或直接登录${detail}`);
    }
  }
  const base = { ...(enterpriseHeaders(isUpload ? false : json) as Record<string, string>) };
  if (isUpload) {
    delete base['Content-Type'];
  }
  return base;
}

export interface PopupUserQuotaSummary {
  total: number;
  used: number;
  remaining: number | null;
  unlimited: boolean;
  exhausted: boolean;
  exhausted_reason: string;
  account_tier: string;
  daily_ai_calls_limit?: number;
  daily_ai_calls_used?: number;
  monthly_cost_limit?: number;
  monthly_cost_used?: number;
}

export async function fetchMyPopupQuota(): Promise<PopupUserQuotaSummary> {
  const res = await fetch(`${API_BASE}/api/auth/me/quota`, {
    headers: await ensurePopupHeaders(false),
    credentials: 'include',
  });
  if (!res.ok) await throwResponseError(res);
  const data = (await res.json()) as { popup_book: PopupUserQuotaSummary };
  return data.popup_book;
}

export async function claimGuestPopupBooks(guestToken: string): Promise<{ claimed: number }> {
  const res = await fetch(`${POPUP_API_PREFIX}/claim-guest`, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ guest_token: guestToken }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new PopupAuthRequiredError();
    const info = await extractErrorInfo(res);
    if (res.status === 429 || res.status === 402 || info.structured) {
      throw new PopupQuotaExceededError(info.message, res.status, info.reason);
    }
    throw Object.assign(new Error(info.message), { status: res.status });
  }
  return (await res.json()) as { claimed: number };
}

export async function listPopupBooks(): Promise<PopupBookSummary[]> {
  const res = await fetch(POPUP_API_PREFIX, {
    headers: await ensurePopupHeaders(false),
    credentials: 'include',
  });
  if (!res.ok) await throwResponseError(res);
  const data = (await res.json()) as { items: PopupBookSummary[] };
  return data.items || [];
}

export async function createPopupBook(payload: {
  title: string;
  spec_json?: PopupBookSpec;
}): Promise<PopupBookRecord> {
  const res = await fetch(POPUP_API_PREFIX, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwResponseError(res);
  return (await res.json()) as PopupBookRecord;
}

export async function fetchPopupBook(bookId: string): Promise<PopupBookRecord> {
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}`, {
    headers: await ensurePopupHeaders(false),
    credentials: 'include',
  });
  if (!res.ok) await throwResponseError(res);
  return (await res.json()) as PopupBookRecord;
}

export async function updatePopupBook(
  bookId: string,
  payload: { title?: string; spec_json?: PopupBookSpec; cover_url?: string },
): Promise<PopupBookRecord> {
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}`, {
    method: 'PUT',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwResponseError(res);
  return (await res.json()) as PopupBookRecord;
}

export async function deletePopupBook(bookId: string): Promise<void> {
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}`, {
    method: 'DELETE',
    headers: await ensurePopupHeaders(false),
    credentials: 'include',
  });
  if (!res.ok) await throwResponseError(res);
}

export async function uploadPopupAsset(
  bookId: string,
  file: File,
): Promise<{ key: string; url: string; content_type: string; size: number }> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}/assets`, {
    method: 'POST',
    headers: await ensurePopupHeaders(false, true),
    credentials: 'include',
    body: form,
  });
  if (!res.ok) await throwResponseError(res);
  return (await res.json()) as { key: string; url: string; content_type: string; size: number };
}

export async function generatePopupCoverImage(bookId: string, prompt: string): Promise<{ url: string }> {
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}/cover/image`, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) await throwResponseError(res);
  return (await res.json()) as { url: string };
}

export async function generatePopupLayerImage(
  bookId: string,
  prompt: string,
): Promise<{
  imageUrl: string;
  sourceAssetUrl?: string;
  needsCutout: boolean;
  cutoutPoint?: [number, number];
}> {
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}/layers/image`, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) await throwResponseError(res);
  return (await res.json()) as {
    imageUrl: string;
    sourceAssetUrl?: string;
    needsCutout: boolean;
    cutoutPoint?: [number, number];
  };
}

export async function togglePopupBookShare(
  bookId: string,
  enabled: boolean,
): Promise<PopupBookRecord> {
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}/share`, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ enabled }),
  });
  if (!res.ok) await throwResponseError(res);
  return (await res.json()) as PopupBookRecord;
}

export async function fetchPublicPopupBook(slug: string): Promise<{
  id: string;
  title: string;
  spec_json: PopupBookSpec;
  cover_url: string | null;
  share_slug: string | null;
  updated_at: string;
}> {
  const res = await fetch(`${POPUP_API_PREFIX}/public/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(await extractError(res));
  return (await res.json()) as {
    id: string;
    title: string;
    spec_json: PopupBookSpec;
    cover_url: string | null;
    share_slug: string | null;
    updated_at: string;
  };
}

export async function fileToPreviewDataUrl(file: File, maxSide = 1024): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`无法读取图片：${file.name}`));
      el.src = objectUrl;
    });
    const natW = img.naturalWidth || img.width || 1;
    const natH = img.naturalHeight || img.height || 1;
    const scale = Math.min(1, maxSide / Math.max(natW, natH));
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器不支持画布压缩图片');
    ctx.fillStyle = '#f0ece0';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function planPopupBook(payload: {
  topic: string;
  chapter_count: number;
  photo_mode: PopupPhotoMode;
  style_preset: PopupStylePreset;
  uploaded_urls?: string[];
  image_data_urls?: string[];
}): Promise<PopupPlanBook> {
  const res = await fetch(`${POPUP_API_PREFIX}/plan`, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwResponseError(res);
  const data = (await res.json()) as { plan: PopupPlanBook };
  return data.plan;
}

async function consumeSseStream<T>(
  res: Response,
  onEvent: (event: T) => void,
): Promise<void> {
  if (!res.body) throw new Error('浏览器不支持流式响应');
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const dispatchBlock = (block: string) => {
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const rawLine of block.split('\n')) {
      const line = rawLine.replace(/\r$/, '');
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (!dataLines.length) return;
    try {
      const parsed = JSON.parse(dataLines.join('\n')) as unknown;
      onEvent({ event: eventName, data: parsed } as T);
    } catch {
      // ignore malformed chunk
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let sepIdx = buffer.indexOf('\n\n');
    while (sepIdx >= 0) {
      const block = buffer.slice(0, sepIdx);
      buffer = buffer.slice(sepIdx + 2);
      if (block.trim()) dispatchBlock(block);
      sepIdx = buffer.indexOf('\n\n');
    }
  }
  if (buffer.trim()) dispatchBlock(buffer);
}

export type PopupPlanStreamEvent =
  | {
      event: 'stage';
      data: {
        step: 'prepare' | 'thinking' | 'structuring' | 'validating';
        label: string;
        progress: number;
        detail?: string;
      };
    }
  | { event: 'thought'; data: { delta: string } }
  | {
      event: 'preview';
      data: {
        kind: 'title' | 'style' | 'chapter' | 'photo_note';
        text: string;
        index?: number;
      };
    }
  | { event: 'done'; data: { plan: PopupPlanBook } }
  | { event: 'error'; data: { stage?: string; message?: string } };

export async function streamPlanPopupBook(
  payload: {
    topic: string;
    chapter_count: number;
    photo_mode: PopupPhotoMode;
    style_preset: PopupStylePreset;
    uploaded_urls?: string[];
    image_data_urls?: string[];
  },
  onEvent: (event: PopupPlanStreamEvent) => void,
  signal?: AbortSignal,
): Promise<PopupPlanBook> {
  const res = await fetch(`${POPUP_API_PREFIX}/plan/stream`, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) await throwResponseError(res);

  let finalPlan: PopupPlanBook | null = null;
  let streamError: string | null = null;
  await consumeSseStream<PopupPlanStreamEvent>(res, (evt) => {
    onEvent(evt);
    if (evt.event === 'done' && evt.data.plan) {
      finalPlan = evt.data.plan;
    } else if (evt.event === 'error') {
      streamError = evt.data.message || 'AI 构思大纲失败';
    }
  });
  if (streamError) throw new Error(streamError);
  if (!finalPlan) throw new Error('构思连接意外中断，请重试');
  return finalPlan;
}

export interface PopupJobDescriptor {
  id: string;
  label: string;
  chapterIndex: number;
  kind: PopupGenerationJobKind;
}

export interface PopupStreamAsset {
  name: string;
  url: string;
  kind: string;
}

export type PopupGenerateStreamEvent =
  | {
      event: 'outline';
      data: {
        spec: PopupBookSpec;
        totalGenerate: number;
        jobs?: PopupJobDescriptor[];
        thinking?: PopupPlanThinking;
        style?: string;
      };
    }
  | {
      event: 'job_start';
      data: {
        jobId: string;
        label: string;
        chapterIndex: number;
        kind: PopupGenerationJobKind;
      };
    }
  | {
      event: 'layer';
      data: {
        jobId?: string;
        chapterIndex?: number;
        layerIndex?: number;
        kind?: PopupGenerationJobKind;
        layerId: string;
        ok: boolean;
        error?: string;
        durationMs?: number;
        assets?: PopupStreamAsset[];
        layer?: { name?: string };
        spec?: PopupBookSpec;
      };
    }
  | { event: 'error'; data: { stage?: string; message?: string } }
  | { event: 'done'; data: { book: PopupBookRecord; failedLayers: number } };

export async function streamGeneratePopupBook(
  bookId: string,
  payload: {
    topic: string;
    chapter_count: number;
    uploaded_urls: string[];
    photo_mode?: PopupPhotoMode;
    style_preset?: PopupStylePreset;
    bgm?: string;
    plan?: PopupPlanBook;
  },
  onEvent: (event: PopupGenerateStreamEvent) => void,
): Promise<void> {
  const res = await fetch(`${POPUP_API_PREFIX}/${encodeURIComponent(bookId)}/generate/stream`, {
    method: 'POST',
    headers: await ensurePopupHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwResponseError(res);
  await consumeSseStream<PopupGenerateStreamEvent>(res, onEvent);
}
