import type { NodeCaseMotionSpec } from './types.ts';

export const pro02IdeatePrototypeMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '拍脑袋做 PC 日历大表格',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 18, y: 50, labelX: 26, labelY: 16, label: '销售经常在车里跑客户', tone: 'amber' },
          { x: 70, y: 44, labelX: 70, labelY: 16, label: '拍脑袋想做日历大表格后台', tone: 'blue' },
        ],
      },
      {
        badge: '车内手机根本戳不准小格',
        camera: { scale: 1.22, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 48, rx: 32, ry: 38 },
        focusBox: { x: 70, y: 45, w: 46, h: 66, tone: 'red', label: '车内手机点不进' },
        callouts: [
          { x: 56, y: 44, labelX: 54, labelY: 16, label: '左侧日历加多列表格太拥挤', tone: 'amber' },
          { x: 77, y: 48, labelX: 74, labelY: 84, label: '坐车里拿手机根本没法填表', tone: 'red' },
        ],
      },
      {
        badge: 'Gemini 3 选 1 + Bolt 12 分钟',
        camera: { scale: 1.2, x: 42, y: 48, drift: 'in' },
        spotlight: { x: 40, y: 48, rx: 34, ry: 38 },
        arrow: { fromX: 22, fromY: 40, toX: 44, toY: 46, label: 'Gemini 3 选 1 进 Bolt', tone: 'blue' },
        callouts: [
          { x: 16, y: 36, labelX: 24, labelY: 16, label: 'Gemini 发散 3 套不同交互', tone: 'blue' },
          { x: 51, y: 34, labelX: 52, labelY: 82, label: 'Bolt 12 分钟做大录音键加 3 卡', tone: 'teal' },
        ],
      },
      {
        badge: '停车场试按两下当场催上线',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 84, y: 50, w: 28, h: 66, tone: 'green', label: '停车场试用直接催上线' },
        callouts: [
          { x: 51, y: 60, labelX: 48, labelY: 16, label: '带假卡片的手机页一按就懂', tone: 'teal' },
          { x: 85, y: 50, labelX: 76, labelY: 84, label: '两位业务员当场追问何时上线', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '先用多步骤向导试水温',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 70, y: 42, labelX: 68, labelY: 16, label: '想做设计师报价单先试多步向导', tone: 'blue' },
          { x: 22, y: 46, labelX: 28, labelY: 84, label: '若从头建真库后端得写两周', tone: 'amber' },
        ],
      },
      {
        badge: '3 位设计师试玩吐槽翻页烦',
        camera: { scale: 1.22, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 48, rx: 32, ry: 38 },
        focusBox: { x: 70, y: 44, w: 46, h: 62, tone: 'red', label: '翻页向导被吐槽太烦' },
        callouts: [
          { x: 70, y: 36, labelX: 68, labelY: 16, label: '3 位设计师试玩吐槽翻页太烦', tone: 'red' },
          { x: 24, y: 54, labelX: 28, labelY: 84, label: '写了真库就舍不得全盘推翻', tone: 'amber' },
        ],
      },
      {
        badge: '15 分钟假原型说扔就扔',
        camera: { scale: 1.2, x: 40, y: 48, drift: 'left' },
        spotlight: { x: 38, y: 48, rx: 34, ry: 38 },
        arrow: { fromX: 24, fromY: 46, toX: 50, toY: 46, label: '15 分钟换单页版', tone: 'blue' },
        callouts: [
          { x: 18, y: 42, labelX: 26, labelY: 16, label: '只花 15 分钟果断扔掉旧向导', tone: 'blue' },
          { x: 58, y: 44, labelX: 56, labelY: 84, label: '新开 Bolt 15 分钟改实时算价', tone: 'teal' },
        ],
      },
      {
        badge: '一天内迭代出最稳单页版',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 66, y: 46, w: 54, h: 66, tone: 'green', label: '一天试出最稳版' },
        callouts: [
          { x: 58, y: 40, labelX: 54, labelY: 16, label: '改数字即时看总价获一致点赞', tone: 'green' },
          { x: 86, y: 54, labelX: 76, labelY: 84, label: '一天定稿稳版再下载真代码', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：在 Bolt 硬要全套真库支付',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '全套重装卡死' },
        callouts: [
          { x: 25, y: 34, labelX: 25, labelY: 16, label: '在 Bolt 硬要登录真库和支付', tone: 'red' },
          { x: 25, y: 74, labelX: 25, labelY: 84, label: '越改越卡死在环境变量报错', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：先砍剩 1 动作 + 假数据',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 75, y: 50, w: 42, h: 68, tone: 'green', label: '1 动作加假数据' },
        callouts: [
          { x: 75, y: 20, labelX: 75, labelY: 16, label: '先用 Gemini 砍到只剩核心动作', tone: 'blue' },
          { x: 75, y: 54, labelX: 75, labelY: 84, label: '写死假数据 10 分钟点通体验', tone: 'green' },
        ],
      },
      {
        badge: '轻装跑通核心体验零风险',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '先测体验再接后端', tone: 'teal' },
        callouts: [
          { x: 25, y: 50, labelX: 25, labelY: 16, label: '90% 精力耗在修环境忘掉验证', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '轻装跑通再投入真库零风险', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：坐旁边指手画脚剧透',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '在旁剧透替人点' },
        callouts: [
          { x: 25, y: 26, labelX: 25, labelY: 16, label: '坐旁边不停嘴指挥“点右上角”', tone: 'red' },
          { x: 25, y: 63, labelX: 25, labelY: 84, label: '替软件作弊掩盖真实设计盲区', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：闭嘴发链接等他卡壳',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 75, y: 50, w: 42, h: 68, tone: 'green', label: '忍住不教抓盲区' },
        callouts: [
          { x: 75, y: 28, labelX: 75, labelY: 16, label: '发链接看他自点哪怕卡住 10 秒', tone: 'blue' },
          { x: 75, y: 62, labelX: 75, labelY: 84, label: '问“以为会怎样”挖出真实盲区', tone: 'green' },
        ],
      },
      {
        badge: '上线后没人蹲沙发当解说员',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '上线没人当解说员', tone: 'teal' },
        callouts: [
          { x: 25, y: 50, labelX: 25, labelY: 16, label: '上线后没人能蹲沙发教用户', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '用户卡壳之处正是该改的地方', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '模糊输入容易算出臃肿模板',
        camera: { scale: 1.2, x: 28, y: 28, drift: 'left' },
        spotlight: { x: 26, y: 25, rx: 22, ry: 20 },
        focusBox: { x: 26, y: 25, w: 40, h: 34, tone: 'red', label: '模糊输入出臃肿页' },
        callouts: [
          { x: 26, y: 25, labelX: 32, labelY: 52, label: '想法模糊直接生成易得平庸模板', tone: 'red' },
        ],
      },
      {
        badge: 'Gemini 拆 3 案主动砍掉 8 成',
        camera: { scale: 1.2, x: 72, y: 28, drift: 'right' },
        spotlight: { x: 74, y: 25, rx: 23, ry: 20 },
        focusBox: { x: 74, y: 25, w: 42, h: 34, tone: 'blue', label: '拆方案砍多余 8 成' },
        callouts: [
          { x: 74, y: 25, labelX: 68, labelY: 52, label: '先让 Gemini 拆 3 案并主动删减', tone: 'blue' },
        ],
      },
      {
        badge: '对比三条路再一击命中靶心',
        camera: { scale: 1.05, x: 50, y: 62, drift: 'in' },
        focusBox: { x: 50, y: 70, w: 84, h: 42, tone: 'green', label: '比 3 条路砍剩 2 成' },
        callouts: [
          { x: 24, y: 72, labelX: 28, labelY: 46, label: '动手前先对比三条交互路线', tone: 'teal' },
          { x: 73, y: 72, labelX: 70, labelY: 92, label: '砍掉八成多余菜单再一击命中', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '装环境配打包先劝退一半人',
        camera: { scale: 1.2, x: 28, y: 28, drift: 'left' },
        spotlight: { x: 26, y: 25, rx: 22, ry: 20 },
        focusBox: { x: 26, y: 25, w: 40, h: 34, tone: 'red', label: '环境配置高墙劝退' },
        callouts: [
          { x: 26, y: 25, labelX: 32, labelY: 52, label: '装 Node 配打包先劝退一半人', tone: 'red' },
        ],
      },
      {
        badge: 'WebContainers 浏览器秒预览',
        camera: { scale: 1.2, x: 72, y: 28, drift: 'right' },
        spotlight: { x: 74, y: 25, rx: 23, ry: 20 },
        focusBox: { x: 74, y: 25, w: 42, h: 34, tone: 'blue', label: '浏览器直跑可下载' },
        callouts: [
          { x: 74, y: 25, labelX: 68, labelY: 52, label: '浏览器沙箱直出预览并可导包', tone: 'blue' },
        ],
      },
      {
        badge: '10 分钟出链接不怕推倒重来',
        camera: { scale: 1.05, x: 50, y: 62, drift: 'in' },
        focusBox: { x: 50, y: 70, w: 84, h: 42, tone: 'green', label: '10 分钟出链敢重来' },
        callouts: [
          { x: 53, y: 68, labelX: 44, labelY: 46, label: '从点子到可点击链接缩到 10 分钟', tone: 'green' },
          { x: 78, y: 71, labelX: 74, labelY: 92, label: '试错零包袱不怕推倒重来', tone: 'teal' },
        ],
      },
    ],
  },
};
