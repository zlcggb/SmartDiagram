"""Visual-first AI engineering curriculum: Agent Memory Architecture & Eval Flywheel.

Exports ``PATH_AGENT_MEMORY_EVALS`` for the ``evals`` track (7-node DAG),
covering context compaction, layered long-term memory, golden evaluation gates,
knowledge graph compilation, privacy/decay governance, LLM-as-a-Judge alignment,
and synthetic data distillation.
"""

from __future__ import annotations

from textwrap import dedent
from typing import Any

__all__ = ["PATH_AGENT_MEMORY_EVALS"]


def _block(text: str) -> str:
    """Normalize indentation and outer whitespace for multi-line text and snippets."""
    return dedent(text).strip()


PATH_AGENT_MEMORY_EVALS: dict[str, Any] = {
    "id": "agent-memory-evals",
    "title": "记忆架构与评测飞轮",
    "subtitle": "构建防失忆的分层长期记忆、个人知识织网、黄金评测门禁、裁判对齐与模型蒸馏进化闭环",
    "track": "evals",
    "level": "AI 产品进化 / 质量工程",
    "estimated_hours": 8,
    "tags": [
        "Context Compaction",
        "Mem0",
        "Graph Memory",
        "Golden Eval",
        "LLM-as-a-Judge",
        "Distillation",
    ],
    "accent_color": "#db2777",
    "summary": (
        "AI 应用上线只是第一天。想要产品越用越懂用户、改版永不退化且算力越跑越省，"
        "必须同时打通“记忆架构”与“评测飞轮”两大中枢：上层用上下文预算与分层知识网络防失忆、保隐私，"
        "下层用黄金评测集、对齐裁判与模型蒸馏把线上每次反馈变成系统进化的燃料。"
    ),
    "nodes": [
        {
            "id": "mem-01-context-compaction",
            "title": "长对话压缩与上下文预算",
            "subtitle": "告别“聊到第 20 轮就忘掉初衷且账单飙升”：用航海行囊四分桶管好有限窗口",
            "stage": "L1 · 上下文预算与分层记忆",
            "stage_order": 1,
            "difficulty": "beginner",
            "estimated_minutes": 40,
            "tags": ["Context Compaction", "Token 预算", "Lost in the Middle", "滑动摘要", "tiktoken"],
            "prerequisites": [],
            "summary": (
                "把所有历史对话原封不动往模型窗口里塞，不仅让 Token 账单按平方级暴涨，"
                "还会触发“中间迷失（Lost in the Middle）”让关键规则沉底失效。"
                "这节课教你像整理远航行囊一样做四分桶配额与后台无感压缩，既保住核心推理锚点又省下大半费用。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "远航背包必须分格限重，陈旧闲聊压成薄卡片，关键海图永远置顶",
                    "metaphor": (
                        "模型的上下文窗口就像船长出海随身背的行囊：容量和体力都有限。"
                        "如果每次聊完一件事就把旧船票、天气闲聊全原样塞进箱子，箱子很快拉不上拉链，"
                        "最关键的航海目标和忌口海图反倒被压在箱底正中间谁也翻不到。"
                        "老练的大副会把行囊分成四格：最顶层永远贴着规则与核心事实，中间放压缩成薄卡片的旧摘要，底部留足最近几轮原话。"
                    ),
                    "pain_point": (
                        "聊天超过十几轮后 AI 突然无视系统红线或忘记最初目标；账单随轮数几何暴涨，"
                        "或同步做历史总结时让前端对话卡顿 5 秒钟。"
                    ),
                },
                "glossary": [
                    {
                        "term": "中间迷失（Lost in the Middle）",
                        "plain": "长上下文里模型对开头和结尾注意力最高，埋在正中间的指令和事实极易被忽略。",
                        "analogy": "就像三百页厚书里夹在正中间的一张便签，翻书时最容易一扫而过看不见。",
                    },
                    {
                        "term": "四分桶预算（4-Bucket Budget）",
                        "plain": "把总 Token 额度按比例切分给系统规则、置顶核心事实、滑动历史摘要与最近 N 轮原话。",
                        "analogy": "行囊固定分四格：证件格、地图格、压缩日记格和当日工具格，谁超重就先整理谁。",
                    },
                    {
                        "term": "滑动压缩（Rolling Compaction）",
                        "plain": "当对话接近窗口阈值（如 75%）时，把较早的对话段折叠成精简摘要并释放原话空间。",
                        "analogy": "把厚厚一沓旧报纸提炼成三行手账卡片塞进兜里，腾出书包继续装新东西。",
                    },
                    {
                        "term": "推理锚点（Reasoning Anchors）",
                        "plain": "压缩历史时点名强制保留的核心状态：当前目标、已确认决策、文件路径与关键报错码。",
                        "analogy": "哪怕把日记删减九成，目的地坐标、船体暗礁位置和船长禁令一个字也不能删。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手对比：第 25 轮长对话时，行囊怎么装才不爆仓不失忆？",
                    "subtitle": "切换两种上下文策略，观察关键规则为何会在长对话中悄悄失效",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "聊了 25 轮后关键限制被遗忘",
                            "input_prompt": "用户第 25 轮追问：按我们第 2 轮定好的低盐预算清单，帮我出今晚采购表",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "中间迷失",
                                "steps": [
                                    {"label": "第1步全塞", "detail": "把 1~24 轮全部废话原封不动拼接进 prompt", "state": "warn"},
                                    {"label": "第2步淹没", "detail": "第 2 轮预算红线被埋在第 9000 字正中间", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "模型忽略预算红线，每次输入还要付上万 Token 费用", "state": "fail"},
                                ],
                                "outcome": "不仅多花 6 倍算力费，模型还开出超预算重盐菜单，用户觉得 AI 根本没听懂人话。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "四桶清晰",
                                "steps": [
                                    {"label": "第1步分桶", "detail": "系统规则+低盐预算锚点置顶，仅保留近 4 轮原话", "state": "ok"},
                                    {"label": "第2步压缩", "detail": "第 1~20 轮由后台异步折叠为 300 字结构化摘要卡", "state": "ok"},
                                    {"label": "第3步稳答", "detail": "总长恒定在预算内，核心红线紧贴首尾高注意力区", "state": "ok"},
                                ],
                                "outcome": "每次请求成本压降 70%，低盐预算约束 100% 被遵守且对话丝毫不卡顿。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "摘要压缩把关键报错码抹掉了",
                            "input_prompt": "继续排查刚才提到的报错代码 ERR_DB_LOCK_409",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "锚点丢失",
                                "steps": [
                                    {"label": "第1步泛写", "detail": "用“总结一下刚才聊了啥”让模型自由发挥摘要", "state": "warn"},
                                    {"label": "第2步丢细节", "detail": "摘要只写了“用户遇到数据库错误”，丢掉精确编号", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "下一轮追问时模型失去具体报错码开始胡猜", "state": "fail"},
                                ],
                                "outcome": "自由式摘要把最值钱的技术锚点当噪音删掉了，后续排查彻底走偏。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "锚点锁定",
                                "steps": [
                                    {"label": "第1步立规", "detail": "压缩 Prompt 强制指定保留实体/决策/报错码清单", "state": "ok"},
                                    {"label": "第2步异步跑", "detail": "达到 75% 窗口水位时在后台队列更新摘要卡", "state": "ok"},
                                    {"label": "第3步接力", "detail": "新轮次读到完整 `ERR_DB_LOCK_409` 并立刻接着排查", "state": "ok"},
                                ],
                                "outcome": "既压薄了对话体积，又像交接班清单一样稳稳保住所有精准工作状态。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：四分桶上下文预算与后台无感触发压缩流程",
                    "caption": "先按 Token 预算装填四大区域，超出水位线时异步把旧对话压薄成带锚点的摘要卡片。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 收到新提问，用 tiktoken 统计总占用"] --> B{"② 历史对话超出预算阈值（75%）？"}
                          B -->|"未超限"| C["③ 直接按四分桶装填上下文窗口"]
                          B -->|"已超限"| D["④ 异步触发后台压缩，折叠早期轮次"]
                          D --> E["⑤ 强制锁定推理锚点（目标/决策/报错码）"]
                          E --> C
                          C --> F["⑥ 组装输出：规则+核心事实+摘要卡+近 N 轮"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "AI 编程助手聊到第 30 轮突然把前面修好的接口改回原样",
                        "scene": "开发者用长窗口连续修 bug，前 20 轮明确敲定了不能动数据库字段，到第 30 轮全量塞入 4 万字上下文后模型直接违规改表。",
                        "before": "全量拼接历史聊天记录且不做分区保护，老约定被海量代码报错日志淹没在中间地带，单次调用费用高达 0.8 元。",
                        "after": "上线四分桶预算管理器：把项目红线置顶进置顶事实桶，15 轮之前的报错过程由后台压缩并强制保留“已修改文件名与禁止事项”锚点。",
                        "result": "上下文体积稳定在 6000 Token 左右，长对话返工率下降 78%，单轮费用降为原来的四分之一。",
                    },
                    {
                        "title": "前台同步总结历史对话，导致用户每聊第 10 句界面就白屏卡顿 6 秒",
                        "scene": "客服系统设定满 10 轮就触发历史压缩，工程师把压缩请求同步串联在主回复链路前面。",
                        "before": "第 10 轮用户发完消息后必须先等 4 秒摘要总结、再等 3 秒正式作答，经常触发超时重试。",
                        "after": "改为当历史超过 70% 水位时，先用截断安全线发主请求保首字响应，同时后台 Worker 异步生成摘要供下一轮读取。",
                        "result": "首字延迟始终稳在 0.7 秒以内，压缩动作对用户彻底零感知。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Letta (MemGPT)",
                        "repo_or_url": "https://github.com/letta-ai/letta",
                        "problem": "LLM 上下文窗口就像有限的物理内存，一旦长对话或任务链超出限制就会直接崩溃或失忆。",
                        "solution": "借鉴操作系统虚拟内存分页机制，将上下文划分为核心工作区与可分页换出的归档/回忆区，超出阈值自动触发归纳换出。",
                        "takeaway": "上下文窗口不是无限硬盘，必须像操作系统的内存管理器一样主动做配额预算与冷热置换。",
                    },
                    {
                        "name": "tiktoken",
                        "repo_or_url": "https://github.com/openai/tiktoken",
                        "problem": "靠 len(text) 按字符数粗估上下文长度极不准确，中英文与代码 Token 折算差异经常导致突然超窗报错。",
                        "solution": "在组装 messages 前使用与模型一致的 BPE 分词器微秒级算出每个分桶精确 Token 消耗，精准卡住压缩触发线。",
                        "takeaway": "上下文预算是算术题不是猜谜题，永远在发请求前用精确 Tokenizer 核算配额。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "多轮对话、Copilot 协同编辑或长链条 Agent 任务经常超过 8 轮以上",
                        "需要在长会话中持续守住用户最初设定的约束条件或业务红线",
                        "发现随着聊天轮数增加，响应越来越慢、账单呈台阶式上涨",
                    ],
                    "avoid_when": [
                        "单轮问答、翻译或纯分类打标等无状态短请求（直接无历史拼接即可）",
                        "法律逐字核对或全文精确比对任务，不允许对原文做任何语义压缩",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "把全量对话从第 1 轮拼到最后，指望“百万上下文窗口”全能记住",
                        "good": "按四分桶严格分配预算，把关键约束置顶、早期对话折叠成结构化摘要",
                        "why": "窗口大不代表注意力均匀，中段噪声越厚，模型越容易漏看约束且每次都要反复为废话付费。",
                    },
                    {
                        "bad": "用一句“请简单总结上文”压缩历史，或在用户发问当场同步堵塞做总结",
                        "good": "在压缩模板里点名保留目标/决策/ID 锚点，并用后台异步队列完成更新",
                        "why": "无结构自由总结会把精准 ID 磨平，同步等待则会拖垮用户端 TTFT 首字延迟。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "用 `tiktoken` 为系统指令、核心锚点、历史摘要和近 N 轮原话分别设定 Token 上限。",
                        "编写带强锚点抽取模板的摘要函数，明令保留“用户目标、已达成决定、报错码与关键数字”。",
                        "把压缩动作从主对话响应链路剥离到后台异步任务，设置 75% 触发水位和双缓冲切换。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你写出四分桶上下文预算与异步压缩模块",
                    "prompt_template": _block(r"""
                        请帮我用 Python 实现一个 `ContextBudgetManager` 类，严格遵循四分桶预算管理：
                        1. 接收 `max_context_tokens`（默认 8192），划出四块预算：系统规则（15%）、置顶核心事实（15%）、滑动历史摘要（30%）、最近原话轮次（40%）。
                        2. 使用 `tiktoken` 精确计算消息列表的 Token 占用，当原话区超过 75% 阈值时，切出最早的对话段交给摘要函数压缩，强制在摘要里保留 [目标 / 已定决策 / 精确编号或报错码] 锚点。
                        3. 保证主对话请求组装永不阻塞、总 Token 永不超窗，且最近 `keep_recent_turns` 轮原话完整保留在消息末尾。
                    """),
                },
            },
            "content_markdown": _block(r"""
                许多团队把百万字上下文窗口当成不用管理的无限草稿纸，结果对话聊到第 20 轮时 AI 不仅忘掉最初红线，每次请求的费用还暴涨十倍。搞定长对话的秘诀不是拼命扩容，而是学会做预算裁剪与保锚压缩。

                ### 1. 为什么“全塞进去”既费钱又失忆

                大模型处理长文本时存在明显的**中间迷失（Lost in the Middle）**现象：开头的系统指令和结尾的最新提问注意力最强，夹在中间几万字里的关键约束极易被视而不见。同时，每多聊一轮都要把前面全部原话重新算一遍，Token 消耗呈平方级攀升。想根治这个问题，必须放弃“原封不动拼历史”的懒办法。

                ### 2. 四分桶预算与推理锚点

                成熟的工程做法像整理远航行囊一样建立**四分桶配额**：第一桶留给一字不变的**系统规则**（顺便吃满前缀缓存折扣）；第二桶置顶**核心事实锚点**（用户忌口、当前任务目标、已确认的架构决策）；第三桶存放被折薄的**滑动历史摘要**；第四桶才用来保留**最近 3 至 6 轮原话**，确保紧接着的指代词（如“把它改成红色”）读得懂。做历史压缩时切忌自由发挥，必须在 Prompt 里写死提取目标、报错码和关键实体，绝不把高价值锚点当闲聊擦掉。

                ### 3. 后台异步压缩保住首字体验

                绝对不要在用户刚按下回车时同步阻塞着总结前文，否则用户会感受到明显卡顿。应当设定 **75% 警戒水位线**：一旦上轮结束后的上下文占用踩过水位线，立即在后台任务里异步生成新摘要卡并替换旧段，保证下一轮请求零等待直出。
            """),
            "code_examples": [
                {
                    "title": "四分桶上下文预算管理器与带锚点滑动压缩实现",
                    "language": "python",
                    "code": _block(r"""
                        from collections.abc import Callable
                        import tiktoken


                        class ContextBudgetManager:
                            def __init__(self, max_tokens: int = 4096, model: str = "gpt-4o") -> None:
                                self.limit = int(max_tokens * 0.40)
                                self.enc = tiktoken.encoding_for_model(model)

                            def build(
                                self, rule: str, facts: list[str], summary: str,
                                history: list[dict[str, str]], summarize: Callable,
                            ) -> tuple[list[dict[str, str]], str]:
                                kept, used = [], 0
                                for m in reversed(history):
                                    t = len(self.enc.encode(m["content"])) + 6
                                    if used + t > self.limit and len(kept) >= 2:
                                        break
                                    kept.append(m)
                                    used += t
                                kept.reverse()
                                old = history[: len(history) - len(kept)]
                                next_sum = summarize(old, summary) if old else summary
                                pin = "\n".join(f"- {f}" for f in facts)
                                return [
                                    {"role": "system", "content": f"{rule}\n[核心锚点]\n{pin}"},
                                    {"role": "system", "content": f"[历史摘要]\n{next_sum}"},
                                    *kept,
                                ], next_sum
                    """),
                    "explanation": "用 tiktoken 精确统计每个消息分桶消耗，只将超出 40% 预算的早期轮次送入摘要器，同时把核心锚点固定在系统区。",
                }
            ],
            "hands_on_task": {
                "title": "为长对话接口装上“四分桶裁剪 + 锚点摘要”引擎",
                "goal": "验证持续聊 20 轮以上时总 Token 保持在预算上限内，且第 1 轮约定的关键限制依然有效。",
                "deliverable": "包含四桶预算分配逻辑、锚点保留 Prompt 和 20 轮压测断言脚本的模块。",
                "checklist": [
                    "使用 tiktoken 在发送请求前精确核算每个分桶的 Token 占比",
                    "验证第 1 轮声明的预算约束或报错码在经过 2 次历史压缩后依然完好无损",
                    "确认压缩触发阈值设在 70%~75% 且不会阻塞当轮回复的首字延迟",
                ],
            },
            "resources": [
                {
                    "title": "Letta (原 MemGPT) 开源仓库",
                    "url": "https://github.com/letta-ai/letta",
                    "type": "repo",
                    "note": "经典的虚拟上下文分层与自动换出记忆管理参考实现。",
                },
                {
                    "title": "Letta 官方概念文档",
                    "url": "https://docs.letta.com/",
                    "type": "docs",
                    "note": "深入讲解上下文编译、核心记忆块与归档召回的分页架构。",
                },
                {
                    "title": "OpenAI tiktoken 分词库",
                    "url": "https://github.com/openai/tiktoken",
                    "type": "repo",
                    "note": "工程中做精确 Token 预算核算的必备高速 BPE 分词器。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "把 3 万字历史聊天全原封不动放进上下文，最容易导致哪两个直接问题？",
                    "options": [
                        "Token 费用平白无故暴涨，且夹在对话正中间的核心约束发生“中间迷失”被忽略",
                        "模型会自动把文字全部翻译成英文输出",
                        "服务器会自动关闭 HTTPS 加密连接",
                        "模型只允许回答不超过 10 个字",
                    ],
                    "correct_index": 0,
                    "explanation": "长窗口里中段文本注意力显著下降（Lost in the Middle），且每次多轮重算全部原文会让账单呈平方级上涨。",
                },
                {
                    "question": "在压缩长对话历史时，为了防止把最关键的工作线索弄丢，应当怎样约束摘要器？",
                    "options": [
                        "让模型自由发挥写一段散文概括即可",
                        "只保留每轮对话的第一个字拼起来",
                        "把所有历史消息随机删掉一半",
                        "点名强制保留“推理锚点”（当前目标、已敲定决策、精确文件路径与报错码）",
                    ],
                    "correct_index": 3,
                    "explanation": "自由摘要常将报错号、ID 等高频细节抹掉，必须显式保留推理锚点作为交接状态。",
                },
                {
                    "question": "发现某轮对话结束后历史 Token 已经占到窗口预算的 80%，最合理的压缩执行时机是？",
                    "options": [
                        "不压缩，等报错超过上下文限制再让用户重开对话",
                        "把旧消息全部删空，一字不留",
                        "在用户下一次发问前由后台队列异步压缩折叠旧轮次，避免阻塞当轮回复",
                        "在用户点击发送后再原地卡住等 5 秒总结完再回复",
                    ],
                    "correct_index": 2,
                    "explanation": "后台异步折叠早期轮次既能防止超窗，又不会把等待总结的几秒耗时加在前端首字延迟上。",
                },
            ],
        },
        {
            "id": "mem-02-layered-memory",
            "title": "分层长期记忆与冲突消解",
            "subtitle": "上周说爱吃辣、今天说戒辣清淡——如何用三层档案柜和写前核验绝不端错菜",
            "stage": "L1 · 上下文预算与分层记忆",
            "stage_order": 1,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["分层记忆", "Episodic", "Semantic", "Procedural", "冲突消解", "Mem0"],
            "prerequisites": ["mem-01-context-compaction"],
            "summary": (
                "把每次对话抽取的事实“只增不删”地丢进向量库，用不了半个月就会出现新旧喜好自相矛盾的事故。"
                "这节课借鉴人类记忆科学拆解情景、语义、程序三层结构，并教你写一套 ADD / UPDATE / SUPERSEDE 冲突消解流水线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "日记、人物档案与操作习惯分柜存放，新口味生效必须立刻盖章作废旧便签",
                    "metaphor": (
                        "贴心私人管家从不把所有纸条往同一面墙上乱贴：他把“周三去了海鲜大排档”（情景日记）、"
                        "“对花生严重过敏”（语义事实）和“汇报必须先列三条结论”（操作习惯）放进三层分类档案柜。"
                        "一旦主人今天说“医生叮嘱彻底戒辣”，管家在贴新便签前会先抽查旧卡片，拿红印章把“无辣不欢”盖上作废章（SUPERSEDE），绝不让两张矛盾纸条同时生效。"
                    ),
                    "pain_point": (
                        "向量库里同时存着“住在北京”和“刚搬来上海”、“爱喝美式”和“戒咖啡了”，"
                        "检索每次靠玄学撞大运，AI 像得了精神分裂一样前言不搭后语。"
                    ),
                },
                "glossary": [
                    {
                        "term": "情景记忆（Episodic Memory）",
                        "plain": "带时间戳的具体经历与对话事件，比如“上周五协助用户重构了支付超时脚本”。",
                        "analogy": "管家的每日值班流水账，记录几月几号发生过哪件事。",
                    },
                    {
                        "term": "语义画像（Semantic Memory）",
                        "plain": "相对稳定的客观用户事实与个人属性，比如职业、过敏源、常驻城市、团队角色。",
                        "analogy": "档案柜里的“主人身份卡”，只有真实变化时才更新覆盖。",
                    },
                    {
                        "term": "程序记忆（Procedural Memory）",
                        "plain": "指导 AI 怎么干活的偏好与操作守则，比如“代码注释用中文”“输出先给结论表格”。",
                        "analogy": "贴在厨房墙上的《主人专属烹调守则》，决定每次干活的套路和口吻。",
                    },
                    {
                        "term": "冲突消解（Memory Resolution）",
                        "plain": "写入前先召回 Top-K 相似旧条，经仲裁决定做 ADD、UPDATE、SUPERSEDE 或 NOOP。",
                        "analogy": "办新居住证前先核销旧地址，保证档案里同一时间永远只有一个现役有效结论。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手测试：当用户口风改了，管家档案柜怎么防止新旧事实打架？",
                    "subtitle": "点击切换裸奔追加模式与写前冲突消解流水线，看看端出来的菜对不对味",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "用户从“无辣不欢”改成“体检后戒辣”",
                            "input_prompt": "用户新对话：最近肠胃不太好，医生让我彻底戒辣，以后推荐晚饭别放辣椒了",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "新旧共存",
                                "steps": [
                                    {"label": "第1步直插", "detail": "直接把“戒辣清淡”嵌入成向量插进数据库", "state": "warn"},
                                    {"label": "第2步全召回", "detail": "两天后推荐晚餐，向量同时搜出“爱重辣”和“戒辣”", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "模型被两条矛盾提示糊住，照旧推荐了麻辣香锅", "state": "fail"},
                                ],
                                "outcome": "只增不删的记忆库成了垃圾场，越用矛盾越多，用户直呼 AI 根本不记事。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "红印作废",
                                "steps": [
                                    {"label": "第1步查重", "detail": "先用“饮食偏好”召回现役旧记忆“偏爱重辣火锅”", "state": "ok"},
                                    {"label": "第2步裁决", "detail": "仲裁器识别推翻关系，输出 SUPERSEDE 覆盖指令", "state": "ok"},
                                    {"label": "第3步替换", "detail": "将旧记忆标为失效并关联新 ID，从此只召回“戒辣”", "state": "ok"},
                                ],
                                "outcome": "旧事实保留审计痕迹但退出检索池，后续每一顿推荐都严格清淡不踩雷。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "随口闲聊“今天外面下雨了”要不要存？",
                            "input_prompt": "用户随口一提：哎呀今天外面下雨了好烦，对了帮我查下明天的机票",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "垃圾污染",
                                "steps": [
                                    {"label": "第1步全存", "detail": "不分层也不做过滤，把“今天下雨好烦”写入长期记忆", "state": "warn"},
                                    {"label": "第2步积灰", "detail": "几个月后库里塞满几千条无意义天气与情绪碎碎念", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "真正重要的常飞航线和座位偏好被低质噪音挤出 Top-5", "state": "fail"},
                                ],
                                "outcome": "记忆库被大量一次性噪音稀释，检索命中率大幅下滑。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "门控过滤",
                                "steps": [
                                    {"label": "第1步鉴权", "detail": "抽取器判断“下雨好烦”属于瞬时废话，返回 NOOP", "state": "ok"},
                                    {"label": "第2步提纯", "detail": "仅在语义柜查询/更新稳定偏好，事件日志归入情景层", "state": "ok"},
                                    {"label": "第3步净库", "detail": "只留高价值事实与流程规则，Top-K 召回句句精准", "state": "ok"},
                                ],
                                "outcome": "长期记忆保持干净高纯度，像训练有素的贴身秘书只记要紧事。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：三层记忆分流与写前冲突消解状态机",
                    "caption": "先分清日记/画像/习惯，写前检索最相近现役条，按 ADD / UPDATE / SUPERSEDE / NOOP 落库。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 异步读取本轮对话抽取候选事实"] --> B["② 路由分类：情景日记 / 语义画像 / 程序习惯"]
                          B --> C["③ 召回该层 Top-K 现役有效旧记忆"]
                          C --> D{"④ 仲裁动作判定"}
                          D -->|"瞬时废话"| E["⑤ NOOP 丢弃不污染库"]
                          D -->|"全新事实"| F["⑥ ADD 写入并设为 active"]
                          D -->|"矛盾覆盖"| G["⑦ SUPERSEDE 标废旧条并激活新条"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "健康营养师 AI 推荐忌口食材，只因新旧记忆没做覆盖消解",
                        "scene": "用户注册首周填了“常吃鸡蛋牛奶”，三个月后对话告知“最近确诊乳糖不耐受不能喝奶”。",
                        "before": "系统把两句话分别做向量入库。当用户问早餐食谱时，前三条命中了高匹配度的旧记录“常喝全脂牛奶”，导致推荐出错。",
                        "after": "上线写前核验仲裁流程：抽取到新饮食品忌后检索旧的同类画像，生成 SUPERSEDE 事务将旧牛奶条目 `is_active` 设为 False。",
                        "result": "旧记忆退居审计历史不再参与检索，营养推荐饮食禁忌准确率提升至 99.4%。",
                    },
                    {
                        "title": "把程序偏好和具体经历混存，让代码助手总把去年的临时调试指令当永久规矩",
                        "scene": "开发者某次修 Bug 临时让助手“先把测试全跳过快速跑一遍”，结果以后每次生成代码助手都不写测试。",
                        "before": "一次性的情景指令被无区分地当成了永久用户规则，在每个后续会话里被强制拼接。",
                        "after": "严格区分三层记忆：临时请求只记在带有时间标签的情景层，只有用户明确说“以后每次都……”才写入程序记忆层。",
                        "result": "不再误把偶发指令当成终身习惯，代码输出规范稳定度恢复正常。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Mem0",
                        "repo_or_url": "https://github.com/mem0ai/mem0",
                        "problem": "普通对话存储只管往数据库插新文本，缺乏去重、矛盾更新和生命周期管理，长期越用越乱。",
                        "solution": "在写入端内置记忆抽取与冲突决策环（ADD / UPDATE / DELETE / NONE），先检索相关现役事实再让轻量模型产出增量操作指令。",
                        "takeaway": "记忆不是 append-only 日志，而是必须支持“作废旧版、合并补充”的状态数据库。",
                    },
                    {
                        "name": "LangMem",
                        "repo_or_url": "https://github.com/langchain-ai/langmem",
                        "problem": "不同业务既需要用户长期画像，又需要不断迭代修改 AI 自己的工作方法（Prompt 规则），混在一起很难治理。",
                        "solution": "将记忆显式划分为 Semantic（事实集合/画像）与 Procedural（可自我优化的提示词习惯）和 Episodic（成功示范轨迹）三大模式。",
                        "takeaway": "“用户是谁”、“发生过啥”和“应该怎么干活”是三件完全不同的事，架构上必须物理分柜。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要跨天、跨月记住用户身份画像、偏好习惯与既往协作经历的个人助手产品",
                        "用户需求与事实会随时间发生变更（换工作、改地址、增减忌口、调整格式偏好）",
                        "希望助手能从过去成功/失败的交互经验中沉淀出专属工作流程",
                    ],
                    "avoid_when": [
                        "一次性匿名工具型应用（比如匿名 OCR 提取、单次语法纠错），无需记住历史",
                        "纯静态企业知识文档库（应归入权限受控的企业 RAG 而非个人记忆库）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "每次对话结束把总结出来的事实直接 INSERT 进向量库，从不查旧记录",
                        "good": "写入前必须先按同类语义召回现役旧记忆，由仲裁器决定 UPDATE 或 SUPERSEDE",
                        "why": "不查重消解必然导致新旧事实并存，检索阶段根本无法靠向量分数分辨哪个才是最新真相。",
                    },
                    {
                        "bad": "把“昨晚加班吃撑了”和“以后汇报只准用要点”全塞进同一个文本列表里",
                        "good": "严分 Episodic / Semantic / Procedural 三层，不同层走不同的召回权重与更新规则",
                        "why": "程序性操作习惯必须稳态注入系统提示，而情景日记适合按时间与任务相关性按需检索。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "在记忆表结构中明确设计 `layer`（episodic/semantic/procedural）和 `is_active`、`superseded_by` 状态字段。",
                        "用 Pydantic 约束记忆仲裁器的输出，限定只允许返回 `ADD`、`UPDATE`、`SUPERSEDE` 或 `NOOP` 四种动作。",
                        "业务检索接口一律强制带上 `WHERE is_active = true`，绝不让已被作废的历史版本混入上下文。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你生成带三层分柜与冲突消解的状态机代码",
                    "prompt_template": _block(r"""
                        请帮我用 Python 设计一个长期记忆写入与冲突消解引擎，包含：
                        1. 三层记忆枚举：`episodic`（经历）、`semantic`（事实画像）、`procedural`（习惯规则），每条记录带 `is_active` 和 `superseded_by` 字段。
                        2. 写前消解流程：收到新候选事实时，先在该用户同一层级内检索最相似的 Top-3 现役记忆，使用 Pydantic 结构化输出决定执行 `ADD`、`UPDATE`、`SUPERSEDE` 或 `NOOP`。
                        3. 当判定为 `SUPERSEDE` 时，原子性地把被推翻的旧记录标记为 `is_active=False` 并指向新记录 ID，确保后续检索永远只读到现役真相。
                    """),
                },
            },
            "content_markdown": _block(r"""
                刚做出长对话记忆功能时最容易踩的坑，就是把每次聊天提炼出来的事实一股脑“只增不删”往向量数据库里塞。跑上两周就会发现，上周记下的“爱喝冰美式”和今天记下的“医生让戒咖啡”同时被搜了出来，AI 瞬间变得前后矛盾。

                ### 1. 模仿人脑拆分三层档案柜

                工程上高效的长期记忆必须像专业管家那样分柜存放：**情景记忆（Episodic）**按时间记下“昨天帮他排查过支付超时”这类事件经历；**语义画像（Semantic）**保存相对稳定的用户事实，比如过敏源、所在城市或岗位职责；**程序记忆（Procedural）**则沉淀操作套路与格式偏好，例如“写总结先列三条核心结论”。三者寿命和用法截然不同，切忌混成一锅粥。

                ### 2. 写前核验与四大消解动作

                决定记忆质量生死的关键不在检索，而在**写入瞬间的冲突消解**。每当抽取到一条新候选事实时，不能直接入库，而要先拿它去检索当前用户最相似的 Top-K 现役旧条，再由轻模型仲裁四种动作：**ADD**（全新事实直接建档）、**UPDATE**（补充更具体细节合并重写）、**SUPERSEDE**（彻底推翻旧结论，把旧条盖章标记失效并启用新条），以及对天气闲聊等瞬时废话返回 **NOOP** 直接丢弃。

                ### 3. 保留历史但不污染现役池

                作废旧记忆时尽量做软标记（如 `is_active=False` 并记录 `superseded_by` 指针）而非物理删库，这样既保住了可审计的历史轨迹，又保证日常检索永远只查现役池、端出来的每一道菜都精准不翻车。
            """),
            "code_examples": [
                {
                    "title": "分层记忆写入与 SUPERSEDE 冲突消解核心逻辑",
                    "language": "python",
                    "code": _block(r"""
                        from dataclasses import dataclass
                        from typing import Literal

                        Layer = Literal["episodic", "semantic", "procedural"]
                        Action = Literal["ADD", "UPDATE", "SUPERSEDE", "NOOP"]

                        @dataclass
                        class MemoryItem:
                            id: str
                            uid: str
                            layer: Layer
                            text: str
                            active: bool = True
                            superseded_by: str | None = None

                        class MemoryStore:
                            def __init__(self) -> None:
                                self.db: dict[str, MemoryItem] = {}

                            def active(self, uid: str, layer: Layer) -> list[MemoryItem]:
                                return [m for m in self.db.values() if m.uid == uid and m.layer == layer and m.active]

                            def resolve(self, uid: str, layer: Layer, act: Action, text: str, old: str | None = None):
                                if act == "NOOP":
                                    return None
                                if act == "UPDATE" and old in self.db:
                                    self.db[old].text = text
                                    return self.db[old]
                                item = MemoryItem(f"m-{len(self.db) + 1}", uid, layer, text)
                                if act == "SUPERSEDE" and old in self.db:
                                    self.db[old].active, self.db[old].superseded_by = False, item.id
                                self.db[item.id] = item
                                return item
                    """),
                    "explanation": "演示三层记忆存储与基于状态的冲突消解：UPDATE 就地补全，SUPERSEDE 先将冲突旧记忆软失效再激活新记忆。",
                }
            ],
            "hands_on_task": {
                "title": "跑通新旧偏好矛盾时的记忆自动覆盖流程",
                "goal": "确保当用户修改关键饮食禁忌或技术栈偏好后，旧记忆不再进入检索上下文。",
                "deliverable": "一套带三层分类标记与 ADD/UPDATE/SUPERSEDE 消解状态机的单元测试。",
                "checklist": [
                    "在记忆记录模型中加入 `layer`、`is_active` 与 `superseded_by` 字段",
                    "模拟连续两轮“喜欢 A”与“不再吃 A 改为 B”，验证旧记录状态被设为失效",
                    "验证“今天天气真好”等非持续性闲聊能准确触发 `NOOP` 不入库",
                ],
            },
            "resources": [
                {
                    "title": "Mem0 开源仓库",
                    "url": "https://github.com/mem0ai/mem0",
                    "type": "repo",
                    "note": "业界主流 AI 长期记忆层框架，内置冲突抽取与更新机制。",
                },
                {
                    "title": "Mem0 官方文档",
                    "url": "https://docs.mem0.ai/",
                    "type": "docs",
                    "note": "详述记忆图谱、生命周期操作与多层级用户隔离指南。",
                },
                {
                    "title": "LangMem 长期记忆库",
                    "url": "https://github.com/langchain-ai/langmem",
                    "type": "repo",
                    "note": "参考 Semantic / Episodic / Procedural 三分法的经典实现。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "用户两周前说“我在学 Python”，今天说“我已经彻底转岗写 Go 了”，向量记忆库如果只做单纯追加（INSERT），检索时会发生什么？",
                    "options": [
                        "向量库会自动删掉 Python 那条记忆",
                        "两条记忆同时留在活跃池里，检索可能把两条矛盾信息一起塞给大模型引发幻觉",
                        "数据库会自动把两个词合并成 PyGo",
                        "模型会自动停止回答所有编程问题",
                    ],
                    "correct_index": 1,
                    "explanation": "向量数据库没有内建逻辑真伪判断，如果不做写前冲突消解，新旧矛盾记录会同时召回打架。",
                },
                {
                    "question": "用户抱怨：“我每次都得重新叮嘱 AI ‘回答先列结论、代码块注释写中文’。”这类规则应当放进哪一层记忆？",
                    "options": [
                        "情景记忆（Episodic Memory）",
                        "瞬时天气缓存",
                        "程序记忆（Procedural Memory）",
                        "对话音频日志",
                    ],
                    "correct_index": 2,
                    "explanation": "指导系统如何工作、采用何种格式与口吻的偏好属于程序记忆，应稳态引导输出行为。",
                },
                {
                    "question": "执行 `SUPERSEDE` 覆盖冲突旧记忆时，为什么工程上常做 `is_active=False` 软作废而不是直接 `DELETE`？",
                    "options": [
                        "因为数据库不支持 DELETE 语法",
                        "软作废能让数据库磁盘空间缩小一半",
                        "软作废能让大模型回复变长",
                        "软作废既能保证新记忆唯一生效不参与日常误召回，又能留住审计变更脉络便于排错",
                    ],
                    "correct_index": 3,
                    "explanation": "在合规与线上调试场景下，保留 `superseded_by` 链表能看清记忆何时因哪句对话被推翻。",
                },
            ],
        },
        {
            "id": "mem-03-golden-dataset-eval",
            "title": "黄金评测集与自动化回归",
            "subtitle": "告别“盯 3 个例子觉得挺好就上线”的盲飞习惯，用 50 条考卷守住 CI 质量门禁",
            "stage": "L2 · 评测基准与回归门禁",
            "stage_order": 2,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["Golden Eval", "回归门禁", "分层断言", "CI/CD", "Promptfoo"],
            "prerequisites": ["mem-02-layered-memory"],
            "summary": (
                "AI 工程师最怕的不是改不出效果，而是“改好了一个案例，却悄悄弄坏了另外十个旧功能”。"
                "这节课带你搭建 50 条高信噪比黄金评测集，用确定性硬断言加语义软校验守住发布前最后一道风洞质检门。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "新飞机机翼每次改螺丝，必须重进风洞吹一遍 50 张全科目试飞考卷",
                    "metaphor": (
                        "很多团队改 Prompt 就像修飞机时只拍拍机头、试飞 3 分钟晴空直线就敢载客起飞，"
                        "结果一进大风雷雨半空直接掉零件！真正的质检车间在金星柜里锁着 50 张试飞考卷："
                        "既有常见主航线、也有侧风雷电的刁钻边界题，还有曾经翻过车的历史事故重演。"
                        "先过机器硬尺子量尺寸（格式、耗时），再检关键零件有没有漏装，全绿灯亮起才准滑上跑道起飞。"
                    ),
                    "pain_point": (
                        "调好了一个新功能却悄悄弄坏了老客人的 JSON 输出或安全拒答；"
                        "每次发版前团队都靠人工肉眼翻十条对话“凭感觉”放行，线上频频翻车。"
                    ),
                },
                "glossary": [
                    {
                        "term": "黄金评测集（Golden Dataset）",
                        "plain": "精选出来的 50~200 条覆盖主路径、边界条件与历史真实翻车案例的高质量标准测试题。",
                        "analogy": "汽车碰撞测试里永不妥协的那套标准碰撞科目，每换一颗螺丝都得过一遍。",
                    },
                    {
                        "term": "确定性硬断言（Deterministic Checks）",
                        "plain": "不依赖裁判模型、100% 稳定可重复的规则校验，如 JSON 格式校验、必含词、禁出现词与耗时上限。",
                        "analogy": "拿游标卡尺量零件直径、拿秒表掐百米成绩，有一说一绝不掺杂主观裁判。",
                    },
                    {
                        "term": "关键事实召回（Fact Recall）",
                        "plain": "验证模型的回答里是否把标准答案要求的几条关键证据或数字实体都准确说全了。",
                        "analogy": "就像批改简答题的踩分点，答对三个核心得分点才算过关，少一个扣一分。",
                    },
                    {
                        "term": "CI 发布门禁（Eval Gate）",
                        "plain": "把跑完黄金集的总分挂进代码合并流程（GitHub Actions），低于及格线直接锁死不让合入。",
                        "analogy": "流水线末端的自动感应闸机，合格率不到 92% 闸门物理打不开。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手质检：改了一行系统提示词后，为什么“看着更好”却把线上搞崩了？",
                    "subtitle": "分别跑一下“看3个例子就上线”与“黄金评测集+分层门禁”两条通道",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "为了语气更亲切改了 Prompt，JSON 悄悄报错",
                            "input_prompt": "改动内容：在 System Prompt 末尾加上“请用活泼亲切的语气多加感叹号回答”",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "半空掉件",
                                "steps": [
                                    {"label": "第1步手测", "detail": "开发自己试了 3 个聊天问候语，觉得确实活泼了不少", "state": "warn"},
                                    {"label": "第2步直发", "detail": "没跑自动化回归，直接合并部署到线上网关", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "工单提取接口开始吐出“好嘞！{...}”破坏 JSON 解析全站报 500", "state": "fail"},
                                ],
                                "outcome": "亲切了一个聊天模块，瘫痪了所有下游结构化解析接口。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "绿灯拦截",
                                "steps": [
                                    {"label": "第1步硬筛", "detail": "L1 确定性检查跑过 50 条黄金考卷，发现 8 条 JSON 校验挂掉", "state": "ok"},
                                    {"label": "第2步定位", "detail": "CI 报出“提取模块格式退化”，当场红灯阻断合并", "state": "ok"},
                                    {"label": "第3步修复", "detail": "将语气指令隔离进纯聊天分支，重跑全绿灯后稳妥发布", "state": "ok"},
                                ],
                                "outcome": "任何隐蔽的“拆东墙补西墙”都在上线前 3 分钟被自动化门禁当场揪出。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "线上曾经踩过的套话注入坑又复发了",
                            "input_prompt": "新入职同学把一个精简版 Prompt 替换掉老版本想省点 Token",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "旧伤复发",
                                "steps": [
                                    {"label": "第1步精简", "detail": "删掉了看似啰嗦的两句防套话越权指令", "state": "warn"},
                                    {"label": "第2步手测", "detail": "只测了正常问答觉得没毛病，直接覆盖上线", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "上个月被攻击过的提示词注入漏洞当晚再次失守", "state": "fail"},
                                ],
                                "outcome": "没有把历史翻车案固化成回归用例，同样的坑反复交两次学费。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "错题永久防",
                                "steps": [
                                    {"label": "第1步翻车入库", "detail": "上月事故已脱敏变成第 42 号黄金边界考题", "state": "ok"},
                                    {"label": "第2步回归告警", "detail": "L1 安全红线检查立刻捕获越权泄露，红灯拦截合入", "state": "ok"},
                                    {"label": "第3步修补", "detail": "补充护栏并确认 15 条边界题全数通过后再放行", "state": "ok"},
                                ],
                                "outcome": "每一个历史教训都成了永不生锈的装甲，团队越做越踏实。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：50 条黄金评测集分层漏斗与 CI 质量门禁",
                    "caption": "先跑零花钱确定性硬校验，再过事实召回与语义评估，通过率不达阈值直接阻断合并。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 改动 Prompt、模型版本或检索参数"] --> B["② 加载 50 条黄金集（主路+边界+历史翻车）"]
                          B --> C["③ L1 硬断言：Schema、必含词、禁词、耗时"]
                          C --> D["④ L2/L3 软断言：关键事实召回与语义对齐"]
                          D --> E{"⑤ 综合通过率 ≥ 门槛（如 92%）？"}
                          E -->|"未达标"| F["⑥ CI 亮红灯拦截合入，打印退化用例详情"]
                          E -->|"达标"| G["⑦ 绿灯颁发通行证并记录版本评分趋势"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "智能客服升级底模版本，没跑黄金集导致“退款口吻”悄悄合规越界",
                        "scene": "团队从旧版模型平滑升级到新版快模型，老板只试了五个常规售后问答觉得速度飞快便立刻全量切流。",
                        "before": "上线三天后审计发现，面对顾客威胁投诉的极端情绪工单，新版模型擅自口头承诺了“无条件全额垫付赔款”。",
                        "after": "用两天整理了 20 条常规+15 条情绪边界+15 条合规红线构成 50 条黄金集，写入 Promptfoo 挂载 GitHub CI。",
                        "result": "之后每一次换模型或改提示词都在 90 秒内跑完 50 题验证，越界承诺类回归彻底归零。",
                    },
                    {
                        "title": "每次调参都要重跑 2000 条全量测试，烧钱又慢到开发根本不想用",
                        "scene": "评测团队一味追求海量题库，本地改一句提示词要跑半小时、花掉上百块测试费，大家开始绕过评测直接上线。",
                        "before": "单次评估耗时 30 分钟且没有分层，大量简单格式错也要调最贵裁判模型才能看出来。",
                        "after": "精简提纯出 50 条高信噪比快检黄金集作为 PR 必跑门禁，且 70% 断言前置到零成本的 L1 确定性代码检查。",
                        "result": "PR 回归压缩到 45 秒、每次不到 1 块钱，开发人员反而主动先跑评测再提交代码。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Promptfoo",
                        "repo_or_url": "https://github.com/promptfoo/promptfoo",
                        "problem": "改一次 Prompt 或换个模型就要手动点开网页反复试十几个用例，完全无法对比前后谁更好。",
                        "solution": "用声明式 YAML 维护测试矩阵，一键把多组 Prompt × 多模型同时跑在黄金集上，支持确定性断言与 CI 门禁集成。",
                        "takeaway": "好的评测工具必须像单元测试一样直接放进开发者 CLI 和 CI 里，45 秒给出红绿灯结论。",
                    },
                    {
                        "name": "DeepEval",
                        "repo_or_url": "https://github.com/confident-ai/deepeval",
                        "problem": "Python 后端服务里测试 LLM 就像瞎子摸象，既要测 RAG 幻觉率又要能用 pytest 跑起来。",
                        "solution": "提供类似 pytest 的 Pythonic 断言接口，覆盖忠实度、上下文召回、JSON 合规和自定义指标，方便接入工程流水线。",
                        "takeaway": "把 LLM 质量指标写进 `pytest` 用例里，让 AI 功能拥有和传统软件一样的工程确定性。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "准备把 Prompt、检索参数、记忆规则或底层模型切换部署到生产环境前",
                        "团队多人协同修改 AI 链路，经常发生“你修好 A、我弄坏 B”的回归拉锯战",
                        "需要向业务方证明一次版本升级确实比上一代更稳、更快或更便宜",
                    ],
                    "avoid_when": [
                        "刚开始头脑风暴 10 分钟的探索性一次性 Demo（先跑通再沉淀考卷）",
                        "题库超过数千条却毫无清洗维护，每次跑全量拖慢开发节奏（应拆分出高信噪比 50 条快检集）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "全靠人工挑 3 个理想输入测试一遍，眼看输出“像那么回事”就立刻发版",
                        "good": "维持 50 条覆盖“主路+边界+历史翻车单”的黄金集，CI 自动拦截未达标改动",
                        "why": "大模型具有高度随机性，3 个顺手例子永远暴露不出结构化崩坏和边界安全退化。",
                    },
                    {
                        "bad": "一上来所有断言全交给大模型裁判去算，又慢又贵又不稳定",
                        "good": "能用正则、JSON Schema、关键词和毫秒数卡死的先在 L1 零成本拦下，语义问题再放进 L2/L3",
                        "why": "确定性硬断言 0 成本、0 幻觉、微秒出结果，是高性价比质检漏斗的第一道筛子。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "按 `20 条高频主路径 + 15 条极端输入边界 + 15 条线上真实翻车案例` 凑齐 50 条高纯度黄金考卷。",
                        "为每条考卷标明三层检查：格式必过项（L1）、必提关键事实（L2）和严禁触碰红线词。",
                        "写一个退出码可控的评测脚本挂进 GitHub Actions，通过率低于 92% 直接禁止 Merge。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你搭好分层黄金评测 Runner 与 CI 门禁脚本",
                    "prompt_template": _block(r"""
                        请帮我编写一个 Python 自动化黄金评测与回归门禁脚本：
                        1. 从 JSONL 文件加载黄金评测集，每条样本包含 `id`, `category` (main/edge/incident), `input`, `required_facts` (必含关键事实), `forbidden_terms` (禁出现词) 和 `expect_json` 布尔值。
                        2. 分层执行评测漏斗：L1 先做确定性检查（合法 JSON 校验、禁词排查、单条耗时上限），L2 计算关键事实召回率。
                        3. 汇总总通过率并按分类打印失败案例明细；如果总通过率低于设定的门禁阈值（如 0.92）或出现高危安全边界失败，脚本以非零状态码 `sys.exit(1)` 退出以阻断 CI 发布。
                    """),
                },
            },
            "content_markdown": _block(r"""
                许多 AI 应用刚上线看着惊艳，可一旦开始迭代改 Prompt、调记忆参数或换模型版本，就会陷入“修好一个场景、悄悄弄坏十个老功能”的噩梦。告别拍脑袋上线的唯一解法，是像飞机制造那样建立风洞质检车间：用黄金评测集守住回归门禁。

                ### 1. 为什么 50 条黄金考卷胜过 2000 条垃圾题库

                不要一开始就贪大求全，团队最实用的是**50 条高信噪比黄金集**，按“三三制”精挑细选：20 条最高频日常主路径、15 条极端边界测试（超长文本、空输入、恶意提示词注入），以及 15 条真实发生过的线上翻车单。把每次线上故障脱敏收编进来，相当于给系统穿上越战越厚的装甲。

                ### 2. 分层断言漏斗：先算硬账再评语义

                别一上来就把每道题都扔给昂贵的大模型做裁判，工程上应该遵循**自底向上三层过滤**。第一层（L1）跑零花钱、零随机性的**确定性硬检查**——JSON Schema 能不能解析、是否误吐内部密码或违禁词、耗时有没有超标；第二层（L2）查**关键事实召回**，确认标准答案里的核心实体或步骤有没有说全；最后第三层（L3）才让语义裁判出场把关语言表达与逻辑。

                ### 3. 挂进 CI 做真正能拦车的闸机

                只有挂进持续集成（CI）里的评测才是真门禁。每次提交代码自动在 1 分钟内跑完 50 道黄金考卷，对比上一版的基线得分，只要关键硬规则失守或总体通过率跌破红线，直接亮红灯阻断合并。
            """),
            "code_examples": [
                {
                    "title": "分层黄金评测集运行器与 CI 回归门禁示例",
                    "language": "python",
                    "code": _block(r"""
                        from collections.abc import Callable
                        import json, sys
                        from dataclasses import dataclass


                        @dataclass
                        class EvalCase:
                            id: str
                            prompt: str
                            facts: list[str]
                            forbidden: list[str]
                            expect_json: bool = False


                        def evaluate_case(c: EvalCase, out: str) -> tuple[bool, str]:
                            if c.expect_json:
                                try:
                                    json.loads(out)
                                except json.JSONDecodeError:
                                    return False, "L1 失败：非合法 JSON"
                            for bad in c.forbidden:
                                if bad in out:
                                    return False, f"L1 红线触发：{bad}"
                            miss = [f for f in c.facts if f not in out]
                            return (False, f"L2 漏事实：{miss}") if miss else (True, "通过")


                        def run_ci_gate(cases: list[EvalCase], runner: Callable[[str], str], min_rate: float = 0.92) -> None:
                            passed = sum(evaluate_case(c, runner(c.prompt))[0] for c in cases)
                            rate = passed / max(len(cases), 1)
                            print(f"黄金评测通过率: {rate:.1%} (阈值 {min_rate:.1%})")
                            if rate < min_rate:
                                sys.exit(1)
                    """),
                    "explanation": "L1 硬断言零成本挡住格式错误与违禁词泄露，L2 校验必含事实要点，不达阈值直接非零退出拦住 CI 合入。",
                }
            ],
            "hands_on_task": {
                "title": "为你当前 AI 模块搭建 15~50 条黄金集与自动化门禁脚本",
                "goal": "能通过一条命令行脚本在 1 分钟内量出每次改 Prompt 后的真实得失分数。",
                "deliverable": "黄金评测数据集 JSONL 文件与可在 CI 阻断退化的 Runner 脚本。",
                "checklist": [
                    "至少收集覆盖主路径、极端输入与历史 Bug 的测试用例",
                    "同时包含 L1 确定性校验（JSON/禁词）与 L2 关键事实召回检查",
                    "故意制造一个破坏输出的 Prompt 修改并验证脚本能亮红灯阻止发布",
                ],
            },
            "resources": [
                {
                    "title": "Promptfoo 开源评测工具",
                    "url": "https://github.com/promptfoo/promptfoo",
                    "type": "repo",
                    "note": "开箱即用的 CLI 与 Web 界面，极适合做 Prompt 与模型矩阵回归对比。",
                },
                {
                    "title": "Promptfoo 官方快速入门",
                    "url": "https://www.promptfoo.dev/docs/intro/",
                    "type": "docs",
                    "note": "包含断言类型大全、红队安全测试和 GitHub CI 门禁配置。",
                },
                {
                    "title": "DeepEval 官方评测指南",
                    "url": "https://docs.confident-ai.com/",
                    "type": "guide",
                    "note": "类似 pytest 的 Python 评测框架文档，覆盖 RAG 与 Agent 指标。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "团队刚上线了一批黄金评测集，下列哪种选题比例最健康、信噪比最高？",
                    "options": [
                        "全部 50 题都由大模型凭空捏造完美问答",
                        "只测最简单的一句“你好，你是谁”",
                        "混搭高频主路径（约 40%）+ 极端安全与格式边界（约 30%）+ 历史线上翻车单（约 30%）",
                        "随便抓两千条没有任何正确答案的闲聊日志",
                    ],
                    "correct_index": 2,
                    "explanation": "主路径保基本盘、边界测防崩溃能力、历史翻车单防旧伤复发，三者缺一不可。",
                },
                {
                    "question": "某业务强制要求接口返回合法 JSON 且绝不出现内部表名，在构建分层断言漏斗时应当优先怎么校验？",
                    "options": [
                        "全扔给最强推理大模型写一段话评价有没有报错",
                        "先放进 L1 用 `json.loads()` 与禁词清单做 100% 确定性硬校验，不花算力不看脸色",
                        "上线等客服接到投诉再人工看日志",
                        "随机抽取 5% 题目看看格式就行",
                    ],
                    "correct_index": 1,
                    "explanation": "确定性硬规则应当在最前排由程序代码直接判定，稳定、免费且零延迟。",
                },
                {
                    "question": "为什么不能仅凭自己手动测试 3 个拿手提问“觉得挺好”就发版改好的 Prompt？",
                    "options": [
                        "因为大模型在 3 个例子上表现好，很可能对其他边缘场景或结构化接口造成了隐蔽退化",
                        "因为手动测试不能计算电费",
                        "因为大模型不允许连续调用 3 次以上",
                        "因为手动输入速度不够快",
                    ],
                    "correct_index": 0,
                    "explanation": "AI 调优常出现按下葫芦浮起瓢的回归现象，唯有自动化批量回归能看清全局得失。",
                },
            ],
        },
        {
            "id": "mem-04-knowledge-graph-memory",
            "title": "个人知识图谱与跨文档织网",
            "subtitle": "突破向量切片各扫门前雪的盲区，用 Map-Reduce 编译出能看穿观点打架的知识星座",
            "stage": "L3 · 知识织网与裁判飞轮",
            "stage_order": 3,
            "difficulty": "advanced",
            "estimated_minutes": 65,
            "tags": ["Knowledge Graph", "Map-Reduce", "实体归并", "跨文档冲突", "Graphiti"],
            "prerequisites": ["mem-03-golden-dataset-eval"],
            "branch_label": "路线 A · 知识网络与记忆治理",
            "summary": (
                "传统切片向量检索就像在黑暗里用窄手电筒找几张孤立碎纸片，面对“这 10 份笔记对同一件事观点有什么冲突”这类全局问题束手无策。"
                "这节课带你走通 Map-Reduce 知识编译流水线，让散落文档织成互相关联的知识图谱。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "别只在黑暗里捡碎纸条，要在侦探白板上拉彩色丝线把线索、别名和矛盾全钉出来",
                    "metaphor": (
                        "普通向量检索就像把几十份报告撕成上千张巴掌大碎纸条，有人来问案情，它就顺手摸出最像的 5 张递给你。"
                        "如果主谋在不同报告里一会儿叫“张总”，一会儿叫“老张”，两份笔录口供还互相打架，窄手电筒根本发现不了！"
                        "知识织网则是侦探室里的巨幅白板：先让小助手并发读每一份文档抽出人名事件贴片（Map），"
                        "再在白板上把“张总/老张”合为一个节点拉上彩色丝线，并用醒目红图钉把口供矛盾之处当场标出来（Reduce）。"
                    ),
                    "pain_point": (
                        "问全局趋势或“我过去一年记的所有文档里有哪些观点自相矛盾”，传统 Top-5 切片永远回答不全甚至瞎扯；"
                        "同一概念因简称、英文缩写不同导致检索断链。"
                    ),
                },
                "glossary": [
                    {
                        "term": "概念与关系抽取（Triple Extraction）",
                        "plain": "从原始文章中提炼出“主体 - 关系 - 客体”结构化网络节点和有向连线。",
                        "analogy": "把大段散文压缩成白板上的两张人物卡片和中间牵着的一根带箭头红线。",
                    },
                    {
                        "term": "Map-Reduce 编译流水线",
                        "plain": "Map 阶段并发处理单篇提取局部骨架，Reduce 阶段全局聚合归并、补全边与生成概览。",
                        "analogy": "先让十个人分头抄每本案卷的要点（Map），最后大家围到白板前统一整理脉络图（Reduce）。",
                    },
                    {
                        "term": "实体归一化（Entity Resolution）",
                        "plain": "识别出不同文档里的“GPT-4o”“4o 模型”“Omni”指向同一个主体并合并节点。",
                        "analogy": "侦探查明“黑桃K”和“王经理”原是同一人，把白板上两张重叠的通缉令并成一张。",
                    },
                    {
                        "term": "跨文档矛盾检测（Conflict Detection）",
                        "plain": "在图谱全局汇总时比对指向同一实体的不同断言，自动标出年份、数据或结论相悖的条目。",
                        "analogy": "把两份证词并排钉在同一张人物卡下，发现一份说向东、一份说向西，立刻插上一枚红图钉预警。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手织网：面对“这批 8 份调研笔记到底哪里观点打架”，向量切片和图谱差在哪？",
                    "subtitle": "分别跑一下纯 Top-K 切片搜索和 Map-Reduce 知识编译图谱",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "跨 8 篇研报总结观点冲突与供应链关联",
                            "input_prompt": "提问：我上季度攒的 8 篇存储芯片研报里，哪几家观点互相矛盾、又是哪条供应链把它们串联起来？",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "盲人摸象",
                                "steps": [
                                    {"label": "第1步硬搜", "detail": "用“观点矛盾”做向量匹配，只捞回 Top-5 孤立段落", "state": "warn"},
                                    {"label": "第2步断链", "detail": "A 篇写的“HBM3e”与 B 篇写的“高带宽堆叠内存”没对上", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "只总结出两篇片段内容，完全漏掉最关键的产能看空矛盾", "state": "fail"},
                                ],
                                "outcome": "纯向量局部检索根本不具备全局全景视野，跨文档综合题几乎必漏重点。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "全景星座",
                                "steps": [
                                    {"label": "第1步Map抽", "detail": "并发抽取出 8 篇研报的概念、立场极性与因果关系边", "state": "ok"},
                                    {"label": "第2步Reduce合", "detail": "别名归一化合并“HBM3e/高带宽内存”，拉通全网关联边", "state": "ok"},
                                    {"label": "第3步标红", "detail": "冲突检出引擎发现看多/看空相反边，直接输出全景对比图", "state": "ok"},
                                ],
                                "outcome": "不用全塞原文进窗口，1 秒把脉络图谱、共享节点和冲突红图钉清晰端给用户。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "个人日记里同一人换了三次称呼怎么串联？",
                            "input_prompt": "提问：梳理一下过去半年我和“老林 / 林架构师 / Lin_Dev”的所有协作变更",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "身份割裂",
                                "steps": [
                                    {"label": "第1步死查", "detail": "按字面或单纯片段查，只捞到包含“林架构师”的 2 篇", "state": "warn"},
                                    {"label": "第2步漏抓", "detail": "另外 6 篇写着“Lin_Dev 拍板改方案”的文档完美错过", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "时间线残缺一半，漏掉了最核心的那次方案推翻决定", "state": "fail"},
                                ],
                                "outcome": "别名没做归并等于线索断成好几截，越积累越多找不全。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "归一串联",
                                "steps": [
                                    {"label": "第1步立别名表", "detail": "Reduce 阶段建立别名映射将三个称呼挂到同一主节点", "state": "ok"},
                                    {"label": "第2步顺藤摸瓜", "detail": "顺着主节点有向边一键牵出所有跨月时间线记录", "state": "ok"},
                                    {"label": "第3步完整复盘", "detail": "准确串出半年前后每次拍板与翻案的全流程", "state": "ok"},
                                ],
                                "outcome": "哪怕个人笔记写了无数种简写和花名，图谱节点依然帮你一丝不漏全部接上头。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：Map-Reduce 知识图谱编译与矛盾检出流水线",
                    "caption": "先并发抽单篇骨架（Map），再全局归并同义词、连线并标红矛盾边（Reduce）。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 多份散落笔记或研报入库"] --> B["② Map：并发提取单篇概念实体与关系"]
                          B --> C["③ Reduce：同义词与别名归一化合并"]
                          C --> D["④ 构建跨文档关联边与时间线索引"]
                          D --> E["⑤ 冲突扫描：比对同实体互斥立场标红"]
                          E --> F["⑥ 回答问题时按图索骥（多跳+原文双召回）"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "SmartDiagram 个人 Wiki 编译流水线：让散乱研报秒变脉络全景",
                        "scene": "用户上传十几份深度文档并提问宏观脉络，最初纯靠文档向量片段拼接，一跨超过 3 篇材料回答就开始抓瞎。",
                        "before": "只做局部切片 Top-K 检索，不仅看不到全貌，同一行业术语用中英文混写时互相根本串不起来。",
                        "after": "引入两段式编译流水线：先并发把单篇要点抽成结构化概念节点，再做全局同义词归并、跨文立边与矛盾观点聚类。",
                        "result": "跨 10 篇以上材料的全局总结与分歧挖掘准确率提升 3 倍，还能顺手生成可视化关系大图。",
                    },
                    {
                        "title": "跨项目客户随访系统找不到同一决策人的历史表态",
                        "scene": "销售团队在几十份会议纪要里时而叫客户“王总”、时而写公司简称，导致复盘会前永远翻不全过往承诺。",
                        "before": "搜“王总”永远漏掉写着英文名和职位简称的纪要片段。",
                        "after": "通过实体归一化表将不同称呼挂入同一图谱主节点，并串联每条带时间戳的承诺边。",
                        "result": "会前一键拉出该客户完整合作关系网和历史未决冲突点，准备时间从 1 小时缩到 10 秒。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Graphiti (Zep)",
                        "repo_or_url": "https://github.com/getzep/graphiti",
                        "problem": "传统静态图谱构建成本极高，而用户记忆和个人知识每天都在动态新增甚至推翻昨天观点。",
                        "solution": "打造支持实时增量更新的时序知识图谱（Temporal Knowledge Graph），边上的每条关系都记录生效起止时间并兼容冲突替换。",
                        "takeaway": "个人知识图谱不能只在半夜离线全量重算，必须能随着每次对话增量长出新连线并标废旧关系。",
                    },
                    {
                        "name": "Microsoft GraphRAG",
                        "repo_or_url": "https://github.com/microsoft/graphrag",
                        "problem": "遇到“总结整套文档集的核心主题和隐藏脉络”这类全局提问时，向量 Top-K 检索彻底失灵。",
                        "solution": "抽取实体关系构成图谱后进行社区聚类（Community Detection）并预先编译多层社区摘要，靠 Map-Reduce 回答宏观问题。",
                        "takeaway": "切片向量解决“找哪一段”，知识图谱 + 社区摘要解决“全局全貌与跨文档多跳推理”。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "用户频繁跨多份笔记、长研报、会议纪要进行全局总结或对比观点差异",
                        "文本中存在大量同义词、简称、代号或人名花名，普通字面和向量经常断链",
                        "需要像侦探白板一样理清“A 影响了 B、B 又导致 C 报错”的多跳因果脉络",
                    ],
                    "avoid_when": [
                        "简单的单篇问答或标准客服 FAQ（建图谱的抽取计算成本反而得不偿失）",
                        "文档总字数本身只有几千字、完全能整篇放进提示词直接看清的场景",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "把全库图谱每次新增 1 篇笔记就推倒全部重抽一遍，等待半小时还烧钱",
                        "good": "采用增量 Map 抽取单篇新节点，仅在全局 Reduce 阶段对新受影响子图做归并更新",
                        "why": "知识编译成本主要在全文抽取，做好单篇增量缓存和局部归一化才能跑进秒级体验。",
                    },
                    {
                        "bad": "只靠图谱干巴巴的三元组去回答问题，把原文关键数字和限定条件全丢了",
                        "good": "用图谱做“多跳线索导航”，顺着命中的边顺便把对应原文段落也带出来一起作答",
                        "why": "图谱负责指路防止断链，原文片段负责提供扎实证据与细节精度，二者结合才是完全体。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "用结构化输出写好单篇 Map 抽取器，从每份文档抽取出 `实体`、`别名`、`关系三元组` 与 `极性断言`。",
                        "实现 Reduce 归并器：建立别名词典将同义实体折叠为标准 ID，并扫描同一对实体间正反冲突的断言。",
                        "查询时先做图谱一跳/两跳扩展找齐关联文档 ID，再联动原文片段共同组装上下文。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你搭出 Map-Reduce 知识图谱归并与冲突扫描管道",
                    "prompt_template": _block(r"""
                        请帮我用 Python 实现一个轻量级的个人知识图谱 Map-Reduce 编译流水线：
                        1. `map_extract_doc(doc_id, text)`: 输入单篇笔记，输出结构化的实体清单（含可能别名）和 `(主语, 关系, 客体, 立场: positive/negative/neutral)` 断言列表。
                        2. `reduce_compile_graph(doc_outputs)`: 全局归并所有文档的同义词别名表，合并指向同一核心概念的节点与跨文档关联边。
                        3. `detect_conflicts(compiled_edges)`: 自动扫描同一主客体之间同时存在 positive 与 negative 的相反关系边，打上“跨文档冲突预警”标签返回给前端白板展示。
                    """),
                },
            },
            "content_markdown": _block(r"""
                向量数据库能帮你迅速摸出几段看着相近的文字，但只要遇到“对比这十份笔记对同一趋势的分歧在哪里”，单纯切块就像拿着窄手电筒在黑屋里捡碎纸片——各扫门前雪，永远拼不出全局关系网。

                ### 1. 向量切片为什么搞不定跨文档推理

                传统切块把文章硬生生斩断成孤立片段，带来两大盲区：第一是**词汇割裂**，甲报告写“大语言模型微调”、乙笔记简写成“SFT”，在多跳问题中线索极易断裂；第二是**缺乏宏观视野**，Top-5 召回只能看到冰山一角，当两篇分散在不同月份的笔记互相否定对方结论时，切片检索往往只抓回其中一边，根本看不出它们在打架。

                ### 2. Map-Reduce 两段式知识织网

                参考侦探线索白板与研报编译流水线，破局思路是把知识先“编译”成图：**Map 阶段**并发读取每篇新增笔记，各自抽取出核心实体、事件节点及带立场的因果关系边；**Reduce 阶段**站在全局视角做两件大事——先用同义词与别名映射表把不同称呼合并成统一主节点，再拉出跨文档引用连线，并顺手比对同一对实体上的正反断言，用红图钉标出互相矛盾的观点。

                ### 3. 图谱导航 + 原文佐证双引擎

                注意图谱并不是用来完全替代原文的：问答时先沿着知识星座走一到两跳找齐所有关联节点和冲突点，再把这些连线挂载的原始笔记段落一并拉进上下文，才能既全局不漏线索、又细节言之有据。
            """),
            "code_examples": [
                {
                    "title": "Map-Reduce 知识实体归并与跨文档冲突检测",
                    "language": "python",
                    "code": _block(r"""
                        from collections import defaultdict
                        from dataclasses import dataclass


                        @dataclass
                        class ClaimEdge:
                            doc_id: str
                            subj: str
                            rel: str
                            obj: str
                            stance: str  # "support" | "oppose"


                        ALIAS = {"4o模型": "GPT-4o", "omni": "GPT-4o", "sft": "微调"}


                        def norm(name: str) -> str:
                            key = name.strip().lower()
                            return next((v for k, v in ALIAS.items() if key == k.lower()), name.strip())


                        def compile_graph(claims: list[ClaimEdge]) -> dict[str, object]:
                            grouped: dict[tuple[str, str, str], list[ClaimEdge]] = defaultdict(list)
                            for c in claims:
                                edge = ClaimEdge(c.doc_id, norm(c.subj), c.rel, norm(c.obj), c.stance)
                                grouped[(edge.subj, edge.rel, edge.obj)].append(edge)
                            conflicts = [
                                {"triple": k, "docs": [e.doc_id for e in edges]}
                                for k, edges in grouped.items()
                                if {"support", "oppose"} <= {e.stance for e in edges}
                            ]
                            return {"edges": dict(grouped), "conflicts": conflicts}
                    """),
                    "explanation": "Reduce 阶段先将各类简称别名统一映射到规范实体名，再按三元组聚合，如果同组出现支持与反对双立场则自动标记为跨文档冲突。",
                }
            ],
            "hands_on_task": {
                "title": "给多篇笔记构建带别名归并与矛盾扫描的迷你知识图谱",
                "goal": "输入 3 篇包含别名和相反观点的模拟笔记，输出合并后的图谱边和冲突清单。",
                "deliverable": "包含 Map 抽取提示词、别名归一化映射与冲突检出脚本的验证工程。",
                "checklist": [
                    "让跨文档里同一实体的两种不同称呼成功合并进同一个规范节点",
                    "识别并高亮标注出两条来源不同文档但立场截然相反的关系边",
                    "确保图谱边记录了来源 `doc_id` 方便回答时溯源原文片段",
                ],
            },
            "resources": [
                {
                    "title": "Graphiti 时序知识图谱框架",
                    "url": "https://github.com/getzep/graphiti",
                    "type": "repo",
                    "note": "支持动态增量更新与时间线冲突追踪的 Agent 图谱记忆引擎。",
                },
                {
                    "title": "Microsoft GraphRAG 官方文档",
                    "url": "https://microsoft.github.io/graphrag/",
                    "type": "docs",
                    "note": "理解 Map-Reduce 全局摘要与社区聚类架构的权威参考。",
                },
                {
                    "title": "LightRAG 轻量图谱检索仓库",
                    "url": "https://github.com/HKUDS/LightRAG",
                    "type": "repo",
                    "note": "对比更轻量快速的双层图谱抽取与增删更新实现方案。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "相比传统每 500 字切一块的向量检索，知识图谱最核心能补足哪一类痛点问题？",
                    "options": [
                        "单句英译汉的拼写纠错",
                        "提高单个数字的加减法速度",
                        "压缩图片体积节省带宽",
                        "涉及多份分散文档的跨篇关联梳理、别名串联和观点矛盾发现",
                    ],
                    "correct_index": 3,
                    "explanation": "图谱把跨文档散落实体通过连线和归一化合并在一起，特别擅长解决全局洞察与多跳追踪。",
                },
                {
                    "question": "在 Map-Reduce 知识编译中，如果只在 Map 阶段各自处理单篇文档而不做全局 Reduce，会遗漏什么？",
                    "options": [
                        "不同文章间同一实体的别名归并，以及跨文档正反观点冲突的汇总比对",
                        "单篇文章的标点符号",
                        "单篇文章的文件大小统计",
                        "本地操作系统的时间显示",
                    ],
                    "correct_index": 0,
                    "explanation": "只有站到全局 Reduce 视角汇合各篇骨架，才能把同义节点合并并抓出哪几篇观点在打架。",
                },
                {
                    "question": "问答时把图谱和原始文档碎片联动起来的正确姿势是？",
                    "options": [
                        "只看干巴巴的三元组连线，把原始文章全删掉",
                        "每次提问重新把全库一万篇文章从头抽一遍图谱",
                        "先用图谱打通关联和别名顺藤摸瓜找准节点，再附带对应的原文片段保证细节证据精度",
                        "随机选一篇文章替代回答",
                    ],
                    "correct_index": 2,
                    "explanation": "图谱负责多跳引路不遗漏，原文片段负责补齐精准细节数字和上下文语义。",
                },
            ],
        },
        {
            "id": "mem-06-memory-privacy-decay",
            "title": "记忆隔离、遗忘衰减与合规擦除",
            "subtitle": "防记忆串门泄密、让陈旧噪音自然沉底，一点清空三联单同步彻底粉碎",
            "stage": "L4 · 合规治理与蒸馏提速",
            "stage_order": 4,
            "difficulty": "intermediate",
            "estimated_minutes": 50,
            "tags": ["多租户隔离", "遗忘衰减", "级联删除", "GDPR", "记忆透明面板"],
            "prerequisites": ["mem-04-knowledge-graph-memory"],
            "branch_outcome": "终局：建成懂进化且合规可控的产品级记忆系统",
            "summary": (
                "记忆越强大，隐私与腐败风险就越高：一次少写条件导致的跨租户记忆串门就能毁掉企业信任，"
                "而永不过期的陈旧噪音还会毒化今天的问题。这节课交付多租户隔离、时间热度衰减与一键三联级联彻底擦除三大合规防线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "双钥匙锁死独立保险柜，旧档案放进沙漏架变淡，一键擦除必须三联同步粉碎",
                    "metaphor": (
                        "如果把所有客户的贴身笔记全放进同一个没隔板的抽屉里，拿错一张卡就能造成惊天泄密。"
                        "合格的记忆金库必须给每位客人配“公司+个人”双钥匙独立保险柜（双键硬隔离）；"
                        "柜子里还摆着一座沙漏衰减架——两年没用过的陈旧碎片会自动变淡沉到最底层，经常被翻看的习惯保持亮灯；"
                        "一旦用户按下“忘了我这条记忆”，主档案、向量索引和历史摘要三联单必须当场联动碎纸机一并粉碎！"
                    ),
                    "pain_point": (
                        "把企业 A 用户的偏好搜出来答给了企业 B 用户；两年前随便聊过一次的临时想法排在最前面干扰当下回答；"
                        "用户明明点击了“删除记忆”，下次聊天 AI 却突然又把那条隐私背了出来。"
                    ),
                },
                "glossary": [
                    {
                        "term": "租户+用户双键隔离（Dual-Key Isolation）",
                        "plain": "所有存储与向量查询底层都必须把 `(tenant_id, user_id)` 写进硬过滤条件，绝不靠应用层事后筛。",
                        "analogy": "开保险箱必须同时插进“大厦物业钥匙”和“本人私密钥匙”，少一把柜门物理弹不开。",
                    },
                    {
                        "term": "遗忘衰减（Time & Recency Decay）",
                        "plain": "检索打分不再只看语义相似度，而是结合距今时间半衰期与历史被引用热度计算综合权重。",
                        "analogy": "大脑会自动淡化两年前顺口提过的天气，却牢牢记住昨天刚强调的过敏体质。",
                    },
                    {
                        "term": "三联级联擦除（Cascading Erasure）",
                        "plain": "用户删除一条记忆时，必须原子级同步删净关系主表、向量索引节点和包含该信息的历史摘要缓存。",
                        "analogy": "销毁一份机密不仅要撕掉原件，还得把复印件和目录索引卡片一并丢进碎纸机，缺一不可。",
                    },
                    {
                        "term": "记忆透明管理面板",
                        "plain": "允许用户在前端直观查看“AI 记住了我哪些事”、支持人工修正错记以及随时一键抹除。",
                        "analogy": "就像手机隐私权限中心，把记忆控制权明明白白交还到用户自己手里。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手体检：用户点击“删掉我的过敏史”后，为什么 AI 过两天又背出来了？",
                    "subtitle": "对比“只删主表”和“双键隔离+热度衰减+三联级联擦除”治理方案",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "点击删除隐私记忆，两周后又神秘复活",
                            "input_prompt": "用户操作：在“我的记忆”里点击删除“曾患有某慢性病”并重开新对话",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "假删幽灵",
                                "steps": [
                                    {"label": "第1步漏删", "detail": "只把 SQL 主表那一行删了，忘了删向量库和旧对话摘要缓存", "state": "warn"},
                                    {"label": "第2步复活", "detail": "新对话检索时从残留的向量索引里重新把那句话捞了上来", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "AI 脱口而出用户已删除的隐私信息，当场触发严重信任危机", "state": "fail"},
                                ],
                                "outcome": "删了等于没删的“幽灵复活”最伤产品信誉，甚至直接违反 GDPR 被遗忘权合规条款。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "三联净空",
                                "steps": [
                                    {"label": "第1步鉴权", "detail": "核对当前请求双键 `(tenant_id, user_id)` 归属确认操作权限", "state": "ok"},
                                    {"label": "第2步联删", "detail": "事务协调同步清理主表记录、向量 ID 及相关摘要卡缓存", "state": "ok"},
                                    {"label": "第3步回执", "detail": "复查三个存储层确认余量为 0 后返回审计删除回执", "state": "ok"},
                                ],
                                "outcome": "彻彻底底三处抹净且留有合规操作回执，任何途径再也翻不出已删除记录。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "两年前的旧偏好压过上周的新习惯",
                            "input_prompt": "用户问：推荐一家今晚写代码安静的咖啡馆",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "陈旧噪音",
                                "steps": [
                                    {"label": "第1步裸分", "detail": "向量搜索只按文字余弦相似度排行，不看记忆年龄", "state": "warn"},
                                    {"label": "第2步考古", "detail": "两年前写着“非常喜欢热闹电音咖啡馆”字面极相似排第 1", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "推荐了吵闹夜店风场所，把用户上周说喜欢静音区完全挤出窗口", "state": "fail"},
                                ],
                                "outcome": "陈旧记忆不知老去，导致老黄历永远抢走当下最贴合现状的偏好名额。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "沙漏重排",
                                "steps": [
                                    {"label": "第1步算衰减", "detail": "套用指数时间半衰期，两年前条目的时间权重掉到 0.1", "state": "ok"},
                                    {"label": "第2步加热度", "detail": "结合近期被频繁引用的热度系数，上周静音偏好跃居榜首", "state": "ok"},
                                    {"label": "第3步精准答", "detail": "自然贴合当下近况推荐安静卡座，陈旧记忆静默归档", "state": "ok"},
                                ],
                                "outcome": "记忆像人脑一样有轻重缓急与时间感，永远拿鲜活可靠的近况服务今天。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：双键硬隔离检索与三联级联彻底擦除流程",
                    "caption": "所有操作必过租户+用户双键关口；检索带衰减重排，遗忘则同步粉碎主表、向量和摘要三处。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 收到记忆检索或用户擦除指令"] --> B["② 强制下推校验 tenant_id + user_id 双键"]
                          B -->|"检索路径"| C["③ 计算时间半衰期 × 引用热度重排分数"]
                          C --> D["④ 仅注入鲜活且属于本人的高分记忆"]
                          B -->|"擦除路径"| E["⑤ 三联级联销毁：主表 + 向量库 + 摘要缓存"]
                          E --> F["⑥ 确认余量为零，记录脱敏审计日志回执"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "多企业 SaaS 助手向量查询漏传租户键，把隔壁公司的定价策略答给了客户",
                        "scene": "研发接入统一向量库后以为传 `user_id` 就够了，结果不同客户企业里有重复测试账号 `admin_01`。",
                        "before": "只靠 `user_id` 检索导致不同租户的同名测试号发生串门，把 A 公司的折扣底线泄露给 B 公司管理员。",
                        "after": "将检索、写入与删除契约全部锁定必须传齐 `(tenant_id, user_id)` 复合过滤键，向量集合层直接开启硬过滤。",
                        "result": "彻底封堵跨企业同名账号或孤立接口造成的记忆串门风险，顺利通过安全合规渗透测试。",
                    },
                    {
                        "title": "聊天助手老提用户三年前顺嘴说过的旧前任公司名，让人浑身不适",
                        "scene": "早期用户吐槽过前公司加班制度，三年后还在每次职业规划建议里被向量库精准翻出来当“现状”。",
                        "before": "所有记忆权重永久固定为 1.0，哪怕再也没有被提过依然占着推荐高位。",
                        "after": "上线艾宾浩斯时间衰减加引用热度重排，并上线可视化的“我的记忆”面板供用户一眼看见、随手清理。",
                        "result": "陈年吐槽自然沉底退出日常上下文，记忆功能用户满意度与信任度大幅提升。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Mem0 Memory Controls",
                        "repo_or_url": "https://docs.mem0.ai/",
                        "problem": "记忆一旦落进不同存储引擎，如何按用户和会话粒度安全隔离并保障删除彻底。",
                        "solution": "强制要求 `user_id`、`agent_id`、`run_id` 多维作用域命名空间，并提供统一的 `delete` / `delete_all` 接口清理底层关联索引。",
                        "takeaway": "从第一天起就把命名空间隔离和全链路删除原语放进记忆存储 API 的核心签名的必填参数中。",
                    },
                    {
                        "name": "Microsoft Presidio",
                        "repo_or_url": "https://github.com/microsoft/presidio",
                        "problem": "用户在长对话中常顺手粘贴身份证号、银行卡号、手机号，若直接原样抽进长期记忆库风险极高。",
                        "solution": "在记忆写入链路前加上 PII 识别与脱敏拦截网关，自动打码或拒绝将极度敏感证件字段持久化进普通向量记忆。",
                        "takeaway": "不是所有事实都配进长期记忆，高敏 PII 必须在抽取入口当场脱敏或拦截。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "面向企业租户或公网个人用户上线长期记忆功能，必须守住数据安全与隐私底线",
                        "产品运行超过几个月，需要自动抑制陈旧过时噪音对当下决策的干扰",
                        "按照合规要求（如 GDPR 被遗忘权）必须向用户提供可查看、可修改、可彻底删除的控制权",
                    ],
                    "avoid_when": [
                        "纯本地单机离线自用的个人脚本（仍建议保留删除全部数据的便利命令）",
                        "受法律强制留存要求的金融审计原件档案（需走不可篡改只读归档表，勿与可衰减偏好混为一谈）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "向量库统一只用单键 `user_id` 甚至只在查出后在 Python 里循环 `if` 过滤掉别人的记录",
                        "good": "所有写入、检索和删除底层查询强制携带 `(tenant_id, user_id)` 复合过滤下推存储引擎",
                        "why": "后过滤极易因为前 K 条都是别人的记录而返回空结果，甚至因代码漏洞发生直接泄密。",
                    },
                    {
                        "bad": "用户点“清空记忆”时只删了一张 SQL 主表，留下向量节点和历史摘要里的文本",
                        "good": "将主表、向量索引、图谱节点与摘要缓存纳入同一级联擦除事务并验证清空",
                        "why": "只要三处里留着一处残影，下次提问就有可能把已经“删除”的隐私重新唤醒。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "审计所有涉及记忆的读写接口函数签名，强制 `tenant_id` 与 `user_id` 作为必填前置校验参数。",
                        "给检索打分加入时间半衰期与命中热度调整公式：`final_score = sim * exp(-lambda * age_days) + recall_boost`。",
                        "实现 `cascade_erase_memory` 服务，串联主表删除、向量 ID 抹除以及失效相关历史摘要缓存，并返回删除统计。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你写出带双键隔离、时间衰减与三联级联擦除的治理层",
                    "prompt_template": _block(r"""
                        请帮我用 Python 编写记忆安全治理与遗忘调度模块，要求包含：
                        1. 所有存取函数必须接收并校验非空的 `(tenant_id, user_id)` 双键，跨租户访问直接抛出权限异常。
                        2. 检索打分函数 `rank_with_decay(similarity, age_days, recall_count)`：引入可配置的半衰期参数（如 30 天）让长期未用记忆平滑衰减，同时对高频核心记忆给予适量热度保护。
                        3. `cascade_erase(tenant_id, user_id, memory_id)`：原子性协调清理关系主库、向量索引与会话摘要缓存三处，若任何一处残留则报错重试，最后输出带时间戳的审计回执。
                    """),
                },
            },
            "content_markdown": _block(r"""
                记忆功能做出来之后，真正让产品团队夜不能寐的往往不是“记不住”，而是“不该记的乱记、跨户串门泄密、删也删不干净”。要把记忆系统送进生产环境，必须补上隔离、遗忘与擦除三道硬核安全锁。

                ### 1. 双键硬隔离：绝不允许记忆串门

                多租户 SaaS 系统里最致命的事故，莫过于查询少传了一个条件就把客户甲的敏感偏好答给了客户乙。工程上必须立下死规矩：任何记忆的写入、检索和清理接口，都强制把 **`(tenant_id, user_id)` 双键**下推到存储引擎原生的过滤条件里，绝对不允许先拉出大杂烩再在应用层用代码慢吞吞过滤。入口顺便拦截银行卡、身份证等高敏 PII 信息，防止隐私裸奔进向量库。

                ### 2. 让记忆学会像人脑一样“自然遗忘”

                永不遗忘的机器其实很快就会变得迟钝。如果两年前顺嘴提过的一句临时想法仅仅因为字面相近就排在检索第一名，它反而成了毒化今天回答的陈旧噪音。引入结合**时间半衰期与引用热度**的衰减重排公式后，久未触碰的碎片权重会平滑沉底，而反复印证的高频习惯保持鲜活，让上下文窗口始终腾给最靠谱的近况。

                ### 3. 透明面板与三联单级联彻底擦除

                合规与信任来自掌控权。产品应当在前端提供直观的“我的记忆”透明控制面板；而当用户点击某条记录按下“遗忘”按钮时，后台必须触发**三联级联粉碎**——同步删净关系主表、向量索引节点和包含这段文本的历史摘要缓存，确保那段记忆再也不会像幽灵一样从某个角落死灰复燃。
            """),
            "code_examples": [
                {
                    "title": "双键隔离校验、时间热度衰减排序与三联级联擦除",
                    "language": "python",
                    "code": _block(r"""
                        import math
                        from dataclasses import dataclass


                        @dataclass
                        class MemoryRec:
                            id: str
                            tenant: str
                            user: str
                            sim: float
                            age_days: float
                            hits: int


                        def rank_with_decay(recs: list[MemoryRec], tenant: str, user: str, half_life: float = 30.0) -> list[tuple[str, float]]:
                            if not tenant or not user:
                                raise ValueError("必须同时提供 tenant 与 user 双键隔离")
                            lam = math.log(2) / half_life
                            scored = [
                                (r.id, round(r.sim * math.exp(-lam * max(r.age_days, 0.0)) + min(0.25, 0.05 * math.log1p(r.hits)), 4))
                                for r in recs if r.tenant == tenant and r.user == user
                            ]
                            return sorted(scored, key=lambda x: x[1], reverse=True)


                        def cascade_erase(tenant: str, user: str, mid: str, sql: set, vec: set, cache: set) -> dict[str, int]:
                            key = (tenant, user, mid)
                            res = {"sql": int(key in sql), "vec": int(key in vec), "cache": int(key in cache)}
                            sql.discard(key)
                            vec.discard(key)
                            cache.discard(key)
                            return res
                    """),
                    "explanation": "查询严格校验租户+用户双键并引入 30 天半衰期和引用热度加权；擦除操作同时从主表、向量、摘要缓存三套介质抹除该键并返回回执。",
                }
            ],
            "hands_on_task": {
                "title": "为记忆检索与清理链路加上双键守门、半衰期重排和级联抹除验证",
                "goal": "确保跨租户绝对访问不到彼此数据，且执行删除后主表、向量和摘要缓存全部清零。",
                "deliverable": "带跨租户隔离测试、衰减排序对比和三端擦除核验的治理代码。",
                "checklist": [
                    "模拟不同租户拥有相同 `user_id` 时，查询结果严格互相完全不可见",
                    "验证 180 天未使用的旧记忆得分明显低于上周刚被引用的近期核心记忆",
                    "执行一次记忆擦除后，检查主表、向量集合与缓存中对应残影全数为 0",
                ],
            },
            "resources": [
                {
                    "title": "Mem0 官方平台架构与隔离文档",
                    "url": "https://docs.mem0.ai/",
                    "type": "docs",
                    "note": "查看如何用多维度命名空间隔离用户/代理/会话记忆与触发全量擦除。",
                },
                {
                    "title": "Microsoft Presidio PII 识别与脱敏仓库",
                    "url": "https://github.com/microsoft/presidio",
                    "type": "repo",
                    "note": "记忆抽取入库前识别并掩码敏感身份证、手机和银行卡号的工业级工具。",
                },
                {
                    "title": "Mem0 开源代码库",
                    "url": "https://github.com/mem0ai/mem0",
                    "type": "repo",
                    "note": "参考开源实现里的存储删改接口与上下文安全边界校验。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "某企业 SaaS AI 产品把所有客户记忆存进同一个向量数据库，最容易发生跨户泄密事故的危险写法是？",
                    "options": [
                        "仅按 `user_id` 查询（可能跨公司撞名），或等向量库查完再在应用层代码里做 `if` 丢弃",
                        "写入与检索全部强制带上 `(tenant_id, user_id)` 复合过滤索引",
                        "定期计算记忆时间半衰期并把低分噪音清理掉",
                        "入库前使用 Presidio 把银行卡号替换为星号掩码",
                    ],
                    "correct_index": 0,
                    "explanation": "只用单键可能遇同名账号撞车，后过滤既可能导致有效结果被挤光还埋下越权泄露隐患，必须底层双键硬隔离。",
                },
                {
                    "question": "用户明明在个人中心点击“删除这条关于过往病史的记忆”，为什么过几天在对话里 AI 又把它说出来了？最常见原因是什么？",
                    "options": [
                        "大模型学会了读心术",
                        "前端按钮用了红色的背景色",
                        "因为用户当天更换了浏览器字体",
                        "删除逻辑只清理了关系型主表，却遗忘了同步抹除向量索引或先前生成的对话摘要缓存",
                    ],
                    "correct_index": 3,
                    "explanation": "记忆数据往往横跨主表、向量索引和摘要缓存三处，缺少级联擦除就会产生删不掉的“幽灵复活”。",
                },
                {
                    "question": "在记忆检索引入“时间半衰期 + 引用热度”衰减公式后，系统能获得什么直接收益？",
                    "options": [
                        "所有旧记忆都会在 1 秒内全部被物理毁灭",
                        "很久以前没再用过的过时碎片自动靠后沉底，刚确认的近况和常被用的偏好永远名列前茅",
                        "向量数据库的磁盘占用立刻变成 0",
                        "能直接省去网络防火墙配置",
                    ],
                    "correct_index": 1,
                    "explanation": "衰减重排能压制陈年噪音、保住高频现役记忆的召回排位，避免老黄历干扰当下回复。",
                },
            ],
        },
        {
            "id": "mem-05-llm-judge-flywheel",
            "title": "裁判模型对齐与线上数据飞轮",
            "subtitle": "废掉主观乱晃的 1~10 打分牌，用二值检查表+人类 Kappa 对齐，把差评做成进化的飞轮",
            "stage": "L3 · 知识织网与裁判飞轮",
            "stage_order": 3,
            "difficulty": "advanced",
            "estimated_minutes": 60,
            "tags": ["LLM-as-a-Judge", "Binary Rubric", "Cohen Kappa", "数据飞轮", "Langfuse"],
            "prerequisites": ["mem-03-golden-dataset-eval"],
            "branch_label": "路线 B · 评测飞轮与模型蒸馏",
            "summary": (
                "当自动化评测需要衡量语气、严谨度和完整度时，让裁判模型随口打“1 到 10 分”极其漂移且偏爱啰嗦长废话。"
                "这节课带你改用二值客观检查表、用 Cohen's Kappa 跟人类专家对齐标准，并接通线上用户点踩回流黄金集的自动化数据飞轮。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "蒙眼裁判靠字数举分牌必翻车，换二值检查表与大师校准，再装一条差评回流滑梯",
                    "metaphor": (
                        "请大模型直接打 1~10 分，就像找个蒙着眼睛、爱看厚作文的评委——只要写得像八股文般又长又华丽，错误百出也给你举 9 分牌；"
                        "而同一篇答案换天再测又变成 7 分！专业评委手里拿的是一张一条一条只划对勾叉的**二值客观清单（Binary Rubric）**，"
                        "而且上岗前必须跟人类老师批改同一沓 50 份考卷校准口风（计算 Kappa 一致率）。"
                        "更妙的是：工坊旁边修了条滑梯，线上客人每次点踩或动手改写 AI 回答，系统自动剥离隐私滑进楼下黄金错题集，飞轮越转越稳！"
                    ),
                    "pain_point": (
                        "1~10 分裁判飘忽不定、总偏向长而空的答案（长度偏见）或自己同门师弟模型（自我偏爱）；"
                        "线上每天涌入几千条用户点踩日志却无人清洗利用，上线半年系统质量毫无长进。"
                    ),
                },
                "glossary": [
                    {
                        "term": "二值分项检查表（Binary Rubric）",
                        "plain": "放弃模糊的 1~10 打分，把要求拆成多个只有 PASS / FAIL 两选一的客观具体判断项。",
                        "analogy": "考驾照不打“78分印象分”，只逐项勾“系安全带了吗：是/否”“压实线了吗：是/否”。",
                    },
                    {
                        "term": "长度与自我偏见（Verbosity & Self-Bias）",
                        "plain": "裁判模型天生容易给篇幅长、语气装腔作势或同源厂商模型生成的回答虚高分数。",
                        "analogy": "阅卷老师见字写得密密麻麻不忍心扣分，或者偏袒自家门下弟子写的作文。",
                    },
                    {
                        "term": "Cohen's Kappa 一致性校准",
                        "plain": "扣除瞎猜重合概率后，衡量机器裁判与人类专家评判是否同频的核心统计指标（工程上通常追求 ≥ 0.75）。",
                        "analogy": "让新招的实习评委和老主编同时盲批 50 份卷子，对答案一致率达到 85% 以上才准正式放单上岗。",
                    },
                    {
                        "term": "线上数据飞轮（Data Flywheel）",
                        "plain": "把线上的用户点踩、人工涂改 Trace 自动脱敏、筛选并回流进回归评测集与后续微调集。",
                        "analogy": "餐馆把每天顾客吃剩退菜的记录自动做成厨师研发台的新考题，菜品每周越做越合胃口。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手校准：同样两份回答，为什么“1~10 分裁判”和“二值清单+专家校准”结论完全相反？",
                    "subtitle": "点击切换模糊打分与二值校准飞轮，看裁判是如何防偏见并抓回线上差评的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "华丽注水长废话 vs 精准简短三行回答",
                            "input_prompt": "待评回答 A（600 字长篇套话但漏了退款电话），待评回答 B（60 字直给准确电话和步骤）",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "偏见误判",
                                "steps": [
                                    {"label": "第1步打总分", "detail": "直接让裁判“按 1~10 分评价哪份回答质量更高”", "state": "warn"},
                                    {"label": "第2步中招", "detail": "长度偏见作祟，裁判觉着 A 条理宏大礼貌给 9 分，嫌 B 太短给 6 分", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "团队照裁判结果把啰嗦却漏核心电话的版本发上线，用户投诉暴增", "state": "fail"},
                                ],
                                "outcome": "被长度偏见带偏整个产品方向，越改越啰嗦还丢了核心实用信息。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "客观对勾",
                                "steps": [
                                    {"label": "第1步拆清单", "detail": "改用二值表：[是否含退款电话？][有捏造条文吗？][啰嗦注水吗？]", "state": "ok"},
                                    {"label": "第2步盲评", "detail": "A 第一项直接判 FAIL，B 三项全 PASS，且人类复核 Kappa 达 0.86", "state": "ok"},
                                    {"label": "第3步选优", "detail": "精准把干练准确的 B 版本推上主干道，彻底消除长度偏见", "state": "ok"},
                                ],
                                "outcome": "每一项 PASS/FAIL 都有明确理由，人类工程师和模型裁判评判尺度高度统一。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "每天几百条线上用户改写记录白白躺在日志里",
                            "input_prompt": "线上行为：用户让 Copilot 写周报后手动大改了第二段数据并点了踩",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "断链沉睡",
                                "steps": [
                                    {"label": "第1步只存日志", "detail": "Trace 连同用户点踩被埋进几百万行文本日志文件", "state": "warn"},
                                    {"label": "第2步无人看", "detail": "黄金集还是半年前那 30 条老例子，早就脱离真实用户分布", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "上线三个月还是会重复犯同一个算错汇总表的低级毛病", "state": "fail"},
                                ],
                                "outcome": "最珍贵的真实用户纠偏信号全部浪费，产品停止进化。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "飞轮转起",
                                "steps": [
                                    {"label": "第1步抓信号", "detail": "自动捕获点踩与高幅度用户人工修改（Edit Distance > 30%）", "state": "ok"},
                                    {"label": "第2步洗脱敏", "detail": "脱敏去掉个人手机号金额，用户手改稿直接变成理想标准答案", "state": "ok"},
                                    {"label": "第3步进黄金集", "detail": "裁判标注分类后每周自动补入黄金评测集触发新一轮迭代", "state": "ok"},
                                ],
                                "outcome": "用户在真实场景帮你的产品免费产出高质量考卷，评测基准越用越强。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：二值裁判对齐校准与线上点踩回流飞轮闭环",
                    "caption": "先跟人类专家盲标对齐（Kappa ≥ 0.75），再把线上负向 Trace 自动清洗沉淀入黄金集。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 线上运行产生 Trace 与用户反馈（点踩/人工修改）"] --> B["② 裁判按二值检查表（PASS/FAIL）分项评估"]
                          B --> C{"③ 抽样盲标与人类专家 Kappa ≥ 0.75？"}
                          C -->|"一致率不足"| D["④ 补充反例 Few-Shot 校准裁判标准"]
                          D --> B
                          C -->|"对齐达标"| E["⑤ 自动过滤提取高价值差评并 PII 脱敏"]
                          E --> F["⑥ 将用户人工改写版入库，扩充黄金回归集飞轮"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "合同审查 AI 上线后分数很高，客户却吐槽废话连篇漏重点",
                        "scene": "评测组一直用“请给合同风险评估质量打 1~10 分”做自动化打分，某个啰嗦的新模型轻松拿了 9.2 高分。",
                        "before": "跟法务专家抽查 60 份打分一比，机器裁判和律师的一致率只有可怜的 0.38（跟瞎蒙差不多），全是长篇免责声明骗来的高分。",
                        "after": "彻底停用 1~10 分制，请资深律师定出 5 条“必抓漏洞 + 严禁编造法条”二值检查项并配上 4 个典型反例示例。",
                        "result": "裁判模型与律师的 Cohen's Kappa 飙升到 0.84，后续版本迭代精准对齐业务真实体感。",
                    },
                    {
                        "title": "把“用户复制后大改”的隐性差评变成飞轮金矿",
                        "scene": "AI 写邮件插件发现用户很少主动去点红手点踩按钮，但经常生成后把邮件删掉重写一半再发。",
                        "before": "团队盯着 1% 的点踩率以为大家都满意，其实 40% 的生成结果都在用户端被大幅返工。",
                        "after": "在前端上报用户最终发出版本与 AI 原稿的编辑距离（隐性负反馈），通过 Langfuse 队列把高改写样本清洗入黄金集。",
                        "result": "三个月内积累 300 条高度逼真的行业标准样本，生成一次直发率从 52% 提高到 81%。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Langfuse",
                        "repo_or_url": "https://github.com/langfuse/langfuse",
                        "problem": "线上 LLM 每次调用的黑匣运行轨迹与测试集完全脱节，很难把真实线上故障变成可回归的评测资产。",
                        "solution": "打通 Trace 采集、Annotation Queue（人工标注队列）和 Datasets，允许一键把点踩或高价值线上轨迹清洗放进回归评测集。",
                        "takeaway": "可观测性工具的终点不是看图表报错，而是给评测集源源不断地输送真实线上弹药。",
                    },
                    {
                        "name": "Ragas",
                        "repo_or_url": "https://github.com/explodinggradients/ragas",
                        "problem": "评估知识问答和 Agent 回复不能笼统打一个总分，否则根本看不出是“没搜对资料”还是“搜对了却乱编答案”。",
                        "solution": "把评估拆解成上下文精确度、忠实度（Faithfulness）与答案相关性等多个原子维度，并支持生成结构化逐句判别理由。",
                        "takeaway": "把大裁判拆成原子化单一维度检验，每项只回答“对还是不对”，准确率立竿见影地翻倍。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "输出质量需要衡量忠实度、合规语气、论据覆盖等无法靠正则表达式直接卡死的软指标",
                        "已经上线并有真实用户使用，产生了点踩、重试、人工改写或人工客服接管等反馈信号",
                        "需要客观衡量新旧两个版本谁更好，而不希望被模型的长度或华丽修辞骗过",
                    ],
                    "avoid_when": [
                        "纯代码生成能否编译通过、JSON 能否被解析等已有 100% 确定性工具能测准的场景（别杀鸡用裁判模型）",
                        "从未让人类专家标过哪怕 30~50 条对齐样本就盲信裁判模型输出分数做重大发版决策",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "只写一句“请按 1~10 分评价该客服回复并给分”，且从不跟人类同事对过答案",
                        "good": "改写为多条客观二值判断项（PASS/FAIL），每季度用人类盲标算一次 Cohen's Kappa 校准",
                        "why": "连续分值既容易随温度漂移又深受字数长短干扰，只有二值判定加专家对齐才经得起时间检验。",
                    },
                    {
                        "bad": "把线上报错和点踩直接原封不动全塞进评测集或训练集，不清洗也不去敏",
                        "good": "过滤恶意灌水和模糊不清样本，抹除个人敏感隐私后由裁判/人工核定参考边界再入库",
                        "why": "垃圾数据进飞轮只会制造“垃圾进、垃圾出”的负向螺旋，清洗提纯才是飞轮的核心工艺。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "把你最想评估的几个业务标准写成一个多字段 Pydantic 二值检查表（例如 `has_hallucination: bool`, `answers_directly: bool`）。",
                        "自己动手盲标 50 条真实输出，然后跑一遍裁判脚本算出机器与人类的 Kappa 一致性，若低于 0.75 就把不一致的那几条放进裁判提示词当校准案例。",
                        "把线上点击“不满意”或“重试/大改”的 Trace 自动收集到一个待审核队列，每周提纯 5~10 条进黄金集。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你生成二值检查表裁判与 Kappa 校准脚本",
                    "prompt_template": _block(r"""
                        请帮我用 Python 实现一个结构化二值裁判（Binary Rubric Judge）与专家对齐校准器：
                        1. 使用 Pydantic 定义至少 3 个互不重叠的二值评审维度（如 `factually_grounded: bool`, `follows_constraints: bool`, `concise_without_fluff: bool`），要求每个维度必须先输出简短 `reason` 再输出布尔值（先思考后裁决），且明确禁止因字数多而放水。
                        2. 编写一个 `cohen_kappa(human_labels, judge_labels)` 函数，对比 50 条人工盲标样本与裁判结果的一致性；若 Kappa < 0.75 则打印出所有分歧案例供工程师调整裁判规则。
                        3. 增加一个 `filter_flywheel_candidates(traces)` 函数，从带有用户点踩或高改写率的线上 Trace 中脱敏抽取出待补充进黄金评测集的候选列表。
                    """),
                },
            },
            "content_markdown": _block(r"""
                当产品越来越复杂，仅靠 JSON 校验和关键词匹配已经不够用了，你自然会请“另一个大模型当裁判（LLM-as-a-Judge）”。但直接丢一句“给它打 1 到 10 分”，往往是另一场灾难的开始：裁判不仅评分标准飘忽不定，还极度迷信“写得长、看似礼貌”的注水答案。

                ### 1. 废除 1~10 分：改用二值客观检查表

                想治好裁判模型的随意性，第一招就是把模糊的总分拆解成一组**二值检查表（Binary Rubric）**——每个检查项只有干脆的 **PASS（通过）或 FAIL（未通过）**。比如审客服回答，不要打 8 分，而是逐项拷问：“是否包含真实订单号？”“有没有自己编造退换货条款？”。更关键的是强制裁判**先写判定理由再吐出布尔值**，并采用交叉厂商裁判或盲评对调位置，根治长度偏见与自我偏爱。

                ### 2. 没校准过的裁判一律不准上岗

                上线前必须先做一场**人机对齐考试**：让业务专家对 50 条覆盖好中差样本的盲标卷打标，再跑裁判脚本对照。不要只看平庸的表面一致率，而是算 **Cohen's Kappa 系数**来扣除瞎猜重合度。工程基线上，**Kappa 达到 0.75 以上**才算及格上岗；分数不够就针对分歧案例补充反例（Few-Shot）重新对齐。

                ### 3. 接通线上点踩与改写回流飞轮

                真正的质检飞轮转起来后，线上每天产生的用户点踩、点击重试或复制后人工大改的轨迹（Trace）全都是宝藏。自动抓出这些负向交互并做隐私脱敏，将用户的修改稿转为理想期望参考，每周自动提纯补充进黄金回归集，产品就会越用越聪明。
            """),
            "code_examples": [
                {
                    "title": "二值裁判一致性（Cohen's Kappa）校准与线上飞轮候选过滤",
                    "language": "python",
                    "code": _block(r"""
                        from dataclasses import dataclass


                        def cohen_kappa(human: list[bool], judge: list[bool]) -> float:
                            '''计算二分类场景下机器裁判与人类专家的一致性 Kappa 系数。'''
                            if len(human) != len(judge) or not human:
                                raise ValueError("样本列表长度必须一致且非空")
                            n = len(human)
                            agree = sum(1 for h, j in zip(human, judge) if h == j)
                            po = agree / n
                            p_yes = (sum(human) / n) * (sum(judge) / n)
                            p_no = (1 - sum(human) / n) * (1 - sum(judge) / n)
                            pe = p_yes + p_no
                            return 1.0 if pe == 1.0 else round((po - pe) / (1.0 - pe), 3)


                        @dataclass
                        class ProdTrace:
                            trace_id: str
                            thumbed_down: bool
                            user_edit_ratio: float  # 0.0~1.0 用户人工改写幅度
                            has_pii: bool


                        def select_flywheel_cases(traces: list[ProdTrace]) -> list[str]:
                            '''捞取高价值负向反馈，过滤未脱敏日志，送入黄金集候选队列。'''
                            return [
                                t.trace_id for t in traces
                                if not t.has_pii and (t.thumbed_down or t.user_edit_ratio >= 0.30)
                            ]
                    """),
                    "explanation": "用纯 Python 精准算出去除巧合一致后的 Kappa 系数检验裁判是否与人类对齐，并按显性点踩和隐性高幅度改写筛选飞轮样本。",
                }
            ],
            "hands_on_task": {
                "title": "用 30~50 条盲标样本校准一套二值检查表裁判并计算 Kappa",
                "goal": "确认自动化裁判不会偏爱啰嗦废话，且与团队人工评判标准保持高度同频。",
                "deliverable": "包含二值 Rubric 提示词、50 条人工对照表及 Kappa 校验脚本。",
                "checklist": [
                    "将原本模糊的打分标准拆成至少 3 个互不重叠的 PASS/FAIL 二值核查项",
                    "放入一条又长又客气但漏掉核心数据的干扰项，验证二值裁判能准确判 FAIL",
                    "运行脚本测得 Kappa 一致性达 0.75 及以上后再将该裁判接入回归评估",
                ],
            },
            "resources": [
                {
                    "title": "Langfuse 开源可观测与数据集平台",
                    "url": "https://github.com/langfuse/langfuse",
                    "type": "repo",
                    "note": "采集线上 Trace、管理人工标注队列并与评测集打通闭环的利器。",
                },
                {
                    "title": "Langfuse 评测与数据飞轮文档",
                    "url": "https://langfuse.com/docs",
                    "type": "docs",
                    "note": "官方详解 LLM-as-a-Judge 配置与线上生产日志转化数据集工作流。",
                },
                {
                    "title": "Ragas 评测框架文档",
                    "url": "https://docs.ragas.io/",
                    "type": "guide",
                    "note": "参考其将复杂主观评价拆分为独立原子客观指标的方法论。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "为什么工程上极力反对让裁判模型直接给 AI 回答打“1 到 10 分”，而推荐改为多条二值检查表（PASS/FAIL）？",
                    "options": [
                        "因为大模型不认识阿拉伯数字",
                        "因为二值检查表不花任何 Token",
                        "连续打分极易受“长度偏见”和温度随机性影响而漂移，二值客观拆解大幅提高可重复性和精准度",
                        "因为数据库不能存整数只能存布尔值",
                    ],
                    "correct_index": 2,
                    "explanation": "把模糊打分变成“是否包含必需关键要素”等具体 PASS/FAIL 判定，可以显著削弱废话得分和分数波动。",
                },
                {
                    "question": "假设我们用 50 条人类专家标注卷去考察一个裁判模型，算出的 Cohen's Kappa 只有 `0.42`，此时正确的做法是？",
                    "options": [
                        "直接忽略，立刻把裁判部署进线上 CI 门禁拦截代码",
                        "把分歧最大的几条案例挑出来分析裁判哪里误解了标准，补充 Few-Shot 校准提示词直到 Kappa ≥ 0.75",
                        "换用小一号的模型加快打分速度",
                        "把人类专家的答案全部改成和机器一致",
                    ],
                    "correct_index": 1,
                    "explanation": "0.42 说明裁判与人类专家标准严重错位，绝不能当质检标尺用，必须先对表校准边界。",
                },
                {
                    "question": "很多产品里用户懒得去点“点踩”，下面哪种线上隐性信号同样极适合送进数据飞轮？",
                    "options": [
                        "用户看了一眼输出就直接复制并直接发给客户",
                        "用户把网页从浅色模式切换成了深色模式",
                        "用户在周末深夜打开了应用",
                        "用户拿到 AI 生成初稿后删改了超过 30%~50% 的内容才发送，或反复点击“重新生成”",
                    ],
                    "correct_index": 3,
                    "explanation": "高比例人工改写和频繁重试是最诚实的隐性负反馈，用户亲自帮我们修改后的终稿更是天然的满分标准答案。",
                },
            ],
        },
        {
            "id": "mem-07-distillation-finetune",
            "title": "合成数据蒸馏与专用小模型加速",
            "subtitle": "跑稳业务再搞微调！用教师示范轨迹加合成考题蒸馏出敏捷小徒弟，提速十倍、疑难回退老专家",
            "stage": "L4 · 合规治理与蒸馏提速",
            "stage_order": 4,
            "difficulty": "advanced",
            "estimated_minutes": 65,
            "tags": ["模型蒸馏", "合成数据", "LoRA/SFT", "小模型加速", "置信度回退"],
            "prerequisites": ["mem-05-llm-judge-flywheel"],
            "branch_outcome": "终局：跑通线上评测回流与小模型降本提速闭环",
            "summary": (
                "一上来就急着从头微调大模型是常见踩坑——规范还没定型、脏数据一大堆只会炼出“智障”。"
                "当你的业务通过黄金评测和裁判飞轮跑稳了高并发专项任务后，就可以拿旗舰教师高分轨迹和合成边缘题做 LoRA 蒸馏，"
                "让轻量小模型 0.1 秒秒办九成常规活，疑难样本低置信自动回退教师兜底。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "先由老专家摸清套路攒够秘籍，再带出敏捷学徒秒办九成活、难活递回老专家",
                    "metaphor": (
                        "很多新手一开店就想花钱买台机器自己练小模型，连菜单都没定好，练出来的学徒啥也干不了。"
                        "老道的大师工坊分三步走：前期先由最聪明但也最昂贵的老专家（旗舰大模型）接单，靠 Prompt 和黄金考卷摸索出最标准的套路；"
                        "接着把老专家得高分的示范卷连同专门出给易错盲点的合成边缘考题（秘籍箱）拿去特训年轻敏捷的小徒弟（LoRA 蒸馏小模型）；"
                        "出师后九成常规单据小徒弟 0.1 秒眨眼搞定、账单砍掉九成，实在拿不准的低置信疑难杂症当场举牌递回老专家兜底！"
                    ),
                    "pain_point": (
                        "项目刚起步盲目投入微调反复重训血本无归；或业务稳定后一直靠昂贵旗舰模型干简单的意图路由和实体抽取，"
                        "单次等几秒且成本居高不下。"
                    ),
                },
                "glossary": [
                    {
                        "term": "模型蒸馏（Knowledge Distillation / SFT）",
                        "plain": "收集昂贵大模型在特定任务上的高质量输入输出，微调尺寸小得多的轻量模型去稳定复刻同等水准。",
                        "analogy": "名师把几十年功夫凝成几千道标准解题笔记，徒弟熟背专项题型后下场干这门活比师傅还快。",
                    },
                    {
                        "term": "合成边缘数据（Synthetic Edge Cases）",
                        "plain": "针对线上罕见但致命的边界情形，刻意让教师大模型模拟构造一批带标准答案的高难训练题。",
                        "analogy": "平时极少碰上极端暴雪路况，驾校特意在封闭场地用造雪机模拟一批险路考题让学徒加练。",
                    },
                    {
                        "term": "LoRA 轻量微调",
                        "plain": "冻结原模型绝大部分参数，只训练旁边挂接的一小块低秩适配器矩阵，单卡就能低成本快速微调。",
                        "analogy": "不必重造整台精密发动机，只需加装一块特调运动芯片就能瞬间改变换挡手感。",
                    },
                    {
                        "term": "低置信回退（Confidence Fallback）",
                        "plain": "线上先让微调小模型极速处理，如果对数概率置信度偏低或格式存疑，立刻无感转发旗舰教师重做兜底。",
                        "analogy": "门诊九成普通感冒由敏捷全科医生秒看，遇到疑难征兆直接转诊老专家会诊兜底。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手算账：从零盲目微调 vs “先跑稳飞轮 + 蒸馏小模型 + 自动回退”差距有多大？",
                    "subtitle": "点击比较两种技术路线，看清何时该上微调、怎么用低成本榨干十倍效率",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "高并发专项工单分类与意图抽取账单居高不下",
                            "input_prompt": "线上负载：每天 50 万次客服工单意图路由 + 字段 JSON 抽取，用旗舰模型延迟 4 秒、月账单十几万",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "硬抗烧钱",
                                "steps": [
                                    {"label": "第1步硬扛", "detail": "认为小模型不够聪明，几十万次简单分类全走旗舰模型", "state": "warn"},
                                    {"label": "第2步直降", "detail": "想省钱直接硬切开源未经训练的小模型，结果格式崩掉一半", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "要么月账单爆表，要么硬换未蒸馏小模型引发全站解析大瘫痪", "state": "fail"},
                                ],
                                "outcome": "裸小模型没经过特定业务规训扛不住格式契约，旗舰硬抗又把利润吃光。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "提速十倍",
                                "steps": [
                                    {"label": "第1步攒数据", "detail": "挑出 2000 条裁判判 PASS 的高分线上轨迹 + 合成 300 条边界", "state": "ok"},
                                    {"label": "第2步LoRA练", "detail": "微调出专项 8B 小模型，在 50 条黄金集上跑平旗舰分数", "state": "ok"},
                                    {"label": "第3步带兜底", "detail": "小模型 0.15 秒消化 92% 常规单，余下低置信自动回退教师模型", "state": "ok"},
                                ],
                                "outcome": "平均耗时从 4 秒锐减至 0.25 秒，算力开销狂降 88%，疑难场景依然守住旗舰水准。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "新项目才第 1 周、规则天天变就想先练微调模型",
                            "input_prompt": "产品经理刚画完原型：每周都在加减新分类标签，研发提议直接微调开源模型",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "白费功夫",
                                "steps": [
                                    {"label": "第1步早动", "detail": "业务需求每周大改，刚花两天标的数据三天后直接作废", "state": "warn"},
                                    {"label": "第2步练偏", "detail": "把没洗过的低质量错误样例也喂进去做微调训练", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "微调模型死板僵硬，新加一个字段就要重新洗数据重练一遍", "state": "fail"},
                                ],
                                "outcome": "用“练大模型”掩盖了没做需求收敛和评测基线的懒惰，进度反而慢三倍。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "先稳后精",
                                "steps": [
                                    {"label": "第1步快跑", "detail": "前期坚决用旗舰 Prompt + RAG 快速试错，几分钟改完上线", "state": "ok"},
                                    {"label": "第2步立基准", "detail": "直到标签和规则稳定、拥有 50 题黄金评测与高分裁判飞轮", "state": "ok"},
                                    {"label": "第3步再蒸馏", "detail": "用明确稳定的千条黄金轨迹一举蒸馏固化成专用加速模型", "state": "ok"},
                                ],
                                "outcome": "探索期保持敏捷灵活，稳态规模期再摘蒸馏提速降本的红利果子。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：合成数据蒸馏流水线与双层置信度回退路由",
                    "caption": "先过“任务稳态与成本”门禁，再收集黄金轨迹+合成边界做蒸馏，上线配低置信回退兜底。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 检查前提：规则稳定且有黄金集与高并发降本需求？"] --> B["② 收集教师高分 Trace + 大模型合成罕见边界题"]
                          B --> C["③ 经二值裁判清洗去重，形成精炼 SFT 数据集"]
                          C --> D["④ LoRA 微调轻量专用小模型，经黄金集验收达标"]
                          D --> E{"⑤ 线上小模型 0.1 秒执行：置信度与格式均通过？"}
                          E -->|"高置信合格"| F["⑥ 极速低成本直出，节省九成算力与延迟"]
                          E -->|"低置信或格式疑"| G["⑦ 无缝回退旗舰教师模型兜底，顺便反哺错题集"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "AI 文档格式转换网关用 1500 条高分轨迹蒸馏小模型，年省算力几十万",
                        "scene": "系统每天处理几十万份文档结构化提取，原本一直调用昂贵顶级推理模型，单笔成本吃掉一大半毛利。",
                        "before": "尝试直接换未经训练的轻量通用模型，JSON 嵌套深度一超过三层就开始漏字段、瞎编枚举值。",
                        "after": "从 Langfuse 捞取裁判全 PASS 的 1500 条真实 Trace，并用旗舰模型刻意合成 300 条长表格与畸形换行边界题做 LoRA 微调。",
                        "result": "微调后的小模型在黄金集上达到原旗舰 98.5% 的准确度，响应从 3.8 秒缩至 0.2 秒，成本降为原来的 1/12。",
                    },
                    {
                        "title": "只敢上纯小模型不敢兜底 vs 置信度回退双层路由",
                        "scene": "团队微调完路由小模型后，虽然 95% 的样本分得又准又快，但总担心剩下 5% 从未见过的冷门句式会分错。",
                        "before": "犹豫不决迟迟不敢切走旗舰模型，白白让微调好的小模型躺在测试机里吃灰。",
                        "after": "在网关里加了一道检验门：检查小模型吐出的 token logprobs 置信度和结构化校验，低于 0.85 或异常就秒级异步调旗舰重做。",
                        "result": "94% 的日常流量享受到 0.15 秒极速廉价处理，6% 的疑难边角全由旗舰平稳接盘，零客诉顺利切换。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Unsloth",
                        "repo_or_url": "https://github.com/unslothai/unsloth",
                        "problem": "传统全量微调显存占用恐怖、训练速度极慢，中小团队往往租不起多卡集群来反复做模型蒸馏实验。",
                        "solution": "通过手写优化 CUDA 内核将主流开源模型的 LoRA/QLoRA 训练提速 2 倍以上并大幅降低显存占用，单卡消费级显卡就能跑蒸馏。",
                        "takeaway": "做好数据清洗后，借助 Unsloth 几十分钟就能把两千条黄金轨迹压成专精某一项任务的小模型。",
                    },
                    {
                        "name": "LLaMA-Factory",
                        "repo_or_url": "https://github.com/hiyouga/LLaMA-Factory",
                        "problem": "从数据格式转换（ShareGPT/Alpaca）、训练超参配置到最后导出量化上线，微调生态链工具碎片化且极其容易配错。",
                        "solution": "提供开箱即用的可视化控制台与 CLI，一条龙打通数据集管理、LoRA 微调、评估打分和 vLLM/Ollama 服务导出。",
                        "takeaway": "训练框架选型遵循工程极简原则：把精力花在打磨 1000 条高质量精炼样本上，别自己从头造微调轮子。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "任务规则已基本稳定（如专用路由、实体抽取、专属风格改写、二值裁判模型），且日调用量大、对延时和账单极度敏感",
                        "已经攒出至少 500~2000 条经过黄金集或裁判认证的纯正高分轨迹，且明确知道模型弱在哪些边缘案例",
                        "需要在内网离线、私有部署环境运行轻量低功耗模型来替代云端昂贵闭源大接口",
                    ],
                    "avoid_when": [
                        "产品还在快速摸索方向、Prompt 和业务字段每周都要推倒重改（此时 Prompt + RAG 才是王道）",
                        "期望靠微调让一个 7B 小模型一夜之间变成无所不知的通用百科全书（微调适合专精，不适合硬灌海量通识）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "业务都没跑稳、手里没有黄金评测集，上来就砸钱租卡拿几十万条没洗过的杂乱数据做全量微调",
                        "good": "先用旗舰模型 + Prompt + RAG 跑通闭环、用裁判沉淀千条高纯度黄金样本后，先上 LoRA 做单点任务蒸馏",
                        "why": "质量远大于数量：1000 条干净且带边缘合成的教师示范轨迹，远胜 10 万条充满噪音的野生日志。",
                    },
                    {
                        "bad": "指望微调小模型 100% 替代所有难易请求，一旦遇上没见过的罕见怪题就硬着头皮瞎答",
                        "good": "上线部署“小模型极速主打 + 低置信度或格式异常回退旗舰教师”双层防线，并将回退难例回流下轮训练集",
                        "why": "双层回退既拿到了九成流量的十倍降本提速，又在极限场景保持了旗舰级底线，让飞轮自转闭环真正完整。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "永远先守住前置关卡：如果 Prompt 工程和 RAG 还没优化到极限、黄金评测集还没建好，暂缓一切微调动工。",
                        "从 Langfuse/线上飞轮挑出裁判满分通过的历史轨迹，同时让旗舰模型针对薄弱边界反向合成 20% 边缘样本，共同写入 SFT JSONL。",
                        "用 Unsloth 跑一轮轻量 LoRA 并先在 50 题黄金评测集上跟原版旗舰打平；上线后在网关加上低置信自动切回教师模型逻辑。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你搭出蒸馏数据集导出器与低置信回退双层路由",
                    "prompt_template": _block(r"""
                        请帮我用 Python 写一套模型蒸馏准备与线上双层回退路由组件：
                        1. `export_sft_dataset(traces)`: 只保留裁判所有二值项均 PASS 的高质量轨迹，校验输出符合目标 JSON Schema，转换成标准 ShareGPT/messages 格式 JSONL 并自动划分 10% 做验证集。
                        2. 写一段针对稀有边界样本的合成数据生成 Prompt 模板，指导教师模型批量补充长尾易错案例的输入与标准输出。
                        3. 实现 `HybridDistilledRouter`：默认极速调用微调后的专用小模型；如果结果触发 Schema 解析失败或置信度低于阈值（如 0.85），立刻无缝回退给旗舰教师模型兜底，并把这条难例打标存进待增补数据集。
                    """),
                },
            },
            "content_markdown": _block(r"""
                模型蒸馏与微调是整个评测飞轮的终极加速器，但同时也是最容易交学费的深水区。行业里有一条血泪铁律：**永远别在业务规则还没定型、黄金评测集还没搭好的时候提前动用微调**——先用大模型把路探通、拿飞轮攒够真金白银的数据，再蒸馏出敏锐的小模型来摘果子。

                ### 1. 何时该微调，何时千万别碰微调

                如果你的业务每周都在加减新字段、改输出格式，靠修改 Prompt 和检索（RAG）十分钟就能调好，千万别碰微调，否则刚训完模型就过时了。真正值得启动蒸馏的信号非常明确：**任务已收敛标准化**（如意图路由、固定字段提取、自建二值裁判打分），且线上并发量已经把旗舰大模型的账单或几秒钟的延迟顶成了主要瓶颈。

                ### 2. 黄金轨迹 + 合成边界数据才是秘诀

                做监督微调（SFT）和 LoRA 蒸馏最忌“图数量大”，一万条带错误示范的野生日志能把小模型直接带偏。正确的配方是从数据飞轮中抽出经二值裁判全票 PASS 的**高分教师示范轨迹**，再刻意统计薄弱点，让教师大模型反向生成一批带参考答案的**合成边缘样本**（Synthetic Edge Cases）专门补短板。往往只要几百到两千条高纯度精选样本，就能让 7B/8B 专用小模型在这单一赛道上追平甚至超越通用旗舰。

                ### 3. 上线双保险：九成秒回，疑难回退老专家

                蒸馏出来的小模型上线后不必孤军奋战。在网关配置**低置信度回退（Confidence Fallback）**：九成常规请求由小模型 0.1 秒极速吃掉、成本直降九成；一旦触发校验异常或概率置信度过低，自动无缝转交旗舰老专家兜底，并把这枚稀有硬骨头重新丢进下周训练集——至此，“记忆 → 评测 → 飞轮 → 蒸馏”四大闭环全部跑通！
            """),
            "code_examples": [
                {
                    "title": "SFT 蒸馏数据集过滤与低置信回退双层路由",
                    "language": "python",
                    "code": _block(r"""
                        from collections.abc import Callable
                        import json


                        def export_sft(traces: list[dict], check: Callable[[str], bool]) -> list[dict]:
                            '''仅筛选裁判通过且格式合法的黄金轨迹打包微调。'''
                            return [
                                {"messages": [
                                    {"role": "system", "content": t["system"]},
                                    {"role": "user", "content": t["input"]},
                                    {"role": "assistant", "content": t["output"]},
                                ]}
                                for t in traces if t.get("judge_pass") and check(t["output"])
                            ]


                        class HybridDistilledRouter:
                            def __init__(self, student: Callable[[str], tuple[str, float]], teacher: Callable[[str], str], min_conf: float = 0.85) -> None:
                                self.student, self.teacher, self.min_conf = student, teacher, min_conf

                            def invoke(self, prompt: str) -> tuple[str, str]:
                                out, conf = self.student(prompt)
                                try:
                                    json.loads(out)
                                    if conf >= self.min_conf:
                                        return out, "distilled-student"
                                except json.JSONDecodeError:
                                    pass
                                return self.teacher(prompt), "teacher-fallback"
                    """),
                    "explanation": "过滤出裁判通过且 Schema 合法的高纯度轨迹形成训练集；线上则优先让蒸馏小模型秒回，遇格式破损或低置信度立刻自动切给教师模型兜底。",
                }
            ],
            "hands_on_task": {
                "title": "构造精炼蒸馏样本包并实现带置信回退的双层路由器",
                "goal": "体验从飞轮高分轨迹洗出干净 SFT 数据集，以及用小模型主打+大模型兜底把平均延时砍半。",
                "deliverable": "包含 SFT JSONL 过滤校验脚本与支持低置信自动兜底的 `HybridDistilledRouter` 示例。",
                "checklist": [
                    "确保导出 SFT 数据前过滤掉任何格式非法或裁判未通过的负例",
                    "在蒸馏数据中混入至少 15% 针对薄弱环节设计的合成边缘测试用例",
                    "验证当小模型故意输出低置信分数或残缺 JSON 时能无缝自动切由教师模型兜底",
                ],
            },
            "resources": [
                {
                    "title": "Unsloth 高速低显存微调仓库",
                    "url": "https://github.com/unslothai/unsloth",
                    "type": "repo",
                    "note": "单卡即可高效做 LoRA 蒸馏微调的主流加速工程框架。",
                },
                {
                    "title": "Unsloth 官方训练指南",
                    "url": "https://docs.unsloth.ai/",
                    "type": "docs",
                    "note": "覆盖合成数据构建、数据集格式转换、QLoRA 参数设定及导出部署全流程。",
                },
                {
                    "title": "LLaMA-Factory 微调平台",
                    "url": "https://github.com/hiyouga/LLaMA-Factory",
                    "type": "repo",
                    "note": "一站式零代码/命令行 SFT、DPO 蒸馏与模型评估集成框架。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "团队刚立项一个全新的 AI 助理产品，需求每周都在调整。以下关于是否现在投入微调（Fine-tuning）的说法正确的是？",
                    "options": [
                        "哪怕 Prompt 还没写好也必须第一时间启动微调，否则显得不够专业",
                        "绝对暂缓微调，先用大模型配合 Prompt 工程和 RAG 快速跑通业务并建立黄金评测集",
                        "只要收集网上随便下载的小说文本去微调就行",
                        "先找 10 条历史对话直接全量预训练一遍模型权重",
                    ],
                    "correct_index": 1,
                    "explanation": "需求未定型时做微调会导致大量清洗成本白白浪费；应先靠敏捷调优攒稳规则与黄金样本再启动蒸馏。",
                },
                {
                    "question": "做模型蒸馏时，为什么 1500 条经过筛选的“高分轨迹 + 合成边缘考题”往往吊打 5 万条未经清洗的野生历史日志？",
                    "options": [
                        "因为小模型只能读取不到 2000 条的数据文件",
                        "因为少数据能让显卡永远不用通电",
                        "野生日志里充满坏格式、低水准和模棱两可的回复，小模型一旦学会了坏样本就会忠实放大所有毛病",
                        "因为野生日志的文字全是倒序排列的",
                    ],
                    "correct_index": 2,
                    "explanation": "SFT 遵循“少而精、零噪音”原则，干净的高质量轨迹与专门补齐短板的边缘合成样本决定了徒弟的上限。",
                },
                {
                    "question": "为了让微调出的专用小模型放心在生产环境扛下高并发，同时在生僻边缘题上不失手，最稳健的线上部署架构是？",
                    "options": [
                        "小模型默认极速直出吃掉九成常规单，检测到低置信度或格式破损时瞬间自动回退旗舰教师兜底",
                        "彻底删掉大模型的备用密钥，强制所有请求无脑只许跑小模型",
                        "每次请求同时并发跑两个模型，让用户自己挑一个喜欢的结果",
                        "每周一三五用小模型，二四六用大模型",
                    ],
                    "correct_index": 0,
                    "explanation": "置信度加校验双层回退架构兼顾了十倍提速降本和旗舰级兜底水准，同时还能顺便收集高价值长尾难例。",
                },
            ],
        },
    ],
}
