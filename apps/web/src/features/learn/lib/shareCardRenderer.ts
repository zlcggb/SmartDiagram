import type { DailyIssueDetail, DailyIssueItem, ProjectShareItem } from './radarTypes.ts';
import { hasAsciiControlChar, isSafeHttpUrl } from './radarTypes.ts';

export type ShareCardAspect = 'vertical' | 'square' | 'preview';

export interface ShareCardDimension {
  width: number;
  height: number;
  label: string;
}

export const SHARE_CARD_DIMENSIONS: Record<ShareCardAspect, ShareCardDimension> = {
  vertical: { width: 900, height: 1200, label: '3:4 竖图' },
  square: { width: 1080, height: 1080, label: '1:1 方图' },
  preview: { width: 1200, height: 675, label: '16:9 预览图' },
};

export interface RenderedShareCard {
  svg: string;
  width: number;
  height: number;
}

export interface StandaloneShareHtmlOptions {
  title: string;
  subtitle?: string;
  shareUrl?: string;
  filenameBase?: string;
  issueDate?: string;
}

const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif";
const FONT_MONO =
  "'SF Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

/**
 * 编辑出版风色板（参考 Diagram Design）：
 * 暖白编辑纸底 + 零阴影细标尺线 + 单焦点焦橙 (#BF4520) + WCAG >= 4.5:1 高对比墨色。
 */
const PALETTE = {
  paper: '#F5F5F2',
  paperSubtle: '#ECECE7',
  cardBg: '#FFFFFF',
  rule: '#D6D4CC',
  ruleStrong: '#B7B4AA',
  ink: '#1F2430',
  body: '#2E3545',
  muted: '#4A5568',
  accent: '#BF4520',
  accentSoft: '#FBECE7',
  accentBorder: '#E6B8A8',
  verifiedBg: '#E6F4EA',
  verifiedBorder: '#A7D7B5',
  verifiedText: '#14532D',
  unverifiedBg: '#EBEEF2',
  unverifiedBorder: '#CBD2DC',
  unverifiedText: '#3B4559',
  link: '#1E4E8C',
} as const;

function stripXmlControlChars(value: string): string {
  let result = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code !== 0x7f)
    ) {
      result += value[i]!;
    }
  }
  return result;
}

/**
 * 对插入 SVG/HTML 文本或属性的内容进行严格 XML/HTML 转义，并清除非法控制字符。
 */
export function escapeXml(value: string): string {
  return stripXmlControlChars(String(value ?? ''))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getCharUnits(ch: string): number {
  if (ch === ' ') return 0.55;
  const code = ch.codePointAt(0) ?? 0;
  if (code === 0x200d || (code >= 0xfe00 && code <= 0xfe0f)) {
    return 0;
  }
  if (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x5a) ||
    ch === 'm' ||
    ch === 'w'
  ) {
    return 1.15;
  }
  if (code >= 0x21 && code <= 0x7e) {
    return 1.05;
  }
  if (
    (code >= 0x2600 && code <= 0x27bf) ||
    (code >= 0x2b00 && code <= 0x2bff) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7af) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe10 && code <= 0xfe6f) ||
    (code >= 0xff00 && code <= 0xffef) ||
    code > 0xffff
  ) {
    return 2;
  }
  return code > 0xff ? 1.5 : 1.05;
}

const NO_LINE_START_CHARS = new Set(
  Array.from('，。、；：！？）》】”’〉」』〕〗％‰,.!?;:)]}%'),
);

function measureUnits(text: string): number {
  let total = 0;
  for (const ch of Array.from(text)) {
    total += getCharUnits(ch);
  }
  return total;
}

function isAsciiWordChar(ch: string): boolean {
  return /[A-Za-z0-9._-]/.test(ch);
}

function tokenizeForWrap(text: string): string[] {
  const tokens: string[] = [];
  const chars = Array.from(text);
  let wordBuf = '';

  const flushWord = () => {
    if (wordBuf) {
      tokens.push(wordBuf);
      wordBuf = '';
    }
  };

  for (const ch of chars) {
    if (isAsciiWordChar(ch)) {
      wordBuf += ch;
    } else if (ch === ' ') {
      flushWord();
      tokens.push(' ');
    } else {
      flushWord();
      tokens.push(ch);
    }
  }
  flushWord();
  return tokens;
}

function trimLineEndWithEllipsis(line: string, maxUnits: number): string {
  const ellipsisUnits = 1.6;
  const limit = Math.max(2, maxUnits - ellipsisUnits);
  const chars = Array.from(line.trimEnd());
  let current = '';
  let units = 0;

  for (const ch of chars) {
    const nextUnits = units + getCharUnits(ch);
    if (nextUnits > limit && current.length > 0) {
      break;
    }
    if (nextUnits > limit && current.length === 0) {
      break;
    }
    current += ch;
    units = nextUnits;
  }

  return `${current.trimEnd()}…`;
}

function splitTrailingUnitForKinsoku(line: string): { head: string; tail: string } | null {
  const trimmed = line.trimEnd();
  if (!trimmed) return null;
  const tokens = tokenizeForWrap(trimmed);
  if (tokens.length < 2) return null;
  const tail = tokens[tokens.length - 1]!;
  if (!tail.trim()) return null;
  const head = tokens.slice(0, -1).join('').trimEnd();
  if (!head) return null;
  return { head, tail };
}

/**
 * 中英文混排定宽折行：支持避头标点保护与末尾省略号截断。
 */
export function wrapTextLines(text: string, maxUnits: number, maxLines: number): string[] {
  const normalized = String(text ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized || maxLines <= 0 || maxUnits <= 0) {
    return [];
  }

  const tokens = tokenizeForWrap(normalized);
  const lines: string[] = [];
  let currentLine = '';
  let currentUnits = 0;
  let truncated = false;

  const pushCurrentLine = (): boolean => {
    const trimmed = currentLine.trimEnd();
    if (trimmed) {
      lines.push(trimmed);
    }
    currentLine = '';
    currentUnits = 0;
    return lines.length >= maxLines;
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (!currentLine && token === ' ') {
      continue;
    }

    if (!currentLine && NO_LINE_START_CHARS.has(token) && lines.length > 0) {
      const prevLine = lines[lines.length - 1]!;
      const prevUnits = measureUnits(prevLine);
      if (prevUnits + getCharUnits(token) <= maxUnits + 1.2) {
        lines[lines.length - 1] = prevLine + token;
        continue;
      }
      const split = splitTrailingUnitForKinsoku(prevLine);
      if (split && measureUnits(split.tail + token) <= maxUnits + 1e-6) {
        lines[lines.length - 1] = split.head;
        currentLine = split.tail + token;
        currentUnits = measureUnits(currentLine);
        continue;
      }
      lines[lines.length - 1] = prevLine + token;
      continue;
    }

    const tokenUnits = measureUnits(token);

    if (currentUnits + tokenUnits <= maxUnits + 1e-6) {
      currentLine += token;
      currentUnits += tokenUnits;
      continue;
    }

    if (token === ' ') {
      if (lines.length + 1 >= maxLines) {
        if (i < tokens.length - 1) {
          truncated = true;
        }
        break;
      }
      pushCurrentLine();
      continue;
    }

    if (lines.length + 1 >= maxLines) {
      if (!currentLine) {
        const chars = Array.from(token);
        for (const ch of chars) {
          const u = getCharUnits(ch);
          if (currentUnits + u > maxUnits && currentLine) break;
          currentLine += ch;
          currentUnits += u;
        }
      }
      truncated = true;
      break;
    }

    if (NO_LINE_START_CHARS.has(token) && currentLine.trim()) {
      const split = splitTrailingUnitForKinsoku(currentLine);
      if (split && measureUnits(split.tail + token) <= maxUnits + 1e-6) {
        lines.push(split.head);
        currentLine = split.tail + token;
        currentUnits = measureUnits(currentLine);
        if (lines.length >= maxLines) {
          truncated = i < tokens.length - 1;
          break;
        }
      } else {
        currentLine += token;
        currentUnits += tokenUnits;
      }
      continue;
    }

    if (currentLine.trim()) {
      if (pushCurrentLine()) {
        truncated = true;
        break;
      }
    }

    if (tokenUnits > maxUnits) {
      const chars = Array.from(token);
      for (let cIdx = 0; cIdx < chars.length; cIdx += 1) {
        const ch = chars[cIdx]!;
        const u = getCharUnits(ch);
        if (currentUnits + u > maxUnits + 1e-6 && currentLine) {
          if (lines.length + 1 >= maxLines) {
            truncated = true;
            break;
          }
          pushCurrentLine();
        }
        currentLine += ch;
        currentUnits += u;
      }
      if (truncated) break;
    } else {
      currentLine = token;
      currentUnits = tokenUnits;
    }
  }

  if (currentLine.trim() && lines.length < maxLines) {
    lines.push(currentLine.trimEnd());
  }

  if (truncated && lines.length > 0) {
    const lastIdx = lines.length - 1;
    lines[lastIdx] = trimLineEndWithEllipsis(lines[lastIdx]!, maxUnits);
  }

  return lines.slice(0, maxLines);
}

function formatStarsCompact(stars: number): string {
  const safe = Number.isFinite(stars) ? Math.max(0, stars) : 0;
  if (safe >= 1000) {
    const k = safe / 1000;
    return k >= 100 ? `${Math.round(k)}k` : `${k.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(safe));
}

function resolveGainDisplay(item: DailyIssueItem): { text: string; verified: boolean } {
  const verified = Boolean(item.gain_verified);
  const rawLabel = (item.gain_metric_label ?? '').trim();
  if (rawLabel) {
    return { text: rawLabel, verified };
  }
  if (verified && typeof item.daily_stars_gain === 'number' && Number.isFinite(item.daily_stars_gain)) {
    return { text: `GitHub Trending 日榜 +${item.daily_stars_gain.toLocaleString('en-US')}`, verified: true };
  }
  return { text: '未核实', verified: false };
}

function extractSafeRepoText(rawUrl: string, fallbackName = ''): string {
  if (isSafeHttpUrl(rawUrl)) {
    try {
      const parsed = new URL(rawUrl.trim());
      const cleanedPath = parsed.pathname.replace(/\/+$/, '');
      return `${parsed.hostname}${cleanedPath}`;
    } catch {
      // ignore
    }
  }
  return fallbackName.trim() || '开源项目';
}

function formatShareLinkText(shareUrl?: string, fallback = 'smartdiagram.ai/learn'): string {
  const candidate = (shareUrl ?? '').trim();
  if (!candidate) return fallback;
  if (isSafeHttpUrl(candidate)) {
    return candidate.replace(/^https?:\/\//i, '');
  }
  if (candidate.startsWith('/') && !candidate.startsWith('//') && !hasAsciiControlChar(candidate)) {
    return candidate;
  }
  return fallback;
}

function estimatePillWidth(text: string, fontSize: number, horizontalPadding = 14): number {
  const units = measureUnits(text);
  return Math.ceil(units * (fontSize * 0.62) + horizontalPadding * 2 + 8);
}

function renderMultilineText(
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
  attrs: {
    fontSize: number;
    fontWeight?: number | string;
    fill?: string;
    fontFamily?: string;
    letterSpacing?: string;
  },
): string {
  if (lines.length === 0) return '';
  const family = attrs.fontFamily ?? FONT_SANS;
  const weight = attrs.fontWeight ?? 400;
  const fill = attrs.fill ?? PALETTE.ink;
  const tracking = attrs.letterSpacing ? ` letter-spacing="${attrs.letterSpacing}"` : '';

  const tspans = lines
    .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`)
    .join('');

  return `<text x="${x}" y="${y}" font-family="${escapeXml(family)}" font-size="${attrs.fontSize}" font-weight="${weight}" fill="${fill}"${tracking}>${tspans}</text>`;
}

function renderBadge(
  x: number,
  y: number,
  height: number,
  label: string,
  style: {
    bg: string;
    border: string;
    color: string;
    fontSize?: number;
    fontWeight?: number;
    fontFamily?: string;
    paddingX?: number;
    radius?: number;
    maxWidth?: number;
  },
): { svg: string; width: number } {
  const fontSize = style.fontSize ?? 19;
  const paddingX = style.paddingX ?? 14;
  const radius = style.radius ?? 8;
  const rawWidth = estimatePillWidth(label, fontSize, paddingX);
  const width = style.maxWidth ? Math.min(rawWidth, style.maxWidth) : rawWidth;
  let fitted = label;
  if (style.maxWidth && rawWidth > style.maxWidth) {
    const availableUnits = Math.max(4, (width - paddingX * 2 - 4) / (fontSize * 0.62));
    fitted = trimLineEndWithEllipsis(label, availableUnits);
  }
  const textY = Math.round(y + height / 2 + fontSize * 0.35);
  const textX = Math.round(x + width / 2);

  const svg = [
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${style.bg}" stroke="${style.border}" stroke-width="1.2"/>`,
    `<text x="${textX}" y="${textY}" text-anchor="middle" font-family="${escapeXml(style.fontFamily ?? FONT_SANS)}" font-size="${fontSize}" font-weight="${style.fontWeight ?? 600}" fill="${style.color}">${escapeXml(fitted)}</text>`,
  ].join('');

  return { svg, width };
}

/**
 * 编辑纸面底色（去网格、零投影、顶部双色印刷标尺条）。
 */
function renderEditorialPaper(width: number, height: number): string {
  const focalRuleWidth = Math.round(width * 0.24);
  return [
    `<rect width="${width}" height="${height}" fill="${PALETTE.paper}"/>`,
    `<rect x="0" y="0" width="${width}" height="6" fill="${PALETTE.ink}"/>`,
    `<rect x="0" y="0" width="${focalRuleWidth}" height="6" fill="${PALETTE.accent}"/>`,
  ].join('\n  ');
}

/**
 * 零投影纯白卡片边框。
 */
function renderEditorialCard(x: number, y: number, w: number, h: number, radius = 14): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${PALETTE.cardBg}" stroke="${PALETTE.rule}" stroke-width="1.5"/>`;
}

function resolveDailyFeaturedAndRunners(issue: DailyIssueDetail): {
  featured: DailyIssueItem | null;
  runners: DailyIssueItem[];
} {
  const featured =
    issue.featured_item ??
    issue.items.find((item) => item.repo_key === issue.featured_repo_key) ??
    issue.items.find((item) => item.role === 'featured') ??
    issue.items[0] ??
    null;

  const runnerCandidates =
    issue.runner_up_items && issue.runner_up_items.length > 0
      ? issue.runner_up_items
      : issue.items.filter(
          (item) =>
            item.repo_key !== featured?.repo_key &&
            (issue.runner_up_repo_keys.includes(item.repo_key) || item.role === 'runner_up'),
        );

  const runners: DailyIssueItem[] = [];
  const seen = new Set<string>(featured ? [featured.repo_key] : []);
  for (const item of [...runnerCandidates, ...issue.items]) {
    if (seen.has(item.repo_key)) continue;
    seen.add(item.repo_key);
    runners.push(item);
    if (runners.length >= 2) break;
  }

  return { featured, runners };
}

interface FeaturedLayoutConfig {
  x: number;
  y: number;
  w: number;
  h: number;
  mode: 'vertical' | 'square' | 'preview';
}

function renderFeaturedDailyBlock(
  item: DailyIssueItem | null,
  box: FeaturedLayoutConfig,
): string {
  const { x, y, w, h, mode } = box;
  const isPreview = mode === 'preview';
  const padX = isPreview ? 24 : 28;
  const padY = isPreview ? 20 : 24;
  const innerW = w - padX * 2;
  const parts: string[] = [
    renderEditorialCard(x, y, w, h, 14),
    `<rect x="${x}" y="${y + 20}" width="6" height="${Math.min(110, h - 40)}" rx="3" fill="${PALETTE.accent}"/>`,
  ];

  if (!item) {
    parts.push(
      renderMultilineText(['暂无今日主推项目数据'], x + padX, y + padY + 32, 32, {
        fontSize: 22,
        fontWeight: 600,
        fill: PALETTE.muted,
      }),
    );
    return parts.join('\n  ');
  }

  const badgeFontSize = isPreview ? 18 : 19;
  const badgeH = isPreview ? 34 : 36;
  const badgeY = y + padY;

  const gain = resolveGainDisplay(item);
  const starText = `★ ${formatStarsCompact(item.total_stars)}`;

  const featuredStyle = {
    bg: PALETTE.accent,
    border: PALETTE.accent,
    color: '#FFFFFF',
    fontSize: badgeFontSize,
    fontWeight: 700,
    paddingX: 14,
  };
  const catStyle = {
    bg: PALETTE.accentSoft,
    border: PALETTE.accentBorder,
    color: PALETTE.accent,
    fontSize: badgeFontSize,
    fontWeight: 600,
    paddingX: 13,
    maxWidth: 220,
  };
  const starStyle = {
    bg: PALETTE.paperSubtle,
    border: PALETTE.rule,
    color: PALETTE.ink,
    fontSize: badgeFontSize,
    fontWeight: 700,
    fontFamily: FONT_MONO,
    paddingX: 13,
  };
  const gainStyle = {
    bg: gain.verified ? PALETTE.verifiedBg : PALETTE.unverifiedBg,
    border: gain.verified ? PALETTE.verifiedBorder : PALETTE.unverifiedBorder,
    color: gain.verified ? PALETTE.verifiedText : PALETTE.unverifiedText,
    fontSize: badgeFontSize,
    fontWeight: 600,
    paddingX: 13,
    maxWidth: 360,
  };

  const featuredW = estimatePillWidth('今日主推', badgeFontSize, 14);
  const catW = item.category ? Math.min(220, estimatePillWidth(item.category, badgeFontSize, 13)) : 0;
  const starW = estimatePillWidth(starText, badgeFontSize, 13);
  const gainW = Math.min(360, estimatePillWidth(gain.text, badgeFontSize, 13));

  const leftTotal = featuredW + (catW > 0 ? 10 + catW : 0);
  const rightTotal = starW + 10 + gainW;
  const splitToTwoRows = leftTotal + 16 + rightTotal > innerW;

  let cursorX = x + padX;
  const featuredBadge = renderBadge(cursorX, badgeY, badgeH, '今日主推', featuredStyle);
  parts.push(featuredBadge.svg);
  cursorX += featuredBadge.width + 10;

  if (item.category) {
    const catBadge = renderBadge(cursorX, badgeY, badgeH, item.category, catStyle);
    parts.push(catBadge.svg);
  }

  if (!splitToTwoRows) {
    const gainBadge = renderBadge(x + w - padX - gainW, badgeY, badgeH, gain.text, gainStyle);
    parts.push(gainBadge.svg);
    const starBadge = renderBadge(
      x + w - padX - gainW - 10 - starW,
      badgeY,
      badgeH,
      starText,
      starStyle,
    );
    parts.push(starBadge.svg);
  } else {
    const starBadge = renderBadge(x + w - padX - starW, badgeY, badgeH, starText, starStyle);
    parts.push(starBadge.svg);
    const row2Y = badgeY + badgeH + 8;
    const gainBadge = renderBadge(x + padX, row2Y, badgeH, gain.text, {
      ...gainStyle,
      maxWidth: innerW,
    });
    parts.push(gainBadge.svg);
  }

  // 主项目名与仓库地址+语言
  const badgeBlockH = splitToTwoRows ? badgeH * 2 + 8 : badgeH;
  const titleSize = isPreview ? 30 : mode === 'square' ? 36 : 38;
  const titleY = badgeY + badgeBlockH + (isPreview ? 38 : 44);
  const titleUnits = Math.floor(innerW / (titleSize * 0.56));
  const titleLines = wrapTextLines(item.name, titleUnits, 1);
  parts.push(
    renderMultilineText(titleLines, x + padX, titleY, titleSize + 8, {
      fontSize: titleSize,
      fontWeight: 800,
      fill: PALETTE.ink,
    }),
  );

  const repoDisplay = extractSafeRepoText(item.repo_url, item.repo_key);
  const repoWithLang = item.language ? `${repoDisplay} · ${item.language}` : repoDisplay;
  const repoFontSize = isPreview ? 18 : 19;
  const repoY = titleY + (isPreview ? 28 : 30);
  const repoLines = wrapTextLines(repoWithLang, Math.floor(innerW / (repoFontSize * 0.58)), 1);
  parts.push(
    renderMultilineText(repoLines, x + padX, repoY, 24, {
      fontSize: repoFontSize,
      fontWeight: 600,
      fill: PALETTE.link,
      fontFamily: FONT_MONO,
    }),
  );

  // 中文一句话定位
  const oneLinerSize = isPreview ? 20 : 24;
  const oneLinerLineH = isPreview ? 28 : 33;
  const oneLinerY = repoY + (isPreview ? 32 : 38);
  const oneLinerLines = wrapTextLines(
    item.one_liner || item.what_it_is,
    Math.floor(innerW / (oneLinerSize * 0.54)),
    2,
  );
  parts.push(
    renderMultilineText(oneLinerLines, x + padX, oneLinerY, oneLinerLineH, {
      fontSize: oneLinerSize,
      fontWeight: 600,
      fill: PALETTE.ink,
    }),
  );

  // 两个去套娃极简编辑栏：「解决什么」「值得试的场景」
  const afterOneLinerY =
    oneLinerY + Math.max(1, oneLinerLines.length) * oneLinerLineH + (isPreview ? 12 : 14);
  const bottomLimit = y + h - (isPreview ? 16 : 20);
  const subAvailH = Math.max(120, bottomLimit - afterOneLinerY);
  const subFontSize = isPreview ? 18 : 20;
  const subLabelSize = isPreview ? 18 : 19;
  const subLineH = isPreview ? 25 : 28;
  const slotH = Math.floor(subAvailH / 2);
  const maxSubLines = slotH >= 102 ? 2 : 1;

  const slots = [
    {
      label: '解决什么',
      dotColor: PALETTE.accent,
      text: item.solves || item.one_liner,
      slotY: afterOneLinerY,
    },
    {
      label: '值得试的场景',
      dotColor: PALETTE.link,
      text: item.try_scenario || (item.highlights?.[0] ?? ''),
      slotY: afterOneLinerY + slotH,
    },
  ];

  for (const slot of slots) {
    parts.push(
      `<line x1="${x + padX}" y1="${slot.slotY}" x2="${x + w - padX}" y2="${slot.slotY}" stroke="${PALETTE.rule}" stroke-width="1"/>`,
    );
    const labelBaseline = slot.slotY + (isPreview ? 25 : 28);
    parts.push(
      `<circle cx="${x + padX + 5}" cy="${labelBaseline - 6}" r="4.5" fill="${slot.dotColor}"/>`,
    );
    parts.push(
      `<text x="${x + padX + 18}" y="${labelBaseline}" font-family="${escapeXml(FONT_SANS)}" font-size="${subLabelSize}" font-weight="700" fill="${slot.dotColor}">${escapeXml(slot.label)}</text>`,
    );

    const bodyLines = wrapTextLines(
      slot.text || '点击进入学习中心查看完整架构解析与实战案例。',
      Math.floor(innerW / (subFontSize * 0.54)),
      maxSubLines,
    );
    parts.push(
      renderMultilineText(bodyLines, x + padX, labelBaseline + (isPreview ? 28 : 30), subLineH, {
        fontSize: subFontSize,
        fontWeight: 400,
        fill: PALETTE.body,
      }),
    );
  }

  return parts.join('\n  ');
}

/**
 * 通栏备选横卡（用于 3:4 竖图与 1:1 方图上下堆叠）及右侧紧缩卡（16:9 预览）。
 */
function renderRunnerUpCard(
  item: DailyIssueItem,
  index: number,
  box: { x: number; y: number; w: number; h: number; layout: 'wide' | 'preview-side' },
): string {
  const { x, y, w, h, layout } = box;
  const isSide = layout === 'preview-side';
  const padX = isSide ? 18 : 26;
  const padY = isSide ? 16 : 18;
  const innerW = w - padX * 2;
  const parts: string[] = [renderEditorialCard(x, y, w, h, 14)];

  const badgeFont = isSide ? 18 : 19;
  const badgeH = isSide ? 32 : 34;

  const rankBadge = renderBadge(x + padX, y + padY, badgeH, `备选 #${index + 1}`, {
    bg: PALETTE.paperSubtle,
    border: PALETTE.rule,
    color: PALETTE.ink,
    fontSize: badgeFont,
    fontWeight: 700,
    paddingX: 12,
  });
  parts.push(rankBadge.svg);

  const starText = `★ ${formatStarsCompact(item.total_stars)}`;
  const starW = estimatePillWidth(starText, badgeFont, 12);
  const gain = resolveGainDisplay(item);

  if (!isSide) {
    // 宽版通栏卡：第 1 行左「备选 #N + 方向」，右「★ Star + 日增口径」
    const gainMaxW = 360;
    const gainW = Math.min(gainMaxW, estimatePillWidth(gain.text, badgeFont, 12));
    const gainBadge = renderBadge(x + w - padX - gainW, y + padY, badgeH, gain.text, {
      bg: gain.verified ? PALETTE.verifiedBg : PALETTE.unverifiedBg,
      border: gain.verified ? PALETTE.verifiedBorder : PALETTE.unverifiedBorder,
      color: gain.verified ? PALETTE.verifiedText : PALETTE.unverifiedText,
      fontSize: badgeFont,
      fontWeight: 600,
      paddingX: 12,
      maxWidth: gainMaxW,
    });
    parts.push(gainBadge.svg);

    const starBadge = renderBadge(
      x + w - padX - gainW - 10 - starW,
      y + padY,
      badgeH,
      starText,
      {
        bg: PALETTE.paperSubtle,
        border: PALETTE.rule,
        color: PALETTE.ink,
        fontSize: badgeFont,
        fontWeight: 700,
        fontFamily: FONT_MONO,
        paddingX: 12,
      },
    );
    parts.push(starBadge.svg);

    if (item.category) {
      const catMaxW = Math.max(90, innerW - rankBadge.width - gainW - starW - 28);
      const catBadge = renderBadge(
        x + padX + rankBadge.width + 10,
        y + padY,
        badgeH,
        item.category,
        {
          bg: PALETTE.accentSoft,
          border: PALETTE.accentBorder,
          color: PALETTE.accent,
          fontSize: badgeFont,
          fontWeight: 600,
          paddingX: 11,
          maxWidth: catMaxW,
        },
      );
      parts.push(catBadge.svg);
    }

    // 第 2 行：项目名 + 语言
    const nameSize = 26;
    const nameY = y + padY + badgeH + 34;
    const nameWithLang = item.language ? `${item.name} · ${item.language}` : item.name;
    const nameLines = wrapTextLines(nameWithLang, Math.floor(innerW / (nameSize * 0.56)), 1);
    parts.push(
      renderMultilineText(nameLines, x + padX, nameY, nameSize + 6, {
        fontSize: nameSize,
        fontWeight: 800,
        fill: PALETTE.ink,
      }),
    );

    // 第 3 行：通栏清晰中文一句话用途（21px）
    const descSize = 21;
    const descLineH = 29;
    const descY = nameY + 34;
    const maxLines = h >= 168 ? 2 : 1;
    const descLines = wrapTextLines(
      item.one_liner || item.solves,
      Math.floor(innerW / (descSize * 0.54)),
      maxLines,
    );
    parts.push(
      renderMultilineText(descLines, x + padX, descY, descLineH, {
        fontSize: descSize,
        fontWeight: 400,
        fill: PALETTE.body,
      }),
    );
    return parts.join('\n  ');
  }

  // 16:9 右侧备选卡
  const starBadge = renderBadge(x + w - padX - starW, y + padY, badgeH, starText, {
    bg: PALETTE.paperSubtle,
    border: PALETTE.rule,
    color: PALETTE.ink,
    fontSize: badgeFont,
    fontWeight: 700,
    fontFamily: FONT_MONO,
    paddingX: 11,
  });
  parts.push(starBadge.svg);

  if (item.category) {
    const catMaxW = Math.max(76, innerW - rankBadge.width - starW - 14);
    const catBadge = renderBadge(
      x + padX + rankBadge.width + 8,
      y + padY,
      badgeH,
      item.category,
      {
        bg: PALETTE.accentSoft,
        border: PALETTE.accentBorder,
        color: PALETTE.accent,
        fontSize: badgeFont,
        fontWeight: 600,
        paddingX: 10,
        maxWidth: catMaxW,
      },
    );
    parts.push(catBadge.svg);
  }

  const nameSize = 23;
  const nameY = y + padY + badgeH + 30;
  const nameLines = wrapTextLines(item.name, Math.floor(innerW / (nameSize * 0.56)), 1);
  parts.push(
    renderMultilineText(nameLines, x + padX, nameY, nameSize + 6, {
      fontSize: nameSize,
      fontWeight: 800,
      fill: PALETTE.ink,
    }),
  );

  const gainY = nameY + 12;
  const gainBadge = renderBadge(x + padX, gainY, 32, gain.text, {
    bg: gain.verified ? PALETTE.verifiedBg : PALETTE.unverifiedBg,
    border: gain.verified ? PALETTE.verifiedBorder : PALETTE.unverifiedBorder,
    color: gain.verified ? PALETTE.verifiedText : PALETTE.unverifiedText,
    fontSize: 18,
    fontWeight: 600,
    paddingX: 10,
    maxWidth: innerW,
  });
  parts.push(gainBadge.svg);

  const descSize = 18;
  const descLineH = 25;
  const descY = gainY + 56;
  const maxLines = Math.max(1, Math.floor((y + h - padY - descY + 14) / descLineH));
  const descLines = wrapTextLines(
    item.one_liner || item.solves,
    Math.floor(innerW / (descSize * 0.54)),
    Math.min(2, maxLines),
  );
  parts.push(
    renderMultilineText(descLines, x + padX, descY, descLineH, {
      fontSize: descSize,
      fontWeight: 400,
      fill: PALETTE.body,
    }),
  );

  return parts.join('\n  ');
}

function renderDailyFooter(
  width: number,
  y: number,
  padX: number,
  shareUrl?: string,
  compact = false,
): string {
  const safeShareText = formatShareLinkText(shareUrl);
  const contentW = width - padX * 2;
  const methodology = '总 Star > 1,000 · 日榜与未核实不混排';
  const fullListPrefix = `完整 10 项榜单：${safeShareText}`;
  const fontSize = compact ? 18 : 19;
  const fittedFullList =
    wrapTextLines(fullListPrefix, Math.floor(contentW / (fontSize * 0.58)), 1)[0] ??
    fullListPrefix;

  if (compact) {
    return [
      `<line x1="${padX}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="${PALETTE.ruleStrong}" stroke-width="1.5"/>`,
      `<text x="${padX}" y="${y + 34}" font-family="${escapeXml(FONT_SANS)}" font-size="${fontSize}" font-weight="500" fill="${PALETTE.muted}">${escapeXml(methodology)}</text>`,
      `<text x="${width - padX}" y="${y + 34}" text-anchor="end" font-family="${escapeXml(FONT_MONO)}" font-size="${fontSize}" font-weight="600" fill="${PALETTE.link}">${escapeXml(fittedFullList)}</text>`,
    ].join('\n  ');
  }

  return [
    `<line x1="${padX}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="${PALETTE.ruleStrong}" stroke-width="1.5"/>`,
    `<text x="${padX}" y="${y + 32}" font-family="${escapeXml(FONT_SANS)}" font-size="${fontSize}" font-weight="500" fill="${PALETTE.muted}">${escapeXml(methodology)}</text>`,
    `<text x="${padX}" y="${y + 62}" font-family="${escapeXml(FONT_MONO)}" font-size="${fontSize}" font-weight="700" fill="${PALETTE.link}">${escapeXml(fittedFullList)}</text>`,
  ].join('\n  ');
}

/**
 * 渲染 AI 开源日报纯矢量 SVG 分享图（Diagram Design 编辑出版风，3:4 竖图全字号 >= 19px）。
 */
export function renderDailyShareSvg(
  issue: DailyIssueDetail,
  aspect: ShareCardAspect,
  shareUrl?: string,
): RenderedShareCard {
  const { width, height } = SHARE_CARD_DIMENSIONS[aspect];
  const { featured, runners } = resolveDailyFeaturedAndRunners(issue);
  const padX = aspect === 'square' ? 52 : 48;
  const contentW = width - padX * 2;
  const issueDateText = `期号 ${issue.issue_date || '最新一期'}`;
  const isPreview = aspect === 'preview';
  const headerFontSize = isPreview ? 18 : 19;

  const chunks: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(issue.title || 'AI 开源日报')}">`,
    renderEditorialPaper(width, height),
  ];

  // 报头区
  const headerY = isPreview ? 24 : 30;
  chunks.push(
    `<text x="${padX}" y="${headerY + 24}" font-family="${escapeXml(FONT_SANS)}" font-size="${headerFontSize}" font-weight="700" letter-spacing="0.8" fill="${PALETTE.muted}">SMARTDIAGRAM · AI 开源日报</text>`,
  );
  const dateMaxWidth = 260;
  const dateW = Math.min(dateMaxWidth, estimatePillWidth(issueDateText, headerFontSize, 14));
  const dateBadge = renderBadge(width - padX - dateW, headerY - 2, isPreview ? 34 : 36, issueDateText, {
    bg: PALETTE.cardBg,
    border: PALETTE.ruleStrong,
    color: PALETTE.ink,
    fontSize: headerFontSize,
    fontWeight: 700,
    fontFamily: FONT_MONO,
    paddingX: 14,
    maxWidth: dateMaxWidth,
  });
  chunks.push(dateBadge.svg);

  const mainTitleSize = isPreview ? 28 : aspect === 'square' ? 32 : 34;
  const mainTitleLineH = mainTitleSize + 10;
  const mainTitleLines = wrapTextLines(
    issue.title || 'AI 开源雷达精选',
    Math.floor(contentW / (mainTitleSize * 0.56)),
    aspect === 'vertical' ? 2 : 1,
  );
  const mainTitleY = headerY + (isPreview ? 58 : 70);
  chunks.push(
    renderMultilineText(mainTitleLines, padX, mainTitleY, mainTitleLineH, {
      fontSize: mainTitleSize,
      fontWeight: 800,
      fill: PALETTE.ink,
    }),
  );

  if (aspect === 'vertical') {
    chunks.push(
      `<line x1="${padX}" y1="164" x2="${width - padX}" y2="164" stroke="${PALETTE.rule}" stroke-width="1.5"/>`,
    );

    const featuredY = 178;
    const featuredH = 484;
    chunks.push(
      renderFeaturedDailyBlock(featured, {
        x: padX,
        y: featuredY,
        w: contentW,
        h: featuredH,
        mode: 'vertical',
      }),
    );

    chunks.push(
      `<text x="${padX}" y="702" font-family="${escapeXml(FONT_SANS)}" font-size="19" font-weight="700" fill="${PALETTE.muted}">备选关注 · 2 个高增长项目</text>`,
    );
    chunks.push(
      `<line x1="${padX + 258}" y1="695" x2="${width - padX}" y2="695" stroke="${PALETTE.rule}" stroke-width="1.5"/>`,
    );

    const runnerGap = 14;
    const runnerY = 720;
    const runnerH = 172;
    runners.forEach((runner, idx) => {
      chunks.push(
        renderRunnerUpCard(runner, idx, {
          x: padX,
          y: runnerY + idx * (runnerH + runnerGap),
          w: contentW,
          h: runnerH,
          layout: 'wide',
        }),
      );
    });

    chunks.push(renderDailyFooter(width, 1102, padX, shareUrl, false));
  } else if (aspect === 'square') {
    const featuredY = 132;
    const featuredH = 446;
    chunks.push(
      renderFeaturedDailyBlock(featured, {
        x: padX,
        y: featuredY,
        w: contentW,
        h: featuredH,
        mode: 'square',
      }),
    );

    chunks.push(
      `<text x="${padX}" y="608" font-family="${escapeXml(FONT_SANS)}" font-size="19" font-weight="700" fill="${PALETTE.muted}">备选关注</text>`,
    );

    const runnerGap = 12;
    const runnerY = 622;
    const runnerH = 166;
    runners.forEach((runner, idx) => {
      chunks.push(
        renderRunnerUpCard(runner, idx, {
          x: padX,
          y: runnerY + idx * (runnerH + runnerGap),
          w: contentW,
          h: runnerH,
          layout: 'wide',
        }),
      );
    });

    chunks.push(renderDailyFooter(width, 988, padX, shareUrl, false));
  } else {
    // 16:9 预览图：左主推 + 右备选上下双卡
    const bodyY = 110;
    const bodyH = 472;
    const colGap = 22;
    const leftW = 676;
    const rightW = contentW - leftW - colGap;
    chunks.push(
      renderFeaturedDailyBlock(featured, {
        x: padX,
        y: bodyY,
        w: leftW,
        h: bodyH,
        mode: 'preview',
      }),
    );

    const rightCardGap = 16;
    const rightCardH = Math.floor((bodyH - rightCardGap) / 2);
    runners.forEach((runner, idx) => {
      chunks.push(
        renderRunnerUpCard(runner, idx, {
          x: padX + leftW + colGap,
          y: bodyY + idx * (rightCardH + rightCardGap),
          w: rightW,
          h: rightCardH,
          layout: 'preview-side',
        }),
      );
    });

    chunks.push(renderDailyFooter(width, 608, padX, shareUrl, true));
  }

  chunks.push('</svg>');
  return { svg: chunks.join('\n'), width, height };
}

/**
 * 渲染团队项目分享纯矢量 SVG 卡片（编辑出版风高对比度大字版，无 foreignObject 与外部图片）。
 */
export function renderProjectShareSvg(
  share: ProjectShareItem,
  aspect: ShareCardAspect,
  shareUrl?: string,
): RenderedShareCard {
  const { width, height } = SHARE_CARD_DIMENSIONS[aspect];
  const padX = aspect === 'square' ? 56 : 48;
  const contentW = width - padX * 2;
  const isPreview = aspect === 'preview';

  const safeRepoText = share.repo_full_name?.trim() || extractSafeRepoText(share.project_url, '项目链接');
  const displaySourceLink = formatShareLinkText(
    shareUrl || (isSafeHttpUrl(share.project_url) ? share.project_url : ''),
    safeRepoText,
  );
  const authorName = share.author_name?.trim() || '团队成员';
  const authorInitial = Array.from(authorName)[0]?.toUpperCase() || 'T';

  const chunks: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(share.title || '团队项目分享')}">`,
    renderEditorialPaper(width, height),
  ];

  // Header
  const headerY = isPreview ? 26 : 36;
  const headerFontSize = isPreview ? 18 : 19;
  chunks.push(
    `<text x="${padX}" y="${headerY + 22}" font-family="${escapeXml(FONT_SANS)}" font-size="${headerFontSize}" font-weight="700" letter-spacing="0.8" fill="${PALETTE.muted}">SMARTDIAGRAM · 团队项目分享</text>`,
  );
  const repoBadgeW = Math.min(380, estimatePillWidth(safeRepoText, headerFontSize - 1, 13));
  const repoBadge = renderBadge(width - padX - repoBadgeW, headerY - 2, 34, safeRepoText, {
    bg: PALETTE.cardBg,
    border: PALETTE.ruleStrong,
    color: PALETTE.ink,
    fontSize: headerFontSize - 1,
    fontWeight: 600,
    fontFamily: FONT_MONO,
    paddingX: 13,
    maxWidth: 380,
  });
  chunks.push(repoBadge.svg);

  // 主卡片容器
  const cardY = isPreview ? 82 : 96;
  const cardH = height - cardY - (isPreview ? 74 : 96);
  const cardPad = isPreview ? 26 : 36;
  const innerW = contentW - cardPad * 2;
  chunks.push(renderEditorialCard(padX, cardY, contentW, cardH, 16));
  chunks.push(
    `<rect x="${padX}" y="${cardY + 24}" width="6" height="${Math.min(110, cardH - 48)}" rx="3" fill="${PALETTE.accent}"/>`,
  );

  // 方向与标签行
  let tagCursorX = padX + cardPad;
  const tagY = cardY + cardPad;
  const tagFontSize = isPreview ? 18 : 19;
  const tagH = 36;
  const categoryBadge = renderBadge(tagCursorX, tagY, tagH, share.category || '团队精选', {
    bg: PALETTE.accent,
    border: PALETTE.accent,
    color: '#FFFFFF',
    fontSize: tagFontSize,
    fontWeight: 700,
    paddingX: 14,
    maxWidth: 220,
  });
  chunks.push(categoryBadge.svg);
  tagCursorX += categoryBadge.width + 10;

  const tags = Array.isArray(share.tags) ? share.tags.slice(0, isPreview ? 2 : 3) : [];
  for (const tag of tags) {
    const label = `#${tag}`;
    const estW = estimatePillWidth(label, tagFontSize - 1, 12);
    if (tagCursorX + estW > padX + contentW - cardPad) break;
    const tagBadge = renderBadge(tagCursorX, tagY, tagH, label, {
      bg: PALETTE.paperSubtle,
      border: PALETTE.rule,
      color: PALETTE.body,
      fontSize: tagFontSize - 1,
      fontWeight: 600,
      paddingX: 12,
      maxWidth: 180,
    });
    chunks.push(tagBadge.svg);
    tagCursorX += tagBadge.width + 8;
  }

  // 项目大标题
  const titleSize = isPreview ? 30 : aspect === 'vertical' ? 36 : 34;
  const titleLineH = titleSize + 10;
  const titleY = tagY + (isPreview ? 74 : 84);
  const titleLines = wrapTextLines(
    share.title || '未命名推荐项目',
    Math.floor(innerW / (titleSize * 0.56)),
    2,
  );
  chunks.push(
    renderMultilineText(titleLines, padX + cardPad, titleY, titleLineH, {
      fontSize: titleSize,
      fontWeight: 800,
      fill: PALETTE.ink,
    }),
  );

  // 一句话介绍
  const oneLinerSize = isPreview ? 20 : 23;
  const oneLinerLineH = oneLinerSize + 10;
  const oneLinerY = titleY + titleLines.length * titleLineH + (isPreview ? 10 : 16);
  const oneLinerLines = wrapTextLines(
    share.one_liner || '',
    Math.floor(innerW / (oneLinerSize * 0.54)),
    isPreview ? 2 : 3,
  );
  chunks.push(
    renderMultilineText(oneLinerLines, padX + cardPad, oneLinerY, oneLinerLineH, {
      fontSize: oneLinerSize,
      fontWeight: 600,
      fill: PALETTE.body,
    }),
  );

  // 推荐理由编辑框
  const authorBarH = 62;
  const quoteTop = oneLinerY + Math.max(1, oneLinerLines.length) * oneLinerLineH + (isPreview ? 16 : 24);
  const quoteBottomLimit = cardY + cardH - cardPad - authorBarH - 16;
  const quoteH = Math.max(isPreview ? 114 : 180, quoteBottomLimit - quoteTop);

  chunks.push(
    `<rect x="${padX + cardPad}" y="${quoteTop}" width="${innerW}" height="${quoteH}" rx="12" fill="${PALETTE.paper}" stroke="${PALETTE.rule}" stroke-width="1.2"/>`,
  );
  chunks.push(
    `<rect x="${padX + cardPad}" y="${quoteTop + 16}" width="4" height="${Math.max(36, quoteH - 32)}" rx="2" fill="${PALETTE.accent}"/>`,
  );
  chunks.push(
    `<text x="${padX + cardPad + 22}" y="${quoteTop + 34}" font-family="${escapeXml(FONT_SANS)}" font-size="19" font-weight="700" fill="${PALETTE.accent}">推荐理由</text>`,
  );

  const reasonFontSize = isPreview ? 18 : 20;
  const reasonLineH = isPreview ? 26 : 30;
  const reasonMaxLines = Math.max(2, Math.floor((quoteH - 58) / reasonLineH));
  const reasonLines = wrapTextLines(
    share.why_recommend || share.one_liner || '团队内部实践验证，值得参考与复用。',
    Math.floor((innerW - 44) / (reasonFontSize * 0.54)),
    Math.min(isPreview ? 3 : 7, reasonMaxLines),
  );
  chunks.push(
    renderMultilineText(reasonLines, padX + cardPad + 22, quoteTop + 68, reasonLineH, {
      fontSize: reasonFontSize,
      fontWeight: 400,
      fill: PALETTE.ink,
    }),
  );

  // 卡片底部推荐人信息条（纯矢量头像圆圈）
  const authorY = cardY + cardH - cardPad - authorBarH;
  chunks.push(
    `<line x1="${padX + cardPad}" y1="${authorY}" x2="${padX + contentW - cardPad}" y2="${authorY}" stroke="${PALETTE.rule}" stroke-width="1.2"/>`,
  );
  const avatarCx = padX + cardPad + 20;
  const avatarCy = authorY + 38;
  chunks.push(
    `<circle cx="${avatarCx}" cy="${avatarCy}" r="19" fill="${PALETTE.accentSoft}" stroke="${PALETTE.accentBorder}" stroke-width="1.5"/>`,
  );
  chunks.push(
    `<text x="${avatarCx}" y="${avatarCy + 6}" text-anchor="middle" font-family="${escapeXml(FONT_SANS)}" font-size="18" font-weight="700" fill="${PALETTE.accent}">${escapeXml(authorInitial)}</text>`,
  );
  chunks.push(
    `<text x="${avatarCx + 30}" y="${avatarCy + 6}" font-family="${escapeXml(FONT_SANS)}" font-size="19" font-weight="600" fill="${PALETTE.ink}">推荐人：${escapeXml(authorName)}</text>`,
  );
  const metaRight = `👍 ${Math.max(0, share.likes_count || 0)} · ${safeRepoText}`;
  const fittedMeta = wrapTextLines(metaRight, 28, 1)[0] ?? metaRight;
  chunks.push(
    `<text x="${padX + contentW - cardPad}" y="${avatarCy + 6}" text-anchor="end" font-family="${escapeXml(FONT_MONO)}" font-size="18" font-weight="500" fill="${PALETTE.muted}">${escapeXml(fittedMeta)}</text>`,
  );

  // 页脚来源链接
  const footerY = height - (isPreview ? 24 : 38);
  const sourceLabel = `来源链接：${displaySourceLink}`;
  const fittedSource = wrapTextLines(sourceLabel, Math.floor(contentW / 11), 1)[0] ?? sourceLabel;
  chunks.push(
    `<text x="${padX}" y="${footerY}" font-family="${escapeXml(FONT_MONO)}" font-size="18" font-weight="700" fill="${PALETTE.link}">${escapeXml(fittedSource)}</text>`,
  );
  chunks.push(
    `<text x="${width - padX}" y="${footerY}" text-anchor="end" font-family="${escapeXml(FONT_SANS)}" font-size="18" font-weight="600" fill="${PALETTE.muted}">SmartDiagram 学习中心</text>`,
  );

  chunks.push('</svg>');
  return { svg: chunks.join('\n'), width, height };
}

function serializeSafeInlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function injectSvgAccessibleTitleDesc(
  svg: string,
  title: string,
  desc: string,
): string {
  const safeTitle = escapeXml(title || 'SmartDiagram 分享卡片');
  const safeDesc = escapeXml(desc || 'SmartDiagram 学习中心导出的独立矢量信息卡片');
  const metaTags = `<title>${safeTitle}</title><desc>${safeDesc}</desc>`;
  return svg.replace(/<svg\b([^>]*)>/i, `<svg$1>${metaTags}`);
}

/**
 * 生成可双击离线单独打开的自包含 HTML + 内联 SVG 文件（参考 Diagram Design）。
 */
export function renderStandaloneShareHtml(
  rendered: RenderedShareCard,
  options: StandaloneShareHtmlOptions,
): string {
  const titleText = stripXmlControlChars(options.title || 'SmartDiagram AI 开源日报').trim();
  const subtitleText = stripXmlControlChars(
    options.subtitle || `${rendered.width}×${rendered.height} 纯矢量自包含版`,
  ).trim();
  const issueDateText = stripXmlControlChars(options.issueDate || '').trim();
  const safeShareHref =
    options.shareUrl && isSafeHttpUrl(options.shareUrl) ? options.shareUrl.trim() : '';
  const filenameBase = stripXmlControlChars(options.filenameBase || 'smartdiagram-share')
    .replace(/[^A-Za-z0-9\u4e00-\u9fa5._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'smartdiagram-share';

  const inlineSvg = injectSvgAccessibleTitleDesc(
    rendered.svg,
    titleText,
    subtitleText,
  );

  const onlineActionHtml = safeShareHref
    ? `<a class="btn" href="${escapeXml(safeShareHref)}" target="_blank" rel="noopener noreferrer">打开在线完整榜单</a>`
    : '';

  const eyebrowLabel = issueDateText
    ? `SMARTDIAGRAM · ${escapeXml(issueDateText)}`
    : 'SMARTDIAGRAM · 学习中心';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeXml(titleText)} — SmartDiagram</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --paper: #F5F5F2;
      --surface: #FFFFFF;
      --ink: #1F2430;
      --muted: #4A5568;
      --accent: #BF4520;
      --link: #1E4E8C;
      --rule: #D6D4CC;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      background: var(--paper);
      color: var(--ink);
      min-height: 100vh;
      padding: 20px 16px 40px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }
    .toolbar {
      width: 100%;
      max-width: ${rendered.width}px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      background: var(--surface);
      border: 1.5px solid var(--rule);
      border-radius: 14px;
    }
    .meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .eyebrow {
      font-family: "SF Mono", ui-monospace, Menlo, Consolas, monospace;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--accent);
    }
    .doc-title {
      font-size: 15px;
      font-weight: 700;
      color: var(--ink);
      word-break: break-word;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 40px;
      padding: 0 14px;
      border-radius: 10px;
      border: 1.5px solid var(--rule);
      background: var(--paper);
      color: var(--ink);
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
    }
    .btn:hover { border-color: var(--ink); }
    .btn-primary {
      background: var(--ink);
      border-color: var(--ink);
      color: #FFFFFF;
    }
    .btn-primary:hover {
      background: var(--accent);
      border-color: var(--accent);
    }
    .canvas-stage {
      width: 100%;
      max-width: ${rendered.width}px;
    }
    .canvas-stage svg {
      display: block;
      width: 100%;
      height: auto;
      border: 1.5px solid var(--rule);
      border-radius: 14px;
      background: var(--paper);
    }
    @media print {
      body { padding: 0; background: #FFFFFF; }
      .toolbar { display: none !important; }
      .canvas-stage { max-width: 100%; }
      .canvas-stage svg { border: none; border-radius: 0; max-width: 100%; max-height: 98vh; margin: 0 auto; }
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="meta">
      <span class="eyebrow">${eyebrowLabel}</span>
      <h1 class="doc-title">${escapeXml(titleText)}</h1>
    </div>
    <div class="actions">
      <button type="button" class="btn btn-primary" id="save-3x-png-btn">保存 3x 高清 PNG</button>
      ${onlineActionHtml}
    </div>
  </header>
  <main class="canvas-stage" id="diagram-stage">
    ${inlineSvg}
  </main>
  <script>
    (function () {
      var btn = document.getElementById('save-3x-png-btn');
      var stage = document.getElementById('diagram-stage');
      if (!btn || !stage) return;
      var exportWidth = ${rendered.width};
      var exportHeight = ${rendered.height};
      var exportName = ${serializeSafeInlineJson(`${filenameBase}.png`)};
      btn.addEventListener('click', function () {
        var svgEl = stage.querySelector('svg');
        if (!svgEl) return;
        var svgText = new XMLSerializer().serializeToString(svgEl);
        var svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
        var url = URL.createObjectURL(svgBlob);
        var img = new Image();
        img.onload = function () {
          try {
            var canvas = document.createElement('canvas');
            canvas.width = exportWidth * 3;
            canvas.height = exportHeight * 3;
            var ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.scale(3, 3);
            ctx.drawImage(img, 0, 0, exportWidth, exportHeight);
            var link = document.createElement('a');
            link.href = canvas.toDataURL('image/png');
            link.download = exportName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          } finally {
            URL.revokeObjectURL(url);
          }
        };
        img.onerror = function () { URL.revokeObjectURL(url); };
        img.src = url;
      });
    })();
  </script>
</body>
</html>`;
}

/**
 * 浏览器端将纯矢量 SVG 转为高分 PNG Data URL（默认 3x，保证手机端小字保存清晰锐利）。
 */
export function svgToPngDataUrl(
  svg: string,
  width: number,
  height: number,
  scale = 3,
): Promise<string> {
  if (typeof document === 'undefined' || typeof Image === 'undefined' || typeof URL === 'undefined') {
    return Promise.reject(new Error('当前运行环境不支持 Canvas PNG 导出'));
  }

  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('无法创建 2D Canvas 上下文');
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve(pngDataUrl);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('SVG 转换 PNG 失败'));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('SVG 图像加载失败，无法导出 PNG'));
    };

    img.src = objectUrl;
  });
}

function ensureFilenameExtension(filename: string, ext: '.svg' | '.png' | '.html'): string {
  const cleaned = filename.trim() || `smartdiagram-share${ext}`;
  return cleaned.toLowerCase().endsWith(ext) ? cleaned : `${cleaned}${ext}`;
}

/**
 * 触发下载纯矢量 SVG 文件。
 */
export function downloadSvgFile(svg: string, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = ensureFilenameExtension(filename, '.svg');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 触发下载可单独离线打开的 HTML + SVG 文件。
 */
export function downloadHtmlFile(html: string, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = ensureFilenameExtension(filename, '.html');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 触发下载 PNG Data URL 文件。
 */
export function downloadPngFile(dataUrl: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = ensureFilenameExtension(filename, '.png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
