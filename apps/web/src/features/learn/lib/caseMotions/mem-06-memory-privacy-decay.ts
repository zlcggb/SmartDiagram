import type { NodeCaseMotionSpec } from './types.ts';

export const mem06MemoryPrivacyDecayMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '只传用户号遭遇跨公司撞名',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 54, labelX: 28, labelY: 22, label: '统一向量库仅靠用户编号查', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '不同公司撞名账号混进同池', tone: 'red' },
        ],
      },
      {
        badge: '跨租户串门泄露商业底线',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '同号跨户泄密事故' },
        callouts: [
          { x: 68, y: 36, labelX: 60, labelY: 24, label: '同名账号跨公司检索串了门', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '甲公司报价底线答给乙公司', tone: 'amber' },
        ],
      },
      {
        badge: '存储层锁定租户加用户双键',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '双键硬过滤下推向量库', tone: 'blue' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '读写删强制校验租户与用户', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '复合过滤下推向量引擎硬锁', tone: 'teal' },
        ],
      },
      {
        badge: '物理封堵串门顺利过渗透测',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '双键隔离零串门过审' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '彻底堵死跨企同名串门风险', tone: 'teal' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '安全合规渗透测试顺利通过', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '三年前老槽被翻出当现状',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 26, y: 52, labelX: 28, labelY: 22, label: '早期顺口吐槽过前任公司名', tone: 'amber' },
          { x: 74, y: 56, labelX: 72, labelY: 78, label: '三年后做规划仍被精准翻出', tone: 'red' },
        ],
      },
      {
        badge: '零衰减权重让陈旧噪音霸榜',
        camera: { scale: 1.22, x: 66, y: 52, drift: 'right' },
        spotlight: { x: 68, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 70, y: 52, w: 42, h: 64, tone: 'red', label: '陈年废话永不沉底' },
        callouts: [
          { x: 68, y: 38, labelX: 60, labelY: 24, label: '所有记忆权重永久固定不变', tone: 'red' },
          { x: 64, y: 66, labelX: 60, labelY: 70, label: '三年未提旧槽点仍占排位头', tone: 'amber' },
        ],
      },
      {
        badge: '时间热度重排加透明清理面板',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 52, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 28, fromY: 52, toX: 74, toY: 50, label: '衰减重排且面板可控', tone: 'teal' },
        callouts: [
          { x: 28, y: 52, labelX: 30, labelY: 24, label: '引入时间半衰加引用热度排', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '上线透明面板让用户随手删', tone: 'teal' },
        ],
      },
      {
        badge: '陈年旧灰沉底信任度大升',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 46, h: 62, tone: 'green', label: '鲜活近况优先可控可信' },
        callouts: [
          { x: 34, y: 48, labelX: 32, labelY: 22, label: '陈年旧吐槽沉底退出上下文', tone: 'green' },
          { x: 72, y: 46, labelX: 70, labelY: 74, label: '用户掌控感与满意度大提升', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：单键检索或事后代码踢',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '既怕撞号又怕搜空' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '单用户键检索易跨企业撞号', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '事后过滤易被他人记录挤空', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：复合双键下推库引擎',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '库层双键物理隔离' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '读写删底层强带租户用户键', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '过滤条件下推存储引擎拦截', tone: 'green' },
        ],
      },
      {
        badge: '后筛易搜空，漏写必泄密',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '底层双键硬隔离替后筛', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '事后过滤既易搜空又怕代码漏', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '库层双键卡口稳守隔离红线', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：只删主表留向量幽灵',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '假删残留过两天复活' },
        callouts: [
          { x: 24, y: 36, labelX: 28, labelY: 24, label: '只删主表忘清向量与旧摘要', tone: 'red' },
          { x: 24, y: 66, labelX: 32, labelY: 72, label: '下轮对话又背出已删隐私话', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：三联级联同步粉碎核验',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '三端同步擦净留回执' },
        callouts: [
          { x: 74, y: 36, labelX: 70, labelY: 26, label: '主表向量图谱摘要同步联删', tone: 'blue' },
          { x: 76, y: 66, labelX: 72, labelY: 72, label: '核验三端余量清零出审计执', tone: 'green' },
        ],
      },
      {
        badge: '留一处残影就能死灰复燃',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '全链路级联取代单表删', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 26, labelY: 20, label: '任一索引残影都能唤醒隐私', tone: 'red' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '三联同步彻底擦除才真合规', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '跨引擎如何安全隔离与彻底删',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '多存储引擎难保隔离与删净', tone: 'amber' },
        ],
      },
      {
        badge: '多维命名空间与全链路删除',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'blue', label: '多维隔离与统一联删' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '按空间锁界按原语全清', tone: 'blue' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '强制携带用户代理多维边界', tone: 'blue' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '提供统一删除原语清底层索引', tone: 'teal' },
        ],
      },
      {
        badge: '隔离与全删从首日进必填签名',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '首日把隔离锁进接口签名' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '首日把隔离与全删锁进必填', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '对话粘证件卡号入库风险极高',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 50, labelX: 48, labelY: 22, label: '证件银行卡存进记忆极危险', tone: 'amber' },
        ],
      },
      {
        badge: '写入前网关识别打码高敏字段',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 30, ry: 36 },
        focusBox: { x: 70, y: 50, w: 42, h: 64, tone: 'teal', label: '入库前置脱敏拦截闸' },
        arrow: { fromX: 36, fromY: 52, toX: 70, toY: 48, label: '写入前当场打码或拦截', tone: 'teal' },
        callouts: [
          { x: 70, y: 36, labelX: 64, labelY: 24, label: '记忆入库前先过敏感信息筛', tone: 'teal' },
          { x: 70, y: 66, labelX: 66, labelY: 72, label: '高敏证件当场打码或拒落库', tone: 'blue' },
        ],
      },
      {
        badge: '高敏隐私必须在入口当场拦',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 44, h: 66, tone: 'green', label: '入口拦截防隐私裸奔入库' },
        callouts: [
          { x: 34, y: 50, labelX: 34, labelY: 20, label: '高敏个人隐私须在入口拦下', tone: 'green' },
        ],
      },
    ],
  },
};
