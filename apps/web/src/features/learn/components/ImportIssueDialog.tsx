import { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, FileUp, Sparkles, Upload, X } from 'lucide-react';
import { usePlatformAuth } from '@/shared/store/authStore';
import {
  AuthRequiredError,
  importDailyIssue,
  type DailyIssueDetail,
} from '../lib/radarApi';

export interface ImportIssueDialogProps {
  open: boolean;
  onClose: () => void;
  onImported: (result: { issue: DailyIssueDetail; normalized_notice: string }) => void;
}

function buildSampleImportJson(): string {
  const today = new Date().toISOString().slice(0, 10);
  const sample = {
    issue_date: today,
    title: `AI 开源雷达日报 · ${today}`,
    subtitle: '严格过滤总 Star > 1,000，区分 GitHub Trending 日榜净增与未核实条目',
    summary: '本期重点关注多智能体工作流编排、轻量级 RAG 检索与本地高效推理工具。',
    source_mode: 'manual_import',
    items: [
      {
        repo_key: 'openai/agents-sdk-demo',
        name: 'Agents SDK Demo',
        repo_url: 'https://github.com/openai/openai-agents-python',
        category: 'Agent',
        language: 'Python',
        total_stars: 18600,
        daily_stars_gain: 1320,
        one_liner: '轻量级多智能体协作与工具交接编排框架，原生支持追踪与护栏校验',
        solves: '解决多 Agent 任务交接状态失控、上下文膨胀与缺乏端到端 Trace 的工程难题',
        try_scenario: '适合 10 分钟搭建具备工具调用、护栏审查与多角色路由的客服或分析流水线',
        highlights: ['原生 Tracing 追踪', '内置安全护栏', '低样板代码'],
      },
      {
        repo_key: 'browser-use/browser-use',
        name: 'browser-use',
        repo_url: 'https://github.com/browser-use/browser-use',
        category: 'Agent',
        language: 'Python',
        total_stars: 56400,
        daily_stars_gain: 890,
        one_liner: '让大语言模型可靠操控真实浏览器的开源自动化代理框架',
        solves: '解决传统 Playwright/Selenium 面对动态页面结构频繁变更导致脚本脆弱的问题',
        try_scenario: '适合自动化表单填写、跨站信息采集与端到端回归巡检任务',
        highlights: ['视觉+DOM 双感知', '多标签页记忆', '支持主流 LLM'],
      },
      {
        repo_key: 'infiniflow/ragflow',
        name: 'RAGFlow',
        repo_url: 'https://github.com/infiniflow/ragflow',
        category: 'RAG',
        language: 'Python',
        total_stars: 43200,
        daily_stars_gain: 540,
        one_liner: '基于深度文档理解的开源企业级 RAG 引擎，精准解析复杂表格与版式',
        solves: '解决企业 PDF 财报、扫描件、跨页表格切分后检索幻觉与溯源困难的痛点',
        try_scenario: '适合企业内部规章制度、技术手册与研究报告的带引用问答知识库',
        highlights: ['深度版面识别', '可视化切片调试', '原文可追溯引用'],
      },
      {
        repo_key: 'ggml-org/llama.cpp',
        name: 'llama.cpp',
        repo_url: 'https://github.com/ggml-org/llama.cpp',
        category: '模型与推理',
        language: 'C++',
        total_stars: 76500,
        daily_stars_gain: null,
        one_liner: '零依赖纯 C/C++ 大模型本地推理引擎，覆盖 Apple Silicon 与主流 GPU',
        solves: '解决端侧与私有化环境部署大模型时的显存占用与环境依赖复杂度问题',
        try_scenario: '适合本地隐私代码补全、离线知识推理与 GGUF 量化模型压测',
        highlights: ['GGUF 量化生态', '跨平台硬件加速'],
      },
      {
        repo_key: 'sample/low-star-filter-check',
        name: 'Low Star Filter Sample',
        repo_url: 'https://github.com/example/low-star-sample',
        category: '开发工具',
        language: 'TypeScript',
        total_stars: 680,
        daily_stars_gain: 120,
        one_liner: '此样本总 Star 低于 1,000 基线，导入时将被后端规范化自动过滤',
      },
    ],
  };
  return JSON.stringify(sample, null, 2);
}

function validateJsonText(raw: string): { parsed?: unknown; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: '请粘贴日报 JSON 数据，或点击右上角填充标准示例 JSON' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { error: 'JSON 语法格式无效，请检查逗号、引号或括号是否匹配' };
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { error: 'JSON 数组不能为空，至少需包含 1 条开源项目记录' };
    }
    return { parsed };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { error: '日报导入内容必须是 JSON 对象或项目数组' };
  }

  const record = parsed as Record<string, unknown>;
  const nestedData =
    record.data && typeof record.data === 'object' && !Array.isArray(record.data)
      ? (record.data as Record<string, unknown>)
      : null;
  const candidateItems =
    record.items ??
    record.repos ??
    record.projects ??
    record.repositories ??
    record.list ??
    record.data ??
    nestedData?.items ??
    nestedData?.repos ??
    nestedData?.projects ??
    nestedData?.repositories ??
    nestedData?.list;

  if (!Array.isArray(candidateItems) || candidateItems.length === 0) {
    return { error: 'JSON 中缺少非空的 items / repos 项目列表字段' };
  }

  return { parsed };
}

export function ImportIssueDialog({
  open,
  onClose,
  onImported,
}: ImportIssueDialogProps) {
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [jsonText, setJsonText] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dialogTitleId = useId();
  const textareaId = useId();
  const hintId = useId();
  const errorId = useId();

  const isDirty = jsonText.trim().length > 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleRequestClose = () => {
    if (submitting) return;
    setJsonText('');
    setFieldError(null);
    setSubmitError(null);
    onClose();
  };

  const handleFillSample = () => {
    setJsonText(buildSampleImportJson());
    setFieldError(null);
    setSubmitError(null);
    textareaRef.current?.focus();
  };

  const handleBlur = () => {
    if (!jsonText.trim()) return;
    const result = validateJsonText(jsonText);
    setFieldError(result.error ?? null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    const check = validateJsonText(jsonText);
    if (check.error || check.parsed === undefined) {
      setFieldError(check.error ?? '请检查输入格式');
      textareaRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await importDailyIssue(check.parsed);
      setJsonText('');
      setFieldError(null);
      onImported(result);
      onClose();
    } catch (err) {
      if (err instanceof AuthRequiredError) {
        setSubmitError('登录已失效，请重新登录管理员账号后提交');
        openLogin(err.message);
      } else {
        setSubmitError(err instanceof Error ? err.message : '导入日报失败，请检查数据格式');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={dialogTitleId}
      {...({ closedby: isDirty ? 'closerequest' : 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        handleRequestClose();
      }}
      onClose={() => {
        if (open) handleRequestClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointerOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (!isDirty && pressedOutsideRef.current && isPointerOutsideDialog(e)) {
          handleRequestClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="learn-radar-dialog m-auto w-[min(720px,calc(100vw-24px))] max-h-[90dvh] overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
              <FileUp className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1
                id={dialogTitleId}
                className="truncate text-[16px] font-bold tracking-tight text-slate-900"
              >
                导入 AI 开源日报（管理员）
              </h1>
              <p className="truncate text-[12px] text-slate-500">
                支持 SmartDiagram 标准 JSON 或 GitHub Trending 导出，自动执行口径清洗与去重
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="关闭导入日报弹窗"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form
          noValidate
          onSubmit={(e) => void handleSubmit(e)}
          className="learn-panel-scroll min-h-0 flex-1 space-y-4 px-6 py-5"
        >
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="learn-radar-field space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor={textareaId} className="text-[13px] font-semibold text-slate-800">
                日报 JSON 内容 <span className="text-rose-600" aria-hidden="true">*</span>
              </label>

              <button
                type="button"
                onClick={handleFillSample}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[#0071e3]/25 bg-[#0071e3]/8 px-3 text-[12px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3]/14"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>填充标准示例 JSON</span>
              </button>
            </div>

            <p id={hintId} className="text-[12px] leading-relaxed text-slate-500">
              入库规则：自动过滤总 Star ≤ 1,000 的项目；有 <code className="learn-inline-code">daily_stars_gain</code> / <code className="learn-inline-code">stars_today</code> 的条目按日增降序排前，缺失者标记为「未核实」并单列排序，最多保留 10 项。
            </p>

            <textarea
              ref={textareaRef}
              id={textareaId}
              name="issue_json"
              required
              autoFocus
              rows={13}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={jsonText}
              aria-invalid={fieldError ? 'true' : 'false'}
              aria-describedby={[hintId, fieldError ? errorId : null].filter(Boolean).join(' ')}
              onChange={(e) => {
                setJsonText(e.target.value);
                setFieldError(null);
                setSubmitError(null);
              }}
              onBlur={handleBlur}
              placeholder='{"issue_date": "2026-12-10", "items": [ ... ]}'
              className={`w-full resize-y rounded-2xl border bg-[#f8fafc] p-3.5 font-mono text-[12.5px] leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0071e3] focus:bg-white focus:ring-2 focus:ring-[#0071e3]/15 ${
                fieldError
                  ? 'learn-user-invalid border-rose-500'
                  : 'border-slate-300/90 hover:border-slate-400'
              }`}
            />

            {fieldError && (
              <p id={errorId} className="text-[12px] font-medium text-rose-600">
                {fieldError}
              </p>
            )}
          </div>

          <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={submitting}
              className="inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              取消
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0071e3] px-5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? '正在校验并导入…' : '导入并发布本期'}</span>
            </button>
          </footer>
        </form>
      </div>
    </dialog>
  );
}
