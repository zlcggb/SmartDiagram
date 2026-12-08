import assert from "node:assert/strict";
import test from "node:test";
import {
  parseLearnCardPayload,
  parseSafeEChartsOption,
  splitTutorMarkdownBlocks,
  stripFollowupsForCopy,
} from "./tutorBlocks.ts";

test("splitTutorMarkdownBlocks extracts mermaid, echarts, learn-card and followups while keeping plain code fences", () => {
  const input = [
    "### 核心原理",
    "",
    "先看一段示例：",
    "",
    "```python",
    'example = """',
    "```mermaid",
    "flowchart TD",
    "A-->B",
    '"""',
    "```",
    "",
    "```mermaid",
    "flowchart LR",
    '  A["请求"] --> B["流式输出"]',
    "```",
    "",
    "```echarts",
    '{"xAxis":{"type":"category","data":["A","B"]},"yAxis":{"type":"value"},"series":[{"type":"bar","data":[10,20]}]}',
    "```",
    "",
    "```learn-card",
    '{"type":"pitfall","title":"避坑对比","items":[{"bad":"硬编码","good":"走配置","why":"解耦"}]}',
    "```",
    "",
    "```followups",
    '["追问一", "追问二", "追问三", "追问四会被截断"]',
    "```",
  ].join("\n");

  const res = splitTutorMarkdownBlocks(input, false);
  assert.deepEqual(res.followups, ["追问一", "追问二", "追问三"]);
  assert.equal(res.blocks.length, 4);
  assert.equal(res.blocks[0].kind, "markdown");
  assert.ok(res.blocks[0].content.includes("```python"));
  assert.ok(res.blocks[0].content.includes("flowchart TD"));
  assert.equal(res.blocks[1].kind, "mermaid");
  assert.equal(res.blocks[1].closed, true);
  assert.equal(res.blocks[2].kind, "echarts");
  assert.equal(res.blocks[2].closed, true);
  assert.equal(res.blocks[3].kind, "learn-card");
  assert.equal(res.blocks[3].closed, true);

  const copied = stripFollowupsForCopy(input);
  assert.ok(!copied.includes("```followups"));
  assert.ok(copied.includes("```mermaid"));
});

test("splitTutorMarkdownBlocks marks dangling special fence as closed=false during streaming", () => {
  const partial = [
    "正在讲解流程：",
    "",
    "```mermaid",
    "flowchart TD",
    "  A --> B",
  ].join("\n");

  const res = splitTutorMarkdownBlocks(partial, true);
  assert.equal(res.blocks.length, 2);
  assert.equal(res.blocks[0].kind, "markdown");
  assert.equal(res.blocks[1].kind, "mermaid");
  assert.equal(res.blocks[1].closed, false);
  assert.equal(res.followups.length, 0);
});

test("parseLearnCardPayload validates all 4 card types and rejects unsafe or out-of-bounds payloads", () => {
  const pitfall = parseLearnCardPayload(
    JSON.stringify({
      type: "pitfall",
      items: [{ bad: "A", good: "B", why: "C" }],
    }),
  );
  assert.equal(pitfall.ok, true);

  const glossary = parseLearnCardPayload(
    JSON.stringify({
      type: "glossary",
      items: [{ term: "SSE", plain: "服务器单向推送流", analogy: "像看直播字幕" }],
    }),
  );
  assert.equal(glossary.ok, true);

  const pipeline = parseLearnCardPayload(
    JSON.stringify({
      type: "pipeline",
      scenarios: [
        {
          label: "对比场景",
          input_prompt: "发送提问",
          bad: {
            title: "踩坑",
            badge: "阻塞",
            steps: [{ label: "卡住", detail: "没设超时", state: "fail" }],
            outcome: "整页无响应",
          },
          good: {
            title: "稳妥",
            badge: "可控",
            steps: [{ label: "流式", detail: "带 AbortController", state: "ok" }],
            outcome: "随时停止",
          },
        },
      ],
    }),
  );
  assert.equal(pipeline.ok, true);
  if (pipeline.ok && pipeline.data.type === "pipeline") {
    assert.equal(pipeline.data.scenarios[0].id, "tutor-sim-1");
  }

  const quizOk = parseLearnCardPayload(
    JSON.stringify({
      type: "micro_quiz",
      question: "哪个更安全？",
      options: ["A", "B", "C"],
      correct_index: 2,
      explanation: "C 更稳健",
    }),
  );
  assert.equal(quizOk.ok, true);

  const quizOutOfBounds = parseLearnCardPayload(
    JSON.stringify({
      type: "micro_quiz",
      question: "哪个更安全？",
      options: ["A", "B"],
      correct_index: 3,
      explanation: "越界",
    }),
  );
  assert.equal(quizOutOfBounds.ok, false);

  const malformed = parseLearnCardPayload("{not valid json");
  assert.equal(malformed.ok, false);
});

test("parseSafeEChartsOption strips prototype pollution, function strings, and HTML formatters", () => {
  const raw = JSON.stringify({
    title: { text: "耗时对比" },
    tooltip: {
      trigger: "axis",
      formatter: '<img src=x onerror="alert(1)">{b}: {c}',
    },
    xAxis: { type: "category", data: ["A", "B"] },
    yAxis: { type: "value" },
    series: [
      {
        type: "bar",
        data: [12, 34],
        label: { formatter: "() => alert(1)" },
      },
    ],
  }).replace(
    '"series":',
    '"__proto__":{"polluted":true},"renderItem":"bad","series":',
  );

  const res = parseSafeEChartsOption(raw);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.title, "耗时对比");
    assert.equal(Object.hasOwn(res.option, "__proto__"), false);
    assert.equal(Object.hasOwn(res.option, "renderItem"), false);
    const tooltip = res.option.tooltip as Record<string, unknown>;
    assert.equal(tooltip.formatter, undefined);
    const series = res.option.series as Array<Record<string, unknown>>;
    const label = series[0].label as Record<string, unknown>;
    assert.equal(label.formatter, undefined);
  }

  const missingSeries = parseSafeEChartsOption('{"title":{"text":"空"}}');
  assert.equal(missingSeries.ok, false);
});
