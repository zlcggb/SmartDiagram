import type { NodeCaseMotionSpec } from './types.ts';

export const work03SpecPromptMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '口头许愿 AI 顺手狂改',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 50, y: 52, labelX: 28, labelY: 16, label: '本只想加个状态筛选下拉框', tone: 'amber' },
          { x: 66, y: 16, labelX: 74, labelY: 16, label: '没写不做清单 AI 擅自乱改', tone: 'red' },
        ],
      },
      {
        badge: '重写全局 Table 搞崩财务页',
        camera: { scale: 1.22, x: 72, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 76, y: 50, w: 38, h: 46, tone: 'red', label: '无关文件被改崩' },
        callouts: [
          { x: 76, y: 38, labelX: 72, labelY: 22, label: '顺带重写了全局公共表格组件', tone: 'red' },
          { x: 76, y: 64, labelX: 74, labelY: 80, label: '导致财务报表页也跟着错位', tone: 'amber' },
        ],
      },
      {
        badge: '3 行不做清单拦住乱改',
        camera: { scale: 1.18, x: 56, y: 44, drift: 'right' },
        spotlight: { x: 58, y: 44, rx: 38, ry: 32 },
        arrow: { fromX: 38, fromY: 38, toX: 80, toY: 40, label: '精准锁定唯一目标', tone: 'blue' },
        callouts: [
          { x: 36, y: 38, labelX: 36, labelY: 20, label: '写死不动公共表格与财务页', tone: 'blue' },
          { x: 82, y: 40, labelX: 76, labelY: 68, label: '两句 Given/When/Then 定规则', tone: 'teal' },
        ],
      },
      {
        badge: '只改 28 行一次通过',
        camera: { scale: 1.03, x: 52, y: 48, drift: 'in' },
        focusBox: { x: 82, y: 40, w: 28, h: 22, tone: 'green', label: '只改 28 行零牵连' },
        callouts: [
          { x: 82, y: 40, labelX: 76, labelY: 16, label: '只改目标 28 行测试一次过', tone: 'green' },
          { x: 70, y: 80, labelX: 70, labelY: 88, label: '其余无关页面全部完好无损', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '热修完直接关机睡觉',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 42, y: 82, labelX: 36, labelY: 56, label: '凌晨热修上线后关机就去睡', tone: 'amber' },
          { x: 78, y: 80, labelX: 76, labelY: 56, label: 'specs/ 里还留着半年旧逻辑', tone: 'red' },
        ],
      },
      {
        badge: '过时规格把后来 AI 带进沟',
        camera: { scale: 1.22, x: 66, y: 66, drift: 'right' },
        spotlight: { x: 76, y: 78, rx: 28, ry: 26 },
        focusBox: { x: 78, y: 80, w: 38, h: 32, tone: 'red', label: '过时老规格' },
        callouts: [
          { x: 68, y: 36, labelX: 66, labelY: 22, label: '线上代码其实早已修好超时坑', tone: 'amber' },
          { x: 78, y: 80, labelX: 72, labelY: 52, label: '照旧文档扩展又把 Bug 写回', tone: 'red' },
        ],
      },
      {
        badge: 'OpenSpec 铁律：改码必改 specs',
        camera: { scale: 1.18, x: 50, y: 68, drift: 'in' },
        spotlight: { x: 52, y: 74, rx: 38, ry: 24 },
        arrow: { fromX: 36, fromY: 74, toX: 66, toY: 74, label: '合并前顺手对齐说明书', tone: 'blue' },
        callouts: [
          { x: 36, y: 72, labelX: 28, labelY: 46, label: '哪怕半夜紧急热修支付 Bug', tone: 'blue' },
          { x: 66, y: 72, labelX: 74, labelY: 46, label: '合并前必顺手改一行 specs/', tone: 'teal' },
        ],
      },
      {
        badge: '图纸与真代码永远一致',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        focusBox: { x: 51, y: 74, w: 66, h: 36, tone: 'green', label: '双绿勾真相对齐' },
        callouts: [
          { x: 47, y: 86, labelX: 30, labelY: 44, label: '文档与线上代码永远对齐一致', tone: 'green' },
          { x: 74, y: 86, labelX: 74, labelY: 44, label: '再也没踩过过时说明书旧坑', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：空洞许愿式提问',
        camera: { scale: 1.24, x: 24, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 22, y: 50, w: 40, h: 72, tone: 'red', label: '全是虚词全靠盲猜' },
        callouts: [
          { x: 22, y: 34, labelX: 25, labelY: 20, label: '许愿安全快速丝滑别出 Bug', tone: 'red' },
          { x: 22, y: 66, labelX: 25, labelY: 82, label: '没定边界只能靠 AI 瞎发挥', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：点菜规格 + 验收句',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 24, ry: 38 },
        focusBox: { x: 75, y: 50, w: 44, h: 76, tone: 'green', label: '不做清单+验收句' },
        callouts: [
          { x: 74, y: 32, labelX: 74, labelY: 20, label: '写死只改 CSV 严禁碰 PDF', tone: 'blue' },
          { x: 74, y: 72, labelX: 74, labelY: 84, label: '5000 条过关，超限返 422 分批', tone: 'green' },
        ],
      },
      {
        badge: '验收句直接变单测',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 48, toX: 64, toY: 48, label: '验收句直接转单测', tone: 'teal' },
        callouts: [
          { x: 22, y: 48, labelX: 24, labelY: 16, label: '空话许愿全靠 AI 自己瞎猜', tone: 'red' },
          { x: 75, y: 52, labelX: 74, labelY: 16, label: '写明边界条件可直接转自动测', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：只改代码不管 specs/',
        camera: { scale: 1.24, x: 24, y: 50, drift: 'left' },
        spotlight: { x: 22, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 21, y: 50, w: 36, h: 72, tone: 'red', label: '过期半年的说明书' },
        callouts: [
          { x: 21, y: 34, labelX: 24, labelY: 20, label: '热修睡去不改 specs/ 说明书', tone: 'red' },
          { x: 21, y: 68, labelX: 24, labelY: 82, label: '下轮干活的 AI 被带进旧坑', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：代码文档同提交对齐',
        camera: { scale: 1.24, x: 74, y: 50, drift: 'right' },
        spotlight: { x: 74, y: 52, rx: 24, ry: 38 },
        focusBox: { x: 74, y: 50, w: 46, h: 74, tone: 'green', label: '同一次提交对齐' },
        callouts: [
          { x: 64, y: 26, labelX: 70, labelY: 20, label: '代码和文档同一次提交对齐', tone: 'blue' },
          { x: 78, y: 68, labelX: 74, labelY: 84, label: '把更新 specs/ 放进提交检查表', tone: 'green' },
        ],
      },
      {
        badge: '过时文档比没文档更危险',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 32, fromY: 48, toX: 62, toY: 48, label: '代码变，图纸必同步变', tone: 'teal' },
        callouts: [
          { x: 21, y: 48, labelX: 23, labelY: 16, label: '旧说明书会精准带偏新 AI', tone: 'red' },
          { x: 74, y: 52, labelX: 74, labelY: 16, label: '一次提交双对齐守住真相源', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '新项目写到后面忘前面',
        camera: { scale: 1.08, x: 40, y: 52, drift: 'in' },
        spotlight: { x: 42, y: 52, rx: 32, ry: 34 },
        callouts: [
          { x: 46, y: 46, labelX: 46, labelY: 20, label: '从零狂敲常忘前定字段目录', tone: 'amber' },
        ],
      },
      {
        badge: '五步施工流点头再下一步',
        camera: { scale: 1.2, x: 72, y: 48, drift: 'right' },
        spotlight: { x: 74, y: 48, rx: 28, ry: 38 },
        focusBox: { x: 86, y: 47, w: 18, h: 68, tone: 'blue', label: '五步逐级验收' },
        arrow: { fromX: 66, fromY: 38, toX: 82, toY: 56, label: '点头确认再进下一步', tone: 'blue' },
        callouts: [
          { x: 86, y: 20, labelX: 64, labelY: 20, label: '立宪章→写规格→定技术方案', tone: 'blue' },
          { x: 86, y: 74, labelX: 64, labelY: 76, label: '拆小任务再敲代码步步确认', tone: 'teal' },
        ],
      },
      {
        badge: '先拆小清单再放行写代码',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 86, y: 47, w: 18, h: 68, tone: 'green', label: '稳步搭起新骨架' },
        callouts: [
          { x: 64, y: 48, labelX: 46, labelY: 16, label: '先定边界与小清单再放行写码', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '老代码库牵一发动全身',
        camera: { scale: 1.1, x: 38, y: 56, drift: 'left' },
        spotlight: { x: 38, y: 56, rx: 28, ry: 32 },
        callouts: [
          { x: 38, y: 54, labelX: 42, labelY: 20, label: '老项目加功能最怕改坏旁边', tone: 'amber' },
        ],
      },
      {
        badge: 'specs/ 真相 + changes/ 小改单',
        camera: { scale: 1.18, x: 58, y: 60, drift: 'right' },
        spotlight: { x: 62, y: 62, rx: 36, ry: 30 },
        focusBox: { x: 76, y: 68, w: 38, h: 46, tone: 'blue', label: 'changes/ 增量提案' },
        arrow: { fromX: 46, fromY: 54, toX: 66, toY: 64, label: '合并时同步回写', tone: 'blue' },
        callouts: [
          { x: 38, y: 56, labelX: 34, labelY: 24, label: 'specs/ 留作系统现行真档案', tone: 'blue' },
          { x: 76, y: 68, labelX: 74, labelY: 36, label: 'changes/ 小改单写清影响面', tone: 'teal' },
        ],
      },
      {
        badge: '每次合并顺手更新真相源',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 76, y: 68, w: 38, h: 46, tone: 'green', label: '小改单护住老代码' },
        callouts: [
          { x: 38, y: 56, labelX: 32, labelY: 20, label: '老库最忌说明书和真代码脱节', tone: 'teal' },
          { x: 76, y: 68, labelX: 74, labelY: 24, label: '合入顺手更新 specs/ 防踩坑', tone: 'green' },
        ],
      },
    ],
  },
};
