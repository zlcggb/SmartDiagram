import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BookImage,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Layers,
  Link2,
  Loader2,
  PanelLeftClose,
  PanelRightClose,
  Plus,
  Scissors,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import type { CoverState } from '../engine/PopupBookViewer';
import { uploadPopupAsset } from '../lib/api';
import { findNeedsCutoutLayers, segmentImageAtPoint } from '../lib/segment';
import { usePopupBookStore } from '../model/popupBookStore';
import type { PopupBookSpec, PopupLayer } from '../model/types';
import { CoverPanel } from '../ui/CoverPanel';
import { GeneratePanel } from '../ui/GeneratePanel';
import { LayerInspector } from '../ui/LayerInspector';
import { PopupViewerCanvas } from '../ui/PopupViewerCanvas';

const LEFT_W = 264;
const RIGHT_W = 300;
const GAP = 12;
const NARROW_BREAKPOINT = 1100;

const drawerCls =
  'absolute top-3 bottom-3 z-30 flex flex-col overflow-hidden rounded-2xl border border-[#efd08e]/18 bg-[#15110d]/82 shadow-[0_18px_48px_rgba(0,0,0,0.45)] backdrop-blur-xl';
const pillBtn =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-[#efd08e]/25 bg-[#15110d]/60 px-3.5 text-xs text-[#f3e6cb] backdrop-blur-md transition hover:border-[#efd08e]/70 hover:text-[#efd08e]';

export function PopupBookEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const {
    activeBook,
    draftSpec,
    loadingBook,
    saving,
    saveError,
    dirty,
    activeChapterIndex,
    selectedLayerId,
    generatingBookId,
    generationProgress,
    generationJobs,
    openBook,
    setDraftSpec,
    setActiveChapterIndex,
    setSelectedLayerId,
    updateChapter,
    addChapter,
    removeChapter,
    addLayer,
    updateLayer,
    removeLayer,
    toggleBookShare,
    flushSave,
  } = usePopupBookStore();

  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const isGeneratingThis = Boolean(id && generatingBookId === id);
  const wantsAi = searchParams.get('ai') === '1' || isGeneratingThis;
  const [rightTab, setRightTab] = useState<'layer' | 'ai' | 'cover'>(wantsAi ? 'ai' : 'layer');
  const [narrow, setNarrow] = useState(() => window.innerWidth < NARROW_BREAKPOINT);
  const [leftPref, setLeftPref] = useState<boolean | null>(null);
  const [rightPref, setRightPref] = useState<boolean | null>(wantsAi ? true : null);
  const [previewMode, setPreviewMode] = useState(false);
  const [chapterJumpSeq, setChapterJumpSeq] = useState(0);
  const lastCoverRef = useRef<CoverState>(null);
  const [autoCutoutStatus, setAutoCutoutStatus] = useState<string | null>(null);
  const runningCutoutRef = useRef<Set<string>>(new Set());

  const [shareOpen, setShareOpen] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const sharePopoverRef = useRef<HTMLDivElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!shareOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (sharePopoverRef.current && !sharePopoverRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shareOpen]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  // 依据编辑器容器宽度决定抽屉默认展开/收起
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) setNarrow(width < NARROW_BREAKPOINT);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (id) void openBook(id);
  }, [id, openBook]);

  const spec: PopupBookSpec | null = activeBook?.id === id ? draftSpec : null;

  // 自动执行本地 MediaPipe 抠图队列
  useEffect(() => {
    if (!activeBook || !spec) return;
    const pending = findNeedsCutoutLayers(spec).filter(
      (item) => !runningCutoutRef.current.has(`${activeBook.id}:${item.layerId}:${item.sourceUrl}`),
    );
    if (pending.length === 0) return;

    let cancelled = false;
    const runQueue = async () => {
      for (const item of pending) {
        if (cancelled) break;
        const jobKey = `${activeBook.id}:${item.layerId}:${item.sourceUrl}`;
        runningCutoutRef.current.add(jobKey);
        setAutoCutoutStatus(`正在本地抠图：${item.layerId}...`);
        try {
          const cut = await segmentImageAtPoint(item.sourceUrl, item.point);
          const file = new File([cut.blob], `${item.layerId}-cutout.png`, { type: 'image/png' });
          const uploaded = await uploadPopupAsset(activeBook.id, file);
          URL.revokeObjectURL(cut.previewUrl);
          if (!cancelled) {
            updateLayer(item.chapterIndex, item.layerId, { imageUrl: uploaded.url, needsCutout: false });
          }
        } catch (err) {
          if (!cancelled) {
            setAutoCutoutStatus(
              `自动抠图失败（可在右侧手动点击重抠）：${err instanceof Error ? err.message : '未知错误'}`,
            );
          }
        }
      }
      if (!cancelled) setAutoCutoutStatus(null);
    };
    void runQueue();

    return () => {
      cancelled = true;
    };
  }, [activeBook, spec, updateLayer]);

  if (loadingBook) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#17130f] text-xs text-[#f3e6cb]/70">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#efd08e]" />
        正在打开立体书...
      </div>
    );
  }

  if (!spec) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#17130f] text-xs text-[#f3e6cb]/70">
        <p>{saveError || '未找到该立体书'}</p>
        <button
          type="button"
          onClick={() => navigate('/popup')}
          className="rounded-full border border-[#efd08e]/40 px-4 py-1.5 text-[#efd08e]"
        >
          返回列表
        </button>
      </div>
    );
  }

  const leftOpen = !previewMode && (leftPref ?? !narrow);
  const rightOpen = !previewMode && (rightPref ?? !narrow);

  const safeChIdx = Math.min(activeChapterIndex, Math.max(0, spec.chapters.length - 1));
  const activeChapter = spec.chapters[safeChIdx];
  const selectedLayer = activeChapter?.layers.find((ly) => ly.id === selectedLayerId) || null;

  const openRight = (tab: 'layer' | 'ai' | 'cover') => {
    setRightTab(tab);
    setRightPref(true);
  };

  const handleAddLayer = () => {
    const newLayer: PopupLayer = {
      id: `layer-${Date.now().toString(36)}`,
      name: '新立牌图层',
      imageUrl: 'builtin:umbrella-lady',
      x: 0,
      depth: 0.55,
      height: 1.6,
      yaw: 0,
      motion: 'none',
    };
    addLayer(safeChIdx, newLayer);
    setSelectedLayerId(newLayer.id);
    openRight('layer');
  };

  const saveBadge = (
    <button type="button" onClick={() => void flushSave()} className={pillBtn} title="立即保存">
      {saving ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#efd08e]" />
          <span>保存中</span>
        </>
      ) : saveError ? (
        <span className="text-red-300">保存失败</span>
      ) : dirty ? (
        <span className="text-amber-300">待保存</span>
      ) : (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>已保存</span>
        </>
      )}
    </button>
  );

  const shareUrl =
    activeBook?.is_public && activeBook.share_slug
      ? `${window.location.origin}/popup/s/${activeBook.share_slug}`
      : '';

  const handleToggleShare = async (enabled: boolean) => {
    if (!activeBook) return;
    setShareError(null);
    setShareBusy(true);
    try {
      await toggleBookShare(activeBook.id, enabled);
      if (!enabled) setCopied(false);
    } catch (err) {
      setShareError(err instanceof Error ? err.message : enabled ? '开启分享失败' : '关闭分享失败');
    } finally {
      setShareBusy(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    setShareError(null);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copiedTimerRef.current = null;
      }, 2000);
    } catch {
      setShareError('复制失败，请手动全选输入框中的链接复制');
    }
  };

  const toolbarExtra = previewMode ? (
    <button type="button" onClick={() => setPreviewMode(false)} className={pillBtn}>
      <SlidersHorizontal className="h-3.5 w-3.5" />
      <span>退出预览</span>
    </button>
  ) : (
    <>
      {isGeneratingThis && !rightOpen && (() => {
        const activeJob = generationJobs.find((j) => j.status === 'running');
        const pct =
          generationProgress && generationProgress.total > 0
            ? Math.min(100, Math.round((generationProgress.done / generationProgress.total) * 100))
            : 0;
        return (
          <button
            type="button"
            onClick={() => openRight('ai')}
            className="inline-flex h-9 max-w-[260px] items-center gap-2 rounded-full border border-[#efd08e]/50 bg-[#9e3628]/88 px-3.5 text-[11px] text-[#fff6e6] backdrop-blur-md transition hover:brightness-110"
          >
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            <span className="truncate">
              {generationProgress
                ? `绘制中 ${generationProgress.done}/${generationProgress.total}${activeJob ? ` · ${activeJob.label}` : ''}`
                : '正在准备绘制...'}
            </span>
            {generationProgress && generationProgress.total > 0 && (
              <span className="hidden h-1 w-10 shrink-0 overflow-hidden rounded-full bg-white/25 sm:inline-block">
                <span className="block h-full rounded-full bg-[#efd08e]" style={{ width: `${Math.max(8, pct)}%` }} />
              </span>
            )}
          </button>
        );
      })()}
      {autoCutoutStatus && (
        <span className="inline-flex h-9 max-w-[220px] items-center gap-1.5 truncate rounded-full bg-amber-500/25 px-3 text-[11px] text-amber-100 backdrop-blur-md">
          <Scissors className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{autoCutoutStatus}</span>
        </span>
      )}
      {saveBadge}
      <button type="button" onClick={() => setPreviewMode(true)} className={pillBtn} title="预览阅读效果">
        <Eye className="h-3.5 w-3.5" />
        <span className="@max-2xl:hidden">预览</span>
      </button>
      <div ref={sharePopoverRef} className="relative">
        <button
          type="button"
          onClick={() => {
            setShareError(null);
            setShareOpen((prev) => !prev);
          }}
          aria-expanded={shareOpen}
          className={`${pillBtn} ${
            activeBook?.is_public && activeBook.share_slug
              ? 'border-emerald-400/45 text-emerald-200'
              : ''
          }`}
          title="分享立体书"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="@max-2xl:hidden">分享</span>
        </button>

        {shareOpen && activeBook && (
          <div className="absolute top-full right-0 z-50 mt-2 w-[360px] rounded-2xl border border-[#efd08e]/25 bg-[#1a140f]/95 p-4 text-xs text-[#f3e6cb] shadow-[0_20px_54px_rgba(0,0,0,0.62)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-serif text-sm font-semibold text-[#f7ebd3]">
                <Link2 className="h-4 w-4 text-[#efd08e]" />
                <span>分享立体书</span>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="关闭分享面板"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[#f3e6cb]/55 transition hover:bg-white/10 hover:text-[#efd08e]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {activeBook.is_public && activeBook.share_slug ? (
              <div className="space-y-3">
                <p className="text-[11px] leading-relaxed text-[#f3e6cb]/70">
                  公开分享已开启，拿到链接的人可免登录欣赏 3D 翻页效果（只读）。
                </p>
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="公开分享链接"
                  className="w-full rounded-lg border border-[#efd08e]/25 bg-[#120e0a] px-2.5 py-2 font-mono text-[11px] text-[#efd08e] outline-none select-all focus:border-[#d4a353]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyShareUrl()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#efd08e]/55 bg-[#d4a353]/22 py-1.5 text-[11px] font-medium text-[#efd08e] transition hover:bg-[#d4a353]/32"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? '已复制' : '复制链接'}</span>
                  </button>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#efd08e]/25 bg-white/5 py-1.5 text-[11px] text-[#f3e6cb] transition hover:border-[#efd08e]/65 hover:text-[#efd08e]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>新窗口打开</span>
                  </a>
                </div>
                <div className="flex items-center justify-end border-t border-[#efd08e]/10 pt-2.5">
                  <button
                    type="button"
                    disabled={shareBusy}
                    onClick={() => void handleToggleShare(false)}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-red-300/85 transition hover:bg-red-500/15 hover:text-red-200 disabled:opacity-50"
                  >
                    {shareBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                    <span>关闭分享</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] leading-relaxed text-[#f3e6cb]/70">
                  生成一条只读公开链接，方便发送给朋友免登录欣赏你的 3D 立体书。你可以随时关闭分享。
                </p>
                <button
                  type="button"
                  disabled={shareBusy}
                  onClick={() => void handleToggleShare(true)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#efd08e]/60 bg-gradient-to-br from-[#b44332] to-[#7f281c] py-2 text-xs font-medium text-[#fff6e6] shadow transition hover:brightness-110 disabled:opacity-55"
                >
                  {shareBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
                  <span>{shareBusy ? '正在开启...' : '开启公开分享链接'}</span>
                </button>
              </div>
            )}

            {shareError && (
              <div className="mt-2.5 rounded-lg border border-red-400/30 bg-red-500/15 px-2.5 py-1.5 text-[11px] text-red-200">
                {shareError}
              </div>
            )}

            {!session?.user && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#efd08e]/12 pt-2.5 text-[11px] text-[#f3e6cb]/60">
                <span>登录可永久保留分享链接</span>
                <button
                  type="button"
                  onClick={() => {
                    setShareOpen(false);
                    openLogin('登录后即可永久保留作品与分享链接');
                  }}
                  className="shrink-0 text-[#efd08e] underline-offset-2 hover:underline"
                >
                  去登录
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => openRight('ai')}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#efd08e]/60 bg-[#9e3628]/85 px-3.5 text-xs font-medium text-[#fff6e6] backdrop-blur-md transition hover:bg-[#b23f2f]"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span className="@max-2xl:hidden">AI 生成</span>
      </button>
    </>
  );

  return (
    <div ref={rootRef} className="relative h-full w-full overflow-hidden bg-[#14100d] text-[#f3e6cb]">
      <PopupViewerCanvas
        spec={spec}
        editable={!previewMode}
        activeChapterIndex={safeChIdx}
        chapterJumpSeq={chapterJumpSeq}
        selectedLayerId={previewMode ? null : selectedLayerId}
        onBack={() => navigate('/popup')}
        toolbarExtra={toolbarExtra}
        insetLeft={leftOpen ? LEFT_W + GAP : 0}
        insetRight={rightOpen ? RIGHT_W + GAP : 0}
        coverPreview={rightOpen && rightTab === 'cover'}
        onCoverChange={(cover) => {
          const prev = lastCoverRef.current;
          lastCoverRef.current = cover;
          if (prev === 'front' && cover === null && rightTab === 'cover') {
            setRightTab('layer');
          }
        }}
        onChapterChange={(idx) => {
          if (idx !== activeChapterIndex) setActiveChapterIndex(idx);
        }}
        onSelectLayer={(layerId, chIdx) => {
          if (chIdx !== activeChapterIndex) setActiveChapterIndex(chIdx);
          setSelectedLayerId(layerId);
          if (layerId) openRight('layer');
        }}
      />

      {/* 左侧：章节与图层抽屉 */}
      {leftOpen ? (
        <aside className={`${drawerCls} left-3`} style={{ width: LEFT_W }}>
          <div className="flex items-center gap-2 border-b border-[#efd08e]/12 px-3 py-2.5">
            <input
              type="text"
              value={spec.title}
              onChange={(e) => setDraftSpec({ ...spec, title: e.target.value })}
              className="min-w-0 flex-1 truncate rounded-md border border-transparent bg-transparent px-1.5 py-1 font-serif text-sm font-semibold text-[#f3e6cb] outline-none hover:border-[#efd08e]/20 focus:border-[#d4a353] focus:bg-[#231d17]"
              aria-label="书名"
            />
            <button
              type="button"
              onClick={() => openRight('cover')}
              title="设计封面"
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#efd08e]/25 px-2 text-[11px] text-[#f3e6cb]/80 hover:border-[#efd08e] hover:text-[#efd08e]"
            >
              <BookImage className="h-3.5 w-3.5" />
              封面
            </button>
            <button
              type="button"
              onClick={() => setLeftPref(false)}
              title="收起面板"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#f3e6cb]/60 hover:bg-white/5 hover:text-[#efd08e]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between px-3 pt-3 pb-1.5">
            <span className="text-[11px] font-medium tracking-wider text-[#efd08e]">章节 ({spec.chapters.length}/8)</span>
            <button
              type="button"
              disabled={spec.chapters.length >= 8}
              onClick={addChapter}
              className="inline-flex items-center gap-0.5 rounded-md border border-[#efd08e]/25 px-1.5 py-0.5 text-[10px] text-[#f3e6cb] hover:border-[#efd08e] disabled:opacity-40"
            >
              <Plus className="h-3 w-3" />
              加章
            </button>
          </div>
          <div className="max-h-40 space-y-1 overflow-y-auto px-2 pb-2">
            {spec.chapters.map((ch, idx) => (
              <div
                key={ch.id}
                onClick={() => {
                  setActiveChapterIndex(idx);
                  setChapterJumpSeq((n) => n + 1);
                  if (rightTab === 'cover') setRightTab('layer');
                }}
                className={`group flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                  idx === safeChIdx
                    ? 'border border-[#efd08e]/45 bg-[#d4a353]/18 text-[#efd08e]'
                    : 'border border-transparent text-[#f3e6cb]/75 hover:bg-white/5'
                }`}
              >
                <span className="truncate">
                  {String(idx + 1).padStart(2, '0')} · {ch.title}
                </span>
                {spec.chapters.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeChapter(idx);
                    }}
                    className="opacity-0 transition group-hover:opacity-100 hover:text-red-300"
                    title="删除章节"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {activeChapter && (
            <div className="space-y-2 border-y border-[#efd08e]/10 p-3 text-[11px]">
              <input
                type="text"
                value={activeChapter.title}
                onChange={(e) => updateChapter(safeChIdx, { title: e.target.value })}
                placeholder="章节标题"
                className="w-full rounded-lg border border-[#efd08e]/20 bg-[#1f1a14]/80 px-2 py-1 text-[#f3e6cb] outline-none focus:border-[#d4a353]"
              />
              <input
                type="text"
                value={activeChapter.place}
                onChange={(e) => updateChapter(safeChIdx, { place: e.target.value })}
                placeholder="时间 / 地点"
                className="w-full rounded-lg border border-[#efd08e]/15 bg-[#1f1a14]/80 px-2 py-1 text-[#f3e6cb]/85 outline-none focus:border-[#d4a353]"
              />
              <textarea
                rows={3}
                value={activeChapter.desc}
                onChange={(e) => updateChapter(safeChIdx, { desc: e.target.value })}
                placeholder="章节导读"
                className="w-full resize-none rounded-lg border border-[#efd08e]/15 bg-[#1f1a14]/80 px-2 py-1 text-[#f3e6cb]/80 outline-none focus:border-[#d4a353]"
              />
            </div>
          )}

          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-[11px] font-medium tracking-wider text-[#efd08e]">
              本章图层 ({activeChapter?.layers.length || 0}/12)
            </span>
            <button
              type="button"
              disabled={!activeChapter || activeChapter.layers.length >= 12}
              onClick={handleAddLayer}
              className="inline-flex items-center gap-0.5 rounded-md border border-[#efd08e]/25 px-1.5 py-0.5 text-[10px] text-[#f3e6cb] hover:border-[#efd08e] disabled:opacity-40"
            >
              <Plus className="h-3 w-3" />
              加层
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
            {activeChapter?.layers.map((ly) => (
              <button
                key={ly.id}
                type="button"
                onClick={() => {
                  setSelectedLayerId(ly.id);
                  openRight('layer');
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                  ly.id === selectedLayerId
                    ? 'border border-[#efd08e]/45 bg-[#9e3628]/35 text-[#fff6e6]'
                    : 'border border-transparent text-[#f3e6cb]/75 hover:bg-white/5'
                }`}
              >
                <span className="truncate">{ly.name}</span>
                {ly.needsCutout && (
                  <span className="ml-1 shrink-0 rounded bg-amber-500/80 px-1 text-[9px] text-[#1b140d]">抠图</span>
                )}
              </button>
            ))}
          </div>
        </aside>
      ) : (
        !previewMode && (
          <button
            type="button"
            onClick={() => setLeftPref(true)}
            title="展开章节与图层"
            className="absolute top-1/2 left-3 z-30 inline-flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-2xl border border-[#efd08e]/25 bg-[#15110d]/70 px-2 py-3 text-[11px] text-[#f3e6cb] backdrop-blur-md transition hover:border-[#efd08e]/70 hover:text-[#efd08e]"
          >
            <Layers className="h-4 w-4" />
            <span className="[writing-mode:vertical-rl]">章节 · 图层</span>
          </button>
        )
      )}

      {/* 右侧：图层属性 / AI 生成抽屉 */}
      {rightOpen ? (
        <aside className={`${drawerCls} right-3`} style={{ width: RIGHT_W }}>
          <div className="flex items-center border-b border-[#efd08e]/12 text-[11px]">
            <button
              type="button"
              onClick={() => setRightTab('layer')}
              className={`flex-1 py-2.5 font-medium transition ${
                rightTab === 'layer' ? 'border-b-2 border-[#d4a353] text-[#efd08e]' : 'text-[#f3e6cb]/55 hover:text-[#f3e6cb]'
              }`}
            >
              图层属性
            </button>
            <button
              type="button"
              onClick={() => setRightTab('ai')}
              className={`flex-1 py-2.5 font-medium transition ${
                rightTab === 'ai' ? 'border-b-2 border-[#d4a353] text-[#efd08e]' : 'text-[#f3e6cb]/55 hover:text-[#f3e6cb]'
              }`}
            >
              AI 生成
            </button>
            <button
              type="button"
              onClick={() => setRightTab('cover')}
              className={`flex-1 py-2.5 font-medium transition ${
                rightTab === 'cover' ? 'border-b-2 border-[#d4a353] text-[#efd08e]' : 'text-[#f3e6cb]/55 hover:text-[#f3e6cb]'
              }`}
            >
              封面
            </button>
            <button
              type="button"
              onClick={() => setRightPref(false)}
              title="收起面板"
              className="mr-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#f3e6cb]/60 hover:bg-white/5 hover:text-[#efd08e]"
            >
              <PanelRightClose className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {rightTab === 'cover' && activeBook ? (
              <CoverPanel bookId={activeBook.id} spec={spec} onChange={(next) => setDraftSpec(next)} />
            ) : rightTab === 'ai' && activeBook ? (
              <GeneratePanel
                bookId={activeBook.id}
                onSelectAsset={(asset) => {
                  if (asset.kind === 'cover') {
                    openRight('cover');
                  } else if (asset.chapterIndex >= 0) {
                    setActiveChapterIndex(asset.chapterIndex);
                  }
                }}
              />
            ) : (
              <LayerInspector
                bookId={activeBook?.id ?? null}
                layer={selectedLayer}
                onChange={(patch) => {
                  if (selectedLayer) updateLayer(safeChIdx, selectedLayer.id, patch);
                }}
                onDelete={() => {
                  if (selectedLayer) removeLayer(safeChIdx, selectedLayer.id);
                }}
              />
            )}
          </div>
        </aside>
      ) : (
        !previewMode && (
          <button
            type="button"
            onClick={() => setRightPref(true)}
            title="展开图层属性"
            className="absolute top-1/2 right-3 z-30 inline-flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-2xl border border-[#efd08e]/25 bg-[#15110d]/70 px-2 py-3 text-[11px] text-[#f3e6cb] backdrop-blur-md transition hover:border-[#efd08e]/70 hover:text-[#efd08e]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="[writing-mode:vertical-rl]">图层属性</span>
          </button>
        )
      )}
    </div>
  );
}
