import { API_BASE, enterpriseHeaders } from '@/shared/lib/config/enterpriseContext';
import { usePlatformAuth } from '@/shared/store/authStore';
import type {
  CreateProjectSharePayload,
  DailyIssueDetail,
  DailyIssueItem,
  DailyIssueSummary,
  DesktopRadarSummary,
  GenerateDailyIssuePayload,
  ProjectShareItem,
  RadarCapabilities,
  RadarGenerateStreamEvent,
} from './radarTypes';
import { isSafeHttpUrl } from './radarTypes';

export { isSafeHttpUrl };
export type {
  CreateProjectSharePayload,
  DailyIssueDetail,
  DailyIssueItem,
  DailyIssueItemRole,
  DailyIssueSummary,
  DailyIssueUseCase,
  DesktopRadarSummary,
  GenerateDailyIssuePayload,
  ProjectShareItem,
  RadarCapabilities,
  RadarGenerateStreamEvent,
} from './radarTypes';

const RADAR_API_PREFIX = `${API_BASE}/api/learn/radar`;

export class AuthRequiredError extends Error {
  constructor(message = '请先登录后再进行此操作') {
    super(message);
    this.name = 'AuthRequiredError';
  }
}

async function extractErrorMessage(response: Response): Promise<string> {
  let message = `请求失败（HTTP ${response.status}）`;
  const responseText = await response.text().catch(() => '');
  if (!responseText.trim()) {
    return message;
  }

  try {
    const body = JSON.parse(responseText) as {
      detail?: string | { message?: string } | Array<{ loc?: unknown[]; msg?: string }>;
      message?: string;
    };
    if (typeof body.detail === 'string' && body.detail.trim()) {
      message = body.detail.trim();
    } else if (
      body.detail &&
      !Array.isArray(body.detail) &&
      typeof body.detail === 'object' &&
      body.detail.message
    ) {
      message = body.detail.message.trim();
    } else if (Array.isArray(body.detail)) {
      const formatted = body.detail
        .map((item) => {
          const loc = Array.isArray(item.loc) ? item.loc.slice(-1)[0] : '';
          return loc && item.msg ? `${String(loc)}：${item.msg}` : item.msg;
        })
        .filter(Boolean)
        .join('；');
      if (formatted) message = formatted;
    } else if (typeof body.message === 'string' && body.message.trim()) {
      message = body.message.trim();
    }
  } catch {
    const plain = responseText.trim();
    // 防止网关 HTML 错误页或超长异常正文直接透出到前端提示
    if (plain && !plain.startsWith('<') && plain.length <= 240) {
      message = plain;
    }
  }

  return message;
}

async function parseJsonSuccess<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  if (!text.trim()) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

function buildPublicReadHeaders(): Record<string, string> {
  const session = usePlatformAuth.getState().session;
  if (!session?.access_token) {
    return {};
  }
  return enterpriseHeaders(false);
}

/**
 * 公开只读 GET 请求：有登录态时附带 token 以便后端计算 liked_by_me/can_delete；
 * 绝不在 401/403 时触发 notifySessionExpired，若携带的 token 失效则静默降级为匿名公开请求重发一次。
 */
async function fetchPublicJson<T>(url: string): Promise<T> {
  const headers = buildPublicReadHeaders();
  const hasAuthHeader = Boolean(headers.Authorization);

  let response = await fetch(url, { headers });
  if (response.status === 401 && hasAuthHeader) {
    response = await fetch(url);
  }

  if (!response.ok) {
    const message = await extractErrorMessage(response);
    throw new Error(message);
  }

  return parseJsonSuccess<T>(response);
}

function isAuthErrorResponse(status: number, message: string): boolean {
  return (
    status === 401 ||
    message === 'authentication_required' ||
    message === 'login_required' ||
    message === 'Invalid or expired session'
  );
}

async function throwWriteHttpError(
  response: Response,
  forbiddenFallback = '仅作者本人或管理员可操作',
): Promise<never> {
  const message = await extractErrorMessage(response);
  if (isAuthErrorResponse(response.status, message)) {
    const hadUserSession = Boolean(usePlatformAuth.getState().session);
    if (hadUserSession) {
      usePlatformAuth
        .getState()
        .notifySessionExpired('您的登录状态已过期，请重新登录后再继续操作');
      throw new AuthRequiredError('登录状态已过期，请重新登录');
    }
    throw new AuthRequiredError('请先登录后再进行此操作');
  }

  const normalized = message.toLowerCase();

  if (response.status === 403) {
    if (normalized === 'admin_role_required') {
      throw new Error('仅管理员可执行此操作');
    }
    if (
      normalized === 'forbidden' ||
      normalized === 'permission_denied' ||
      normalized.startsWith('请求失败')
    ) {
      throw new Error(forbiddenFallback);
    }
    throw new Error(message);
  }

  if (response.status === 429) {
    if (
      normalized === 'rate_limit_exceeded' ||
      normalized === 'too_many_requests' ||
      normalized.startsWith('请求失败')
    ) {
      const retryAfterRaw = response.headers.get('Retry-After');
      const retryAfter = retryAfterRaw ? Number.parseInt(retryAfterRaw, 10) : Number.NaN;
      if (Number.isFinite(retryAfter) && retryAfter > 0) {
        throw new Error(`请求过于频繁，请 ${retryAfter} 秒后再试`);
      }
      throw new Error('请求过于频繁，请稍后再试');
    }
    throw new Error(message);
  }

  throw new Error(message);
}

/**
 * 写入/变更请求：携带企业身份头；401 时区分已登录过期与未登录访客拦截，403/429 返回清晰中文提示。
 */
async function fetchWriteJson<T>(
  url: string,
  init: RequestInit,
  forbiddenFallback?: string,
): Promise<T> {
  const hasBody = init.body !== undefined;
  const response = await fetch(url, {
    ...init,
    headers: {
      ...enterpriseHeaders(hasBody),
      ...(init.headers as Record<string, string> | undefined),
    },
  });

  if (!response.ok) {
    await throwWriteHttpError(response, forbiddenFallback);
  }

  return parseJsonSuccess<T>(response);
}

const DEFAULT_RADAR_CAPABILITIES: RadarCapabilities = {
  can_generate_issue: false,
  can_generate_item_image: false,
  can_import_issue: false,
  auto_scheduler_enabled: false,
  image_model: '',
};

export async function fetchRadarCapabilities(): Promise<RadarCapabilities> {
  try {
    const data = await fetchPublicJson<Partial<RadarCapabilities>>(
      `${RADAR_API_PREFIX}/capabilities`,
    );
    return {
      can_generate_issue: Boolean(data?.can_generate_issue),
      can_generate_item_image: Boolean(data?.can_generate_item_image),
      can_import_issue: Boolean(data?.can_import_issue),
      auto_scheduler_enabled: Boolean(data?.auto_scheduler_enabled),
      image_model: typeof data?.image_model === 'string' ? data.image_model : '',
    };
  } catch {
    return { ...DEFAULT_RADAR_CAPABILITIES };
  }
}

export async function fetchDesktopRadarSummary(): Promise<DesktopRadarSummary> {
  return fetchPublicJson<DesktopRadarSummary>(`${RADAR_API_PREFIX}/desktop-summary`);
}

export async function fetchDailyIssues(): Promise<DailyIssueSummary[]> {
  const data = await fetchPublicJson<DailyIssueSummary[] | { issues?: DailyIssueSummary[] }>(
    `${RADAR_API_PREFIX}/issues`,
  );
  return Array.isArray(data) ? data : (data?.issues ?? []);
}

export async function fetchLatestDailyIssue(): Promise<DailyIssueDetail> {
  return fetchPublicJson<DailyIssueDetail>(`${RADAR_API_PREFIX}/issues/latest`);
}

export async function fetchDailyIssueByDate(issueDate: string): Promise<DailyIssueDetail> {
  return fetchPublicJson<DailyIssueDetail>(
    `${RADAR_API_PREFIX}/issues/${encodeURIComponent(issueDate)}`,
  );
}

export interface FetchProjectSharesParams {
  category?: string;
  q?: string;
  sort?: 'latest' | 'popular';
}

export async function fetchProjectShares(
  params?: FetchProjectSharesParams,
): Promise<{ shares: ProjectShareItem[]; total: number }> {
  const search = new URLSearchParams();
  if (params?.category?.trim()) {
    search.set('category', params.category.trim());
  }
  if (params?.q?.trim()) {
    search.set('q', params.q.trim());
  }
  if (params?.sort) {
    search.set('sort', params.sort);
  }
  const query = search.toString();
  const url = query ? `${RADAR_API_PREFIX}/shares?${query}` : `${RADAR_API_PREFIX}/shares`;
  const data = await fetchPublicJson<{ shares?: ProjectShareItem[]; total?: number }>(url);
  const shares = Array.isArray(data?.shares) ? data.shares : [];
  const total = typeof data?.total === 'number' ? data.total : shares.length;
  return { shares, total };
}

export async function createProjectShare(
  payload: CreateProjectSharePayload,
): Promise<ProjectShareItem> {
  if (!isSafeHttpUrl(payload.project_url)) {
    throw new Error('请输入有效的 http:// 或 https:// 项目链接');
  }
  return fetchWriteJson<ProjectShareItem>(`${RADAR_API_PREFIX}/shares`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleProjectShareLike(
  shareId: string,
): Promise<{ share_id: string; liked: boolean; likes_count: number }> {
  return fetchWriteJson<{ share_id: string; liked: boolean; likes_count: number }>(
    `${RADAR_API_PREFIX}/shares/${encodeURIComponent(shareId)}/like`,
    {
      method: 'POST',
    },
  );
}

export async function deleteProjectShare(
  shareId: string,
): Promise<{ deleted: boolean; id: string }> {
  return fetchWriteJson<{ deleted: boolean; id: string }>(
    `${RADAR_API_PREFIX}/shares/${encodeURIComponent(shareId)}`,
    {
      method: 'DELETE',
    },
  );
}

export async function importDailyIssue(
  rawPayload: unknown,
): Promise<{ issue: DailyIssueDetail; normalized_notice: string }> {
  let payloadObject = rawPayload;
  if (typeof rawPayload === 'string') {
    try {
      payloadObject = JSON.parse(rawPayload);
    } catch {
      throw new Error('日报 JSON 格式无效，请检查语法后重试');
    }
  }
  if (!payloadObject || typeof payloadObject !== 'object' || Array.isArray(payloadObject)) {
    throw new Error('日报导入内容必须是 JSON 对象');
  }

  return fetchWriteJson<{ issue: DailyIssueDetail; normalized_notice: string }>(
    `${RADAR_API_PREFIX}/issues/import`,
    {
      method: 'POST',
      body: JSON.stringify(payloadObject),
    },
  );
}

export async function deleteDailyIssue(
  issueDate: string,
): Promise<{ deleted: boolean; issue_date: string }> {
  return fetchWriteJson<{ deleted: boolean; issue_date: string }>(
    `${RADAR_API_PREFIX}/issues/${encodeURIComponent(issueDate)}`,
    {
      method: 'DELETE',
    },
  );
}

export interface StreamGenerateDailyIssueHandlers {
  onStage?: (evt: RadarGenerateStreamEvent) => void;
  onDone?: (evt: RadarGenerateStreamEvent) => void;
  onError?: (msg: string) => void;
  signal?: AbortSignal;
}

export async function streamGenerateDailyIssue(
  payload: GenerateDailyIssuePayload,
  handlers?: StreamGenerateDailyIssueHandlers,
): Promise<DailyIssueDetail | null> {
  const response = await fetch(`${RADAR_API_PREFIX}/issues/generate/stream`, {
    method: 'POST',
    headers: enterpriseHeaders(),
    body: JSON.stringify(payload ?? {}),
    signal: handlers?.signal,
  });

  if (!response.ok) {
    await throwWriteHttpError(response, '仅管理员可执行 AI 开源日报生成');
  }
  if (!response.body) {
    throw new Error('服务器未返回流式响应，请稍后重试');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalIssue: DailyIssueDetail | null = null;
  let receivedDone = false;
  let streamError = '';

  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const normalizedBuffer = buffer.replace(/\r\n/g, '\n');
      const frames = normalizedBuffer.split('\n\n');
      buffer = done ? '' : (frames.pop() ?? '');

      for (const frame of frames) {
        const data = frame
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n');
        if (!data || data === '[DONE]') continue;

        let rawEvent: RadarGenerateStreamEvent;
        try {
          rawEvent = JSON.parse(data) as RadarGenerateStreamEvent;
        } catch {
          continue;
        }

        if (rawEvent.type === 'stage') {
          handlers?.onStage?.(rawEvent);
        } else if (rawEvent.type === 'done') {
          receivedDone = true;
          if (rawEvent.issue) {
            finalIssue = rawEvent.issue;
          }
          handlers?.onDone?.(rawEvent);
        } else if (rawEvent.type === 'error') {
          streamError = rawEvent.message?.trim() || 'AI 开源日报生成失败，请稍后重试';
          handlers?.onError?.(streamError);
        }
      }

      if (done) break;
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // ignore if stream is already closed or errored
    }
  }

  if (streamError && !receivedDone) {
    throw new Error(streamError);
  }

  return finalIssue;
}

export async function generateDailyItemImage(
  issueDate: string,
  rank: number,
  options?: { force?: boolean },
): Promise<{
  issue_date: string;
  rank: number;
  repo_key: string;
  cover_image_url: string;
  item: DailyIssueItem;
}> {
  return fetchWriteJson<{
    issue_date: string;
    rank: number;
    repo_key: string;
    cover_image_url: string;
    item: DailyIssueItem;
  }>(
    `${RADAR_API_PREFIX}/issues/${encodeURIComponent(issueDate)}/items/${encodeURIComponent(String(rank))}/generate-image`,
    {
      method: 'POST',
      body: JSON.stringify(options ?? {}),
    },
    '仅管理员可生成项目封面配图',
  );
}
