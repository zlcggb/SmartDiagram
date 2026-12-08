import { useMemo, useState } from 'react';
import { Check, Copy, Lightbulb } from 'lucide-react';
import {
  formatCodeLanguageLabel,
  normalizeCodeLanguage,
  normalizeCodeText,
  tokenizeCode,
  type CodeTokenType,
} from '../lib/markdown';

export interface CodeBlockProps {
  code: string;
  language?: string | null;
  title?: string;
  explanation?: string;
  variant?: 'card' | 'embedded';
}

const LANGUAGE_BADGES: Record<string, string> = {
  python: 'border-amber-400/25 bg-amber-500/15 text-amber-300',
  typescript: 'border-sky-400/25 bg-sky-500/15 text-sky-300',
  tsx: 'border-sky-400/25 bg-sky-500/15 text-sky-300',
  javascript: 'border-yellow-400/25 bg-yellow-500/15 text-yellow-200',
  json: 'border-violet-400/25 bg-violet-500/15 text-violet-300',
  bash: 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300',
  sql: 'border-cyan-400/25 bg-cyan-500/15 text-cyan-300',
  yaml: 'border-rose-400/25 bg-rose-500/15 text-rose-300',
};

const TOKEN_CLASSES: Record<CodeTokenType, string> = {
  keyword: 'learn-tok-keyword',
  string: 'learn-tok-string',
  comment: 'learn-tok-comment',
  number: 'learn-tok-number',
  type: 'learn-tok-type',
  function: 'learn-tok-function',
  property: 'learn-tok-property',
  decorator: 'learn-tok-decorator',
  operator: 'learn-tok-operator',
  plain: 'learn-tok-plain',
};

export function CodeBlock({
  code,
  language,
  title,
  explanation,
  variant = 'card',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const normLang = normalizeCodeLanguage(language);
  const langLabel = formatCodeLanguageLabel(language);
  const badgeClass =
    LANGUAGE_BADGES[normLang] ?? 'border-slate-600 bg-slate-700/80 text-slate-200';

  const normalizedCode = useMemo(() => normalizeCodeText(code), [code]);
  const lines = useMemo(() => tokenizeCode(normalizedCode, normLang), [normalizedCode, normLang]);

  const handleCopy = async () => {
    if (!normalizedCode) return;
    try {
      await navigator.clipboard.writeText(normalizedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API 不可用时静默降级
    }
  };

  const isEmbedded = variant === 'embedded';

  return (
    <div
      className={`overflow-hidden border ${
        isEmbedded
          ? 'my-3 rounded-xl border-slate-800/80 bg-[#0d1117] shadow-sm'
          : 'rounded-2xl border-slate-200/90 bg-white shadow-2xs'
      }`}
    >
      {/* 顶栏：语言徽标 + 标题 + 行数 + 一键复制 */}
      <div
        className={`flex items-center justify-between gap-2 border-b border-slate-800/90 bg-[#161b22] ${
          isEmbedded ? 'px-3 py-1.5' : 'px-3.5 py-2'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`learn-mono-label shrink-0 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${badgeClass}`}
          >
            {langLabel}
          </span>
          {title ? (
            <span className="truncate text-[12.5px] font-medium text-slate-100">{title}</span>
          ) : (
            <span className="text-[11px] text-slate-400 tabular-nums">{lines.length} 行</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {title && (
            <span className="hidden text-[10.5px] text-slate-400 tabular-nums sm:inline">
              {lines.length} 行
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={title ? `复制代码：${title}` : '复制代码'}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700/90 bg-slate-800/90 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-sky-400/50 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-300">已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>复制</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 语法高亮代码主体（行号 + 等宽代码） */}
      <div className="learn-code-surface overflow-x-auto">
        <div className="learn-code-grid">
          {lines.map((lineTokens, lineIdx) => (
            <div key={lineIdx} className="learn-code-row">
              <span className="learn-code-ln select-none" aria-hidden="true">
                {lineIdx + 1}
              </span>
              <span className="learn-code-line">
                {lineTokens.length === 0
                  ? ' '
                  : lineTokens.map((tok, tokIdx) => (
                      <span key={tokIdx} className={TOKEN_CLASSES[tok.type]}>
                        {tok.value}
                      </span>
                    ))}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 底部工程解析 */}
      {explanation && (
        <div className="flex items-start gap-2 border-t border-slate-100 bg-[#f8fafc] px-3.5 py-2.5 text-[12px] leading-relaxed text-slate-600">
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
          <span>{explanation}</span>
        </div>
      )}
    </div>
  );
}
