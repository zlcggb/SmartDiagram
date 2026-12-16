import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import { compileProjectShareToInfographicDsl } from '../lib/infographicCompiler';
import { openInfographicInDiagram } from '../lib/openInDiagram';
import {
  AuthRequiredError,
  deleteProjectShare,
  fetchProjectShares,
  isSafeHttpUrl,
  toggleProjectShareLike,
  type ProjectShareItem,
} from '../lib/radarApi';
import { ShareCardStudio } from './ShareCardStudio';
import { ShareComposerDialog } from './ShareComposerDialog';

export interface ProjectSharesViewProps {
  composerOpen: boolean;
  onOpenComposer: () => void;
  onCloseComposer: () => void;
  onNotify: (message: string) => void;
}

const SHARE_FILTER_CATEGORIES = [
  '全部',
  'Agent',
  'RAG',
  'AI 应用',
  '开发工具',
  '模型与推理',
  '其他',
] as const;

function formatShortDate(raw: string): string {
  if (!raw) return '';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    return raw.slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

function getRepoOrHostDisplay(item: ProjectShareItem): string {
  if (item.repo_full_name?.trim()) {
    return item.repo_full_name.trim();
  }
  if (isSafeHttpUrl(item.project_url)) {
    try {
      const parsed = new URL(item.project_url.trim());
      return parsed.hostname.replace(/^www\./i, '');
    } catch {
      return '开源项目';
    }
  }
  return '项目链接';
}

function getAuthorInitial(name: string): string {
  const cleaned = (name || 'T').trim();
  return Array.from(cleaned)[0]?.toUpperCase() || 'T';
}

export function ProjectSharesView({
  composerOpen,
  onOpenComposer,
  onCloseComposer,
  onNotify,
}: ProjectSharesViewProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);

  const [category, setCategory] = useState<string>('全部');
  const [sort, setSort] = useState<'latest' | 'popular'>('latest');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [likingIds, setLikingIds] = useState<Record<string, boolean>>({});
  const [cardTarget, setCardTarget] = useState<ProjectShareItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectShareItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const cardDialogRef = useRef<HTMLDialogElement | null>(null);
  const cardPressedOutsideRef = useRef(false);
  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);
  const deletePressedOutsideRef = useRef(false);

  const searchInputId = useId();
  const cardDialogTitleId = useId();
  const deleteDialogTitleId = useId();

  // 防抖即时检索（同时支持表单回车立即提交）
  useEffect(() => {
    const trimmed = searchInput.trim();
    const timer = window.setTimeout(() => {
      setAppliedQuery((prev) => (prev === trimmed ? prev : trimmed));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const requestKey = `${category}:${sort}:${appliedQuery}:${reloadTick}:${session?.user?.id ?? 'guest'}`;
  const [listState, setListState] = useState<{
    key: string;
    shares: ProjectShareItem[];
    total: number;
    error: string | null;
  }>({
    key: '',
    shares: [],
    total: 0,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    fetchProjectShares({
      category: category === '全部' ? undefined : category,
      q: appliedQuery || undefined,
      sort,
    })
      .then(({ shares, total }) => {
        if (cancelled) return;
        setListState({ key: requestKey, shares, total, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setListState((prev) => ({
          key: requestKey,
          shares: prev.key === requestKey ? prev.shares : [],
          total: prev.key === requestKey ? prev.total : 0,
          error: err instanceof Error ? err.message : '加载团队项目分享失败',
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [category, appliedQuery, sort, requestKey]);

  const isLoadingFirst = listState.key !== requestKey && listState.shares.length === 0 && !listState.error;
  const isRefreshing = listState.key !== requestKey && listState.shares.length > 0;
  const loadError = listState.key === requestKey ? listState.error : null;

  const composeQueryOpen = searchParams.get('compose') === '1';
  const effectiveComposerOpen = composerOpen || composeQueryOpen;

  const handleCloseComposerModal = () => {
    onCloseComposer();
    if (searchParams.get('compose') === '1') {
      const next = new URLSearchParams(searchParams);
      next.delete('compose');
      setSearchParams(next, { replace: true });
    }
  };

  useEffect(() => {
    const dialog = cardDialogRef.current;
    if (!dialog) return;
    if (cardTarget) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [cardTarget]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteTarget) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [deleteTarget]);

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAppliedQuery(searchInput.trim());
  };

  const handleCreatedShare = (created: ProjectShareItem) => {
    setListState((prev) => ({
      ...prev,
      shares: [created, ...prev.shares.filter((item) => item.id !== created.id)],
      total: prev.total + 1,
      error: null,
    }));
    setReloadTick((n) => n + 1);
  };

  const handleToggleLike = async (item: ProjectShareItem) => {
    if (!session) {
      openLogin('登录后即可为团队分享点赞');
      return;
    }
    if (likingIds[item.id]) return;

    const prevLiked = item.liked_by_me;
    const prevCount = item.likes_count;
    const optimisticLiked = !prevLiked;
    const optimisticCount = Math.max(0, prevCount + (optimisticLiked ? 1 : -1));

    setLikingIds((prev) => ({ ...prev, [item.id]: true }));
    setListState((prev) => ({
      ...prev,
      shares: prev.shares.map((row) =>
        row.id === item.id
          ? { ...row, liked_by_me: optimisticLiked, likes_count: optimisticCount }
          : row,
      ),
    }));

    try {
      const res = await toggleProjectShareLike(item.id);
      setListState((prev) => ({
        ...prev,
        shares: prev.shares.map((row) =>
          row.id === item.id
            ? { ...row, liked_by_me: res.liked, likes_count: res.likes_count }
            : row,
        ),
      }));
    } catch (err) {
      // 回滚乐观更新
      setListState((prev) => ({
        ...prev,
        shares: prev.shares.map((row) =>
          row.id === item.id
            ? { ...row, liked_by_me: prevLiked, likes_count: prevCount }
            : row,
        ),
      }));
      if (err instanceof AuthRequiredError) {
        openLogin(err.message);
      } else {
        onNotify(err instanceof Error ? err.message : '点赞操作失败，请稍后重试');
      }
    } finally {
      setLikingIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteProjectShare(deleteTarget.id);
      setListState((prev) => ({
        ...prev,
        shares: prev.shares.filter((row) => row.id !== deleteTarget.id),
        total: Math.max(0, prev.total - 1),
      }));
      if (cardTarget?.id === deleteTarget.id) {
        setCardTarget(null);
      }
      setDeleteTarget(null);
      onNotify('已删除该条项目分享');
    } catch (err) {
      if (err instanceof AuthRequiredError) {
        openLogin(err.message);
      } else {
        onNotify(err instanceof Error ? err.message : '删除失败，请稍后重试');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenInInfographic = (item: ProjectShareItem) => {
    const code = compileProjectShareToInfographicDsl([item], 'list-grid-badge-card', item.title);
    openInfographicInDiagram(navigate, {
      code,
      title: item.title,
      sourceLabel: '团队项目分享',
      summaryNote: `已将「${item.title}」自动拆解为结构化项目信息图模板。`,
    });
  };

  const sharesShareBaseUrl = useMemo(
    () => (typeof window !== 'undefined' ? `${window.location.origin}/learn/shares` : '/learn/shares'),
    [],
  );

  const isPointerOutside = (
    dialog: HTMLDialogElement | null,
    e: React.PointerEvent<HTMLDialogElement>,
  ) => {
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-5 pb-10">
      {/* 顶部检索与筛选工具区 */}
      <section
        aria-label="团队项目分享检索与筛选"
        className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[19px] font-bold tracking-tight text-slate-900 sm:text-[21px]">
              团队项目分享看板
            </h1>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              收集团队实战验证过的 AI 开源项目与效率工具，支持点赞推荐、海报生成与一键画布复用
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenComposer}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0071e3] px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0077ed] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>分享一个项目</span>
          </button>
        </div>

        {/* 语义化 <search> 搜索 + 排序栏 */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <search className="w-full lg:max-w-md">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor={searchInputId} className="sr-only">
                  搜索团队项目分享
                </label>
                <input
                  id={searchInputId}
                  name="q"
                  type="search"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.nativeEvent.isComposing) {
                      e.preventDefault();
                    }
                  }}
                  placeholder="搜索项目名、技术标签或推荐理由…"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200/90 bg-slate-50 pr-8 pl-9 text-[13px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:bg-white focus:ring-2 focus:ring-[#0071e3]/15"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="清空搜索关键词"
                    onClick={() => {
                      setSearchInput('');
                      setAppliedQuery('');
                    }}
                    className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                搜索
              </button>
            </form>
          </search>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-[12px] text-slate-500">
              {isRefreshing && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0071e3]" aria-hidden="true" />
              )}
              <span className="tabular-nums">共 {listState.total} 条分享</span>
            </div>

            <div
              role="group"
              aria-label="排序方式"
              className="inline-flex items-center gap-0.5 rounded-full border border-slate-200/90 bg-slate-100/90 p-0.5"
            >
              <button
                type="button"
                aria-pressed={sort === 'latest'}
                onClick={() => setSort('latest')}
                className={`cursor-pointer rounded-full px-3 py-1 text-[12px] transition ${
                  sort === 'latest'
                    ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                    : 'font-medium text-slate-600 hover:text-slate-900'
                }`}
              >
                最新发布
              </button>
              <button
                type="button"
                aria-pressed={sort === 'popular'}
                onClick={() => setSort('popular')}
                className={`cursor-pointer rounded-full px-3 py-1 text-[12px] transition ${
                  sort === 'popular'
                    ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                    : 'font-medium text-slate-600 hover:text-slate-900'
                }`}
              >
                最多赞
              </button>
            </div>
          </div>
        </div>

        {/* 分类筛选胶囊 */}
        <div
          role="group"
          aria-label="按项目方向分类筛选"
          className="learn-no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-0.5"
        >
          {SHARE_FILTER_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center rounded-full border px-3 text-[12px] transition ${
                  active
                    ? 'border-[#0071e3] bg-[#0071e3] font-semibold text-white'
                    : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* 错误提示 */}
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-rose-700 shadow-2xs hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>重试</span>
          </button>
        </div>
      )}

      {/* 列表主区域 */}
      {isLoadingFirst ? (
        <div className="flex flex-col items-center justify-center gap-2.5 py-20 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-[#0071e3]" aria-hidden="true" />
          <p className="text-[13.5px]">正在加载团队项目分享…</p>
        </div>
      ) : listState.shares.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/90 bg-white p-10 text-center shadow-2xs">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <Layers className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[16px] font-bold text-slate-900">
            {appliedQuery || category !== '全部'
              ? '没有找到匹配的项目分享'
              : '还没有团队项目分享'}
          </h2>
          <p className="mt-1.5 text-[13px] text-slate-500">
            {appliedQuery || category !== '全部'
              ? '试试更换搜索关键词或切换全部分类查看。'
              : '成为第一个把好用 AI 开源工具安利给团队的成员吧！'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {(appliedQuery || category !== '全部') && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setAppliedQuery('');
                  setCategory('全部');
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center rounded-full border border-slate-200 bg-white px-4 text-[12.5px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                清除筛选条件
              </button>
            )}
            <button
              type="button"
              onClick={onOpenComposer}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0071e3] px-4 text-[12.5px] font-semibold text-white hover:bg-[#0077ed]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>立即分享项目</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {listState.shares.map((item) => {
            const safeUrl = isSafeHttpUrl(item.project_url);
            const repoDisplay = getRepoOrHostDisplay(item);
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-slate-300"
              >
                <div className="space-y-3">
                  {/* 分类 + 标签 + 置顶 */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0071e3]">
                        {item.category || 'AI 应用'}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                          <Pin className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>置顶</span>
                        </span>
                      )}
                    </div>

                    {safeUrl ? (
                      <a
                        href={item.project_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={item.project_url}
                        className="inline-flex max-w-[180px] items-center gap-1 truncate font-mono text-[11px] font-medium text-slate-500 transition hover:text-[#0071e3]"
                      >
                        <span className="truncate">{repoDisplay}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="font-mono text-[11px] text-slate-400">{repoDisplay}</span>
                    )}
                  </div>

                  {/* 大号标题 + 一句话介绍 */}
                  <div>
                    <h2 className="text-[18px] leading-snug font-bold tracking-tight text-slate-900">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-[14px] leading-relaxed font-medium text-slate-700">
                      {item.one_liner}
                    </p>
                  </div>

                  {/* 标签芯片 */}
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.tags.slice(0, 5).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* 推荐理由引用块 */}
                  {item.why_recommend?.trim() && (
                    <blockquote className="rounded-xl border border-slate-100 border-l-4 border-l-[#0071e3] bg-[#f8fafc] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-slate-600">
                      {item.why_recommend}
                    </blockquote>
                  )}
                </div>

                {/* 署名与操作栏 */}
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#0071e3]/20 bg-[#0071e3]/10 text-[11px] font-bold text-[#0071e3]"
                      >
                        {getAuthorInitial(item.author_name)}
                      </span>
                      <span className="truncate text-[12px] font-medium text-slate-700">
                        {item.author_name || '团队成员'}
                      </span>
                      {item.created_at && (
                        <span className="shrink-0 font-mono text-[11px] text-slate-400">
                          {formatShortDate(item.created_at)}
                        </span>
                      )}
                    </div>

                    {item.can_delete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`删除项目分享「${item.title}」`}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={item.liked_by_me}
                      disabled={Boolean(likingIds[item.id])}
                      onClick={() => void handleToggleLike(item)}
                      className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-[12px] font-semibold tabular-nums transition ${
                        item.liked_by_me
                          ? 'border-[#0071e3]/35 bg-[#0071e3]/10 text-[#0071e3]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.likes_count}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCardTarget(item)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
                      <span>生成分享图</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenInInfographic(item)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-[#0071e3]/25 bg-[#0071e3]/8 px-2.5 text-[12px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3]/15"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>用同款模板</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 发布分享弹窗 */}
      <ShareComposerDialog
        open={effectiveComposerOpen}
        onClose={handleCloseComposerModal}
        onCreated={handleCreatedShare}
        onNotify={onNotify}
      />

      {/* 单条分享卡片工坊弹窗 */}
      <dialog
        ref={cardDialogRef}
        aria-labelledby={cardDialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          setCardTarget(null);
        }}
        onClose={() => {
          if (cardTarget) setCardTarget(null);
        }}
        onPointerDown={(e) => {
          cardPressedOutsideRef.current = isPointerOutside(cardDialogRef.current, e);
        }}
        onPointerUp={(e) => {
          if (cardPressedOutsideRef.current && isPointerOutside(cardDialogRef.current, e)) {
            setCardTarget(null);
          }
          cardPressedOutsideRef.current = false;
        }}
        className="learn-radar-dialog m-auto w-[min(760px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div className="min-w-0">
              <h1
                id={cardDialogTitleId}
                className="truncate text-[15px] font-bold tracking-tight text-slate-900"
              >
                项目分享图工坊 · {cardTarget?.title ?? ''}
              </h1>
              <p className="truncate text-[11.5px] text-slate-500">
                支持下载 PNG/SVG、手机长按存图，或一键进入 SmartDiagram 编辑同款信息图
              </p>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => setCardTarget(null)}
              aria-label="关闭分享图工坊"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="learn-panel-scroll min-h-0 flex-1 bg-[#f5f5f7] p-4 sm:p-5">
            {cardTarget && (
              <ShareCardStudio
                key={cardTarget.id}
                mode="share"
                share={cardTarget}
                shareUrl={
                  isSafeHttpUrl(cardTarget.project_url)
                    ? cardTarget.project_url
                    : sharesShareBaseUrl
                }
                onNotify={onNotify}
                compact
              />
            )}
          </div>
        </div>
      </dialog>

      {/* 原生 <dialog> 删除确认弹窗（禁止 window.confirm） */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby={deleteDialogTitleId}
        {...({ closedby: deleting ? 'none' : 'any' } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          if (!deleting) setDeleteTarget(null);
        }}
        onClose={() => {
          if (deleteTarget && !deleting) setDeleteTarget(null);
        }}
        onPointerDown={(e) => {
          deletePressedOutsideRef.current = isPointerOutside(deleteDialogRef.current, e);
        }}
        onPointerUp={(e) => {
          if (
            !deleting &&
            deletePressedOutsideRef.current &&
            isPointerOutside(deleteDialogRef.current, e)
          ) {
            setDeleteTarget(null);
          }
          deletePressedOutsideRef.current = false;
        }}
        className="learn-radar-dialog m-auto w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
      >
        <div className="space-y-4 p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 id={deleteDialogTitleId} className="text-[16px] font-bold text-slate-900">
                确认删除这条项目分享？
              </h1>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                将永久移除「{deleteTarget?.title ?? ''}」及其点赞记录，此操作不可恢复。
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              autoFocus
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="inline-flex min-h-[40px] cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              取消
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-[13px] font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{deleting ? '正在删除…' : '确认删除'}</span>
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
