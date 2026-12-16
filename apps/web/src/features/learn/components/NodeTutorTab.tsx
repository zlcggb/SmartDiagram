import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  FileSearch,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { StickToBottom, useStickToBottomContext } from 'use-stick-to-bottom';
import { usePlatformAuth } from '@/shared/store/authStore';
import { clearNodeTutorHistory, streamNodeTutor } from '../lib/api';
import { openDiagramFromLearnTutor } from '../lib/openInDiagram';
import { splitTutorMarkdownBlocks, stripFollowupsForCopy } from '../lib/tutorBlocks';
import type {
  LearningNodeDetail,
  ProgressUpdatePayload,
  ProgressUpdateResponse,
  TutorCitation,
  TutorMessage,
  TutorMode,
} from '../lib/types';
import { TutorMessageRenderer } from './TutorMessageRenderer';

export interface NodeTutorTabProps {
  pathId: string;
  node: LearningNodeDetail;
  messages: TutorMessage[];
  existingNotes?: string;
  onAppendMessage: (msg: TutorMessage) => void;
  onClearMessages: () => void;
  onSaveProgress?: (payload: ProgressUpdatePayload) => Promise<ProgressUpdateResponse | void>;
  onOpenNotesTab?: () => void;
}

const MAX_NOTES_LENGTH = 10_000;

const DEFAULT_FOLLOWUP_CHIPS = [
  '画一张 Mermaid 流程图梳理这个知识点的执行链路',
  '用对比卡片总结最容易踩的 3 个工程误区',
  '给我出一道带解析的互动自检题考考我',
];

const TUTOR_MODES: Array<{
  id: TutorMode;
  label: string;
  placeholder: string;
  quickQuestion: (nodeTitle: string) => string;
}> = [
  {
    id: 'explain',
    label: '讲解核心原理',
    placeholder: '追问这个知识点的底层机制、适用边界或工程权衡…',
    quickQuestion: (title) =>
      `请用工程视角讲解「${title}」的核心原理，并配一张流程图或对比卡片总结常见误区。`,
  },
  {
    id: 'code_review',
    label: 'Review 我的实战代码',
    placeholder: '粘贴你的代码片段或描述实现方案，AI 导师将从架构与边界条件进行 Review…',
    quickQuestion: (title) =>
      `我正在完成「${title}」实战任务，请告诉我设计方案与代码 Review 重点检查清单。`,
  },
  {
    id: 'interview',
    label: '模拟团队面试追问',
    placeholder: '输入你的回答，或直接发起一轮工程深度面试追问…',
    quickQuestion: (title) =>
      `请以资深架构师身份，围绕「${title}」向我提出 1 个真实生产事故追问，等我作答后点评。`,
  },
  {
    id: 'free',
    label: '自由提问',
    placeholder: '围绕当前学习节点自由提问…',
    quickQuestion: (title) => `在 SmartDiagram 工程实践里，「${title}」最容易踩哪些坑？`,
  },
];

let localTutorMsgSeq = 0;

function buildLocalTutorMessage(
  role: 'user' | 'assistant',
  content: string,
  citations: TutorCitation[] = [],
  prefix = 'local',
): TutorMessage {
  localTutorMsgSeq += 1;
  return {
    id: `${prefix}-${role}-${localTutorMsgSeq}`,
    role,
    content,
    citations,
    created_at: new Date().toISOString(),
  };
}

function CitationCollapsible({ citations }: { citations: TutorCitation[] }) {
  const [expanded, setExpanded] = useState(false);
  if (!citations.length) return null;

  return (
    <div className="mt-2.5 border-t border-slate-100 pt-2">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-100/80 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
      >
        <FileSearch className="h-3 w-3 text-[#0071e3]" />
        <span>引用来源（{citations.length}）</span>
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {expanded && (
        <div className="mt-2 space-y-1.5">
          {citations.map((c, idx) => (
            <div
              key={`${c.source_id || c.document_id || 'cit'}-${idx}`}
              className="rounded-xl border border-slate-200/80 bg-[#f8fafc] px-2.5 py-2 text-[11.5px]"
            >
              <div className="flex items-center justify-between gap-2 font-medium text-slate-700">
                <span className="truncate">
                  {c.source_locator || c.document_id || c.source_id || `参考片段 #${idx + 1}`}
                </span>
                {c.source_id && (
                  <span className="shrink-0 font-mono text-[10px] text-slate-400">
                    {c.source_id}
                  </span>
                )}
              </div>
              {c.snippet && (
                <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-slate-500">
                  {c.snippet}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ScrollToBottomButton() {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();
  if (isAtBottom) return null;

  return (
    <button
      type="button"
      onClick={() => void scrollToBottom()}
      aria-label="回到底部"
      className="absolute right-4 bottom-3 z-20 inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11.5px] font-medium text-slate-700 shadow-md backdrop-blur-sm transition hover:border-[#0071e3]/45 hover:text-[#0071e3]"
    >
      <ArrowDown className="h-3.5 w-3.5 text-[#0071e3]" />
      <span>回到底部</span>
    </button>
  );
}

interface TutorMessageBubbleProps {
  msg: TutorMessage;
  nodeTitle: string;
  isLastAssistant: boolean;
  streaming: boolean;
  existingNotes?: string;
  onSendFollowUp: (text: string) => void;
  onOpenInDiagram: (kind: 'mermaid' | 'charts', code: string, title?: string) => void;
  onRegenerate?: () => void;
  onSaveProgress?: (payload: ProgressUpdatePayload) => Promise<ProgressUpdateResponse | void>;
  onOpenNotesTab?: () => void;
}

const TutorMessageBubble = memo(function TutorMessageBubble({
  msg,
  nodeTitle,
  isLastAssistant,
  streaming,
  existingNotes = '',
  onSendFollowUp,
  onOpenInDiagram,
  onRegenerate,
  onSaveProgress,
  onOpenNotesTab,
}: TutorMessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [savedNoteOk, setSavedNoteOk] = useState(false);
  const [noteNotice, setNoteNotice] = useState<string | null>(null);

  if (msg.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#0071e3] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-white shadow-2xs">
          {msg.content}
        </div>
      </div>
    );
  }

  const handleCopyAll = async () => {
    const cleanText = stripFollowupsForCopy(msg.content);
    if (!cleanText) return;
    try {
      await navigator.clipboard.writeText(cleanText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API 不可用时静默降级
    }
  };

  const handleSaveToNotes = async () => {
    if (!onSaveProgress || savingNote) return;
    const cleanBody = stripFollowupsForCopy(msg.content);
    if (!cleanBody) return;

    setNoteNotice(null);
    const base = existingNotes.trimEnd();
    const stamp = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const header = `${base ? '\n\n---\n' : ''}### AI 导师摘录（${stamp}）\n`;
    const available = MAX_NOTES_LENGTH - base.length - header.length;

    if (available < 120) {
      setNoteNotice('笔记已接近 10,000 字上限，请先到「笔记打卡」精简后再存入。');
      return;
    }

    const bodyToSave =
      cleanBody.length > available
        ? `${cleanBody.slice(0, available - 14).trimEnd()}\n…（超长已截断）`
        : cleanBody;
    const nextNotes = `${base}${header}${bodyToSave}`;

    setSavingNote(true);
    try {
      await onSaveProgress({ notes: nextNotes });
      setSavedNoteOk(true);
      if (cleanBody.length > available) {
        setNoteNotice('部分内容因接近笔记上限已自动截断并保存。');
      }
    } catch (err: unknown) {
      setNoteNotice(err instanceof Error && err.message ? err.message : '存入笔记失败，请稍后重试');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="flex justify-start">
      <div className="min-w-0 w-full max-w-[96%] rounded-2xl rounded-bl-md border border-slate-200/85 bg-white px-3.5 py-2.5 shadow-2xs">
        <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-400">
          <Sparkles className="h-3 w-3 text-[#0071e3]" />
          <span>AI 导师</span>
        </div>

        <TutorMessageRenderer
          content={msg.content}
          isStreaming={false}
          nodeTitle={nodeTitle}
          onSendFollowUp={onSendFollowUp}
          onOpenInDiagram={onOpenInDiagram}
        />

        <CitationCollapsible citations={msg.citations} />

        {/* 学习闭环工具栏：复制全文 · 存入笔记 · 重新生成 */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyAll()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span className="text-emerald-700">已复制</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>复制全文</span>
                </>
              )}
            </button>

            {onSaveProgress && (
              <button
                type="button"
                disabled={savingNote}
                onClick={() => void handleSaveToNotes()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-[#0071e3] disabled:opacity-50"
              >
                {savedNoteOk ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    <span className="text-emerald-700">已存笔记</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3 w-3" />
                    <span>{savingNote ? '存入中…' : '存入笔记'}</span>
                  </>
                )}
              </button>
            )}

            {savedNoteOk && onOpenNotesTab && (
              <button
                type="button"
                onClick={onOpenNotesTab}
                className="inline-flex cursor-pointer items-center rounded-lg bg-[#0071e3]/8 px-2 py-1 text-[11px] font-medium text-[#0071e3] transition hover:bg-[#0071e3]/15"
              >
                去笔记查看
              </button>
            )}
          </div>

          {isLastAssistant && !streaming && onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw className="h-3 w-3" />
              <span>重新生成</span>
            </button>
          )}
        </div>

        {noteNotice && (
          <div className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
            {noteNotice}
          </div>
        )}
      </div>
    </div>
  );
});

export function NodeTutorTab({
  pathId,
  node,
  messages,
  existingNotes = '',
  onAppendMessage,
  onClearMessages,
  onSaveProgress,
  onOpenNotesTab,
}: NodeTutorTabProps) {
  const navigate = useNavigate();
  const isAuthenticated = usePlatformAuth((s) => Boolean(s.session));
  const openLogin = usePlatformAuth((s) => s.openLogin);
  const [mode, setMode] = useState<TutorMode>('explain');
  const [useKnowledgeBase, setUseKnowledgeBase] = useState(true);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [streamingCitations, setStreamingCitations] = useState<TutorCitation[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const streamTextRef = useRef('');
  const streamCitationsRef = useRef<TutorCitation[]>([]);
  const lastCompositionEndAtRef = useRef<number | null>(null);

  // 组件卸载时先清空 ref 再中止流，防止旧流回调误写入后续新节点
  useEffect(() => {
    return () => {
      const controller = abortRef.current;
      abortRef.current = null;
      controller?.abort();
    };
  }, []);

  // 退出登录或会话失效时立即中止进行中的流
  useEffect(() => {
    if (!isAuthenticated) {
      const controller = abortRef.current;
      abortRef.current = null;
      controller?.abort();
    }
  }, [isAuthenticated]);

  const activeModeMeta = TUTOR_MODES.find((m) => m.id === mode) ?? TUTOR_MODES[0];

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleSend = useCallback(
    async (rawQuestion?: string, overrideMode?: TutorMode) => {
      if (!isAuthenticated || streaming) return;
      const question = (rawQuestion ?? input).trim();
      if (!question) return;

      const effectiveMode = overrideMode ?? mode;
      if (!rawQuestion) {
        setInput('');
      }
      setErrorMsg(null);
      setConfirmClearOpen(false);

      const userMsg = buildLocalTutorMessage('user', question);
      onAppendMessage(userMsg);

      const controller = new AbortController();
      abortRef.current = controller;
      streamTextRef.current = '';
      streamCitationsRef.current = [];
      setStreaming(true);
      setStreamingContent('');
      setStreamingCitations([]);

      let finalized = false;

      const finalizeAssistantMessage = (
        messageId: string,
        content: string,
        serverMsg?: TutorMessage,
      ) => {
        if (finalized) return;
        finalized = true;
        if (serverMsg && serverMsg.content.trim()) {
          onAppendMessage(serverMsg);
          return;
        }
        const trimmed = content.trim();
        if (trimmed) {
          const msg = buildLocalTutorMessage('assistant', trimmed, streamCitationsRef.current);
          if (messageId) {
            msg.id = messageId;
          }
          onAppendMessage(msg);
        }
      };

      try {
        await streamNodeTutor(
          pathId,
          node.id,
          {
            question,
            mode: effectiveMode,
            use_knowledge_base: useKnowledgeBase,
          },
          {
            signal: controller.signal,
            onCitations: (citations) => {
              if (abortRef.current !== controller) return;
              streamCitationsRef.current = citations;
              setStreamingCitations(citations);
            },
            onDelta: (delta) => {
              if (abortRef.current !== controller) return;
              streamTextRef.current += delta;
              setStreamingContent(streamTextRef.current);
            },
            onDone: (event) => {
              if (abortRef.current !== controller) return;
              const serverMsg = event.message;
              const finalText = serverMsg?.content || event.content || streamTextRef.current;
              finalizeAssistantMessage(
                serverMsg?.id || event.message_id || '',
                finalText,
                serverMsg,
              );
            },
            onError: (msg) => {
              if (abortRef.current !== controller) return;
              setErrorMsg(msg || 'AI 导师回复出错，请稍后重试');
            },
          },
        );

        if (abortRef.current === controller && !finalized && streamTextRef.current.trim()) {
          finalizeAssistantMessage('', streamTextRef.current);
        }
      } catch (err: unknown) {
        if (abortRef.current !== controller) return;
        if (controller.signal.aborted) {
          if (streamTextRef.current.trim()) {
            finalizeAssistantMessage(
              '',
              `${streamTextRef.current}\n\n*(已停止生成)*`,
            );
          }
        } else {
          const msg = err instanceof Error && err.message ? err.message : '请求失败，请检查网络后重试';
          setErrorMsg(msg);
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setStreaming(false);
          setStreamingContent('');
          setStreamingCitations([]);
          streamTextRef.current = '';
          streamCitationsRef.current = [];
        }
      }
    },
    [isAuthenticated, streaming, input, mode, onAppendMessage, pathId, node.id, useKnowledgeBase],
  );

  const handleSendFollowUp = useCallback(
    (text: string) => {
      void handleSend(text);
    },
    [handleSend],
  );

  const handleOpenInDiagram = useCallback(
    (kind: 'mermaid' | 'charts', code: string, title?: string) => {
      openDiagramFromLearnTutor(navigate, {
        kind,
        code,
        title,
        nodeTitle: node.title,
      });
    },
    [navigate, node.title],
  );

  const handleConfirmClear = async () => {
    if (!isAuthenticated || clearing) return;
    abortRef.current?.abort();
    setClearing(true);
    setErrorMsg(null);
    try {
      await clearNodeTutorHistory(pathId, node.id);
      onClearMessages();
      setConfirmClearOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : '清空对话失败';
      setErrorMsg(msg);
    } finally {
      setClearing(false);
    }
  };

  // 查找最后一条助手消息及对应的最近用户问题（用于重新生成与追问胶囊）
  const { lastAssistantIdx, lastUserQuestion, followupChips } = useMemo(() => {
    let assistantIdx = -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.role === 'assistant') {
        assistantIdx = i;
        break;
      }
    }
    let userPrompt = '';
    if (assistantIdx > 0) {
      for (let i = assistantIdx - 1; i >= 0; i -= 1) {
        if (messages[i]?.role === 'user') {
          userPrompt = messages[i].content;
          break;
        }
      }
    }
    let chips: string[] = [];
    if (assistantIdx !== -1 && assistantIdx === messages.length - 1) {
      const parsed = splitTutorMarkdownBlocks(messages[assistantIdx].content, false);
      chips = parsed.followups.length > 0 ? parsed.followups : DEFAULT_FOLLOWUP_CHIPS;
    }
    return {
      lastAssistantIdx: assistantIdx,
      lastUserQuestion: userPrompt,
      followupChips: chips,
    };
  }, [messages]);

  if (!isAuthenticated) {
    return (
      <div className="learn-panel-scroll flex min-h-0 flex-1 flex-col bg-[#f8fafc] px-5 py-6">
        <div className="mx-auto my-auto w-full max-w-md rounded-2xl border border-slate-200/85 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#0071e3]/15 bg-[#0071e3]/8 text-[#0071e3]">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
                AI 1对1 工程导师登录解锁
              </h3>
              <p className="mt-0.5 truncate text-[12px] text-slate-500">
                当前节点：{node.title}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-[12px] leading-relaxed text-emerald-950">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" />
              <p>
                <strong className="font-semibold">
                  课程讲义、像素动画、随堂测验与笔记打卡均可免登录直接在当前浏览器学习保存
                </strong>
                。
              </p>
            </div>
          </div>

          <div className="mt-3.5 rounded-xl border border-slate-200/80 bg-[#f8fafc] px-3.5 py-3 text-[12.5px] leading-relaxed text-slate-600">
            <p>
              <strong className="font-semibold text-slate-900">AI 1对1 工程导师</strong>{' '}
              依托后端实时大模型算力，登录后即可免费开启「概念深度讲解 / 实战代码 Review / 架构面试追问」并同步历史记录，且
              <strong className="font-semibold text-slate-900">
                登录瞬间会自动将你当前浏览器里的闯关进度合并保存到云端账号
              </strong>
              。
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              openLogin(
                '登录后即可免费使用 AI 1对1 工程导师，并自动同步当前浏览器的学习进度到云端',
              )
            }
            className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0077ed]"
          >
            <Sparkles className="h-4 w-4" />
            <span>登录解锁 AI 导师并云同步进度</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#f8fafc]">
      {/* 顶部模式栏 + RAG 开关 + 清空对话 */}
      <div className="shrink-0 space-y-2 border-b border-slate-200/80 bg-white px-4 py-3">
        <div className="flex flex-wrap gap-1.5">
          {TUTOR_MODES.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-medium transition ${
                  active
                    ? 'bg-[#0071e3] text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/75 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={useKnowledgeBase}
            onClick={() => setUseKnowledgeBase((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-2 text-[11.5px] text-slate-600"
          >
            <span
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                useKnowledgeBase ? 'bg-[#0071e3]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                  useKnowledgeBase ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
            <Database className="h-3.5 w-3.5 text-slate-400" />
            <span>结合企业知识库 RAG</span>
          </button>

          {messages.length > 0 && !confirmClearOpen && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={streaming}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-45"
            >
              <Trash2 className="h-3 w-3" />
              <span>清空对话</span>
            </button>
          )}
        </div>

        {/* 组件内联二次确认条（禁止 window.confirm） */}
        {confirmClearOpen && (
          <div
            role="region"
            aria-label="确认清空对话"
            className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-[11.5px]"
          >
            <span className="font-medium text-rose-800">确认清空当前节点的全部对话记录？</span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                disabled={clearing}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmClear()}
                disabled={clearing}
                className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {clearing ? '清空中…' : '确认清空'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 智能贴底消息列表区：贴底自动跟随，用户上滑立即让权并露出回底按钮 */}
      <StickToBottom
        className="relative min-h-0 flex-1 overflow-hidden"
        resize="smooth"
        initial="instant"
      >
        <StickToBottom.Content scrollClassName="learn-panel-scroll" className="px-4 py-3.5">
          {messages.length === 0 && !streaming ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-800">
                  <Bot className="h-4 w-4 text-[#0071e3]" />
                  <span>AI 工程导师已就绪</span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                  当前聚焦节点「{node.title}」。支持 Markdown 表格、Shiki 代码高亮、数学公式、Mermaid 流程图、ECharts 数据图与交互学习卡片。
                </p>
              </div>

              <div className="space-y-1.5">
                {TUTOR_MODES.map((item) => {
                  const promptText = item.quickQuestion(node.title);
                  return (
                    <button
                      key={`quick-${item.id}`}
                      type="button"
                      onClick={() => {
                        setMode(item.id);
                        void handleSend(promptText, item.id);
                      }}
                      className="flex w-full cursor-pointer items-start gap-2 rounded-xl border border-slate-200/85 bg-white px-3 py-2.5 text-left text-[12px] text-slate-700 transition hover:border-[#0071e3]/45 hover:bg-[#f4f9ff] hover:text-[#0071e3]"
                    >
                      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
                      <div className="min-w-0 flex-1">
                        <span className="mr-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.label}
                        </span>
                        <span className="leading-relaxed">{promptText}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg, idx) => (
                <TutorMessageBubble
                  key={msg.id}
                  msg={msg}
                  nodeTitle={node.title}
                  isLastAssistant={idx === lastAssistantIdx}
                  streaming={streaming}
                  existingNotes={existingNotes}
                  onSendFollowUp={handleSendFollowUp}
                  onOpenInDiagram={handleOpenInDiagram}
                  onRegenerate={
                    lastUserQuestion
                      ? () => void handleSend(lastUserQuestion)
                      : undefined
                  }
                  onSaveProgress={onSaveProgress}
                  onOpenNotesTab={onOpenNotesTab}
                />
              ))}

              {/* 流式中的助手消息 */}
              {streaming && (
                <div className="flex justify-start">
                  <div className="min-w-0 w-full max-w-[96%] rounded-2xl rounded-bl-md border border-[#0071e3]/30 bg-white px-3.5 py-2.5 shadow-2xs">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-[#0071e3]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0071e3]" />
                      <span>AI 导师正在输出…</span>
                    </div>
                    {streamingContent ? (
                      <TutorMessageRenderer
                        content={streamingContent}
                        isStreaming
                        nodeTitle={node.title}
                        onSendFollowUp={handleSendFollowUp}
                        onOpenInDiagram={handleOpenInDiagram}
                      />
                    ) : (
                      <span className="text-[12px] text-slate-400">
                        {useKnowledgeBase ? '正在检索企业知识库并组织回答…' : '正在思考工程细节…'}
                      </span>
                    )}
                    <CitationCollapsible citations={streamingCitations} />
                  </div>
                </div>
              )}

              {/* 推荐追问胶囊（位于最后一条已完成助手消息下方） */}
              {!streaming && followupChips.length > 0 && (
                <div className="pt-1">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                    <Sparkles className="h-3 w-3 text-[#0071e3]" />
                    <span>继续深入探索</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {followupChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void handleSend(chip)}
                        className="cursor-pointer rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-left text-[11.5px] font-medium text-slate-700 shadow-2xs transition hover:border-[#0071e3]/45 hover:bg-[#f4f9ff] hover:text-[#0071e3]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </StickToBottom.Content>
        <ScrollToBottomButton />
      </StickToBottom>

      {/* 底部输入框 */}
      <div className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-3">
        {errorMsg && (
          <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11.5px] text-rose-600">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1">{errorMsg}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-[#f8fafc] px-3 py-2 focus-within:border-[#0071e3]/55 focus-within:bg-white"
        >
          <label htmlFor="learn-tutor-input" className="sr-only">
            向 AI 导师提问
          </label>
          <textarea
            id="learn-tutor-input"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onCompositionEnd={(e) => {
              lastCompositionEndAtRef.current = e.timeStamp;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                const isImeActive =
                  e.nativeEvent.isComposing ||
                  e.keyCode === 229 ||
                  (lastCompositionEndAtRef.current !== null &&
                    Math.abs(e.timeStamp - lastCompositionEndAtRef.current) < 50);
                if (isImeActive) {
                  return;
                }
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={activeModeMeta.placeholder}
            disabled={streaming}
            className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent text-[12.5px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
          />

          {streaming ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="停止生成"
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 text-[11.5px] font-medium text-white transition hover:bg-slate-700"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>停止生成</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="发送问题"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#0071e3] text-white transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </form>
        <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-slate-400">
          <span>Enter 发送 · Shift+Enter 换行</span>
          <span>模式：{activeModeMeta.label}</span>
        </div>
      </div>
    </div>
  );
}
