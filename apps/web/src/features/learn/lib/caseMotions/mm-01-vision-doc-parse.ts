import type { NodeCaseMotionSpec } from './types.ts';

export const mm01VisionDocParseMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '缩略糊图直传VLM',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 44, labelX: 26, labelY: 20, label: '日审千张歪拍差旅增值税票', tone: 'amber' },
          { x: 76, y: 34, labelX: 72, labelY: 18, label: '压缩缩略图直接送视觉模型', tone: 'red' },
        ],
      },
      {
        badge: '108看成180还编服务费',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'red', label: '糊图猜数错账区' },
        callouts: [
          { x: 66, y: 36, labelX: 56, labelY: 22, label: '把108误认成180频串号', tone: 'red' },
          { x: 74, y: 66, labelX: 66, labelY: 78, label: '硬凑二十块服务费平掉总价', tone: 'amber' },
        ],
      },
      {
        badge: '180DPI裁剪+BBox锚定',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 36, ry: 36 },
        arrow: { fromX: 34, fromY: 52, toX: 72, toY: 46, label: '纠偏切表并绑定红框', tone: 'blue' },
        callouts: [
          { x: 34, y: 52, labelX: 30, labelY: 24, label: '倾斜校正配180DPI切表', tone: 'blue' },
          { x: 72, y: 46, labelX: 72, labelY: 76, label: '每笔金额强制带回BBox框', tone: 'teal' },
        ],
      },
      {
        badge: '幻觉归零审单快七成',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 42, h: 66, tone: 'green', label: '点数字亮红框溯源' },
        callouts: [
          { x: 70, y: 32, labelX: 58, labelY: 18, label: '无框条目标待复核防假账', tone: 'teal' },
          { x: 74, y: 62, labelX: 72, labelY: 82, label: '准确率飙九成九审单省七成', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '60页标书全转超高清',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 44, labelX: 26, labelY: 18, label: '六十页扫描标书抽参数报价', tone: 'amber' },
          { x: 74, y: 40, labelX: 72, labelY: 20, label: '全本转400DPI整包直推', tone: 'red' },
        ],
      },
      {
        badge: 'Token炸裂限流且漏页',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 30, ry: 34 },
        focusBox: { x: 70, y: 52, w: 44, h: 64, tone: 'red', label: '上下文超限截断区' },
        callouts: [
          { x: 68, y: 36, labelX: 56, labelY: 22, label: '单页耗数千Token频限流', tone: 'red' },
          { x: 72, y: 68, labelX: 66, labelY: 80, label: '单份数十元仍把后半本截漏', tone: 'amber' },
        ],
      },
      {
        badge: '96DPI粗筛+四页预算批',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 32, fromY: 50, toX: 74, toY: 48, label: '粗筛页码再分批精读', tone: 'blue' },
        callouts: [
          { x: 32, y: 50, labelX: 30, labelY: 22, label: '先用低清目录粗筛命中页码', tone: 'blue' },
          { x: 74, y: 48, labelX: 72, labelY: 76, label: '命中页切180DPI限四页批', tone: 'teal' },
        ],
      },
      {
        badge: '解析费直降75%不漏页',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 72, y: 50, w: 44, h: 66, tone: 'green', label: '预算可控全量落库' },
        callouts: [
          { x: 72, y: 30, labelX: 62, labelY: 18, label: '单份标书费用砍掉四分之三', tone: 'green' },
          { x: 74, y: 64, labelX: 70, labelY: 82, label: '核心参数表零截断完整留存', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：72DPI糊图直塞',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '低分糊字盲猜金额' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '低清预览小数点粘连成一团', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: 'VLM靠概率顺口编假金额', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：标清切片加局部放大',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '高DPI表格局部精切' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '按百八十清晰度渲染标准页', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '密集小字表再切两倍放大块', tone: 'blue' },
        ],
      },
      {
        badge: '看清字迹才不瞎猜',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '清晰切块杜绝猜数', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '字迹粘连模型只能靠常识猜', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '局部放大看清小数点再抽取', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：裸存字段丢坐标',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '无出处黑盒数字' },
        callouts: [
          { x: 22, y: 38, labelX: 26, labelY: 22, label: '只存纯字段丢掉页码与红框', tone: 'red' },
          { x: 24, y: 66, labelX: 26, labelY: 78, label: '编出假合计数对账查无此数', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：强绑页码与BBox',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '坐标校验待复核闸' },
        callouts: [
          { x: 74, y: 38, labelX: 72, labelY: 22, label: '字段绑定页码与BBox框', tone: 'green' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '坐标越界或空框标待人核', tone: 'blue' },
        ],
      },
      {
        badge: '坐标即验真门槛',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '红框坐标一秒验真', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '无坐标无法拦截模型胡编数', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '几何坐标尺一秒亮出原图框', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '双栏跨表直接读全乱序',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '双栏跨页表格OCR读乱序', tone: 'amber' },
        ],
      },
      {
        badge: '版面检测再按阅读序提取',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'blue', label: '版面分区阅读序引擎' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 36, label: '先判版面再分块精抽', tone: 'blue' },
        callouts: [
          { x: 70, y: 32, labelX: 66, labelY: 20, label: '先分正文表格公式与页眉区', tone: 'blue' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '按真实阅读序抽文本与坐标', tone: 'teal' },
        ],
      },
      {
        badge: '先分版面再局部精抽',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '版面序稳住结构' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '复杂排版先认版面再精抽', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '异构文件缺统一位置契约',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 30, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 50, labelY: 20, label: '多格式混入缺统一位置契约', tone: 'amber' },
        ],
      },
      {
        badge: '统一文档对象留存BBox',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 66, tone: 'teal', label: '标准文档模型与坐标' },
        arrow: { fromX: 42, fromY: 50, toX: 70, toY: 40, label: '统一转带坐标对象树', tone: 'teal' },
        callouts: [
          { x: 70, y: 34, labelX: 66, labelY: 20, label: '异构文档统一成标准对象模型', tone: 'teal' },
          { x: 72, y: 68, labelX: 68, labelY: 78, label: '完整保留页码层级与红框', tone: 'blue' },
        ],
      },
      {
        badge: '坐标结构当一等公民',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 68, tone: 'green', label: '检索核验一次复用' },
        callouts: [
          { x: 36, y: 50, labelX: 36, labelY: 18, label: '把坐标与结构当一等公民存', tone: 'green' },
        ],
      },
    ],
  },
};
