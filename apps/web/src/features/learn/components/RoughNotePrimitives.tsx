import { Fragment, useMemo, type ReactNode } from 'react';
import {
  FLOW_STEP_BADGE_CLASSES,
  ROUGH_TONE_PALETTES,
  mapCopyToneToRoughTone,
  parseStructuredCopy,
  splitEditorialHeadline,
  splitLeadListItem,
  splitTextAroundPhrase,
  tokenizeRoughInline,
  type RoughTone,
  type StructuredCopyTone,
} from '../lib/roughEditorialParser';

export interface RoughHighlightProps {
  children: ReactNode;
  tone?: RoughTone;
  className?: string;
}

export function RoughHighlight({
  children,
  tone = 'yellow',
  className = '',
}: RoughHighlightProps) {
  const palette = ROUGH_TONE_PALETTES[tone];
  return (
    <span
      className={`learn-rough-mark box-decoration-clone rounded-[4px] px-1 py-[0.03em] font-medium ${palette.markClass}${className ? ` ${className}` : ''}`}
    >
      {children}
    </span>
  );
}

export interface RoughUnderlineProps {
  children: ReactNode;
  tone?: RoughTone;
  className?: string;
}

export function RoughUnderline({
  children,
  tone = 'sky',
  className = '',
}: RoughUnderlineProps) {
  const palette = ROUGH_TONE_PALETTES[tone];
  return (
    <span className={`relative inline-block pb-[3px]${className ? ` ${className}` : ''}`}>
      <span className="relative z-10">{children}</span>
      <svg
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-[1px] h-[7px] w-full overflow-visible"
      >
        <path
          d="M 2 7.2 C 54 2.6, 138 10.4, 198 5.2"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          className="learn-rough-draw"
        />
        <path
          d="M 10 10.1 C 68 6.2, 148 11.4, 193 7.9"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1.35"
          strokeLinecap="round"
          opacity={0.68}
          className="learn-rough-draw"
        />
      </svg>
    </span>
  );
}

export interface RoughCircleBadgeProps {
  children: ReactNode;
  tone?: RoughTone;
  className?: string;
}

export function RoughCircleBadge({
  children,
  tone = 'sky',
  className = '',
}: RoughCircleBadgeProps) {
  const palette = ROUGH_TONE_PALETTES[tone];
  return (
    <span
      className={`relative mx-[2px] inline-flex items-center rounded-full px-[7px] py-[0.5px] align-baseline text-[0.93em] font-semibold text-slate-900 ${palette.circleFill}${className ? ` ${className}` : ''}`}
    >
      <span className="relative z-10">{children}</span>
      <svg
        viewBox="0 0 100 38"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-2px_-3px] h-[calc(100%+4px)] w-[calc(100%+6px)] overflow-visible"
      >
        <path
          d="M 16 4 C 48 1, 91 5, 96 18 C 99 30, 62 36, 22 34 C 5 33, 2 22, 8 11 C 12 6, 22 4, 34 3.5"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="learn-rough-draw"
        />
        <path
          d="M 24 3 C 62 2, 95 9, 95 21 C 94 31, 56 36, 17 32 C 4 30, 3 17, 13 8"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity={0.55}
          vectorEffect="non-scaling-stroke"
          className="learn-rough-draw"
        />
      </svg>
    </span>
  );
}

export interface RoughHandArrowProps {
  tone?: RoughTone;
  className?: string;
  size?: 'sm' | 'md';
}

export function RoughHandArrow({
  tone = 'sky',
  className = '',
  size = 'md',
}: RoughHandArrowProps) {
  const palette = ROUGH_TONE_PALETTES[tone];
  const sizeClass = size === 'sm' ? 'h-3.5 w-4' : 'h-4 w-5';
  return (
    <svg
      viewBox="0 0 24 14"
      fill="none"
      aria-hidden="true"
      className={`inline-block shrink-0 align-middle ${sizeClass}${className ? ` ${className}` : ''}`}
    >
      <path
        d="M 2 7.5 C 8 5.8, 14.5 6.2, 20.5 7.1"
        stroke={palette.arrowStroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        className="learn-rough-draw"
      />
      <path
        d="M 16.5 3.4 C 18.2 5.1, 19.8 6.2, 21.4 7.1 C 19.6 8.2, 17.9 9.5, 16.2 10.9"
        stroke={palette.arrowStroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="learn-rough-draw"
      />
    </svg>
  );
}

export interface RoughBracketProps {
  tone?: RoughTone;
  className?: string;
}

export function RoughBracket({
  tone = 'sky',
  className = '',
}: RoughBracketProps) {
  const palette = ROUGH_TONE_PALETTES[tone];
  return (
    <svg
      viewBox="0 0 14 64"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={`w-3 shrink-0 self-stretch overflow-visible${className ? ` ${className}` : ''}`}
    >
      <path
        d="M 11.5 2.5 C 5.5 3.5, 6 16, 5.8 31.5 C 5.6 47, 5.4 60, 11.2 61.5"
        stroke={palette.bracketStroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="learn-rough-draw"
      />
      <path
        d="M 9.6 5.5 C 7.5 18, 8.2 44, 9.2 58.5"
        stroke={palette.bracketStroke}
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity={0.55}
        vectorEffect="non-scaling-stroke"
        className="learn-rough-draw"
      />
    </svg>
  );
}

export interface RoughInlineTextProps {
  text: string;
  defaultTone?: RoughTone;
  className?: string;
}

export function RoughInlineText({
  text,
  defaultTone = 'yellow',
  className = '',
}: RoughInlineTextProps) {
  const tokens = useMemo(() => tokenizeRoughInline(text), [text]);
  const conceptTone: RoughTone = defaultTone === 'coral' ? 'coral' : 'sky';

  return (
    <span className={className || undefined}>
      {tokens.map((tok, idx) => {
        switch (tok.kind) {
          case 'highlight':
            return (
              <RoughHighlight key={idx} tone={defaultTone}>
                {tok.text}
              </RoughHighlight>
            );
          case 'quote':
            return (
              <span key={idx} className="font-semibold text-slate-900">
                {tok.text}
              </span>
            );
          case 'concept':
            return (
              <RoughCircleBadge key={idx} tone={conceptTone}>
                {tok.text}
              </RoughCircleBadge>
            );
          case 'metric':
            return (
              <span
                key={idx}
                className="learn-rough-metric mx-[1px] inline-block rounded-[5px] border border-amber-300/80 bg-amber-50/90 px-1.5 py-[0.02em] font-semibold text-amber-950 tabular-nums"
              >
                {tok.text}
              </span>
            );
          case 'tool':
            return (
              <span
                key={idx}
                className="learn-rough-tool mx-[1px] inline-block rounded-[5px] border border-indigo-200/90 bg-indigo-50/85 px-1.5 py-[0.02em] font-semibold text-indigo-800"
              >
                {tok.text}
              </span>
            );
          case 'code':
            return (
              <code
                key={idx}
                className="learn-rough-code mx-[1px] rounded-[5px] border border-slate-300/80 bg-slate-100/90 px-1.5 py-[0.04em] font-mono text-[0.87em] font-medium text-slate-800"
              >
                {tok.text}
              </code>
            );
          case 'text':
          default:
            return <Fragment key={idx}>{tok.text}</Fragment>;
        }
      })}
    </span>
  );
}

export interface RoughFlowStripProps {
  intro?: string;
  steps: string[];
  outro?: string;
  tone?: RoughTone;
  compact?: boolean;
}

export function RoughFlowStrip({
  intro,
  steps,
  outro,
  tone = 'sky',
  compact = false,
}: RoughFlowStripProps) {
  if (steps.length === 0) return null;

  return (
    <span className="block">
      {intro && (
        <span className="mb-1.5 block text-[12px] font-medium text-slate-600">
          <RoughInlineText text={intro} defaultTone={tone} />
        </span>
      )}

      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
        {steps.map((step, idx) => {
          const badgeClass = FLOW_STEP_BADGE_CLASSES[idx % FLOW_STEP_BADGE_CLASSES.length];
          return (
            <Fragment key={`flow-step-${idx}`}>
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.05)] ${
                  compact ? 'px-2 py-1 text-[12px]' : 'px-2.5 py-1.5 text-[12.5px]'
                }`}
              >
                <span
                  className={`inline-grid shrink-0 place-items-center rounded-full border font-bold tabular-nums ${badgeClass} ${
                    compact ? 'h-4 w-4 text-[10px]' : 'h-4.5 w-4.5 text-[10.5px]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="font-medium text-slate-800">
                  <RoughInlineText text={step} defaultTone={tone} />
                </span>
              </span>

              {idx < steps.length - 1 && (
                <RoughHandArrow tone={tone} size={compact ? 'sm' : 'md'} />
              )}
            </Fragment>
          );
        })}
      </span>

      {outro && (
        <span className="mt-1.5 block text-[12.5px] leading-relaxed text-slate-600">
          <RoughInlineText text={outro} defaultTone={tone} />
        </span>
      )}
    </span>
  );
}

export interface RoughStructuredCopyProps {
  text: string;
  tone?: StructuredCopyTone;
  compact?: boolean;
  className?: string;
}

export function RoughStructuredCopy({
  text,
  tone = 'neutral',
  compact = false,
  className = '',
}: RoughStructuredCopyProps) {
  const blocks = useMemo(() => parseStructuredCopy(text), [text]);
  const roughTone = mapCopyToneToRoughTone(tone);
  const pointDotClass =
    roughTone === 'coral'
      ? 'bg-rose-400 ring-2 ring-rose-200/80'
      : roughTone === 'mint'
        ? 'bg-emerald-500 ring-2 ring-emerald-200/80'
        : roughTone === 'sky'
          ? 'bg-sky-500 ring-2 ring-sky-200/80'
          : 'bg-amber-400 ring-2 ring-amber-200/80';

  if (blocks.length === 0) return null;

  return (
    <span className={`block break-words ${compact ? 'space-y-2' : 'space-y-2.5'}${className ? ` ${className}` : ''}`}>
      {blocks.map((block, idx) => {
        if (block.kind === 'flow') {
          return (
            <RoughFlowStrip
              key={`block-flow-${idx}`}
              intro={block.intro}
              steps={block.steps}
              outro={block.outro}
              tone={roughTone}
              compact={compact}
            />
          );
        }

        if (block.kind === 'points') {
          return (
            <span key={`block-points-${idx}`} className="block space-y-1.5">
              {block.items.map((item, itemIdx) => (
                <span key={`point-${itemIdx}`} className="flex items-start gap-2 leading-relaxed">
                  <span
                    aria-hidden="true"
                    className={`mt-[0.46em] h-1.5 w-1.5 shrink-0 rounded-full ${pointDotClass}`}
                  />
                  <span className="min-w-0 flex-1">
                    <RoughInlineText text={item} defaultTone={roughTone} />
                  </span>
                </span>
              ))}
            </span>
          );
        }

        return (
          <span
            key={`block-para-${idx}`}
            className={`block ${compact ? 'space-y-1.5' : 'space-y-2'}`}
          >
            {block.paragraphs.map((para, paraIdx) => (
              <span key={`p-${paraIdx}`} className="block leading-relaxed">
                <RoughInlineText text={para} defaultTone={roughTone} />
              </span>
            ))}

            {block.punchline && (
              <span className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-200/85 border-l-[3px] border-l-amber-400 bg-[#fefce8]/90 px-2.5 py-1.5 text-[12.5px] leading-relaxed text-slate-800">
                <span className="shrink-0">
                  <RoughHighlight tone={roughTone === 'coral' ? 'coral' : 'yellow'}>
                    ✍️ 点睛：
                  </RoughHighlight>
                </span>
                <span className="min-w-0 flex-1 font-medium text-slate-900">
                  <RoughInlineText text={block.punchline} defaultTone={roughTone} />
                </span>
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

export interface RoughLeadItemProps {
  text: string;
  tone?: RoughTone;
  checked?: boolean;
  className?: string;
}

export function RoughLeadItem({
  text,
  tone = 'yellow',
  checked = false,
  className = '',
}: RoughLeadItemProps) {
  const { lead, rest, separator } = useMemo(() => splitLeadListItem(text), [text]);
  const checkedStyle = checked ? ' line-through decoration-emerald-400/70 opacity-80' : '';

  if (!lead) {
    return (
      <span className={`break-words${checkedStyle}${className ? ` ${className}` : ''}`}>
        <RoughInlineText text={rest} defaultTone={tone} />
      </span>
    );
  }

  return (
    <span className={`break-words${checkedStyle}${className ? ` ${className}` : ''}`}>
      <span className="rounded-[4px] border-b-2 border-amber-300/80 bg-amber-50/55 px-1 py-[0.5px] font-semibold text-slate-900">
        {lead}
      </span>
      <span className="text-slate-500">
        {separator === '——' ? ' —— ' : separator === ':' ? ': ' : (separator ?? '：')}
      </span>
      <RoughInlineText text={rest} defaultTone={tone} />
    </span>
  );
}

export interface RoughEditorialLeadCardProps {
  headline?: string;
  painPoint?: string;
  metaphor?: string;
}

export function RoughEditorialLeadCard({
  headline = '',
  painPoint = '',
  metaphor = '',
}: RoughEditorialLeadCardProps) {
  const cleanHeadline = headline.trim();
  const cleanPainPoint = painPoint.trim();
  const cleanMetaphor = metaphor.trim();

  const split = useMemo(
    () => (cleanHeadline ? splitEditorialHeadline(cleanHeadline) : null),
    [cleanHeadline],
  );

  if (!cleanHeadline && !cleanPainPoint && !cleanMetaphor) {
    return null;
  }

  const headlineParts = split
    ? splitTextAroundPhrase(split.primary, split.highlightPhrase)
    : null;

  return (
    <section
      aria-label="本关核心心法"
      className="learn-note-paper rounded-2xl border border-slate-200/90 bg-[#fffef9] p-4.5 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"
    >
      <div className="learn-washi-tag inline-flex items-center gap-1 rounded-md border border-amber-200/85 bg-[#fef3c7]/80 px-2.5 py-0.5 text-[11.5px] font-semibold tracking-wide text-amber-950 shadow-[0_1px_2px_rgba(180,83,9,0.06)]">
        <span>📌</span>
        <span>本关核心心法</span>
      </div>

      {split && split.primary && (
        <div className="mt-2.5">
          <h2
            className="text-[17px] font-bold leading-snug tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            {headlineParts ? (
              <>
                {headlineParts.before}
                <RoughHighlight tone="yellow">
                  <RoughUnderline tone="sky">{headlineParts.match}</RoughUnderline>
                </RoughHighlight>
                {headlineParts.after}
              </>
            ) : (
              split.primary
            )}
          </h2>

          {split.secondary && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[13.5px] leading-relaxed text-slate-600">
              <RoughHandArrow tone="sky" size="sm" className="mt-[0.35em] shrink-0" />
              <span className="min-w-0 flex-1">
                <RoughInlineText text={split.secondary} defaultTone="sky" />
              </span>
            </p>
          )}
        </div>
      )}

      {cleanPainPoint && (
        <div className="mt-3.5 flex items-stretch gap-2.5 rounded-xl border border-rose-200/75 bg-rose-50/45 px-3 py-2.5">
          <RoughBracket tone="coral" />
          <div className="min-w-0 flex-1 space-y-1 text-[13.5px] leading-relaxed text-slate-700">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-rose-800">
              <span aria-hidden="true">🔥</span>
              <span>你可能遇过这种抓狂时刻</span>
            </div>
            <RoughStructuredCopy text={cleanPainPoint} tone="bad" />
          </div>
        </div>
      )}

      {cleanMetaphor && (
        <div className="mt-2.5 flex items-stretch gap-2.5 rounded-xl border border-sky-200/75 bg-sky-50/45 px-3 py-2.5">
          <RoughBracket tone="sky" />
          <div className="min-w-0 flex-1 space-y-1 text-[13.5px] leading-relaxed text-slate-700">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-sky-900">
              <span aria-hidden="true">💡</span>
              <span>打个生活比方</span>
            </div>
            <RoughStructuredCopy text={cleanMetaphor} tone="info" />
          </div>
        </div>
      )}
    </section>
  );
}
