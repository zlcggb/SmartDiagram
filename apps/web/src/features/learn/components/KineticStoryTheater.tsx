import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Expand,
  Flame,
  Lightbulb,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import type { NodeVisualGuide } from '../lib/types';
import { RoughInlineText, RoughStructuredCopy } from './RoughNotePrimitives';

const ACT_DURATION_MS = 5000;
const TICK_MS = 100;

export interface KineticStoryTheaterProps {
  nodeTitle: string;
  guide: NodeVisualGuide;
}

function extractFlowSteps(mermaidText: string, fallbackSteps: string[]): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const regex = /(?:\["|\{"|\(")([^"})]+)(?:"\]|"\}|"\))/g;
  let match: RegExpExecArray | null = regex.exec(mermaidText || '');

  while (match !== null) {
    const raw = match[1]
      .replace(/\\n/g, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/^[①②③④⑤⑥⑦⑧⑨⑩0-9.\s]+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (raw && !seen.has(raw)) {
      seen.add(raw);
      results.push(raw.length > 26 ? `${raw.slice(0, 24)}…` : raw);
      if (results.length >= 5) break;
    }
    match = regex.exec(mermaidText || '');
  }

  if (results.length >= 2) {
    return results;
  }

  return (fallbackSteps || [])
    .slice(0, 4)
    .map((step) => {
      const cleaned = step.replace(/^[①②③④第\d步：:\s]+/, '').trim();
      return cleaned.length > 26 ? `${cleaned.slice(0, 24)}…` : cleaned;
    })
    .filter(Boolean);
}

interface TheaterAct {
  id: string;
  actLabel: string;
  shortTab: string;
  speaker: string;
  statusTag: string;
  tone: 'bad' | 'info' | 'good';
  speechText: string;
  narration: string;
}

interface KineticStageProps {
  actIndex: number;
  elapsedMs: number;
  acts: TheaterAct[];
  guide: NodeVisualGuide;
  flowSteps: string[];
  nodeTitle: string;
  isLargeModal?: boolean;
}

function KineticStageCanvas({
  actIndex,
  elapsedMs,
  acts,
  guide,
  flowSteps,
  nodeTitle,
  isLargeModal = false,
}: KineticStageProps) {
  const act = acts[actIndex] ?? acts[0];
  const progressRatio = Math.min(1, Math.max(0.08, elapsedMs / ACT_DURATION_MS));
  const litStepCount =
    flowSteps.length > 0
      ? Math.min(flowSteps.length, Math.max(1, Math.ceil(progressRatio * (flowSteps.length + 0.3))))
      : 0;

  const primaryCompare = guide.pitfall_compare?.[0];
  const painText =
    guide.analogy?.pain_point?.trim() ||
    primaryCompare?.bad?.trim() ||
    `学「${nodeTitle}」时最常一头雾水的卡点`;
  const metaphorHeadline = guide.analogy?.headline?.trim() || nodeTitle;
  const metaphorBody =
    guide.analogy?.metaphor?.trim() ||
    guide.diagram?.caption?.trim() ||
    '把复杂概念拆成一个个好懂的生活小动作。';

  return (
    <div
      className={`relative overflow-hidden bg-[#f8fafc] select-none ${
        isLargeModal ? 'min-h-[340px] p-6' : 'min-h-[268px] p-4.5'
      }`}
      style={{
        backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.25) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      }}
    >
      {/* 第 1 幕：抓狂翻车现场 */}
      {actIndex === 0 && (
        <div
          key={act.id}
          className="learn-deck-card-enter flex min-h-[224px] flex-col justify-between gap-3.5 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/90 via-white to-amber-50/50 p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-[11.5px] font-bold text-rose-700">
              <Flame className="h-3.5 w-3.5" />
              <span>为什么以前总觉得看不懂、还老翻车？</span>
            </span>
            <span className="learn-story-pulse rounded-full border border-rose-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-rose-600">
              ⚠️ 高频痛点现场
            </span>
          </div>

          <div className="rounded-xl border border-rose-200/70 bg-white/95 p-3.5 shadow-2xs">
            <div
              className={`font-semibold leading-relaxed text-slate-900 ${
                isLargeModal ? 'text-[16px]' : 'text-[14.5px]'
              }`}
            >
              <RoughStructuredCopy text={painText} tone="bad" compact />
            </div>
          </div>

          {primaryCompare?.bad && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/75 px-3 py-2 text-[12.5px] text-rose-900">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <span className="font-semibold">典型踩坑动作：</span>
                <RoughInlineText text={primaryCompare.bad} defaultTone="coral" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 第 2 幕：生活比喻连线剧场 */}
      {actIndex === 1 && (
        <div
          key={act.id}
          className="learn-deck-card-enter flex min-h-[224px] flex-col justify-between gap-3.5 rounded-2xl border border-[#0071e3]/20 bg-gradient-to-br from-[#f0f7ff] via-white to-emerald-50/40 p-4 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/12 px-2.5 py-1 text-[11.5px] font-bold text-[#0071e3]">
              <Lightbulb className="h-3.5 w-3.5" />
              <span>一句话生活比方</span>
            </span>
          </div>

          <div className="learn-kinetic-deck rounded-xl border border-[#0071e3]/20 bg-white px-4 py-3 text-center shadow-2xs">
            <p
              className={`font-bold leading-snug text-slate-900 ${
                isLargeModal ? 'text-[17px]' : 'text-[15px]'
              }`}
            >
              “<RoughInlineText text={metaphorHeadline} defaultTone="yellow" />”
            </p>
          </div>

          <div className="grid grid-cols-1 items-center gap-2.5 @[480px]:grid-cols-[1fr_auto_1.2fr]">
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-[12.5px] leading-relaxed text-slate-700">
              <div className="mb-1 text-[11px] font-semibold text-slate-500">🏠 日常常识</div>
              <RoughStructuredCopy text={metaphorBody} tone="info" compact />
            </div>

            <div className="hidden items-center justify-center @[480px]:flex">
              <div className="learn-morph-arrow flex h-8 w-8 items-center justify-center rounded-full bg-[#0071e3] text-white shadow-xs">
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/55 p-3 text-[12.5px] leading-relaxed text-slate-800">
              <div className="mb-1 text-[11px] font-semibold text-emerald-700">
                ⚡ 对应到「{nodeTitle}」
              </div>
              <RoughInlineText
                text={guide.diagram?.caption || guide.when_to_use?.use_when?.[0] || metaphorHeadline}
                defaultTone="mint"
              />
            </div>
          </div>
        </div>
      )}

      {/* 第 3 幕：逐关点亮流水线拓扑 */}
      {actIndex === 2 && (
        <div
          key={act.id}
          className="learn-deck-card-enter flex min-h-[224px] flex-col justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>看一遍数据是怎么一步步跑通的</span>
            </span>
            <span className="text-[11.5px] font-semibold text-[#0071e3] tabular-nums">
              推进中：{litStepCount} / {Math.max(1, flowSteps.length)} 关
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 @[460px]:grid-cols-2">
            {flowSteps.map((stepText, idx) => {
              const isLit = idx < litStepCount;
              const isCurrent = idx === litStepCount - 1;
              return (
                <div
                  key={`flow-node-${idx}`}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-all duration-300 ${
                    isCurrent
                      ? 'border-[#0071e3] bg-[#f4f9ff] shadow-xs ring-2 ring-[#0071e3]/15'
                      : isLit
                        ? 'border-emerald-300 bg-emerald-50/60'
                        : 'border-slate-200/75 bg-slate-50/60 opacity-60'
                  }`}
                >
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11.5px] font-bold transition-colors ${
                      isCurrent
                        ? 'bg-[#0071e3] text-white'
                        : isLit
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-slate-800">
                    {stepText}
                  </span>
                  {isLit && (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        isCurrent ? 'text-[#0071e3]' : 'text-emerald-600'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {guide.diagram?.caption && (
            <p className="rounded-lg bg-slate-50 px-3 py-1.5 text-[12px] leading-relaxed text-slate-600">
              <strong className="font-semibold text-slate-800">路线规律：</strong>
              <RoughInlineText text={guide.diagram.caption} defaultTone="sky" />
            </p>
          )}
        </div>
      )}

      {/* 第 4 幕：踩坑 vs 稳妥同台赛跑对决 */}
      {actIndex === 3 && (
        <div
          key={act.id}
          className="learn-deck-card-enter flex min-h-[224px] flex-col justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] font-bold text-slate-800">
              <span>⚡ 两条路同台对比：为什么这套方法更稳？</span>
            </span>
          </div>

          <div className="space-y-3">
            {/* 赛道 A：踩坑 */}
            <div className="rounded-xl border border-rose-200/85 bg-rose-50/45 p-3">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                  <XCircle className="h-3.5 w-3.5" />
                  <span>❌ 容易翻车</span>
                </span>
                <span className="font-semibold text-rose-600">中途卡死拦停</span>
              </div>
              <p className="mt-1 text-[12.5px] text-slate-700">
                <RoughInlineText
                  text={primaryCompare?.bad || '凭感觉硬写，不加约束和验证'}
                  defaultTone="coral"
                />
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-rose-100">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-500"
                  style={{ width: `${Math.min(46, Math.round(progressRatio * 80))}%` }}
                />
              </div>
            </div>

            {/* 赛道 B：稳妥 */}
            <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/45 p-3">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>✅ 稳妥姿势</span>
                </span>
                <span className="font-semibold text-emerald-700">一路畅通通关</span>
              </div>
              <p className="mt-1 text-[12.5px] font-medium text-slate-800">
                <RoughInlineText
                  text={primaryCompare?.good || '按流程立好规矩，步步有兜底验证'}
                  defaultTone="mint"
                />
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round(progressRatio * 115))}%` }}
                />
              </div>
            </div>
          </div>

          {primaryCompare?.why && (
            <div className="flex items-start gap-1.5 rounded-lg border border-amber-200/70 bg-amber-50/50 px-3 py-2 text-[12px] text-slate-700">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                <strong className="font-semibold text-slate-900">背后原因：</strong>
                <RoughInlineText text={primaryCompare.why} defaultTone="yellow" />
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function KineticStoryTheater({ nodeTitle, guide }: KineticStoryTheaterProps) {
  const flowSteps = useMemo(
    () => extractFlowSteps(guide.diagram?.mermaid || '', guide.ai_playbook?.steps || []),
    [guide.diagram?.mermaid, guide.ai_playbook?.steps],
  );

  const acts = useMemo<TheaterAct[]>(() => {
    const primaryCompare = guide.pitfall_compare?.[0];
    const painPoint =
      guide.analogy?.pain_point?.trim() ||
      primaryCompare?.bad?.trim() ||
      `刚开始用「${nodeTitle}」时最容易遇到莫名其妙的翻车。`;
    const metaphor =
      guide.analogy?.metaphor?.trim() ||
      guide.analogy?.headline?.trim() ||
      '用一个生活里常见的分工方式，就能一眼看透它的运转逻辑。';

    return [
      {
        id: 'kinetic-act-1',
        actLabel: '第 1 / 4 幕 · 痛点起因',
        shortTab: '① 为什么会翻车',
        speaker: '踩坑复盘',
        statusTag: '痛点共鸣',
        tone: 'bad',
        speechText: primaryCompare?.bad || painPoint,
        narration: painPoint,
      },
      {
        id: 'kinetic-act-2',
        actLabel: '第 2 / 4 幕 · 一句话比喻',
        shortTab: '② 秒懂生活比方',
        speaker: '生活类比',
        statusTag: '一秒开窍',
        tone: 'info',
        speechText: guide.analogy?.headline || nodeTitle,
        narration: metaphor,
      },
      {
        id: 'kinetic-act-3',
        actLabel: '第 3 / 4 幕 · 动态流程演进',
        shortTab: '③ 逐关跑通流程',
        speaker: '运转路线',
        statusTag: '逐关点亮',
        tone: 'good',
        speechText: flowSteps.join(' → ') || nodeTitle,
        narration:
          guide.diagram?.caption ||
          '看着上面一关接一关点亮，只要按这个顺序走，复杂问题就会拆成稳稳的小步骤。',
      },
      {
        id: 'kinetic-act-4',
        actLabel: '第 4 / 4 幕 · 踩坑 vs 稳妥对决',
        shortTab: '④ 正反同台对比',
        speaker: '实战总结',
        statusTag: '避坑口诀',
        tone: 'good',
        speechText: primaryCompare?.good || guide.when_to_use?.use_when?.[0] || nodeTitle,
        narration:
          primaryCompare?.why ||
          guide.when_to_use?.use_when?.[0] ||
          '记住这一正一反两条规矩，下次动手就不会再掉进同样的坑里。',
      },
    ];
  }, [guide, flowSteps, nodeTitle]);

  const [playback, setPlayback] = useState<{ idx: number; elapsedMs: number }>({
    idx: 0,
    elapsedMs: 0,
  });
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const dialogTitleId = useId();

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const safeIdx = Math.min(playback.idx, acts.length - 1);
  const elapsedMs = playback.elapsedMs;
  const currentAct = acts[safeIdx];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setPlayback((prev) => {
        const nextElapsed = prev.elapsedMs + TICK_MS;
        if (nextElapsed >= ACT_DURATION_MS) {
          return {
            idx: (prev.idx + 1) % acts.length,
            elapsedMs: 0,
          };
        }
        return {
          idx: prev.idx,
          elapsedMs: nextElapsed,
        };
      });
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, acts.length]);

  useEffect(() => {
    if (!speechSupported) return;
    if (!voiceEnabled || !currentAct) {
      window.speechSynthesis.cancel();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${currentAct.actLabel}。${currentAct.narration}`,
    );
    utterance.lang = 'zh-CN';
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [speechSupported, voiceEnabled, currentAct]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (zoomOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [zoomOpen]);

  const jumpToAct = (idx: number) => {
    const next = ((idx % acts.length) + acts.length) % acts.length;
    setPlayback({ idx: next, elapsedMs: 0 });
    setIsPlaying(false);
  };

  const toggleVoice = () => {
    if (!speechSupported) return;
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) window.speechSynthesis.cancel();
      return next;
    });
  };

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>): boolean => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const progressPct = Math.min(100, Math.round((elapsedMs / ACT_DURATION_MS) * 100));

  return (
    <section
      aria-label="动画讲故事剧场"
      className="learn-motion-stage overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
    >
      {/* 顶栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Clapperboard className="h-4 w-4 shrink-0 text-[#0071e3]" />
          <span className="truncate text-[13px] font-semibold text-slate-800">
            动画讲故事：4 幕动态演给你看
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={voiceEnabled}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition ${
                voiceEnabled
                  ? 'bg-[#0071e3]/12 text-[#0071e3]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{voiceEnabled ? '播报中' : '语音讲解'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Expand className="h-3.5 w-3.5" />
            <span>大屏剧场</span>
          </button>
        </div>
      </div>

      {/* 4 幕动态文字/拓扑舞台 */}
      <div className="border-b border-slate-100">
        <KineticStageCanvas
          actIndex={safeIdx}
          elapsedMs={elapsedMs}
          acts={acts}
          guide={guide}
          flowSteps={flowSteps}
          nodeTitle={nodeTitle}
        />
      </div>

      {/* 进度条 + 台词条 + 字幕控制区 */}
      <div className="bg-white">
        <div className="h-[3px] w-full bg-slate-100">
          <div
            className="h-full bg-[#0071e3] transition-[width] duration-100 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-3 px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-[#0071e3]/10 px-2 py-0.5 text-[11.5px] font-semibold text-[#0071e3]">
                  {currentAct.actLabel}
                </span>
              </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => jumpToAct(safeIdx - 1)}
                aria-label="上一幕"
                className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    setIsPlaying(false);
                    setPlayback((prev) => ({ idx: prev.idx, elapsedMs: 0 }));
                  } else {
                    setIsPlaying(true);
                  }
                }}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3 text-[#0071e3]" />
                    <span>暂停</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 text-[#0071e3]" />
                    <span>自动播</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => jumpToAct(safeIdx + 1)}
                aria-label="下一幕"
                className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            key={`kinetic-msg-${currentAct.id}`}
            className={`learn-story-bubble-enter flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-xl border px-3.5 py-2 ${
              currentAct.tone === 'bad'
                ? 'border-rose-200/90 bg-rose-50/55'
                : currentAct.tone === 'good'
                  ? 'border-emerald-200/90 bg-emerald-50/50'
                  : 'border-[#0071e3]/25 bg-[#f4f9ff]'
            }`}
          >
            <div className="flex shrink-0 items-center gap-1.5">
              <span
                className={`text-[12px] font-bold ${
                  currentAct.tone === 'bad'
                    ? 'text-rose-700'
                    : currentAct.tone === 'good'
                      ? 'text-emerald-700'
                      : 'text-[#0071e3]'
                }`}
              >
                {currentAct.speaker}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold ${
                  currentAct.tone === 'bad'
                    ? 'bg-rose-100 text-rose-700'
                    : currentAct.tone === 'good'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-[#0071e3]/12 text-[#0071e3]'
                }`}
              >
                {currentAct.statusTag}
              </span>
            </div>
            <p className="min-w-0 flex-1 text-[12.5px] font-medium text-slate-800">
              <RoughInlineText text={currentAct.speechText} defaultTone="yellow" />
            </p>
          </div>

          <p className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-800">
            <RoughInlineText text={currentAct.narration} defaultTone="yellow" />
          </p>

          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="故事分幕导航">
            {acts.map((item, idx) => {
              const selected = idx === safeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => jumpToAct(idx)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition ${
                    selected
                      ? 'border-[#0071e3] bg-[#0071e3] text-white shadow-2xs'
                      : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {item.shortTab}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 大屏剧场沉浸弹窗 */}
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClose={() => setZoomOpen(false)}
        onPointerDown={(e) => {
          pressedOutsideRef.current = e.target === dialogRef.current && isPointerOutsideDialog(e);
        }}
        onPointerUp={(e) => {
          const shouldClose =
            pressedOutsideRef.current && e.target === dialogRef.current && isPointerOutsideDialog(e);
          pressedOutsideRef.current = false;
          if (shouldClose) setZoomOpen(false);
        }}
        className="learn-motion-stage learn-mermaid-dialog m-auto max-h-[92dvh] w-[min(94vw,980px)] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-0 shadow-2xl backdrop:bg-slate-900/55 backdrop:backdrop-blur-xs"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <h4 id={dialogTitleId} className="truncate text-[14px] font-semibold text-slate-900">
            {nodeTitle} · {currentAct.actLabel}
          </h4>
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="关闭大屏剧场"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[82dvh] overflow-y-auto bg-[#f8fafc] p-4">
          <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <KineticStageCanvas
              actIndex={safeIdx}
              elapsedMs={elapsedMs}
              acts={acts}
              guide={guide}
              flowSteps={flowSteps}
              nodeTitle={nodeTitle}
              isLargeModal
            />

            <div className="space-y-3 border-t border-slate-100 bg-white px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {acts.map((item, idx) => (
                    <button
                      key={`modal-act-${item.id}`}
                      type="button"
                      onClick={() => jumpToAct(idx)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[12px] font-medium transition ${
                        idx === safeIdx
                          ? 'border-[#0071e3] bg-[#0071e3] text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {item.shortTab}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => jumpToAct(safeIdx - 1)}
                    aria-label="上一幕"
                    className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((prev) => !prev)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlaying ? '暂停' : '自动播'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToAct(safeIdx + 1)}
                    aria-label="下一幕"
                    className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="text-[14px] leading-relaxed text-slate-800">
                <RoughInlineText text={currentAct.narration} defaultTone="yellow" />
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
