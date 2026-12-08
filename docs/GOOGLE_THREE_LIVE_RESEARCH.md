# `google/three-live` 技术深度调研与架构选型归档

> **归档目的**：面向 SmartDiagram 工程团队评估 AI 原生 3D / CAD / 空间计算运行时 `google/three-live` 的架构合理性、安全边界、工程局限及与现有平台（`/diagram` 第 9 引擎、SmartSlide 多轮自检链路）的融合路径。  
> **调研日期**：2026-12-08  
> **仓库地址**：<https://github.com/google/three-live>

---

## 1. 执行摘要与项目档案

### 1.1 项目基础档案

| 维度 | 事实核查结论 |
| :--- | :--- |
| **项目名称** | `google/three-live` |
| **开源协议** | **Apache-2.0**（允许商业使用、修改、分发与专利授权） |
| **版本演进时间线** | • **2026-11-03（首发预览）**：`v1.0.0` Developer Preview 首发，同步发布 `v1.2.0` 扩展 `XRSpatial`（14 个空间插件）及交互式仿真套件 `xr-live-sim`。<br>• **2026-11-05（Beta 里程碑）**：`v1.3.0` 正式进入 Beta，稳定 TypeScript / Rust / Swift / Kotlin 跨端 API，上线免安装 CLI 入口 `npx three-live-cli`；随后 `v1.3.1` / `v1.3.2` 增加原生 MCP Server 支持（`three-live-cli mcp`）。<br>• **2026-11-09（Beta 进阶）**：`v1.4.0` 引入免循环节点材质 `three-live-tsl`（TSL）、多光源阴影贴图及 Android/iOS RoomScan/RoomPlan 空间先验。<br>• **2026-11-20（Beta 工程化加固）**：`v1.5.0` / `v1.5.1` 将 TSL 节点图负载迁移至标准 `gltf.materials[i].extras.tsl`，加固 Apple `XCFramework` 符号隔离导出与 Android JitPack 8 模块发布配置。 |
| **官方核心定位** | **AI-First 跨平台 3D / CAD / 空间计算安全运行时与 JIT 编译器** |
| **核心范式** | 将**受限 Three.js 子集作为可移植 3D 中间表示（Portable 3D IR）**，在严格隔离的沙盒中执行 AI 生成的程序化脚本，并在毫秒级内即时编译（JIT）为标准 `.glb`（含 `KHR_interactivity`）与 `.usdz`，分别驱动 WebGL2/WebXR、Android Filament/Jetpack XR 及 Apple RealityKit 原生渲染。 |
| **核心分发产物** | • **npm**：`three-live`、`<xr-live>`（`xr-live`）、`three-live-cli`<br>• **Rust / Crates.io**：`three-live-compiler`<br>• **Android**：`com.google.threelive:compiler`（及 `:runtime`、`:kernels`、`:filament` 等 8 个模块化 AAR）<br>• **Apple**：`ThreeLiveCompiler.xcframework` / `ThreeLiveKernels.xcframework`（Swift Package Manager） |

### 1.2 核心结论（TL;DR）

对于以 LLM 生成可视化内容为核心能力的平台（如 SmartDiagram），`google/three-live` 的最大价值不在于“又一个 3D 渲染库”，而在于它补齐了**“LLM 擅长写 Three.js 代码”与“生产环境安全、跨端高性能交付”之间的工程断层**：

1. **它把 Three.js 重新定义为安全 IR**：不让 LLM 生成庞大的原生 Filament C++ 或 RealityKit Swift 样板代码，而是让模型只写数十行声明式 Three.js 构造脚本，由底层确定性编译器翻译为各端原生渲染实体。
2. **用确定性沙盒替换高危 `eval()`**：在 Web 端采用 Worker / opaque-origin iframe + `connect-src 'none'` + 原型链冻结，在原生端采用纯 Rust **Boa** ECMAScript 引擎 + 指令配额熔断，彻底堵死 XSS、数据外泄与显存 DoS。
3. **内置 Agent 视觉闭环工具链**：`three-live-cli` 提供的无头 4 视图快照（`render --view=quad`）、静态空间校验（`validate --json`）与 `mcp` 工具，天然契合大模型“生成 → 校验 → 视觉自检 → 修复”的工程流水线。

---

## 2. 第一性原理：解决的三大本质痛点

在 `google/three-live` 出现之前，AI 生成交互式 3D 内容在生产落地中面临三个结构性死结：

### 2.1 痛点一：浏览器主线程直接 `eval()` LLM 生成代码的四重系统性风险

大语言模型在预训练语料中拥有极高密度的 Three.js 知识，能够轻松输出构造 3D 场景的 JavaScript 代码，但如果在宿主页面主线程中直接通过 `eval()`、`new Function()` 或非受控动态挂载来执行这些代码，将立即引入四类高危隐患：

| 风险类型 | 攻击或故障机理 | 传统方案的困境 |
| :--- | :--- | :--- |
| **XSS 与同源权限越界** | 恶意提示词注入（Prompt Injection）可诱导 LLM 在脚本中读写 `document.cookie`、`localStorage`、DOM 节点或伪造用户操作。 | 仅靠 Regex/AST 黑名单过滤极易被 JS 动态特性（如 `window['ev'+'al']`、原型反射）绕过。 |
| **隐蔽网络外发（Data Exfiltration）** | 模型代码可能夹带 `fetch()`、`XMLHttpRequest`、`WebSocket`、`navigator.sendBeacon` 或动态 `import()`，将宿主上下文信息偷传至第三方域名。 | 动态加载外部纹理或脚本还会触发 CORS 与供应链投毒风险。 |
| **主线程死循环与计算冻结** | LLM 常在动画回调或参数循环中写出边界错误（如 `while (true)` 或失控的 `requestAnimationFrame` 递归），直接锁死浏览器 UI 主线程。 | Web 主线程 JS 一旦阻塞，页面连关闭弹窗、取消生成按钮都无法响应。 |
| **显存 DoS 与 GPU 上下文崩溃** | 一个参数失误（如 `SphereGeometry(1, 5000, 5000)` 或循环创建数万个未合批 `Mesh`）瞬间耗尽客户端 VRAM，引发 `webglcontextlost` 甚至系统级驱动重启。 | 标准 `three.js` 对几何体数量、顶点数与纹理尺寸没有任何内置硬上限保护。 |

### 2.2 痛点二：移动端 `WebView` + WebXR 的体验与能力割裂

当同一份 AI 生成的 3D/空间内容需要触达桌面浏览器、Android 手机/头显与 iOS/visionOS 设备时，传统的“打包进 `WebView` 跑 Three.js”方案在移动端暴露出严重割裂：

- **双端 XR 能力断层**：iOS Safari 与系统 `WKWebView` 长期缺乏原生 WebXR Device API 支持，导致依赖 WebXR 的空间交互和沉浸式 AR 在苹果生态中无法直接运行，必须额外维护一套 AR Quick Look 导出与桥接逻辑。
- **跨进程与内存开销大**：在原生 App 内嵌 `WebView` 加载完整 `three.js` 引擎及 WebGL 上下文，不仅冷启动耗时高，而且与原生界面（Jetpack Compose / SwiftUI）之间的数据通信需频繁序列化，无法享受原生渲染管线（Google Filament、Jetpack XR SceneCore、Apple RealityKit）的零拷贝内存共享、系统级空间遮挡与手势追踪红利。
- **LLM 直写原生代码不可行**：在端侧让 LLM 直接生成 Kotlin/Filament 或 Swift/RealityKit 代码，不仅语料稀缺导致幻觉率极高，而且无法做到“服务端一次生成、全端即时运行”，违背动态 AI 内容实时编译的本质诉求。

### 2.3 痛点三：静态导出 `.glb` / `.usdz` 丢失所有 JS 交互逻辑与动画状态

业界此前的常见妥协是：在云端用无头浏览器把脚本跑一遍，再把结果烘焙导出为静态 `.glb` 或 `.usdz` 文件下发给端侧查看器（如早期 `<model-viewer>` 用法）。但这会引发新的信息丢失问题：

- **行为与状态机剥离**：Three.js 脚本中编写的点击切换颜色、按部件展开装配体、开关状态切换、指针悬停反馈等 JS 交互逻辑，在传统静态导出过程中会被彻底丢弃，最终产物只剩“死网格”。
- **程序化动画不可移植**：写在 `requestAnimationFrame` 中的时间函数 `t => ...` 或物理响应无法自动转化为跨平台通用的状态图，跨端开发者被迫为 Web、Android、iOS 分别手工重写交互胶水代码，无法实现“写一次 AI 脚本，全端保留可点击、可动画、可测量”的完整体验。

---

## 3. 核心技术架构深度拆解

`google/three-live` 的核心解法是构建一条 **“受限声明式 IR → 双端沙盒与 Rust JIT 编译 → 带 `KHR_interactivity` 行为图的标准资产 → 原生硬件管线渲染”** 的确定性编译链路，并辅以面向 AI Coding Agent 的无头测试与视觉回归工具链。

### 3.1 总体架构流水线

```mermaid
flowchart LR
    subgraph Input["1. 输入层 (Portable 3D IR)"]
        Code["受限 Three.js 脚本\n(仅暴露 THREE 与 scene)"]
        Kits["按需 Domain Kits\n(mechanical / industrial / ...)"]
        Inter["交互与动画声明\n(userData.interactivity & animate)"]
        Code --> Kits --> Inter
    end

    subgraph Sandbox["2. 隔离沙盒与 JIT 编译 (2~5ms)"]
        WebSB["Web 沙盒\nWorker / opaque-origin iframe\nconnect-src 'none' + 原型链冻结"]
        NativeSB["原生编译器 three-live-compiler\nRust + Boa ECMAScript 引擎\nopcode 预算与几何配额熔断"]
        Quota["硬配额校验\n1,000 meshes / 100k 顶点 / 16 纹理"]
        WebSB --> Quota
        NativeSB --> Quota
    end

    subgraph IR["3. 标准便携资产"]
        GLB["内存级 .glb\n(含 KHR_interactivity 行为图 + extras.tsl)"]
        USDZ["Apple .usdz\n(PBR 材质与层级转换)"]
    end

    subgraph Render["4. 多端原生硬件级渲染"]
        WebR["Web: three-live / xr-live\nWebGL2 PBR + HDRI + 6DoF WebXR"]
        AndR["Android: com.google.threelive:compiler\n零拷贝 JNI → Filament / ARCore / Jetpack XR"]
        AppleR["Apple: ThreeLiveCompiler.xcframework\nSPM → RealityKit / AR Quick Look"]
    end

    subgraph AgentTool["5. AI Agent 闭环工具链 (three-live-cli)"]
        CLI["validate / render (4视图) / convert\nfrom-image / mcp / gym"]
        Reg["rasterizer.rs\nRMSE / SSIM 跨端视觉回归基线"]
        CLI --> Reg
    end

    Inter --> WebSB
    Inter --> NativeSB
    Quota --> GLB
    Quota --> USDZ
    GLB --> WebR
    GLB --> AndR
    USDZ --> AppleR
    Input -.->|"headless 校验与渲染"| CLI
```

### 3.2 输入层：受限 Three.js 子集、Domain Kits 与交互声明

`three-live` 并非运行完整、无约束的 Three.js 生态，而是对其进行了精准的声明式裁剪与领域增强：

1. **受控全局注入（无 DOM / 无渲染循环管理）**：
   - 脚本块（`<script type="text/three">`）内部仅暴露受控的 `THREE` 命名空间与预初始化的 `scene` 对象。
   - **禁止与剥离项**：不支持 `WebGLRenderer` 手工实例化、`requestAnimationFrame` 手动循环、`GLTFLoader`/`TextureLoader` 任意外链加载、`EffectComposer` 及所有 `window`/`document` API。
   - **动画钩子**：连续帧动画统一通过 `scene.userData.animate = (t) => { ... }` 声明，由各端原生引擎以一致的时间步长驱动。
   - **程序化节点材质（`v1.4+`）**：对于需要定制着色效果的场景，禁止不可跨端编译的任意 GLSL `ShaderMaterial`/`RawShaderMaterial`（编译器会自动兜底降级为 `MeshStandardMaterial` 保证不崩溃），而是引导使用受限、无循环的 `THREE.MeshStandardNodeMaterial` + **TSL（Three.js Shading Language）**，并序列化在 `gltf.materials[i].extras.tsl`（`v1.5+`）中。
2. **按需加载 Domain Kits（领域参数化构件库）**：
   - LLM 从零用三角面片拼接螺丝、齿轮、阀门、支架或电子元件极易出现非流形破面和比例失调。
   - 通过在标签上配置 `kits="mechanical,industrial"` 等属性（底层可按需引入 `three-live-kits.min.js` 或单一领域包 `three-live-kit-mechanical.min.js`），向沙盒注入 `mechanical`（`THREE.Mechanical`）、`industrial`（`THREE.Industrial`）、`electronics`（`THREE.Electronics`）、`architecture`（`THREE.Architecture`）与 `science`（`THREE.Science`）五大水密参数化构件库，大幅压缩模型输出的 Token 数并提升工业 CAD 几何精度。
3. **跨端交互图声明（`mesh.userData.interactivity`）**：
   - 无需写复杂的射线检测与端侧事件回调，直接在任意 `Mesh` 或 `Group` 上挂载 `mesh.userData.interactivity`，即可声明跨平台通用的触发器（`onSelect`、`onHoverIn`、`onHoverOut`、`onStart`、`onReceive`）与动作（如 `cycleMaterialColor`、`toggleTransform`、`playAnimation` 等）。
   - 编译阶段，这些声明会被直接降维编译进 Khronos 标准的 **`KHR_interactivity`** 行为图扩展字节码中，随 `.glb` 一起跨平台流转。

### 3.3 双端隔离沙盒与 JIT 编译器

为了同时覆盖浏览器与端侧原生应用，`three-live` 实现了对称且严格的安全沙盒与毫秒级 JIT 编译引擎：

#### 1) Web 端：双层隔离沙盒
- **Worker 沙盒（默认 `sandbox="worker"`）与 Opaque-Origin Iframe（`<iframe sandbox="allow-scripts">`）**：所有不受信任的或客户端修改的脚本均被隔离在独立执行域中，与宿主页面的 DOM、Cookie 和存储彻底物理隔绝；配合严格 CSP（如 `connect-src 'none'`）封锁所有出站网络通道。
- **能力不可配置吊销与原型链冻结**：在脚本求值前，沙盒初始化阶段即非配置地移除/覆写 `fetch`、`XMLHttpRequest`、`WebSocket`、`EventSource`、动态 `import()`、`importScripts`、`navigator`、`indexedDB`、`caches`、`cookieStore`、`Worker`、`SharedWorker`、`BroadcastChannel`、`SharedArrayBuffer` 与 `Atomics`；同时对 `Object.prototype` 等核心构造原型执行冻结（`Object.freeze`），防止原型污染攻击。
- **看门狗超时熔断**：Web 沙盒内置硬墙钟看门狗（默认 **3,000 ms** 执行上限），一旦脚本死循环或超时，直接 `terminate()` 销毁 Worker/沙盒实例，宿主 UI 零卡顿。

#### 2) 原生端：`three-live-compiler`（Rust + Boa ECMAScript 引擎）
- **零 WebView 原生编译**：原生端采用 Rust 编写的 `three-live-compiler`（发布于 Crates.io），内部嵌入纯 Rust 实现的 **Boa ECMAScript 引擎（`boa_engine`）**（核心实现位于 `compiler/src/engine.rs`）。
- **确定性指令与内存守卫**：Boa 解释器挂接了细粒度的字节码操作数中断预算（`SECURITY_3D_INTERRUPT_CHECK_OPCODES`）、执行时间上限（`SECURITY_3D_EXECUTION_CEILING_MS`）以及循环/递归栈深限制；跨 FFI/JNI 边界时全面使用 `std::panic::catch_unwind` 捕获异常，防止脚本异常导致宿主 App 闪退。
- **可裁剪的内核模式**：若宿主 App 已自带 JS 引擎（如 V8 / Hermes / QuickJS / JSC），`Cargo.toml` 支持 `--no-default-features --features kernels,jni` 编译剥离 Boa 的纯几何内核库 `libthree_live_kernels.so`，避免符号冲突与包体膨胀。

#### 3) 硬性资源配额、毫秒级编译与极限包体积

| 控制维度 | 默认上限 / 指标表现 | 工程意义 |
| :--- | :--- | :--- |
| **Mesh 数量上限** | **1,000 meshes** | 防止 LLM 生成循环创建过多独立绘制对象引发 Draw Call 爆炸 |
| **几何顶点数 / 索引上限** | **100,000 顶点 / 300,000 索引** | 从源头阻断高分段曲面导致的客户端显存溢出（VRAM DoS） |
| **纹理数量与分辨率上限** | **16 张纹理（单张最大 2048×2048）** | 严格匹配移动端 GPU 单通道采样硬件纹理单元约束 |
| **JIT 内存序列化耗时** | **2 ~ 5 ms** | 将场景图编译输出为内存级 `.glb`（含 `KHR_interactivity`）或 `.usdz`，实现接近实时的流式预览体验 |
| **Web 核心运行时体积** | **Gzip 约 ≤ 36 ~ 50 KB** | 远小于传统完整 `three.js` + `model-viewer` 组合（极简纯查看器甚至可压至 ~23 KB gzipped；完整空间计算套组 `xr-live` 约 50 ~ 66 KB gzipped） |

### 3.4 多端原生硬件级渲染矩阵

编译生成的标准便携资产直接送入各平台硬件级渲染通道，无需中间翻译层：

1. **Web 端（`three-live` + `xr-live`）**：
   - **`<three-live>`**：内置自研零依赖 **WebGL2 PBR 渲染器**，开箱自带程序化影棚 HDRI 环境反射、SSAO、Bloom 泛光与软阴影映射，并原生支持一键向移动端 AR（iOS AR Quick Look / Android Scene Viewer / WebXR）跳转 handoff。
   - **`<xr-live>`**：在 `<three-live>` 基础上升级为完整空间计算运行时，支持 **6DoF WebXR**（覆盖 Meta Quest、Android XR 设备及 Apple Vision Pro）、**25 关节手势追踪**、深度感知遮挡物理（`xr-depth="occlusion-physics"`）、14+ 空间插件（如点对点测量 `spatialMeasurePlugin`、磁吸对齐 `magneticSnapPlugin`、CAD 爆炸视图 `explodedViewPlugin` 等）与 `xr-live-sim` 交互物理套件；同时支持通过 **`<div slot="spatial">`** 将标准 HTML/CSS UI 卡片直接投影定位到 3D 空间坐标系中，并附加抓取或朝向公告牌（`billboard`）等空间特性。
2. **Android 端（`com.google.threelive:compiler`）**：
   - 提供多架构预编译 JNI AAR 包，在进程内由 Rust 编译器将脚本编译为 `.glb` 二进制流，通过**零拷贝 `ByteBuffer` JNI 通道**直接喂给 **Google Filament** 渲染引擎、**ARCore** 以及 **Jetpack XR SceneCore**。
   - 通过 JitPack 拆分为 8 个高内聚模块：`:runtime`、`:kernels`、`:compiler`、`:filament`、`:firebase-ai`、`:detect-mlkit`、`:hands-androidxr`、`:hands-mediapipe`。
3. **Apple 端（`ThreeLiveCompiler.xcframework`）**：
   - 通过 Swift Package Manager 分发预链接的多架构 `ThreeLiveCompiler.xcframework` 与 `ThreeLiveKernels.xcframework`（支持 iOS、macOS、visionOS 及模拟器切片，并在 `v1.5+` 中显式隔离 C ABI 导出符号隐藏 Rust stdlib）。
   - 直接将场景构建映射为原生的 **Apple RealityKit** `ModelEntity` 层级树，无缝驱动 `RealityView` 与 `ARQuickLookPreviewController`。

### 3.5 AI Coding Agent 工具链与跨端视觉回归

为了让 Claude Code、Cursor、Gemini CLI 或自研 Agent 流水线能够“看得见、测得出、修得准”，`google/three-live` 提供了独立的 CLI 与视觉基线能力：

#### 1) `npx three-live-cli` 六大核心子命令

| 子命令 | 核心职责 | 关键参数与产出 |
| :--- | :--- | :--- |
| **`validate`** | 静态结构与空间物理自检 | `--json` 输出结构化诊断码（含 `TL100`–`TL403` 能力标签、相机视锥体出框检测、物体接地状态、AABB 碰撞/重叠告警与无障碍 lint） |
| **`render`** | 免 GPU 无头多角度快照 | `--view=quad`（生成透视 + 前/右/顶正交 4 视图工业联系表）、`--grid`（1m 空间网格）、`--annotations`（AABB 尺寸标注）、`--reference=<img_path>`（输出叠加轮廓误差与 IoU 比例分） |
| **`convert`** | 跨端二进制资产编译导出 | 编译为 `.glb` 或 `.usdz`，支持 `--texture-pack <json>` 注入烘焙或 AI 生成贴图资源 |
| **`from-image`** | 图生 3D 脚本与多轮视觉自修 | 根据 2D 照片或设计草图生成 Three.js 脚本，支持 `--visual-turns <n>` 多轮循环对比与 `--render <out.png>` 输出视觉偏差对比图 |
| **`mcp`** | 零依赖 JSON-RPC 2.0 MCP Server | 通过 stdio 暴露 `three_live_validate`、`three_live_render`、`three_live_convert` 等标准工具给 AI 编码助手 |
| **`gym`** | 确定性 60Hz 交互物理仿真沙盘 | 提供 `reset` 与 `step --actions '[...]'` 步进接口，让 Agent 自动化试玩与验证交互机关、关卡物理逻辑是否可达/可解 |

#### 2) 基于 `rasterizer.rs` 的跨端视觉回归基线

`compiler/src/rasterizer.rs` 在 Rust 核心内实现了一套轻量级软件光栅化采样与图像度量管线。在自动化测试（如 `make test-rust`）中，CI 与开发者会基于 **RMSE（均方根误差）** 与 **SSIM（结构相似性指数）**，将无头软件光栅化结果或各端截图与黄金参考帧（Golden Frames）进行自动化比对，从而确保同一份 `Three.js` IR 在 WebGL2、Android Filament 与 Apple RealityKit 之间不会出现 PBR 材质反光偏差、法线反转或坐标轴向漂移。

---

## 4. 实战代码与 CLI/MCP 接入示例

### 4.1 原生 HTML：`<three-live allow-client-scripts>` + `Domain Kits` + `KHR_interactivity`

以下示例展示如何显式启用沙盒内联脚本、按需引入机械领域构件库 `mechanical`，并在网格上通过 `userData.interactivity` 声明可跨端编译为 `KHR_interactivity` 的交互逻辑：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>Three-Live 工业交互零件示例</title>
  <!-- 引入核心运行时，按需挂载 Domain Kits -->
  <script type="module" src="https://unpkg.com/three-live/dist/three-live.min.js"></script>
  <script type="module" src="https://unpkg.com/three-live/dist/three-live-kits.min.js"></script>
</head>
<body style="margin: 0; background: #0b1120;">

  <!-- 必须显式配置 allow-client-scripts (或 capabilities="scripts") 才会运行内联脚本 -->
  <three-live
    allow-client-scripts
    kits="mechanical,industrial"
    camera-controls
    ar
    ar-modes="webxr scene-viewer quick-look"
    shadow-intensity="1"
    style="width: 100vw; height: 100vh; display: block;"
  >
    <script type="text/three">
      // 1. 仅可访问沙盒注入的受控 THREE 与 scene
      const baseGeo = new THREE.CylinderGeometry(0.6, 0.65, 0.15, 32);
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.85,
        roughness: 0.25
      });
      const flange = new THREE.Mesh(baseGeo, baseMat);
      flange.name = 'mounting-flange';
      scene.add(flange);

      // 2. 利用 mechanical 领域套件或标准几何构建核心交互部件
      const ringGeo = new THREE.TorusGeometry(0.42, 0.08, 24, 64);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        metalness: 0.7,
        roughness: 0.2
      });
      const valveRing = new THREE.Mesh(ringGeo, ringMat);
      valveRing.name = 'pressure-valve-ring';
      valveRing.position.set(0, 0.28, 0);
      valveRing.rotation.x = Math.PI / 2;

      // 3. 声明式行为图：将被 JIT 编译进 .glb 的 KHR_interactivity 扩展
      valveRing.userData.interactivity = {
        onSelect: [
          {
            action: 'cycleMaterialColor',
            colors: [
              [0.22, 0.74, 0.97, 1.0],
              [0.96, 0.62, 0.04, 1.0],
              [0.13, 0.77, 0.37, 1.0]
            ],
            duration: 0.25
          },
          {
            action: 'toggleTransform',
            property: 'scale',
            from: [1, 1, 1],
            to: [1.18, 1.18, 1.18],
            duration: 0.2
          }
        ]
      };
      scene.add(valveRing);

      // 4. 声明式动画钩子（由多端原生引擎按帧驱动，禁止手动 requestAnimationFrame）
      scene.userData.animate = (t) => {
        valveRing.position.y = 0.28 + Math.sin(t * 2.0) * 0.03;
      };
    </script>
  </three-live>

</body>
</html>
```

### 4.2 React 组件集成：监听 `meshclick` 事件与 `scene.userData.animate`

在 React 18 / TypeScript（如 SmartDiagram 前端栈）中使用自定义 Web Component `<three-live>` 时，需通过 `useRef` + `useEffect` 绑定原生 DOM 自定义事件 `meshclick`，并为 TypeScript 声明自定义元素 JSX 类型：

```tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'three-live';

// TypeScript JSX 自定义元素声明（React 18 兼容写法）
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'three-live': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          'allow-client-scripts'?: boolean;
          'camera-controls'?: boolean;
          ar?: boolean;
          kits?: string;
          'shadow-intensity'?: string | number;
          src?: string;
        },
        HTMLElement
      >;
    }
  }
}

interface MeshClickDetail {
  meshName?: string;
  hitPoint?: [number, number, number];
  distance?: number;
}

export function ThreeLiveCanvasCard({ sceneScript }: { sceneScript?: string }) {
  const viewerRef = useRef<HTMLElement | null>(null);
  const [selectedMesh, setSelectedMesh] = useState<string | null>(null);

  const defaultScript = useMemo(
    () =>
      sceneScript ??
      `
      const core = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.55, 0.18, 128, 32),
        new THREE.MeshStandardMaterial({ color: 0x6366f1, metalness: 0.75, roughness: 0.22 })
      );
      core.name = 'reactor-knot';
      scene.add(core);

      scene.userData.animate = (t) => {
        core.rotation.y = t * (Math.PI / 2);
        core.rotation.x = Math.sin(t * 0.5) * 0.25;
      };
    `,
    [sceneScript],
  );

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const handleMeshClick = (event: Event) => {
      const customEvent = event as CustomEvent<MeshClickDetail>;
      const meshName = customEvent.detail?.meshName ?? 'unnamed-mesh';
      setSelectedMesh(meshName);
    };

    viewer.addEventListener('meshclick', handleMeshClick);
    return () => {
      viewer.removeEventListener('meshclick', handleMeshClick);
    };
  }, []);

  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <three-live
        ref={viewerRef}
        allow-client-scripts
        camera-controls
        ar
        shadow-intensity="1"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <script type="text/three">{defaultScript}</script>
      </three-live>

      {selectedMesh && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs text-slate-200 shadow-lg ring-1 ring-slate-700">
          当前选中构件：<span className="font-mono text-sky-400">{selectedMesh}</span>
        </div>
      )}
    </div>
  );
}
```

### 4.3 `three-live-cli` 常用工作流命令与 MCP 配置

#### 常用 CLI 命令示例

```bash
# 1. 静态与空间结构诊断（返回机器可读 JSON，用于编排网关自动校验）
npx three-live-cli validate ./scene.js --json

# 2. 免 GPU 无头生成四视图正交工程快照（含 1m 网格与 AABB 尺寸标注）
npx three-live-cli render ./scene.js --view=quad --grid --annotations -o ./contact_sheet.png

# 3. 与参考视觉设计稿对比，计算轮廓 IoU 与并排差异图
npx three-live-cli render ./scene.js --reference ./blueprint.png -o ./diff_compare.png

# 4. 跨平台编译导出为标准 GLB 或 Apple USDZ
npx three-live-cli convert ./scene.js -o ./artifact.glb
npx three-live-cli convert ./scene.js -o ./artifact.usdz

# 5. 从参考图片自动反推 Three.js 脚本并执行 2 轮视觉闭环自修
npx three-live-cli from-image ./sketch.jpg -o ./scene.js --visual-turns 2 --render ./compare.png

# 6. 交互物理 Gym 会话验证（60Hz 确定性步进）
npx three-live-cli gym reset ./level.js --session ./ep.json
npx three-live-cli gym step --session ./ep.json --actions '[{"type":"select","target":"valve"}]'
```

#### `.mcp.json` / IDE Agent 接入配置

```json
{
  "mcpServers": {
    "three-live": {
      "command": "npx",
      "args": ["-y", "-p", "three-live", "three-live-cli", "mcp"]
    }
  }
}
```

> 或通过 CLI 一键注册至 Claude Code：
> ```bash
> claude mcp add three-live -- npx -y -p three-live three-live-cli mcp
> ```

---

## 5. 谷歌官方 Three.js 开源矩阵横向对比

谷歌在 GitHub 上维护了多个围绕 Three.js 与 Web 3D/XR 的官方开源项目。虽然它们共享图形生态，但在**抽象层级、安全模型、端侧目标与适用场景**上分工明确、互不替代：

| 对比维度 | `google/three-live` | `google/xrblocks` | `google/model-viewer` | `googlemaps/js-three` |
| :--- | :--- | :--- | :--- | :--- |
| **开源协议** | Apache-2.0 | Apache-2.0 | Apache-2.0 | Apache-2.0 |
| **主导背景 / 包名** | Google / `three-live`, `xr-live`, `three-live-compiler` | Google Research (XR Labs) / `xrblocks` | Google / `@google/model-viewer` | Google Maps Platform / `@googlemaps/three` |
| **核心定位** | **AI-First 跨平台 3D JIT 编译器与安全运行时** | **AI + WebXR 沉浸式应用快速原型框架** | **零配置 3D 静态资产 Web 展示组件** | **Google Maps 地理空间 3D 叠加桥梁** |
| **输入形态与抽象** | 受限 Three.js 脚本（作为 Portable 3D IR）+ Domain Kits + `userData.interactivity` | 完整模块化 WebXR 框架 + Rapier 物理 + 空间 UI + 多人网络 `netblocks` | 声明式 HTML 标签（`<model-viewer src="*.glb">`），屏蔽底层 Three.js | `ThreeJSOverlayView`（继承 `google.maps.WebGLOverlayView`） |
| **AI / Agent 集成深度** | **极高**：内置沙盒防注入、硬配额熔断、`three-live-cli` 六大工具、MCP Server、`from-image` 与 `gym` | **高**：原生整合 **LiteRT.js**（端侧手势/感知）与 **Gemini Live** / Gemini Canvas vibe-coding | **低**：仅作为静态 `.glb` 展示器，不执行也不校验 AI 脚本 | **低**：纯 GIS 坐标换算与渲染挂载工具，无 AI 专属流水线 |
| **端侧跨平台机制** | JIT 编译输出 `.glb`/`KHR_interactivity` & `.usdz`；Web 走自研 WebGL2；Android 走 Rust+Boa+JNI→Filament/Jetpack XR；Apple 走 XCFramework→RealityKit | 基于浏览器 **WebXR / WebGPU**（针对 Android XR 头显及支持 WebXR 的浏览器），并自带**浏览器桌面模拟器** | 浏览器 WebGL；移动端通过跳转 **Scene Viewer**（Android）或 **AR Quick Look**（iOS）唤起系统 AR | 依赖 Google Maps JavaScript API 与浏览器 WebGL 上下文 |
| **运行时体积与依赖** | **极轻量**：Web 核心 Gzip **36 ~ 50 KB**（零外部 Three.js 依赖，自有 PBR 内核） | 依赖 `three.js`、`LiteRT` 等生态库 | 核心压缩约 **~71.7 KB min**，且强依赖 `three` 作为 peer dependency | 包体小，但运行时强依赖 `three` 与 Google Maps JS API |
| **安全沙盒隔离** | **强制内置**：Web Worker / opaque iframe（`connect-src 'none'` + 冻结原型链）+ 原生 Boa VM 配额熔断 | 标准前端应用代码模型，默认信任开发者代码 | 不执行脚本，只解析 glTF 资产 | 标准前端应用代码模型，默认信任开发者代码 |
| **最适合的业务场景** | **对话式文生 3D / 交互式工业原型 / 教育结构图解 / 需多端原生零延迟运行的 AI 平台** | **空间智能 Agent 体验、房间尺度深度交互、带摄像头/手势感知的 WebXR 实验应用** | **电商商品 360° 展示、数字藏品等静态模型标准嵌入** | **智慧城市建筑、地理轨迹、LBS 实景 3D 叠加可视化** |

---

## 6. 工程风险、局限与对 SmartDiagram 的落地启示

### 6.1 工程接入风险与技术边界

在将 `google/three-live` 引入生产系统（尤其是多租户 Web 平台）前，必须正视以下四项工程制约：

1. **CSP 策略与 `allow-client-scripts` 安全红线**：
   - `<three-live>` 在遇到内联脚本时默认拒绝执行，必须显式声明 `allow-client-scripts`（或 `capabilities="scripts"`）。对于后端生成的代码，官方更推荐结合 `script-src` 或将代码交由严格隔离的 Worker/opaque-origin iframe 运行。
   - **CSP 碰撞风险**：若平台网关（如 Nginx）下发了严苛的 `Content-Security-Policy`（禁止 `worker-src blob:` 或限制了 `sandbox` 属性），`three-live` 会执行 **fail-closed（安全闭锁）** 策略直接报错拒载，而不会降级回主线程 `eval`。配置网关头时必须为 3D 沙盒路径单独放行独立的 Worker / iframe 沙盒策略，同时严禁向业务主域暴露 `'unsafe-eval'`。
2. **浏览器 WebGL2 上下文数量上限与保活冲突**：
   - 主流桌面与移动浏览器对同一页面同时活跃的 WebGL2 上下文数量有严格硬件/进程限制（通常约 **8 ~ 16 个**）。超过上限会导致最旧的画布静默丢失上下文（`webglcontextlost`）。
   - 如果采用类似多标签页、历史版本对比流或后台 KeepAlive 常驻挂起策略，必须主动管理 `<three-live>` 实例的挂载/卸载或响应 `webglcontextlost`/`webglcontextrestored` 事件，防止画布切回前台时黑屏。
3. **受限子集与表达能力边界**：
   - **不支持任意 GLSL 与后处理**：自定义 `ShaderMaterial` / `RawShaderMaterial` 及 `EffectComposer` 无法跨端编译为 Filament 与 RealityKit 原生材质（会被静默降级为 `MeshStandardMaterial`）。复杂特效必须迁移至 `v1.4+` 引入的 loop-free **TSL**（`MeshStandardNodeMaterial`）。
   - **禁用外链加载**：沙盒剥离了 `fetch` 与 `TextureLoader`，LLM 无法在脚本中直接拉取第三方 CDN 上的 `.glb` 或贴图 URL；自定义贴图必须通过受控的 `--texture-pack` 管线离线内联或由平台对象存储预打包注入。
   - **几何规模天花板**：默认 **1,000 meshes / 100,000 顶点 / 16 张贴图** 的硬配额决定了它天然适合**概念原型、机械/电子/建筑结构拆解与教学交互模型**，不适合承载千万面级高精度数字孪生或写实影视级大场景。
4. **React 18 / 商业生态兼容细节**：
   - 相比 React 19 对 Custom Elements 属性与事件（`onMeshclick`）的原生支持，React 18 中仍须手动通过 `useRef` + `addEventListener('meshclick', ...)` 绑定自定义事件并维护额外 TS 类型声明。同时，若将 `three-live-cli` 放入后端容器运行无头渲染，需核查 Docker 镜像的 Node / Rust 二进制架构（x86_64/arm64）与软件光栅化内存开销。

### 6.2 对 SmartDiagram 架构的落地启示

结合 SmartDiagram 现有的技术栈（`apps/web` React 18 + KeepAlive 桌面壳、`apps/api-diagram` LangGraph 编排、`packages/slide-ir` + `packages/agents` 双轮质量门禁），`google/three-live` 存在两条高度契合的落地切入点：

#### 切入点一：作为 `/diagram` 工作台的“第 9 渲染引擎”（`three_live`）

目前 SmartDiagram 的 `apps/api-diagram/app/agents/orchestrator.py` 共挂载了 8 个生成 Agent 节点（7 个图形引擎 `excalidraw_agent`、`mermaid_agent`、`flow_agent`、`mindmap_agent`、`charts_agent`、`drawio_agent`、`infographic_agent` 及办公文档节点 `office_artifact_agent`）。引入 `three-live` 作为**第 9 渲染引擎**（3D 结构原型与空间交互图解），只需沿用现有注册规范即可低侵入扩展：

1. **后端编排与目录注册**：
   - 在 `apps/api-diagram/app/agents/catalog.py` 与 `router.py`（`ENGINE_DESCRIPTIONS`、`TASK_ROUTING_HINTS`、`EXPLICIT_MAPPINGS` 如 `@3d` / `@three`）新增 `three_live` 引擎路由；
   - 在 `orchestrator.py` 新增 `three_live_agent` 节点，提示词内置受限 Three.js IR 规范与按需 Domain Kits（`mechanical` / `architecture` / `science` / `electronics` / `industrial`）选型规则，引导模型在流式输出 `<code>...</code>` 时同时生成 `mesh.userData.interactivity` 点击解说或部件高亮逻辑。
2. **前端画布与生命周期适配**：
   - 在 `apps/web/src/shared/lib/config/diagramAgents.ts` 与 `apps/web/src/features/diagram/ui/layout/CanvasPanel.tsx` 注册 `ThreeLiveCanvas`；
   - **关键改造（对齐 `KeepAliveOutlet`）**：鉴于 `AppShell` 通过 `KeepAliveOutlet.tsx` 对后台模块保留状态，切换到 `/ppt` 或 `/video` 时应通知 `ThreeLiveCanvas` 暂停动画并在超过活跃画布配额时主动释放 WebGL2 上下文，切回前台时再凭 `canvasCode` 毫秒级重新 JIT 编译恢复，规避 8~16 个 WebGL2 上下文上限问题；
   - **导出能力复用**：复用 `export_agent` 与 `routes_exports.py`，在导出菜单直接增加标准 `.glb`（保留交互）、`.usdz`（支持 iOS 快速预览）及 `three-live-cli render --view=quad` 生成的高清 4 视图工程 PNG 图纸。

#### 切入点二：与 SmartSlide 多轮自检架构的同构融合

在 SmartDiagram 的 PPT 模块中，[`docs/SMARTSLIDE_DESIGN_PIPELINE.md`](./SMARTSLIDE_DESIGN_PIPELINE.md) 已经验证了一套极为成熟的工程方法论：**“模型提出设计候选 → 确定性代码做边界归一化与双层门禁 → 携带精确错因和上一候选源码进行第二轮定点修复 → 门禁通过后才写入正式版本历史”**。

这套范式完全可以无缝复刻到 `three_live_agent`（乃至扩展至 `apps/api-diagram` 现有的 `validator_agent.py` / `repair_agent.py`）：

```mermaid
flowchart LR
    A["three_live_agent\n生成受限 Three.js IR + Domain Kits"] --> B["确定性边界检查\nthree-live-cli validate --json"]
    B --> C{"几何/视锥/AABB/配额\n是否全部通过？"}
    C -- "否，首次重试" --> D["定点回传错因 (如 TL 错误码/穿模坐标)\n与上一候选脚本 → 修复生成"]
    D --> B
    C -- "是" --> E["无头 4 视图快照\nrender --view=quad --annotations"]
    E --> F["VLM 视觉门禁自检\n(对齐 SmartSlide 第二轮视觉审校)"]
    F -- "比例失衡或遮挡" --> D
    F -- "通过" --> G["持久化正式版本并交付前端渲染 / 导出 GLB"]
```

具体结合价值体现在三方面：
1. **终结 3D 生成的“盲飞”痛点**：LLM 写 3D 代码最容易出现“零件悬空未接地、相机取景只拍到一角、两个构件发生严重 AABB 穿模”。通过把 `three-live-cli validate --json` 接入 `validator_agent.py`，可在代码落地前零 LLM 成本拦截出框、穿模、超配额与禁用 API 问题。
2. **引入 4 视图视觉门禁（参照 SmartSlide + `video-coach-lab` 拼图思路）**：正如 `SmartSlide` 在输出前会进行空间碰撞与溢出校验（以及 `video-coach-lab` 用 2×2 拼图给 VLM 做视觉诊断），后端可在 `three-live-cli render --view=quad --grid --annotations` 生成的 4 视图正交工程拼图上接入 VLM 复核，并将精确构件名称与遮挡问题描述反馈给第二轮修复，实现真正的“几何 + 视觉”双闭环，彻底解决传统单轮代码生成“能跑但长得歪七扭八”的顽疾。
3. **跨模块复用潜力**：一旦第 9 引擎与上述校验流水线在 `/diagram` 跑通，未来还可进一步向 `/learn`（AI 学习路径中的 3D 物理/机械/电路可交互教学卡片）与 `/ppt`（SmartSlide 页面内嵌轻量交互 3D 模型）提供统一的资产编译与安全预览底座。
