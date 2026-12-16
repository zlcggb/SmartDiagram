"""Idempotent seed data for AI Learning Radar (daily AI GitHub issues & team project shares)."""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.common import utc_now
from app.models.learn_radar import LearnDailyIssue, LearnProjectShare

SEED_ISSUE_DATE = "2026-12-09"
_seed_lock = asyncio.Lock()


def _seed_timestamp() -> datetime:
    baseline = datetime(2026, 12, 8, 18, 0, 0, tzinfo=timezone.utc).replace(tzinfo=None)
    return min(utc_now() - timedelta(minutes=10), baseline)


def build_seed_daily_issue() -> dict[str, Any]:
    """Return the initial 2026-12-09 curated AI GitHub radar issue payload."""

    items: list[dict[str, Any]] = [
        {
            "rank": 1,
            "repo_key": "langchain-ai/langgraph",
            "name": "LangGraph",
            "repo_url": "https://github.com/langchain-ai/langgraph",
            "category": "Agent",
            "language": "Python",
            "total_stars": 14200,
            "daily_stars_gain": 428,
            "gain_metric_label": "GitHub Trending 日榜 +428",
            "gain_verified": True,
            "one_liner": "基于有向状态图的可控多智能体编排框架，原生支持持久化检查点与人工审批恢复。",
            "what_it_is": (
                "LangGraph 是以显式状态机（StateGraph）为核心的 Python 多智能体编排运行时。开发者通过定义强类型全局状态、节点函数与条件路由边，"
                "显式描述 Agent 的规划、工具调用、反思循环与子图嵌套，并依靠内建 Checkpointer 将每步快照持久化至 Postgres 或 SQLite。"
            ),
            "solves": "解决长链路 Agent 状态易丢失、循环失控、中断后无法从断点恢复等生产交付难题。",
            "try_scenario": "适合构建多步审校工作流、Human-in-the-loop 审批节点以及可观测的企业 Agent 后端。",
            "highlights": [
                "图状态机与循环边原生表达，避免隐藏提示词黑盒",
                "内置 Checkpoint 持久化，支持跨请求恢复与时间回溯",
                "支持流式 Token 与节点状态事件并发推送",
            ],
            "use_cases": [
                {
                    "title": "财务报销与合同双人复核 Agent",
                    "scenario": "企业财务系统需先由模型抽检发票，高风险单据暂停等待主管确认后再入账。",
                    "workflow": "构建提取→规则校验→interrupt_before人工审批→入账四个图节点，并将 thread_id 绑定单据编号持久化状态。",
                    "outcome": "审批挂起期间零内存占用，主管点击确认后从精确断点恢复并保留完整审计轨迹。",
                },
                {
                    "title": "多角色架构评审与代码自修流水线",
                    "scenario": "研发团队希望在 PR 提交时自动完成需求拆解、单测编写与失败自愈闭环。",
                    "workflow": "用 Supervisor 子图调度 Planner、Coder 与 Reviewer 节点，设置最大递归步数限制防止死循环。",
                    "outcome": "流式向前端推送每个节点思考进度，常见 Lint 与边界单测问题可自动收敛修复。",
                },
            ],
            "ai_import_prompt": (
                "请帮我将开源项目 LangGraph（https://github.com/langchain-ai/langgraph）集成到当前后端服务中。\n"
                "1. 先拉取或查阅该仓库 README 与 pyproject.toml，确认与本项目 Python/LangChain 依赖版本是否兼容；\n"
                "2. 执行 `pip install -U langgraph` 安装核心包（如需持久化请评估 `langgraph-checkpoint-sqlite` 或 Postgres checkpointer）；\n"
                "3. 在现有业务模块中创建一个最小可控 StateGraph 示例，包含 2 个处理节点、1 个条件边与 `thread_id` 状态持久化；\n"
                "4. 编写异步流式调用测试并用 pytest 验证断点续跑与最大步数保护正常通过。"
            ),
            "case_output_prompt": (
                "基于 LangGraph（https://github.com/langchain-ai/langgraph）的有向状态图与 Checkpoint 机制，"
                "请为我推演一个适合我们业务团队的「人工在环（Human-in-the-Loop）智能审批工作流」落地方案。\n"
                "请输出：1) 全局 State 数据结构与核心节点/条件边拓扑设计；2) 中断恢复与超期兜底策略；"
                "3) SSE 流式状态事件前后端契约；4) 生产上线前的防死循环、重试幂等与可观测性检查清单。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric modular state machine graph with glowing interconnected nodes, checkpoint snapshots and conditional branching pathways",
            "role": "featured",
        },
        {
            "rank": 2,
            "repo_key": "infiniflow/ragflow",
            "name": "RAGFlow",
            "repo_url": "https://github.com/infiniflow/ragflow",
            "category": "RAG",
            "language": "Python",
            "total_stars": 54800,
            "daily_stars_gain": 365,
            "gain_metric_label": "GitHub Trending 日榜 +365",
            "gain_verified": True,
            "one_liner": "融合深度文档版面理解与可追溯引用链的企业级 RAG 引擎。",
            "what_it_is": (
                "RAGFlow 是一款面向复杂非结构化文档的企业级检索增强生成平台，核心由 DeepDoc 视觉版面解析引擎、模板化分块器与多路融合检索系统组成。"
                "它能识别扫描 PDF、合并单元格表格、多栏排版和页眉页脚，将切分片段与原文坐标绑定并实现句级可信溯源。"
            ),
            "solves": "解决 PDF 复杂表格、跨页图文与扫描件切分失真导致的幻觉与无法溯源问题。",
            "try_scenario": "适用于金融合规报告、技术规范手册、合同审阅等高精度知识库问答。",
            "highlights": [
                "DeepDoc 版面分析保留表格与多栏结构语义",
                "可视化分块预览与原文坐标级引用回跳",
                "支持混合检索、Rerank 与多租户知识库隔离",
            ],
            "use_cases": [
                {
                    "title": "招投标规范与多表格技术标书核查",
                    "scenario": "法务与售前工程师需从数百页带复杂参数表的 PDF 标书中检索条款并比对偏差。",
                    "workflow": "启用 DeepDoc Table 解析模板导入文档，开启关键词+向量混合检索与 Rerank 精排，输出附带页码高亮链接。",
                    "outcome": "表格跨页错行率显著下降，回答中的每项指标均可一键跳转到 PDF 原文位置核验。",
                },
                {
                    "title": "研发内部架构手册与故障复盘助手",
                    "scenario": "工程团队文档分散在 Word、Markdown 与截图报告中，新人排障检索效率低。",
                    "workflow": "通过 RAGFlow API 批量建库并按部门权限隔离知识空间，配置对话模板严格约束无依据时拒答。",
                    "outcome": "排障问答准确引用历史 Postmortem 结论，减少幻觉建议误导线上操作。",
                },
            ],
            "ai_import_prompt": (
                "请帮我调研并接入开源项目 RAGFlow（https://github.com/infiniflow/ragflow）作为企业文档解析与检索后端。\n"
                "1. 阅读该仓库 README 与 `docker/docker-compose.yml`，核对宿主机内存/ES/MinIO 依赖与端口冲突；\n"
                "2. 提供本地 Docker Compose 一键启动与健康检查命令，以及仅调用其 HTTP API / Python SDK 建库与检索的轻量化接入方式；\n"
                "3. 在当前项目中封装一个 `RagFlowClient` 适配器，实现文档上传、解析状态轮询与带 `reference` 引用坐标的问答调用；\n"
                "4. 编写 Mock 集成测试验证异常超时降级与引用字段映射。"
            ),
            "case_output_prompt": (
                "请基于 RAGFlow（https://github.com/infiniflow/ragflow）的 DeepDoc 版面识别与混合检索架构，"
                "为我设计一套「高精度合同与规范文档问答系统」方案。\n"
                "请包含：1) PDF/Word/扫描件多模态解析管线选型；2) 针对表格、条款编号的分块策略优化；"
                "3) 引用回溯（Citation Grounding）前端交互与拒答阈值设计；4) 评测召回率与幻觉率的离线基准方案。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric document layout analysis pipeline transforming layered pages and grid tables into indexed semantic blocks with citation links",
            "role": "runner_up",
        },
        {
            "rank": 3,
            "repo_key": "langgenius/dify",
            "name": "Dify",
            "repo_url": "https://github.com/langgenius/dify",
            "category": "AI 应用",
            "language": "TypeScript",
            "total_stars": 98600,
            "daily_stars_gain": 312,
            "gain_metric_label": "GitHub Trending 日榜 +312",
            "gain_verified": True,
            "one_liner": "可视化编排工作流、RAG 管线与模型网关的一体化 LLM 应用开发平台。",
            "what_it_is": (
                "Dify 是一个集成了可视化 Workflow 画布、Prompt IDE、知识库管理、插件工具集与统一模型供应商网关的开源 LLMOps 平台。"
                "前端以 React/Next.js 提供低代码画布编排，后端以 Python API 驱动执行引擎，可一键将复杂工作流发布为 WebApp 或标准 REST/SSE API。"
            ),
            "solves": "降低跨团队协作搭建 AI 原型、Prompt 迭代与 API 发布的工程门槛。",
            "try_scenario": "适合产品、运营与工程团队快速验证内部助手、客服工单分类与知识检索服务。",
            "highlights": [
                "拖拽式 Workflow 画布支持条件分支与工具节点",
                "统一托管多模型供应商与 Prompt 版本管理",
                "开箱即用 WebApp 与标准 OpenAPI 发布能力",
            ],
            "use_cases": [
                {
                    "title": "智能客服工单分流与草稿回复生成",
                    "scenario": "运营人员需要根据用户反馈动态调整意图分类规则，而不想每次修改都等待后端发版。",
                    "workflow": "在 Dify 画布中串联意图分类器、知识库检索与 HTTP 业务查询节点，并将 Workflow API 嵌入现有客服系统。",
                    "outcome": "运营可直接在画布迭代提示词并灰度发布版本，工程仅维护稳定的外围业务接口。",
                },
                {
                    "title": "多模型对比评测与内部 AI 工具超市",
                    "scenario": "团队希望统一管理 OpenAI、DeepSeek 与私有部署模型 Key，快速上线周报/翻译等内部工具。",
                    "workflow": "在 Dify 中配置统一供应商凭证与限额，创建多个轻量应用并输出 iframe 或 API Key 给业务门户。",
                    "outcome": "消除多套胶水脚本重复建设，统一收集每次调用的耗时、Token 消耗与用户点踩反馈。",
                },
            ],
            "ai_import_prompt": (
                "请参考开源项目 Dify（https://github.com/langgenius/dify）的 API 契约与工作流编排规范，协助我完成接入或本地部署。\n"
                "1. 检查仓库 README 与 `docker/docker-compose.yaml`，梳理本地启动所需环境变量与端口配置；\n"
                "2. 如果仅将 Dify 作为外部编排引擎接入本项目，请在现有后端新增异步流式客户端封装 `/v1/workflows/run` 与 `/v1/chat-messages`；\n"
                "3. 确保正确透传 SSE `workflow_started`、`node_finished` 与 `message` 事件给前端；\n"
                "4. 增加 API Key 安全校验（禁止硬编码）及 Mock SSE 单元测试。"
            ),
            "case_output_prompt": (
                "结合 Dify（https://github.com/langgenius/dify）的可视化 Workflow 与 LLMOps 能力，"
                "请帮我输出一份「企业内部 AI 应用中台」的架构设计方案。\n"
                "要求涵盖：1) 产品/运营可视化编排与工程代码模块的职责边界；2) 模型路由与敏感数据脱敏网关设计；"
                "3) 工作流版本发布、AB 测试与日志审计闭环；4) 从 PoC 过渡到高并发生产的扩缩容建议。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric visual workflow canvas with connected modular nodes, branching switches, API gateway hub and clean geometric blocks",
            "role": "runner_up",
        },
        {
            "rank": 4,
            "repo_key": "vllm-project/vllm",
            "name": "vLLM",
            "repo_url": "https://github.com/vllm-project/vllm",
            "category": "模型与推理",
            "language": "Python",
            "total_stars": 49200,
            "daily_stars_gain": 274,
            "gain_metric_label": "GitHub Trending 日榜 +274",
            "gain_verified": True,
            "one_liner": "基于 PagedAttention 的高吞吐、低显存碎片开源大模型推理引擎。",
            "what_it_is": (
                "vLLM 是专为大语言模型与多模态模型打造的分布式高吞吐推理与服务引擎。其首创的 PagedAttention 算法借鉴操作系统虚拟内存分页思想管理 KV Cache，"
                "配合 Continuous Batching 动态组批与 CUDA Graph 算子优化，在提供 OpenAI 兼容服务端点的同时成倍提升 GPU 利用率。"
            ),
            "solves": "大幅提升高并发下 KV Cache 显存利用率与首字延迟表现。",
            "try_scenario": "私有化部署 Qwen、Llama、DeepSeek 等开源模型并暴露 OpenAI 兼容接口。",
            "highlights": [
                "PagedAttention + Continuous Batching 显著提高并发吞吐",
                "支持张量并行、FP8/AWQ 量化与 Speculative Decoding",
                "兼容 OpenAI API 协议，可直接接入现有网关",
            ],
            "use_cases": [
                {
                    "title": "私有化内网 OpenAI 兼容模型底座",
                    "scenario": "研发或涉密业务要求数据不出内网，需在多卡 GPU 服务器上承载数十并发的编码与问答请求。",
                    "workflow": "使用 `vllm serve` 启动量化版 Qwen/DeepSeek 并配置 Tensor Parallelism，前端与 Agent 网关无缝指向其 `/v1` 接口。",
                    "outcome": "相比原生 Transformers 推理吞吐提升数倍，长上下文下极少出现显存碎片导致的 OOM。",
                },
                {
                    "title": "结构化 JSON 输出与批量离线标注流水线",
                    "scenario": "需要将百万级客服文本清洗为严格遵循 JSON Schema 的标签数据，要求零格式解析报错。",
                    "workflow": "开启 vLLM Guided Decoding（`response_format` / JSON Schema 约束）与异步并发批处理脚本。",
                    "outcome": "100% 保证输出合法 JSON 字段，单位 Token 推理硬件成本显著下降。",
                },
            ],
            "ai_import_prompt": (
                "请参考开源项目 vLLM（https://github.com/vllm-project/vllm）帮我规划本地或服务器 OpenAI 兼容推理端点接入。\n"
                "1. 查阅仓库 README 中安装前置条件（CUDA / Python 版本 / GPU 显存要求）与 `vllm serve` 启动参数；\n"
                "2. 为当前项目的 LLM 配置层增加一组可直接切换至私有 vLLM 的配置示例（`OPENAI_BASE_URL`、模型名、超时与并发上限）；\n"
                "3. 验证流式输出、`extra_body` 引导式 JSON 约束以及健康检查探针 `/health`；\n"
                "4. 若当前开发机无 NVIDIA GPU，请给出平滑回退到云端 OpenAI 兼容端点或 Mock 压测脚本的方案。"
            ),
            "case_output_prompt": (
                "请基于 vLLM（https://github.com/vllm-project/vllm）的 PagedAttention、Continuous Batching 与量化特性，"
                "为我推演一份「高并发私有大模型推理服务容量规划与架构方案」。\n"
                "请包含：1) 显存估算公式（模型权重 + KV Cache + 并发窗口）；2) TP/PP 并行、Prefix Caching 与 FP8/AWQ 取舍；"
                "3) 网关层队列限流、首字延迟（TTFT）与吞吐监控指标设计。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric high-throughput GPU compute matrix with paged memory blocks streaming smoothly into parallel inference lanes",
            "role": "list",
        },
        {
            "rank": 5,
            "repo_key": "cline/cline",
            "name": "Cline",
            "repo_url": "https://github.com/cline/cline",
            "category": "开发工具",
            "language": "TypeScript",
            "total_stars": 46500,
            "daily_stars_gain": 249,
            "gain_metric_label": "GitHub Trending 日榜 +249",
            "gain_verified": True,
            "one_liner": "运行在 IDE 内的自主编码助手，支持文件变更审阅、终端执行与 MCP 工具扩展。",
            "what_it_is": (
                "Cline 是一款开源的 VS Code 自主软件工程插件，采用人类审阅在环（Human-in-the-loop）的 Agent 架构。"
                "它能主动检索项目树、生成文件 Diff、运行终端测试命令并读取报错自修复，还可通过 Model Context Protocol (MCP) 接入任意外部数据源。"
            ),
            "solves": "将模型建议升级为可控的读写代码、运行单测并逐步确认的端到端工程工作流。",
            "try_scenario": "日常代码重构、故障排查、补充单测以及连接内部 MCP 工具链。",
            "highlights": [
                "每次文件改写与命令执行均可逐步人工确认",
                "原生支持 MCP 协议接入数据库、文档与浏览器工具",
                "支持自定义 OpenAI 兼容端点与上下文追踪",
            ],
            "use_cases": [
                {
                    "title": "旧模块跨文件重构与自动化单测补齐",
                    "scenario": "团队需要把遗留服务层拆分重构并补齐 pytest/vitest 覆盖率，但逐文件手动改写耗时易漏。",
                    "workflow": "在 IDE 中让 Cline 先制定修改计划，逐文件展示 Diff 供工程师确认，再授权执行单测并根据报错自动收敛。",
                    "outcome": "所有变更均处于 Git 可视 Diff 审查下，既享受全自动闭环又防止大模型误改关键配置。",
                },
                {
                    "title": "定制团队内部 MCP Server 打通研发上下游",
                    "scenario": "开发者希望在写代码时直接查询内部数据库 Schema、Swagger 契约或线上错误日志。",
                    "workflow": "编写轻量 MCP Server 并在 Cline 中挂载，在对话中直接让其查库结构后生成强类型后端与前端代码。",
                    "outcome": "消除跨系统复制粘贴上下文的割裂感，显著减少接口字段拼写错误。",
                },
            ],
            "ai_import_prompt": (
                "请参考开源项目 Cline（https://github.com/cline/cline）的工作流与 MCP 扩展机制，帮助我为当前项目完善 AI 编码协作配置。\n"
                "1. 查看仓库 README 与 MCP 配置说明，分析本项目适合暴露哪些只读研发辅助能力（如目录约束、测试命令、代码规范）；\n"
                "2. 为本项目编写清晰的 `.clinerules` 或工程规范指引文件（严格禁止泄露密钥与未经许可改动生产配置）；\n"
                "3. 给出配置自定义 OpenAI 兼容模型端点的建议参数，并验证项目内核心测试命令可被安全调用。"
            ),
            "case_output_prompt": (
                "围绕 Cline（https://github.com/cline/cline）的「人机审阅自主编码 + MCP 工具扩展」模式，"
                "请为研发团队推演一套「安全可控的 AI 结对工程规范与内部 MCP 工具链方案」。\n"
                "请输出：1) 读写权限分级与高危命令审批边界；2) 值得优先封装的 3 个内部 MCP 工具设计；"
                "3) 上下文窗口压缩与代码变更回归验收流程。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric software engineering workbench with split code diff panes, terminal pipeline and modular plugin connectors",
            "role": "list",
        },
        {
            "rank": 6,
            "repo_key": "browser-use/browser-use",
            "name": "Browser Use",
            "repo_url": "https://github.com/browser-use/browser-use",
            "category": "Agent",
            "language": "Python",
            "total_stars": 61300,
            "daily_stars_gain": 215,
            "gain_metric_label": "GitHub Trending 日榜 +215",
            "gain_verified": True,
            "one_liner": "让大模型直接感知 DOM 与视觉截图并可靠操控真实浏览器的 Agent 框架。",
            "what_it_is": (
                "Browser Use 是基于 Playwright 与多模态大模型的开源浏览器自动化 Agent 框架。"
                "它在运行时实时抽取页面可交互元素树并在截图上叠加视觉索引标号，将动作空间抽象为点击、输入、滚动、切换标签页与自定义函数，大幅提高跨网站泛化率。"
            ),
            "solves": "打通无开放 API 网页系统的自动化操作与结构化数据抽取。",
            "try_scenario": "自动化竞品调研、表单回归测试、跨后台信息汇总（需合规授权页面）。",
            "highlights": [
                "DOM 语义树与视觉标号结合，降低坐标漂移",
                "基于 Playwright 支持多标签页与上下文恢复",
                "可自定义动作工具并约束可执行站点边界",
            ],
            "use_cases": [
                {
                    "title": "零脆片化（Zero-Selector）端到端 UI 巡检测试",
                    "scenario": "前端迭代频繁导致传统 CSS/XPath 自动化测试脚本极易因样式调整而大面积失效。",
                    "workflow": "用自然语言描述核心验收路径，通过 Browser Use 在预览环境自动寻路操作并记录截图与失败步骤。",
                    "outcome": "减少维护脆弱定位器的人力成本，能够自动适应按钮文案或局部布局微调。",
                },
                {
                    "title": "内部后台数据核对与结构化报表抓取",
                    "scenario": "多个老旧内部管理后台缺少导出接口，运营需每周人工翻页核对订单与物流状态。",
                    "workflow": "配置域名白名单与只读凭据，利用 Browser Use 定时打开授权页面抽取字段并通过 Pydantic 输出规范 JSON。",
                    "outcome": "将重复跨页抄录工作自动化，严格限制在白名单域名内运行以保障安全。",
                },
            ],
            "ai_import_prompt": (
                "请帮我在隔离测试环境中集成 Browser Use（https://github.com/browser-use/browser-use）。\n"
                "1. 阅读其 README 检查 Python 版本、Playwright 浏览器二进制依赖（`playwright install chromium`）及 LLM 视觉支持要求；\n"
                "2. 在测试或脚本目录编写一个安全受限的演示脚本：配置 `allowed_domains` 白名单、最大步数上限与无头模式；\n"
                "3. 通过本地项目已配置的 OpenAI 兼容模型完成对本地预览页（如 `http://127.0.0.1:5173`）的自动化验收与结构化 JSON 提取；\n"
                "4. 给出禁用反爬绕过、禁止保存明文凭据以及浏览器进程资源回收的工程守护措施。"
            ),
            "case_output_prompt": (
                "基于 Browser Use（https://github.com/browser-use/browser-use）的 DOM+视觉混合感知引擎，"
                "请设计一套「企业授权网页自动化与 E2E 智能巡检平台」方案。\n"
                "请说明：1) 域名白名单、凭据隔离与人工确认兜底安全模型；2) 异步任务队列与浏览器实例池资源管理；"
                "3) 执行录像、步骤截图回放与结构化校验失败重跑机制。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric browser viewport with highlighted geometric UI elements, automated cursor trajectory and structured data blocks",
            "role": "list",
        },
        {
            "rank": 7,
            "repo_key": "open-webui/open-webui",
            "name": "Open WebUI",
            "repo_url": "https://github.com/open-webui/open-webui",
            "category": "AI 应用",
            "language": "TypeScript",
            "total_stars": 95400,
            "daily_stars_gain": 189,
            "gain_metric_label": "GitHub Trending 日榜 +189",
            "gain_verified": True,
            "one_liner": "功能完备的可自托管多模型对话工作台，内置本地 RAG、角色权限与工具调用。",
            "what_it_is": (
                "Open WebUI 是一款开箱即用的自托管 AI 交互前端与轻量应用后台，采用 SvelteKit 与 Python FastAPI 构建。"
                "它同时支持 Ollama、vLLM、OpenAI 兼容接口与本地向量库，内置多用户 RBAC 权限、模型对比、Pipelines 扩展插件与网页/文档解析能力。"
            ),
            "solves": "为团队提供统一、安全、可扩展的私有大模型交互前端与权限管理。",
            "try_scenario": "内网快速搭建对接 Ollama / vLLM / OpenAI 的全员对话与文档问答门户。",
            "highlights": [
                "开箱支持多模型切换、对话对比与提示词库",
                "内置 RBAC 用户权限与文档知识库挂载",
                "支持 Pipelines 插件扩展自定义预处理逻辑",
            ],
            "use_cases": [
                {
                    "title": "企业内网全员统一 AI 门户与审计中心",
                    "scenario": "公司希望禁止员工将代码与文档粘贴至外部公网聊天站，但需要同样顺手的本地替代界面。",
                    "workflow": "通过 Docker 部署 Open WebUI 对接内网 vLLM/API 网关，集成 SSO 登录并开启部门模型可见性授权。",
                    "outcome": "一天内完成全员可用门户上线，对话记录与文档索引完全留在公司内网数据库。",
                },
                {
                    "title": "通过 Pipelines 注入定制业务检索与风控拦截",
                    "scenario": "标准聊天界面无法连接公司内部 CRM 或进行敏感词合规过滤。",
                    "workflow": "编写 Python Pipeline Filter 对用户输入先做敏感信息脱敏，再把自定义 API 检索上下文注入系统提示词。",
                    "outcome": "无需魔改核心前端代码即可持续迭代内部业务插件。",
                },
            ],
            "ai_import_prompt": (
                "请帮我调研 Open WebUI（https://github.com/open-webui/open-webui）的集成或自定义 Pipeline 接入方案。\n"
                "1. 阅读其 README 与 Docker 部署说明，整理环境变量配置（如 `OPENAI_API_BASE_URL`、`WEBUI_SECRET_KEY` 与持久化卷挂载）；\n"
                "2. 如果需要将当前项目后端作为模型或工具服务暴露给 Open WebUI，请设计兼容 OpenAI `/v1/chat/completions` 或 Pipelines 接口的适配层；\n"
                "3. 梳理 RBAC 角色隔离与反向代理（SSE 流式超时、WebSocket）配置要点，并提供本地启动验证清单。"
            ),
            "case_output_prompt": (
                "基于 Open WebUI（https://github.com/open-webui/open-webui）的多模型网关与 Pipelines 插件架构，"
                "请推演一套「面向百人研发与产品团队的私有 AI 工作台落地蓝图」。\n"
                "请涵盖：1) 分层权限与部门知识库隔离方案；2) 通过 Pipelines 接入内部研发/文档工具的设计；"
                "3) 内容合规过滤、用量统计与数据备份运维策略。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric multi-model chat workspace hub routing prompts from clean user consoles to modular model engines and knowledge vaults",
            "role": "list",
        },
        {
            "rank": 8,
            "repo_key": "ggml-org/llama.cpp",
            "name": "llama.cpp",
            "repo_url": "https://github.com/ggml-org/llama.cpp",
            "category": "模型与推理",
            "language": "C++",
            "total_stars": 81200,
            "daily_stars_gain": 164,
            "gain_metric_label": "GitHub Trending 日榜 +164",
            "gain_verified": True,
            "one_liner": "零外部重依赖的端侧与混合异构大模型推理基础设施，GGUF 生态核心。",
            "what_it_is": (
                "llama.cpp 是基于纯 C/C++ 与 ggml 张量库打造的高效端侧与本地大模型推理引擎，并定义了 GGUF 单文件量化权重标准。"
                "它无需臃肿的 Python/PyTorch 运行时，可充分榨取 Apple Silicon Metal、x86 AVX、CUDA 与 Vulkan 算力，并自带轻量 OpenAI 兼容 `llama-server`。"
            ),
            "solves": "在笔记本 CPU、Apple Silicon 与边缘设备上高效运行量化大模型。",
            "try_scenario": "本地离线隐私推理、开发机低成本验证小参数模型与结构化 JSON 语法约束输出。",
            "highlights": [
                "纯 C/C++ 实现，全面支持 Metal/CUDA/Vulkan 加速",
                "原生 GBNF 文法采样保障 JSON Schema 严格合规",
                "轻量 HTTP Server 便于集成桌面端与本地脚本",
            ],
            "use_cases": [
                {
                    "title": "开发机离线隐私编码与桌面端内置引擎",
                    "scenario": "开发者需要在断网环境下或客户端本地桌面 App 中跑 7B~14B 模型完成代码补全与摘要。",
                    "workflow": "使用 Homebrew/CMake 编译开启 Metal 的 `llama-server`，加载 Q4_K_M 量化 GGUF 模型提供本地推理。",
                    "outcome": "单机内存占用可控且无外部依赖冲突，启动秒级就绪。",
                },
                {
                    "title": "GBNF 语法强制约束零容错结构化抽取",
                    "scenario": "边缘设备上的小模型容易在复杂 Prompt 下输出损坏的 JSON 或多余解释文字。",
                    "workflow": "在调用 `llama-server` 时传入由 JSON Schema 自动编译的 GBNF grammar，在 Token 采样阶段硬截断非法字符。",
                    "outcome": "即使使用 3B/7B 小参数模型也能 100% 产出可直接反序列化的标准结构体。",
                },
            ],
            "ai_import_prompt": (
                "请帮我基于 llama.cpp（https://github.com/ggml-org/llama.cpp）搭建本机离线 OpenAI 兼容推理通道。\n"
                "1. 参照仓库 README 检查本机硬件编译/安装方式（macOS Metal 可用 `brew install llama.cpp` 或 CMake 编译）；\n"
                "2. 提供启动 `llama-server` 的标准命令模板（指定 `--host 127.0.0.1 --port 8081 -ngl 99` 与并发槽位 `-np`）；\n"
                "3. 在当前项目配置或测试脚本中验证通过 OpenAI SDK 指向 `http://127.0.0.1:8081/v1` 进行流式调用与 JSON Schema 约束输出；\n"
                "4. 给出模型体积与内存预留的防 OOM 检查建议。"
            ),
            "case_output_prompt": (
                "利用 llama.cpp（https://github.com/ggml-org/llama.cpp）的 GGUF 量化体系与 GBNF 语法采样约束，"
                "请为我设计一套「端云协同混合 AI 架构方案」。\n"
                "请分析：1) 哪些低敏/高频小任务（分类、草稿、本地脱敏）下沉到本地端侧模型；"
                "2) GGUF 量化精度（Q4_K_M vs Q8_0）与吞吐平衡；3) 端侧负载过高或能力不足时向云端大模型路由的降级策略。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric compact hardware edge chip executing quantized tensor blocks through strict geometric grammar filters",
            "role": "list",
        },
        {
            "rank": 9,
            "repo_key": "Aider-AI/aider",
            "name": "Aider",
            "repo_url": "https://github.com/Aider-AI/aider",
            "category": "开发工具",
            "language": "Python",
            "total_stars": 33700,
            "daily_stars_gain": None,
            "gain_metric_label": "未核实",
            "gain_verified": False,
            "one_liner": "命令行结对编程助手，深度整合 Git Repo Map 与自动 Diff 提交工作流。",
            "what_it_is": (
                "Aider 是一款专注于终端与 Git 工作流的开源 AI 结对编程 CLI 工具。"
                "它利用 Tree-sitter 解析全仓库 AST 生成紧凑的代码符号地图（Repo Map），以极低 Token 消耗帮模型理解跨文件调用关系，并将每次改动精准落盘为独立 Git Commit，还支持自动运行 Linter 与单测自修。"
            ),
            "solves": "帮助开发者在终端中用自然语言完成跨文件修改并保持干净 Git 历史。",
            "try_scenario": "老仓库架构探索、批量迁移脚本编写与自动化 Linter 修复循环。",
            "highlights": [
                "基于 Tree-sitter 构建全仓代码地图，精准节省上下文 Token",
                "每次变更自动生成清晰的 Git Commit 便于回滚",
                "支持自动运行测试与 Lint 并引导模型自修",
            ],
            "use_cases": [
                {
                    "title": "大型存量代码库跨模块接口迁移",
                    "scenario": "需要将项目里分散在几十个文件中的旧版 SDK 调用统一迁移到新接口规范。",
                    "workflow": "借助 Aider 的 Repo Map 定位所有引用文件，使用 Architect/Editor 双模型模式分批改动并自动运行 pytest。",
                    "outcome": "每步修改均有清晰 Git Commit，发现偏差随时 `git reset` 或 `/undo` 秒级回滚。",
                },
                {
                    "title": "语音/自然语言快速补全文档与边界单测",
                    "scenario": "开发完功能后需要快速针对核心服务补充异常分支单测并修复类型检查警告。",
                    "workflow": "启动 Aider 并配置 `--test-cmd` 与 `--auto-test`，只加入目标模块与测试文件作为上下文。",
                    "outcome": "模型自动根据测试失败堆栈迭代修改直至全绿通过。",
                },
            ],
            "ai_import_prompt": (
                "请参考开源项目 Aider（https://github.com/Aider-AI/aider）帮助我在本地配置安全的终端结对编程流。\n"
                "1. 查看仓库 README 与安装指引（推荐 `pipx install aider-chat` 或 `uv tool install aider-chat` 隔离安装）；\n"
                "2. 在当前仓库配置 `.aider.conf.yml`（或推荐启动参数）：指定只读规范文档、配置测试命令与禁用自动推送；\n"
                "3. 梳理如何对接当前团队的 OpenAI 兼容模型网关与 Architect 双模型模式；\n"
                "4. 总结将敏感文件（如 `.env`）加入 `.aiderignore` 的防泄漏安全规范。"
            ),
            "case_output_prompt": (
                "围绕 Aider（https://github.com/Aider-AI/aider）的 Repo Map AST 压缩技术与 Git 原子提交机制，"
                "请帮我设计一套「存量系统智能化重构与测试覆盖率提升 SOP」。\n"
                "请包含：1) 每次对话的上下文文件范围控制原则；2) Architect+Editor 双模型分工降本策略；"
                "3) 自动化 Lint/单测门禁与 Code Review 验收清单。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric terminal console linked to a structured AST code map tree and clean sequential git commit blocks",
            "role": "list",
        },
        {
            "rank": 10,
            "repo_key": "qdrant/qdrant",
            "name": "Qdrant",
            "repo_url": "https://github.com/qdrant/qdrant",
            "category": "RAG",
            "language": "Rust",
            "total_stars": 23900,
            "daily_stars_gain": None,
            "gain_metric_label": "未核实",
            "gain_verified": False,
            "one_liner": "Rust 编写的高性能向量搜索引擎，支持丰富元数据过滤与稀疏/稠密混合检索。",
            "what_it_is": (
                "Qdrant 是基于 Rust 从零构建的高性能向量数据库与相似度检索引擎。"
                "它深度融合 HNSW 图索引与结构化 Payload 过滤索引，支持稠密向量、稀疏向量（BM25/SPLADE）及多向量迟交互（ColBERT）的原生混合查询与 RRF 融合，并提供二值/标量量化大幅压降内存开销。"
            ),
            "solves": "解决大规模多租户向量检索下过滤条件与召回延迟难以兼得的问题。",
            "try_scenario": "企业级权限感知 RAG 底座、跨文档去重以及毫秒级混合向量召回。",
            "highlights": [
                "Payload 过滤与 HNSW 索引深度融合，避免先检索再过滤空洞",
                "原生支持二值/标量量化大幅压缩内存占用",
                "支持单机轻量部署与分布式集群水平扩展",
            ],
            "use_cases": [
                {
                    "title": "多租户权限隔离的知识库混合检索底座",
                    "scenario": "企业知识库需严格按租户 ID、部门角色和文档有效日期过滤，同时兼顾语义和专有名词精确匹配。",
                    "workflow": "为 `tenant_id` 建立 Payload Keyword 索引并启用 `is_tenant=True` 分区优化，同时写入稠密与稀疏向量做 RRF 融合。",
                    "outcome": "过滤检索在毫秒级稳定返回 Top-K，杜绝越权召回与稀疏专有名词漏召问题。",
                },
                {
                    "title": "千万级商品/素材向量量化高性价比检索",
                    "scenario": "全精度浮点向量内存占用过高，希望在可控精度损失内显著降低服务器成本。",
                    "workflow": "开启 Scalar Int8 或 Binary 量化配合磁盘存储原向量、内存中仅保留量化索引与重排机制。",
                    "outcome": "内存开销降低 4~32 倍的同时保持极高的 Top-10 召回率。",
                },
            ],
            "ai_import_prompt": (
                "请帮我将向量数据库 Qdrant（https://github.com/qdrant/qdrant）以生产级方式接入当前项目。\n"
                "1. 阅读仓库 README，了解通过 Docker 启动单机服务及在当前 Python 环境中引入 `qdrant-client` 的步骤；\n"
                "2. 检查项目现有向量存储接口（如 `QDRANT_URL` / `QDRANT_COLLECTION` 配置），设计向后兼容的集合初始化与 Payload 索引建立脚本；\n"
                "3. 实现基于 `tenant_id` 强制过滤的 upsert、混合检索（Prefetch + Fusion）以及超时降级逻辑；\n"
                "4. 使用 Qdrant 内存模式（`:memory:`）编写完整单元测试，确保无需外部容器即可验证过滤隔离与召回正确性。"
            ),
            "case_output_prompt": (
                "基于 Qdrant（https://github.com/qdrant/qdrant）的 Payload-aware HNSW 索引、稀疏稠密混合检索与量化能力，"
                "请为我推演一套「支持千万级文档且严格多租户隔离的企业级向量检索架构」。\n"
                "请涵盖：1) Collection 分片与 `is_tenant` 物理/逻辑隔离方案；2) 稠密+稀疏+Rerank 召回链路延迟预算分配；"
                "3) Scalar/Binary 量化重排参数选型与离线召回评估方法。"
            ),
            "cover_image_url": None,
            "cover_image_prompt": "Isometric crystalline 3D vector space lattice with glowing coordinate clusters, metadata filter gates and high-speed search rays",
            "role": "list",
        },
    ]

    return {
        "issue_date": SEED_ISSUE_DATE,
        "title": "AI 开源趋势日报 · 2026-12-09",
        "subtitle": "聚焦总 Star > 1,000 的高增长 AI 开源项目，严格区分可核实日增与未核实指标",
        "summary": (
            "本期筛选 10 个兼具工程落地价值与社区热度的 AI 开源项目，覆盖 Agent 编排、企业 RAG、"
            "LLM 应用平台、推理引擎与编码助手五大方向；前 8 项具备可核实 GitHub Trending 日榜增量，"
            "其余 2 项明确标注为「未核实」并按总 Star 单独列示。"
        ),
        "methodology_note": (
            "入选基线：GitHub 总 Star > 1,000。具备明确 GitHub Trending 日榜增量的项目标为"
            "「GitHub Trending 日榜 +N」并按日增降序排前；未获取权威日增的项目标为「未核实」并按总 Star 降序单列，绝不混排。"
        ),
        "source_mode": "curated_daily",
        "featured_repo_key": "langchain-ai/langgraph",
        "runner_up_repo_keys": ["infiniflow/ragflow", "langgenius/dify"],
        "items": items,
    }


def build_seed_project_shares() -> list[dict[str, Any]]:
    """Return 3 initial team-recommended AI project shares with masked author names."""

    base_time = _seed_timestamp()
    return [
        {
            "title": "Langfuse — 开源 LLM 可观测性与评估平台",
            "one_liner": "全链路记录 Prompt、Token 成本、延迟与人工/LLM-as-a-Judge 评测打分。",
            "project_url": "https://github.com/langfuse/langfuse",
            "category": "Agent",
            "tags": ["Observability", "Eval", "Tracing"],
            "why_recommend": "我们在多 Agent 排障和回归评测集对比时最依赖的工具，能直观定位慢节点与提示词退化。",
            "repo_full_name": "langfuse/langfuse",
            "author_name": "ch***",
            "author_avatar_url": None,
            "likes_count": 12,
            "pinned": True,
            "created_at": base_time,
        },
        {
            "title": "Mem0 — 面向 AI 应用的持久记忆层",
            "one_liner": "为对话式 Agent 提供跨会话用户偏好抽取、冲突合并与语义记忆检索。",
            "project_url": "https://github.com/mem0ai/mem0",
            "category": "RAG",
            "tags": ["Memory", "Agent", "Personalization"],
            "why_recommend": "比单纯把历史聊天塞进向量库更精准，支持图记忆和增量更新，适合学习路径个性化辅导。",
            "repo_full_name": "mem0ai/mem0",
            "author_name": "zh***",
            "author_avatar_url": None,
            "likes_count": 8,
            "pinned": False,
            "created_at": base_time - timedelta(hours=2),
        },
        {
            "title": "LiteLLM — 统一多模型路由与预算代理网关",
            "one_liner": "用标准 OpenAI 格式统一调用 100+ 大模型供应商，内置降级重试与虚拟 Key 限额。",
            "project_url": "https://github.com/BerriAI/litellm",
            "category": "模型与推理",
            "tags": ["Gateway", "Routing", "Cost-Control"],
            "why_recommend": "内部接入多家模型和本地 vLLM 时非常省心，故障转移与费用分摊策略清晰。",
            "repo_full_name": "BerriAI/litellm",
            "author_name": "li***",
            "author_avatar_url": None,
            "likes_count": 5,
            "pinned": False,
            "created_at": base_time - timedelta(hours=5),
        },
    ]


async def ensure_seed_data(session: AsyncSession) -> dict[str, int]:
    """Idempotently seed initial daily issue and team shares with concurrency locking."""

    async with _seed_lock:
        seeded_issues = 0
        seeded_shares = 0

        existing_issue = (
            await session.execute(select(LearnDailyIssue.id).limit(1))
        ).first()
        if existing_issue is None:
            issue_data = build_seed_daily_issue()
            now = _seed_timestamp()
            session.add(
                LearnDailyIssue(
                    issue_date=issue_data["issue_date"],
                    title=issue_data["title"],
                    subtitle=issue_data["subtitle"],
                    summary=issue_data["summary"],
                    methodology_note=issue_data["methodology_note"],
                    source_mode=issue_data["source_mode"],
                    featured_repo_key=issue_data["featured_repo_key"],
                    runner_up_repo_keys_json=issue_data["runner_up_repo_keys"],
                    items_json=issue_data["items"],
                    created_by_user_id=None,
                    created_at=now,
                    updated_at=now,
                )
            )
            try:
                await session.flush()
                await session.commit()
                seeded_issues = 1
            except IntegrityError:
                await session.rollback()

        existing_url_rows = (
            await session.execute(select(LearnProjectShare.project_url))
        ).all()
        existing_urls = {
            str(row[0]).strip()
            for row in existing_url_rows
            if row and isinstance(row[0], str) and row[0].strip()
        }

        pending_shares: list[LearnProjectShare] = []
        for share_data in build_seed_project_shares():
            project_url = share_data["project_url"].strip()
            if project_url in existing_urls:
                continue
            existing_urls.add(project_url)
            created_at = share_data["created_at"]
            pending_shares.append(
                LearnProjectShare(
                    tenant_id="default",
                    author_user_id=None,
                    author_name=share_data["author_name"],
                    author_avatar_url=share_data["author_avatar_url"],
                    title=share_data["title"],
                    one_liner=share_data["one_liner"],
                    project_url=project_url,
                    repo_full_name=share_data["repo_full_name"],
                    category=share_data["category"],
                    tags_json=share_data["tags"],
                    why_recommend=share_data["why_recommend"],
                    likes_count=share_data["likes_count"],
                    pinned=share_data["pinned"],
                    created_at=created_at,
                    updated_at=created_at,
                )
            )

        if pending_shares:
            for share in pending_shares:
                session.add(share)
            try:
                await session.flush()
                await session.commit()
                seeded_shares = len(pending_shares)
            except IntegrityError:
                await session.rollback()

        return {
            "seeded_issues": seeded_issues,
            "seeded_shares": seeded_shares,
        }
