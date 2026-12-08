import type { NodeCaseMotionSpec } from './types.ts';

export const sec05FinopsQuotaLedgerMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '免登录体验仅靠脆弱限次',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 54, labelX: 26, labelY: 20, label: '免费体验区仅靠前端限次数', tone: 'amber' },
          { x: 74, y: 52, labelX: 72, labelY: 78, label: '黑灰产脚本半夜瞄准入口', tone: 'red' },
        ],
      },
      {
        badge: '一夜薅走 1.2 万元全月预算',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 50, w: 38, h: 56, tone: 'red', label: '并发薅走万元余额' },
        callouts: [
          { x: 64, y: 38, labelX: 56, labelY: 22, label: '脚本删饼干切代理并发狂刷', tone: 'red' },
          { x: 76, y: 64, labelX: 72, labelY: 78, label: '一觉醒来烧光万元全月额度', tone: 'red' },
        ],
      },
      {
        badge: 'Turnstile 人机 + 原子预扣锁',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 32, fromY: 52, toX: 72, toY: 48, label: '人机拦脚本再锁押金', tone: 'blue' },
        callouts: [
          { x: 32, y: 52, labelX: 30, labelY: 24, label: '门口叠加人机验证与滑动频控', tone: 'blue' },
          { x: 72, y: 48, labelX: 72, labelY: 76, label: '动口前先走原子预扣冻结', tone: 'teal' },
        ],
      },
      {
        badge: '刷量恶意请求拦截 99.8%',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 42, h: 62, tone: 'green', label: '恶意刷量拦截九成九八' },
        callouts: [
          { x: 46, y: 44, labelX: 34, labelY: 20, label: '刷量拦截率高达九成九八', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '预算从此稳守再无半夜蒸发', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '99 元包月不限量卖给企业',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 30, y: 52, labelX: 28, labelY: 20, label: '按固定低月费卖全功能工作台', tone: 'amber' },
          { x: 74, y: 54, labelX: 72, labelY: 78, label: '未对高耗能功能做分模块记账', tone: 'red' },
        ],
      },
      {
        badge: '批量提取单客成本 400 元倒贴',
        camera: { scale: 1.24, x: 67, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 52, w: 40, h: 58, tone: 'red', label: '客单价九九倒贴四百' },
        callouts: [
          { x: 64, y: 40, labelX: 56, labelY: 22, label: '少数大户狂挂跑批量文档提取', tone: 'red' },
          { x: 76, y: 66, labelX: 72, labelY: 78, label: '单客成本四百远超九九月费', tone: 'red' },
        ],
      },
      {
        badge: 'FinOps 账本分账 + 路由降本',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 50, label: '分账定位再分档调价', tone: 'teal' },
        callouts: [
          { x: 30, y: 50, labelX: 30, labelY: 24, label: '账本打标精准定位亏本功能', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '重算力走配额轻任务切快模型', tone: 'teal' },
        ],
      },
      {
        badge: '毛利率从 -18% 扭正至 +61%',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 44, h: 62, tone: 'green', label: '毛利转正突破六成' },
        callouts: [
          { x: 46, y: 46, labelX: 34, labelY: 20, label: '三个月综合毛利转正破六成', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '每一份功能成本全都一清二楚', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：先查余额吐完再扣费',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '并发竞态扣穿负数' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '先查余额有剩就一齐放行', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '并发十个请求直接扣穿成负', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：原子预扣加精确退补',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '先锁押金再多退少补' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '吐字前原子指令冻结最大押金', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '结束后按实际消耗多退少补', tone: 'green' },
        ],
      },
      {
        badge: '加油先锁押金严防并发跑单',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '查扣分离改原子预扣', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '检查与扣费分离必被并发穿仓', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '先扣押金再结算一分也不超', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：只存孤立余额数值加减',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '涂改余额查无实据' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '库里只存单个余额数字直接改', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '超时重试或投诉时根本没法查', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：幂等只追加流水账本',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '预扣结算退款全留痕' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '改用只追加账本记预扣与退补', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '带上幂等请求号防重复扣钱', tone: 'green' },
        ],
      },
      {
        badge: '幂等流水账本对账万无一失',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '单字段加减改流水账', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '单改数字出事就成查无实据', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '幂等流水账本对账万无一失', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '混合用量计费自研极易算错',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '时长字数混算自研极易算错', tone: 'amber' },
        ],
      },
      {
        badge: 'Lago 幂等上报 + 预付拦截',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'blue', label: 'Lago 不可变账本' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '事件幂等上报实时拦', tone: 'blue' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '幂等上报用时与沙箱耗时', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '预付费钱包支持实时余额拦截', tone: 'teal' },
        ],
      },
      {
        badge: '计费核心在幂等流水账本',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '幂等流水不可变账本' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '计费靠幂等流水别靠改数字', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '多团队共用主密钥花超分不清',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '全员共用主密钥花超分不清谁', tone: 'amber' },
        ],
      },
      {
        badge: 'LiteLLM 虚拟 Key 预算封顶',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'teal', label: 'Virtual Keys 预算隔离' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '虚拟钥匙各自设上限', tone: 'teal' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '按团队与环境签发独立虚拟匙', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '单独挂载预算封顶与分账统计', tone: 'teal' },
        ],
      },
      {
        badge: '尽早签发虚拟 Key 设预算顶',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '分权虚拟预算封顶' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '尽早发独立虚拟钥设预算封顶', tone: 'green' },
        ],
      },
    ],
  },
};
