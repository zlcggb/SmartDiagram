import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChatStore } from '@/features/diagram/model/chatStore';
import { usePlatformAuth } from '@/shared/store/authStore';
import {
  askQuestionStream,
  fetchCommunityPostByAnalysis,
  fileDownloadUrl,
  publishCommunityPost,
  withdrawCommunityPost,
} from '../lib/api';
import {
  exportMindmapElixirPng,
  exportMindmapElixirSvg,
  exportMindmapMarkdown,
  exportSubtitle,
  SUBTITLE_FORMATS,
} from '../lib/exportFormats';
import { renderChatMarkdown, renderMarkdown } from '../lib/markdown';
import { normalizeMindmapMarkdown } from '../lib/mindElixirHelpers';
import type {
  ChatAction,
  ChatMessageItem,
  CommunityPost,
  SummaryState,
  TranscriptSegment,
  TranslationState,
} from '../lib/types';
import { QuizPanel } from './QuizPanel';
import { useVideoDialog } from './VideoDialog';
import { VideoMindmapCanvas, type VideoMindmapCanvasHandle } from './VideoMindmapCanvas';

const PENDING_PUBLISH_STORAGE_KEY = 'vidgrab_pending_publish_after_login';
const PENDING_PUBLISH_TTL_MS = 10 * 60 * 1000;

let summaryMermaidSeq = 0;

function renderMermaidFallback(slot: HTMLElement, src: string): void {
  const pre = document.createElement('pre');
  pre.className =
    'w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-left font-mono text-xs leading-relaxed text-slate-700 whitespace-pre-wrap';
  pre.textContent = src;
  slot.textContent = '';
  slot.appendChild(pre);
}

function writePendingPublishTask(taskId: string): void {
  if (typeof window === 'undefined' || !taskId) return;
  try {
    window.sessionStorage.setItem(
      PENDING_PUBLISH_STORAGE_KEY,
      JSON.stringify({ taskId, ts: Date.now() }),
    );
  } catch {
    // ignore storage errors
  }
}

function consumePendingPublishTask(taskId: string): boolean {
  if (typeof window === 'undefined' || !taskId) return false;
  try {
    const raw = window.sessionStorage.getItem(PENDING_PUBLISH_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { taskId?: string; ts?: number };
    if (!parsed?.ts || Date.now() - parsed.ts > PENDING_PUBLISH_TTL_MS) {
      window.sessionStorage.removeItem(PENDING_PUBLISH_STORAGE_KEY);
      return false;
    }
    if (parsed.taskId === taskId) {
      window.sessionStorage.removeItem(PENDING_PUBLISH_STORAGE_KEY);
      return true;
    }
    return false;
  } catch {
    window.sessionStorage.removeItem(PENDING_PUBLISH_STORAGE_KEY);
    return false;
  }
}

function clearPendingPublishTask(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PENDING_PUBLISH_STORAGE_KEY);
  } catch {
    // ignore
  }
}

interface SummaryPanelProps {
  summary: SummaryState;
  translation: TranslationState;
  summaryTaskId: string;
  videoTitle?: string;
  webpageUrl?: string;
  videoDuration?: number;
  embedded?: boolean;
  readOnly?: boolean;
  shareToken?: string;
  onGenerate: (opts: {
    targetLang: string;
    prompt: string;
    reportStyle?: string;
    regenerateMode?: 'report_only' | 'full_reparse';
  }) => void;
  onTranslate: (targetLang: string) => void;
  onCancel: () => void;
  onSeek: (seconds: number) => void;
}

const LANGS = [
  { id: 'zh', label: '中文' },
  { id: 'en', label: 'English' },
  { id: 'ja', label: '日本語' },
  { id: 'ko', label: '한국어' },
];

const REPORT_STYLES = [
  { id: 'deep_report', label: '🏛️ 深度研报', desc: '麦肯锡级结构化深度研报' },
  { id: 'executive_brief', label: '⚡ 极简速读', desc: '30 秒高管决策脱水简报' },
  { id: 'tutorial_sop', label: '🛠️ 教程 SOP', desc: '分步实操指南与避坑清单' },
  { id: 'critical_review', label: '🧠 批判思辨', desc: '第一性原理审视与反方视角' },
];

const STAGE_TEXT: Record<string, string> = {
  queued: '排队中…',
  transcribing: '正在获取字幕 / 转写音频…',
  local_asr: '正在识别语音…',
  analyzing_frames: '正在分析视频画面…',
  summarizing: 'AI 正在总结…',
  done: '完成',
};

const STAGE_FLOOR: Record<string, number> = {
  queued: 3,
  transcribing: 8,
  local_asr: 60,
  analyzing_frames: 22,
  summarizing: 55,
};

const MINDMAP_FORMATS = [
  { id: 'md', label: 'Markdown' },
  { id: 'svg', label: 'SVG' },
  { id: 'png', label: 'PNG' },
];

const SUGGESTED = [
  '这个视频的核心观点是什么？',
  '有哪些值得记住的要点？',
  '请用三句话概括内容',
];

const INTENT_LABELS: Record<string, string> = {
  video_qa: '内容问答',
  make_quiz: '生成测验',
  translate: '语言翻译',
  download: '视频下载',
  seek_player: '播放跳转',
  chitchat: '日常对话',
};

function fmtTime(seconds?: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  if (h) return `${h}:${String(m).padStart(2, '0')}:${sec}`;
  return `${m}:${sec}`;
}

function formatNowTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function timeLink(webpageUrl: string, seconds?: number): string | null {
  const url = webpageUrl || '';
  const t = Math.floor(seconds || 0);
  if (!url) return null;
  if (/youtube\.com|youtu\.be/.test(url)) {
    return `${url}${url.includes('?') ? '&' : '?'}t=${t}s`;
  }
  if (/bilibili\.com/.test(url)) {
    return `${url}${url.includes('?') ? '&' : '?'}t=${t}`;
  }
  return null;
}

export const SummaryPanel: React.FC<SummaryPanelProps> = ({
  summary,
  translation,
  summaryTaskId,
  videoTitle = 'video',
  webpageUrl = '',
  videoDuration = 0,
  embedded = false,
  readOnly = false,
  shareToken = '',
  onGenerate,
  onTranslate,
  onCancel,
  onSeek,
}) => {
  const navigate = useNavigate();
  const session = usePlatformAuth((state) => state.session);
  const loginOpen = usePlatformAuth((state) => state.loginOpen);
  const openLogin = usePlatformAuth((state) => state.openLogin);
  const pendingPublishAfterLoginRef = useRef(false);
  const [targetLang, setTargetLang] = useState('zh');
  const [transLang, setTransLang] = useState('zh');
  const [reportStyle, setReportStyle] = useState('deep_report');
  const [showRegenDrawer, setShowRegenDrawer] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'chapters' | 'mindmap' | 'transcript' | 'quiz' | 'chat'>('summary');
  const [customPrompt, setCustomPrompt] = useState('');
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const [communityPost, setCommunityPost] = useState<CommunityPost | null>(null);
  const [communityBusy, setCommunityBusy] = useState(false);
  const [justPublishedToast, setJustPublishedToast] = useState(false);
  const { confirm: confirmDialog, notify, dialogElement } = useVideoDialog();

  const handleCopyShareLink = () => {
    if (!summaryTaskId || !shareToken || typeof window === 'undefined') return;
    const isShortCode = shareToken.length === 10 && !shareToken.includes('.');
    const url = isShortCode
      ? `${window.location.origin}/video?s=${encodeURIComponent(shareToken)}`
      : `${window.location.origin}/video?analysis=${encodeURIComponent(summaryTaskId)}&share=${encodeURIComponent(shareToken)}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    setCopiedShareLink(true);
    setTimeout(() => setCopiedShareLink(false), 2600);
  };

  const [subtitleExportFormat, setSubtitleExportFormat] = useState('srt');
  const [mindmapExportFormat, setMindmapExportFormat] = useState('md');
  const [exportBilingual, setExportBilingual] = useState(true);

  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [questionInput, setQuestionInput] = useState('');
  const [asking, setAsking] = useState(false);

  const [liveElapsedMs, setLiveElapsedMs] = useState(0);
  const startTimeRef = useRef<number | null>(null);

  const mindmapBoxRef = useRef<HTMLDivElement | null>(null);
  const mindmapCanvasRef = useRef<VideoMindmapCanvasHandle | null>(null);
  const partialScrollBoxRef = useRef<HTMLDivElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const summaryBodyRef = useRef<HTMLDivElement | null>(null);

  const result = summary.result;
  const isRunning = ['queued', 'transcribing', 'local_asr', 'analyzing_frames', 'summarizing'].includes(
    summary.status,
  );
  const isDone = summary.status === 'done' && !!result;
  const isStreamingResult = isRunning && summary.stage === 'summarizing' && !!result;
  const showResultTabs = (isDone || isStreamingResult) && !!result;
  const isCancelled = summary.status === 'cancelled';

  const stageText = STAGE_TEXT[summary.stage] || '处理中…';
  const progressHint = useMemo(() => {
    if (summary.stageMessage) return summary.stageMessage;
    if (summary.stage === 'local_asr') return '正在识别语音，本步骤较慢，请保持页面打开。';
    if (summary.stage === 'transcribing') return '优先使用平台字幕或云端转写，通常比本机识别快得多。';
    return '长视频可能需要几分钟，请耐心等待。';
  }, [summary.stage, summary.stageMessage]);

  const summaryProgressWidth = useMemo(() => {
    if (summary.status === 'done') return 100;
    if (!isRunning) return 0;
    const stage = summary.stage || summary.status;
    const floor = STAGE_FLOOR[stage] ?? 2;
    const v = Math.max(Number(summary.percent) || 0, floor);
    return Math.min(Math.max(v, 2), 99);
  }, [isRunning, summary.percent, summary.stage, summary.status]);

  const transRunning = translation?.status === 'translating';
  const transDone = translation?.status === 'done' && !!translation?.result;
  const transProgressWidth = useMemo(() => {
    if (translation?.status === 'done') return 100;
    if (translation?.status !== 'translating') return 0;
    return Math.min(Math.max(Number(translation.percent) || 0, 2), 99);
  }, [translation?.percent, translation?.status]);

  const sourceText = useMemo(() => {
    const s = result?.transcript_source;
    if (s === 'subtitle') return '来源：平台字幕';
    if (s === 'cloud_asr') return '来源：云端语音转写';
    if (s === 'asr') return '来源：本地语音转写';
    if (s === 'vision') return '来源：画面分析（无旁白）';
    if (s === 'multimodal') return '来源：音画融合';
    return '';
  }, [result?.transcript_source]);

  const timingBadge = useMemo(() => {
    const t = summary.timing;
    if (!t) return '';
    if (t.cached_hit) {
      return '指纹秒开 · 0.1s';
    }
    if (t.reused_transcript && t.llm_ms) {
      return `复用字幕 · 研报 ${(t.llm_ms / 1000).toFixed(1)}s`;
    }
    if (!t.total_ms) return '';
    const total = (t.total_ms / 1000).toFixed(1);
    let text = `总耗时 ${total}s`;
    if (t.asr_ms && t.llm_ms) {
      const asr = (t.asr_ms / 1000).toFixed(1);
      const llm = (t.llm_ms / 1000).toFixed(1);
      text += ` (识别 ${asr}s · 研报 ${llm}s)`;
    }
    const dur = videoDuration || 0;
    if (dur > 0 && t.total_ms > 0) {
      const speedup = Math.round(dur / (t.total_ms / 1000));
      if (speedup >= 2) {
        text += ` · ${speedup}x 极速`;
      }
    }
    return text;
  }, [summary.timing, videoDuration]);

  useEffect(() => {
    if (result?.report_style && REPORT_STYLES.some((s) => s.id === result.report_style)) {
      setReportStyle(result.report_style);
    }
  }, [result?.report_style]);

  useEffect(() => {
    if (isRunning) {
      if (!startTimeRef.current) startTimeRef.current = Date.now();
      const timer = setInterval(() => {
        if (startTimeRef.current) {
          setLiveElapsedMs(Date.now() - startTimeRef.current);
        }
      }, 200);
      return () => clearInterval(timer);
    } else {
      startTimeRef.current = null;
      setLiveElapsedMs(0);
    }
  }, [isRunning]);

  const partialTranscript = summary.partial_transcript || [];
  useEffect(() => {
    if (partialScrollBoxRef.current) {
      partialScrollBoxRef.current.scrollTop = partialScrollBoxRef.current.scrollHeight;
    }
  }, [partialTranscript.length]);

  useEffect(() => {
    pendingPublishAfterLoginRef.current = false;
    setQuestionInput('');
    setAsking(false);
    setChatMessages(Array.isArray(result?.chat_history) ? [...result.chat_history] : []);
  }, [summaryTaskId]);

  useEffect(() => {
    if (!summaryTaskId || !isDone || readOnly || !session?.access_token) {
      setCommunityPost(null);
      return;
    }
    let cancelled = false;
    fetchCommunityPostByAnalysis(summaryTaskId)
      .then((res) => {
        if (!cancelled) {
          setCommunityPost(res?.post || null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCommunityPost(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [summaryTaskId, isDone, readOnly, session?.access_token]);

  const executePublishCommunity = async (taskId: string) => {
    if (!taskId || communityBusy) return;
    setCommunityBusy(true);
    try {
      const post = await publishCommunityPost(taskId, true);
      setCommunityPost({ ...post, status: post.status || 'published' });
      setJustPublishedToast(true);
      notify('已一键发布到学习社区', 'success');
      setTimeout(() => setJustPublishedToast(false), 3000);
    } catch (e: unknown) {
      const msg = e instanceof Error && e.message ? e.message : '发布到社区失败';
      notify(msg, 'error');
    } finally {
      setCommunityBusy(false);
    }
  };

  useEffect(() => {
    if (!loginOpen && !session?.access_token && pendingPublishAfterLoginRef.current) {
      pendingPublishAfterLoginRef.current = false;
      clearPendingPublishTask();
    }
  }, [loginOpen, session?.access_token]);

  useEffect(() => {
    if (!session?.access_token || !summaryTaskId || readOnly || !isDone) {
      return;
    }
    const shouldPublish =
      pendingPublishAfterLoginRef.current || consumePendingPublishTask(summaryTaskId);
    if (!shouldPublish) {
      return;
    }
    pendingPublishAfterLoginRef.current = false;
    clearPendingPublishTask();
    void executePublishCommunity(summaryTaskId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token, summaryTaskId, readOnly, isDone]);

  const handleOneClickPublishCommunity = async () => {
    if (!summaryTaskId || communityBusy) return;
    if (!session?.access_token) {
      pendingPublishAfterLoginRef.current = true;
      writePendingPublishTask(summaryTaskId);
      notify('请先登录平台账号，当前 AI 研报已保留，登录后将自动发布到学习社区', 'info');
      openLogin();
      return;
    }
    await executePublishCommunity(summaryTaskId);
  };

  const handleWithdrawCommunity = async () => {
    if (!communityPost?.id || communityBusy) return;
    const ok = await confirmDialog({
      title: '下架社区内容',
      message: `确认从学习社区下架「${result?.title || videoTitle || '该视频研报'}」吗？下架后其他成员将不再可见，您仍可随时重新发布。`,
      confirmText: '确认下架',
      danger: true,
    });
    if (!ok) return;
    setCommunityBusy(true);
    try {
      await withdrawCommunityPost(communityPost.id);
      setCommunityPost((prev) => (prev ? { ...prev, status: 'withdrawn' } : null));
      notify('已从学习社区下架', 'info');
    } catch (e: any) {
      notify(e?.message || '下架失败', 'error');
    } finally {
      setCommunityBusy(false);
    }
  };

  useEffect(() => {
    if (Array.isArray(result?.chat_history) && chatMessages.length === 0 && result.chat_history.length > 0) {
      setChatMessages([...result.chat_history]);
    }
  }, [result?.chat_history, chatMessages.length]);

  const scrollChatBottom = () => {
    setTimeout(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    }, 20);
  };

  const parsedKeyPoints = useMemo(() => {
    const points = result?.key_points || [];
    return points.map((p) => {
      if (typeof p !== 'string') return { tag: '', content: String(p) };
      const m = p.match(/^[【\[]([^】\]]+)[】\]]\s*(.*)$/);
      if (m) return { tag: m[1], content: m[2] };
      return { tag: '', content: p };
    });
  }, [result?.key_points]);

  const summaryMarkdown = useMemo(() => {
    if (!result) return '';
    let out = `# ${result.title || 'AI 深度总结研报'}\n\n`;
    if (result.tldr) out += `> **核心破局点 (TL;DR)**：${result.tldr}\n\n`;
    out += `${result.summary || ''}\n\n`;
    if (result.actionable_takeaways?.length) {
      out += `## 实战落地指南\n`;
      for (const a of result.actionable_takeaways) out += `- ${a}\n`;
      out += `\n`;
    }
    if (result.key_points?.length) {
      out += `## 知识要点\n`;
      for (const p of result.key_points) out += `- ${p}\n`;
      out += `\n`;
    }
    if (result.chapters?.length) {
      out += `## 章节导航\n`;
      for (const c of result.chapters) out += `- [${c.time}] ${c.title}：${c.summary || ''}\n`;
    }
    return out;
  }, [result]);

  const transcriptLines: TranscriptSegment[] = useMemo(() => {
    if (transDone && translation.result) return translation.result;
    if (result?.transcript?.length) return result.transcript;
    if (partialTranscript.length) return partialTranscript;
    return [];
  }, [partialTranscript, result?.transcript, transDone, translation.result]);

  const transcriptText = useMemo(() => {
    return (transcriptLines || [])
      .map((l) =>
        l.translation
          ? `[${l.time || fmtTime(l.start)}] ${l.text}\n    ${l.translation}`
          : `[${l.time || fmtTime(l.start)}] ${l.text}`,
      )
      .join('\n');
  }, [transcriptLines]);

  const renderedSummaryHtml = useMemo(() => {
    if (!result?.summary) return '';
    return renderMarkdown(result.summary);
  }, [result?.summary]);

  // 加载/流式输出结束后懒加载 Mermaid 并安全渲染研报中的架构图，语法异常时降级为纯文本 <pre>
  useEffect(() => {
    if (isRunning || isStreamingResult || !showResultTabs || activeTab !== 'summary' || !renderedSummaryHtml) {
      return;
    }
    const root = summaryBodyRef.current;
    if (!root) return;

    const slots = Array.from(
      root.querySelectorAll<HTMLElement>('.mermaid-render-slot[data-mermaid-source]'),
    );
    if (slots.length === 0) return;

    let cancelled = false;
    import('mermaid')
      .then(async (mMod) => {
        if (cancelled) return;
        const mermaid = mMod.default;
        mermaid.initialize({
          startOnLoad: false,
          theme: 'neutral',
          securityLevel: 'strict',
          fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
        });

        for (let i = 0; i < slots.length; i++) {
          if (cancelled) return;
          const slot = slots[i];
          if (!slot.isConnected) continue;

          const rawEncoded = slot.getAttribute('data-mermaid-source') || '';
          if (!rawEncoded || slot.dataset.renderedSource === rawEncoded) continue;

          let src = '';
          try {
            src = decodeURIComponent(rawEncoded);
          } catch {
            src = rawEncoded;
          }

          if (!src.trim()) {
            renderMermaidFallback(slot, src);
            slot.dataset.renderedSource = rawEncoded;
            continue;
          }

          const id = `vidgrab-summary-mmd-${Date.now()}-${++summaryMermaidSeq}-${i}`;
          try {
            const { svg } = await mermaid.render(id, src);
            if (cancelled || !slot.isConnected) return;
            slot.innerHTML = svg;
            slot.dataset.renderedSource = rawEncoded;
          } catch {
            document.getElementById(`d${id}`)?.remove();
            if (cancelled || !slot.isConnected) return;
            renderMermaidFallback(slot, src);
            slot.dataset.renderedSource = rawEncoded;
          }
        }
      })
      .catch(() => {
        if (cancelled) return;
        for (const slot of slots) {
          if (!slot.isConnected) continue;
          const rawEncoded = slot.getAttribute('data-mermaid-source') || '';
          if (!rawEncoded || slot.dataset.renderedSource === rawEncoded) continue;
          let src = rawEncoded;
          try {
            src = decodeURIComponent(rawEncoded);
          } catch {
            // keep rawEncoded as plain text fallback
          }
          renderMermaidFallback(slot, src);
          slot.dataset.renderedSource = rawEncoded;
        }
      });

    return () => {
      cancelled = true;
    };
  }, [renderedSummaryHtml, activeTab, isRunning, isStreamingResult, showResultTabs]);

  const handleRichTextClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    const pill = target?.closest?.('.timestamp-pill') as HTMLElement | null;
    if (!pill) return;
    const sec = Number(pill.getAttribute('data-seek-seconds'));
    if (!Number.isNaN(sec)) {
      e.preventDefault();
      onSeek(Math.max(0, sec));
    }
  };

  const copyText = (text?: string) => {
    if (text && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
  };

  const handleExportMindmap = (type: string) => {
    const title = videoTitle || 'mindmap';
    const md = result?.mindmap;
    const me = mindmapCanvasRef.current?.getInstance();
    if (type === 'md') exportMindmapMarkdown(md, title);
    else if (type === 'svg') exportMindmapElixirSvg(me, title);
    else if (type === 'png') void exportMindmapElixirPng(me, title);
  };

  const handleOpenInDiagramStudio = () => {
    const md = normalizeMindmapMarkdown(result?.mindmap || '');
    if (!md) return;

    const cleanVideoTitle = (videoTitle && videoTitle !== 'video' ? videoTitle : '').trim();
    const reportTitle = (result?.title || '').trim();
    const displayTitle = reportTitle || cleanVideoTitle || '视频深度总结思维导图';
    const tldr = (result?.tldr || '').trim();
    const keyPoints = Array.isArray(result?.key_points)
      ? result.key_points.slice(0, 4).map((p) => String(p).trim()).filter(Boolean)
      : [];

    const conceptParts: string[] = [];
    if (tldr) {
      conceptParts.push(tldr);
    } else if (result?.summary) {
      conceptParts.push(String(result.summary).replace(/\s+/g, ' ').slice(0, 220));
    }
    if (keyPoints.length > 0) {
      conceptParts.push(`核心要点：${keyPoints.join('；')}`);
    }
    const conceptText = conceptParts.join('\n') || `来自视频《${displayTitle}》的结构化思维导图`;

    const store = useChatStore.getState();
    store.clearMessages();
    store.clearPendingElements();
    store.clearInputImages();
    store.setSelectedNode(null);
    store.setCanvasDiagramId(null);
    store.setCanvasDiagramVersionId(null);
    store.setIsStreaming(false);
    store.setStreamStartTime(null);
    store.setStreamingCode('');
    store.setCanvasEngine('mindmap');
    store.setCanvasTask('mindmap');
    store.setCurrentEngine('mindmap');
    store.setCurrentTask('mindmap');
    store.setDesignConcept(conceptText);
    store.setCanvasCode(md);
    store.setCanvasPhase('done');
    store.requestCanvasRenderRetry();
    store.addMessage({
      id: `a_video_import_${Date.now()}`,
      role: 'assistant',
      content: `已从视频学习助手导入《${displayTitle}》的思维导图。您可以直接在右侧输入指令继续深挖、扩写节点，或点击「换类型」将其转换为流程图、架构图、信息图。`,
      taskType: 'mindmap',
      engineType: 'mindmap',
      designConcept: conceptText,
      code: md,
      sourceVideo: {
        taskId: summaryTaskId || '',
        title: cleanVideoTitle || displayTitle,
        tldr: tldr || undefined,
        webpageUrl: webpageUrl || undefined,
      },
      timestamp: Date.now(),
    });
    navigate('/diagram');
  };

  const handleAsk = async (preset?: string) => {
    const q = (preset ?? questionInput).trim();
    if (!q || asking || !summaryTaskId) return;
    if (!preset) setQuestionInput('');

    const history = chatMessages
      .filter((m) => !m.error && m.content)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: ChatMessageItem = { role: 'user', content: q, created_at: formatNowTime() };
    const assistantMsg: ChatMessageItem = {
      role: 'assistant',
      content: '',
      action: null,
      router: null,
      streaming: true,
      created_at: formatNowTime(),
    };

    setChatMessages((prev) => [...prev, userMsg, assistantMsg]);
    setAsking(true);
    scrollChatBottom();

    try {
      await askQuestionStream(summaryTaskId, q, history, {
        onRouter: (routerMeta, createdAt) => {
          setChatMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = {
                ...last,
                router: routerMeta,
                created_at: createdAt || last.created_at,
              };
            }
            return copy;
          });
          scrollChatBottom();
        },
        onDelta: (delta) => {
          setChatMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: last.content + delta };
            }
            return copy;
          });
          scrollChatBottom();
        },
        onDone: (doneItem) => {
          setChatMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = {
                ...last,
                content: last.content || doneItem?.answer || '',
                action: doneItem?.action || null,
                router: doneItem?.router || last.router,
                created_at: doneItem?.created_at || last.created_at,
                streaming: false,
              };
            }
            return copy;
          });
          scrollChatBottom();
        },
      });
    } catch (e: any) {
      setChatMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last && last.role === 'assistant') {
          copy[copy.length - 1] = {
            ...last,
            streaming: false,
            error: true,
            content: `回答失败：${e?.message || '未知错误'}`,
          };
        }
        return copy;
      });
    } finally {
      setAsking(false);
      scrollChatBottom();
    }
  };

  const handleTriggerAction = (action?: ChatAction | null) => {
    if (!action) return;
    if (action.type === 'download' && action.summary_task_id) {
      const url = fileDownloadUrl(action.summary_task_id);
      window.open(url, '_blank');
    } else if (action.type === 'switch_tab' && action.tab) {
      setActiveTab(action.tab as any);
    } else if (action.type === 'seek' && action.seconds !== undefined) {
      onSeek(action.seconds);
    }
  };

  return (
    <div
      className={
        embedded
          ? 'flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-2xs lg:rounded-3xl lg:border-slate-200/80 lg:shadow-sm'
          : 'mx-auto mt-5 max-w-3xl rounded-3xl border border-slate-200/80 bg-white text-left shadow-lg'
      }
    >
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-3 py-2 lg:border-slate-200/80 lg:px-4 lg:py-2.5">
        <div className="flex min-w-0 items-center gap-1.5 lg:gap-2">
          <svg
            className="h-4 w-4 shrink-0 text-[#0071e3] lg:h-4.5 lg:w-4.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3l1.9 5.8H20l-4.9 3.6 1.9 5.8L12 14.6 7 18.2l1.9-5.8L4 8.8h6.1z" />
          </svg>
          <h3 className="shrink-0 text-[14px] font-semibold text-slate-900 lg:text-[15px]">AI 视频总结</h3>
          {sourceText && (
            <span className="hidden truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 lg:inline-block">
              {sourceText}
            </span>
          )}
          {isDone && timingBadge && (
            <span
              className="hidden lg:inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-700"
              title="端到端处理耗时"
            >
              ⚡ {timingBadge}
            </span>
          )}
        </div>

        {!readOnly && (
          <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
            {isDone && summaryTaskId && shareToken && (
              <button
                type="button"
                onClick={handleCopyShareLink}
                className={`inline-flex h-6.5 items-center gap-1 rounded-full border px-2 text-[11.5px] font-medium transition lg:h-7 lg:px-2.5 lg:text-[12px] ${
                  copiedShareLink
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#0071e3]/40 hover:text-[#0071e3]'
                }`}
                title="复制免登录只读分享链接"
              >
                <span>{copiedShareLink ? '✓' : '🔗'}</span>
                <span>{copiedShareLink ? '已复制' : '分享'}</span>
              </button>
            )}

            {isDone && summaryTaskId && (
              <>
                {communityPost &&
                (communityPost.status === 'published' ||
                  communityPost.status === 'outdated') ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/video/community/${encodeURIComponent(communityPost.id)}`,
                        )
                      }
                      className={`inline-flex h-6.5 items-center gap-1 rounded-full border px-2 text-[11.5px] font-semibold transition lg:h-7 lg:px-2.5 lg:text-[12px] ${
                        justPublishedToast
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700'
                          : 'border-emerald-500/30 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                      title="已在学习社区展示，点击打开社区详情页"
                    >
                      <span>{justPublishedToast ? '✓' : '🌐'}</span>
                      <span>{justPublishedToast ? '已发布' : '社区页'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={communityBusy}
                      onClick={() => void handleWithdrawCommunity()}
                      className="inline-flex h-6.5 items-center rounded-full border border-rose-200 bg-rose-50/70 px-2 text-[11px] font-medium text-rose-600 transition hover:bg-rose-100 disabled:opacity-50 lg:h-7 lg:px-2.5"
                      title="从学习社区下架"
                    >
                      下架
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={communityBusy}
                    onClick={() => void handleOneClickPublishCommunity()}
                    className="inline-flex h-6.5 items-center gap-1 rounded-full border border-[#0071e3]/30 bg-[#0071e3]/10 px-2.5 text-[11.5px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3] hover:text-white disabled:opacity-50 lg:h-7 lg:px-3 lg:text-[12px]"
                    title="一键将视频、AI 研报、思维导图与测验分享至学习社区"
                  >
                    <span>🚀</span>
                    <span>{communityBusy ? '发布中…' : '发布到社区'}</span>
                  </button>
                )}
              </>
            )}
            <div className="relative hidden sm:block">
              <select
                value={reportStyle}
                disabled={isRunning}
                onChange={(e) => {
                  const nextStyle = e.target.value;
                  setReportStyle(nextStyle);
                  if (isDone) {
                    setShowRegenDrawer(true);
                  }
                }}
                className="field-pill appearance-none !h-6.5 !px-2.5 pr-6 !text-[11.5px] lg:!h-7 lg:!px-3 lg:pr-7 lg:!text-[12px]"
                title="选择研报生成风格"
              >
                {REPORT_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 lg:right-2.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="relative">
              <select
                value={targetLang}
                disabled={isRunning}
                onChange={(e) => setTargetLang(e.target.value)}
                className="field-pill appearance-none !h-6.5 !px-2.5 pr-6 !text-[11.5px] lg:!h-7 lg:!px-3 lg:pr-7 lg:!text-[12px]"
              >
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 lg:right-2.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            {isRunning ? (
              <button
                type="button"
                className="btn-pill-danger !h-6.5 !px-2.5 !text-[11.5px] lg:!h-7 lg:!px-3 lg:!text-[12px]"
                onClick={onCancel}
              >
                取消
              </button>
            ) : isDone ? (
              <button
                type="button"
                className={`btn-pill-outline-sm !h-6.5 !px-2.5 !text-[11.5px] lg:!h-7 lg:!px-3 lg:!text-[12px] ${
                  showRegenDrawer ? '!border-[#0071e3] !bg-[#0071e3]/5 !text-[#0071e3]' : ''
                }`}
                onClick={() => setShowRegenDrawer((v) => !v)}
              >
                重新生成
              </button>
            ) : (
              <button
                type="button"
                className="btn-pill-outline-sm !h-6.5 !px-2.5 !text-[11.5px] lg:!h-7 lg:!px-3 lg:!text-[12px]"
                onClick={() =>
                  onGenerate({
                    targetLang,
                    prompt: customPrompt.trim(),
                    reportStyle,
                  })
                }
              >
                {summary.status === 'error' || isCancelled ? '重新生成' : '开始总结'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Focused Regeneration Drawer (When already summarized) */}
      {!readOnly && !isRunning && isDone && showRegenDrawer && (
        <div className="border-b border-slate-200/80 bg-slate-50/90 px-3.5 py-2.5 lg:px-5 lg:py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11.5px] font-medium text-slate-500">研报风格：</span>
              {REPORT_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setReportStyle(s.id)}
                  className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium transition ${
                    reportStyle === s.id
                      ? 'bg-[#0071e3] text-white shadow-xs'
                      : 'border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                  title={s.desc}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowRegenDrawer(false)}
              className="text-[11px] text-slate-400 hover:text-slate-600"
            >
              收起 ✕
            </button>
          </div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              type="text"
              placeholder="可选：输入定制侧重点（如：重点拆解商业变现模式 / 提炼代码架构细节）"
              className="field-pill min-w-0 flex-1 !h-7.5 !px-3 !text-[12px] bg-white"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setShowRegenDrawer(false);
                  onGenerate({
                    targetLang,
                    prompt: customPrompt.trim(),
                    reportStyle,
                    regenerateMode: 'report_only',
                  });
                }
              }}
            />
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowRegenDrawer(false);
                  onGenerate({
                    targetLang,
                    prompt: customPrompt.trim(),
                    reportStyle,
                    regenerateMode: 'report_only',
                  });
                }}
                className="btn-apple-primary !h-7.5 !px-3 !text-[11.5px]"
                title="直接复用已提取的字幕，仅重新生成结构化研报与导图（约 12 秒）"
              >
                ✨ 仅重写研报 (复用字幕)
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRegenDrawer(false);
                  onGenerate({
                    targetLang,
                    prompt: customPrompt.trim(),
                    reportStyle,
                    regenerateMode: 'full_reparse',
                  });
                }}
                className="btn-pill-outline-sm !h-7.5 !px-2.5 !text-[11.5px] text-slate-500"
                title="强制重新拉取音频并重新跑语音转写与总结"
              >
                🔄 重提字幕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional Prompt Bar */}
      {!readOnly && !isRunning && !isDone && (
        <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-2.5">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="shrink-0 text-slate-500">💡 领域主题 / 提示词：</span>
            <input
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              type="text"
              placeholder="可选（留空时全自动根据视频标题提取先验主题）"
              className="field-pill min-w-0 flex-1 !h-8 !px-3 !text-[12px]"
              onKeyDown={(e) => {
                if (e.key === 'Enter')
                  onGenerate({
                    targetLang,
                    prompt: customPrompt.trim(),
                    reportStyle,
                  });
              }}
            />
          </div>
        </div>
      )}

      {/* Running State (Transcribing / Frame Analysis) */}
      {isRunning && !isStreamingResult && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-5 py-5">
          <div className="flex items-center justify-between gap-3 text-[13px] text-slate-500">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="truncate font-medium text-slate-900">{stageText}</span>
              <span className="rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0071e3]">
                ⏱️ {(liveElapsedMs / 1000).toFixed(1)}s
              </span>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-slate-900">
              {Math.round(summaryProgressWidth)}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full bg-[#0071e3] transition-all duration-300 ${
                summary.stage === 'queued' ? 'animate-pulse' : ''
              }`}
              style={{ width: `${summaryProgressWidth}%` }}
            />
          </div>
          <p className="mt-2 text-[12px] text-slate-500">{progressHint}</p>

          {partialTranscript.length > 0 && (
            <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#0071e3]/20 bg-[#0071e3]/[0.04] p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0071e3] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0071e3]" />
                  </span>
                  <span className="text-[12px] font-bold text-[#0071e3]">
                    实时转写就绪（已产出 {partialTranscript.length} 句 · 边听边读）
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">分片并发加速中</span>
              </div>
              <div
                ref={partialScrollBoxRef}
                className="panel-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1 text-[12.5px]"
              >
                {partialTranscript.map((seg, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-lg px-2 py-1 transition hover:bg-white/80"
                  >
                    <button
                      type="button"
                      className="mt-0.5 shrink-0 rounded bg-[#0071e3]/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#0071e3] hover:bg-[#0071e3]/20"
                      onClick={() => onSeek(seg.start)}
                    >
                      {seg.time || fmtTime(seg.start)}
                    </button>
                    <span className="leading-relaxed text-slate-800">{seg.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Compact Streaming Banner when Summarizing with Partial Result */}
      {isStreamingResult && (
        <div className="shrink-0 border-b border-[#0071e3]/15 bg-[#0071e3]/[0.04] px-5 py-2.5">
          <div className="flex items-center justify-between gap-3 text-[12px]">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0071e3] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0071e3]" />
              </span>
              <span className="truncate font-medium text-slate-900">{progressHint || stageText}</span>
              <span className="shrink-0 rounded-full bg-[#0071e3]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0071e3]">
                ⏱️ {(liveElapsedMs / 1000).toFixed(1)}s
              </span>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-[#0071e3]">
              {Math.round(summaryProgressWidth)}%
            </span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#0071e3]/15">
            <div
              className="h-full rounded-full bg-[#0071e3] transition-all duration-300"
              style={{ width: `${summaryProgressWidth}%` }}
            />
          </div>
        </div>
      )}

      {/* Cancelled */}
      {!isRunning && isCancelled && (
        <div className="flex flex-1 flex-col px-5 py-6">
          <p className="text-[14px] text-slate-600">{summary.error || '已取消 AI 总结'}</p>
          <p className="mt-2 text-[13px] text-slate-500">需要总结时请点击右上角「重新生成」。</p>
        </div>
      )}

      {/* Error */}
      {!isRunning && summary.status === 'error' && (
        <div className="flex flex-1 flex-col px-5 py-6">
          <p className="text-[13px] text-red-500">{summary.error || '总结失败，请重试'}</p>
          <button
            type="button"
            className="btn-pill mt-4 w-fit !px-4 !py-2 !text-[13px]"
            onClick={() => onGenerate({ targetLang, prompt: customPrompt.trim() })}
          >
            重新生成
          </button>
        </div>
      )}

      {/* Idle */}
      {!isRunning && !isDone && !isCancelled && summary.status !== 'error' && (
        <div className="flex flex-1 flex-col items-center justify-center px-5 py-12 text-center">
          <p className="text-[14px] text-slate-600">
            点击右上角「开始总结」，AI 将自动提取字幕、生成深度研报、章节导航、思维导图与测验。
          </p>
        </div>
      )}

      {/* Done or Progressive Streaming Results */}
      {showResultTabs && result && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 py-2.5 lg:px-4 lg:py-3">
          <div className="no-scrollbar mb-2 flex shrink-0 gap-1 overflow-x-auto rounded-full bg-[#767680]/[0.12] p-1 text-[12px] lg:mb-2.5 lg:bg-slate-100 lg:text-[12.5px]">
            {(
              [
                ['summary', '研报总结'],
                ['chapters', '章节导航'],
                ['mindmap', '思维导图'],
                ['transcript', '字幕/文稿'],
                ['quiz', '测验'],
                ['chat', '问答'],
              ] as const
            ).map(([id, label]) => {
              const isTabReady =
                !isStreamingResult ||
                (id === 'summary' && Boolean(result.summary || result.tldr)) ||
                (id === 'chapters' && Boolean(result.chapters && result.chapters.length > 0)) ||
                (id === 'mindmap' && Boolean(result.mindmap && result.mindmap.trim())) ||
                (id === 'transcript' && Boolean(result.transcript && result.transcript.length > 0));
              return (
                <button
                  key={id}
                  type="button"
                  className={`flex flex-1 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 transition active:scale-[0.98] lg:gap-1.5 lg:px-3 ${
                    activeTab === id
                      ? 'bg-white font-semibold text-slate-900 shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                      : 'text-slate-600'
                  }`}
                  onClick={(e) => {
                    e.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'center',
                      block: 'nearest',
                    });
                    setActiveTab(id);
                    if (id === 'mindmap') {
                      setTimeout(() => mindmapCanvasRef.current?.refreshLayout(), 40);
                    }
                  }}
                >
                  <span>{label}</span>
                  {isStreamingResult && isTabReady && (id === 'chapters' || id === 'mindmap' || id === 'transcript') && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="已提前就绪" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Tab: Summary */}
            {activeTab === 'summary' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div className="panel-scroll min-h-0 flex-1 space-y-4 pr-1">
                  {result.title && (
                    <h3 className="text-[17px] font-bold tracking-tight text-slate-900">{result.title}</h3>
                  )}

                  {result.tldr && (
                    <div className="rounded-2xl border border-[#0071e3]/25 bg-gradient-to-br from-[#0071e3]/10 via-[#0071e3]/[0.04] to-transparent p-4 shadow-sm">
                      <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold text-[#0071e3]">
                        <span>🎯 核心破局点 (TL;DR)</span>
                      </div>
                      <p className="text-[13.5px] font-medium leading-relaxed text-slate-900">{result.tldr}</p>
                    </div>
                  )}

                  {isStreamingResult && !result.summary && !result.tldr && (
                    <div className="rounded-2xl border border-[#0071e3]/20 bg-[#0071e3]/[0.03] p-4 text-[13px] text-slate-600">
                      <div className="flex items-center gap-2 font-semibold text-[#0071e3]">
                        <span className="inline-block h-2 w-2 animate-ping rounded-full bg-[#0071e3]" />
                        <span>✨ 全文转写已完成！正在双轨并发生成深度研报与思维导图…</span>
                      </div>
                      <p className="mt-1.5 text-[12.5px] text-slate-500">
                        报告正文即将流式输出；您可以随时点击上方「字幕/文稿」立即阅读完整台词，或待「思维导图 / 章节导航」亮起绿点后先行浏览。
                      </p>
                    </div>
                  )}

                  {renderedSummaryHtml ? (
                    <div
                      ref={summaryBodyRef}
                      className="prose-report text-[14px] leading-relaxed text-slate-800"
                      onClick={handleRichTextClick}
                      dangerouslySetInnerHTML={{ __html: renderedSummaryHtml }}
                    />
                  ) : (
                    result.summary && (
                      <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-slate-800">
                        {result.summary}
                      </p>
                    )
                  )}

                  {result.actionable_takeaways && result.actionable_takeaways.length > 0 && (
                    <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] p-4">
                      <h4 className="mb-2.5 flex items-center gap-2 text-[14px] font-bold text-emerald-800">
                        <span>🚀 实战落地指南与行动建议</span>
                      </h4>
                      <ul className="space-y-2">
                        {result.actionable_takeaways.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-slate-800"
                          >
                            <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-600">
                              ✓
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {parsedKeyPoints.length > 0 && (
                    <div>
                      <h4 className="mb-2.5 mt-4 text-[14px] font-bold text-slate-900">核心要素与维度解析</h4>
                      <ul className="space-y-2">
                        {parsedKeyPoints.map((p, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 rounded-xl border border-slate-200/60 bg-slate-50/70 p-2.5 text-[13.5px] leading-relaxed"
                          >
                            {p.tag ? (
                              <span className="shrink-0 rounded-md bg-[#0071e3]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0071e3]">
                                {p.tag}
                              </span>
                            ) : (
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0071e3]" />
                            )}
                            <span className="leading-relaxed text-slate-800">{p.content}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-3 hidden shrink-0 items-center justify-between border-t border-slate-200/80 pt-3 lg:flex">
                  <button
                    type="button"
                    className="text-[13px] font-medium text-[#0071e3] hover:underline"
                    onClick={() => copyText(summaryMarkdown)}
                  >
                    复制完整研报 (Markdown)
                  </button>
                  {timingBadge && <span className="font-mono text-[11px] text-slate-500">{timingBadge}</span>}
                </div>
              </div>
            )}

            {/* Tab: Chapters */}
            {activeTab === 'chapters' && (
              <div className="panel-scroll min-h-0 flex-1 space-y-3 pr-1">
                {(result.chapters || []).map((c, i) => {
                  const extLink = timeLink(webpageUrl, c.seconds);
                  return (
                    <div key={i} className="rounded-2xl border border-slate-200/80 p-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="rounded-md bg-[#0071e3]/10 px-2 py-0.5 text-[12px] font-medium text-[#0071e3] hover:bg-[#0071e3]/20"
                          onClick={() => onSeek(c.seconds)}
                        >
                          {c.time}
                        </button>
                        {extLink && (
                          <a
                            href={extLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-slate-400 hover:text-[#0071e3]"
                            title="在原站打开"
                          >
                            ↗
                          </a>
                        )}
                        <span className="text-[14px] font-semibold text-slate-900">{c.title}</span>
                      </div>
                      {c.summary && (
                        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">{c.summary}</p>
                      )}
                    </div>
                  );
                })}
                {(!result.chapters || result.chapters.length === 0) && (
                  <p className="py-8 text-center text-[13px] text-slate-400">暂无章节信息</p>
                )}
              </div>
            )}

            {/* Tab: Mindmap */}
            {activeTab === 'mindmap' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div className="mb-2 hidden shrink-0 flex-wrap items-center justify-between gap-1.5 sm:flex">
                  <span className="hidden text-[12px] text-slate-500 sm:inline">
                    双击节点可编辑 · 滚轮缩放 · 拖拽平移 · 右下角小地图
                  </span>
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      className="hidden rounded-lg border border-[#0071e3]/30 bg-[#0071e3]/10 px-2.5 py-1 text-[12px] font-medium text-[#0071e3] transition hover:bg-[#0071e3] hover:text-white active:scale-95 lg:inline-flex"
                      onClick={handleOpenInDiagramStudio}
                      title="发送至 SmartDiagram 图表工作台进行 AI 深度改图"
                    >
                      在图表工作台打开 ↗
                    </button>
                    <button
                      type="button"
                      className="rounded-full border border-slate-200 px-2.5 py-1 text-[11.5px] text-slate-600 hover:bg-slate-50 active:scale-95 sm:rounded-lg sm:text-[12px]"
                      onClick={async () => {
                        const el = mindmapBoxRef.current;
                        if (!el) return;
                        if (document.fullscreenElement) {
                          await document.exitFullscreen();
                        } else {
                          await el.requestFullscreen();
                        }
                        setTimeout(() => mindmapCanvasRef.current?.refreshLayout(), 50);
                      }}
                    >
                      全屏
                    </button>
                  </div>
                </div>
                <div
                  ref={mindmapBoxRef}
                  className="flex min-h-[200px] flex-1 overflow-hidden rounded-2xl border border-slate-200/80 lg:min-h-[360px]"
                >
                  <VideoMindmapCanvas
                    ref={mindmapCanvasRef}
                    markdown={result.mindmap || ''}
                    className="h-full min-h-0 w-full"
                  />
                </div>
                <div className="mt-3 hidden shrink-0 flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 lg:flex">
                  <select
                    value={mindmapExportFormat}
                    onChange={(e) => setMindmapExportFormat(e.target.value)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] outline-none focus:border-[#0071e3]"
                  >
                    {MINDMAP_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="rounded-full border border-[#0071e3]/40 px-4 py-1.5 text-[12px] font-medium text-[#0071e3] hover:bg-[#0071e3]/10"
                    onClick={() => handleExportMindmap(mindmapExportFormat)}
                  >
                    导出思维导图
                  </button>
                  <button
                    type="button"
                    className="text-[12px] text-[#0071e3] hover:underline"
                    onClick={() => copyText(result.mindmap)}
                  >
                    复制 Markdown
                  </button>
                </div>
              </div>
            )}

            {/* Tab: Transcript */}
            {activeTab === 'transcript' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-slate-500">
                    共 {transcriptLines.length} 句{transDone ? ' · 已对照翻译' : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={transLang}
                      disabled={transRunning}
                      onChange={(e) => setTransLang(e.target.value)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] outline-none focus:border-[#0071e3] disabled:opacity-50"
                    >
                      {LANGS.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={transRunning}
                      onClick={() => onTranslate(transLang)}
                      className="rounded-full border border-[#0071e3]/40 px-4 py-1.5 text-[13px] font-medium text-[#0071e3] transition hover:bg-[#0071e3]/10 disabled:opacity-50"
                    >
                      {transRunning ? '翻译中…' : transDone ? '重新翻译' : '对照翻译'}
                    </button>
                  </div>
                </div>

                {transRunning && (
                  <div className="mb-3 shrink-0">
                    <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>翻译中</span>
                      <span className="tabular-nums text-slate-800">{Math.round(transProgressWidth)}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#0071e3] transition-all duration-300"
                        style={{ width: `${transProgressWidth}%` }}
                      />
                    </div>
                  </div>
                )}

                {translation.status === 'error' && (
                  <p className="mb-3 shrink-0 text-[13px] text-red-500">
                    {translation.error || '翻译失败，请重试'}
                  </p>
                )}

                <div className="panel-scroll min-h-0 flex-1 space-y-2 pr-1">
                  {transcriptLines.map((l, i) => {
                    const extLink = timeLink(webpageUrl, l.start);
                    return (
                      <div key={i} className="flex gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-50">
                        <button
                          type="button"
                          className="mt-0.5 shrink-0 text-[11px] font-medium text-[#0071e3] hover:underline"
                          onClick={() => onSeek(l.start)}
                        >
                          {l.time || fmtTime(l.start)}
                        </button>
                        {extLink && (
                          <a
                            href={extLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 shrink-0 text-[11px] text-slate-400 hover:text-[#0071e3]"
                          >
                            ↗
                          </a>
                        )}
                        <div className="min-w-0">
                          <p className="text-[13px] leading-relaxed text-slate-800">{l.text}</p>
                          {l.translation && (
                            <p className="text-[13px] leading-relaxed text-[#0071e3]">{l.translation}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 hidden shrink-0 flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 lg:flex">
                  <select
                    value={subtitleExportFormat}
                    onChange={(e) => setSubtitleExportFormat(e.target.value)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] outline-none focus:border-[#0071e3]"
                  >
                    {SUBTITLE_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  {transDone && (
                    <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-slate-600">
                      <input
                        type="checkbox"
                        checked={exportBilingual}
                        onChange={(e) => setExportBilingual(e.target.checked)}
                        className="rounded"
                      />
                      双语
                    </label>
                  )}
                  <button
                    type="button"
                    className="rounded-full border border-[#0071e3]/40 px-4 py-1.5 text-[12px] font-medium text-[#0071e3] hover:bg-[#0071e3]/10"
                    onClick={() => {
                      if (!transcriptLines.length) return;
                      exportSubtitle(transcriptLines, subtitleExportFormat, {
                        bilingual: exportBilingual && transDone,
                        title: videoTitle || 'subtitle',
                      });
                    }}
                  >
                    导出字幕
                  </button>
                </div>
                <div className="mt-2 hidden shrink-0 items-center justify-between text-[12px] text-slate-500 lg:flex">
                  <span>全文 {transcriptLines.length} 段</span>
                  <button
                    type="button"
                    className="text-[#0071e3] hover:underline"
                    onClick={() => copyText(transcriptText)}
                  >
                    复制文本
                  </button>
                </div>
              </div>
            )}

            {/* Tab: Quiz (常驻保活，切 Tab 不丢作答进度) */}
            <div className={activeTab === 'quiz' ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : 'hidden'}>
              <QuizPanel
                summaryTaskId={summaryTaskId}
                webpageUrl={webpageUrl}
                initialQuiz={result?.quiz || null}
                initialQuizState={result?.quiz_state || null}
                readOnly={readOnly}
                onSeek={onSeek}
              />
            </div>

            {/* Tab: Chat */}
            {activeTab === 'chat' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div
                  ref={chatScrollRef}
                  className="panel-scroll min-h-0 flex-1 space-y-3 pr-1"
                  onClick={handleRichTextClick}
                >
                  {chatMessages.length === 0 && (
                    <div className="py-6">
                      {readOnly ? (
                        <p className="text-[13px] text-slate-500">
                          分享者暂未在本视频中留下 AI 问答记录。
                        </p>
                      ) : (
                        <>
                          <p className="text-[13px] text-slate-500">围绕视频内容向 AI 提问，例如：</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {SUGGESTED.map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => void handleAsk(s)}
                                className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-[12.5px] text-slate-700 hover:border-[#0071e3]/40 hover:text-[#0071e3]"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#0071e3] text-white'
                            : msg.error
                              ? 'border border-red-200 bg-red-50 text-red-600'
                              : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          <div className="whitespace-pre-wrap">
                            <span>{msg.content}</span>
                            {msg.created_at && (
                              <div className="mt-1 select-none text-right font-mono text-[10px] text-white/75">
                                {msg.created_at}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            {msg.streaming && !msg.content ? (
                              <span className="inline-flex items-center gap-1.5 text-slate-500">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0071e3]" />
                                思考中…
                              </span>
                            ) : (
                              <div
                                className="prose-chat leading-relaxed"
                                dangerouslySetInnerHTML={{ __html: renderChatMarkdown(msg.content) }}
                              />
                            )}
                            {msg.streaming && msg.content && (
                              <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[#0071e3] align-middle" />
                            )}

                            {/* 双系统智能路由与真实性能监控栏 */}
                            {msg.router && !msg.streaming && (
                              <div className="mt-2.5 hidden flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2 text-[11px] text-slate-500 lg:flex">
                                <span className="inline-flex items-center gap-1 rounded-md bg-white/80 px-1.5 py-0.5 font-medium text-slate-700 shadow-sm">
                                  <span>{INTENT_LABELS[msg.router.intent || ''] || msg.router.intent}</span>
                                </span>

                                <span
                                  className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-emerald-700"
                                  title="Jev 系统 1 意图分类与短路分流耗时"
                                >
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                  ⚡ Jev系统1: {Number(msg.router.latency_ms || 0).toFixed(1)}ms
                                </span>

                                {msg.router.llm_total_ms !== undefined && (
                                  msg.router.llm_total_ms > 0 ? (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-md bg-[#0071e3]/10 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#0071e3]"
                                      title={`系统 2 大模型流式生成总耗时（首字响应 TTFT: ${msg.router.llm_ttft_ms || 0}ms）`}
                                    >
                                      🧠 大模型:{' '}
                                      {msg.router.llm_total_ms >= 1000
                                        ? `${(msg.router.llm_total_ms / 1000).toFixed(2)}s`
                                        : `${msg.router.llm_total_ms}ms`}
                                      {msg.router.llm_ttft_ms ? (
                                        <span className="opacity-75">(首字 {msg.router.llm_ttft_ms}ms)</span>
                                      ) : null}
                                    </span>
                                  ) : (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-amber-700"
                                      title="由系统 1 直接完成指令编排，零大模型 Token 消耗"
                                    >
                                      ✨ 极速直达 · 0 大模型 Token 消耗
                                    </span>
                                  )
                                )}
                              </div>
                            )}

                            {/* 意图快捷动作按钮 */}
                            {(msg.action || msg.created_at) && !msg.streaming && (
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                {msg.action ? (
                                  <button
                                    type="button"
                                    onClick={() => handleTriggerAction(msg.action)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0071e3]/30 bg-[#0071e3]/10 px-3 py-1.5 text-[12px] font-semibold text-[#0071e3] transition hover:bg-[#0071e3] hover:text-white active:scale-[0.98]"
                                  >
                                    {msg.action.type === 'download' && <span>⬇</span>}
                                    {msg.action.type === 'switch_tab' && <span>✨</span>}
                                    {msg.action.type === 'seek' && <span>▶</span>}
                                    <span>{msg.action.label || '执行操作'}</span>
                                  </button>
                                ) : (
                                  <span />
                                )}
                                {msg.created_at && (
                                  <span className="ml-auto select-none font-mono text-[10px] text-slate-400">
                                    🕒 {msg.created_at}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {readOnly ? (
                  <div className="mt-3 flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-[12px] text-slate-500">
                    <span>👀 当前为只读分享模式，可点击上方回答中的 ▶ 时间戳跳转原视频进度</span>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 shadow-2xs">
                      只读保护
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-slate-200/80 pt-3">
                    <input
                      value={questionInput}
                      onChange={(e) => setQuestionInput(e.target.value)}
                      disabled={asking}
                      placeholder="输入关于本视频的问题，按回车发送…"
                      className="field-pill min-w-0 flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleAsk();
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={asking || !questionInput.trim()}
                      onClick={() => void handleAsk()}
                      className="btn-pill-sm"
                    >
                      {asking ? '回答中…' : '发送'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {dialogElement}
    </div>
  );
};
