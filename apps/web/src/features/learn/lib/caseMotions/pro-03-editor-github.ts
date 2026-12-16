import type { NodeCaseMotionSpec } from './types.ts';

export const pro03EditorGithubMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '未存档改崩白屏现场',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 43, y: 20, labelX: 38, labelY: 14, label: '两天加新功能却从没存档', tone: 'amber' },
          { x: 72, y: 46, labelX: 74, labelY: 20, label: 'AI 改布局直接炸成白屏', tone: 'red' },
        ],
      },
      {
        badge: 'Ctrl+Z 失效退不回昨晚',
        camera: { scale: 1.24, x: 48, y: 58, drift: 'left' },
        spotlight: { x: 48, y: 60, rx: 38, ry: 34 },
        focusBox: { x: 23, y: 76, w: 30, h: 20, tone: 'red', label: 'Ctrl+Z 失效' },
        callouts: [
          { x: 23, y: 76, labelX: 28, labelY: 60, label: '狂按 Ctrl+Z 退不回昨晚', tone: 'red' },
          { x: 80, y: 73, labelX: 74, labelY: 86, label: '支付按钮崩坏差点要重写', tone: 'amber' },
        ],
      },
      {
        badge: '小步提交并支线试错',
        camera: { scale: 1.2, x: 56, y: 32, drift: 'right' },
        spotlight: { x: 56, y: 30, rx: 40, ry: 24 },
        arrow: { fromX: 72, fromY: 16, toX: 44, toY: 29, label: '一秒回滚绿灯', tone: 'blue' },
        callouts: [
          { x: 44, y: 29, labelX: 36, labelY: 16, label: '每跑通一关 5 秒 commit', tone: 'blue' },
          { x: 85, y: 26, labelX: 80, labelY: 54, label: '推上 GitHub 锁进云端', tone: 'teal' },
        ],
      },
      {
        badge: '10 秒读档满血复活',
        camera: { scale: 1.04, x: 52, y: 54, drift: 'in' },
        focusBox: { x: 73, y: 73, w: 44, h: 38, tone: 'green', label: '10 秒读档复活' },
        callouts: [
          { x: 26, y: 73, labelX: 28, labelY: 54, label: '改崩一行命令 10 秒复活', tone: 'teal' },
          { x: 82, y: 78, labelX: 74, labelY: 90, label: '敢放心让 AI 尝试大优化', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '单框硬改需求现场',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 16, label: '想给记账页加筛选与统计', tone: 'amber' },
          { x: 70, y: 35, labelX: 74, labelY: 16, label: '直接进对话框一口气硬改', tone: 'red' },
        ],
      },
      {
        badge: '四百字混改漏项又错位',
        camera: { scale: 1.22, x: 48, y: 56, drift: 'right' },
        spotlight: { x: 48, y: 56, rx: 42, ry: 34 },
        focusBox: { x: 72, y: 54, w: 44, h: 74, tone: 'red', label: '漏项还改乱页面' },
        callouts: [
          { x: 24, y: 79, labelX: 26, labelY: 90, label: '单框硬塞 400 字长指令', tone: 'amber' },
          { x: 63, y: 73, labelX: 70, labelY: 88, label: 'AI 漏需求还把布局改崩', tone: 'red' },
        ],
      },
      {
        badge: '三工位接力精准推进',
        camera: { scale: 1.2, x: 50, y: 34, drift: 'in' },
        spotlight: { x: 50, y: 34, rx: 46, ry: 26 },
        arrow: { fromX: 18, fromY: 33, toX: 82, toY: 33, label: '拆勾→精修→验货', tone: 'blue' },
        callouts: [
          { x: 18, y: 33, labelX: 22, labelY: 12, label: 'Kiro 先拆出明确任务小钩子', tone: 'blue' },
          { x: 66, y: 33, labelX: 72, labelY: 60, label: 'Cursor 精修再真机验货', tone: 'teal' },
        ],
      },
      {
        badge: '两天零混乱稳步搭完',
        camera: { scale: 1.04, x: 52, y: 52, drift: 'in' },
        focusBox: { x: 81, y: 78, w: 30, h: 30, tone: 'green', label: '打勾就推 GitHub' },
        callouts: [
          { x: 28, y: 78, labelX: 30, labelY: 58, label: '周末两天零混乱搭完交互', tone: 'green' },
          { x: 81, y: 78, labelX: 76, labelY: 58, label: '每打完一勾就推一次备份', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：副本文件夹备份',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 25, y: 48, w: 42, h: 64, tone: 'red', label: '复制十几个目录' },
        callouts: [
          { x: 25, y: 35, labelX: 25, labelY: 14, label: '拿最终版1/2硬拷贝备份', tone: 'red' },
          { x: 25, y: 73, labelX: 25, labelY: 88, label: '占满硬盘分不清改了啥', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：Git 提交推云端',
        camera: { scale: 1.24, x: 76, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 76, y: 50, w: 40, h: 68, tone: 'green', label: 'Git 节点清晰' },
        callouts: [
          { x: 76, y: 45, labelX: 75, labelY: 16, label: '配好忽略表逐行记快照', tone: 'blue' },
          { x: 76, y: 76, labelX: 75, labelY: 90, label: '直连 GitHub 随时一键部署', tone: 'green' },
        ],
      },
      {
        badge: '按行留档还能自动上线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 35, fromY: 50, toX: 65, toY: 50, label: '逐行快照 > 盲拷贝', tone: 'teal' },
        callouts: [
          { x: 25, y: 45, labelX: 25, labelY: 14, label: '拷贝十几个文件夹必乱套', tone: 'red' },
          { x: 76, y: 45, labelX: 75, labelY: 14, label: 'Git 精确到行还接云端线', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：钥匙推上公开库',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 25, y: 50, w: 42, h: 66, tone: 'red', label: '密钥漏推被盗刷' },
        callouts: [
          { x: 25, y: 34, labelX: 25, labelY: 14, label: '没设忽略整包推公开库', tone: 'red' },
          { x: 25, y: 74, labelX: 25, labelY: 90, label: '爬虫几分钟扫走密钥盗刷', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：忽略表拦住密钥',
        camera: { scale: 1.24, x: 76, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 76, y: 48, w: 42, h: 64, tone: 'green', label: '防盗门锁住密钥' },
        callouts: [
          { x: 76, y: 33, labelX: 75, labelY: 14, label: '防盗门死死拦住 .env', tone: 'blue' },
          { x: 76, y: 62, labelX: 75, labelY: 88, label: '密钥留本地只传脱敏模板', tone: 'green' },
        ],
      },
      {
        badge: '防爬虫先配 .gitignore',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 35, fromY: 50, toX: 65, toY: 50, label: '先锁密码再推送', tone: 'teal' },
        callouts: [
          { x: 25, y: 45, labelX: 25, labelY: 14, label: '公网爬虫全天候扫密钥', tone: 'red' },
          { x: 76, y: 45, labelX: 75, labelY: 14, label: '推前查清单守住安全底线', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '多文件工程网页框卡死',
        camera: { scale: 1.14, x: 50, y: 70, drift: 'in' },
        spotlight: { x: 50, y: 76, rx: 42, ry: 20 },
        callouts: [
          { x: 21, y: 77, labelX: 48, labelY: 54, label: '网页单框改十几个文件易乱', tone: 'amber' },
        ],
      },
      {
        badge: '三大本地工作台分工',
        camera: { scale: 1.2, x: 50, y: 32, drift: 'in' },
        spotlight: { x: 50, y: 30, rx: 46, ry: 24 },
        focusBox: { x: 50, y: 29, w: 88, h: 38, tone: 'blue', label: '本地三大主力工作台' },
        arrow: { fromX: 19, fromY: 29, toX: 81, toY: 29, label: '看清范围→精修→验收', tone: 'blue' },
        callouts: [
          { x: 19, y: 29, labelX: 28, labelY: 58, label: 'Kiro 规格拆卡防跑偏', tone: 'blue' },
          { x: 81, y: 29, labelX: 74, labelY: 58, label: 'Cursor 精修并真机验收', tone: 'teal' },
        ],
      },
      {
        badge: '先定范围再局部精修自验',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 52, w: 86, h: 78, tone: 'green', label: '看清范围再精修验收' },
        callouts: [
          { x: 50, y: 29, labelX: 50, labelY: 12, label: '选对本地编辑器告别乱改', tone: 'green' },
          { x: 67, y: 77, labelX: 58, labelY: 92, label: '看清范围精修后再自验', tone: 'teal' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '单机无备份改崩就绝望',
        camera: { scale: 1.16, x: 34, y: 72, drift: 'in' },
        spotlight: { x: 24, y: 74, rx: 22, ry: 20 },
        callouts: [
          { x: 24, y: 75, labelX: 40, labelY: 52, label: '本地改崩或坏盘全军覆没', tone: 'red' },
        ],
      },
      {
        badge: 'Git 快照配 GitHub 上云',
        camera: { scale: 1.2, x: 54, y: 34, drift: 'in' },
        spotlight: { x: 56, y: 28, rx: 42, ry: 22 },
        focusBox: { x: 56, y: 27, w: 84, h: 36, tone: 'blue', label: 'Git 时光机上云' },
        arrow: { fromX: 20, fromY: 28, toX: 78, toY: 26, label: '快照 commit → push 上云', tone: 'blue' },
        callouts: [
          { x: 34, y: 28, labelX: 28, labelY: 52, label: '细粒度 commit 随时能回滚', tone: 'blue' },
          { x: 78, y: 26, labelX: 76, labelY: 52, label: 'push 进 GitHub 永不丢档', tone: 'teal' },
        ],
      },
      {
        badge: '安全存档与发版总心脏',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 74, y: 52, w: 42, h: 78, tone: 'green', label: '存档+自动发版心脏' },
        callouts: [
          { x: 78, y: 26, labelX: 46, labelY: 14, label: '既是后悔药也是自动发版枢纽', tone: 'green' },
          { x: 75, y: 75, labelX: 64, labelY: 92, label: '一键拉通下游部署流水线', tone: 'teal' },
        ],
      },
    ],
  },
};
