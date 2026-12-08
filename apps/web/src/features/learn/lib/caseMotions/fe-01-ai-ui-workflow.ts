import type { NodeCaseMotionSpec } from './types.ts';

export const fe01AiUiWorkflowMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '模板翻车现场',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 16, y: 42, labelX: 22, labelY: 16, label: '想快搭知识库却难拿出手', tone: 'amber' },
          { x: 46, y: 28, labelX: 68, labelY: 18, label: '空喊炫酷产出紫色模板风', tone: 'red' },
        ],
      },
      {
        badge: '无约束堆砌痛点',
        camera: { scale: 1.22, x: 64, y: 46, drift: 'right' },
        spotlight: { x: 64, y: 46, rx: 34, ry: 30 },
        focusBox: { x: 44, y: 46, w: 32, h: 48, tone: 'red', label: '无约束 AI 塑料风' },
        callouts: [
          { x: 46, y: 28, labelX: 38, labelY: 16, label: '紫蓝渐变与花哨块堆满屏', tone: 'red' },
          { x: 84, y: 30, labelX: 78, labelY: 20, label: '像廉价外包模板被老板拒', tone: 'amber' },
        ],
      },
      {
        badge: '色卡加双栏参考骨架',
        camera: { scale: 1.2, x: 46, y: 54, drift: 'in' },
        spotlight: { x: 45, y: 52, rx: 32, ry: 32 },
        arrow: { fromX: 42, fromY: 64, toX: 33, toY: 42, label: '色卡锁死配色与双栏', tone: 'blue' },
        callouts: [
          { x: 42, y: 67, labelX: 54, labelY: 82, label: '先递白灰蓝标准色卡立规', tone: 'blue' },
          { x: 31, y: 38, labelX: 36, labelY: 16, label: '照参考图先搭清爽双栏框', tone: 'teal' },
        ],
      },
      {
        badge: '成熟软件一次过关',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 60, y: 46, w: 66, h: 52, tone: 'green', label: '克制耐看成熟软件' },
        callouts: [
          { x: 18, y: 44, labelX: 22, labelY: 16, label: '第一版即过关直接进对接', tone: 'green' },
          { x: 78, y: 46, labelX: 78, labelY: 16, label: '统一极细边框与标准蓝钮', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '局部样式挤作一团',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 85, y: 36, labelX: 78, labelY: 14, label: '导出钮周边间距挤作一团', tone: 'amber' },
          { x: 16, y: 42, labelX: 22, labelY: 18, label: '纯文字来回描述怎么挪位', tone: 'red' },
        ],
      },
      {
        badge: '盲改连带歪别处',
        camera: { scale: 1.24, x: 64, y: 46, drift: 'right' },
        spotlight: { x: 64, y: 48, rx: 30, ry: 30 },
        focusBox: { x: 62, y: 37, w: 54, h: 16, tone: 'red', label: '纯文字盲改连带歪' },
        callouts: [
          { x: 85, y: 36, labelX: 78, labelY: 18, label: '右上角导出钮与图标挤死', tone: 'red' },
          { x: 56, y: 69, labelX: 50, labelY: 82, label: '找错组件把别处也改歪掉', tone: 'amber' },
        ],
      },
      {
        badge: '点选顶栏只调十行',
        camera: { scale: 1.22, x: 66, y: 42, drift: 'right' },
        spotlight: { x: 65, y: 38, rx: 32, ry: 22 },
        arrow: { fromX: 38, fromY: 36, toX: 85, toY: 36, label: '点选顶栏只调 10 行间距', tone: 'blue' },
        callouts: [
          { x: 85, y: 36, labelX: 76, labelY: 16, label: '直接点中顶栏区传图给AI', tone: 'blue' },
          { x: 78, y: 36, labelX: 52, labelY: 62, label: '用细竖线拉开间距只改十行', tone: 'teal' },
        ],
      },
      {
        badge: '精准微调不伤其余',
        camera: { scale: 1.04, x: 56, y: 48, drift: 'in' },
        focusBox: { x: 62, y: 50, w: 56, h: 58, tone: 'green', label: '1 次精准改好' },
        callouts: [
          { x: 85, y: 36, labelX: 76, labelY: 16, label: '右上角按钮呼吸感一次到位', tone: 'green' },
          { x: 56, y: 70, labelX: 46, labelY: 84, label: '周边原本正常区纹丝不动', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：堆砌空洞形容词',
        camera: { scale: 1.24, x: 25, y: 46, drift: 'left' },
        spotlight: { x: 25, y: 45, rx: 24, ry: 30 },
        focusBox: { x: 25, y: 45, w: 42, h: 50, tone: 'red', label: '炫酷形容词失控' },
        callouts: [
          { x: 24, y: 32, labelX: 25, labelY: 18, label: '空喊炫酷触发浮夸俗模板', tone: 'red' },
          { x: 25, y: 58, labelX: 25, labelY: 80, label: '缺禁令视觉元素过度堆砌', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：给出明确视觉规则',
        camera: { scale: 1.24, x: 75, y: 46, drift: 'right' },
        spotlight: { x: 75, y: 45, rx: 24, ry: 30 },
        focusBox: { x: 75, y: 45, w: 42, h: 50, tone: 'green', label: '色卡规则锁定' },
        callouts: [
          { x: 60, y: 44, labelX: 74, labelY: 18, label: '锁死白灰浅底与单主品牌色', tone: 'green' },
          { x: 82, y: 50, labelX: 75, labelY: 80, label: '禁用渐变发光与花哨表情', tone: 'teal' },
        ],
      },
      {
        badge: '禁令与色卡才锁得住质感',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 45, toX: 66, toY: 45, label: '具体规则 > 形容词', tone: 'teal' },
        callouts: [
          { x: 25, y: 45, labelX: 25, labelY: 14, label: '形容词激活黑客松俗模板', tone: 'red' },
          { x: 75, y: 45, labelX: 75, labelY: 14, label: '具体颜色与禁令才锁质感', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：一句话生成整套页面',
        camera: { scale: 1.24, x: 25, y: 46, drift: 'left' },
        spotlight: { x: 25, y: 46, rx: 24, ry: 30 },
        focusBox: { x: 25, y: 46, w: 42, h: 50, tone: 'red', label: '千行混写失控' },
        callouts: [
          { x: 24, y: 38, labelX: 25, labelY: 18, label: '侧栏图表弹窗全混一次吐', tone: 'red' },
          { x: 34, y: 60, labelX: 25, labelY: 80, label: '写到后面忘了前面尺寸规', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：先搭骨架再分块填',
        camera: { scale: 1.24, x: 75, y: 46, drift: 'right' },
        spotlight: { x: 75, y: 46, rx: 24, ry: 30 },
        focusBox: { x: 75, y: 46, w: 42, h: 50, tone: 'green', label: '分步先骨架' },
        callouts: [
          { x: 74, y: 31, labelX: 75, labelY: 18, label: '分步确认留白后逐块推进', tone: 'blue' },
          { x: 83, y: 53, labelX: 75, labelY: 80, label: '先建左栏与空画布再填卡', tone: 'green' },
        ],
      },
      {
        badge: '小步快跑几乎零返工',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 46, toX: 66, toY: 46, label: '分块迭代 > 一锅炖', tone: 'teal' },
        callouts: [
          { x: 25, y: 46, labelX: 25, labelY: 14, label: '千行单次输出极易顾此失彼', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 14, label: '先框架后填肉对齐零返工', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '黑盒组件库越改越花',
        camera: { scale: 1.08, x: 50, y: 50, drift: 'in' },
        spotlight: { x: 64, y: 46, rx: 32, ry: 30 },
        callouts: [
          { x: 66, y: 33, labelX: 52, labelY: 15, label: '第三方黑盒改样式越改越花', tone: 'amber' },
        ],
      },
      {
        badge: '本地源码件 + 语义拼装',
        camera: { scale: 1.2, x: 68, y: 44, drift: 'right' },
        spotlight: { x: 70, y: 44, rx: 28, ry: 28 },
        focusBox: { x: 76, y: 44, w: 40, h: 48, tone: 'blue', label: '本地标准组件库' },
        arrow: { fromX: 48, fromY: 45, toX: 64, toY: 33, label: '本地代码直接拼装', tone: 'blue' },
        callouts: [
          { x: 48, y: 45, labelX: 34, labelY: 18, label: '把标准组件源码放进本地目录', tone: 'blue' },
          { x: 76, y: 46, labelX: 72, labelY: 80, label: '语义变量统管只拼装不乱造', tone: 'teal' },
        ],
      },
      {
        badge: '拿标准乐高拼装胜过捏泥人',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 69, y: 44, w: 54, h: 52, tone: 'green', label: '可控标准乐高' },
        callouts: [
          { x: 69, y: 44, labelX: 56, labelY: 14, label: '拿现成乐高搭胜过徒手捏泥', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '纯文字盲人摸象描述',
        camera: { scale: 1.08, x: 48, y: 46, drift: 'in' },
        spotlight: { x: 28, y: 26, rx: 24, ry: 22 },
        callouts: [
          { x: 28, y: 26, labelX: 56, labelY: 14, label: '纯靠文字形容布局盲人摸象', tone: 'amber' },
        ],
      },
      {
        badge: '参考图草图 + 元素直传',
        camera: { scale: 1.2, x: 50, y: 65, drift: 'in' },
        spotlight: { x: 50, y: 66, rx: 42, ry: 28 },
        focusBox: { x: 70, y: 66, w: 46, h: 42, tone: 'blue', label: '定位尺寸与间距' },
        arrow: { fromX: 28, fromY: 66, toX: 56, toY: 66, label: '图+代码打包直传', tone: 'blue' },
        callouts: [
          { x: 25, y: 58, labelX: 26, labelY: 26, label: '上传参考图一键拉出干净初稿', tone: 'blue' },
          { x: 70, y: 64, labelX: 72, labelY: 26, label: '点选页面元素带图传给AI', tone: 'teal' },
        ],
      },
      {
        badge: '一图胜千言精准微调',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 66, w: 80, h: 46, tone: 'green', label: '看图精准施工' },
        callouts: [
          { x: 28, y: 26, labelX: 56, labelY: 14, label: '能贴参考图点选就别写长文', tone: 'green' },
        ],
      },
    ],
  },
};
