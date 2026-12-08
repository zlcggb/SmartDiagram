# 设计与规划：`/diagram` 引入实验性第 9 引擎 `three_live`（基于 `google/three-live` 的 3D/AR 空间画布）

> **文档类型**：技术架构规划与分阶段落地设计（Design Doc & Execution Blueprint）  
> **适用范围**：`apps/web`（`/diagram` 模块）与 `apps/api-diagram`（LangGraph Harness 与异步导出）  
> **架构真相源**：[`smartdiagram_architecture.md`](../../smartdiagram_architecture.md) · [`docs/GOOGLE_THREE_LIVE_RESEARCH.md`](../GOOGLE_THREE_LIVE_RESEARCH.md) · [`docs/SMARTSLIDE_DESIGN_PIPELINE.md`](../SMARTSLIDE_DESIGN_PIPELINE.md) · [`docs/plans/2026-05-28-office-artifact-platform.md`](./2026-05-28-office-artifact-platform.md)  
> **规划日期**：2026-12-08  
> **当前状态**：待评审与前置决策（未开始编码）

---

## 1. 需求演进与产品定位

### 1.1 从 8 大 2D 引擎到第 9 引擎（3D 空间表达）的演进

当前 SmartDiagram `/diagram` 域已覆盖 **8 大类 2D 视觉与文档产物能力**（在 `apps/api-diagram/app/agents/catalog.py` 与 `apps/web/src/shared/lib/config/diagramAgents.ts` 中注册为 7 个可见图表引擎 + 1 个隐藏办公产物族，另有 `general` 兜底）：

| 序号 | `TaskType` | `EngineType` | 画布/渲染实现 | 定位与局限 |
|------|------------|--------------|---------------|-----------|
| 1 | `sketch` | `excalidraw` | `ExcalidrawCanvas` | 低保真手绘草图与白板讨论 |
| 2 | `document` | `mermaid` | `MermaidCanvas` | 时序图、UML、甘特图等文档标准图 |
| 3 | `flow` | `flow` | `FlowCanvas`（React Flow） | 节点编排与有向工作流 DAG |
| 4 | `mindmap` | `mindmap` | `MindmapCanvas`（Mind-Elixir） | 层级脑图与主题拆解 |
| 5 | `data_chart` | `charts` | `ChartsCanvas`（ECharts） | 定量统计图表与仪表盘 |
| 6 | `architecture` | `drawio` | `DrawioCanvas`（Draw.io iframe） | 平面系统架构与云基础设施拓扑 |
| 7 | `infographic` | `infographic` | `InfographicCanvas`（AntV Infographic） | 叙事信息图与 KPI 海报 |
| 8 | `html_email` / `web_report_html` | `html_email` / `web_report_html` | `ArtifactCanvas`（Office Artifact DSL） | 企业邮件与静态 HTML 网页分析稿（默认 `hidden`） |
| **9（新增实验）** | **`scene_3d`** | **`three_live`** | **`ThreeLiveCanvas`（`<three-live>` Web Component）** | **交互式 3D 空间场景、结构拆解与跨端 AR 资产** |

**核心痛点与第一性原理驱动**：
现有 8 类引擎均为**平面 2D 投影**。在涉及空间层次、立体装配关系、物理遮挡/透视、或移动端 AR 现场预览的业务场景中，2D 连线框图难以表达 Z 轴纵深、部件相对尺寸与可交互旋转视角；同时若直接引入重型专业 CAD/Blender 链路，又会背离 SmartDiagram “对话即生成、浏览器即看即改” 的轻量化初衷。

`google/three-live` 的出现恰好补齐这一空白：它将声明式/过程式 **Three.js 子集脚本** 作为轻量 IR（中间表示），在浏览器沙盒中实时 JIT 编译并渲染为 WebGL2 交互场景，且可通过同一份源码直接打包为标准 `.glb` / `.usdz` 资产或交由 `three-live-cli` 无头校验与光栅化渲染。

### 1.2 命名规范与取舍理由（`TaskType: "scene_3d"` ↔ `EngineType: "three_live"`）

沿用 SmartDiagram 现有「**`TaskType` 表达业务任务意图、`EngineType` 锁定具体渲染引擎**」的双层解耦模型（参考 `sketch`↔`excalidraw`、`document`↔`mermaid`、`data_chart`↔`charts`、`architecture`↔`drawio`）：

| 候选命名 | 评估结论 | 取舍理由 |
|----------|----------|----------|
| **`TaskType: "scene_3d"` ↔ `EngineType: "three_live"`** | **推荐采用** ✓ | 1. 遵循 snake_case 标识符规范（规避数字 `3d` 开头导致的环境变量/CSS/函数名不便）；<br>2. `scene_3d` 语义稳定，未来即使底层替换为 WebGPU 原生引擎也无需修改业务任务分类；<br>3. `three_live` 精准绑定 `google/three-live` 契约，避免与原生不安全的 `three` 主线程执行混淆。 |
| `TaskType: "3d"` ↔ `EngineType: "threejs"` | 不建议 | 1. `3d` 作为 key/变量前缀可读性差；<br>2. `threejs` 容易误导提示词输出依赖 `OrbitControls`/`GLTFLoader`/DOM 的任意主线程脚本，破坏沙盒边界。 |
| `TaskType: "spatial_3d"` ↔ `EngineType: "xr_live"` | 暂不作为首期 | `<xr-live>` 偏头显 6DoF WebXR 与空间锚点；SmartDiagram 首期面向桌面浏览器与移动 AR Quick Look，`<three-live>` 更贴合且与 `<xr-live>` 同源可扩展。 |

### 1.3 典型高频应用场景

1. **3D 系统架构拓扑与机房/集群立体视图**：
   - 将跨可用区部署、AI 推理 GPU 集群（机柜、交换机、NVLink 链路、存储池）、云边端三层立体拓扑映射到三维空间分层；
   - 支持用户鼠标悬停/点击机柜或服务网格节点（`meshclick` 事件），触发右侧对话或画布悬浮层局部追问调整（如“把推理节点集群扩容为 4 台并标红告警节点”）。
2. **硬件产品与工业装配爆炸图（Exploded View）**：
   - 适用于硬件制造/显示模组（箱体、电源盒、接收卡、灯板、面罩等）或机械设备结构拆解；
   - 强制模型为关键部件标注规范 `mesh.name` 与声明式 `mesh.userData.interactivity`（点击切换高亮、局部放大或爆炸位移），无需手写事件监听代码即可实现交互演示。
3. **立体空间教具与跨端 AR 导出**：
   - 联动 `/learn` AI 学习路径中的空间几何、向量变换、光学折射、机器人关节或芯片封装结构教学；
   - 支持一键导出 `.glb` / `.usdz` 资产，在 iOS Safari（AR Quick Look）与 Android（Scene Viewer）中直接投射到真实桌面环境。

---

## 2. 技术方案对比、权重评分与选用结论

针对在 `/diagram` 中落地 3D 生成能力的三种典型技术路线，结合 SmartDiagram 企业级安全边界（防 XSS/SSRF）、性能（KeepAlive 多模块内存）、改造与维护成本及跨端导出能力进行横向对比。

### 2.1 三方案对比分析

- **方案 A：原生 `three` 在主线程直接执行**
  - 前端直接安装 `three`，将 LLM 生成的 JS 代码通过 `new Function('THREE', 'scene', code)` 或动态 Blob URL 模块在主线程 Canvas 上执行。
  - **致命短板**：模型生成的任意 JS 与应用共享主线程 `window`、`document`、`localStorage` 及认证 Cookie/Bearer Token，存在严重 **XSS 与凭证窃取风险**；缺乏 `Three-Live` 内置的多边形/执行步数硬配额，死循环 `while(true)` 可直接卡死整个 SPA；`.usdz` 导出与空间 Linter 需全部自研。
- **方案 B：`google/three-live` Web Component (`<three-live>`) + 沙盒执行 + 可选 `three-live-cli` 质检（实验开关门控）**
  - 前端懒加载本地打包的 `three-live`（`<three-live allow-client-scripts>`），由组件内置的安全沙盒（Web Worker / 隔离 iframe，剥离 `fetch`、`WebSocket`、`dynamic import` 等网络与 DOM 原语）运行 LLM 生成的受限 Three.js 脚本；后端通过 `ENABLE_THREE_LIVE_CANVAS` 与前端 `VITE_ENABLE_THREE_LIVE_CANVAS` 双重门控；Phase B 引入 `three-live-cli` 无头 Rust 光栅化做 4 视图质检与 `.glb`/`.usdz` 资产编译。
  - **综合优势**：原生对齐 SmartDiagram 的“代码即产物 + 确定性校验 + 沙盒预览”范式，零 GPU 服务端成本即可在端侧实时交互，同时具备企业级可审计、可校验、可跨端导出的演进空间。
- **方案 C：纯服务端云渲染视频或静态 GLB 产物**
  - 后端接收到需求后，调用 Blender / Headless Chromium / Rust 渲染器离线生成静态 `.glb` 或 MP4 视频返回前端 `<model-viewer>` / `<video>` 播放。
  - **短板**：首帧延迟高（5~30 秒级），完全破坏 SmartDiagram 流式 SSE 体验；视频无法任意旋转和 `meshclick` 点击局部部件做多轮对话编辑；服务端 CPU/GPU 算力开销随并发线性暴涨。

### 2.2 加权评分对比表

| 评估维度 | 权重 | 方案 A：原生 `three` 主线程执行 | 方案 B：`three-live` 沙盒 + CLI 质检（实验开关） | 方案 C：纯服务端渲染视频 / 静态 GLB |
|----------|------|----------------------------------|--------------------------------------------------|-------------------------------------|
| **安全性（防 XSS / SSRF / 死循环）** | **25%** | 2 / 10（主线程共享权限，风险高） | **9 / 10**（Worker/iframe 沙盒 + 静态校验 + 配额上限） | 8 / 10（服务端隔离渲染，但无端侧脚本交互） |
| **交互性与多轮局部编辑** | **20%** | 8 / 10（完全可控但事件协议需自研） | **9 / 10**（原生 `camera-controls`、`meshclick` 与 `KHR_interactivity`） | 3 / 10（视频无交互；静态 GLB 难反推源码精修） |
| **性能与端侧流式体验** | **20%** | 8 / 10（主线程执行易阻塞 UI） | **8.5 / 10**（Worker 隔离 + WebGL2 + 后台挂起释放） | 5 / 10（需等待服务端渲染队列，SSE 割裂） |
| **跨端导出（`.js` / PNG / GLB / USDZ）** | **20%** | 4 / 10（仅 `GLTFExporter`，缺 USDZ/多视图） | **9.5 / 10**（源码 `.js` + 一键 `.glb`/`.usdz` + CLI 4 视图 PNG） | 7 / 10（天然有产成品，但缺少可再编辑源码） |
| **工程改造成本与复用度** | **15%** | 6 / 10（需自建沙盒、导出、Linter） | **8.5 / 10**（无缝接入现有 LangGraph Harness 与 `CanvasPanel`） | 4 / 10（需重资产渲染集群与任务调度改造） |
| **加权总分（满分 10）** | **100%** | **5.40** | **8.95** ✓ | **5.55** |

### 2.3 选用结论

**采用方案 B**，并以**双重实验特性开关（Feature Flag）**保护现有生产链路：
- 前端环境变量：`VITE_ENABLE_THREE_LIVE_CANVAS`（默认 `false`）；
- 后端环境变量：`ENABLE_THREE_LIVE_CANVAS`（默认 `false`）。

当开关关闭时，`three_live` 在 `router.py`（动态隐藏引擎集合）和 `diagramAgents.ts`（`hidden: true`）中保持静默，不改变任何现有 2D 图表的路由优先级、首屏包体积与用户认知；仅保留历史版本兼容性以防回放报错。当开关开启时，作为实验性第 9 引擎向内测或指定租户开放。

---

## 3. 端到端系统架构与安全拦截顺序

### 3.1 系统全链路架构与双轮质检流程

```mermaid
flowchart TB
    subgraph FE["apps/web 前端工作台 (/diagram)"]
        UI["ChatPanel (@3d/@three-live & 开关门控)"]
        SSE["SSE Consumer (ChatPanel.tsx)"]
        CP["CanvasPanel.tsx (lazy 挂载)"]
        TLC["ThreeLiveCanvas.tsx (three-live allow-client-scripts)"]
        KA["KeepAliveWorkspace (失活暂停渲染)"]
        EB["ExportButton.tsx (.js / PNG / GLB / USDZ)"]
    end

    subgraph GW["网关与安全前置 (apps/api-diagram routes.py)"]
        AUTH["1. 身份认证 require_request_identity"]
        QUOTA["2. 访客/租户/用户配额守卫"]
        GUARD["3. RuntimeGuard (速率/Token/LoopGuard)"]
    end

    subgraph LG["LangGraph Agent Harness (orchestrator.py)"]
        RT["router.py (开关检查 + @tag + 关键词 + LLM)"]
        PL["planner_agent.py"]
        KN["knowledge_agent.py"]
        AG["three_live_agent.py (design_concept + code)"]
        DS["design_agent.py (剥离围栏 + 视角/照明默认注入)"]
        VL["validator_agent.py (静态 AST 安全扫描 + Phase B CLI validate)"]
        RP["repair_agent.py (确定性修复 / Phase B 4视图 VLM 二轮修复)"]
        CS["consistency_agent.py"]
        EX["export_agent.py"]
    end

    subgraph EXP["持久化与异步导出服务"]
        DB["diagram_persistence_service.py (Diagram / DiagramVersion)"]
        EJS["export_job_service.py + three_live_cli_service.py"]
        OBJ["对象存储 (Local / S3 / R2)"]
    end

    UI -->|POST /api/chat/stream| AUTH
    AUTH --> QUOTA --> GUARD --> RT
    RT --> PL --> KN --> AG --> DS --> VL --> RP --> CS --> EX
    EX -->|SSE: design/code/validation/diagram_saved| SSE
    SSE --> CP --> TLC
    KA -.->|失活信号暂停动画| TLC
    TLC -->|meshclick 选中部件| UI
    EX --> DB
    EB -->|sync / queued| EJS --> OBJ
```

### 3.2 安全拦截与可选 Phase B 视觉闭环修复时序

借鉴 `docs/SMARTSLIDE_DESIGN_PIPELINE.md` 的**「确定性归一化 → 严格安全/Schema 门禁 → 携带精确诊断源码的二轮定向修复 → 仅通过门禁后落库」**范式，设计拦截顺序如下：

```mermaid
sequenceDiagram
    actor User as 用户
    participant Web as 前端 ChatPanel / ThreeLiveCanvas
    participant API as FastAPI routes.py (SSE)
    participant Agent as three_live_agent
    participant Guard as Static Safety + CLI Validate
    participant VLM as 4-View CPU Render + VLM Check
    participant DB as PostgreSQL (DiagramVersion)

    User->>Web: 输入 "@3d 装配爆炸图" 或自然语言请求
    Web->>API: POST /api/chat/stream
    API->>API: 1. 认证/访客限流/租户预算拦截 (429/402/413)
    API->>Agent: 2. Router -> Planner -> Knowledge -> three_live_agent
    Agent-->>API: 流式输出 design_concept + code (JS 脚本)
    Note over API: StreamingTagParser 对 three_live 跳过 JSON element 抽取
    API->>Guard: 3. 静态安全扫描 (禁用 eval/fetch/DOM/网络)
    alt 静态安全扫描命中黑名单 (高危拦截)
        Guard-->>API: validation.ok = false (不可自动绕过)
        API-->>Web: 推送 validation 错误 + 阻断沙盒执行
    else 静态安全通过 (Phase B 可选开启 CLI 质检)
        Guard->>VLM: 4. three-live-cli validate --json & render --view=quad
        alt 检出 TL1xx-TL4xx 错误或 VLM 判定穿模/浮空/偏心 (未重试)
            VLM->>Agent: 5. 二轮定向修复 (附上一版源码 + 问题清单 + 4视图描述)
            Agent-->>Guard: 输出修复后源码 (最多 1 轮重试)
        end
        Guard-->>API: 6. 门禁通过 -> emit code_complete & validation
        API->>DB: 7. 持久化 DiagramVersion (engine_type="three_live")
        API-->>Web: 8. 前端懒加载 ThreeLiveCanvas，在 Worker 沙盒中安全渲染
    end
```

---

### 3.3 后端 LangGraph 全链路设计（`apps/api-diagram`）

#### 1. 目录与特性开关配置（`config.py` & `catalog.py`）
- **`apps/api-diagram/app/core/config.py`**：新增配置项：
  - `ENABLE_THREE_LIVE_CANVAS: bool = os.getenv("ENABLE_THREE_LIVE_CANVAS", "false").lower() == "true"`
  - `THREE_LIVE_CLI_ENABLED: bool = os.getenv("THREE_LIVE_CLI_ENABLED", "false").lower() == "true"`（Phase B 控制是否启用无头 `three-live-cli` 质检）
  - `THREE_LIVE_VLM_CHECK_ENABLED: bool = os.getenv("THREE_LIVE_VLM_CHECK_ENABLED", "false").lower() == "true"`（Phase B 控制 4 视图 VLM 审校）
  - `THREE_LIVE_CLI_TIMEOUT_SECONDS: int = int(os.getenv("THREE_LIVE_CLI_TIMEOUT_SECONDS", "15"))`
  - `LLM_THREE_LIVE_REQUEST_TIMEOUT_SECONDS: int = int(os.getenv("LLM_THREE_LIVE_REQUEST_TIMEOUT_SECONDS", "120"))`
- **`apps/api-diagram/app/agents/catalog.py`**：
  - `TaskType` 增加 `"scene_3d"`；`EngineType` 增加 `"three_live"`；`TASK_TO_ENGINE` 新增 `"scene_3d": "three_live"`。
- **`apps/api-diagram/app/artifacts/catalog.py`**：
  - 新增 `SCENE_3D_ENGINE_TYPES = {"three_live"}`；
  - `ARTIFACT_TYPES` 注册 `"three_live"` 条目：`"family": "scene_3d"`（或兼容期使 `is_diagram_artifact("three_live")` 为真以复用历史与权限体系，同时在 `metadata_json.artifact_family` 明确标注 `"scene_3d"`，详见 §7 待确认决策）；
  - `default_exports_for_engine("three_live")` 返回 `["js", "png", "json"]`（Phase A）→ `["js", "glb", "usdz", "png", "json"]`（Phase B）。

#### 2. 路由识别与开关门控（`router.py` & `orchestrator.py`）
- **`apps/api-diagram/app/agents/router.py`**：
  - `ENGINE_DESCRIPTIONS["three_live"]`：描述为“适用 3D 系统拓扑、立体硬件装配爆炸图、立体空间教具与 AR 导出资产；输出受控 Three.js 场景脚本”。
  - 动态隐藏机制：在 `detect_task_from_keywords`、`router_node` 的 `@tag` 循环与 LLM 分类 `visible_engine_keys` 中，动态合并 `hidden_engines = set(HIDDEN_ROUTER_ENGINES) | (set() if settings.ENABLE_THREE_LIVE_CANVAS else {"three_live"})`。**未开启开关时绝不误路由至 `three_live`**（即使已有历史会话带 `current_engine == "three_live"`，也会按降级提示或显式拦截）。
  - `TASK_ROUTING_HINTS["scene_3d"]`：`["3d场景", "三维场景", "3d架构", "三维拓扑", "爆炸图", "装配图", "立体模型", "3d模型", "three.js", "three-live", "usdz", "glb", "ar预览", "exploded view", "3d topology"]`。
  - `EXPLICIT_MAPPINGS`：新增 `"@3d": "three_live"`, `"@three-live": "three_live"`, `"@three_live": "three_live"`, `"@scene_3d": "three_live"`。
  - `route_decision` 新增 `"three_live": "three_live_agent"`。
- **`apps/api-diagram/app/agents/orchestrator.py`**：
  - 注册节点 `workflow.add_node("three_live_agent", three_live_agent_node)`；
  - `knowledge_agent` 条件边与下游汇总边 `for agent in [..., "three_live_agent"]: workflow.add_edge(agent, "design_agent")` 完整接入现有 9 节点 Harness（`planner` → `knowledge` → `three_live_agent` → `design_agent` → `validator_agent` → `repair_agent` → `consistency_agent` → `export_agent`）。

#### 3. `three_live_agent.py` Prompt 强约束契约
新建 `apps/api-diagram/app/agents/three_live_agent.py`，其 `SYSTEM_PROMPT` 必须包含以下不可协商契约：
1. **严格输出标签协议**：仅输出 `<design_concept>`（1~3 句空间构图、视角与部件布局说明）和 `<code>`（纯 JavaScript 语句，**禁止包裹 ```javascript 或 HTML 标签**）。
2. **沙盒 API 白名单与着色/动画边界**：
   - 脚本运行在受限 `<script type="text/three">` 沙盒中（Web 端默认 `sandbox="worker"` + opaque-origin iframe + `connect-src 'none'` + 原型链冻结 + 3,000ms 硬看门狗熔断），全局仅注入受控的 `THREE` 与 `scene`；
   - **绝对禁止**：`import` / `export` / `require`、`window` / `document` / `globalThis` / `self`、`fetch` / `XMLHttpRequest` / `WebSocket` / `navigator`、`eval` / `Function` / `setTimeout` / `setInterval`、`WebGLRenderer` 手工实例化、`requestAnimationFrame` 手动循环、`EffectComposer`、以及外部纹理/模型 URL 加载（一律通过程序化几何体 `BoxGeometry`/`CylinderGeometry`/`SphereGeometry`/`TubeGeometry`/`ExtrudeGeometry`/`LatheGeometry`/`Group` 与 PBR 材质构建）；
   - **动画与着色器契约**：连续帧动画统一通过 `scene.userData.animate = (t) => { ... }` 声明；禁用自定义 GLSL `ShaderMaterial`/`RawShaderMaterial`（编译器会降级为 `MeshStandardMaterial`），进阶着色效应仅允许免循环的 TSL `THREE.MeshStandardNodeMaterial`；
   - **硬性几何配额**：单场景严控在 **1,000 meshes / 100,000 顶点 / 300,000 索引 / 16 张纹理（≤2048×2048）** 以内。
3. **空间坐标系与构图硬规则**：
   - 右手坐标系（Y 轴朝上，米为单位），主场景包围盒中心建议贴合原点且底面落地 `y >= 0`（防止飘浮）；
   - 必须构建基础三点照明或半球光 + 方向光（`AmbientLight` / `HemisphereLight` + `DirectionalLight` 含阴影），避免全黑材质；
   - 禁止纯透明无边界嵌套、禁止无间隔重合产生 Z-fighting 闪烁。
4. **强制交互与部件语义声明（`mesh.name` + `mesh.userData.interactivity`）**：
   - 每个有意义的逻辑部件（如服务器机柜 `rack_gateway`、齿轮组件 `gear_primary`）必须设置可读、唯一的 `mesh.name`（ASCII 下划线命名，如 `api_gateway_rack`）；
   - 关键交互部件必须附带声明式交互规范 `mesh.userData.interactivity`，确保点击反馈在 Web 与未来跨端 AR 中一致：
     ```javascript
     part.name = "core_gateway_node";
     part.userData.interactivity = {
       label: "API 网关集群",
       role: "gateway",
       onSelect: [
         { action: "cycleMaterialColor", colors: [[0.22, 0.74, 0.97, 1.0], [0.96, 0.62, 0.04, 1.0]], duration: 0.25 },
         { action: "toggleTransform", property: "scale", from: [1, 1, 1], to: [1.12, 1.12, 1.12], duration: 0.2 }
       ]
     };
     ```
5. **增量编辑模式（`<existing_code>`）**：检测到 `<existing_code>` 或指定部件（如 `[selected_mesh: rack_03]`）时，保留其余场景结构与坐标系基准，仅修改用户指定的部件、材质、布局或交互参数，输出完整可运行的 `<code>` 脚本。

#### 4. `StreamingTagParser` 适配与安全确定性校验
- **`apps/api-diagram/app/api/routes.py`**：
  - **关键发现（已有实现隐患）**：`StreamingTagParser.__init__` 第 87 行 `self.code_delimiters = ["<code>", "```json", "```xml", "```mermaid", "```"]`，且第 308/326 行会对 `<code>` 内容调用 `_extract_objects()` 提取 JSON 发射 `{"type": "element"}` 事件。当 `three_live` 代码中包含 `mesh.userData.interactivity = { "onSelect": [...] }` 时，会误触发 `element` 事件，导致前端 `ChatPanel.tsx` 误显示“正在绘制第 N 个元素”；此外若模型误输出 ` ```javascript `，第 207 行仅切掉 `"```"` 会导致首行残留 `"javascript\n"`。
  - **改造方案**：
    1. `code_delimiters` 增加 `"```javascript"`, `"```js"`（按长度降序或置于 `"```"` 之前）；
    2. 为 `StreamingTagParser` 增加 `extract_json_elements: bool = True`（或根据路由后的 `current_engine_name` 动态关闭，仅 `excalidraw` 开启 `_extract_objects()`），从根本上避免非 JSON 引擎误推 `element` 事件并降低流式 CPU 开销；
    3. `normalize_generated_code("three_live", content)` 剥离残留围栏（```js / ```javascript）与首尾空白。
- **`apps/api-diagram/app/services/output_validation.py`（核心安全防线）**：
  - 新增 `_validate_three_live(content: str)`：
    1. 非空与最大长度配额检查（如 > 48KB 警告 / > 128KB 报错，防止超长生成）；
    2. **静态安全黑名单扫描**（AST 或词法+正则多层检查，命中即 `ok = False` 且 `repairable = False` 阻断运行）：
       - 禁用导入与动态加载：`\bimport\s*\(`, `^\s*import\s+`, `\brequire\s*\(`；
       - 禁用网络/SSRF 原语：`\b(fetch|XMLHttpRequest|WebSocket|EventSource|navigator\.sendBeacon)\b`；
       - 禁用 DOM/全局逃逸：`\b(window|document|globalThis|self|parent|top|localStorage|sessionStorage|indexedDB|cookie)\b`；
       - 禁用元编程与危险执行：`\b(eval|Function|setTimeout|setInterval|Proxy|Reflect\.construct)\b`、`__proto__`、`constructor\s*\[\s*['"]constructor['"]\s*\]`；
    3. **基础场景契约检查（Warning/Error）**：检查是否存在 `scene.add`、`THREE.` 构造调用、以及是否存在光照节点（无光照给出 warning，可在 `design_agent` 注入默认光照）和 `mesh.name`/`userData.interactivity` 覆盖检查；
    4. **Phase B 集成**：当 `settings.THREE_LIVE_CLI_ENABLED` 为真时，调用 `three_live_cli_service.validate_scene(content)`，解析 `--json` 输出的 `TL1xx–TL4xx` 错误列表并写入 `ValidationResult`。
- **`apps/api-diagram/app/agents/design_agent.py` & `apps/api-diagram/app/services/output_repair.py`**：
  - `output_repair.py`：`CODE_FENCE_RE` 扩展 `js|javascript`，新增 `_repair_three_live`（剥离 Markdown 围栏、移除前置说明注释/HTML `<script>` 包裹标签）。**安全红线**：若 `output_validation.py` 检出安全黑名单违规，绝对不尝试正则“洗白”高危代码，而是保持 `ok = False` 阻断前端执行。
  - `design_agent.py`：若检测到有效场景脚本缺失基础光源（无 `Light` 关键字），确定性前置注入一段标准的三点安全光（`HemisphereLight` + `DirectionalLight`），保障首次渲染即可见。

---

### 3.4 Phase B 可选质量门禁与视觉自检链路（借鉴 SmartSlide 范式）

对照 `docs/SMARTSLIDE_DESIGN_PIPELINE.md` §3 和 §8.2 的双轮质量门禁架构，为 3D 引擎建立**「静态空间规则门禁 + CPU 4 视图光栅化 VLM 视觉质检」**：

1. **CLI 静态配额与空间检查（`three-live-cli validate --json`）**：
   - 在隔离临时目录（无网、只读挂载、15s 超时强杀）运行 `three-live-cli validate scene.js --json`；
   - 拦截顶点/DrawCall 超预算、未定义 Three.js 类、`TL1xx–TL4xx` 空间问题（视锥外裁切、悬空未落地、零缩放或自相交告警）。
2. **4 视图无头渲染与 VLM 视觉自检（`three-live-cli render`）**：
   - 运行 `three-live-cli render scene.js -o quad.png --view=quad --grid --annotations`；
   - 利用 `three-live-cli` 内置的纯 Rust CPU 光栅化生成包含「主透视视角 + 前/右正交视图 + 俯视图 + 1m 网格与 AABB 标注」的 4 宫格快照（服务端无需安装 GPU 驱动或拉起浏览器）；
   - 将 `quad.png` 以 Base64 图像形式通过现有 `create_llm_for_agent` 多模态能力送入 VLM 审校，重点检查：
     - **穿模（Clipping/Interpenetration）**：建筑墙体/硬件部件是否互相穿透；
     - **浮空或断链（Floating/Disconnected）**：连接线、底座或层级节点是否与参考平面/父节点脱节；
     - **视角偏移或遮挡（Framing/Occlusion）**：主主体是否偏出视口、文字/关键结构是否被前面物体完全遮挡。
3. **二轮定向修复（Max 1~2 Rounds）**：
   - 与 SmartSlide 保持一致：只有当 `validate` 或 VLM 返回阻断级问题且尚未重试时，触发定向修复节点；请求上下文同时携带**上一轮候选源码 + 精确 `TLxxx` 错误码与部件名称 + VLM 视觉问题描述**（而不是空泛地要求“重新生成”）；
   - 若二轮仍不通过，不覆写用户现有正常版本，前端展示结构化问题清单并提供“仍以源码查看 / 手工微调”的逃生路径。

---

### 3.5 前端实验画布链路（`apps/web`）

1. **懒加载与入口路由（`CanvasPanel.tsx` & `diagramAgents.ts`）**：
   - `apps/web/src/shared/lib/config/diagramAgents.ts` 读取 `import.meta.env.VITE_ENABLE_THREE_LIVE_CANVAS === 'true'`；
   - 新增 `id: 'three_live'`, `taskType: 'scene_3d'`, `prefix: '@three-live '`, `hidden: !ENABLE_THREE_LIVE_CANVAS`；
   - `CanvasPanel.tsx` 通过 `const ThreeLiveCanvas = lazy(() => import('@/features/diagram/ui/ThreeLiveCanvas'))` 按需加载，避免 2D 用户首屏加载 WebGL 运行时；在 `renderCanvas()` 的 `switch (canvasEngine)` 中增加 `case 'three_live'`。
   - **开关关闭下的历史记录兜底**：若用户打开开启开关时生成的历史 `three_live` 作品但当前开关关闭，在 `ThreeLiveCanvas` 或 `CanvasPanel` 展示只读源码视图及“当前环境未开启 3D 实验画布（`VITE_ENABLE_THREE_LIVE_CANVAS`）”提示，避免落入无意义的普通文本展示或报错。

2. **沙盒隔离策略与 `allow-client-scripts`**：
   - `ThreeLiveCanvas.tsx` 挂载 `<three-live>` 自定义元素，并按当前安全模型配置属性（如 `allow-client-scripts`、`camera-controls`、`shadow-intensity="0.7"`、`shadow-softness="0.8"`）；
   - 场景脚本仅在通过后端 `validation.ok` 门禁（前端同时做二次轻量安全正则防篡改检查，防止手动篡改或历史脏数据绕过）后，以安全受控的 `<script type="text/three">` 或内部脚本接口注入 `<three-live>` 内置 Worker 沙盒执行；
   - 严禁在主页面通过 `dangerouslySetInnerHTML` 或 `new Function` 执行任意代码；如需更强浏览器级隔离，可预留隔离 `<iframe sandbox="allow-scripts">` 容器模式作为高安全等级租户的可选配置。

3. **React 19 自定义元素事件绑定与 TypeScript 声明**：
   - **React 19 兼容性与实测版本**：注——旧文档（如 `smartdiagram_architecture.md` §10 及 `GOOGLE_THREE_LIVE_RESEARCH.md`）曾按 React 18 记述，但经核实当前 `apps/web/package.json` 已实际升级为 **`react@^19.2.4` / `react-dom@^19.2.4`**，且 `apps/web/tsconfig.app.json` 启用了 `"strict": true`、`"verbatimModuleSyntax": true`、`"erasableSyntaxOnly": true`。
   - **TypeScript `JSX.IntrinsicElements` 扩展**（新建 `apps/web/src/types/three-live.d.ts`）：
     基于 `@types/react@^19.2.14` 源码中 `declare namespace React { namespace JSX { interface IntrinsicElements } }` 结构进行模块扩充，声明 `<three-live>` 元素及其属性（`allow-client-scripts`、`camera-controls`、`auto-rotate`、`shadow-intensity` 等）：
     ```ts
     import type { DetailedHTMLProps, HTMLAttributes } from 'react';

     export interface ThreeLiveMeshClickDetail {
       meshName?: string;
       position?: [number, number, number];
       userData?: Record<string, unknown>;
     }

     export interface ThreeLiveElement extends HTMLElement {
       // 实施前根据实际锁定的 three-live 包版本 d.ts 对齐实例方法签名
       activateAR?: () => Promise<void>;
       pauseRendering?: () => void;
       resumeRendering?: () => void;
     }

     declare module 'react' {
       namespace JSX {
         interface IntrinsicElements {
           'three-live': DetailedHTMLProps<
             HTMLAttributes<ThreeLiveElement> & {
               'allow-client-scripts'?: boolean | '';
               'camera-controls'?: boolean | '';
               'auto-rotate'?: boolean | '';
               'shadow-intensity'?: string | number;
               'shadow-softness'?: string | number;
               src?: string;
               poster?: string;
             },
             ThreeLiveElement
           >;
         }
       }
     }
     ```
   - **React 19 事件绑定规避坑点**：尽管 React 19 支持直接向 Custom Elements 传递 `on<Event>`，但 React 按大小写敏感映射（如 `onmeshclick` 对应 `meshclick` 而非 `onMeshClick`），且自定义事件细节依赖 `CustomEvent.detail`。为消除框架版本差异并保持类型清晰，规划统一在 `useEffect` 中通过 `viewerRef.current?.addEventListener('meshclick', handleMeshClick)` 显式绑定并清理监听器。
   - **点击部件联动局部编辑**：捕获 `meshclick` 后，读取 `event.detail?.meshName`，更新 `chatStore.setSelectedNode({ id: meshName, text: displayLabel, type: 'three_live' })`，复用 `CanvasPanel.tsx` 中已有的 `AINodeOptimizeOverlay` 悬浮条，发送 `@three-live 对部件「{text}」(mesh: {id}) 进行如下优化：{instruction}`。

4. **`webglcontextlost` 恢复与资源回收**：
   - 在 `ThreeLiveCanvas.tsx` 中监听目标 WebGL `<canvas>`（包括组件容器捕获或 ShadowRoot 内部查询）的 `webglcontextlost`（调用 `event.preventDefault()` 阻止永久失效）和 `webglcontextrestored` 事件；
   - 丢失上下文时展示带“重新初始化 3D 视口”按钮的降级遮罩，点击后递增内部 `viewportEpoch` key 触发干净重建，并联动 `chatStore.canvasRenderRevision` 重绘当前 `canvasCode`；
   - 组件卸载或 `canvasCode` 变更切换时，确保清理旧脚本节点与事件监听，触发 WebGL 资源释放，防止连续切图触达浏览器 WebGL 上下文数量上限（通常 8~16 个）。

5. **暗/亮主题背景同步（`canvasMode`）**：
   - 参考 `ChartsCanvas.tsx` 对 `useChatStore().canvasMode` 的订阅，实时同步 3D 视口外框背景（`light`: `#f8fafc` 浅灰渐变棚拍背景；`dark`: `#020617` 深空暗背景）及可选内部地面/环境光参数；同时在工具栏提供局部“源码预览 / 重置视角 / 开关自动旋转”小控件。

6. **接入 `KeepAliveWorkspace` 后台暂停渲染循环**：
   - 核查 `apps/web/src/shared/ui/shell/KeepAliveOutlet.tsx` 当前机制：当用户从 `/diagram` 切往 `/ppt`、`/video` 等模块时，`FrozenModuleWindow` 将容器设为 `display: none` 并向 `<video>`/`<audio>` 调用 `.pause()`，切回时触发 `window.dispatchEvent(new Event("resize"))`。
   - 为避免隐藏的 3D 画布在后台持续运行 `requestAnimationFrame` 和 `auto-rotate` 占用 GPU 与电量：
     - 扩展 `KeepAliveOutlet.tsx`：在 `isActive` 状态切换时，向容器内或 `window` 派发自定义生命周期事件（如 `smartdiagram:module-active` 携带 `{ modulePath, active }`）；
     - `ThreeLiveCanvas.tsx` 同时监听三路信号（`smartdiagram:module-active`、`document.visibilitychange`、以及容器 `ResizeObserver` 宽高为 0）：失活时暂停 `auto-rotate` 与内部渲染循环（调用组件暂停 API 或移除 `auto-rotate` 并切换渲染挂起状态），恢复激活时恢复渲染并触发一次视口尺寸重校准。

---

### 3.6 导出与资产联动（`ExportButton.tsx` & `export_job_service.py`）

结合现有双轨导出体系（无持久化 ID 时走前端 `exportLocal`，存在 `canvasDiagramId && canvasDiagramVersionId` 时走后端 `/api/diagrams/{id}/versions/{vid}/exports`），规划 3D 资产导出矩阵：

| 导出格式 | Phase A（最小闭环） | Phase B（CLI 与异步导出完善） | 权限 Scope & 确认策略 | 说明 |
|----------|---------------------|-------------------------------|----------------------|------|
| **`.js`（场景源码）** | **前端本地下载 + 后端同步导出** | 同左 | `export:basic`（免人审） | 直接导出规范化后的 Three.js 场景脚本，MIME `text/javascript;charset=utf-8` |
| **`.json`（资产元数据包）** | **复用后端 `render_json`** | 同左 | `export:basic`（免人审） | 包含 `code`、`design_concept`、`validation` 元数据 |
| **`.png`（场景截图 / 4 视图）** | **前端单帧 Canvas 快照下载**（需处理 WebGL `toBlob` 帧截取） | **后端 `three-live-cli render --view=quad` 异步队列生成 4 视图 PNG** | `export:basic` / 异步 `queued` | 后端异步渲染存入 `ExportAsset` 与对象存储（Local/S3/R2） |
| **`.glb`（标准 glTF 二进制）** | 暂不放开或仅实验按钮 | **后端 `three-live-cli convert` 异步导出 + 客户端内存打包回退** | 建议 `export:3d`（或归入 `export:basic`，见 §7） | 供 Blender/Unity/Android Scene Viewer 打开 |
| **`.usdz`（Apple 空间资产）** | 暂不放开 | **后端 `three-live-cli convert` 异步导出 + 签名 URL 下载** | 建议 `export:3d` / 大资产可选人工确认 | 供 iOS/visionOS Safari 直接唤起 AR Quick Look |

**前端 `ExportButton.tsx` 改造点**：
- `ExportFormat` 扩展 `'js' | 'glb' | 'usdz'`，`LocalExportFormat` 扩展 `'js'`（Phase A）及可选 `'glb'`；
- 当 `canvasEngine === 'three_live'` 时，下拉菜单按开关与版本状态动态呈现：`源码 (.js)`、`截图 (.png)`、以及版本化/Phase B 后的 `3D 模型 (.glb)`、`AR 资产 (.usdz)`、`元数据包 (.json)`；隐藏不适用的 `SVG` / `PPTX` / `HTML` 选项。

**后端 `export_job_service.py` & `export_renderers.py` 对接**：
- `export_agent.py`：`FAST_FORMATS` 加入 `"js"`；`BACKGROUND_FORMATS` 加入 `"glb"`, `"usdz"`（大资产编译默认走 `recommended_mode = "queued"`，避免阻塞 HTTP 工作线程）；
- `routes_exports.py`：现有第 88 行仅校验 `is_office_artifact`，建议同步对 `three_live` 校验 `export_format in default_exports_for_engine("three_live")`，避免用户对 3D 资产请求不支持的 `svg`/`pptx`；
- `export_renderers.py`：`render_export` 新增 `"js"`、`"glb"`、`"usdz"` 分发分支，以及在 `render_png` 对 `version.engine_type == "three_live"` 时调用 `three_live_cli_service.render_png(...)` 替换当前通用的 Pillow 纯文本代码截图！

---

## 4. 精确文件改动定位表

> 以下路径及符号名均已逐一对照当前仓库源码核验无误，可直接作为后续实施任务拆解依据（标 `🆕` 为新建文件，其余为现有文件增量修改）。

### 4.1 后端（`apps/api-diagram`）

| 序号 | 文件路径 | 关键影响符号 | 改动摘要 | 阶段 |
|------|----------|--------------|----------|------|
| 1 | `apps/api-diagram/app/core/config.py` | `Settings` | 新增 `ENABLE_THREE_LIVE_CANVAS`、`THREE_LIVE_CLI_ENABLED`、`THREE_LIVE_VLM_CHECK_ENABLED`、`THREE_LIVE_CLI_TIMEOUT_SECONDS`、`LLM_THREE_LIVE_REQUEST_TIMEOUT_SECONDS` | Phase A/B |
| 2 | `apps/api-diagram/app/core/llm.py` | `AGENT_MODEL_ROUTING`, `create_llm_for_agent` | 新增 `"three_live"` 模型路由条目（`MODEL_ROUTE_THREE_LIVE`）及专属超时时间支持 | Phase A |
| 3 | `apps/api-diagram/app/agents/catalog.py` | `TaskType`, `EngineType`, `TASK_TO_ENGINE`, `ENGINE_TO_TASK` | 注册 `"scene_3d"` ↔ `"three_live"` | Phase A |
| 4 | `apps/api-diagram/app/artifacts/catalog.py` | `DIAGRAM_ENGINE_TYPES`, `ARTIFACT_TYPES`, `artifact_family_for_engine`, `default_exports_for_engine` | 注册 `three_live` 产物规格与默认导出列表（`["js","png","json"]` → 扩展 `"glb","usdz"`） | Phase A/B |
| 5 | `apps/api-diagram/app/agents/router.py` | `ENGINE_DESCRIPTIONS`, `HIDDEN_ROUTER_ENGINES`, `TASK_ROUTING_HINTS`, `EXPLICIT_MAPPINGS`, `router_node`, `route_decision` | 新增 `@3d`/`@three-live`、关键词与动态开关门控；映射 `"three_live": "three_live_agent"` | Phase A |
| 6 | 🆕 `apps/api-diagram/app/agents/three_live_agent.py` | `SYSTEM_PROMPT`, `three_live_agent_node` | 编写受控 `THREE`/`scene`、`userData.interactivity` 约束与增量编辑/修复能力 | Phase A/B |
| 7 | `apps/api-diagram/app/agents/orchestrator.py` | `workflow`, `graph` | 接入 `three_live_agent` 节点及条件边、下游汇聚到 `design_agent` | Phase A |
| 8 | `apps/api-diagram/app/agents/planner_agent.py` | `ENGINE_OUTPUT_CONTRACTS`, `_build_subtasks` | 新增 `"three_live"` 输出契约（`three_live_script`）与质量门禁声明 | Phase A |
| 9 | `apps/api-diagram/app/agents/design_agent.py` | `optimize_diagram_design` | 新增 `_optimize_three_live`（剥离 Markdown 围栏、缺失基础光照时补全默认三点光） | Phase A |
| 10 | `apps/api-diagram/app/services/agent_runtime.py` | `ENGINE_LABELS`, `build_default_execution_plan` | 新增 `"three_live": "3D 空间场景 (Three-Live)"` | Phase A |
| 11 | `apps/api-diagram/app/services/output_validation.py` | `validate_output` | 新增 `_validate_three_live`（AST/正则安全黑名单扫描 + 配额上限 + Phase B CLI 校验） | Phase A/B |
| 12 | `apps/api-diagram/app/services/output_repair.py` | `CODE_FENCE_RE`, `repair_output` | 扩展 `js|javascript` 围栏剥离；新增安全合规后的 `_repair_three_live` | Phase A |
| 13 | `apps/api-diagram/app/api/routes.py` | `StreamingTagParser`, `normalize_generated_code`, `chat_stream` | 增加 `js`/`javascript` 围栏处理、对非 JSON 引擎关闭 `_extract_objects()` 误发射 `element` 事件、补充 `engine_zh["three_live"]` | Phase A |
| 14 | 🆕 `apps/api-diagram/app/services/three_live_cli_service.py` | `validate_scene`, `render_quad_view`, `convert_asset` | 沙盒化子进程封装 `three-live-cli` 的 `validate` / `render --view=quad` / `convert`（超时强杀、无网） | Phase B |
| 15 | `apps/api-diagram/app/services/permission_service.py` & `scope_catalog.py` | `EXPORT_FORMAT_SCOPES`, `MEMBER_SCOPES`, `ADMIN_SCOPES` | 新增 `js`/`glb`/`usdz` 导出权限映射（`export:basic` 或 `export:3d`） | Phase A/B |
| 16 | `apps/api-diagram/app/agents/export_agent.py` | `FAST_FORMATS`, `BACKGROUND_FORMATS`, `build_export_plan` | 将 `"js"` 列入快速同步，将 `"glb"`/`"usdz"` 列入后台异步队列，并按引擎过滤可选导出格式 | Phase A/B |
| 17 | `apps/api-diagram/app/services/export_renderers.py` & `export_job_service.py` & `api/routes_exports.py` | `render_export`, `render_png`, `render_result_for_format`, `create_export_job` | 支持 `.js` 直接导出、对 `three_live` 过滤不支持格式、Phase B 调用 `three_live_cli_service` 生成 `.glb`/`.usdz`/4 视图 `.png` | Phase A/B |
| 18 | 🆕 `apps/api-diagram/scripts/smoke_three_live.py` | 冒烟校验函数 | 验证开关关闭隐藏、关键词/@tag 路由、高危脚本拦截、设计归一化与导出格式校验 | Phase A |

### 4.2 前端（`apps/web`）与配置/网关

| 序号 | 文件路径 | 关键影响符号 | 改动摘要 | 阶段 |
|------|----------|--------------|----------|------|
| 19 | `apps/web/package.json` | `dependencies` | （先过 `scan_dependencies` 后）引入锁定版本的 `three-live` 依赖包 | Phase A |
| 20 | `apps/web/src/types/diagram.ts` | `DiagramEngineType`, `DiagramTaskType` | 增加 `'three_live'` 与 `'scene_3d'` 联合类型 | Phase A |
| 21 | 🆕 `apps/web/src/types/three-live.d.ts` | `ThreeLiveElement`, `JSX.IntrinsicElements` | 适配 React 19（`@types/react@^19.2.14`）与 `erasableSyntaxOnly` 的自定义元素类型声明 | Phase A |
| 22 | `apps/web/src/shared/lib/config/diagramAgents.ts` | `DIAGRAM_AGENTS`, `VISIBLE_DIAGRAM_AGENTS` | 注册 `three_live`（`hidden: !ENABLE_THREE_LIVE_CANVAS`） | Phase A |
| 23 | `apps/web/src/shared/lib/config/enterpriseContext.ts` | `ENTERPRISE_SCOPES` | 如需 `export:3d` 则同步声明 scope | Phase B |
| 24 | `apps/web/src/features/diagram/model/chatStore.ts` | `SelectedNodeInfo` | 扩展 `type` 支持 `'three_live'`，供 `meshclick` 局部对话优化复用 | Phase A |
| 25 | 🆕 `apps/web/src/features/diagram/ui/ThreeLiveCanvas.tsx` | `ThreeLiveCanvas` | 懒加载组件：安全校验、注入 `<three-live allow-client-scripts>`、主题背景同步、`meshclick` 绑定、`webglcontextlost` 恢复、后台失活暂停渲染 | Phase A |
| 26 | `apps/web/src/features/diagram/ui/layout/CanvasPanel.tsx` | `CanvasPanelInner`, `AINodeOptimizeOverlay` | `lazy` 引入 `ThreeLiveCanvas`、`renderCanvas()` 分支、支持 `selectedNode.type === 'three_live'` 局部追问悬浮条 | Phase A |
| 27 | `apps/web/src/features/diagram/ui/chat/ChatPanel.tsx` | `agentPillClass`, `@tag` 匹配 effect, SSE `element` 分支, `handleChangeDiagramType`, `promptExamples` | 支持 `@3d` 别名高亮、增加 `three_live` 徽章配色、隔离非 JSON 引擎 `element` 计数、禁止其他 2D 图表无意义自动误转 3D 提示优化 | Phase A |
| 28 | `apps/web/src/features/diagram/ui/ExportButton.tsx` | `ExportFormat`, `LocalExportFormat`, `ExportButton` | 新增 `exportThreeLive`（本地 `.js` / Canvas `.png` 快照）及 Phase B 异步 `.glb`/`.usdz` 菜单与下载 | Phase A/B |
| 29 | `apps/web/src/shared/ui/shell/KeepAliveOutlet.tsx` | `FrozenModuleWindow` | 在模块切入后台/切回前台时派发可见性生命周期自定义事件，通知 `ThreeLiveCanvas` 暂停/恢复 WebGL 渲染 | Phase A |
| 30 | `apps/web/src/app/i18n.ts` | 中/英双语词条 | 新增 `three_live` 示例提示、WebGL 上下文丢失提示、导出格式文案及 `meshclick` 局部编辑提示词 | Phase A |
| 31 | `.env.example` & `apps/web/nginx.conf` & `gateway/nginx.conf` & `apps/api-diagram/Dockerfile` | 环境变量与静态资源/运行镜像 | `.env.example` 登记开关与路由 env；nginx 补充 `.glb`/`.usdz`/`.wasm` MIME 与缓存规则；Phase B 在 `api-diagram/Dockerfile` 或侧车注入 `three-live-cli` 二进制 | Phase A/B |

*(注：经排查，`apps/web/src/features/learn/lib/openInDiagram.ts` 仅硬编码接收 `'mermaid' | 'charts'`，Phase A/B 无需修改；Phase C 若打通课程 3D 教具再扩展该入口。`apps/web/src/features/diagram/ui/SaveButton.tsx` 目前仅针对 `excalidraw` 开启手动保存，后续若允许直接在画布微调源码再视需扩展。)*

---

## 5. 分阶段实施路线与验收标准

### 5.1 Phase A：最小可用实验画布（MVP）

**核心目标**：在默认关闭的特性开关下，完成从 `@3d` 对话生成 → 静态安全门禁 → 沙盒 `<three-live>` 实时交互渲染 → `.js` / PNG 快照本地导出的完整闭环。

**实施步骤**：
1. **依赖安全审查与基建**：按 `scan_dependencies` 流程验证 `three-live` npm 包安全与精确版本；补齐 `.env.example`、`config.py`、`catalog.py` 与前端 `diagramAgents.ts`。
2. **后端链路**：落地 `three_live_agent.py`、`router.py`、`orchestrator.py`、`StreamingTagParser` 非 JSON 引擎修复及 `output_validation.py` 静态黑名单校验。
3. **前端画布与交互**：新建 `ThreeLiveCanvas.tsx` 与 `three-live.d.ts`，接入 `CanvasPanel.tsx`（`lazy`）、`ChatPanel.tsx`（`@3d` 与样式）、`KeepAliveOutlet.tsx`（失活暂停）、`ExportButton.tsx`（`.js` / `.png`）。

**Phase A 验收标准**：
- [ ] **开关隔离**：`VITE_ENABLE_THREE_LIVE_CANVAS=false` 且 `ENABLE_THREE_LIVE_CANVAS=false` 时，首页空状态卡片、输入下拉与自然语言路由均不暴露 `three_live`，原 8 类引擎回归零退化；
- [ ] **流式与渲染**：开启开关后，输入 `@3d 三层微服务与数据库立体拓扑` 可流式输出 `<design_concept>` 与 `<code>`，画布正常渲染 3D 场景且支持拖拽旋转、缩放及 `meshclick` 点击选中部件并继续局部修改；
- [ ] **安全拦截**：人工注入含 `fetch(`、`document.cookie`、`eval(` 的测试输出，后端 `output_validation.py` 必须返回 `ok: false` 并在前端阻断加载沙盒；
- [ ] **生命周期与健壮性**：切换至 `/ppt` 再切回 `/diagram`，后台期间 3D `auto-rotate`/帧率降为 0 且不泄露 WebGL 上下文；深/浅主题切换背景同步；`ExportButton` 可正常下载 `.js` 与 `.png`；
- [ ] **构建与类型**：`pnpm --filter @smartdiagram/web build`（含 `tsc -b` 严格检查与 `eslint`）零报错，后端 `smoke_three_live.py` 全部通过。

### 5.2 Phase B：CLI 质量门禁、VLM 4 视图自检与 GLB/USDZ 导出

**核心目标**：引入 `three-live-cli` 无头校验与 CPU 渲染管线，复用 SmartSlide 质检闭环提升首次空间构图准确率，打通企业版 `.glb` / `.usdz` / 4 视图 PNG 异步导出。

**实施步骤**：
1. 部署集成 `three-live-cli`（优先独立轻量容器或锁定版本静态 Rust 二进制，验证国内构建镜像可离线安装/缓存）。
2. 实现 `three_live_cli_service.py` 并接入 `validator_agent.py`（`validate --json`）与多模态 4 视图自检（`render --view=quad --grid --annotations` → VLM 校验穿模/浮空/偏心 → 最多 1 轮回喂 `three_live_agent` 定向修复）。
3. 扩展 `export_renderers.py` 与 `export_job_service.py`（`mode=redis`/`queued`），产出 `.glb`、`.usdz` 与 4 视图高分辨率 PNG 存入对象存储，`ExportButton.tsx` 开放相应菜单与确认提示。

**Phase B 验收标准**：
- [ ] **视觉与空间质检**：故意构造浮空或视锥裁切场景，CLI `validate` 能报出 `TLxxx` 错误且 4 视图 VLM 审校能驱动二轮自动修复通过；二轮失败时保留原正式版本不覆盖；
- [ ] **无 GPU 异步导出**：在纯 CPU Docker 环境下，提交导出 `.glb`、`.usdz`、4 视图 `.png` 任务可通过 `ExportJob` 异步完成并生成有效的对象存储签名下载链接，文件可在第三方 glTF 查看器/macOS Preview 正常打开；
- [ ] **审计与限流**：每次 CLI 质检耗时与导出均写入 `AuditEvent` 与 `tool_calls`，15s 超时子进程可被可靠回收无僵尸进程。

### 5.3 Phase C：行业领域 Kits 与移动端 AR 预览生态

**核心目标**：沉淀垂直业务 3D 资产模板库，打通跨模块学习联动与移动端 AR 现场查看。

**实施步骤**：
1. **后端与模板领域 Kits**：在 `semantic_knowledge.py` 与企业模板库（`DiagramTemplate`）中绑定 `three-live` 官方五大水密参数化领域套件——`mechanical`（`THREE.Mechanical`）、`industrial`（`THREE.Industrial`）、`electronics`（`THREE.Electronics`）、`architecture`（`THREE.Architecture`）与 `science`（`THREE.Science`），按场景通过 `<three-live kits="mechanical,industrial">` 并结合本地打包的 `three-live-kits` 资源按需注入，大幅降低 LLM 手拼网格的破面率与 Token 消耗；
2. 优化 `<three-live ar ar-modes="quick-look scene-viewer webxr">` 在移动端响应式布局下的 AR 触发体验（自动关联已编译 `.glb`/`.usdz` 签名链接），并评估复杂工业/空间教学场景引入同源 `<xr-live>`（6DoF WebXR / `<div slot="spatial">` 空间卡片）的可行性；
3. 扩展 `/learn` 模块 `openInDiagram.ts` 与 `/video-coach-lab` 的立体空间教学一键转入 `/diagram` 3D 画布编辑。

**Phase C 验收标准**：
- [ ] **领域模板命中**：结合 `knowledge_agent.py` 企业模板检索，输入硬件拆解或算力拓扑需求能优先引用治理模板，结构规范率与部件命名一致率明显提升；
- [ ] **跨端 AR 体验**：iOS Safari 点击 AR 按钮可直接唤起 AR Quick Look（`.usdz`），Android Chrome 可直接唤起 Scene Viewer（`.glb`）；
- [ ] **跨模块联动**：在 `/learn` 支持 3D 教具节点一键跳转 `/diagram` 做深度追问与导出。

---

## 6. 安全红线、依赖合规与避坑清单

1. **依赖准入红线（`scan_dependencies` 必检）**：
   - 在向 `apps/web/package.json` 引入 `three-live` 或向镜像引入 `three-live-cli`（npm / crates.io）之前，**必须**按项目安全规程先行执行 `scan_dependencies` 检查包安全性并采用**精确版本锁**（提交至 `pnpm-lock.yaml` / Dockerfile 固定版本号），禁止未经扫描直接添加依赖或使用宽泛通配符。
2. **严禁主线程 `eval` / `new Function` 与不安全脚本逃逸**：
   - 绝对禁止在前端主渲染线程用 `eval`、`new Function` 或动态 `Blob` `import()` 执行 LLM 产出的代码；
   - `output_validation.py` 必须做静态高危关键字与 AST 黑名单拦截（`fetch`, `XMLHttpRequest`, `WebSocket`, `document`, `window`, `globalThis`, `eval`, `Function`, `import(` 等），违规结果直接标记 `ok=False, repairable=False` 并拒绝前端渲染。
3. **CSP 策略与沙盒网络阻断（Fail-Closed 兼容）**：
   - 执行 `<script type="text/three">` 的沙盒环境必须保持无网络权限（`connect-src 'none'`），禁止脚本向外部发起 HTTP/WS 请求，防止内网资产或用户 Prompt 敏感信息泄露；
   - 仅允许程序化几何与材质，严禁 LLM 生成指向任意公网 HTTP 资源的外部纹理或模型 URL（`TextureLoader` / `GLTFLoader` 禁止加载外域 URL）；
   - **CSP 碰撞避坑**：根据 `three-live` 安全模型，若网关下发过严的全局 CSP 禁止 `worker-src blob:` 或限制 `sandbox` 属性，`three-live` 会采取 **fail-closed（安全闭锁）** 直接报错拒载而不会回退主线程 `eval`。配置 Nginx / 网关策略时须在不向业务主域放开 `'unsafe-eval'` 的前提下正确放行独立沙盒 Worker/iframe 策略。
4. **内网与国内离线环境零外部 CDN 依赖**：
   - 参照本项目 `apps/web/src/features/video-coach-lab/lib/edgePerceptionEngine.ts` 将 MediaPipe 模型与 WASM 托管于本地或 `VITE_PUBLIC_FILE_BASE` 的成功经验，**严禁**在代码中引入 `https://google.github.io/three-live/dist/three-live.min.js` 或 `cdn.jsdelivr.net` 外链；
   - 所有运行时 JS、WASM、Draco/Meshopt 解码器资产必须通过 pnpm 随 Vite 构建打入 `/assets/`（或托管于内网对象存储），确保纯离线内网环境 100% 可用。
5. **WebGL2 上下文与显存泄露防护**：
   - 浏览器单标签页通常仅允许 8~16 个并发 WebGL 上下文，且 `KeepAliveWorkspace` 默认长期挂载已打开的模块 DOM；
   - 必须保证：a) 单页面同一时刻至多存在 1 个活跃 `<three-live>` 上下文；b) 模块在 `KeepAliveWorkspace` 失活（`display: none`）或浏览器切后台时立即挂起动画/渲染循环；c) 组件卸载或切换历史图时销毁旧实例、监听并优雅恢复 `webglcontextlost`。
6. **`StreamingTagParser` 流式解析避坑**：
   - 当前 `apps/api-diagram/app/api/routes.py` 中的 `StreamingTagParser` 会在读取 `<code>` 时扫描花括号 `{...}` 并试图 `json.loads` 发出 `element` 事件，且未单独剥离 ` ```javascript ` 前缀。改造时务必对非 JSON 引擎关闭 `_extract_objects()` 扫描，避免 JS 代码中的交互配置对象被前端误当成 Excalidraw 增量元素。
7. **React 19 Custom Elements 与 TypeScript 严格模式避坑**：
   - 当前前端已升级至 `react@^19.2.4`，且 `tsconfig.app.json` 开启 `"erasableSyntaxOnly": true` 和 `"verbatimModuleSyntax": true`；
   - 自定义事件 `meshclick` 必须使用原生 `ref.current.addEventListener('meshclick', ...)` 订阅，严禁使用 React 驼峰合成事件或 `enum` 等不可擦除 TS 语法；
   - 任何时候更新 `apps/web/vite.config.ts` 或 `nginx.conf` 须确保不影响 `test_deployment_safety.py` 的安全基线断言。
8. **`api-diagram` 子进程调用 CLI 避坑（Phase B）**：
   - `three-live-cli` 编译或光栅化必须通过异步子进程（`asyncio.create_subprocess_exec`，禁止 `shell=True` 防止命令注入），强制写入 `tempfile.TemporaryDirectory` 隔离工作目录、限制进程内存与 `15s` 超时强杀，严禁将用户输入直接拼接至命令行参数。

---

## 7. 待确认与前置决策清单

在正式进入 Phase A 开发前，需架构师、产品及运维确认以下 5 项决策：

1. **`three-live` 依赖安全评估与引入时机**：
   - 待确认当前 `three-live` 最新稳定 npm 版本及其浏览器端是否内含可独立离线的 `.glb`/`.usdz` 导出方法，并需在研发环境运行 `scan_dependencies` 通过后再锁入 `apps/web/package.json`。
2. **`three-live-cli` 的部署载体选型（Phase B）**：
   - 选项 1：在 `apps/api-diagram/Dockerfile` 多阶段构建中直接引入预编译/Cargo 编译的 `three-live-cli` 二进制（单镜像维护简单，但会增大 Python 后端镜像体积）；
   - 选项 2：作为独立轻量 sidecar 服务挂载在 Docker Compose 内网（与 `drawio`、`service-ppt-renderer` 模式一致，故障与内存隔离更好）。建议倾向**选项 2（侧车或独立 worker 镜像）**，需运维确认偏好。
3. **导出权限 `scope` 与人审边界**：
   - 确认 `.glb` / `.usdz` 是否复用现有 `"export:basic"`，还是像 `pdf`/`pptx` 一样新增独立 `"export:3d"` scope（涉及 `permission_service.py`、`scope_catalog.py`、`enterpriseContext.ts` 与角色初始化配置）以及是否需要加入 `EXPORT_CONFIRMATION_REQUIRED_FORMATS`。
4. **`artifact_family` 持久化分类策略**：
   - 确认 `three_live` 在 `apps/api-diagram/app/artifacts/catalog.py` 中是作为 `is_diagram_artifact`（`"family": "diagram"`，无缝出现在现有图表历史筛选与 RAG 检索中），还是新增 `"family": "scene_3d"` 独立筛选 Tab（Phase A 推荐暂归为兼容图表家族、仅在 `metadata_json.artifact_type` 区分 `"three_live"`，降低历史面板查询改造成本）。
5. **访客模式（Guest Mode）与限流倍率**：
   - 确认未登录访客开启开关后是否允许使用 `three_live` 3D 生成；由于 3D 脚本平均输出 Token 较多且可能触发 Phase B 双轮质检，是否需要沿用现有 `GUEST_AI_MAX_USES` 次数计数还是为 3D 配置更高的超时/Token 预算阈值。
