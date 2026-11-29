import assert from 'node:assert/strict';
import test from 'node:test';
import {
  healStreamingMarkdown,
  parseInline,
  renderMarkdown,
  tryRenderAsciiBoxGrid,
  tryRenderFlowFence,
  tryRenderLadderFence,
} from './markdown.ts';

test('4 列 Amy Edmondson 模型 ASCII 框图应升维为 sm:grid-cols-2 响应式卡片网格', () => {
  const md = [
    '```',
    '+----------------------------------------------------------------------------------------------------+',
    '|                             卓越管理效能跃迁框架 (Amy Edmondson 模型)                              |',
    '+------------------------+------------------------+------------------------+-------------------------+',
    '| 1. 认知降载            | 2. 心理安全            | 3. 坦诚表达            | 4. 感恩闭环             |',
    '| Stop Overthinking      | Psychological Safety   | Direct Feedback        | Gratitude Loop          |',
    '+------------------------+------------------------+------------------------+-------------------------+',
    '| • 剥离无效内耗         | • 降低表达成本         | • 对事不对人           | • 确认正向反馈          |',
    '| • 聚焦核心决策         | • 鼓励暴露风险         | • 清晰传递期待         | • 强化团队信任          |',
    '| • 建立问题清单         |                        | • 及时复盘对齐         | • 沉淀协作仪式感        |',
    '+------------------------+------------------------+------------------------+-------------------------+',
    '| 注：适用于高不确定性下的组织协作升级                                                               |',
    '+----------------------------------------------------------------------------------------------------+',
    '```',
  ].join('\n');

  const html = renderMarkdown(md);

  assert.match(html, /not-prose my-4 rounded-2xl/);
  assert.match(html, /sm:grid-cols-2/);
  assert.doesNotMatch(html, /sm:grid-cols-3/);
  assert.doesNotMatch(html, /\+---/);
  assert.doesNotMatch(html, /<pre\b/);

  // 总标题、4 列标题与徽章、副标题、多行要点、底部注释条均完整保留
  assert.match(html, /卓越管理效能跃迁框架 \(Amy Edmondson 模型\)/);
  assert.match(html, />1<\/span>/);
  assert.match(html, /认知降载/);
  assert.match(html, /Stop Overthinking/);
  assert.match(html, /心理安全/);
  assert.match(html, /Psychological Safety/);
  assert.match(html, /坦诚表达/);
  assert.match(html, /Direct Feedback/);
  assert.match(html, /感恩闭环/);
  assert.match(html, /Gratitude Loop/);
  assert.match(html, /剥离无效内耗/);
  assert.match(html, /鼓励暴露风险/);
  assert.match(html, /及时复盘对齐/);
  assert.match(html, /沉淀协作仪式感/);
  assert.match(html, /注：适用于高不确定性下的组织协作升级/);
});

test('3 列 Unicode 框线图应使用 sm:grid-cols-3 并正确拆分序号徽章', () => {
  const code = [
    '┌──────────────────┬──────────────────┬──────────────────┐',
    '│ ① 认知降载       │ ② 心理安全       │ ③ 感恩闭环       │',
    '├──────────────────┼──────────────────┼──────────────────┤',
    '│ - 剥离无效内耗   │ - 鼓励暴露风险   │ - 及时正向确认   │',
    '│ - 聚焦核心决策   │ - 允许安全试错   │ - 闭环团队激励   │',
    '└──────────────────┴──────────────────┴──────────────────┘',
  ].join('\n');

  const html = tryRenderAsciiBoxGrid(code);
  assert.ok(html);
  assert.match(html, /sm:grid-cols-3/);
  assert.match(html, />①<\/span>/);
  assert.match(html, /允许安全试错/);
  assert.doesNotMatch(html, /┌───/);
});

test('3 行感恩闭环 --> 映射应渲染为纵向递进阶梯卡片而非横排流程或 pre', () => {
  const md = [
    '```',
    '[Level 1: Routine Task]    -->  "Thank you."           (日常协同的确定性确认)',
    '[Level 2: High Effort]     -->  "I appreciate it."     (高强度付出的认可)',
    '[Level 3: Deep Impact]     -->  "That really helped."  (深层影响的价值锚定)',
    '```',
  ].join('\n');

  // 确认 tryRenderFlowFence 不会误吃 2+ 行的单箭头映射
  assert.equal(
    tryRenderFlowFence(
      [
        '[Level 1: Routine Task]    -->  "Thank you."           (日常协同的确定性确认)',
        '[Level 2: High Effort]     -->  "I appreciate it."     (高强度付出的认可)',
        '[Level 3: Deep Impact]     -->  "That really helped."  (深层影响的价值锚定)',
      ].join('\n'),
    ),
    null,
  );

  const html = renderMarkdown(md);
  assert.match(html, /not-prose my-4 space-y-2 rounded-2xl/);
  assert.doesNotMatch(html, /flex-nowrap/);
  assert.doesNotMatch(html, /<pre\b/);
  assert.match(html, /Level 1/);
  assert.match(html, /Routine Task/);
  assert.match(html, /&quot;Thank you\.&quot;/);
  assert.match(html, /日常协同的确定性确认/);
  assert.match(html, /Level 2/);
  assert.match(html, /I appreciate it\./);
  assert.match(html, /Level 3/);
  assert.match(html, /深层影响的价值锚定/);
});

test('原有单行横排流程与第 2 行括号副标题仍保持横向步骤卡片渲染', () => {
  const md = [
    '```',
    '[阶段一：认知卸载] -> [阶段二：精力剪裁] -> [阶段三：系统聚能]',
    '(清理高频待办) (剔除伪需求) (构建自动化流程)',
    '```',
  ].join('\n');

  assert.equal(
    tryRenderLadderFence(
      [
        '[阶段一：认知卸载] -> [阶段二：精力剪裁] -> [阶段三：系统聚能]',
        '(清理高频待办) (剔除伪需求) (构建自动化流程)',
      ].join('\n'),
    ),
    null,
  );

  const html = renderMarkdown(md);
  assert.match(html, /flex flex-nowrap items-stretch/);
  assert.match(html, /阶段一/);
  assert.match(html, /认知卸载/);
  assert.match(html, /清理高频待办/);
  assert.match(html, /阶段二/);
  assert.match(html, /精力剪裁/);
  assert.match(html, /剔除伪需求/);
  assert.match(html, /阶段三/);
  assert.match(html, /系统聚能/);
  assert.match(html, /构建自动化流程/);
});

test('反引号包裹的时间戳应抢救为 timestamp-pill 按钮且不误伤普通行内代码', () => {
  const html = parseInline(
    '关键片段 `[01:36]`、开场 `[00:00]`、区间 `[01:10-02:30]`、普通代码 `const a = 1` 与混杂文本 `time [01:36] end` 以及裸时间戳 [02:05]',
  );

  assert.match(html, /class="timestamp-pill" data-seek-seconds="96" title="点击跳转至视频 01:36">▶ 01:36<\/button>/);
  assert.match(html, /class="timestamp-pill" data-seek-seconds="0" title="点击跳转至视频 00:00">▶ 00:00<\/button>/);
  assert.match(html, /class="timestamp-pill" data-seek-seconds="70" title="点击跳转至视频 01:10">▶ 01:10-02:30<\/button>/);
  assert.match(html, /class="timestamp-pill" data-seek-seconds="125" title="点击跳转至视频 02:05">▶ 02:05<\/button>/);
  assert.match(html, /<code[^>]*>const a = 1<\/code>/);
  assert.match(html, /<code[^>]*>time \[01:36\] end<\/code>/);
});

test('流式未闭合加粗自愈应安全补全且不误伤特殊行与合法格式', () => {
  const singleUnclosed = renderMarkdown('核心结论：**未闭合重点');
  assert.match(singleUnclosed, /<strong[^>]*>未闭合重点<\/strong>/);
  assert.doesNotMatch(singleUnclosed, /\*\*未闭合重点/);

  const mixedUnclosed = renderMarkdown('先看 **已闭合部分**，再看 **末尾截断重点');
  assert.match(mixedUnclosed, /<strong[^>]*>已闭合部分<\/strong>/);
  assert.match(mixedUnclosed, /<strong[^>]*>末尾截断重点<\/strong>/);

  // 末尾本身刚吐出 ** 时不补，避免变成 ****
  assert.equal(healStreamingMarkdown('正在输出 **'), '正在输出 **');

  // 避免把 *** 和 \** 误计数
  assert.equal(healStreamingMarkdown('包含 ***粗斜体*** 与 \\**字面星号'), '包含 ***粗斜体*** 与 \\**字面星号');
  assert.equal(
    healStreamingMarkdown('包含 ***粗斜体*** 与 **未闭合'),
    '包含 ***粗斜体*** 与 **未闭合**',
  );

  // 跳过标题、分隔线、表头分隔线、代码块围栏与未闭合围栏内部
  assert.equal(healStreamingMarkdown('## **标题未闭合'), '## **标题未闭合');
  assert.equal(healStreamingMarkdown('***'), '***');
  assert.equal(healStreamingMarkdown('| :--- | :---: |'), '| :--- | :---: |');
  assert.equal(healStreamingMarkdown('```py\nx = a ** 2\n```'), '```py\nx = a ** 2\n```');
  assert.equal(healStreamingMarkdown('```py\nx = a ** 2'), '```py\nx = a ** 2\n```');
});

test('单星号长英文引语与带引号文本应渲染为清爽斜体，短概念与引导标签保持原样', () => {
  const quoteHtml = parseInline('*“I don\'t know and you guys got to help me”*');
  assert.match(quoteHtml, /<em class="italic text-slate-700">“I don&#39;t know and you guys got to help me”<\/em>/);
  assert.doesNotMatch(quoteHtml, /bg-amber-500\/10/);

  const shortQuotedHtml = parseInline('*"关键引语"*');
  assert.match(shortQuotedHtml, /<em class="italic text-slate-700">&quot;关键引语&quot;<\/em>/);
  assert.doesNotMatch(shortQuotedHtml, /bg-amber-500\/10/);

  const shortConceptHtml = parseInline('打开 *免打扰* 模式');
  assert.match(shortConceptHtml, /<span class="rounded bg-amber-500\/10[^>]*>免打扰<\/span>/);

  const badgeHtml = parseInline('*话术示范*：直接表达感谢');
  assert.match(badgeHtml, /💬 话术示范<\/span>/);
});

test('XSS 防护：框图、阶梯与反引号时间戳注入脚本与事件标签均应被完整转义', () => {
  const xssBox = [
    '```',
    '+------------------------------------+------------------------------------+',
    '| <script>alert(1)</script>          | <img src=x onerror=alert(1)>       |',
    '+------------------------------------+------------------------------------+',
    '| • <svg onload=alert(1)>            | • [01:36] <script>xss</script>     |',
    '+------------------------------------+------------------------------------+',
    '```',
  ].join('\n');

  const xssLadder = [
    '```',
    '[Level 1: <script>alert(1)</script>] --> "<img src=x onerror=alert(1)>" (<svg onload=alert(1)>)',
    '[Level 2: Normal] --> "Safe" (说明)',
    '```',
  ].join('\n');

  const boxHtml = renderMarkdown(xssBox);
  const ladderHtml = renderMarkdown(xssLadder);
  const inlineHtml = parseInline('`[01:36]<script>alert(1)</script>` `[01:36]`');

  for (const out of [boxHtml, ladderHtml, inlineHtml]) {
    assert.doesNotMatch(out, /<script\b/i);
    assert.doesNotMatch(out, /<img\b/i);
    assert.doesNotMatch(out, /<svg\b[^>]*onload/i);
  }
  assert.match(boxHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(boxHtml, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(ladderHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(inlineHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(inlineHtml, /data-seek-seconds="96"/);
});

test('无语言围栏块兜底：含对齐特征使用 whitespace-pre font-mono，普通总结框保持 whitespace-pre-wrap font-sans', () => {
  const alignedMd = [
    '```',
    '指标名称        当前值        目标值',
    '响应耗时        120ms         50ms',
    '```',
  ].join('\n');
  const plainMd = ['```', '第一条核心总结说明', '第二条补充建议内容', '```'].join('\n');

  const alignedHtml = renderMarkdown(alignedMd);
  const plainHtml = renderMarkdown(plainMd);

  assert.match(alignedHtml, /<pre class="whitespace-pre font-mono text-\[12px\] leading-relaxed">/);
  assert.match(plainHtml, /<pre class="whitespace-pre-wrap font-sans">/);
});
