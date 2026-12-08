import type { NodeCaseMotionSpec } from './types.ts';

export const be01FastapiServiceMotions: NodeCaseMotionSpec = {
  cases: {
    'case-1': [
      {
        badge: '全组共享前台接口',
        camera: { scale: 1.03, x: 50, y: 48, drift: 'in' },
        callouts: [
          { x: 14, y: 74, labelX: 22, labelY: 36, label: '全组问答挤进同一排队槽', tone: 'amber' },
          { x: 58, y: 72, labelX: 74, labelY: 24, label: '一人发万字长文拖慢全队', tone: 'red' },
        ],
      },
      {
        badge: '同步代码冻死调度员',
        camera: { scale: 1.22, x: 54, y: 56, drift: 'left' },
        spotlight: { x: 56, y: 58, rx: 34, ry: 34 },
        focusBox: { x: 58, y: 72, w: 36, h: 36, tone: 'red', label: '同步阻塞主线程' },
        callouts: [
          { x: 60, y: 46, labelX: 70, labelY: 28, label: '异步路由里误写同步请求', tone: 'red' },
          { x: 18, y: 72, labelX: 24, labelY: 42, label: '阻塞廿五秒全员心跳假死', tone: 'amber' },
        ],
      },
      {
        badge: 'lifespan 托管连接池',
        camera: { scale: 1.15, x: 56, y: 52, drift: 'right' },
        spotlight: { x: 58, y: 54, rx: 38, ry: 34 },
        arrow: { fromX: 26, fromY: 48, toX: 78, toY: 54, label: '等回信时让出前台', tone: 'blue' },
        callouts: [
          { x: 24, y: 46, labelX: 26, labelY: 24, label: '等模型回信让出调度权', tone: 'blue' },
          { x: 78, y: 54, labelX: 74, labelY: 24, label: '启动时统一建异步连接池', tone: 'teal' },
        ],
      },
      {
        badge: '10 毫秒稳健吞吐',
        camera: { scale: 1.04, x: 54, y: 50, drift: 'in' },
        focusBox: { x: 66, y: 56, w: 46, h: 46, tone: 'green', label: '全员独立流式吐字' },
        callouts: [
          { x: 16, y: 80, labelX: 24, labelY: 58, label: '连接池稳接三十人长文', tone: 'teal' },
          { x: 80, y: 55, labelX: 74, labelY: 24, label: '健康探针响应稳在十毫秒', tone: 'green' },
        ],
      },
    ],
    'case-2': [
      {
        badge: '百条评论同时开火',
        camera: { scale: 1.03, x: 48, y: 50, drift: 'in' },
        callouts: [
          { x: 14, y: 44, labelX: 24, labelY: 24, label: '循环百条评论同一秒齐发', tone: 'amber' },
          { x: 46, y: 74, labelX: 68, labelY: 78, label: '无节流轰炸挤爆服务桌面', tone: 'red' },
        ],
      },
      {
        badge: '瞬间触发 429 封禁限流',
        camera: { scale: 1.22, x: 38, y: 54, drift: 'left' },
        spotlight: { x: 36, y: 54, rx: 34, ry: 38 },
        focusBox: { x: 24, y: 55, w: 38, h: 70, tone: 'red', label: '无上限并发轰炸' },
        callouts: [
          { x: 16, y: 42, labelX: 24, labelY: 28, label: '刚跑两秒即遭限流封禁', tone: 'red' },
          { x: 48, y: 68, labelX: 54, labelY: 78, label: '大半失败还得花钱重跑', tone: 'amber' },
        ],
      },
      {
        badge: 'Semaphore(8) 叫号排队',
        camera: { scale: 1.18, x: 44, y: 58, drift: 'right' },
        spotlight: { x: 45, y: 62, rx: 38, ry: 30 },
        arrow: { fromX: 26, fromY: 66, toX: 72, toY: 62, label: '跑完一条立刻补一条', tone: 'blue' },
        callouts: [
          { x: 18, y: 72, labelX: 26, labelY: 36, label: '叫号牌限定最多八路并发', tone: 'blue' },
          { x: 72, y: 64, labelX: 70, labelY: 32, label: '跑完一条立刻递补下一条', tone: 'teal' },
        ],
      },
      {
        badge: '10 秒零报错全跑完',
        camera: { scale: 1.04, x: 52, y: 52, drift: 'in' },
        focusBox: { x: 78, y: 68, w: 36, h: 48, tone: 'green', label: '0 报错 0 浪费' },
        callouts: [
          { x: 71, y: 62, labelX: 68, labelY: 24, label: '百条评论十秒内稳稳跑完', tone: 'green' },
          { x: 88, y: 80, labelX: 76, labelY: 48, label: '零封号且不浪费重试费用', tone: 'teal' },
        ],
      },
    ],
  },
  compares: {
    'compare-1': [
      {
        badge: '踩坑：async 里写同步代码',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 22, ry: 36 },
        focusBox: { x: 24, y: 48, w: 42, h: 64, tone: 'red', label: '前台被一人冻死' },
        callouts: [
          { x: 34, y: 26, labelX: 28, labelY: 24, label: '同步请求冻死唯一调度员', tone: 'red' },
          { x: 18, y: 66, labelX: 26, labelY: 78, label: '全员排队假死连带心跳断', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：异步客户端与连接池',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 22, ry: 38 },
        focusBox: { x: 75, y: 48, w: 44, h: 72, tone: 'green', label: '全局复用连接池' },
        callouts: [
          { x: 75, y: 18, labelX: 72, labelY: 28, label: '全局共享同一异步连接池', tone: 'blue' },
          { x: 75, y: 44, labelX: 74, labelY: 66, label: '等待时让出协程互不堵车', tone: 'green' },
        ],
      },
      {
        badge: '一人慢 vs 全队畅通',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 36, fromY: 46, toX: 64, toY: 46, label: '等待时让出执行机会', tone: 'teal' },
        callouts: [
          { x: 22, y: 58, labelX: 24, labelY: 22, label: '藏一句同步代码全队陪葬', tone: 'red' },
          { x: 76, y: 58, labelX: 76, labelY: 22, label: '异步让出等待并发各自跑', tone: 'green' },
        ],
      },
    ],
    'compare-2': [
      {
        badge: '踩坑：普通 def 或无限制发',
        camera: { scale: 1.22, x: 25, y: 52, drift: 'left' },
        spotlight: { x: 24, y: 52, rx: 22, ry: 34 },
        focusBox: { x: 24, y: 50, w: 42, h: 62, tone: 'red', label: '挤满线程池/打爆上游' },
        callouts: [
          { x: 24, y: 38, labelX: 28, labelY: 25, label: '全改普通函数挤满四十线程', tone: 'red' },
          { x: 36, y: 74, labelX: 28, labelY: 76, label: '两百并发齐发立刻被打爆', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：Semaphore 叫号限流',
        camera: { scale: 1.22, x: 75, y: 50, drift: 'right' },
        spotlight: { x: 75, y: 50, rx: 22, ry: 38 },
        focusBox: { x: 75, y: 49, w: 44, h: 72, tone: 'green', label: '叫号有序并行' },
        callouts: [
          { x: 74, y: 24, labelX: 72, labelY: 26, label: '叫号牌限流控制最大并发', tone: 'blue' },
          { x: 78, y: 66, labelX: 74, labelY: 76, label: '兼顾吞吐且不打爆限流墙', tone: 'green' },
        ],
      },
      {
        badge: '挤爆线程池 vs 可控限流',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 32, fromY: 50, toX: 66, toY: 50, label: '异步复用加限流稳跑', tone: 'teal' },
        callouts: [
          { x: 24, y: 42, labelX: 25, labelY: 20, label: '线程座位坐满后排队雪崩', tone: 'red' },
          { x: 75, y: 24, labelX: 75, labelY: 20, label: '叫号限流批量稳稳完赛', tone: 'green' },
        ],
      },
    ],
    'compare-3': [
      {
        badge: '踩坑：依赖不锁小版本',
        camera: { scale: 1.22, x: 25, y: 50, drift: 'left' },
        spotlight: { x: 24, y: 50, rx: 21, ry: 36 },
        focusBox: { x: 24, y: 50, w: 40, h: 70, tone: 'red', label: '版本未锁靠祈祷' },
        callouts: [
          { x: 25, y: 24, labelX: 28, labelY: 26, label: '不写具体小版本随时暗改', tone: 'red' },
          { x: 24, y: 60, labelX: 28, labelY: 74, label: '间接依赖更新令上线炸裂', tone: 'amber' },
        ],
      },
      {
        badge: '稳妥：uv.lock 冻结安装',
        camera: { scale: 1.22, x: 74, y: 52, drift: 'right' },
        spotlight: { x: 74, y: 52, rx: 23, ry: 36 },
        focusBox: { x: 74, y: 54, w: 44, h: 66, tone: 'green', label: '锁死全部依赖指纹' },
        callouts: [
          { x: 68, y: 50, labelX: 68, labelY: 26, label: '锁文件钉死全部间接依赖', tone: 'green' },
          { x: 87, y: 75, labelX: 76, labelY: 76, label: '一条冻结命令一键复刻', tone: 'teal' },
        ],
      },
      {
        badge: '玄学崩盘 vs 精准复刻',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        arrow: { fromX: 34, fromY: 50, toX: 66, toY: 50, label: '本地与线上完全一致', tone: 'teal' },
        callouts: [
          { x: 25, y: 24, labelX: 25, labelY: 18, label: '昨天能跑今天崩掉无从查', tone: 'red' },
          { x: 68, y: 52, labelX: 74, labelY: 18, label: '锁死版本指纹杜绝玄学坑', tone: 'green' },
        ],
      },
    ],
  },
  studies: {
    'study-1': [
      {
        badge: '现用现建耗尽端口',
        camera: { scale: 1.1, x: 48, y: 52, drift: 'in' },
        spotlight: { x: 46, y: 54, rx: 38, ry: 34 },
        callouts: [
          { x: 33, y: 48, labelX: 54, labelY: 22, label: '每来请求新建客户端耗尽端口', tone: 'amber' },
        ],
      },
      {
        badge: 'lifespan 统一托管长连接',
        camera: { scale: 1.2, x: 38, y: 54, drift: 'left' },
        spotlight: { x: 34, y: 52, rx: 28, ry: 40 },
        focusBox: { x: 33, y: 50, w: 50, h: 78, tone: 'blue', label: '生命周期统一托管' },
        arrow: { fromX: 33, fromY: 78, toX: 33, toY: 24, label: '开机建池 · 关机回收', tone: 'blue' },
        callouts: [
          { x: 33, y: 80, labelX: 62, labelY: 74, label: '服务开机时统一建好连接池', tone: 'blue' },
          { x: 33, y: 48, labelX: 62, labelY: 30, label: '全部接口共享同一套连接', tone: 'teal' },
        ],
      },
      {
        badge: '从第一天起统一管家',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 33, y: 50, w: 52, h: 80, tone: 'green', label: '长连接不泄露' },
        callouts: [
          { x: 76, y: 56, labelX: 72, labelY: 24, label: '长连接收进生命期别现建', tone: 'green' },
        ],
      },
    ],
    'study-2': [
      {
        badge: '装包慢且小版本暗改崩',
        camera: { scale: 1.1, x: 48, y: 52, drift: 'in' },
        spotlight: { x: 46, y: 54, rx: 38, ry: 34 },
        callouts: [
          { x: 24, y: 56, labelX: 54, labelY: 24, label: '装环境慢且暗升级半夜崩', tone: 'amber' },
        ],
      },
      {
        badge: 'uv.lock 精准锁死指纹',
        camera: { scale: 1.2, x: 42, y: 52, drift: 'left' },
        spotlight: { x: 32, y: 52, rx: 24, ry: 38 },
        focusBox: { x: 24, y: 52, w: 40, h: 74, tone: 'blue', label: '锁文件精准指纹' },
        arrow: { fromX: 44, fromY: 52, toX: 64, toY: 52, label: '冻结复刻同款环境', tone: 'blue' },
        callouts: [
          { x: 24, y: 31, labelX: 60, labelY: 26, label: '一键生成全套依赖精准指纹', tone: 'blue' },
          { x: 74, y: 52, labelX: 68, labelY: 74, label: '部署服务器几秒复刻环境', tone: 'teal' },
        ],
      },
      {
        badge: '省掉九成环境扯皮',
        camera: { scale: 1, x: 50, y: 50, drift: 'none' },
        focusBox: { x: 24, y: 52, w: 42, h: 76, tone: 'green', label: '秒级复刻上线' },
        callouts: [
          { x: 74, y: 52, labelX: 70, labelY: 24, label: '五分钟换上省九成扯皮时间', tone: 'green' },
        ],
      },
    ],
  },
};
