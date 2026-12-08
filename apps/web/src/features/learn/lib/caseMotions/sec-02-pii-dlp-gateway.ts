import type { NodeCaseMotionSpec } from './types.ts';

export const sec02PiiDlpGatewayMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '全量 Debug 日志暴露明文',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 54, labelX: 26, labelY: 20, label: '金融客服把请求全量打进监控', tone: 'amber' },
          { x: 74, y: 52, labelX: 72, labelY: 78, label: '银行卡与身份证全量外流', tone: 'red' },
        ],
      },
      {
        badge: '明文出境还躺进共享日志',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 50, w: 38, h: 56, tone: 'red', label: '日志台搜出万条证件' },
        callouts: [
          { x: 64, y: 38, labelX: 56, labelY: 22, label: '原文直接把证件送到外部模型', tone: 'red' },
          { x: 76, y: 64, labelX: 72, labelY: 78, label: '监控平台明文躺着上万条证件', tone: 'red' },
        ],
      },
      {
        badge: 'DLP 网关替身 + 日志先洗白',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 32, fromY: 52, toX: 72, toY: 48, label: '日志落盘前先过网关', tone: 'blue' },
        callouts: [
          { x: 32, y: 52, labelX: 30, labelY: 24, label: '密钥永久打码个人号换替身', tone: 'blue' },
          { x: 72, y: 48, labelX: 72, labelY: 76, label: '日志切面前置确保零明文落盘', tone: 'teal' },
        ],
      },
      {
        badge: '过审 ISO27001 准确率无损',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 42, h: 62, tone: 'green', label: '合规通过效果无损' },
        callouts: [
          { x: 46, y: 44, labelX: 34, labelY: 20, label: '顺利通过高标准安全合规审', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '业务回复准确率丝毫未受损', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '工具参数暴露 company_id',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 30, y: 52, labelX: 28, labelY: 20, label: '多部门共享财务报销问答助手', tone: 'amber' },
          { x: 74, y: 54, labelX: 72, labelY: 78, label: '工具竟允许模型填公司编号', tone: 'red' },
        ],
      },
      {
        badge: '套话读出全司高管报销单',
        camera: { scale: 1.24, x: 67, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 52, w: 40, h: 58, tone: 'red', label: '横向越权查高管账单' },
        callouts: [
          { x: 64, y: 40, labelX: 56, labelY: 22, label: '访客假冒总监套出总公司账', tone: 'red' },
          { x: 76, y: 66, labelX: 72, labelY: 78, label: '模型老实传参绕过权限边界', tone: 'red' },
        ],
      },
      {
        badge: 'Schema 删身份 + 登录态注入',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 50, label: '服务端工牌强行注入', tone: 'teal' },
        callouts: [
          { x: 30, y: 50, labelX: 30, labelY: 24, label: '从参数列表物理删掉公司编号', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '后端包装器强行注入登录身份', tone: 'teal' },
        ],
      },
      {
        badge: '越权测试集拦截率达 100%',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 44, h: 62, tone: 'green', label: '越权测试百分百拦住' },
        callouts: [
          { x: 46, y: 46, labelX: 34, labelY: 20, label: '越权测试集通过率拉满满分', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '彻底堵死套话串查他人账单', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：敏感字段全抹成星号',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '抹成星号指代混乱' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '所有人名电话全抹成一串星号', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '模型分不清谁对应哪个手机号', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：带类型编号可逆替身',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '编号替身本地再还原' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '替换为带类型编号的匿名替身', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '暂存局部字典收到回复再还原', tone: 'green' },
        ],
      },
      {
        badge: '保留指代关系兼顾零泄密',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '盲抹星号改编号替身', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '全抹星号直接搞丢实体关系', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '编号替身兼顾语义与零泄密', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：身份参数留给模型填',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '提示词防不住改参' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '参数表里暴露租户和用户编号', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '只靠提示词约束极易被套改', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：物理移除并验签注入',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '服务端验签工牌注入' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '彻底从参数表踢出身份字段', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '后端验签令牌强行注入身份', tone: 'green' },
        ],
      },
      {
        badge: '不曝光字段才根治越权',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '模型填参改验签注入', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '留在参数里就能被注入篡改', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '物理移除才能根治越权漏洞', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '手写正则极易漏杀或误杀',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '手写正则常漏掉人名或误杀', tone: 'amber' },
        ],
      },
      {
        badge: 'Presidio 识别替换双流水线',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'blue', label: 'Presidio 双步脱敏链' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '先实体识别再替换', tone: 'blue' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '实体识别加校验和精准定位', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '统一网关完成替换与本地还原', tone: 'teal' },
        ],
      },
      {
        badge: '收归统一网关并用可逆替身',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '统一网关可逆替身' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '脱敏收归网关并做可逆替身', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '散落校验常漏掉出口与工具',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '零散写的权限拦截常漏掉出口', tone: 'amber' },
        ],
      },
      {
        badge: 'NeMo 声明式四轨全链护栏',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'teal', label: 'NeMo 四段护栏编排' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '全链路声明式安检', tone: 'teal' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '声明式编排输入与检索护栏', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '调用前与输出前同步过安检', tone: 'teal' },
        ],
      },
      {
        badge: '出入口到工具全链路守门人',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '四段全覆盖守门人' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '隐私权限必须覆盖出入口全链', tone: 'green' },
        ],
      },
    ],
  },
};
