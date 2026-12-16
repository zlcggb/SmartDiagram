import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookCheck,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import { generateNodeQuiz, submitNodeQuiz } from '../lib/api';
import type {
  LearningNodeDetail,
  NodeProgress,
  ProgressUpdatePayload,
  ProgressUpdateResponse,
  QuizAttemptSummary,
  QuizGenerateResponse,
  QuizSubmitResponse,
} from '../lib/types';

export interface NodeQuizTabProps {
  pathId: string;
  node: LearningNodeDetail;
  progress: NodeProgress;
  recentAttempts: QuizAttemptSummary[];
  savingProgress: boolean;
  onSaveProgress: (payload: ProgressUpdatePayload) => Promise<ProgressUpdateResponse | void>;
  onRefreshNode: () => Promise<void>;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function NodeQuizTab({
  pathId,
  node,
  progress,
  recentAttempts,
  savingProgress,
  onSaveProgress,
  onRefreshNode,
}: NodeQuizTabProps) {
  const isAuthenticated = usePlatformAuth((s) => Boolean(s.session));
  const openLogin = usePlatformAuth((s) => s.openLogin);

  const [quizData, setQuizData] = useState<QuizGenerateResponse | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitResult, setSubmitResult] = useState<QuizSubmitResponse | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [markingComplete, setMarkingComplete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const requestEpochRef = useRef(0);

  useEffect(() => {
    const epochRef = requestEpochRef;
    return () => {
      epochRef.current += 1;
    };
  }, []);

  const handleGenerate = async () => {
    if (generating) return;
    const epoch = requestEpochRef.current;
    setGenerating(true);
    setErrorMsg(null);
    setSubmitResult(null);
    setSelectedAnswers({});

    try {
      const res = await generateNodeQuiz(pathId, node.id, {
        count: 3,
        prefer_ai: isAuthenticated,
      });
      if (requestEpochRef.current !== epoch) return;
      setQuizData(res);
    } catch (err: unknown) {
      if (requestEpochRef.current !== epoch) return;
      const msg = err instanceof Error && err.message ? err.message : '生成随堂测验失败，请稍后重试';
      setErrorMsg(msg);
    } finally {
      if (requestEpochRef.current === epoch) {
        setGenerating(false);
      }
    }
  };

  const questions = quizData?.questions ?? [];
  const answeredCount = questions.filter((q) => selectedAnswers[q.index] !== undefined).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  const handleSubmit = async () => {
    if (!quizData || !allAnswered || submitting) return;
    const epoch = requestEpochRef.current;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const sortedQuestions = [...quizData.questions].sort((a, b) => a.index - b.index);
      const answers = sortedQuestions.map((q) => selectedAnswers[q.index]);
      const res = await submitNodeQuiz(pathId, node.id, {
        attempt_id: quizData.attempt_id,
        answers,
      });
      if (requestEpochRef.current !== epoch) return;
      setSubmitResult(res);
      await onRefreshNode();
    } catch (err: unknown) {
      if (requestEpochRef.current !== epoch) return;
      const msg = err instanceof Error && err.message ? err.message : '提交测验失败，请稍后重试';
      setErrorMsg(msg);
    } finally {
      if (requestEpochRef.current === epoch) {
        setSubmitting(false);
      }
    }
  };

  const handleMarkCompleted = async () => {
    if (markingComplete || savingProgress) return;
    setMarkingComplete(true);
    setErrorMsg(null);
    try {
      await onSaveProgress({ status: 'completed' });
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : '标记已掌握失败，请重试';
      setErrorMsg(msg);
    } finally {
      setMarkingComplete(false);
    }
  };

  const currentStatus = submitResult?.progress.status ?? progress.status;

  return (
    <div className="learn-panel-scroll min-h-0 flex-1 space-y-5 px-5 py-4">
      {/* 顶部测验概览卡 */}
      <div className="rounded-2xl border border-slate-200/85 bg-[#f8fafc] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
              <ClipboardCheck className="h-4 w-4 text-[#0071e3]" />
              <span>随堂理解力检测</span>
            </div>
            <p className="mt-1 text-[12px] text-slate-500">
              围绕「{node.title}」生成 3 道工程实战单选题，检验核心概念与边界认知。
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={generating || submitting}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[12.5px] font-medium text-white shadow-xs transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>生成中…</span>
              </>
            ) : quizData ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>重新出题（3 题）</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>生成随堂测验（3 题）</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-200/70 pt-2.5 text-[11.5px] text-slate-600">
          <span>
            累计作答：<strong className="font-semibold text-slate-800">{progress.quiz_attempts_count}</strong> 次
          </span>
          <span>
            历史最高分：
            <strong className="font-semibold text-slate-800">
              {progress.best_quiz_score !== null ? `${progress.best_quiz_score} 分` : '暂无'}
            </strong>
          </span>
        </div>

        {!isAuthenticated && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-2 text-[11.5px] leading-relaxed text-slate-600">
            <span>当前使用「本地浏览器保存成绩 + 内置精选实战题」</span>
            <button
              type="button"
              onClick={() =>
                openLogin(
                  '登录后可解锁 AI 实时变式出题，并自动将当前浏览器的测验成绩与闯关进度同步到云端',
                )
              }
              className="cursor-pointer text-left font-medium text-[#0071e3] underline-offset-2 transition hover:text-[#005bb5] hover:underline"
            >
              登录解锁 AI 动态变式出题与云端同步
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 得分大卡（提交后显示） */}
      {submitResult && (
        <div
          className={`rounded-2xl border p-4 shadow-xs ${
            submitResult.passed
              ? 'border-emerald-200 bg-emerald-50/70'
              : 'border-amber-200 bg-amber-50/75'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-[18px] font-bold tabular-nums ${
                  submitResult.passed
                    ? 'bg-[#10b981] text-white'
                    : 'bg-amber-500 text-white'
                }`}
              >
                {submitResult.score}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[15px] font-bold ${
                      submitResult.passed ? 'text-emerald-900' : 'text-amber-900'
                    }`}
                  >
                    {submitResult.passed ? '恭喜通过测验' : '建议继续巩固'}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      submitResult.passed
                        ? 'bg-emerald-200/70 text-emerald-800'
                        : 'bg-amber-200/70 text-amber-800'
                    }`}
                  >
                    答对 {submitResult.correct_count} / {submitResult.total_count} 题
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-slate-600">
                  {submitResult.passed
                    ? '你已掌握本节点核心概念，下方可复核每题解析。'
                    : '请阅读下方错题解析，或回到「AI 导师」追问薄弱点后再试。'}
                </p>
              </div>
            </div>

            {submitResult.passed && currentStatus !== 'completed' && (
              <button
                type="button"
                onClick={() => void handleMarkCompleted()}
                disabled={markingComplete || savingProgress}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#10b981] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-xs transition hover:bg-emerald-600 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{markingComplete ? '标记中…' : '一键标记为已掌握'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 试题列表 */}
      {quizData && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {quizData.source === 'ai' ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#0071e3]/25 bg-[#0071e3]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0071e3]">
                  <Sparkles className="h-3 w-3" />
                  AI 动态出题
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <BookCheck className="h-3 w-3" />
                  内置精选工程题
                </span>
              )}
              <span className="text-[11.5px] text-slate-500">共 {questions.length} 题</span>
            </div>

            {!submitResult && (
              <span className="text-[11.5px] font-medium text-slate-500 tabular-nums">
                已作答 {answeredCount} / {questions.length}
              </span>
            )}
          </div>

          <div className="space-y-3.5">
            {questions.map((q, qIdx) => {
              const selectedOpt = selectedAnswers[q.index];
              const resultItem = submitResult?.results.find((r) => r.index === q.index);

              return (
                <div
                  key={`${quizData.attempt_id}-q-${q.index}`}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[13.5px] font-semibold leading-snug text-slate-900">
                      <span className="mr-1.5 text-[#0071e3]">{qIdx + 1}.</span>
                      {q.question}
                    </div>
                    {resultItem &&
                      (resultItem.is_correct ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      ))}
                  </div>

                  <div className="mt-3 space-y-2" role="radiogroup" aria-label={`第 ${qIdx + 1} 题选项`}>
                    {q.options.map((opt, optIdx) => {
                      const letter = OPTION_LETTERS[optIdx] ?? String(optIdx + 1);
                      const isChosen = selectedOpt === optIdx;
                      const isCorrectOption = resultItem ? resultItem.correct_index === optIdx : false;
                      const isWrongChosen =
                        resultItem ? isChosen && !resultItem.is_correct : false;

                      let optionStyle =
                        'border-slate-200/90 bg-white text-slate-700 hover:border-[#0071e3]/45 hover:bg-[#f8fafc]';
                      if (resultItem) {
                        if (isCorrectOption) {
                          optionStyle =
                            'border-emerald-400 bg-emerald-50/75 text-emerald-900 font-medium';
                        } else if (isWrongChosen) {
                          optionStyle = 'border-rose-300 bg-rose-50/75 text-rose-800';
                        } else {
                          optionStyle = 'border-slate-200/70 bg-slate-50/60 text-slate-500';
                        }
                      } else if (isChosen) {
                        optionStyle =
                          'border-[#0071e3] bg-[#f0f7ff] text-[#005bb5] font-medium ring-1 ring-[#0071e3]/25';
                      }

                      return (
                        <button
                          key={`${quizData.attempt_id}-q-${q.index}-opt-${optIdx}`}
                          type="button"
                          role="radio"
                          aria-checked={isChosen}
                          disabled={Boolean(submitResult) || submitting}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.index]: optIdx }))
                          }
                          className={`flex w-full cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[12.5px] leading-relaxed transition disabled:cursor-default ${optionStyle}`}
                        >
                          <span
                            className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                              resultItem && isCorrectOption
                                ? 'bg-[#10b981] text-white'
                                : resultItem && isWrongChosen
                                  ? 'bg-rose-500 text-white'
                                  : isChosen
                                    ? 'bg-[#0071e3] text-white'
                                    : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {letter}
                          </span>
                          <span className="flex-1">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {resultItem && (
                    <div className="mt-3 rounded-xl border border-slate-200/80 bg-[#f8fafc] px-3 py-2.5 text-[12px] leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">
                        正确答案：{OPTION_LETTERS[resultItem.correct_index] ?? resultItem.correct_index + 1}
                        {' · '}
                      </span>
                      <span>{resultItem.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submitResult && (
            <div className="sticky bottom-0 flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md">
              <span className="text-[12px] text-slate-500">
                {allAnswered
                  ? '全部题目已作答，可以提交判分'
                  : `请完成全部 ${questions.length} 道题目后再提交`}
              </span>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!allAnswered || submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-semibold text-white transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>判分中…</span>
                  </>
                ) : (
                  <span>提交判分</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 最近测验成绩简要记录 */}
      {!quizData && recentAttempts.length > 0 && (
        <section aria-label="近期测验成绩" className="space-y-2">
          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700">
            <Award className="h-4 w-4 text-[#0071e3]" />
            <span>近期测验记录</span>
          </div>
          <div className="space-y-1.5">
            {recentAttempts.slice(0, 5).map((attempt) => (
              <div
                key={attempt.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-[12px]"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      attempt.passed
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {attempt.score} 分 · {attempt.passed ? '通过' : '未通过'}
                  </span>
                  <span className="text-slate-500">
                    {attempt.source === 'ai' ? 'AI 动态出题' : '内置精选'}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {attempt.created_at ? new Date(attempt.created_at).toLocaleString('zh-CN') : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
