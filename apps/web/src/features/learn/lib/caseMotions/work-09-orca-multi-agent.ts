import type { NodeCaseMotionSpec } from './types.ts';

export const work09OrcaMultiAgentMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '三块活全堵在单窗干等',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 14, y: 48, labelX: 24, labelY: 16, label: '接口弹窗测试全挤成一摞', tone: 'amber' },
          { x: 68, y: 38, labelX: 70, labelY: 18, label: '单窗排队挨个干到晚上十点', tone: 'red' },
        ],
      },
      {
        badge: '串行排队返工耗时加倍',
        camera: { scale: 1.2, x: 46, y: 66, drift: 'left' },
        spotlight: { x: 48, y: 70, rx: 38, ry: 22 },
        focusBox: { x: 64, y: 74, w: 54, h: 24, tone: 'red', label: '全挤单窗串行排队' },
        callouts: [
          { x: 26, y: 50, labelX: 24, labelY: 22, label: '三路工作硬塞一条传送带', tone: 'amber' },
          { x: 58, y: 74, labelX: 60, labelY: 46, label: '改个参数整条链重跑一遍', tone: 'red' },
        ],
      },
      {
        badge: '先锁契约再三路隔离并跑',
        camera: { scale: 1.18, x: 50, y: 44, drift: 'in' },
        spotlight: { x: 50, y: 44, rx: 40, ry: 30 },
        arrow: { fromX: 50, fromY: 26, toX: 50, toY: 50, label: '锁死契约三路并跑', tone: 'blue' },
        callouts: [
          { x: 24, y: 34, labelX: 24, labelY: 16, label: '拉出三间独立工作隔间', tone: 'blue' },
          { x: 76, y: 34, labelX: 76, labelY: 16, label: '各改各的目录并跑通单测', tone: 'teal' },
        ],
      },
      {
        badge: '两天活半天全绿交卷',
        camera: { scale: 1.04, x: 50, y: 54, drift: 'in' },
        focusBox: { x: 50, y: 86, w: 36, h: 20, tone: 'green', label: '半小时三路全绿交卷' },
        callouts: [
          { x: 50, y: 56, labelX: 28, labelY: 82, label: '十五分钟审差异微调一次', tone: 'green' },
          { x: 50, y: 88, labelX: 74, labelY: 82, label: '两天活半天交卷准点发版', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '微调弹窗还得重头描述',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 22, y: 42, labelX: 24, labelY: 14, label: '发现按钮间距与提示有瑕疵', tone: 'amber' },
          { x: 64, y: 56, labelX: 66, labelY: 18, label: '切回聊天框长篇描述位置', tone: 'red' },
        ],
      },
      {
        badge: '口头描述第几行经常改歪',
        camera: { scale: 1.24, x: 58, y: 54, drift: 'right' },
        spotlight: { x: 58, y: 56, rx: 28, ry: 22 },
        focusBox: { x: 56, y: 56, w: 36, h: 14, tone: 'red', label: '口头指认行号易出错' },
        callouts: [
          { x: 40, y: 56, labelX: 34, labelY: 22, label: '写大段话指认第 88 行位置', tone: 'amber' },
          { x: 72, y: 56, labelX: 70, labelY: 84, label: '模型常会错意改坏别的文件', tone: 'red' },
        ],
      },
      {
        badge: '红绿对比窗口直接贴批注',
        camera: { scale: 1.22, x: 52, y: 50, drift: 'in' },
        spotlight: { x: 52, y: 49, rx: 26, ry: 22 },
        arrow: { fromX: 40, fromY: 55, toX: 52, toY: 44, label: '第 88 行贴批注退回', tone: 'blue' },
        callouts: [
          { x: 44, y: 52, labelX: 32, labelY: 18, label: '对比窗口直接点第 88 行', tone: 'blue' },
          { x: 52, y: 42, labelX: 74, labelY: 18, label: '贴批注退给保留记忆的分身', tone: 'teal' },
        ],
      },
      {
        badge: '20 秒精准改好 3 行交卷',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 56, y: 55, w: 34, h: 12, tone: 'green', label: '20 秒精准改好 3 行' },
        callouts: [
          { x: 66, y: 55, labelX: 66, labelY: 84, label: '廿秒改好三行不波及别处', tone: 'green' },
          { x: 84, y: 44, labelX: 76, labelY: 18, label: '再也不用重头聊一遍返工', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：同目录抢着改',
        camera: { scale: 1.22, x: 25, y: 54, drift: 'left' },
        spotlight: { x: 25, y: 54, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 56, w: 40, h: 52, tone: 'red', label: '同目录多手抢改覆盖' },
        callouts: [
          { x: 24, y: 46, labelX: 25, labelY: 16, label: '同目录开三终端抢改文件', tone: 'red' },
          { x: 24, y: 72, labelX: 25, labelY: 88, label: '谁后保存就把先写的盖掉', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：独立工作隔间',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 22, ry: 40 },
        focusBox: { x: 76, y: 50, w: 42, h: 78, tone: 'green', label: '独立 Worktree 隔间' },
        callouts: [
          { x: 80, y: 18, labelX: 74, labelY: 12, label: '严格落实单文件单写者铁律', tone: 'blue' },
          { x: 80, y: 80, labelX: 75, labelY: 90, label: '每个分身住独立工作隔间', tone: 'green' },
        ],
      },
      {
        badge: '独立目录与分支互不打架',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 54, toX: 64, toY: 50, label: '物理隔开 > 同屋撞车', tone: 'teal' },
        callouts: [
          { x: 24, y: 56, labelX: 25, labelY: 14, label: '共享目录必定互相覆盖跑崩', tone: 'red' },
          { x: 76, y: 48, labelX: 75, labelY: 88, label: '独立目录写码跑测互不打架', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：五路通宵乱跑',
        camera: { scale: 1.22, x: 24, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 38 },
        focusBox: { x: 24, y: 52, w: 40, h: 78, tone: 'red', label: '无边界 5 路狂奔乱象' },
        callouts: [
          { x: 22, y: 34, labelX: 24, labelY: 14, label: '不管耦合放权五路通宵乱跑', tone: 'red' },
          { x: 26, y: 68, labelX: 25, labelY: 88, label: '醒来冲突爆表额度也归零', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：精拆两三路',
        camera: { scale: 1.22, x: 74, y: 54, drift: 'right' },
        spotlight: { x: 72, y: 54, rx: 22, ry: 30 },
        focusBox: { x: 72, y: 54, w: 42, h: 48, tone: 'green', label: '2~3 路无交叉精品卡' },
        callouts: [
          { x: 72, y: 42, labelX: 72, labelY: 16, label: '主控只拆两三路不交叉任务', tone: 'blue' },
          { x: 84, y: 58, labelX: 74, labelY: 86, label: '单测门禁加批注后才准合入', tone: 'green' },
        ],
      },
      {
        badge: '好拆单和门禁才真提效',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 52, toX: 60, toY: 52, label: '精细拆单 > 盲目堆路数', tone: 'teal' },
        callouts: [
          { x: 22, y: 50, labelX: 24, labelY: 14, label: '乱拆等于五倍速制造返工', tone: 'red' },
          { x: 72, y: 54, labelX: 74, labelY: 86, label: '卡好拆单与门禁才减审核压', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '切窗盯进度和返工特别累',
        camera: { scale: 1.12, x: 48, y: 46, drift: 'in' },
        spotlight: { x: 48, y: 46, rx: 38, ry: 28 },
        callouts: [
          { x: 42, y: 42, labelX: 46, labelY: 14, label: '手工建隔间来回切窗盯太累', tone: 'amber' },
        ],
      },
      {
        badge: 'Orca 舰队多路总控台',
        camera: { scale: 1.18, x: 60, y: 48, drift: 'right' },
        spotlight: { x: 62, y: 48, rx: 34, ry: 32 },
        focusBox: { x: 64, y: 38, w: 60, h: 34, tone: 'blue', label: 'Orca 舰队总控大屏' },
        arrow: { fromX: 30, fromY: 44, toX: 62, toY: 44, label: '统一纳管三大编程代理', tone: 'blue' },
        callouts: [
          { x: 63, y: 38, labelX: 62, labelY: 14, label: '复用现有账号拆单多路并行', tone: 'blue' },
          { x: 80, y: 68, labelX: 72, labelY: 88, label: '支持逐行批注与手机拍板', tone: 'teal' },
        ],
      },
      {
        badge: '从开黑框升级为舰队驾驶舱',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 64, y: 48, w: 62, h: 52, tone: 'green', label: '1 人统领整支舰队' },
        callouts: [
          { x: 63, y: 38, labelX: 50, labelY: 14, label: '从手开黑框升级可遥控中枢', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '同时推五六件事记不住进度',
        camera: { scale: 1.12, x: 50, y: 56, drift: 'in' },
        spotlight: { x: 50, y: 58, rx: 38, ry: 24 },
        callouts: [
          { x: 48, y: 60, labelX: 46, labelY: 16, label: '多任务只看文字列表记不住', tone: 'amber' },
        ],
      },
      {
        badge: '每张看板卡配隔间与预览',
        camera: { scale: 1.22, x: 62, y: 28, drift: 'right' },
        spotlight: { x: 62, y: 26, rx: 34, ry: 22 },
        focusBox: { x: 62, y: 26, w: 66, h: 38, tone: 'blue', label: '卡片即隔间+网页预览' },
        arrow: { fromX: 38, fromY: 26, toX: 84, toY: 26, label: '干完自动移入待验收', tone: 'blue' },
        callouts: [
          { x: 38, y: 26, labelX: 34, labelY: 56, label: '每张卡自动配隔间与服务', tone: 'blue' },
          { x: 84, y: 26, labelX: 78, labelY: 56, label: '干完自动挪列等看网页验收', tone: 'teal' },
        ],
      },
      {
        badge: '对照看板与网页审交付直观',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 62, y: 26, w: 68, h: 40, tone: 'green', label: '进度与效果一目了然' },
        callouts: [
          { x: 62, y: 26, labelX: 50, labelY: 88, label: '边看看板边对照网页审交付', tone: 'green' },
        ],
      },
    ],
    'study-3': [
      {
        badge: '极客团队想要轻量化原生协作',
        camera: { scale: 1.12, x: 48, y: 60, drift: 'in' },
        spotlight: { x: 50, y: 64, rx: 38, ry: 24 },
        callouts: [
          { x: 52, y: 72, labelX: 48, labelY: 14, label: '终端团队想要更轻原生协作', tone: 'amber' },
        ],
      },
      {
        badge: '共享任务表加清晰隔离边界',
        camera: { scale: 1.2, x: 52, y: 42, drift: 'in' },
        spotlight: { x: 52, y: 44, rx: 38, ry: 34 },
        focusBox: { x: 52, y: 26, w: 66, h: 32, tone: 'blue', label: '共享清单 + 隔离边界' },
        arrow: { fromX: 36, fromY: 26, toX: 68, toY: 26, label: '队长按任务表协调队友', tone: 'blue' },
        callouts: [
          { x: 32, y: 26, labelX: 28, labelY: 50, label: '轻量控制台直接联动工单', tone: 'blue' },
          { x: 72, y: 26, labelX: 74, labelY: 50, label: '终端队长按任务表协管队友', tone: 'teal' },
        ],
      },
      {
        badge: '清晰拆单与隔间铁律永不变',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 52, y: 48, w: 68, h: 66, tone: 'green', label: '底层铁律永不变' },
        callouts: [
          { x: 52, y: 26, labelX: 50, labelY: 12, label: '工具随喜但拆单与隔离不变', tone: 'green' },
        ],
      },
    ],
  },
};
