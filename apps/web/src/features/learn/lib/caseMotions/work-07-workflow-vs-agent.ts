import type { NodeCaseMotionSpec } from './types.ts';

export const work07WorkflowVsAgentMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '四机器人开会互传消息',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 24, labelX: 28, labelY: 12, label: '四个线上机器人互相发消息', tone: 'amber' },
          { x: 74, y: 66, labelX: 74, labelY: 88, label: '平均一单干等 22 秒账单高', tone: 'red' },
        ],
      },
      {
        badge: '传话丢条件导致乱赔钱',
        camera: { scale: 1.2, x: 54, y: 46, drift: 'right' },
        spotlight: { x: 52, y: 48, rx: 38, ry: 34 },
        focusBox: { x: 52, y: 50, w: 66, h: 64, tone: 'red', label: '传话失真死循环' },
        callouts: [
          { x: 49, y: 27, labelX: 48, labelY: 14, label: '摘要传话漏掉购买年限条件', tone: 'red' },
          { x: 75, y: 66, labelX: 74, labelY: 86, label: '竟给过期户许诺免费升级', tone: 'red' },
        ],
      },
      {
        badge: '30 行固定分流质检线',
        camera: { scale: 1.18, x: 50, y: 52, drift: 'right' },
        spotlight: { x: 50, y: 52, rx: 38, ry: 34 },
        arrow: { fromX: 24, fromY: 60, toX: 74, toY: 60, label: '固定分流 + 2 轮质检', tone: 'blue' },
        callouts: [
          { x: 16, y: 58, labelX: 24, labelY: 22, label: '固定代码先判套餐与有效期', tone: 'blue' },
          { x: 50, y: 56, labelX: 62, labelY: 20, label: '最多 2 轮自检不过转人工', tone: 'teal' },
        ],
      },
      {
        badge: '降本八成且零越权承诺',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 50, y: 46, w: 32, h: 66, tone: 'green', label: '硬卡点零越权' },
        callouts: [
          { x: 50, y: 22, labelX: 30, labelY: 16, label: '响应从 22 秒降到 2.8 秒', tone: 'green' },
          { x: 86, y: 60, labelX: 78, labelY: 22, label: '账单打两折再无越权赔付', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '三模块挤在单框苦等',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 54, y: 34, labelX: 52, labelY: 14, label: '三块独立活却只开单框干等', tone: 'amber' },
          { x: 24, y: 58, labelX: 24, labelY: 88, label: '接口前端测试全堵桌上排队', tone: 'red' },
        ],
      },
      {
        badge: '串行排队干耗一下午',
        camera: { scale: 1.2, x: 46, y: 62, drift: 'left' },
        spotlight: { x: 46, y: 66, rx: 38, ry: 28 },
        focusBox: { x: 48, y: 74, w: 68, h: 32, tone: 'red', label: '串行排队效率折半' },
        callouts: [
          { x: 24, y: 46, labelX: 26, labelY: 22, label: '等完后端才写前端耗一下午', tone: 'red' },
          { x: 68, y: 60, labelX: 72, labelY: 24, label: '长对话混杂规则容易写串台', tone: 'amber' },
        ],
      },
      {
        badge: 'Orca 三间隔离并行赶工',
        camera: { scale: 1.18, x: 38, y: 50, drift: 'left' },
        spotlight: { x: 34, y: 50, rx: 28, ry: 40 },
        arrow: { fromX: 42, fromY: 48, toX: 64, toY: 48, label: '三路并跑直达审查台', tone: 'blue' },
        callouts: [
          { x: 24, y: 20, labelX: 28, labelY: 12, label: '研发期用独立隔间三路齐跑', tone: 'blue' },
          { x: 40, y: 80, labelX: 34, labelY: 90, label: '三路各写各测零文件冲突', tone: 'teal' },
        ],
      },
      {
        badge: '25 分钟交付准时上线',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 48, w: 22, h: 38, tone: 'green', label: '三路全绿交卷' },
        callouts: [
          { x: 72, y: 46, labelX: 66, labelY: 16, label: '25 分钟三模块同步交付', tone: 'green' },
          { x: 86, y: 48, labelX: 80, labelY: 84, label: '人眼核对差异后准时发版', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：研发全塞单框',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 25, y: 52, rx: 22, ry: 36 },
        focusBox: { x: 25, y: 52, w: 42, h: 72, tone: 'red', label: '单框排队干等' },
        callouts: [
          { x: 24, y: 46, labelX: 25, labelY: 14, label: '一刀切全塞单框苦等半天', tone: 'red' },
          { x: 16, y: 74, labelX: 26, labelY: 88, label: '上下文堆满后半段容易健忘', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：研发隔离并行',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 22, ry: 38 },
        focusBox: { x: 76, y: 50, w: 42, h: 74, tone: 'green', label: '研发期三路并进' },
        callouts: [
          { x: 76, y: 24, labelX: 74, labelY: 12, label: '研发按目录拆清边界并行', tone: 'blue' },
          { x: 80, y: 72, labelX: 75, labelY: 88, label: '独立工作间跑测人审合并', tone: 'green' },
        ],
      },
      {
        badge: '研发有三道防线保驾',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 66, toY: 50, label: '有三道防线就能并行', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 24, labelY: 16, label: '独立模块硬串行浪费时间', tone: 'red' },
          { x: 76, y: 48, labelX: 76, labelY: 86, label: '隔间加单测加人审提速三倍', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：线上机器人群聊',
        camera: { scale: 1.22, x: 25, y: 42, drift: 'left' },
        spotlight: { x: 25, y: 36, rx: 22, ry: 30 },
        focusBox: { x: 25, y: 34, w: 42, h: 48, tone: 'red', label: '线上黑盒机器人群聊' },
        callouts: [
          { x: 24, y: 32, labelX: 25, labelY: 12, label: '线上四个黑盒机器人互传话', tone: 'red' },
          { x: 20, y: 72, labelX: 25, labelY: 88, label: '又慢又烧钱还爱漏条件乱拍板', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：线上固定流水线',
        camera: { scale: 1.22, x: 75, y: 42, drift: 'right' },
        spotlight: { x: 76, y: 36, rx: 22, ry: 28 },
        focusBox: { x: 76, y: 35, w: 42, h: 46, tone: 'green', label: '确定性路由流水线' },
        callouts: [
          { x: 68, y: 36, labelX: 70, labelY: 14, label: '分类路由加固定流水线最稳', tone: 'blue' },
          { x: 90, y: 52, labelX: 76, labelY: 88, label: '代码规则与步数上限守底线', tone: 'green' },
        ],
      },
      {
        badge: '线上面对真钱不能失真',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 36, toX: 62, toY: 36, label: '线上可控 > 黑盒群聊', tone: 'teal' },
        callouts: [
          { x: 24, y: 36, labelX: 25, labelY: 14, label: '传话筒丢条件会赔真金白银', tone: 'red' },
          { x: 76, y: 36, labelX: 76, labelY: 86, label: '线上九成业务走固定流程稳', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '单框太慢混改同目录必撞',
        camera: { scale: 1.12, x: 50, y: 56, drift: 'in' },
        spotlight: { x: 50, y: 56, rx: 38, ry: 22 },
        callouts: [
          { x: 50, y: 56, labelX: 50, labelY: 14, label: '单框干等慢混改同目录必烂', tone: 'amber' },
        ],
      },
      {
        badge: 'Orca 拆清边界与三把锁',
        camera: { scale: 1.18, x: 50, y: 48, drift: 'in' },
        spotlight: { x: 50, y: 50, rx: 38, ry: 34 },
        focusBox: { x: 50, y: 56, w: 82, h: 28, tone: 'blue', label: '三间物理隔间互不重叠' },
        arrow: { fromX: 50, fromY: 28, toX: 50, toY: 44, label: '主控按目录派单', tone: 'blue' },
        callouts: [
          { x: 50, y: 20, labelX: 74, labelY: 16, label: '主控先按目录拆清任务卡', tone: 'blue' },
          { x: 50, y: 86, labelX: 50, labelY: 76, label: '各进独立隔间写码跑通单测', tone: 'teal' },
        ],
      },
      {
        badge: '靠隔间单测人审三锁并行',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 56, w: 84, h: 30, tone: 'green', label: '隔间+测试+人审三把锁' },
        callouts: [
          { x: 50, y: 24, labelX: 50, labelY: 12, label: '靠三把物理锁并行而非瞎聊', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '简单任务硬上 Agent 易崩',
        camera: { scale: 1.12, x: 36, y: 50, drift: 'in' },
        spotlight: { x: 38, y: 50, rx: 32, ry: 22 },
        callouts: [
          { x: 38, y: 50, labelX: 46, labelY: 18, label: '日常分类提取硬上自主体太慢', tone: 'amber' },
        ],
      },
      {
        badge: '线上五种确定性标准积木',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 50, y: 50, rx: 42, ry: 22 },
        focusBox: { x: 50, y: 50, w: 84, h: 34, tone: 'blue', label: '五种标准积木流' },
        arrow: { fromX: 16, fromY: 50, toX: 84, toY: 50, label: '按剧本步步推进', tone: 'blue' },
        callouts: [
          { x: 14, y: 50, labelX: 24, labelY: 20, label: '串行路由扇出等固定积木', tone: 'blue' },
          { x: 86, y: 50, labelX: 76, labelY: 80, label: '能用简单流水线绝不放任自由', tone: 'teal' },
        ],
      },
      {
        badge: '九成好系统靠固定流水线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 50, w: 86, h: 36, tone: 'green', label: '九成是固定流水线' },
        callouts: [
          { x: 50, y: 50, labelX: 50, labelY: 18, label: '聪明线上系统九成靠老实流水', tone: 'green' },
        ],
      },
    ],
    'study-3': [
      {
        badge: '无隔离硬聊传话必然丢细节',
        camera: { scale: 1.12, x: 46, y: 56, drift: 'in' },
        spotlight: { x: 46, y: 56, rx: 34, ry: 30 },
        callouts: [
          { x: 28, y: 58, labelX: 38, labelY: 16, label: '无隔离传话协作必然丢细节', tone: 'amber' },
        ],
      },
      {
        badge: '保留单线全记忆或严守隔离',
        camera: { scale: 1.18, x: 54, y: 48, drift: 'right' },
        spotlight: { x: 54, y: 48, rx: 36, ry: 34 },
        focusBox: { x: 78, y: 32, w: 30, h: 28, tone: 'blue', label: '保留完整单线记忆' },
        arrow: { fromX: 36, fromY: 56, toX: 70, toY: 36, label: '不拆传话筒群聊', tone: 'blue' },
        callouts: [
          { x: 28, y: 56, labelX: 28, labelY: 16, label: '线上宁留一个记全全程的单线', tone: 'blue' },
          { x: 78, y: 32, labelX: 72, labelY: 84, label: '必须拆分则严守物理边界隔离', tone: 'teal' },
        ],
      },
      {
        badge: '线上严禁无隔离群聊传话',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 58, w: 84, h: 66, tone: 'green', label: '有界单线不群聊' },
        callouts: [
          { x: 50, y: 52, labelX: 48, labelY: 14, label: '线上严禁无隔离传话式群聊', tone: 'green' },
        ],
      },
    ],
  },
};
