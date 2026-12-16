import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CloudUpload,
  Compass,
  Filter,
  GitBranch,
  GraduationCap,
  HardDrive,
  Loader2,
  Map as MapIcon,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import { LearnCenterSwitcher } from '../components/LearnCenterSwitcher';
import { LearningPathCanvas } from '../components/LearningPathCanvas';
import { NodeDetailDrawer } from '../components/NodeDetailDrawer';
import { PixelStoryWorldMap } from '../components/PixelStoryWorldMap';
import { ProgressOverviewModal } from '../components/ProgressOverviewModal';
import type { LearningPathSummary, ProgressUpdatePayload } from '../lib/types';
import { useLearnStore } from '../store/learnStore';

const DEFAULT_DRAWER_WIDTH = 680;
const MIN_DRAWER_WIDTH = 360;
const MAX_DRAWER_WIDTH = 960;
const MIN_CANVAS_WIDTH = 320;
const DRAWER_WIDTH_STORAGE_KEY = 'smartdiagram.learn.drawerWidth.v2';

const COMPACT_PATH_LABELS: Record<string, string> = {
  'ai-maker-prologue': '0 · 灵感新手村',
  'ai-work-mastery': '1 · AI 提效方法论',
  'react-ai-app': '2 · React AI 产品',
  'python-ai-system': '3 · Python AI 系统',
  'multimodal-ai-app': '4 · 多模态音视频',
  'agent-memory-evals': '5 · 记忆评测飞轮',
  'ai-security-scale': '6 · 安全与规模化',
};

const COMPACT_TRACK_LABELS: Record<LearningPathSummary['track'], string> = {
  prologue: '0 · 灵感新手村',
  core: '1 · AI 提效方法论',
  frontend: '2 · React AI 产品',
  backend: '3 · Python AI 系统',
  multimodal: '4 · 多模态音视频',
  evals: '5 · 记忆评测飞轮',
  ops: '6 · 安全与规模化',
};

function getCompactPathLabel(path: LearningPathSummary): string {
  return COMPACT_PATH_LABELS[path.id] ?? COMPACT_TRACK_LABELS[path.track] ?? path.title;
}

function getDrawerBounds(containerWidth: number): { min: number; max: number } {
  if (containerWidth <= 0) {
    return { min: MIN_DRAWER_WIDTH, max: MAX_DRAWER_WIDTH };
  }
  const max = Math.max(
    MIN_DRAWER_WIDTH,
    Math.min(MAX_DRAWER_WIDTH, containerWidth - MIN_CANVAS_WIDTH),
  );
  return { min: MIN_DRAWER_WIDTH, max };
}

function loadSavedDrawerWidth(): number {
  try {
    const raw = window.localStorage.getItem(DRAWER_WIDTH_STORAGE_KEY);
    if (!raw) return DEFAULT_DRAWER_WIDTH;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_DRAWER_WIDTH;
    return Math.round(Math.min(MAX_DRAWER_WIDTH, Math.max(MIN_DRAWER_WIDTH, parsed)));
  } catch {
    return DEFAULT_DRAWER_WIDTH;
  }
}

function saveDrawerWidth(width: number): void {
  try {
    window.localStorage.setItem(DRAWER_WIDTH_STORAGE_KEY, String(width));
  } catch {
    // 隐私模式或存储受限时静默忽略
  }
}

function calcPercent(rate: number, completed: number, total: number): number {
  if (total > 0) {
    return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
  }
  const normalized = rate > 1 ? rate : rate * 100;
  return Math.min(100, Math.max(0, Math.round(normalized)));
}

function ProgressRing({ percent, color }: { percent: number; color: string }) {
  const radius = 7;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 18 18"
      className="h-4 w-4 shrink-0 -rotate-90 2xl:h-[18px] 2xl:w-[18px]"
      aria-hidden="true"
    >
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        className="text-slate-200"
      />
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LearnHomePage() {
  const navigate = useNavigate();

  const paths = useLearnStore((s) => s.paths);
  const activePathId = useLearnStore((s) => s.activePathId);
  const graph = useLearnStore((s) => s.graph);
  const selectedNodeId = useLearnStore((s) => s.selectedNodeId);
  const nodeDetail = useLearnStore((s) => s.nodeDetail);
  const overview = useLearnStore((s) => s.overview);
  const stageFilter = useLearnStore((s) => s.stageFilter);
  const viewMode = useLearnStore((s) => s.viewMode);
  const worldGraphs = useLearnStore((s) => s.worldGraphs);
  const loadingWorldGraphs = useLearnStore((s) => s.loadingWorldGraphs);
  const loadingPaths = useLearnStore((s) => s.loadingPaths);
  const loadingGraph = useLearnStore((s) => s.loadingGraph);
  const loadingNode = useLearnStore((s) => s.loadingNode);
  const savingProgress = useLearnStore((s) => s.savingProgress);
  const syncingLocalProgress = useLearnStore((s) => s.syncingLocalProgress);
  const error = useLearnStore((s) => s.error);
  const overviewOpen = useLearnStore((s) => s.overviewOpen);

  const authUserId = usePlatformAuth((s) => s.session?.user.id ?? null);
  const openLogin = usePlatformAuth((s) => s.openLogin);

  const loadPaths = useLearnStore((s) => s.loadPaths);
  const reloadForAuthChange = useLearnStore((s) => s.reloadForAuthChange);
  const selectPath = useLearnStore((s) => s.selectPath);
  const selectWorldNode = useLearnStore((s) => s.selectWorldNode);
  const selectNode = useLearnStore((s) => s.selectNode);
  const setStageFilter = useLearnStore((s) => s.setStageFilter);
  const setViewMode = useLearnStore((s) => s.setViewMode);
  const saveNodeProgress = useLearnStore((s) => s.saveNodeProgress);
  const loadOverview = useLearnStore((s) => s.loadOverview);
  const setOverviewOpen = useLearnStore((s) => s.setOverviewOpen);
  const appendTutorMessage = useLearnStore((s) => s.appendTutorMessage);
  const clearTutorMessages = useLearnStore((s) => s.clearTutorMessages);
  const refreshSelectedNode = useLearnStore((s) => s.refreshSelectedNode);
  const clearError = useLearnStore((s) => s.clearError);

  const mainRef = useRef<HTMLElement | null>(null);
  const resizeDragRef = useRef<{ startX: number; startWidth: number; pointerId: number } | null>(
    null,
  );
  const [drawerWidth, setDrawerWidth] = useState<number>(loadSavedDrawerWidth);
  const [isResizing, setIsResizing] = useState(false);
  const [drawerExpanded, setDrawerExpanded] = useState(false);
  const [focusChapterPathId, setFocusChapterPathId] = useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const clampDrawerWidth = useCallback((nextWidth: number) => {
    const containerWidth = mainRef.current?.clientWidth ?? 0;
    const { min, max } = getDrawerBounds(containerWidth);
    return Math.round(Math.min(max, Math.max(min, nextWidth)));
  }, []);

  useEffect(() => {
    const handleWindowResize = () => {
      setDrawerWidth((prev) => clampDrawerWidth(prev));
    };
    window.addEventListener('resize', handleWindowResize);
    return () => {
      window.removeEventListener('resize', handleWindowResize);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [clampDrawerWidth]);

  const finishResize = useCallback(
    (e?: React.PointerEvent<HTMLDivElement>) => {
      if (!resizeDragRef.current) return;
      if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      resizeDragRef.current = null;
      setIsResizing(false);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      setDrawerWidth((prev) => {
        const clamped = clampDrawerWidth(prev);
        saveDrawerWidth(clamped);
        return clamped;
      });
    },
    [clampDrawerWidth],
  );

  const prevAuthUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const prev = prevAuthUserIdRef.current;
    prevAuthUserIdRef.current = authUserId;
    if (prev === undefined) {
      if (authUserId) {
        void reloadForAuthChange();
      } else {
        void loadPaths();
        void loadOverview();
      }
      return;
    }
    if (prev !== authUserId) {
      void reloadForAuthChange();
    }
  }, [authUserId, loadOverview, loadPaths, reloadForAuthChange]);

  const graphNodes = graph?.nodes ?? null;
  const stages = useMemo(() => {
    if (!graphNodes?.length) return [];
    const sorted = [...graphNodes].sort((a, b) => a.stage_order - b.stage_order);
    const seen = new Set<string>();
    const list: Array<{ name: string; order: number }> = [];
    for (const n of sorted) {
      if (!seen.has(n.stage)) {
        seen.add(n.stage);
        list.push({ name: n.stage, order: n.stage_order });
      }
    }
    return list;
  }, [graphNodes]);

  const overallPercent = useMemo(() => {
    if (overview) {
      return calcPercent(
        overview.completion_rate,
        overview.completed_nodes,
        overview.total_nodes,
      );
    }
    const total = paths.reduce((acc, p) => acc + p.node_count, 0);
    const done = paths.reduce((acc, p) => acc + p.completed_count, 0);
    return calcPercent(0, done, total);
  }, [overview, paths]);

  const handleOpenOverview = () => {
    setOverviewOpen(true);
    void loadOverview();
  };

  const handleSelectNode = useCallback(
    (nodeId: string | null) => {
      void selectNode(nodeId);
    },
    [selectNode],
  );

  const handleSaveProgress = useCallback(
    async (payload: ProgressUpdatePayload) => {
      if (!activePathId || !selectedNodeId) return;
      const res = await saveNodeProgress(activePathId, selectedNodeId, payload);
      if (res) {
        void loadOverview();
      }
      return res;
    },
    [activePathId, selectedNodeId, saveNodeProgress, loadOverview],
  );

  const handleRefreshNode = useCallback(async () => {
    await refreshSelectedNode();
    void loadOverview();
  }, [refreshSelectedNode, loadOverview]);

  const handleJumpToNode = useCallback(
    async (pathId: string, nodeId: string) => {
      setOverviewOpen(false);
      setFocusChapterPathId(pathId);
      setFocusTrigger((n) => n + 1);
      await selectWorldNode(pathId, nodeId);
    },
    [selectWorldNode, setOverviewOpen],
  );

  const handleSelectChapterFromHeader = useCallback(
    (pathId: string) => {
      if (viewMode === 'world_map') {
        setFocusChapterPathId(pathId);
        setFocusTrigger((n) => n + 1);
        return;
      }
      void selectPath(pathId);
    },
    [selectPath, viewMode],
  );

  const handleSelectQuestFromWorld = useCallback(
    (pathId: string, nodeId: string) => {
      void selectWorldNode(pathId, nodeId);
    },
    [selectWorldNode],
  );

  const handleFocusChapterFromWorld = useCallback((pathId: string) => {
    setFocusChapterPathId(pathId);
    setFocusTrigger((n) => n + 1);
  }, []);

  const activePathTitle =
    graph?.path.title ??
    paths.find((p) => p.id === activePathId)?.title ??
    'AI 学习路径';

  const firstRecommendedId = graph?.recommended_node_ids?.[0] ?? null;

  return (
    <div className="learn-shell flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f8fafc] text-slate-900">
      {/* 顶部紧凑工具栏 */}
      <header className="learn-glass-header z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200/85 px-3 py-2 lg:h-14 lg:flex-nowrap lg:px-4 lg:py-0">
        {/* 左侧：返回桌面 + 模块标题 */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            title="返回 SmartDiagram 桌面"
            aria-label="返回桌面"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-white px-2.5 text-[12px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline lg:hidden 2xl:inline">返回桌面</span>
          </button>

          <div className="flex items-center gap-1.5 pl-0.5 xl:gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-[#0071e3] text-white shadow-xs">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span className="whitespace-nowrap text-[13.5px] font-bold tracking-tight text-slate-900 xl:text-[14px]">
              学习中心
            </span>
          </div>

          <LearnCenterSwitcher active="paths" />
        </div>

        {/* 中间：多路径切换 Segmented Tabs */}
        <nav
          aria-label="学习路径切换"
          className="learn-no-scrollbar order-3 flex w-full min-w-0 items-center gap-0.5 overflow-x-auto rounded-full border border-slate-200/85 bg-slate-100/90 p-0.5 lg:order-2 lg:w-auto lg:min-w-0 lg:shrink xl:gap-1 xl:p-1"
        >
          {loadingPaths && paths.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-[12px] text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0071e3]" />
              加载路径中…
            </span>
          ) : (
            paths.map((path) => {
              const isActive =
                viewMode === 'world_map'
                  ? (focusChapterPathId ?? activePathId) === path.id
                  : path.id === activePathId;
              const percent = calcPercent(
                path.completion_rate,
                path.completed_count,
                path.node_count,
              );
              const color = path.accent_color || '#0071e3';
              return (
                <button
                  key={path.id}
                  type="button"
                  title={
                    viewMode === 'world_map'
                      ? `飞跃到 ${path.title}（已完成 ${percent}%）`
                      : `${path.title}（已完成 ${percent}%）`
                  }
                  onClick={() => handleSelectChapterFromHeader(path.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[11.5px] transition 2xl:gap-1.5 2xl:px-2.5 2xl:text-[12px] ${
                    isActive
                      ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                      : 'font-medium text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ProgressRing percent={percent} color={color} />
                  <span className="whitespace-nowrap">{getCompactPathLabel(path)}</span>
                  <span
                    className={`${isActive ? 'inline-flex' : 'hidden 2xl:inline-flex'} rounded-full px-1.5 py-[1px] text-[10px] font-semibold tabular-nums 2xl:text-[10.5px] ${
                      isActive ? 'bg-[#0071e3]/10 text-[#0071e3]' : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    {percent}%
                  </span>
                </button>
              );
            })
          )}
        </nav>

        {/* 右侧：双视图切换 + 阶段过滤 + 学习总览按钮 */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 lg:order-3 xl:gap-2">
          {/* 像素闯关地图 / 经典拓扑图切换 */}
          <div
            role="group"
            aria-label="学习视图切换"
            className="inline-flex h-8 items-center rounded-full border border-slate-200/90 bg-slate-100/90 p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('world_map')}
              aria-pressed={viewMode === 'world_map'}
              title="查看一镜到底像素闯关故事地图"
              className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11.5px] transition xl:px-2.5 ${
                viewMode === 'world_map'
                  ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                  : 'font-medium text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>闯关地图</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('classic_dag')}
              aria-pressed={viewMode === 'classic_dag'}
              title="切换至单路径经典拓扑图"
              className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11.5px] transition xl:px-2.5 ${
                viewMode === 'classic_dag'
                  ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                  : 'font-medium text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
              <span>拓扑图</span>
            </button>
          </div>

          {/* 阶段过滤下拉（仅经典拓扑视图显示） */}
          {viewMode === 'classic_dag' && (
            <div className="relative inline-flex items-center">
              <Filter
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="learn-stage-filter" className="sr-only">
                按阶段筛选节点
              </label>
              <select
                id="learn-stage-filter"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                disabled={stages.length === 0}
                className="h-8 max-w-[122px] cursor-pointer truncate rounded-full border border-slate-200/90 bg-white pr-2.5 pl-7.5 text-[11.5px] font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-[#0071e3] disabled:opacity-50 xl:max-w-[146px] xl:pr-3 xl:pl-8 xl:text-[12px]"
              >
                <option value="all">全部阶段 ({graph?.nodes.length ?? 0})</option>
                {stages.map((st) => (
                  <option key={st.name} value={st.name}>
                    Stage {st.order} · {st.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 本地存储状态轻提示 / 登录后同步提示 */}
          {syncingLocalProgress ? (
            <span
              role="status"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 text-[11.5px] font-medium text-emerald-700"
            >
              <CloudUpload className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
              <span className="hidden xl:inline">正在同步学习进度…</span>
              <span className="xl:hidden">同步中…</span>
            </span>
          ) : !authUserId ? (
            <button
              type="button"
              onClick={() =>
                openLogin('登录后自动将当前浏览器的闯关进度与笔记同步至云端，并解锁 AI 导师')
              }
              title="未登录时进度与笔记自动保存在本浏览器；点击登录可同步至云端账号并解锁 AI 导师"
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200/90 bg-amber-50/85 px-2.5 text-[11.5px] font-medium text-amber-800 transition hover:border-amber-300 hover:bg-amber-100/80 xl:px-3"
            >
              <HardDrive className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              <span className="hidden xl:inline">本地保存 · 登录云同步</span>
              <span className="xl:hidden">本地存 · 登录</span>
            </button>
          ) : null}

          {/* 学习总览按钮 */}
          <button
            type="button"
            onClick={handleOpenOverview}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0071e3]/25 bg-[#0071e3]/8 px-2.5 text-[11.5px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3]/14 xl:px-3 xl:text-[12px]"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>学习总览</span>
            <span className="rounded-full bg-[#0071e3] px-1.5 py-[1px] text-[10.5px] text-white tabular-nums">
              {overallPercent}%
            </span>
          </button>
        </div>
      </header>

      {/* 主工作区：左侧图谱画布 + 可拖拽分割线 + 右侧滑出学习抽屉 */}
      <main ref={mainRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        {!(selectedNodeId && activePathId && drawerExpanded) && (
          <div className="relative min-w-0 flex-1 overflow-hidden">
            {error && (
              <div
                role="alert"
                className="absolute left-3 right-3 top-3 z-20 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/95 px-4 py-2.5 text-[12.5px] text-rose-700 shadow-sm backdrop-blur"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span className="truncate">{error}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void loadPaths()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-medium text-rose-700 shadow-2xs hover:bg-rose-100"
                  >
                    <RefreshCw className="h-3 w-3" />
                    重试
                  </button>
                  <button
                    type="button"
                    onClick={clearError}
                    aria-label="关闭错误提示"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-rose-500 transition hover:bg-rose-100 hover:text-rose-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {viewMode === 'world_map' ? (
              <PixelStoryWorldMap
                paths={paths}
                worldGraphs={worldGraphs}
                activePathId={activePathId}
                selectedNodeId={selectedNodeId}
                focusChapterPathId={focusChapterPathId}
                focusTrigger={focusTrigger}
                loading={loadingPaths || (loadingWorldGraphs && Object.keys(worldGraphs).length === 0)}
                onSelectQuestNode={handleSelectQuestFromWorld}
                onSelectChapter={handleFocusChapterFromWorld}
              />
            ) : loadingGraph && !graph ? (
              <div className="flex h-full flex-col items-center justify-center gap-2.5 text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-[#0071e3]" />
                <span className="text-[13px]">正在构建学习路径图谱…</span>
              </div>
            ) : !graph ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <p className="text-[13.5px] font-medium text-slate-600">
                  暂无可用的学习路径数据
                </p>
                <button
                  type="button"
                  onClick={() => void loadPaths()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#0077ed]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  重新加载
                </button>
              </div>
            ) : (
              <>
                <LearningPathCanvas
                  graph={graph}
                  selectedNodeId={selectedNodeId}
                  stageFilter={stageFilter}
                  onSelectNode={handleSelectNode}
                />

                {/* 仅在未选中推荐节点时保留极简推荐直达按钮 */}
                {firstRecommendedId && selectedNodeId !== firstRecommendedId && (
                  <button
                    type="button"
                    onClick={() => handleSelectNode(firstRecommendedId)}
                    className="absolute left-3 top-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0071e3]/30 bg-white/95 px-3 py-1.5 text-[11.5px] font-semibold text-[#0071e3] shadow-sm backdrop-blur transition hover:bg-[#0071e3] hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>直达推荐下一站</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* 桌面端可拖拽调整左右宽度分割线 */}
        {selectedNodeId && activePathId && !drawerExpanded && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="拖动调整左右面板宽度，双击重置"
            aria-valuemin={MIN_DRAWER_WIDTH}
            aria-valuemax={MAX_DRAWER_WIDTH}
            aria-valuenow={drawerWidth}
            tabIndex={0}
            title="左右拖动调整宽度，双击恢复默认宽度"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              resizeDragRef.current = {
                startX: e.clientX,
                startWidth: drawerWidth,
                pointerId: e.pointerId,
              };
              setIsResizing(true);
              document.body.style.userSelect = 'none';
              document.body.style.cursor = 'col-resize';
            }}
            onPointerMove={(e) => {
              const drag = resizeDragRef.current;
              if (!drag || drag.pointerId !== e.pointerId) return;
              const delta = drag.startX - e.clientX;
              setDrawerWidth(clampDrawerWidth(drag.startWidth + delta));
            }}
            onPointerUp={(e) => finishResize(e)}
            onPointerCancel={(e) => finishResize(e)}
            onLostPointerCapture={(e) => finishResize(e)}
            onDoubleClick={() => {
              const next = clampDrawerWidth(DEFAULT_DRAWER_WIDTH);
              setDrawerWidth(next);
              saveDrawerWidth(next);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                const next = clampDrawerWidth(drawerWidth + 24);
                setDrawerWidth(next);
                saveDrawerWidth(next);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                const next = clampDrawerWidth(drawerWidth - 24);
                setDrawerWidth(next);
                saveDrawerWidth(next);
              }
            }}
            className="group relative z-30 -mx-[4px] hidden w-[8px] shrink-0 cursor-col-resize items-center justify-center select-none focus:outline-none md:flex"
          >
            <div
              className={`h-full w-[1px] transition-colors ${
                isResizing ? 'bg-[#0071e3]/70' : 'bg-transparent group-hover:bg-[#0071e3]/45'
              }`}
            />
            <span
              className={`absolute h-9 w-[4px] rounded-full transition-colors ${
                isResizing
                  ? 'bg-[#0071e3] shadow-xs'
                  : 'bg-slate-300/80 group-hover:bg-[#0071e3] group-focus-visible:bg-[#0071e3]'
              }`}
            />
          </div>
        )}

        {/* 右侧节点学习抽屉 */}
        {selectedNodeId && activePathId && (
          <NodeDetailDrawer
            key={`${activePathId}:${selectedNodeId}`}
            pathId={activePathId}
            pathTitle={activePathTitle}
            nodeDetail={nodeDetail}
            graphNodes={graph?.nodes ?? []}
            graphEdges={graph?.edges ?? []}
            loading={loadingNode}
            savingProgress={savingProgress}
            width={drawerWidth}
            expanded={drawerExpanded}
            onToggleExpand={() => setDrawerExpanded((prev) => !prev)}
            onSelectNode={(nodeId) => handleSelectNode(nodeId)}
            onClose={() => {
              setDrawerExpanded(false);
              handleSelectNode(null);
            }}
            onSaveProgress={handleSaveProgress}
            onAppendTutorMessage={appendTutorMessage}
            onClearTutorMessages={clearTutorMessages}
            onRefreshNode={handleRefreshNode}
          />
        )}
      </main>

      {/* 学习进度总览弹窗 */}
      <ProgressOverviewModal
        open={overviewOpen}
        overview={overview}
        paths={paths}
        activePathId={activePathId}
        loading={loadingPaths && !overview}
        onClose={() => setOverviewOpen(false)}
        onSelectPath={(pathId) => void selectPath(pathId)}
        onJumpToNode={(pathId, nodeId) => void handleJumpToNode(pathId, nodeId)}
      />
    </div>
  );
}
