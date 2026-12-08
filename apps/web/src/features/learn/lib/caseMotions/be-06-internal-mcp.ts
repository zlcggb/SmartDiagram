import type { NodeCaseMotionSpec } from './types.ts';

export const be06InternalMcpMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: 'stdio 管道混入杂音',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 40, labelX: 24, labelY: 16, label: '调试顺手加了两行 print()', tone: 'amber' },
          { x: 57, y: 54, labelX: 66, labelY: 22, label: '白话混进 JSON 专有管道', tone: 'red' },
        ],
      },
      {
        badge: '报文被撕裂瞬间断连',
        camera: { scale: 1.22, x: 64, y: 48, drift: 'right' },
        spotlight: { x: 64, y: 50, rx: 28, ry: 32 },
        focusBox: { x: 58, y: 54, w: 22, h: 24, tone: 'red', label: 'print 弄断管道' },
        callouts: [
          { x: 57, y: 54, labelX: 46, labelY: 74, label: 'stdout 掺白话炸碎协议格式', tone: 'red' },
          { x: 75, y: 20, labelX: 74, labelY: 26, label: '一挂 IDE 就报解析错断线', tone: 'red' },
        ],
      },
      {
        badge: 'logging 改道走 stderr',
        camera: { scale: 1.2, x: 62, y: 56, drift: 'right' },
        spotlight: { x: 64, y: 58, rx: 32, ry: 32 },
        arrow: { fromX: 48, fromY: 64, toX: 82, toY: 64, label: '调试日志改道 stderr', tone: 'blue' },
        callouts: [
          { x: 48, y: 64, labelX: 40, labelY: 28, label: '协议通道只走纯 JSON', tone: 'teal' },
          { x: 82, y: 64, labelX: 78, labelY: 22, label: '日志全改走 stderr', tone: 'blue' },
        ],
      },
      {
        badge: '挂载秒连永不断线',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 64, y: 64, w: 66, h: 58, tone: 'green', label: '双轨分流稳如泰山' },
        callouts: [
          { x: 46, y: 64, labelX: 38, labelY: 22, label: '双通道绿灯亮起瞬间连上', tone: 'green' },
          { x: 84, y: 64, labelX: 78, labelY: 22, label: '调试日志照看协议零中断', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '只贴提示却用管理员钥匙',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 49, y: 24, labelX: 46, labelY: 14, label: '只贴了只读提示标签', tone: 'amber' },
          { x: 82, y: 52, labelX: 78, labelY: 22, label: '底层却沿用主库管理员池', tone: 'red' },
        ],
      },
      {
        badge: '红队注入一穿到底',
        camera: { scale: 1.22, x: 68, y: 48, drift: 'right' },
        spotlight: { x: 70, y: 48, rx: 28, ry: 34 },
        focusBox: { x: 82, y: 53, w: 22, h: 46, tone: 'red', label: '高危管理员权限' },
        callouts: [
          { x: 49, y: 24, labelX: 44, labelY: 68, label: '贴纸防不住工单提示词注入', tone: 'amber' },
          { x: 82, y: 50, labelX: 76, labelY: 20, label: '试探穿破权限触发高危写警', tone: 'red' },
        ],
      },
      {
        badge: '换上物理只读 DB 账号',
        camera: { scale: 1.22, x: 54, y: 58, drift: 'in' },
        spotlight: { x: 56, y: 60, rx: 24, ry: 28 },
        arrow: { fromX: 40, fromY: 44, toX: 61, toY: 56, label: '落实到真只读账号', tone: 'blue' },
        callouts: [
          { x: 61, y: 56, labelX: 42, labelY: 28, label: '新建仅 SELECT 的只读角色', tone: 'blue' },
          { x: 61, y: 74, labelX: 74, labelY: 76, label: '报错统统接管为脱敏提示', tone: 'teal' },
        ],
      },
      {
        badge: '物理锁死彻底防删库',
        camera: { scale: 1.04, x: 56, y: 48, drift: 'in' },
        focusBox: { x: 74, y: 32, w: 36, h: 42, tone: 'green', label: '数据库物理锁死' },
        callouts: [
          { x: 72, y: 34, labelX: 72, labelY: 14, label: '任凭怎么诱导也拒绝写入', tone: 'green' },
          { x: 61, y: 65, labelX: 44, labelY: 78, label: '只读小钥匙彻底堵死删库路', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：贴纸配万能钥匙',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 24, ry: 38 },
        focusBox: { x: 25, y: 70, w: 42, h: 20, tone: 'red', label: '读写删改全敞开' },
        callouts: [
          { x: 25, y: 24, labelX: 26, labelY: 18, label: '挂只读贴纸仍用主库大钥匙', tone: 'amber' },
          { x: 30, y: 70, labelX: 26, labelY: 82, label: '随时被诱导执行改表删库', tone: 'red' },
        ],
      },
      {
        badge: '稳妥：物理绑定只读角色',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 24, ry: 38 },
        focusBox: { x: 77, y: 26, w: 38, h: 26, tone: 'green', label: 'SELECT 只读小钥匙' },
        callouts: [
          { x: 78, y: 26, labelX: 74, labelY: 18, label: '物理绑死 SELECT 只读号', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 82, label: 'Hint 只做前端提示不防攻击', tone: 'blue' },
        ],
      },
      {
        badge: '贴纸防不了注入，锁库才算',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 26, toX: 66, toY: 26, label: 'DB 账号权限才是真锁', tone: 'teal' },
        callouts: [
          { x: 25, y: 70, labelX: 25, labelY: 84, label: '注入提示词完全无视只读标', tone: 'red' },
          { x: 84, y: 28, labelX: 75, labelY: 84, label: '数据库角色物理兜底零删改', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：日志混进协议输出',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 24, ry: 40 },
        focusBox: { x: 25, y: 48, w: 42, h: 72, tone: 'red', label: '协议与日志混杂' },
        callouts: [
          { x: 22, y: 30, labelX: 26, labelY: 18, label: 'print 混进协议输出流', tone: 'red' },
          { x: 22, y: 68, labelX: 26, labelY: 82, label: '原始数据库堆栈吐给大模型', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：日志分流 + 脱敏报错',
        camera: { scale: 1.22, x: 76, y: 50, drift: 'right' },
        spotlight: { x: 78, y: 48, rx: 22, ry: 40 },
        focusBox: { x: 78, y: 68, w: 36, h: 34, tone: 'green', label: '日志专走 stderr' },
        callouts: [
          { x: 76, y: 26, labelX: 74, labelY: 18, label: '协议只吐脱敏 ToolError', tone: 'blue' },
          { x: 76, y: 68, labelX: 74, labelY: 82, label: '调试堆栈全走 stderr', tone: 'green' },
        ],
      },
      {
        badge: '不断线也不泄内网机密',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 44, fromY: 49, toX: 60, toY: 49, label: '彻底分清两条通道', tone: 'teal' },
        callouts: [
          { x: 25, y: 48, labelX: 24, labelY: 16, label: '混杂输出撕裂报文且泄密码', tone: 'red' },
          { x: 78, y: 48, labelX: 76, labelY: 84, label: '通道分流保畅通又兼顾排错', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '防乱传大数字与生硬堆栈',
        camera: { scale: 1.1, x: 58, y: 52, drift: 'in' },
        spotlight: { x: 68, y: 54, rx: 28, ry: 26 },
        callouts: [
          { x: 72, y: 48, labelX: 54, labelY: 18, label: '模型乱传十万条拖垮数据库', tone: 'amber' },
        ],
      },
      {
        badge: '限位器 + 温柔指路自愈',
        camera: { scale: 1.22, x: 70, y: 50, drift: 'right' },
        spotlight: { x: 72, y: 48, rx: 26, ry: 26 },
        focusBox: { x: 73, y: 40, w: 22, h: 16, tone: 'blue', label: 'Field 上限 ≤ 50' },
        callouts: [
          { x: 73, y: 40, labelX: 64, labelY: 20, label: 'Field 锁死上限 50 条', tone: 'blue' },
          { x: 86, y: 42, labelX: 72, labelY: 78, label: '报错转 ToolError 自愈', tone: 'teal' },
        ],
      },
      {
        badge: '自带说明书的限位保险柜',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 72, y: 54, w: 50, h: 42, tone: 'green', label: '限位加自愈引导' },
        callouts: [
          { x: 73, y: 40, labelX: 54, labelY: 16, label: '卡死越界尺寸错则温柔指路', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '分不清传输模式误打 print',
        camera: { scale: 1.1, x: 60, y: 42, drift: 'in' },
        spotlight: { x: 64, y: 40, rx: 30, ry: 28 },
        callouts: [
          { x: 64, y: 34, labelX: 56, labelY: 16, label: '混淆传输打 print 崩通信', tone: 'amber' },
        ],
      },
      {
        badge: '传输选型与双通道规范',
        camera: { scale: 1.2, x: 64, y: 52, drift: 'right' },
        spotlight: { x: 64, y: 54, rx: 30, ry: 30 },
        focusBox: { x: 65, y: 66, w: 62, h: 18, tone: 'blue', label: '协议与日志分道' },
        arrow: { fromX: 64, fromY: 42, toX: 82, toY: 60, label: '日记全倒进 stderr', tone: 'teal' },
        callouts: [
          { x: 64, y: 34, labelX: 62, labelY: 18, label: '本地走标准流，共享用 HTTP', tone: 'blue' },
          { x: 82, y: 66, labelX: 74, labelY: 80, label: '所有日志统一打进 stderr', tone: 'teal' },
        ],
      },
      {
        badge: 'stdout 是高压电报专线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 47, y: 66, w: 32, h: 16, tone: 'green', label: 'stdout 零杂音' },
        callouts: [
          { x: 47, y: 66, labelX: 52, labelY: 16, label: 'stdout 当严禁插话专线', tone: 'green' },
        ],
      },
    ],
  },
};
