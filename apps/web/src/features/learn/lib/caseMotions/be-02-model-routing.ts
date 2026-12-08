import type { NodeCaseMotionSpec } from './types.ts';

export const be02ModelRoutingMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '简单工单全砸旗舰模型',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 32, y: 72, labelX: 28, labelY: 26, label: '九成是简单短句工单贴标', tone: 'amber' },
          { x: 78, y: 20, labelX: 72, labelY: 16, label: '全走昂贵旗舰月烧两万块', tone: 'red' },
        ],
      },
      {
        badge: '慢且贵还错失前缀半价',
        camera: { scale: 1.22, x: 64, y: 46, drift: 'right' },
        spotlight: { x: 72, y: 46, rx: 28, ry: 40 },
        focusBox: { x: 76, y: 46, w: 40, h: 76, tone: 'red', label: '杀鸡用牛刀烧钱区' },
        callouts: [
          { x: 78, y: 20, labelX: 56, labelY: 22, label: '每条等三秒多月费飙两万', tone: 'red' },
          { x: 58, y: 74, labelX: 52, labelY: 74, label: '开头拼时间戳白丢前缀半价', tone: 'amber' },
        ],
      },
      {
        badge: 'LiteLLM 分档与固定前缀',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 52, rx: 38, ry: 38 },
        arrow: { fromX: 47, fromY: 54, toX: 74, toY: 26, label: '简单打标分流快模型', tone: 'blue' },
        callouts: [
          { x: 47, y: 54, labelX: 36, labelY: 24, label: '快模型打标旗舰只审疑难', tone: 'blue' },
          { x: 28, y: 62, labelX: 34, labelY: 80, label: '固定手册置顶时间戳放末尾', tone: 'teal' },
        ],
      },
      {
        badge: '省下 62% 耗时降至半秒',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 78, y: 46, w: 38, h: 76, tone: 'green', label: '省六成提速六倍' },
        callouts: [
          { x: 77, y: 16, labelX: 50, labelY: 22, label: '前缀命中八成耗时缩到半秒', tone: 'green' },
          { x: 84, y: 66, labelX: 72, labelY: 84, label: '每月费用压到七千多块', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '阈值调低至 0.80 求命中',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 74, y: 22, labelX: 68, labelY: 16, label: '语义缓存阈值被下调到八成', tone: 'amber' },
          { x: 64, y: 66, labelX: 46, labelY: 78, label: '不同用户订单全塞进缓存', tone: 'red' },
        ],
      },
      {
        badge: '相似度混串回错订单',
        camera: { scale: 1.22, x: 66, y: 58, drift: 'right' },
        spotlight: { x: 68, y: 64, rx: 30, ry: 30 },
        focusBox: { x: 68, y: 64, w: 50, h: 48, tone: 'red', label: '张冠李戴串单事故' },
        callouts: [
          { x: 56, y: 68, labelX: 48, labelY: 36, label: '单号问句极像缓存直接混串', tone: 'red' },
          { x: 80, y: 56, labelX: 76, labelY: 28, label: '把张先生订单回给了李先生', tone: 'red' },
        ],
      },
      {
        badge: '带号绕过 + 0.89 守门',
        camera: { scale: 1.18, x: 62, y: 50, drift: 'right' },
        spotlight: { x: 64, y: 48, rx: 32, ry: 34 },
        arrow: { fromX: 54, fromY: 50, toX: 78, toY: 50, label: '公私分流严守底线', tone: 'blue' },
        callouts: [
          { x: 54, y: 48, labelX: 46, labelY: 26, label: '带单号或写操作一律绕缓存', tone: 'blue' },
          { x: 78, y: 48, labelX: 76, labelY: 26, label: '纯科普问答设近九成高阈值', tone: 'teal' },
        ],
      },
      {
        badge: '科普秒回且零串单',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 66, y: 48, w: 50, h: 66, tone: 'green', label: '隔离旁路防串单' },
        callouts: [
          { x: 66, y: 20, labelX: 66, labelY: 16, label: '单号隔离护住每位客户隐私', tone: 'teal' },
          { x: 78, y: 58, labelX: 74, labelY: 82, label: '常见问答照样秒回串单归零', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：开头拼入秒级时间',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 64, tone: 'red', label: '前缀每秒失效' },
        callouts: [
          { x: 22, y: 36, labelX: 28, labelY: 24, label: '第一行拼动态时间秒秒变样', tone: 'red' },
          { x: 22, y: 66, labelX: 28, labelY: 76, label: '几千字前缀半价优惠全作废', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：固定前缀放最前',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 44, h: 64, tone: 'green', label: '吃满前缀半价折扣' },
        callouts: [
          { x: 74, y: 46, labelX: 72, labelY: 26, label: '固定手册规则置顶一字不改', tone: 'green' },
          { x: 76, y: 74, labelX: 74, labelY: 76, label: '当前时间挪进末条用户消息', tone: 'blue' },
        ],
      },
      {
        badge: '一字之变，半价全无',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 64, toY: 52, label: '固定前缀才能吃半价', tone: 'teal' },
        callouts: [
          { x: 22, y: 36, labelX: 24, labelY: 18, label: '开头多一秒整篇前缀缓存废', tone: 'red' },
          { x: 74, y: 46, labelX: 75, labelY: 18, label: '把固定前缀放最前稳拿半价', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：0.80 阈值全塞缓存',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 32 },
        focusBox: { x: 24, y: 52, w: 42, h: 60, tone: 'red', label: '私有数据混串' },
        callouts: [
          { x: 24, y: 32, labelX: 28, labelY: 24, label: '保密与个人请求全往里塞', tone: 'red' },
          { x: 22, y: 68, labelX: 28, labelY: 76, label: '阈值过低极易错回他人单号', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：隔离私有与高阈值',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 76, y: 50, w: 42, h: 68, tone: 'green', label: '门禁拦截私有查询' },
        callouts: [
          { x: 79, y: 31, labelX: 74, labelY: 25, label: '纯只读科普阈值卡死高标准', tone: 'green' },
          { x: 73, y: 69, labelX: 74, labelY: 76, label: '含单号或改写操作直接跳过', tone: 'blue' },
        ],
      },
      {
        badge: '命中率不能赌错数据',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 54, toX: 66, toY: 54, label: '隔离私有查询与缓存', tone: 'teal' },
        callouts: [
          { x: 22, y: 52, labelX: 24, labelY: 18, label: '差个数字单号竟被当同一句', tone: 'red' },
          { x: 76, y: 46, labelX: 75, labelY: 18, label: '隔离私有查询稳守零串单线', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '写死模型既贵又怕断流',
        camera: { scale: 1.1, x: 46, y: 52, drift: 'in' },
        spotlight: { x: 36, y: 50, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 52, labelY: 22, label: '写死唯一模型烧钱且怕抽风', tone: 'amber' },
        ],
      },
      {
        badge: 'Router 别名分档与兜底',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 38 },
        focusBox: { x: 72, y: 48, w: 48, h: 74, tone: 'blue', label: '快慢双档路由' },
        arrow: { fromX: 46, fromY: 48, toX: 72, toY: 24, label: '快模型分流加主备兜底', tone: 'blue' },
        callouts: [
          { x: 72, y: 20, labelX: 64, labelY: 24, label: '简单打标走快模型省钱提速', tone: 'teal' },
          { x: 76, y: 74, labelX: 66, labelY: 74, label: '主路限流报错秒切备用厂商', tone: 'blue' },
        ],
      },
      {
        badge: '代码写别名，调度归网关',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 72, y: 48, w: 48, h: 76, tone: 'green', label: '省钱不断流' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 18, label: '只喊快或聪明把调度交网关', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '重复问法每次重算白花钱',
        camera: { scale: 1.1, x: 46, y: 52, drift: 'in' },
        spotlight: { x: 32, y: 54, rx: 28, ry: 36 },
        callouts: [
          { x: 31, y: 27, labelX: 52, labelY: 20, label: '几千人重复问同句每次重算', tone: 'amber' },
        ],
      },
      {
        badge: '高阈值公告栏 + 私有锁门',
        camera: { scale: 1.18, x: 52, y: 54, drift: 'in' },
        spotlight: { x: 54, y: 54, rx: 38, ry: 34 },
        focusBox: { x: 82, y: 56, w: 30, h: 62, tone: 'blue', label: '私密实时区' },
        arrow: { fromX: 34, fromY: 78, toX: 78, toY: 62, label: '私密查询绕过公告栏', tone: 'blue' },
        callouts: [
          { x: 36, y: 80, labelX: 32, labelY: 32, label: '纯只读问句高阈值秒出结果', tone: 'teal' },
          { x: 82, y: 34, labelX: 74, labelY: 24, label: '私密与写操作锁门直连模型', tone: 'blue' },
        ],
      },
      {
        badge: '只抄纯只读，卡死高门槛',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 33, y: 56, w: 46, h: 68, tone: 'green', label: '纯只读公告栏' },
        callouts: [
          { x: 78, y: 56, labelX: 72, labelY: 18, label: '只抄纯只读答案并卡高底线', tone: 'green' },
        ],
      },
    ],
  },
};
