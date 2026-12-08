import type { NodeCaseMotionSpec } from './types.ts';

export const fe03StreamingUxMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '网页抢滚动条现场',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 34, labelX: 28, labelY: 14, label: '刚上滑想回看开头数据来源', tone: 'amber' },
          { x: 80, y: 60, labelX: 76, labelY: 14, label: '每吐新字就被粗暴弹回最底', tone: 'red' },
        ],
      },
      {
        badge: '强行滚底抢控制权',
        camera: { scale: 1.22, x: 64, y: 52, drift: 'right' },
        spotlight: { x: 64, y: 52, rx: 32, ry: 28 },
        focusBox: { x: 80, y: 58, w: 22, h: 36, tone: 'red', label: '强行滚底抢控制权' },
        callouts: [
          { x: 51, y: 48, labelX: 46, labelY: 18, label: 'Effect监听变化就无脑滚底', tone: 'red' },
          { x: 81, y: 62, labelX: 78, labelY: 82, label: '半秒就被扯回触发体验阻塞', tone: 'amber' },
        ],
      },
      {
        badge: '上滑立刻松手交权',
        camera: { scale: 1.2, x: 56, y: 48, drift: 'in' },
        spotlight: { x: 54, y: 46, rx: 28, ry: 28 },
        arrow: { fromX: 52, fromY: 36, toX: 64, toY: 57, label: '上滑即让权露回底钮', tone: 'blue' },
        callouts: [
          { x: 50, y: 36, labelX: 46, labelY: 18, label: '智能贴底容器上滑瞬间让权', tone: 'blue' },
          { x: 64, y: 58, labelX: 76, labelY: 78, label: '露右下回底按钮随时一键跳回', tone: 'teal' },
        ],
      },
      {
        badge: '上滑阅读稳如磐石',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 53, y: 46, w: 32, h: 48, tone: 'green', label: '阅读稳如磐石' },
        callouts: [
          { x: 50, y: 36, labelX: 48, labelY: 14, label: '改不到十五行上滑稳如磐石', tone: 'green' },
          { x: 64, y: 58, labelX: 76, labelY: 82, label: '长代码块撑高画面也不再抖动', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '点停止后永久转圈卡死',
        camera: { scale: 1.03, x: 54, y: 48, drift: 'in' },
        callouts: [
          { x: 88, y: 47, labelX: 78, labelY: 14, label: '助手查库中途点停止想重问', tone: 'amber' },
          { x: 79, y: 28, labelX: 46, labelY: 14, label: '假停止留残片下轮报400卡死', tone: 'red' },
        ],
      },
      {
        badge: '只关 UI 未清理工具残片',
        camera: { scale: 1.24, x: 74, y: 42, drift: 'right' },
        spotlight: { x: 79, y: 38, rx: 24, ry: 28 },
        focusBox: { x: 79, y: 35, w: 30, h: 36, tone: 'red', label: '未断流留半截记录' },
        callouts: [
          { x: 88, y: 47, labelX: 78, labelY: 76, label: '只改前端状态没传中断信号', tone: 'red' },
          { x: 79, y: 28, labelX: 52, labelY: 18, label: '半截工具记录堵死下轮发送', tone: 'amber' },
        ],
      },
      {
        badge: '双端急停 + 残片收尾',
        camera: { scale: 1.2, x: 72, y: 44, drift: 'right' },
        spotlight: { x: 80, y: 42, rx: 24, ry: 32 },
        arrow: { fromX: 81, fromY: 26, toX: 81, toY: 58, label: '收尾清理后再继续聊', tone: 'blue' },
        callouts: [
          { x: 81, y: 24, labelX: 56, labelY: 18, label: '前端标已取消后端信号同步停', tone: 'blue' },
          { x: 81, y: 45, labelX: 56, labelY: 76, label: '落库前清理无结果的残缺片', tone: 'teal' },
        ],
      },
      {
        badge: '丝滑追问账单不漏费',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 81, y: 43, w: 30, h: 48, tone: 'green', label: '丝滑追问零报错' },
        callouts: [
          { x: 81, y: 24, labelX: 74, labelY: 12, label: '狂点停止再追问十几次零报错', tone: 'green' },
          { x: 90, y: 61, labelX: 74, labelY: 82, label: '后端立刻停算账单不再白漏费', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：强钉滚动抢控制权',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 48, rx: 24, ry: 34 },
        focusBox: { x: 26, y: 50, w: 42, h: 64, tone: 'red', label: '强行 scrollIntoView' },
        callouts: [
          { x: 13, y: 22, labelX: 28, labelY: 18, label: '收到新字符就无脑强拉滚到底', tone: 'red' },
          { x: 28, y: 60, labelX: 28, labelY: 82, label: '刚上滑回看就被抢走控制权', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：贴底才跟上滑让权',
        camera: { scale: 1.24, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 24, ry: 34 },
        focusBox: { x: 84, y: 76, w: 22, h: 22, tone: 'green', label: '一键回底钮' },
        callouts: [
          { x: 72, y: 42, labelX: 74, labelY: 18, label: '仅贴底时跟滚上滑瞬间让路', tone: 'green' },
          { x: 84, y: 76, labelX: 70, labelY: 82, label: '只露回底按钮随时一点即达', tone: 'teal' },
        ],
      },
      {
        badge: '不与用户抢夺屏幕控制权',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 38, fromY: 50, toX: 64, toY: 50, label: '把控制权还给用户', tone: 'teal' },
        callouts: [
          { x: 25, y: 48, labelX: 25, labelY: 14, label: '强抢控制权是最致命体验杀手', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 14, label: '智能贴底完全顺从用户滚动', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：后端还在傻跑烧钱',
        camera: { scale: 1.24, x: 24, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 48, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 50, w: 38, h: 66, tone: 'red', label: '后端孤立狂跑' },
        callouts: [
          { x: 24, y: 24, labelX: 25, labelY: 16, label: '仅关前端转圈后端仍在白烧钱', tone: 'red' },
          { x: 24, y: 60, labelX: 25, labelY: 82, label: '残缺工具记录炸毁下一轮对话', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：信号双端掐断推理',
        camera: { scale: 1.24, x: 76, y: 46, drift: 'right' },
        spotlight: { x: 76, y: 45, rx: 24, ry: 30 },
        focusBox: { x: 68, y: 45, w: 18, h: 52, tone: 'green', label: '三路信号掐断' },
        callouts: [
          { x: 68, y: 26, labelX: 74, labelY: 16, label: '后端接中断信号同步掐断推理', tone: 'green' },
          { x: 68, y: 64, labelX: 74, labelY: 82, label: '前端呼停止替半截工具标取消', tone: 'teal' },
        ],
      },
      {
        badge: '省钱防错必须双端联动',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 38, fromY: 50, toX: 64, toY: 45, label: '前端停+后端断流', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 25, labelY: 14, label: '不断流会白烧千百个多余Token', tone: 'red' },
          { x: 68, y: 45, labelX: 75, labelY: 14, label: '截断推理并清残片才稳妥省钱', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '手写定时器抖动打断阅读',
        camera: { scale: 1.08, x: 54, y: 46, drift: 'in' },
        spotlight: { x: 66, y: 48, rx: 30, ry: 30 },
        callouts: [
          { x: 54, y: 26, labelX: 52, labelY: 12, label: '手写滚动定时器遇高代码块必抖', tone: 'amber' },
        ],
      },
      {
        badge: '尺寸监听与上滑即时让权',
        camera: { scale: 1.2, x: 66, y: 38, drift: 'right' },
        spotlight: { x: 66, y: 34, rx: 28, ry: 22 },
        focusBox: { x: 66, y: 26, w: 46, h: 16, tone: 'blue', label: '智能贴底 + 上滑回看' },
        arrow: { fromX: 54, fromY: 26, toX: 78, toY: 26, label: '上滑即切换让路模式', tone: 'blue' },
        callouts: [
          { x: 54, y: 26, labelX: 46, labelY: 66, label: '原生尺寸监听平滑阻尼自动贴底', tone: 'blue' },
          { x: 78, y: 26, labelX: 78, labelY: 66, label: '察觉上滑立刻让路只留回底钮', tone: 'teal' },
        ],
      },
      {
        badge: '直接包智能贴底容器最省心',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 66, y: 46, w: 48, h: 52, tone: 'green', label: '现成容器零抖动' },
        callouts: [
          { x: 66, y: 26, labelX: 58, labelY: 12, label: '别手写定时器直接套开源容器', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '悬空工具残片炸毁下轮',
        camera: { scale: 1.08, x: 56, y: 56, drift: 'in' },
        spotlight: { x: 64, y: 76, rx: 28, ry: 18 },
        callouts: [
          { x: 68, y: 78, labelX: 54, labelY: 20, label: '悬空半截工具卡死还炸下轮', tone: 'amber' },
        ],
      },
      {
        badge: '双端断流与半截工具收尾',
        camera: { scale: 1.22, x: 64, y: 62, drift: 'right' },
        spotlight: { x: 64, y: 72, rx: 30, ry: 22 },
        focusBox: { x: 62, y: 77, w: 42, h: 18, tone: 'blue', label: '中止并收尾半截调用' },
        arrow: { fromX: 46, fromY: 77, toX: 68, toY: 77, label: 'stop + req.signal 断流', tone: 'blue' },
        callouts: [
          { x: 68, y: 77, labelX: 74, labelY: 28, label: '前端立即收尾悬挂的工具卡片', tone: 'blue' },
          { x: 84, y: 50, labelX: 38, labelY: 28, label: '后端同步停算并清理无结果片', tone: 'teal' },
        ],
      },
      {
        badge: '双端断流并画句号',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 64, y: 56, w: 54, h: 58, tone: 'green', label: '链路稳如泰山' },
        callouts: [
          { x: 68, y: 77, labelX: 58, labelY: 16, label: '双端断流并给半截工具画句号', tone: 'green' },
        ],
      },
    ],
  },
};
