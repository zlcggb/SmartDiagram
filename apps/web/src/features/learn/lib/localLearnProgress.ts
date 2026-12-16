import type {
  LearningNodeSummary,
  LearningPathSummary,
  LocalProgressSyncItem,
  NextRecommendedItem,
  NodeDetailResponse,
  NodeProgress,
  NodeStatus,
  PathGraphResponse,
  ProgressOverviewResponse,
  ProgressUpdatePayload,
  QuizAttemptSummary,
  QuizSubmitResponse,
} from "./types";

export const STORAGE_KEY = "smartdiagram.learn.localProgress.v1";

const MAX_RECENT_ATTEMPTS = 10;
const VALID_STATUSES = new Set<NodeStatus>([
  "not_started",
  "in_progress",
  "completed",
  "skipped",
]);

export interface LocalStoredNodeRecord {
  status: NodeStatus;
  notes: string;
  submission_url: string;
  best_quiz_score: number | null;
  quiz_attempts_count: number;
  completed_at: string | null;
  updated_at: string;
  recent_attempts: QuizAttemptSummary[];
}

type LocalProgressStoreMap = Record<string, Record<string, LocalStoredNodeRecord>>;

function canUseStorage(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function normalizeStatus(status: unknown): NodeStatus {
  if (typeof status === "string" && VALID_STATUSES.has(status as NodeStatus)) {
    return status as NodeStatus;
  }
  return "not_started";
}

function normalizeStoredRecord(raw: unknown): LocalStoredNodeRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<LocalStoredNodeRecord>;
  const attempts = Array.isArray(candidate.recent_attempts)
    ? candidate.recent_attempts
        .filter(
          (item): item is QuizAttemptSummary =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof item.id === "string" &&
            typeof item.score === "number" &&
            typeof item.passed === "boolean",
        )
        .slice(0, MAX_RECENT_ATTEMPTS)
    : [];

  return {
    status: normalizeStatus(candidate.status),
    notes: typeof candidate.notes === "string" ? candidate.notes : "",
    submission_url:
      typeof candidate.submission_url === "string" ? candidate.submission_url : "",
    best_quiz_score:
      typeof candidate.best_quiz_score === "number" &&
      Number.isFinite(candidate.best_quiz_score)
        ? candidate.best_quiz_score
        : null,
    quiz_attempts_count:
      typeof candidate.quiz_attempts_count === "number" &&
      Number.isFinite(candidate.quiz_attempts_count) &&
      candidate.quiz_attempts_count >= 0
        ? candidate.quiz_attempts_count
        : 0,
    completed_at:
      typeof candidate.completed_at === "string" ? candidate.completed_at : null,
    updated_at:
      typeof candidate.updated_at === "string"
        ? candidate.updated_at
        : new Date(0).toISOString(),
    recent_attempts: attempts,
  };
}

function readLocalStore(): LocalProgressStoreMap {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: LocalProgressStoreMap = {};
    for (const [pathId, pathEntries] of Object.entries(parsed)) {
      if (!pathEntries || typeof pathEntries !== "object" || Array.isArray(pathEntries)) {
        continue;
      }
      const normalizedPathEntries: Record<string, LocalStoredNodeRecord> = {};
      for (const [nodeId, rawRecord] of Object.entries(
        pathEntries as Record<string, unknown>,
      )) {
        const normalized = normalizeStoredRecord(rawRecord);
        if (normalized) {
          normalizedPathEntries[nodeId] = normalized;
        }
      }
      if (Object.keys(normalizedPathEntries).length > 0) {
        result[pathId] = normalizedPathEntries;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function writeLocalStore(store: LocalProgressStoreMap): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // 隐私模式或超出配额时静默忽略，避免中断学习体验
  }
}

function createEmptyStoredRecord(now: string): LocalStoredNodeRecord {
  return {
    status: "not_started",
    notes: "",
    submission_url: "",
    best_quiz_score: null,
    quiz_attempts_count: 0,
    completed_at: null,
    updated_at: now,
    recent_attempts: [],
  };
}

function toNodeProgress(record: LocalStoredNodeRecord): NodeProgress {
  return {
    status: record.status,
    notes: record.notes,
    submission_url: record.submission_url,
    best_quiz_score: record.best_quiz_score,
    quiz_attempts_count: record.quiz_attempts_count,
    completed_at: record.completed_at,
    updated_at: record.updated_at,
  };
}

function computeRecommendedNodeIds(nodes: LearningNodeSummary[]): string[] {
  const completedSet = new Set(
    nodes
      .filter((node) => node.progress.status === "completed")
      .map((node) => node.id),
  );
  return [...nodes]
    .sort((a, b) => a.stage_order - b.stage_order)
    .filter(
      (node) =>
        node.progress.status !== "completed" &&
        node.progress.status !== "skipped" &&
        node.prerequisites.every((prereq) => completedSet.has(prereq)),
    )
    .slice(0, 3)
    .map((node) => node.id);
}

function isSyncableRecord(record: LocalStoredNodeRecord): boolean {
  return (
    record.status !== "not_started" ||
    record.notes.trim() !== "" ||
    record.submission_url.trim() !== "" ||
    record.quiz_attempts_count > 0 ||
    record.best_quiz_score !== null
  );
}

/** 读取指定节点在浏览器本地保存的进度；无记录则返回 null。 */
export function readLocalNodeProgress(
  pathId: string,
  nodeId: string,
): NodeProgress | null {
  const store = readLocalStore();
  const record = store[pathId]?.[nodeId];
  return record ? toNodeProgress(record) : null;
}

/** 读取指定节点在浏览器本地保存的最近测验记录（最新在前，最多 10 条）。 */
export function readLocalQuizAttempts(
  pathId: string,
  nodeId: string,
): QuizAttemptSummary[] {
  const store = readLocalStore();
  const record = store[pathId]?.[nodeId];
  return record ? [...record.recent_attempts] : [];
}

/** 将节点进度更新写入浏览器本地存储，并返回更新后的 NodeProgress。 */
export function saveLocalNodeProgressUpdate(
  pathId: string,
  nodeId: string,
  payload: ProgressUpdatePayload,
): NodeProgress {
  const now = new Date().toISOString();
  const store = readLocalStore();
  const pathRecords = store[pathId] ?? {};
  const existing = pathRecords[nodeId] ?? createEmptyStoredRecord(now);

  const nextStatus = payload.status ?? existing.status;
  let nextCompletedAt = existing.completed_at;
  if (payload.status !== undefined) {
    nextCompletedAt =
      payload.status === "completed" ? (existing.completed_at ?? now) : null;
  }

  const updatedRecord: LocalStoredNodeRecord = {
    ...existing,
    status: nextStatus,
    notes: payload.notes !== undefined ? payload.notes : existing.notes,
    submission_url:
      payload.submission_url !== undefined
        ? payload.submission_url
        : existing.submission_url,
    completed_at: nextCompletedAt,
    updated_at: now,
  };

  store[pathId] = {
    ...pathRecords,
    [nodeId]: updatedRecord,
  };
  writeLocalStore(store);
  return toNodeProgress(updatedRecord);
}

/** 记录未登录测验交卷结果至本地存储，并自动推进未开始节点为学习中。 */
export function recordLocalQuizSubmission(
  pathId: string,
  nodeId: string,
  submitResult: QuizSubmitResponse,
): { progress: NodeProgress; attempt: QuizAttemptSummary } {
  const now = new Date().toISOString();
  const store = readLocalStore();
  const pathRecords = store[pathId] ?? {};
  const existing = pathRecords[nodeId] ?? createEmptyStoredRecord(now);

  const attempt: QuizAttemptSummary = {
    id: submitResult.attempt_id || `local-${Date.now()}`,
    source: "builtin",
    status: "submitted",
    score: submitResult.score,
    passed: submitResult.passed,
    question_count: submitResult.total_count,
    created_at: now,
    submitted_at: now,
  };

  const nextAttempts = [
    attempt,
    ...existing.recent_attempts.filter((item) => item.id !== attempt.id),
  ].slice(0, MAX_RECENT_ATTEMPTS);

  const nextBestScore =
    existing.best_quiz_score === null
      ? submitResult.score
      : Math.max(existing.best_quiz_score, submitResult.score);

  const nextStatus: NodeStatus =
    existing.status === "not_started" ? "in_progress" : existing.status;

  const updatedRecord: LocalStoredNodeRecord = {
    ...existing,
    status: nextStatus,
    best_quiz_score: nextBestScore,
    quiz_attempts_count: existing.quiz_attempts_count + 1,
    updated_at: now,
    recent_attempts: nextAttempts,
  };

  store[pathId] = {
    ...pathRecords,
    [nodeId]: updatedRecord,
  };
  writeLocalStore(store);

  return {
    progress: toNodeProgress(updatedRecord),
    attempt,
  };
}

/** 将本地记录叠加到路径图谱中，并重算路径汇总与推荐节点。 */
export function overlayLocalProgressOnGraph(
  graph: PathGraphResponse,
): PathGraphResponse {
  const store = readLocalStore();
  const pathRecords = store[graph.path.id];
  if (!pathRecords) {
    return graph;
  }

  const nextNodes = graph.nodes.map((node) => {
    const localRecord = pathRecords[node.id];
    if (!localRecord) return node;
    return {
      ...node,
      progress: toNodeProgress(localRecord),
    };
  });

  const completedCount = nextNodes.filter(
    (node) => node.progress.status === "completed",
  ).length;
  const inProgressCount = nextNodes.filter(
    (node) => node.progress.status === "in_progress",
  ).length;
  const nodeCount = graph.path.node_count || nextNodes.length;

  return {
    ...graph,
    path: {
      ...graph.path,
      completed_count: completedCount,
      in_progress_count: inProgressCount,
      completion_rate: nodeCount > 0 ? completedCount / nodeCount : 0,
    },
    nodes: nextNodes,
    recommended_node_ids: computeRecommendedNodeIds(nextNodes),
  };
}

/** 将本地进度叠加到路径摘要列表；若部分图谱已加载则结合图谱精确统计。 */
export function overlayLocalProgressOnPaths(
  paths: LearningPathSummary[],
  graphsById?: Record<string, PathGraphResponse>,
): LearningPathSummary[] {
  const store = readLocalStore();

  return paths.map((path) => {
    const cachedGraph = graphsById?.[path.id];
    if (cachedGraph) {
      const overlaidGraph = overlayLocalProgressOnGraph(cachedGraph);
      return {
        ...path,
        completed_count: overlaidGraph.path.completed_count,
        in_progress_count: overlaidGraph.path.in_progress_count,
        completion_rate: overlaidGraph.path.completion_rate,
      };
    }

    const pathRecords = store[path.id];
    if (!pathRecords) return path;

    const records = Object.values(pathRecords);
    if (records.length === 0) return path;

    const completedCount = Math.min(
      path.node_count,
      records.filter((record) => record.status === "completed").length,
    );
    const inProgressCount = Math.min(
      path.node_count,
      records.filter((record) => record.status === "in_progress").length,
    );

    return {
      ...path,
      completed_count: completedCount,
      in_progress_count: inProgressCount,
      completion_rate: path.node_count > 0 ? completedCount / path.node_count : 0,
    };
  });
}

/** 将本地节点进度与最近测验记录叠加到节点详情响应中。 */
export function overlayLocalProgressOnNodeDetail(
  pathId: string,
  detail: NodeDetailResponse,
): NodeDetailResponse {
  const store = readLocalStore();
  const record = store[pathId]?.[detail.node.id];
  if (!record) return detail;

  const mergedProgress = toNodeProgress(record);
  const seenIds = new Set<string>();
  const mergedAttempts: QuizAttemptSummary[] = [];

  for (const item of [...record.recent_attempts, ...detail.recent_attempts]) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      mergedAttempts.push(item);
    }
  }

  return {
    ...detail,
    progress: mergedProgress,
    node: {
      ...detail.node,
      progress: mergedProgress,
    },
    recent_attempts: mergedAttempts.slice(0, MAX_RECENT_ATTEMPTS),
  };
}

/** 基于当前路径列表、已加载图谱与本地存储构建学习进度总览。 */
export function buildLocalProgressOverview(
  paths: LearningPathSummary[],
  graphsById: Record<string, PathGraphResponse>,
): ProgressOverviewResponse {
  const store = readLocalStore();
  const mergedPaths = overlayLocalProgressOnPaths(paths, graphsById);

  const totalNodes = mergedPaths.reduce((sum, item) => sum + item.node_count, 0);
  const completedNodes = mergedPaths.reduce(
    (sum, item) => sum + item.completed_count,
    0,
  );
  const inProgressNodes = mergedPaths.reduce(
    (sum, item) => sum + item.in_progress_count,
    0,
  );

  let scoreSum = 0;
  let scoreCount = 0;
  for (const pathRecords of Object.values(store)) {
    for (const record of Object.values(pathRecords)) {
      for (const attempt of record.recent_attempts) {
        if (typeof attempt.score === "number" && Number.isFinite(attempt.score)) {
          scoreSum += attempt.score;
          scoreCount += 1;
        }
      }
    }
  }

  const orderedPaths = [...mergedPaths].sort((a, b) => {
    const aStarted =
      a.in_progress_count > 0 ||
      (a.completed_count > 0 && a.completed_count < a.node_count);
    const bStarted =
      b.in_progress_count > 0 ||
      (b.completed_count > 0 && b.completed_count < b.node_count);
    if (aStarted === bStarted) return 0;
    return aStarted ? -1 : 1;
  });

  const nextRecommended: NextRecommendedItem[] = [];
  const seenKeys = new Set<string>();

  for (const path of orderedPaths) {
    if (nextRecommended.length >= 5) break;
    const rawGraph = graphsById[path.id];
    if (!rawGraph) continue;

    const overlaidGraph = overlayLocalProgressOnGraph(rawGraph);
    const nodeById = new Map(overlaidGraph.nodes.map((node) => [node.id, node]));

    const candidateIds =
      overlaidGraph.recommended_node_ids.length > 0
        ? overlaidGraph.recommended_node_ids
        : [...overlaidGraph.nodes]
            .sort((a, b) => a.stage_order - b.stage_order)
            .filter(
              (node) =>
                node.progress.status !== "completed" &&
                node.progress.status !== "skipped",
            )
            .slice(0, 3)
            .map((node) => node.id);

    for (const nodeId of candidateIds) {
      if (nextRecommended.length >= 5) break;
      const node = nodeById.get(nodeId);
      if (!node) continue;
      const key = `${path.id}:${node.id}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      nextRecommended.push({
        path_id: path.id,
        path_title: path.title,
        node_id: node.id,
        node_title: node.title,
        stage: node.stage,
        estimated_minutes: node.estimated_minutes,
      });
    }
  }

  return {
    total_nodes: totalNodes,
    completed_nodes: completedNodes,
    in_progress_nodes: inProgressNodes,
    completion_rate: totalNodes > 0 ? completedNodes / totalNodes : 0,
    average_quiz_score:
      scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 10) / 10 : null,
    paths: mergedPaths,
    next_recommended: nextRecommended,
  };
}

/** 收集所有非默认空白的本地节点记录，用于登录后同步上云。 */
export function collectLocalRecordsForSync(): LocalProgressSyncItem[] {
  const store = readLocalStore();
  const items: LocalProgressSyncItem[] = [];

  for (const [pathId, pathRecords] of Object.entries(store)) {
    for (const [nodeId, record] of Object.entries(pathRecords)) {
      if (!isSyncableRecord(record)) continue;
      items.push({
        path_id: pathId,
        node_id: nodeId,
        status: record.status,
        notes: record.notes,
        submission_url: record.submission_url,
        best_quiz_score: record.best_quiz_score,
        quiz_attempts_count: record.quiz_attempts_count,
      });
    }
  }

  return items;
}

/** 检查是否存在待同步上云的本地学习进度。 */
export function hasUnsyncedLocalProgress(): boolean {
  return collectLocalRecordsForSync().length > 0;
}

/** 清空浏览器本地学习进度缓存（通常在成功合并上云后调用）。 */
export function clearLocalLearnProgress(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
