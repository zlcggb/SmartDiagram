import type { NodeCaseMotionSpec } from './types.ts';

export const mem02LayeredMemoryMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '三月后改忌口旧喜好仍在库',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 54, labelX: 28, labelY: 22, label: '首周记录用户常喝全脂牛奶', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '三月后确诊乳糖不耐需戒奶', tone: 'red' },
        ],
      },
      {
        badge: '新旧向量并存搜回旧牛奶',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '未消解导致荐错禁忌' },
        callouts: [
          { x: 68, y: 36, labelX: 60, labelY: 24, label: '两句分别入库未覆盖旧记录', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '向量召回老习惯荐出忌口奶', tone: 'amber' },
        ],
      },
      {
        badge: '写前查重盖章作废旧忌口',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '仲裁标废旧条激活新规', tone: 'blue' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '写前召回现役同类饮食画像', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '新旧冲突时把旧条标为失效', tone: 'teal' },
        ],
      },
      {
        badge: '忌口准确率升至九成九四',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '只查现役准确率九九四' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '旧条退居审计不再污染检索', tone: 'teal' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '饮食禁忌推荐准确达九成九', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '临时跳测试竟变永久规矩',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 52, labelX: 28, labelY: 22, label: '修故障临时交代先跳过测试', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '此后每次写代码都不写测试', tone: 'red' },
        ],
      },
      {
        badge: '情景与程序混存越权注入',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '偶发指令当成终身规则' },
        callouts: [
          { x: 68, y: 38, labelX: 60, labelY: 24, label: '把一次性调试要求混进规则层', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '每次新会话都硬拼跳过指令', tone: 'amber' },
        ],
      },
      {
        badge: '三层分柜隔离临时与永久',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '临时进日记长期进习惯', tone: 'teal' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '偶发调试记入带时间情景层', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '明确长期要求才入程序规则层', tone: 'teal' },
        ],
      },
      {
        badge: '杜绝误传规范输出稳如初',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '规范稳定不再漏写测试' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '不再错把临时话当终身规矩', tone: 'green' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '代码单测规范输出恢复稳定', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：只增不查新旧打架',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '只插不查满库矛盾' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '新事实直接追加从不查旧条', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '上周爱辣本周戒辣同时存在', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：写前查重状态仲裁',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '写前消解唯一真相' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '写前先按语义召回现役旧条', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '仲裁合并更新或盖章作废旧版', tone: 'green' },
        ],
      },
      {
        badge: '向量分不出新旧真相',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '写前查重替换只追加', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '仅靠相似度分不出新旧真假', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '写前消解保住唯一现役版本', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：事件与规则一锅乱炖',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '流水账挤占核心守则' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '闲聊日记和工作守则混着放', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '长久习惯被日常流水账稀释', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：三层分柜各有规矩',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '三层分治各行其道' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '经历画像习惯物理分三柜', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '三层各自配置权重与更新律', tone: 'green' },
        ],
      },
      {
        badge: '习惯常驻注入，日记按需取',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '按记忆寿命分层治理', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '混装让重要工作习惯失效', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '习惯稳态注入经历按需召回', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '纯追加库缺少去重与更新',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '只管插新文本越用矛盾越多', tone: 'amber' },
        ],
      },
      {
        badge: '写入内置四动作冲突决策环',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'blue', label: '四动作写前决策环' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '查旧事实再判增改废', tone: 'blue' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '入库前先捞相似现役旧事实', tone: 'blue' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '轻模型输出增改废或跳过', tone: 'teal' },
        ],
      },
      {
        badge: '记忆是可作废的状态数据库',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '支持作废合并状态库' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '记忆不是流水账而是状态库', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '画像与操作规则混存难治',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '用户事实与工作习惯混存难治', tone: 'amber' },
        ],
      },
      {
        badge: '显式拆出语义程序情景三模',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'teal', label: '三大模式物理分柜' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '按认知类型拆入三柜', tone: 'teal' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '独立存储事实画像与成功轨', tone: 'teal' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '程序层专门沉淀可迭代守则', tone: 'blue' },
        ],
      },
      {
        badge: '三类记忆必须在架构上分柜',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '三类记忆物理分柜' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '身份经历习惯架构必须分柜', tone: 'green' },
        ],
      },
    ],
  },
};
