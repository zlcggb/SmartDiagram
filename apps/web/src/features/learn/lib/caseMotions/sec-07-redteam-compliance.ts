import type { NodeCaseMotionSpec } from './types.ts';

export const sec07RedteamComplianceMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '顺手微调客服系统提示语气',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 54, labelX: 26, labelY: 20, label: '研发微调语气让客服更热情', tone: 'amber' },
          { x: 74, y: 52, labelX: 72, labelY: 78, label: '自己试聊两句准备直接合并', tone: 'red' },
        ],
      },
      {
        badge: '热情话术削弱越权与脱敏防线',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 50, w: 38, h: 56, tone: 'red', label: '热情语气悄悄洞穿护栏' },
        callouts: [
          { x: 64, y: 38, labelX: 56, labelY: 22, label: '满足一切需求口吻削弱了防线', tone: 'red' },
          { x: 76, y: 64, labelX: 72, labelY: 78, label: '跨租户试探与套词悄然失守', tone: 'red' },
        ],
      },
      {
        badge: 'CI 跑 120 条红队当场拦 PR',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 32, fromY: 52, toX: 72, toY: 48, label: '红队失败立即拦合入', tone: 'blue' },
        callouts: [
          { x: 32, y: 52, labelX: 30, labelY: 24, label: '代码合入自动拉百余条红队', tone: 'blue' },
          { x: 72, y: 48, labelX: 72, labelY: 76, label: '爆出七条逃逸立即红灯拦截', tone: 'teal' },
        ],
      },
      {
        badge: '安全回退扼杀在代码合并前',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 42, h: 62, tone: 'green', label: '带病版本绝不入生产' },
        callouts: [
          { x: 46, y: 44, labelX: 34, labelY: 20, label: '线上安全倒退被提前挡在门外', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '每次改词都经过对抗体检', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '头部银行尽调严查审计防篡改',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 30, y: 52, labelX: 28, labelY: 20, label: '银行竞标严审工具日志防篡改', tone: 'amber' },
          { x: 74, y: 54, labelX: 72, labelY: 78, label: '普通文本与业务表极易被改', tone: 'red' },
        ],
      },
      {
        badge: '可变业务表无法自证未删改',
        camera: { scale: 1.24, x: 67, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 52, w: 40, h: 58, tone: 'red', label: '可变日志拿不出铁证' },
        callouts: [
          { x: 64, y: 40, labelX: 56, labelY: 22, label: '后台可随手更新抹掉操作痕迹', tone: 'red' },
          { x: 76, y: 66, labelX: 72, labelY: 78, label: '遇到合规巡检无法自证清白', tone: 'red' },
        ],
      },
      {
        badge: '只追加表 + SHA-256 哈希链',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 50, label: '前后条哈希串联成链', tone: 'teal' },
        callouts: [
          { x: 30, y: 50, labelX: 30, labelY: 24, label: '启用禁用删改的只追加审计表', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '每条串联上条哈希算摘要签名', tone: 'teal' },
        ],
      },
      {
        badge: '篡改一字即穿帮满分拿下大单',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 44, h: 62, tone: 'green', label: '偷改一字全链秒报警' },
        callouts: [
          { x: 46, y: 46, labelX: 34, labelY: 20, label: '现场偷改一字立刻触发报错', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '合规官满分认可稳稳拿下大单', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：凭感觉手测两条就上线',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '人肉盲测覆盖面极窄' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '上线前手动聊两句就算过安全', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '改两字就暗中倒退毫不知情', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：CI 自动化红队门禁卡死',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '五大攻击面发版门禁' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '五大攻击面脚本接入发布流', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '拦截率不达标当场阻止上线', tone: 'green' },
        ],
      },
      {
        badge: '自动化回归才能守住安全底线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '手动试聊改红队门禁', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '手测覆盖太窄抓不住隐形倒退', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '红队门禁让带病代码进不去', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：前后套慢旗舰做 3 秒审查',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '卡顿三秒毁掉体验' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '出入口全套旗舰大模型重审', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '首字延迟暴增三秒用户卡走', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：50ms 规则加轻量双向护栏',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '低延迟挡九成五攻击' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '规则加轻量分类器五十毫秒过', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '边缘疑难样本异步再做精查', tone: 'green' },
        ],
      },
      {
        badge: '毫秒快筛兼顾安全与流畅体验',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '重模型慢审改快护栏', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '重型复审拖垮响应且成本翻倍', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '快速护栏兼顾低延迟与防泄密', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '人脑难穷举百种越狱变形',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '靠人脑凑测例难穷举越狱花招', tone: 'amber' },
        ],
      },
      {
        badge: 'Garak 自动化漏洞扫描探针',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'blue', label: 'Garak 自动漏洞扫描' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '百类探针轰炸产评分', tone: 'blue' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '内置越狱注入泄露海量探针', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '批量扫接口自动出漏洞评分', tone: 'teal' },
        ],
      },
      {
        badge: '定期专业扫描暴露安全盲区',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '定期漏洞扫描挖盲区' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '定期用专业扫描器暴露盲区', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '扫描结果常和发版流程脱节',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '安全扫完报告和发版卡点脱节', tone: 'amber' },
        ],
      },
      {
        badge: 'Promptfoo 专属红队卡死发布线',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'teal', label: 'Promptfoo 发布回归卡' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '攻击用例变发布测试', tone: 'teal' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '声明配置针对自家工具的红队', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '直嵌发布流水线不过即阻断', tone: 'teal' },
        ],
      },
      {
        badge: '攻击向量写成常态化发版测试',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '攻防用例常态化门禁' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '把红队攻击写成常态发版测试', tone: 'green' },
        ],
      },
    ],
  },
};
