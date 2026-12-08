import type { NodeCaseMotionSpec } from './types.ts';

export const mm03VisualVideoRagMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '80节录课每秒硬抽一帧',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 44, labelX: 26, labelY: 20, label: '八十节录播课做客服助手', tone: 'amber' },
          { x: 76, y: 36, labelX: 72, labelY: 18, label: '每秒硬抽一帧狂送视觉模型', tone: 'red' },
        ],
      },
      {
        badge: '3400帧静止白烧稀释排序',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 50, w: 44, h: 64, tone: 'red', label: '静止废帧刷爆账单' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '三千四百张静止画面白看', tone: 'red' },
          { x: 74, y: 66, labelX: 68, labelY: 78, label: '重复描述塞库稀释检索排序', tone: 'amber' },
        ],
      },
      {
        badge: '灰度帧差+3秒冷却去重',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 46, label: '帧差浓缩百帧绑时间桶', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '灰度帧差加三秒冷却防抖', tone: 'blue' },
          { x: 74, y: 46, labelX: 72, labelY: 76, label: '每小时缩到百帧绑廿五秒桶', tone: 'teal' },
        ],
      },
      {
        badge: '费用直降96%一点跳播',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '秒级跳播演示帧' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '全库视觉费用直砍九成六', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '搜按钮名一点直跳演示帧', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '只建字幕丢光大盘画面',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 20, label: '讲师指图只说红线掉了', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 18, label: '只存语音字幕压根没提指标', tone: 'red' },
        ],
      },
      {
        badge: '搜不到图人肉拖找90分',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 62, tone: 'red', label: '纯字幕视觉盲区' },
        callouts: [
          { x: 68, y: 36, labelX: 58, labelY: 22, label: '搜连接池耗尽永远查无结果', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '无奈从头拖进度条人肉找', tone: 'amber' },
        ],
      },
      {
        badge: '字幕+关键帧摘要双轨入库',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 34, fromY: 50, toX: 74, toY: 48, label: '图表标题摘要对齐时间锚', tone: 'teal' },
        callouts: [
          { x: 34, y: 50, labelX: 30, labelY: 22, label: '关键帧读出大盘标题坐标轴', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '与语音时间桶共享同一锚点', tone: 'teal' },
        ],
      },
      {
        badge: '命中率跃至91%秒跳截图',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 64, tone: 'green', label: '一秒直跳故障帧' },
        callouts: [
          { x: 70, y: 30, labelX: 60, labelY: 18, label: '跨模态检索命中升至九成一', tone: 'green' },
          { x: 74, y: 64, labelX: 72, labelY: 82, label: '点开引用一秒跳故障截图帧', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：每秒1帧全抽送VLM',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '3600张废帧烧预算' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '设每秒一帧狂抽三千六百张', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '九成静止课件预算打水漂', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：帧差筛除静止重复',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '只留翻页转场关键帧' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '先跑灰度帧差与转场过滤', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '跳过静止画面只留变化关键帧', tone: 'blue' },
        ],
      },
      {
        badge: '滤掉九成静止省成本',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '帧差去重再看图', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '静止录屏九成抽帧纯浪费', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '先筛转场帧立省九成算力', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：只存字幕漏画面',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '图表标题按钮全失明' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '只将语音字幕塞进向量库', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '讲师说看图那儿完全搜不出', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：听看双轨同时间戳',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '双路向量统一锚点' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '字幕时间桶配关键帧视觉摘要', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '双路索引共享秒级播放锚点', tone: 'blue' },
        ],
      },
      {
        badge: '补齐只看没说的画面信息',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '双轨并行一搜直跳', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '单轨字幕遗漏屏幕表格数字', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '双轨绑定一点直跳目标秒数', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '定频抽帧冗余又漏切变',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '固定抽帧冗余且常漏快切转场', tone: 'amber' },
        ],
      },
      {
        badge: '内容感知自适应抓转场',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: '转场切变关键帧检测' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: '捕捉翻页与镜头切变', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '内容阈值与自适应帧差算切变', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '精准导出翻页与转场关键帧', tone: 'teal' },
        ],
      },
      {
        badge: '先算视觉变化再喂大模型',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '轻量预筛省预算' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '先跑轻量变化检测再看图', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '图文双路查且需带时戳',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '图文混合检索跨表关联复杂', tone: 'amber' },
        ],
      },
      {
        badge: '单记录挂多组命名向量',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: '命名双向量与时间索引' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '双路混合召回直出锚点', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '同记录挂声音与视觉命名向量', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '带时间范围过滤直出播放锚', tone: 'blue' },
        ],
      },
      {
        badge: '双向量加锚点免二次关联',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '一条文档直达跳播' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '双向量与起始秒放同一文档', tone: 'green' },
        ],
      },
    ],
  },
};
