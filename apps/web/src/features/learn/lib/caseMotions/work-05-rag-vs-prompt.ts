import type { NodeCaseMotionSpec } from './types.ts';

export const work05RagVsPromptMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '硬给薄书切碎片',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 16, y: 74, labelX: 20, labelY: 44, label: '60 页白皮书仅 6 万多 Token', tone: 'amber' },
          { x: 82, y: 54, labelX: 78, labelY: 20, label: '原计划排两周开发向量数据库', tone: 'red' },
        ],
      },
      {
        badge: '参数表被切片剪断漏答',
        camera: { scale: 1.22, x: 52, y: 66, drift: 'in' },
        spotlight: { x: 50, y: 64, rx: 32, ry: 30 },
        focusBox: { x: 50, y: 66, w: 36, h: 46, tone: 'red', label: '参数表被一刀切碎' },
        callouts: [
          { x: 48, y: 54, labelX: 34, labelY: 34, label: '参数对比表被切片直接劈断', tone: 'red' },
          { x: 64, y: 84, labelX: 68, labelY: 80, label: '售前试问 5 题当场就错 2 个', tone: 'amber' },
        ],
      },
      {
        badge: '整本置顶 + Prompt Caching',
        camera: { scale: 1.18, x: 48, y: 66, drift: 'in' },
        spotlight: { x: 48, y: 68, rx: 34, ry: 26 },
        arrow: { fromX: 30, fromY: 70, toX: 62, toY: 64, label: '整本塞进系统开头并缓存', tone: 'blue' },
        callouts: [
          { x: 38, y: 64, labelX: 30, labelY: 36, label: '整本 Markdown 置顶系统提示', tone: 'blue' },
          { x: 56, y: 74, labelX: 66, labelY: 38, label: '开启 Prompt 缓存复用降本', tone: 'teal' },
        ],
      },
      {
        badge: '10 分钟上线准度近 100%',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        focusBox: { x: 48, y: 68, w: 56, h: 38, tone: 'green', label: '整本开卷一字不漏' },
        callouts: [
          { x: 48, y: 64, labelX: 46, labelY: 22, label: '省两周工期准确率近 100%', tone: 'green' },
          { x: 84, y: 42, labelX: 78, labelY: 78, label: '日查数百次费不到几块钱', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '千份合同切碎答串现场',
        camera: { scale: 1.03, x: 50, y: 52, drift: 'in' },
        callouts: [
          { x: 12, y: 74, labelX: 22, labelY: 24, label: '上千份主合同与补充协议', tone: 'amber' },
          { x: 46, y: 56, labelX: 72, labelY: 24, label: '普通 RAG 常找错对应附件', tone: 'red' },
        ],
      },
      {
        badge: '切出没头没尾的裸字碎片',
        camera: { scale: 1.22, x: 52, y: 62, drift: 'in' },
        spotlight: { x: 54, y: 60, rx: 32, ry: 28 },
        focusBox: { x: 55, y: 54, w: 38, h: 28, tone: 'red', label: '丢失来源的碎片' },
        callouts: [
          { x: 45, y: 55, labelX: 30, labelY: 32, label: '切出光秃秃几行违约金条款', tone: 'red' },
          { x: 66, y: 52, labelX: 74, labelY: 78, label: '忘了出自哪份主合同或协议', tone: 'amber' },
        ],
      },
      {
        badge: 'RAGFlow + 补前情 + 重排',
        camera: { scale: 1.18, x: 52, y: 60, drift: 'in' },
        spotlight: { x: 52, y: 62, rx: 38, ry: 30 },
        arrow: { fromX: 36, fromY: 50, toX: 28, toY: 80, label: '精确回溯合同章节出处', tone: 'blue' },
        callouts: [
          { x: 35, y: 47, labelX: 28, labelY: 24, label: '段首拼上《合同名 + 章节》', tone: 'blue' },
          { x: 62, y: 50, labelX: 74, labelY: 26, label: 'RAGFlow 保表结构叠 Rerank', tone: 'teal' },
        ],
      },
      {
        badge: '投诉降七成带出处核对',
        camera: { scale: 1.03, x: 50, y: 52, drift: 'in' },
        focusBox: { x: 48, y: 72, w: 68, h: 42, tone: 'green', label: '章节可核对不答串' },
        callouts: [
          { x: 44, y: 48, labelX: 44, labelY: 16, label: '检索答串条款投诉降七成', tone: 'green' },
          { x: 66, y: 80, labelX: 74, labelY: 86, label: '回答带出合同章节方便核对', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：小手册硬拆碎片',
        camera: { scale: 1.24, x: 24, y: 50, drift: 'left' },
        spotlight: { x: 22, y: 52, rx: 22, ry: 38 },
        focusBox: { x: 22, y: 52, w: 40, h: 74, tone: 'red', label: '撕碎盲抽漏一半' },
        callouts: [
          { x: 24, y: 34, labelX: 25, labelY: 20, label: '5 万字说明书硬切片建库', tone: 'red' },
          { x: 26, y: 66, labelX: 25, labelY: 82, label: '细节被切碎结果老漏一半', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：整本置顶+缓存',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 24, ry: 32 },
        focusBox: { x: 75, y: 50, w: 46, h: 52, tone: 'green', label: '开卷全文零遗漏' },
        callouts: [
          { x: 64, y: 42, labelX: 72, labelY: 20, label: '整本放系统开头一字不漏', tone: 'blue' },
          { x: 86, y: 44, labelX: 74, labelY: 82, label: '开缓存复用读取费直降 90%', tone: 'green' },
        ],
      },
      {
        badge: '摊得开整本就开卷直考',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 48, toX: 64, toY: 48, label: '开卷全文 > 撕碎盲抽', tone: 'teal' },
        callouts: [
          { x: 22, y: 48, labelX: 24, labelY: 16, label: '碎成百张纸条盲抽极易漏', tone: 'red' },
          { x: 75, y: 50, labelX: 74, labelY: 16, label: '桌面摊整本开卷考准得多', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：花钱微调背动态数',
        camera: { scale: 1.24, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 66, tone: 'red', label: '刻死在脑中必过时' },
        callouts: [
          { x: 24, y: 36, labelX: 25, labelY: 20, label: '收集千条问答微调背报销额', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 82, label: '标准一改全变过时幻觉', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：文档动态查+微调管格式',
        camera: { scale: 1.24, x: 76, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 48, rx: 22, ry: 34 },
        focusBox: { x: 76, y: 48, w: 40, h: 64, tone: 'green', label: '动态文档可查有据' },
        callouts: [
          { x: 76, y: 32, labelX: 74, labelY: 20, label: '变动数字留文档/RAG 动态读', tone: 'blue' },
          { x: 76, y: 68, labelX: 74, labelY: 82, label: '微调只留给稳定格式和口吻', tone: 'green' },
        ],
      },
      {
        badge: '知识放外挂，微调只学腔调',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 48, toX: 66, toY: 48, label: '外挂查数字 > 脑背价目表', tone: 'teal' },
        callouts: [
          { x: 24, y: 52, labelX: 25, labelY: 16, label: '知识刻脑里下月调价全失效', tone: 'red' },
          { x: 76, y: 48, labelX: 75, labelY: 16, label: '外挂知识库改文档立查原文', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '切片没头没尾不知哪家',
        camera: { scale: 1.12, x: 24, y: 62, drift: 'left' },
        spotlight: { x: 22, y: 62, rx: 20, ry: 32 },
        callouts: [
          { x: 20, y: 62, labelX: 34, labelY: 22, label: '只剩营收增长 3% 不知哪家', tone: 'amber' },
        ],
      },
      {
        badge: '补上一句前情摘要+重排',
        camera: { scale: 1.2, x: 52, y: 60, drift: 'in' },
        spotlight: { x: 50, y: 62, rx: 32, ry: 28 },
        focusBox: { x: 45, y: 62, w: 24, h: 58, tone: 'blue', label: '贴回前情吊牌' },
        arrow: { fromX: 68, fromY: 56, toX: 46, toY: 62, label: '回填原著章节背景', tone: 'blue' },
        callouts: [
          { x: 44, y: 40, labelX: 44, labelY: 20, label: '入库前补句哪份报告第几章', tone: 'blue' },
          { x: 46, y: 82, labelX: 50, labelY: 84, label: '配关键词重排砍掉 67% 失败率', tone: 'teal' },
        ],
      },
      {
        badge: '不是模型笨，是碎片丢上下文',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 62, w: 86, h: 66, tone: 'green', label: '上下文永不走散' },
        callouts: [
          { x: 45, y: 62, labelX: 48, labelY: 20, label: '补回前情背景碎片才真正好用', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '跨页多栏表格极易串行',
        camera: { scale: 1.12, x: 50, y: 50, drift: 'in' },
        spotlight: { x: 50, y: 50, rx: 36, ry: 28 },
        callouts: [
          { x: 50, y: 48, labelX: 50, labelY: 18, label: '普通脚本提跨页表数字必串行', tone: 'amber' },
        ],
      },
      {
        badge: 'RAGFlow 版面识别保表头',
        camera: { scale: 1.22, x: 50, y: 48, drift: 'in' },
        spotlight: { x: 50, y: 48, rx: 40, ry: 26 },
        focusBox: { x: 50, y: 42, w: 78, h: 14, tone: 'blue', label: '跨页表头稳稳对齐' },
        arrow: { fromX: 32, fromY: 42, toX: 70, toY: 42, label: '哪年哪家多少金额不走散', tone: 'blue' },
        callouts: [
          { x: 32, y: 42, labelX: 30, labelY: 20, label: '版面识别稳稳拼合跨页合并表', tone: 'blue' },
          { x: 68, y: 56, labelX: 70, labelY: 78, label: '表头与行数据牢牢绑定不走散', tone: 'teal' },
        ],
      },
      {
        badge: '文档解析对，检索才算起步',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 52, w: 78, h: 46, tone: 'green', label: '复杂版面零串行' },
        callouts: [
          { x: 50, y: 50, labelX: 48, labelY: 16, label: '搞定复杂解析才是查准第一步', tone: 'green' },
        ],
      },
    ],
  },
};
