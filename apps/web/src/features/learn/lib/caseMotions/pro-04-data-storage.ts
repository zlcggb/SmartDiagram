import type { NodeCaseMotionSpec } from './types.ts';

export const pro04DataStorageMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '假数组笔记跨端失败',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 25, y: 57, labelX: 26, labelY: 88, label: '5 个业务员想多端同步笔记', tone: 'amber' },
          { x: 74, y: 56, labelX: 74, labelY: 16, label: '原代码却只写在本地数组里', tone: 'red' },
        ],
      },
      {
        badge: 'F5 刷新重开全打回原形',
        camera: { scale: 1.24, x: 64, y: 46, drift: 'right' },
        spotlight: { x: 66, y: 48, rx: 38, ry: 34 },
        focusBox: { x: 74, y: 51, w: 40, h: 72, tone: 'red', label: '刷新全恢复出厂假数据' },
        callouts: [
          { x: 25, y: 17, labelX: 30, labelY: 36, label: '一按 F5 刷新新记录全蒸发', tone: 'red' },
          { x: 67, y: 34, labelX: 72, labelY: 82, label: '换手机只剩默认那几条假卡', tone: 'amber' },
        ],
      },
      {
        badge: '切换 Supabase 真表加锁',
        camera: { scale: 1.22, x: 50, y: 30, drift: 'in' },
        spotlight: { x: 50, y: 28, rx: 38, ry: 24 },
        arrow: { fromX: 30, fromY: 46, toX: 50, toY: 28, label: '换入云端真表', tone: 'blue' },
        callouts: [
          { x: 38, y: 22, labelX: 28, labelY: 50, label: '建好业务表并开 RLS 安全锁', tone: 'blue' },
          { x: 66, y: 34, labelX: 74, labelY: 50, label: '让 AI 替换假数组读写接口', tone: 'teal' },
        ],
      },
      {
        badge: '登录即用且跨端实时同步',
        camera: { scale: 1.04, x: 50, y: 54, drift: 'in' },
        focusBox: { x: 50, y: 77, w: 86, h: 36, tone: 'green', label: '多端实时同步互不串门' },
        callouts: [
          { x: 25, y: 77, labelX: 26, labelY: 54, label: '各用邮箱登录互不串门', tone: 'teal' },
          { x: 75, y: 77, labelX: 74, labelY: 54, label: '换手机电脑照样秒开同步', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '原图站爆红刷图破万',
        camera: { scale: 1.04, x: 50, y: 50, drift: 'in' },
        callouts: [
          { x: 22, y: 33, labelX: 24, labelY: 14, label: '原图站爆红被转发上万次', tone: 'amber' },
          { x: 49, y: 34, labelX: 54, labelY: 60, label: '高清大图被连续疯狂刷看', tone: 'red' },
        ],
      },
      {
        badge: '高额出库费引爆天价账单',
        camera: { scale: 1.24, x: 72, y: 52, drift: 'right' },
        spotlight: { x: 76, y: 52, rx: 32, ry: 40 },
        focusBox: { x: 79, y: 50, w: 34, h: 76, tone: 'red', label: '出库流量账单爆表' },
        callouts: [
          { x: 75, y: 38, labelX: 66, labelY: 16, label: '传统存储每 GB 收高出库费', tone: 'amber' },
          { x: 79, y: 66, labelX: 74, labelY: 88, label: '爆红刷图引来百美元账单', tone: 'red' },
        ],
      },
      {
        badge: '限时通行证直传进 R2',
        camera: { scale: 1.2, x: 52, y: 32, drift: 'in' },
        spotlight: { x: 52, y: 30, rx: 44, ry: 24 },
        arrow: { fromX: 20, fromY: 29, toX: 52, toY: 29, label: '60s 限时直传 R2', tone: 'blue' },
        callouts: [
          { x: 24, y: 20, labelX: 26, labelY: 54, label: '后端签 60 秒通行证护私钥', tone: 'blue' },
          { x: 52, y: 29, labelX: 68, labelY: 54, label: '大图全进 R2 库只留 URL', tone: 'teal' },
        ],
      },
      {
        badge: '百 G 流量账单依然接近 0',
        camera: { scale: 1.04, x: 52, y: 54, drift: 'in' },
        focusBox: { x: 76, y: 76, w: 38, h: 32, tone: 'green', label: '零出库费账单接近 0' },
        callouts: [
          { x: 83, y: 29, labelX: 76, labelY: 54, label: '走 CDN 边缘加载百 G 丝滑', tone: 'teal' },
          { x: 76, y: 76, labelX: 54, labelY: 90, label: 'R2 免出库费月账单接近零', tone: 'green' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：关锁且前端放密钥',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: '关锁+前端泄密' },
        callouts: [
          { x: 25, y: 35, labelX: 25, labelY: 14, label: '关掉 RLS 或前端放超级密钥', tone: 'red' },
          { x: 25, y: 73, labelX: 25, labelY: 90, label: '访客按 F12 即可拖光全库', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：RLS 硬隔离加锁',
        camera: { scale: 1.24, x: 76, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 76, y: 50, w: 42, h: 68, tone: 'green', label: 'RLS 死锁本人行' },
        callouts: [
          { x: 76, y: 35, labelX: 75, labelY: 14, label: '每张表必开 RLS 锁死权限', tone: 'blue' },
          { x: 76, y: 73, labelX: 75, labelY: 90, label: '超级密钥留后端越权秒拦截', tone: 'green' },
        ],
      },
      {
        badge: '数据库底层验权防抓包',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 35, fromY: 50, toX: 65, toY: 50, label: '底层上锁防抓包', tone: 'teal' },
        callouts: [
          { x: 25, y: 45, labelX: 25, labelY: 14, label: '前端隐藏防不住 F12 抓包', tone: 'red' },
          { x: 76, y: 45, labelX: 75, labelY: 14, label: '数据库底层验权才算真上锁', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：大图硬塞表里堵死',
        camera: { scale: 1.24, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 25, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 25, y: 50, w: 42, h: 68, tone: 'red', label: 'Base64 塞爆库' },
        callouts: [
          { x: 25, y: 34, labelX: 25, labelY: 14, label: '几兆原图转字符硬塞进表', tone: 'red' },
          { x: 25, y: 73, labelX: 25, labelY: 90, label: '查询慢如蜗牛且瞬间撑爆库', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：文件进 R2 表存链接',
        camera: { scale: 1.24, x: 76, y: 50, drift: 'right' },
        spotlight: { x: 76, y: 50, rx: 24, ry: 36 },
        focusBox: { x: 76, y: 50, w: 42, h: 68, tone: 'green', label: '分家存储极快省钱' },
        callouts: [
          { x: 76, y: 24, labelX: 75, labelY: 12, label: '图片音视频全存进 R2 仓库', tone: 'blue' },
          { x: 76, y: 60, labelX: 75, labelY: 90, label: '库表只存短 URL 丝滑秒开', tone: 'green' },
        ],
      },
      {
        badge: '分家存储才是全栈标配',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 35, fromY: 50, toX: 65, toY: 50, label: '分家存储 > 混塞', tone: 'teal' },
        callouts: [
          { x: 25, y: 45, labelX: 25, labelY: 14, label: '大文件塞表拖垮全库接口', tone: 'red' },
          { x: 76, y: 45, labelX: 75, labelY: 14, label: '分家存放既秒开又极省配额', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '手搓后端底座耗费两周',
        camera: { scale: 1.16, x: 50, y: 74, drift: 'in' },
        spotlight: { x: 50, y: 78, rx: 42, ry: 20 },
        callouts: [
          { x: 50, y: 78, labelX: 50, labelY: 54, label: '从零手搓库和登录耗两周', tone: 'amber' },
        ],
      },
      {
        badge: 'Supabase 开箱全配齐',
        camera: { scale: 1.2, x: 50, y: 34, drift: 'in' },
        spotlight: { x: 50, y: 32, rx: 44, ry: 26 },
        focusBox: { x: 50, y: 32, w: 86, h: 48, tone: 'blue', label: '全栈底座开箱即用' },
        arrow: { fromX: 26, fromY: 34, toX: 76, toY: 34, label: '建表即吐 API', tone: 'blue' },
        callouts: [
          { x: 23, y: 34, labelX: 26, labelY: 58, label: 'DB 与登录鉴权一站打包', tone: 'blue' },
          { x: 77, y: 34, labelX: 74, labelY: 58, label: '建表自动生成前端可调接口', tone: 'teal' },
        ],
      },
      {
        badge: '九成精力留给核心产品',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 50, y: 32, w: 86, h: 48, tone: 'green', label: '精力留给核心产品' },
        callouts: [
          { x: 50, y: 32, labelX: 50, labelY: 12, label: '交出重复造轮子的底座工程', tone: 'green' },
          { x: 50, y: 78, labelX: 50, labelY: 92, label: '九成精力聚焦打磨用户价值', tone: 'teal' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '警惕高额下行出库账单',
        camera: { scale: 1.16, x: 34, y: 74, drift: 'in' },
        spotlight: { x: 27, y: 78, rx: 24, ry: 20 },
        callouts: [
          { x: 27, y: 78, labelX: 46, labelY: 54, label: '作品火了下行流量费惊人', tone: 'red' },
        ],
      },
      {
        badge: 'R2 零出库配边缘 CDN',
        camera: { scale: 1.2, x: 50, y: 34, drift: 'in' },
        spotlight: { x: 50, y: 32, rx: 44, ry: 26 },
        focusBox: { x: 50, y: 32, w: 86, h: 48, tone: 'blue', label: 'R2 零出库+全球加速' },
        arrow: { fromX: 28, fromY: 34, toX: 70, toY: 34, label: '零出库费高速分发', tone: 'blue' },
        callouts: [
          { x: 26, y: 34, labelX: 26, labelY: 58, label: '兼容 S3 且彻底免除出库费', tone: 'blue' },
          { x: 71, y: 34, labelX: 74, labelY: 58, label: '边缘 CDN 极速分发大图视频', tone: 'teal' },
        ],
      },
      {
        badge: '全栈公认的高性价比搭档',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 72, y: 78, w: 42, h: 32, tone: 'green', label: '全栈公认黄金搭档' },
        callouts: [
          { x: 50, y: 32, labelX: 50, labelY: 12, label: '爆红刷大流量也不怕天价账单', tone: 'green' },
          { x: 72, y: 78, labelX: 60, labelY: 92, label: 'R2 存大文件加库表是标配', tone: 'teal' },
        ],
      },
    ],
  },
};
