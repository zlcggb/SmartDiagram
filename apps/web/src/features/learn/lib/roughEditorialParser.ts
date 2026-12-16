export type RoughTone = 'yellow' | 'sky' | 'mint' | 'coral';

export interface SplitHeadlineResult {
  primary: string;
  highlightPhrase: string | null;
  secondary: string | null;
}

export type InlineToken = {
  kind: 'text' | 'code' | 'highlight' | 'quote' | 'concept' | 'metric' | 'tool';
  text: string;
  raw?: string;
};

export type CopyBlock =
  | { kind: 'flow'; intro?: string; steps: string[]; outro?: string }
  | { kind: 'points'; items: string[] }
  | { kind: 'paragraphs'; paragraphs: string[]; punchline?: string };

export interface SplitLeadItemResult {
  lead: string | null;
  rest: string;
  separator?: string;
}

export type StructuredCopyTone = 'bad' | 'good' | 'info' | 'neutral';

export interface RoughTonePalette {
  markClass: string;
  stroke: string;
  softFill: string;
  circleFill: string;
  arrowStroke: string;
  bracketStroke: string;
}

export const ROUGH_TONE_PALETTES: Record<RoughTone, RoughTonePalette> = {
  yellow: {
    markClass:
      'learn-rough-mark-yellow bg-[linear-gradient(104deg,rgba(254,240,138,0.2)_0%,rgba(254,240,138,0.78)_12%,rgba(253,224,71,0.56)_88%,rgba(254,240,138,0.24)_100%)] text-slate-900',
    stroke: '#d97706',
    softFill: 'rgba(254, 240, 138, 0.45)',
    circleFill: 'bg-amber-50/70',
    arrowStroke: '#b45309',
    bracketStroke: '#eab308',
  },
  sky: {
    markClass:
      'learn-rough-mark-sky bg-[linear-gradient(104deg,rgba(186,230,253,0.2)_0%,rgba(186,230,253,0.76)_12%,rgba(125,211,252,0.5)_88%,rgba(186,230,253,0.24)_100%)] text-slate-900',
    stroke: '#0284c7',
    softFill: 'rgba(186, 230, 253, 0.42)',
    circleFill: 'bg-sky-50/75',
    arrowStroke: '#0369a1',
    bracketStroke: '#0ea5e9',
  },
  mint: {
    markClass:
      'learn-rough-mark-mint bg-[linear-gradient(104deg,rgba(167,243,208,0.2)_0%,rgba(167,243,208,0.76)_12%,rgba(110,231,183,0.48)_88%,rgba(167,243,208,0.24)_100%)] text-slate-900',
    stroke: '#059669',
    softFill: 'rgba(167, 243, 208, 0.42)',
    circleFill: 'bg-emerald-50/75',
    arrowStroke: '#047857',
    bracketStroke: '#10b981',
  },
  coral: {
    markClass:
      'learn-rough-mark-coral bg-[linear-gradient(104deg,rgba(254,205,211,0.22)_0%,rgba(254,205,211,0.78)_12%,rgba(253,164,175,0.52)_88%,rgba(254,205,211,0.24)_100%)] text-slate-900',
    stroke: '#e11d48',
    softFill: 'rgba(254, 205, 211, 0.42)',
    circleFill: 'bg-rose-50/75',
    arrowStroke: '#be123c',
    bracketStroke: '#f43f5e',
  },
};

export const FLOW_STEP_BADGE_CLASSES = [
  'border-amber-300/90 bg-[#fef08a] text-amber-950',
  'border-sky-300/90 bg-[#bae6fd] text-sky-950',
  'border-emerald-300/90 bg-[#a7f3d0] text-emerald-950',
  'border-indigo-300/90 bg-[#c7d2fe] text-indigo-950',
  'border-rose-300/90 bg-[#fecdd3] text-rose-950',
] as const;

export function mapCopyToneToRoughTone(tone: StructuredCopyTone = 'neutral'): RoughTone {
  switch (tone) {
    case 'bad':
      return 'coral';
    case 'good':
      return 'mint';
    case 'info':
      return 'sky';
    case 'neutral':
    default:
      return 'yellow';
  }
}

export function splitTextAroundPhrase(
  text: string,
  phrase: string | null | undefined,
): { before: string; match: string; after: string } | null {
  if (!phrase) return null;
  const idx = text.indexOf(phrase);
  if (idx === -1) return null;
  return {
    before: text.slice(0, idx),
    match: phrase,
    after: text.slice(idx + phrase.length),
  };
}

const HIGHLIGHT_BUDGET = 3;
const HEADLINE_ANALOGY_SEPARATORS = ['，就像', '，好比', '，绝不', '；'] as const;
const VERB_TRIGGERS_RE = /(?:先做|学会|用好|告别|打通|掌握|分清)([^，。！？；：、]+)/g;
const QUOTE_PHRASE_RE = /「([^」]{2,14})」|“([^”]{2,14})”/;
const CONTRAST_PHRASE_RE = /(?:不是|并非).+?而是([^，。！？；：]+)/;
const URL_SPAN_RE = /(?:https?|wss?):\/\/[^\s)）"”'」>]+/gi;

const RE_CODE = /`([^`\n]+)`/y;
const RE_BOLD = /\*\*([^*\n]+)\*\*/y;
const RE_QUOTE = /“([^”\n]{2,38})”|「([^」\n]{2,28})」/y;
const RE_CONCEPT = /[（(]([^）)(（`\n]{2,10})[）)]/y;
const RE_CONCEPT_NUMERIC_ONLY = /^[\d.\s~～\-—/／,，+]+$/;
const RE_METRIC =
  /(?<![A-Za-z0-9_-])(?:\d+(?:\.\d+)?(?:\s*[~～-]\s*\d+(?:\.\d+)?)?\s*(?:个页面|分钟|小时|个月|秒|天|周|年|倍|轮|步|页|行|条|份|套|种|位|人|%)|\d+(?:\.\d+)?\s*(?:MB|GB|KB|ms)(?![A-Za-z0-9_])|404(?:\s*Page Not Found)?(?![A-Za-z0-9_]))|(?:三周|两周|一周|三天|两天|一天|半天|十分钟|几分钟)/y;
const RE_TOOL =
  /(?<![A-Za-z0-9_.-])(?:Cloudflare R2|Claude Code|Antigravity|Superpowers|Cloudflare|AGENTS\.md|CLAUDE\.md|CodeGraph|Supabase|Netlify|Trellis|GitHub|Gemini|Cursor|Docker|Caddy|Codex|Nginx|Kiro|Bolt|Orca|Dify|MCP|n8n)(?![A-Za-z0-9_.-])/iy;

function computeQuoteDepthMap(text: string): number[] {
  const depths = new Array<number>(text.length);
  let quoteDepth = 0;
  let asciiDoubleOpen = false;
  let parenDepth = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    depths[i] = quoteDepth + (asciiDoubleOpen ? 1 : 0) + parenDepth;

    if (ch === '“' || ch === '「' || ch === '『') {
      quoteDepth += 1;
    } else if (ch === '”' || ch === '」' || ch === '』') {
      quoteDepth = Math.max(0, quoteDepth - 1);
    } else if (ch === '"') {
      asciiDoubleOpen = !asciiDoubleOpen;
    } else if (ch === '(' || ch === '（') {
      parenDepth += 1;
    } else if (ch === ')' || ch === '）') {
      parenDepth = Math.max(0, parenDepth - 1);
    }
  }
  return depths;
}

function findUrlSpans(text: string): Array<{ start: number; end: number }> {
  const spans: Array<{ start: number; end: number }> = [];
  URL_SPAN_RE.lastIndex = 0;
  let match = URL_SPAN_RE.exec(text);
  while (match !== null) {
    spans.push({ start: match.index, end: match.index + match[0].length });
    match = URL_SPAN_RE.exec(text);
  }
  return spans;
}

function isInsideSpan(
  index: number,
  spans: ReadonlyArray<{ start: number; end: number }>,
): boolean {
  for (const span of spans) {
    if (index >= span.start && index < span.end) return true;
    if (index < span.start) break;
  }
  return false;
}

function isLowercasePathSegment(text: string, start: number, end: number): boolean {
  const hasPrevSlash = start >= 2 && text[start - 1] === '/' && /[a-z0-9_-]/.test(text[start - 2]);
  const hasNextSlash =
    end + 1 < text.length && text[end] === '/' && /[a-z0-9_-]/.test(text[end + 1]);
  return hasPrevSlash || hasNextSlash;
}

function trimOuterEdgesFromSource(
  source: string,
  candidateStart: number,
  candidateEnd: number,
  trailingTrimPattern: RegExp,
): string {
  let raw = source.slice(candidateStart, candidateEnd);
  raw = raw.replace(/^\s+/, '').replace(trailingTrimPattern, '').trim();
  return raw;
}

function pickCleanTailWindow(clause: string): string {
  const clean = clause.replace(/[。！？…~]+$/g, '').trim();
  if (clean.length <= 8) return clean;

  // Prefer cutting right after structural Chinese particles/verbs so words stay intact.
  const delimiters = ['的', '成', '为', '像', '是', '在', '用', '做'];
  let fallbackLong: string | null = null;

  for (let i = clean.length - 2; i >= 1; i -= 1) {
    if (!delimiters.includes(clean[i])) continue;
    const tail = clean.slice(i + 1).trim();
    if (tail.length >= 4 && tail.length <= 8) {
      return tail;
    }
    if (
      !fallbackLong &&
      tail.length >= 3 &&
      tail.length <= 10 &&
      (clean[i] === '的' || clean[i] === '成' || clean[i] === '像')
    ) {
      fallbackLong = tail;
    }
  }

  if (fallbackLong) return fallbackLong;

  // Fallback to trailing 4..8 chars without slicing through an ASCII identifier.
  let start = Math.max(0, clean.length - 6);
  while (start > 0 && /[A-Za-z0-9_.-]/.test(clean[start]) && /[A-Za-z0-9_.-]/.test(clean[start - 1])) {
    start -= 1;
  }
  const sliced = clean.slice(start).trim();
  if (sliced.length >= 2 && sliced.length <= 14) return sliced;
  return clean.slice(Math.max(0, clean.length - 6)).trim();
}

function extractHighlightPhrase(primary: string): string | null {
  if (primary.length < 2) return null;

  // 1. Quoted phrase（「...」 or “...”)
  const quoteMatch = QUOTE_PHRASE_RE.exec(primary);
  if (quoteMatch) {
    const full = quoteMatch[0];
    const inner = quoteMatch[1] ?? quoteMatch[2];
    const picked = full.length <= 14 ? full : inner;
    if (picked.length >= 2 && picked.length <= 14 && primary.includes(picked)) {
      return picked;
    }
  }

  // 2a. Contrast pattern: 不是...而是...
  const contrastMatch = CONTRAST_PHRASE_RE.exec(primary);
  if (contrastMatch) {
    const rawAfter = contrastMatch[1].replace(/[，。！？；：、\s]+$/g, '').trim();
    const candidate = rawAfter.length <= 14 ? rawAfter : pickCleanTailWindow(rawAfter);
    if (candidate.length >= 2 && candidate.length <= 14 && primary.includes(candidate)) {
      return candidate;
    }
  }

  // 2b. Core verb phrases: 先做|学会|用好|告别|打通|掌握|分清
  VERB_TRIGGERS_RE.lastIndex = 0;
  let verbMatch = VERB_TRIGGERS_RE.exec(primary);
  let fallbackVerbCandidate: string | null = null;
  while (verbMatch !== null) {
    const rawObj = verbMatch[1].replace(/[，。！？；：、\s]+$/g, '').trim();
    if (rawObj.length >= 3 && rawObj.length <= 10 && primary.includes(rawObj)) {
      return rawObj;
    }
    if (!fallbackVerbCandidate && rawObj.length >= 2) {
      const trimmed = rawObj.length <= 14 ? rawObj : pickCleanTailWindow(rawObj);
      if (trimmed.length >= 2 && trimmed.length <= 14 && primary.includes(trimmed)) {
        fallbackVerbCandidate = trimmed;
      }
    }
    verbMatch = VERB_TRIGGERS_RE.exec(primary);
  }
  if (fallbackVerbCandidate) return fallbackVerbCandidate;

  // 3. Fallback: meaningful trailing phrase from the last clause
  const clauses = primary
    .split(/[，,、；;：:]/)
    .map((c) => c.replace(/[。！？…~]+$/g, '').trim())
    .filter((c) => c.length >= 2);
  const lastClause = clauses[clauses.length - 1] ?? primary;
  const candidate = pickCleanTailWindow(lastClause);
  if (candidate.length >= 2 && candidate.length <= 14 && primary.includes(candidate)) {
    return candidate;
  }

  return primary.length <= 14 ? primary : null;
}

/**
 * Splits a teaching headline into a primary punchy statement, one focal highlight phrase,
 * and an optional secondary metaphor/explanation line.
 */
export function splitEditorialHeadline(raw: string): SplitHeadlineResult {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return { primary: '', highlightPhrase: null, secondary: null };
  }

  const depths = computeQuoteDepthMap(normalized);
  let primary = normalized;
  let secondary: string | null = null;

  // Priority 1: Chinese colon split (prefer outside quotes, fallback to first colon)
  const colonCandidates: number[] = [];
  for (let i = 0; i < normalized.length; i += 1) {
    if (normalized[i] === '：' && depths[i] === 0) colonCandidates.push(i);
  }
  for (let i = 0; i < normalized.length; i += 1) {
    if (normalized[i] === '：' && depths[i] > 0) colonCandidates.push(i);
  }

  let didSplit = false;
  for (const idx of colonCandidates) {
    const left = trimOuterEdgesFromSource(normalized, 0, idx, /[，,、；;：:\s]+$/);
    const right = normalized.slice(idx + 1).trim();
    if (left.length >= 5 && right.length >= 5) {
      primary = left;
      secondary = right;
      didSplit = true;
      break;
    }
  }

  // Priority 2: Analogy / contrast separators when left length is 7..28 chars
  if (!didSplit) {
    const sepCandidates: Array<{ idx: number; inQuote: boolean }> = [];
    for (const sep of HEADLINE_ANALOGY_SEPARATORS) {
      let searchFrom = 0;
      while (searchFrom < normalized.length) {
        const found = normalized.indexOf(sep, searchFrom);
        if (found === -1) break;
        sepCandidates.push({ idx: found, inQuote: depths[found] > 0 });
        searchFrom = found + 1;
      }
    }
    sepCandidates.sort((a, b) => Number(a.inQuote) - Number(b.inQuote) || a.idx - b.idx);

    for (const { idx } of sepCandidates) {
      const left = trimOuterEdgesFromSource(normalized, 0, idx, /[，,、；;：:\s]+$/);
      const right = normalized.slice(idx + 1).trim();
      if (left.length >= 7 && left.length <= 28 && right.length > 0) {
        primary = left;
        secondary = right;
        break;
      }
    }
  }

  return {
    primary,
    highlightPhrase: extractHighlightPhrase(primary),
    secondary,
  };
}

/**
 * Single-pass lossless inline tokenizer for rough-notation editorial emphasis.
 */
export function tokenizeRoughInline(text: string): InlineToken[] {
  if (!text) return [];

  const tokens: InlineToken[] = [];
  const seenTools = new Set<string>();
  const urlSpans = findUrlSpans(text);
  let highlightCount = 0;
  let pos = 0;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === 'text') {
      prev.text += chunk;
    } else {
      tokens.push({ kind: 'text', text: chunk });
    }
  };

  while (pos < text.length) {
    // 1. Inline code: `...`
    RE_CODE.lastIndex = pos;
    const codeMatch = RE_CODE.exec(text);
    if (codeMatch) {
      tokens.push({ kind: 'code', text: codeMatch[1], raw: codeMatch[0] });
      pos += codeMatch[0].length;
      continue;
    }

    // 2. Explicit double-asterisk emphasis: **...**
    RE_BOLD.lastIndex = pos;
    const boldMatch = RE_BOLD.exec(text);
    if (boldMatch) {
      const kind = highlightCount < HIGHLIGHT_BUDGET ? 'highlight' : 'quote';
      if (kind === 'highlight') highlightCount += 1;
      tokens.push({ kind, text: boldMatch[1], raw: boldMatch[0] });
      pos += boldMatch[0].length;
      continue;
    }

    // 3. Chinese quotation emphasis: “...” / 「...」
    RE_QUOTE.lastIndex = pos;
    const quoteMatch = RE_QUOTE.exec(text);
    if (quoteMatch) {
      const kind = highlightCount < HIGHLIGHT_BUDGET ? 'highlight' : 'quote';
      if (kind === 'highlight') highlightCount += 1;
      tokens.push({ kind, text: quoteMatch[0] });
      pos += quoteMatch[0].length;
      continue;
    }

    // 4. Short parenthetical concepts: （同理心） / (Empathize)
    RE_CONCEPT.lastIndex = pos;
    const conceptMatch = RE_CONCEPT.exec(text);
    if (conceptMatch) {
      const inner = conceptMatch[1].trim();
      if (inner.length >= 2 && !RE_CONCEPT_NUMERIC_ONLY.test(inner)) {
        tokens.push({ kind: 'concept', text: inner, raw: conceptMatch[0] });
        pos += conceptMatch[0].length;
        continue;
      }
    }

    const inUrl = isInsideSpan(pos, urlSpans);

    // 5. Quantified metrics & time contrasts
    if (!inUrl) {
      RE_METRIC.lastIndex = pos;
      const metricMatch = RE_METRIC.exec(text);
      if (metricMatch) {
        tokens.push({ kind: 'metric', text: metricMatch[0] });
        pos += metricMatch[0].length;
        continue;
      }
    }

    // 6. Core AI / fullstack tools (first appearance per normalized name in paragraph)
    if (!inUrl) {
      RE_TOOL.lastIndex = pos;
      const toolMatch = RE_TOOL.exec(text);
      if (toolMatch) {
        const end = pos + toolMatch[0].length;
        if (!isLowercasePathSegment(text, pos, end)) {
          const normalizedKey = toolMatch[0].toLowerCase();
          if (!seenTools.has(normalizedKey)) {
            seenTools.add(normalizedKey);
            tokens.push({ kind: 'tool', text: toolMatch[0] });
          } else {
            pushText(toolMatch[0]);
          }
          pos = end;
          continue;
        }
      }
    }

    // 7. Plain text fallback (consume whole code point to keep surrogate pairs intact)
    const cp = text.codePointAt(pos) ?? 0;
    const charLen = cp > 0xffff ? 2 : 1;
    pushText(text.slice(pos, pos + charLen));
    pos += charLen;
  }

  return tokens;
}

function splitSentencesKeepingPunct(text: string): string[] {
  const sentences: string[] = [];
  const depths = computeQuoteDepthMap(text);
  let start = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if ((ch === '。' || ch === '！' || ch === '？') && depths[i] === 0) {
      const segment = text.slice(start, i + 1).trim();
      if (segment) sentences.push(segment);
      start = i + 1;
    }
  }

  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

function splitOutsideQuotes(text: string, delimiter: string): string[] {
  const parts: string[] = [];
  const depths = computeQuoteDepthMap(text);
  let start = 0;

  for (let i = 0; i < text.length; i += 1) {
    if (depths[i] === 0 && text.startsWith(delimiter, i)) {
      parts.push(text.slice(start, i).trim());
      start = i + delimiter.length;
      i += delimiter.length - 1;
    }
  }

  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

function parseFlowSentence(sentence: string): Extract<CopyBlock, { kind: 'flow' }> | null {
  const arrowMatches = sentence.match(/→|->/g);
  if (!arrowMatches || arrowMatches.length < 2) return null;

  const stripped = sentence.replace(/[。！？]+$/g, '').trim();
  const rawSteps = stripped
    .split(/\s*(?:→|->)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (rawSteps.length < 2) return null;

  let intro: string | undefined;
  const steps = [...rawSteps];

  // Extract intro prefix before first colon in step 0
  const firstStep = steps[0];
  const firstDepths = computeQuoteDepthMap(firstStep);
  let colonIdx = -1;
  for (let i = 0; i < firstStep.length; i += 1) {
    if (firstDepths[i] === 0 && (firstStep[i] === '：' || firstStep[i] === ':')) {
      const isUrlColon =
        firstStep[i] === ':' &&
        (firstStep.slice(i, i + 3) === '://' || /https?$/i.test(firstStep.slice(0, i)));
      if (!isUrlColon) {
        colonIdx = i;
        break;
      }
    }
  }

  if (colonIdx > 0) {
    const beforeColon = firstStep.slice(0, colonIdx + 1).trim();
    const afterColon = firstStep.slice(colonIdx + 1).trim();
    if (beforeColon.length > 1 && afterColon.length >= 2) {
      intro = beforeColon;
      steps[0] = afterColon;
    }
  }

  // Extract optional trailing outro summary after comma in the final step
  let outro: string | undefined;
  const lastIdx = steps.length - 1;
  const lastStep = steps[lastIdx];
  const lastDepths = computeQuoteDepthMap(lastStep);
  for (let i = 0; i < lastStep.length; i += 1) {
    if (lastDepths[i] === 0 && lastStep[i] === '，') {
      const beforeComma = lastStep.slice(0, i).trim();
      const afterComma = lastStep.slice(i + 1).trim();
      if (beforeComma.length >= 2 && beforeComma.length <= 18 && afterComma.length >= 4) {
        steps[lastIdx] = beforeComma;
        outro = afterComma;
        break;
      }
    }
  }

  const cleanedSteps = steps.map((s) => s.trim()).filter(Boolean);
  if (cleanedSteps.length < 2 || cleanedSteps.some((s) => s.length > 28)) {
    return null;
  }

  return {
    kind: 'flow',
    ...(intro ? { intro } : {}),
    steps: cleanedSteps,
    ...(outro ? { outro } : {}),
  };
}

function splitIntoBreathingParagraphs(chunk: string): string[] {
  if (chunk.length <= 90) return [chunk];

  const sentences = splitSentencesKeepingPunct(chunk);
  const completeEndCount = sentences.filter((s) => /[。！？]$/.test(s)).length;
  if (sentences.length < 2 || completeEndCount < 2) {
    return [chunk];
  }

  const targetCount = chunk.length > 210 && sentences.length >= 3 ? 3 : 2;
  if (targetCount === 2) {
    // Pick a sentence boundary slightly past the middle for comfortable pacing.
    const targetLen = chunk.length * 0.54;
    let bestBreak = 1;
    let bestDiff = Infinity;
    let accLen = 0;

    for (let i = 0; i < sentences.length - 1; i += 1) {
      accLen += sentences[i].length;
      const diff = Math.abs(accLen - targetLen);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestBreak = i + 1;
      }
    }

    const first = sentences.slice(0, bestBreak).join('').trim();
    const second = sentences.slice(bestBreak).join('').trim();
    return [first, second].filter(Boolean);
  }

  const t1 = chunk.length * 0.34;
  const t2 = chunk.length * 0.68;
  let b1 = 1;
  let b2 = 2;
  let d1 = Infinity;
  let acc = 0;

  for (let i = 0; i < sentences.length - 2; i += 1) {
    acc += sentences[i].length;
    const diff = Math.abs(acc - t1);
    if (diff < d1) {
      d1 = diff;
      b1 = i + 1;
    }
  }

  let d2 = Infinity;
  acc = 0;
  for (let i = 0; i < sentences.length - 1; i += 1) {
    acc += sentences[i].length;
    if (i + 1 <= b1) continue;
    const diff = Math.abs(acc - t2);
    if (diff < d2) {
      d2 = diff;
      b2 = i + 1;
    }
  }

  return [
    sentences.slice(0, b1).join('').trim(),
    sentences.slice(b1, b2).join('').trim(),
    sentences.slice(b2).join('').trim(),
  ].filter(Boolean);
}

function parseNonFlowChunk(chunk: string): CopyBlock[] {
  const trimmed = chunk.trim();
  if (!trimmed) return [];

  if (trimmed.includes('；')) {
    const items = splitOutsideQuotes(trimmed, '；');
    const hasInnerSentenceBreak = items.some((item) => /[。！？]\s*\S/.test(item));
    if (
      !hasInnerSentenceBreak &&
      items.length >= 2 &&
      items.length <= 6 &&
      items.every((item) => item.length >= 8)
    ) {
      return [{ kind: 'points', items }];
    }
  }

  return [{ kind: 'paragraphs', paragraphs: splitIntoBreathingParagraphs(trimmed) }];
}

/**
 * Parses dense prose copy into flows, semicolon bullet points, breathing paragraphs,
 * and trailing em-dash punchlines for hand-annotated visual rendering.
 */
export function parseStructuredCopy(raw: string): CopyBlock[] {
  const normalized = raw
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\u00A0]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!normalized) return [];

  let body = normalized;
  let punchline: string | undefined;

  // Step 1: Detect trailing summary em-dash punchline (excluding paired parenthetical dashes)
  const dashMatches = normalized.match(/——/g);
  if (dashMatches && dashMatches.length % 2 === 1) {
    const lastDashIdx = normalized.lastIndexOf('——');
    const left = normalized.slice(0, lastDashIdx).trim();
    const right = normalized.slice(lastDashIdx + 2).trim();
    const hasFollowingSentence = /[。！？]\s*\S/.test(right);
    if (left.length >= 10 && right.length >= 6 && !right.includes('——') && !hasFollowingSentence) {
      body = left;
      punchline = right;
    }
  }

  // Step 2 & 3: Extract embedded arrow-flow sentences and segment remaining prose
  const blocks: CopyBlock[] = [];
  const rawParagraphs = body
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const para of rawParagraphs) {
    const sentences = splitSentencesKeepingPunct(para);
    let pendingNonFlow = '';

    const flushPending = () => {
      if (!pendingNonFlow.trim()) return;
      blocks.push(...parseNonFlowChunk(pendingNonFlow));
      pendingNonFlow = '';
    };

    for (const sentence of sentences) {
      const flowBlock = parseFlowSentence(sentence);
      if (flowBlock) {
        flushPending();
        blocks.push(flowBlock);
      } else {
        const needsSpace =
          pendingNonFlow.length > 0 &&
          !/\s$/.test(pendingNonFlow) &&
          /^[A-Za-z0-9]/.test(sentence);
        pendingNonFlow += (needsSpace ? ' ' : '') + sentence;
      }
    }

    flushPending();
  }

  // Step 4: Attach extracted punchline to trailing paragraphs block or append a new one
  if (punchline) {
    const lastBlock = blocks[blocks.length - 1];
    if (lastBlock && lastBlock.kind === 'paragraphs') {
      lastBlock.punchline = punchline;
    } else {
      blocks.push({ kind: 'paragraphs', paragraphs: [], punchline });
    }
  }

  return blocks;
}

/**
 * Splits a list item or checklist line into a short bold lead anchor and remaining body,
 * skipping URL colons and respecting quote/bracket nesting.
 */
export function splitLeadListItem(raw: string): SplitLeadItemResult {
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (!trimmed) {
    return { lead: null, rest: '' };
  }

  const depths = computeQuoteDepthMap(trimmed);
  const urlSpans = findUrlSpans(trimmed);
  const scanLimit = Math.min(trimmed.length, 38);

  for (let i = 0; i < scanLimit; i += 1) {
    if (depths[i] > 0 || isInsideSpan(i, urlSpans)) continue;

    let separator: string | null = null;
    if (trimmed[i] === '：') {
      separator = '：';
    } else if (trimmed[i] === ':') {
      const before = trimmed.slice(0, i);
      const after = trimmed.slice(i + 1);
      const isScheme = /https?$/i.test(before) || after.startsWith('//');
      const isTimeOrPort = i > 0 && /\d/.test(trimmed[i - 1]) && /^\d/.test(after);
      if (!isScheme && !isTimeOrPort) {
        separator = ':';
      }
    } else if (trimmed[i] === '—' && trimmed[i + 1] === '—') {
      separator = '——';
    }

    if (!separator) continue;

    const lead = trimmed.slice(0, i).trim();
    const rest = trimmed.slice(i + separator.length).trim();
    if (lead.length >= 3 && lead.length <= 36 && rest.length >= 4) {
      return { lead, rest, separator };
    }
  }

  return { lead: null, rest: trimmed };
}
