import type { NodeCaseMotionSpec } from './types.ts';

export const sec06ResilienceChaosReleaseMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '大促主模型超时共用连接池',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 54, labelX: 26, labelY: 20, label: '大促导购与主站共用连接池', tone: 'amber' },
          { x: 74, y: 52, labelX: 72, labelY: 78, label: '外部大模型晚高峰突发拥堵', tone: 'red' },
        ],
      },
      {
        badge: '死等重试拖垮全站登录下单',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 50, w: 38, h: 56, tone: 'red', label: '连累主站登录全瘫痪' },
        callouts: [
          { x: 64, y: 38, labelX: 56, labelY: 22, label: '每条卡半分钟还同步试三次', tone: 'red' },
          { x: 76, y: 64, labelX: 72, labelY: 78, label: '打满连接池连登录下单全挂', tone: 'red' },
        ],
      },
      {
        badge: '滑动熔断闸 + 隔离专用池',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 32, fromY: 52, toX: 72, toY: 48, label: '错率超四成秒切备降', tone: 'blue' },
        callouts: [
          { x: 32, y: 52, labelX: 30, labelY: 24, label: '错误超四成立刻跳开备用节点', tone: 'blue' },
          { x: 72, y: 48, labelX: 72, labelY: 76, label: '拆分专用连接池并限死总超时', tone: 'teal' },
        ],
      },
      {
        badge: '3 秒切备降主站 100% 稳定',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 42, h: 62, tone: 'green', label: '三秒切换主站百分百稳' },
        callouts: [
          { x: 46, y: 44, labelX: 34, labelY: 20, label: '三秒自动切流备降云端节点', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '核心交易稳居百分百可用', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '全量直推新模型与新提示词',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 30, y: 52, labelX: 28, labelY: 20, label: '自测十几条看着很美直接切', tone: 'amber' },
          { x: 74, y: 54, labelX: 72, labelY: 78, label: '未做灰度放量一次性推全站', tone: 'red' },
        ],
      },
      {
        badge: '长尾枚举乱翻线上崩 30%',
        camera: { scale: 1.24, x: 67, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 52, w: 40, h: 58, tone: 'red', label: '线上格式崩坏三成' },
        callouts: [
          { x: 64, y: 40, labelX: 56, labelY: 22, label: '遇真实多语言数据全乱套', tone: 'red' },
          { x: 76, y: 66, labelX: 72, labelY: 78, label: '枚举字段吐中文解析崩三成', tone: 'red' },
        ],
      },
      {
        badge: '24h 影子对照 + 渐进灰度',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 50, label: '影子验证再一成切流', tone: 'teal' },
        callouts: [
          { x: 30, y: 50, labelX: 30, labelY: 24, label: '先跑一天半成影子旁路对标', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '达标后按一成半数渐进切流', tone: 'teal' },
        ],
      },
      {
        badge: '影子捕获 4 类 Bug 零回滚',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 44, h: 62, tone: 'green', label: '发版全程零故障回滚' },
        callouts: [
          { x: 46, y: 46, labelX: 34, labelY: 20, label: '影子阶段提前捕获四类兼容病', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '正式切流实现零故障零回滚', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：报错原地无间隔连试 5 次',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '死扛重试加速自垮' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '上游报错立刻原地连试五次', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '把自家机器与上游同时堵死', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：带抖动退避 + 熔断秒切',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '快失败热切备用厂商' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '带抖动退避最多试一到两次', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '超限弹开熔断闸秒切备降线', tone: 'green' },
        ],
      },
      {
        badge: '快速失败切备降才保不断线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '原地死扛改熔断备降', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '齐步重试只会加剧全站雪崩', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '快失败热切保住核心不断线', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：新提示词 100% 推全站',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '全站一起陪跑爆雷' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '新提示词与模型直接推全站', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '长尾一歪全站用户跟着出错', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：先影子对照再渐进灰度',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '爆炸半径锁在最小' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '先放一成以内影子旁路验格式', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '绿灯稳过再分批扩大放量', tone: 'green' },
        ],
      },
      {
        badge: '概率波动系统必靠灰度锁险',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '一刀全推改影子灰度', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '小样本盲测极易漏掉长尾偏移', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '灰度放量把事故半径缩最小', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '手写多云熔断灰度维护极高',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '直连多家模型手写熔断难维护', tone: 'amber' },
        ],
      },
      {
        badge: 'Portkey 内置备降与加权灰度',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'blue', label: 'Portkey 容灾调度网关' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '配置驱动自动切备降', tone: 'blue' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '内置备降策略与加权灰度切流', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '自动熔断并统一多厂商协议', tone: 'teal' },
        ],
      },
      {
        badge: '高可用容灾策略收归网关层',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '容灾收拢网关配置层' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '高可用容灾交给网关配置管', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '裸循环重试无退避打死上游',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '裸循环重试没退避再打死上游', tone: 'amber' },
        ],
      },
      {
        badge: 'Tenacity 精准重试 + 抖动退避',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'teal', label: 'Tenacity 抖动退避' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '加随机抖动错峰重试', tone: 'teal' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '按异常类型精准决定是否重试', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '指数退避叠加随机抖动错开峰', tone: 'teal' },
        ],
      },
      {
        badge: '不盲试非幂等必加随机抖动',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '幂等错峰退避铁律' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '重试只配幂等并必加随机抖动', tone: 'green' },
        ],
      },
    ],
  },
};
