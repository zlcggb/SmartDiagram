import type { NodeCaseMotionSpec } from './types.ts';

export const be07ProdOpsMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '只卡次数放过巨型长文',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 34, y: 74, labelX: 28, labelY: 16, label: '闸机只卡每分钟 20 次请求', tone: 'amber' },
          { x: 86, y: 28, labelX: 74, labelY: 66, label: '300 页长合同瞬间烧穿额度', tone: 'red' },
        ],
      },
      {
        badge: 'RPM 绿灯但 TPM 烧爆',
        camera: { scale: 1.24, x: 74, y: 30, drift: 'right' },
        spotlight: { x: 76, y: 28, rx: 28, ry: 28 },
        focusBox: { x: 86, y: 28, w: 22, h: 46, tone: 'red', label: 'TPM 彻底烧爆' },
        callouts: [
          { x: 63, y: 28, labelX: 48, labelY: 22, label: '未超 20 次请求闸机放行', tone: 'amber' },
          { x: 86, y: 32, labelX: 76, labelY: 66, label: '每次塞巨文 3 分钟烧光钱', tone: 'red' },
        ],
      },
      {
        badge: 'RPM + TPM 双限流守卫',
        camera: { scale: 1.22, x: 74, y: 34, drift: 'right' },
        spotlight: { x: 75, y: 30, rx: 26, ry: 28 },
        arrow: { fromX: 64, fromY: 28, toX: 86, toY: 28, label: '双维扣减分钟预算', tone: 'blue' },
        callouts: [
          { x: 64, y: 26, labelX: 46, labelY: 20, label: '进门先核验次数与字数预算', tone: 'blue' },
          { x: 86, y: 28, labelX: 76, labelY: 64, label: '超额长文立即拦下保总额', tone: 'teal' },
        ],
      },
      {
        badge: '互不拖垮且账单明晰',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 75, y: 29, w: 46, h: 46, tone: 'green', label: '双表稳在安全区' },
        callouts: [
          { x: 75, y: 26, labelX: 34, labelY: 16, label: '跑批再也拖不垮公司总账户', tone: 'green' },
          { x: 72, y: 68, labelX: 74, labelY: 82, label: '各项目每月花费一清二楚', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '脚本跑通面板却一片空白',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 52, y: 42, labelX: 48, labelY: 16, label: '凌晨跑通日报却查无日志', tone: 'amber' },
          { x: 86, y: 34, labelX: 76, labelY: 78, label: '进程秒退出把队列一起关没', tone: 'red' },
        ],
      },
      {
        badge: '异步线程未发净就被强杀',
        camera: { scale: 1.2, x: 64, y: 42, drift: 'right' },
        spotlight: { x: 66, y: 40, rx: 32, ry: 28 },
        focusBox: { x: 54, y: 41, w: 30, h: 38, tone: 'red', label: '面板全空一条未传' },
        callouts: [
          { x: 84, y: 34, labelX: 74, labelY: 66, label: '秒退进程忘调 flush()', tone: 'red' },
          { x: 54, y: 42, labelX: 48, labelY: 20, label: '内存队列里的日志全被清空', tone: 'amber' },
        ],
      },
      {
        badge: 'finally 保底必调 flush()',
        camera: { scale: 1.2, x: 48, y: 54, drift: 'in' },
        spotlight: { x: 46, y: 54, rx: 28, ry: 32 },
        arrow: { fromX: 33, fromY: 69, toX: 52, toY: 42, label: '退出前把队列冲刷上报', tone: 'blue' },
        callouts: [
          { x: 33, y: 69, labelX: 32, labelY: 36, label: '退出兜底必调 flush()', tone: 'blue' },
          { x: 53, y: 40, labelX: 68, labelY: 24, label: '清空内存队列再安全退进程', tone: 'teal' },
        ],
      },
      {
        badge: '200 篇摘要全量稳稳留证',
        camera: { scale: 1.04, x: 52, y: 48, drift: 'in' },
        focusBox: { x: 52, y: 40, w: 30, h: 28, tone: 'green', label: '全链路 Trace 完整' },
        callouts: [
          { x: 52, y: 38, labelX: 48, labelY: 14, label: '200 篇耗时原文花费全留档', tone: 'green' },
          { x: 84, y: 34, labelX: 74, labelY: 78, label: '等货发净关门一条都不丢', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：跑完直接强杀进程',
        camera: { scale: 1.22, x: 25, y: 46, drift: 'left' },
        spotlight: { x: 25, y: 48, rx: 24, ry: 36 },
        focusBox: { x: 26, y: 56, w: 34, h: 24, tone: 'red', label: '日志未发车被清空' },
        callouts: [
          { x: 26, y: 24, labelX: 25, labelY: 16, label: '短脚本跑完业务直接退进程', tone: 'amber' },
          { x: 26, y: 56, labelX: 28, labelY: 76, label: '异步上报队列随进程一起毁', tone: 'red' },
        ],
      },
      {
        badge: '稳妥：显式 flush() 传净落库',
        camera: { scale: 1.22, x: 75, y: 48, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 24, ry: 40 },
        focusBox: { x: 75, y: 68, w: 38, h: 48, tone: 'green', label: '冲刷完稳妥落库' },
        callouts: [
          { x: 75, y: 24, labelX: 60, labelY: 36, label: '退出或停机钩子必调 flush', tone: 'blue' },
          { x: 75, y: 80, labelX: 84, labelY: 68, label: '全部 Span 攒批排空落进库', tone: 'green' },
        ],
      },
      {
        badge: '停机前别拍翻日志货车',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 54, toX: 64, toY: 54, label: '攒批线程靠 flush 发净', tone: 'teal' },
        callouts: [
          { x: 26, y: 56, labelX: 26, labelY: 38, label: '进程退太快拍翻异步日志车', tone: 'red' },
          { x: 75, y: 82, labelX: 76, labelY: 68, label: 'flush 等发完所有日志才退', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：单限 RPM 且容器裸奔',
        camera: { scale: 1.22, x: 24, y: 54, drift: 'left' },
        spotlight: { x: 21, y: 58, rx: 22, ry: 28 },
        focusBox: { x: 20, y: 60, w: 36, h: 34, tone: 'red', label: '只卡次数漏洞百出' },
        callouts: [
          { x: 20, y: 58, labelX: 24, labelY: 32, label: '只限次数放行十万字长文', tone: 'red' },
          { x: 28, y: 66, labelX: 26, labelY: 82, label: '容器开 root 裸奔风险极高', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：双维限流 + 非 root',
        camera: { scale: 1.22, x: 74, y: 50, drift: 'right' },
        spotlight: { x: 73, y: 50, rx: 25, ry: 40 },
        focusBox: { x: 72, y: 26, w: 42, h: 36, tone: 'green', label: '非 root 防爆隔离罩' },
        callouts: [
          { x: 72, y: 22, labelX: 66, labelY: 18, label: '两阶段锁依赖并切非 root', tone: 'green' },
          { x: 84, y: 72, labelX: 72, labelY: 50, label: 'RPM 与 TPM 双表齐卡防爆', tone: 'blue' },
        ],
      },
      {
        badge: '防刷预算也守住宿主机',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 58, toX: 56, toY: 70, label: '次数 + Token + 权限齐控', tone: 'teal' },
        callouts: [
          { x: 20, y: 58, labelX: 24, labelY: 22, label: '20 次超长文照样刷爆额度', tone: 'red' },
          { x: 72, y: 26, labelX: 74, labelY: 46, label: '非 root 运行守住系统安全', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '变慢与幻觉两眼一抹黑',
        camera: { scale: 1.1, x: 58, y: 48, drift: 'in' },
        spotlight: { x: 64, y: 50, rx: 32, ry: 28 },
        callouts: [
          { x: 64, y: 48, labelX: 54, labelY: 16, label: '出了慢查或胡说只能靠猜', tone: 'amber' },
        ],
      },
      {
        badge: '全链路 Span 穿成一条线',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 66, y: 52, rx: 30, ry: 28 },
        focusBox: { x: 64, y: 50, w: 56, h: 42, tone: 'blue', label: '检索/重排/模型 Trace' },
        arrow: { fromX: 42, fromY: 38, toX: 86, toY: 38, label: '全程打标并算清耗时', tone: 'blue' },
        callouts: [
          { x: 64, y: 38, labelX: 58, labelY: 20, label: '拆步骤打上用户与项目标签', tone: 'blue' },
          { x: 82, y: 62, labelX: 74, labelY: 78, label: '停机或退出前必调 flush()', tone: 'teal' },
        ],
      },
      {
        badge: '排错从半天缩到两分钟',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 64, y: 54, w: 56, h: 44, tone: 'green', label: '耗时与账单一目了然' },
        callouts: [
          { x: 64, y: 54, labelX: 54, labelY: 16, label: '原文耗时费用全串在一条线上', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '涉密数据严禁上传公网',
        camera: { scale: 1.1, x: 62, y: 46, drift: 'in' },
        spotlight: { x: 64, y: 48, rx: 30, ry: 32 },
        callouts: [
          { x: 78, y: 34, labelX: 60, labelY: 16, label: '涉密提示词严禁传公网平台', tone: 'amber' },
        ],
      },
      {
        badge: 'OTel 标准私有化落内网',
        camera: { scale: 1.22, x: 64, y: 52, drift: 'right' },
        spotlight: { x: 64, y: 54, rx: 28, ry: 30 },
        focusBox: { x: 60, y: 73, w: 34, h: 20, tone: 'blue', label: '内网服务器本地接收' },
        arrow: { fromX: 53, fromY: 48, toX: 60, toY: 66, label: 'OTel 开放标准上报', tone: 'teal' },
        callouts: [
          { x: 53, y: 48, labelX: 52, labelY: 22, label: '基于 OTel 标准采集追踪', tone: 'blue' },
          { x: 78, y: 34, labelX: 74, labelY: 78, label: '私有化部署数据全程不出内网', tone: 'teal' },
        ],
      },
      {
        badge: '数据不出网不被厂商锁死',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 64, y: 54, w: 54, h: 62, tone: 'green', label: '私有黑匣子零绑定' },
        callouts: [
          { x: 60, y: 72, labelX: 54, labelY: 16, label: '数据不出网还拒绝平台锁定', tone: 'green' },
        ],
      },
    ],
  },
};
