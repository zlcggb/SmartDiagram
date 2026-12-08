import type { NodeCaseMotionSpec } from './types.ts';

export const mem05LlmJudgeFlywheelMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '啰嗦版靠打分拿下九点二分',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 54, labelX: 28, labelY: 22, label: '用十分制评价合同风险质量', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '啰嗦新模型拿下九点二高分', tone: 'red' },
        ],
      },
      {
        badge: '一致率仅零点三八被废话骗分',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '长度偏见致人机背离' },
        callouts: [
          { x: 68, y: 36, labelX: 60, labelY: 24, label: '与律师对比一致率仅零点三八', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '长篇套话骗高分反漏抓漏洞', tone: 'amber' },
        ],
      },
      {
        badge: '改五条二值清单加反例校准',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '二值对勾配反例重校准', tone: 'blue' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '废十分制改五条客观二值清', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '补四个典型反例校准裁判尺', tone: 'teal' },
        ],
      },
      {
        badge: '专家一致率飙至零点八四',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '一致率达零点八四对齐' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '人机一致率飙升至零点八四', tone: 'teal' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '后续版本迭代精准对齐体感', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '用户不点踩但常删改重写一半',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 52, labelX: 28, labelY: 22, label: '界面极少收到红手点踩反馈', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '但用户经常删改半封生成信', tone: 'red' },
        ],
      },
      {
        badge: '误信低点踩率忽视四成返工',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '隐性差评沉睡在日志里' },
        callouts: [
          { x: 68, y: 38, labelX: 60, labelY: 24, label: '只盯极低点踩率误判都满意', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '其实四成结果被用户大删改', tone: 'amber' },
        ],
      },
      {
        badge: '捕获高改写度脱敏入黄金集',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '大改终稿脱敏滑入黄金集', tone: 'teal' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '上报终稿与初稿编辑改动度', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '高改写样本脱敏补入黄金集', tone: 'teal' },
        ],
      },
      {
        badge: '攒三百真题直发率升至八成',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '直发率从五成跃至八成' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '三月攒出三百条逼真行业卷', tone: 'green' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '一次直发率从五成二跃八成一', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：十分制印象分从不校准',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '漂移偏爱长废话' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '只靠一句要求打十分印象分', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '从不找业务专家盲标对答案', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：二值清单配定期校准',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '二值客观且专家对齐' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '拆成多条只有过不过的清单', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '定期人类盲标算一致率校准', tone: 'green' },
        ],
      },
      {
        badge: '连续分受字数偏见易漂移',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '二值加校准消除裁判漂移', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '十分制易受长篇与温度干扰', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '二值判定配专家对齐才可信', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：生吞未洗未脱敏差评',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '垃圾噪音混隐私污染库' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '线上点踩原样全倒进题库里', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '混进灌水样本与个人隐私话', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：过滤脱敏核定边界入库',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '提纯脱敏才进黄金集' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '剔除灌水模糊题并擦净隐私', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '核定标准参考边界再入黄金集', tone: 'green' },
        ],
      },
      {
        badge: '垃圾进垃圾出，清洗才是飞轮',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '提纯脱敏把日志炼成金矿', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '未洗噪音会造出负向退化螺', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '去敏核标准答案才能越用越强', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '线上运行轨迹与测试集脱节',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '线上故障难流回回归测试集', tone: 'amber' },
        ],
      },
      {
        badge: '轨迹标注队列直通评测集',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'blue', label: '轨迹清洗直通评测集' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '点踩轨迹洗净流入数据集', tone: 'blue' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '采集轨迹送入人工核验队列', tone: 'blue' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '一键清洗转入回归评测集', tone: 'teal' },
        ],
      },
      {
        badge: '可观测终局是喂养评测集',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '持续给评测输送真实弹药' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '监控终点是给评测输真实弹药', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '笼统总分查不出哪一步翻车',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '单个总分分不清错在搜或编', tone: 'amber' },
        ],
      },
      {
        badge: '拆解原子维度逐句写判据',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'teal', label: '拆分成原子单一维度' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '一维一测先写理由再判', tone: 'teal' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '分拆检索精确与原文忠实度', tone: 'teal' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '逐句先写判定理由定位短板', tone: 'blue' },
        ],
      },
      {
        badge: '拆成原子单项准度立翻倍',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '单一维度对错准度翻倍' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '大裁判拆单一是非准度翻倍', tone: 'green' },
        ],
      },
    ],
  },
};
