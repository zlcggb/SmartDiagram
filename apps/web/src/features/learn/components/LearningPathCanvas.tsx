import { memo, useEffect, useMemo, useRef } from 'react';
import dagre from 'dagre';
import {
  CheckCircle2,
  Circle,
  Flag,
  PlayCircle,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import type {
  LearningNodeSummary,
  NodeStatus,
  PathEdge,
  PathGraphResponse,
} from '../lib/types';

export interface LearningPathCanvasProps {
  graph: PathGraphResponse;
  selectedNodeId: string | null;
  stageFilter: string;
  onSelectNode: (nodeId: string | null) => void;
}

interface LearningNodeCardData {
  node: LearningNodeSummary;
  index: number;
  isRecommended: boolean;
  isDimmed: boolean;
  isMutedByBranch: boolean;
  isSelected: boolean;
  isOnActiveCircuit: boolean;
  accentColor: string;
}

const NODE_WIDTH = 244;
const NODE_HEIGHT = 76;

function extractStageCode(stage: string, stageOrder: number): string {
  const match = stage.match(/L\d+/i);
  return match ? match[0].toUpperCase() : `L${stageOrder}`;
}

interface ActiveCircuit {
  nodeIds: Set<string>;
  edgePairs: Set<string>;
}

/**
 * 计算从起点经选中节点贯通至该路终局的完整电路。
 * - 向上回溯全部前置节点直达起点；
 * - 向下仅在单出边链路上延展到底；若选中位于公共主干且遇到分叉口，只点亮主干至分叉口与其直接分支入口，避免强偏某一路。
 */
function computeActiveCircuit(
  selectedNodeId: string | null,
  edges: PathEdge[],
): ActiveCircuit | null {
  if (!selectedNodeId) return null;

  const parentsMap = new Map<string, string[]>();
  const childrenMap = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.source === edge.target) continue;
    const pList = parentsMap.get(edge.target) ?? [];
    pList.push(edge.source);
    parentsMap.set(edge.target, pList);

    const cList = childrenMap.get(edge.source) ?? [];
    cList.push(edge.target);
    childrenMap.set(edge.source, cList);
  }

  const activeNodes = new Set<string>([selectedNodeId]);
  const activeEdges = new Set<string>();

  // 1. 向上回溯祖先链路直达起点
  const upQueue = [selectedNodeId];
  const upVisited = new Set<string>([selectedNodeId]);
  while (upQueue.length > 0) {
    const cur = upQueue.shift()!;
    for (const parent of parentsMap.get(cur) ?? []) {
      activeEdges.add(`${parent}->${cur}`);
      activeNodes.add(parent);
      if (!upVisited.has(parent)) {
        upVisited.add(parent);
        upQueue.push(parent);
      }
    }
  }

  // 2. 向下沿单线延展至分叉口或分支终局
  const downQueue = [selectedNodeId];
  const downVisited = new Set<string>([selectedNodeId]);
  while (downQueue.length > 0) {
    const cur = downQueue.shift()!;
    const children = childrenMap.get(cur) ?? [];
    if (children.length === 1) {
      const next = children[0];
      activeEdges.add(`${cur}->${next}`);
      activeNodes.add(next);
      if (!downVisited.has(next)) {
        downVisited.add(next);
        downQueue.push(next);
      }
    } else if (children.length > 1) {
      // 停在分叉入口：仅高亮两条直出分支箭头，引导选择具体支路
      for (const next of children) {
        activeEdges.add(`${cur}->${next}`);
        activeNodes.add(next);
      }
    }
  }

  return { nodeIds: activeNodes, edgePairs: activeEdges };
}

const STATUS_META: Record<
  NodeStatus,
  { label: string; dotClass: string; cardClass: string; barColor: string }
> = {
  not_started: {
    label: '未开始',
    dotClass: 'bg-slate-300',
    cardClass: 'border-slate-200/90 bg-white hover:border-slate-300',
    barColor: 'transparent',
  },
  in_progress: {
    label: '学习中',
    dotClass: 'bg-[#0071e3]',
    cardClass: 'border-[#0071e3]/45 bg-[#f4f9ff] hover:border-[#0071e3]',
    barColor: '#0071e3',
  },
  completed: {
    label: '已掌握',
    dotClass: 'bg-[#10b981]',
    cardClass: 'border-emerald-300/80 bg-emerald-50/45 hover:border-emerald-400',
    barColor: '#10b981',
  },
  skipped: {
    label: '已跳过',
    dotClass: 'bg-slate-300',
    cardClass: 'border-slate-200/70 bg-slate-50/85 text-slate-500 hover:border-slate-300',
    barColor: '#cbd5e1',
  },
};

const HIDDEN_HANDLE_STYLE: React.CSSProperties = {
  width: 6,
  height: 6,
  opacity: 0,
  border: 'none',
  background: 'transparent',
  pointerEvents: 'none',
};

function StatusIndicator({ status }: { status: NodeStatus }) {
  if (status === 'completed') {
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10b981]" aria-label="已掌握" />;
  }
  if (status === 'in_progress') {
    return <PlayCircle className="h-4 w-4 shrink-0 text-[#0071e3]" aria-label="学习中" />;
  }
  if (status === 'skipped') {
    return <SkipForward className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-label="已跳过" />;
  }
  return <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-label="未开始" />;
}

const LearningNodeCard = memo(({ data }: NodeProps<LearningNodeCardData>) => {
  const {
    node,
    index,
    isRecommended,
    isDimmed,
    isMutedByBranch,
    isSelected,
    isOnActiveCircuit,
    accentColor,
  } = data;
  const status = node.progress.status;
  const statusMeta = STATUS_META[status] ?? STATUS_META.not_started;
  const bestScore = node.progress.best_quiz_score;
  const stageCode = extractStageCode(node.stage, node.stage_order);

  const selectedRing = isSelected
    ? 'ring-2 ring-[#0071e3] border-[#0071e3] shadow-[0_8px_22px_-6px_rgba(0,113,227,0.28)]'
    : isOnActiveCircuit
      ? 'border-[#0071e3]/50 shadow-[0_4px_14px_-6px_rgba(0,113,227,0.2)]'
      : isRecommended && status !== 'completed'
        ? 'border-[#0071e3]/45 shadow-[0_6px_18px_-8px_rgba(0,113,227,0.2)]'
        : 'shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)]';

  const leftBarColor = isSelected
    ? '#0071e3'
    : status !== 'not_started'
      ? statusMeta.barColor
      : isOnActiveCircuit
        ? '#0071e3'
        : isRecommended
          ? accentColor
          : 'transparent';

  const opacityClass = isDimmed
    ? 'opacity-25 saturate-50 hover:opacity-70'
    : isMutedByBranch
      ? 'opacity-55 hover:opacity-100'
      : 'opacity-100';

  return (
    <div
      style={{ width: NODE_WIDTH, minHeight: NODE_HEIGHT }}
      className={`relative flex flex-col items-center transition-opacity duration-200 ${opacityClass}`}
    >
      <Handle type="target" position={Position.Top} style={HIDDEN_HANDLE_STYLE} isConnectable={false} />

      <div
        style={{ height: NODE_HEIGHT }}
        className={`group relative flex w-full cursor-pointer flex-col justify-center overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 hover:shadow-md ${statusMeta.cardClass} ${selectedRing}`}
      >
        {leftBarColor !== 'transparent' && (
          <span
            aria-hidden="true"
            style={{ backgroundColor: leftBarColor }}
            className="absolute inset-y-0 left-0 w-[3px]"
          />
        )}

        {/* 顶行：极简序号 + 阶段号 与 状态/下一步 */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 tabular-nums">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusMeta.dotClass}`} />
            <span>
              {String(index).padStart(2, '0')} · {stageCode}
            </span>
          </span>

          <div className="flex items-center gap-1.5">
            {bestScore !== null && bestScore !== undefined && (
              <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                {bestScore}分
              </span>
            )}
            {isRecommended && status !== 'completed' && (
              <span className="text-[11px] font-semibold text-[#0071e3]">下一步</span>
            )}
            <StatusIndicator status={status} />
          </div>
        </div>

        {/* 核心主标题：15px 清晰加粗，最多两行不强截断 */}
        <h3
          className={`mt-1 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight ${
            status === 'skipped' ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-900'
          }`}
          title={node.title}
        >
          {node.title}
        </h3>
      </div>

      {/* 分支终局成果标签：占位进入节点垂直高度，确保 fitView 自动为底边留足空间 */}
      {node.branch_outcome && (
        <div className="pointer-events-none relative mt-2 h-6 w-full shrink-0">
          <div
            className={`absolute left-1/2 top-0 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-2xs ${
              isOnActiveCircuit
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-emerald-200/80 bg-emerald-50/95 text-emerald-700'
            }`}
          >
            <Flag className="h-3 w-3 shrink-0 text-emerald-600" />
            <span>{node.branch_outcome}</span>
          </div>
        </div>
      )}

      <Handle type="source" position={Position.Bottom} style={HIDDEN_HANDLE_STYLE} isConnectable={false} />
    </div>
  );
});
LearningNodeCard.displayName = 'LearningNodeCard';

const nodeTypes = {
  learningNode: LearningNodeCard,
};

function computeDagrePositions(
  nodeIds: string[],
  edges: Array<{ source: string; target: string }>,
): Map<string, { x: number; y: number }> {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: 'TB',
    nodesep: 72,
    ranksep: 62,
    ranker: 'longest-path',
  });

  const nodeIdSet = new Set<string>();
  for (const id of nodeIds) {
    nodeIdSet.add(id);
    dagreGraph.setNode(id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  for (const edge of edges) {
    if (
      edge.source !== edge.target &&
      nodeIdSet.has(edge.source) &&
      nodeIdSet.has(edge.target)
    ) {
      dagreGraph.setEdge(edge.source, edge.target);
    }
  }

  dagre.layout(dagreGraph);

  const positions = new Map<string, { x: number; y: number }>();
  for (const id of nodeIds) {
    const layoutNode = dagreGraph.node(id);
    if (layoutNode) {
      positions.set(id, {
        x: layoutNode.x - NODE_WIDTH / 2,
        y: layoutNode.y - NODE_HEIGHT / 2,
      });
    } else {
      positions.set(id, { x: 0, y: 0 });
    }
  }
  return positions;
}

function FitViewOnChange({ layoutKey }: { layoutKey: string }) {
  const { fitView } = useReactFlow();
  const prevKeyRef = useRef<string>('');

  useEffect(() => {
    if (!layoutKey || prevKeyRef.current === layoutKey) return;
    prevKeyRef.current = layoutKey;
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.22, duration: 260, minZoom: 0.52, maxZoom: 0.96 });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [fitView, layoutKey]);

  return null;
}

export function LearningPathCanvas({
  graph,
  selectedNodeId,
  stageFilter,
  onSelectNode,
}: LearningPathCanvasProps) {
  const topologyKey = useMemo(
    () =>
      JSON.stringify({
        pathId: graph.path.id,
        nodeIds: graph.nodes.map((n) => n.id),
        edges: graph.edges.map((e) => [e.source, e.target]),
      }),
    [graph.path.id, graph.nodes, graph.edges],
  );

  const positions = useMemo(() => {
    const parsed = JSON.parse(topologyKey) as {
      nodeIds: string[];
      edges: Array<[string, string]>;
    };
    return computeDagrePositions(
      parsed.nodeIds,
      parsed.edges.map(([source, target]) => ({ source, target })),
    );
  }, [topologyKey]);

  const activeCircuit = useMemo(
    () => computeActiveCircuit(selectedNodeId, graph.edges),
    [selectedNodeId, graph.edges],
  );

  const { rfNodes, rfEdges } = useMemo(() => {
    const recommendedSet = new Set(graph.recommended_node_ids);
    const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
    const isFilteringStage = stageFilter !== 'all';

    const nodes: Node<LearningNodeCardData>[] = graph.nodes.map((node, index) => {
      const pos = positions.get(node.id) ?? { x: 0, y: 0 };
      const isDimmed = isFilteringStage && node.stage !== stageFilter;
      const isOnActiveCircuit = activeCircuit ? activeCircuit.nodeIds.has(node.id) : false;
      const isMutedByBranch = Boolean(activeCircuit) && !isOnActiveCircuit && !isDimmed;

      return {
        id: node.id,
        type: 'learningNode',
        position: pos,
        draggable: false,
        selectable: true,
        data: {
          node,
          index: index + 1,
          isRecommended: recommendedSet.has(node.id),
          isDimmed,
          isMutedByBranch,
          isSelected: selectedNodeId === node.id,
          isOnActiveCircuit,
          accentColor: graph.path.accent_color || '#0071e3',
        },
      };
    });

    const edges: Edge[] = graph.edges
      .filter((e) => e.source !== e.target && nodeById.has(e.source) && nodeById.has(e.target))
      .map((edge) => {
        const src = nodeById.get(edge.source)!;
        const tgt = nodeById.get(edge.target)!;
        const edgePairKey = `${edge.source}->${edge.target}`;
        const onCircuit = activeCircuit ? activeCircuit.edgePairs.has(edgePairKey) : false;
        const mutedByCircuit = Boolean(activeCircuit) && !onCircuit;
        const bothCompleted =
          src.progress.status === 'completed' && tgt.progress.status === 'completed';
        const leadsToActive =
          src.progress.status === 'completed' &&
          (tgt.progress.status === 'in_progress' || recommendedSet.has(tgt.id));
        const dimmedByStage =
          isFilteringStage && src.stage !== stageFilter && tgt.stage !== stageFilter;

        const stroke = onCircuit
          ? '#0071e3'
          : mutedByCircuit
            ? '#cbd5e1'
            : bothCompleted
              ? '#10b981'
              : leadsToActive
                ? '#3b82f6'
                : '#cbd5e1';

        const opacity = dimmedByStage ? 0.16 : mutedByCircuit ? 0.35 : 0.95;

        const labelText = edge.label || tgt.branch_label || undefined;

        return {
          id: edge.id || edgePairKey,
          source: edge.source,
          target: edge.target,
          type: 'smoothstep',
          animated: (onCircuit || leadsToActive) && !dimmedByStage && !mutedByCircuit,
          label: labelText,
          labelShowBg: Boolean(labelText),
          labelBgPadding: [8, 4] as [number, number],
          labelBgBorderRadius: 999,
          labelStyle: labelText
            ? {
                fontSize: 11,
                fontWeight: 600,
                fill: onCircuit ? '#0071e3' : '#475569',
              }
            : undefined,
          labelBgStyle: labelText
            ? {
                fill: '#ffffff',
                fillOpacity: 0.96,
                stroke: onCircuit ? '#0071e3' : '#cbd5e1',
                strokeWidth: onCircuit ? 1.4 : 1,
              }
            : undefined,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 15,
            height: 15,
            color: stroke,
          },
          style: {
            stroke,
            strokeWidth: onCircuit ? 2.4 : bothCompleted || leadsToActive ? 1.8 : 1.4,
            opacity,
            transition: 'stroke 0.2s ease, opacity 0.2s ease',
          },
        };
      });

    return { rfNodes: nodes, rfEdges: edges };
  }, [graph, positions, activeCircuit, selectedNodeId, stageFilter]);

  return (
    <div className="flex h-full w-full flex-col bg-[#f8fafc]">
      <div className="relative min-h-0 flex-1">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.22, minZoom: 0.52, maxZoom: 0.96 }}
          minZoom={0.25}
          maxZoom={1.8}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          onNodeClick={(_, node) => onSelectNode(node.id)}
          onPaneClick={() => onSelectNode(null)}
          proOptions={{ hideAttribution: true }}
        >
          <FitViewOnChange layoutKey={graph.path.id} />
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.1} color="#cbd5e1" />
          <Controls
            showInteractive={false}
            position="bottom-right"
            className="!rounded-xl !border !border-slate-200/80 !bg-white/95 !shadow-sm"
          />
        </ReactFlow>
      </div>

      {/* 底部 4 态图例独立底栏：物理隔离画布底部，避免遮挡末节点与终局成果胶囊 */}
      <div
        aria-label="学习状态图例"
        className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-slate-200/80 bg-white/95 px-4 py-2 text-[11px] font-medium text-slate-600"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            未开始
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0071e3]" />
            学习中
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#10b981]" />
            已掌握
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-300" />
            跳过
          </span>
          <span className="hidden items-center gap-1 border-l border-slate-200 pl-2.5 text-[#0071e3] sm:inline-flex">
            <Sparkles className="h-3 w-3" />
            推荐下一步
          </span>
        </div>
        <span className="hidden text-[11px] text-slate-400 lg:inline">
          点击节点自动点亮整条电路
        </span>
      </div>
    </div>
  );
}
