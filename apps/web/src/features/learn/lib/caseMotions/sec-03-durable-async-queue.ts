import type { NodeCaseMotionSpec } from './types.ts';

export const sec03DurableAsyncQueueMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '长任务死绑 HTTP 易中断',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 54, labelX: 26, labelY: 20, label: '生成多页商业报告常耗四分钟', tone: 'amber' },
          { x: 74, y: 52, labelX: 72, labelY: 78, label: '代理满一分钟就掐断长连接', tone: 'red' },
        ],
      },
      {
        badge: '一锁屏就断连全白干',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 50, w: 38, h: 56, tone: 'red', label: '断连重置全部重来' },
        callouts: [
          { x: 64, y: 38, labelX: 56, labelY: 22, label: '平板一锁屏前端连接瞬间断', tone: 'red' },
          { x: 76, y: 64, labelX: 72, labelY: 78, label: '后台进程被杀算力白白浪费', tone: 'red' },
        ],
      },
      {
        badge: '秒返凭证 + Stream 断点回放',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 32, fromY: 52, toX: 72, toY: 48, label: '报出游标补齐进展', tone: 'blue' },
        callouts: [
          { x: 32, y: 52, labelX: 30, labelY: 24, label: '提交零点一秒先拿任务凭证', tone: 'blue' },
          { x: 72, y: 48, labelX: 72, labelY: 76, label: '重连携带序号补齐缺失片段', tone: 'teal' },
        ],
      },
      {
        badge: '交付率升至 99.4% 丝滑续看',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 42, h: 62, tone: 'green', label: '长任务九成九交付' },
        callouts: [
          { x: 46, y: 44, labelX: 34, labelY: 20, label: '交付率飙升到九成九点四', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '关页半小时回来照看全片', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '缩容误杀干活中 Worker',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 30, y: 52, labelX: 28, labelY: 20, label: '滚动发版裁撤半数工作容器', tone: 'amber' },
          { x: 74, y: 54, labelX: 72, labelY: 78, label: '正在执行的任务被强杀中断', tone: 'red' },
        ],
      },
      {
        badge: '无心跳死锁酿百个僵尸单',
        camera: { scale: 1.24, x: 67, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 52, w: 40, h: 58, tone: 'red', label: '百个任务永久卡死' },
        callouts: [
          { x: 64, y: 40, labelX: 56, labelY: 22, label: '状态锁死在运行中无人解锁', tone: 'red' },
          { x: 76, y: 66, labelX: 72, labelY: 78, label: '上百个长任务永久停在转圈', tone: 'red' },
        ],
      },
      {
        badge: '短 TTL 锁 + 10 秒协程心跳',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 50, label: '超时三十秒自动接管', tone: 'teal' },
        callouts: [
          { x: 30, y: 50, labelX: 30, labelY: 24, label: '分布式锁配三十秒短过期', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '每十秒续租超时由替补接盘', tone: 'teal' },
        ],
      },
      {
        badge: '40 秒内全自动从断点续跑',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 44, h: 62, tone: 'green', label: '四十秒内自动续跑' },
        callouts: [
          { x: 46, y: 46, labelX: 34, labelY: 20, label: '宕机后四十秒内自动接盘续跑', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '滚动发版再无卡死僵尸任务', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：永不过期无心跳状态锁',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '进程崩溃变永久死锁' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '任务锁写成永不过期状态位', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '机器断电后永远没人能接手', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：短租约 + 10 秒心跳续期',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '租约到期健康节点接管' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '领单拿三十秒短过期互斥锁', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '正常干活每十秒自动续期', tone: 'green' },
        ],
      },
      {
        badge: '崩溃时靠租约到期自动自愈',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '永久状态改短锁心跳', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '崩溃时来不及走解锁收尾', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '短过期加心跳保住自动自愈', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：重连只听当前实时流',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '断网期间进度全丢' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '断线重连只接当前最新推送', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '断网几十秒内成果全变空白', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：序号流水 + 游标补齐',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '按游标先补齐再直播' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '每步增量带顺序号写进流库', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '重连报游标先补历史再直播', tone: 'green' },
        ],
      },
      {
        badge: '持久化有序流水抗住弱网',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '裸听实时改按号补齐', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '只连实时管道必丢中间结论', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '有序账本保住每个字不丢失', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '同步队列难扛 IO 并发',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '传统同步队列难扛高并发等待', tone: 'amber' },
        ],
      },
      {
        badge: 'ARQ 协程 + Redis 轻量队列',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'blue', label: 'ARQ 轻量异步调度' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '协程驱动高并发低耗', tone: 'blue' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '原生异步协程契合模型请求', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '轻量支持延迟重试与并发控', tone: 'teal' },
        ],
      },
      {
        badge: 'Redis 加协程轻装高速承载',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '轻量队列高速承载' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '异步长任务用轻队列高速承载', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '跨天多步手写状态机极易出错',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '跨天审批手搓状态机极易出错', tone: 'amber' },
        ],
      },
      {
        badge: 'Temporal 事件溯源精确恢复',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'teal', label: 'Temporal 持久化流' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '溯源账本恢复不重跑', tone: 'teal' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '事件溯源自动记录每步产物', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '宕机重启跳过已成步骤续跑', tone: 'teal' },
        ],
      },
      {
        badge: '跨天挂起必上持久化引擎',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '长周期选持久化引擎' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '跨天人工挂起优先用持久化流', tone: 'green' },
        ],
      },
    ],
  },
};
