import type { NodeCaseMotionSpec } from './types.ts';

export const mem07DistillationFinetuneMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '几十万提取全走旗舰吃光毛利',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 54, labelX: 28, labelY: 22, label: '日均几十万文档提取走旗舰', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '单笔算力太贵吃掉大半毛利', tone: 'red' },
        ],
      },
      {
        badge: '直换裸小模型嵌套超三层就崩',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '裸小模型漏字段编枚举' },
        callouts: [
          { x: 68, y: 36, labelX: 60, labelY: 24, label: '直接硬换未训练通用轻模型', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '嵌套超三层漏字段瞎编枚举', tone: 'amber' },
        ],
      },
      {
        badge: '千五高分轨配三百边界题微调',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '高分轨迹加合成题练徒弟', tone: 'blue' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '严选千五条裁判全过示范轨', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '教师合成三百畸形边界微调', tone: 'teal' },
        ],
      },
      {
        badge: '零点二秒直出费砍十二分一',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '提速近廿倍费降九成' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '黄金集达原旗舰九成八五准', tone: 'teal' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '缩至零点二秒成本砍九成二', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '怕半成冷门错而不敢切小模型',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 52, labelX: 28, labelY: 22, label: '微调小模型九成半又准又快', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '担心余下半成冷门句不敢上', tone: 'red' },
        ],
      },
      {
        badge: '迟疑不敢切流导致小模型吃灰',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '练好小模型却躺着吃灰' },
        callouts: [
          { x: 68, y: 38, labelX: 60, labelY: 24, label: '怕极少数长尾翻车迟迟不切', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '练好的专用小模型白躺吃灰', tone: 'amber' },
        ],
      },
      {
        badge: '加置信度门禁低分切旗舰重做',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '低置信或错格式切教师', tone: 'teal' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '校验输出格式与概率置信度', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '低于阈值或报错秒切老专家', tone: 'teal' },
        ],
      },
      {
        badge: '九成四秒清半成多旗舰接盘',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '零客诉十倍降本提速切换' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '九成四流量零点一五秒秒清', tone: 'green' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '疑难边角切旗舰接盘零客诉', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：规则没定先砸钱训脏日志',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '百万脏数据训偏模型' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '业务字段天天改却先全量训', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '几十万未洗脏日志把徒带偏', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：跑稳飞轮再做高纯蒸馏',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '千条纯净轨迹轻量蒸馏' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '先用大模型与黄金集跑稳规', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '攒千条纯轨加合成题再蒸馏', tone: 'green' },
        ],
      },
      {
        badge: '质远胜量：千条金轨胜十万野日志',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '高纯少样蒸馏胜杂乱大训', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '十万脏日志把毛病成倍放大', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '千条金轨配合成边界定上限', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：零兜底强迫小模型硬答',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '遇生僻怪题硬着头皮编' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '强迫小模型全接下所有请求', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '遇罕见怪题不敢转手硬瞎编', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：双层回退且难例反哺迭代',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '双层防线回退还攒题' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '九成走小模型低置信切教师', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '回退难例顺手反哺下轮训练', tone: 'green' },
        ],
      },
      {
        badge: '九成提速降本加极限旗舰底线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '置信度兜底让闭环自转', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '无兜底让少数难例毁掉口碑', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '双层回退保底线还攒新教材', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '传统全量微调太吃显存租不起',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '显存炸裂训练慢小团队用不起', tone: 'amber' },
        ],
      },
      {
        badge: '手写内核提速翻倍单卡跑蒸馏',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'blue', label: '单卡极速低显存微调' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '内核加速单卡压出小模型', tone: 'blue' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '优化底层计算内核提速翻倍', tone: 'blue' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '大幅压低显存单卡跑通蒸馏', tone: 'teal' },
        ],
      },
      {
        badge: '洗好数据几十分钟压专精模型',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '几十分钟压出专精小徒弟' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '洗好样本几十分钟出专精模型', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '微调链条碎片化极易配错踩坑',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '格式超参导出碎片化极易配错', tone: 'amber' },
        ],
      },
      {
        badge: '一条龙打通微调评估与导出',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'teal', label: '全链路一站式微调台' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '数据训练评测导出一条龙', tone: 'teal' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '一站整合数据管理与微调台', tone: 'teal' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '内置打分并直接导推理服务', tone: 'blue' },
        ],
      },
      {
        badge: '把精力留给打磨千条精选样本',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '极简用工具重在打磨样本' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '别自己造轮子重在打磨样本', tone: 'green' },
        ],
      },
    ],
  },
};
