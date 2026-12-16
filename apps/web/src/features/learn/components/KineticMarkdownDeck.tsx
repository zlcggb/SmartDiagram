import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Pause,
  Play,
} from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { RoughUnderline } from './RoughNotePrimitives';

const SLIDE_AUTO_MS = 6500;

export interface KineticMarkdownDeckProps {
  markdown: string;
  components: Components;
}

interface MarkdownSlide {
  title: string;
  body: string;
}

function parseMarkdownSlides(markdown: string): MarkdownSlide[] {
  const trimmed = (markdown || '').trim();
  if (!trimmed) return [];

  const lines = trimmed.split(/\r?\n/);
  const headingSections: MarkdownSlide[] = [];
  let currentTitle = '';
  let buffer: string[] = [];

  for (const line of lines) {
    const match = line.match(/^#{2,3}\s+(.+)$/);
    if (match) {
      const content = buffer.join('\n').trim();
      if (currentTitle || content) {
        headingSections.push({
          title: currentTitle || '核心背景与原理',
          body: content,
        });
      }
      currentTitle = match[1].trim();
      buffer = [];
    } else {
      buffer.push(line);
    }
  }

  const tailContent = buffer.join('\n').trim();
  if (currentTitle || tailContent) {
    headingSections.push({
      title: currentTitle || '核心背景与原理',
      body: tailContent,
    });
  }

  const nonEmptyHeadingSlides = headingSections.filter(
    (s) => s.title.trim().length > 0 && s.body.trim().length > 0,
  );

  if (nonEmptyHeadingSlides.length >= 2) {
    return nonEmptyHeadingSlides;
  }

  // 无多标题时，按段落分组拆分成紧凑微课幻灯卡
  const paragraphs = trimmed
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length <= 1) {
    return [
      {
        title: nonEmptyHeadingSlides[0]?.title || '核心讲义精讲',
        body: nonEmptyHeadingSlides[0]?.body || trimmed,
      },
    ];
  }

  const chunked: MarkdownSlide[] = [];
  for (let i = 0; i < paragraphs.length; i += 2) {
    const part = paragraphs.slice(i, i + 2).join('\n\n');
    chunked.push({
      title: `核心要点 ${chunked.length + 1}`,
      body: part,
    });
  }
  return chunked;
}

export function KineticMarkdownDeck({ markdown, components }: KineticMarkdownDeckProps) {
  const slides = useMemo(() => parseMarkdownSlides(markdown), [markdown]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'deck' | 'full'>('deck');
  const [autoPlay, setAutoPlay] = useState(false);

  const hasMultipleSlides = slides.length > 1;
  const safeIdx = Math.min(slideIdx, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIdx];

  useEffect(() => {
    if (viewMode !== 'deck' || !autoPlay || !hasMultipleSlides) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_AUTO_MS);
    return () => window.clearInterval(timer);
  }, [viewMode, autoPlay, hasMultipleSlides, slides.length]);

  if (slides.length === 0) return null;

  return (
    <section aria-label="用人话讲透底层逻辑" className="learn-motion-stage space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#0071e3]" />
          <h2 className="text-[16px] font-semibold tracking-tight text-slate-900">
            用人话讲透底层逻辑
          </h2>
          {viewMode === 'deck' && hasMultipleSlides && (
            <span className="rounded-full bg-[#0071e3]/10 px-2 py-0.5 text-[11.5px] font-semibold text-[#0071e3] tabular-nums">
              第 {safeIdx + 1} / {slides.length} 步
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {viewMode === 'deck' && hasMultipleSlides && (
            <button
              type="button"
              onClick={() => setAutoPlay((prev) => !prev)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition ${
                autoPlay
                  ? 'border-[#0071e3] bg-[#0071e3]/10 text-[#0071e3]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{autoPlay ? '暂停翻页' : '自动讲解'}</span>
            </button>
          )}

          {hasMultipleSlides && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50/80 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('deck')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition ${
                  viewMode === 'deck'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Layers className="h-3 w-3" />
                <span>分步微课</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('full');
                  setAutoPlay(false);
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition ${
                  viewMode === 'full'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="h-3 w-3" />
                <span>看全文</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'deck' && currentSlide ? (
        <div className="learn-note-paper overflow-hidden rounded-2xl border border-slate-200/85 bg-[#fffef9] shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          {/* 幻灯进度条 */}
          {hasMultipleSlides && (
            <div className="h-[3px] w-full bg-slate-100">
              <div
                className="h-full bg-[#0071e3] transition-all duration-300"
                style={{ width: `${Math.round(((safeIdx + 1) / slides.length) * 100)}%` }}
              />
            </div>
          )}

          <div key={`slide-card-${safeIdx}`} className="learn-deck-card-enter p-4.5 sm:p-5">
            <div className="mb-3.5 flex items-center gap-2.5 border-b border-dashed border-slate-200/90 pb-2.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-[#0071e3]/25 bg-[#eff6ff] text-[12px] font-bold text-[#0071e3] tabular-nums">
                {safeIdx + 1}
              </span>
              <h3 className="min-w-0 text-[15.5px] font-bold tracking-tight text-slate-900">
                <RoughUnderline tone="sky">{currentSlide.title}</RoughUnderline>
              </h3>
            </div>

            <div className="learn-markdown learn-kinetic-deck">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                {currentSlide.body}
              </ReactMarkdown>
            </div>
          </div>

          {hasMultipleSlides && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => {
                  setAutoPlay(false);
                  setSlideIdx((prev) => Math.max(0, prev - 1));
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>上一页</span>
              </button>

              <div className="flex items-center gap-1.5" role="tablist" aria-label="原理分步卡片切换">
                {slides.map((s, idx) => {
                  const active = idx === safeIdx;
                  return (
                    <button
                      key={`dot-${s.title}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`跳到第 ${idx + 1} 步：${s.title}`}
                      onClick={() => {
                        setAutoPlay(false);
                        setSlideIdx(idx);
                      }}
                      className={`h-2 cursor-pointer rounded-full transition-all ${
                        active ? 'w-6 bg-[#0071e3]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  );
                })}
              </div>

              {safeIdx < slides.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setSlideIdx((prev) => Math.min(slides.length - 1, prev + 1));
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0071e3] px-3 py-1 text-[12px] font-semibold text-white transition hover:bg-[#0062c4]"
                >
                  <span>下一张要点</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setSlideIdx(0);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700 transition hover:bg-emerald-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>已看完全部 · 重看</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="learn-note-paper learn-markdown learn-kinetic-deck rounded-2xl border border-slate-200/85 bg-[#fffef9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
            {markdown}
          </ReactMarkdown>
        </div>
      )}
    </section>
  );
}
