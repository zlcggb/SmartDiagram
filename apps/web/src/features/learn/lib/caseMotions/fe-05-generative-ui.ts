import type { NodeCaseMotionSpec } from './types.ts';

export const fe05GenerativeUiMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '差旅助手上线翻车',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 38, y: 36, labelX: 28, labelY: 16, label: '真实流式下频繁触发白屏', tone: 'amber' },
          { x: 79, y: 78, labelX: 76, labelY: 48, label: 'JSON 参数还在分段打印中', tone: 'blue' },
        ],
      },
      {
        badge: '抢跑读空字段崩溃',
        camera: { scale: 1.22, x: 56, y: 64, drift: 'right' },
        spotlight: { x: 54, y: 66, rx: 28, ry: 30 },
        focusBox: { x: 51, y: 62, w: 22, h: 42, tone: 'red', label: '抢跑渲染' },
        callouts: [
          { x: 50, y: 74, labelX: 32, labelY: 86, label: '收到首片就读数组当场崩溃', tone: 'red' },
          { x: 80, y: 80, labelX: 76, labelY: 40, label: '价格列表未吐完抛空指针', tone: 'red' },
        ],
      },
      {
        badge: '四态分离防白屏',
        camera: { scale: 1.18, x: 68, y: 50, drift: 'right' },
        spotlight: { x: 72, y: 50, rx: 28, ry: 40 },
        arrow: { fromX: 49, fromY: 57, toX: 60, toY: 46, label: '齐活再画卡片', tone: 'teal' },
        callouts: [
          { x: 73, y: 36, labelX: 72, labelY: 16, label: '参数齐活后才挂载真卡片', tone: 'teal' },
          { x: 73, y: 72, labelX: 72, labelY: 88, label: '外包单卡熔断器防整页崩', tone: 'blue' },
        ],
      },
      {
        badge: '白屏报错彻底清零',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 73, y: 48, w: 46, h: 74, tone: 'green', label: '零白屏交付' },
        callouts: [
          { x: 26, y: 46, labelX: 25, labelY: 16, label: '骨架丝滑过渡且报错清零', tone: 'green' },
          { x: 73, y: 72, labelX: 74, labelY: 88, label: '四态护栏守住整页稳定性', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '纯字拉扯 6 轮流失',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 56, y: 14, labelX: 30, labelY: 16, label: '连答六轮条件用户烦躁流失', tone: 'amber' },
          { x: 74, y: 42, labelX: 76, labelY: 18, label: '纯文字追问打断决策流程', tone: 'red' },
        ],
      },
      {
        badge: '低效打字填表现场',
        camera: { scale: 1.22, x: 68, y: 58, drift: 'right' },
        spotlight: { x: 72, y: 58, rx: 28, ry: 34 },
        focusBox: { x: 73, y: 60, w: 48, h: 48, tone: 'red', label: '手打编号填表' },
        callouts: [
          { x: 71, y: 63, labelX: 74, labelY: 26, label: '逼用户手动打字输数字选择', tone: 'red' },
          { x: 50, y: 76, labelX: 36, labelY: 84, label: '打错一字重问，转化仅一成八', tone: 'amber' },
        ],
      },
      {
        badge: '原地弹出交互筛选卡',
        camera: { scale: 1.18, x: 68, y: 56, drift: 'right' },
        spotlight: { x: 70, y: 56, rx: 28, ry: 36 },
        arrow: { fromX: 60, fromY: 79, toX: 71, toY: 77, label: '点击回传模型', tone: 'blue' },
        callouts: [
          { x: 72, y: 44, labelX: 72, labelY: 18, label: '滑块勾选与单选原地呈现在线', tone: 'teal' },
          { x: 72, y: 78, labelX: 72, labelY: 90, label: '一键提交结果回传给大模型', tone: 'blue' },
        ],
      },
      {
        badge: '提交率飙升翻倍',
        camera: { scale: 1.03, x: 52, y: 52, drift: 'in' },
        focusBox: { x: 71, y: 56, w: 50, h: 64, tone: 'green', label: '提交率达 39%' },
        callouts: [
          { x: 31, y: 34, labelX: 28, labelY: 16, label: '六轮打字缩成一张卡四次点击', tone: 'green' },
          { x: 72, y: 78, labelX: 75, labelY: 88, label: '方案完成率直接翻倍至三成九', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：残缺流抢跑',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 23, y: 49, rx: 24, ry: 36 },
        focusBox: { x: 23, y: 49, w: 40, h: 64, tone: 'red', label: '抢跑塞残缺值' },
        callouts: [
          { x: 23, y: 34, labelX: 25, labelY: 14, label: '残缺工具参数直接塞进表格', tone: 'red' },
          { x: 23, y: 72, labelX: 25, labelY: 86, label: '字段未吐完一读即空指针白屏', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：先骨架后真卡',
        camera: { scale: 1.22, x: 75, y: 48, drift: 'right' },
        spotlight: { x: 75, y: 48, rx: 24, ry: 34 },
        focusBox: { x: 75, y: 48, w: 44, h: 60, tone: 'green', label: '四态对齐再画' },
        callouts: [
          { x: 75, y: 24, labelX: 74, labelY: 14, label: '流式路上只挂灰色骨架占位', tone: 'blue' },
          { x: 90, y: 50, labelX: 75, labelY: 84, label: '参数全部齐活再画正式卡片', tone: 'green' },
        ],
      },
      {
        badge: '杜绝流式半截炸页',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 43, fromY: 49, toX: 55, toY: 49, label: '等齐活再挂载', tone: 'teal' },
        callouts: [
          { x: 23, y: 72, labelX: 25, labelY: 14, label: '半截 JSON 缺失字段必然崩溃', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 86, label: '先放骨架后显真身稳防白屏', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：纯字输序号',
        camera: { scale: 1.22, x: 26, y: 50, drift: 'left' },
        spotlight: { x: 26, y: 50, rx: 24, ry: 42 },
        focusBox: { x: 27, y: 50, w: 46, h: 86, tone: 'red', label: '纯字填表拉扯' },
        callouts: [
          { x: 28, y: 25, labelX: 27, labelY: 14, label: '纯文字要求手输数字一到五', tone: 'red' },
          { x: 28, y: 75, labelX: 28, labelY: 88, label: '拉扯七八轮用户极易直接弃用', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：点选交互卡',
        camera: { scale: 1.22, x: 75, y: 48, drift: 'right' },
        spotlight: { x: 78, y: 46, rx: 22, ry: 34 },
        focusBox: { x: 78, y: 46, w: 40, h: 64, tone: 'green', label: '原地交互卡' },
        callouts: [
          { x: 65, y: 31, labelX: 74, labelY: 12, label: '原地弹出能勾选滑块的卡片', tone: 'teal' },
          { x: 86, y: 68, labelX: 76, labelY: 84, label: '点两下直出确认省去打字', tone: 'green' },
        ],
      },
      {
        badge: '点选效率甩开打字',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 49, fromY: 50, toX: 60, toY: 50, label: '点选替代打字', tone: 'teal' },
        callouts: [
          { x: 27, y: 48, labelX: 25, labelY: 14, label: '强迫打字填表反人类易放弃', tone: 'red' },
          { x: 78, y: 64, labelX: 75, labelY: 86, label: '直递点击控件完成率飙升', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '流式途中的缺字段陷阱',
        camera: { scale: 1.14, x: 30, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 48, rx: 18, ry: 22 },
        callouts: [
          { x: 21, y: 48, labelX: 34, labelY: 18, label: '流式途中参数残缺急读必崩', tone: 'amber' },
        ],
      },
      {
        badge: '四态工具流状态机',
        camera: { scale: 1.18, x: 54, y: 44, drift: 'right' },
        spotlight: { x: 54, y: 46, rx: 38, ry: 26 },
        focusBox: { x: 53, y: 44, w: 72, h: 42, tone: 'blue', label: '四态流转机制' },
        arrow: { fromX: 28, fromY: 49, toX: 74, toY: 51, label: '按状态渐进渲染', tone: 'blue' },
        callouts: [
          { x: 21, y: 48, labelX: 25, labelY: 18, label: '参数在路上严格只挂骨架', tone: 'blue' },
          { x: 64, y: 50, labelX: 72, labelY: 82, label: '参数齐活后才正式挂载卡片', tone: 'teal' },
        ],
      },
      {
        badge: '流式路上不碰业务属性',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 84, y: 52, w: 20, h: 36, tone: 'green', label: '确认回执态' },
        callouts: [
          { x: 44, y: 31, labelX: 46, labelY: 14, label: '路上老实挂骨架，齐活才渲染', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '多工具分支臃肿难题',
        camera: { scale: 1.12, x: 34, y: 52, drift: 'left' },
        spotlight: { x: 30, y: 54, rx: 28, ry: 34 },
        callouts: [
          { x: 30, y: 54, labelX: 34, labelY: 16, label: '工具一多满屏分支且难回传', tone: 'amber' },
        ],
      },
      {
        badge: '声明式注册与结果回传',
        camera: { scale: 1.18, x: 64, y: 52, drift: 'right' },
        spotlight: { x: 64, y: 52, rx: 32, ry: 38 },
        focusBox: { x: 84, y: 54, w: 28, h: 68, tone: 'blue', label: '按工具名独立注册' },
        arrow: { fromX: 58, fromY: 54, toX: 72, toY: 54, label: '提交结果送回推理', tone: 'blue' },
        callouts: [
          { x: 26, y: 38, labelX: 32, labelY: 14, label: '按工具名单独注册独立卡片', tone: 'blue' },
          { x: 84, y: 78, labelX: 74, labelY: 88, label: '点击结果直接喂回给大模型', tone: 'teal' },
        ],
      },
      {
        badge: '人的点击化作推理燃料',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 84, y: 80, w: 28, h: 22, tone: 'green', label: '回传闭环' },
        callouts: [
          { x: 64, y: 54, labelX: 56, labelY: 16, label: '卡片解耦注册，点击驱动下轮', tone: 'green' },
        ],
      },
    ],
  },
};
