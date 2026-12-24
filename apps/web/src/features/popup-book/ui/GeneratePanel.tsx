import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  Palette,
  RefreshCw,
  Scissors,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { getGuestQuota, refreshGuestQuotaFromServer } from '@/shared/lib/config/guestQuota';
import { usePlatformAuth } from '@/shared/store/authStore';
import {
  PopupQuotaExceededError,
  type PopupUserQuotaSummary,
  fetchMyPopupQuota,
  fileToPreviewDataUrl,
  streamPlanPopupBook,
  uploadPopupAsset,
} from '../lib/api';
import { usePopupBookStore } from '../model/popupBookStore';
import type {
  PopupGeneratedAsset,
  PopupPhotoMode,
  PopupPlanBook,
  PopupStylePreset,
} from '../model/types';
import { GenerationProgressBoard } from './GenerationProgressBoard';

interface GeneratePanelProps {
  bookId: string;
  onSelectAsset?: (asset: PopupGeneratedAsset) => void;
}

const STYLE_OPTIONS: Array<{ value: PopupStylePreset; label: string }> = [
  { value: 'auto', label: '自动' },
  { value: 'watercolor', label: '水彩' },
  { value: 'ink', label: '水墨' },
  { value: 'dunhuang', label: '岩彩' },
  { value: 'papercraft', label: '纸雕' },
];

export function GeneratePanel({ bookId, onSelectAsset }: GeneratePanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const planAbortRef = useRef<AbortController | null>(null);
  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const generatingBookId = usePopupBookStore((s) => s.generatingBookId);
  const progress = usePopupBookStore((s) => s.generationProgress);
  const jobs = usePopupBookStore((s) => s.generationJobs);
  const assets = usePopupBookStore((s) => s.generationAssets);
  const startedAt = usePopupBookStore((s) => s.generationStartedAt);
  const thinking = usePopupBookStore((s) => s.generationThinking);
  const storeError = usePopupBookStore((s) => s.generationError);
  const startBookGeneration = usePopupBookStore((s) => s.startBookGeneration);
  const clearGenerationError = usePopupBookStore((s) => s.clearGenerationError);

  const [topic, setTopic] = useState('');
  const [chapterCount, setChapterCount] = useState(2);
  const [stylePreset, setStylePreset] = useState<PopupStylePreset>('auto');
  const [photoMode, setPhotoMode] = useState<PopupPhotoMode>('redraw');
  const [uploads, setUploads] = useState<Array<{ url: string; previewDataUrl: string; name: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [planStage, setPlanStage] = useState<{
    step: 'prepare' | 'thinking' | 'structuring' | 'validating';
    label: string;
    progress: number;
  } | null>(null);
  const [planThought, setPlanThought] = useState('');
  const [plan, setPlan] = useState<PopupPlanBook | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [quotaBadge, setQuotaBadge] = useState<{
    text: string;
    exhausted: boolean;
    reason: string;
  } | null>(null);

  const isGuest = !session?.user;
  const isGenerating = generatingBookId === bookId;
  const prevGeneratingRef = useRef(isGenerating);
  const isQuotaExhausted = Boolean(quotaBadge?.exhausted);
  const error = localError || storeError || (isQuotaExhausted ? quotaBadge?.reason : null);

  const applyUserQuota = (summary: PopupUserQuotaSummary) => {
    setQuotaBadge({
      text: summary.total > 0 ? `${summary.remaining ?? summary.total}/${summary.total}` : '不限',
      exhausted: summary.exhausted,
      reason: summary.exhausted_reason || '今日立体书生成额度已用完，明天自动重置',
    });
  };

  const refreshPanelQuota = () => {
    if (isGuest) {
      void refreshGuestQuotaFromServer().then((q) => {
        const pb = q?.popup_book;
        if (!pb) return;
        setQuotaBadge({
          text: `${pb.remaining}/${pb.total}`,
          exhausted: pb.exhausted,
          reason: '访客免费体验次数已用完，登录后即可继续创作',
        });
      });
      return;
    }
    void fetchMyPopupQuota()
      .then(applyUserQuota)
      .catch(() => undefined);
  };

  useEffect(() => {
    let cancelled = false;
    if (session?.user) {
      void fetchMyPopupQuota()
        .then((summary) => {
          if (!cancelled) applyUserQuota(summary);
        })
        .catch(() => undefined);
      return () => {
        cancelled = true;
      };
    }
    void getGuestQuota()
      .then((q) => {
        const pb = q?.popup_book;
        if (!cancelled && pb) {
          setQuotaBadge({
            text: `${pb.remaining}/${pb.total}`,
            exhausted: pb.exhausted,
            reason: '访客免费体验次数已用完，登录后即可继续创作',
          });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  useEffect(() => {
    if (prevGeneratingRef.current && !isGenerating) {
      refreshPanelQuota();
    }
    prevGeneratingRef.current = isGenerating;
  });

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setLocalError(null);
    setUploading(true);
    try {
      const next: Array<{ url: string; previewDataUrl: string; name: string }> = [];
      for (const file of Array.from(files).slice(0, Math.max(0, 6 - uploads.length))) {
        const [res, previewDataUrl] = await Promise.all([
          uploadPopupAsset(bookId, file),
          fileToPreviewDataUrl(file, 1024),
        ]);
        next.push({ url: res.url, previewDataUrl, name: file.name });
      }
      setUploads((prev) => [...prev, ...next]);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '图片上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handlePlan = async () => {
    if (!topic.trim()) {
      setLocalError('请先填写立体书主题或故事描述');
      return;
    }
    if (isQuotaExhausted) {
      const msg = quotaBadge?.reason || '今日额度已用完';
      setLocalError(msg);
      if (isGuest) openLogin(msg);
      return;
    }
    planAbortRef.current?.abort();
    const controller = new AbortController();
    planAbortRef.current = controller;
    setLocalError(null);
    clearGenerationError();
    setPlanning(true);
    setPlanThought('');
    setPlanStage({ step: 'prepare', label: '正在准备主题与照片...', progress: 10 });
    try {
      const nextPlan = await streamPlanPopupBook(
        {
          topic: topic.trim(),
          chapter_count: chapterCount,
          photo_mode: photoMode,
          style_preset: stylePreset,
          uploaded_urls: uploads.map((u) => u.url),
          image_data_urls: uploads.map((u) => u.previewDataUrl),
        },
        (evt) => {
          if (evt.event === 'stage') setPlanStage(evt.data);
          else if (evt.event === 'thought') setPlanThought((prev) => prev + evt.data.delta);
        },
        controller.signal,
      );
      if (planAbortRef.current === controller) setPlan(nextPlan);
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = err instanceof Error ? err.message : '构思大纲失败';
      setLocalError(msg);
      if (err instanceof PopupQuotaExceededError) {
        if (isGuest) openLogin(msg);
        refreshPanelQuota();
      }
    } finally {
      if (planAbortRef.current === controller) {
        planAbortRef.current = null;
        setPlanning(false);
      }
    }
  };

  const handleConfirmGenerate = () => {
    if (!plan) return;
    if (isQuotaExhausted) {
      const msg = quotaBadge?.reason || '今日额度已用完';
      setLocalError(msg);
      if (isGuest) openLogin(msg);
      return;
    }
    setLocalError(null);
    clearGenerationError();
    const confirmed = plan;
    setPlan(null);
    void startBookGeneration(bookId, {
      topic: topic.trim(),
      chapter_count: confirmed.chapters.length,
      uploaded_urls: photoMode === 'cutout' ? uploads.map((u) => u.url) : [],
      photo_mode: photoMode,
      style_preset: stylePreset,
      plan: confirmed,
    }).finally(() => {
      refreshPanelQuota();
    });
  };

  return (
    <div className="flex flex-col gap-3.5 p-4 text-xs text-[#f3e6cb]">
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="text-[11px] font-medium tracking-wider text-[#efd08e]">AI 创作与重绘</div>
          {quotaBadge && (
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium tabular-nums ${
                quotaBadge.exhausted
                  ? 'border-[#c9604d]/55 bg-[#5c2018]/75 text-[#ffd7cf]'
                  : 'border-[#efd08e]/30 bg-[#2a1f16]/80 text-[#efd08e]'
              }`}
            >
              {quotaBadge.exhausted ? `已用完 ${quotaBadge.text}` : `剩余 ${quotaBadge.text}`}
            </span>
          )}
        </div>
        <p className="text-[11px] leading-relaxed text-[#f3e6cb]/65">
          输入主题并上传 0–6 张图片，AI 先看图构思分章大纲，确认后再绘制到 3D 舞台。
        </p>
      </div>

      {/* 实时思考摘要（正在生成或刚生成完） */}
      {thinking && (thinking.story_concept || thinking.photo_notes.length > 0) && (
        <div className="space-y-2 rounded-xl border border-[#efd08e]/22 bg-[#221b14]/80 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#efd08e]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI 导演思考手记</span>
          </div>
          {thinking.photo_notes.length > 0 && (
            <ul className="space-y-1 text-[10px] leading-relaxed text-[#f3e6cb]/78">
              {thinking.photo_notes.map((note, idx) => (
                <li key={idx}>• {note}</li>
              ))}
            </ul>
          )}
          {thinking.story_concept && (
            <p className="text-[10px] leading-relaxed text-[#f3e6cb]/74">{thinking.story_concept}</p>
          )}
        </div>
      )}

      {/* 可视化进度看板（总进度 + 实时图片缩略图墙 + 任务队列） */}
      {(isGenerating || jobs.length > 0 || assets.length > 0 || (progress && progress.total > 0)) && (
        <GenerationProgressBoard
          isGenerating={isGenerating}
          progress={progress}
          jobs={jobs}
          assets={assets}
          startedAt={startedAt}
          onSelectAsset={onSelectAsset}
        />
      )}

      {/* 构思阶段的实时思考流 */}
      {planning && planStage && (
        <div className="space-y-2 rounded-xl border border-[#efd08e]/28 bg-[#1c1510] p-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-medium text-[#efd08e]">{planStage.label}</span>
            <button
              type="button"
              onClick={() => {
                planAbortRef.current?.abort();
                planAbortRef.current = null;
                setPlanning(false);
                setPlanStage(null);
              }}
              className="shrink-0 text-[10px] text-[#f3e6cb]/60 hover:text-red-200"
            >
              取消
            </button>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#f3e6cb]/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#b85a35] to-[#efd08e] transition-all duration-500"
              style={{ width: `${Math.max(8, planStage.progress)}%` }}
            />
          </div>
          <p className="max-h-28 overflow-y-auto whitespace-pre-wrap text-[10px] leading-relaxed text-[#f3e6cb]/80">
            {planThought || '正在观察参考图特征并推演分章剧情…'}
          </p>
        </div>
      )}

      {!isGenerating && !plan && (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#f3e6cb]/80">参考照片（{uploads.length}/6）</span>
              <button
                type="button"
                disabled={uploading || uploads.length >= 6}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[#efd08e]/30 bg-white/5 px-2 py-1 text-[11px] text-[#efd08e] hover:border-[#efd08e] disabled:opacity-45"
              >
                {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImagePlus className="h-3 w-3" />}
                <span>上传图片</span>
              </button>
            </div>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            {uploads.length > 0 && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {uploads.map((item, idx) => (
                    <div
                      key={`${item.url}-${idx}`}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-[#efd08e]/25 bg-black/30"
                    >
                      <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setUploads((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition group-hover:opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setPhotoMode('redraw')}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5 transition ${
                      photoMode === 'redraw'
                        ? 'border-[#efd08e]/65 bg-[#d4a353]/20 text-[#efd08e]'
                        : 'border-[#efd08e]/15 bg-white/[0.03] text-[#f3e6cb]/65'
                    }`}
                  >
                    <Palette className="h-3 w-3" />
                    <span>绘本重绘</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoMode('cutout')}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5 transition ${
                      photoMode === 'cutout'
                        ? 'border-[#efd08e]/65 bg-[#d4a353]/20 text-[#efd08e]'
                        : 'border-[#efd08e]/15 bg-white/[0.03] text-[#f3e6cb]/65'
                    }`}
                  >
                    <Scissors className="h-3 w-3" />
                    <span>原图抠图</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] text-[#f3e6cb]/80">主题与故事描述</span>
            <textarea
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="例如：重新生成一本「午后阳光花园」双章立体绘本..."
              className="w-full resize-none rounded-xl border border-[#efd08e]/25 bg-[#1a1510] px-3 py-2 text-xs text-[#f3e6cb] placeholder-[#f3e6cb]/35 outline-none focus:border-[#d4a353]"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-[11px] text-[#f3e6cb]/80">画风</span>
            <div className="flex flex-wrap gap-1">
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStylePreset(opt.value)}
                  className={`rounded-full border px-2 py-0.5 text-[10px] transition ${
                    stylePreset === opt.value
                      ? 'border-[#efd08e]/65 bg-[#d4a353]/22 text-[#efd08e]'
                      : 'border-[#efd08e]/15 bg-white/[0.03] text-[#f3e6cb]/65'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#f3e6cb]/80">
              <span>章节数</span>
              <span className="font-mono text-[#efd08e]">{chapterCount} 章</span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              step={1}
              value={chapterCount}
              onChange={(e) => setChapterCount(Number(e.target.value))}
              className="w-full accent-[#efd08e]"
            />
          </label>

          <button
            type="button"
            disabled={planning || uploading || isQuotaExhausted}
            onClick={() => void handlePlan()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#efd08e]/55 bg-gradient-to-br from-[#ad3d2e] to-[#7d261b] px-4 py-2 text-xs font-medium text-[#fff6e6] shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {planning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isQuotaExhausted ? (
              <Lock className="h-4 w-4" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            <span>
              {planning ? '正在看图构思...' : isQuotaExhausted ? '额度已用完' : '先构思分章大纲'}
            </span>
          </button>
        </>
      )}

      {!isGenerating && plan && (
        <div className="space-y-3 rounded-xl border border-[#efd08e]/22 bg-[#1a140f] p-3">
          <input
            type="text"
            value={plan.title}
            onChange={(e) => setPlan({ ...plan, title: e.target.value })}
            className="w-full rounded-lg border border-[#efd08e]/20 bg-[#120e0a] px-2.5 py-1.5 font-serif text-sm font-semibold text-[#f7ebd3] outline-none focus:border-[#d4a353]"
          />
          {plan.thinking.story_concept && (
            <p className="text-[10px] leading-relaxed text-[#f3e6cb]/75">{plan.thinking.story_concept}</p>
          )}
          <div className="space-y-2">
            {plan.chapters.map((ch, idx) => (
              <div key={idx} className="rounded-lg border border-[#efd08e]/14 bg-black/25 p-2 text-[10px]">
                <div className="font-serif text-xs text-[#efd08e]">
                  {String(idx + 1).padStart(2, '0')} · {ch.title}
                </div>
                <div className="mt-0.5 text-[#f3e6cb]/70">{ch.desc}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPlan(null)}
              className="inline-flex items-center justify-center gap-1 rounded-full border border-[#efd08e]/25 bg-white/5 px-3 py-1.5 text-[11px] text-[#f3e6cb]"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>返回</span>
            </button>
            <button
              type="button"
              disabled={planning}
              onClick={() => void handlePlan()}
              className="inline-flex items-center justify-center gap-1 rounded-full border border-[#efd08e]/25 bg-white/5 px-3 py-1.5 text-[11px] text-[#efd08e]"
            >
              <RefreshCw className="h-3 w-3" />
              <span>重写</span>
            </button>
          </div>
          <button
            type="button"
            disabled={isQuotaExhausted}
            onClick={handleConfirmGenerate}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#efd08e]/65 bg-gradient-to-br from-[#ad3d2e] to-[#7d261b] px-4 py-2 text-xs font-medium text-[#fff6e6] shadow-lg hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isQuotaExhausted ? <Lock className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            <span>{isQuotaExhausted ? '额度已用完' : '确认大纲 · 覆盖绘制'}</span>
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-400/30 bg-red-500/15 p-2.5 text-[11px] text-red-200">
          {error}
        </div>
      )}
    </div>
  );
}
