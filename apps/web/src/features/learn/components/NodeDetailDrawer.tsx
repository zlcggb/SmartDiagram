import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardCheck,
  Loader2,
  Maximize2,
  Minimize2,
  NotebookPen,
  PlayCircle,
  SkipForward,
  X,
} from 'lucide-react';
import type {
  LearningNodeSummary,
  NodeDetailResponse,
  NodeStatus,
  PathEdge,
  ProgressUpdatePayload,
  ProgressUpdateResponse,
  TutorMessage,
} from '../lib/types';
import { NodeContentTab } from './NodeContentTab';
import { NodeNotesTab } from './NodeNotesTab';
import { NodeQuizTab } from './NodeQuizTab';
import { NodeTutorTab } from './NodeTutorTab';

export type DrawerTab = 'content' | 'tutor' | 'quiz' | 'notes';

export interface NodeDetailDrawerProps {
  pathId: string;
  pathTitle: string;
  nodeDetail: NodeDetailResponse | null;
  graphNodes?: LearningNodeSummary[];
  graphEdges?: PathEdge[];
  loading: boolean;
  savingProgress: boolean;
  width?: number;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onSelectNode?: (nodeId: string) => void;
  onClose: () => void;
  onSaveProgress: (payload: ProgressUpdatePayload) => Promise<ProgressUpdateResponse | void>;
  onAppendTutorMessage: (msg: TutorMessage) => void;
  onClearTutorMessages: () => void;
  onRefreshNode: () => Promise<void>;
}

const STATUS_ACTIONS: Array<{
  status: NodeStatus;
  label: string;
  pillClass: string;
  dotClass: string;
  icon: typeof Circle;
}> = [
  {
    status: 'not_started',
    label: '未开始',
    pillClass: 'border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70',
    dotClass: 'text-slate-500',
    icon: Circle,
  },
  {
    status: 'in_progress',
    label: '学习中',
    pillClass: 'border-[#0071e3]/30 bg-[#0071e3]/10 text-[#0071e3] hover:bg-[#0071e3]/15',
    dotClass: 'text-[#0071e3]',
    icon: PlayCircle,
  },
  {
    status: 'completed',
    label: '已掌握',
    pillClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80',
    dotClass: 'text-[#10b981]',
    icon: CheckCircle2,
  },
  {
    status: 'skipped',
    label: '跳过',
    pillClass: 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200/70',
    dotClass: 'text-slate-400',
    icon: SkipForward,
  },
];

const DRAWER_TABS: Array<{ id: DrawerTab; label: string; icon: typeof BookOpen }> = [
  { id: 'content', label: '学习讲义', icon: BookOpen },
  { id: 'tutor', label: 'AI 导师', icon: Bot },
  { id: 'quiz', label: '随堂测验', icon: ClipboardCheck },
  { id: 'notes', label: '笔记打卡', icon: NotebookPen },
];

export function NodeDetailDrawer({
  pathId,
  pathTitle,
  nodeDetail,
  graphNodes = [],
  graphEdges = [],
  loading,
  savingProgress,
  width,
  expanded = false,
  onToggleExpand,
  onSelectNode,
  onClose,
  onSaveProgress,
  onAppendTutorMessage,
  onClearTutorMessages,
  onRefreshNode,
}: NodeDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('content');
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!statusMenuOpen) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(event.target as Node)) {
        setStatusMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setStatusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [statusMenuOpen]);

  const node = nodeDetail?.node ?? null;
  const progress = nodeDetail?.progress ?? node?.progress ?? null;
  const { prevNode, nextNodes, otherBranches } = useMemo(() => {
    if (!node || graphNodes.length === 0) {
      return {
        prevNode: null as LearningNodeSummary | null,
        nextNodes: [] as Array<{ node: LearningNodeSummary; branchLabel?: string | null }>,
        otherBranches: [] as Array<{ node: LearningNodeSummary; branchLabel: string }>,
      };
    }

    const nodeById = new Map(graphNodes.map((item) => [item.id, item]));
    const parentEdge = graphEdges.find((edge) => edge.target === node.id);
    const resolvedPrev = parentEdge ? nodeById.get(parentEdge.source) ?? null : null;

    const resolvedNext = graphEdges
      .filter((edge) => edge.source === node.id)
      .map((edge) => {
        const targetNode = nodeById.get(edge.target);
        if (!targetNode) return null;
        return {
          node: targetNode,
          branchLabel: edge.label || targetNode.branch_label || null,
        };
      })
      .filter((item): item is { node: LearningNodeSummary; branchLabel: string | null } =>
        Boolean(item),
      );

    // 若为终局节点（无后续节点），汇总同路径里另一条支线的起点供一键去学
    const ancestors = new Set<string>([node.id]);
    const walkQueue = [node.id];
    while (walkQueue.length > 0) {
      const cur = walkQueue.shift()!;
      for (const edge of graphEdges) {
        if (edge.target === cur && !ancestors.has(edge.source)) {
          ancestors.add(edge.source);
          walkQueue.push(edge.source);
        }
      }
    }

    const siblings =
      resolvedNext.length === 0
        ? graphNodes
            .filter((item) => Boolean(item.branch_label) && !ancestors.has(item.id))
            .map((item) => ({
              node: item,
              branchLabel: item.branch_label as string,
            }))
        : [];

    return {
      prevNode: resolvedPrev,
      nextNodes: resolvedNext,
      otherBranches: siblings,
    };
  }, [node, graphNodes, graphEdges]);
  const currentStatusMeta =
    STATUS_ACTIONS.find((item) => item.status === (progress?.status ?? 'not_started')) ??
    STATUS_ACTIONS[0];
  const CurrentStatusIcon = currentStatusMeta.icon;

  return (
    <aside
      aria-label="学习节点详情"
      style={
        expanded
          ? undefined
          : ({ '--learn-drawer-width': `${width ?? 680}px` } as React.CSSProperties)
      }
      className={
        expanded
          ? 'fixed inset-0 z-40 flex h-full w-full flex-col bg-white md:static md:inset-auto md:z-20 md:min-w-0 md:flex-1'
          : 'learn-drawer-panel fixed inset-0 z-40 flex h-full w-full flex-col bg-white shadow-2xl md:static md:inset-auto md:z-20 md:shrink-0 md:border-l md:border-slate-200/90 md:shadow-[-8px_0_30px_-16px_rgba(15,23,42,0.12)]'
      }
    >
      {loading && !node ? (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <span className="text-[13px] font-medium text-slate-500">正在加载节点内容…</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭节点详情抽屉"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-[#0071e3]" />
            <span className="text-[12.5px]">加载学习讲义与随堂记录…</span>
          </div>
        </div>
      ) : !node || !progress ? (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-end border-b border-slate-100 px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭节点详情抽屉"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center px-6 text-[13px] text-slate-400">
            未找到节点详情数据，请重新在画布中选择节点。
          </div>
        </div>
      ) : (
        <>
          {/* 极简 2 行抽屉表头：腾出最大正文阅读视野 */}
          <header className="shrink-0 border-b border-slate-200/80 bg-white">
            {/* 第 1 行：单行标题 + 状态下拉胶囊 + 全屏专注 + 关闭 */}
            <div className="flex items-center justify-between gap-2 px-4 pt-2.5 pb-2">
              <h2
                className="min-w-0 flex-1 truncate text-[14.5px] font-bold tracking-tight text-slate-900"
                title={node.title}
              >
                {node.title}
              </h2>

              <div className="flex shrink-0 items-center gap-1.5">
                {/* 紧凑状态下拉胶囊 */}
                <div ref={statusMenuRef} className="relative">
                  <button
                    type="button"
                    disabled={savingProgress}
                    aria-haspopup="menu"
                    aria-expanded={statusMenuOpen}
                    aria-label="切换学习状态"
                    onClick={() => setStatusMenuOpen((prev) => !prev)}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-medium transition disabled:opacity-60 ${currentStatusMeta.pillClass}`}
                  >
                    {savingProgress ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CurrentStatusIcon className="h-3.5 w-3.5" />
                    )}
                    <span>{currentStatusMeta.label}</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </button>

                  {statusMenuOpen && (
                    <div
                      role="menu"
                      aria-label="学习状态选项"
                      className="absolute right-0 z-50 mt-1.5 w-36 overflow-hidden rounded-xl border border-slate-200/90 bg-white py-1 shadow-lg"
                    >
                      {STATUS_ACTIONS.map((item) => {
                        const Icon = item.icon;
                        const isActive = progress.status === item.status;
                        return (
                          <button
                            key={item.status}
                            type="button"
                            role="menuitemradio"
                            aria-checked={isActive}
                            onClick={() => {
                              setStatusMenuOpen(false);
                              void onSaveProgress({ status: item.status }).catch(() => {
                                // error state is surfaced by learnStore
                              });
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-left text-[12px] transition ${
                              isActive
                                ? 'bg-slate-50 font-semibold text-slate-900'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2">
                              <Icon className={`h-3.5 w-3.5 ${item.dotClass}`} />
                              <span>{item.label}</span>
                            </span>
                            {isActive && <Check className="h-3.5 w-3.5 text-[#0071e3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 桌面端专注全屏 / 恢复分栏切换 */}
                {onToggleExpand && (
                  <button
                    type="button"
                    onClick={onToggleExpand}
                    title={expanded ? '恢复左右分栏视图' : '全屏专注阅读'}
                    aria-label={expanded ? '恢复左右分栏视图' : '全屏专注阅读'}
                    className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 md:inline-flex"
                  >
                    {expanded ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="关闭节点详情抽屉"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 第 2 行：清爽底边线 Tab 切换条 */}
            <div
              role="tablist"
              aria-label="节点学习功能分页"
              className="flex items-center gap-1 border-t border-slate-100 px-4"
            >
              {DRAWER_TABS.map((tab) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;
                const badge =
                  tab.id === 'tutor' && nodeDetail && nodeDetail.tutor_messages.length > 0
                    ? Math.ceil(nodeDetail.tutor_messages.length / 2)
                    : tab.id === 'quiz' && progress.best_quiz_score !== null
                      ? `${progress.best_quiz_score}分`
                      : null;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 border-b-2 px-2 py-2 text-[12px] transition ${
                      selected
                        ? 'border-[#0071e3] font-semibold text-[#0071e3]'
                        : 'border-transparent font-medium text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                    {badge !== null && (
                      <span
                        className={`hidden rounded-full px-1.5 py-[1px] text-[10px] font-semibold sm:inline-block ${
                          selected
                            ? 'bg-[#0071e3]/10 text-[#0071e3]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </header>

          {/* 抽屉主体：各 Tab 独立滚动 */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
            {activeTab === 'content' && (
              <NodeContentTab
                key={`${pathId}:${node.id}`}
                node={node}
                pathTitle={pathTitle}
                prevNode={prevNode}
                nextNodes={nextNodes}
                otherBranches={otherBranches}
                onSelectNode={onSelectNode}
              />
            )}

            {activeTab === 'tutor' && (
              <NodeTutorTab
                key={`${pathId}:${node.id}`}
                pathId={pathId}
                node={node}
                messages={nodeDetail?.tutor_messages ?? []}
                existingNotes={progress.notes}
                onAppendMessage={onAppendTutorMessage}
                onClearMessages={onClearTutorMessages}
                onSaveProgress={onSaveProgress}
                onOpenNotesTab={() => setActiveTab('notes')}
              />
            )}

            {activeTab === 'quiz' && (
              <NodeQuizTab
                key={`${pathId}:${node.id}`}
                pathId={pathId}
                node={node}
                progress={progress}
                recentAttempts={nodeDetail?.recent_attempts ?? []}
                savingProgress={savingProgress}
                onSaveProgress={onSaveProgress}
                onRefreshNode={onRefreshNode}
              />
            )}

            {activeTab === 'notes' && (
              <NodeNotesTab
                key={`${pathId}:${node.id}`}
                pathId={pathId}
                nodeId={node.id}
                progress={progress}
                recentAttempts={nodeDetail?.recent_attempts ?? []}
                savingProgress={savingProgress}
                onSaveProgress={onSaveProgress}
              />
            )}
          </div>
        </>
      )}
    </aside>
  );
}
