import { create } from "zustand";

import {
  fetchLearningNodeDetail,
  fetchLearningPathGraph,
  fetchLearningPaths,
  fetchProgressOverview,
  updateNodeProgress,
} from "../lib/api";
import type {
  LearningPathSummary,
  NodeDetailResponse,
  PathGraphResponse,
  ProgressOverviewResponse,
  ProgressUpdatePayload,
  ProgressUpdateResponse,
  TutorMessage,
} from "../lib/types";

let graphRequestSeq = 0;
let nodeRequestSeq = 0;

function extractErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "请求失败，请稍后重试";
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
  paths: LearningPathSummary[];
  activePathId: string | null;
  graph: PathGraphResponse | null;
  selectedNodeId: string | null;
  nodeDetail: NodeDetailResponse | null;
  overview: ProgressOverviewResponse | null;
  stageFilter: string;
  loadingPaths: boolean;
  loadingGraph: boolean;
  loadingNode: boolean;
  savingProgress: boolean;
  error: string | null;
  overviewOpen: boolean;

  loadPaths: () => Promise<void>;
  selectPath: (pathId: string) => Promise<void>;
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
  clearError: () => void;
}

export const useLearnStore = create<LearnStoreState>((set, get) => ({
  paths: [],
  activePathId: null,
  graph: null,
  selectedNodeId: null,
  nodeDetail: null,
  overview: null,
  stageFilter: "all",
  loadingPaths: false,
  loadingGraph: false,
  loadingNode: false,
  savingProgress: false,
  error: null,
  overviewOpen: false,

  clearError: () => set({ error: null }),

  loadPaths: async () => {
    set({ loadingPaths: true, error: null });
    try {
      const paths = await fetchLearningPaths();
      set({ paths, loadingPaths: false });

      const currentPathId = get().activePathId;
      if (paths.length > 0 && (!currentPathId || !paths.some((p) => p.id === currentPathId))) {
        await get().selectPath(paths[0].id);
      }
    } catch (error) {
      set({ loadingPaths: false, error: extractErrorMessage(error) });
    }
  },

  selectPath: async (pathId) => {
    const requestSeq = ++graphRequestSeq;
    nodeRequestSeq += 1;
    set({
      activePathId: pathId,
      loadingGraph: true,
      loadingNode: false,
      error: null,
      stageFilter: "all",
      selectedNodeId: null,
      nodeDetail: null,
    });

    try {
      const graph = await fetchLearningPathGraph(pathId);
      if (requestSeq !== graphRequestSeq || get().activePathId !== pathId) return;

      set((state) => ({
        graph,
        loadingGraph: false,
        paths: state.paths.some((p) => p.id === graph.path.id)
          ? state.paths.map((p) => (p.id === graph.path.id ? graph.path : p))
          : state.paths,
      }));

      const initialNodeId =
        graph.recommended_node_ids[0] ?? graph.nodes[0]?.id ?? null;
      if (initialNodeId && get().selectedNodeId === null) {
        await get().selectNode(initialNodeId);
      }
    } catch (error) {
      if (requestSeq !== graphRequestSeq) return;
      set({ loadingGraph: false, error: extractErrorMessage(error) });
    }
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
      const nodeDetail = await fetchLearningNodeDetail(pathId, nodeId);
      if (
        requestSeq !== nodeRequestSeq ||
        get().activePathId !== pathId ||
        get().selectedNodeId !== nodeId
      ) {
        return;
      }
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

    set({ savingProgress: true, error: null });
    try {
      const response = await updateNodeProgress(
        resolvedPathId,
        resolvedNodeId,
        resolvedPayload,
      );

      set((state) => {
        const nextNodes =
          state.graph && state.graph.path.id === resolvedPathId
            ? state.graph.nodes.map((node) =>
                node.id === resolvedNodeId
                  ? { ...node, progress: response.progress }
                  : node,
              )
            : null;
        const completedSet = nextNodes
          ? new Set(
              nextNodes
                .filter((node) => node.progress.status === "completed")
                .map((node) => node.id),
            )
          : null;
        const nextRecommendedIds =
          nextNodes && completedSet
            ? nextNodes
                .filter(
                  (node) =>
                    node.progress.status !== "completed" &&
                    node.progress.status !== "skipped" &&
                    node.prerequisites.every((prereq) => completedSet.has(prereq)),
                )
                .slice(0, 3)
                .map((node) => node.id)
            : [];

        return {
          savingProgress: false,
          paths: state.paths.map((item) =>
            item.id === response.path_summary.id ? response.path_summary : item,
          ),
          graph:
            state.graph && state.graph.path.id === resolvedPathId && nextNodes
              ? {
                  ...state.graph,
                  path: response.path_summary,
                  nodes: nextNodes,
                  recommended_node_ids: nextRecommendedIds,
                }
              : state.graph,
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
      const nodeDetail = await fetchLearningNodeDetail(pathId, nodeId);
      if (
        requestSeq !== nodeRequestSeq ||
        get().activePathId !== pathId ||
        get().selectedNodeId !== nodeId
      ) {
        return;
      }

      set((state) => ({
        nodeDetail,
        graph:
          state.graph && state.graph.path.id === pathId
            ? {
                ...state.graph,
                nodes: state.graph.nodes.map((node) =>
                  node.id === nodeId ? { ...node, progress: nodeDetail.progress } : node,
                ),
              }
            : state.graph,
      }));
    } catch (error) {
      set({ error: extractErrorMessage(error) });
    }
  },
}));
