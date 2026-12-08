import type { NodeCaseMotionSpec } from './types.ts';

export const mem03GoldenDatasetEvalMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '试测五句正常便全量切流',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 54, labelX: 28, labelY: 22, label: '换快模型只试五个常规售后', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '觉得响应飞快直接全量切流', tone: 'red' },
        ],
      },
      {
        badge: '极端工单现编全额垫付承诺',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '情绪边界合规失守' },
        callouts: [
          { x: 68, y: 36, labelX: 60, labelY: 24, label: '遇极端威胁投诉现编赔付话', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '擅自答应无条件全额垫付', tone: 'amber' },
        ],
      },
      {
        badge: '五十条三三制黄金集挂门禁',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '常规边界红线进门禁', tone: 'blue' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '配齐常规边界红线五十考题', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '接入自动化测试挂载合并门', tone: 'teal' },
        ],
      },
      {
        badge: '九十秒验完五十题越界归零',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '九十秒全检越界归零' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '每次变更九十秒跑完五十题', tone: 'teal' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '越界乱承诺类线上回归归零', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '两千题跑半小时逼走开发者',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 52, labelX: 28, labelY: 22, label: '每次调参跑两千题耗时半钟', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '贵且慢导致开发绕过评测发', tone: 'red' },
        ],
      },
      {
        badge: '无分层硬调贵裁判判格式',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '格式错也烧贵裁判' },
        callouts: [
          { x: 68, y: 38, labelX: 60, labelY: 24, label: '没分层导致全样本走贵模型', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '连简单格式错都要等半小时', tone: 'amber' },
        ],
      },
      {
        badge: '提纯五十题且七成前置硬校',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '七成硬校前置加速跑', tone: 'teal' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '提纯高信噪比五十题快检集', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '七成断言前置零成本硬校验', tone: 'teal' },
        ],
      },
      {
        badge: '四十五秒花一元主动跑评测',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '快省准让人主动先测' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '单次回归压到四十五秒一元', tone: 'green' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '开发养成先过评测再提代码', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：试聊三句看顺眼就发',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '手测三例漏掉暗伤' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '只试三个顺手例子顺眼就发', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '全凭主观感觉无法发现退化', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：五十黄金题守合并门',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '三类题库自动化拦截' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '主路边界翻车单凑足五十题', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '低于及格线直接锁死合并门', tone: 'green' },
        ],
      },
      {
        badge: '手测三例掩盖结构与边界崩',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '批量黄金门禁替代手测', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '三例好看不代表没坏老接口', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '自动批量回归看清全局得失', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：格式规则也找裁判算',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '用大模型当游标卡尺' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '连格式禁词都全交裁判模型', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '跑一轮又慢又贵分数还飘忽', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：先代码硬筛后语义评',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '分层漏斗零成本先筛' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '正则格式禁词零成本直接拦', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '语义与事实召回再交高层判', tone: 'green' },
        ],
      },
      {
        badge: '确定性筛子零幻觉省算力',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '分层过滤先硬后软', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '全交裁判模型成本高且不稳', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '代码硬筛微秒零错拦第一关', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '手动点网页难比多版本优劣',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '改版换模型手动试难做对比', tone: 'amber' },
        ],
      },
      {
        badge: '配置驱动多模型矩阵对跑',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'blue', label: '矩阵跑分与门禁集成' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '一键矩阵比对出红绿灯', tone: 'blue' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '配置维护多提示多模型矩阵', tone: 'blue' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '支持硬断言并联动合并门禁', tone: 'teal' },
        ],
      },
      {
        badge: '评测应如单测秒出红绿灯',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '命令行与门禁秒出结论' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '像单元测试进流水线出红绿', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '后端测大模型难融进单测流',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '测幻觉与召回难进单测框架', tone: 'amber' },
        ],
      },
      {
        badge: '单测风格断言覆盖忠实合规',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'teal', label: '原生单测断言接口' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '质量指标写入单测用例', tone: 'teal' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '用熟悉单测写法断言忠实度', tone: 'teal' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '无缝接入现有后端质检管线', tone: 'blue' },
        ],
      },
      {
        badge: '把模型指标写进常规单测',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '让模型质检具工程确定' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '将模型指标写入常规单测中', tone: 'green' },
        ],
      },
    ],
  },
};
