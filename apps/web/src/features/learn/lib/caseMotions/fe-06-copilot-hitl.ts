import type { NodeCaseMotionSpec } from './types.ts';

export const fe06CopilotHitlMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '手工排版惨遭抹平',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 24, y: 48, labelX: 22, labelY: 18, label: '手摆半小时的白板被一秒抹平', tone: 'amber' },
          { x: 81, y: 20, labelX: 76, labelY: 16, label: '整图替换把原有连线全清空', tone: 'red' },
        ],
      },
      {
        badge: '全量 JSON 覆盖现场',
        camera: { scale: 1.22, x: 64, y: 42, drift: 'right' },
        spotlight: { x: 62, y: 44, rx: 32, ry: 34 },
        focusBox: { x: 60, y: 44, w: 46, h: 58, tone: 'red', label: '全量替换覆写' },
        callouts: [
          { x: 56, y: 46, labelX: 44, labelY: 18, label: '整张画布丢给模型易丢便签', tone: 'red' },
          { x: 81, y: 20, labelX: 78, labelY: 76, label: '吐回新图覆盖刚拖齐的坐标', tone: 'red' },
        ],
      },
      {
        badge: '按编号手术刀式局部改',
        camera: { scale: 1.2, x: 62, y: 46, drift: 'right' },
        spotlight: { x: 62, y: 46, rx: 24, ry: 26 },
        arrow: { fromX: 38, fromY: 46, toX: 52, toY: 46, label: '按编号局改', tone: 'teal' },
        callouts: [
          { x: 62, y: 46, labelX: 62, labelY: 16, label: '只传选中编号并做局部微调', tone: 'teal' },
          { x: 69, y: 54, labelX: 72, labelY: 82, label: '写入撤回栈随时一键复原', tone: 'blue' },
        ],
      },
      {
        badge: '提速且布局百分百保留',
        camera: { scale: 1.03, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 62, y: 46, w: 58, h: 64, tone: 'green', label: '排版百分百保留' },
        callouts: [
          { x: 22, y: 52, labelX: 22, labelY: 16, label: '延迟从九秒大幅降至一点八秒', tone: 'green' },
          { x: 82, y: 46, labelX: 78, labelY: 84, label: '周边节点纹丝不动支持秒撤回', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '静默全选 40 条高危删除',
        camera: { scale: 1.03, x: 52, y: 50, drift: 'in' },
        callouts: [
          { x: 34, y: 24, labelX: 26, labelY: 14, label: '模型误解清理，勾选大批记录', tone: 'amber' },
          { x: 68, y: 44, labelX: 74, labelY: 18, label: '缺审批闸门险些连带删客户', tone: 'red' },
        ],
      },
      {
        badge: '无闸门静默直连删库',
        camera: { scale: 1.22, x: 64, y: 46, drift: 'right' },
        spotlight: { x: 66, y: 45, rx: 28, ry: 24 },
        focusBox: { x: 69, y: 45, w: 48, h: 34, tone: 'red', label: '无拦截直接删' },
        callouts: [
          { x: 48, y: 42, labelX: 48, labelY: 16, label: '含测试字样的真客户全被选中', tone: 'red' },
          { x: 76, y: 48, labelX: 76, labelY: 80, label: '静默调用删除接口险酿事故', tone: 'red' },
        ],
      },
      {
        badge: 'HITL 审批闸原地拦停',
        camera: { scale: 1.18, x: 68, y: 46, drift: 'right' },
        spotlight: { x: 68, y: 44, rx: 30, ry: 28 },
        arrow: { fromX: 58, fromY: 42, toX: 78, toY: 42, label: '挂起等人点头', tone: 'blue' },
        callouts: [
          { x: 58, y: 38, labelX: 54, labelY: 14, label: '弹窗列清待删四十条具体名单', tone: 'blue' },
          { x: 85, y: 41, labelX: 80, labelY: 76, label: '没经人类亲手点批准绝不执行', tone: 'teal' },
        ],
      },
      {
        badge: '最后一秒拦下 40 条误删',
        camera: { scale: 1.03, x: 52, y: 48, drift: 'in' },
        focusBox: { x: 85, y: 41, w: 20, h: 34, tone: 'green', label: '拦住 40 条误删' },
        callouts: [
          { x: 24, y: 34, labelX: 26, labelY: 14, label: '最后一秒成功拦住四十条误删', tone: 'green' },
          { x: 85, y: 44, labelX: 78, labelY: 82, label: '零静默删库，运营敢放心批处理', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：全量重写覆盖',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 48, rx: 24, ry: 34 },
        focusBox: { x: 25, y: 44, w: 42, h: 58, tone: 'red', label: '全量坐标重绘' },
        callouts: [
          { x: 25, y: 28, labelX: 25, labelY: 12, label: '整块画布几千行坐标全喂模型', tone: 'red' },
          { x: 25, y: 60, labelX: 26, labelY: 84, label: '吐回新图把手工排版覆盖清零', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：按 ID 局部修',
        camera: { scale: 1.22, x: 75, y: 48, drift: 'right' },
        spotlight: { x: 76, y: 45, rx: 24, ry: 34 },
        focusBox: { x: 82, y: 42, w: 18, h: 16, tone: 'green', label: '按编号局改' },
        callouts: [
          { x: 82, y: 42, labelX: 74, labelY: 14, label: '只传选中编号按目标局部增改', tone: 'green' },
          { x: 64, y: 58, labelX: 74, labelY: 84, label: '其余布局纹丝不动且可撤回', tone: 'teal' },
        ],
      },
      {
        badge: '手术刀替代整盘重画',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 44, fromY: 44, toX: 58, toY: 44, label: '手术刀局部微调', tone: 'teal' },
        callouts: [
          { x: 24, y: 44, labelX: 24, labelY: 14, label: '全量重写既慢费钱又踩坏布局', tone: 'red' },
          { x: 82, y: 42, labelX: 76, labelY: 86, label: '上下文瘦身九成只改指定节点', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：静默直发后端',
        camera: { scale: 1.22, x: 24, y: 50, drift: 'left' },
        spotlight: { x: 22, y: 45, rx: 23, ry: 36 },
        focusBox: { x: 23, y: 18, w: 40, h: 18, tone: 'red', label: '直通后端执行' },
        callouts: [
          { x: 23, y: 18, labelX: 25, labelY: 9, label: 'AI 判断该删就直接打给后端', tone: 'red' },
          { x: 21, y: 54, labelX: 24, labelY: 86, label: '毫无拦截执行，幻觉即酿大祸', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：先审批后执行',
        camera: { scale: 1.22, x: 74, y: 48, drift: 'right' },
        spotlight: { x: 70, y: 44, rx: 26, ry: 36 },
        focusBox: { x: 68, y: 18, w: 20, h: 20, tone: 'green', label: '人工审批闸' },
        callouts: [
          { x: 68, y: 18, labelX: 72, labelY: 10, label: '高危动作原地挂起等人审批', tone: 'green' },
          { x: 63, y: 54, labelX: 68, labelY: 86, label: '列清受影响清单点批准才放行', tone: 'blue' },
        ],
      },
      {
        badge: '守住高危操作底线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 39, fromY: 18, toX: 59, toY: 18, label: '加装人类确认门', tone: 'teal' },
        callouts: [
          { x: 22, y: 52, labelX: 24, labelY: 86, label: '含糊指令或幻觉随时闯大祸', tone: 'red' },
          { x: 84, y: 46, labelX: 76, labelY: 86, label: '人工审批闸守住不可逆底线', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '全量传状态慢且缺刹车',
        camera: { scale: 1.14, x: 58, y: 46, drift: 'in' },
        spotlight: { x: 64, y: 46, rx: 30, ry: 28 },
        callouts: [
          { x: 53, y: 36, labelX: 52, labelY: 14, label: '传全量状态慢且危险缺暂停门', tone: 'amber' },
        ],
      },
      {
        badge: '瘦身共享与 HITL 标准化',
        camera: { scale: 1.2, x: 72, y: 54, drift: 'right' },
        spotlight: { x: 74, y: 54, rx: 26, ry: 30 },
        focusBox: { x: 78, y: 66, w: 38, h: 16, tone: 'blue', label: '人工审批确认框' },
        arrow: { fromX: 68, fromY: 45, toX: 88, toY: 45, label: '双向事件同步', tone: 'blue' },
        callouts: [
          { x: 53, y: 34, labelX: 56, labelY: 14, label: '只共享裁剪瘦身后的选区状态', tone: 'blue' },
          { x: 85, y: 70, labelX: 74, labelY: 88, label: '危险工具统一卡在确认面板前', tone: 'teal' },
        ],
      },
      {
        badge: '裁剪、局改、审批三铁律',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 78, y: 54, w: 40, h: 42, tone: 'green', label: '人机协同铁律' },
        callouts: [
          { x: 74, y: 48, labelX: 64, labelY: 14, label: '上下文先裁剪，删改必经人批准', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '共画一屏怕整图踩脚',
        camera: { scale: 1.1, x: 50, y: 50, drift: 'in' },
        spotlight: { x: 54, y: 48, rx: 38, ry: 34 },
        callouts: [
          { x: 31, y: 30, labelX: 46, labelY: 14, label: '人机共画一屏，重写必覆盖排版', tone: 'amber' },
        ],
      },
      {
        badge: '原子接口按编号局部改',
        camera: { scale: 1.22, x: 54, y: 48, drift: 'in' },
        spotlight: { x: 54, y: 50, rx: 24, ry: 24 },
        focusBox: { x: 52, y: 45, w: 28, h: 28, tone: 'blue', label: '按编号原子微调' },
        arrow: { fromX: 56, fromY: 58, toX: 52, toY: 45, label: '局部增量补丁', tone: 'blue' },
        callouts: [
          { x: 52, y: 42, labelX: 52, labelY: 14, label: '仅开放按元素编号修改的接口', tone: 'blue' },
          { x: 80, y: 31, labelX: 74, labelY: 84, label: '画布其余部分安稳且原生可撤', tone: 'teal' },
        ],
      },
      {
        badge: '手术刀取代泼墨整覆盖',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 54, y: 48, w: 34, h: 36, tone: 'green', label: '手术刀式协同' },
        callouts: [
          { x: 52, y: 45, labelX: 52, labelY: 14, label: '只能改指定编号，严禁整张覆盖', tone: 'green' },
        ],
      },
    ],
  },
};
