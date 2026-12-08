import { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { parseLearnCardPayload, type MicroQuizLearnCard } from '../lib/tutorBlocks';
import { PipelineSandboxSim } from './InteractiveVisualizerCard';

export interface TutorLearnCardProps {
  rawJson: string;
  onSendFollowUp?: (text: string) => void;
  disabled?: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function MicroQuizCardBody({
  card,
  onSendFollowUp,
  disabled = false,
}: {
  card: MicroQuizLearnCard;
  onSendFollowUp?: (text: string) => void;
  disabled?: boolean;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [sentFeedback, setSentFeedback] = useState(false);

  const answered = selectedIdx !== null;
  const isCorrect = answered && selectedIdx === card.correct_index;

  const handleSendAnswerToTutor = () => {
    if (!onSendFollowUp || selectedIdx === null || disabled || sentFeedback) return;
    const chosenLetter = OPTION_LETTERS[selectedIdx] ?? String(selectedIdx + 1);
    const correctLetter = OPTION_LETTERS[card.correct_index] ?? String(card.correct_index + 1);
    const chosenText = card.options[selectedIdx] ?? '';
    const prompt = isCorrect
      ? `我在自检题「${card.question}」选择了 ${chosenLetter}. ${chosenText}（已答对）。请帮我深入追问一个更容易踩坑的变体场景，继续检验掌握度。`
      : `我在自检题「${card.question}」错选了 ${chosenLetter}. ${chosenText}（正确答案是 ${correctLetter}. ${card.options[card.correct_index] ?? ''}）。请帮我剖析我为什么会选错，并举个通俗例子巩固。`;
    setSentFeedback(true);
    onSendFollowUp(prompt);
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-[#0071e3]/25 bg-white shadow-2xs">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#f4f9ff] px-3.5 py-2">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-900">
          <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
          <span>{card.title || '随堂互动自检题'}</span>
        </div>
        {answered && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
              isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
            }`}
          >
            {isCorrect ? '回答正确' : '再巩固一下'}
          </span>
        )}
      </div>

      <div className="space-y-2.5 p-3.5">
        <p className="text-[13px] font-semibold leading-relaxed text-slate-900">{card.question}</p>

        <div className="space-y-1.5">
          {card.options.map((opt, idx) => {
            const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
            const isSelected = selectedIdx === idx;
            const isRightOption = idx === card.correct_index;

            let btnStyle =
              'border-slate-200 bg-white text-slate-700 hover:border-[#0071e3]/50 hover:bg-[#f8fbff]';
            if (answered) {
              if (isRightOption) {
                btnStyle = 'border-emerald-300 bg-emerald-50/85 text-emerald-900 font-medium';
              } else if (isSelected) {
                btnStyle = 'border-rose-300 bg-rose-50/85 text-rose-900';
              } else {
                btnStyle = 'border-slate-100 bg-slate-50/70 text-slate-400';
              }
            }

            return (
              <button
                key={`${letter}-${idx}`}
                type="button"
                disabled={answered}
                onClick={() => setSelectedIdx(idx)}
                className={`flex w-full cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 text-left text-[12.5px] leading-relaxed transition disabled:cursor-default ${btnStyle}`}
              >
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-[11px] font-bold ${
                    answered && isRightOption
                      ? 'bg-emerald-600 text-white'
                      : answered && isSelected
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {letter}
                </span>
                <span className="min-w-0 flex-1">{opt}</span>
                {answered && isRightOption && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                )}
                {answered && isSelected && !isRightOption && (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/85 p-3 text-[12px] leading-relaxed text-slate-700">
            <div>
              <span className="font-semibold text-slate-900">答案解析：</span>
              <span>{card.explanation}</span>
            </div>
            {onSendFollowUp && (
              <button
                type="button"
                disabled={disabled || sentFeedback}
                onClick={handleSendAnswerToTutor}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0071e3]/30 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#0071e3] transition hover:bg-[#0071e3] hover:text-white disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Send className="h-3 w-3" />
                <span>{sentFeedback ? '已发给导师追问' : '把我的作答发给导师继续追问'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function TutorLearnCard({
  rawJson,
  onSendFollowUp,
  disabled = false,
}: TutorLearnCardProps) {
  const parsed = useMemo(() => parseLearnCardPayload(rawJson), [rawJson]);

  if (!parsed.ok) {
    return (
      <div className="my-2.5 rounded-xl border border-amber-200/85 bg-amber-50/70 p-3 text-[12px] text-amber-800">
        <div className="flex items-center gap-2 font-medium">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>交互卡片解析降级（{parsed.error}）</span>
        </div>
        <details className="mt-2">
          <summary className="cursor-pointer text-[11.5px] font-medium text-amber-900 hover:underline">
            查看原始结构内容
          </summary>
          <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-slate-800/80 bg-[#0d1117] p-2.5 font-mono text-[11px] leading-relaxed text-slate-200">
            <code>{rawJson.trim()}</code>
          </pre>
        </details>
      </div>
    );
  }

  const card = parsed.data;

  if (card.type === 'pitfall') {
    return (
      <section className="my-2.5 overflow-hidden rounded-xl border border-slate-200/85 bg-white shadow-2xs">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/80 px-3.5 py-2 text-[12.5px] font-semibold text-slate-900">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>{card.title || '正反避坑对比卡'}</span>
        </div>
        <div className="space-y-2.5 p-3">
          {card.items.map((item, idx) => (
            <div
              key={`pitfall-${idx}`}
              className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
            >
              <div className="grid gap-px bg-slate-200/70 sm:grid-cols-2">
                <div className="bg-rose-50/75 px-3 py-2.5">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-700">
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>常见踩坑写法</span>
                  </div>
                  <p className="text-[12px] leading-relaxed text-slate-800">{item.bad}</p>
                </div>
                <div className="bg-emerald-50/75 px-3 py-2.5">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>推荐工程实践</span>
                  </div>
                  <p className="text-[12px] leading-relaxed text-slate-800">{item.good}</p>
                </div>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/75 px-3 py-2 text-[11.5px] leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">核心原因：</span>
                <span>{item.why}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (card.type === 'glossary') {
    return (
      <section className="my-2.5 overflow-hidden rounded-xl border border-slate-200/85 bg-white shadow-2xs">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/80 px-3.5 py-2 text-[12.5px] font-semibold text-slate-900">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
          <span>{card.title || '大白话概念闪卡'}</span>
        </div>
        <div className="grid gap-2.5 p-3 sm:grid-cols-2">
          {card.items.map((item, idx) => (
            <div
              key={`gloss-${idx}`}
              className="rounded-xl border border-slate-200/80 bg-[#f8fafc] px-3 py-2.5"
            >
              <span className="inline-block rounded-md bg-[#0071e3]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0071e3]">
                {item.term}
              </span>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-800">{item.plain}</p>
              {item.analogy && (
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                  类比：{item.analogy}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (card.type === 'pipeline') {
    return (
      <section className="my-2.5 overflow-hidden rounded-xl border border-slate-200/85 bg-white shadow-2xs">
        <div className="border-b border-slate-100 bg-slate-50/80 px-3.5 py-2">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-900">
            <Activity className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
            <span>{card.title || '动态跑法对比沙盒'}</span>
          </div>
          {card.subtitle && (
            <p className="mt-0.5 text-[11.5px] text-slate-500">{card.subtitle}</p>
          )}
        </div>
        <div className="p-3">
          <PipelineSandboxSim scenarios={card.scenarios} />
        </div>
      </section>
    );
  }

  return (
    <MicroQuizCardBody
      card={card}
      onSendFollowUp={onSendFollowUp}
      disabled={disabled}
    />
  );
}
