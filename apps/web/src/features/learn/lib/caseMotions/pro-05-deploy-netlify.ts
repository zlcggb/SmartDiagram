import type { NodeCaseMotionSpec } from './types.ts';

export const pro05DeployNetlifyMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '旧法手动上线现场',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 21, y: 36, labelX: 24, labelY: 16, label: '本地刚改完一行按钮文案', tone: 'amber' },
          { x: 80, y: 48, labelX: 74, labelY: 16, label: '旧式覆盖最怕线上断服', tone: 'red' },
        ],
      },
      {
        badge: '打包 FTP 传漏挂掉十分钟',
        camera: { scale: 1.24, x: 58, y: 52, drift: 'right' },
        spotlight: { x: 58, y: 52, rx: 36, ry: 34 },
        focusBox: { x: 50, y: 53, w: 30, h: 42, tone: 'red', label: 'FTP 手传漏包' },
        callouts: [
          { x: 50, y: 48, labelX: 46, labelY: 20, label: '手打 zip 传 FTP 极易覆盖错', tone: 'amber' },
          { x: 80, y: 52, labelX: 76, labelY: 84, label: '传错文件线上挂掉十分钟', tone: 'red' },
        ],
      },
      {
        badge: '改完即推自动云端打包',
        camera: { scale: 1.2, x: 46, y: 50, drift: 'right' },
        spotlight: { x: 46, y: 50, rx: 36, ry: 34 },
        arrow: { fromX: 24, fromY: 44, toX: 58, toY: 44, label: 'Push 自动构建', tone: 'blue' },
        callouts: [
          { x: 19, y: 42, labelX: 24, labelY: 18, label: '改完字本地跑通推 GitHub', tone: 'blue' },
          { x: 58, y: 48, labelX: 58, labelY: 82, label: 'Netlify 自动构建亮出绿勾', tone: 'teal' },
        ],
      },
      {
        badge: '喝口水 3 分钟全网生效',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'in' },
        focusBox: { x: 83, y: 46, w: 26, h: 64, tone: 'green', label: '全网秒同步' },
        callouts: [
          { x: 83, y: 46, labelX: 76, labelY: 16, label: '喝口水功夫手机点开已更新', tone: 'green' },
          { x: 58, y: 72, labelX: 52, labelY: 86, label: '顺手留好历史版本一键回滚', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '主页正常，深链刷新爆红',
        camera: { scale: 1.03, x: 50, y: 52, drift: 'in' },
        callouts: [
          { x: 22, y: 24, labelX: 24, labelY: 14, label: '首页正常打开看着美极了', tone: 'green' },
          { x: 78, y: 56, labelX: 74, labelY: 18, label: '直点详情页竟弹 404 报错', tone: 'red' },
        ],
      },
      {
        badge: '找不到物理子文件直接撞墙',
        camera: { scale: 1.24, x: 62, y: 62, drift: 'right' },
        spotlight: { x: 64, y: 60, rx: 32, ry: 32 },
        focusBox: { x: 78, y: 58, w: 32, h: 52, tone: 'red', label: '404 断轨撞墙' },
        callouts: [
          { x: 36, y: 62, labelX: 36, labelY: 84, label: '服务器没有子路径实体文件', tone: 'amber' },
          { x: 78, y: 52, labelX: 74, labelY: 22, label: '缺兜底规则直接摔出 404', tone: 'red' },
        ],
      },
      {
        badge: '1 行 _redirects 轨道扳道',
        camera: { scale: 1.22, x: 50, y: 54, drift: 'in' },
        spotlight: { x: 50, y: 54, rx: 30, ry: 32 },
        arrow: { fromX: 22, fromY: 62, toX: 50, toY: 50, label: '重写回 index.html', tone: 'blue' },
        callouts: [
          { x: 50, y: 50, labelX: 48, labelY: 22, label: '加 1 行重定向兜底规则', tone: 'blue' },
          { x: 60, y: 80, labelX: 60, labelY: 86, label: '所有子路径一律 200 转主入口', tone: 'teal' },
        ],
      },
      {
        badge: '狂按刷新 100% 丝滑秒开',
        camera: { scale: 1.04, x: 54, y: 48, drift: 'right' },
        focusBox: { x: 81, y: 39, w: 30, h: 52, tone: 'green', label: '深链零 404' },
        callouts: [
          { x: 81, y: 39, labelX: 76, labelY: 16, label: '微信点深链一秒正常渲染', tone: 'green' },
          { x: 50, y: 50, labelX: 46, labelY: 82, label: '前端路由接管再没报 404', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：把 .env 硬推上库',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 25, y: 52, w: 42, h: 68, tone: 'red', label: '密钥暴露遭盗刷' },
        callouts: [
          { x: 25, y: 64, labelX: 25, labelY: 82, label: '关掉忽略把密钥推进仓库', tone: 'red' },
          { x: 25, y: 28, labelX: 25, labelY: 16, label: '爬虫几分钟扫走直接盗刷', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：Netlify 后台填密钥',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 75, y: 52, w: 42, h: 68, tone: 'green', label: '云端保险箱注入' },
        callouts: [
          { x: 76, y: 31, labelX: 75, labelY: 16, label: '仓库干净只留读取变量语句', tone: 'blue' },
          { x: 76, y: 65, labelX: 75, labelY: 82, label: '去后台面板填入真环境变量', tone: 'green' },
        ],
      },
      {
        badge: '源码隔离真密钥才安全',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '密钥隔离出仓库', tone: 'teal' },
        callouts: [
          { x: 25, y: 50, labelX: 25, labelY: 16, label: '进过 Git 就有泄露风险', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '后台按环境分别安全注入', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：不试构建直接盲推',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '云端排队白报错' },
        callouts: [
          { x: 25, y: 70, labelX: 25, labelY: 82, label: '不先打包验证直接盲推代码', tone: 'amber' },
          { x: 25, y: 32, labelX: 25, labelY: 16, label: '云端排队半天炸出一堆错', tone: 'red' },
        ],
      },
      {
        badge: '稳妥：本地构建全绿再推',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 75, y: 52, w: 42, h: 68, tone: 'green', label: '5 秒排雷一次过' },
        callouts: [
          { x: 76, y: 66, labelX: 75, labelY: 82, label: '推前先跑本地打包排错', tone: 'blue' },
          { x: 76, y: 31, labelX: 75, labelY: 16, label: '备好兜底路由一次全绿上线', tone: 'green' },
        ],
      },
      {
        badge: '本地排雷比云端快五倍',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '本地排错快五倍', tone: 'teal' },
        callouts: [
          { x: 25, y: 48, labelX: 25, labelY: 16, label: '等云端失败翻日志耗时太久', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '本地五秒露馅立刻就能修好', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '传统手配主机耗光周末',
        camera: { scale: 1.12, x: 50, y: 74, drift: 'in' },
        spotlight: { x: 50, y: 78, rx: 40, ry: 18 },
        callouts: [
          { x: 50, y: 78, labelX: 50, labelY: 26, label: '配机器续证书耗光宝贵周末', tone: 'amber' },
        ],
      },
      {
        badge: '推代码上线 + PR 独立预览',
        camera: { scale: 1.18, x: 50, y: 38, drift: 'in' },
        spotlight: { x: 50, y: 38, rx: 42, ry: 28 },
        focusBox: { x: 52, y: 36, w: 82, h: 46, tone: 'blue', label: 'Git 驱动自动交付' },
        arrow: { fromX: 20, fromY: 32, toX: 74, toY: 24, label: '推送即自动上线', tone: 'blue' },
        callouts: [
          { x: 77, y: 24, labelX: 70, labelY: 14, label: '主干推送自动配绿锁发版', tone: 'green' },
          { x: 60, y: 46, labelX: 54, labelY: 66, label: '分支自动生成独立试衣预览', tone: 'teal' },
        ],
      },
      {
        badge: '把上线简化成一键动作',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 36, w: 84, h: 50, tone: 'green', label: '抹平公网发布门槛' },
        callouts: [
          { x: 50, y: 26, labelX: 50, labelY: 12, label: '数据归后端，发布靠 Netlify', tone: 'teal' },
          { x: 50, y: 78, labelX: 50, labelY: 88, label: '上线从此像发朋友圈般轻松', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '手传文件一半失败网站半残',
        camera: { scale: 1.12, x: 50, y: 74, drift: 'in' },
        spotlight: { x: 50, y: 78, rx: 40, ry: 18 },
        callouts: [
          { x: 50, y: 78, labelX: 50, labelY: 26, label: '覆盖文件传到一半网站半残废', tone: 'red' },
        ],
      },
      {
        badge: '不可变快照支撑一秒回滚',
        camera: { scale: 1.18, x: 50, y: 36, drift: 'in' },
        spotlight: { x: 50, y: 36, rx: 42, ry: 28 },
        focusBox: { x: 50, y: 38, w: 82, h: 46, tone: 'blue', label: '原子快照无感切换' },
        arrow: { fromX: 76, fromY: 16, toX: 50, toY: 16, label: '1 秒切回 V2', tone: 'blue' },
        callouts: [
          { x: 77, y: 38, labelX: 74, labelY: 64, label: '新包没编好绝不切换线上流量', tone: 'amber' },
          { x: 50, y: 38, labelX: 34, labelY: 64, label: '上线踩 Bug 点旧快照一秒回滚', tone: 'blue' },
        ],
      },
      {
        badge: '零停机护体告别凌晨发版',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 36, w: 84, h: 50, tone: 'green', label: '先回滚止损再排查' },
        callouts: [
          { x: 50, y: 20, labelX: 50, labelY: 12, label: '先 1 秒回切保住线上可用', tone: 'green' },
          { x: 50, y: 78, labelX: 50, labelY: 88, label: '再也不必提心吊胆选凌晨发版', tone: 'teal' },
        ],
      },
    ],
  },
};
