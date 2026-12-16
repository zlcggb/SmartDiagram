import type { NodeCaseMotionSpec } from './types.ts';

export const pro06DeployAliyunMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '长音频后台轻函数超时卡壳',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 20, y: 26, labelX: 24, labelY: 14, label: '三分钟音频任务轻量函数超时', tone: 'amber' },
          { x: 66, y: 50, labelX: 72, labelY: 14, label: '买下阿里云想搬上独立主机', tone: 'blue' },
        ],
      },
      {
        badge: '裸机手工装环境版本冲突',
        camera: { scale: 1.24, x: 64, y: 52, drift: 'right' },
        spotlight: { x: 64, y: 52, rx: 32, ry: 38 },
        focusBox: { x: 66, y: 52, w: 50, h: 66, tone: 'red', label: '依赖打架冒黑烟' },
        callouts: [
          { x: 62, y: 46, labelX: 60, labelY: 18, label: '系统老版本与新代码零件冲突', tone: 'red' },
          { x: 66, y: 72, labelX: 66, labelY: 84, label: '折腾半天还弄坏原装脚本', tone: 'amber' },
        ],
      },
      {
        badge: 'Docker 封箱配合 Caddy 反代',
        camera: { scale: 1.2, x: 42, y: 52, drift: 'in' },
        spotlight: { x: 42, y: 52, rx: 36, ry: 36 },
        arrow: { fromX: 24, fromY: 46, toX: 58, toY: 48, label: '整箱吊装上云', tone: 'blue' },
        callouts: [
          { x: 24, y: 46, labelX: 24, labelY: 18, label: '把 FastAPI 和切片封进容器', tone: 'blue' },
          { x: 58, y: 50, labelX: 58, labelY: 82, label: '安全组放 443 用 Caddy 挂绿锁', tone: 'teal' },
        ],
      },
      {
        badge: '国内秒连长任务稳如磐石',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'right' },
        focusBox: { x: 84, y: 46, w: 24, h: 56, tone: 'green', label: '三分钟稳跑完' },
        callouts: [
          { x: 84, y: 46, labelX: 74, labelY: 16, label: '国内直连秒开长任务不超时', tone: 'green' },
          { x: 24, y: 81, labelX: 30, labelY: 86, label: '换机器一条命令三分钟重装完', tone: 'teal' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '8000 端口差点直接对外裸奔',
        camera: { scale: 1.03, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 44, y: 48, labelX: 44, labelY: 16, label: '本地惯开 8000 差点全放开', tone: 'amber' },
          { x: 14, y: 46, labelX: 20, labelY: 82, label: '公网扫描爬虫正四处撞门', tone: 'red' },
        ],
      },
      {
        badge: '全网扫描打穿接口致宕机',
        camera: { scale: 1.24, x: 58, y: 52, drift: 'right' },
        spotlight: { x: 58, y: 52, rx: 36, ry: 36 },
        focusBox: { x: 44, y: 50, w: 28, h: 68, tone: 'red', label: '8000 端口敞开' },
        callouts: [
          { x: 44, y: 48, labelX: 42, labelY: 18, label: '公网直摸 8000 随时刷爆账单', tone: 'red' },
          { x: 78, y: 52, labelX: 74, labelY: 84, label: '没守护进程一崩溃就彻底停服', tone: 'amber' },
        ],
      },
      {
        badge: '安全组锁门 + 内网反代转发',
        camera: { scale: 1.2, x: 48, y: 46, drift: 'in' },
        spotlight: { x: 48, y: 46, rx: 36, ry: 36 },
        arrow: { fromX: 38, fromY: 24, toX: 74, toY: 26, label: '仅走 443 内网转', tone: 'blue' },
        callouts: [
          { x: 38, y: 66, labelX: 36, labelY: 84, label: '安全组关死 8000 只留 80/443', tone: 'blue' },
          { x: 74, y: 30, labelX: 74, labelY: 16, label: '反代走内部网络悄悄转给 8000', tone: 'teal' },
        ],
      },
      {
        badge: '心跳探活异常秒自愈好眠',
        camera: { scale: 1.04, x: 54, y: 52, drift: 'right' },
        focusBox: { x: 74, y: 72, w: 42, h: 38, tone: 'green', label: '心电图守护自愈' },
        callouts: [
          { x: 38, y: 66, labelX: 30, labelY: 84, label: '外网扫描全撞墙摸不到内网', tone: 'teal' },
          { x: 74, y: 72, labelX: 74, labelY: 20, label: '配好心跳探活异常秒重启自愈', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：门全开且密钥进镜像',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '端口和密钥双泄' },
        callouts: [
          { x: 25, y: 28, labelX: 25, labelY: 16, label: '全端口放行等于把外墙拆光', tone: 'red' },
          { x: 25, y: 64, labelX: 25, labelY: 82, label: '密钥打进镜像层级谁都能扒', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：最小端口 + 宿主机挂载',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 75, y: 50, w: 42, h: 68, tone: 'green', label: '门禁和密钥双锁' },
        callouts: [
          { x: 75, y: 28, labelX: 75, labelY: 16, label: '安全组最小只开 80/443 入口', tone: 'green' },
          { x: 75, y: 68, labelX: 75, labelY: 82, label: '真密码放宿主机启动才挂载', tone: 'blue' },
        ],
      },
      {
        badge: '端口收敛加密钥分离才稳',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '入口密钥双隔离', tone: 'teal' },
        callouts: [
          { x: 25, y: 48, labelX: 25, labelY: 16, label: '镜像历史和裸端口极易挨打', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '最小门禁配动态挂载才安全', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：关掉 SSH 进程秒死',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '终端一关就断线' },
        callouts: [
          { x: 25, y: 27, labelX: 25, labelY: 16, label: '终端前台裸跑全靠窗口吊着', tone: 'amber' },
          { x: 25, y: 65, labelX: 25, labelY: 82, label: '一关电脑或机器重启立刻挂', tone: 'red' },
        ],
      },
      {
        badge: '稳妥：Compose 守护 7×24',
        camera: { scale: 1.24, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 23, ry: 38 },
        focusBox: { x: 75, y: 52, w: 42, h: 68, tone: 'green', label: '全天候自动拉起' },
        callouts: [
          { x: 75, y: 26, labelX: 75, labelY: 16, label: '断开管理窗口服务照常奔跑', tone: 'blue' },
          { x: 75, y: 64, labelX: 75, labelY: 82, label: '自重启加 /health 探活守夜', tone: 'green' },
        ],
      },
      {
        badge: '容器编排才能无人值守上线',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 64, toY: 50, label: '容器守护保可用', tone: 'teal' },
        callouts: [
          { x: 25, y: 48, labelX: 25, labelY: 16, label: '临时命令窗口一断就全停服', tone: 'red' },
          { x: 75, y: 50, labelX: 75, labelY: 16, label: '容器编排才能实现全天高可用', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '本地能跑上服务器玄学报错',
        camera: { scale: 1.12, x: 50, y: 74, drift: 'in' },
        spotlight: { x: 50, y: 78, rx: 40, ry: 18 },
        callouts: [
          { x: 50, y: 78, labelX: 50, labelY: 26, label: '手工配机器环境版本常打架', tone: 'amber' },
        ],
      },
      {
        badge: '一份 YAML 编排整套容器',
        camera: { scale: 1.18, x: 50, y: 36, drift: 'in' },
        spotlight: { x: 50, y: 36, rx: 42, ry: 28 },
        focusBox: { x: 50, y: 36, w: 82, h: 46, tone: 'blue', label: '本地线上 100% 一致' },
        arrow: { fromX: 36, fromY: 36, toX: 66, toY: 36, label: '一模一样搬上云', tone: 'blue' },
        callouts: [
          { x: 25, y: 37, labelX: 28, labelY: 14, label: 'Docker 锁死系统依赖版本', tone: 'blue' },
          { x: 77, y: 37, labelX: 74, labelY: 64, label: '一行编排拉起前后端与自愈', tone: 'teal' },
        ],
      },
      {
        badge: '版本化容器是工程化底气',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 36, w: 84, h: 50, tone: 'green', label: '可复制的部署配置' },
        callouts: [
          { x: 50, y: 14, labelX: 50, labelY: 12, label: '拒绝在服务器徒手装全局软件', tone: 'green' },
          { x: 50, y: 78, labelX: 50, labelY: 88, label: '部署全收进配置迁移毫不慌', tone: 'teal' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '带 :8000 无绿锁还招扫描',
        camera: { scale: 1.12, x: 50, y: 74, drift: 'in' },
        spotlight: { x: 50, y: 78, rx: 40, ry: 18 },
        callouts: [
          { x: 50, y: 78, labelX: 50, labelY: 26, label: '裸露 :8000 无证书极易挨扫', tone: 'red' },
        ],
      },
      {
        badge: '只开 443 正门配反代转发',
        camera: { scale: 1.18, x: 52, y: 36, drift: 'in' },
        spotlight: { x: 52, y: 36, rx: 42, ry: 28 },
        focusBox: { x: 56, y: 36, w: 72, h: 48, tone: 'blue', label: '加密正门加内网分流' },
        arrow: { fromX: 38, fromY: 33, toX: 80, toY: 33, label: '443 加密内网转发', tone: 'blue' },
        callouts: [
          { x: 41, y: 33, labelX: 34, labelY: 14, label: '安全组只留 80 与 443 入口', tone: 'green' },
          { x: 61, y: 32, labelX: 66, labelY: 64, label: '反代自动续证书并内网转发', tone: 'teal' },
        ],
      },
      {
        badge: '一扇加密正门挡九成攻击',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 52, y: 36, w: 84, h: 50, tone: 'green', label: '正门加密内网隔离' },
        callouts: [
          { x: 30, y: 32, labelX: 34, labelY: 12, label: '门口只露 443 绿锁更体面', tone: 'green' },
          { x: 84, y: 36, labelX: 70, labelY: 86, label: '内部服务藏进内网挡掉九成攻击', tone: 'teal' },
        ],
      },
    ],
  },
};
