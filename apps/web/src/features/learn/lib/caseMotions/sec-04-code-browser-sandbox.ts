import type { NodeCaseMotionSpec } from './types.ts';

export const sec04CodeBrowserSandboxMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '服务端本地 subprocess 跑代码',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 28, y: 54, labelX: 26, labelY: 20, label: '数据分析助手收到画图脚本', tone: 'amber' },
          { x: 74, y: 52, labelX: 72, labelY: 78, label: '服务端直接拉起本地子进程', tone: 'red' },
        ],
      },
      {
        badge: '探测端口暴露内网 Redis',
        camera: { scale: 1.22, x: 66, y: 50, drift: 'right' },
        spotlight: { x: 70, y: 50, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 50, w: 38, h: 56, tone: 'red', label: '同机运行套出内网配置' },
        callouts: [
          { x: 64, y: 38, labelX: 56, labelY: 22, label: '恶意脚本探测同网段内网口', tone: 'red' },
          { x: 76, y: 64, labelX: 72, labelY: 78, label: '主服务密钥与数据库串全泄', tone: 'red' },
        ],
      },
      {
        badge: '迁移 E2B MicroVM 一次即焚',
        camera: { scale: 1.16, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 32, fromY: 52, toX: 72, toY: 48, label: '独立微虚机隔断内网', tone: 'blue' },
        callouts: [
          { x: 32, y: 52, labelX: 30, labelY: 24, label: '代码改入独立微虚拟机运行', tone: 'blue' },
          { x: 72, y: 48, labelX: 72, labelY: 76, label: '关断内网出口限定二十秒焚', tone: 'teal' },
        ],
      },
      {
        badge: '物理分隔通过渗透测试复测',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 42, h: 62, tone: 'green', label: '主业务与代码物理隔离' },
        callouts: [
          { x: 46, y: 44, labelX: 34, labelY: 20, label: '执行平面与主机房物理分隔', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '顺利通过第三方渗透测试', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '入口仅做简单 URL 字符校验',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 30, y: 52, labelX: 28, labelY: 20, label: '网页插件放行外网短链请求', tone: 'amber' },
          { x: 74, y: 54, labelX: 72, labelY: 78, label: '入口只做简单内网字符过滤', tone: 'red' },
        ],
      },
      {
        badge: '302 重定向抓走云元数据',
        camera: { scale: 1.24, x: 67, y: 52, drift: 'right' },
        spotlight: { x: 70, y: 52, rx: 28, ry: 34 },
        focusBox: { x: 72, y: 52, w: 40, h: 58, tone: 'red', label: '跳转偷走云主密钥' },
        callouts: [
          { x: 64, y: 40, labelX: 56, labelY: 22, label: '恶意链接跳往云元数据地址', tone: 'red' },
          { x: 76, y: 66, labelX: 72, labelY: 78, label: '临时安全凭证被当网页抓回', tone: 'red' },
        ],
      },
      {
        badge: 'Egress 出口解析后每跳核查',
        camera: { scale: 1.18, x: 52, y: 50, drift: 'right' },
        spotlight: { x: 54, y: 50, rx: 34, ry: 34 },
        arrow: { fromX: 30, fromY: 50, toX: 74, toY: 50, label: '每跳解析验真实地址', tone: 'teal' },
        callouts: [
          { x: 30, y: 50, labelX: 30, labelY: 24, label: '出口强制经由统一安全代理', tone: 'blue' },
          { x: 74, y: 50, labelX: 72, labelY: 76, label: '每跳解析真实地址拦死内网', tone: 'teal' },
        ],
      },
      {
        badge: '建连前全部一刀拦截 SSRF',
        camera: { scale: 1.04, x: 52, y: 50, drift: 'in' },
        focusBox: { x: 68, y: 50, w: 44, h: 62, tone: 'green', label: '内网元数据滴水不漏' },
        callouts: [
          { x: 46, y: 46, labelX: 34, labelY: 20, label: '多跳与重绑定在建连前拦死', tone: 'teal' },
          { x: 72, y: 60, labelX: 72, labelY: 80, label: '公网正常文章照常稳定抓取', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：正则黑名单后直接 exec',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '关键字黑名单形同虚设' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '靠正则拦几个关键字就执行', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '反射或十六进制编码轻松绕', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：独立 MicroVM 零凭据',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '独立内核且用完即焚' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '动态脚本全送进独立微虚机', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '清空宿主环境变量限资源死', tone: 'green' },
        ],
      },
      {
        badge: '软件层黑名单敌不过真隔离',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '文字黑名单改硬件沙箱', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '字符串黑名单挡不住语言变形', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '独立核与零凭据才是真防线', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：入口只查网址字符串',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 52, w: 42, h: 62, tone: 'red', label: '静态字符串易被绕过' },
        callouts: [
          { x: 22, y: 36, labelX: 25, labelY: 20, label: '只在入口看网址不含本地地址', tone: 'red' },
          { x: 24, y: 66, labelX: 25, labelY: 78, label: '遇到三零二跳转立刻失效', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：出口代理逐跳验真实 IP',
        camera: { scale: 1.22, x: 75, y: 52, drift: 'right' },
        spotlight: { x: 75, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 75, y: 52, w: 42, h: 62, tone: 'green', label: '解析后阻断私有网段' },
        callouts: [
          { x: 74, y: 36, labelX: 74, labelY: 20, label: '所有出网强制走出口代理', tone: 'blue' },
          { x: 76, y: 66, labelX: 74, labelY: 78, label: '每跳解析后拦死私有和内网', tone: 'green' },
        ],
      },
      {
        badge: '解析后验真实地址才防重绑定',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 52, toX: 66, toY: 52, label: '入口查字面改解析验真', tone: 'teal' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '变形与重绑定轻松骗过字面', tone: 'red' },
          { x: 75, y: 46, labelX: 75, labelY: 18, label: '解析后验真地址稳拦内网探测', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '共享宿主内核容器有逃逸风险',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '传统容器共享内核有逃逸隐患', tone: 'amber' },
        ],
      },
      {
        badge: 'E2B 百毫秒拉起独立核沙箱',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'blue', label: 'E2B 微虚拟机孤岛' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '用完即焚不留污染', tone: 'blue' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '百毫秒按需拉起独立核沙箱', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '内置安全传文件与进程限额', tone: 'teal' },
        ],
      },
      {
        badge: '强隔离用完即焚是安全底线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '百毫秒起焚安全底线' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '跑未知脚本首选按需即焚沙箱', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '重虚机起太慢普通容器太弱',
        camera: { scale: 1.12, x: 44, y: 52, drift: 'in' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 34 },
        callouts: [
          { x: 34, y: 52, labelX: 36, labelY: 22, label: '重虚机起太慢普通容器不够硬', tone: 'amber' },
        ],
      },
      {
        badge: 'Firecracker 极简硬件隔离墙',
        camera: { scale: 1.2, x: 64, y: 50, drift: 'right' },
        spotlight: { x: 68, y: 50, rx: 28, ry: 36 },
        focusBox: { x: 70, y: 50, w: 44, h: 62, tone: 'teal', label: 'Firecracker 硬件围栏' },
        arrow: { fromX: 38, fromY: 50, toX: 66, toY: 48, label: '砍冗余外设获硬件隔离', tone: 'teal' },
        callouts: [
          { x: 66, y: 36, labelX: 62, labelY: 20, label: '裁剪冗余外设实现百毫秒启动', tone: 'blue' },
          { x: 74, y: 64, labelX: 72, labelY: 80, label: '多租户间立起硬件虚拟化墙', tone: 'teal' },
        ],
      },
      {
        badge: '最坏代码也越不出硬件围栏',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 68, y: 50, w: 46, h: 64, tone: 'green', label: '硬边界兜住最坏破坏' },
        callouts: [
          { x: 68, y: 50, labelX: 52, labelY: 18, label: '让最坏代码也困死硬件围栏内', tone: 'green' },
        ],
      },
    ],
  },
};
