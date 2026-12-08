import type { NodeCaseMotionSpec } from './types.ts';

export const fe02ReactStateMindsetMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '全屏气泡狂闪卡顿',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 40, y: 16, labelX: 28, labelY: 14, label: '对话一长打字延迟半秒发卡', tone: 'amber' },
          { x: 72, y: 42, labelX: 74, labelY: 14, label: '全量气泡陪跑重绘亮成一片', tone: 'red' },
        ],
      },
      {
        badge: '全量订阅拖垮全页',
        camera: { scale: 1.22, x: 70, y: 46, drift: 'right' },
        spotlight: { x: 72, y: 45, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 38, w: 36, h: 48, tone: 'red', label: '历史气泡全量重绘' },
        callouts: [
          { x: 68, y: 24, labelX: 46, labelY: 16, label: '全量订阅拖拽历史气泡重画', tone: 'red' },
          { x: 74, y: 68, labelX: 74, labelY: 82, label: '每吐一词全员陪跑掉帧发烫', tone: 'amber' },
        ],
      },
      {
        badge: 'ID 列表加字典按号订阅',
        camera: { scale: 1.2, x: 70, y: 56, drift: 'right' },
        spotlight: { x: 75, y: 71, rx: 24, ry: 18 },
        arrow: { fromX: 66, fromY: 36, toX: 74, toY: 71, label: '按 ID 字典精准订阅', tone: 'blue' },
        callouts: [
          { x: 68, y: 32, labelX: 52, labelY: 18, label: '改用编号列表与实体字典存储', tone: 'blue' },
          { x: 76, y: 72, labelX: 74, labelY: 84, label: '每个气泡只订阅自己那格内容', tone: 'teal' },
        ],
      },
      {
        badge: '仅末条重绘毫秒跟手',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 75, y: 72, w: 32, h: 18, tone: 'green', label: '仅末条重绘' },
        callouts: [
          { x: 68, y: 34, labelX: 56, labelY: 14, label: '流式期历史重绘直接降为零', tone: 'green' },
          { x: 38, y: 66, labelX: 24, labelY: 82, label: '输入框打字恢复毫秒级跟手', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '切页先闪旧人名重影',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 53, y: 43, labelX: 28, labelY: 14, label: '左侧刚点中第二位女客户', tone: 'amber' },
          { x: 78, y: 26, labelX: 74, labelY: 14, label: '右侧却先闪前一位男客户名', tone: 'red' },
        ],
      },
      {
        badge: 'Effect 滞后双重渲染',
        camera: { scale: 1.22, x: 66, y: 38, drift: 'right' },
        spotlight: { x: 68, y: 35, rx: 28, ry: 24 },
        focusBox: { x: 78, y: 26, w: 30, h: 28, tone: 'red', label: 'Effect 滞后闪旧值' },
        callouts: [
          { x: 53, y: 43, labelX: 46, labelY: 74, label: '新客户数据已传进组件里', tone: 'amber' },
          { x: 78, y: 26, labelX: 76, labelY: 18, label: '先拿旧状态画完才改名闪烁', tone: 'red' },
        ],
      },
      {
        badge: '删冗余状态当场计算',
        camera: { scale: 1.2, x: 68, y: 38, drift: 'right' },
        spotlight: { x: 68, y: 34, rx: 28, ry: 24 },
        arrow: { fromX: 56, fromY: 43, toX: 74, toY: 28, label: '渲染期直接派生标题', tone: 'blue' },
        callouts: [
          { x: 53, y: 43, labelX: 46, labelY: 74, label: '删光搬运状态与冗余Effect', tone: 'blue' },
          { x: 78, y: 26, labelX: 76, labelY: 18, label: '渲染期直接算出当前客户名', tone: 'teal' },
        ],
      },
      {
        badge: '毫秒直出零闪烁',
        camera: { scale: 1.04, x: 54, y: 46, drift: 'in' },
        focusBox: { x: 78, y: 26, w: 30, h: 28, tone: 'green', label: '首帧即正确' },
        callouts: [
          { x: 78, y: 26, labelX: 76, labelY: 14, label: '切页毫秒直出新名字零重影', tone: 'green' },
          { x: 78, y: 58, labelX: 72, labelY: 82, label: '还删掉二十行易错冗余代码', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：Effect 复制多份副本',
        camera: { scale: 1.24, x: 26, y: 52, drift: 'left' },
        spotlight: { x: 25, y: 52, rx: 24, ry: 32 },
        focusBox: { x: 26, y: 51, w: 42, h: 56, tone: 'red', label: '多层冗余状态抄写' },
        callouts: [
          { x: 16, y: 30, labelX: 25, labelY: 18, label: '用Effect盯着属性重复抄', tone: 'red' },
          { x: 32, y: 68, labelX: 28, labelY: 82, label: '引起双重闪烁甚至死循环卡死', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：渲染时当场口算',
        camera: { scale: 1.24, x: 76, y: 52, drift: 'right' },
        spotlight: { x: 78, y: 52, rx: 22, ry: 30 },
        focusBox: { x: 78, y: 54, w: 38, h: 52, tone: 'green', label: '单源渲染直出' },
        callouts: [
          { x: 78, y: 36, labelX: 76, labelY: 18, label: '删掉多余本地状态与Effect', tone: 'green' },
          { x: 78, y: 70, labelX: 76, labelY: 82, label: '一行代码在渲染期直接算出', tone: 'teal' },
        ],
      },
      {
        badge: '不搬运才能消灭闪烁和死循环',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 42, fromY: 53, toX: 62, toY: 53, label: '删除副本一次直出', tone: 'teal' },
        callouts: [
          { x: 26, y: 50, labelX: 25, labelY: 14, label: '多份状态先闪旧值再跳新值', tone: 'red' },
          { x: 78, y: 50, labelX: 76, labelY: 14, label: '渲染当场计算随变随显零闪', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：全量订阅震动全楼',
        camera: { scale: 1.24, x: 24, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 24, ry: 32 },
        focusBox: { x: 24, y: 50, w: 40, h: 56, tone: 'red', label: '全量解构全员重画' },
        callouts: [
          { x: 24, y: 34, labelX: 25, labelY: 18, label: '全量解构后再用find翻数组', tone: 'red' },
          { x: 24, y: 68, labelX: 25, labelY: 82, label: '无关字段一改拽着全树重画', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：点对点原子订阅',
        camera: { scale: 1.24, x: 76, y: 52, drift: 'right' },
        spotlight: { x: 78, y: 56, rx: 22, ry: 20 },
        focusBox: { x: 77, y: 56, w: 32, h: 16, tone: 'green', label: '仅订阅目标这一格' },
        callouts: [
          { x: 74, y: 36, labelX: 76, labelY: 18, label: '历史气泡保持静止零重绘', tone: 'teal' },
          { x: 78, y: 56, labelX: 76, labelY: 82, label: '原子订阅按编号只取那一格', tone: 'green' },
        ],
      },
      {
        badge: '字典取件才保持 60 帧丝滑',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 44, fromY: 53, toX: 60, toY: 53, label: '从全量广播缩到单格', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 25, labelY: 14, label: '整包订阅牵连全页掉帧发烫', tone: 'red' },
          { x: 78, y: 56, labelX: 76, labelY: 14, label: '字典按号直取加单格订阅丝滑', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '大数组整块订阅必卡顿',
        camera: { scale: 1.08, x: 52, y: 50, drift: 'in' },
        spotlight: { x: 68, y: 48, rx: 30, ry: 28 },
        callouts: [
          { x: 68, y: 34, labelX: 54, labelY: 14, label: '详情全塞大数组整块订阅就卡', tone: 'amber' },
        ],
      },
      {
        badge: '顺序数组 + Record 字典',
        camera: { scale: 1.22, x: 68, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 54, rx: 28, ry: 20 },
        focusBox: { x: 69, y: 54, w: 46, h: 16, tone: 'blue', label: '纯 Selector 按 ID 取' },
        arrow: { fromX: 50, fromY: 54, toX: 68, toY: 54, label: '凭编号直达格位', tone: 'blue' },
        callouts: [
          { x: 52, y: 34, labelX: 48, labelY: 18, label: '顺序数组与实体字典彻底分开', tone: 'blue' },
          { x: 72, y: 54, labelX: 74, labelY: 82, label: '读取收口为纯选择器按号拿', tone: 'teal' },
        ],
      },
      {
        badge: '数组管顺序 字典存实体',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 69, y: 54, w: 48, h: 48, tone: 'green', label: 'LobeChat 铁律' },
        callouts: [
          { x: 69, y: 54, labelX: 58, labelY: 14, label: '数组管先后字典存实体内容', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '无参全量订阅乱翻整柜',
        camera: { scale: 1.08, x: 52, y: 50, drift: 'in' },
        spotlight: { x: 66, y: 50, rx: 28, ry: 36 },
        callouts: [
          { x: 66, y: 30, labelX: 52, labelY: 14, label: '无参全量订阅改一格全柜重画', tone: 'amber' },
        ],
      },
      {
        badge: '最小原子 Selector 精准开柜',
        camera: { scale: 1.22, x: 66, y: 58, drift: 'right' },
        spotlight: { x: 66, y: 60, rx: 26, ry: 16 },
        focusBox: { x: 66, y: 60, w: 44, h: 16, tone: 'blue', label: '只开目标那一格' },
        arrow: { fromX: 54, fromY: 64, toX: 68, toY: 60, label: '原子 Selector 取件', tone: 'blue' },
        callouts: [
          { x: 66, y: 60, labelX: 66, labelY: 22, label: '只传单字段最小原子选择器', tone: 'blue' },
          { x: 66, y: 40, labelX: 66, labelY: 82, label: '其余格门不动派生值当场算', tone: 'teal' },
        ],
      },
      {
        badge: '能口算绝不用 Effect 搬运',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 66, y: 60, w: 46, h: 18, tone: 'green', label: '精准按格取件' },
        callouts: [
          { x: 66, y: 60, labelX: 50, labelY: 14, label: '能口算绝不另建状态用Effect搬', tone: 'green' },
        ],
      },
    ],
  },
};
