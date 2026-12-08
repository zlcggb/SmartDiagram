import type { NodeCaseMotionSpec } from './types.ts';

export const be04EnterpriseRagMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '前十名被高管密件占满',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 34, y: 40, labelX: 32, labelY: 22, label: '新员工问年假次次返回空', tone: 'amber' },
          { x: 72, y: 62, labelX: 72, labelY: 24, label: '前十名被上锁密件全占光', tone: 'red' },
        ],
      },
      {
        badge: '后过滤踢除导致零召回',
        camera: { scale: 1.22, x: 64, y: 62, drift: 'right' },
        spotlight: { x: 66, y: 64, rx: 32, ry: 32 },
        focusBox: { x: 68, y: 64, w: 50, h: 52, tone: 'red', label: '先搜后踢名额耗尽' },
        callouts: [
          { x: 72, y: 48, labelX: 66, labelY: 30, label: '先搜全库前十再回代码里踢', tone: 'red' },
          { x: 76, y: 80, labelX: 68, labelY: 82, label: '十条密件全踢后拿回空数组', tone: 'amber' },
        ],
      },
      {
        badge: '权限下推库门 + 迭代扫描',
        camera: { scale: 1.18, x: 50, y: 52, drift: 'in' },
        spotlight: { x: 50, y: 52, rx: 42, ry: 34 },
        arrow: { fromX: 14, fromY: 50, toX: 80, toY: 50, label: '先刷工牌再进库召回', tone: 'blue' },
        callouts: [
          { x: 12, y: 50, labelX: 28, labelY: 24, label: '把权限条件直接下推数据库', tone: 'blue' },
          { x: 82, y: 46, labelX: 74, labelY: 24, label: '事务开启迭代扫描防搜空', tone: 'teal' },
        ],
      },
      {
        badge: '严密隔离且永不搜空',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        focusBox: { x: 84, y: 44, w: 28, h: 64, tone: 'green', label: '授权年假稳准命中' },
        callouts: [
          { x: 12, y: 50, labelX: 24, labelY: 20, label: '涉密文档物理隔绝出不来门', tone: 'teal' },
          { x: 84, y: 44, labelX: 72, labelY: 82, label: '普通员工问啥都不掉成零条', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '五百字硬剪报价 PDF',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 45, y: 28, labelX: 46, labelY: 16, label: '销售查报价差点报低十倍', tone: 'amber' },
          { x: 64, y: 70, labelX: 72, labelY: 78, label: '按五百字硬切丢了表格表头', tone: 'red' },
        ],
      },
      {
        badge: '表头与数值被生生撕开',
        camera: { scale: 1.22, x: 62, y: 66, drift: 'right' },
        spotlight: { x: 62, y: 68, rx: 32, ry: 28 },
        focusBox: { x: 62, y: 70, w: 46, h: 42, tone: 'red', label: '丢失表头单位的无头表' },
        callouts: [
          { x: 62, y: 54, labelX: 54, labelY: 38, label: '表头万元单位留在上一切片', tone: 'red' },
          { x: 64, y: 76, labelX: 56, labelY: 84, label: '单独看数值盲猜只要十二块', tone: 'amber' },
        ],
      },
      {
        badge: '版面感知整表 + 混合精排',
        camera: { scale: 1.18, x: 58, y: 62, drift: 'in' },
        spotlight: { x: 58, y: 64, rx: 34, ry: 30 },
        arrow: { fromX: 44, fromY: 56, toX: 72, toY: 56, label: '整张表格连头带行保存', tone: 'blue' },
        callouts: [
          { x: 56, y: 56, labelX: 52, labelY: 32, label: '识别表格边界整张放进切片', tone: 'blue' },
          { x: 73, y: 88, labelX: 72, labelY: 78, label: '补齐精确词检索与专家精排', tone: 'teal' },
        ],
      },
      {
        badge: '报价准确率突破 95%',
        camera: { scale: 1.04, x: 52, y: 52, drift: 'in' },
        focusBox: { x: 59, y: 70, w: 54, h: 52, tone: 'green', label: '完整表格九成五以上准' },
        callouts: [
          { x: 58, y: 57, labelX: 56, labelY: 22, label: '表头单位与单价永不分离', tone: 'teal' },
          { x: 73, y: 89, labelX: 74, labelY: 78, label: '准确率超九成五敢直接报价', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：先搜全库再剔权限',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 36 },
        focusBox: { x: 24, y: 52, w: 42, h: 68, tone: 'red', label: '先捞后踢返回空数组' },
        callouts: [
          { x: 36, y: 40, labelX: 28, labelY: 24, label: '前十名额全被上锁密件占光', tone: 'red' },
          { x: 24, y: 68, labelX: 28, labelY: 76, label: '代码剔除后员工搜一次就空', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：检索前应用权限',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 36 },
        focusBox: { x: 75, y: 52, w: 42, h: 68, tone: 'green', label: '库门内先验权限' },
        callouts: [
          { x: 88, y: 40, labelX: 72, labelY: 24, label: '权限条件直接下推查询语句', tone: 'blue' },
          { x: 88, y: 68, labelX: 74, labelY: 76, label: '捞出全是授权片段绝不泄密', tone: 'green' },
        ],
      },
      {
        badge: '后踢搜空 vs 检索前隔离',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 38, fromY: 50, toX: 62, toY: 50, label: '检索前先卡死权限', tone: 'teal' },
        callouts: [
          { x: 24, y: 40, labelX: 24, labelY: 16, label: '名额耗尽搜空更怕漏写条件', tone: 'red' },
          { x: 75, y: 40, labelX: 75, labelY: 16, label: '库门前置过滤又稳又防越权', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：默认单轮索引查询',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 36 },
        focusBox: { x: 24, y: 52, w: 42, h: 68, tone: 'red', label: '扫几步停手变零召回' },
        callouts: [
          { x: 24, y: 42, labelX: 28, labelY: 24, label: '可见文件仅占半成时早停手', tone: 'amber' },
          { x: 24, y: 66, labelX: 28, labelY: 76, label: '默认扫几个邻居便停致搜空', tone: 'red' },
        ],
      },
      {
        badge: '稳妥：开启迭代扫描查全',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 36 },
        focusBox: { x: 75, y: 52, w: 42, h: 68, tone: 'green', label: '迭代扫描直到捞齐' },
        callouts: [
          { x: 75, y: 48, labelX: 74, labelY: 26, label: '查询事务先开迭代扫描开关', tone: 'blue' },
          { x: 75, y: 74, labelX: 74, labelY: 76, label: '权限再稀缺也能接力捞够数', tone: 'green' },
        ],
      },
      {
        badge: '单轮停手 vs 迭代捞齐',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 38, fromY: 50, toX: 62, toY: 50, label: '检查授权结果召回', tone: 'teal' },
        callouts: [
          { x: 24, y: 66, labelX: 24, labelY: 16, label: '单轮索引未够数直接掉零条', tone: 'red' },
          { x: 75, y: 48, labelX: 75, labelY: 16, label: '开启迭代扫描稳保授权召回', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '双栏与大表被硬剪稀烂',
        camera: { scale: 1.1, x: 56, y: 50, drift: 'in' },
        spotlight: { x: 58, y: 50, rx: 32, ry: 30 },
        callouts: [
          { x: 54, y: 48, labelX: 52, labelY: 18, label: '固定字数乱剪撕碎大表表头', tone: 'amber' },
        ],
      },
      {
        badge: '视觉版面识别与出处溯源',
        camera: { scale: 1.2, x: 58, y: 50, drift: 'right' },
        spotlight: { x: 60, y: 50, rx: 34, ry: 30 },
        focusBox: { x: 60, y: 50, w: 60, h: 48, tone: 'blue', label: '整表切分与原文溯源' },
        arrow: { fromX: 82, fromY: 50, toX: 46, toY: 50, label: '整表完整装进同一段', tone: 'blue' },
        callouts: [
          { x: 84, y: 48, labelX: 72, labelY: 22, label: '视觉先框定标题树与表格框', tone: 'blue' },
          { x: 48, y: 50, labelX: 48, labelY: 76, label: '整张表格带标题完整留切片', tone: 'teal' },
        ],
      },
      {
        badge: '切分质量决定回答上限',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 60, y: 50, w: 64, h: 52, tone: 'green', label: '结构完整保上限' },
        callouts: [
          { x: 20, y: 52, labelX: 28, labelY: 20, label: '复杂文件绝不拿固定字硬剪', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '代码层剔除总搜空怕漏',
        camera: { scale: 1.1, x: 54, y: 54, drift: 'in' },
        spotlight: { x: 58, y: 58, rx: 34, ry: 30 },
        callouts: [
          { x: 40, y: 72, labelX: 52, labelY: 22, label: '事后代码踢权限易空且怕漏', tone: 'amber' },
        ],
      },
      {
        badge: '源头同步身份标签硬门禁',
        camera: { scale: 1.2, x: 60, y: 60, drift: 'right' },
        spotlight: { x: 60, y: 60, rx: 34, ry: 28 },
        focusBox: { x: 59, y: 68, w: 66, h: 32, tone: 'blue', label: '库层硬核权限门禁' },
        arrow: { fromX: 32, fromY: 52, toX: 86, toY: 70, label: '只放行授权身份片段', tone: 'blue' },
        callouts: [
          { x: 40, y: 72, labelX: 44, labelY: 32, label: '无权文档门禁处直接锁定挡回', tone: 'red' },
          { x: 78, y: 72, labelX: 74, labelY: 32, label: '源头同步权限只取授权结果', tone: 'green' },
        ],
      },
      {
        badge: '卡口建在库门别建代码里',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 59, y: 68, w: 68, h: 34, tone: 'green', label: '物理隔绝零泄密' },
        callouts: [
          { x: 18, y: 54, labelX: 28, labelY: 20, label: '权限卡口必须建在数据库门', tone: 'green' },
        ],
      },
    ],
  },
};
