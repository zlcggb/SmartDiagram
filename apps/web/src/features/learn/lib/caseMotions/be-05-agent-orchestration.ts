import type { NodeCaseMotionSpec } from './types.ts';

export const be05AgentOrchestrationMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '重入触发双倍发信',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 40, y: 36, labelX: 28, labelY: 16, label: '只点一次同意却连收两封', tone: 'amber' },
          { x: 65, y: 76, labelX: 74, labelY: 48, label: '发信写在了暂停前一行', tone: 'red' },
        ],
      },
      {
        badge: '唤醒重跑连发两封信',
        camera: { scale: 1.22, x: 64, y: 72, drift: 'right' },
        spotlight: { x: 66, y: 78, rx: 32, ry: 24 },
        focusBox: { x: 66, y: 82, w: 48, h: 28, tone: 'red', label: '两封重复赔付信' },
        callouts: [
          { x: 54, y: 81, labelX: 38, labelY: 44, label: '暂停前先悄悄发出一封', tone: 'red' },
          { x: 78, y: 81, labelX: 74, labelY: 54, label: '唤醒重跑首行又发一封', tone: 'red' },
        ],
      },
      {
        badge: '拆出独立下游发信节点',
        camera: { scale: 1.2, x: 52, y: 46, drift: 'in' },
        spotlight: { x: 52, y: 46, rx: 28, ry: 26 },
        arrow: { fromX: 39, fromY: 44, toX: 65, toY: 44, label: '批准后才跳下游发信', tone: 'blue' },
        callouts: [
          { x: 38, y: 44, labelX: 32, labelY: 22, label: '审批节点只做纯逻辑暂停', tone: 'blue' },
          { x: 66, y: 44, labelX: 72, labelY: 66, label: '发信动作拆进下游独立节点', tone: 'teal' },
        ],
      },
      {
        badge: '万单审批严守只发 1 次',
        camera: { scale: 1.04, x: 55, y: 55, drift: 'in' },
        focusBox: { x: 75, y: 82, w: 34, h: 28, tone: 'green', label: '严格只发 1 封' },
        callouts: [
          { x: 52, y: 44, labelX: 48, labelY: 16, label: '节点重入再多次也零副作用', tone: 'teal' },
          { x: 76, y: 80, labelX: 74, labelY: 56, label: '上万单人工审批稳妥过关', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '凌晨无限自纠死循环',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 58, y: 36, labelX: 46, labelY: 14, label: '步数上限过大困死在循环', tone: 'amber' },
          { x: 85, y: 46, labelX: 78, labelY: 74, label: '凌晨连烧几百次扣光余额', tone: 'red' },
        ],
      },
      {
        badge: '错改 90 遍余额见底',
        camera: { scale: 1.22, x: 68, y: 40, drift: 'right' },
        spotlight: { x: 68, y: 38, rx: 32, ry: 30 },
        focusBox: { x: 84, y: 36, w: 20, h: 52, tone: 'red', label: '余额直跌归零' },
        callouts: [
          { x: 58, y: 38, labelX: 46, labelY: 66, label: '同一错脚本连改九十多遍', tone: 'red' },
          { x: 84, y: 42, labelX: 72, labelY: 18, label: '狂调贵价推理模型至停机', tone: 'red' },
        ],
      },
      {
        badge: '锁死 12 步上限自动熔断',
        camera: { scale: 1.18, x: 64, y: 44, drift: 'right' },
        spotlight: { x: 65, y: 46, rx: 32, ry: 32 },
        arrow: { fromX: 54, fromY: 52, toX: 76, toY: 48, label: '超 12 步转人工', tone: 'blue' },
        callouts: [
          { x: 54, y: 26, labelX: 44, labelY: 16, label: 'State 锁死 12 步熔断', tone: 'blue' },
          { x: 54, y: 56, labelX: 56, labelY: 76, label: '撞线立刻按暂停键并告警', tone: 'teal' },
        ],
      },
      {
        badge: '30 秒优雅止损转人工',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 81, y: 48, w: 26, h: 48, tone: 'green', label: '人工接管止损' },
        callouts: [
          { x: 55, y: 26, labelX: 46, labelY: 14, label: '卡壳任务半分钟内优雅退出', tone: 'teal' },
          { x: 80, y: 46, labelX: 76, labelY: 80, label: '转交人工再不半夜刷爆账单', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：发信写在暂停前',
        camera: { scale: 1.22, x: 26, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 48, rx: 24, ry: 34 },
        focusBox: { x: 38, y: 34, w: 22, h: 44, tone: 'red', label: '唤醒重跑连发' },
        callouts: [
          { x: 16, y: 46, labelX: 20, labelY: 20, label: '同节点先发通知再写暂停', tone: 'amber' },
          { x: 40, y: 36, labelX: 36, labelY: 72, label: '读档重跑头部导致双倍发信', tone: 'red' },
        ],
      },
      {
        badge: '稳妥：批准后下游再发信',
        camera: { scale: 1.22, x: 74, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 48, rx: 24, ry: 38 },
        focusBox: { x: 84, y: 42, w: 26, h: 66, tone: 'green', label: '纯审批拆写节点' },
        callouts: [
          { x: 84, y: 38, labelX: 68, labelY: 20, label: '审批节点只做纯准备后暂停', tone: 'blue' },
          { x: 88, y: 66, labelX: 74, labelY: 82, label: '批准后跳下游独立节点发信', tone: 'green' },
        ],
      },
      {
        badge: '重入机制划清读写边界',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 38, fromY: 42, toX: 74, toY: 42, label: '外部写操作放暂停后', tone: 'teal' },
        callouts: [
          { x: 40, y: 36, labelX: 25, labelY: 82, label: '唤醒重跑首行必致重复执行', tone: 'red' },
          { x: 84, y: 42, labelX: 75, labelY: 16, label: '独立写节点锁死只执行一次', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：乱存句柄无熔断',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 24, ry: 38 },
        focusBox: { x: 25, y: 48, w: 42, h: 66, tone: 'red', label: '崩溃与越权隐患' },
        callouts: [
          { x: 22, y: 28, labelX: 24, labelY: 18, label: 'State 塞入连接存快照报错', tone: 'red' },
          { x: 26, y: 76, labelX: 26, labelY: 82, label: '不设步数熔断也不验身份', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：纯数据+熔断+验权',
        camera: { scale: 1.22, x: 76, y: 48, drift: 'right' },
        spotlight: { x: 77, y: 48, rx: 22, ry: 38 },
        focusBox: { x: 77, y: 58, w: 34, h: 18, tone: 'green', label: '核验线程归属' },
        callouts: [
          { x: 77, y: 24, labelX: 74, labelY: 18, label: '只存纯数据且限死步数上限', tone: 'blue' },
          { x: 77, y: 58, labelX: 74, labelY: 80, label: '恢复前核验 thread 归属权', tone: 'green' },
        ],
      },
      {
        badge: '能存档、止损、防越权',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '纯净 State + 双重护栏', tone: 'teal' },
        callouts: [
          { x: 26, y: 76, labelX: 25, labelY: 16, label: '连接存不进库无上限就烧钱', tone: 'red' },
          { x: 77, y: 58, labelX: 75, labelY: 84, label: '连接走注入且防人冒领审批', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '防重启丢现场与重入双发',
        camera: { scale: 1.08, x: 52, y: 46, drift: 'in' },
        spotlight: { x: 54, y: 42, rx: 32, ry: 30 },
        callouts: [
          { x: 50, y: 38, labelX: 52, labelY: 18, label: '发版重启丢现场且重入双发', tone: 'amber' },
        ],
      },
      {
        badge: 'Postgres 存档 + 后置写节点',
        camera: { scale: 1.2, x: 58, y: 48, drift: 'right' },
        spotlight: { x: 60, y: 48, rx: 28, ry: 30 },
        focusBox: { x: 62, y: 50, w: 46, h: 48, tone: 'blue', label: '审批后置写节点' },
        arrow: { fromX: 74, fromY: 46, toX: 50, toY: 64, label: '批准后才写操作', tone: 'blue' },
        callouts: [
          { x: 75, y: 38, labelX: 74, labelY: 18, label: 'Postgres 存档限步数', tone: 'blue' },
          { x: 50, y: 66, labelX: 40, labelY: 78, label: '写操作全拆到暂停节点之后', tone: 'teal' },
        ],
      },
      {
        badge: '暂停前严禁不可逆动作',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 60, w: 28, h: 28, tone: 'green', label: '下游唯一写点' },
        callouts: [
          { x: 50, y: 54, labelX: 52, labelY: 16, label: 'interrupt 前禁写操作', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '杀鸡别用沉重状态图',
        camera: { scale: 1.12, x: 36, y: 46, drift: 'left' },
        spotlight: { x: 32, y: 48, rx: 24, ry: 30 },
        callouts: [
          { x: 32, y: 46, labelX: 38, labelY: 18, label: '两步顺序活硬写复杂状态图', tone: 'amber' },
        ],
      },
      {
        badge: '按场景轻重选运行时矩阵',
        camera: { scale: 1.18, x: 64, y: 48, drift: 'right' },
        spotlight: { x: 68, y: 48, rx: 28, ry: 32 },
        focusBox: { x: 70, y: 48, w: 38, h: 58, tone: 'blue', label: '轻重分级选型' },
        arrow: { fromX: 38, fromY: 48, toX: 58, toY: 48, label: '先轻量后状态图', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 18, label: '开发 Orca 线上优先 SDK', tone: 'blue' },
          { x: 70, y: 64, labelX: 66, labelY: 78, label: '跨时审批再上 LangGraph', tone: 'teal' },
        ],
      },
      {
        badge: '能轻量搞定绝不堆图',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 70, y: 48, w: 38, h: 58, tone: 'green', label: '轻量优先原则' },
        callouts: [
          { x: 70, y: 44, labelX: 54, labelY: 16, label: '几行轻量 SDK 能定别写重图', tone: 'green' },
        ],
      },
    ],
  },
};
