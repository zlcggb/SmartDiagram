import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  NotebookPen,
  Save,
} from 'lucide-react';
import type {
  NodeProgress,
  ProgressUpdatePayload,
  ProgressUpdateResponse,
  QuizAttemptSummary,
} from '../lib/types';

export interface NodeNotesTabProps {
  pathId: string;
  nodeId: string;
  progress: NodeProgress;
  recentAttempts: QuizAttemptSummary[];
  savingProgress: boolean;
  onSaveProgress: (payload: ProgressUpdatePayload) => Promise<ProgressUpdateResponse | void>;
}

function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function NodeNotesTab({
  progress,
  recentAttempts,
  savingProgress,
  onSaveProgress,
}: NodeNotesTabProps) {
  const version = progress.updated_at ?? null;
  const [notesDraft, setNotesDraft] = useState<{ version: string | null; value: string } | null>(
    null,
  );
  const [urlDraft, setUrlDraft] = useState<{ version: string | null; value: string } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const notes =
    notesDraft && notesDraft.version === version ? notesDraft.value : (progress.notes ?? '');
  const submissionUrl =
    urlDraft && urlDraft.version === version ? urlDraft.value : (progress.submission_url ?? '');

  const trimmedUrl = submissionUrl.trim();
  const isDirty =
    notes !== (progress.notes ?? '') || trimmedUrl !== (progress.submission_url ?? '').trim();
  const hasValidPreviewLink = trimmedUrl.length > 0 && isValidHttpUrl(trimmedUrl);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProgress) return;

    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setValidationError('实战交付链接必须是以 http:// 或 https:// 开头的有效网址');
      return;
    }

    setValidationError(null);
    setSavedToast(false);

    try {
      const res = await onSaveProgress({
        notes,
        submission_url: trimmedUrl,
      });

      if (res) {
        setSavedToast(true);
        if (savedTimerRef.current !== null) {
          window.clearTimeout(savedTimerRef.current);
        }
        savedTimerRef.current = window.setTimeout(() => {
          setSavedToast(false);
          savedTimerRef.current = null;
        }, 2400);
      } else {
        setValidationError('保存失败，请检查网络连接后重试');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : '保存失败，请检查网络连接后重试';
      setValidationError(msg);
    }
  };

  return (
    <div className="learn-panel-scroll min-h-0 flex-1 space-y-6 px-5 py-4">
      <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
        {/* 复盘笔记 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="learn-node-notes"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-900"
            >
              <NotebookPen className="h-3.5 w-3.5 text-[#0071e3]" />
              <span>个人学习复盘笔记</span>
            </label>
            <span className="text-[11px] text-slate-400 tabular-nums">{notes.length} 字</span>
          </div>
          <textarea
            id="learn-node-notes"
            rows={7}
            value={notes}
            onChange={(e) => {
              setNotesDraft({ version, value: e.target.value });
              if (savedToast) setSavedToast(false);
            }}
            placeholder="记录本节点的核心原理总结、代码踩坑点、以及可复用到 SmartDiagram 工程中的最佳实践…"
            className="w-full resize-y rounded-2xl border border-slate-200/90 bg-[#f8fafc] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:bg-white"
          />
        </div>

        {/* 实战交付链接 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="learn-submission-url"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-900"
            >
              <Link2 className="h-3.5 w-3.5 text-[#0071e3]" />
              <span>实战任务 PR / Demo / SmartDiagram 链接</span>
            </label>
            {hasValidPreviewLink && (
              <a
                href={trimmedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0071e3] hover:underline"
              >
                <span>打开链接</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <input
            id="learn-submission-url"
            type="url"
            value={submissionUrl}
            onChange={(e) => {
              setUrlDraft({ version, value: e.target.value });
              if (validationError) setValidationError(null);
              if (savedToast) setSavedToast(false);
            }}
            placeholder="https://github.com/org/repo/pull/123 或作品演示 URL（选填）"
            className={`w-full rounded-xl border bg-[#f8fafc] px-3.5 py-2 text-[12.5px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:bg-white ${
              validationError
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200/90 focus:border-[#0071e3]'
            }`}
          />
          {validationError && (
            <p role="alert" className="flex items-center gap-1.5 text-[11.5px] text-rose-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{validationError}</span>
            </p>
          )}
        </div>

        {/* 保存按钮行 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[11.5px] text-slate-400">
            {savedToast ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                笔记与交付链接已保存
              </span>
            ) : progress.updated_at ? (
              <span>
                最近更新：{new Date(progress.updated_at).toLocaleString('zh-CN')}
              </span>
            ) : (
              <span>支持随时保存学习感悟与作业链接</span>
            )}
          </div>

          <button
            type="submit"
            disabled={savingProgress || (!isDirty && Boolean(progress.updated_at))}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[12.5px] font-medium text-white shadow-xs transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {savingProgress ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>保存中…</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>保存打卡记录</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* 近期测验成绩历史列表 */}
      <section aria-label="近期测验成绩历史" className="border-t border-slate-100 pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h4 className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-900">
            <Award className="h-4 w-4 text-[#0071e3]" />
            <span>近期测验成绩</span>
          </h4>
          {progress.best_quiz_score !== null && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
              最高 {progress.best_quiz_score} 分
            </span>
          )}
        </div>

        {recentAttempts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-[12px] text-slate-500">
            暂无随堂测验记录，可切换至「随堂测验」Tab 完成一次检测。
          </div>
        ) : (
          <div className="space-y-2">
            {recentAttempts.map((attempt) => (
              <div
                key={attempt.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-[12px]"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex min-w-[54px] justify-center rounded-lg px-2 py-0.5 font-semibold tabular-nums ${
                      attempt.passed
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {attempt.score} 分
                  </span>
                  <div>
                    <div className="font-medium text-slate-800">
                      {attempt.passed ? '通过考核' : '待巩固复习'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {attempt.source === 'ai' ? 'AI 动态出题' : '内置精选工程题'}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {attempt.created_at ? new Date(attempt.created_at).toLocaleString('zh-CN') : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
