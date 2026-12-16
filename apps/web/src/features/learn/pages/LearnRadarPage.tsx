import { useCallback, useEffect, useId, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileUp,
  GraduationCap,
  LogIn,
  Newspaper,
  Plus,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  isAdminSession,
  isPlatformAdminSession,
  type AuthSession,
} from '@/shared/lib/config/auth';
import { usePlatformAuth } from '@/shared/store/authStore';
import { DailyIssueView } from '../components/DailyIssueView';
import { GenerateDailyDialog } from '../components/GenerateDailyDialog';
import { ImportIssueDialog } from '../components/ImportIssueDialog';
import { LearnCenterSwitcher } from '../components/LearnCenterSwitcher';
import { ProjectSharesView } from '../components/ProjectSharesView';
import {
  fetchDailyIssues,
  fetchRadarCapabilities,
  type DailyIssueDetail,
  type DailyIssueSummary,
  type RadarCapabilities,
} from '../lib/radarApi';

export interface LearnRadarPageProps {
  mode: 'daily' | 'shares';
}

function formatSafeUserLabel(session: AuthSession): string {
  const displayName = (session.user?.display_name ?? '').trim();
  if (displayName && !displayName.includes('@')) {
    return displayName;
  }
  const source = displayName || (session.user?.email ?? '').trim();
  if (source.includes('@')) {
    const prefix = source.split('@')[0]?.trim() ?? '';
    if (prefix.length > 3) return `${prefix.slice(0, 2)}***`;
    if (prefix.length >= 2) return `${prefix[0]}***`;
    if (prefix.length === 1) return `${prefix}***`;
  }
  return '已登录';
}

export function LearnRadarPage({ mode }: LearnRadarPageProps) {
  const navigate = useNavigate();
  const { issueDate } = useParams<{ issueDate?: string }>();
  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);

  const isAdmin = isAdminSession(session) || isPlatformAdminSession(session);
  const sessionTokenKey = session?.access_token ?? 'guest';
  const headerIssueSelectId = useId();

  const [capabilities, setCapabilities] = useState<RadarCapabilities>({
    can_generate_issue: false,
    can_generate_item_image: false,
    can_import_issue: false,
    auto_scheduler_enabled: false,
    image_model: '',
  });
  const [issues, setIssues] = useState<DailyIssueSummary[]>([]);
  const [loadingIssues, setLoadingIssues] = useState(true);
  const [issuesRefreshTick, setIssuesRefreshTick] = useState(0);
  const [loadedIssue, setLoadedIssue] = useState<DailyIssueDetail | null>(null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [generateDialogKey, setGenerateDialogKey] = useState(0);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const showNotify = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((prev) => (prev?.id === toast.id ? null : prev));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    fetchRadarCapabilities()
      .then((caps) => {
        if (!cancelled) {
          setCapabilities(caps);
        }
      })
      .catch(() => {
        // fetchRadarCapabilities 内部已降级返回默认能力配置
      });
    return () => {
      cancelled = true;
    };
  }, [sessionTokenKey]);

  useEffect(() => {
    let cancelled = false;
    fetchDailyIssues()
      .then((list) => {
        if (cancelled) return;
        setIssues(list);
        setLoadingIssues(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadingIssues(false);
      });
    return () => {
      cancelled = true;
    };
  }, [issuesRefreshTick]);

  const canGenerateIssue = capabilities.can_generate_issue;
  const canImportIssue = isAdmin || capabilities.can_import_issue;
  const canGenerateItemImage = session ? capabilities.can_generate_item_image : true;

  const activeIssueDate =
    issueDate || loadedIssue?.issue_date || issues[0]?.issue_date || '';

  const handleCopyCurrentIssueLink = useCallback(async () => {
    const path = activeIssueDate
      ? `/learn/daily/${encodeURIComponent(activeIssueDate)}`
      : '/learn/daily';
    const fullUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        showNotify('已复制本期固定链接');
      } else {
        showNotify(`请复制链接：${fullUrl}`);
      }
    } catch {
      showNotify(`请手动复制链接：${fullUrl}`);
    }
  }, [activeIssueDate, showNotify]);

  const handleIssueImported = useCallback(
    (result: { issue: DailyIssueDetail; normalized_notice: string }) => {
      setLoadedIssue(result.issue);
      setIssuesRefreshTick((n) => n + 1);
      showNotify(result.normalized_notice || `已成功导入 ${result.issue.issue_date} 日报`);
      navigate(`/learn/daily/${encodeURIComponent(result.issue.issue_date)}`);
    },
    [navigate, showNotify],
  );

  const handleOpenGenerateDialog = useCallback(() => {
    setGenerateDialogKey((k) => k + 1);
    setGenerateOpen(true);
  }, []);

  const handleIssueGenerated = useCallback(
    (issue: DailyIssueDetail, notice?: string) => {
      setLoadedIssue(issue);
      setIssuesRefreshTick((n) => n + 1);
      setGenerateOpen(false);
      showNotify(notice || `已生成并发布 ${issue.issue_date} AI 开源日报（共 ${issue.items.length} 项）`);
      navigate(`/learn/daily/${encodeURIComponent(issue.issue_date)}`);
    },
    [navigate, showNotify],
  );

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f5f5f7] text-slate-900">
      {/* 顶部毛玻璃紧凑工具栏 */}
      <header className="learn-glass-header z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200/85 px-3 py-2 lg:h-14 lg:flex-nowrap lg:px-4 lg:py-0">
        {/* 左侧：返回桌面 + 学习中心标识 + 子模块切换器 */}
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            title="返回 SmartDiagram 桌面"
            aria-label="返回桌面"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-white px-2.5 text-[12px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline lg:hidden 2xl:inline">返回桌面</span>
          </button>

          <div className="flex items-center gap-1.5 pl-0.5 xl:gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-[#0071e3] text-white shadow-xs">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="whitespace-nowrap text-[13.5px] font-bold tracking-tight text-slate-900 xl:text-[14px]">
              学习中心
            </span>
          </div>

          <LearnCenterSwitcher active="radar" />
        </div>

        {/* 中间：子视图切换胶囊（AI 开源日报 | 团队项目分享） */}
        <nav
          aria-label="开源雷达子视图"
          className="order-3 flex w-full items-center justify-center gap-0.5 rounded-full border border-slate-200/85 bg-slate-100/90 p-0.5 sm:w-auto lg:order-2"
        >
          <Link
            to="/learn/daily"
            aria-current={mode === 'daily' ? 'page' : undefined}
            className={`inline-flex h-7 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] transition sm:flex-initial ${
              mode === 'daily'
                ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                : 'font-medium text-slate-600 hover:text-slate-900'
            }`}
          >
            <Newspaper className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" aria-hidden="true" />
            <span>AI 开源日报</span>
          </Link>

          <Link
            to="/learn/shares"
            aria-current={mode === 'shares' ? 'page' : undefined}
            className={`inline-flex h-7 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] transition sm:flex-initial ${
              mode === 'shares'
                ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                : 'font-medium text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" aria-hidden="true" />
            <span>团队项目分享</span>
          </Link>
        </nav>

        {/* 右侧：视图专属快捷操作 + 登录状态 */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 lg:order-3 xl:gap-2">
          {mode === 'daily' ? (
            <>
              {issues.length > 0 && (
                <div className="hidden items-center sm:inline-flex">
                  <label htmlFor={headerIssueSelectId} className="sr-only">
                    快速切换历史期次
                  </label>
                  <select
                    id={headerIssueSelectId}
                    value={activeIssueDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        navigate(`/learn/daily/${encodeURIComponent(val)}`);
                      }
                    }}
                    className="h-8 max-w-[144px] cursor-pointer truncate rounded-full border border-slate-200/90 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-[#0071e3]"
                  >
                    {issues.map((item) => (
                      <option key={item.id} value={item.issue_date}>
                        {item.issue_date}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleCopyCurrentIssueLink()}
                className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-slate-200/90 bg-white px-2.5 text-[11.5px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 xl:px-3 xl:text-[12px]"
              >
                <Copy className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
                <span className="hidden sm:inline">复制本期链接</span>
                <span className="sm:hidden">复制链接</span>
              </button>

              {canGenerateIssue && (
                <button
                  type="button"
                  onClick={handleOpenGenerateDialog}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-[#0071e3] px-3 text-[11.5px] font-semibold text-white shadow-2xs transition hover:bg-[#0077ed] active:scale-[0.98] xl:px-3.5 xl:text-[12px]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">✨ 实时生成今日日报</span>
                  <span className="sm:hidden">生成日报</span>
                </button>
              )}

              {canImportIssue && (
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-[#0071e3]/25 bg-[#0071e3]/8 px-2.5 text-[11.5px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3]/15 xl:px-3 xl:text-[12px]"
                >
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>导入日报</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-[#0071e3] px-3 text-[12px] font-semibold text-white shadow-2xs transition hover:bg-[#0077ed] active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>分享项目</span>
            </button>
          )}

          {/* 登录状态展示（不拦截匿名阅读） */}
          {session ? (
            <span className="inline-flex h-8 max-w-[140px] items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 text-[11.5px] font-medium text-slate-700">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="truncate">{formatSafeUserLabel(session)}</span>
              {isAdmin && (
                <span className="hidden rounded bg-[#0071e3]/10 px-1 py-0.5 text-[10px] font-bold text-[#0071e3] xl:inline">
                  管理
                </span>
              )}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => openLogin()}
              className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-slate-200/90 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <LogIn className="h-3.5 w-3.5 text-[#0071e3]" aria-hidden="true" />
              <span>登录</span>
            </button>
          )}
        </div>
      </header>

      {/* 主内容滚动区 */}
      <main className="learn-panel-scroll min-h-0 flex-1 px-3 py-5 sm:px-5 lg:px-6">
        {mode === 'daily' ? (
          <DailyIssueView
            issueDate={issueDate}
            issues={issues}
            loadingIssues={loadingIssues}
            refreshKey={issuesRefreshTick}
            canGenerateImage={canGenerateItemImage}
            onNotify={showNotify}
            onIssueLoaded={setLoadedIssue}
          />
        ) : (
          <ProjectSharesView
            composerOpen={composerOpen}
            onOpenComposer={() => setComposerOpen(true)}
            onCloseComposer={() => setComposerOpen(false)}
            onNotify={showNotify}
          />
        )}
      </main>

      {/* 实时采集与 AI 生成日报弹窗 */}
      {canGenerateIssue && (
        <GenerateDailyDialog
          key={generateDialogKey}
          open={generateOpen}
          imageModelName={capabilities.image_model}
          onClose={() => setGenerateOpen(false)}
          onGenerated={handleIssueGenerated}
        />
      )}

      {/* 管理员导入日报弹窗 */}
      {canImportIssue && (
        <ImportIssueDialog
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImported={handleIssueImported}
        />
      )}

      {/* 轻量浮动 Toast 状态条 */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4"
      >
        {toast && (
          <div className="pointer-events-auto flex max-w-lg items-center gap-2 rounded-full border border-slate-200/90 bg-slate-900/95 px-4 py-2 text-[12.5px] font-medium text-white shadow-lg backdrop-blur">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="关闭提示"
              className="ml-1 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
