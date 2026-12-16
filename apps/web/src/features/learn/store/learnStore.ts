import { create } from "zustand";

import {
  fetchLearningNodeDetail,
  fetchLearningPathGraph,
  fetchLearningPaths,
  fetchProgressOverview,
  isLearnUserAuthenticated,
  syncLocalLearnProgress,
  updateNodeProgress,
} from "../lib/api";
import {
  buildLocalProgressOverview,
  clearLocalLearnProgress,
  collectLocalRecordsForSync,
  overlayLocalProgressOnGraph,
  overlayLocalProgressOnNodeDetail,
  overlayLocalProgressOnPaths,
  saveLocalNodeProgressUpdate,
} from "../lib/localLearnProgress";
import type {
  LearningNodeSummary,
  LearningPathSummary,
  NodeDetailResponse,
  NodeProgress,
  PathGraphResponse,
  ProgressOverviewResponse,
  ProgressUpdatePayload,
  ProgressUpdateResponse,
  TutorMessage,
} from "../lib/types";

export type LearnViewMode = "world_map" | "classic_dag";

let graphRequestSeq = 0;
let nodeRequestSeq = 0;
let worldGraphsRequestSeq = 0;
let worldNodeRequestSeq = 0;
let mutationSeqCounter = 0;
let activeSyncPromise: Promise<number> | null = null;
const pathMutationSeq = new Map<string, number>();

function markPathMutated(pathId: string): void {
  mutationSeqCounter += 1;
  pathMutationSeq.set(pathId, mutationSeqCounter);
}

function extractErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "请求失败，请稍后重试";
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

function applyNodeProgressToGraph(
  graph: PathGraphResponse,
  nodeId: string,
  progress: NodeProgress,
  pathSummary?: LearningPathSummary,
): PathGraphResponse {
  const nextNodes = graph.nodes.map((node) =>
    node.id === nodeId ? { ...node, progress } : node,
  );
  if (pathSummary) {
    return {
      ...graph,
      path: pathSummary,
      nodes: nextNodes,
      recommended_node_ids: computeRecommendedNodeIds(nextNodes),
    };
  }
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

function applyProgressUpdateToOverview(
  overview: ProgressOverviewResponse | null,
  updatedPath: LearningPathSummary,
): ProgressOverviewResponse | null {
  if (!overview) return null;
  const nextPaths = overview.paths.map((item) =>
    item.id === updatedPath.id ? updatedPath : item,
  );
  const totalNodes = nextPaths.reduce((sum, item) => sum + item.node_count, 0);
  const completedNodes = nextPaths.reduce((sum, item) => sum + item.completed_count, 0);
  const inProgressNodes = nextPaths.reduce((sum, item) => sum + item.in_progress_count, 0);
  return {
    ...overview,
    total_nodes: totalNodes,
    completed_nodes: completedNodes,
    in_progress_nodes: inProgressNodes,
    completion_rate: totalNodes > 0 ? completedNodes / totalNodes : 0,
    paths: nextPaths,
  };
}

export interface LearnStoreState {
  viewMode: LearnViewMode;
  paths: LearningPathSummary[];
  activePathId: string | null;
  graph: PathGraphResponse | null;
  worldGraphs: Record<string, PathGraphResponse>;
  selectedNodeId: string | null;
  nodeDetail: NodeDetailResponse | null;
  overview: ProgressOverviewResponse | null;
  stageFilter: string;
  loadingPaths: boolean;
  loadingGraph: boolean;
  loadingWorldGraphs: boolean;
  loadingNode: boolean;
  savingProgress: boolean;
  syncingLocalProgress: boolean;
  error: string | null;
  overviewOpen: boolean;

  setViewMode: (mode: LearnViewMode) => void;
  loadPaths: () => Promise<void>;
  loadWorldGraphs: () => Promise<void>;
  selectPath: (pathId: string, options?: { autoSelectNode?: boolean }) => Promise<void>;
  selectWorldNode: (pathId: string, nodeId: string) => Promise<void>;
  selectNode: (nodeId: string | null) => Promise<void>;
  setStageFilter: (stage: string) => void;
  saveNodeProgress: {
    (payload: ProgressUpdatePayload): Promise<ProgressUpdateResponse | void>;
    (nodeId: string, payload: ProgressUpdatePayload): Promise<ProgressUpdateResponse | void>;
    (
      pathId: string,
      nodeId: string,
      payload: ProgressUpdatePayload,
    ): Promise<ProgressUpdateResponse | void>;
  };
  loadOverview: () => Promise<void>;
  setOverviewOpen: (open: boolean) => void;
  appendTutorMessage: (message: TutorMessage) => void;
  clearTutorMessages: () => void;
  refreshSelectedNode: () => Promise<void>;
  syncLocalProgressToCloud: () => Promise<number>;
  reloadForAuthChange: () => Promise<void>;
  clearError: () => void;
}

export const useLearnStore = create<LearnStoreState>((set, get) => {
  const reloadLearnDataSnapshot = async (): Promise<void> => {
    const currentPathId = get().activePathId;
    const currentNodeId = get().selectedNodeId;
    set({ worldGraphs: {}, graph: null, overview: null });
    await get().loadPaths();
    if (currentPathId && get().paths.some((item) => item.id === currentPathId)) {
      await get().selectPath(currentPathId, { autoSelectNode: false });
    }
    await get().loadOverview();
    if (currentNodeId && get().activePathId) {
      await get().selectNode(currentNodeId);
    }
  };

  return {
    viewMode: "world_map",
    paths: [],
    activePathId: null,
    graph: null,
    worldGraphs: {},
    selectedNodeId: null,
    nodeDetail: null,
    overview: null,
    stageFilter: "all",
    loadingPaths: false,
    loadingGraph: false,
    loadingWorldGraphs: false,
    loadingNode: false,
    savingProgress: false,
    syncingLocalProgress: false,
    error: null,
    overviewOpen: false,

  clearError: () => set({ error: null }),

  setViewMode: (mode) => {
    set({ viewMode: mode });
    if (mode === "classic_dag" && get().selectedNodeId === null) {
      const currentGraph = get().graph;
      if (currentGraph) {
        const initialId =
          currentGraph.recommended_node_ids[0] ?? currentGraph.nodes[0]?.id ?? null;
        if (initialId) {
          void get().selectNode(initialId);
        }
      }
    }
  },

  loadPaths: async () => {
    set({ loadingPaths: true, error: null });
    try {
      const rawPaths = await fetchLearningPaths();
      const paths = isLearnUserAuthenticated()
        ? rawPaths
        : overlayLocalProgressOnPaths(rawPaths, get().worldGraphs);
      set({ paths, loadingPaths: false });

      if (paths.length > 0) {
        void get().loadWorldGraphs();
      }

      const currentPathId = get().activePathId;
      if (paths.length > 0 && (!currentPathId || !paths.some((p) => p.id === currentPathId))) {
        await get().selectPath(paths[0].id);
      }
    } catch (error) {
      set({ loadingPaths: false, error: extractErrorMessage(error) });
    }
  },

  loadWorldGraphs: async () => {
    const paths = get().paths;
    if (paths.length === 0) {
      set({ worldGraphs: {}, loadingWorldGraphs: false });
      return;
    }

    const requestSeq = ++worldGraphsRequestSeq;
    const startMutationSeq = mutationSeqCounter;
    set({ loadingWorldGraphs: true });

    const results = await Promise.allSettled(
      paths.map((path) => fetchLearningPathGraph(path.id)),
    );

    if (requestSeq !== worldGraphsRequestSeq) return;

    const authenticated = isLearnUserAuthenticated();

    set((state) => {
      const nextWorldGraphs: Record<string, PathGraphResponse> = {
        ...state.worldGraphs,
      };
      const updatedPathMap = new Map<string, LearningPathSummary>();

      for (const result of results) {
        if (result.status !== "fulfilled") continue;
        const graphData = authenticated
          ? result.value
          : overlayLocalProgressOnGraph(result.value);
        const mutatedSeq = pathMutationSeq.get(graphData.path.id) ?? 0;
        if (mutatedSeq > startMutationSeq) continue;

        nextWorldGraphs[graphData.path.id] = graphData;
        updatedPathMap.set(graphData.path.id, graphData.path);
      }

      const activeId = state.activePathId;
      const syncedActiveGraph =
        activeId && nextWorldGraphs[activeId] ? nextWorldGraphs[activeId] : state.graph;

      const nextPaths =
        updatedPathMap.size > 0
          ? state.paths.map((p) => updatedPathMap.get(p.id) ?? p)
          : state.paths;

      return {
        worldGraphs: nextWorldGraphs,
        loadingWorldGraphs: false,
        graph: syncedActiveGraph,
        paths: nextPaths,
        overview:
          !authenticated && state.overview
            ? buildLocalProgressOverview(nextPaths, nextWorldGraphs)
            : state.overview,
      };
    });
  },

  selectPath: async (pathId, options) => {
    const requestSeq = ++graphRequestSeq;
    const startMutationSeq = mutationSeqCounter;
    nodeRequestSeq += 1;

    const existingCached = get().worldGraphs[pathId];
    const cachedGraph =
      existingCached && existingCached.path.id === pathId ? existingCached : null;
    const shouldAutoSelectNow =
      options?.autoSelectNode ?? get().viewMode === "classic_dag";

    set({
      activePathId: pathId,
      graph: cachedGraph,
      loadingGraph: !cachedGraph,
      loadingNode: false,
      error: null,
      stageFilter: "all",
      selectedNodeId: null,
      nodeDetail: null,
    });

    if (cachedGraph && shouldAutoSelectNow) {
      const initialCachedNodeId =
        cachedGraph.recommended_node_ids[0] ?? cachedGraph.nodes[0]?.id ?? null;
      if (initialCachedNodeId && get().selectedNodeId === null) {
        void get().selectNode(initialCachedNodeId);
      }
    }

    try {
      const rawGraph = await fetchLearningPathGraph(pathId);
      if (requestSeq !== graphRequestSeq || get().activePathId !== pathId) return;

      const mutatedSeq = pathMutationSeq.get(pathId) ?? 0;
      if (mutatedSeq > startMutationSeq) {
        set({ loadingGraph: false });
        return;
      }

      const graph = isLearnUserAuthenticated()
        ? rawGraph
        : overlayLocalProgressOnGraph(rawGraph);

      set((state) => ({
        graph,
        loadingGraph: false,
        worldGraphs: {
          ...state.worldGraphs,
          [graph.path.id]: graph,
        },
        paths: state.paths.some((p) => p.id === graph.path.id)
          ? state.paths.map((p) => (p.id === graph.path.id ? graph.path : p))
          : state.paths,
      }));

      const shouldAutoSelect =
        options?.autoSelectNode ?? get().viewMode === "classic_dag";
      if (shouldAutoSelect) {
        const initialNodeId =
          graph.recommended_node_ids[0] ?? graph.nodes[0]?.id ?? null;
        if (initialNodeId && get().selectedNodeId === null) {
          await get().selectNode(initialNodeId);
        }
      }
    } catch (error) {
      if (requestSeq !== graphRequestSeq) return;
      if (cachedGraph) {
        set({ loadingGraph: false });
      } else {
        set({ loadingGraph: false, error: extractErrorMessage(error) });
      }
    }
  },

  selectWorldNode: async (pathId, nodeId) => {
    const selectSeq = ++worldNodeRequestSeq;
    const needsPathSwitch =
      pathId !== get().activePathId ||
      !get().graph ||
      get().graph?.path.id !== pathId;

    if (needsPathSwitch) {
      const cached = get().worldGraphs[pathId];
      const hasCachedGraph = Boolean(cached && cached.path.id === pathId);
      if (hasCachedGraph) {
        void get().selectPath(pathId, { autoSelectNode: false });
      } else {
        await get().selectPath(pathId, { autoSelectNode: false });
      }
    }

    if (
      selectSeq !== worldNodeRequestSeq ||
      get().activePathId !== pathId ||
      get().graph?.path.id !== pathId
    ) {
      return;
    }

    await get().selectNode(nodeId);
  },

  selectNode: async (nodeId) => {
    if (!nodeId) {
      nodeRequestSeq += 1;
      set({ selectedNodeId: null, nodeDetail: null, loadingNode: false });
      return;
    }

    const pathId = get().activePathId;
    const requestSeq = ++nodeRequestSeq;
    set({ selectedNodeId: nodeId, loadingNode: Boolean(pathId), error: null });
    if (!pathId) return;

    try {
      const rawDetail = await fetchLearningNodeDetail(pathId, nodeId);
      if (
        requestSeq !== nodeRequestSeq ||
        get().activePathId !== pathId ||
        get().selectedNodeId !== nodeId
      ) {
        return;
      }
      const nodeDetail = isLearnUserAuthenticated()
        ? rawDetail
        : overlayLocalProgressOnNodeDetail(pathId, rawDetail);
      set({ nodeDetail, loadingNode: false });
    } catch (error) {
      if (requestSeq !== nodeRequestSeq) return;
      set({ loadingNode: false, error: extractErrorMessage(error) });
    }
  },

  setStageFilter: (stage) => set({ stageFilter: stage || "all" }),

  saveNodeProgress: async (
    arg1: string | ProgressUpdatePayload,
    arg2?: string | ProgressUpdatePayload,
    arg3?: ProgressUpdatePayload,
  ) => {
    let resolvedPathId: string | null = null;
    let resolvedNodeId: string | null = null;
    let resolvedPayload: ProgressUpdatePayload | undefined;

    if (typeof arg1 === "string") {
      if (typeof arg2 === "string" && arg3) {
        resolvedPathId = arg1;
        resolvedNodeId = arg2;
        resolvedPayload = arg3;
      } else if (arg2 && typeof arg2 === "object") {
        resolvedPathId = get().activePathId;
        resolvedNodeId = arg1;
        resolvedPayload = arg2;
      }
    } else {
      resolvedPathId = get().activePathId;
      resolvedNodeId = get().selectedNodeId ?? get().nodeDetail?.node.id ?? null;
      resolvedPayload = arg1;
    }

    if (!resolvedPathId || !resolvedNodeId || !resolvedPayload) return;

    if (!isLearnUserAuthenticated()) {
      const progress = saveLocalNodeProgressUpdate(
        resolvedPathId,
        resolvedNodeId,
        resolvedPayload,
      );
      markPathMutated(resolvedPathId);

      let resolvedPathSummary: LearningPathSummary | undefined;

      set((state) => {
        const nextGraph =
          state.graph && state.graph.path.id === resolvedPathId
            ? applyNodeProgressToGraph(state.graph, resolvedNodeId, progress)
            : state.graph;

        const existingWorldGraph = state.worldGraphs[resolvedPathId];
        const nextWorldGraph = existingWorldGraph
          ? applyNodeProgressToGraph(existingWorldGraph, resolvedNodeId, progress)
          : undefined;
        const nextWorldGraphs = nextWorldGraph
          ? { ...state.worldGraphs, [resolvedPathId]: nextWorldGraph }
          : state.worldGraphs;

        const nextPaths = overlayLocalProgressOnPaths(state.paths, nextWorldGraphs);
        resolvedPathSummary =
          nextWorldGraph?.path ??
          nextGraph?.path ??
          nextPaths.find((item) => item.id === resolvedPathId);

        return {
          savingProgress: false,
          error: null,
          paths: nextPaths,
          graph: nextGraph,
          worldGraphs: nextWorldGraphs,
          nodeDetail:
            state.nodeDetail && state.nodeDetail.node.id === resolvedNodeId
              ? {
                  ...state.nodeDetail,
                  progress,
                  node: {
                    ...state.nodeDetail.node,
                    progress,
                  },
                }
              : state.nodeDetail,
          overview: state.overview
            ? buildLocalProgressOverview(nextPaths, nextWorldGraphs)
            : null,
        };
      });

      const fallbackSummary: LearningPathSummary = resolvedPathSummary ?? {
        id: resolvedPathId,
        title: "",
        subtitle: "",
        track: "core",
        level: "",
        estimated_hours: 0,
        tags: [],
        accent_color: "",
        summary: "",
        node_count: 0,
        completed_count: progress.status === "completed" ? 1 : 0,
        in_progress_count: progress.status === "in_progress" ? 1 : 0,
        completion_rate: 0,
      };

      return {
        progress,
        path_summary: fallbackSummary,
      };
    }

    set({ savingProgress: true, error: null });
    try {
      const response = await updateNodeProgress(
        resolvedPathId,
        resolvedNodeId,
        resolvedPayload,
      );

      markPathMutated(resolvedPathId);

      set((state) => {
        const nextGraph =
          state.graph && state.graph.path.id === resolvedPathId
            ? applyNodeProgressToGraph(
                state.graph,
                resolvedNodeId,
                response.progress,
                response.path_summary,
              )
            : state.graph;

        const existingWorldGraph = state.worldGraphs[resolvedPathId];
        const nextWorldGraphs = existingWorldGraph
          ? {
              ...state.worldGraphs,
              [resolvedPathId]: applyNodeProgressToGraph(
                existingWorldGraph,
                resolvedNodeId,
                response.progress,
                response.path_summary,
              ),
            }
          : state.worldGraphs;

        return {
          savingProgress: false,
          paths: state.paths.map((item) =>
            item.id === response.path_summary.id ? response.path_summary : item,
          ),
          graph: nextGraph,
          worldGraphs: nextWorldGraphs,
          nodeDetail:
            state.nodeDetail && state.nodeDetail.node.id === resolvedNodeId
              ? {
                  ...state.nodeDetail,
                  progress: response.progress,
                  node: {
                    ...state.nodeDetail.node,
                    progress: response.progress,
                  },
                }
              : state.nodeDetail,
          overview: applyProgressUpdateToOverview(state.overview, response.path_summary),
        };
      });

      return response;
    } catch (error) {
      set({ savingProgress: false, error: extractErrorMessage(error) });
      throw error;
    }
  },

  loadOverview: async () => {
    try {
      if (!isLearnUserAuthenticated()) {
        let currentPaths = get().paths;
        const currentWorldGraphs = get().worldGraphs;
        if (currentPaths.length === 0) {
          const rawPaths = await fetchLearningPaths();
          currentPaths = overlayLocalProgressOnPaths(rawPaths, currentWorldGraphs);
          set({ paths: currentPaths });
        } else {
          currentPaths = overlayLocalProgressOnPaths(currentPaths, currentWorldGraphs);
        }
        const overview = buildLocalProgressOverview(currentPaths, currentWorldGraphs);
        set({ overview });
        return;
      }
      const overview = await fetchProgressOverview();
      set({ overview });
    } catch (error) {
      set({ error: extractErrorMessage(error) });
    }
  },

  setOverviewOpen: (open) => {
    set({ overviewOpen: open });
    if (open) {
      void get().loadOverview();
    }
  },

  appendTutorMessage: (message) =>
    set((state) => {
      if (!state.nodeDetail) return state;
      const exists = state.nodeDetail.tutor_messages.some((item) => item.id === message.id);
      const nextMessages = exists
        ? state.nodeDetail.tutor_messages.map((item) =>
            item.id === message.id ? message : item,
          )
        : [...state.nodeDetail.tutor_messages, message];
      return {
        nodeDetail: {
          ...state.nodeDetail,
          tutor_messages: nextMessages,
        },
      };
    }),

  clearTutorMessages: () =>
    set((state) => {
      if (!state.nodeDetail) return state;
      return {
        nodeDetail: {
          ...state.nodeDetail,
          tutor_messages: [],
        },
      };
    }),

  refreshSelectedNode: async () => {
    const pathId = get().activePathId;
    const nodeId = get().selectedNodeId;
    if (!pathId || !nodeId) return;

    const requestSeq = ++nodeRequestSeq;
    try {
      const authenticated = isLearnUserAuthenticated();
      let resolvedDetail: NodeDetailResponse;

      if (!authenticated) {
        const currentDetail = get().nodeDetail;
        if (currentDetail && currentDetail.node.id === nodeId) {
          resolvedDetail = overlayLocalProgressOnNodeDetail(pathId, currentDetail);
        } else {
          const rawDetail = await fetchLearningNodeDetail(pathId, nodeId);
          if (
            requestSeq !== nodeRequestSeq ||
            get().activePathId !== pathId ||
            get().selectedNodeId !== nodeId
          ) {
            return;
          }
          resolvedDetail = overlayLocalProgressOnNodeDetail(pathId, rawDetail);
        }
      } else {
        resolvedDetail = await fetchLearningNodeDetail(pathId, nodeId);
        if (
          requestSeq !== nodeRequestSeq ||
          get().activePathId !== pathId ||
          get().selectedNodeId !== nodeId
        ) {
          return;
        }
      }

      markPathMutated(pathId);

      set((state) => {
        const nextGraph =
          state.graph && state.graph.path.id === pathId
            ? applyNodeProgressToGraph(state.graph, nodeId, resolvedDetail.progress)
            : state.graph;

        const existingWorldGraph = state.worldGraphs[pathId];
        const nextWorldGraph = existingWorldGraph
          ? applyNodeProgressToGraph(
              existingWorldGraph,
              nodeId,
              resolvedDetail.progress,
            )
          : undefined;
        const nextWorldGraphs = nextWorldGraph
          ? { ...state.worldGraphs, [pathId]: nextWorldGraph }
          : state.worldGraphs;

        const syncedPathSummary = nextWorldGraph?.path ?? nextGraph?.path;
        const nextPaths = authenticated
          ? syncedPathSummary
            ? state.paths.map((item) =>
                item.id === syncedPathSummary.id ? syncedPathSummary : item,
              )
            : state.paths
          : overlayLocalProgressOnPaths(state.paths, nextWorldGraphs);

        const nextOverview = authenticated
          ? syncedPathSummary
            ? applyProgressUpdateToOverview(state.overview, syncedPathSummary)
            : state.overview
          : state.overview
            ? buildLocalProgressOverview(nextPaths, nextWorldGraphs)
            : null;

        return {
          nodeDetail: resolvedDetail,
          graph: nextGraph,
          worldGraphs: nextWorldGraphs,
          paths: nextPaths,
          overview: nextOverview,
        };
      });
    } catch (error) {
      set({ error: extractErrorMessage(error) });
    }
  },

  syncLocalProgressToCloud: async () => {
    if (activeSyncPromise) {
      return activeSyncPromise;
    }
    if (!isLearnUserAuthenticated()) {
      return 0;
    }
    const items = collectLocalRecordsForSync();
    if (items.length === 0) {
      return 0;
    }

    const run = async (): Promise<number> => {
      set({ syncingLocalProgress: true, error: null });
      try {
        const res = await syncLocalLearnProgress(items);
        clearLocalLearnProgress();
        await reloadLearnDataSnapshot();
        return res.synced_count;
      } catch (error) {
        // 同步失败时保留本地记录不丢失，并记录合理错误信息
        set({ error: extractErrorMessage(error) });
        return 0;
      } finally {
        activeSyncPromise = null;
        set({ syncingLocalProgress: false });
      }
    };

    activeSyncPromise = run();
    return activeSyncPromise;
  },

  reloadForAuthChange: async () => {
    if (isLearnUserAuthenticated()) {
      const syncedCount = await get().syncLocalProgressToCloud();
      if (syncedCount > 0) {
        return;
      }
    }
    await reloadLearnDataSnapshot();
  },
  };
});
