export interface ThreeLiveClientValidation {
  ok: boolean;
  blocked: boolean;
  errors: string[];
  warnings: string[];
}

export type ThreeLiveSnapshotProvider = (() => Promise<Blob | null>) | null;

const MAX_THREE_LIVE_SCRIPT_BYTES = 128 * 1024;

interface BlockedPatternRule {
  label: string;
  pattern: RegExp;
}

const BLOCKED_PATTERN_RULES: readonly BlockedPatternRule[] = [
  { label: 'import()', pattern: /\bimport\s*\(/ },
  { label: 'import statement', pattern: /^\s*import(?:\s+|[{*])/m },
  { label: 'require()', pattern: /\brequire\s*\(/ },
  { label: 'fetch', pattern: /\bfetch\b/ },
  { label: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
  { label: 'WebSocket', pattern: /\bWebSocket\b/ },
  { label: 'EventSource', pattern: /\bEventSource\b/ },
  { label: 'navigator.sendBeacon', pattern: /\bnavigator\s*\.\s*sendBeacon\b/ },
  { label: 'window', pattern: /\bwindow\b/ },
  { label: 'document', pattern: /\bdocument\b/ },
  { label: 'globalThis', pattern: /\bglobalThis\b/ },
  { label: 'localStorage', pattern: /\blocalStorage\b/ },
  { label: 'sessionStorage', pattern: /\bsessionStorage\b/ },
  { label: 'indexedDB', pattern: /\bindexedDB\b/ },
  { label: 'cookie', pattern: /\bcookie\b/ },
  { label: 'eval', pattern: /\beval\b/ },
  { label: 'Function', pattern: /\bFunction\b/ },
  { label: 'setTimeout', pattern: /\bsetTimeout\b/ },
  { label: 'setInterval', pattern: /\bsetInterval\b/ },
  { label: 'Proxy', pattern: /\bProxy\b/ },
  { label: 'Reflect.construct', pattern: /\bReflect\s*\.\s*construct\b/ },
  { label: '__proto__', pattern: /__proto__/ },
  { label: 'constructor[', pattern: /\bconstructor\s*\[/ },
];

const AMBIGUOUS_GLOBAL_RULES: readonly BlockedPatternRule[] = [
  { label: 'self', pattern: /(?<![.\w$])self\b(?!\s*:)/ },
  { label: 'parent', pattern: /(?<![.\w$])parent\b(?!\s*:)/ },
  { label: 'top', pattern: /(?<![.\w$])top\b(?!\s*:)/ },
];

const JS_HEX_TYPO_SEGMENT_RE =
  /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|(?<![.\w$])0([0-9a-fA-F]{6})(?![.\w$])/g;

function repairHexLiteralTyposClient(code: string): string {
  return code.replace(JS_HEX_TYPO_SEGMENT_RE, (full, hex6?: string) => {
    if (!hex6) return full;
    if (!/[a-fA-F]/.test(hex6)) return full;
    if (/^(?:[bB][01]{5}|[oO][0-7]{5}|[eE][0-9]{5})$/.test(hex6)) return full;
    return `0x${hex6}`;
  });
}

let activeSnapshotProvider: ThreeLiveSnapshotProvider = null;

/**
 * Strip markdown fences and `<script>` / `<code>` wrapper tags around Three-Live code.
 */
export function normalizeThreeLiveCodeClient(raw: string): string {
  if (typeof raw !== 'string') return '';
  let code = raw.trim();
  if (!code) return '';

  for (let i = 0; i < 4; i += 1) {
    const prev = code;
    code = code
      .replace(/^```(?:javascript|js|three(?:-live)?|ts|typescript)?[^\n]*\r?\n?/i, '')
      .replace(/\r?\n?```\s*$/i, '')
      .trim()
      .replace(/^<script\b[^>]*>/i, '')
      .replace(/<\/script>\s*$/i, '')
      .trim()
      .replace(/^<code\b[^>]*>/i, '')
      .replace(/<\/code>\s*$/i, '')
      .trim();
    if (code === prev) break;
  }

  return repairHexLiteralTyposClient(code);
}

function stripJsComments(source: string, stripStrings = false): string {
  return source.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (match) => {
      if (match.startsWith('/')) return ' ';
      return stripStrings ? '""' : match;
    },
  );
}

/**
 * Validate Three-Live scene code against size limit and high-risk sandbox escape patterns.
 */
export function validateThreeLiveCodeClient(raw: string): ThreeLiveClientValidation {
  const normalized = normalizeThreeLiveCodeClient(raw);
  if (!normalized) {
    return {
      ok: false,
      blocked: false,
      errors: ['Three-Live 场景代码为空'],
      warnings: [],
    };
  }

  const byteLength = new TextEncoder().encode(normalized).length;
  if (byteLength > MAX_THREE_LIVE_SCRIPT_BYTES) {
    return {
      ok: false,
      blocked: true,
      errors: [`Three-Live 脚本体积 (${byteLength} bytes) 超过 128KB 安全上限`],
      warnings: [],
    };
  }

  const inspected = stripJsComments(normalized, false);
  const codeOnly = stripJsComments(normalized, true);
  const errors: string[] = [];

  for (const rule of BLOCKED_PATTERN_RULES) {
    if (rule.pattern.test(inspected)) {
      errors.push(`检测到高危禁止API或模式: ${rule.label}`);
    }
  }
  for (const rule of AMBIGUOUS_GLOBAL_RULES) {
    if (rule.pattern.test(codeOnly)) {
      errors.push(`检测到高危禁止API或模式: ${rule.label}`);
    }
  }

  if (errors.length > 0) {
    return {
      ok: false,
      blocked: true,
      errors,
      warnings: [],
    };
  }

  return {
    ok: true,
    blocked: false,
    errors: [],
    warnings: [],
  };
}

/**
 * Register or clear the active Three-Live canvas PNG snapshot provider.
 */
export function registerThreeLiveSnapshotProvider(provider: ThreeLiveSnapshotProvider): void {
  activeSnapshotProvider = provider;
}

/**
 * Capture a PNG Blob from the currently mounted Three-Live viewport, if available.
 */
export async function captureThreeLiveSnapshot(): Promise<Blob | null> {
  if (!activeSnapshotProvider) return null;
  return activeSnapshotProvider();
}
