import type { NodeCaseMotionSpec } from './types.ts';

export const mem04KnowledgeGraphMemoryMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '跨三篇文档问全景开始抓瞎',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 54, labelX: 28, labelY: 22, label: '十几份研报纯靠切片向量拼', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '跨三篇问宏观脉络抓瞎漏项', tone: 'red' },
        ],
      },
      {
        badge: '局部切片盲区且术语断链',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '中英文术语各扫门前雪' },
        callouts: [
          { x: 68, y: 36, labelX: 60, labelY: 24, label: '只捞局部几段看不到全局网', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '中英文混写术语断链对不上', tone: 'amber' },
        ],
      },
      {
        badge: '并发抽单篇再全局归并立边',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '抽取归并连出知识网络', tone: 'blue' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '并发抽取每篇概念节点与边', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '全局归并同义词聚出分歧点', tone: 'teal' },
        ],
      },
      {
        badge: '十篇全局总结准度翻三倍',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '精准挖分歧还能出关系图' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '跨十篇总结挖分歧准度翻三倍', tone: 'teal' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '顺带生成清晰可视化关系大图', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '花名简称混写翻不全表态',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 52, labelX: 28, labelY: 22, label: '几十份纪要混叫王总与简称', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '会前复盘总翻不全过往承诺', tone: 'red' },
        ],
      },
      {
        badge: '字面搜索漏掉英文与简称',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '同人异称导致线索割裂' },
        callouts: [
          { x: 68, y: 38, labelX: 60, labelY: 24, label: '只搜中文称呼漏抓英文纪要', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '关键拍板与表态散落遗漏', tone: 'amber' },
        ],
      },
      {
        badge: '实体归一串联承诺时间线',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '别名合并挂入同一主节点', tone: 'teal' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '建别名映射表归并同人称呼', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '按时间线串联全部表态承诺', tone: 'teal' },
        ],
      },
      {
        badge: '一小时备会缩至十秒出网',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '十秒拉齐关系与冲突点' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '一键拉出关系网与未决冲突', tone: 'green' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '会前准备从一小时缩到十秒', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：加一篇重洗整座图谱',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '全库重算耗时半钟头' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '新入一篇笔记竟推倒全重抽', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '等待半小时还狂烧抽取费用', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：单篇增量加子图归并',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '增量抽新篇局部做合并' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '只对新增单篇做增量节点抽', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '全局仅合并受影响局部子图', tone: 'green' },
        ],
      },
      {
        badge: '增量缓存才能跑进秒级',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '增量更新取代全库重抽', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '全文重抽耗费绝大部分成本', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '单篇增量加局部归并跑秒级', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：光看三元组丢尽细节',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '干瘪连线丢掉数字条件' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '只用孤零零三元组直接作答', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '把原文关键数字限制全丢光', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：图谱指路加原文作证',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '多跳导航带出原段落' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '图谱顺着关联边做多跳指路', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '同步拉回原文段落守住精度', tone: 'green' },
        ],
      },
      {
        badge: '图谱指路不漏，原文保精度',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '图谱牵线带回原文佐证', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '丢掉原文细节答案容易空泛', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '图谱导路配原文佐证才完全', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '静态图谱跟不上记忆日更',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '静态图谱重且难追日常推翻', tone: 'amber' },
        ],
      },
      {
        badge: '实时增量与带时间线的边',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'blue', label: '时序边增量更新替换' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '带起止时间增量换旧边', tone: 'blue' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '每次对话实时增量长出新线', tone: 'blue' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '每条边记生效时间兼容替换', tone: 'teal' },
        ],
      },
      {
        badge: '随对话长新边并标废旧关系',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '实时增量与标废旧边' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '随对话实时长新边并废旧边', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '全局主题汇总让向量失灵',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '全局汇总提问让片段搜失灵', tone: 'amber' },
        ],
      },
      {
        badge: '社区聚类与多层社区摘要',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'teal', label: '图谱聚类编译多层摘要' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '社区聚合回答宏观提问', tone: 'teal' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '先抽图谱再聚类出主题社区', tone: 'teal' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '预编多层社区摘要答宏观题', tone: 'blue' },
        ],
      },
      {
        badge: '切片找段落，图谱通全局',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '切片查细节图谱通全局' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '切片找片段图谱解全局多跳', tone: 'green' },
        ],
      },
    ],
  },
};
