import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Check, Loader2, Plus, Share2, Sparkles, Trash2 } from 'lucide-react';
import {
  clearPendingClaimGuestToken,
  readPendingClaimGuestToken,
} from '@/shared/lib/config/guestSession';
import { usePlatformAuth } from '@/shared/store/authStore';
import {
  PopupAuthRequiredError,
  PopupQuotaExceededError,
  claimGuestPopupBooks,
} from '../lib/api';
import { usePopupBookStore } from '../model/popupBookStore';
import { DEFAULT_SAMPLE_ID, SAMPLE_BOOKS, type SampleBookEntry } from '../model/samples';
import { PopupCreatorStudio } from '../ui/PopupCreatorStudio';

export function PopupBookListPage() {
  const navigate = useNavigate();
  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const { books, loadingList, listError, generatingBookId, loadBooks, createBook, removeBook } =
    usePopupBookStore();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSampleId, setCopiedSampleId] = useState<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const handleShareSampleEn = async (sampleId: string) => {
    const url = `${window.location.origin}/popup/sample/${sampleId}?lang=en`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSampleId(sampleId);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedSampleId(null);
        copiedTimerRef.current = null;
      }, 2500);
    } catch {
      window.prompt('复制英文版分享链接：', url);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const syncAndLoad = async () => {
      if (userId) {
        const pendingGuestToken = readPendingClaimGuestToken();
        if (pendingGuestToken) {
          try {
            await claimGuestPopupBooks(pendingGuestToken);
            clearPendingClaimGuestToken();
          } catch (err) {
            const status =
              err instanceof PopupAuthRequiredError
                ? 401
                : typeof err === 'object' && err !== null && 'status' in err
                  ? Number((err as { status?: unknown }).status)
                  : 0;
            if (status === 400 || status === 401) {
              clearPendingClaimGuestToken();
            }
          }
        }
      }
      if (!cancelled) {
        await loadBooks();
      }
    };
    void syncAndLoad();
    return () => {
      cancelled = true;
    };
  }, [loadBooks, userId]);

  const scrollToCreator = () => {
    const el = document.getElementById('popup-creator-studio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      document.getElementById('popup-creator-topic')?.focus();
    }, 300);
  };

  const handleCreateBlank = async () => {
    setError(null);
    setCreating(true);
    try {
      const created = await createBook('我的立体书');
      navigate(`/popup/${created.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '创建立体书失败';
      setError(msg);
      if (!session?.user && err instanceof PopupQuotaExceededError) {
        openLogin(msg);
      }
    } finally {
      setCreating(false);
    }
  };

  const handleCloneSample = async (sample: SampleBookEntry) => {
    setError(null);
    setCreating(true);
    try {
      const created = await createBook(sample.title, sample.spec);
      navigate(`/popup/${created.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '复制示例书失败';
      setError(msg);
      if (!session?.user && err instanceof PopupQuotaExceededError) {
        openLogin(msg);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="flex h-full w-full flex-col overflow-y-auto"
      style={{
        background: 'radial-gradient(ellipse at 50% 0%, #2c231b 0%, #17130f 55%, #100d0b 100%)',
        color: '#f3e6cb',
      }}
    >
      {/* Top bar */}
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#efd08e]/15 bg-[#16120e]/80 px-6 py-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#9e3628] font-serif text-sm font-bold text-[#fff6e6] shadow"
            title="返回桌面"
          >
            纸
          </button>
          <div>
            <h1 className="font-serif text-lg font-semibold tracking-wide text-[#f3e6cb]">
              AI 立体书工坊
            </h1>
            <p className="text-[11px] text-[#f3e6cb]/60">
              上传图片 · AI 自动分层与透明立牌 · 实时 24 折痕 3D 翻页
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/popup/sample/${DEFAULT_SAMPLE_ID}`)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#efd08e]/30 bg-white/5 px-3.5 py-1.5 text-xs text-[#f3e6cb] transition hover:border-[#efd08e]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#efd08e]" />
            <span>打开示例书</span>
          </button>
          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateBlank()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#efd08e]/30 bg-white/5 px-3.5 py-1.5 text-xs text-[#f3e6cb] transition hover:border-[#efd08e] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>新建空白书</span>
          </button>
          <button
            type="button"
            onClick={scrollToCreator}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#efd08e]/60 bg-gradient-to-br from-[#ad3d2e] to-[#7f281c] px-4 py-1.5 text-xs font-medium text-[#fff6e6] shadow-lg transition hover:brightness-110"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI 创作立体书</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-7">
        {error && (
          <div className="mb-5 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* 主创作台（先看图思考，确认后再建书绘制，零空白草稿） */}
        <PopupCreatorStudio />

        {/* Sample books gallery */}
        <section className="mb-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="mb-1 text-[10px] tracking-[0.16em] text-[#efd08e] uppercase">
                SAMPLE GALLERY · 免登录可体验
              </div>
              <h2 className="font-serif text-lg font-semibold text-[#f3e6cb]">
                精选示例书画廊
              </h2>
            </div>
            <p className="text-[11px] text-[#f3e6cb]/60">
              共 {SAMPLE_BOOKS.length} 本绘本示例 · 含 24 折痕 3D 翻页与透明分层立牌
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SAMPLE_BOOKS.map((sample, idx) => (
              <article
                key={sample.id}
                onClick={() => navigate(`/popup/sample/${sample.id}`)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#efd08e]/20 bg-[#1e1813]/85 shadow-lg transition hover:-translate-y-0.5 hover:border-[#efd08e]/60"
              >
                <div className="relative h-52 overflow-hidden" style={{ background: sample.spec.theme.cover }}>
                  <img
                    src={sample.coverUrl}
                    alt={sample.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    {idx === 0 && (
                      <span className="rounded-full border border-[#efd08e]/50 bg-[#9e3628]/90 px-2 py-0.5 text-[10px] font-medium text-[#fff6e6]">
                        精选推荐
                      </span>
                    )}
                    {sample.specEn && (
                      <span className="rounded-full border border-[#efd08e]/45 bg-[#15110d]/75 px-2 py-0.5 text-[10px] font-medium text-[#efd08e] backdrop-blur-sm">
                        中 / EN
                      </span>
                    )}
                  </div>
                  <span className="absolute top-2.5 right-2.5 rounded-full border border-white/15 bg-black/50 px-2 py-0.5 text-[10px] text-[#f3e6cb]/90 backdrop-blur-sm">
                    {sample.spec.chapters.length} 章
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <h3 className="font-serif text-base font-semibold text-[#f3e6cb]">
                      {sample.title}
                    </h3>
                    <p className="mt-1 line-clamp-1 text-[11px] text-[#f3e6cb]/65">
                      {sample.subtitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/popup/sample/${sample.id}`);
                      }}
                      className="flex-1 rounded-full border border-[#efd08e]/50 bg-[#d4a353]/20 py-1.5 text-center text-xs font-medium text-[#efd08e] transition hover:bg-[#d4a353]/30"
                    >
                      预览
                    </button>
                    <button
                      type="button"
                      disabled={creating}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleCloneSample(sample);
                      }}
                      className="flex-1 rounded-full border border-[#efd08e]/25 bg-white/5 py-1.5 text-center text-xs text-[#f3e6cb] transition hover:border-[#efd08e]/60 disabled:opacity-50"
                    >
                      复制并编辑
                    </button>
                    {sample.specEn && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleShareSampleEn(sample.id);
                        }}
                        title="一键复制英文版直达分享链接"
                        className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-full border px-3 py-1.5 text-xs transition ${
                          copiedSampleId === sample.id
                            ? 'border-emerald-400/55 bg-emerald-950/65 text-emerald-200'
                            : 'border-[#efd08e]/25 bg-white/5 text-[#f3e6cb] hover:border-[#efd08e]/60 hover:text-[#efd08e]'
                        }`}
                      >
                        {copiedSampleId === sample.id ? (
                          <Check className="h-3 w-3 text-emerald-300" />
                        ) : (
                          <Share2 className="h-3 w-3 text-[#efd08e]" />
                        )}
                        <span>{copiedSampleId === sample.id ? '已复制英文' : '分享英文'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* My books list (history) */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold text-[#f3e6cb]">我的立体书</h2>
            <span className="text-[11px] text-[#f3e6cb]/50">共 {books.length} 本</span>
          </div>

          {!session?.user && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#efd08e]/22 bg-[#231b13]/75 px-4 py-3 text-xs text-[#f3e6cb]/80">
              <span>当前为访客体验空间，作品暂存于当前浏览器会话；登录账号后将自动认领并永久保存。</span>
              <button
                type="button"
                onClick={() => openLogin('登录后将自动认领并永久保存你的立体书')}
                className="shrink-0 rounded-full border border-[#efd08e]/50 bg-[#9e3628]/85 px-3.5 py-1 text-[11px] font-medium text-[#fff6e6] transition hover:brightness-110"
              >
                登录永久保存
              </button>
            </div>
          )}

          {loadingList ? (
            <div className="flex items-center justify-center py-16 text-xs text-[#f3e6cb]/60">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#efd08e]" />
              正在加载立体书列表...
            </div>
          ) : listError ? (
            <div className="rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-xs text-red-200">
              {listError}
            </div>
          ) : books.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#efd08e]/25 bg-[#1b1612]/60 px-6 py-12 text-center">
              <p className="mb-4 text-xs text-[#f3e6cb]/70">还没有创建过立体书，回到上方主创作台试试吧。</p>
              <button
                type="button"
                onClick={scrollToCreator}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#efd08e]/50 bg-[#9e3628] px-5 py-2 text-xs font-medium text-[#fff6e6]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>去上方开始创作</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {books.map((book) => {
                const isGenerating = generatingBookId === book.id || book.status === 'generating';
                return (
                  <article
                    key={book.id}
                    onClick={() => navigate(`/popup/${book.id}`)}
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#efd08e]/20 bg-[#1e1813]/85 transition hover:-translate-y-0.5 hover:border-[#d4a353]"
                  >
                    <div className="relative flex h-44 items-center justify-center overflow-hidden bg-[#14100d]">
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={book.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-[#efd08e]/45">
                          <BookOpen className="h-8 w-8" />
                          <span className="font-serif text-[11px]">{book.title}</span>
                        </div>
                      )}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        {book.is_public && book.share_slug && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-950/75 px-2 py-0.5 text-[10px] text-emerald-200 backdrop-blur-sm">
                            <Share2 className="h-2.5 w-2.5" />
                            <span>已分享</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#efd08e]/25 bg-black/68 px-2 py-0.5 text-[10px] text-[#efd08e] backdrop-blur-sm">
                          {isGenerating && <Loader2 className="h-3 w-3 animate-spin" />}
                          <span>
                            {isGenerating
                              ? '绘制中'
                              : book.status === 'ready'
                                ? '已完成'
                                : book.status === 'failed'
                                  ? '失败'
                                  : '草稿'}
                          </span>
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div>
                        <h3 className="truncate font-serif text-sm font-semibold text-[#f3e6cb]">
                          {book.title}
                        </h3>
                        <p className="mt-1 text-[11px] text-[#f3e6cb]/55">
                          {book.chapter_count} 章 · {book.layer_count} 个图层
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#f3e6cb]/45">
                        <span>{book.updated_at ? new Date(book.updated_at).toLocaleString('zh-CN') : ''}</span>
                        <button
                          type="button"
                          title="删除"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(`确认删除《${book.title}》吗？`)) {
                              void removeBook(book.id);
                            }
                          }}
                          className="rounded-md p-1 text-[#f3e6cb]/45 hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-10 border-t border-[#efd08e]/10 pt-4 text-center text-[11px] text-[#f3e6cb]/40">
          3D 折纸翻页物理引擎改编自 ihsekat/salsa-history-popup-book（CC BY 4.0）
        </footer>
      </main>
    </div>
  );
}
