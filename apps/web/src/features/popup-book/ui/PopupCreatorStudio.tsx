import { type DragEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  { label: '🐾 宠物慢时光', topic: '把我家小猫的日常做成一本阳光午后立体绘本' },
  { label: '🏕️ 山谷露营记', topic: '周末带着帐篷和灯火去山谷溪边露营看星空' },
  { label: '🏮 古城夜游', topic: '提着纸灯笼走进雨后青石板古城，听风铃赏夜市' },
  { label: '👶 成长纪念册', topic: '记录小朋友第一次去海边追浪花、堆沙堡的快乐周末' },
  { label: '🌊 海岛假日', topic: '白房子、蓝海岸与帆船，一场温柔的夏日海岛漫游' },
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

  const [topic, setTopic] = useState('');
  const [chapterCount, setChapterCount] = useState<number>(2);
  const [stylePreset, setStylePreset] = useState<PopupStylePreset>('auto');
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

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      planAbortRef.current?.abort();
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
      const generationTask = startBookGeneration(created.id, {
        topic: topic.trim(),
        chapter_count: isGuest ? Math.min(plan.chapters.length, maxChapters) : plan.chapters.length,
        uploaded_urls: uploadedUrls,
        photo_mode: photoMode,
        style_preset: stylePreset,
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
      className="relative mb-10 overflow-hidden rounded-[26px] border border-[#efd08e]/26 bg-[#1a140f]/92 shadow-[0_24px_64px_rgba(0,0,0,0.46)]"
    >
      {/* 柔和的工坊灯影与纸张肌理 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{
          background:
            'radial-gradient(ellipse at 16% 12%, rgba(212,163,83,0.16) 0%, transparent 48%), radial-gradient(ellipse at 86% 88%, rgba(158,54,40,0.14) 0%, transparent 50%)',
        }}
      />

      <div className="relative p-6 md:p-7">
        {/* 头部标题与阶段指示 */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-medium tracking-[0.2em] text-[#efd08e] uppercase">
              <span className="inline-block h-px w-6 bg-[#efd08e]/60" />
              <span>AI Pop-up Book Atelier · 看图构思 · 纸艺重绘</span>
            </div>
            <h2 className="font-serif text-2xl font-semibold tracking-wide text-[#f7ebd3] md:text-[26px]">
              输入一个主题，附上几张照片，折成一本 3D 立体书
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#f3e6cb]/65">
              不必提前建空白草稿：AI 会先看懂照片里的主角与情绪、结合主题写好分章舞台大纲，你确认后再开始绘制。
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {isGuest && (
              popupQuota.exhausted ? (
                <div className="flex items-center gap-2 rounded-full border border-[#c9604d]/50 bg-[#5c2018]/75 py-1 pr-1 pl-3 text-[11px] text-[#ffd7cf]">
                  <span>访客体验已用完</span>
                  <button
                    type="button"
                    onClick={() => openLogin('访客免费体验次数已用完，登录后即可继续创作并保存')}
                    className="rounded-full bg-[#d4a353] px-2.5 py-0.5 text-[11px] font-medium text-[#1b120b] transition hover:brightness-110"
                  >
                    登录继续创作
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-full border border-[#efd08e]/28 bg-[#2a1f16]/80 py-1 pr-1 pl-3 text-[11px] text-[#f3e6cb]/90">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#d4a353]" />
                  <span>
                    访客免费体验：剩余 {popupQuota.remaining}/{popupQuota.total} 本（限 {maxChapters} 章）
                  </span>
                  <button
                    type="button"
                    onClick={() => openLogin('登录后即可创作 2–4 章长篇立体书并永久保存')}
                    className="rounded-full border border-[#efd08e]/35 bg-[#d4a353]/15 px-2 py-0.5 text-[10px] font-medium text-[#efd08e] transition hover:border-[#efd08e] hover:bg-[#d4a353]/25"
                  >
                    登录解锁多章
                  </button>
                </div>
              )
            )}
            {!isGuest && userQuotaBadgeText && (
              <div
                title={userQuotaTooltip}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium tabular-nums ${
                  isUserExhausted
                    ? 'border-[#c9604d]/55 bg-[#5c2018]/75 text-[#ffd7cf]'
                    : 'border-[#efd08e]/28 bg-[#2a1f16]/80 text-[#f3e6cb]/92'
                }`}
              >
                <span
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    isUserExhausted ? 'bg-[#e26b57]' : 'bg-[#d4a353]'
                  }`}
                />
                <span>{userQuotaBadgeText}</span>
              </div>
            )}
            <div className="flex items-center gap-2 rounded-full border border-[#efd08e]/18 bg-black/28 px-3 py-1.5 text-[11px]">
              <span className={!plan ? 'font-medium text-[#efd08e]' : 'text-[#f3e6cb]/45'}>
                01 · 主题与照片
              </span>
              <span className="text-[#efd08e]/35">→</span>
              <span className={plan ? 'font-medium text-[#efd08e]' : 'text-[#f3e6cb]/45'}>
                02 · 导演构思与确认
              </span>
            </div>
          </div>
        </div>

        {!plan ? (
          /* -------------------- 阶段一：输入主题与照片托盘 -------------------- */
          <div className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-[1.22fr_0.98fr]">
              {/* 左侧：一句话主题 + 灵感速填 */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#efd08e]/18 bg-[#120e0a]/65 p-4">
                <div>
                  <label htmlFor="popup-creator-topic" className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#f3e6cb]">这一本立体书想讲什么？</span>
                    <span className="text-[11px] text-[#f3e6cb]/45">一句话即可，越自然越好</span>
                  </label>
                  <textarea
                    id="popup-creator-topic"
                    rows={4}
                    disabled={busy}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="例如：周末带我家柴犬去山谷露营，晚上一起点篝火看星星..."
                    className="w-full resize-none rounded-xl border border-[#efd08e]/22 bg-[#1c1610]/90 px-3.5 py-3 text-sm leading-relaxed text-[#f7ebd3] placeholder-[#f3e6cb]/32 outline-none transition focus:border-[#d4a353] focus:bg-[#211a12]"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[10px] tracking-wider text-[#efd08e]/65 uppercase">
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
                      className="rounded-full border border-[#efd08e]/20 bg-white/5 px-2.5 py-1 text-[11px] text-[#f3e6cb]/80 transition hover:border-[#efd08e]/60 hover:bg-[#d4a353]/15 hover:text-[#efd08e] disabled:opacity-45"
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
                className={`flex flex-col rounded-2xl border border-dashed p-4 transition ${
                  dragging
                    ? 'border-[#efd08e] bg-[#d4a353]/12'
                    : 'border-[#efd08e]/26 bg-[#120e0a]/55 hover:border-[#efd08e]/45'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-[#f3e6cb]">参考照片</span>
                    <span className="ml-2 text-[11px] text-[#f3e6cb]/50">
                      {photos.length}/6 张（可选）
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={busy || photos.length >= 6}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-full border border-[#efd08e]/32 bg-white/5 px-2.5 py-1 text-[11px] text-[#efd08e] transition hover:border-[#efd08e] hover:bg-[#d4a353]/15 disabled:opacity-40"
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
                    className="flex min-h-[126px] flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-white/[0.02] px-4 text-center transition hover:bg-white/[0.04]"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#efd08e]/28 bg-[#d4a353]/10 text-[#efd08e]">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <p className="text-xs text-[#f3e6cb]/75">拖拽或点击添加 1–6 张人物、宠物或风景照片</p>
                    <p className="text-[11px] text-[#f3e6cb]/45">不传图也可直接输入主题由 AI 全程创作</p>
                  </button>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-[#efd08e]/28 bg-[#f4ebd4] p-1 shadow-md"
                      >
                        <img
                          src={photo.previewUrl}
                          alt={photo.name}
                          className="h-full w-full rounded-[4px] object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 rounded bg-black/72 px-1.5 py-0.5 font-mono text-[10px] text-[#efd08e]">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => removePhoto(photo.id)}
                          aria-label={`移除照片 ${photo.name}`}
                          className="absolute top-1.5 right-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white opacity-90 transition hover:bg-[#9e3628]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {photos.length < 6 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#efd08e]/28 text-[11px] text-[#efd08e]/75 transition hover:border-[#efd08e]/70 hover:bg-[#d4a353]/10"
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
            <div className="flex flex-col gap-3 rounded-2xl border border-[#efd08e]/16 bg-[#120e0a]/60 px-4 py-3.5 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#f3e6cb]/55">章节</span>
                  <div className="flex items-center gap-1 rounded-full border border-[#efd08e]/18 bg-black/30 p-0.5">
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
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition ${
                            selected
                              ? 'bg-[#d4a353]/28 font-medium text-[#efd08e]'
                              : locked
                                ? 'text-[#f3e6cb]/42 hover:bg-white/5 hover:text-[#efd08e]/85'
                                : 'text-[#f3e6cb]/65 hover:text-[#f3e6cb]'
                          }`}
                        >
                          {locked && <Lock className="h-2.5 w-2.5 opacity-80" />}
                          <span>{num} 章</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-0.5 text-[11px] text-[#f3e6cb]/55">画风</span>
                  {STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={busy}
                      onClick={() => setStylePreset(opt.value)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                        stylePreset === opt.value
                          ? 'border-[#efd08e]/65 bg-[#d4a353]/22 text-[#efd08e]'
                          : 'border-[#efd08e]/15 bg-white/[0.03] text-[#f3e6cb]/68 hover:border-[#efd08e]/40 hover:text-[#f3e6cb]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={busy || isUserExhausted}
                onClick={() => void handlePlan()}
                title={isUserExhausted ? userExhaustedMsg : undefined}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#efd08e]/65 bg-gradient-to-br from-[#b44332] to-[#7f281c] px-5 py-2.5 text-xs font-medium text-[#fff6e6] shadow-[0_8px_24px_rgba(158,54,40,0.45)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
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
              <div className="space-y-3.5 rounded-2xl border border-[#efd08e]/32 bg-[#1c1510]/94 p-4 shadow-[0_14px_40px_rgba(0,0,0,0.42)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#efd08e] opacity-65" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#d4a353]" />
                    </span>
                    <span className="text-xs font-medium text-[#f7ebd3]">{planStage.label}</span>
                    {planStage.detail && (
                      <span className="hidden text-[11px] text-[#f3e6cb]/50 sm:inline">
                        · {planStage.detail}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] tabular-nums">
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
                      className="rounded-full border border-[#efd08e]/25 bg-white/5 px-2.5 py-0.5 text-[10px] text-[#f3e6cb]/75 transition hover:border-red-400/50 hover:text-red-200"
                    >
                      取消
                    </button>
                  </div>
                </div>

                {/* 进度条 */}
                <div className="h-1.5 overflow-hidden rounded-full bg-[#f3e6cb]/12">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#b85a35] via-[#d4a353] to-[#f2d89b] transition-all duration-500"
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
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                          currentStep
                            ? 'border-[#d4a353]/60 bg-[#d4a353]/16 font-medium text-[#efd08e]'
                            : doneStep
                              ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                              : 'border-white/5 bg-white/[0.02] text-[#f3e6cb]/40'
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
                    className="max-h-36 min-h-[84px] overflow-y-auto rounded-xl border border-[#efd08e]/16 bg-black/28 p-3"
                  >
                    <div className="mb-1.5 flex items-center gap-1.5 text-[10px] tracking-wider text-[#efd08e]/75 uppercase">
                      <Sparkles className="h-3 w-3" />
                      <span>AI 导演实时思考</span>
                    </div>
                    {planThought ? (
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#f3e6cb]/86">
                        {planThought}
                        <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[#d4a353] align-middle" />
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="animate-pulse text-xs text-[#f3e6cb]/55">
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
                                className="h-8 w-8 rounded border border-[#efd08e]/30 object-cover opacity-85"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#efd08e]/14 bg-black/24 p-3">
                    <div className="mb-1.5 text-[10px] tracking-wider text-[#efd08e]/75 uppercase">
                      实时成型要点
                    </div>
                    {planPreviews.length === 0 ? (
                      <p className="text-[11px] leading-relaxed text-[#f3e6cb]/45">
                        书名、章节标题与画面风格定下来后会立即在这里逐条亮起…
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {planPreviews
                          .filter((pv) => pv.kind !== 'story_concept' && pv.kind !== 'style_reason')
                          .map((pv, i) => (
                          <span
                            key={`${pv.kind}-${pv.index ?? i}`}
                            className="inline-flex max-w-full items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-100"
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
              <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#efd08e]/16 bg-[#18120c]/80 px-3.5 py-2.5 text-[11px]">
                <span className="text-[#efd08e]/80">照片入书方式：</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPhotoMode('redraw')}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 transition ${
                    photoMode === 'redraw'
                      ? 'border-[#efd08e]/70 bg-[#d4a353]/22 font-medium text-[#efd08e]'
                      : 'border-[#efd08e]/15 bg-white/[0.03] text-[#f3e6cb]/68 hover:border-[#efd08e]/40'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>提取特征绘本重绘（推荐）</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPhotoMode('cutout')}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 transition ${
                    photoMode === 'cutout'
                      ? 'border-[#efd08e]/70 bg-[#d4a353]/22 font-medium text-[#efd08e]'
                      : 'border-[#efd08e]/15 bg-white/[0.03] text-[#f3e6cb]/68 hover:border-[#efd08e]/40'
                  }`}
                >
                  <Scissors className="h-3.5 w-3.5" />
                  <span>原照片抠图立牌</span>
                </button>
                <span className="text-[#f3e6cb]/48">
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
            <div className="rounded-2xl border border-[#efd08e]/26 bg-[#221b14]/88 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#efd08e]" />
                  <h3 className="font-serif text-sm font-semibold text-[#f7ebd3]">AI 导演思考手记</h3>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-[#f3e6cb]/55">
                  <span>纸艺色卡</span>
                  {(['paper', 'cover', 'accent', 'ink'] as const).map((k) => (
                    <span
                      key={k}
                      title={`${k}: ${plan.theme[k]}`}
                      className="inline-block h-4 w-4 rounded-full border border-white/25 shadow-inner"
                      style={{ background: plan.theme[k] }}
                    />
                  ))}
                </div>
              </div>

              {plan.thinking.photo_notes.length > 0 && (
                <div className="mb-3.5 space-y-2">
                  <div className="text-[11px] font-medium text-[#efd08e]/85">画面特征提取</div>
                  <div className="grid gap-2 md:grid-cols-2">
                    {plan.thinking.photo_notes.map((note, idx) => {
                      const thumb = photos[idx];
                      return (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 rounded-xl border border-[#efd08e]/14 bg-black/26 p-2.5"
                        >
                          {thumb ? (
                            <img
                              src={thumb.previewUrl}
                              alt={`参考图 ${idx + 1}`}
                              className="h-11 w-11 shrink-0 rounded-md border border-[#efd08e]/25 object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#d4a353]/20 font-mono text-[10px] text-[#efd08e]">
                              #{idx + 1}
                            </span>
                          )}
                          <p className="text-[11px] leading-relaxed text-[#f3e6cb]/82">{note}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-[1.5fr_1fr]">
                <div className="rounded-xl border border-[#efd08e]/12 bg-black/22 p-3">
                  <div className="mb-1 text-[10px] tracking-wider text-[#efd08e]/75 uppercase">
                    故事脉络构思
                  </div>
                  <p className="text-xs leading-relaxed text-[#f3e6cb]/86">
                    {plan.thinking.story_concept || '已根据主题完成立体书分章舞台编排。'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#efd08e]/12 bg-black/22 p-3">
                  <div className="mb-1 text-[10px] tracking-wider text-[#efd08e]/75 uppercase">
                    画风与配色理由
                  </div>
                  <p className="text-xs leading-relaxed text-[#f3e6cb]/82">
                    {plan.thinking.style_reason || '选用与主题情绪匹配的纸艺绘本色调。'}
                  </p>
                </div>
              </div>
            </div>

            {/* 书名副标题微调 + 分章舞台大纲卡片 */}
            <div className="rounded-2xl border border-[#efd08e]/18 bg-[#120e0a]/62 p-4">
              <div className="mb-3.5 grid gap-3 md:grid-cols-[1fr_1.4fr]">
                <label className="block space-y-1">
                  <span className="text-[10px] tracking-wider text-[#efd08e]/75 uppercase">书名（可直接改）</span>
                  <input
                    type="text"
                    disabled={busy}
                    value={plan.title}
                    onChange={(e) => setPlan({ ...plan, title: e.target.value })}
                    className="w-full rounded-xl border border-[#efd08e]/22 bg-[#1e1711] px-3 py-2 font-serif text-base font-semibold text-[#f7ebd3] outline-none focus:border-[#d4a353]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[10px] tracking-wider text-[#efd08e]/75 uppercase">副标题</span>
                  <input
                    type="text"
                    disabled={busy}
                    value={plan.subtitle}
                    onChange={(e) => setPlan({ ...plan, subtitle: e.target.value })}
                    className="w-full rounded-xl border border-[#efd08e]/18 bg-[#1e1711] px-3 py-2 text-xs text-[#f3e6cb]/88 outline-none focus:border-[#d4a353]"
                  />
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {plan.chapters.map((ch, idx) => (
                  <div
                    key={`${ch.label}-${idx}`}
                    className="flex flex-col gap-2 rounded-xl border border-[#efd08e]/18 bg-[#1b1510]/85 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-wider text-[#efd08e]">
                        CHAPTER {String(idx + 1).padStart(2, '0')}
                        {ch.label ? ` · ${ch.label}` : ''}
                      </span>
                      <span className="rounded-full border border-[#efd08e]/20 bg-white/[0.04] px-2 py-0.5 text-[10px] text-[#f3e6cb]/60">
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
                        className="rounded-lg border border-[#efd08e]/18 bg-[#120e0a] px-2.5 py-1.5 font-serif text-sm text-[#f7ebd3] outline-none focus:border-[#d4a353]"
                      />
                      <input
                        type="text"
                        disabled={busy}
                        value={ch.place}
                        onChange={(e) => updatePlanChapter(idx, { place: e.target.value })}
                        placeholder="地点 · 时间"
                        className="rounded-lg border border-[#efd08e]/14 bg-[#120e0a] px-2.5 py-1.5 text-[11px] text-[#f3e6cb]/80 outline-none focus:border-[#d4a353]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      disabled={busy}
                      value={ch.desc}
                      onChange={(e) => updatePlanChapter(idx, { desc: e.target.value })}
                      placeholder="章节导语"
                      className="w-full resize-none rounded-lg border border-[#efd08e]/14 bg-[#120e0a] px-2.5 py-1.5 text-[11px] leading-relaxed text-[#f3e6cb]/78 outline-none focus:border-[#d4a353]"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px]">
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
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPlan(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#efd08e]/25 bg-white/5 px-3.5 py-2 text-xs text-[#f3e6cb]/85 transition hover:border-[#efd08e]/65 disabled:opacity-45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>修改主题或照片</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePlan()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#efd08e]/25 bg-white/5 px-3.5 py-2 text-xs text-[#efd08e] transition hover:border-[#efd08e]/65 disabled:opacity-45"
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
                className="inline-flex items-center gap-2 rounded-full border border-[#efd08e]/70 bg-gradient-to-br from-[#b44332] to-[#7f281c] px-5 py-2.5 text-xs font-medium text-[#fff6e6] shadow-[0_8px_24px_rgba(158,54,40,0.48)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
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
          <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
            {error || userExhaustedMsg}
          </div>
        )}
      </div>
    </section>
  );
}
