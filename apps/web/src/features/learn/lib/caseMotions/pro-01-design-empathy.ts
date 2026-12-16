import type { NodeCaseMotionSpec } from './types.ts';

export const pro01DesignEmpathyMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '贪大求全列了 18 个页面',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 72, y: 44, labelX: 68, labelY: 16, label: '想做全科学习平台列 18 页', tone: 'amber' },
          { x: 36, y: 56, labelX: 30, labelY: 84, label: '未问用户先肝注册登录界面', tone: 'blue' },
        ],
      },
      {
        badge: '第 3 天卡在登录界面想放弃',
        camera: { scale: 1.22, x: 60, y: 52, drift: 'right' },
        spotlight: { x: 64, y: 52, rx: 34, ry: 38 },
        focusBox: { x: 74, y: 46, w: 40, h: 58, tone: 'red', label: '18 页重负卡死' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 16, label: '打卡勋章题库估耗时两月', tone: 'amber' },
          { x: 38, y: 58, labelX: 36, labelY: 82, label: '第 3 天卡在登录界面想放弃', tone: 'red' },
        ],
      },
      {
        badge: '聊 4 位同事锚定报错红字',
        camera: { scale: 1.2, x: 42, y: 48, drift: 'left' },
        spotlight: { x: 34, y: 48, rx: 30, ry: 38 },
        arrow: { fromX: 34, fromY: 46, toX: 66, toY: 46, label: 'POV 剪掉 17 页', tone: 'blue' },
        callouts: [
          { x: 24, y: 32, labelX: 28, labelY: 16, label: '聊 4 位同事揪出终端红字痛', tone: 'blue' },
          { x: 48, y: 62, labelX: 48, labelY: 84, label: 'POV 锁死：10 秒白话译报错', tone: 'teal' },
        ],
      },
      {
        badge: '1 页工具 3 天落地救急',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 76, y: 44, w: 40, h: 68, tone: 'green', label: '1 页工具救急上线' },
        callouts: [
          { x: 76, y: 34, labelX: 70, labelY: 16, label: '18 页砍成单页传图出解法', tone: 'green' },
          { x: 76, y: 68, labelX: 70, labelY: 84, label: '三天落地真帮同事救急', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '30 人礼貌点赞却只剩 2 日活',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 24, y: 42, labelX: 28, labelY: 16, label: '群里发问卷收到 30 个点赞', tone: 'amber' },
          { x: 74, y: 44, labelX: 74, labelY: 18, label: '上线文案工具日活却只有 2', tone: 'red' },
        ],
      },
      {
        badge: '问“你会用吗”收获虚高假赞',
        camera: { scale: 1.22, x: 60, y: 50, drift: 'right' },
        spotlight: { x: 64, y: 50, rx: 34, ry: 38 },
        focusBox: { x: 74, y: 46, w: 42, h: 66, tone: 'red', label: '礼貌假夸奖翻车' },
        callouts: [
          { x: 26, y: 34, labelX: 28, labelY: 18, label: '问“你会用吗”得虚高支持', tone: 'amber' },
          { x: 76, y: 60, labelX: 72, labelY: 84, label: '无人打开，白接一堆大模型', tone: 'red' },
        ],
      },
      {
        badge: '15 分钟访谈挖出贴图痛点',
        camera: { scale: 1.2, x: 38, y: 48, drift: 'left' },
        spotlight: { x: 26, y: 48, rx: 28, ry: 38 },
        arrow: { fromX: 38, fromY: 48, toX: 60, toY: 48, label: '挖出 40m 贴图痛', tone: 'blue' },
        callouts: [
          { x: 16, y: 26, labelX: 26, labelY: 16, label: '15 分钟语音只问昨天卡哪步', tone: 'blue' },
          { x: 24, y: 58, labelX: 28, labelY: 84, label: '发现手贴参数角标耗 40 分钟', tone: 'teal' },
        ],
      },
      {
        badge: '5 位店主当天自发转给同行',
        camera: { scale: 1.04, x: 56, y: 48, drift: 'in' },
        focusBox: { x: 74, y: 46, w: 46, h: 66, tone: 'green', label: '5 位店主自发裂变' },
        callouts: [
          { x: 65, y: 40, labelX: 62, labelY: 16, label: '改为一键贴图角标加口语文案', tone: 'green' },
          { x: 86, y: 52, labelX: 74, labelY: 84, label: '内测 5 位店主当天转给同行', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：先写两周首页和数据库',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '先写两周没人用' },
        callouts: [
          { x: 25, y: 28, labelX: 25, labelY: 16, label: '刚冒灵感就写首页建库两周', tone: 'red' },
          { x: 25, y: 72, labelX: 25, labelY: 84, label: '做完才问好不好已白费工夫', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：1 小时先访谈再锁 POV',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 75, y: 50, w: 42, h: 68, tone: 'green', label: '1 小时先锁 POV' },
        callouts: [
          { x: 75, y: 28, labelX: 75, labelY: 16, label: '1 小时找 3~5 人复盘上次做法', tone: 'blue' },
          { x: 75, y: 67, labelX: 75, labelY: 84, label: 'POV 一句话锁死痛点再动手', tone: 'green' },
        ],
      },
      {
        badge: '前 1 小时访谈救回 100 小时',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '访谈 1h 救回 100h', tone: 'teal' },
        callouts: [
          { x: 25, y: 50, labelX: 25, labelY: 16, label: '方向跑偏写越快返工越多', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '前 1 小时访谈省 100 小时', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：推销诱导问每月买不买',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '推销诱导得假赞' },
        callouts: [
          { x: 25, y: 27, labelX: 25, labelY: 16, label: '问“10 块你买吗”诱导说好', tone: 'red' },
          { x: 25, y: 70, labelX: 25, labelY: 84, label: '礼貌敷衍真上线没人掏钱', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：只追问上周真实耗时',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 36 },
        focusBox: { x: 75, y: 50, w: 42, h: 68, tone: 'green', label: '挖过去真实耗时' },
        callouts: [
          { x: 75, y: 26, labelX: 75, labelY: 16, label: '绝不提点子只问上周怎么弄', tone: 'blue' },
          { x: 75, y: 64, labelX: 75, labelY: 84, label: '抓出花时间硬扛的真刚需', tone: 'green' },
        ],
      },
      {
        badge: '过去花掉的时间才暴露真刚需',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '事实行为胜过承诺', tone: 'teal' },
        callouts: [
          { x: 25, y: 50, labelX: 25, labelY: 16, label: '假设未来只会换来客套支持', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '过去投入的时间与笨办法为真', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '警惕拿技术锤子到处找钉子',
        camera: { scale: 1.2, x: 30, y: 28, drift: 'left' },
        spotlight: { x: 26, y: 25, rx: 22, ry: 20 },
        focusBox: { x: 26, y: 25, w: 40, h: 34, tone: 'red', label: '拿锤子乱找钉子' },
        callouts: [
          { x: 26, y: 25, labelX: 32, labelY: 52, label: '手握新技术把所有事当钉子', tone: 'red' },
        ],
      },
      {
        badge: '同理心与 POV 必须独立前置',
        camera: { scale: 1.2, x: 70, y: 28, drift: 'right' },
        spotlight: { x: 74, y: 25, rx: 24, ry: 22 },
        focusBox: { x: 74, y: 25, w: 42, h: 34, tone: 'blue', label: '前两步独立前置' },
        arrow: { fromX: 46, fromY: 25, toX: 56, toY: 25, label: '停锤先看人', tone: 'blue' },
        callouts: [
          { x: 74, y: 25, labelX: 68, labelY: 52, label: '同理心与 POV 必须独立先做', tone: 'blue' },
        ],
      },
      {
        badge: '盯紧用户皱眉的那一秒',
        camera: { scale: 1.05, x: 50, y: 60, drift: 'in' },
        focusBox: { x: 50, y: 70, w: 84, h: 42, tone: 'green', label: '盯紧皱眉那一秒' },
        callouts: [
          { x: 26, y: 72, labelX: 30, labelY: 46, label: '观察真实用户皱眉的那一秒', tone: 'teal' },
          { x: 74, y: 70, labelX: 70, labelY: 92, label: '好产品不在键盘里在现场', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '亲友善意夸奖会给虚假信心',
        camera: { scale: 1.2, x: 28, y: 28, drift: 'left' },
        spotlight: { x: 26, y: 25, rx: 22, ry: 20 },
        focusBox: { x: 26, y: 25, w: 40, h: 34, tone: 'red', label: '善意赞美误导' },
        callouts: [
          { x: 26, y: 25, labelX: 32, labelY: 52, label: '亲友怕伤心只会哄着说挺好', tone: 'red' },
        ],
      },
      {
        badge: 'The Mom Test 访谈三条铁律',
        camera: { scale: 1.2, x: 72, y: 28, drift: 'right' },
        spotlight: { x: 74, y: 25, rx: 23, ry: 20 },
        focusBox: { x: 74, y: 25, w: 42, h: 34, tone: 'blue', label: '访谈三条铁律' },
        callouts: [
          { x: 74, y: 25, labelX: 68, labelY: 52, label: '谈对方生活、问过去、少说多听', tone: 'blue' },
        ],
      },
      {
        badge: '上周花 200 拼表胜过百句夸',
        camera: { scale: 1.05, x: 50, y: 62, drift: 'in' },
        focusBox: { x: 50, y: 70, w: 84, h: 42, tone: 'green', label: '真花钱远胜百句夸' },
        callouts: [
          { x: 74, y: 74, labelX: 68, labelY: 46, label: '“上周花 200 拼表”才是真需求', tone: 'green' },
          { x: 24, y: 60, labelX: 30, labelY: 92, label: '远胜过一百句“听起来不错”', tone: 'teal' },
        ],
      },
    ],
  },
};
