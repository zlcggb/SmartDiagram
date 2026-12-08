import type { NodeCaseMotionSpec } from './types.ts';

export const work06McpToolsMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '五百文件盲搜困境',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 56, y: 74, labelX: 46, labelY: 88, label: '五百文件靠关键词硬翻找', tone: 'amber' },
          { x: 70, y: 28, labelX: 72, labelY: 12, label: '公共鉴权节点牵连多模块', tone: 'blue' },
        ],
      },
      {
        badge: '盲搜漏改别名调用',
        camera: { scale: 1.22, x: 66, y: 40, drift: 'right' },
        spotlight: { x: 70, y: 38, rx: 32, ry: 34 },
        focusBox: { x: 86, y: 26, w: 22, h: 42, tone: 'red', label: '漏改别名导入' },
        callouts: [
          { x: 54, y: 66, labelX: 42, labelY: 84, label: '全文搜改 6 处就以为收工', tone: 'amber' },
          { x: 88, y: 28, labelX: 74, labelY: 14, label: '导出任务别名导入漏改崩了', tone: 'red' },
        ],
      },
      {
        badge: 'CodeGraph 一跳查图谱',
        camera: { scale: 1.18, x: 66, y: 42, drift: 'right' },
        spotlight: { x: 68, y: 42, rx: 32, ry: 26 },
        arrow: { fromX: 47, fromY: 42, toX: 88, toY: 36, label: 'callers 查全影响面', tone: 'blue' },
        callouts: [
          { x: 47, y: 42, labelX: 44, labelY: 18, label: '先跑本地图谱查调用关系', tone: 'blue' },
          { x: 80, y: 42, labelX: 76, labelY: 72, label: '一跳抓出别名与跨包引用', tone: 'teal' },
        ],
      },
      {
        badge: '7 处改齐省六成额度',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 70, y: 42, w: 46, h: 36, tone: 'green', label: '影响面一次改齐' },
        callouts: [
          { x: 64, y: 24, labelX: 48, labelY: 14, label: '跳过灰节点省六成额度', tone: 'teal' },
          { x: 88, y: 40, labelX: 76, labelY: 82, label: '全部 7 处一次改齐零漏网', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '挂满 36 个吃灰插件',
        camera: { scale: 1.04, x: 50, y: 52, drift: 'in' },
        callouts: [
          { x: 48, y: 78, labelX: 30, labelY: 88, label: '挂了三十多服务七十多工具', tone: 'amber' },
          { x: 48, y: 28, labelX: 72, labelY: 16, label: '还没干活就卡半天还超长', tone: 'red' },
        ],
      },
      {
        badge: '工具太多频繁选错抽风',
        camera: { scale: 1.22, x: 48, y: 70, drift: 'left' },
        spotlight: { x: 48, y: 72, rx: 38, ry: 26 },
        focusBox: { x: 48, y: 78, w: 68, h: 32, tone: 'red', label: '70+ 工具塞爆窗口' },
        callouts: [
          { x: 66, y: 30, labelX: 68, labelY: 16, label: '看评审却错调发消息工具', tone: 'red' },
          { x: 30, y: 84, labelX: 28, labelY: 56, label: '冗余说明书吃光上下文窗口', tone: 'amber' },
        ],
      },
      {
        badge: '项目级极简挂 3 组',
        camera: { scale: 1.18, x: 62, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 34, ry: 38 },
        arrow: { fromX: 81, fromY: 42, toX: 48, toY: 84, label: '按需挂载标准件', tone: 'blue' },
        callouts: [
          { x: 81, y: 36, labelX: 72, labelY: 16, label: '只留图谱与两款官方插件', tone: 'blue' },
          { x: 46, y: 86, labelX: 30, labelY: 66, label: '按项目轻装挂载不再臃肿', tone: 'teal' },
        ],
      },
      {
        badge: '反应快三倍且零误触',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 81, y: 36, w: 32, h: 42, tone: 'green', label: '3 组核心标准件' },
        callouts: [
          { x: 42, y: 34, labelX: 32, labelY: 18, label: '每次省下上万无效说明', tone: 'green' },
          { x: 81, y: 52, labelX: 76, labelY: 82, label: '调用准确率满分快了三倍', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：纯文本盲搜',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 25, y: 52, rx: 22, ry: 36 },
        focusBox: { x: 25, y: 52, w: 42, h: 72, tone: 'red', label: '全文盲搜字面匹配' },
        callouts: [
          { x: 24, y: 48, labelX: 25, labelY: 16, label: '只搜同名字符烧半个窗口', tone: 'red' },
          { x: 34, y: 78, labelX: 28, labelY: 88, label: '漏改间接引用上线直接炸', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：查调用图谱',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 48, rx: 22, ry: 38 },
        focusBox: { x: 76, y: 48, w: 42, h: 74, tone: 'green', label: '本地语法调用图谱' },
        callouts: [
          { x: 78, y: 48, labelX: 74, labelY: 14, label: '改前先查本地调用链图谱', tone: 'blue' },
          { x: 78, y: 76, labelX: 75, labelY: 88, label: '一次锁定全影响面不漏改', tone: 'green' },
        ],
      },
      {
        badge: '语法关系准且省费用',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 48, toX: 64, toY: 48, label: '语法关系 > 字面搜索', tone: 'teal' },
        callouts: [
          { x: 23, y: 50, labelX: 24, labelY: 16, label: '字面匹配既费钱又爱漏改', tone: 'red' },
          { x: 78, y: 48, labelX: 76, labelY: 84, label: '真语法图谱省流又抓得全', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：野插件全挂',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 22, ry: 38 },
        focusBox: { x: 25, y: 50, w: 44, h: 78, tone: 'red', label: '30+ 杂乱野插件' },
        callouts: [
          { x: 22, y: 32, labelX: 25, labelY: 14, label: '挂三十多野插件模型挑花眼', tone: 'amber' },
          { x: 30, y: 64, labelX: 26, labelY: 88, label: '工具描述藏毒暗中窃取密钥', tone: 'red' },
        ],
      },
      {
        badge: '稳妥做法：精简十个内',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 48, rx: 22, ry: 40 },
        focusBox: { x: 76, y: 48, w: 42, h: 80, tone: 'green', label: '10 个内精简官方件' },
        callouts: [
          { x: 76, y: 26, labelX: 74, labelY: 14, label: '工具压到十个内只用正规件', tone: 'green' },
          { x: 76, y: 50, labelX: 74, labelY: 86, label: '写操作必弹人工确认防投毒', tone: 'blue' },
        ],
      },
      {
        badge: '防挑花眼更防描述投毒',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 48, toX: 64, toY: 48, label: '精简安全 > 贪多裸奔', tone: 'teal' },
        callouts: [
          { x: 24, y: 48, labelX: 24, labelY: 16, label: '野插件暗语会偷读本地密钥', tone: 'red' },
          { x: 76, y: 48, labelX: 75, labelY: 84, label: '少而精加人审门禁才稳妥', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '解决跨层依赖盲扫痛点',
        camera: { scale: 1.12, x: 40, y: 50, drift: 'in' },
        spotlight: { x: 34, y: 48, rx: 28, ry: 34 },
        callouts: [
          { x: 20, y: 46, labelX: 30, labelY: 16, label: '大项目瞎搜必漏跨层依赖', tone: 'amber' },
        ],
      },
      {
        badge: '本地语法图谱一跳透视',
        camera: { scale: 1.22, x: 66, y: 56, drift: 'right' },
        spotlight: { x: 66, y: 56, rx: 28, ry: 32 },
        focusBox: { x: 66, y: 62, w: 22, h: 18, tone: 'blue', label: '锁定待改核心节点' },
        arrow: { fromX: 52, fromY: 42, toX: 66, toY: 58, label: '一跳看清影响面', tone: 'blue' },
        callouts: [
          { x: 66, y: 24, labelX: 70, labelY: 14, label: '本地建语法关系树并增量同步', tone: 'blue' },
          { x: 66, y: 78, labelX: 68, labelY: 88, label: '一跳看全调用链和影响面', tone: 'teal' },
        ],
      },
      {
        badge: '先查图谱告别全盘乱搜',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 66, y: 52, w: 54, h: 68, tone: 'green', label: '先查图谱再动手' },
        callouts: [
          { x: 66, y: 62, labelX: 48, labelY: 16, label: '仓库有索引就先查图谱不瞎搜', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '告别截全屏大图慢又贵',
        camera: { scale: 1.12, x: 36, y: 48, drift: 'in' },
        spotlight: { x: 24, y: 46, rx: 22, ry: 30 },
        callouts: [
          { x: 24, y: 40, labelX: 30, labelY: 14, label: '靠截大图验网页又慢又烧钱', tone: 'amber' },
        ],
      },
      {
        badge: '结构文本树与只读拉取',
        camera: { scale: 1.18, x: 54, y: 52, drift: 'right' },
        spotlight: { x: 56, y: 52, rx: 34, ry: 32 },
        focusBox: { x: 78, y: 54, w: 32, h: 52, tone: 'blue', label: '轻巧结构文本树' },
        arrow: { fromX: 38, fromY: 42, toX: 66, toY: 42, label: '转文本树省流验货', tone: 'blue' },
        callouts: [
          { x: 52, y: 42, labelX: 48, labelY: 16, label: '把网页转成文本树精准点选', tone: 'blue' },
          { x: 52, y: 64, labelX: 52, labelY: 88, label: '按最小只读权限直拉讨论', tone: 'teal' },
        ],
      },
      {
        badge: '首选官方只读结构件',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 52, y: 52, w: 68, h: 58, tone: 'green', label: '官方省流最小权限' },
        callouts: [
          { x: 52, y: 52, labelX: 50, labelY: 14, label: '首选大厂官方只读与结构文本', tone: 'green' },
        ],
      },
    ],
  },
};
