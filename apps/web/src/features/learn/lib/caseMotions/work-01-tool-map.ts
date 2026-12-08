import type { NodeCaseMotionSpec } from './types.ts';

export const work01ToolMapMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '人肉搬运代码现场',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 70, y: 24, labelX: 62, labelY: 14, label: '网页贴回本地来回复制 18 次', tone: 'amber' },
          { x: 76, y: 66, labelX: 78, labelY: 84, label: '切去刷新发现弹窗又贴崩', tone: 'red' },
        ],
      },
      {
        badge: '复制 18 次把侧边栏贴崩',
        camera: { scale: 1.22, x: 68, y: 48, drift: 'right' },
        spotlight: { x: 74, y: 46, rx: 32, ry: 42 },
        focusBox: { x: 76, y: 62, w: 34, h: 46, tone: 'red', label: '来回粘贴贴崩' },
        callouts: [
          { x: 72, y: 24, labelX: 64, labelY: 20, label: '贴代码截图循环问 AI', tone: 'red' },
          { x: 75, y: 68, labelX: 74, labelY: 80, label: '原本正常的侧边栏也贴崩', tone: 'amber' },
        ],
      },
      {
        badge: '先清单再浏览器实景验货',
        camera: { scale: 1.18, x: 64, y: 46, drift: 'right' },
        spotlight: { x: 66, y: 46, rx: 34, ry: 36 },
        arrow: { fromX: 48, fromY: 42, toX: 84, toY: 45, label: '规划完自点验货', tone: 'blue' },
        callouts: [
          { x: 48, y: 36, labelX: 46, labelY: 20, label: '先点头白话改造清单再改', tone: 'blue' },
          { x: 72, y: 50, labelX: 72, labelY: 74, label: '拉起内置浏览器真点一遍', tone: 'teal' },
        ],
      },
      {
        badge: '8 分钟一次验收通过',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 74, y: 46, w: 38, h: 48, tone: 'green', label: '零手动粘贴' },
        callouts: [
          { x: 86, y: 45, labelX: 78, labelY: 16, label: '确认无遮挡一次验收通过', tone: 'green' },
          { x: 26, y: 34, labelX: 28, labelY: 82, label: '1.5 小时缩成 8 分钟搞定', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '复杂流程卡死现场',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 18, y: 66, labelX: 22, labelY: 24, label: '官网预约单待同步至飞书', tone: 'amber' },
          { x: 82, y: 52, labelX: 76, labelY: 18, label: '硬塞几十个判断节点卡死', tone: 'red' },
        ],
      },
      {
        badge: '几十个节点查不出哪断',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 82, y: 52, w: 30, h: 48, tone: 'red', label: '脚本连线卡死' },
        callouts: [
          { x: 52, y: 34, labelX: 46, labelY: 20, label: '画布塞满脚本与复杂判断', tone: 'amber' },
          { x: 82, y: 54, labelX: 76, labelY: 80, label: '断连谁也查不出哪圈断了', tone: 'red' },
        ],
      },
      {
        badge: '只留 3 个轻胶水节点',
        camera: { scale: 1.18, x: 66, y: 44, drift: 'right' },
        spotlight: { x: 68, y: 42, rx: 32, ry: 30 },
        arrow: { fromX: 46, fromY: 42, toX: 88, toY: 42, label: '收单→填表→群发', tone: 'blue' },
        callouts: [
          { x: 43, y: 42, labelX: 44, labelY: 20, label: '核心校验留代码只收表单', tone: 'blue' },
          { x: 78, y: 42, labelX: 78, labelY: 74, label: 'n8n 三节点填表再发飞书群', tone: 'teal' },
        ],
      },
      {
        badge: '15 分钟搭好稳跑半年',
        camera: { scale: 1.03, x: 52, y: 48, drift: 'in' },
        focusBox: { x: 68, y: 42, w: 56, h: 36, tone: 'green', label: '3 节点轻量闭环' },
        callouts: [
          { x: 90, y: 42, labelX: 76, labelY: 16, label: '改群文案运营自己就能改', tone: 'green' },
          { x: 24, y: 38, labelX: 28, labelY: 82, label: '15 分钟搭好稳跑半年不求人', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：网页框人肉搬运',
        camera: { scale: 1.24, x: 25, y: 48, drift: 'left' },
        spotlight: { x: 24, y: 48, rx: 24, ry: 36 },
        focusBox: { x: 24, y: 48, w: 42, h: 66, tone: 'red', label: '盲人摸象粘片段' },
        callouts: [
          { x: 24, y: 24, labelX: 26, labelY: 20, label: '几百行代码粘进网页聊天框', tone: 'red' },
          { x: 26, y: 60, labelX: 26, labelY: 80, label: '看不到其他文件极易改串', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：本地工作台直接改',
        camera: { scale: 1.24, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 54, rx: 24, ry: 32 },
        focusBox: { x: 75, y: 54, w: 44, h: 52, tone: 'green', label: '读全貌改文件' },
        callouts: [
          { x: 69, y: 41, labelX: 72, labelY: 22, label: '工作台里 AI 自读全仓上下文', tone: 'blue' },
          { x: 76, y: 62, labelX: 74, labelY: 82, label: '直接改文件跑测给红绿对比', tone: 'green' },
        ],
      },
      {
        badge: '上下文全貌决定准确率',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '工作台全貌 > 网页碎片', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 25, labelY: 18, label: '网页框缺全貌极易张冠李戴', tone: 'red' },
          { x: 76, y: 52, labelX: 75, labelY: 18, label: '工作台查全貌并直接跑通测试', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：同目录多窗抢写',
        camera: { scale: 1.24, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 24, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 64, tone: 'red', label: '互相覆盖改乱' },
        callouts: [
          { x: 24, y: 28, labelX: 26, labelY: 20, label: '同文件夹开三窗修不同 Bug', tone: 'red' },
          { x: 18, y: 58, labelX: 26, labelY: 80, label: '同改一份代码后写覆盖先写', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：Orca 分隔间并行',
        camera: { scale: 1.24, x: 75, y: 54, drift: 'right' },
        spotlight: { x: 76, y: 56, rx: 24, ry: 32 },
        focusBox: { x: 76, y: 56, w: 44, h: 58, tone: 'green', label: 'Worktree 隔间' },
        callouts: [
          { x: 81, y: 42, labelX: 74, labelY: 22, label: '用 Orca 给每个 AI 分独立隔间', tone: 'blue' },
          { x: 64, y: 60, labelX: 74, labelY: 82, label: 'Git 隔间互不打架真 3 倍提速', tone: 'green' },
        ],
      },
      {
        badge: '目录隔离才能真提速',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '一工兵一隔间不打架', tone: 'teal' },
        callouts: [
          { x: 19, y: 54, labelX: 25, labelY: 18, label: '同目录同时动工必然互相改乱', tone: 'red' },
          { x: 81, y: 54, labelX: 75, labelY: 18, label: '分开隔间 3 倍提速还不冲突', tone: 'green' },
        ],
      },
    ],
    'compare-3': [
      {
        badge: '踩坑：改小字也开高思考',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 23, y: 52, rx: 23, ry: 34 },
        focusBox: { x: 23, y: 54, w: 42, h: 48, tone: 'red', label: '小改硬用重模型' },
        callouts: [
          { x: 25, y: 24, labelX: 26, labelY: 20, label: '只改一行错别字的小轻任务', tone: 'amber' },
          { x: 26, y: 55, labelX: 26, labelY: 80, label: '却每次硬开最贵最慢高思考', tone: 'red' },
        ],
      },
      {
        badge: '稳妥：按复杂度切模型',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 24, ry: 36 },
        focusBox: { x: 75, y: 54, w: 46, h: 52, tone: 'green', label: '大架构开高思考' },
        callouts: [
          { x: 75, y: 24, labelX: 74, labelY: 20, label: '改字写脚本先切轻量快模型', tone: 'blue' },
          { x: 75, y: 55, labelX: 74, labelY: 82, label: '复杂架构改造才开高思考模式', tone: 'green' },
        ],
      },
      {
        badge: '把好钢用在复杂架构刀刃上',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '按任务复杂度切模型', tone: 'teal' },
        callouts: [
          { x: 23, y: 54, labelX: 24, labelY: 16, label: '小活硬开深度思考又慢又费钱', tone: 'red' },
          { x: 75, y: 54, labelX: 75, labelY: 16, label: '日常秒回，重活再开高思考', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '规划看界面与跑测分不清',
        camera: { scale: 1.1, x: 50, y: 64, drift: 'in' },
        spotlight: { x: 50, y: 72, rx: 38, ry: 22 },
        callouts: [
          { x: 50, y: 68, labelX: 50, labelY: 24, label: '既要看界面联调又要终端跑测', tone: 'amber' },
        ],
      },
      {
        badge: '各司其职的编程铁三角',
        camera: { scale: 1.2, x: 50, y: 38, drift: 'in' },
        spotlight: { x: 50, y: 34, rx: 36, ry: 30 },
        focusBox: { x: 55, y: 25, w: 58, h: 38, tone: 'blue', label: '主力协同分工' },
        arrow: { fromX: 55, fromY: 44, toX: 28, toY: 62, label: '看页面与跑测分开', tone: 'blue' },
        callouts: [
          { x: 38, y: 24, labelX: 28, labelY: 18, label: 'Antigravity 规划加真浏览器验', tone: 'blue' },
          { x: 68, y: 26, labelX: 74, labelY: 52, label: 'Claude/Codex 终端修测全绿', tone: 'teal' },
        ],
      },
      {
        badge: '选对搭档命中率翻倍',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 52, w: 72, h: 72, tone: 'green', label: '看界面与跑测分开' },
        callouts: [
          { x: 55, y: 26, labelX: 50, labelY: 14, label: '按当下步骤挑对编程主力', tone: 'green' },
          { x: 50, y: 72, labelX: 50, labelY: 88, label: '看界面联调与跑测分清效率翻倍', tone: 'teal' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '单兵太慢，混写必覆盖',
        camera: { scale: 1.1, x: 50, y: 68, drift: 'in' },
        spotlight: { x: 52, y: 78, rx: 40, ry: 20 },
        callouts: [
          { x: 52, y: 76, labelX: 50, labelY: 28, label: '单 AI 等半天，多开同目录覆盖', tone: 'amber' },
        ],
      },
      {
        badge: 'Orca 开隔间并行写测',
        camera: { scale: 1.2, x: 54, y: 42, drift: 'in' },
        spotlight: { x: 58, y: 38, rx: 36, ry: 28 },
        focusBox: { x: 68, y: 28, w: 38, h: 34, tone: 'blue', label: '三路任务派发板' },
        arrow: { fromX: 68, fromY: 45, toX: 58, toY: 62, label: '自动分派独立隔间', tone: 'blue' },
        callouts: [
          { x: 30, y: 26, labelX: 26, labelY: 20, label: '接入团队已有 AI 账号排单', tone: 'blue' },
          { x: 70, y: 28, labelX: 74, labelY: 50, label: '独立隔间写测完摆出对比审核', tone: 'teal' },
        ],
      },
      {
        badge: '互不相干模块一起赶工',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 78, w: 86, h: 34, tone: 'green', label: '三间隔间互不干扰' },
        callouts: [
          { x: 68, y: 28, labelX: 50, labelY: 16, label: '靠 Orca 分隔间并行不用苦等', tone: 'green' },
        ],
      },
    ],
    'study-3': [
      {
        badge: '警惕画布变连线蜘蛛网',
        camera: { scale: 1.1, x: 50, y: 42, drift: 'in' },
        spotlight: { x: 50, y: 36, rx: 42, ry: 22 },
        callouts: [
          { x: 53, y: 35, labelX: 50, labelY: 64, label: '拿拖拉拽扛核心代码成蜘蛛网', tone: 'amber' },
        ],
      },
      {
        badge: '跑腿串联交给 n8n / Dify',
        camera: { scale: 1.2, x: 50, y: 36, drift: 'in' },
        spotlight: { x: 52, y: 35, rx: 42, ry: 22 },
        focusBox: { x: 52, y: 35, w: 84, h: 32, tone: 'blue', label: '三步轻量外部联动' },
        arrow: { fromX: 28, fromY: 35, toX: 78, toY: 35, label: '收单→填表→发通知', tone: 'blue' },
        callouts: [
          { x: 18, y: 34, labelX: 24, labelY: 60, label: 'n8n 串邮件表格与飞书群通知', tone: 'blue' },
          { x: 86, y: 35, labelX: 76, labelY: 60, label: 'Dify 试原型，转正即回代码库', tone: 'teal' },
        ],
      },
      {
        badge: '跑腿用胶水，核心进代码库',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 52, y: 35, w: 84, h: 32, tone: 'green', label: '轻胶水+Git分明' },
        callouts: [
          { x: 52, y: 35, labelX: 48, labelY: 16, label: '跑腿串联选 n8n 或 Dify', tone: 'teal' },
          { x: 42, y: 80, labelX: 36, labelY: 66, label: '正经软件系统留在 Git 代码库', tone: 'green' },
        ],
      },
    ],
  },
};
