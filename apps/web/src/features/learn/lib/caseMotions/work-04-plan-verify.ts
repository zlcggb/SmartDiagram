import type { NodeCaseMotionSpec } from './types.ts';

export const work04PlanVerifyMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '多轮胶着现场',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 50, y: 46, labelX: 50, labelY: 16, label: '前两轮未修好，陷入死磕', tone: 'amber' },
          { x: 86, y: 54, labelX: 78, labelY: 22, label: '报错被连续贴回对话', tone: 'red' },
        ],
      },
      {
        badge: '越改越红的失控区',
        camera: { scale: 1.2, x: 46, y: 55, drift: 'left' },
        spotlight: { x: 42, y: 55, rx: 36, ry: 34 },
        focusBox: { x: 18, y: 58, w: 28, h: 46, tone: 'red', label: '五层补丁堆积' },
        callouts: [
          { x: 16, y: 58, labelX: 22, labelY: 20, label: '错误假设与半截补丁越叠越多', tone: 'red' },
          { x: 86, y: 58, labelX: 76, labelY: 26, label: '甚至误删原有互斥锁', tone: 'red' },
        ],
      },
      {
        badge: '止损重开 2 个关键点',
        camera: { scale: 1.15, x: 56, y: 66, drift: 'right' },
        spotlight: { x: 56, y: 66, rx: 38, ry: 30 },
        arrow: { fromX: 30, fromY: 79, toX: 72, toY: 68, label: '先红灯后改锁', tone: 'blue' },
        callouts: [
          { x: 29, y: 80, labelX: 28, labelY: 54, label: '/rewind 清屏只留 2 个文件', tone: 'blue' },
          { x: 78, y: 64, labelX: 76, labelY: 22, label: '按红绿 TDD 清单逐项验证', tone: 'teal' },
        ],
      },
      {
        badge: '6 分钟全绿过关',
        camera: { scale: 1.04, x: 54, y: 52, drift: 'in' },
        focusBox: { x: 79, y: 67, w: 28, h: 44, tone: 'green', label: '全绿通过' },
        callouts: [
          { x: 49, y: 36, labelX: 44, labelY: 15, label: '新窗口 6 分钟一击命中', tone: 'green' },
          { x: 79, y: 62, labelX: 78, labelY: 24, label: '4 行锁逻辑修复后全绿', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '看似全绿的假象',
        camera: { scale: 1.03, x: 54, y: 48, drift: 'in' },
        callouts: [
          { x: 50, y: 46, labelX: 46, labelY: 16, label: '写完业务顺手补的全绿测试', tone: 'amber' },
          { x: 82, y: 58, labelX: 76, labelY: 22, label: '线上导出 8000 条照样打满', tone: 'red' },
        ],
      },
      {
        badge: '测试断言作弊现场',
        camera: { scale: 1.22, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 64, y: 50, rx: 32, ry: 36 },
        focusBox: { x: 84, y: 62, w: 18, h: 18, tone: 'red', label: '线上漏洞' },
        callouts: [
          { x: 50, y: 42, labelX: 46, labelY: 18, label: '断言写反导致永远通过', tone: 'amber' },
          { x: 84, y: 62, labelX: 76, labelY: 24, label: '未先测出红灯漏放越界请求', tone: 'red' },
        ],
      },
      {
        badge: '先红灯再转绿实验台',
        camera: { scale: 1.18, x: 58, y: 66, drift: 'right' },
        spotlight: { x: 58, y: 68, rx: 38, ry: 26 },
        arrow: { fromX: 39, fromY: 66, toX: 79, toY: 66, label: '先 FAILED 再 PASSED', tone: 'blue' },
        callouts: [
          { x: 39, y: 66, labelX: 35, labelY: 38, label: '先跑出 5001 条真实红灯', tone: 'red' },
          { x: 79, y: 66, labelX: 80, labelY: 38, label: '再补最小拦截逻辑转绿', tone: 'green' },
        ],
      },
      {
        badge: '锁死回归零翻车',
        camera: { scale: 1.04, x: 50, y: 52, drift: 'in' },
        focusBox: { x: 79, y: 70, w: 30, h: 36, tone: 'green', label: '真实绿灯' },
        callouts: [
          { x: 16, y: 50, labelX: 22, labelY: 18, label: '清单与测试先抓出反转坑', tone: 'teal' },
          { x: 79, y: 68, labelX: 76, labelY: 28, label: '上限规则彻底锁死上线无忧', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：缝满补丁',
        camera: { scale: 1.24, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 24, ry: 34 },
        focusBox: { x: 24, y: 53, w: 42, h: 62, tone: 'red', label: '无序返工' },
        callouts: [
          { x: 24, y: 38, labelX: 26, labelY: 16, label: '没规划就狂改十几个文件', tone: 'red' },
          { x: 24, y: 68, labelX: 26, labelY: 84, label: '同对话叠五层补丁越来越脆', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：蓝图+止损',
        camera: { scale: 1.24, x: 74, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 24, ry: 38 },
        focusBox: { x: 75, y: 49, w: 44, h: 74, tone: 'green', label: '按图施工' },
        callouts: [
          { x: 72, y: 28, labelX: 70, labelY: 14, label: 'Brainstorming + Plan 先定蓝图', tone: 'blue' },
          { x: 75, y: 68, labelX: 74, labelY: 86, label: '连错两轮立即 /rewind 清屏', tone: 'green' },
        ],
      },
      {
        badge: '省时 70% 的分水岭',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '洗锅重炒 > 带伤叠补丁', tone: 'teal' },
        callouts: [
          { x: 23, y: 56, labelX: 24, labelY: 18, label: '残骸上下文干扰模型判断', tone: 'red' },
          { x: 74, y: 58, labelX: 75, labelY: 18, label: '干净桌面 + 蓝图省 70% 额度', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：虚假安慰绿灯',
        camera: { scale: 1.24, x: 22, y: 56, drift: 'left' },
        spotlight: { x: 21, y: 56, rx: 20, ry: 32 },
        focusBox: { x: 21, y: 56, w: 30, h: 52, tone: 'red', label: '未验红灯' },
        callouts: [
          { x: 20, y: 46, labelX: 24, labelY: 18, label: '写完业务才补的必过假测试', tone: 'red' },
          { x: 21, y: 74, labelX: 24, labelY: 86, label: '单窗聊到黑也不落盘存档', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：红转绿 + 落盘',
        camera: { scale: 1.24, x: 74, y: 52, drift: 'right' },
        spotlight: { x: 74, y: 50, rx: 24, ry: 38 },
        focusBox: { x: 74, y: 46, w: 46, h: 74, tone: 'green', label: '红绿硬校验' },
        callouts: [
          { x: 74, y: 28, labelX: 72, labelY: 14, label: '先测出真实红灯再改绿', tone: 'green' },
          { x: 79, y: 66, labelX: 76, labelY: 86, label: 'Trellis 把计划核查存进硬盘', tone: 'blue' },
        ],
      },
      {
        badge: '真验证与硬记忆',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 30, fromY: 56, toX: 66, toY: 32, label: '见过红灯才可信', tone: 'teal' },
        callouts: [
          { x: 20, y: 56, labelX: 23, labelY: 18, label: '没亮过红灯不知测试是否作弊', tone: 'red' },
          { x: 78, y: 65, labelX: 75, labelY: 84, label: '硬盘档案确保多轮协作不走样', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '解决急脾气盲改痛点',
        camera: { scale: 1.12, x: 42, y: 64, drift: 'in' },
        spotlight: { x: 46, y: 68, rx: 32, ry: 26 },
        callouts: [
          { x: 52, y: 76, labelX: 46, labelY: 22, label: '缺纪律锁时 AI 还没听清就乱改', tone: 'amber' },
        ],
      },
      {
        badge: '四步自动纪律闭环',
        camera: { scale: 1.24, x: 76, y: 46, drift: 'right' },
        spotlight: { x: 82, y: 46, rx: 20, ry: 40 },
        focusBox: { x: 82, y: 44, w: 28, h: 76, tone: 'blue', label: '四步硬门控' },
        arrow: { fromX: 54, fromY: 74, toX: 78, toY: 50, label: '逐关验收过才推进', tone: 'blue' },
        callouts: [
          { x: 86, y: 20, labelX: 68, labelY: 14, label: '头脑风暴对齐 → 写计划单', tone: 'blue' },
          { x: 85, y: 64, labelX: 68, labelY: 82, label: '子代理执行 + 先红后绿 TDD', tone: 'teal' },
        ],
      },
      {
        badge: '插件级肌肉记忆',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 82, y: 44, w: 28, h: 76, tone: 'green', label: '命中率翻倍' },
        callouts: [
          { x: 44, y: 74, labelX: 36, labelY: 22, label: '先规划、先红灯、分步核查成习惯', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '防止经验随窗口消散',
        camera: { scale: 1.1, x: 50, y: 52, drift: 'in' },
        spotlight: { x: 50, y: 56, rx: 36, ry: 28 },
        callouts: [
          { x: 50, y: 64, labelX: 50, labelY: 16, label: '关窗后踩坑与规则不留痕迹会丢', tone: 'amber' },
        ],
      },
      {
        badge: 'Plan → Impl → Verify → Finish',
        camera: { scale: 1.2, x: 52, y: 52, drift: 'in' },
        spotlight: { x: 52, y: 52, rx: 32, ry: 30 },
        focusBox: { x: 52, y: 52, w: 56, h: 52, tone: 'blue', label: '四阶段专职档案' },
        arrow: { fromX: 32, fromY: 56, toX: 70, toY: 56, label: '收尾自动沉淀 spec', tone: 'blue' },
        callouts: [
          { x: 34, y: 54, labelX: 30, labelY: 18, label: '规划与实现拆清边界', tone: 'blue' },
          { x: 68, y: 54, labelX: 72, labelY: 18, label: '收尾经验回写 .trellis/spec/', tone: 'teal' },
        ],
      },
      {
        badge: '眼前管住 + 长期沉淀',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 52, y: 52, w: 58, h: 54, tone: 'green', label: '全队复用' },
        callouts: [
          { x: 28, y: 44, labelX: 28, labelY: 18, label: 'Superpowers 管好眼前这单', tone: 'teal' },
          { x: 74, y: 44, labelX: 74, labelY: 18, label: 'Trellis 把经验留给全队', tone: 'green' },
        ],
      },
    ],
  },
};
