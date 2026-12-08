import type { NodeCaseMotionSpec } from './types.ts';

export const be03StructuredOutputMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '裸靠提示词求只吐 JSON',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 30, y: 42, labelX: 30, labelY: 20, label: '全靠口头嘱咐只吐合法格式', tone: 'amber' },
          { x: 64, y: 74, labelX: 68, labelY: 82, label: '半夜遇长对话多回一句好的', tone: 'red' },
        ],
      },
      {
        badge: 'json.loads() 炸裂报 500',
        camera: { scale: 1.22, x: 68, y: 50, drift: 'right' },
        spotlight: { x: 72, y: 48, rx: 30, ry: 38 },
        focusBox: { x: 78, y: 44, w: 36, h: 64, tone: 'red', label: '半夜炸 500 报警' },
        callouts: [
          { x: 82, y: 30, labelX: 60, labelY: 24, label: '顺手包反引号导致解析炸裂', tone: 'red' },
          { x: 64, y: 72, labelX: 54, labelY: 76, label: '偶发加戏让后台接口全瘫痪', tone: 'amber' },
        ],
      },
      {
        badge: 'Instructor 绑定契约自纠',
        camera: { scale: 1.18, x: 64, y: 52, drift: 'right' },
        spotlight: { x: 64, y: 52, rx: 36, ry: 34 },
        arrow: { fromX: 50, fromY: 64, toX: 78, toY: 48, label: '报错自动打回重填', tone: 'blue' },
        callouts: [
          { x: 50, y: 66, labelX: 42, labelY: 26, label: '数据契约先把好字段格式关', tone: 'blue' },
          { x: 84, y: 42, labelX: 76, labelY: 24, label: '错填后自动喂回报错改对', tone: 'teal' },
        ],
      },
      {
        badge: '半年几十万条 0 次崩溃',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 82, y: 42, w: 32, h: 52, tone: 'green', label: '100% 合法对象' },
        callouts: [
          { x: 84, y: 44, labelX: 76, labelY: 16, label: '跑半年几十万工单零崩溃', tone: 'green' },
          { x: 48, y: 70, labelX: 46, labelY: 82, label: '稳定抽取强类型结构对象', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '没跑测试直接开严格模式',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 48, y: 62, labelX: 48, labelY: 20, label: '类里习惯随手写了空默认值', tone: 'amber' },
          { x: 82, y: 32, labelX: 78, labelY: 16, label: '一发版门禁亮红灯全线拒收', tone: 'red' },
        ],
      },
      {
        badge: 'strict 拒收 default 报 400',
        camera: { scale: 1.22, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 48, rx: 30, ry: 40 },
        focusBox: { x: 80, y: 44, w: 34, h: 72, tone: 'red', label: '400 全线拒收' },
        callouts: [
          { x: 82, y: 14, labelX: 62, labelY: 24, label: '全线报四百拒绝含默认字段', tone: 'red' },
          { x: 48, y: 64, labelX: 46, labelY: 76, label: '默认值与无限嵌套触发拒收', tone: 'amber' },
        ],
      },
      {
        badge: '删默认值与树结构拍平',
        camera: { scale: 1.18, x: 62, y: 52, drift: 'right' },
        spotlight: { x: 62, y: 52, rx: 36, ry: 36 },
        arrow: { fromX: 50, fromY: 60, toX: 76, toY: 46, label: '契约合规绿灯放行', tone: 'blue' },
        callouts: [
          { x: 48, y: 58, labelX: 42, labelY: 26, label: '删掉等于空只留可空类型', tone: 'blue' },
          { x: 82, y: 38, labelX: 74, labelY: 24, label: '递归目录树改平铺列表关联', tone: 'teal' },
        ],
      },
      {
        badge: '零 400 拒收且不漏字段',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 81, y: 44, w: 34, h: 74, tone: 'green', label: '严格模式全绿放行' },
        callouts: [
          { x: 82, y: 14, labelX: 64, labelY: 16, label: '上线再未报过一次四百拒收', tone: 'green' },
          { x: 48, y: 62, labelX: 48, labelY: 84, label: '彻底根治漏填可选字段毛病', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：末端写满感叹号恳求',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 24, y: 50, w: 42, h: 68, tone: 'red', label: '靠自觉输出必翻车' },
        callouts: [
          { x: 24, y: 32, labelX: 28, labelY: 24, label: '哀求别加代码块治不住加戏', tone: 'red' },
          { x: 24, y: 70, labelX: 28, labelY: 76, label: '多回一句开场白解析直接崩', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：用结构契约校验输出',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 76, y: 50, w: 42, h: 68, tone: 'green', label: '契约校验重填自纠' },
        callouts: [
          { x: 76, y: 36, labelX: 72, labelY: 26, label: '绑定数据类强制对齐每个格', tone: 'blue' },
          { x: 88, y: 74, labelX: 76, labelY: 76, label: '错则打回自纠最多重试三次', tone: 'green' },
        ],
      },
      {
        badge: '口头祈祷 vs 程序契约',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '用结构契约校验输出', tone: 'teal' },
        callouts: [
          { x: 24, y: 50, labelX: 24, labelY: 16, label: '发白纸凭自觉早晚会多加戏', tone: 'red' },
          { x: 76, y: 50, labelX: 76, labelY: 16, label: '校验打回重改稳住生产接口', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：strict 下写默认值或递归',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 24, y: 50, w: 42, h: 68, tone: 'red', label: '格式契约遭硬拒收' },
        callouts: [
          { x: 24, y: 46, labelX: 28, labelY: 24, label: '写等于空或无限套娃式嵌套', tone: 'red' },
          { x: 35, y: 74, labelX: 28, labelY: 76, label: '严格模式直接抛四百拒收错', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：检查严格模式的字段',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 75, y: 50, w: 42, h: 68, tone: 'green', label: '严格模式全绿兼容' },
        callouts: [
          { x: 74, y: 36, labelX: 72, labelY: 26, label: '可空字段绝不留等号默认值', tone: 'blue' },
          { x: 76, y: 62, labelX: 74, labelY: 76, label: '树结构拍平用父编号来关联', tone: 'green' },
        ],
      },
      {
        badge: '避开严格模式两大禁区',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 50, toX: 64, toY: 50, label: '检查严格模式的字段', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 16, label: '默认值与自引用触发硬拒收', tone: 'red' },
          { x: 76, y: 56, labelX: 76, labelY: 16, label: '合规契约上线零报错不漏项', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '手解析易缺项或乱编选项',
        camera: { scale: 1.1, x: 48, y: 50, drift: 'in' },
        spotlight: { x: 52, y: 48, rx: 32, ry: 34 },
        callouts: [
          { x: 56, y: 56, labelX: 52, labelY: 18, label: '手写解析总遇缺项或编选项', tone: 'amber' },
        ],
      },
      {
        badge: '报错自动回灌重填闭环',
        camera: { scale: 1.18, x: 56, y: 52, drift: 'right' },
        spotlight: { x: 58, y: 52, rx: 34, ry: 40 },
        focusBox: { x: 58, y: 50, w: 62, h: 78, tone: 'blue', label: '最多重试三次自纠环' },
        arrow: { fromX: 56, fromY: 20, toX: 84, toY: 50, label: '精确报错喂回模型', tone: 'blue' },
        callouts: [
          { x: 54, y: 18, labelX: 46, labelY: 24, label: '没过校验标红打回重填一轮', tone: 'red' },
          { x: 62, y: 84, labelX: 58, labelY: 74, label: '自纠修成绿色合规数据对象', tone: 'green' },
        ],
      },
      {
        badge: '用程序报错教模型改对',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 60, y: 50, w: 66, h: 80, tone: 'green', label: '报错即下一轮提示' },
        callouts: [
          { x: 24, y: 52, labelX: 28, labelY: 22, label: '程序校验报错比两千字管用', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '语法合法但业务可能填错',
        camera: { scale: 1.1, x: 52, y: 54, drift: 'in' },
        spotlight: { x: 58, y: 54, rx: 30, ry: 28 },
        callouts: [
          { x: 58, y: 54, labelX: 54, labelY: 20, label: '语法对了仍可能编出假工号', tone: 'amber' },
        ],
      },
      {
        badge: '业务校验器 + 打回重试',
        camera: { scale: 1.2, x: 58, y: 56, drift: 'right' },
        spotlight: { x: 60, y: 56, rx: 32, ry: 30 },
        focusBox: { x: 60, y: 54, w: 54, h: 48, tone: 'blue', label: '业务规则校验环' },
        arrow: { fromX: 38, fromY: 56, toX: 74, toY: 56, label: '发现矛盾打回重写', tone: 'blue' },
        callouts: [
          { x: 54, y: 52, labelX: 50, labelY: 24, label: '查真实业务规则校验先后项', tone: 'blue' },
          { x: 74, y: 84, labelX: 68, labelY: 78, label: '格式与业务同一闭环打回改', tone: 'teal' },
        ],
      },
      {
        badge: '格式与业务双收口闭环',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 60, y: 55, w: 56, h: 52, tone: 'green', label: '格式业务双保险' },
        callouts: [
          { x: 22, y: 52, labelX: 32, labelY: 20, label: '格式与业务合理性同闭环核', tone: 'green' },
        ],
      },
    ],
  },
};
