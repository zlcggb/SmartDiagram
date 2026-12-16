import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INFOGRAPHIC_TEMPLATE_PRESETS,
  compileDailyIssueToInfographicDsl,
  compileProjectShareToInfographicDsl,
  compileRadarItemCaseToInfographicDsl,
  sanitizeDslText,
} from './infographicCompiler.ts';
import type { DailyIssueDetail, DailyIssueItem, ProjectShareItem } from './radarTypes.ts';
import { isSafeHttpUrl } from './radarTypes.ts';
import {
  SHARE_CARD_DIMENSIONS,
  escapeXml,
  renderDailyShareSvg,
  renderProjectShareSvg,
  renderStandaloneShareHtml,
  wrapTextLines,
} from './shareCardRenderer.ts';

function makeDailyItem(rank: number, overrides: Partial<DailyIssueItem> = {}): DailyIssueItem {
  return {
    rank,
    repo_key: `org/project-${rank}`,
    name: `Project-${rank}`,
    repo_url: `https://github.com/org/project-${rank}`,
    category: rank === 1 ? 'AI Agent' : rank === 2 ? 'RAG 检索' : '开发工具',
    language: 'TypeScript',
    total_stars: 18400 - rank * 1200,
    daily_stars_gain: rank === 1 ? 1280 : null,
    gain_metric_label: rank === 1 ? 'GitHub Trending 日榜 +1,280' : '未核实',
    gain_verified: rank === 1,
    one_liner: `第 ${rank} 名开源项目的一句话中文简介，支持多智能体协同与实时可视化`,
    what_it_is: `项目 ${rank} 是一个面向工程落地的 AI 智能体工具包`,
    solves: `解决复杂 AI 工作流编排与上下文记忆一致性问题（项目 ${rank}）`,
    try_scenario: `适合快速搭建企业知识库问答与自动化分析流水线`,
    highlights: ['零配置接入', '流式输出'],
    use_cases: [
      {
        title: `自动化文档审校助手 ${rank}`,
        scenario: '研发文档与 PR 说明自动核查',
        workflow: '读取变更 diff → 规则引擎校验 → 输出改进建议',
        outcome: '人工评审耗时下降 45%',
      },
      {
        title: `知识库多轮检索代理 ${rank}`,
        scenario: '企业内部技术问答与引用溯源',
        workflow: '混合检索 → 证据重排 → 结构化引用回答',
        outcome: '首答准确率提升至 92%',
      },
    ],
    ai_import_prompt: `请分析项目 ${rank} 的仓库架构并总结核心能力`,
    case_output_prompt: `请基于项目 ${rank} 输出 2 个团队实战落地案例`,
    cover_image_url: null,
    cover_image_prompt: `Clean minimalist technical schematic for Project-${rank}`,
    role: rank === 1 ? 'featured' : rank <= 3 ? 'runner_up' : 'list',
    ...overrides,
  };
}

function makeSampleDailyIssue(): DailyIssueDetail {
  const items = Array.from({ length: 6 }, (_, idx) => makeDailyItem(idx + 1));
  return {
    id: 'issue-2026-12-09',
    issue_date: '2026-12-09',
    title: 'AI Agent 编排与本地推理工程工具精选',
    subtitle: '严格过滤总 Star > 1,000 且核实日榜口径的当日开源项目观察',
    summary: '本期重点关注多智能体持久化编排与高精度上下文检索工具。',
    methodology_note: '总 Star > 1,000 · 日榜与未核实不混排',
    source_mode: 'manual_import',
    featured_repo_key: items[0]!.repo_key,
    runner_up_repo_keys: [items[1]!.repo_key, items[2]!.repo_key],
    items,
    featured_item: items[0]!,
    runner_up_items: [items[1]!, items[2]!],
    created_at: '2026-12-09T02:00:00Z',
    updated_at: '2026-12-09T02:00:00Z',
  };
}

function makeSampleProjectShare(overrides: Partial<ProjectShareItem> = {}): ProjectShareItem {
  return {
    id: 'share-1',
    title: 'LangGraph Studio 实战工作台',
    one_liner: '可视化调试多智能体状态图与检查点回放的开源利器',
    project_url: 'https://github.com/langchain-ai/langgraph',
    category: 'Agent 编排',
    tags: ['LangGraph', '调试', '可观测'],
    why_recommend: '我们团队用它把复杂多步编排的断点排查耗时降低了 60%，支持实时状态回溯。',
    repo_full_name: 'langchain-ai/langgraph',
    author_name: '林小墨',
    author_avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4',
    likes_count: 18,
    liked_by_me: false,
    can_delete: true,
    pinned: false,
    created_at: '2026-12-09T01:30:00Z',
    ...overrides,
  };
}

test('escapeXml 严格转义危险 XML 字符并保留可读文字', () => {
  const raw = `<script>alert("xss")</script> & 'single'`;
  const escaped = escapeXml(raw);
  assert.equal(
    escaped,
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;single&#39;',
  );
  assert.ok(!escaped.includes('<'));
  assert.ok(!escaped.includes('>'));
});

test('renderDailyShareSvg 与 renderProjectShareSvg 严格防 XSS 且不含 foreignObject 与外部 image', () => {
  const xssPayload = `<script>alert(1)</script> & "quoted" 'test'`;
  const issue = makeSampleDailyIssue();
  issue.title = `日报标题 ${xssPayload}`;
  issue.featured_item = makeDailyItem(1, {
    name: `Agent<script>alert(1)</script>`,
    one_liner: `一句话 ${xssPayload}`,
    solves: `解决 ${xssPayload}`,
    try_scenario: `尝试 ${xssPayload}`,
  });
  issue.items[0] = issue.featured_item;

  const share = makeSampleProjectShare({
    title: `项目 ${xssPayload}`,
    one_liner: `简介 ${xssPayload}`,
    why_recommend: `理由 ${xssPayload}`,
    author_name: `作者<script>alert(1)</script>`,
  });

  const shareUrl = 'https://smartdiagram.ai/learn?tab=radar&date=2026-12-09&q=<script>';
  const dailyRendered = renderDailyShareSvg(issue, 'vertical', shareUrl);
  const projectRendered = renderProjectShareSvg(share, 'square', shareUrl);

  for (const rendered of [dailyRendered, projectRendered]) {
    assert.match(rendered.svg, /^<svg\s[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.ok(rendered.svg.endsWith('</svg>'));
    assert.ok(!/<foreignObject/i.test(rendered.svg), '禁止出现 foreignObject');
    assert.ok(!/<image[\s>]/i.test(rendered.svg), '禁止出现外部或内嵌 image 标签以防污染 Canvas');
    assert.ok(!/<script/i.test(rendered.svg), '禁止出现未转义 <script 标签');
    assert.ok(rendered.svg.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(rendered.svg.includes('&amp;'));
  }

  assert.ok(dailyRendered.svg.includes('总 Star &gt; 1,000 · 日榜与未核实不混排'));
  assert.ok(dailyRendered.svg.includes('完整 10 项榜单：'));
});

test('3 种分享图画幅尺寸输出准确 (900x1200, 1080x1080, 1200x675)', () => {
  const issue = makeSampleDailyIssue();
  const share = makeSampleProjectShare();

  const expected = {
    vertical: { width: 900, height: 1200 },
    square: { width: 1080, height: 1080 },
    preview: { width: 1200, height: 675 },
  } as const;

  for (const aspect of ['vertical', 'square', 'preview'] as const) {
    assert.equal(SHARE_CARD_DIMENSIONS[aspect].width, expected[aspect].width);
    assert.equal(SHARE_CARD_DIMENSIONS[aspect].height, expected[aspect].height);

    const daily = renderDailyShareSvg(issue, aspect, 'https://smartdiagram.ai/learn?tab=radar');
    assert.equal(daily.width, expected[aspect].width);
    assert.equal(daily.height, expected[aspect].height);
    assert.ok(daily.svg.includes(`viewBox="0 0 ${expected[aspect].width} ${expected[aspect].height}"`));

    const proj = renderProjectShareSvg(share, aspect, 'https://smartdiagram.ai/learn?tab=shares');
    assert.equal(proj.width, expected[aspect].width);
    assert.equal(proj.height, expected[aspect].height);
    assert.ok(proj.svg.includes(`viewBox="0 0 ${expected[aspect].width} ${expected[aspect].height}"`));
  }
});

test('wrapTextLines 正确处理中英文混排折行、单词边界与省略号截断', () => {
  const mixed = '支持 LangGraph Multi-Agent 状态编排与 Streaming 实时流式输出演示效果';
  const lines = wrapTextLines(mixed, 24, 2);
  assert.equal(lines.length, 2);
  assert.ok(lines[1]!.endsWith('…'));
  // 确保英文单词 LangGraph 没有在第一行中间被截成半个字母（若放不下会整体折到下一行或末行完整截断）
  assert.ok(lines[0]!.includes('LangGraph'));

  const shortLines = wrapTextLines('Hello World', 30, 3);
  assert.deepEqual(shortLines, ['Hello World']);

  const longUrlLines = wrapTextLines('https://github.com/super-long-organization/super-long-repository-name', 20, 2);
  assert.equal(longUrlLines.length, 2);
  assert.ok(longUrlLines[1]!.endsWith('…'));
  assert.equal(wrapTextLines('   \n\t  ', 20, 2).length, 0);
});

test('AntV Infographic DSL 编译对 list-* 用 lists，对 sequence-* 用 sequences，并防多行注入', () => {
  assert.deepEqual(
    INFOGRAPHIC_TEMPLATE_PRESETS.map((p) => p.id),
    ['list-grid-badge-card', 'list-column-vertical-icon-arrow', 'sequence-roadmap-vertical-simple'],
  );

  const issue = makeSampleDailyIssue();
  issue.featured_item = makeDailyItem(1, {
    name: 'Awesome\n- label injected\n  desc pwn',
    one_liner: '```yaml\n- label evil\n// comment\n支持多智能体协同',
  });
  issue.items[0] = issue.featured_item;

  const listGridDsl = compileDailyIssueToInfographicDsl(issue, 'list-grid-badge-card', 'top3');
  assert.ok(listGridDsl.startsWith('infographic list-grid-badge-card\n'));
  assert.ok(listGridDsl.includes('\n  lists\n'));
  assert.ok(!listGridDsl.includes('\n  sequences\n'));
  assert.equal(listGridDsl.match(/^\s*- label /gm)?.length, 3);
  assert.ok(!/^\s*- label injected/m.test(listGridDsl));
  assert.ok(!/^\s*desc pwn/m.test(listGridDsl));
  assert.ok(!/^\s*```/m.test(listGridDsl));
  assert.ok(!/^\s*\/\//m.test(listGridDsl));
  assert.ok(listGridDsl.includes('\ntheme light\n  palette antv'));

  const listColumnDsl = compileDailyIssueToInfographicDsl(issue, 'list-column-vertical-icon-arrow', 'top6');
  assert.ok(listColumnDsl.startsWith('infographic list-column-vertical-icon-arrow\n'));
  assert.ok(listColumnDsl.includes('\n  lists\n'));
  assert.equal(listColumnDsl.match(/^\s*- label /gm)?.length, 6);

  const seqDsl = compileDailyIssueToInfographicDsl(issue, 'sequence-roadmap-vertical-simple', 'top3');
  assert.ok(seqDsl.startsWith('infographic sequence-roadmap-vertical-simple\n'));
  assert.ok(seqDsl.includes('\n  sequences\n'));
  assert.ok(!seqDsl.includes('\n  lists\n'));
  assert.equal(seqDsl.match(/^\s*- label /gm)?.length, 3);

  // 单条团队项目分享自动展开为 3 个维度卡片
  const singleProjectDsl = compileProjectShareToInfographicDsl(
    [makeSampleProjectShare()],
    'list-grid-badge-card',
  );
  assert.ok(singleProjectDsl.startsWith('infographic list-grid-badge-card\n'));
  assert.ok(singleProjectDsl.includes('\n  lists\n'));
  assert.equal(singleProjectDsl.match(/^\s*- label /gm)?.length, 3);
  assert.ok(singleProjectDsl.includes('1. 项目概览'));
  assert.ok(singleProjectDsl.includes('2. 核心解决场景'));
  assert.ok(singleProjectDsl.includes('3. 推荐理由与地址'));

  // 多条团队项目分享（sequence-* 使用 sequences）
  const multiProjectDsl = compileProjectShareToInfographicDsl(
    [makeSampleProjectShare({ id: 's1', title: '项目 A' }), makeSampleProjectShare({ id: 's2', title: '项目 B' })],
    'sequence-roadmap-vertical-simple',
    '团队本周精选工具',
  );
  assert.ok(multiProjectDsl.startsWith('infographic sequence-roadmap-vertical-simple\n'));
  assert.ok(multiProjectDsl.includes('\n  sequences\n'));
  assert.equal(multiProjectDsl.match(/^\s*- label /gm)?.length, 2);

  assert.equal(sanitizeDslText('  -- # := hello\n\tworld  ', 20), 'hello world');
});

test('isSafeHttpUrl 放行 http/https 链接并拒绝 javascript:/data:/空字符串', () => {
  assert.equal(isSafeHttpUrl('https://github.com/langchain-ai/langgraph'), true);
  assert.equal(isSafeHttpUrl('http://localhost:5173/learn?tab=radar'), true);
  assert.equal(isSafeHttpUrl('  https://example.com/repo  '), true);

  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('JAVASCRIPT:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeHttpUrl('file:///etc/passwd'), false);
  assert.equal(isSafeHttpUrl('/learn/radar'), false);
  assert.equal(isSafeHttpUrl('//evil.example.com'), false);
  assert.equal(isSafeHttpUrl('https://'), false);
  assert.equal(isSafeHttpUrl(''), false);
  assert.equal(isSafeHttpUrl('   '), false);
  assert.equal(isSafeHttpUrl('https://github.com/a\nb'), false);
});

function extractSvgTextContents(svg: string): string[] {
  const matches = svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g);
  const results: string[] = [];
  for (const match of matches) {
    const plain = (match[1] ?? '').replace(/<[^>]+>/g, '').trim();
    if (plain) results.push(plain);
  }
  return results;
}

test('3:4 竖图与多画幅胶囊完整渲染，不出现期号/分类/语言/Star/备选误截断', () => {
  const issue = makeSampleDailyIssue();
  issue.issue_date = '2026-12-09';
  const featured = makeDailyItem(1, {
    name: 'OpenAgents Studio',
    category: 'Agent',
    language: 'Python',
    total_stars: 14200,
    daily_stars_gain: 428,
    gain_metric_label: 'GitHub Trending 日榜 +428',
    gain_verified: true,
    role: 'featured',
  });
  const runner1 = makeDailyItem(2, {
    name: 'BrowserPilot',
    category: 'Agent',
    language: 'TypeScript',
    total_stars: 54800,
    daily_stars_gain: 365,
    gain_metric_label: 'GitHub Trending 日榜 +365',
    gain_verified: true,
    role: 'runner_up',
  });
  issue.featured_repo_key = featured.repo_key;
  issue.featured_item = featured;
  issue.runner_up_repo_keys = [runner1.repo_key, issue.items[2]!.repo_key];
  issue.runner_up_items = [runner1, issue.items[2]!];
  issue.items = [featured, runner1, ...issue.items.slice(2)];

  for (const aspect of ['vertical', 'square', 'preview'] as const) {
    const rendered = renderDailyShareSvg(issue, aspect, 'https://smartdiagram.ai/learn?tab=radar');
    const textNodes = extractSvgTextContents(rendered.svg);
    const joined = textNodes.join('\n');

    assert.ok(textNodes.includes('期号 2026-12-09'), `${aspect} 应完整包含期号 2026-12-09`);
    assert.ok(textNodes.includes('今日主推'), `${aspect} 应完整包含今日主推`);
    assert.ok(textNodes.includes('Agent'), `${aspect} 应完整包含 Agent`);
    assert.ok(joined.includes('Python'), `${aspect} 应完整包含 Python`);
    assert.ok(joined.includes('14.2k'), `${aspect} 应完整包含 14.2k`);
    assert.ok(textNodes.includes('GitHub Trending 日榜 +428'), `${aspect} 应完整包含日榜 +428`);
    assert.ok(textNodes.includes('备选 #1'), `${aspect} 应完整包含备选 #1`);
    assert.ok(joined.includes('54.8k'), `${aspect} 应完整包含 54.8k`);
    assert.ok(textNodes.includes('GitHub Trending 日榜 +365'), `${aspect} 应完整包含副卡日榜 +365`);

    for (const bad of ['期号 …', 'Ap…', 'Pyt…', '备选…', '★ …']) {
      assert.ok(!joined.includes(bad), `${aspect} 不应出现误截断 "${bad}"`);
    }
  }
});

test('wrapTextLines 避头标点保护：绝不在行首出现孤立句号或逗号等标点', () => {
  const sentences = [
    '支持 LangGraph Multi-Agent 状态编排与 Streaming 实时流式输出，在长句结尾处带有中文句号。',
    '这是一句在第一行恰好写满字数之后，紧跟着逗号、顿号与末尾句号的测试长句。',
    '提供“零配置接入”与（可观测追踪）能力；同时保证多语言混排稳定性！',
    '第一行十个汉字正好放满。',
  ];

  const forbiddenStart = /^[，。、；：！？）》】”’〉」』〕〗％‰,.!?;:)]}%]/;
  const punctuationOnly = /^[，。、；：！？）》】”’〉」』〕〗％‰,.!?;:)]}%\s]+$/;

  for (const sentence of sentences) {
    for (let maxUnits = 10; maxUnits <= 28; maxUnits += 1) {
      const lines = wrapTextLines(sentence, maxUnits, 6);
      assert.ok(lines.length >= 1);
      for (const line of lines) {
        assert.ok(
          !forbiddenStart.test(line),
          `maxUnits=${maxUnits} 不应在行首出现标点: "${line}" (原句: ${sentence})`,
        );
        assert.ok(
          !punctuationOnly.test(line),
          `maxUnits=${maxUnits} 不应出现纯标点行: "${line}"`,
        );
      }
    }
  }
});

test('compileRadarItemCaseToInfographicDsl 编译单项目实战案例为合法 AntV DSL', () => {
  const item = makeDailyItem(1, {
    name: 'AgentFlow\n- label injected',
    what_it_is: '基于有向无环图的多智能体协同引擎\n// comment',
    solves: '解决复杂多工具编排与状态持久化难题',
    try_scenario: '5 分钟跑通多角色代码审查示例',
    use_cases: [
      {
        title: 'PR 自动安全审计',
        scenario: '代码合并前漏洞扫描',
        workflow: '拉取变更 → 静态分析 → 生成修复建议',
        outcome: '高危漏报下降 50%',
      },
      {
        title: '客服工单智能路由',
        scenario: '多渠道工单自动分拣',
        workflow: '意图识别 → 知识检索 → 派单回复',
        outcome: '响应时长缩短 60%',
      },
    ],
  });

  const listDsl = compileRadarItemCaseToInfographicDsl(item, 'list-grid-badge-card');
  assert.ok(listDsl.startsWith('infographic list-grid-badge-card\n'));
  assert.ok(listDsl.includes('\n  lists\n'));
  assert.ok(!listDsl.includes('\n  sequences\n'));
  assert.equal(listDsl.match(/^\s*- label /gm)?.length, 5);
  assert.ok(listDsl.includes('1. 它是什么'));
  assert.ok(listDsl.includes('2. 解决痛点'));
  assert.ok(listDsl.includes('3. 实战案例 1'));
  assert.ok(listDsl.includes('4. 实战案例 2'));
  assert.ok(listDsl.includes('5. 立即试玩'));
  assert.ok(listDsl.includes('PR 自动安全审计'));
  assert.ok(listDsl.includes('客服工单智能路由'));
  assert.ok(!/^\s*- label injected/m.test(listDsl));
  assert.ok(!/^\s*\/\//m.test(listDsl));
  assert.ok(listDsl.includes('\ntheme light\n  palette antv'));

  const singleCaseItem = makeDailyItem(2, {
    what_it_is: '',
    one_liner: '轻量级 RAG 知识检索工具',
    use_cases: [
      {
        title: '合同条款对比',
        scenario: '法务合同差异核验',
        workflow: '解析 PDF → 条款对齐 → 风险高亮',
        outcome: '审阅提效 3 倍',
      },
    ],
  });
  const seqDsl = compileRadarItemCaseToInfographicDsl(
    singleCaseItem,
    'sequence-roadmap-vertical-simple',
  );
  assert.ok(seqDsl.startsWith('infographic sequence-roadmap-vertical-simple\n'));
  assert.ok(seqDsl.includes('\n  sequences\n'));
  assert.ok(!seqDsl.includes('\n  lists\n'));
  assert.equal(seqDsl.match(/^\s*- label /gm)?.length, 4);
  assert.ok(seqDsl.includes('轻量级 RAG 知识检索工具'));
  assert.ok(seqDsl.includes('3. 实战案例 1'));
  assert.ok(seqDsl.includes('4. 立即试玩'));
});

test('3:4 竖图字号地板守卫：全图所有 font-size >= 19 且无装饰方格网', () => {
  const issue = makeSampleDailyIssue();
  const rendered = renderDailyShareSvg(issue, 'vertical', 'https://smartdiagram.ai/learn/daily/2026-12-09');
  const fontSizes = [...rendered.svg.matchAll(/font-size="([0-9]+(?:\.[0-9]+)?)"/g)].map((m) =>
    Number(m[1]),
  );
  assert.ok(fontSizes.length >= 10, '应渲染足够多的矢量文本节点');
  const minFont = Math.min(...fontSizes);
  assert.ok(minFont >= 19, `3:4 竖图最小字号应 >= 19px 保证手机保存清晰，当前最小为 ${minFont}px`);
  assert.ok(!rendered.svg.includes('sd-paper-grid'), '不应再渲染干扰阅读的方格网格背景');
  assert.ok(!/<foreignObject/i.test(rendered.svg), '禁止使用 foreignObject');
});

test('独立 HTML + SVG 导出自包含无外链、支持打印且防 XSS 闭合注入', () => {
  const issue = makeSampleDailyIssue();
  const rendered = renderDailyShareSvg(issue, 'vertical', 'https://smartdiagram.ai/learn/daily/2026-12-09');
  const xssTitle = '日报</script><img src=x onerror=alert(1)>';
  const html = renderStandaloneShareHtml(rendered, {
    title: xssTitle,
    subtitle: '独立自包含测试',
    shareUrl: 'https://smartdiagram.ai/learn/daily/2026-12-09',
    filenameBase: 'ai-radar-2026-12-09-vertical</script>',
    issueDate: '2026-12-09',
  });

  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('<svg '));
  assert.ok(html.includes('<title>'));
  assert.ok(html.includes('<desc>'));
  assert.ok(html.includes('@media print'));
  assert.ok(html.includes('save-3x-png-btn'));
  assert.ok(!html.includes('fonts.googleapis.com'), '独立 HTML 应保持离线零外部字体 CDN 依赖');
  assert.ok(!html.includes(xssTitle), '未转义的 </script><img onerror=...> 绝不允许原样出现在 HTML 中');
  assert.ok(!/<img\b/i.test(html), '独立 HTML 不应被注入任何 img 标签');
  assert.ok(html.includes('打开在线完整榜单'));
  assert.ok(html.includes('https://smartdiagram.ai/learn/daily/2026-12-09'));

  // 危险 javascript: 链接不得作为 a href 输出
  const unsafeLinkHtml = renderStandaloneShareHtml(rendered, {
    title: '安全校验',
    shareUrl: 'javascript:alert(1)',
  });
  assert.ok(!unsafeLinkHtml.includes('javascript:alert(1)'));
  assert.ok(!unsafeLinkHtml.includes('打开在线完整榜单'));
});
