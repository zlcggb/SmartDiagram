import React, { memo, useEffect, useMemo, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Handle,
  Position,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import type { WikiGraph, WikiNode } from '../lib/types';

interface WikiGraphCanvasProps {
  graph: WikiGraph;
  selectedSlug: string | null;
  query: string;
  hiddenCounts?: Record<string, number>;
  expandedIds?: Set<string>;
  onToggleExpand?: (nodeId: string) => void;
  layoutKey?: string;
  onSelect: (slug: string | null) => void;
}

type ConceptData = {
  node: WikiNode;
  degree: number;
  hiddenCount: number;
  expanded: boolean;
  onToggleExpand?: (nodeId: string) => void;
  state: 'normal' | 'selected' | 'near' | 'dim';
};

// ───────── 布局：分簇力导向 → 统一边长 → 去重叠 → 簇紧凑排布（无额外依赖） ─────────

type Pt = { x: number; y: number };

const EDGE_LEN = 150; // 统一的连线长度（px），保证缩放到 1 时文字清晰
const CLUSTER_GAP = 70;

/** 胶囊节点的估算尺寸（与 ConceptNode 样式一致） */
function nodeBox(
  n: WikiNode,
  degree: number,
  hiddenCount = 0,
): { w: number; h: number; font: number } {
  const weight = Math.min(n.video_count - 1 + Math.floor(degree / 3), 4);
  const font = 13 + weight;
  const extra = (n.video_count >= 2 ? 22 : 0) + (hiddenCount > 0 ? 30 : 0);
  return { w: n.title.length * font + 32 + 4 * weight + extra, h: font + 18 + weight, font };
}

function clusters(nodes: WikiNode[], edges: WikiGraph['edges']): WikiNode[][] {
  const parent = new Map(nodes.map((n) => [n.id, n.id]));
  const find = (x: string): string => {
    while (parent.get(x) !== x) x = parent.get(x)!;
    return x;
  };
  edges.forEach((e) => {
    if (parent.has(e.source) && parent.has(e.target)) parent.set(find(e.source), find(e.target));
  });
  const groups = new Map<string, WikiNode[]>();
  nodes.forEach((n) => {
    const r = find(n.id);
    groups.set(r, [...(groups.get(r) ?? []), n]);
  });
  return [...groups.values()].sort((x, y) => y.length - x.length);
}

function layoutCluster(nodes: WikiNode[], edges: WikiGraph['edges']): Pt[] {
  const n = nodes.length;
  if (n === 1) return [{ x: 0, y: 0 }];
  const idx = new Map(nodes.map((nd, i) => [nd.id, i]));
  const links = edges
    .map((e) => [idx.get(e.source), idx.get(e.target)] as const)
    .filter((p): p is readonly [number, number] => p[0] !== undefined && p[1] !== undefined);
  const k = 100;
  const pos = nodes.map((_, i) => {
    const a = (2 * Math.PI * i) / n;
    return { x: 80 * Math.cos(a), y: 80 * Math.sin(a) };
  });
  const iters = 300;
  for (let it = 0; it < iters; it++) {
    const temp = 30 * (1 - it / iters) + 0.5;
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i].x - pos[j].x;
        const dy = pos[i].y - pos[j].y;
        const d = Math.max(Math.hypot(dx, dy), 1);
        const f = (k * k) / d;
        disp[i].x += (dx / d) * f;
        disp[i].y += (dy / d) * f;
        disp[j].x -= (dx / d) * f;
        disp[j].y -= (dy / d) * f;
      }
    }
    for (const [a, b] of links) {
      const dx = pos[a].x - pos[b].x;
      const dy = pos[a].y - pos[b].y;
      const d = Math.max(Math.hypot(dx, dy), 1);
      const f = (d * d) / k;
      disp[a].x -= (dx / d) * f;
      disp[a].y -= (dy / d) * f;
      disp[b].x += (dx / d) * f;
      disp[b].y += (dy / d) * f;
    }
    for (let i = 0; i < n; i++) {
      const d = Math.max(Math.hypot(disp[i].x, disp[i].y), 0.01);
      const step = Math.min(d, temp);
      pos[i].x += (disp[i].x / d) * step;
      pos[i].y += (disp[i].y / d) * step;
    }
  }
  // 统一边长：按中位边长缩放到 EDGE_LEN
  const lens = links.map(([a, b]) => Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y)).sort((x, y) => x - y);
  const median = lens[Math.floor(lens.length / 2)] || 1;
  const scale = EDGE_LEN / median;
  return pos.map((p) => ({ x: p.x * scale, y: p.y * scale }));
}

/** 轴对齐包围盒去重叠：沿重叠较小的轴推开 */
function resolveOverlap(pos: Pt[], boxes: { w: number; h: number }[]): void {
  const pad = 14;
  for (let it = 0; it < 60; it++) {
    let moved = false;
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const ox = (boxes[i].w + boxes[j].w) / 2 + pad - Math.abs(pos[i].x - pos[j].x);
        const oy = (boxes[i].h + boxes[j].h) / 2 + pad - Math.abs(pos[i].y - pos[j].y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (ox < oy) {
          const s = (pos[i].x <= pos[j].x ? -1 : 1) * (ox / 2);
          pos[i].x += s;
          pos[j].x -= s;
        } else {
          const s = (pos[i].y <= pos[j].y ? -1 : 1) * (oy / 2);
          pos[i].y += s;
          pos[j].y -= s;
        }
      }
    }
    if (!moved) break;
  }
}

function computeLayout(
  graph: WikiGraph,
  degree: Map<string, number>,
  hiddenCounts?: Record<string, number>,
): Map<string, Pt> {
  if (graph.nodes.length === 0) return new Map();
  const placed = clusters(graph.nodes, graph.edges).map((group) => {
    const boxes = group.map((n) => nodeBox(n, degree.get(n.id) ?? 0, hiddenCounts?.[n.id] ?? 0));
    let pos = layoutCluster(group, graph.edges);
    // 画布是横向的：簇若偏竖则旋转 90°
    const spanX = Math.max(...pos.map((p) => p.x)) - Math.min(...pos.map((p) => p.x));
    const spanY = Math.max(...pos.map((p) => p.y)) - Math.min(...pos.map((p) => p.y));
    if (spanY > spanX) pos = pos.map((p) => ({ x: p.y, y: -p.x }));
    resolveOverlap(pos, boxes);
    const minX = Math.min(...pos.map((p, i) => p.x - boxes[i].w / 2));
    const maxX = Math.max(...pos.map((p, i) => p.x + boxes[i].w / 2));
    const minY = Math.min(...pos.map((p, i) => p.y - boxes[i].h / 2));
    const maxY = Math.max(...pos.map((p, i) => p.y + boxes[i].h / 2));
    return { group, pos, minX, minY, w: maxX - minX, h: maxY - minY };
  });

  // 簇按行紧凑排布（shelf packing），行宽约为总面积的 1.6:1
  const area = placed.reduce((s, c) => s + (c.w + CLUSTER_GAP) * (c.h + CLUSTER_GAP), 0);
  const rowMax = Math.max(Math.sqrt(area * 1.6), ...placed.map((c) => c.w));
  const out = new Map<string, Pt>();
  let x = 0;
  let y = 0;
  let rowH = 0;
  placed.forEach((c) => {
    if (x > 0 && x + c.w > rowMax) {
      x = 0;
      y += rowH + CLUSTER_GAP;
      rowH = 0;
    }
    c.group.forEach((n, i) => out.set(n.id, { x: x + c.pos[i].x - c.minX, y: y + c.pos[i].y - c.minY }));
    x += c.w + CLUSTER_GAP;
    rowH = Math.max(rowH, c.h);
  });
  return out;
}

// ───────── 节点与视野自适应 ─────────

function FitViewOnChange({ layoutKey }: { layoutKey?: string }) {
  const { fitView } = useReactFlow();
  const prevKeyRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!layoutKey || prevKeyRef.current === layoutKey) return;
    prevKeyRef.current = layoutKey;
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.16, duration: 260, minZoom: 0.55, maxZoom: 1.1 });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [fitView, layoutKey]);

  return null;
}

const handleStyle: React.CSSProperties = {
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 1,
  height: 1,
  minWidth: 0,
  minHeight: 0,
  opacity: 0,
  border: 'none',
};

const ConceptNode = memo(({ data }: NodeProps<ConceptData>) => {
  const { node, state, degree, hiddenCount, expanded, onToggleExpand } = data;
  const shared = node.video_count >= 2;
  const conflict = node.conflict_count > 0;
  const box = nodeBox(node, degree, hiddenCount);
  const hub = degree >= 3;

  const tone = shared
    ? 'bg-[#0071e3] text-white border-[#0071e3]'
    : hub
      ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
      : 'bg-white text-[#1d1d1f] border-[#d2d2d7]';
  const ring =
    state === 'selected'
      ? 'ring-4 ring-[#0071e3]/30'
      : conflict
        ? 'ring-2 ring-[#ff3b30]/70'
        : expanded
          ? 'ring-2 ring-[#0071e3]/20'
          : '';
  const fade = state === 'dim' ? 'opacity-25' : 'opacity-100';

  return (
    <div
      className={`relative flex cursor-pointer items-center justify-center rounded-full border shadow-sm transition-all duration-200 hover:shadow-md ${tone} ${ring} ${fade}`}
      style={{ width: box.w, height: box.h, fontSize: box.font, fontWeight: shared || hub ? 600 : 500 }}
      title={`${node.title} · ${node.video_count} 个视频${hiddenCount > 0 ? ` · 还有 ${hiddenCount} 个关联词条可展开` : ''}`}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} isConnectable={false} />
      <Handle type="source" position={Position.Top} style={handleStyle} isConnectable={false} />
      <span className="whitespace-nowrap">{node.title}</span>
      {shared && <span className="ml-1 text-[10px] opacity-80">×{node.video_count}</span>}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand?.(node.id);
          }}
          title={`点击展开 ${hiddenCount} 个关联概念`}
          className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none transition ${
            shared || hub
              ? 'bg-white/25 text-white hover:bg-white/35'
              : 'bg-slate-100 text-[#0071e3] hover:bg-[#0071e3]/15'
          }`}
        >
          +{hiddenCount}
        </button>
      )}
      {conflict && (
        <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff3b30] text-[9px] font-bold text-white shadow">
          !
        </span>
      )}
    </div>
  );
});
ConceptNode.displayName = 'ConceptNode';

const nodeTypes = { concept: ConceptNode };

// ───────── 画布 ─────────

export const WikiGraphCanvas: React.FC<WikiGraphCanvasProps> = ({
  graph,
  selectedSlug,
  query,
  hiddenCounts,
  expandedIds,
  onToggleExpand,
  layoutKey,
  onSelect,
}) => {
  const degree = useMemo(() => {
    const d = new Map<string, number>();
    graph.edges.forEach((e) => {
      d.set(e.source, (d.get(e.source) ?? 0) + 1);
      d.set(e.target, (d.get(e.target) ?? 0) + 1);
    });
    return d;
  }, [graph]);
  const positions = useMemo(
    () => computeLayout(graph, degree, hiddenCounts),
    [graph, degree, hiddenCounts],
  );

  const { nodes, edges } = useMemo(() => {
    const selected = graph.nodes.find((n) => n.slug === selectedSlug);
    const near = new Set<string>();
    if (selected) {
      graph.edges.forEach((e) => {
        if (e.source === selected.id) near.add(e.target);
        if (e.target === selected.id) near.add(e.source);
      });
    }
    const q = query.trim().toLowerCase();
    const stateOf = (n: WikiNode): ConceptData['state'] => {
      if (selected) return n.id === selected.id ? 'selected' : near.has(n.id) ? 'near' : 'dim';
      if (q) return n.title.toLowerCase().includes(q) ? 'near' : 'dim';
      return 'normal';
    };

    const rfNodes: Node<ConceptData>[] = graph.nodes.map((n) => {
      const p = positions.get(n.id) ?? { x: 0, y: 0 };
      return {
        id: n.id,
        type: 'concept',
        position: p,
        origin: [0.5, 0.5],
        data: {
          node: n,
          degree: degree.get(n.id) ?? 0,
          hiddenCount: hiddenCounts?.[n.id] ?? 0,
          expanded: Boolean(expandedIds?.has(n.id)),
          onToggleExpand,
          state: stateOf(n),
        },
      };
    });

    const rfEdges: Edge[] = graph.edges.map((e, idx) => {
      const active = selected && (e.source === selected.id || e.target === selected.id);
      const dim = Boolean(selected) && !active;
      return {
        id: `${e.source}-${e.target}-${e.kind ?? 'video'}-${idx}`,
        source: e.source,
        target: e.target,
        type: 'straight',
        style: {
          stroke: active ? '#0071e3' : '#aeaeb2',
          strokeWidth: (active ? 1.8 : 1) + Math.min((e.weight ?? 1) - 1, 3),
          strokeDasharray: e.kind === 'global' ? '4 3' : undefined,
          opacity: dim ? 0.15 : 0.9,
          transition: 'all .2s',
        },
      };
    });
    return { nodes: rfNodes, edges: rfEdges };
  }, [graph, positions, degree, hiddenCounts, expandedIds, onToggleExpand, selectedSlug, query]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.16, minZoom: 0.55, maxZoom: 1.1 }}
      minZoom={0.2}
      maxZoom={2}
      nodesConnectable={false}
      nodesDraggable={false}
      onNodeClick={(_, node) => onSelect((node.data as ConceptData).node.slug)}
      onPaneClick={() => onSelect(null)}
      proOptions={{ hideAttribution: true }}
    >
      <FitViewOnChange layoutKey={layoutKey} />
      <Background gap={24} size={1} color="#e5e5ea" />
      <Controls showInteractive={false} position="bottom-right" />
    </ReactFlow>
  );
};