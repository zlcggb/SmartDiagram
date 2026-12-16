import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseStructuredCopy,
  splitEditorialHeadline,
  splitLeadListItem,
  tokenizeRoughInline,
} from './roughEditorialParser.ts';

test('splitEditorialHeadline handles long analogy metaphors (pro-01)', () => {
  const input =
    '写代码前先做同理心调研，就像开餐馆前先看食客抱怨什么，绝不先买十台自动炒菜机再猜大家爱吃啥';
  const result = splitEditorialHeadline(input);

  assert.equal(result.primary, '写代码前先做同理心调研');
  assert.equal(
    result.secondary,
    '就像开餐馆前先看食客抱怨什么，绝不先买十台自动炒菜机再猜大家爱吃啥',
  );
  assert.equal(result.highlightPhrase, '同理心调研');
  assert.ok(result.highlightPhrase && result.primary.includes(result.highlightPhrase));
});

test('splitEditorialHeadline splits Chinese colons (pro-02 / work-01) and preserves primary substring invariant', () => {
  const pro02 =
    'Gemini 是帮你画草图的脑暴军师，Bolt 是用纸板 10 分钟搭出来的汽车模型：先让试驾员坐进去踩两脚再铸铁';
  const r02 = splitEditorialHeadline(pro02);
  assert.equal(r02.primary, 'Gemini 是帮你画草图的脑暴军师，Bolt 是用纸板 10 分钟搭出来的汽车模型');
  assert.equal(r02.secondary, '先让试驾员坐进去踩两脚再铸铁');
  assert.ok(r02.highlightPhrase && r02.primary.includes(r02.highlightPhrase));
  assert.ok(r02.highlightPhrase.length >= 2 && r02.highlightPhrase.length <= 14);

  const work01 =
    '把用 AI 干活想象成装修一套房子：总设计师、水电工、施工队长和跑腿小哥各干各的';
  const rWork01 = splitEditorialHeadline(work01);
  assert.equal(rWork01.primary, '把用 AI 干活想象成装修一套房子');
  assert.equal(rWork01.secondary, '总设计师、水电工、施工队长和跑腿小哥各干各的');
  assert.ok(rWork01.highlightPhrase && rWork01.primary.includes(rWork01.highlightPhrase));

  const quotedHeadline = 'Supabase 像店里记每一笔账的「带锁活页账本」';
  const rQuoted = splitEditorialHeadline(quotedHeadline);
  assert.equal(rQuoted.secondary, null);
  assert.equal(rQuoted.highlightPhrase, '「带锁活页账本」');
  assert.ok(rQuoted.primary.includes(rQuoted.highlightPhrase));

  const empty = splitEditorialHeadline('   ');
  assert.deepEqual(empty, { primary: '', highlightPhrase: null, secondary: null });

  const shortSentence = splitEditorialHeadline('先跑通核心验证');
  assert.equal(shortSentence.primary, '先跑通核心验证');
  assert.equal(shortSentence.secondary, null);
  assert.ok(
    shortSentence.highlightPhrase &&
      shortSentence.primary.includes(shortSentence.highlightPhrase),
  );
});

test('tokenizeRoughInline accurately parses code, bold, quotes, concepts, metrics, 404, and deduplicates tools losslessly', () => {
  const input =
    '不要把 `.env` 推上去！用 **Docker**、GitHub 和 Cursor（同理心）在 30 秒内避开 404 Page Not Found，不像三周折腾（2025）还要重启 cursor 和 github。';
  const tokens = tokenizeRoughInline(input);

  // Lossless reconstruction check
  const reconstructed = tokens.map((tok) => tok.raw ?? tok.text).join('');
  assert.equal(reconstructed, input);

  assert.ok(tokens.some((t) => t.kind === 'code' && t.text === '.env' && t.raw === '`.env`'));
  assert.ok(tokens.some((t) => t.kind === 'highlight' && t.text === 'Docker' && t.raw === '**Docker**'));
  assert.ok(tokens.some((t) => t.kind === 'concept' && t.text === '同理心' && t.raw === '（同理心）'));
  assert.ok(tokens.some((t) => t.kind === 'metric' && t.text === '30 秒'));
  assert.ok(tokens.some((t) => t.kind === 'metric' && t.text === '404 Page Not Found'));
  assert.ok(tokens.some((t) => t.kind === 'metric' && t.text === '三周'));

  // Numeric-only parens (2025) must NOT become a concept token
  assert.equal(
    tokens.some((t) => t.kind === 'concept' && t.text === '2025'),
    false,
  );

  // Tool tokens: GitHub and Cursor appear twice (with lowercase second time), only first becomes tool
  const toolTokens = tokens.filter((t) => t.kind === 'tool');
  assert.deepEqual(
    toolTokens.map((t) => t.text),
    ['GitHub', 'Cursor'],
  );

  // Adjacent plain texts are merged cleanly
  for (let i = 1; i < tokens.length; i += 1) {
    assert.notEqual(
      tokens[i - 1].kind === 'text' && tokens[i].kind === 'text',
      true,
      'consecutive text tokens must be merged',
    );
  }
});

test('tokenizeRoughInline enforces 3-highlight budget and protects URLs/paths from false tool matches', () => {
  const input =
    '前三个重点：「第一处」、**第二处**、“第三处”，第四处「降级引号」和 **第五处**，访问 https://github.com/stackblitz/bolt.new 或 docker-compose.yml 后再用 GitHub。';
  const tokens = tokenizeRoughInline(input);

  assert.equal(tokens.map((t) => t.raw ?? t.text).join(''), input);

  const highlights = tokens.filter((t) => t.kind === 'highlight');
  const quotes = tokens.filter((t) => t.kind === 'quote');
  assert.equal(highlights.length, 3);
  assert.deepEqual(
    highlights.map((t) => t.text),
    ['「第一处」', '第二处', '“第三处”'],
  );
  assert.deepEqual(
    quotes.map((t) => t.text),
    ['「降级引号」', '第五处'],
  );

  const tools = tokens.filter((t) => t.kind === 'tool');
  assert.deepEqual(
    tools.map((t) => t.text),
    ['GitHub'],
  );
});

test('parseStructuredCopy extracts pro-01 5-step flow and breathing prose, plus pain_point punchline', () => {
  const pro01Metaphor =
    '设计思维（Design Thinking）的五步路线是：同理心理解人 → 定义真问题 → 头脑风暴找解法 → 搭假原型 → 找真人测试。前两步就像开社区早餐店前蹲在地铁口观察一周：看看上班族到底是因为排长队迟到，还是因为拿在手里汤洒一裤子（同理心），然后定下一句明确目标“让赶地铁的上班族 30 秒拿到不洒汤的单手热早餐”（问题定义），而不是一上来就研究花哨菜单。';
  const metaphorBlocks = parseStructuredCopy(pro01Metaphor);

  assert.equal(metaphorBlocks.length, 2);
  assert.equal(metaphorBlocks[0].kind, 'flow');
  if (metaphorBlocks[0].kind === 'flow') {
    assert.equal(metaphorBlocks[0].intro, '设计思维（Design Thinking）的五步路线是：');
    assert.deepEqual(metaphorBlocks[0].steps, [
      '同理心理解人',
      '定义真问题',
      '头脑风暴找解法',
      '搭假原型',
      '找真人测试',
    ]);
  }
  assert.equal(metaphorBlocks[1].kind, 'paragraphs');

  const pro01PainPoint =
    '脑子一热想做“全能 AI 知识库”，埋头折腾登录、换肤、排行榜三周才上线，发给朋友试用人家客气夸两句再也没点开过——因为你从头到尾都没问过他们上一回遇到麻烦到底卡在哪一分钟。';
  const painBlocks = parseStructuredCopy(pro01PainPoint);
  assert.equal(painBlocks.length, 1);
  assert.equal(painBlocks[0].kind, 'paragraphs');
  if (painBlocks[0].kind === 'paragraphs') {
    assert.equal(
      painBlocks[0].paragraphs[0],
      '脑子一热想做“全能 AI 知识库”，埋头折腾登录、换肤、排行榜三周才上线，发给朋友试用人家客气夸两句再也没点开过',
    );
    assert.equal(
      painBlocks[0].punchline,
      '因为你从头到尾都没问过他们上一回遇到麻烦到底卡在哪一分钟。',
    );
  }
});

test('parseStructuredCopy splits work-01 semicolons into points, splits long multi-sentence prose, and ignores paired dashes', () => {
  const work01Metaphor =
    'Antigravity 就像坐在带真浏览器样板间里的「总设计师兼监理」：先画蓝图让你点头，做完直接打开浏览器点点看；Claude Code 和 Codex 像钻进代码仓库里直接拧螺丝、自己跑测试排错的「金牌施工工兵」；Orca 则是能同时开 3 个互不打架隔间同步动工的「施工队长」；至于 n8n 和 Dify，就像负责把问卷、表格和飞书提醒串起来的「物业跑腿小哥」，不负责盖房子主体。';
  const workBlocks = parseStructuredCopy(work01Metaphor);
  assert.equal(workBlocks.length, 1);
  assert.equal(workBlocks[0].kind, 'points');
  if (workBlocks[0].kind === 'points') {
    assert.equal(workBlocks[0].items.length, 4);
    assert.ok(workBlocks[0].items[0].startsWith('Antigravity'));
    assert.ok(workBlocks[0].items[2].startsWith('Orca'));
  }

  // Long multi-sentence prose with >90 chars and >=2 sentence breaks splits into breathing paragraphs
  const longProse =
    '第一步先把本地原型彻底跑通并且清理冗余文件，确认界面交互没有任何卡顿或白屏问题。第二步配置好隐藏敏感密钥的忽略规则文件，防止数据库密码跟着提交历史一起上传到公开仓库。第三步再运行一次完整构建命令，核对所有静态资源和页面路由都正常生效。';
  const longBlocks = parseStructuredCopy(longProse);
  assert.equal(longBlocks.length, 1);
  assert.equal(longBlocks[0].kind, 'paragraphs');
  if (longBlocks[0].kind === 'paragraphs') {
    assert.ok(longBlocks[0].paragraphs.length >= 2 && longBlocks[0].paragraphs.length <= 3);
  }

  // Paired parenthetical dashes ——...—— must not become a punchline
  const pairedDashes =
    '设计思维——也就是先理解真用户再动手写代码——其实只需要一个小时。';
  const pairedBlocks = parseStructuredCopy(pairedDashes);
  assert.equal(pairedBlocks.length, 1);
  if (pairedBlocks[0].kind === 'paragraphs') {
    assert.equal(pairedBlocks[0].punchline, undefined);
  }

  // Short copy stays intact
  const shortBlocks = parseStructuredCopy('先写测试再改实现。');
  assert.deepEqual(shortBlocks, [{ kind: 'paragraphs', paragraphs: ['先写测试再改实现。'] }]);
  assert.deepEqual(parseStructuredCopy('   '), []);
});

test('splitLeadListItem handles Chinese/ASCII colons and em-dashes while skipping URLs and nested quotes', () => {
  const cnColon = splitLeadListItem('安全组先锁死大门：公网只准放开 80 和 443 入口');
  assert.deepEqual(cnColon, {
    lead: '安全组先锁死大门',
    rest: '公网只准放开 80 和 443 入口',
    separator: '：',
  });

  const emDash = splitLeadListItem('本地运行报错 —— 先检查环境变量是否漏填');
  assert.deepEqual(emDash, {
    lead: '本地运行报错',
    rest: '先检查环境变量是否漏填',
    separator: '——',
  });

  const asciiColon = splitLeadListItem('API Key: 必须放在云端面板里，不要硬编码');
  assert.deepEqual(asciiColon, {
    lead: 'API Key',
    rest: '必须放在云端面板里，不要硬编码',
    separator: ':',
  });

  // URL colons (including localhost port) must NOT be split as lead items
  const urlWithScheme = splitLeadListItem('访问 https://docs.netlify.com/site-deploys/ 查看上线说明');
  assert.deepEqual(urlWithScheme, {
    lead: null,
    rest: '访问 https://docs.netlify.com/site-deploys/ 查看上线说明',
  });

  const urlWithPort = splitLeadListItem('打开 http://localhost:5173/learn 验证页面渲染');
  assert.deepEqual(urlWithPort, {
    lead: null,
    rest: '打开 http://localhost:5173/learn 验证页面渲染',
  });

  // Colon nested inside quotes must NOT split inside quote
  const nestedQuote = splitLeadListItem('记住「核心原则：先访谈再写码」才能少走弯路');
  assert.deepEqual(nestedQuote, {
    lead: null,
    rest: '记住「核心原则：先访谈再写码」才能少走弯路',
  });
});

test('parseStructuredCopy supports flow outro extraction and preserves flow + paragraph ordering', () => {
  const flowWithOutro =
    '标准上线流程是：本地打包 -> 推上仓库 -> 云端部署，全程只需两分钟。';
  const blocks = parseStructuredCopy(flowWithOutro);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].kind, 'flow');
  if (blocks[0].kind === 'flow') {
    assert.equal(blocks[0].intro, '标准上线流程是：');
    assert.deepEqual(blocks[0].steps, ['本地打包', '推上仓库', '云端部署']);
    assert.equal(blocks[0].outro, '全程只需两分钟');
  }
});
