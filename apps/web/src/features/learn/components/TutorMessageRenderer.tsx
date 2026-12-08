import { memo, useMemo } from 'react';
import { cjk } from '@streamdown/cjk';
import { createCodePlugin } from '@streamdown/code';
import { createMathPlugin } from '@streamdown/math';
import {
  defaultRehypePlugins,
  Streamdown,
  type Components,
  type PluginConfig,
  type StreamdownProps,
} from 'streamdown';
import {
  splitTutorMarkdownBlocks,
  type SpecialTutorBlockKind,
} from '../lib/tutorBlocks';
import { InlineEChartsCard } from './InlineEChartsCard';
import { MermaidDiagramCard } from './MermaidDiagramCard';
import { TutorBlockErrorBoundary } from './TutorBlockErrorBoundary';
import { TutorLearnCard } from './TutorLearnCard';

export interface TutorMessageRendererProps {
  content: string;
  isStreaming: boolean;
  nodeTitle: string;
  onSendFollowUp?: (text: string) => void;
  onOpenInDiagram?: (kind: 'mermaid' | 'charts', code: string, title?: string) => void;
}

const SAFE_ORIGIN =
  typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://localhost';

const hardenEntry = defaultRehypePlugins.harden;
const hardenPlugin = Array.isArray(hardenEntry) ? hardenEntry[0] : hardenEntry;

const TUTOR_REHYPE_PLUGINS = [
  defaultRehypePlugins.raw,
  defaultRehypePlugins.sanitize,
  defaultRehypePlugins.undoubleClobberPrefix,
  [
    hardenPlugin,
    {
      allowedImagePrefixes: ['/learn/'],
      allowedLinkPrefixes: ['*'],
      allowedProtocols: ['http:', 'https:', 'mailto:'],
      defaultOrigin: SAFE_ORIGIN,
      allowDataImages: false,
      blockedImageClass:
        'inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500',
    },
  ],
] as NonNullable<StreamdownProps['rehypePlugins']>;

const TUTOR_PLUGINS: PluginConfig = {
  code: createCodePlugin({ themes: ['github-dark', 'github-dark'] }),
  math: createMathPlugin({ singleDollarTextMath: true }),
  cjk,
};

const TUTOR_CONTROLS = {
  code: true,
  table: false,
  image: false,
  mermaid: false,
} as const;

const TUTOR_LINK_SAFETY = { enabled: false } as const;

function isSafeLinkHref(rawHref?: string): boolean {
  if (!rawHref) return false;
  const trimmed = rawHref.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#')) return true;
  if (/^(?:https?:\/\/|mailto:)/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return (
        parsed.protocol === 'http:' ||
        parsed.protocol === 'https:' ||
        parsed.protocol === 'mailto:'
      );
    } catch {
      return false;
    }
  }
  return false;
}

function isSafeLocalLearnImage(rawSrc?: string): boolean {
  if (!rawSrc) return false;
  const trimmed = rawSrc.trim();
  return (
    trimmed.startsWith('/learn/') &&
    !trimmed.includes('..') &&
    !trimmed.includes('\\')
  );
}

const TUTOR_COMPONENTS: Components = {
  table: ({ children, className, ...props }) => (
    <div
      tabIndex={0}
      role="region"
      aria-label="对比数据表"
      className="learn-table-wrap"
    >
      <table className={className} {...props}>
        {children}
      </table>
    </div>
  ),
  ul: ({ children }) => (
    <ul className="my-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-slate-700">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-slate-700">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="leading-relaxed [&>p]:mb-1 [&>p:last-child]:mb-0">
      {children}
    </li>
  ),
  a: ({ href, children }) => {
    if (isSafeLinkHref(href)) {
      const trimmed = href!.trim();
      const isExternal = /^https?:\/\//i.test(trimmed);
      return (
        <a
          href={trimmed}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="font-medium text-[#0071e3] underline decoration-[#0071e3]/35 underline-offset-2 hover:text-[#005bb5]"
        >
          {children}
        </a>
      );
    }
    return <span className="text-slate-600">{children}</span>;
  },
  img: ({ src, alt }) => {
    if (typeof src === 'string' && isSafeLocalLearnImage(src)) {
      return (
        <img
          src={src.trim()}
          alt={alt || '学习插图'}
          className="my-2.5 max-h-80 w-auto rounded-xl border border-slate-200/80 bg-white object-contain shadow-2xs"
        />
      );
    }
    return (
      <span className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
        [已拦截外部图片：{alt || '未命名图片'}]
      </span>
    );
  },
};

const MemoMarkdownSegment = memo(function MemoMarkdownSegment({
  content,
  isAnimating,
}: {
  content: string;
  isAnimating: boolean;
}) {
  return (
    <div className="learn-markdown learn-tutor-markdown">
      <Streamdown
        mode={isAnimating ? 'streaming' : 'static'}
        isAnimating={isAnimating}
        caret={isAnimating ? 'block' : undefined}
        animated={isAnimating ? { animation: 'fadeIn', duration: 120, sep: 'word' } : false}
        plugins={TUTOR_PLUGINS}
        rehypePlugins={TUTOR_REHYPE_PLUGINS}
        components={TUTOR_COMPONENTS}
        controls={TUTOR_CONTROLS}
        linkSafety={TUTOR_LINK_SAFETY}
        codeBlockMaxHeight={380}
      >
        {content}
      </Streamdown>
    </div>
  );
});

const SKELETON_LABELS: Record<SpecialTutorBlockKind, string> = {
  mermaid: '正在绘制架构流程图…',
  echarts: '正在生成数据对比图表…',
  'learn-card': '正在组装交互学习卡片…',
};

function StreamingSpecialSkeleton({
  kind,
  code,
}: {
  kind: SpecialTutorBlockKind;
  code: string;
}) {
  const lineCount = code ? code.split('\n').length : 0;
  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-[#0071e3]/25 bg-[#f8fbff] px-3.5 py-3">
      <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#0071e3]">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#0071e3]" />
          <span>{SKELETON_LABELS[kind]}</span>
        </div>
        <span className="font-mono text-[10.5px] text-slate-400 tabular-nums">
          已接收 {lineCount} 行
        </span>
      </div>
      <div className="mt-2.5 space-y-1.5">
        <div className="h-2.5 w-3/4 animate-pulse rounded bg-slate-200/80" />
        <div className="h-2.5 w-1/2 animate-pulse rounded bg-slate-200/70" />
      </div>
    </div>
  );
}

export const TutorMessageRenderer = memo(function TutorMessageRenderer({
  content,
  isStreaming,
  nodeTitle,
  onSendFollowUp,
  onOpenInDiagram,
}: TutorMessageRendererProps) {
  const { blocks } = useMemo(
    () => splitTutorMarkdownBlocks(content, isStreaming),
    [content, isStreaming],
  );

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className="min-w-0 space-y-1.5">
      {blocks.map((block, idx) => {
        const isLastBlock = idx === blocks.length - 1;

        if (block.kind === 'markdown') {
          return (
            <MemoMarkdownSegment
              key={`md-${idx}`}
              content={block.content}
              isAnimating={isStreaming && isLastBlock}
            />
          );
        }

        if (!block.closed && isStreaming) {
          return (
            <StreamingSpecialSkeleton
              key={`skel-${block.kind}-${idx}`}
              kind={block.kind}
              code={block.code}
            />
          );
        }

        if (block.kind === 'mermaid') {
          return (
            <TutorBlockErrorBoundary
              key={`mmd-${idx}`}
              fallbackTitle="流程图"
              rawCode={block.code}
            >
              <MermaidDiagramCard
                compact
                diagram={{
                  title: `${nodeTitle} · 原理图解`,
                  caption: '',
                  mermaid: block.code,
                }}
                onOpenInDiagram={
                  onOpenInDiagram
                    ? (cleaned) => onOpenInDiagram('mermaid', cleaned, `${nodeTitle} · 原理图解`)
                    : undefined
                }
              />
            </TutorBlockErrorBoundary>
          );
        }

        if (block.kind === 'echarts') {
          return (
            <TutorBlockErrorBoundary
              key={`echarts-${idx}`}
              fallbackTitle="数据对比图表"
              rawCode={block.code}
            >
              <InlineEChartsCard
                rawJson={block.code}
                onOpenInDiagram={
                  onOpenInDiagram
                    ? (code, title) => onOpenInDiagram('charts', code, title)
                    : undefined
                }
              />
            </TutorBlockErrorBoundary>
          );
        }

        return (
          <TutorBlockErrorBoundary
            key={`card-${idx}`}
            fallbackTitle="交互学习卡片"
            rawCode={block.code}
          >
            <TutorLearnCard
              rawJson={block.code}
              onSendFollowUp={onSendFollowUp}
              disabled={isStreaming}
            />
          </TutorBlockErrorBoundary>
        );
      })}
    </div>
  );
});
