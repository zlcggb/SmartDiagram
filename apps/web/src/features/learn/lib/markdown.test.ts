import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCodeLanguageLabel,
  healStreamingMarkdown,
  normalizeCodeText,
  normalizeLearnMarkdown,
  tokenizeCode,
} from "./markdown.ts";

test("normalizeLearnMarkdown fixes CJK punctuation adjacent to bold delimiters", () => {
  const input1 = "**MCP（Model Context Protocol）**则解决了另一个工程痛点。";
  assert.equal(
    normalizeLearnMarkdown(input1),
    "**MCP（Model Context Protocol）** 则解决了另一个工程痛点。",
  );

  const input2 = "模型常被称为**“黑盒”**推理引擎。";
  assert.equal(
    normalizeLearnMarkdown(input2),
    "模型常被称为 **“黑盒”** 推理引擎。",
  );

  const input3 = "1. **`AGENTS.md`（通用仓库入口）**：跨工具开源约定";
  assert.equal(
    normalizeLearnMarkdown(input3),
    "1. **`AGENTS.md`（通用仓库入口）**：跨工具开源约定",
  );

  const input4 = "建议限制**`limit=20`**防止爆仓。";
  assert.equal(
    normalizeLearnMarkdown(input4),
    "建议限制 **`limit=20`** 防止爆仓。",
  );
});

test("normalizeLearnMarkdown never modifies fenced code blocks or inline code", () => {
  const input = [
    "普通文本：**Demo（示例）**说明",
    "",
    "```python",
    'pattern = "**MCP（Model Context Protocol）**则不该被改动"',
    "x = 2 ** 3",
    "```",
    "",
    "行内代码 `**原样保留**测试` 也不变。",
  ].join("\n");

  const expected = [
    "普通文本：**Demo（示例）** 说明",
    "",
    "```python",
    'pattern = "**MCP（Model Context Protocol）**则不该被改动"',
    "x = 2 ** 3",
    "```",
    "",
    "行内代码 `**原样保留**测试` 也不变。",
  ].join("\n");

  assert.equal(normalizeLearnMarkdown(input), expected);
});

test("healStreamingMarkdown closes dangling fence and trailing bold marker", () => {
  assert.equal(
    healStreamingMarkdown("```ts\nconst a = 1;"),
    "```ts\nconst a = 1;\n```",
  );
  assert.equal(
    healStreamingMarkdown("这是一个未结束的 **关键概念"),
    "这是一个未结束的 **关键概念**",
  );
});

test("normalizeCodeText strips common indentation and blank edges cleanly", () => {
  const raw = "\r\n    \n    def hello(name: str):\n\t    return f'hi {name}'\n\n  ";
  assert.equal(
    normalizeCodeText(raw),
    "def hello(name: str):\n  return f'hi {name}'",
  );
  assert.equal(formatCodeLanguageLabel("py"), "Python");
  assert.equal(formatCodeLanguageLabel("ts"), "TypeScript");
});

test("tokenizeCode highlights python, typescript, and json tokens accurately", () => {
  const pyLines = tokenizeCode(
    [
      "from pydantic import Field",
      "",
      "@tool",
      'def fetch(limit: int = 20) -> dict[str, object]:',
      '    # 返回结构化结果',
      '    return {"ok": True, "limit": limit}',
    ].join("\n"),
    "python",
  );

  assert.equal(pyLines.length, 6);
  assert.equal(pyLines[0][0].type, "keyword");
  assert.equal(pyLines[0][0].value, "from");
  assert.ok(pyLines[2].some((t) => t.type === "decorator" && t.value === "@tool"));
  assert.ok(pyLines[3].some((t) => t.type === "function" && t.value === "fetch"));
  assert.ok(pyLines[3].some((t) => t.type === "number" && t.value === "20"));
  assert.ok(pyLines[4].some((t) => t.type === "comment"));
  assert.ok(pyLines[5].some((t) => t.type === "keyword" && t.value === "True"));

  const tsLines = tokenizeCode(
    'const count: number = 3;\n// done\nexport async function run() { return "ok"; }',
    "typescript",
  );
  assert.ok(tsLines[0].some((t) => t.type === "keyword" && t.value === "const"));
  assert.ok(tsLines[0].some((t) => t.type === "type" && t.value === "number"));
  assert.ok(tsLines[1].some((t) => t.type === "comment"));
  assert.ok(tsLines[2].some((t) => t.type === "function" && t.value === "run"));
  assert.ok(tsLines[2].some((t) => t.type === "string" && t.value === '"ok"'));

  const jsonLines = tokenizeCode('{"enabled": true, "limit": 50}', "json");
  assert.ok(jsonLines[0].some((t) => t.type === "property" && t.value === '"enabled"'));
  assert.ok(jsonLines[0].some((t) => t.type === "keyword" && t.value === "true"));
  assert.ok(jsonLines[0].some((t) => t.type === "number" && t.value === "50"));
});
