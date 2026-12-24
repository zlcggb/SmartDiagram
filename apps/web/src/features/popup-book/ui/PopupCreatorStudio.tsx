import { type DragEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  Music,
  Palette,
  Play,
  RefreshCw,
  Scissors,
  Sparkles,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import { getGuestQuota, refreshGuestQuotaFromServer } from '@/shared/lib/config/guestQuota';
import type { GuestQuotaStatus } from '@/shared/lib/config/guestSession';
import { usePlatformAuth } from '@/shared/store/authStore';
import {
  PopupQuotaExceededError,
  type PopupUserQuotaSummary,
  fetchMyPopupQuota,
  fileToPreviewDataUrl,
  streamPlanPopupBook,
  uploadPopupAsset,
} from '../lib/api';
import {
  DEFAULT_POPUP_BGM_ID,
  POPUP_BGM_PRESETS,
  type PopupBgmId,
  type PopupBgmPreset,
} from '../engine/sound';
import { usePopupBookStore } from '../model/popupBookStore';
import type {
  PopupPhotoMode,
  PopupPlanBook,
  PopupPlanChapter,
  PopupStylePreset,
} from '../model/types';

interface LocalPhoto {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
}

const TOPIC_INSPIRATIONS: Array<{ label: string; topic: string }> = [
  { label: '宠物慢时光', topic: '把我家小猫的日常做成一本阳光午后立体绘本' },
  { label: '山谷露营记', topic: '周末带着帐篷和灯火去山谷溪边露营看星空' },
  { label: '古城夜游', topic: '提着纸灯笼走进雨后青石板古城，听风铃赏夜市' },
  { label: '成长纪念册', topic: '记录小朋友第一次去海边追浪花、堆沙堡的快乐周末' },
  { label: '海岛假日', topic: '白房子、蓝海岸与帆船，一场温柔的夏日海岛漫游' },
];

const CHAPTER_OPTIONS = [1, 2, 3, 4] as const;

const STYLE_OPTIONS: Array<{ value: PopupStylePreset; label: string }> = [
  { value: 'auto', label: 'AI 自动定调' },
  { value: 'watercolor', label: '蜡笔水彩' },
  { value: 'ink', label: '水墨淡彩' },
  { value: 'dunhuang', label: '岩彩壁画' },
  { value: 'papercraft', label: '奇幻纸雕' },
];

function estimateAssetCount(plan: PopupPlanBook): number {
  let count = 1; // cover
  for (const ch of plan.chapters) {
    count += 2; // page art + backdrop
    if (ch.main.source === 'generate') count += 1;
    const hasSmallGen = [...ch.characters, ...ch.sky].some((it) => it.source === 'generate');
    if (hasSmallGen) count += 1; // sprite sheet
  }
  return count;
}

export function PopupCreatorStudio({ sectionId = 'popup-creator-studio' }: { sectionId?: string }) {
  const navigate = useNavigate();
  const session = usePlatformAuth((s) => s.session);
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const createBook = usePopupBookStore((s) => s.createBook);
  const startBookGeneration = usePopupBookStore((s) => s.startBookGeneration);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photosRef = useRef<LocalPhoto[]>([]);
  const mountedRef = useRef(true);
  const planAbortRef = useRef<AbortController | null>(null);
  const thoughtBoxRef = useRef<HTMLDivElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const [topic, setTopic] = useState('');
  const [chapterCount, setChapterCount] = useState<number>(2);
  const [stylePreset, setStylePreset] = useState<PopupStylePreset>('auto');
  const [bgmId, setBgmId] = useState<PopupBgmId>(DEFAULT_POPUP_BGM_ID);
  const [previewingBgmId, setPreviewingBgmId] = useState<PopupBgmId | null>(null);
  const [photoMode, setPhotoMode] = useState<PopupPhotoMode>('redraw');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [dragging, setDragging] = useState(false);
  const [guestQuota, setGuestQuota] = useState<GuestQuotaStatus | null>(null);
  const [userQuota, setUserQuota] = useState<PopupUserQuotaSummary | null>(null);

  const [planning, setPlanning] = useState(false);
  const [planStage, setPlanStage] = useState<{
    step: 'prepare' | 'thinking' | 'structuring' | 'validating';
    label: string;
    progress: number;
    detail?: string;
  } | null>(null);
  const [planThought, setPlanThought] = useState('');
  const [planPreviews, setPlanPreviews] = useState<
    Array<{ kind: string; text: string; index?: number }>
  >([]);
  const [planElapsed, setPlanElapsed] = useState(0);
  const [committing, setCommitting] = useState(false);
  const [commitStage, setCommitStage] = useState<string>('');
  const [plan, setPlan] = useState<PopupPlanBook | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isGuest = !session?.user;
  const popupQuota = guestQuota?.popup_book ?? {
    total: 1,
    used: 0,
    remaining: 1,
    exhausted: false,
    max_chapters: 1,
  };
  const maxChapters = isGuest ? Math.max(1, popupQuota.max_chapters ?? 1) : 4;
  const effectiveChapters = isGuest ? Math.min(chapterCount, maxChapters) : chapterCount;
  const isUserExhausted = !isGuest && Boolean(userQuota?.exhausted);
  const userExhaustedMsg =
    userQuota?.exhausted_reason || '今日立体书生成额度已用完，明天自动重置';

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  const stopPreviewBgm = () => {
    const audio = previewAudioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      previewAudioRef.current = null;
    }
    setPreviewingBgmId(null);
  };

  const togglePreviewBgm = (preset: PopupBgmPreset) => {
    if (previewingBgmId === preset.id) {
      stopPreviewBgm();
      return;
    }
    stopPreviewBgm();
    if (typeof Audio === 'undefined') return;
    const audio = new Audio(preset.previewUrl);
    audio.volume = 0.6;
    audio.onended = () => {
      if (previewAudioRef.current === audio) {
        previewAudioRef.current = null;
        setPreviewingBgmId(null);
      }
    };
    previewAudioRef.current = audio;
    setPreviewingBgmId(preset.id);
    void audio.play().catch(() => {
      if (previewAudioRef.current === audio) {
        previewAudioRef.current = null;
        setPreviewingBgmId(null);
      }
    });
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      planAbortRef.current?.abort();
      stopPreviewBgm();
      for (const item of photosRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  useEffect(() => {
    if (!planning) return;
    const t0 = Date.now();
    const timer = window.setInterval(() => {
      setPlanElapsed(Math.max(0, Math.floor((Date.now() - t0) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [planning]);

  useEffect(() => {
    if (thoughtBoxRef.current) {
      thoughtBoxRef.current.scrollTop = thoughtBoxRef.current.scrollHeight;
    }
  }, [planThought]);

  useEffect(() => {
    let cancelled = false;
    if (session?.user) {
      void fetchMyPopupQuota()
        .then((summary) => {
          if (!cancelled) setUserQuota(summary);
        })
        .catch(() => {
          // 网络抖动时保持静默，由后端提交前兜底拦截
        });
      return () => {
        cancelled = true;
      };
    }
    void getGuestQuota()
      .then((quota) => {
        if (!cancelled) setGuestQuota(quota);
      })
      .catch(() => {
        // 保持默认 1/1 兜底展示
      });
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const addFiles = (files: FileList | File[] | null) => {
    if (!files) return;
    const list = Array.from(files).filter((f) => /^image\/(png|jpe?g|webp)$/i.test(f.type));
    if (list.length === 0) {
      setError('请选择 PNG、JPG 或 WebP 格式的图片');
      return;
    }
    setError(null);
    setPhotos((prev) => {
      const slots = Math.max(0, 6 - prev.length);
      if (slots === 0) return prev;
      const added: LocalPhoto[] = list.slice(0, slots).map((file, idx) => ({
        id: `${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
      }));
      return [...prev, ...added];
    });
  };

  const removePhoto = (photoId: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== photoId);
    });
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (planning || committing) return;
    addFiles(e.dataTransfer.files);
  };

  const syncQuota = () => {
    if (isGuest) {
      void refreshGuestQuotaFromServer().then((quota) => {
        if (quota && mountedRef.current) setGuestQuota(quota);
      });
      return;
    }
    void fetchMyPopupQuota()
      .then((summary) => {
        if (mountedRef.current) setUserQuota(summary);
      })
      .catch(() => undefined);
  };

  const handleCancelPlan = () => {
    planAbortRef.current?.abort();
    planAbortRef.current = null;
    setPlanning(false);
    setPlanStage(null);
  };

  const handlePlan = async () => {
    if (!topic.trim()) {
      setError('先写一句主题吧，哪怕只有几个字，AI 会结合照片帮你展开完整故事');
      return;
    }
    if (isGuest && popupQuota.exhausted) {
      const msg = '访客免费体验次数已用完，登录后即可继续创作并保存';
      setError(msg);
      openLogin(msg);
      return;
    }
    if (isUserExhausted) {
      setError(userExhaustedMsg);
      return;
    }
    planAbortRef.current?.abort();
    const controller = new AbortController();
    planAbortRef.current = controller;

    setError(null);
    setPlanning(true);
    setPlanThought('');
    setPlanPreviews([]);
    setPlanElapsed(0);
    setPlanStage({
      step: 'prepare',
      label: '正在准备主题与参考照片...',
      progress: 8,
      detail: `共 ${photos.length} 张参考图 · 规划 ${effectiveChapters} 章`,
    });

    try {
      const imageDataUrls = await Promise.all(photos.map((p) => fileToPreviewDataUrl(p.file, 1024)));
      const nextPlan = await streamPlanPopupBook(
        {
          topic: topic.trim(),
          chapter_count: effectiveChapters,
          photo_mode: photoMode,
          style_preset: stylePreset,
          image_data_urls: imageDataUrls,
        },
        (evt) => {
          if (evt.event === 'stage') {
            setPlanStage(evt.data);
          } else if (evt.event === 'thought') {
            setPlanThought((prev) => prev + evt.data.delta);
          } else if (evt.event === 'preview') {
            setPlanPreviews((prev) => [...prev, evt.data]);
          }
        },
        controller.signal,
      );
      if (mountedRef.current && planAbortRef.current === controller) {
        setPlan(nextPlan);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = err instanceof Error ? err.message : 'AI 构思大纲失败，请稍后重试';
      setError(msg);
      if (isGuest && err instanceof PopupQuotaExceededError) {
        openLogin(msg);
      }
      if (err instanceof PopupQuotaExceededError) {
        syncQuota();
      }
    } finally {
      if (planAbortRef.current === controller) {
        planAbortRef.current = null;
        if (mountedRef.current) {
          setPlanning(false);
        }
      }
    }
  };

  const updatePlanChapter = (index: number, patch: Partial<PopupPlanChapter>) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        chapters: prev.chapters.map((ch, i) => (i === index ? { ...ch, ...patch } : ch)),
      };
    });
  };

  const handleConfirmAndGenerate = async () => {
    if (!plan) return;
    if (isGuest && popupQuota.exhausted) {
      const msg = '访客免费体验次数已用完，登录后即可继续创作并保存';
      setError(msg);
      openLogin(msg);
      return;
    }
    if (isUserExhausted) {
      setError(userExhaustedMsg);
      return;
    }
    setError(null);
    setCommitting(true);
    setCommitStage('正在创建立体书...');
    try {
      const created = await createBook(plan.title.trim() || '我的立体书');
      let uploadedUrls: string[] = [];
      if (photos.length > 0 && photoMode === 'cutout') {
        setCommitStage(`正在上传参考照片（${photos.length} 张）...`);
        const results = await Promise.all(photos.map((p) => uploadPopupAsset(created.id, p.file)));
        uploadedUrls = results.map((r) => r.url);
      }
      setCommitStage('正在进入 3D 舞台...');
      stopPreviewBgm();
      const generationTask = startBookGeneration(created.id, {
        topic: topic.trim(),
        chapter_count: isGuest ? Math.min(plan.chapters.length, maxChapters) : plan.chapters.length,
        uploaded_urls: uploadedUrls,
        photo_mode: photoMode,
        style_preset: stylePreset,
        bgm: bgmId,
        plan,
      });
      syncQuota();
      void generationTask.finally(() => {
        syncQuota();
      });
      navigate(`/popup/${created.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '创建或上传照片失败，请重试';
      setError(msg);
      if (isGuest && err instanceof PopupQuotaExceededError) {
        openLogin(msg);
      }
      if (err instanceof PopupQuotaExceededError) {
        syncQuota();
      }
      setCommitting(false);
      setCommitStage('');
    }
  };

  const busy = planning || committing;
  const userQuotaBadgeText = userQuota
    ? userQuota.exhausted
      ? userQuota.total > 0
        ? `今日额度已用完 ${userQuota.remaining ?? 0}/${userQuota.total}`
        : '额度已用完'
      : userQuota.total > 0
        ? `今日剩余 ${userQuota.remaining ?? userQuota.total}/${userQuota.total}`
        : '今日额度 不限'
    : null;
  const userQuotaTooltip = userQuota
    ? `当前档位：${userQuota.account_tier}${
        userQuota.monthly_cost_limit && userQuota.monthly_cost_limit > 0
          ? ` · 本月费用 ¥${(userQuota.monthly_cost_used ?? 0).toFixed(2)} / ¥${userQuota.monthly_cost_limit.toFixed(2)}`
          : ''
      }`
    : undefined;

  return (
    <section
      id={sectionId}
      className="relative mb-8 overflow-hidden rounded-2xl border border-[#f3e6cb]/12 bg-[#1c1814] sm:mb-10 sm:rounded-[20px]"
    >
      <div className="p-4 sm:p-6">
        {/* 头部标题与阶段指示 */}
        <div className="mb-3.5 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="max-w-2xl">
            <div className="mb-1.5 hidden items-center gap-2 text-xs text-[#efd08e]/85 sm:flex">
              <span className="inline-block h-px w-5 shrink-0 bg-[#efd08e]/60" />
              <span>看图构思 · 纸艺重绘</span>
            </div>
            <h2
              className="font-serif font-medium leading-snug tracking-wide text-[#f7ebd3] [text-wrap:balance]"
              style={{ fontSize: 'clamp(20px, 5vw, 26px)' }}
            >
              输入一个主题，附上几张照片，折成一本 3D 立体书
            </h2>
            <p className="mt-1.5 hidden text-[13px] leading-relaxed text-[#f3e6cb]/65 sm:block">
              先看图生成分章大纲，确认后再绘制。
            </p>
          </div>

          <div className="flex w-full flex-col items-start gap-2 sm:w-auto sm:items-end">
            {isGuest && (
              popupQuota.exhausted ? (
                <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#c9604d]/40 bg-[#5c2018]/65 px-3 py-1.5 text-xs text-[#ffd7cf] sm:w-auto">
                  <span className="truncate">免费体验已用完</span>
                  <button
                    type="button"
                    onClick={() => openLogin('访客免费体验次数已用完，登录后即可继续创作并保存')}
                    className="shrink-0 whitespace-nowrap rounded-md bg-[#d4a353] px-2.5 py-0.5 text-[11px] font-medium text-[#1b120b] transition-colors hover:brightness-110"
                  >
                    登录继续
                  </button>
                </div>
              ) : (
                <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#f3e6cb]/12 bg-[#151210]/80 px-3 py-1.5 text-xs text-[#f3e6cb]/85 sm:w-auto">
                  <span className="truncate tabular-nums">
                    免费体验 {popupQuota.remaining}/{popupQuota.total} 本（限 {maxChapters} 章）
                  </span>
                  <button
                    type="button"
                    onClick={() => openLogin('登录后即可创作 2–4 章长篇立体书并永久保存')}
                    className="shrink-0 whitespace-nowrap rounded-md border border-[#efd08e]/30 bg-[#d4a353]/15 px-2 py-0.5 text-[11px] font-medium text-[#efd08e] transition-colors hover:border-[#efd08e]/60 hover:bg-[#d4a353]/25"
                  >
                    <span className="sm:hidden">登录解锁</span>
                    <span className="hidden sm:inline">登录解锁多章</span>
                  </button>
                </div>
              )
            )}
            {!isGuest && userQuotaBadgeText && (
              <div
                title={userQuotaTooltip}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums ${
                  isUserExhausted
                    ? 'border-[#c9604d]/45 bg-[#5c2018]/65 text-[#ffd7cf]'
                    : 'border-[#f3e6cb]/12 bg-[#151210]/80 text-[#f3e6cb]/88'
                }`}
              >
                {userQuotaBadgeText}
              </div>
            )}
            <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
              <span className={!plan ? 'font-medium text-[#efd08e]' : 'text-[#f3e6cb]/45'}>
                01 主题与照片
              </span>
              <span className="text-[#f3e6cb]/30">→</span>
              <span className={plan ? 'font-medium text-[#efd08e]' : 'text-[#f3e6cb]/45'}>
                02 确认大纲
              </span>
            </div>
          </div>
        </div>

        {!plan ? (
          /* -------------------- 阶段一：输入主题与照片托盘 -------------------- */
          <div className="space-y-4 sm:space-y-5">
            <div className="grid gap-4 lg:grid-cols-[1.22fr_0.98fr] lg:gap-5">
              {/* 左侧：一句话主题 + 灵感速填 */}
              <div className="flex min-w-0 flex-col justify-between rounded-xl border border-[#f3e6cb]/10 bg-[#14110e]/85 p-3.5 sm:p-4">
                <div>
                  <label htmlFor="popup-creator-topic" className="mb-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#f3e6cb]">这一本立体书想讲什么？</span>
                    <span className="hidden shrink-0 text-[11px] text-[#f3e6cb]/48 sm:inline">一句话即可，越自然越好</span>
                  </label>
                  <textarea
                    id="popup-creator-topic"
                    rows={4}
                    disabled={busy}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="例如：周末带我家柴犬去山谷露营，晚上一起点篝火看星星..."
                    className="w-full resize-none rounded-lg border border-[#f3e6cb]/14 bg-[#1c1814] px-3.5 py-3 text-base leading-relaxed text-[#f7ebd3] placeholder-[#f3e6cb]/35 outline-none transition-colors focus:border-[#d4a353] focus:bg-[#221d17] sm:text-sm"
                  />
                </div>

                <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
                  <span className="mr-1 shrink-0 text-[11px] text-[#efd08e]/70">
                    灵感速填
                  </span>
                  {TOPIC_INSPIRATIONS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setTopic(preset.topic);
                        setError(null);
                      }}
                      className="min-h-[34px] shrink-0 rounded-lg border border-[#f3e6cb]/12 bg-[#1e1a16] px-2.5 py-1.5 text-xs text-[#f3e6cb]/80 transition-colors hover:border-[#efd08e]/45 hover:bg-[#d4a353]/12 hover:text-[#efd08e] disabled:opacity-45"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 右侧：拍立得照片托盘 */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!busy) setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`flex min-w-0 flex-col rounded-xl border border-dashed p-3.5 transition-colors sm:p-4 ${
                  dragging
                    ? 'border-[#efd08e] bg-[#d4a353]/10'
                    : 'border-[#f3e6cb]/18 bg-[#14110e]/85 hover:border-[#efd08e]/40'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-[#f3e6cb]">参考照片</span>
                    <span className="ml-2 text-xs text-[#f3e6cb]/48 tabular-nums">
                      {photos.length}/6 张（可选）
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={busy || photos.length >= 6}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#f3e6cb]/15 bg-[#1e1a16] px-3 text-xs text-[#efd08e] transition-colors hover:border-[#efd08e]/50 hover:bg-[#d4a353]/12 disabled:opacity-40"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>选择图片</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>

                {photos.length === 0 ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex min-h-[88px] flex-1 flex-col items-center justify-center gap-2 rounded-lg bg-white/[0.02] px-4 py-3 text-center transition-colors hover:bg-white/[0.04] sm:min-h-[120px]"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#efd08e]/25 bg-[#d4a353]/10 text-[#efd08e]">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <p className="text-xs text-[#f3e6cb]/70">添加 1–6 张照片（可选，不传也可创作）</p>
                  </button>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-[#f3e6cb]/20 bg-[#f4ebd4] p-1"
                      >
                        <img
                          src={photo.previewUrl}
                          alt={photo.name}
                          className="h-full w-full rounded-[4px] object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 rounded bg-black/72 px-1.5 py-0.5 font-mono text-[10px] text-[#efd08e] tabular-nums">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => removePhoto(photo.id)}
                          aria-label={`移除照片 ${photo.name}`}
                          className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white opacity-95 transition-colors hover:bg-[#9e3628]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {photos.length < 6 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#f3e6cb]/22 text-xs text-[#efd08e]/80 transition-colors hover:border-[#efd08e]/60 hover:bg-[#d4a353]/10"
                      >
                        <ImagePlus className="h-4 w-4" />
                        <span>再加一张</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 底部控制条：章节数 / 画风 / 照片融合方式 / 主动作 */}
            <div className="flex flex-col gap-3 rounded-xl border border-[#f3e6cb]/10 bg-[#14110e]/85 px-3.5 py-3.5 sm:px-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-xs text-[#f3e6cb]/55">章节</span>
                  <div className="flex items-center gap-1 rounded-lg border border-[#f3e6cb]/10 bg-[#1c1814] p-1">
                    {CHAPTER_OPTIONS.map((num) => {
                      const locked = isGuest && num > maxChapters;
                      const selected = effectiveChapters === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (locked) {
                              const msg = '登录后即可创作 2–4 章长篇立体书并永久保存';
                              setError(`访客体验版支持 ${maxChapters} 章立体书，${msg}`);
                              openLogin(msg);
                              return;
                            }
                            setError(null);
                            setChapterCount(num);
                          }}
                          title={locked ? '登录后解锁多章节长篇立体书' : undefined}
                          className={`inline-flex min-h-[32px] items-center gap-1 rounded-md px-2.5 text-xs tabular-nums transition-colors ${
                            selected
                              ? 'bg-[#d4a353]/22 font-medium text-[#efd08e]'
                              : locked
                                ? 'text-[#f3e6cb]/42 hover:bg-white/5 hover:text-[#efd08e]/85'
                                : 'text-[#f3e6cb]/70 hover:text-[#f3e6cb]'
                          }`}
                        >
                          {locked && <Lock className="h-3 w-3 opacity-80" />}
                          <span>{num} 章</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="mr-0.5 shrink-0 text-xs text-[#f3e6cb]/55">画风</span>
                  <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
                    {STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={busy}
                        onClick={() => setStylePreset(opt.value)}
                        className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                          stylePreset === opt.value
                            ? 'border-[#efd08e]/50 bg-[#d4a353]/18 text-[#efd08e]'
                            : 'border-[#f3e6cb]/12 bg-[#1e1a16] text-[#f3e6cb]/70 hover:border-[#efd08e]/40 hover:text-[#f3e6cb]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex min-w-0 w-full items-center gap-1.5">
                  <span className="mr-0.5 inline-flex shrink-0 items-center gap-1 text-xs text-[#f3e6cb]/55">
                    <Music className="h-3.5 w-3.5" />
                    <span>配乐</span>
                  </span>
                  <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
                    {POPUP_BGM_PRESETS.map((preset) => {
                      const selected = bgmId === preset.id;
                      const playing = previewingBgmId === preset.id;
                      return (
                        <div
                          key={preset.id}
                          title={preset.hint}
                          className={`inline-flex min-h-[36px] shrink-0 items-center rounded-lg border transition-colors ${
                            selected
                              ? 'border-[#efd08e]/50 bg-[#d4a353]/18 text-[#efd08e]'
                              : 'border-[#f3e6cb]/12 bg-[#1e1a16] text-[#f3e6cb]/70 hover:border-[#efd08e]/40 hover:text-[#f3e6cb]'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setBgmId(preset.id)}
                            className="h-full px-2.5 py-1 text-xs disabled:opacity-50"
                          >
                            {preset.label}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            aria-label={playing ? `停止试听 ${preset.label}` : `试听 ${preset.label}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePreviewBgm(preset);
                            }}
                            className={`mr-1 inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors disabled:opacity-50 ${
                              playing
                                ? 'bg-[#efd08e]/25 text-[#efd08e]'
                                : 'text-[#f3e6cb]/55 hover:bg-white/10 hover:text-[#efd08e]'
                            }`}
                          >
                            {playing ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Play className="h-3 w-3 fill-current" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={busy || isUserExhausted}
                onClick={() => void handlePlan()}
                title={isUserExhausted ? userExhaustedMsg : undefined}
                className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[#efd08e]/35 bg-[#9e3628] px-5 text-sm font-medium text-[#fff6e6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:bg-[#b23f2f] disabled:cursor-not-allowed disabled:opacity-50 xl:w-auto"
              >
                {planning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{planStage?.label || 'AI 正在看图构思故事...'}</span>
                  </>
                ) : isUserExhausted ? (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>今日额度已用完</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" />
                    <span>AI 看图思考 · 生成故事大纲</span>
                  </>
                )}
              </button>
            </div>

            {planning && planStage && (
              <div className="space-y-3.5 rounded-xl border border-[#efd08e]/25 bg-[#14110e]/92 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#d4a353]" />
                    <span className="text-xs font-medium text-[#f7ebd3]">{planStage.label}</span>
                    {planStage.detail && (
                      <span className="hidden text-xs text-[#f3e6cb]/50 sm:inline">
                        · {planStage.detail}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="font-mono text-[#efd08e]">{planStage.progress}%</span>
                    <span className="text-[#f3e6cb]/60">
                      已用 {String(Math.floor(planElapsed / 60)).padStart(2, '0')}:
                      {String(planElapsed % 60).padStart(2, '0')}
                    </span>
                    <span className="hidden text-[#f3e6cb]/45 md:inline">
                      预计 {effectiveChapters >= 3 ? '20–45' : '12–28'} 秒
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelPlan}
                      className="min-h-[30px] rounded-lg border border-[#f3e6cb]/15 bg-[#1e1a16] px-2.5 py-0.5 text-xs text-[#f3e6cb]/75 transition-colors hover:border-red-400/50 hover:text-red-200"
                    >
                      取消
                    </button>
                  </div>
                </div>

                {/* 进度条 */}
                <div className="h-1.5 overflow-hidden rounded-full bg-[#f3e6cb]/12">
                  <div
                    className="h-full rounded-full bg-[#d4a353] transition-[width] duration-300"
                    style={{ width: `${Math.max(6, Math.min(100, planStage.progress))}%` }}
                  />
                </div>

                {/* 4 步里程碑 */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { key: 'prepare', label: '① 解析主题与照片' },
                      { key: 'thinking', label: '② 构思故事与画风' },
                      { key: 'structuring', label: '③ 编排立体分镜' },
                      { key: 'validating', label: '④ 整理导演手稿' },
                    ] as const
                  ).map((item, idx) => {
                    const order = ['prepare', 'thinking', 'structuring', 'validating'];
                    const activeIdx = order.indexOf(planStage.step);
                    const doneStep = idx < activeIdx;
                    const currentStep = idx === activeIdx;
                    return (
                      <div
                        key={item.key}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                          currentStep
                            ? 'border-[#d4a353]/50 bg-[#d4a353]/14 font-medium text-[#efd08e]'
                            : doneStep
                              ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                              : 'border-[#f3e6cb]/8 bg-white/[0.02] text-[#f3e6cb]/45'
                        }`}
                      >
                        {doneStep ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : currentStep ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#efd08e]" />
                        ) : (
                          <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#f3e6cb]/20" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </div>
                    );
                  })}
                </div>

                {/* 实时思考流 & 已定稿预览胶囊 */}
                <div className="grid gap-3 md:grid-cols-[1.45fr_1fr]">
                  <div
                    ref={thoughtBoxRef}
                    className="max-h-36 min-h-[84px] overflow-y-auto rounded-lg border border-[#f3e6cb]/10 bg-black/28 p-3"
                  >
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs text-[#efd08e]/80">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>AI 导演实时思考</span>
                    </div>
                    {planThought ? (
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#f3e6cb]/86">
                        {planThought}
                        <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[#d4a353] align-middle" />
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#f3e6cb]/55">
                          {photos.length > 0
                            ? '正在仔细观察参考图中的主体特征、配色与情绪，构思故事脉络...'
                            : '正在结合主题推演章节起承转合与纸艺绘本画风...'}
                        </p>
                        {photos.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {photos.map((photo, idx) => (
                              <img
                                key={photo.id}
                                src={photo.previewUrl}
                                alt={`观察中 #${idx + 1}`}
                                className="h-8 w-8 rounded border border-[#f3e6cb]/20 object-cover opacity-85"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-[#f3e6cb]/10 bg-black/24 p-3">
                    <div className="mb-1.5 text-xs text-[#efd08e]/80">
                      实时成型要点
                    </div>
                    {planPreviews.length === 0 ? (
                      <p className="text-xs leading-relaxed text-[#f3e6cb]/48">
                        书名、章节标题与画面风格定下来后会立即在这里逐条亮起…
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {planPreviews
                          .filter((pv) => pv.kind !== 'story_concept' && pv.kind !== 'style_reason')
                          .map((pv, i) => (
                          <span
                            key={`${pv.kind}-${pv.index ?? i}`}
                            className="inline-flex max-w-full items-center gap-1 rounded-md border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-100"
                          >
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                            <span className="truncate">
                              {pv.kind === 'title'
                                ? `书名：《${pv.text}》`
                                : pv.kind === 'chapter'
                                  ? `第 ${(pv.index ?? 0) + 1} 章：${pv.text}`
                                  : pv.kind === 'photo_note'
                                    ? `图${(pv.index ?? 0) + 1}：${pv.text}`
                                    : pv.text}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {photos.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#f3e6cb]/10 bg-[#14110e]/85 px-3.5 py-2.5 text-xs">
                <span className="text-[#efd08e]/85">照片入书方式：</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPhotoMode('redraw')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 transition-colors ${
                    photoMode === 'redraw'
                      ? 'border-[#efd08e]/50 bg-[#d4a353]/18 font-medium text-[#efd08e]'
                      : 'border-[#f3e6cb]/12 bg-[#1e1a16] text-[#f3e6cb]/70 hover:border-[#efd08e]/40'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>提取特征绘本重绘（推荐）</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPhotoMode('cutout')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 transition-colors ${
                    photoMode === 'cutout'
                      ? 'border-[#efd08e]/50 bg-[#d4a353]/18 font-medium text-[#efd08e]'
                      : 'border-[#f3e6cb]/12 bg-[#1e1a16] text-[#f3e6cb]/70 hover:border-[#efd08e]/40'
                  }`}
                >
                  <Scissors className="h-3.5 w-3.5" />
                  <span>原照片抠图立牌</span>
                </button>
                <span className="text-[#f3e6cb]/50">
                  {photoMode === 'redraw'
                    ? 'AI 会识别照片里的毛色、服饰与特征，重绘成全书统一的纸艺插画'
                    : '保留原始照片主体并在编辑器内自动抠图，背景与小件由 AI 绘制'}
                </span>
              </div>
            )}
          </div>
        ) : (
          /* -------------------- 阶段二：导演思考手记 & 大纲确认 -------------------- */
          <div className="space-y-4">
            {/* 导演思考手记 */}
            <div className="rounded-xl border border-[#f3e6cb]/12 bg-[#14110e]/88 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#efd08e]" />
                  <h3 className="font-serif text-sm font-medium text-[#f7ebd3]">AI 导演思考手记</h3>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#f3e6cb]/55">
                  <span>纸艺色卡</span>
                  {(['paper', 'cover', 'accent', 'ink'] as const).map((k) => (
                    <span
                      key={k}
                      title={`${k}: ${plan.theme[k]}`}
                      className="inline-block h-4 w-4 rounded-full border border-white/25"
                      style={{ background: plan.theme[k] }}
                    />
                  ))}
                </div>
              </div>

              {plan.thinking.photo_notes.length > 0 && (
                <div className="mb-3.5 space-y-2">
                  <div className="text-xs font-medium text-[#efd08e]/85">画面特征提取</div>
                  <div className="grid gap-2 md:grid-cols-2">
                    {plan.thinking.photo_notes.map((note, idx) => {
                      const thumb = photos[idx];
                      return (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 rounded-lg border border-[#f3e6cb]/10 bg-black/26 p-2.5"
                        >
                          {thumb ? (
                            <img
                              src={thumb.previewUrl}
                              alt={`参考图 ${idx + 1}`}
                              className="h-11 w-11 shrink-0 rounded-md border border-[#f3e6cb]/20 object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#d4a353]/20 font-mono text-[10px] text-[#efd08e] tabular-nums">
                              #{idx + 1}
                            </span>
                          )}
                          <p className="text-xs leading-relaxed text-[#f3e6cb]/82">{note}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-[1.5fr_1fr]">
                <div className="rounded-lg border border-[#f3e6cb]/10 bg-black/22 p-3">
                  <div className="mb-1 text-xs text-[#efd08e]/80">
                    故事脉络构思
                  </div>
                  <p className="text-xs leading-relaxed text-[#f3e6cb]/86 [text-wrap:pretty]">
                    {plan.thinking.story_concept || '已根据主题完成立体书分章舞台编排。'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#f3e6cb]/10 bg-black/22 p-3">
                  <div className="mb-1 text-xs text-[#efd08e]/80">
                    画风与配色理由
                  </div>
                  <p className="text-xs leading-relaxed text-[#f3e6cb]/82 [text-wrap:pretty]">
                    {plan.thinking.style_reason || '选用与主题情绪匹配的纸艺绘本色调。'}
                  </p>
                </div>
              </div>
            </div>

            {/* 书名副标题微调 + 分章舞台大纲卡片 */}
            <div className="rounded-xl border border-[#f3e6cb]/10 bg-[#14110e]/85 p-3.5 sm:p-4">
              <div className="mb-3.5 grid gap-3 md:grid-cols-[1fr_1.4fr]">
                <label className="block space-y-1">
                  <span className="text-xs text-[#efd08e]/80">书名（可直接改）</span>
                  <input
                    type="text"
                    disabled={busy}
                    value={plan.title}
                    onChange={(e) => setPlan({ ...plan, title: e.target.value })}
                    className="w-full rounded-lg border border-[#f3e6cb]/14 bg-[#1c1814] px-3 py-2 font-serif text-base font-medium text-[#f7ebd3] outline-none transition-colors focus:border-[#d4a353]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#efd08e]/80">副标题</span>
                  <input
                    type="text"
                    disabled={busy}
                    value={plan.subtitle}
                    onChange={(e) => setPlan({ ...plan, subtitle: e.target.value })}
                    className="w-full rounded-lg border border-[#f3e6cb]/12 bg-[#1c1814] px-3 py-2 text-base text-[#f3e6cb]/88 outline-none transition-colors focus:border-[#d4a353] sm:text-xs"
                  />
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {plan.chapters.map((ch, idx) => (
                  <div
                    key={`${ch.label}-${idx}`}
                    className="flex flex-col gap-2 rounded-xl border border-[#f3e6cb]/10 bg-[#1c1814] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#efd08e] tabular-nums">
                        Chapter {String(idx + 1).padStart(2, '0')}
                        {ch.label ? ` · ${ch.label}` : ''}
                      </span>
                      <span className="rounded-md border border-[#f3e6cb]/12 bg-white/[0.04] px-2 py-0.5 text-[11px] text-[#f3e6cb]/60">
                        {photoMode === 'redraw' ? '绘本重绘' : '含原图抠图'}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[1.1fr_0.9fr]">
                      <input
                        type="text"
                        disabled={busy}
                        value={ch.title}
                        onChange={(e) => updatePlanChapter(idx, { title: e.target.value })}
                        placeholder="章节标题"
                        className="rounded-lg border border-[#f3e6cb]/14 bg-[#14110e] px-2.5 py-1.5 font-serif text-base text-[#f7ebd3] outline-none transition-colors focus:border-[#d4a353] sm:text-sm"
                      />
                      <input
                        type="text"
                        disabled={busy}
                        value={ch.place}
                        onChange={(e) => updatePlanChapter(idx, { place: e.target.value })}
                        placeholder="地点 · 时间"
                        className="rounded-lg border border-[#f3e6cb]/12 bg-[#14110e] px-2.5 py-1.5 text-base text-[#f3e6cb]/80 outline-none transition-colors focus:border-[#d4a353] sm:text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      disabled={busy}
                      value={ch.desc}
                      onChange={(e) => updatePlanChapter(idx, { desc: e.target.value })}
                      placeholder="章节导语"
                      className="w-full resize-none rounded-lg border border-[#f3e6cb]/12 bg-[#14110e] px-2.5 py-1.5 text-base leading-relaxed text-[#f3e6cb]/78 outline-none transition-colors focus:border-[#d4a353] sm:text-xs"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#f3e6cb]/65">跨页底图</span>
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#f3e6cb]/65">远景剪影</span>
                      <span className="rounded-md border border-[#efd08e]/25 bg-[#d4a353]/12 px-2 py-0.5 text-[#efd08e]">
                        主景：{ch.main.name}
                        {ch.main.source === 'upload' ? '（原图）' : ''}
                      </span>
                      {ch.characters.length > 0 && (
                        <span className="rounded-md bg-[#9e3628]/25 px-2 py-0.5 text-[#f7dfd8]">
                          角色：{ch.characters.map((c) => `${c.name}${c.source === 'upload' ? '(原图)' : ''}`).join('、')}
                        </span>
                      )}
                      {ch.sky.length > 0 && (
                        <span className="rounded-md bg-[#2f4b57]/45 px-2 py-0.5 text-[#d7ecf5]">
                          悬挂：{ch.sky.map((s) => s.name).join('、')}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 确认操作栏 */}
            <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPlan(null)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#f3e6cb]/15 bg-[#1e1a16] px-3.5 text-xs text-[#f3e6cb]/85 transition-colors hover:border-[#efd08e]/45 disabled:opacity-45 sm:flex-none"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>修改主题或照片</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePlan()}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#f3e6cb]/15 bg-[#1e1a16] px-3.5 text-xs text-[#efd08e] transition-colors hover:border-[#efd08e]/45 disabled:opacity-45 sm:flex-none"
                >
                  {planning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  <span>{planning ? '重新构思中...' : '重新思考一版'}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={busy || isUserExhausted}
                onClick={() => void handleConfirmAndGenerate()}
                title={isUserExhausted ? userExhaustedMsg : undefined}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#efd08e]/35 bg-[#9e3628] px-5 text-sm font-medium text-[#fff6e6] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors hover:bg-[#b23f2f] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {committing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{commitStage || '正在进入舞台...'}</span>
                  </>
                ) : isUserExhausted ? (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>额度已用完</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>确认大纲 · 开始绘制立体书（约 {estimateAssetCount(plan)} 项）</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {(error || isUserExhausted) && (
          <div className="mt-4 rounded-xl border border-red-400/25 bg-red-500/12 px-3.5 py-2.5 text-xs text-red-200">
            {error || userExhaustedMsg}
          </div>
        )}
      </div>
    </section>
  );
}
