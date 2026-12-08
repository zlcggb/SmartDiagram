/**
 * AI 学习路径专属 Markdown 规范化与零依赖代码语法高亮分词工具
 * 1. 修复 CommonMark 规范中 CJK 文字紧邻标点与 `**加粗**` 边界时裸露星号的问题
 * 2. 流式响应自愈：自动补全尚未闭合的代码围栏与行尾加粗标记
 * 3. 统一代码缩进规范化（dedent + CRLF 统一）与多语言 React-safe Token 分词（无 dangerouslySetInnerHTML）
 */

export type CodeTokenType =
  | "keyword"
  | "string"
  | "comment"
  | "number"
  | "type"
  | "function"
  | "property"
  | "decorator"
  | "operator"
  | "plain";

export interface CodeToken {
  type: CodeTokenType;
  value: string;
}

const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})/;
const INLINE_CODE_RE = /(`+)([^`]|[\s\S]*?[^`])\1/g;
const UNICODE_PUNCT_OR_SYMBOL_RE = /[\p{P}\p{S}`]/u;
const WORD_OR_CJK_RE = /[\p{L}\p{N}]/u;

function isPunctuationLike(ch: string | undefined): boolean {
  if (!ch) return false;
  return UNICODE_PUNCT_OR_SYMBOL_RE.test(ch);
}

function isWordOrCjk(ch: string | undefined): boolean {
  if (!ch) return false;
  return WORD_OR_CJK_RE.test(ch);
}

/**
 * 在纯文本行（不含代码围栏）中修复配对 `**...**` 的 CommonMark Flanking 边界：
 * - 先屏蔽行内反引号代码段，避免修改代码内容
 * - 对每对未转义的 `**...**` 检查外侧与内侧字符组合，按需补半角空格
 */
function normalizeInlineBoldInLine(line: string): string {
  if (!line.includes("**")) return line;

  const placeholders: string[] = [];
  const masked = line.replace(INLINE_CODE_RE, (match) => {
    const token = `\uE000${placeholders.length}\uE001`;
    placeholders.push(match);
    return token;
  });

  // 收集独立的成对 `**` 起始偏移（跳过转义 `\**` 与 `***` 及以上连续星号）
  const positions: number[] = [];
  let idx = 0;
  while (idx < masked.length) {
    if (masked[idx] === "\\") {
      idx += 2;
      continue;
    }
    if (masked[idx] === "*") {
      let run = 0;
      while (idx + run < masked.length && masked[idx + run] === "*") {
        run += 1;
      }
      if (run === 2) {
        positions.push(idx);
      }
      idx += run;
      continue;
    }
    idx += 1;
  }

  if (positions.length < 2) {
    return line;
  }

  const restoreTokenEdge = (maskedSlice: string, side: "start" | "end"): string => {
    if (!maskedSlice) return "";
    if (side === "start" && maskedSlice.startsWith("\uE000")) {
      return "`";
    }
    if (side === "end" && maskedSlice.endsWith("\uE001")) {
      return "`";
    }
    return side === "start" ? maskedSlice[0] : maskedSlice[maskedSlice.length - 1];
  };

  let out = "";
  let cursor = 0;
  const pairCount = Math.floor(positions.length / 2);

  for (let p = 0; p < pairCount; p += 1) {
    const openPos = positions[p * 2];
    const closePos = positions[p * 2 + 1];

    const prefix = masked.slice(cursor, openPos);
    const rawInner = masked.slice(openPos + 2, closePos);
    const trimmedInner = rawInner.trim();

    if (!trimmedInner) {
      out += prefix + masked.slice(openPos, closePos + 2);
      cursor = closePos + 2;
      continue;
    }

    const prevSource = prefix.length > 0 ? prefix : out;
    const charBeforeOpen = prevSource.length > 0 ? prevSource[prevSource.length - 1] : undefined;
    const firstInnerChar = restoreTokenEdge(trimmedInner, "start");
    const lastInnerChar = restoreTokenEdge(trimmedInner, "end");
    const charAfterClose = closePos + 2 < masked.length ? masked[closePos + 2] : undefined;

    const needSpaceBefore =
      isWordOrCjk(charBeforeOpen) && isPunctuationLike(firstInnerChar);
    const needSpaceAfter =
      isPunctuationLike(lastInnerChar) && isWordOrCjk(charAfterClose);

    out += prefix;
    if (needSpaceBefore) {
      out += " ";
    }
    out += `**${trimmedInner}**`;
    if (needSpaceAfter) {
      out += " ";
    }
    cursor = closePos + 2;
  }

  out += masked.slice(cursor);

  return out.replace(/\uE000(\d+)\uE001/g, (_, numStr: string) => {
    const tokenIdx = Number(numStr);
    return placeholders[tokenIdx] ?? "";
  });
}

/**
 * 规范化学习讲义与 AI 导师回答中的 Markdown 文本，
 * 完整保留代码块与行内代码原貌，同时修正 CJK 标点紧邻 `**...**` 导致的渲染失效。
 */
export function normalizeLearnMarkdown(raw: string): string {
  if (!raw) return "";
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const result: string[] = [];

  let activeFenceChar: string | null = null;
  let activeFenceLen = 0;

  for (const line of lines) {
    const fenceMatch = line.match(FENCE_OPEN_RE);
    if (activeFenceChar) {
      result.push(line);
      if (fenceMatch) {
        const marker = fenceMatch[1];
        if (
          marker[0] === activeFenceChar &&
          marker.length >= activeFenceLen &&
          line.slice(fenceMatch[0].length).trim() === ""
        ) {
          activeFenceChar = null;
          activeFenceLen = 0;
        }
      }
      continue;
    }

    if (fenceMatch) {
      activeFenceChar = fenceMatch[1][0];
      activeFenceLen = fenceMatch[1].length;
      result.push(line);
      continue;
    }

    result.push(normalizeInlineBoldInLine(line));
  }

  return result.join("\n");
}

function countUnescapedDoubleAsterisks(line: string): number {
  let count = 0;
  let i = 0;
  while (i < line.length) {
    if (line[i] === "\\") {
      i += 2;
      continue;
    }
    if (line[i] === "`") {
      const closeIdx = line.indexOf("`", i + 1);
      if (closeIdx !== -1) {
        i = closeIdx + 1;
        continue;
      }
    }
    if (line[i] === "*") {
      let run = 0;
      while (i + run < line.length && line[i + run] === "*") {
        run += 1;
      }
      if (run === 2) {
        count += 1;
      }
      i += run;
      continue;
    }
    i += 1;
  }
  return count;
}

/**
 * 流式输出期间自动补全尚未闭合的代码围栏或末尾奇数个 `**`，避免画面抖动。
 */
export function healStreamingMarkdown(raw: string): string {
  if (!raw) return "";
  const normalized = raw.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");

  let activeFenceMarker: string | null = null;
  for (const line of lines) {
    const fenceMatch = line.match(FENCE_OPEN_RE);
    if (!fenceMatch) continue;
    const marker = fenceMatch[1];
    if (!activeFenceMarker) {
      activeFenceMarker = marker;
    } else if (
      marker[0] === activeFenceMarker[0] &&
      marker.length >= activeFenceMarker.length &&
      line.slice(fenceMatch[0].length).trim() === ""
    ) {
      activeFenceMarker = null;
    }
  }

  if (activeFenceMarker) {
    return `${normalized}\n${activeFenceMarker}`;
  }

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    const isHeading = /^#{1,6}(?:\s|$)/.test(trimmed);
    const isHr = /^(?:[-*_]\s*){3,}$/.test(trimmed);
    if (!isHeading && !isHr) {
      const doubleCount = countUnescapedDoubleAsterisks(lines[i]);
      if (doubleCount % 2 === 1 && !trimmed.endsWith("**")) {
        lines[i] = `${lines[i].trimEnd()}**`;
        return lines.join("\n");
      }
    }
    break;
  }

  return normalized;
}

/**
 * 统一规范化代码片段：
 * - CRLF -> LF
 * - Tab 展开为 2 空格
 * - 去除首尾纯空行
 * - 按非空行最小公共前导空格 dedent
 */
export function normalizeCodeText(code: string): string {
  if (!code) return "";
  const rawLines = code.replace(/\r\n?/g, "\n").replace(/\t/g, "  ").split("\n");

  let start = 0;
  while (start < rawLines.length && rawLines[start].trim() === "") {
    start += 1;
  }
  let end = rawLines.length - 1;
  while (end >= start && rawLines[end].trim() === "") {
    end -= 1;
  }
  if (start > end) return "";

  const lines = rawLines.slice(start, end + 1);
  let minIndent = Number.POSITIVE_INFINITY;

  for (const line of lines) {
    if (line.trim() === "") continue;
    const indentMatch = line.match(/^ */);
    const indent = indentMatch ? indentMatch[0].length : 0;
    if (indent < minIndent) {
      minIndent = indent;
    }
    if (minIndent === 0) break;
  }

  if (!Number.isFinite(minIndent) || minIndent <= 0) {
    return lines.map((line) => line.replace(/[ \t]+$/g, "")).join("\n");
  }

  return lines
    .map((line) => (line.trim() === "" ? "" : line.slice(minIndent).replace(/[ \t]+$/g, "")))
    .join("\n");
}

export function normalizeCodeLanguage(lang?: string | null): string {
  const cleaned = (lang ?? "").trim().toLowerCase();
  if (cleaned === "py" || cleaned === "python3") return "python";
  if (cleaned === "ts") return "typescript";
  if (cleaned === "js" || cleaned === "jsx" || cleaned === "mjs") return "javascript";
  if (cleaned === "sh" || cleaned === "zsh" || cleaned === "shell") return "bash";
  if (cleaned === "yml") return "yaml";
  return cleaned || "text";
}

const LANGUAGE_LABELS: Record<string, string> = {
  python: "Python",
  typescript: "TypeScript",
  tsx: "TSX",
  javascript: "JavaScript",
  json: "JSON",
  bash: "Bash",
  sql: "SQL",
  yaml: "YAML",
  markdown: "Markdown",
  md: "Markdown",
  text: "Text",
};

export function formatCodeLanguageLabel(lang?: string | null): string {
  const norm = normalizeCodeLanguage(lang);
  return LANGUAGE_LABELS[norm] ?? norm.toUpperCase();
}

const PYTHON_KEYWORDS = new Set([
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "case",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "False",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "match",
  "None",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "True",
  "try",
  "while",
  "with",
  "yield",
]);

const PYTHON_TYPES = new Set([
  "Annotated",
  "Any",
  "AsyncGenerator",
  "AsyncIterator",
  "Awaitable",
  "BaseModel",
  "bool",
  "bytes",
  "Callable",
  "dict",
  "Dict",
  "Exception",
  "Field",
  "float",
  "frozenset",
  "int",
  "list",
  "List",
  "Literal",
  "Mapping",
  "object",
  "Optional",
  "Sequence",
  "set",
  "Set",
  "str",
  "tuple",
  "Tuple",
  "TypedDict",
  "Union",
]);

const TS_KEYWORDS = new Set([
  "as",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "from",
  "function",
  "if",
  "implements",
  "import",
  "in",
  "instanceof",
  "interface",
  "keyof",
  "let",
  "new",
  "null",
  "of",
  "private",
  "protected",
  "public",
  "readonly",
  "return",
  "satisfies",
  "static",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "type",
  "typeof",
  "undefined",
  "var",
  "void",
  "while",
]);

const TS_TYPES = new Set([
  "Array",
  "boolean",
  "Error",
  "FormData",
  "Map",
  "never",
  "number",
  "object",
  "Partial",
  "Promise",
  "React",
  "Record",
  "Response",
  "Request",
  "Set",
  "string",
  "unknown",
  "void",
]);

const BASH_KEYWORDS = new Set([
  "cat",
  "cd",
  "cp",
  "curl",
  "docker",
  "done",
  "echo",
  "elif",
  "else",
  "export",
  "fi",
  "for",
  "git",
  "grep",
  "if",
  "in",
  "mkdir",
  "mv",
  "npm",
  "npx",
  "pnpm",
  "pytest",
  "python",
  "python3",
  "rm",
  "set",
  "source",
  "then",
  "uv",
  "uvicorn",
]);

const SQL_KEYWORDS = new Set([
  "ADD",
  "ALL",
  "ALTER",
  "AND",
  "AS",
  "ASC",
  "BY",
  "COUNT",
  "CREATE",
  "DEFAULT",
  "DELETE",
  "DESC",
  "DISTINCT",
  "DROP",
  "EXISTS",
  "FROM",
  "GROUP",
  "HAVING",
  "IF",
  "IN",
  "INDEX",
  "INNER",
  "INSERT",
  "INTO",
  "IS",
  "JOIN",
  "KEY",
  "LEFT",
  "LIMIT",
  "NOT",
  "NULL",
  "ON",
  "OR",
  "ORDER",
  "PRIMARY",
  "REFERENCES",
  "SELECT",
  "SET",
  "TABLE",
  "UNIQUE",
  "UPDATE",
  "VALUES",
  "WHERE",
]);

interface TokenSpec {
  keywords: Set<string>;
  types: Set<string>;
  lineComment: string | null;
  blockComment: boolean;
  tripleQuotes: boolean;
  backtickStrings: boolean;
  decorators: boolean;
  bashMode: boolean;
  jsonMode: boolean;
  sqlMode: boolean;
}

function getTokenSpec(language: string): TokenSpec {
  const norm = normalizeCodeLanguage(language);
  if (norm === "python") {
    return {
      keywords: PYTHON_KEYWORDS,
      types: PYTHON_TYPES,
      lineComment: "#",
      blockComment: false,
      tripleQuotes: true,
      backtickStrings: false,
      decorators: true,
      bashMode: false,
      jsonMode: false,
      sqlMode: false,
    };
  }
  if (norm === "typescript" || norm === "tsx" || norm === "javascript") {
    return {
      keywords: TS_KEYWORDS,
      types: TS_TYPES,
      lineComment: "//",
      blockComment: true,
      tripleQuotes: false,
      backtickStrings: true,
      decorators: false,
      bashMode: false,
      jsonMode: false,
      sqlMode: false,
    };
  }
  if (norm === "json") {
    return {
      keywords: new Set(["true", "false", "null"]),
      types: new Set(),
      lineComment: null,
      blockComment: false,
      tripleQuotes: false,
      backtickStrings: false,
      decorators: false,
      bashMode: false,
      jsonMode: true,
      sqlMode: false,
    };
  }
  if (norm === "bash") {
    return {
      keywords: BASH_KEYWORDS,
      types: new Set(),
      lineComment: "#",
      blockComment: false,
      tripleQuotes: false,
      backtickStrings: true,
      decorators: false,
      bashMode: true,
      jsonMode: false,
      sqlMode: false,
    };
  }
  if (norm === "sql") {
    return {
      keywords: SQL_KEYWORDS,
      types: new Set(["INT", "INTEGER", "TEXT", "VARCHAR", "TIMESTAMP", "BOOLEAN", "JSON", "JSONB", "VECTOR"]),
      lineComment: "--",
      blockComment: true,
      tripleQuotes: false,
      backtickStrings: false,
      decorators: false,
      bashMode: false,
      jsonMode: false,
      sqlMode: true,
    };
  }
  if (norm === "yaml") {
    return {
      keywords: new Set(["true", "false", "null", "yes", "no"]),
      types: new Set(),
      lineComment: "#",
      blockComment: false,
      tripleQuotes: false,
      backtickStrings: false,
      decorators: false,
      bashMode: false,
      jsonMode: false,
      sqlMode: false,
    };
  }
  return {
    keywords: new Set(),
    types: new Set(),
    lineComment: "//",
    blockComment: true,
    tripleQuotes: false,
    backtickStrings: false,
    decorators: false,
    bashMode: false,
    jsonMode: false,
    sqlMode: false,
  };
}

function pushToken(lineTokens: CodeToken[], type: CodeTokenType, value: string): void {
  if (!value) return;
  const last = lineTokens[lineTokens.length - 1];
  if (last && last.type === type) {
    last.value += value;
  } else {
    lineTokens.push({ type, value });
  }
}

function splitTokensIntoLines(tokens: CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    if (!token.value.includes("\n")) {
      pushToken(lines[lines.length - 1], token.type, token.value);
      continue;
    }
    const parts = token.value.split("\n");
    for (let i = 0; i < parts.length; i += 1) {
      if (parts[i]) {
        pushToken(lines[lines.length - 1], token.type, parts[i]);
      }
      if (i < parts.length - 1) {
        lines.push([]);
      }
    }
  }
  return lines;
}

/**
 * 轻量级、零依赖多语言代码词法着色分词器，输出可直接用 React `<span>` 渲染的按行 Token 列表。
 */
export function tokenizeCode(rawCode: string, language?: string | null): CodeToken[][] {
  const code = normalizeCodeText(rawCode);
  if (!code) return [[]];

  const spec = getTokenSpec(language ?? "text");
  const tokens: CodeToken[] = [];
  const len = code.length;
  let i = 0;

  while (i < len) {
    // 1. 换行/空白原样保留
    if (code[i] === "\n" || code[i] === " " || code[i] === "\t") {
      let j = i + 1;
      while (j < len && (code[j] === "\n" || code[j] === " " || code[j] === "\t")) {
        j += 1;
      }
      pushToken(tokens, "plain", code.slice(i, j));
      i = j;
      continue;
    }

    // 2. 行注释
    if (spec.lineComment && code.startsWith(spec.lineComment, i)) {
      const nl = code.indexOf("\n", i);
      const end = nl === -1 ? len : nl;
      pushToken(tokens, "comment", code.slice(i, end));
      i = end;
      continue;
    }

    // 3. 块注释 /* ... */
    if (spec.blockComment && code.startsWith("/*", i)) {
      const close = code.indexOf("*/", i + 2);
      const end = close === -1 ? len : close + 2;
      pushToken(tokens, "comment", code.slice(i, end));
      i = end;
      continue;
    }

    // 4. Python 装饰器 @decorator
    if (spec.decorators && code[i] === "@") {
      const match = code.slice(i).match(/^@[A-Za-z_][A-Za-z0-9_.]*/);
      if (match) {
        pushToken(tokens, "decorator", match[0]);
        i += match[0].length;
        continue;
      }
    }

    // 5. Python 前缀字符串 (f"", r"", b"", fr"") 与三引号
    if (spec.tripleQuotes) {
      const prefixMatch = code.slice(i).match(/^[fFrRbBuU]{0,2}("""|''')/);
      if (prefixMatch) {
        const quote = prefixMatch[1];
        let j = i + prefixMatch[0].length;
        while (j < len) {
          if (code[j] === "\\") {
            j += 2;
            continue;
          }
          if (code.startsWith(quote, j)) {
            j += 3;
            break;
          }
          j += 1;
        }
        pushToken(tokens, "string", code.slice(i, Math.min(j, len)));
        i = Math.min(j, len);
        continue;
      }

      const strPrefixMatch = code.slice(i).match(/^[fFrRbBuU]{1,2}(["'])/);
      if (strPrefixMatch) {
        const quote = strPrefixMatch[1];
        let j = i + strPrefixMatch[0].length;
        while (j < len && code[j] !== "\n") {
          if (code[j] === "\\") {
            j += 2;
            continue;
          }
          if (code[j] === quote) {
            j += 1;
            break;
          }
          j += 1;
        }
        pushToken(tokens, "string", code.slice(i, Math.min(j, len)));
        i = Math.min(j, len);
        continue;
      }
    }

    // 6. 普通单双引号 / 反引号字符串
    if (code[i] === '"' || code[i] === "'" || (spec.backtickStrings && code[i] === "`")) {
      const quote = code[i];
      let j = i + 1;
      while (j < len) {
        if (quote !== "`" && code[j] === "\n") break;
        if (code[j] === "\\") {
          j += 2;
          continue;
        }
        if (code[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      const rawStr = code.slice(i, Math.min(j, len));
      if (spec.jsonMode && quote === '"') {
        const rest = code.slice(Math.min(j, len));
        const isJsonKey = /^\s*:/.test(rest);
        pushToken(tokens, isJsonKey ? "property" : "string", rawStr);
      } else {
        pushToken(tokens, "string", rawStr);
      }
      i = Math.min(j, len);
      continue;
    }

    // 7. Bash 变量 ($VAR / ${VAR}) 与标志 (--flag / -f)
    if (spec.bashMode) {
      if (code[i] === "$") {
        const varMatch = code.slice(i).match(/^\$(?:\{[A-Za-z_][A-Za-z0-9_]*\}|[A-Za-z_][A-Za-z0-9_]*)/);
        if (varMatch) {
          pushToken(tokens, "property", varMatch[0]);
          i += varMatch[0].length;
          continue;
        }
      }
      if (code[i] === "-" && (i === 0 || /\s/.test(code[i - 1]))) {
        const flagMatch = code.slice(i).match(/^--?[A-Za-z0-9][A-Za-z0-9_-]*/);
        if (flagMatch) {
          pushToken(tokens, "property", flagMatch[0]);
          i += flagMatch[0].length;
          continue;
        }
      }
    }

    // 8. 数字字面量
    if (/[0-9]/.test(code[i]) && (i === 0 || !/[A-Za-z0-9_]/.test(code[i - 1]))) {
      const numMatch = code.slice(i).match(/^(?:0x[0-9a-fA-F_]+|[0-9][0-9_]*(?:\.[0-9_]+)?(?:[eE][+-]?[0-9_]+)?)/);
      if (numMatch) {
        pushToken(tokens, "number", numMatch[0]);
        i += numMatch[0].length;
        continue;
      }
    }

    // 9. 标识符 / 关键字 / 类型 / 函数名 / 属性名
    if (/[A-Za-z_]/.test(code[i])) {
      const idMatch = code.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (idMatch) {
        const word = idMatch[0];
        const nextPos = i + word.length;
        const prevNonSpace = code.slice(0, i).trimEnd().slice(-1);
        const isMember = prevNonSpace === ".";
        const isCall = /^\s*\(/.test(code.slice(nextPos));

        let tokenType: CodeTokenType = "plain";
        if (spec.sqlMode) {
          const upper = word.toUpperCase();
          if (spec.keywords.has(upper)) {
            tokenType = "keyword";
          } else if (spec.types.has(upper)) {
            tokenType = "type";
          } else if (isCall) {
            tokenType = "function";
          }
        } else if (spec.keywords.has(word)) {
          tokenType = "keyword";
        } else if (spec.types.has(word)) {
          tokenType = "type";
        } else if (isCall) {
          tokenType = "function";
        } else if (isMember) {
          tokenType = "property";
        } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word) && !/^[A-Z0-9_]+$/.test(word)) {
          tokenType = "type";
        }

        pushToken(tokens, tokenType, word);
        i = nextPos;
        continue;
      }
    }

    // 10. 操作符与常见标点符号
    const opMatch = code.slice(i).match(/^(?:=>|->|===|!==|==|!=|<=|>=|\*\*|\|\||&&|[=+\-*/<>!&|%~]+)/);
    if (opMatch) {
      pushToken(tokens, "operator", opMatch[0]);
      i += opMatch[0].length;
      continue;
    }

    pushToken(tokens, "plain", code[i]);
    i += 1;
  }

  return splitTokensIntoLines(tokens);
}
