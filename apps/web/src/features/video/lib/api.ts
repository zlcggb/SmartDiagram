import { readAuthSession } from '@/shared/lib/config/auth';
import { readGuestSession } from '@/shared/lib/config/guestSession';
import type {
  AdminCookieManagementStatus,
  AdminCookieVerifyResult,
  ChatAction,
  ChatRouterMeta,
  ClaimGuestAnalysesResult,
  CommunityActivityResponse,
  CommunityComment,
  CommunityCommentReport,
  CommunityPost,
  CommunityUserProfile,
  QuizData,
  QuizScoreResult,
  SummaryResult,
  SummaryTiming,
  TranscriptSegment,
  UploadMeta,
  UserCookieStatus,
  VideoGuestQuota,
  VideoInfo,
  WikiChatMessage,
  WikiCitation,
  WikiExploreResult,
  WikiGraph,
  WikiIngestItem,
  WikiJobStatus,
  WikiPage,
  WikiUsage,
} from './types';

export const VIDEO_API_PREFIX = '/video-api';
const BASE = `${VIDEO_API_PREFIX}/api`;

function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const session = readAuthSession();
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
    return headers;
  }
  const guest = readGuestSession();
  if (guest?.access_token) {
    headers.Authorization = `Bearer ${guest.access_token}`;
  }
  return headers;
}

export function resolveVideoMediaUrl(src?: string | null): string {
  if (!src) return '';
  if (src.startsWith('/video-api/')) return src;
  if (src.startsWith('/api/')) return `${VIDEO_API_PREFIX}${src}`;
  return src;
}

type ApiError = Error & { code?: string; status?: number };

function createApiError(message: string, code: string, status?: number): ApiError {
  const err = new Error(message) as ApiError;
  err.code = code;
  if (typeof status === 'number') {
    err.status = status;
  }
  return err;
}

function normalizeHeaders(headersInit?: HeadersInit): Record<string, string> {
  if (!headersInit) return {};
  if (typeof Headers !== 'undefined' && headersInit instanceof Headers) {
    return Object.fromEntries(headersInit.entries());
  }
  if (Array.isArray(headersInit)) {
    return Object.fromEntries(headersInit);
  }
  return { ...(headersInit as Record<string, string>) };
}

async function request<T = unknown>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs, headers: customHeaders, body, signal: externalSignal, ...restOptions } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const baseHeaders: Record<string, string> = {
    'Cache-Control': 'no-cache',
  };
  if (!isFormData) {
    baseHeaders['Content-Type'] = 'application/json';
  }
  const mergedHeaders = getAuthHeaders({
    ...baseHeaders,
    ...normalizeHeaders(customHeaders),
  });
  if (isFormData) {
    delete mergedHeaders['Content-Type'];
    delete mergedHeaders['content-type'];
  }

  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  if (timeoutMs && timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      credentials: 'include',
      cache: 'no-store',
      ...restOptions,
      body,
      headers: mergedHeaders,
      signal: controller.signal,
    });
  } catch (rawErr: unknown) {
    const errName =
      typeof rawErr === 'object' && rawErr !== null && 'name' in rawErr
        ? String((rawErr as { name?: unknown }).name || '')
        : '';
    if (timedOut || errName === 'AbortError') {
      const secText = timeoutMs ? `（已等待约 ${Math.round(timeoutMs / 1000)} 秒）` : '';
      throw createApiError(
        `请求超时${secText}。小红书请确认粘贴的是 App「分享」复制的完整 https 链接；B 站/YouTube 请稍后重试或检查网络代理。`,
        'timeout',
        408,
      );
    }
    const rawMsg =
      rawErr instanceof Error
        ? rawErr.message
        : typeof rawErr === 'object' && rawErr !== null && 'message' in rawErr
          ? String((rawErr as { message?: unknown }).message || '')
          : '';
    const isNetworkError =
      rawErr instanceof TypeError ||
      /Failed to fetch|NetworkError|Load failed|fetch/i.test(rawMsg);
    throw createApiError(
      isNetworkError
        ? '无法连接视频助手后端服务，请检查网络或确认后端服务已启动后重试。'
        : rawMsg || '网络请求失败，请稍后重试',
      isNetworkError ? 'backend_unreachable' : 'network_error',
      0,
    );
  } finally {
    if (timer !== null) clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  let data: unknown = null;
  if (isJson) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    data = await res.text().catch(() => '');
  }

  if (!res.ok) {
    const dataObj =
      isJson && data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    const detail = dataObj ? dataObj.detail : null;
    const detailObj =
      detail && typeof detail === 'object' ? (detail as Record<string, unknown>) : null;
    const rawDetailMsg =
      (detailObj && typeof detailObj.message === 'string' && detailObj.message) ||
      (typeof detail === 'string' && detail.trim()) ||
      (dataObj && typeof dataObj.message === 'string' && dataObj.message.trim()) ||
      '';
    const rawDetailStr =
      detailObj ? JSON.stringify(detailObj) : String(detail || data || '');
    const detailCode = detailObj && typeof detailObj.code === 'string' ? detailObj.code : '';

    if (detailCode === 'db_unavailable' || detailCode === 'auth_unconfigured') {
      throw createApiError(
        rawDetailMsg || '服务暂不可用，请稍后重试。',
        detailCode,
        res.status,
      );
    }

    if (res.status === 401) {
      throw createApiError(
        rawDetailMsg || '请先登录后再进行操作',
        'unauthorized',
        401,
      );
    }

    if (res.status === 503 || res.status === 500) {
      const isDbNotReady =
        detailCode === 'db_unavailable' ||
        /database|postgres|db_ready|数据库/i.test(rawDetailStr);
      if (isDbNotReady) {
        throw createApiError(
          rawDetailMsg || '服务暂不可用：数据库未就绪，请稍后重试。',
          'db_unavailable',
          res.status,
        );
      }
      throw createApiError(
        rawDetailMsg && !/^Internal Server Error$/i.test(rawDetailMsg)
          ? rawDetailMsg
          : res.status === 503
            ? '视频助手服务暂未就绪，请稍后重试。'
            : '视频助手服务内部异常 (500)，请稍后重试。',
        detailCode || (res.status === 503 ? 'service_unavailable' : 'server_error'),
        res.status,
      );
    }

    throw createApiError(
      rawDetailMsg || `请求失败 (${res.status})`,
      detailCode || 'generic',
      res.status,
    );
  }
  return data as T;
}

export function parseVideo(url: string, opts: { useCookies?: boolean; browser?: string | null } = {}): Promise<VideoInfo> {
  return request<VideoInfo>('/info', {
    method: 'POST',
    timeoutMs: 90000,
    body: JSON.stringify({
      url,
      browser: opts.useCookies ? opts.browser || 'firefox' : opts.browser || null,
    }),
  });
}

export function prepareMedia(opts: {
  url?: string;
  fileId?: string;
  formatId?: string;
  browser?: string | null;
} = {}): Promise<{
  mode: string;
  src?: string;
  embed_url?: string;
  provider?: string;
  video_id?: string;
  bvid?: string;
  cid?: string | number;
  mime?: string;
  stream_type?: string;
  orientation?: string;
  dash_separate_audio?: boolean;
  warning?: string;
}> {
  const body: Record<string, unknown> = {};
  if (opts.fileId) body.file_id = opts.fileId;
  else if (opts.url) body.url = opts.url;
  if (opts.formatId) body.format_id = opts.formatId;
  if (opts.browser) body.browser = opts.browser;
  return request('/media/prepare', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function uploadMedia(file: File, onProgress?: (pct: number) => void): Promise<UploadMeta> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/upload`);
    xhr.withCredentials = true;
    const authHeaders = getAuthHeaders();
    if (authHeaders.Authorization) {
      xhr.setRequestHeader('Authorization', authHeaders.Authorization);
    }
    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      };
    }
    xhr.onload = () => {
      let data: unknown = null;
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve(data as UploadMeta);
        return;
      }
      const dataObj = isPlainRecord(data) ? data : null;
      const detail = dataObj ? dataObj.detail : null;
      const detailObj = isPlainRecord(detail) ? detail : null;
      const msg =
        (detailObj && typeof detailObj.message === 'string' && detailObj.message) ||
        (typeof detail === 'string' ? detail : null) ||
        `上传失败 (${xhr.status})`;
      const err = new Error(msg) as Error & { code?: string; status?: number };
      err.code = (detailObj && typeof detailObj.code === 'string' && detailObj.code) || 'upload_failed';
      err.status = xhr.status;
      reject(err);
    };
    xhr.onerror = () => {
      const err = new Error('网络中断，上传失败') as Error & { code?: string };
      err.code = 'network_error';
      reject(err);
    };
    const fd = new FormData();
    fd.append('file', file);
    xhr.send(fd);
  });
}

export function startDownload(payload: {
  url: string;
  format_id?: string;
  title?: string;
  browser?: string | null;
}): Promise<{ task_id: string }> {
  return request('/download', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getProgress(taskId: string): Promise<{
  status: string;
  percent?: number;
  speed?: string;
  eta?: string;
  ready?: boolean;
  error?: string;
}> {
  return request(`/progress/${taskId}`);
}

export function cancelDownload(taskId: string) {
  return request(`/cancel/${taskId}`, { method: 'POST' });
}

export function pauseDownload(taskId: string) {
  return request(`/pause/${taskId}`, { method: 'POST' });
}

export function resumeDownload(taskId: string) {
  return request(`/resume/${taskId}`, { method: 'POST' });
}

export function fileDownloadUrl(taskId: string): string {
  return `${BASE}/file/${taskId}`;
}

export function startSummarize(payload: {
  url?: string;
  file_id?: string;
  target_lang?: string;
  prompt?: string;
  browser?: string | null;
  report_style?: string;
  regenerate_mode?: 'report_only' | 'full_reparse';
  source_task_id?: string;
}): Promise<{
  task_id: string;
  cached?: boolean;
  reused_transcript?: boolean;
  in_flight_reused?: boolean;
}> {
  const body: Record<string, unknown> = {
    target_lang: payload.target_lang || 'zh',
  };
  if (payload.prompt && payload.prompt.trim()) {
    body.prompt = payload.prompt.trim();
  }
  if (payload.report_style) {
    body.report_style = payload.report_style;
  }
  if (payload.regenerate_mode) {
    body.regenerate_mode = payload.regenerate_mode;
  }
  if (payload.source_task_id) {
    body.source_task_id = payload.source_task_id;
  }
  if (payload.file_id) {
    body.file_id = payload.file_id;
  } else if (payload.url) {
    body.url = payload.url;
    body.browser = payload.browser || null;
  }
  return request('/summarize', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getSummary(
  taskId: string,
  shareToken?: string | null,
): Promise<{
  task_id?: string;
  status: string;
  stage?: string;
  stage_message?: string;
  percent?: number;
  result?: SummaryResult | null;
  partial_transcript?: TranscriptSegment[];
  timing?: SummaryTiming | null;
  error?: string;
  error_code?: string;
  source_type?: 'upload' | 'url';
  video_id?: string;
  video_title?: string;
  webpage_url?: string;
  duration?: number;
  cover_url?: string;
  share_token?: string;
  readonly_share?: boolean;
}> {
  const qs = shareToken ? `?share=${encodeURIComponent(shareToken)}` : '';
  return request(`/summary/${taskId}${qs}`);
}

export function saveVideoCover(payload: {
  coverUrl: string;
  videoId?: string;
  analysisId?: string;
  postId?: string;
}): Promise<{ ok: boolean; video_id?: string; cover_url?: string }> {
  return request('/videos/cover', {
    method: 'POST',
    body: JSON.stringify({
      cover_url: payload.coverUrl,
      video_id: payload.videoId || undefined,
      analysis_id: payload.analysisId || undefined,
      post_id: payload.postId || undefined,
    }),
  });
}

export function cancelSummarize(taskId: string) {
  return request(`/summary/${taskId}/cancel`, { method: 'POST' });
}

export function startTranslate(summaryTaskId: string, targetLang = 'zh'): Promise<{ task_id: string }> {
  return request('/translate', {
    method: 'POST',
    body: JSON.stringify({ summary_task_id: summaryTaskId, target_lang: targetLang }),
  });
}

export function getTranslation(taskId: string): Promise<{
  status: string;
  percent?: number;
  result?: TranscriptSegment[] | null;
  error?: string;
}> {
  return request(`/translate/${taskId}`);
}

interface AskQuestionDonePayload {
  answer?: string;
  action?: ChatAction | null;
  router?: ChatRouterMeta | null;
  created_at?: string;
  [key: string]: unknown;
}

export function askQuestion(
  summaryTaskId: string,
  question: string,
  history: Array<{ role: string; content: string }> = [],
): Promise<AskQuestionDonePayload> {
  return request<AskQuestionDonePayload>('/ask', {
    method: 'POST',
    body: JSON.stringify({
      summary_task_id: summaryTaskId,
      question,
      history,
    }),
  });
}

export async function askQuestionStream(
  summaryTaskId: string,
  question: string,
  history: Array<{ role: string; content: string }> = [],
  callbacks: {
    onRouter?: (routerMeta: ChatRouterMeta | null, createdAt?: string) => void;
    onDelta?: (delta: string) => void;
    onDone?: (doneItem: AskQuestionDonePayload) => void;
  } = {},
) {
  const { onRouter, onDelta, onDone } = callbacks;
  const res = await fetch(`${BASE}/ask/stream`, {
    method: 'POST',
    credentials: 'include',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      summary_task_id: summaryTaskId,
      question,
      history,
    }),
  });

  if (!res.ok) {
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    const data: unknown = isJson ? await res.json().catch(() => ({})) : {};
    const { message, code } = extractApiErrorMessage(data, res.status);
    throw createApiError(message, code === 'wiki_ask_failed' ? 'ask_failed' : code, res.status);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    const fallback = await askQuestion(summaryTaskId, question, history);
    onDone?.(fallback);
    return;
  }

  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const part of parts) {
      const line = part.split('\n').find((l) => l.trim().startsWith('data:'));
      if (!line) continue;
      const jsonStr = line.trim().slice(5).trim();
      if (!jsonStr) continue;
      let evt: unknown = null;
      try {
        evt = JSON.parse(jsonStr);
      } catch {
        continue;
      }
      if (!isPlainRecord(evt)) continue;
      const evType = typeof evt.event === 'string' ? evt.event : typeof evt.type === 'string' ? evt.type : '';
      if (evType === 'router') {
        const routerMeta = isPlainRecord(evt.router) ? (evt.router as ChatRouterMeta) : null;
        const createdAt = typeof evt.created_at === 'string' ? evt.created_at : undefined;
        onRouter?.(routerMeta, createdAt);
      } else if (evType === 'delta' && typeof evt.delta === 'string' && evt.delta) {
        onDelta?.(evt.delta);
      } else if (evType === 'done') {
        onDone?.(evt as AskQuestionDonePayload);
      } else if (evType === 'error') {
        throw new Error(typeof evt.message === 'string' && evt.message ? evt.message : '回答失败');
      }
    }
  }
}

export function generateQuiz(summaryTaskId: string, count = 6): Promise<QuizData> {
  return request<QuizData>('/quiz/generate', {
    method: 'POST',
    body: JSON.stringify({ summary_task_id: summaryTaskId, count }),
  });
}

export function submitQuiz(
  quizId: string,
  answers: Array<{ question_id: string; answer: string | string[] | boolean }>,
  summaryTaskId?: string,
): Promise<QuizScoreResult> {
  return request<QuizScoreResult>('/quiz/submit', {
    method: 'POST',
    body: JSON.stringify({
      quiz_id: quizId,
      summary_task_id: summaryTaskId || undefined,
      answers,
    }),
  });
}

export function syncQuizState(payload: {
  summary_task_id: string;
  quiz_id: string;
  answers: Record<string, string | string[] | boolean>;
  revealed: Record<string, boolean>;
  current_index: number;
  view_mode: 'deck' | 'list' | 'summary';
  score_result?: QuizScoreResult | null;
}): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/quiz/state', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchMyVideos(params: { q?: string; page?: number; pageSize?: number } = {}): Promise<{
  items: Array<Record<string, unknown>>;
  total: number;
}> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 20));
  return request(`/library/videos?${qs.toString()}`);
}

export function deleteMyVideo(videoId: string) {
  return request(`/library/videos/${encodeURIComponent(videoId)}`, { method: 'DELETE' });
}

export function claimGuestAnalyses(analysisIds: string[]): Promise<ClaimGuestAnalysesResult> {
  return request<ClaimGuestAnalysesResult>('/library/claim', {
    method: 'POST',
    body: JSON.stringify({ analysis_ids: analysisIds }),
  });
}

export function fetchAdminStats(): Promise<Record<string, unknown>> {
  return request('/admin/stats');
}

export function fetchAdminUsers(params: { q?: string; page?: number; pageSize?: number } = {}): Promise<{
  items: Array<Record<string, unknown>>;
  total: number;
}> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 20));
  return request(`/admin/users?${qs.toString()}`);
}

export function createAdminUser(userData: {
  email: string;
  password: string;
  role?: string;
  display_name?: string;
}) {
  return request('/admin/users', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
}

export function updateAdminUser(userId: string, userData: Record<string, unknown>) {
  return request(`/admin/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    body: JSON.stringify(userData),
  });
}

export function fetchAdminVideos(params: {
  userId?: string;
  q?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<{
  items: Array<Record<string, unknown>>;
  total: number;
}> {
  const qs = new URLSearchParams();
  if (params.userId) qs.set('user_id', params.userId);
  if (params.q) qs.set('q', params.q);
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 20));
  return request(`/admin/videos?${qs.toString()}`);
}

export function deleteAdminVideo(videoId: string) {
  return request(`/admin/videos/${encodeURIComponent(videoId)}`, { method: 'DELETE' });
}

export async function getGuestQuota(): Promise<VideoGuestQuota | null> {
  try {
    return await request<VideoGuestQuota>('/quota');
  } catch {
    return null;
  }
}

export interface VideoDocCategory {
  id: string;
  title: string;
  items: Array<{ id?: string; path: string; title: string }>;
}

export interface VideoDocContentResponse {
  id?: string;
  title: string;
  path: string;
  filename?: string;
  modified_at?: number | null;
  content: string;
}

export function fetchVideoDocsList(): Promise<{
  categories: VideoDocCategory[];
  default_doc: string;
}> {
  return request('/docs/list');
}

export function fetchVideoDocContent(docPath: string): Promise<VideoDocContentResponse> {
  return request(`/docs/content?path=${encodeURIComponent(docPath)}`);
}

// ── 认证资料与学习社区 API ──

export function fetchAuthMe(): Promise<{
  id: string;
  email: string;
  role: string;
  status: string;
  display_name?: string | null;
  avatar_url?: string | null;
}> {
  return request('/auth/me');
}

export function updateAuthProfile(payload: {
  display_name?: string | null;
  avatar_url?: string | null;
}): Promise<{
  id: string;
  email: string;
  role: string;
  status: string;
  display_name?: string | null;
  avatar_url?: string | null;
}> {
  return request('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// ── 平台 Cookie 管理（管理员全局 / 用户个人） ──

export function fetchAdminPlatformCookies(): Promise<AdminCookieManagementStatus> {
  return request<AdminCookieManagementStatus>('/admin/platform-cookies');
}

export function uploadAdminPlatformCookies(file: File): Promise<AdminCookieManagementStatus> {
  const fd = new FormData();
  fd.append('file', file);
  return request<AdminCookieManagementStatus>('/admin/platform-cookies', {
    method: 'POST',
    body: fd,
  });
}

export function deleteAdminPlatformCookies(): Promise<AdminCookieManagementStatus> {
  return request<AdminCookieManagementStatus>('/admin/platform-cookies', {
    method: 'DELETE',
  });
}

export function verifyAdminPlatformCookies(): Promise<AdminCookieVerifyResult> {
  return request<AdminCookieVerifyResult>('/admin/platform-cookies/verify', {
    method: 'POST',
  });
}

export function fetchMyPlatformCookies(): Promise<UserCookieStatus> {
  return request<UserCookieStatus>('/auth/me/platform-cookies');
}

export function uploadMyPlatformCookies(file: File): Promise<UserCookieStatus> {
  const fd = new FormData();
  fd.append('file', file);
  return request<UserCookieStatus>('/auth/me/platform-cookies', {
    method: 'POST',
    body: fd,
  });
}

export function deleteMyPlatformCookies(): Promise<UserCookieStatus> {
  return request<UserCookieStatus>('/auth/me/platform-cookies', {
    method: 'DELETE',
  });
}

export function fetchCommunityFeed(
  params: { sort?: 'new' | 'hot'; page?: number; pageSize?: number } = {},
): Promise<{
  items: CommunityPost[];
  total: number;
  page: number;
  page_size: number;
  sort: string;
}> {
  const qs = new URLSearchParams();
  qs.set('sort', params.sort || 'new');
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 20));
  return request(`/community/posts?${qs.toString()}`);
}

export function fetchCommunityMine(
  params: { page?: number; pageSize?: number } = {},
): Promise<{
  items: CommunityPost[];
  total: number;
  page: number;
  page_size: number;
}> {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 30));
  return request(`/community/posts/mine?${qs.toString()}`);
}

export function fetchCommunityFavorites(
  params: { page?: number; pageSize?: number } = {},
): Promise<{
  items: CommunityPost[];
  total: number;
  page: number;
  page_size: number;
}> {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 30));
  return request(`/community/favorites?${qs.toString()}`);
}

export function fetchCommunityPost(postId: string): Promise<CommunityPost> {
  return request(`/community/posts/${encodeURIComponent(postId)}`);
}

export function fetchCommunityPostSummary(postId: string): Promise<{
  task_id: string;
  status: string;
  stage?: string;
  percent?: number;
  stage_message?: string | null;
  result?: SummaryResult | null;
  error?: string | null;
  error_code?: string | null;
  partial_transcript?: TranscriptSegment[];
  timing?: SummaryTiming | null;
  video_id?: string;
  video_title?: string;
  webpage_url?: string;
  source_type?: 'upload' | 'url';
  duration?: number;
  cover_url?: string;
  share_token?: string | null;
  readonly_share?: boolean;
  community_post_id?: string;
}> {
  return request(`/community/posts/${encodeURIComponent(postId)}/summary?_t=${Date.now()}`);
}

export function fetchCommunityPlayback(postId: string): Promise<{
  mode: string;
  stream_type?: string;
  storage_status?: string;
  src?: string;
  mime?: string;
  expires_in?: number;
  source_url?: string;
  platform?: string;
  message?: string;
}> {
  return request(`/community/posts/${encodeURIComponent(postId)}/playback`);
}

export function fetchCommunityPostByAnalysis(
  analysisId: string,
): Promise<{ post: CommunityPost | null }> {
  return request(`/community/posts/by-analysis/${encodeURIComponent(analysisId)}`);
}

export async function publishCommunityPost(
  analysisId: string,
  confirm = true,
): Promise<CommunityPost> {
  const res = await request<{ ok?: boolean; post?: CommunityPost } & CommunityPost>(
    '/community/posts',
    {
      method: 'POST',
      body: JSON.stringify({ analysis_id: analysisId, confirm }),
    },
  );
  return (res && res.post ? res.post : res) as CommunityPost;
}

export function withdrawCommunityPost(postId: string): Promise<{ ok: boolean }> {
  return request(`/community/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}

export async function syncCommunityPost(postId: string): Promise<CommunityPost> {
  const res = await request<{ ok?: boolean; post?: CommunityPost } & CommunityPost>(
    `/community/posts/${encodeURIComponent(postId)}/sync`,
    {
      method: 'PATCH',
    },
  );
  return (res && res.post ? res.post : res) as CommunityPost;
}

export function toggleCommunityLike(
  postId: string,
): Promise<{ liked: boolean; like_count: number }> {
  return request(`/community/posts/${encodeURIComponent(postId)}/like`, {
    method: 'POST',
  });
}

export function toggleCommunityFavorite(
  postId: string,
): Promise<{ favorited: boolean; favorite_count: number }> {
  return request(`/community/posts/${encodeURIComponent(postId)}/favorite`, {
    method: 'POST',
  });
}

export function fetchCommunityComments(
  postId: string,
): Promise<{ items: CommunityComment[] }> {
  return request(`/community/posts/${encodeURIComponent(postId)}/comments`);
}

export async function postCommunityComment(
  postId: string,
  body: string,
): Promise<CommunityComment> {
  const res = await request<{ ok?: boolean; item?: CommunityComment } & CommunityComment>(
    `/community/posts/${encodeURIComponent(postId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({ body }),
    },
  );
  return (res && res.item ? res.item : res) as CommunityComment;
}

export function reportCommunityComment(
  commentId: string,
  reason = '',
): Promise<{ ok: boolean; report_id?: number; status?: string }> {
  return request(`/community/comments/${encodeURIComponent(commentId)}/report`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function deleteCommunityComment(
  commentId: string,
): Promise<{ ok: boolean; post_id: string; comment_count: number }> {
  return request<{ ok: boolean; post_id: string; comment_count: number }>(
    `/community/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'DELETE',
    },
  );
}

export function fetchCommunityUserMe(): Promise<CommunityUserProfile> {
  return request('/community/users/me');
}

export function fetchCommunityUserProfile(userId: string): Promise<CommunityUserProfile> {
  return request(`/community/users/${encodeURIComponent(userId)}`);
}

export function fetchCommunityUserPosts(
  userId: string,
  params: { page?: number; pageSize?: number } = {},
): Promise<{
  items: CommunityPost[];
  total: number;
  page: number;
  page_size: number;
}> {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 20));
  return request(`/community/users/${encodeURIComponent(userId)}/posts?${qs.toString()}`);
}

export function fetchCommunityUserActivity(
  userId: string,
  weeks = 52,
): Promise<CommunityActivityResponse> {
  const qs = new URLSearchParams();
  qs.set('weeks', String(weeks));
  return request(`/community/users/${encodeURIComponent(userId)}/activity?${qs.toString()}`);
}

export function fetchAdminCommunityPosts(
  params: { page?: number; pageSize?: number; status?: string } = {},
): Promise<{
  items: CommunityPost[];
  total: number;
  page: number;
  page_size: number;
}> {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 30));
  if (params.status) qs.set('status', params.status);
  return request(`/admin/community/posts?${qs.toString()}`);
}

export function adminWithdrawCommunityPost(postId: string): Promise<{ ok: boolean }> {
  return request(`/admin/community/posts/${encodeURIComponent(postId)}/withdraw`, {
    method: 'PATCH',
  });
}

export function adminHideCommunityComment(commentId: string): Promise<{ ok: boolean }> {
  return request(`/admin/community/comments/${encodeURIComponent(commentId)}/hide`, {
    method: 'PATCH',
  });
}

export function fetchAdminCommentReports(
  params: { status?: string; page?: number; pageSize?: number } = {},
): Promise<{
  items: CommunityCommentReport[];
  total: number;
  page: number;
  page_size: number;
}> {
  const qs = new URLSearchParams();
  qs.set('status', params.status ?? 'open');
  qs.set('page', String(params.page || 1));
  qs.set('page_size', String(params.pageSize || 30));
  return request(`/admin/community/comment-reports?${qs.toString()}`);
}

export function resolveAdminCommentReport(
  reportId: number | string,
  payload: { action: 'hide' | 'dismiss'; admin_note?: string },
): Promise<{ ok: boolean; action: string }> {
  return request(`/admin/community/comment-reports/${encodeURIComponent(String(reportId))}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}


// ───────── 视频研报 Wiki（须登录） ─────────

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null;
}

function extractApiErrorMessage(data: unknown, status: number): { message: string; code: string } {
  if (isPlainRecord(data)) {
    const detail = data.detail;
    if (isPlainRecord(detail)) {
      const msg = typeof detail.message === 'string' && detail.message ? detail.message : '';
      const code = typeof detail.code === 'string' && detail.code ? detail.code : 'wiki_ask_failed';
      if (msg) return { message: msg, code };
    }
    if (typeof detail === 'string' && detail.trim()) {
      return { message: detail.trim(), code: 'wiki_ask_failed' };
    }
    if (typeof data.message === 'string' && data.message.trim()) {
      return { message: data.message.trim(), code: 'wiki_ask_failed' };
    }
  }
  return { message: `请求失败 (${status})`, code: 'wiki_ask_failed' };
}

export function fetchWikiGraph(): Promise<WikiGraph> {
  return request<WikiGraph>('/wiki/graph');
}

export function fetchWikiPage(slug: string): Promise<WikiPage> {
  return request<WikiPage>(`/wiki/pages/${encodeURIComponent(slug)}`);
}

export function fetchWikiUsage(): Promise<WikiUsage> {
  return request<WikiUsage>('/wiki/usage');
}

export function fetchWikiJob(): Promise<WikiJobStatus> {
  return request<WikiJobStatus>('/wiki/job');
}

export function fetchWikiIngestItems(): Promise<{ items: WikiIngestItem[] }> {
  return request<{ items: WikiIngestItem[] }>('/wiki/ingest-items');
}

export function ingestWikiPending(
  forceAll = false,
): Promise<{ queued: number; started: boolean; job: WikiJobStatus }> {
  const qs = forceAll ? '?force_all=true' : '';
  return request<{ queued: number; started: boolean; job: WikiJobStatus }>(
    `/wiki/ingest-pending${qs}`,
    { method: 'POST' },
  );
}

export function cancelWikiJob(): Promise<{ ok: boolean; job: WikiJobStatus }> {
  return request<{ ok: boolean; job: WikiJobStatus }>('/wiki/job/cancel', { method: 'POST' });
}

export function consolidateWiki(): Promise<{ started: boolean; job: WikiJobStatus }> {
  return request<{ started: boolean; job: WikiJobStatus }>('/wiki/consolidate', { method: 'POST' });
}

export function ingestWikiAnalysis(
  analysisId: string,
): Promise<{ status: 'done' | 'skipped'; concepts: number }> {
  return request(`/wiki/ingest/${encodeURIComponent(analysisId)}`, { method: 'POST' });
}

export function exploreWiki(intent: string): Promise<WikiExploreResult> {
  return request<WikiExploreResult>('/wiki/explore', {
    method: 'POST',
    body: JSON.stringify({ intent }),
  });
}

export async function askWikiStream(
  payload: {
    slug: string;
    question: string;
    history: Array<Pick<WikiChatMessage, 'role' | 'content'>>;
  },
  callbacks: {
    onCitations?: (citations: WikiCitation[]) => void;
    onDelta?: (delta: string) => void;
    onDone?: (answer: string) => void;
    onError?: (err: Error) => void;
    signal?: AbortSignal;
  } = {},
): Promise<void> {
  const { onCitations, onDelta, onDone, onError, signal } = callbacks;
  const res = await fetch(`${BASE}/wiki/ask/stream`, {
    method: 'POST',
    credentials: 'include',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    const data: unknown = isJson ? await res.json().catch(() => ({})) : null;
    const { message, code } = extractApiErrorMessage(data, res.status);
    const err = createApiError(message, code, res.status);
    onError?.(err);
    throw err;
  }

  const reader = res.body?.getReader();
  if (!reader) {
    onDone?.('');
    return;
  }

  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const processEventBlock = (block: string) => {
    const line = block.split(/\r?\n/).find((l) => l.trim().startsWith('data:'));
    if (!line) return;
    const jsonStr = line.trim().slice(5).trim();
    if (!jsonStr) return;

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      return;
    }
    if (!isPlainRecord(parsed)) return;

    const evType =
      typeof parsed.event === 'string'
        ? parsed.event
        : typeof parsed.type === 'string'
          ? parsed.type
          : '';

    if (evType === 'citations' && Array.isArray(parsed.citations)) {
      onCitations?.(parsed.citations as WikiCitation[]);
    } else if (evType === 'delta' && typeof parsed.delta === 'string' && parsed.delta) {
      onDelta?.(parsed.delta);
    } else if (evType === 'done') {
      onDone?.(typeof parsed.answer === 'string' ? parsed.answer : '');
    } else if (evType === 'error') {
      const msg =
        typeof parsed.message === 'string' && parsed.message
          ? parsed.message
          : '词条问答失败，请稍后重试';
      const err = new Error(msg);
      onError?.(err);
      throw err;
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() || '';
    for (const part of parts) {
      processEventBlock(part);
    }
  }

  buffer += decoder.decode();
  if (buffer.trim()) {
    for (const part of buffer.split(/\r?\n\r?\n/)) {
      if (part.trim()) processEventBlock(part);
    }
  }
}
