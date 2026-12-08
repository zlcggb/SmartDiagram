import { z } from "zod";
import { normalizeLearnMarkdown } from "./markdown.ts";
import type { PipelineSandboxScenario } from "./types.ts";

export type SpecialTutorBlockKind = "mermaid" | "echarts" | "learn-card";

export type TutorBlock =
  | {
      kind: "markdown";
      content: string;
    }
  | {
      kind: SpecialTutorBlockKind;
      code: string;
      closed: boolean;
    };

export interface SplitTutorContentResult {
  blocks: TutorBlock[];
  followups: string[];
}

const FENCE_LINE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const MAX_FOLLOWUPS = 3;
const MAX_FOLLOWUP_LEN = 80;
const MAX_JSON_RAW_LEN = 60_000;
const MAX_OPTION_DEPTH = 12;

const FORBIDDEN_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const UNSAFE_JS_OR_HTML_RE =
  /^\s*(?:async\s+)?function\b|=>|\bjavascript\s*:|\bvbscript\s*:|<\s*(?:script|iframe|object|embed|svg|img)\b|\bon[a-z]+\s*=/i;
const HTML_TAG_RE = /<\s*\/?[a-z][^>]*>/i;

function resolveSpecialBlockLang(
  rawLang: string,
): SpecialTutorBlockKind | "followups" | null {
  const token = rawLang.trim().toLowerCase();
  if (!token) return null;
  if (token === "mermaid") return "mermaid";
  if (token === "echarts" || token === "echarts-option") return "echarts";
  if (token === "learn-card" || token === "learncard") return "learn-card";
  if (token === "followups" || token === "followup") return "followups";
  return null;
}

function isClosingFence(
  line: string,
  fenceChar: string,
  fenceLen: number,
): boolean {
  const match = line.match(FENCE_LINE_RE);
  if (!match) return false;
  const marker = match[1];
  const rest = match[2];
  return (
    marker[0] === fenceChar &&
    marker.length >= fenceLen &&
    rest.trim() === ""
  );
}

function normalizeFollowupItems(items: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (typeof item !== "string") continue;
    const cleaned = item.replace(/\s+/g, " ").trim();
    if (!cleaned) continue;
    const clipped =
      cleaned.length > MAX_FOLLOWUP_LEN
        ? cleaned.slice(0, MAX_FOLLOWUP_LEN).trim()
        : cleaned;
    if (!clipped || seen.has(clipped)) continue;
    seen.add(clipped);
    out.push(clipped);
    if (out.length >= MAX_FOLLOWUPS) break;
  }
  return out;
}

function parseFollowupsBlock(rawContent: string): string[] {
  const trimmed = rawContent.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return normalizeFollowupItems(parsed);
      }
    } catch {
      // Fall through to line-by-line extraction if JSON is incomplete or slightly malformed
    }
  }

  const lines = trimmed
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/^(?:[-*•]|\d+[.)、])\s*/, "")
        .replace(/^["'`]+|["'`,]+$/g, "")
        .trim(),
    )
    .filter((line) => line && line !== "[" && line !== "]");

  return normalizeFollowupItems(lines);
}

/**
 * 将 AI 导师的 Markdown 输出安全拆分为普通 Markdown 块与特型可视化/交互卡片块。
 * - 普通代码围栏（python / ts / diff / bash 等）保留在 markdown 块内交给 Streamdown + Shiki 渲染
 * - 顶层 `mermaid` / `echarts` / `learn-card` 围栏单独分块，支持流式未闭合骨架占位
 * - `followups` 围栏静默抽取为推荐追问胶囊
 */
export function splitTutorMarkdownBlocks(
  raw: string,
  _isStreaming = false,
): SplitTutorContentResult {
  if (!raw) {
    return { blocks: [], followups: [] };
  }

  const normalized = raw.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const blocks: TutorBlock[] = [];
  let followups: string[] = [];

  let markdownLines: string[] = [];
  let activePlainFence: { char: string; len: number } | null = null;
  let activeSpecial: {
    kind: SpecialTutorBlockKind | "followups";
    char: string;
    len: number;
    lines: string[];
  } | null = null;

  const flushMarkdown = () => {
    if (markdownLines.length === 0) return;
    const rawMd = markdownLines.join("\n");
    markdownLines = [];
    if (!rawMd.trim()) return;
    blocks.push({
      kind: "markdown",
      content: normalizeLearnMarkdown(rawMd),
    });
  };

  for (const line of lines) {
    if (activeSpecial) {
      if (isClosingFence(line, activeSpecial.char, activeSpecial.len)) {
        const payload = activeSpecial.lines.join("\n");
        if (activeSpecial.kind === "followups") {
          const extracted = parseFollowupsBlock(payload);
          if (extracted.length > 0) {
            followups = extracted;
          }
        } else {
          blocks.push({
            kind: activeSpecial.kind,
            code: payload,
            closed: true,
          });
        }
        activeSpecial = null;
      } else {
        activeSpecial.lines.push(line);
      }
      continue;
    }

    if (activePlainFence) {
      markdownLines.push(line);
      if (isClosingFence(line, activePlainFence.char, activePlainFence.len)) {
        activePlainFence = null;
      }
      continue;
    }

    const openMatch = line.match(FENCE_LINE_RE);
    if (openMatch) {
      const marker = openMatch[1];
      const info = openMatch[2] ?? "";
      // CommonMark: backtick fences cannot contain backticks in info string
      if (!(marker[0] === "`" && info.includes("`"))) {
        const langToken = (info.trim().split(/\s+/)[0] ?? "").toLowerCase();
        const specialKind = resolveSpecialBlockLang(langToken);
        if (specialKind) {
          flushMarkdown();
          activeSpecial = {
            kind: specialKind,
            char: marker[0],
            len: marker.length,
            lines: [],
          };
          continue;
        }
        activePlainFence = {
          char: marker[0],
          len: marker.length,
        };
      }
    }

    markdownLines.push(line);
  }

  flushMarkdown();

  if (activeSpecial) {
    const payload = activeSpecial.lines.join("\n");
    if (activeSpecial.kind === "followups") {
      if (!_isStreaming) {
        const extracted = parseFollowupsBlock(payload);
        if (extracted.length > 0) {
          followups = extracted;
        }
      }
    } else {
      blocks.push({
        kind: activeSpecial.kind,
        code: payload,
        closed: false,
      });
    }
  }

  return { blocks, followups };
}

/**
 * 复制全文或存入笔记时剥离隐藏的 followups 元数据围栏，保留可读 Markdown 正文。
 */
export function stripFollowupsForCopy(raw: string): string {
  if (!raw) return "";
  const normalized = raw.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const kept: string[] = [];
  let plainFence: { char: string; len: number } | null = null;
  let inFollowups: { char: string; len: number } | null = null;

  for (const line of lines) {
    if (inFollowups) {
      if (isClosingFence(line, inFollowups.char, inFollowups.len)) {
        inFollowups = null;
      }
      continue;
    }
    if (plainFence) {
      kept.push(line);
      if (isClosingFence(line, plainFence.char, plainFence.len)) {
        plainFence = null;
      }
      continue;
    }

    const openMatch = line.match(FENCE_LINE_RE);
    if (openMatch) {
      const marker = openMatch[1];
      const info = openMatch[2] ?? "";
      if (!(marker[0] === "`" && info.includes("`"))) {
        const langToken = (info.trim().split(/\s+/)[0] ?? "").toLowerCase();
        if (langToken === "followups" || langToken === "followup") {
          inFollowups = { char: marker[0], len: marker.length };
          continue;
        }
        plainFence = { char: marker[0], len: marker.length };
      }
    }
    kept.push(line);
  }

  return kept.join("\n").trim();
}

/* ═══════════════════════════════════════════════════════════════════════════
 * Generative UI 卡片（learn-card）Zod 严格校验
 * ═══════════════════════════════════════════════════════════════════════════ */

const NonEmptyShortText = z.string().trim().min(1).max(600);

const PitfallCardSchema = z.object({
  type: z.literal("pitfall"),
  title: z.string().trim().max(120).optional(),
  items: z
    .array(
      z.object({
        bad: NonEmptyShortText,
        good: NonEmptyShortText,
        why: NonEmptyShortText,
      }),
    )
    .min(1)
    .max(5),
});

const GlossaryCardSchema = z.object({
  type: z.literal("glossary"),
  title: z.string().trim().max(120).optional(),
  items: z
    .array(
      z.object({
        term: z.string().trim().min(1).max(120),
        plain: NonEmptyShortText,
        analogy: z.string().trim().max(400).optional(),
      }),
    )
    .min(1)
    .max(6),
});

const PipelineStepSchema = z.object({
  label: z.string().trim().min(1).max(120),
  detail: z.string().trim().min(1).max(400),
  state: z.enum(["ok", "fail", "warn"]).optional(),
});

const PipelineBranchSchema = z.object({
  title: z.string().trim().min(1).max(120),
  badge: z.string().trim().min(1).max(80),
  steps: z.array(PipelineStepSchema).min(1).max(6),
  outcome: z.string().trim().min(1).max(300),
});

const PipelineCardSchema = z.object({
  type: z.literal("pipeline"),
  title: z.string().trim().max(120).optional(),
  subtitle: z.string().trim().max(240).optional(),
  scenarios: z
    .array(
      z.object({
        id: z.string().trim().max(80).optional(),
        label: z.string().trim().min(1).max(100),
        input_prompt: z.string().trim().min(1).max(300),
        bad: PipelineBranchSchema,
        good: PipelineBranchSchema,
      }),
    )
    .min(1)
    .max(3),
});

const MicroQuizCardSchema = z.object({
  type: z.literal("micro_quiz"),
  title: z.string().trim().max(120).optional(),
  question: z.string().trim().min(1).max(600),
  options: z.array(z.string().trim().min(1).max(300)).min(2).max(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(1).max(800),
});

const LearnCardUnionSchema = z
  .discriminatedUnion("type", [
    PitfallCardSchema,
    GlossaryCardSchema,
    PipelineCardSchema,
    MicroQuizCardSchema,
  ])
  .superRefine((data, ctx) => {
    if (data.type === "micro_quiz" && data.correct_index >= data.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "correct_index out of bounds",
        path: ["correct_index"],
      });
    }
  });

export type PitfallLearnCard = z.infer<typeof PitfallCardSchema>;
export type GlossaryLearnCard = z.infer<typeof GlossaryCardSchema>;
export type MicroQuizLearnCard = z.infer<typeof MicroQuizCardSchema>;
export type PipelineLearnCard = {
  type: "pipeline";
  title?: string;
  subtitle?: string;
  scenarios: PipelineSandboxScenario[];
};

export type ParsedLearnCard =
  | PitfallLearnCard
  | GlossaryLearnCard
  | PipelineLearnCard
  | MicroQuizLearnCard;

export type LearnCardParseResult =
  | { ok: true; data: ParsedLearnCard }
  | { ok: false; error: string };

export function parseLearnCardPayload(rawJson: string): LearnCardParseResult {
  const trimmed = (rawJson || "").trim();
  if (!trimmed) {
    return { ok: false, error: "卡片数据为空" };
  }
  if (trimmed.length > MAX_JSON_RAW_LEN) {
    return { ok: false, error: "卡片数据过大，已保护性降级" };
  }

  let rawParsed: unknown;
  try {
    rawParsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "交互卡片 JSON 解析失败" };
  }

  const checked = LearnCardUnionSchema.safeParse(rawParsed);
  if (!checked.success) {
    return { ok: false, error: "交互卡片结构不符合规范" };
  }

  if (checked.data.type === "pipeline") {
    const normalizedScenarios: PipelineSandboxScenario[] =
      checked.data.scenarios.map((item, idx) => ({
        id: item.id && item.id.trim() ? item.id.trim() : `tutor-sim-${idx + 1}`,
        label: item.label,
        input_prompt: item.input_prompt,
        bad: item.bad,
        good: item.good,
      }));
    return {
      ok: true,
      data: {
        type: "pipeline",
        title: checked.data.title,
        subtitle: checked.data.subtitle,
        scenarios: normalizedScenarios,
      },
    };
  }

  return { ok: true, data: checked.data };
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 安全 ECharts Option 解析与净化
 * ═══════════════════════════════════════════════════════════════════════════ */

function sanitizeEChartsValue(value: unknown, depth: number, keyName?: string): unknown {
  if (depth > MAX_OPTION_DEPTH) {
    return undefined;
  }
  if (
    value === null ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return typeof value === "number" && !Number.isFinite(value) ? null : value;
  }
  if (typeof value === "string") {
    if (UNSAFE_JS_OR_HTML_RE.test(value)) {
      return undefined;
    }
    if (keyName === "formatter" && HTML_TAG_RE.test(value)) {
      return undefined;
    }
    return value;
  }
  if (Array.isArray(value)) {
    const sanitizedArr: unknown[] = [];
    for (const entry of value) {
      const cleaned = sanitizeEChartsValue(entry, depth + 1);
      if (cleaned !== undefined) {
        sanitizedArr.push(cleaned);
      }
    }
    return sanitizedArr;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = Object.create(null);
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_OBJECT_KEYS.has(k) || k === "renderItem") {
        continue;
      }
      const cleaned = sanitizeEChartsValue(v, depth + 1, k);
      if (cleaned !== undefined) {
        Object.defineProperty(out, k, {
          value: cleaned,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      }
    }
    return { ...out };
  }
  return undefined;
}

export type SafeEChartsParseResult =
  | { ok: true; option: Record<string, unknown>; title?: string }
  | { ok: false; error: string };

export function parseSafeEChartsOption(rawJson: string): SafeEChartsParseResult {
  const trimmed = (rawJson || "").trim();
  if (!trimmed) {
    return { ok: false, error: "图表配置为空" };
  }
  if (trimmed.length > MAX_JSON_RAW_LEN) {
    return { ok: false, error: "图表配置过长，已保护性降级" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "图表 JSON 语法无效" };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "图表配置必须是 JSON 对象" };
  }

  const sanitized = sanitizeEChartsValue(parsed, 0);
  if (!sanitized || typeof sanitized !== "object" || Array.isArray(sanitized)) {
    return { ok: false, error: "图表配置净化失败" };
  }

  const option = sanitized as Record<string, unknown>;
  const series = option.series;
  const hasValidSeries =
    (Array.isArray(series) && series.length > 0) ||
    (series !== null && typeof series === "object" && !Array.isArray(series));

  if (!hasValidSeries) {
    return { ok: false, error: "缺少有效的数据系列（series）" };
  }

  // Force canvas renderer-friendly tooltip safety if tooltip exists
  let titleText: string | undefined;
  const rawTitle = option.title;
  if (Array.isArray(rawTitle) && rawTitle[0] && typeof rawTitle[0] === "object") {
    const t = (rawTitle[0] as Record<string, unknown>).text;
    if (typeof t === "string" && t.trim()) titleText = t.trim();
  } else if (rawTitle && typeof rawTitle === "object") {
    const t = (rawTitle as Record<string, unknown>).text;
    if (typeof t === "string" && t.trim()) titleText = t.trim();
  }

  return { ok: true, option, title: titleText };
}
