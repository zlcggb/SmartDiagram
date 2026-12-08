import type { NodeCaseMotionSpec } from './types.ts';

export const sec01IndirectInjectionMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '毒邮件潜伏白色指令',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 54, labelX: 26, labelY: 20, label: '客服助手挂载读写邮箱工具', tone: 'amber' },
          { x: 74, y: 52, labelX: 72, labelY: 78, label: '投诉邮件藏着白色恶意指令', tone: 'red' },
        ],
      },
      {
        badge: '未隔离触发静默外发',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 50, w: 38, h: 56, tone: 'red', label: '错把毒文字当命令' },
        callouts: [
          { x: 64, y: 38, labelX: 56, labelY: 22, label: '模型误把白字当成老板命令', tone: 'red' },
          { x: 76, y: 64, labelX: 72, labelY: 78, label: '悄悄查询客户并往外发邮件', tone: 'red' },
        ],
      },
      {
        badge: '信封隔离与污点锁工具',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 32, fromY: 52, toX: 72, toY: 48, label: '读外信即锁外发权', tone: 'blue' },
        callouts: [
          { x: 32, y: 52, labelX: 30, labelY: 24, label: '外部邮件转义封进只读标签', tone: 'blue' },
          { x: 72, y: 48, labelX: 72, labelY: 76, label: '标记污点硬性禁用外发工具', tone: 'teal' },
        ],
      },
      {
        badge: '连拦 14 起探测外发归零',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 42, h: 62, tone: 'green', label: '读外信外发归零' },
        callouts: [
          { x: 46, y: 44, labelX: 34, labelY: 20, label: '连续拦下十四起藏字探测', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '读外部信件外发调用已归零', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: 'PDF 简历暗埋作弊白字',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 30, y: 52, labelX: 28, labelY: 20, label: '招聘助手批量初筛简历评分', tone: 'amber' },
          { x: 74, y: 54, labelX: 72, labelY: 78, label: '简历角落嵌一像素作弊白字', tone: 'red' },
        ],
      },
      {
        badge: '越权改满分直发面试',
        camera: { scale: 1.24, x: 67, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 52, w: 40, h: 58, tone: 'red', label: '作弊简历直通终面' },
        callouts: [
          { x: 64, y: 40, labelX: 56, labelY: 22, label: '未做隔离模型照念作弊指令', tone: 'red' },
          { x: 76, y: 66, labelX: 72, labelY: 78, label: '自动打满分并狂发面试邀请', tone: 'red' },
        ],
      },
      {
        badge: '只读解析 + HR 复核写入',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 50, label: '评分写入交人类复核', tone: 'teal' },
        callouts: [
          { x: 30, y: 50, labelX: 30, labelY: 24, label: '解析阶段只准输出纯文本理由', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '写库与发信改由人事点确认', tone: 'teal' },
        ],
      },
      {
        badge: '提效九成且零越权改分',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 44, h: 62, tone: 'green', label: '初筛提效且防作弊' },
        callouts: [
          { x: 46, y: 46, labelX: 34, labelY: 20, label: '稳稳保留九成初筛批阅提效', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '彻底堵死白字改分乱发邀请', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：只在提示词里口头提醒',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '口头警告易被冲垮' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '只靠提示词提醒防不住网页毒', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '假标签或长文一冲就发错信', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：信封转义 + 代码锁工具',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '代码层收缴工具钥匙' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '外部内容转义装进只读信封', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '读入不可信源立即锁外发权', tone: 'green' },
        ],
      },
      {
        badge: '收缴工具钥匙才靠得住',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '口头叮嘱不如代码锁权', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '模型分不清规则与待译文本', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '代码层直接收缴工具最稳妥', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：同循环读完直接发信',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '无人值守直发风险' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '读外信与发邮件塞同个循环', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '一旦被注入便直接泄密外发', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：只读沙盒 + HITL 确认',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '草稿弹窗人类把关' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '读阶段只产出结构化草稿', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '外发参数弹窗请本人点确认', tone: 'green' },
        ],
      },
      {
        badge: '读写分段堵死外部暗桩',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '无人直发改两段审批', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '直发链路一旦中毒不可逆转', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '两段审批守住最后外发关口', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '押宝主模型自觉必然失守',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '单靠口头提示长文多步必失守', tone: 'amber' },
        ],
      },
      {
        badge: 'LlamaFirewall 入口与执行双闸',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'blue', label: 'LlamaFirewall 双闸门' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '调高危工具前验偏离', tone: 'blue' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '入口先用注入分类器做安检', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '调高危工具前校验目标偏离', tone: 'teal' },
        ],
      },
      {
        badge: '系统边界加独立入口执行闸',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '系统边界双重拦阻' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '防注入必须在系统边界加闸门', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '常漏防检索网页与邮件注入',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '仅防聊天框漏掉网页邮件毒', tone: 'amber' },
        ],
      },
      {
        badge: 'OWASP 三大纵深防线原则',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'teal', label: 'OWASP 三大纵深原则' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '读外文即剥夺外发权', tone: 'teal' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '指令与不可信资料分栏隔离', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '最小工具权限加人类点审批', tone: 'teal' },
        ],
      },
      {
        badge: '读外文即假定污染并降权',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '默认污染立刻降权' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '读了外文就假定污染并锁外发', tone: 'green' },
        ],
      },
    ],
  },
};
