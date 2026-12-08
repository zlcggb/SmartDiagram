import type { NodeCaseMotionSpec } from './types.ts';

export const work02ContextRuleMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '三人三套规则打架现场',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 52, y: 18, labelX: 50, labelY: 14, label: '圆角直角各写各的规则打架', tone: 'red' },
          { x: 22, y: 58, labelX: 22, labelY: 84, label: '每人各存一套长提示词自管', tone: 'amber' },
        ],
      },
      {
        badge: '规矩冲突新人问一下午',
        camera: { scale: 1.2, x: 52, y: 52, drift: 'left' },
        spotlight: { x: 52, y: 52, rx: 40, ry: 34 },
        focusBox: { x: 52, y: 60, w: 72, h: 36, tone: 'red', label: '三份规则自相矛盾' },
        callouts: [
          { x: 52, y: 58, labelX: 50, labelY: 20, label: '三款工具各读各的互相打架', tone: 'red' },
          { x: 80, y: 62, labelX: 78, labelY: 82, label: '新人入职光对齐规矩问一下午', tone: 'amber' },
        ],
      },
      {
        badge: '共读 140 行 AGENTS.md',
        camera: { scale: 1.18, x: 56, y: 68, drift: 'right' },
        spotlight: { x: 56, y: 76, rx: 38, ry: 22 },
        arrow: { fromX: 48, fromY: 80, toX: 84, toY: 74, label: '@AGENTS.md 同步引用', tone: 'blue' },
        callouts: [
          { x: 46, y: 80, labelX: 42, labelY: 48, label: '地图测令禁区缩进 140 行底稿', tone: 'blue' },
          { x: 84, y: 74, labelX: 80, labelY: 48, label: 'CLAUDE.md 一行 @ 引用同步', tone: 'teal' },
        ],
      },
      {
        badge: '规则冲突彻底清零',
        camera: { scale: 1.04, x: 50, y: 52, drift: 'in' },
        focusBox: { x: 56, y: 78, w: 66, h: 36, tone: 'green', label: '全队同一页底稿' },
        callouts: [
          { x: 50, y: 38, labelX: 50, labelY: 14, label: '三款 AI 进仓读同一页规矩', tone: 'green' },
          { x: 84, y: 74, labelX: 78, labelY: 44, label: '新人拉代码直接干活零冲突', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '跨三天对话失忆现场',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 54, y: 24, labelX: 52, labelY: 14, label: '改三天对话窗口压缩四五次', tone: 'amber' },
          { x: 50, y: 72, labelX: 50, labelY: 88, label: '重发明字段名致联调全线报错', tone: 'red' },
        ],
      },
      {
        badge: '压缩后忘光约定字段',
        camera: { scale: 1.2, x: 50, y: 66, drift: 'left' },
        spotlight: { x: 50, y: 72, rx: 36, ry: 24 },
        focusBox: { x: 50, y: 72, w: 58, h: 38, tone: 'red', label: '枚举命名被重写' },
        callouts: [
          { x: 32, y: 72, labelX: 28, labelY: 44, label: '首日拍板的状态枚举全忘光', tone: 'red' },
          { x: 68, y: 72, labelX: 74, labelY: 44, label: 'AI 自己另起命名联调全崩溃', tone: 'amber' },
        ],
      },
      {
        badge: 'Trellis 任务档案防失忆',
        camera: { scale: 1.18, x: 52, y: 60, drift: 'right' },
        spotlight: { x: 50, y: 64, rx: 34, ry: 30 },
        arrow: { fromX: 46, fromY: 48, toX: 66, toY: 48, label: '档案落盘跨窗交接', tone: 'blue' },
        callouts: [
          { x: 50, y: 48, labelX: 30, labelY: 32, label: '需求字段写进 .trellis/tasks/', tone: 'blue' },
          { x: 50, y: 78, labelX: 74, labelY: 64, label: 'spec/ 按前后端自动注入规范', tone: 'teal' },
        ],
      },
      {
        badge: '3 秒恢复记忆严丝合缝',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        focusBox: { x: 50, y: 76, w: 56, h: 36, tone: 'green', label: '三天字段零走样' },
        callouts: [
          { x: 72, y: 20, labelX: 72, labelY: 14, label: '清屏重开 3 秒恢复完整记忆', tone: 'green' },
          { x: 50, y: 78, labelX: 28, labelY: 84, label: '干完自动回写沉淀团队经验', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：2000 行大杂烩',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 24, y: 50, w: 42, h: 72, tone: 'red', label: '塞满杂音撑爆窗口' },
        callouts: [
          { x: 24, y: 26, labelX: 26, labelY: 20, label: '2000 行全堆一起还抄三份', tone: 'red' },
          { x: 24, y: 68, labelX: 26, labelY: 82, label: '改前端塞数据库规矩易分心', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：共用薄页+分层注入',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 75, y: 50, w: 44, h: 74, tone: 'green', label: '薄底稿+精准分盒' },
        callouts: [
          { x: 72, y: 34, labelX: 72, labelY: 20, label: '铁律压进 <200 行 AGENTS.md', tone: 'blue' },
          { x: 75, y: 74, labelX: 74, labelY: 84, label: 'Trellis 按模块注入并回写新坑', tone: 'green' },
        ],
      },
      {
        badge: '改哪递哪张纸越用越准',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '薄共享 + 分层注入', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 24, labelY: 16, label: '手抄三份巨厚规矩必互相打架', tone: 'red' },
          { x: 75, y: 62, labelX: 74, labelY: 16, label: '精准递图纸加回写越用越聪明', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：对话消散失忆+越权',
        camera: { scale: 1.24, x: 25, y: 48, drift: 'left' },
        spotlight: { x: 24, y: 48, rx: 22, ry: 26 },
        focusBox: { x: 24, y: 48, w: 38, h: 38, tone: 'red', label: '压缩后记忆飘散' },
        callouts: [
          { x: 22, y: 46, labelX: 25, labelY: 20, label: '对话一压缩约定字段全忘光', tone: 'red' },
          { x: 34, y: 50, labelX: 26, labelY: 78, label: '排错一急偷看并改掉了 .env', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：文件留痕+铁门锁死',
        camera: { scale: 1.24, x: 74, y: 52, drift: 'right' },
        spotlight: { x: 72, y: 54, rx: 25, ry: 34 },
        focusBox: { x: 72, y: 52, w: 46, h: 70, tone: 'green', label: '落盘存档+系统铁门' },
        callouts: [
          { x: 57, y: 70, labelX: 66, labelY: 84, label: '决定写进 tasks/ 与日志抗失忆', tone: 'blue' },
          { x: 76, y: 48, labelX: 74, labelY: 20, label: '权限黑名单 100% 锁死 .env', tone: 'green' },
        ],
      },
      {
        badge: '硬盘记账与系统层硬门禁',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 30, fromY: 48, toX: 68, toY: 50, label: '纸条警告不如系统上锁', tone: 'teal' },
        callouts: [
          { x: 22, y: 48, labelX: 23, labelY: 18, label: '对话会压缩，嘴上警告不保险', tone: 'red' },
          { x: 76, y: 48, labelX: 74, labelY: 18, label: '硬盘防失忆，系统黑名单零越权', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '大项目全塞一份必撑爆',
        camera: { scale: 1.08, x: 64, y: 48, drift: 'in' },
        spotlight: { x: 76, y: 50, rx: 24, ry: 38 },
        callouts: [
          { x: 76, y: 24, labelX: 46, labelY: 20, label: '规矩全塞一起撑爆窗口易失忆', tone: 'amber' },
        ],
      },
      {
        badge: '按需注入+硬盘存任务日志',
        camera: { scale: 1.22, x: 68, y: 52, drift: 'right' },
        spotlight: { x: 72, y: 52, rx: 24, ry: 24 },
        focusBox: { x: 78, y: 52, w: 34, h: 32, tone: 'blue', label: '按模块精准递纸' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 52, label: '改哪递哪张 spec', tone: 'blue' },
        callouts: [
          { x: 72, y: 52, labelX: 68, labelY: 24, label: 'spec/ 分层规范按需塞进对话', tone: 'blue' },
          { x: 84, y: 82, labelX: 72, labelY: 82, label: 'tasks/ 与日志适配 22 款工具', tone: 'teal' },
        ],
      },
      {
        badge: '系统递规矩，硬盘留记忆',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 78, y: 52, w: 36, h: 78, tone: 'green', label: '防失忆工程底座' },
        callouts: [
          { x: 68, y: 52, labelX: 38, labelY: 20, label: '系统按需递纸，硬盘留住全套记忆', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '多工具各建长规矩必冲突',
        camera: { scale: 1.08, x: 62, y: 54, drift: 'in' },
        spotlight: { x: 78, y: 56, rx: 22, ry: 32 },
        callouts: [
          { x: 78, y: 54, labelX: 48, labelY: 18, label: '各工具建长手册两周自相矛盾', tone: 'amber' },
        ],
      },
      {
        badge: '1 页共享底稿 + 按需 SKILL',
        camera: { scale: 1.18, x: 50, y: 56, drift: 'in' },
        spotlight: { x: 50, y: 56, rx: 42, ry: 30 },
        focusBox: { x: 26, y: 58, w: 42, h: 52, tone: 'blue', label: '<200 行 AGENTS.md' },
        arrow: { fromX: 44, fromY: 56, toX: 62, toY: 56, label: '长流程拆进 SKILL.md', tone: 'blue' },
        callouts: [
          { x: 26, y: 42, labelX: 28, labelY: 22, label: '根目录只留 1 页共享真相源', tone: 'blue' },
          { x: 78, y: 46, labelX: 74, labelY: 22, label: '超 50 行长流程拆进按需手册', tone: 'teal' },
        ],
      },
      {
        badge: '入口越薄越好，用时再翻书',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 26, y: 58, w: 42, h: 52, tone: 'green', label: '多工具共读一份' },
        callouts: [
          { x: 26, y: 66, labelX: 28, labelY: 86, label: '常驻入口越薄越好共读底稿', tone: 'green' },
          { x: 78, y: 66, labelX: 74, labelY: 86, label: '发版迁库用到再翻 SKILL.md', tone: 'teal' },
        ],
      },
    ],
  },
};
