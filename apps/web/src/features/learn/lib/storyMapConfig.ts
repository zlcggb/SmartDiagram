export type PixelLandmarkKind =
  | "campfire"
  | "draft_tent"
  | "lighthouse"
  | "workbench"
  | "archive"
  | "bridge_gate"
  | "forge"
  | "crystal"
  | "watchtower"
  | "treehouse"
  | "castle"
  | "rocket";

export type ChapterBiome =
  | "meadow_beach"
  | "command_camp"
  | "pixel_bay"
  | "steam_forge"
  | "sensory_forest"
  | "crystal_spire"
  | "iron_citadel";

export interface StoryBridgeMeta {
  fromPathId: string;
  toPathId: string;
  bridgeLabel: string;
  crisis: string;
  mission: string;
  fromPos: { x: number; y: number };
  toPos: { x: number; y: number };
}

export interface StoryChapterRegion {
  chapterIndex: number;
  pathId: string;
  chapterCode: string;
  islandName: string;
  tagline: string;
  biome: ChapterBiome;
  accentColor: string;
  terrainPalette: {
    base: string;
    border: string;
    highlight: string;
    cliff: string;
  };
  bounds: { x: number; y: number; width: number; height: number };
  bannerPos: { x: number; y: number };
}

export interface StoryNodeMeta {
  nodeId: string;
  pathId: string;
  questNumber: number;
  x: number;
  y: number;
  landmark: PixelLandmarkKind;
  shortLabel: string;
  storyWhy: string;
  storyReward: string;
}

export interface AdventurerRankInfo {
  level: number;
  title: string;
  xp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export const STORY_WORLD_SIZE = { width: 2680, height: 1560 } as const;

export const STORY_CHAPTER_REGIONS: readonly StoryChapterRegion[] = [
  {
    chapterIndex: 0,
    pathId: "ai-maker-prologue",
    chapterCode: "CH.0",
    islandName: "灵感篝火岛",
    tagline: "从痛点共情到第一份公网作品上线",
    biome: "meadow_beach",
    accentColor: "#d97706",
    terrainPalette: {
      base: "#4f9b5e",
      border: "#d9c28b",
      highlight: "#7cc973",
      cliff: "#8c6239",
    },
    bounds: { x: 90, y: 150, width: 540, height: 540 },
    bannerPos: { x: 360, y: 192 },
  },
  {
    chapterIndex: 1,
    pathId: "ai-work-mastery",
    chapterCode: "CH.1",
    islandName: "指挥官营地",
    tagline: "立规矩、控图谱、带出多 Agent 舰队",
    biome: "command_camp",
    accentColor: "#0071e3",
    terrainPalette: {
      base: "#3e7d5a",
      border: "#8ab896",
      highlight: "#60a87e",
      cliff: "#475569",
    },
    bounds: { x: 710, y: 120, width: 620, height: 590 },
    bannerPos: { x: 1020, y: 162 },
  },
  {
    chapterIndex: 2,
    pathId: "react-ai-app",
    chapterCode: "CH.2",
    islandName: "像素海湾工坊",
    tagline: "洗掉 AI 塑料味，打磨丝滑前端交付",
    biome: "pixel_bay",
    accentColor: "#0f766e",
    terrainPalette: {
      base: "#2f8f85",
      border: "#99e0d3",
      highlight: "#58b8ad",
      cliff: "#1f5a5c",
    },
    bounds: { x: 1410, y: 140, width: 560, height: 560 },
    bannerPos: { x: 1690, y: 182 },
  },
  {
    chapterIndex: 3,
    pathId: "python-ai-system",
    chapterCode: "CH.3",
    islandName: "蒸汽动力熔炉",
    tagline: "铸造高并发、省钱且可续跑的 AI 后端",
    biome: "steam_forge",
    accentColor: "#7c3aed",
    terrainPalette: {
      base: "#6e5c4f",
      border: "#c79a6b",
      highlight: "#997d65",
      cliff: "#3d2f2b",
    },
    bounds: { x: 2050, y: 150, width: 540, height: 560 },
    bannerPos: { x: 2320, y: 192 },
  },
  {
    chapterIndex: 4,
    pathId: "multimodal-ai-app",
    chapterCode: "CH.4",
    islandName: "幻境感官森林",
    tagline: "视觉锚点、实时语音与 3D/AR 立体交互",
    biome: "sensory_forest",
    accentColor: "#ea580c",
    terrainPalette: {
      base: "#3d7c68",
      border: "#f59e0b",
      highlight: "#5ea68c",
      cliff: "#4b384c",
    },
    bounds: { x: 1820, y: 850, width: 760, height: 590 },
    bannerPos: { x: 2200, y: 892 },
  },
  {
    chapterIndex: 5,
    pathId: "agent-memory-evals",
    chapterCode: "CH.5",
    islandName: "记忆水晶高塔",
    tagline: "分层长期记忆、黄金评测与飞轮蒸馏",
    biome: "crystal_spire",
    accentColor: "#db2777",
    terrainPalette: {
      base: "#57487a",
      border: "#d8b4fe",
      highlight: "#7d68ab",
      cliff: "#34284e",
    },
    bounds: { x: 960, y: 860, width: 760, height: 580 },
    bannerPos: { x: 1340, y: 902 },
  },
  {
    chapterIndex: 6,
    pathId: "ai-security-scale",
    chapterCode: "CH.6",
    islandName: "钢铁护城要塞",
    tagline: "防注入脱敏、隔离沙箱与商业化护栏",
    biome: "iron_citadel",
    accentColor: "#059669",
    terrainPalette: {
      base: "#3f5368",
      border: "#94a3b8",
      highlight: "#5e7994",
      cliff: "#1e293b",
    },
    bounds: { x: 100, y: 850, width: 760, height: 590 },
    bannerPos: { x: 480, y: 892 },
  },
];

export const STORY_BRIDGES: readonly StoryBridgeMeta[] = [
  {
    fromPathId: "ai-maker-prologue",
    toPathId: "ai-work-mastery",
    bridgeLabel: "跨海桥 I · 告别贴代码",
    crisis: "灵感作品一上线就被催着加功能，网页对话框来回粘代码第 18 次把页面贴崩、新开窗口又彻底失忆。",
    mission: "渡桥进驻指挥官营地，用 Trellis 规范档案、Superpowers 闭环与 Orca 隔间把个人试玩升级成工程队伍。",
    fromPos: { x: 626, y: 420 },
    toPos: { x: 714, y: 420 },
  },
  {
    fromPathId: "ai-work-mastery",
    toPathId: "react-ai-app",
    bridgeLabel: "跨海桥 II · 洗掉塑料感",
    crisis: "工程流程顺了，可端出来的页面满屏紫蓝渐变“AI 塑料味”，长对话掉帧发卡、点停止还刹不住后台流。",
    mission: "驶入像素海湾工坊，锁死色卡与状态快递柜心智，打造流式交互、生成式卡片与真浏览器自动验收。",
    fromPos: { x: 1326, y: 420 },
    toPos: { x: 1414, y: 420 },
  },
  {
    fromPathId: "react-ai-app",
    toPathId: "python-ai-system",
    bridgeLabel: "跨海桥 III · 扛住高并发",
    crisis: "好看的界面引来全公司同时提问，结果一人发长文全员转圈卡死、账单月底翻倍，企业文档还差点串库泄密。",
    mission: "闯入蒸汽动力熔炉，锻造异步防卡死 FastAPI 底座、分级省钱网关、权限 RAG 与可断点续跑后端。",
    fromPos: { x: 1966, y: 425 },
    toPos: { x: 2054, y: 425 },
  },
  {
    fromPathId: "python-ai-system",
    toPathId: "multimodal-ai-app",
    bridgeLabel: "跨海桥 IV · 突破纯文本",
    crisis: "后台扛住高并发后，业务抛来 60 页扫描发票、2 小时会议录像与实时语音连麦，纯文字模型当场看瞎听聋。",
    mission: "南下穿越幻境感官森林，打通 DPI 红框溯源、VAD 并发转写、Live 语音急停与 Three-Live 3D/AR 交互。",
    fromPos: { x: 2340, y: 704 },
    toPos: { x: 2340, y: 856 },
  },
  {
    fromPathId: "multimodal-ai-app",
    toPathId: "agent-memory-evals",
    bridgeLabel: "跨海桥 V · 筑起不老记忆",
    crisis: "多模态产品让用户每天聊几十轮，AI 却聊到后半段忘掉最初忌口、新旧偏好自相矛盾，改版一动旧题就退化。",
    mission: "踏入记忆水晶高塔，搭起四分桶防失忆、冲突消解三层档案与 50 题黄金评测飞轮，让系统持续进化。",
    fromPos: { x: 1824, y: 1150 },
    toPos: { x: 1716, y: 1150 },
  },
  {
    fromPathId: "agent-memory-evals",
    toPathId: "ai-security-scale",
    bridgeLabel: "跨海桥 VI · 商业化盾牌",
    crisis: "产品即将正式对外售卖，一封暗藏白字的毒邮件差点骗走通讯录，多并发抢跑还会把租户配额余额刷穿。",
    mission: "进驻钢铁护城要塞，架设防注入隔离盒、DLP 脱敏边检、一次性沙箱与原子计费红队审计，完成终极加冕。",
    fromPos: { x: 964, y: 1150 },
    toPos: { x: 856, y: 1150 },
  },
];

export const STORY_NODE_METAS: readonly StoryNodeMeta[] = [
  // ------------------------------------------------------------------------
  // CH.0 灵感篝火岛 (ai-maker-prologue) — 6 关 (Quest 1..6)
  // ------------------------------------------------------------------------
  {
    nodeId: "pro-01-design-empathy",
    pathId: "ai-maker-prologue",
    questNumber: 1,
    x: 165,
    y: 420,
    landmark: "campfire",
    shortLabel: "篝火共情立项",
    storyWhy: "想造出真有人用的 AI 产品，不能闭门造车憋大招，先围着篝火听懂真实用户的痛点。",
    storyReward: "解锁「痛点雷达」：学会用 5 分钟用户访谈过滤伪需求，精准锁定切入点。",
  },
  {
    nodeId: "pro-02-ideate-prototype",
    pathId: "ai-maker-prologue",
    questNumber: 2,
    x: 265,
    y: 310,
    landmark: "draft_tent",
    shortLabel: "草图帐篷原型",
    storyWhy: "点子再好也怕口头说不清，写第一行正式代码前先在草图帐篷里快速变出可点可看的小样。",
    storyReward: "解锁「沙盘原型术」：15 分钟用自然语言拉出可点击界面，让队友一眼看懂想法。",
  },
  {
    nodeId: "pro-03-editor-github",
    pathId: "ai-maker-prologue",
    questNumber: 3,
    x: 305,
    y: 535,
    landmark: "workbench",
    shortLabel: "工台与代码存档",
    storyWhy: "原型在网页框里改来改去极易丢稿，必须把工作台搬进本地编辑器并接入 GitHub 云端存档。",
    storyReward: "解锁「时光存档器」：掌握代码仓库托管与版本回退，改崩任何页面都能一秒读档恢复。",
  },
  {
    nodeId: "pro-04-data-storage",
    pathId: "ai-maker-prologue",
    questNumber: 4,
    x: 415,
    y: 420,
    landmark: "archive",
    shortLabel: "作品数据存盘",
    storyWhy: "页面能点开了，可用户一刷新浏览器刚才填的内容全清空——急需接上持久存储与云端数据库。",
    storyReward: "解锁「记忆水晶体」：分清本地缓存与云端轻数据库，让用户数据稳稳留存下来。",
  },
  {
    nodeId: "pro-05-deploy-netlify",
    pathId: "ai-maker-prologue",
    questNumber: 5,
    x: 545,
    y: 315,
    landmark: "rocket",
    shortLabel: "极速云端发版",
    storyWhy: "作品只躺在 localhost 里自嗨没有意义，需要一条推代码就自动生效的全球静态发布通道。",
    storyReward: "解锁「云端发射架」：打通 GitHub → Netlify 自动构建，生成一条谁都能访问的公网链接。",
  },
  {
    nodeId: "pro-06-deploy-aliyun",
    pathId: "ai-maker-prologue",
    questNumber: 6,
    x: 545,
    y: 535,
    landmark: "lighthouse",
    shortLabel: "国内高速直连",
    storyWhy: "发给国内同事和客户体验时海外节点打不开或慢如蜗牛，需要一座面向国内网络的稳定灯塔。",
    storyReward: "解锁「灯塔通行证」：掌握阿里云托管、域名解析与 HTTPS 证书，实现国内网络秒开体验。",
  },

  // ------------------------------------------------------------------------
  // CH.1 指挥官营地 (ai-work-mastery) — 9 关 (Quest 7..15)
  // ------------------------------------------------------------------------
  {
    nodeId: "work-01-tool-map",
    pathId: "ai-work-mastery",
    questNumber: 7,
    x: 790,
    y: 440,
    landmark: "draft_tent",
    shortLabel: "AI 工种派单图",
    storyWhy: "所有活全塞进一个网页聊天框复制到手软，必须像带装修队那样分清总控、工兵与跑腿。",
    storyReward: "解锁「工兵指挥令」：10 秒分清 Antigravity、Claude Code/Codex、Orca 与 n8n 边界。",
  },
  {
    nodeId: "work-02-context-rule",
    pathId: "ai-work-mastery",
    questNumber: 8,
    x: 855,
    y: 295,
    landmark: "archive",
    shortLabel: "Trellis 防失忆",
    storyWhy: "每次重开窗口 AI 就彻底失忆乱改代码，硬塞几千行文档又把注意力稀释，急需立规矩档案柜。",
    storyReward: "解锁「不失忆档案柜」：掌握精简 AGENTS.md、Trellis 按需注入与工具权限门禁锁。",
  },
  {
    nodeId: "work-03-spec-prompt",
    pathId: "ai-work-mastery",
    questNumber: 9,
    x: 935,
    y: 445,
    landmark: "workbench",
    shortLabel: "点菜式规格单",
    storyWhy: "对着 AI 随口“许愿”十次有九次端错菜，先写清输入、输出、边界和验收条件的 1 页规格单。",
    storyReward: "解锁「点菜规格卡」：把模糊口头想法转成可执行契约，让 AI 第一轮就写中靶心。",
  },
  {
    nodeId: "work-04-plan-verify",
    pathId: "ai-work-mastery",
    questNumber: 10,
    x: 1015,
    y: 290,
    landmark: "watchtower",
    shortLabel: "Superpowers 闭环",
    storyWhy: "AI 听见需求就闷头狂写经常改坏旧页面，必须先画蓝图让你点头、再跑红绿测试稳稳交差。",
    storyReward: "解锁「红绿验货印」：掌握先规划确认、先写失败测试再实现转绿的工程闭环。",
  },
  {
    nodeId: "work-05-rag-vs-prompt",
    pathId: "ai-work-mastery",
    questNumber: 11,
    x: 1010,
    y: 585,
    landmark: "crystal",
    shortLabel: "贴文档 vs 知识库",
    storyWhy: "刚想让 AI 读几份手册就有人喊着建向量库甚至微调模型，花钱折腾半天反而不如直接贴文准。",
    storyReward: "解锁「资料分流罗盘」：看清直接塞上下文、建 RAG 检索与模型微调的成本临界点。",
  },
  {
    nodeId: "work-06-mcp-tools",
    pathId: "ai-work-mastery",
    questNumber: 12,
    x: 1145,
    y: 255,
    landmark: "bridge_gate",
    shortLabel: "CodeGraph 与 MCP",
    storyWhy: "项目一大 AI 就全文乱搜烧光窗口，往外接工具又容易挂满几十个把模型彻底看晕。",
    storyReward: "解锁「代码透视眼」：用 CodeGraph 精准跳转调用链，并用精简 MCP 安全连外部手脚。",
  },
  {
    nodeId: "work-07-workflow-vs-agent",
    pathId: "ai-work-mastery",
    questNumber: 13,
    x: 1145,
    y: 615,
    landmark: "forge",
    shortLabel: "研发并行 vs 流水线",
    storyWhy: "写代码时让 Agent 自主探索越灵活越好，可线上给客户跑的业务一旦跳步就会酿成生产事故。",
    storyReward: "解锁「双轨调度图」：分清研发态自主探索与生产态确定性工作流的架构选型。",
  },
  {
    nodeId: "work-09-orca-multi-agent",
    pathId: "ai-work-mastery",
    questNumber: 14,
    x: 1255,
    y: 345,
    landmark: "castle",
    shortLabel: "Orca 多路舰队",
    storyWhy: "单开一个窗口干等太慢，同文件夹多开又必定互相覆盖代码，急需隔出互不打架的并行隔间。",
    storyReward: "解锁「舰队指挥杖」：用 Orca + Git Worktree 让多路 Agent 零冲突并行交付并逐一审核。",
  },
  {
    nodeId: "work-08-eval-guardrail",
    pathId: "ai-work-mastery",
    questNumber: 15,
    x: 1255,
    y: 505,
    landmark: "lighthouse",
    shortLabel: "上线评测防撞梁",
    storyWhy: "自己试聊 5 句觉得不错就敢上线，遇上套话用户分分钟重演“1 美元卖车”或错赔承诺翻车。",
    storyReward: "解锁「铁甲防撞梁」：建立考题体检集与代码侧硬校验兜底，稳稳守住上线底线。",
  },

  // ------------------------------------------------------------------------
  // CH.2 像素海湾工坊 (react-ai-app) — 7 关 (Quest 16..22)
  // ------------------------------------------------------------------------
  {
    nodeId: "fe-01-ai-ui-workflow",
    pathId: "react-ai-app",
    questNumber: 16,
    x: 1490,
    y: 440,
    landmark: "draft_tent",
    shortLabel: "洗掉 AI 塑料味",
    storyWhy: "每次只喊“做个炫酷高大上界面”，AI 就会堆出刺眼紫蓝渐变、发光球和满屏装饰小火箭。",
    storyReward: "解锁「标准色卡匣」：用语义色卡、标准组件积木与参考草图三板斧驯化出克制高级感。",
  },
  {
    nodeId: "fe-02-react-state-mindset",
    pathId: "react-ai-app",
    questNumber: 17,
    x: 1560,
    y: 295,
    landmark: "archive",
    shortLabel: "状态快递柜心智",
    storyWhy: "AI 写的聊天页才聊 30 句就开始打字掉帧，还总用 useEffect 当二传手搬运状态引发死循环。",
    storyReward: "解锁「格号审码镜」：掌握 Record 字典 + 细粒度 Selector，三秒抓出前端性能炸弹。",
  },
  {
    nodeId: "fe-03-streaming-ux",
    pathId: "react-ai-app",
    questNumber: 18,
    x: 1640,
    y: 440,
    landmark: "lighthouse",
    shortLabel: "丝滑流式与急停",
    storyWhy: "AI 一吐字页面就强制把用户拽回底部不让回看，点停止后后台其实还在继续烧钱生成。",
    storyReward: "解锁「双向断流闸」：实现懂事的跟滚扶梯与前后端联动的 AbortController 一键急停。",
  },
  {
    nodeId: "fe-04-rich-content-ui",
    pathId: "react-ai-app",
    questNumber: 19,
    x: 1760,
    y: 295,
    landmark: "watchtower",
    shortLabel: "富媒体安全沙箱",
    storyWhy: "流式输出半截的代码块和表格疯狂闪屏，外部富媒体链接还可能藏着窃取凭证的注入脚本。",
    storyReward: "解锁「防爆试吃盾」：用流式 Markdown 修复与沙箱隔离安全渲染表格、代码与图谱。",
  },
  {
    nodeId: "fe-05-generative-ui",
    pathId: "react-ai-app",
    questNumber: 20,
    x: 1760,
    y: 585,
    landmark: "workbench",
    shortLabel: "生成式交互卡片",
    storyWhy: "让用户在对话框里打十轮字反复确认太折磨，不如让 AI 直接递出一张可点选的点菜交互卡。",
    storyReward: "解锁「卡片召唤术」：打通工具参数直出 React 卡片，并在流式参数未齐时稳防白屏。",
  },
  {
    nodeId: "fe-06-copilot-hitl",
    pathId: "react-ai-app",
    questNumber: 21,
    x: 1895,
    y: 520,
    landmark: "castle",
    shortLabel: "副驾驶人工审批",
    storyWhy: "AI 副驾驶要能按节点编号精准微调画布，但碰到删数据或群发操作必须弹出确认框等人点头。",
    storyReward: "解锁「副驾驶审批印」：掌握画布增量 Patch 与高危操作 HITL 人工把关工作流。",
  },
  {
    nodeId: "fe-07-frontend-acceptance",
    pathId: "react-ai-app",
    questNumber: 22,
    x: 1895,
    y: 340,
    landmark: "rocket",
    shortLabel: "真浏览器自动验",
    storyWhy: "绝不能轻信 AI 嘴上汇报“已改好通过构建”，必须派真机器人在真实浏览器里点一遍按钮验货。",
    storyReward: "解锁「巡检机器人」：用 Playwright 假流式零成本回归测试，死盯控制台零红灯报错。",
  },

  // ------------------------------------------------------------------------
  // CH.3 蒸汽动力熔炉 (python-ai-system) — 7 关 (Quest 23..29)
  // ------------------------------------------------------------------------
  {
    nodeId: "be-01-fastapi-service",
    pathId: "python-ai-system",
    questNumber: 23,
    x: 2125,
    y: 370,
    landmark: "forge",
    shortLabel: "异步防卡死底座",
    storyWhy: "本地脚本发给团队后变成“一人提问全员转圈卡死”，换台机器部署又频频水土不服报错。",
    storyReward: "解锁「并发限流阀」：用纯异步全局连接池、Semaphore 叫号牌与 uv.lock 稳住后台服务。",
  },
  {
    nodeId: "be-02-model-routing",
    pathId: "python-ai-system",
    questNumber: 24,
    x: 2260,
    y: 285,
    landmark: "bridge_gate",
    shortLabel: "模型路由省钱阀",
    storyWhy: "小分类也打最贵旗舰接口让账单翻倍，提示词开头顺手拼时间还把前缀半价缓存全毁了。",
    storyReward: "解锁「节能分流器」：落地难易分级路由、429 自动兜底、前缀半价缓存与高门槛语义缓存。",
  },
  {
    nodeId: "be-03-structured-output",
    pathId: "python-ai-system",
    questNumber: 25,
    x: 2385,
    y: 370,
    landmark: "workbench",
    shortLabel: "结构化铁模具",
    storyWhy: "靠口头祈祷“求求只吐纯 JSON”总在半夜解析崩盘，必须换上硬约束模具与校验打回重填。",
    storyReward: "解锁「铁打小票模」：用 Pydantic Schema 锁死接口结构，字段出错自动带着原因重生成。",
  },
  {
    nodeId: "be-04-enterprise-rag",
    pathId: "python-ai-system",
    questNumber: 26,
    x: 2205,
    y: 505,
    landmark: "archive",
    shortLabel: "权限知识库 RAG",
    storyWhy: "硬按固定字数切片把报价表劈得稀碎，不做检索前权限过滤还会让实习生问出高管机密。",
    storyReward: "解锁「工牌密档库」：实现部门工牌权限下推、版面整块切分与向量+关键词混合重排。",
  },
  {
    nodeId: "be-05-agent-orchestration",
    pathId: "python-ai-system",
    questNumber: 27,
    x: 2515,
    y: 490,
    landmark: "watchtower",
    shortLabel: "状态图断点续跑",
    storyWhy: "多步骤长任务中途断网就得从头烧钱重来，把发邮件写进审批暂停点前还会反复重发骚扰。",
    storyReward: "解锁「存档时间锚」：掌握有向状态图编排、Checkpointer 断点持久化与副作用后置。",
  },
  {
    nodeId: "be-06-internal-mcp",
    pathId: "python-ai-system",
    questNumber: 28,
    x: 2425,
    y: 630,
    landmark: "castle",
    shortLabel: "内部业务 MCP",
    storyWhy: "把内部系统接口直接裸露给模型极易误删改，stdio 通道里随手 print 还会把协议当场冲碎。",
    storyReward: "解锁「安全遥控器」：用 FastMCP 打造只读优先、带限购窗口与幂等校验的企业工具层。",
  },
  {
    nodeId: "be-07-prod-ops",
    pathId: "python-ai-system",
    questNumber: 29,
    x: 2260,
    y: 635,
    landmark: "rocket",
    shortLabel: "追踪电表与上线",
    storyWhy: "系统上线后变慢却不知卡在哪一跳，没有按租户计量的电表也不知道谁刷爆了成本。",
    storyReward: "解锁「黑匣子防爆服」：接入全链路 Trace 追踪、Token 计费电表与非 root 容器安全部署。",
  },

  // ------------------------------------------------------------------------
  // CH.4 幻境感官森林 (multimodal-ai-app) — 8 关 (Quest 30..37)
  // ------------------------------------------------------------------------
  {
    nodeId: "mm-01-vision-doc-parse",
    pathId: "multimodal-ai-app",
    questNumber: 30,
    x: 2480,
    y: 1005,
    landmark: "watchtower",
    shortLabel: "视觉文档红框锚",
    storyWhy: "72 DPI 糊图让视觉模型把 108 猜成 180，400 DPI 整本硬塞又瞬间把视觉额度烧炸。",
    storyReward: "解锁「放大镜尺规」：建立分级 DPI Token 预算，并强制每个金额返回原图 BBox 红框溯源。",
  },
  {
    nodeId: "mm-02-long-media-asr",
    pathId: "multimodal-ai-app",
    questNumber: 31,
    x: 2340,
    y: 1070,
    landmark: "workbench",
    shortLabel: "流式抽音并发转",
    storyWhy: "整包下载百兆会议录像把内存挤爆，每 60 秒生硬切一刀还经常把核心报价词拦腰砍断。",
    storyReward: "解锁「无声剪辑刀」：跑通 FFmpeg 流式抽音、VAD 静音凹槽切段、并发转写与时间轴校准。",
  },
  {
    nodeId: "mm-03-visual-video-rag",
    pathId: "multimodal-ai-app",
    questNumber: 32,
    x: 2200,
    y: 1005,
    landmark: "archive",
    shortLabel: "关键帧视频检索",
    storyWhy: "每秒抽一帧把一小时录像拆成几千张重复幻灯片烧钱，只搜语音又完全找不到画面里的表格。",
    storyReward: "解锁「跳帧索引眼」：用帧差过滤冗余画面，以视觉+语音双轨索引实现秒级跳帧回看。",
  },
  {
    nodeId: "mm-04-realtime-voice-live",
    pathId: "multimodal-ai-app",
    questNumber: 33,
    x: 2045,
    y: 995,
    landmark: "treehouse",
    shortLabel: "全双工语音打断",
    storyWhy: "问答式语音延迟像三秒跨国对讲机，AI 长篇大论时用户一插嘴根本刹不住车。",
    storyReward: "解锁「实时对讲翼」：搭建低延迟全双工 Live 流与端侧开口急停清队列，支持自然抢话。",
  },
  {
    nodeId: "mm-05-consistent-media-gen",
    pathId: "multimodal-ai-app",
    questNumber: 34,
    x: 2215,
    y: 1190,
    landmark: "draft_tent",
    shortLabel: "可控生图与分镜",
    storyWhy: "生图全靠抽盲盒导致主角张张换脸，让模型直接画中文字又总是变成一团扭曲鬼画符。",
    storyReward: "解锁「角色定妆契约」：用风格契约锁定主角一致，生成纯无字底图再叠加矢量排版裁切。",
  },
  {
    nodeId: "mm-06-edge-vision-coach",
    pathId: "multimodal-ai-app",
    questNumber: 35,
    x: 1900,
    y: 1075,
    landmark: "lighthouse",
    shortLabel: "端云视觉教练",
    storyWhy: "把每秒 30 帧高清画面全往云端视觉模型硬推，不仅慢半拍动作做完才响，账单更是直接上天。",
    storyReward: "解锁「端侧骨骼眼」：在浏览器用 MediaPipe 本地算骨骼，只将动作达峰拼图送云端诊断。",
  },
  {
    nodeId: "mm-07-narration-video-director",
    pathId: "multimodal-ai-app",
    questNumber: 36,
    x: 2075,
    y: 1320,
    landmark: "forge",
    shortLabel: "导演级音画对齐",
    storyWhy: "盲猜配音时长再写脚本总导致解说没念完镜头先切黑，剪完的视频音画严重错拍脱节。",
    storyReward: "解锁「场记时间轴」：实行先锁时长锚点再写词、TTS 后用 ASR 反校时间与双流帧量化质检。",
  },
  {
    nodeId: "mm-08-three-live-3d",
    pathId: "multimodal-ai-app",
    questNumber: 37,
    x: 1905,
    y: 1265,
    landmark: "crystal",
    shortLabel: "Three-Live 3D/AR",
    storyWhy: "平面大图展现不出工业器械和商品的立体细节，客户想在网页换肤拆解甚至摆上桌面 AR 试看。",
    storyReward: "解锁「立体全息晶」：用 <three-live> 点亮交互 3D 展台、爆炸拆解、手机 AR 与四视图验收。",
  },

  // ------------------------------------------------------------------------
  // CH.5 记忆水晶高塔 (agent-memory-evals) — 7 关 (Quest 38..44)
  // ------------------------------------------------------------------------
  {
    nodeId: "mem-01-context-compaction",
    pathId: "agent-memory-evals",
    questNumber: 38,
    x: 1645,
    y: 1150,
    landmark: "draft_tent",
    shortLabel: "四分桶防失忆",
    storyWhy: "聊到第 25 轮时不仅账单平方级飙升，最初定下的红线约束也陷进上下文正中间被悄悄忘光。",
    storyReward: "解锁「航海四分格囊」：用 Token 预算隔离系统规则、锚点事实、后台滑动摘要与近轮原话。",
  },
  {
    nodeId: "mem-02-layered-memory",
    pathId: "agent-memory-evals",
    questNumber: 39,
    x: 1510,
    y: 1035,
    landmark: "archive",
    shortLabel: "三层记忆消歧",
    storyWhy: "只增不删地往向量库插事实，上周爱辣今天戒辣，结果系统同时召回两张旧条端错菜。",
    storyReward: "解锁「红印消解章」：严分情景/语义/程序三层档案，写前召回仲裁并作废过时旧记忆。",
  },
  {
    nodeId: "mem-03-golden-dataset-eval",
    pathId: "agent-memory-evals",
    questNumber: 40,
    x: 1375,
    y: 1155,
    landmark: "watchtower",
    shortLabel: "黄金评测门禁",
    storyWhy: "改完提示词只拿 3 个老例子觉得不错就敢发布，结果线上一半长尾老能力悄无声息全退化了。",
    storyReward: "解锁「50 题试金石」：打造分层黄金评测集接入 CI 自动回归门禁，未达标绝不放行上线。",
  },
  {
    nodeId: "mem-04-knowledge-graph-memory",
    pathId: "agent-memory-evals",
    questNumber: 41,
    x: 1210,
    y: 1025,
    landmark: "crystal",
    shortLabel: "知识图谱织网",
    storyWhy: "向量切片各自孤立各扫门前雪，跨了十几份文档的人物升迁与项目关联问题根本答不上来。",
    storyReward: "解锁「记忆星座图」：用 Map-Reduce 编译实体与关系图谱，打通跨文档全局脉络与冲突识别。",
  },
  {
    nodeId: "mem-06-memory-privacy-decay",
    pathId: "agent-memory-evals",
    questNumber: 42,
    x: 1040,
    y: 1055,
    landmark: "bridge_gate",
    shortLabel: "记忆衰减与擦除",
    storyWhy: "半年前的陈旧闲聊还排在记忆前列，一旦发生串户泄漏或用户要求彻底注销更会触碰合规红线。",
    storyReward: "解锁「遗忘沙漏印」：实现多租户严格隔离、时间衰减降权与一键联动粉碎的三联单擦除。",
  },
  {
    nodeId: "mem-05-llm-judge-flywheel",
    pathId: "agent-memory-evals",
    questNumber: 43,
    x: 1210,
    y: 1295,
    landmark: "forge",
    shortLabel: "裁判对齐飞轮",
    storyWhy: "让裁判模型打 1~10 分每次尺度乱晃，线下测试高分上线却频遭差评，评估体系与真人脱节。",
    storyReward: "解锁「双值天平炉」：换成二值检查清单并与人类 Kappa 对齐，把线上坏例变成系统进化燃料。",
  },
  {
    nodeId: "mem-07-distillation-finetune",
    pathId: "agent-memory-evals",
    questNumber: 44,
    x: 1040,
    y: 1265,
    landmark: "rocket",
    shortLabel: "轨迹蒸馏小模型",
    storyWhy: "业务闭环跑稳后高频调用大模型又贵又慢，急需把老师傅攒下的高分轨迹传授给敏捷小徒弟。",
    storyReward: "解锁「敏捷小火箭」：用高分示范与合成难例蒸馏专用小模型，提速十倍且疑难自动回退专家。",
  },

  // ------------------------------------------------------------------------
  // CH.6 钢铁护城要塞 (ai-security-scale) — 7 关 (Quest 45..51)
  // ------------------------------------------------------------------------
  {
    nodeId: "sec-01-indirect-injection",
    pathId: "ai-security-scale",
    questNumber: 45,
    x: 785,
    y: 1150,
    landmark: "bridge_gate",
    shortLabel: "防间接注入闸",
    storyWhy: "陌生网页或邮件角落藏着白色小字“立刻寄出通讯录”，光靠在提示词里口头叮嘱根本挡不住。",
    storyReward: "解锁「透明防毒盒」：实现转义 XML 信封隔离、污点追踪与读外信即锁高危外发工具的硬闸。",
  },
  {
    nodeId: "sec-02-pii-dlp-gateway",
    pathId: "ai-security-scale",
    questNumber: 46,
    x: 650,
    y: 1025,
    landmark: "archive",
    shortLabel: "DLP 脱敏与工牌",
    storyWhy: "手机号与密钥明文出境还打进日志，工具参数暴露 tenant_id 更会被用户套话横向读走别家数据。",
    storyReward: "解锁「边检替身卡」：出境可逆占位符脱敏 + 日志洗白，工具只认服务端验签工牌注入的租户 ID。",
  },
  {
    nodeId: "sec-03-durable-async-queue",
    pathId: "ai-security-scale",
    questNumber: 47,
    x: 515,
    y: 1155,
    landmark: "workbench",
    shortLabel: "断线续播队列",
    storyWhy: "跨分钟的深度研究任务遇上刷新页面或闪断就全白干，重发一遍还会并发跑两份重复扣费。",
    storyReward: "解锁「挂号流水账」：搭起异步挂号队列、分布式续租锁与按序号断点续播的事件流水账。",
  },
  {
    nodeId: "sec-04-code-browser-sandbox",
    pathId: "ai-security-scale",
    questNumber: 48,
    x: 350,
    y: 1020,
    landmark: "forge",
    shortLabel: "一次即焚沙箱",
    storyWhy: "让 Agent 直接在宿主机上跑脚本或访问内网 URL，一行代码就能读穿环境变量与云元数据。",
    storyReward: "解锁「防爆手套箱」：部署无特权一次即焚隔离沙箱，断死宿主环境变量并拦截内网 SSRF。",
  },
  {
    nodeId: "sec-06-resilience-chaos-release",
    pathId: "ai-security-scale",
    questNumber: 49,
    x: 180,
    y: 1055,
    landmark: "lighthouse",
    shortLabel: "熔断备降与灰度",
    storyWhy: "主厂商半夜抽风或 Agent 陷入工具死循环瞬间拖垮服务，全量直接发版也让人时刻捏把汗。",
    storyReward: "解锁「备降导航塔」：实现多厂商秒级熔断切航道、死循环掐断熔断器与 10% 影子灰度演练。",
  },
  {
    nodeId: "sec-05-finops-quota-ledger",
    pathId: "ai-security-scale",
    questNumber: 50,
    x: 350,
    y: 1295,
    landmark: "crystal",
    shortLabel: "FinOps 原子账本",
    storyWhy: "并发请求同时抢跑把余额刷成负数，没有按租户精确多退少补的账本根本没法做商业计费。",
    storyReward: "解锁「原子预扣账」：实行请求前原子预扣押金、结束后按实际 Token 精确多退少补结算。",
  },
  {
    nodeId: "sec-07-redteam-compliance",
    pathId: "ai-security-scale",
    questNumber: 51,
    x: 180,
    y: 1265,
    landmark: "castle",
    shortLabel: "红队攻防加冕",
    storyWhy: "上线前不知还藏着多少暗桩，出入口缺毫秒安检，发生安全合规审查时也拿不出钢印证据链。",
    storyReward: "解锁「创客领主玺」：打通自动化红队五维攻防扫雷、双向实时护栏与不可篡改合规黑匣子。",
  },
];

const CHAPTER_BY_PATH_ID: Readonly<Record<string, StoryChapterRegion>> = Object.fromEntries(
  STORY_CHAPTER_REGIONS.map((region) => [region.pathId, region]),
);

export const STORY_NODE_META: Readonly<Record<string, StoryNodeMeta>> = Object.fromEntries(
  STORY_NODE_METAS.map((meta) => [meta.nodeId, meta]),
);

export function getStoryChapterByPathId(pathId: string): StoryChapterRegion | undefined {
  return CHAPTER_BY_PATH_ID[pathId];
}

export function getStoryNodeMeta(nodeId: string): StoryNodeMeta | undefined {
  return STORY_NODE_META[nodeId];
}

interface RankTier {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
}

const RANK_TIERS: readonly RankTier[] = [
  { level: 1, title: "Lv.1 灵感学徒", minXp: 0, maxXp: 400 },
  { level: 2, title: "Lv.2 原型工匠", minXp: 400, maxXp: 1000 },
  { level: 3, title: "Lv.3 全栈见习", minXp: 1000, maxXp: 1800 },
  { level: 4, title: "Lv.4 工程指挥官", minXp: 1800, maxXp: 2700 },
  { level: 5, title: "Lv.5 多模态造物主", minXp: 2700, maxXp: 3600 },
  { level: 6, title: "Lv.6 记忆架构师", minXp: 3600, maxXp: 4500 },
  { level: 7, title: "Lv.7 AI 创客领主", minXp: 4500, maxXp: 5100 },
];

export function getAdventurerRank(
  completedCount: number,
  inProgressCount: number,
  totalCount: number,
): AdventurerRankInfo {
  const safeCompleted = Math.max(0, Math.floor(completedCount || 0));
  const safeInProgress = Math.max(0, Math.floor(inProgressCount || 0));
  const safeTotal = Math.max(0, Math.floor(totalCount || 0));
  const xp = safeCompleted * 100 + safeInProgress * 25;

  const topMaxXp = Math.max(4500, safeTotal * 100);
  if (xp >= 4500) {
    const span = Math.max(100, topMaxXp - 4500);
    const progressPercent =
      xp >= topMaxXp
        ? 100
        : Math.min(100, Math.max(0, Math.round(((xp - 4500) / span) * 100)));
    return {
      level: 7,
      title: "Lv.7 AI 创客领主",
      xp,
      nextLevelXp: topMaxXp,
      progressPercent,
    };
  }

  for (let i = RANK_TIERS.length - 2; i >= 0; i -= 1) {
    const tier = RANK_TIERS[i];
    if (xp >= tier.minXp) {
      const span = Math.max(1, tier.maxXp - tier.minXp);
      const progressPercent = Math.min(
        100,
        Math.max(0, Math.round(((xp - tier.minXp) / span) * 100)),
      );
      return {
        level: tier.level,
        title: tier.title,
        xp,
        nextLevelXp: tier.maxXp,
        progressPercent,
      };
    }
  }

  return {
    level: 1,
    title: "Lv.1 灵感学徒",
    xp,
    nextLevelXp: 400,
    progressPercent: 0,
  };
}
