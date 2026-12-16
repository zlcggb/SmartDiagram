import { API_BASE, enterpriseHeaders } from "@/shared/lib/config/enterpriseContext";
import { readAuthSession } from "@/shared/store/auth";
import { usePlatformAuth } from "@/shared/store/authStore";
import { recordLocalQuizSubmission } from "./localLearnProgress";
import type {
  LearningPathSummary,
  LocalProgressSyncItem,
  LocalProgressSyncResponse,
  NodeDetailResponse,
  PathGraphResponse,
  ProgressOverviewResponse,
  ProgressUpdatePayload,
  ProgressUpdateResponse,
  QuizGenerateResponse,
  QuizSubmitResponse,
  TutorCitation,
  TutorStreamEvent,
  TutorStreamPayload,
} from "./types";

function getLearnAccessToken(): string | null {
  return (
    usePlatformAuth.getState().session?.access_token ??
    readAuthSession()?.access_token ??
    null
  );
}

/** 判断当前是否存在已登录用户的访问凭证（用于区分云端模式与本地游客模式）。 */
export function isLearnUserAuthenticated(): boolean {
  return Boolean(getLearnAccessToken());
}

function learnHeaders(json = true): {
  headers: Record<string, string>;
  authenticated: boolean;
} {
  const token = getLearnAccessToken();
  if (!token) {
    return {
      headers: json ? { "Content-Type": "application/json" } : {},
      authenticated: false,
    };
  }
  return {
    headers: {
      ...enterpriseHeaders(json),
      Authorization: `Bearer ${token}`,
    },
    authenticated: true,
  };
}

async function throwResponseError(
  response: Response,
  wasAuthenticated: boolean,
): Promise<never> {
  let message = "请求失败";
  const responseText = await response.text();
  try {
    const body = JSON.parse(responseText) as {
      detail?: string | { message?: string } | Array<{ loc?: unknown[]; msg?: string }>;
      message?: string;
    };
    if (typeof body.detail === "string") {
      message = body.detail;
    } else if (
      body.detail &&
      !Array.isArray(body.detail) &&
      typeof body.detail === "object" &&
      body.detail.message
    ) {
      message = body.detail.message;
    } else if (Array.isArray(body.detail)) {
      message =
        body.detail
          .map((item) => {
            const loc = Array.isArray(item.loc) ? item.loc.slice(-1)[0] : "";
            return loc && item.msg ? `${String(loc)}：${item.msg}` : item.msg;
          })
          .filter(Boolean)
          .join("；") || message;
    } else if (typeof body.message === "string" && body.message) {
      message = body.message;
    }
  } catch {
    message = responseText || message;
  }

  if (
    wasAuthenticated &&
    (response.status === 401 ||
      message === "authentication_required" ||
      message === "Invalid or expired session")
  ) {
    usePlatformAuth
      .getState()
      .notifySessionExpired("您的登录状态已过期，请重新登录以继续访问 AI 学习路径");
    throw new Error("登录状态已过期，请在弹出的窗口中重新登录");
  }

  throw new Error(message);
}

async function parseResponse<T>(
  response: Response,
  wasAuthenticated: boolean,
): Promise<T> {
  if (!response.ok) {
    return throwResponseError(response, wasAuthenticated);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  if (!text.trim()) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

export async function fetchLearningPaths(): Promise<LearningPathSummary[]> {
  const { headers, authenticated } = learnHeaders(false);
  const response = await fetch(`${API_BASE}/api/learn/paths`, {
    headers,
  });
  const payload = await parseResponse<
    LearningPathSummary[] | { paths?: LearningPathSummary[] }
  >(response, authenticated);
  return Array.isArray(payload) ? payload : (payload?.paths ?? []);
}

export async function fetchLearningPathGraph(pathId: string): Promise<PathGraphResponse> {
  const { headers, authenticated } = learnHeaders(false);
  const response = await fetch(
    `${API_BASE}/api/learn/paths/${encodeURIComponent(pathId)}`,
    { headers },
  );
  return parseResponse<PathGraphResponse>(response, authenticated);
}

export async function fetchLearningNodeDetail(
  pathId: string,
  nodeId: string,
): Promise<NodeDetailResponse> {
  const { headers, authenticated } = learnHeaders(false);
  const response = await fetch(
    `${API_BASE}/api/learn/paths/${encodeURIComponent(pathId)}/nodes/${encodeURIComponent(nodeId)}`,
    { headers },
  );
  return parseResponse<NodeDetailResponse>(response, authenticated);
}

export async function updateNodeProgress(
  pathId: string,
  nodeId: string,
  payload: ProgressUpdatePayload,
): Promise<ProgressUpdateResponse> {
  const { headers, authenticated } = learnHeaders();
  const response = await fetch(
    `${API_BASE}/api/learn/paths/${encodeURIComponent(pathId)}/nodes/${encodeURIComponent(nodeId)}/progress`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    },
  );
  return parseResponse<ProgressUpdateResponse>(response, authenticated);
}

export async function fetchProgressOverview(): Promise<ProgressOverviewResponse> {
  const { headers, authenticated } = learnHeaders(false);
  const response = await fetch(`${API_BASE}/api/learn/progress/summary`, {
    headers,
  });
  return parseResponse<ProgressOverviewResponse>(response, authenticated);
}

export interface StreamNodeTutorHandlers {
  onCitations?: (citations: TutorCitation[]) => void;
  onDelta?: (delta: string) => void;
  onDone?: (event: Extract<TutorStreamEvent, { type: "done" }>) => void;
  onError?: (message: string) => void;
  signal?: AbortSignal;
}

export async function streamNodeTutor(
  pathId: string,
  nodeId: string,
  payload: TutorStreamPayload,
  handlers: StreamNodeTutorHandlers = {},
): Promise<void> {
  const { headers, authenticated } = learnHeaders();
  const response = await fetch(
    `${API_BASE}/api/learn/paths/${encodeURIComponent(pathId)}/nodes/${encodeURIComponent(nodeId)}/tutor/stream`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: handlers.signal,
    },
  );

  if (!response.ok || !response.body) {
    await throwResponseError(response, authenticated);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let receivedDone = false;
  let streamError = "";

  for (;;) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const normalizedBuffer = buffer.replace(/\r\n/g, "\n");
    const frames = normalizedBuffer.split("\n\n");
    buffer = done ? "" : (frames.pop() ?? "");

    for (const frame of frames) {
      const data = frame
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");
      if (!data || data === "[DONE]") continue;

      let rawEvent: TutorStreamEvent & { content?: string; text?: string };
      try {
        rawEvent = JSON.parse(data) as TutorStreamEvent & {
          content?: string;
          text?: string;
        };
      } catch {
        continue;
      }

      if (rawEvent.type === "citations") {
        handlers.onCitations?.(rawEvent.citations ?? []);
      } else if (rawEvent.type === "delta") {
        const deltaText = rawEvent.delta ?? rawEvent.content ?? rawEvent.text ?? "";
        if (deltaText) {
          handlers.onDelta?.(deltaText);
        }
      } else if (rawEvent.type === "done") {
        receivedDone = true;
        handlers.onDone?.(rawEvent);
      } else if (rawEvent.type === "error") {
        streamError = rawEvent.message || "AI 导师回复中断，请稍后重试";
        handlers.onError?.(streamError);
      }
    }

    if (done) break;
  }

  if (streamError && !receivedDone) {
    throw new Error(streamError);
  }
}

export async function clearNodeTutorHistory(
  pathId: string,
  nodeId: string,
): Promise<void> {
  const { headers, authenticated } = learnHeaders(false);
  const response = await fetch(
    `${API_BASE}/api/learn/paths/${encodeURIComponent(pathId)}/nodes/${encodeURIComponent(nodeId)}/tutor/history`,
    {
      method: "DELETE",
      headers,
    },
  );
  await parseResponse<unknown>(response, authenticated);
}

export async function generateNodeQuiz(
  pathId: string,
  nodeId: string,
  payload?: { count?: number; prefer_ai?: boolean },
): Promise<QuizGenerateResponse> {
  const { headers, authenticated } = learnHeaders();
  const response = await fetch(
    `${API_BASE}/api/learn/paths/${encodeURIComponent(pathId)}/nodes/${encodeURIComponent(nodeId)}/quiz/generate`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload ?? {}),
    },
  );
  return parseResponse<QuizGenerateResponse>(response, authenticated);
}

export async function submitNodeQuiz(
  pathId: string,
  nodeId: string,
  payload: { attempt_id: string; answers: number[] },
): Promise<QuizSubmitResponse> {
  const { headers, authenticated } = learnHeaders();
  const response = await fetch(
    `${API_BASE}/api/learn/paths/${encodeURIComponent(pathId)}/nodes/${encodeURIComponent(nodeId)}/quiz/submit`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    },
  );
  const result = await parseResponse<QuizSubmitResponse>(response, authenticated);
  if (!authenticated) {
    const recorded = recordLocalQuizSubmission(pathId, nodeId, result);
    return {
      ...result,
      progress: recorded.progress,
    };
  }
  return result;
}

/** 将未登录期间收集的本地学习记录批量合并同步至云端。 */
export async function syncLocalLearnProgress(
  items: LocalProgressSyncItem[],
): Promise<LocalProgressSyncResponse> {
  const { headers, authenticated } = learnHeaders();
  const response = await fetch(`${API_BASE}/api/learn/progress/sync`, {
    method: "POST",
    headers,
    body: JSON.stringify({ items }),
  });
  return parseResponse<LocalProgressSyncResponse>(response, authenticated);
}
