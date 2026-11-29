import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, MessageSquareText, RotateCcw, Sparkles, Square } from 'lucide-react';
import { askWikiStream } from '../lib/api';
import type { WikiChatMessage, WikiCitation, WikiPage } from '../lib/types';

interface WikiAskPanelProps {
  page: WikiPage;
  messages: WikiChatMessage[];
  onUpdateMessages: (updater: (prev: WikiChatMessage[]) => WikiChatMessage[]) => void;
  onOpenCitation: (analysisId: string, tsSeconds: number) => void;
}

function fmtTs(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function AnswerWithCitations({
  content,
  citations,
  onOpenCitation,
}: {
  content: string;
  citations?: WikiCitation[];
  onOpenCitation: (analysisId: string, tsSeconds: number) => void;
}) {
  const citationMap = useMemo(() => {
    const map = new Map<number, WikiCitation>();
    citations?.forEach((c) => map.set(c.index, c));
    return map;
  }, [citations]);

  const tokens = useMemo(() => content.split(/(\[\d+\])/g), [content]);

  return (
    <div className="space-y-1.5">
      <div className="whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-slate-700">
        {tokens.map((part, idx) => {
          const match = /^\[(\d+)\]$/.exec(part);
          if (match) {
            const num = Number(match[1]);
            const hit = citationMap.get(num);
            if (hit) {
              return (
                <button
                  key={`${part}-${idx}`}
                  type="button"
                  onClick={() => onOpenCitation(hit.analysis_id, hit.ts_seconds)}
                  title={`《${hit.video_title || '未命名视频'}》 · ${fmtTs(hit.ts_seconds)}`}
                  className="mx-0.5 inline-flex items-center rounded bg-[#0071e3]/10 px-1 py-0.5 font-mono text-[10.5px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3]/20"
                >
                  [{num}]
                </button>
              );
            }
          }
          return <span key={idx}>{part}</span>;
        })}
      </div>

      {citations && citations.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {citations.map((c) => (
            <button
              key={`${c.index}-${c.source_id}`}
              type="button"
              onClick={() => onOpenCitation(c.analysis_id, c.ts_seconds)}
              title={c.claim}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-slate-200/80 bg-white px-1.5 py-0.5 text-[10.5px] text-slate-600 transition hover:border-[#0071e3]/40 hover:text-[#0071e3]"
            >
              <span className="font-mono font-semibold text-[#0071e3]">[{c.index}]</span>
              <span className="truncate">{c.video_title || '视频片段'}</span>
              <span className="shrink-0 font-mono text-slate-400">{fmtTs(c.ts_seconds)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function WikiAskPanel({
  page,
  messages,
  onUpdateMessages,
  onOpenCitation,
}: WikiAskPanelProps) {
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  const quickPrompts = useMemo(() => {
    const first = `用大白话解释「${page.title}」`;
    const second =
      page.related.length > 0
        ? `「${page.title}」和「${page.related[0].title}」是什么关系？`
        : '概括这个概念的核心论点';
    const third =
      page.conflicts.length > 0
        ? '两种矛盾观点各自成立的前提是什么？'
        : '我可以怎么在实战中应用？';
    return [first, second, third];
  }, [page.title, page.related, page.conflicts.length]);

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleClear = () => {
    abortRef.current?.abort();
    setErrorMsg(null);
    onUpdateMessages(() => []);
  };

  const handleSend = async (rawQuestion?: string) => {
    if (streaming) return;
    const question = (rawQuestion ?? input).trim();
    if (!question) return;

    if (!rawQuestion) {
      setInput('');
    }
    setErrorMsg(null);

    const history = messages
      .filter((m) => m.content.trim().length > 0)
      .map((m) => ({ role: m.role, content: m.content }));

    onUpdateMessages((prev) => [
      ...prev,
      { role: 'user', content: question },
      { role: 'assistant', content: '', citations: [] },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    try {
      await askWikiStream(
        { slug: page.slug, question, history },
        {
          signal: controller.signal,
          onCitations: (citations) => {
            onUpdateMessages((prev) => {
              if (prev.length === 0) return prev;
              const next = [...prev];
              const last = next[next.length - 1];
              if (last.role === 'assistant') {
                next[next.length - 1] = { ...last, citations };
              }
              return next;
            });
          },
          onDelta: (delta) => {
            onUpdateMessages((prev) => {
              if (prev.length === 0) return prev;
              const next = [...prev];
              const last = next[next.length - 1];
              if (last.role === 'assistant') {
                next[next.length - 1] = { ...last, content: last.content + delta };
              }
              return next;
            });
          },
          onDone: (answer) => {
            if (!answer) return;
            onUpdateMessages((prev) => {
              if (prev.length === 0) return prev;
              const next = [...prev];
              const last = next[next.length - 1];
              if (last.role === 'assistant' && (!last.content || answer.length >= last.content.length)) {
                next[next.length - 1] = { ...last, content: answer };
              }
              return next;
            });
          },
        },
      );
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        onUpdateMessages((prev) => {
          if (prev.length === 0) return prev;
          const last = prev[prev.length - 1];
          if (last.role === 'assistant' && !last.content.trim()) {
            return prev.slice(0, -1);
          }
          return prev;
        });
      } else {
        const msg = err instanceof Error && err.message ? err.message : '提问失败，请稍后重试';
        setErrorMsg(msg);
        onUpdateMessages((prev) => {
          if (prev.length === 0) return prev;
          const last = prev[prev.length - 1];
          if (last.role === 'assistant' && !last.content.trim()) {
            return prev.slice(0, -1);
          }
          return prev;
        });
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStreaming(false);
      }
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#fbfbfd]">
      {messages.length > 0 && (
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white/80 px-4 py-2">
          <span className="truncate text-[11px] text-slate-400">
            基于「{page.title}」的 {page.sources.length} 条论点回答
          </span>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            清空对话
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-[12px] text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-[#0071e3]" />
              <span>围绕「{page.title}」及其关联概念向 AI 提问，回答将附带可跳转时间点的出处引用。</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={streaming}
                  onClick={() => void handleSend(prompt)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-left text-[12.5px] text-slate-700 transition hover:border-[#0071e3]/40 hover:bg-[#0071e3]/[0.03] hover:text-[#0071e3] disabled:opacity-50"
                >
                  <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg, idx) => {
              const isLast = idx === messages.length - 1;
              if (msg.role === 'user') {
                return (
                  <div key={idx} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#0071e3] px-3 py-2 text-[12.5px] leading-relaxed text-white">
                      {msg.content}
                    </div>
                  </div>
                );
              }
              return (
                <div key={idx} className="flex justify-start">
                  <div className="max-w-[95%] rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-3 py-2.5 shadow-2xs">
                    {msg.content ? (
                      <AnswerWithCitations
                        content={msg.content}
                        citations={msg.citations}
                        onOpenCitation={onOpenCitation}
                      />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0071e3]" />
                        {streaming && isLast ? '正在检索视频论据并组织回答…' : '暂无内容'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={listEndRef} />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-3">
        {errorMsg && <p className="mb-1.5 text-[11px] text-rose-600">{errorMsg}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#fbfbfd] px-3 py-1 shadow-2xs focus-within:border-[#0071e3]/50 focus-within:bg-white"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={`追问「${page.title}」…`}
            disabled={streaming}
            className="min-w-0 flex-1 bg-transparent py-1 text-[12.5px] text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
          />
          {streaming ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="停止回答"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-700"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="发送问题"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0071e3] text-white transition hover:bg-[#0077ed] disabled:bg-slate-200 disabled:text-slate-400"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
