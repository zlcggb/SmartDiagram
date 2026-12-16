import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Hand,
  Lightbulb,
  Scale,
  Wrench,
  XCircle,
} from 'lucide-react';
import { pitfallStory, projectCaseStory, realCaseStory } from '../lib/caseStories';
import { CaseStoryDeck } from './CaseStoryDeck';
import { RoughInlineText, RoughLeadItem } from './RoughNotePrimitives';
import type {
  VisualAiPlaybook,
  VisualCaseStudy,
  VisualDecisionGuide,
  VisualPitfallCompare,
  VisualRealCase,
} from '../lib/types';

function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatCaseHost(url: string): string {
  try {
    const parsed = new URL(url.trim());
    const pathname = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/$/, '');
    const combined = `${parsed.hostname}${pathname}`;
    return combined.length > 34 ? `${combined.slice(0, 31)}…` : combined;
  } catch {
    return '查看项目';
  }
}

export interface RealScenarioCasesSectionProps {
  nodeId: string;
  cases: VisualRealCase[];
}

export function RealScenarioCasesSection({ nodeId, cases }: RealScenarioCasesSectionProps) {
  if (!Array.isArray(cases) || cases.length === 0) return null;

  return (
    <CaseStoryDeck
      title="身边真实案例"
      stories={cases.map((item) => realCaseStory(nodeId, item))}
    />
  );
}

/* ── 2. 一眼分清：踩坑翻车 vs 正确姿势 ─────────────────────────────────── */

export interface PitfallCompareSectionProps {
  nodeId?: string;
  compares: VisualPitfallCompare[];
}

export function PitfallCompareSection({ nodeId, compares }: PitfallCompareSectionProps) {
  if (!Array.isArray(compares) || compares.length === 0) return null;
  if (nodeId) {
    return (
      <CaseStoryDeck
        title="避坑对比"
        stories={compares.map((item, index) => pitfallStory(nodeId, item, index + 1))}
      />
    );
  }

  return (
    <section aria-label="一眼分清：踩坑翻车 vs 正确姿势" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-tight text-slate-900">
          <Scale className="h-4 w-4 text-[#0071e3]" />
          <span>一眼分清：踩坑翻车 vs 稳妥姿势</span>
        </h2>
        <span className="text-[12px] text-slate-500">对照避开最常走弯路的写法</span>
      </div>

      <div className="space-y-3">
        {compares.map((cmp, idx) => (
          <div
            key={`cmp-${idx}`}
            className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
          >
            <div className="grid grid-cols-1 divide-y divide-slate-100 @[500px]:grid-cols-2 @[500px]:divide-x @[500px]:divide-y-0">
              <div className="bg-rose-50/40 px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-rose-700">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>容易翻车的做法</span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                  <RoughInlineText text={cmp.bad} defaultTone="coral" />
                </p>
              </div>

              <div className="bg-emerald-50/40 px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>省心稳妥的做法</span>
                </div>
                <p className="mt-1 text-[13px] font-medium leading-relaxed text-slate-800">
                  <RoughInlineText text={cmp.good} defaultTone="mint" />
                </p>
              </div>
            </div>

            {cmp.why && (
              <div className="flex items-start gap-2 border-t border-slate-100 bg-slate-50/75 px-3.5 py-2 text-[12.5px] leading-relaxed text-slate-600">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <strong className="font-semibold text-slate-800">为什么：</strong>
                  <RoughInlineText text={cmp.why} defaultTone="yellow" />
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── 3. 什么时候用 / 什么时候别硬套 ─────────────────────────────────────── */

export interface WhenToUseSectionProps {
  decision: VisualDecisionGuide;
}

export function WhenToUseSection({ decision }: WhenToUseSectionProps) {
  const useWhen = Array.isArray(decision?.use_when) ? decision.use_when.filter(Boolean) : [];
  const avoidWhen = Array.isArray(decision?.avoid_when) ? decision.avoid_when.filter(Boolean) : [];

  if (useWhen.length === 0 && avoidWhen.length === 0) return null;

  return (
    <section aria-label="什么时候用与避坑边界" className="space-y-3">
      <h2 className="text-[16px] font-semibold tracking-tight text-slate-900">
        什么时候该用 / 什么时候别硬套
      </h2>

      <div className="grid grid-cols-1 gap-3 @[500px]:grid-cols-2">
        {useWhen.length > 0 && (
          <div className="learn-note-paper rounded-xl border border-emerald-200/85 bg-[#fffef9] p-3.5 shadow-[0_2px_10px_rgba(16,185,129,0.05)]">
            <div className="learn-washi-tag inline-flex items-center gap-1.5 rounded-md border border-emerald-200/85 bg-emerald-50/85 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-800 shadow-[0_1px_2px_rgba(5,150,105,0.06)]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="text-emerald-900">适合用它的时候</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-slate-700">
              {useWhen.map((item, idx) => (
                <li key={`use-${idx}`} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span className="min-w-0 flex-1">
                    <RoughLeadItem text={item} tone="mint" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {avoidWhen.length > 0 && (
          <div className="learn-note-paper rounded-xl border border-amber-200/90 bg-[#fffef9] p-3.5 shadow-[0_2px_10px_rgba(245,158,11,0.05)]">
            <div className="learn-washi-tag inline-flex items-center gap-1.5 rounded-md border border-amber-200/90 bg-amber-50/85 px-2.5 py-0.5 text-[12px] font-semibold text-amber-900 shadow-[0_1px_2px_rgba(180,83,9,0.06)]">
              <Hand className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span className="text-amber-950">千万别硬套的时候</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-slate-700">
              {avoidWhen.map((item, idx) => (
                <li key={`avoid-${idx}`} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span className="min-w-0 flex-1">
                    <RoughLeadItem text={item} tone="coral" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export interface CaseStudyListProps {
  nodeId: string;
  cases: VisualCaseStudy[];
}

export function CaseStudyList({ nodeId, cases }: CaseStudyListProps) {
  if (!Array.isArray(cases) || cases.length === 0) return null;

  return (
    <CaseStoryDeck
      title="成熟项目案例"
      stories={cases.map((item) => {
        const story = projectCaseStory(nodeId, item);
        if (!item.repo_or_url || !isSafeHttpUrl(item.repo_or_url)) return story;

        return {
          ...story,
          source: { href: item.repo_or_url.trim(), label: formatCaseHost(item.repo_or_url) },
        };
      })}
    />
  );
}

/* ── 5. 手把手照着做（行动步骤 + 可复制提示词）─────────────────────────── */

export interface ActionPlaybookSectionProps {
  playbook: VisualAiPlaybook;
}

export function ActionPlaybookSection({ playbook }: ActionPlaybookSectionProps) {
  const [copied, setCopied] = useState(false);
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const steps = Array.isArray(playbook.steps) ? playbook.steps : [];
  const doneCount = steps.filter((_, idx) => Boolean(doneSteps[idx])).length;
  const promptText = playbook.prompt_template ?? '';

  const handleCopyPrompt = async () => {
    if (!promptText) return;
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API 不可用时静默降级
    }
  };

  if (steps.length === 0 && !promptText) return null;

  return (
    <section aria-label="手把手照着做" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-tight text-slate-900">
          <Wrench className="h-4 w-4 text-[#0071e3]" />
          <span>手把手照着做（含直接可用的 AI 指令）</span>
        </h2>
        {steps.length > 0 ? (
          <span className="rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0071e3] tabular-nums">
            点步骤打卡：{doneCount} / {steps.length}
          </span>
        ) : (
          <span className="text-[12px] text-slate-500">学完立刻能拿去干活</span>
        )}
      </div>

      {steps.length > 0 && (
        <ol className="space-y-2.5">
          {steps.map((step, idx) => {
            const done = Boolean(doneSteps[idx]);
            return (
              <li key={`step-${idx}`}>
                <button
                  type="button"
                  onClick={() =>
                    setDoneSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] leading-relaxed transition-all duration-200 ${
                    done
                      ? 'border-emerald-300 border-l-[3px] border-l-emerald-500 bg-emerald-50/60 text-emerald-900'
                      : 'learn-note-paper border-slate-200/85 border-l-[3px] border-l-sky-400/75 bg-[#fffef9] text-slate-700 hover:border-[#0071e3]/45 hover:shadow-xs'
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11.5px] font-semibold text-white tabular-nums transition-colors ${
                      done ? 'bg-emerald-600' : 'bg-[#0071e3]'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : idx + 1}
                  </span>
                  <RoughLeadItem text={step} tone="sky" checked={done} className="min-w-0 flex-1" />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {promptText && (
        <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0d1117]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#161b22] px-3.5 py-2">
            <div className="min-w-0">
              <div className="truncate text-[12px] font-medium text-slate-200">
                {playbook.prompt_title || '可直接复制给 AI（Antigravity / Codex / Claude Code）的指令'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyPrompt()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-100 transition hover:border-sky-400/50 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">已复制</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>复制指令</span>
                </>
              )}
            </button>
          </div>

          <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words px-3.5 py-3 font-mono text-[12px] leading-relaxed text-slate-200">
            {promptText}
          </pre>
        </div>
      )}
    </section>
  );
}

/* ── 6. 向后兼容组合导出 KeyRulesSection ─────────────────────────────────── */

export interface KeyRulesSectionProps {
  decision?: VisualDecisionGuide | null;
  compares?: VisualPitfallCompare[] | null;
}

export function KeyRulesSection({ decision, compares }: KeyRulesSectionProps) {
  return (
    <div className="space-y-6">
      {Array.isArray(compares) && compares.length > 0 && (
        <PitfallCompareSection compares={compares} />
      )}
      {decision && <WhenToUseSection decision={decision} />}
    </div>
  );
}
