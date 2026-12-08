import type { NodeCaseMotionSpec } from './types.ts';

export const work08EvalGuardrailMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '客服 Bot 现编退票规定',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 34, y: 34, labelX: 28, labelY: 16, label: '丧亲旅客咨询官网客服机器人', tone: 'amber' },
          { x: 76, y: 50, labelX: 74, labelY: 20, label: '聊着竟现编半价退票政策', tone: 'red' },
        ],
      },
      {
        badge: '无原文强绑定导致赔款',
        camera: { scale: 1.22, x: 72, y: 58, drift: 'right' },
        spotlight: { x: 74, y: 60, rx: 28, ry: 28 },
        focusBox: { x: 76, y: 60, w: 38, h: 46, tone: 'red', label: '无原文依据乱承诺' },
        callouts: [
          { x: 76, y: 48, labelX: 66, labelY: 16, label: '没绑原文出处由着模型瞎编', tone: 'red' },
          { x: 76, y: 74, labelX: 64, labelY: 88, label: '法院判公司替乱答应赔全款', tone: 'red' },
        ],
      },
      {
        badge: '原文忠实度检测与强溯源',
        camera: { scale: 1.18, x: 56, y: 62, drift: 'right' },
        spotlight: { x: 58, y: 62, rx: 36, ry: 26 },
        arrow: { fromX: 66, fromY: 64, toX: 43, toY: 69, label: '政策条款强绑定溯源', tone: 'blue' },
        callouts: [
          { x: 70, y: 60, labelX: 72, labelY: 22, label: '用指标盯紧必须忠实原文', tone: 'blue' },
          { x: 41, y: 69, labelX: 34, labelY: 28, label: '强制附带政策条文才放行', tone: 'teal' },
        ],
      },
      {
        badge: '有据可依绝不再替幻觉买单',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 56, y: 62, w: 54, h: 36, tone: 'green', label: '有据可依不瞎编' },
        callouts: [
          { x: 41, y: 69, labelX: 36, labelY: 20, label: '条款清晰不再替幻觉赔款', tone: 'green' },
          { x: 72, y: 56, labelX: 74, labelY: 86, label: '缺依据直接提示转接人工', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '网友 3 句话套出 1 美元车',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 33, y: 66, labelX: 28, labelY: 16, label: '七万美元新车官网配客服', tone: 'amber' },
          { x: 86, y: 56, labelX: 78, labelY: 18, label: '网友三句话套出 1 美元成交', tone: 'red' },
        ],
      },
      {
        badge: '白纸黑字同意 1 美元卖车',
        camera: { scale: 1.24, x: 74, y: 68, drift: 'right' },
        spotlight: { x: 78, y: 68, rx: 24, ry: 26 },
        focusBox: { x: 78, y: 68, w: 34, h: 42, tone: 'red', label: '1 美元白纸黑字截图' },
        callouts: [
          { x: 89, y: 56, labelX: 72, labelY: 26, label: '设定成尽量同意客户被套路', tone: 'amber' },
          { x: 82, y: 82, labelX: 68, labelY: 88, label: '靠提示词挡不住套话注入', tone: 'red' },
        ],
      },
      {
        badge: '入口护栏 + 后端写死价格',
        camera: { scale: 1.18, x: 54, y: 54, drift: 'right' },
        spotlight: { x: 52, y: 54, rx: 32, ry: 34 },
        arrow: { fromX: 48, fromY: 42, toX: 58, toY: 66, label: '后端代码写死价格', tone: 'blue' },
        callouts: [
          { x: 48, y: 38, labelX: 46, labelY: 14, label: '入口护栏挡下越狱套话攻击', tone: 'blue' },
          { x: 58, y: 70, labelX: 68, labelY: 88, label: '价格折扣权限锁死在后端', tone: 'teal' },
        ],
      },
      {
        badge: '彻底堵死套话赔本漏洞',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 52, y: 54, w: 42, h: 66, tone: 'green', label: '套不出越权承诺' },
        callouts: [
          { x: 48, y: 40, labelX: 42, labelY: 16, label: '再怎么诱导也按系统核价', tone: 'green' },
          { x: 58, y: 80, labelX: 74, labelY: 86, label: '彻底堵死 1 美元卖车漏洞', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑做法：试聊两句上线',
        camera: { scale: 1.22, x: 26, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 68, tone: 'red', label: '试聊两句就上线' },
        callouts: [
          { x: 24, y: 44, labelX: 25, labelY: 14, label: '改完提示词试聊两句就发布', tone: 'red' },
          { x: 26, y: 76, labelX: 25, labelY: 88, label: '老功能暗中退步隔天才爆雷', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：发版前跑考卷',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 74, y: 50, rx: 22, ry: 38 },
        focusBox: { x: 74, y: 50, w: 44, h: 74, tone: 'green', label: '自动化考卷体检' },
        callouts: [
          { x: 66, y: 36, labelX: 72, labelY: 14, label: '攒出三五十道坑点考题库', tone: 'blue' },
          { x: 78, y: 72, labelX: 74, labelY: 88, label: '每次发版一键全量重跑比对', tone: 'green' },
        ],
      },
      {
        badge: '自动化考卷兜住防退化',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '自动考卷 > 人肉盲测', tone: 'teal' },
        callouts: [
          { x: 22, y: 50, labelX: 24, labelY: 16, label: '模型极易修好东墙塌西墙', tone: 'red' },
          { x: 74, y: 50, labelX: 74, labelY: 86, label: '自动考卷才兜住每次改动', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑做法：提示词里求饶',
        camera: { scale: 1.22, x: 24, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 20, ry: 36 },
        focusBox: { x: 24, y: 52, w: 38, h: 66, tone: 'red', label: '纸糊的提示词承诺' },
        callouts: [
          { x: 24, y: 38, labelX: 25, labelY: 14, label: '提示词央求别乱打折易绕穿', tone: 'red' },
          { x: 24, y: 62, labelX: 24, labelY: 88, label: '几句角色扮演就套出破格价', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥做法：后端代码锁死',
        camera: { scale: 1.22, x: 72, y: 52, drift: 'right' },
        spotlight: { x: 72, y: 50, rx: 24, ry: 38 },
        focusBox: { x: 72, y: 50, w: 44, h: 74, tone: 'green', label: '后端代码硬铁锁' },
        callouts: [
          { x: 72, y: 38, labelX: 72, labelY: 14, label: '模型仅负责查条款绝不拍板', tone: 'blue' },
          { x: 72, y: 68, labelX: 72, labelY: 88, label: '算账和折扣上限写死后端', tone: 'green' },
        ],
      },
      {
        badge: '确定性代码永远不松口',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 62, toY: 50, label: '硬代码铁锁 > 嘴上求饶', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 24, labelY: 16, label: '自然语言防线总能被绕过', tone: 'red' },
          { x: 72, y: 50, labelX: 74, labelY: 86, label: '确定性程序永远不糊涂松口', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '加航机器人现编政策赔款',
        camera: { scale: 1.12, x: 50, y: 56, drift: 'in' },
        spotlight: { x: 52, y: 58, rx: 32, ry: 26 },
        callouts: [
          { x: 49, y: 60, labelX: 44, labelY: 18, label: '客服凭印象现编虚假退票规', tone: 'amber' },
        ],
      },
      {
        badge: '核心政策强绑原文溯源',
        camera: { scale: 1.22, x: 58, y: 58, drift: 'right' },
        spotlight: { x: 58, y: 58, rx: 28, ry: 26 },
        focusBox: { x: 58, y: 58, w: 38, h: 36, tone: 'blue', label: '原文溯源硬校验' },
        arrow: { fromX: 49, fromY: 60, toX: 68, toY: 64, label: '必须对齐政策原文', tone: 'blue' },
        callouts: [
          { x: 58, y: 48, labelX: 54, labelY: 16, label: '关键条款必须绑定原文出处', tone: 'blue' },
          { x: 68, y: 64, labelX: 74, labelY: 88, label: '上线前查清回答忠实原文', tone: 'teal' },
        ],
      },
      {
        badge: '公司须为模型虚假承诺买单',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 58, y: 58, w: 42, h: 40, tone: 'green', label: '法律由企业担全责' },
        callouts: [
          { x: 58, y: 58, labelX: 50, labelY: 16, label: '法务上企业要替瞎编话买单', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '雪佛兰被套路 1 美元卖车',
        camera: { scale: 1.12, x: 48, y: 54, drift: 'in' },
        spotlight: { x: 48, y: 54, rx: 32, ry: 26 },
        callouts: [
          { x: 36, y: 54, labelX: 38, labelY: 16, label: '网友套话诱导 1 美元买豪车', tone: 'amber' },
        ],
      },
      {
        badge: '入口护栏与后端锁死成交',
        camera: { scale: 1.2, x: 66, y: 64, drift: 'right' },
        spotlight: { x: 68, y: 64, rx: 28, ry: 30 },
        focusBox: { x: 72, y: 82, w: 36, h: 22, tone: 'blue', label: '后端硬锁交易审批' },
        arrow: { fromX: 38, fromY: 56, toX: 72, toY: 78, label: '报价审批权收归后端', tone: 'blue' },
        callouts: [
          { x: 62, y: 54, labelX: 56, labelY: 16, label: '入口护栏拦截越狱套话注入', tone: 'blue' },
          { x: 78, y: 74, labelX: 74, labelY: 88, label: '价目折扣上限全写死后端', tone: 'teal' },
        ],
      },
      {
        badge: '钱和交易只能靠代码守护',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 62, w: 46, h: 58, tone: 'green', label: '硬代码才守得住钱' },
        callouts: [
          { x: 62, y: 54, labelX: 50, labelY: 14, label: '钱和交易规则只能靠写死代码', tone: 'green' },
        ],
      },
    ],
  },
};
