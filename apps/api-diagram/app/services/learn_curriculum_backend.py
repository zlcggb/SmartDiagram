"""Visual-first backend AI engineering curriculum: Python AI System Architecture.

Exports ``PATH_PYTHON_AI_SYSTEM`` for the ``backend`` track (7-node DAG),
focusing on engineering trade-offs, real production incidents, visual architecture
flows, and actionable AI coding playbooks.
"""

from __future__ import annotations

from textwrap import dedent
from typing import Any

__all__ = ["PATH_PYTHON_AI_SYSTEM"]


def _block(text: str) -> str:
    """Normalize indentation and outer whitespace for multi-line text and snippets."""
    return dedent(text).strip()


PATH_PYTHON_AI_SYSTEM: dict[str, Any] = {
    "id": "python-ai-system",
    "title": "Python AI 系统搭建",
    "subtitle": "把本地脚本做成高并发、省钱、懂权限隔离、能断点续跑且可观测的生产级 AI 服务",
    "track": "backend",
    "level": "后端 / 全栈架构实战",
    "estimated_hours": 8,
    "tags": ["FastAPI", "LiteLLM", "Instructor", "RAGFlow", "LangGraph", "FastMCP", "Langfuse"],
    "accent_color": "#7c3aed",
    "summary": (
        "面向需要把 AI 能力真正扛上线给团队或客户用的 Python 后端与全栈工程师。"
        "不背库参数表，聚焦高并发防卡死、路由缓存省钱、严格结构化输出、权限下推知识库、断点续跑编排与上线可观测性。"
    ),
    "nodes": [
        {
            "id": "be-01-fastapi-service",
            "title": "FastAPI 服务防卡死",
            "subtitle": "告别“一人提问全队干瞪眼”：用开餐厅的道理搞懂异步并发、限流牌与环境锁",
            "stage": "L1 · 并发底座与省钱网关",
            "stage_order": 1,
            "difficulty": "beginner",
            "estimated_minutes": 40,
            "tags": ["FastAPI", "asyncio", "Semaphore", "uv", "连接池"],
            "prerequisites": [],
            "summary": (
                "自己电脑上跑得飞快的 Python 脚本，一发给十几个同事同时用就经常“一人发长文、全员页面一起转圈卡死”。"
                "这节课不背底层黑话，用开一家网红餐厅的比喻，带你彻底明白怎么搭出稳如泰山的后台服务。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "服务员只负责快速点菜和传菜，千万别自己站在前台剥 3 分钟大蒜",
                    "metaphor": (
                        "你的 AI 后台服务就像一家只有一位金牌服务员的快餐厅：她之所以能同时招呼 100 桌客人，"
                        "是因为收完点单就立刻扔给后厨慢慢炒（这就是异步非阻塞）。一旦她在前台亲自动手剥 3 分钟大蒜或者死等一道菜出锅（同步阻塞），"
                        "后面排队的客人就只能干瞪眼，连进来问一句“今天营业吗”的新客人都没人理！"
                    ),
                    "pain_point": (
                        "自己写的小工具一变成共享接口就老卡死：只要小张发了个慢提问，"
                        "其他 9 个同事的界面、甚至服务器心跳检查全部一起转圈超时。"
                    ),
                },
                "illustration": {
                    "src": "/learn/illustrations/be-01-fastapi-service.webp",
                    "alt": "网红简餐咖啡馆剖面科普图：左侧排队客人、中央手持点单板和服务滑轨的微笑服务员与限流号码牌、右侧玻璃窗内三位厨师并行炒菜",
                    "caption": "点击图上各机关名牌或切换下方 5 幕剧场，亲眼看懂多人提问时后台怎么接单才不会全店卡死。",
                    "pins": [
                        {
                            "id": "pin-users",
                            "label": "👥 并发提问同事",
                            "sublabel": "几十人同时发来请求",
                            "x": 17,
                            "y": 36,
                            "labelY": 16,
                            "tone": "blue",
                            "frameIndex": 0,
                        },
                        {
                            "id": "pin-sem",
                            "label": "🎫 限流牌 Semaphore",
                            "sublabel": "最多同时放 8 单，防炸锅封号",
                            "x": 49,
                            "y": 23,
                            "labelY": 12,
                            "tone": "amber",
                            "frameIndex": 2,
                        },
                        {
                            "id": "pin-waiter",
                            "label": "💁‍♂️ 服务员 async 接单",
                            "sublabel": "0.01 秒收单，绝不站前台剥蒜",
                            "x": 46,
                            "y": 53,
                            "labelY": 77,
                            "tone": "teal",
                            "frameIndex": 1,
                        },
                        {
                            "id": "pin-chefs",
                            "label": "👨‍🍳 后厨多灶并发",
                            "sublabel": "同时响应多单互不拖累",
                            "x": 82,
                            "y": 38,
                            "labelY": 16,
                            "tone": "green",
                            "frameIndex": 3,
                        },
                        {
                            "id": "pin-pool",
                            "label": "🛤️ 连接池传菜滑轨",
                            "sublabel": "开机修好一直复用，免重连",
                            "x": 82,
                            "y": 67,
                            "labelY": 84,
                            "tone": "green",
                            "frameIndex": 3,
                        },
                    ],
                    "story_frames": [
                        {
                            "id": "be-act-1",
                            "act_label": "第 1 / 5 幕 · 惨案：服务员站前台剥大蒜",
                            "short_tab": "① 剥蒜堵死全店",
                            "narration": "如果在异步接口（async def）里写了老式同步请求代码，就等于全店唯一的前台服务员亲自站在收银台剥 3 分钟大蒜：后面的同事全部罚站干等，连健康探针都超时报错！",
                            "active_pin_ids": ["pin-users", "pin-waiter"],
                            "camera": {"scale": 1.16, "originX": 36, "originY": 52},
                            "spotlight": {"x": 35, "y": 52, "rx": 24, "ry": 26},
                            "alert_box": {
                                "x": 48,
                                "y": 48,
                                "w": 16,
                                "h": 34,
                                "label": "🔒 同步阻塞：全店一起卡死",
                                "tone": "bad",
                            },
                            "bubble": {
                                "x": 76,
                                "y": 52,
                                "speaker": "排队中的同事们",
                                "statusTag": "全员转圈超时",
                                "tone": "bad",
                                "text": "我只问个简单问题怎么也卡死了？原来小李发的长文把服务员锁死在前台了！",
                            },
                        },
                        {
                            "id": "be-act-2",
                            "act_label": "第 2 / 5 幕 · 改用异步：0.01 秒接单不干等",
                            "short_tab": "② 0.01秒秒收单",
                            "narration": "换成纯异步客户端（httpx.AsyncClient）后，前台服务员手拿点单板 0.01 秒收完每位同事的提问，立刻往后厨扔去等回信，自己转身马上就能接待下一位，前台永不堵车！",
                            "active_pin_ids": ["pin-users", "pin-waiter"],
                            "camera": {"scale": 1.16, "originX": 36, "originY": 50},
                            "spotlight": {"x": 36, "y": 50, "rx": 25, "ry": 26},
                            "beams": [
                                {
                                    "fromX": 25,
                                    "fromY": 44,
                                    "toX": 47,
                                    "toY": 49,
                                    "color": "#0f766e",
                                    "label": "0.01秒极速接单",
                                }
                            ],
                            "bubble": {
                                "x": 76,
                                "y": 54,
                                "speaker": "金牌服务员 (async)",
                                "statusTag": "心跳秒回",
                                "tone": "good",
                                "text": "收单就转交后厨等待！哪怕 50 个人同时进来问，我也能瞬间笑脸迎客！",
                            },
                        },
                        {
                            "id": "be-act-3",
                            "act_label": "第 3 / 5 幕 · 头顶挂上“限流叫号牌”",
                            "short_tab": "③ 挂限流叫号牌",
                            "narration": "但如果 100 条批量任务同时轰出去，大模型平台会直接把你封号限流！于是在头上挂好 Semaphore(8) 叫号牌：后厨永远最多只同时炒 8 盘菜，多出的号牌乖乖排队候补。",
                            "active_pin_ids": ["pin-sem", "pin-waiter"],
                            "camera": {"scale": 1.18, "originX": 49, "originY": 32},
                            "spotlight": {"x": 49, "y": 30, "rx": 18, "ry": 20},
                            "beams": [
                                {
                                    "fromX": 48,
                                    "fromY": 47,
                                    "toX": 49,
                                    "toY": 27,
                                    "color": "#d97706",
                                    "label": "领取叫号牌",
                                }
                            ],
                            "alert_box": {
                                "x": 49,
                                "y": 26,
                                "w": 26,
                                "h": 16,
                                "label": "✅ 最多 8 路并发，稳防 429 封号",
                                "tone": "good",
                            },
                            "bubble": {
                                "x": 20,
                                "y": 58,
                                "speaker": "Semaphore 叫号牌",
                                "statusTag": "有序限流",
                                "tone": "info",
                                "text": "来 100 份文件也不慌！领到牌的先下锅，炒完一份马上放下一份进灶台！",
                            },
                        },
                        {
                            "id": "be-act-4",
                            "act_label": "第 4 / 5 幕 · 多灶并炒 + 固定滑轨传菜",
                            "short_tab": "④ 多灶+滑轨复用",
                            "narration": "右边玻璃窗内三位厨师各自同时炒菜（并发调用大模型），炒好后直接顺着服务开机（lifespan）就铺好的蓝绿色传菜滑轨（全局连接池）送回前台，不用每炒一盘菜都现修一条马路！",
                            "active_pin_ids": ["pin-chefs", "pin-pool"],
                            "camera": {"scale": 1.16, "originX": 78, "originY": 52},
                            "spotlight": {"x": 79, "y": 52, "rx": 20, "ry": 25},
                            "beams": [
                                {
                                    "fromX": 54,
                                    "fromY": 28,
                                    "toX": 76,
                                    "toY": 44,
                                    "color": "#16a34a",
                                    "label": "持牌并行调模型",
                                },
                                {
                                    "fromX": 88,
                                    "fromY": 67,
                                    "toX": 58,
                                    "toY": 66,
                                    "color": "#0071e3",
                                    "label": "共用滑轨秒传回",
                                },
                            ],
                            "bubble": {
                                "x": 20,
                                "y": 56,
                                "speaker": "全局连接池滑轨",
                                "statusTag": "省内存零重连",
                                "tone": "good",
                                "text": "开机只修一套滑轨给全部人共用，省掉反复拨号握手的时间，稳还不占端口！",
                            },
                        },
                        {
                            "id": "be-act-5",
                            "act_label": "第 5 / 5 幕 · 全店丝滑运转闭环",
                            "short_tab": "⑤ 全店丝滑运转",
                            "narration": "整家店跑通后的完美闭环：客人秒排队点单 → 服务员异步收单不堵前台 → 叫号牌稳住并发 → 后厨多灶并发 + 连接池滑轨回传，再加上 uv.lock 锁死配方，发给全公司也稳如泰山！",
                            "active_pin_ids": ["pin-users", "pin-sem", "pin-waiter", "pin-chefs", "pin-pool"],
                            "camera": {"scale": 1.0, "originX": 50, "originY": 50},
                            "beams": [
                                {
                                    "fromX": 26,
                                    "fromY": 45,
                                    "toX": 47,
                                    "toY": 49,
                                    "color": "#0071e3",
                                },
                                {
                                    "fromX": 52,
                                    "fromY": 27,
                                    "toX": 74,
                                    "toY": 44,
                                    "color": "#d97706",
                                },
                                {
                                    "fromX": 88,
                                    "fromY": 67,
                                    "toX": 58,
                                    "toY": 66,
                                    "color": "#16a34a",
                                    "label": "高并发稳如泰山",
                                },
                            ],
                            "bubble": {
                                "x": 24,
                                "y": 58,
                                "speaker": "防卡死四件套",
                                "statusTag": "上线标准",
                                "tone": "good",
                                "text": "纯异步接单 + 全局连接池 + Semaphore 限流 + uv.lock 锁环境，齐活！",
                            },
                        },
                    ],
                },
                "glossary": [
                    {
                        "term": "事件循环（Event Loop）",
                        "plain": "后台服务里那位手脚极快的“总控调度员”，负责把所有人的请求快速收下来、转手派出去。",
                        "analogy": "餐厅里唯一的金牌前台服务员，一秒钟能收几十张点菜单，唯一前提是她不能停下来干重活。",
                    },
                    {
                        "term": "同步阻塞（比如在 async 里用 requests）",
                        "plain": "明明用着异步通道，却突然写了一句“死等对方回信才肯动”的老式代码，把总控员当场冻住。",
                        "analogy": "相当于服务员接到一单拍黄瓜后，站收银台前亲自削皮拍蒜，身后全店客人陪着罚站。",
                    },
                    {
                        "term": "连接池复用（lifespan + AsyncClient）",
                        "plain": "服务启动时就铺好一批直通大模型接口的长效通道，后面每次请求直接借用，不用每次重新拨号握手。",
                        "analogy": "相当于餐厅和菜市场之间修好了固定传送带，不用每炒一盘菜都现派人打车跑一趟。",
                    },
                    {
                        "term": "Semaphore（限流叫号牌）",
                        "plain": "规定同一瞬间最多只放几个请求去调大模型（例如最多同时 8 个），多出来的先在内存里乖乖排队。",
                        "analogy": "网红火锅店门口的叫号牌，厨师只有 8 口锅，放进 8 桌刚好满负荷不炸锅，多余客人拿号排队不添乱。",
                    },
                    {
                        "term": "uv.lock（依赖配方锁）",
                        "plain": "把你电脑上跑通的 Python 库以及它暗中依赖的小零件版本号全部精确锁死在一份清单里。",
                        "analogy": "就像中央厨房把酱油牌子、盐巴克数全写死成标准配方，换到线上服务器照做绝不会突然拉肚子。",
                    },
                ],
                "interactive_demo": {
                    "kind": "fastapi-concurrency-sim",
                    "title": "动手点一点：8 位同事同时提问时，后台究竟是怎么堵死的？",
                    "subtitle": "切换 3 种后台写法并点击模拟按钮，直观对比服务心跳状态与每个人的排队进度",
                },
                "diagram": {
                    "title": "一图看懂：绝不卡死的后台 AI 服务应该怎么转",
                    "caption": "核心只有三句话：等网络回信用纯异步、并发太多挂叫号牌限流、实在躲不掉的重计算单独丢去后台线程。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 同时收到 50 位同事的提问"] --> B["② 前台服务员（async 路由）0.01 秒收单"]
                          B -->|"需要等大模型回信（网络等待）"| C["③ 领叫号牌排队（Semaphore 最多放 8 个并行）"]
                          C --> D["④ 走固定传菜滑轨（复用全局 AsyncClient 连接池）"]
                          B -->|"遇到笨重的老式本地解析（如切超大 PDF）"| E["⑤ 交给专用打杂间（to_thread），绝不堵住前台"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "内部周报生成接口“一人发长文、全员页面假死”",
                        "scene": "小李用 Python 搭了个自动总结周报的小接口给全组 15 个人用，自己测的时候好好的。",
                        "before": "在 `async def` 异步路由里随手复制了网上老教程里的 `requests.post` 同步请求代码，只要有同事发了一篇万字长文档要等 25 秒，这 25 秒内全公司其他人的问答请求和健康检查心跳全部卡死断连。",
                        "after": "把请求换成了异步的 `httpx.AsyncClient` 并在服务启动（`lifespan`）时统一建好复用，同时只让异步等结果。",
                        "result": "哪怕同时有 30 个人发万字长文，每个人依然独立流式吐字，健康探针响应稳在 10 毫秒以内。",
                    },
                    {
                        "title": "批量给 100 条客户评论打标，刚跑 2 秒就被大模型平台封禁限流",
                        "scene": "运营想要一口气给导出的 100 条评论做情感分类，研发图快直接写了个循环 100 个任务一起发。",
                        "before": "100 个请求同一毫秒轰向大模型 API，瞬间触发对方 429 限流保护报错，大半数据失败还得从头再花钱重跑。",
                        "after": "套了一层 `asyncio.Semaphore(8)` 叫号牌，同时最多只放 8 条评论并发出去，跑完一条立刻补一条。",
                        "result": "100 条评论不到 10 秒稳稳跑完，0 报错、0 封号、也不浪费一分钱重试费用。",
                    },
                ],
                "pitfall_compare": [
                    {
                        "bad": "在 async def（异步路口）里直接写 requests.post 或老式同步 OpenAI 客户端",
                        "good": "异步路口里全程用异步客户端（如 AsyncOpenAI / httpx.AsyncClient）并复用同一套连接池",
                        "why": "async 里藏一句同步代码就会把唯一的前台调度员当场冻死，一个人慢全队陪葬。",
                    },
                    {
                        "bad": "不想学异步，干脆把所有接口全改成普通 def，或者用 gather 一次放 200 个并发出去",
                        "good": "网络等待用 async + 连接池复用，批量发送务必套一层 Semaphore(8) 叫号限流",
                        "why": "全改普通 def 会瞬间挤满默认只有 40 个座位的同步线程池，第 41 个人只能排队干等；无限制发几百并发则会立刻打爆上游接口。",
                    },
                    {
                        "bad": "只留一份不写具体小版本的 requirements.txt，靠祈祷上线",
                        "good": "用 uv.lock 锁死所有直接和间接依赖的版本指纹，部署时一条冻结安装搞定",
                        "why": "彻底杜绝“昨天我电脑明明好好的，今天传上服务器突然报错启动不了”的玄学事故。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "把个人电脑跑通的 AI 小脚本，升级成给团队或客户多人同时访问的正式后台接口",
                        "需要一边给前端流式打字吐字，一边保证几十号人互不干扰、不卡心跳",
                        "一次请求需要同时查好几个网页或批量处理几十条文档",
                    ],
                    "avoid_when": [
                        "纯粹每天半夜自己跑一次、只有一个人在用的单机定时小脚本",
                        "极其消耗本机显卡/CPU 的重型视频转码或本地模型推理，这类活应该拆到独立后台任务队列里干",
                    ],
                },
                "case_studies": [
                    {
                        "name": "full-stack-fastapi-template（官方生产模板）",
                        "repo_or_url": "https://github.com/fastapi/full-stack-fastapi-template",
                        "problem": "新手写接口喜欢把连接初始化、配置读取全糊在一个文件里，每来一个请求新建一次网络客户端，访问一多端口直接耗尽。",
                        "solution": "采用清晰的生命周期托管（`lifespan`）：服务刚开机时统一建好数据库和网络长连接池，所有接口共享这一套；关机时再干干净净关闭回收。",
                        "takeaway": "从第一天起就把长连接收进 `lifespan` 统一管家，别在每个路由里现用现建。",
                    },
                    {
                        "name": "uv（新一代超快 Python 环境与锁包工具）",
                        "repo_or_url": "https://github.com/astral-sh/uv",
                        "problem": "以前装环境慢吞吞，而且一个库暗中更新了小版本，就能让线上服务半夜莫名其妙崩溃。",
                        "solution": "用 `uv.lock` 一键生成全套依赖精准指纹，部署服务器只需一句 `uv sync --frozen`，几秒钟复刻出和本地一模一样的运行环境。",
                        "takeaway": "用 5 分钟换上 `uv`，能帮你省掉团队里 90% 的“在我电脑上明明能跑”扯皮时间。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先盘点你现有的脚本：哪几步是在等大模型/数据库回信（网络等待），哪几步是在本地硬解析大文件（CPU 苦力）。",
                        "要求 AI 在服务启动钩子（lifespan）里建一个全局共用的 httpx.AsyncClient，严禁在每个接口函数里现建客户端。",
                        "凡是一次性批量处理多条任务，要求加上 asyncio.Semaphore(8) 叫号牌限流保护。",
                        "直接把下面这段指令发给 AI，让它帮你搭出防卡死的骨架代码和健康自检测试。",
                    ],
                    "prompt_title": "一键复制：让 AI 把你的脚本改造成不卡死的高并发 FastAPI 服务",
                    "prompt_template": _block(r"""
                        请帮我把下面这个 Python AI 脚本升级成能扛住多人同时访问的 FastAPI 服务，务必遵守这 4 条防卡死规范：
                        1. 使用 pyproject.toml + uv.lock 管理依赖，给出初始化和冻结安装命令；
                        2. 在 FastAPI 的 @asynccontextmanager lifespan 里只建一个全局复用的 httpx.AsyncClient（设好超时和连接池大小），关闭时优雅 aclose()，禁止在接口里面每次新建；
                        3. 所有等待网络/大模型回信的路由都用 async def，严禁出现 requests 或 time.sleep 等阻塞代码；如果确实有绕不开的老旧重解析库，用 asyncio.to_thread 隔离出去；
                        4. 批量并行发请求时必须用 asyncio.TaskGroup + asyncio.Semaphore(8) 限流，并留好 /healthz 健康检查接口和一份并发压测验证脚本。
                    """),
                },
            },
            "content_markdown": _block(r"""
                很多人从写 Python 小脚本刚跨进做后台接口时，都会遇到同一个鬼故事：**自己电脑上测试快如闪电，一放到网上发给同事试用，只要有 1 个人提问慢了一点，其他所有人页面全卡死了。**

                别被“事件循环、线程池”这些词吓到，背后的道理你只要记住**开餐厅的两条铁律**就完全明白了。

                ### 1. 为什么全店会一起卡死？（两种最常见的踩坑写法）

                1. **第一种坑：服务员自己站前台剥蒜**
                   在标了 `async def`（异步）的路口里，写了一句老式同步代码（比如用 `requests.post` 发请求）。这等于让全店唯一的前台总管站在收银台剥 3 分钟大蒜——这 3 分钟里新客人进不来、老客人结不了账，连系统自检都超时报警。
                2. **第二种坑：全改普通 `def`，以为就能省事**
                   很多人干脆把 `async` 删掉全改成普通 `def`。可 FastAPI 给普通 `def` 默认只准备了 **40 个工作线程座位**。要是 50 个同事同时问大模型、每人等 12 秒，前 40 个座位坐满干等，第 41 个人只能直接站在门口排队雪崩。

                ### 2. 三招搭出稳如泰山的 AI 后台

                - **第一招：服务员只做“异步传话 + 复用专车”**
                  服务开机时（`lifespan`）建好一批可重复使用的异步连接通道（`httpx.AsyncClient`），所有请求借着通道发出去等回信，中间绝不死卡前台。
                - **第二招：批量派单必须挂“限流叫号牌”**
                  如果要一口气帮用户总结 50 页资料，千万别一瞬间同时发 50 个请求把大模型平台打封号。用 `asyncio.Semaphore(8)` 就像门口发 8 个叫号牌，永远最多只有 8 路同时在跑，稳得像高铁一样。
                - **第三招：实在遇到老式笨重代码，请进专用打杂间**
                  万一某个 PDF 解析库天生只有同步版本，把它放进 `asyncio.to_thread(...)` 里单独跑，绝不拖累主通道。
            """),
            "code_examples": [
                {
                    "title": "对照看看：带“全局连接池 + 限流叫号牌”的防卡死标准骨架",
                    "language": "python",
                    "code": _block(r"""
                        import asyncio
                        from contextlib import asynccontextmanager
                        from typing import AsyncIterator
                        from fastapi import FastAPI, Request
                        import httpx


                        @asynccontextmanager
                        async def lifespan(app: FastAPI) -> AsyncIterator[None]:
                            # 服务开机时建好复用的长连接传菜通道，不用每次请求重连
                            limits = httpx.Limits(max_connections=120, max_keepalive_connections=40)
                            app.state.http = httpx.AsyncClient(timeout=30.0, limits=limits)
                            try:
                                yield
                            finally:
                                await app.state.http.aclose()


                        app = FastAPI(lifespan=lifespan)


                        @app.get("/healthz")
                        async def healthz() -> dict[str, bool]:
                            return {"ok": True}


                        @app.post("/v1/batch-score")
                        async def batch_score(request: Request, prompts: list[str]) -> dict[str, int]:
                            sem = asyncio.Semaphore(8)  # 限流叫号牌：同一瞬间最多 8 路并发，保护上游不报 429
                            scores = [0] * len(prompts)

                            async def _run(idx: int, text: str) -> None:
                                async with sem:
                                    _ = request.app.state.http
                                    await asyncio.sleep(0.05)  # 异步等待网络回包，前台调度员不卡死
                                    scores[idx] = len(text)

                            async with asyncio.TaskGroup() as tg:
                                for i, item in enumerate(prompts):
                                    tg.create_task(_run(i, item))
                            return {"processed": len(scores)}
                    """),
                    "explanation": "整段代码核心就两件事：1）lifespan 管好一套共用的异步客户端；2）Semaphore(8) 让批量任务有序拿号跑，既快又不会把上游服务和自己一起打垮。",
                }
            ],
            "hands_on_task": {
                "title": "把单机小脚本改造成多人同时问也不卡的 FastAPI 接口",
                "goal": "亲手验证：就算 50 个慢请求一起涌进来，`/healthz` 体检接口依然能在 20 毫秒内秒回。",
                "deliverable": "一份带 `uv.lock`、全局 `lifespan` 连接池和 `Semaphore` 限流保护的服务代码。",
                "checklist": [
                    "检查代码确认全服务只建了一个共用 httpx.AsyncClient，没有在接口里每次现建",
                    "没有在 async def 路由里调用 requests.post 或 time.sleep 这类卡死前台的同步写法",
                    "同时发起 50 个并发请求时，/healthz 心跳检查依然秒级通过，且依赖已用 uv.lock 锁好",
                ],
            },
            "resources": [
                {
                    "title": "full-stack-fastapi-template 官方仓库",
                    "url": "https://github.com/fastapi/full-stack-fastapi-template",
                    "type": "repo",
                    "note": "FastAPI + uv + Docker 生产级目录分层与依赖管理官方参考骨架。",
                },
                {
                    "title": "uv 官方文档（锁文件与项目工作流）",
                    "url": "https://docs.astral.sh/uv/",
                    "type": "docs",
                    "note": "掌握 uv.lock 锁依赖与 uv sync --frozen 秒级确定性安装。",
                },
                {
                    "title": "FastAPI 异步并发机制官方文档",
                    "url": "https://fastapi.tiangolo.com/async/",
                    "type": "guide",
                    "note": "彻底理清 async def 事件循环与普通 def 40 线程池的调度边界。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "同事在 FastAPI 的异步接口（`async def /chat`）里写了一句老式同步请求代码（`requests.post(...)`）去等大模型回信，上线后会出现什么情况？",
                    "options": [
                        "只有发请求的那名同事要多等几秒，其他同事完全不受影响",
                        "等于唯一的前台服务员站着剥蒜干等，同进程所有同事的对话和 `/healthz` 体检接口全部跟着卡死",
                        "FastAPI 会自动把这段代码变成多线程并发运行",
                        "大模型会自动切换为流式吐字模式",
                    ],
                    "correct_index": 1,
                    "explanation": "同步请求不会让出调度权，会把唯一的前台总管（事件循环）当场冻住，一个人慢全店一起停摆。",
                },
                {
                    "question": "为了图省事避开 async，团队把所有要等大模型 12 秒回信的接口全改成普通 `def` 函数。当 60 个同事同时提问时，第 41~60 位同事发生了什么？",
                    "options": [
                        "自动升级为超快异步协程同时处理",
                        "直接瞬间返回成功",
                        "因为默认同步工作座位只有 40 个，前 40 位占满干等，第 41~60 位全被堵在门外排队超时",
                        "浏览器会自动直接连接大模型",
                    ],
                    "correct_index": 2,
                    "explanation": "FastAPI 对普通 def 路由默认只有 40 个同步工作线程座位，长耗时请求会瞬间把座位占光引发排队雪崩。",
                },
                {
                    "question": "准备把服务正式交给团队使用时，配套使用的 `uv.lock` 和 `asyncio.Semaphore(8)` 分别保护了什么？",
                    "options": [
                        "一个锁死全套依赖版本号防止线上“昨晚还好好的今天突然报错”，一个像限流叫号牌防止一次并发打爆上游",
                        "一个用来自动提高大模型智商，一个用来免除 API 账单",
                        "一个用来绕过公司防火墙，一个用来替代数据库",
                        "用来替代所有代码检查和测试用例",
                    ],
                    "correct_index": 0,
                    "explanation": "`uv.lock` 保障部署环境零玄学一致，`Semaphore` 则稳稳控制并发流防止触发限流封禁。",
                },
            ],
        },
        {
            "id": "be-02-model-routing",
            "title": "多模型路由与省钱缓存",
            "subtitle": "日常小活骑电驴、硬骨头叫货车，熟客问题贴公告栏秒回——轻松砍掉一半 AI 账单",
            "stage": "L1 · 并发底座与省钱网关",
            "stage_order": 1,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["LiteLLM", "GPTCache", "Prompt Caching", "模型路由", "Fallback"],
            "prerequisites": ["be-01-fastapi-service"],
            "summary": (
                "不管简单打标还是复杂写合同，全塞给最贵旗舰模型，不仅跑得慢还让月底账单吓一跳。"
                "这节课用“骑电驴 vs 叫货车 + 门口公告栏抄标准答案”的比喻，带你搭出又快又省钱、还永不断线的网关。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "取快递骑单车、搬家再叫货车，熟客常问的直接背门口公告栏答案",
                    "metaphor": (
                        "多模型网关就像公司的总调度台：分个工单正负面情绪这种小活，派手脚麻利的“快手实习生”（轻量快模型）几毛钱搞定；"
                        "遇到啃不动的大合同审查，才请昂贵的“资深专家”（旗舰模型）；主力专家请假限流时自动顶上替补（Fallback）。"
                        "同时，把大段固定背景资料放最前背出半价折扣（Prefix 缓存），高频常见只读问答直接贴上门口公告栏零元秒回（语义缓存）。"
                    ),
                    "pain_point": (
                        "不管大事小事全走最贵接口导致月账单爆表；或者在提示词第一行顺手拼了个精确到秒的时间戳，"
                        "白白毁掉一半前缀缓存折扣，甚至因为缓存门槛设太低把两位客户的订单答串！"
                    ),
                },
                "glossary": [
                    {
                        "term": "分级路由（Router）",
                        "plain": "按任务难易自动分流：简单分类、摘要走便宜快模型，复杂推理才走贵的高级模型。",
                        "analogy": "就像寄件选快递：楼下买瓶水骑共享单车就行，跨省搬钢琴才叫大货车。",
                    },
                    {
                        "term": "自动兜底（Fallback）",
                        "plain": "主用模型一旦报 429 限流或 5xx 抽风，网关 0.1 秒内无缝切给备用厂家继续吐字。",
                        "analogy": "主干道突然修路堵死，导航立刻帮你拐上备用高架，绝不原地抛锚。",
                    },
                    {
                        "term": "前缀缓存（Prefix Caching）",
                        "plain": "只要开场几千字背景规则一字不变，平台就把算过的内容存着打半价，只收末尾新提问的钱。",
                        "analogy": "就像去老字号念三页长配方，厨师背熟了第一部分，后面你只用说“老规矩加份葱”。",
                    },
                    {
                        "term": "语义缓存（Semantic Cache）",
                        "plain": "发现新问题和历史某条常见问答意思几乎一样（相似度 ≥ 0.88），直接拿旧答案秒回不烧算力。",
                        "analogy": "把“今天几点关门”“周末营业吗”贴在大门公告栏上，客人进门自己一看就走不用问店员。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：网关到底是怎么把钱省下来、又是怎么串单翻车的？",
                    "subtitle": "切换两种做法，看后台是如何一步步踩坑或稳妥通关的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "长手册开头拼了当前时间",
                            "input_prompt": "客服提问：七天无理由退货邮费谁出？（附 4000 字固定售后手册）",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "账单爆炸",
                                "steps": [
                                    {"label": "第1步拼词", "detail": "System Prompt 开头硬塞当前精确到秒的时间", "state": "warn"},
                                    {"label": "第2步调模型", "detail": "简单分类也无脑打给最贵旗舰模型", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "每秒前缀全变缓存 0% 命中，遇限流直接报 500", "state": "fail"},
                                ],
                                "outcome": "本来能打 5 折的前缀缓存全部作废，月底账单白白翻倍，主模型一限流全员报错。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "省钱不断流",
                                "steps": [
                                    {"label": "第1步保前缀", "detail": "4000 字不变手册置顶，时间放末尾 user 消息", "state": "ok"},
                                    {"label": "第2步分级走", "detail": "网关识别为日常问答，路由至 tier-fast 快模型", "state": "ok"},
                                    {"label": "第3步兜底稳", "detail": "前缀连续半价命中，遇 429 秒切备用模型返回", "state": "ok"},
                                ],
                                "outcome": "直接砍掉 45% 推理费用，响应从 4 秒缩到 0.8 秒，单家故障用户零感知。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "语义缓存把两张订单搞串",
                            "input_prompt": "帮我取消订单 B202 并发起原路退款",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "串单事故",
                                "steps": [
                                    {"label": "第1步进缓存", "detail": "把带单号的操作请求也送去语义缓存匹配", "state": "warn"},
                                    {"label": "第2步低阈值", "detail": "阈值设太低（0.80），把 B202 误当成上一条 A101", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "直接返回“订单 A101 已取消退款”糊弄用户", "state": "fail"},
                                ],
                                "outcome": "用户收到别人的订单回执引发严重客诉，实际 B202 根本没被取消！",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "稳如泰山",
                                "steps": [
                                    {"label": "第1步识别旁路", "detail": "检测到含订单号/写操作意图，直接绕过语义缓存", "state": "ok"},
                                    {"label": "第2步严控阈值", "detail": "仅对纯只读常见问答开启 0.89 高阈值语义缓存", "state": "ok"},
                                    {"label": "第3步精准出单", "detail": "常见 FAQ 零元秒回，带单号指令 100% 实时执行", "state": "ok"},
                                ],
                                "outcome": "既享受了常规问答零成本秒回，又 100% 守住交易单号绝不串单的底线。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：先把能省的省下来，再分级派单不断流",
                    "caption": "带单号或修改类指令绕过公告栏；纯只读熟客问题高阈值秒回；其余按固定前缀置顶并按难易派给快慢模型。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 收到同事或客户请求"] --> B{"② 含单号或删改动作吗？"}
                          B -->|"是：绝不能抄旧答案"| D["③ 跳过公告栏，固定手册置顶保半价前缀"]
                          B -->|"否：纯只读常见问题"| C["④ 查公告栏（阈值 0.88~0.91）"]
                          C -->|"刚好有现成答案"| E["⑤ 零花费直接秒回"]
                          C -->|"没命中"| D
                          D -->|"简单打标摘要"| F["⑥ 派给快手小模型（带备用兜底）"]
                          D -->|"复杂推理合同"| G["⑦ 派给资深旗舰模型（带备用兜底）"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "工单自动贴标签系统每月烧掉两万块，改完路由直接省下 62%",
                        "scene": "客服组每天有 3 万条工单需要总结摘要和打情感标签，研发一开始全部直连最贵的旗舰推理模型。",
                        "before": "90% 都是“物流怎么还没到”这种简单短句，用顶级模型不仅每条等 3 秒多，账单每月飙到 2 万元，还因为前缀开头加了个秒级时间戳，白白错过了官方的前缀半价优惠。",
                        "after": "上 LiteLLM 网关拆出“快模型干打标 + 旗舰只审疑难投诉”，同时把 3000 字固定分类手册挪到最前面，时间戳放到末尾。",
                        "result": "打标耗时降到 0.5 秒以内，前缀缓存命中率冲上 82%，每月总费用降到七千多块。",
                    },
                    {
                        "title": "为了省钱把语义缓存调低到 0.80，结果把张先生的订单回给了李先生",
                        "scene": "电商售后机器人接入了语义缓存，小王嫌命中率不够高，手动把相似度阈值从 0.90 下调到了 0.80。",
                        "before": "一位顾客问“我的订单 8819 发货没”，下一分钟另一位顾客问“我的订单 9920 发货没”，两句话长得几乎一模一样，缓存直接糊了一个假单号给第二个人。",
                        "after": "把规则改成“带数字编号/写操作一律绕过缓存”，只针对纯科普问答（如“怎么开发票”）开 0.89 阈值。",
                        "result": "常见问题照样秒回省钱，串单客诉彻底归零。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "LiteLLM",
                        "repo_or_url": "https://github.com/BerriAI/litellm",
                        "problem": "代码里写死某家唯一模型，简单活花冤枉钱，对方平台一抽风或限流整个功能直接挂掉。",
                        "solution": "加一层 LiteLLM Router 统一做别名调度（fast/smart），简单任务走快模型，主模型报 429/5xx 立刻秒切备用厂商。",
                        "takeaway": "业务代码里别直接点名具体型号，只写“我要快模型 / 我要聪明模型”，把省钱和换备用全交由网关管家。",
                    },
                    {
                        "name": "GPTCache",
                        "repo_or_url": "https://github.com/zilliztech/GPTCache",
                        "problem": "每天几千个用户换着花样问同一句“怎么重置密码”，每次都重新算一遍大模型白花钱。",
                        "solution": "把通用只读问句转成向量存公告栏，把相似度底线卡死在 0.88~0.91 之间，查到就直接返回。",
                        "takeaway": "抄公告栏只准用于“谁问都一个答案”的纯只读问题，而且底线必须够高防止张冠李戴。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "项目里既有简单的打标分类，又有复杂逻辑分析，想把预算花在刀刃上",
                        "每次提问都要附带一大段固定规则手册或示例（最适合吃 Prefix 前缀半价）",
                        "经常遇到大家反复问同一类常见问题，且担心单个模型厂突然限流断服务",
                    ],
                    "avoid_when": [
                        "包含删除、退款、修改密码等动真格的写操作（绝不能走语义缓存抄答案）",
                        "每次提问的上下文和实时数据完全不同、绝不能复用旧回复的场景",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "在 System Prompt 第一行顺手拼上一句“现在时间是 14:25:31”",
                        "good": "固定不变的手册规则放最前面，当前时间挪到最后一条用户消息里",
                        "why": "前缀缓存认死理，只要开头多了一个变动的秒数，整篇几千字的半价优惠瞬间作废。",
                    },
                    {
                        "bad": "为了追求缓存命中率把阈值调到 0.80，所有请求全往里塞",
                        "good": "纯只读科普问答把阈值卡在 0.88~0.91，带订单号或改写动作直接跳过",
                        "why": "低于 0.85 极易把两句只差一个数字单号的话看成同一句，直接回错客户数据。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先盘点你项目里的 AI 调用：把简单的打标抽取分到 `tier-fast`，把硬骨头分到 `tier-smart`。",
                        "检查所有组装提示词的代码，把动态的时间、用户名全部挪到 messages 列表最后。",
                        "让 AI 用 LiteLLM Router 搭好主备切换池，确保一家挂了自动切另一家。",
                        "给语义缓存写死旁路守门规则：见到编号 ID 或修改操作绝不走缓存。",
                    ],
                    "prompt_title": "一键复制：让 AI 给你搭好省钱路由和不断流缓存网关",
                    "prompt_template": _block(r"""
                        请帮我写一个基于 LiteLLM 的多模型省钱路由器与安全缓存层，务必满足这 3 条：
                        1. 配好 `tier-fast`（轻量快模型）和 `tier-smart`（旗舰推理模型）两组别名，并为每组加上至少一个跨厂商备用模型做 `fallbacks`（遇 429/5xx/超时自动切流）。
                        2. 写一个 Prompt 组装函数，强制把固定不变的系统规则、手册和格式模板放在最前面，把实时时间戳和用户信息放在最后一条 user 消息里，保证 100% 吃到 Prefix 前缀缓存折扣。
                        3. 加上语义缓存守门规则：仅对纯只读通用问答开放，相似度阈值设为 0.89（绝不低于 0.85）；凡是消息里含订单号/用户 ID 或带有修改删除意图的请求必须绕过缓存直接实时调用。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 别杀鸡用牛刀：小电驴与大货车分开派单

                不管简单分类还是复杂写合同，统统扔给最贵的旗舰模型，就像**拿大货车去小区门口取一瓶矿泉水**。用 **LiteLLM** 网关把请求分好档位：简单打标走 **tier-fast 快模型**，烧脑推理再派 **tier-smart 旗舰**，主路遇 429 限流就**自动拐进备用模型**不断流。

                ### 2. 前缀缓存白给的半价：最怕开头放块跳动的表

                模型平台对重复开场白常给半价折扣，但前提是**开头提示词的每一个字都完全固定**。很多同学喜欢在第一行顺手拼上**精确到秒的当前时间**，这等于每过一秒开场白就变一次样，**Prefix 前缀缓存命中率瞬间归零**。动态时间必须乖乖挪到最后一条用户消息里！

                ### 3. 公告栏抄作业有底线：只抄纯只读，严防串单事故

                像 **GPTCache** 这样靠语义相似度直接返回旧答案，虽然能零成本秒回“怎么开发票”这类常见问答，但底线绝不能松。阈值一旦设到 0.85 以下，**“取消订单 B202”极可能错抄成“取消订单 A101”**。务必把**阈值卡在 0.88–0.91**，凡是**带订单号或改写操作全绕开缓存**！
            """),
            "code_examples": [
                {
                    "title": "对照看看：分快慢挡 + 备用兜底 + 固定前缀置顶的标准写法",
                    "language": "python",
                    "code": _block(r"""
                        from datetime import datetime, timezone
                        from litellm import Router

                        router = Router(
                            model_list=[
                                {
                                    "model_name": "tier-fast",
                                    "litellm_params": {"model": "openai/gpt-4o-mini", "timeout": 15},
                                },
                                {
                                    "model_name": "tier-smart",
                                    "litellm_params": {"model": "anthropic/claude-sonnet-4-20250514", "timeout": 45},
                                },
                                {
                                    "model_name": "tier-backup",
                                    "litellm_params": {"model": "openai/gpt-4o", "timeout": 45},
                                },
                            ],
                            fallbacks=[{"tier-smart": ["tier-backup"]}, {"tier-fast": ["tier-smart"]}],
                            num_retries=2,
                        )

                        # 固定几千字手册放最前，让模型平台稳稳吃满 Prefix 半价缓存
                        STATIC_POLICY_PREFIX = "你是企业工单分诊助手。请严格按内部 SLA 手册分级……"


                        def build_cache_friendly_messages(user_query: str) -> list[dict[str, str]]:
                            # 变化的时间戳必须塞在最后一条用户消息里，绝不能放 System Prompt 开头
                            now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")
                            return [
                                {"role": "system", "content": STATIC_POLICY_PREFIX},
                                {"role": "user", "content": f"[请求时间: {now_iso}]\n{user_query}"},
                            ]
                    """),
                    "explanation": "核心就两招：1）业务代码只叫快/慢模型别名，限流报错由 Router 自动切备用；2）几千字不变规则放开头吃缓存半价，每秒会变的日期时间塞到末尾。",
                }
            ],
            "hands_on_task": {
                "title": "给现有 AI 接口装上“快慢分流 + 双缓存”省钱网关",
                "goal": "亲手测出 Prefix 缓存没被时间戳破坏，主模型报错能秒切备用，且两条相似订单绝不串单。",
                "deliverable": "一套带前缀构造检查、429 切流测试和缓存安全旁路规则的路由代码。",
                "checklist": [
                    "检查所有 System Prompt 开头没有放时间、随机数或用户名等动态变量",
                    "模拟主模型返回 429 限流时，请求自动切到备用模型顺利拿回结果",
                    "验证“取消订单 A101”和“取消订单 B202”绝对不会互相命中语义缓存",
                ],
            },
            "resources": [
                {
                    "title": "LiteLLM 官方文档（Router 与 Fallback）",
                    "url": "https://docs.litellm.ai/",
                    "type": "docs",
                    "note": "多模型统一调度、主备自动切换与冷却限流的官方手册。",
                },
                {
                    "title": "LiteLLM GitHub 仓库",
                    "url": "https://github.com/BerriAI/litellm",
                    "type": "repo",
                    "note": "目前 Python 里最常用的开源多模型网关代理与 SDK。",
                },
                {
                    "title": "GPTCache GitHub 仓库",
                    "url": "https://github.com/zilliztech/GPTCache",
                    "type": "repo",
                    "note": "开源大模型语义缓存框架，用来参考相似度阈值设置与过滤策略。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "团队把 4000 字的公司售后手册放进 System Prompt 想吃 Prefix 缓存半价折扣，结果跑了一周账单一点没降，缓存命中率竟是 0%！最可能是犯了什么低级错误？",
                    "options": [
                        "用了异步 httpx 客户端去发请求",
                        "在 Router 里配了备用模型兜底",
                        "在 System Prompt 第一行顺手拼了一句 `当前时间: 2026-12-07 10:25:31`，导致每秒前缀都不一样",
                        "请求时打开了流式打字模式",
                    ],
                    "correct_index": 2,
                    "explanation": "前缀缓存要求开头的字必须完全一致才能命中折扣，把每秒都在变的时间放开头等于每次都破功重算。",
                },
                {
                    "question": "小王嫌语义缓存命中率低，把相似度阈值调成了 `0.80`。结果刚上线就翻了大车：客户说“帮我查订单 B202”，机器人直接把“订单 A101 已发货”的缓存糊了过去。怎么改才对？",
                    "options": [
                        "把阈值提高到 `0.88~0.91`，并且只要带订单号/用户 ID 或写操作就彻底绕开语义缓存",
                        "把阈值再降到 `0.65` 扩大覆盖面",
                        "把所有回复都调高随机性 temperature",
                        "把缓存改成每天手动人工审核一遍",
                    ],
                    "correct_index": 0,
                    "explanation": "低于 0.85 的语义阈值极易把“句式一样但单号不同”的请求混为一谈，必须提高底线并对特定单号与写操作彻底旁路。",
                },
                {
                    "question": "业务里既有“给评论打好坏标签”这种简单小活，又有“逐条审查 50 页采购合同”的重活，下面哪种做法既省钱又不断流？",
                    "options": [
                        "图省事全部请求一律调用最贵的顶级旗舰模型",
                        "为了省钱全部请求都强行塞给最小的极速模型",
                        "每次请求随机抽签选一家模型厂商",
                        "用 LiteLLM 网关分级：打标走轻快模型，审合同走旗舰模型，并各自配好 429/5xx 备用兜底模型",
                    ],
                    "correct_index": 3,
                    "explanation": "按难度分级派单配合主备自动切换，既能稳稳省掉 30%~50% 的账单，又能抗住单厂商抽风限流。",
                },
            ],
        },
        {
            "id": "be-03-structured-output",
            "title": "稳定输出结构化数据",
            "subtitle": "告别“求求你只吐纯 JSON”的玄学祈祷：用机读小票模板 + 报错自动打回重填稳住接口",
            "stage": "L2 · 可靠抽取与企业知识库",
            "stage_order": 2,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["Instructor", "PydanticAI", "Structured Outputs", "Pydantic", "自纠重试"],
            "prerequisites": ["be-02-model-routing"],
            "summary": (
                "在提示词里苦苦哀求大模型“千万只输出 JSON 别加废话”，总会在半夜突然抽风多回一句“好的老板”把接口炸崩。"
                "这节课用“手写白纸 vs 机打带红字批注小票”的比喻，教你做出 100% 类型安全、填错能自己改对的稳定抽取器。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "别发张白纸口头求对方“写整齐点”，直接上带红字打回重写功能的机读表格",
                    "metaphor": (
                        "靠提示词求模型“只返回 JSON”就像发一张白纸让人自己排版，写到深夜总有人顺嘴加句“您好，整理好啦”；"
                        "用上 Instructor 和 Pydantic，就像把空白纸换成固定格子的机读表单：哪个字段漏填、哪两项日期填倒了，"
                        "机器当场红笔圈出错误原因退回去让他改对重交，彻底告别手动写正则去抠大括号的噩梦。"
                    ),
                    "pain_point": (
                        "手写正则剥 Markdown 反引号再加上 `json.loads()` 碰运气，"
                        "模型只要偶发多吐一个字或把数字写成了中文，下游入库服务当场 500 报错翻车。"
                    ),
                },
                "glossary": [
                    {
                        "term": "结构化输出（Structured Outputs）",
                        "plain": "强迫大模型按事先约定好的字段名、类型和选项填表交卷，不准自由发挥加旁白。",
                        "analogy": "就像去银行办业务填固定格式的机读回执单，每个格子里只能填规定好的数字或选项。",
                    },
                    {
                        "term": "校验失败回灌（Validation Retry）",
                        "plain": "一旦填出来的表不合规（比如缺项或逻辑矛盾），系统把具体报错原因喂回给模型让它对着改对。",
                        "analogy": "老师拿红笔在卷子第 3 题旁边批注“结束日期不能早于开始日期”，学生看完一秒改好重交。",
                    },
                    {
                        "term": "strict=True 禁用默认值坑",
                        "plain": "OpenAI 严格模式禁止 Schema 里带 `default` 默认值，写顺手加了个 `= None` 线上直接 400 拒收。",
                        "analogy": "机读答题卡规定所有空必须由考生涂写或明确涂“无”，绝不允许印着“没写就默认算 A”。",
                    },
                    {
                        "term": "树结构拍平（parent_id）",
                        "plain": "不让字段里自己套自己无限嵌套（A 里套 A），而是拆成平铺清单，靠 `parent_id` 记下谁归谁管。",
                        "analogy": "就像公司花名册不用一层套一层折纸，而是每人一行表格，多写一列“直属上司工号”就能还原组织架构。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：为什么提示词求 JSON 总在半夜翻车，strict 又是怎么报错 400 的？",
                    "subtitle": "切换两种做法，看后台是如何一步步踩坑或稳妥通关的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "模型深夜加戏多吐了废话",
                            "input_prompt": "从这段报销聊天记录里提取出金额、日期和报销类型",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "解析崩溃",
                                "steps": [
                                    {"label": "第1步发请求", "detail": "提示词苦苦恳求“千万只输出纯 JSON，别加代码块”", "state": "warn"},
                                    {"label": "第2步吐结果", "detail": "模型顺嘴在开头加了“好的！为您提取如下：”", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "下游 json.loads() 当场崩溃，用户界面弹 500 报错", "state": "fail"},
                                ],
                                "outcome": "哪怕 99 次正常，半夜突然多回一句废话或漏个引号，整批报销自动入库直接挂掉。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "稳如泰山",
                                "steps": [
                                    {"label": "第1步定格子", "detail": "注入 Pydantic 模型模板并开启 Schema 强约束", "state": "ok"},
                                    {"label": "第2步错则退回", "detail": "日期填反触发校验，框架将精确红字错误喂回重填", "state": "ok"},
                                    {"label": "第3步稳交卷", "detail": "第 2 次自纠通过，输出零废话的强类型 Python 对象", "state": "ok"},
                                ],
                                "outcome": "告别脆弱的字符串正则清理，所有业务规则在返回给调用方前就 100% 校对合格。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "开 strict=True 却被平台 400 拒收",
                            "input_prompt": "抽取一份含多级子章节的合同条款目录结构",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "全线 400",
                                "steps": [
                                    {"label": "第1步写模型", "detail": "可选字段顺手写了 = None，子节点无限嵌套自己", "state": "warn"},
                                    {"label": "第2步导模板", "detail": "生成带 default 和无限递归 $ref 的 JSON Schema", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "OpenAI strict=True 拒收直接抛 400 Bad Request", "state": "fail"},
                                ],
                                "outcome": "本地写完没测试，一上线开启严格模式后 100% 的请求连模型面都没见到就被打回。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "一次通过",
                                "steps": [
                                    {"label": "第1步去默认值", "detail": "可空字段写 str | None 不写 = None，消除 default", "state": "ok"},
                                    {"label": "第2步拍平树", "detail": "目录树拆成扁平列表，用 parent_id 记录上下级", "state": "ok"},
                                    {"label": "第3步顺畅建树", "detail": "strict=True 爽快放行，Python 5 行代码无损拼回目录树", "state": "ok"},
                                ],
                                "outcome": "既吃到了严格模式 100% 不走样的语法保障，又完美支持任意深度的层级目录抽取。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：带红字打回重填机制的结构化抽取闭环",
                    "caption": "先发合规的表格模板（无 default、无递归）给模型；填好后由 Pydantic 逐条核对格式与业务逻辑，错了把报错退回给它改对。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 准备好合规模板（去掉默认值、拍平嵌套树）"] --> B["② 让大模型按模板填表"]
                          B --> C["③ Pydantic 检查格式与业务逻辑"]
                          C -->|"全部核对通过"| D["④ 安心拿到强类型 Python 对象入库"]
                          C -->|"发现错误（最多重填 3 次）"| E["⑤ 把具体哪一格错了喂回给模型自纠"]
                          E --> B
                    """),
                },
                "real_cases": [
                    {
                        "title": "“求求你只吐 JSON”上线三天半夜炸 500，只因模型多回了句“好的”",
                        "scene": "客服团队上线了“自动从聊天记录抽取用户姓名与投诉原因”的脚本，全靠一句“只返回合法 JSON”。",
                        "before": "白天测试好好的，半夜遇到一条语气比较客气的长对话，模型顺口开头回了一句“好的老板，以下是整理结果：”并用三个反引号包住，后台 `json.loads()` 瞬间炸裂引发报警。",
                        "after": "换上 Instructor 绑定 Pydantic 模型，加上 `max_retries=3` 自动报错重试。",
                        "result": "连续运行半年抽取了几十万条工单，格式解析崩溃降为 0 次。",
                    },
                    {
                        "title": "开启 OpenAI strict=True 后全线报 400，元凶竟是一个随手写的 = None",
                        "scene": "老张把模型升级成官方严格结构化输出模式，觉得这下总算稳了，没跑测试直接发版。",
                        "before": "他在 Pydantic 里习惯性写了 `remark: str | None = None`，结果线上全部请求一发出去就报 `400: 'default' is not permitted` 当场瘫痪。",
                        "after": "删掉所有字段的 `= None` 默认值，只留 `remark: str | None`，顺便把递归嵌套的目录树改成了带 `parent_id` 的平铺列表。",
                        "result": "上线后既没报过一次 400 拒收，还彻底根治了以前偶尔漏填可选字段的毛病。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Instructor",
                        "repo_or_url": "https://github.com/567-labs/instructor",
                        "problem": "自己用 `json.loads` 提取数据，经常遇到字段类型写错、编造不存在的选项或者干脆少填必填项。",
                        "solution": "用 Instructor 把 Pydantic 类直接交给模型并设 `max_retries=3`，格式或业务规则没过就自动把精确报错丢回模型重写。",
                        "takeaway": "把程序校验报错变成对模型的下一轮提示，比写两千字提示词求它别犯错管用十倍。",
                    },
                    {
                        "name": "PydanticAI",
                        "repo_or_url": "https://github.com/pydantic/pydantic-ai",
                        "problem": "就算 JSON 语法完全合法，业务上依然可能填错——比如编出一个库里根本没有的工号，或结束日期比开始日期还早。",
                        "solution": "借助 PydanticAI 的 `@agent.output_validator` 去查真实业务规则，发现矛盾就抛 `ModelRetry` 打回让它自己修改。",
                        "takeaway": "把格式对不对和业务逻辑合不合理，统一收口在同一个自动打回重改闭环里。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要把非结构化的合同、简历、群聊天记录稳定变成能直接写进数据库的字段",
                        "大模型输出的结果马上要驱动后面的开单、发邮件或状态机流转",
                        "要卡死枚举选项（例如只能选高/中/低），并校验日期先后等跨字段逻辑",
                    ],
                    "avoid_when": [
                        "给前台聊天界面流式一字一字打出来的自然语言对话正文",
                        "纯头脑风暴、写故事文案，根本不需要程序去读取字段",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "提示词末端写满感叹号恳求“千万只吐纯 JSON，不要加代码块！！！”",
                        "good": "用 Instructor / PydanticAI 绑定数据类并开启 `max_retries=3` 错则回灌",
                        "why": "靠自然语言恳求永远治不好偶发加戏，只有程序化校验出错打回才能稳住生产接口。",
                    },
                    {
                        "bad": "开了 `strict=True` 还给字段写 `= None` 默认值，或者让模型类无限嵌套自己",
                        "good": "可空字段写 `str | None`（绝不写等号默认值），树结构拍平用 `parent_id` 关联",
                        "why": "OpenAI 严格模式会当场拒收含 `default` 或深层自我引用的 Schema，直接抛 400 报错。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先写清楚你想从文本里抠出来的 Pydantic v2 数据结构，顺手加上 `@model_validator` 业务校验。",
                        "检查一遍每个字段：千万别留 `= None` 或 `= []` 这种默认值，也别写自己嵌套自己的树。",
                        "让 AI 用 Instructor `max_retries=3` 或 PydanticAI `ModelRetry` 接上自动报错重试。",
                        "补一条单测：故意构造一次错填，看框架是不是真能打回让模型第二次改对。",
                    ],
                    "prompt_title": "一键复制：让 AI 写出不报 400 且能错题自纠的数据抽取器",
                    "prompt_template": _block(r"""
                        请用 Instructor（或 PydanticAI）帮我写一个稳妥的结构化信息抽取函数，务必遵守这 3 条规则：
                        1. 定义 Pydantic v2 BaseModel，并用 `@model_validator` 加上跨字段业务校验（例如结束时间不能早于开始时间、高危级别必须标记需升级）。
                        2. 必须完全兼容 OpenAI `strict=True` 严格模式：严禁给任何字段写 `default` 默认值（如 `= None` 或 `= []`，可空字段请写为 `str | None` 且保持必填），严禁无限递归自引用（层级树请改造成扁平对象列表 + `parent_id`）。
                        3. 开启 `max_retries=3`，校验出错时自动把报错上下文回灌模型自纠；3 次都失败时抛出清晰的业务异常，严禁用正则手动截取反引号。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 为什么口头求模型“只写 JSON”早晚会翻车

                在提示词里苦苦哀求“请务必只返回纯 JSON，千万别多说话”，就像**发一张白纸让人凭自觉对齐格式**。模型总会在半夜突然热心地回一句“好的，为您提取如下：”，还顺手包上 Markdown 代码块，让下游 **`json.loads()` 当场解析崩溃，接口直接报 500 瘫痪**。

                ### 2. 红笔打回重填：让报错信息自己教会模型改对

                真正稳妥的做法是换上 **Instructor** 或 **PydanticAI** 这种“机读小票模板”。代码把字段类型和业务校验（例如**结束日期不能早于开始日期**）写死，一旦模型填歪或漏格，框架会把**精确报错原因直接回灌给模型自纠**，通常重填一轮就能**稳稳拿下合法对象**。

                ### 3. 避开 strict=True 两大天坑：删默认值、拍平树

                开 `strict=True` 严格模式最常报 400。第一坑是**可空字段千万别写 `= None` 默认值**，生成 `"default"` 会直接被拒，须写成无默认值的 `str | None`。第二坑是**严禁无限套娃递归**，层级树得**拍平成带 `parent_id` 的平铺清单**再拼回！
            """),
            "code_examples": [
                {
                    "title": "对照看看：避开 strict 拒收坑 + 业务矛盾自动回灌自纠的模板",
                    "language": "python",
                    "code": _block(r"""
                        from typing import Literal
                        import instructor
                        from openai import AsyncOpenAI
                        from pydantic import BaseModel, Field, model_validator


                        class TicketItem(BaseModel):
                            id: str = Field(description="节点唯一标识")
                            # 兼容 strict=True 铁律：可空类型不写 = None，避免生成 "default": null 被 400 拒收
                            parent_id: str | None
                            severity: Literal["low", "high", "critical"]
                            summary: str


                        class ExtractionResult(BaseModel):
                            # 层级结构拍平成平铺清单 + parent_id，彻底躲开无限递归限制
                            items: list[TicketItem]
                            requires_escalation: bool

                            @model_validator(mode="after")
                            def check_escalation(self) -> "ExtractionResult":
                                has_critical = any(x.severity == "critical" for x in self.items)
                                if has_critical and not self.requires_escalation:
                                    raise ValueError("存在 critical 严重工单时 requires_escalation 必须为 true")
                                return self


                        client = instructor.from_openai(AsyncOpenAI(), mode=instructor.Mode.RESPONSES_TOOLS_STRICT)


                        async def extract_tickets(raw_text: str) -> ExtractionResult:
                            return await client.chat.completions.create(
                                model="gpt-4o-mini",
                                response_model=ExtractionResult,
                                max_retries=3,  # 一旦格式或业务规则没过，自动把报错喂回模型重写
                                messages=[{"role": "user", "content": raw_text}],
                            )
                    """),
                    "explanation": "这段代码避开了 strict=True 的两大天坑（零默认值、扁平树），同时靠 @model_validator 充当红笔老师，模型一旦填矛盾了就自己对着报错改好。",
                }
            ],
            "hands_on_task": {
                "title": "把脆弱的正则抠 JSON 改造成 strict 兼容的自动自纠抽取器",
                "goal": "确认生成的 JSON Schema 完全合法不报 400，且模拟模型第 1 次填错后第 2 次自动改对。",
                "deliverable": "一套无默认值的 Pydantic v2 契约类、Schema 静态检查断言以及 Mock 自动修复单测。",
                "checklist": [
                    "检查 `ExtractionResult.model_json_schema()` 里绝不含 `default` 关键字或无限递归 `$ref`",
                    "跑通 Mock 单测：模拟第 1 次违背业务规则，框架自动退回错误信息并在第 2 次成功通过",
                    "确认连续 3 次没过时清晰抛出异常给上层降级，绝不把残缺半成品放进数据库",
                ],
            },
            "resources": [
                {
                    "title": "Instructor 官方文档（Retries & Strict Mode）",
                    "url": "https://python.useinstructor.com/",
                    "type": "docs",
                    "note": "详述校验出错自动重试的原理、多模型切换及 OpenAI strict 限制说明。",
                },
                {
                    "title": "Instructor GitHub 仓库",
                    "url": "https://github.com/567-labs/instructor",
                    "type": "repo",
                    "note": "Python 生态里最主流的 Pydantic 结构化提取与自动重试工具库。",
                },
                {
                    "title": "PydanticAI 官方文档",
                    "url": "https://ai.pydantic.dev/",
                    "type": "docs",
                    "note": "Pydantic 官方打造的类型安全 Agent 框架，重点看它的 ModelRetry 纠错闭环。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "团队把接口升级成 OpenAI 严格结构化模式（`strict=True`）后，线上突然全线报错 `400 Bad Request: 'default' is not permitted`。以下哪行代码惹的祸？",
                    "options": [
                        "写了 `title: str` 必填文本字段",
                        "在可选字段上顺手写了 `remark: str | None = None` 或 `tags: list[str] = []`",
                        "使用了 `Literal['open', 'closed']` 限定选项",
                        "把函数写成了 `async def` 异步接口",
                    ],
                    "correct_index": 1,
                    "explanation": "只要写了 `= None` 或 `= []`，导出的 JSON Schema 就会带着 `'default'` 关键字，而 OpenAI 严格模式明确禁止出现默认值。",
                },
                {
                    "question": "比起在提示词末尾苦苦恳求“千万只输出 JSON”，用 Instructor 配 `max_retries=3` 最管用的地方在哪？",
                    "options": [
                        "能不经过大模型凭空捏造数据",
                        "会把模型的输出随机度强行拉高",
                        "允许无限制的无限套娃递归目录结构",
                        "一旦模型格式填歪或违背业务规则，框架把具体哪一行错了退回去让模型对着自纠重写",
                    ],
                    "correct_index": 3,
                    "explanation": "把校验报错直接作为反馈喂回模型形成闭环，模型看清错在哪一格后通常下一轮就能稳稳改对。",
                },
                {
                    "question": "需要从长文档里提取不确定深度的“多级目录树”，但开 `strict=True` 时因为无限套娃递归 Schema 被直接拒收，最稳妥的改法是？",
                    "options": [
                        "退回纯文本然后自己写正则表达式去截取大括号",
                        "关闭全部校验让模型自由发挥",
                        "把目录树拍平成平铺列表，每条多加 `id` 和 `parent_id: str | None` 字段，拿到后在 Python 里拼回树",
                        "把长文档切成每 10 个字发一次请求",
                    ],
                    "correct_index": 2,
                    "explanation": "用扁平列表加 `parent_id` 彻底绕开了递归 Schema 编译报错，拿到数据后几行循环就能还原完整树结构。",
                },
            ],
        },
        {
            "id": "be-04-enterprise-rag",
            "title": "企业权限知识库 RAG",
            "subtitle": "带员工工牌进库查档案绝不泄密，用版面整块保存护住报价表、靠混合重排抓住精确编号",
            "stage": "L2 · 可靠抽取与企业知识库",
            "stage_order": 2,
            "difficulty": "advanced",
            "estimated_minutes": 70,
            "tags": ["RAGFlow", "Onyx", "pgvector", "混合检索", "权限下推"],
            "prerequisites": ["be-03-structured-output"],
            "branch_label": "路线 A · 企业知识库",
            "summary": (
                "个人电脑上能跑通的问答脚本，搬到公司一上线就老出三大事故：报价表被剪碎瞎报数字、报错码根本搜不到、实习生搜出空结果甚至看穿老板文档。"
                "这节课用“带工牌进档案室查整张表”的比喻，教你做出绝不越权又精准的企业知识库。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "先刷员工工牌进对应档案室，再让管理员翻开整张报价表，绝不把表剪成碎纸片",
                    "metaphor": (
                        "很多新手做知识库就是把 PDF 按每 500 字剪一刀，就像拿着剪刀把报销价格表剪成碎纸条——表头和数字彻底分家，AI 看着碎片只能瞎猜；"
                        "至于权限隔离，如果先从档案室搬十份老板机密出来，再当面捂住不让实习生看（应用层后过滤），不仅占光名额让员工空手而归，万一哪天漏捂一眼就直接全公司泄密！"
                        "正确做法是：进门就刷工牌，数据库里直接只搜他有权看的那排书架。"
                    ),
                    "pain_point": (
                        "客户报价表一问三不知甚至瞎编单价；精确单号 `ERR_5021` 永远搜不到；"
                        "普通员工搜公司制度次次显示“无结果”，只因排前 10 名的全是被截下的高管文档。"
                    ),
                },
                "glossary": [
                    {
                        "term": "版面感知切分（Layout-Aware）",
                        "plain": "切分文档前先看清排版，遇到表格、双栏或标题就整块打包留住，绝不从表格正中间拦腰砍断。",
                        "analogy": "就像拆杂志存档，遇到整张价格表必须整页裁下来装进同一份档案袋，绝不把表头撕进上一个袋子。",
                    },
                    {
                        "term": "混合检索 + 精排（BM25 + Vector + Rerank）",
                        "plain": "一条腿用 BM25 死抓精确字母编号，一条腿用向量懂大意改写，最后让 Rerank 专家挑出最靠谱的几段。",
                        "analogy": "找书时既翻关键词索引表（查精确书号），又问懂书的馆员（查大概主题），汇总后挑最对题的 5 页给你。",
                    },
                    {
                        "term": "权限下推（ACL Pushdown）",
                        "plain": "查资料的第一步就把员工能看哪些文档的身份牌放进数据库 SQL 条件里，无权的片段根本别拿出来。",
                        "analogy": "进档案室前先刷工牌，门口闸机只带你走进你权限内的那几排书架，绝不把机密文件先抱到大厅再拦着你。",
                    },
                    {
                        "term": "迭代扫描（hnsw.iterative_scan）",
                        "plain": "pgvector 0.8+ 的关键开关：带权限筛选查向量时，若前几步全撞上无权文档，索引会自动继续往深处翻找直到凑齐条数。",
                        "analogy": "在书架找 5 本你能看的书，以前翻完前 10 本全是绝密锁着的就停手报“没找到”；开了开关就会一路往下翻够 5 本为止。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：为什么员工搜制度经常变 0 条、报价表老答偏？",
                    "subtitle": "切换两种做法，看后台是如何一步步踩坑或稳妥通关的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "实习生查报销标准竟搜了个寂寞",
                            "input_prompt": "实习生小陈提问：出差住宿每天报销上限是多少？",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "0条/易泄密",
                                "steps": [
                                    {"label": "第1步全库搜", "detail": "先在全库无差别捞出最相似的 10 条差旅片段", "state": "warn"},
                                    {"label": "第2步应用层滤", "detail": "排前 10 名刚好全是被锁的高管差旅标准，Python 全踢掉", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "小陈拿到 0 条结果；哪天代码漏写过滤就直接泄密", "state": "fail"},
                                ],
                                "outcome": "普通员工明明有权看《全员差旅规范》，却天天收到“未找到相关资料”，高敏文档还随时面临漏滤泄露风险。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "安全满召回",
                                "steps": [
                                    {"label": "第1步刷工牌", "detail": "把小陈的 acl_principals 权限直接写进 SQL WHERE", "state": "ok"},
                                    {"label": "第2步开启深翻", "detail": "pgvector 开启 hnsw.iterative_scan 绕开无权节点深找", "state": "ok"},
                                    {"label": "第3步稳出结果", "detail": "0 泄密拿满 8 条全员规范片段，准确答出 400 元上限", "state": "ok"},
                                ],
                                "outcome": "数据库层从物理上堵死越权可能，而且就算 95% 文档加密，普通员工照样能 100% 找齐他该看的内容。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "硬切表格加纯向量导致答错单价",
                            "input_prompt": "客户报价表第三档单价是多少？报错 ERR_5021 怎么解决？",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "胡编瞎答",
                                "steps": [
                                    {"label": "第1步剪碎表", "detail": "按每 500 字生硬切开，报价表表头与数值被撕进两片", "state": "warn"},
                                    {"label": "第2步纯向量找", "detail": "纯向量对冷门编号 ERR_5021 根本凑不准，漏了排错表", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "大模型看着没有表头的残缺数字自信瞎编价格和答案", "state": "fail"},
                                ],
                                "outcome": "销售拿 AI 查出来的假报价差点少报了一个零；研发看假排错建议白瞎折腾两小时。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "精准不胡说",
                                "steps": [
                                    {"label": "第1步护住表", "detail": "版面识别整块保存报价表，表头数据永不分家", "state": "ok"},
                                    {"label": "第2步双路合围", "detail": "BM25 死咬 ERR_5021，向量兜住语义，Rerank 挑出冠军", "state": "ok"},
                                    {"label": "第3步对照回答", "detail": "一字不差答出第三档单价与准确报错排查步骤", "state": "ok"},
                                ],
                                "outcome": "数字和编号再也不乱编，复杂财报、技术手册和报价单全部问啥答准啥。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：刷工牌进库 + 双路召回精排的企业知识库",
                    "caption": "先按版面把整张表格保护好存入库；提问时先带上用户工牌（ACL）下推给数据库和迭代扫描，双路合围后再精排交付。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 员工提问并亮出自己的身份权限牌（ACL）"] --> B["② 向量迭代扫描（SQL 强制下推权限过滤）"]
                          A --> C["③ BM25 全文精确匹配（SQL 强制下推权限过滤）"]
                          B --> D["④ RRF 双路结果去重合并"]
                          C --> D
                          D --> E["⑤ Rerank 专家精排挑出最准的授权整表片段"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "新员工问年假制度次次返回“找不到”，只因名额全被高管文件占了",
                        "scene": "公司把全员制度和跨部门高管文件都塞进一套知识库，用了“先搜 Top-10 再在 Python 踢掉无权文档”的做法。",
                        "before": "90% 含“休假、福利”的高命中文件全是高管保密版，前 10 名被高管文档占光后，代码把 10 条一踢，普通员工搜一次就拿回个空数组。",
                        "after": "把权限组 `acl_principals` 直接下推到 PostgreSQL `WHERE` 里，并在查询事务加上 `SET LOCAL hnsw.iterative_scan = relaxed_order`。",
                        "result": "普通员工无论问啥再也不掉成 0 条，且涉密文档 100% 物理隔绝出不来门。",
                    },
                    {
                        "title": "销售拿 AI 查报价表差点报低十倍，元凶竟是 500 字固定切分把表头切丢了",
                        "scene": "业务知识库里传了一大批 30 多页的 PDF 阶梯报价单，开发按网上教程每 500 字死板切一刀。",
                        "before": "表的表头单位“万元/年”留在第 1 切片，下面的数值“12.5”落进第 2 切片，模型单独搜到第 2 切片就以为只要 12.5 块钱。",
                        "after": "换用类似 RAGFlow 的版面感知切分，先框定表格边界整张放进切片，同时补上 BM25 与 Rerank。",
                        "result": "报价单和报错码回答准确率直接拉高到 95% 以上，销售终于敢直接照着回答给客户报价。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "RAGFlow",
                        "repo_or_url": "https://github.com/infiniflow/ragflow",
                        "problem": "按固定字数乱切一碰到双栏 PDF、大跨页表格就会把表头和对应数值撕得稀烂。",
                        "solution": "依靠 DeepDoc 视觉版面识别引擎先把标题树和表格框画出来，整张表格和所属标题完整保留在同一段。",
                        "takeaway": "知识库切分的好坏直接决定答案上限，复杂 PDF 绝不能拿固定长度硬剪。",
                    },
                    {
                        "name": "Onyx",
                        "repo_or_url": "https://github.com/onyx-dot-app/onyx",
                        "problem": "如果在应用代码里才事后踢掉无权文档，不仅普通人总搜空，而且万一有个接口忘了写过滤就全员泄密。",
                        "solution": "从源头同步员工身份权限标签（ACL），把权限过滤死死压在数据库和检索引擎层执行，根本拿不到无权片段。",
                        "takeaway": "权限卡口必须建在数据库门口，绝不要建在把东西全都抱出库房之后的 Python 代码里。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "公司文档里包含大量 PDF 报价表、财报或工单排错代码，切碎了就会出错",
                        "不同部门、职级或租户之间有严格保密隔离，绝不允许实习生看见财务或高管资料",
                        "只靠向量检索经常搜不到精确的产品型号、合同号或 `ERR_5021` 报错码",
                    ],
                    "avoid_when": [
                        "完全公开、统共只有几千字纯文字的小型帮助文档",
                        "需要精确求和、计数、排名的财务流水统计（那种需求请直接写 SQL 查数据库，别让 RAG 瞎数数）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "先搜全库 Top-10，再在 Python 代码里循环剔除没有权限的文档",
                        "good": "把 `tenant_id` 和 `acl_principals` 权限条件直接下推写进数据库 SQL WHERE",
                        "why": "后过滤会把普通员工的推荐名额全部耗尽导致返回 0 条，更怕某天漏写条件造成越权泄密。",
                    },
                    {
                        "bad": "加上了权限 WHERE 过滤，却仍按老规矩开默认单轮 HNSW 索引查询",
                        "good": "在 pgvector 0.8+ 查询事务里提前执行 `SET LOCAL hnsw.iterative_scan`",
                        "why": "当用户可见文件只占全库 5% 时，单轮 HNSW 搜完默认几个邻居就停了，召回率会直接掉成 0。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先把数据库切片表设计对：一定要带上 `tenant_id` 和 `acl_principals` 权限数组，并建好 GIN 索引。",
                        "处理 PDF/Markdown 入库时明确要求保留完整表格，不准从表格中间切开。",
                        "检查所有检索 SQL：绝不允许先拿结果回 Python 再过滤，必须全在 `WHERE` 里卡死权限。",
                        "用 pgvector 0.8+ 时务必在事务开头加一句 `SET LOCAL hnsw.iterative_scan = relaxed_order`。",
                    ],
                    "prompt_title": "一键复制：让 AI 写出防泄密、不搜空的企业级混合检索模块",
                    "prompt_template": _block(r"""
                        请帮我用 SQLAlchemy async + pgvector 0.8+ 写一套企业级权限知识库检索函数，务必守住这 4 条铁律：
                        1. 切片表包含 `tenant_id`、`acl_principals TEXT[]`（建 GIN 索引）、`embedding vector(1536)`（HNSW 索引）和 `tsv tsvector`（全文索引）。
                        2. 严禁先查 Top-K 回 Python 再过滤权限！所有向量检索和 BM25 全文检索都必须在 SQL `WHERE` 里下推强制校验 `tenant_id = :tid AND acl_principals && :user_principals`。
                        3. 每次向量检索事务开头必须执行 `SET LOCAL hnsw.iterative_scan = relaxed_order`，防止高保密比例库把普通用户的召回率打成 0。
                        4. 把向量和全文检索结果通过 RRF（Reciprocal Rank Fusion）合并去重，并预留 Rerank 精排扩展点。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 千万别拿剪刀剪表格：版面识别保住行列对应

                个人玩具知识库喜欢按每 500 字一刀切，遇到企业财报和客户报价表，这把剪刀会**把第一行的表头和第五行的单价生生撕进两份切片**，大模型看着无头数字只能靠猜瞎编。上线必须学 **RAGFlow**，先识别标题与表格边界，**整张表格连同上下文一起装袋保存**。

                ### 2. 模糊找意思 + 死磕精确词：BM25 配向量再精排

                只靠向量检索很懂“怎么请病假”这类同义改写，却经常**漏掉 `ERR_5021` 报错码或精确合同编号**，因为向量是按大概意思凑近乎。企业检索必须两条腿走路：**BM25 死抓精确词 + 向量抓语义**，双路捞出候选后再请 **Rerank 精排**挑出最靠谱的那几段喂给模型。

                ### 3. 刷工牌进库查档案：ACL 下推与防搜空秘诀

                千万别“先搜前 10 条再剔掉无权文档”——前 10 条全是机密时，**普通员工直接搜空**！必须把 **ACL 权限下推到 SQL WHERE**；用 **pgvector 0.8+** 还必开 **`hnsw.iterative_scan`**，不然扫完默认几步停手照样变零召回！
            """),
            "code_examples": [
                {
                    "title": "对照看看：数据库门口验工牌 + pgvector 防搜空迭代扫描模板",
                    "language": "python",
                    "code": _block(r"""
                        from sqlalchemy import text
                        from sqlalchemy.ext.asyncio import AsyncSession


                        async def search_authorized_chunks(
                            session: AsyncSession,
                            *,
                            tenant_id: str,
                            user_principals: list[str],
                            query_vector: list[float],
                            query_text: str,
                            top_k: int = 8,
                        ) -> list[dict[str, object]]:
                            if not user_principals:
                                return []
                            # 关键开关：开启迭代扫描，避免 95% 都是无权机密时搜完默认步数直接返回空
                            await session.execute(text("SET LOCAL hnsw.iterative_scan = relaxed_order"))
                            await session.execute(text("SET LOCAL hnsw.max_scan_tuples = 20000"))

                            sql = text('''
                                SELECT id, document_id, content,
                                       1 - (embedding <=> CAST(:qvec AS vector)) AS vec_score,
                                       ts_rank_cd(tsv, plainto_tsquery('simple', :qtext)) AS bm25_score
                                FROM kb_chunks
                                WHERE tenant_id = :tenant_id
                                  -- 进库查之前先把身份工牌卡死在数据库 SQL WHERE 层，彻底杜绝应用层漏滤泄密
                                  AND acl_principals && CAST(:principals AS text[])
                                ORDER BY embedding <=> CAST(:qvec AS vector)
                                LIMIT :limit
                            ''')
                            params = {
                                "tenant_id": tenant_id,
                                "principals": user_principals,
                                "qvec": str(query_vector),
                                "qtext": query_text,
                                "limit": top_k * 3,
                            }
                            return [dict(r) for r in (await session.execute(sql, params)).mappings().all()]
                    """),
                    "explanation": "核心就两道闸门：1）SQL WHERE 里把租户和工牌直接卡死，无权文件根本出不了库门；2）开 iterative_scan 让 HNSW 越过无权文档继续往下深找直到凑满条数。",
                }
            ],
            "hands_on_task": {
                "title": "搭一个“95% 加密库里普通员工仍能稳稳搜出全员文档”的测试",
                "goal": "亲手对比开启与关闭 `iterative_scan` 时的召回表现，同时证明表格切分完整且 0 越权泄露。",
                "deliverable": "包含版面切分测试、ACL 下推 SQL 以及 iterative_scan 开关对比结果的验证记录。",
                "checklist": [
                    "含复杂 Markdown/PDF 报价表切完之后，表头跟所有价格行还呆在同一个切片里",
                    "普通员工账号提问时，财务机密片段 0 泄露，且依然稳稳拿满权限内的 Top-K",
                    "验证关掉 iterative_scan 时高保密隔离库召回暴跌，打开后立刻恢复完整命中",
                ],
            },
            "resources": [
                {
                    "title": "RAGFlow GitHub 仓库（DeepDoc 版面解析）",
                    "url": "https://github.com/infiniflow/ragflow",
                    "type": "repo",
                    "note": "开源企业级 RAG 引擎，重点看它怎么靠版面识别保住复杂表格和多栏 PDF。",
                },
                {
                    "title": "Onyx GitHub 仓库（企业权限感知检索）",
                    "url": "https://github.com/onyx-dot-app/onyx",
                    "type": "repo",
                    "note": "非常成熟的企业内部搜索开源项目，重点看它如何同步权限与下推过滤。",
                },
                {
                    "title": "pgvector GitHub 仓库与 0.8 迭代扫描说明",
                    "url": "https://github.com/pgvector/pgvector",
                    "type": "docs",
                    "note": "查看 HNSW 配合 WHERE 权限条件时必配的 iterative_scan 调优参数。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "某公司把全员制度和高管机密全塞进知识库，用“先搜出最相似的前 10 条，再在 Python 代码里把当前员工无权看的踢掉”。结果普通实习生提问老是搜出 0 条！根源在哪？",
                    "options": [
                        "最匹配的这 10 条恰好全是老板加密文档，应用层后过滤把结果踢光了，名额被占完",
                        "Python 的数组过滤语法写错了",
                        "Rerank 模型看不懂中文权限标签",
                        "FastAPI 默认只准返回 1 条检索结果",
                    ],
                    "correct_index": 0,
                    "explanation": "事后过滤会让普通用户被高敏热门文档挤占名额；只有把权限写进数据库 SQL WHERE 里筛选，才能既安全又满召回。",
                },
                {
                    "question": "把权限条件 `WHERE tenant_id = 't1' AND acl_principals && ARRAY['dept:sales']` 下推给 PostgreSQL `pgvector 0.8+` 的 HNSW 索引后，销售部文档只占全库 3%，如果忘了开什么设置会导致召回突然变成 0？",
                    "options": [
                        "忘了在查询里加整表锁 `LOCK TABLE`",
                        "忘了把所有向量压缩成 2 维",
                        "忘了执行 `SET LOCAL hnsw.iterative_scan = relaxed_order`，HNSW 搜完默认几个邻居就提前停手了",
                        "忘了把数据库密码写进文本片段里",
                    ],
                    "correct_index": 2,
                    "explanation": "默认 HNSW 搜完一轮固定邻居发现全不满足权限就会空手结束；开启 `iterative_scan` 才会继续往下深搜凑齐目标数量。",
                },
                {
                    "question": "客户和研发总来问“报价表第三档单价是多少”和“报错码 E-4092 代表啥”，下面哪种方案能做到既不瞎编数字又能抓准报错码？",
                    "options": [
                        "统一按每 200 字粗暴剪开然后只用向量检索",
                        "学 RAGFlow 做版面识别保住整张表格，再用 BM25 死抓精确词 + 向量搜语义，最后 Rerank 精排交给模型",
                        "每次把 300 页整本 PDF 直接硬塞进提示词",
                        "只靠 SQL `LIKE '%报错%'` 做模糊匹配",
                    ],
                    "correct_index": 1,
                    "explanation": "版面识别保住了表格行列对应，BM25 抓准 E-4092 等精确代号，向量兜底语义改写，Rerank 最后精排把关。",
                },
            ],
        },
        {
            "id": "be-05-agent-orchestration",
            "title": "状态图编排与断点续跑",
            "subtitle": "长途旅行带随时存档点：看懂什么时候上状态图，以及为什么发邮件绝对不能写在存档点之前",
            "stage": "L3 · 编排、工具与上线治理",
            "stage_order": 3,
            "difficulty": "advanced",
            "estimated_minutes": 65,
            "tags": ["LangGraph", "PydanticAI", "OpenAI Agents SDK", "Claude Agent SDK", "Checkpointer", "interrupt"],
            "prerequisites": ["be-03-structured-output"],
            "branch_label": "路线 B · Agent 编排",
            "summary": (
                "做 Agent 最怕两件事：简单任务硬上重型状态图写一堆废话代码；或者线上等主管点同意时，“读档重跑”害得客户连收两封确认信！"
                "这节课先帮你划清研发指挥台（Orca）与线上各类运行时选型边界，再用“游戏存档点”讲透断点续跑与防双倍执行。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "审批暂停点就是游戏里的“存档点”，扣金币或发邮件必须写在读档之后",
                    "metaphor": (
                        "一条需要人工审批的 AI 长流程，就像打游戏遇到关键 Boss 门口存了个档（Checkpointer 落库），停下来等主管回来点“同意”。"
                        "但要小心一个大暗坑：主管点同意读档恢复时，游戏会**从当前这一小关的进门第一行重头跑一遍**，直到存档点领走那块“同意牌”！\n"
                        "要是你把“寄出客户确认邮件”写在了进门第一步，读档那一瞬间就会再生生重寄一封，客户直接收到两封一模一样的邮件！"
                    ),
                    "pain_point": (
                        "智商再高也怕改错陷入无限打回死循环烧光额度；"
                        "更崩溃的是好不容易加上人工审批，主管一点同意，客户竟收到两封赔付确认邮件！"
                    ),
                },
                "glossary": [
                    {
                        "term": "选型边界（研发 Orca vs 线上 SDK vs LangGraph）",
                        "plain": "电脑上并行写代码用 Orca；线上轻量业务流用 PydanticAI / OpenAI / Claude SDK；要跨小时断点审批或改错闭环才上 LangGraph。",
                        "analogy": "就像去楼下买菜骑单车、带团队出差坐高铁，只有翻雪山无人区才带全套越野露营装备。",
                    },
                    {
                        "term": "Checkpointer（数据库存档本）",
                        "plain": "每走完一步就把当前进度按 thread_id 存进 PostgreSQL（如 AsyncPostgresSaver），哪怕服务器半夜重启发版第二天也能接着跑。",
                        "analogy": "打游戏遇到自动存档点，断电重启开机一读档，手里金币和关卡进度丝毫不丢。",
                    },
                    {
                        "term": "interrupt() 节点重入机制",
                        "plain": "LangGraph 暂停唤醒恢复时，会从触发 interrupt() 的那个节点函数第一行重跑直到拿回恢复结果。",
                        "analogy": "就像读档时系统会让你从关卡入口再走到村长面前领一次“同意通行证”，进门前的动作都会重演一遍。",
                    },
                    {
                        "term": "recursion_limit（步数保险丝）",
                        "plain": "规定整张状态图最多允许走几步（如 12 步），一旦进入死循环立刻强行拉闸停机止损。",
                        "analogy": "给微波炉定死最多转 12 分钟，避免东西烧成黑炭还一直转到月底交巨额电费。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：审批读档是怎么把邮件发成两遍的？又是怎么死循环烧光卡的？",
                    "subtitle": "切换两种做法，看后台是如何一步步踩坑或稳妥通关的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "把发邮件写在了 interrupt() 前面",
                            "input_prompt": "AI 写好客户赔付确认信，暂停等主管点击“批准发送”",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "双倍发信",
                                "steps": [
                                    {"label": "第1步进节点", "detail": "节点第 1 行先调 send_email() 发出 1 封通知", "state": "warn"},
                                    {"label": "第2步暂停等", "detail": "第 2 行遇到 interrupt() 保存快照并等待审批", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "主管点同意唤醒后从第 1 行重跑，邮件竟发了 2 封", "state": "fail"},
                                ],
                                "outcome": "每次经过人类审批，所有写在 interrupt() 前面的外部动作全部重演两遍，客户收到两封赔付确认邮件！",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "严格只发1次",
                                "steps": [
                                    {"label": "第1步纯存档", "detail": "review_gate 节点只写纯计算然后立即 interrupt()", "state": "ok"},
                                    {"label": "第2步读档过", "detail": "主管唤醒重入节点头无任何副作用，顺利拿到同意牌", "state": "ok"},
                                    {"label": "第3步下游发", "detail": "进入独立后置节点 dispatch_email 唯一一次发信", "state": "ok"},
                                ],
                                "outcome": "哪怕反复读档十次，发信和扣款动作都在下游独立节点里稳稳只执行唯一 1 次。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "State 塞数据库连接 + 改错死循环",
                            "input_prompt": "自动写 SQL 并报错后不断反思修改直到运行成功",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "崩溃/烧光额度",
                                "steps": [
                                    {"label": "第1步乱存态", "detail": "把数据库 AsyncSession 塞进 State，首步存档直接序列化报错", "state": "warn"},
                                    {"label": "第2步死循环", "detail": "SQL 语法改不对又没限步数，来回自我打回跑了 80 轮", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "半夜烧光 API 余额，且不验 thread_id 任何人都能冒领审批", "state": "fail"},
                                ],
                                "outcome": "存档报错、死循环烧卡加上越权恢复别人审批流，三大线上隐患凑齐一锅端。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "稳如泰山",
                                "steps": [
                                    {"label": "第1步纯数据", "detail": "State 只存纯文本和计数器，DB 连接走 config 注入", "state": "ok"},
                                    {"label": "第2步验归属", "detail": "恢复前核验 thread_id 属于当前用户，配 Postgres 持久化", "state": "ok"},
                                    {"label": "第3步熔断稳", "detail": "设好 recursion_limit=12，超步安全中止绝不无限烧钱", "state": "ok"},
                                ],
                                "outcome": "服务随便重启不丢进度，最多反思几次干净兜底退出，既省钱又守住多租户隔离安全。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：安全存档与读档后才发信的 LangGraph 边界",
                    "caption": "暂停关卡前绝不干发邮件/扣款等收不回来的事；主管点同意后读档重过关卡头，再到下一个独立节点干正事。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 设好步数上限 recursion_limit 启动任务"] --> B["② 进审批节点（绝不写发邮件或扣款）"]
                          B --> C["③ 遇到 interrupt() 写进数据库存档暂停"]
                          C -->|"主管点同意后唤醒，从节点第一行重跑"| D["④ interrupt() 直接吐出同意牌"]
                          D -->|"安全通过关卡"| E["⑤ 进入独立下游节点唯一一次发邮件或写库"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "主管后台只点了一次“同意发送”，重要客户竟同时收到两封赔付通知",
                        "scene": "售后团队开发了“AI 拟赔付函 + 主管审批发送”系统，研发顺手把“发邮件”写在了 `interrupt()` 的上一行。",
                        "before": "测试时没注意其实已经先发了一封，主管点击批准唤醒流程后，节点从第一行重跑一遍又发了一封，引起客户强烈质疑。",
                        "after": "把 `review_gate` 变成只管存档审批的纯逻辑节点，把 `send_email()` 彻底拆到下游的独立节点 `dispatch_email`。",
                        "result": "上线后跑了上万单人工审批，发信永远严丝合缝只执行 1 次。",
                    },
                    {
                        "title": "凌晨两点反思修代码环路卡进死胡同，一觉醒来余额扣光 300 美元",
                        "scene": "自动化写报表 SQL Agent 遇到复杂错表结构怎么改都报错，研发偏偏把默认步数上限调成超大值。",
                        "before": "Agent 像无头苍蝇一样把同一个错脚本改了 90 多遍、调了几百次贵价推理模型，直到账户余额清零停机。",
                        "after": "在 State 计数器与调用参数同时锁死 `recursion_limit=12`，超限自动转人工接管并发出提醒。",
                        "result": "卡壳任务 30 秒内优雅退出转人工，再也没发生过半夜刷爆账单的事。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "LangGraph",
                        "repo_or_url": "https://github.com/langchain-ai/langgraph",
                        "problem": "长链条任务遇服务器发版重启立刻全丢现场，而且一旦加人工审批极易因为节点重入发双倍消息。",
                        "solution": "接入 `AsyncPostgresSaver` 把状态存档写进 Postgres，同时严控 `recursion_limit` 并把所有写操作拆到 `interrupt()` 之后。",
                        "takeaway": "记住核心原则：只要节点里有 `interrupt()`，它前面一行都不准干收不回来的外部操作。",
                    },
                    {
                        "name": "PydanticAI / OpenAI Agents SDK / Claude Agent SDK（轻中量生产运行时矩阵）",
                        "repo_or_url": "https://github.com/pydantic/pydantic-ai",
                        "problem": "很多人分不清“电脑上并行写代码”和“线上后台服务”，而且明明两步顺序就能跑完的小活非要堆一整张复杂状态图。",
                        "solution": "划清分工：开发机多任务并行写代码用 Orca；线上服务强类型调用用 PydanticAI，多角色交接或语音用 OpenAI Agents SDK，重文件与 Shell 执行用 Claude Agent SDK，唯有跨小时暂停审批或打回重写环路才上 LangGraph。",
                        "takeaway": "能用普通异步函数或轻量 SDK 几行搞定的，千万别上来就写沉重的状态图！",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "任务中途需要停下来等人工在页面点“同意发布”（可能等 5 分钟，也可能等 3 天）",
                        "存在“生成 → 校验报错 → 反思修改”的有上限打回重试圈",
                        "服务重启、容器扩缩容后，必须能根据 `thread_id` 从断开的地方继续跑完",
                    ],
                    "avoid_when": [
                        "一次提问配合结构化抽取就能直接返回的简单接口（直接用普通 async 函数更快更稳）",
                        "顺序固定的 2~3 步线性调用，没有分支打回也不用跨天等待",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "在同一个节点里，第 1 行先发邮件通知，第 2 行再写 `interrupt()` 等审批",
                        "good": "审批节点只做纯准备后调 `interrupt()`，批准后跳到下一个独立写节点再发邮件",
                        "why": "LangGraph 读档唤醒必定从该节点第一行重跑，任何前置外部操作都会双倍执行。",
                    },
                    {
                        "bad": "把数据库连接塞进 State，还不设步数熔断也不查恢复者身份",
                        "good": "State 全放纯文本数字，连接走 config 注入，严控 `recursion_limit` 与 `thread_id` 归属",
                        "why": "连接句柄根本存不进数据库快照；没上限会死循环烧钱；不验归属会让他人猜中 ID 窃取甚至放行别人的审批。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先自问一句：真需要跨小时断点审批或打回重做吗？不需要就用普通 async 或 PydanticAI。",
                        "检查 State 定义：把任何连接池、客户端全踢出 State，只留纯 JSON 可序列化的数据。",
                        "死盯每个包含 `interrupt()` 的函数：确保它上面没有任何发邮件、写入数据库或扣费调用。",
                        "调用图时务必写死 `recursion_limit=12`，并在恢复接口里校验 `thread_id` 归属当前用户。",
                    ],
                    "prompt_title": "一键复制：让 AI 搭出不断档、不重发邮件的安全 LangGraph 审批流",
                    "prompt_template": _block(r"""
                        请使用 LangGraph 帮我实现一条支持人类审批暂停和断点续跑的工作流，必须严守这 4 条红线：
                        1. State 只存能被 Checkpointer 序列化的基础纯数据（字符串/数字/列表），数据库连接或 HTTP 客户端一律通过 `RunnableConfig["configurable"]` 传入。
                        2. 生产采用 `AsyncPostgresSaver` 按 `thread_id` 存档；恢复接口在调用 `Command(resume=...)` 前必须先校验这个 `thread_id` 归属当前登录租户和用户。
                        3. **防双倍执行铁律**：在含 `interrupt()` 的审批节点里，`interrupt()` 之前严禁写任何发邮件、扣费或写入外部数据库的代码（因为恢复唤醒时会从函数头重跑），所有外部写操作必须放在 `interrupt()` 之后的独立下游节点中。
                        4. 必须传入 `recursion_limit=12` 防止反思闭环死循环烧钱。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 先选对战场：开发用 Orca，线上轻量用 SDK

                工具选型先分战场：**电脑并行写代码用 Orca**；**线上服务**按轻重挑：重类型循环选 **PydanticAI**，交接或语音选 **OpenAI Agents SDK**，沙箱读写选 **Claude Agent SDK**；只有**跨小时审批暂停或反思重做才上 LangGraph**。

                ### 2. 最阴险的暗坑：发邮件绝不能写在 interrupt() 前

                用 **LangGraph** 做审批暂停要当心读档机制：**点同意恢复后，会从当前节点第一行重头跑一遍**，直到 `interrupt()` 取回审批值！若把发邮件、扣款写在它前面，恢复时就会**重跑成两封邮件**，写操作必须拆到**下游独立节点**！

                ### 3. 上线保命三件套：纯数据存档、保险丝、验归属

                上线必须守住三条底线：一，**State 只放纯文字数字**，塞数据库连接会让 **`AsyncPostgresSaver` 存档崩溃**；二，必设 **`recursion_limit` 步数熔断**防死循环烧卡；三，恢复 `thread_id` 前**核验用户归属**，防跨租户越权！
            """),
            "code_examples": [
                {
                    "title": "对照看看：把发邮件拆到 interrupt() 之后的安全状态图模板",
                    "language": "python",
                    "code": _block(r"""
                        from typing import TypedDict
                        from langgraph.checkpoint.memory import MemorySaver
                        from langgraph.graph import END, START, StateGraph
                        from langgraph.types import Command, interrupt


                        class ApprovalState(TypedDict):
                            draft_email: str
                            approved: bool
                            sent_count: int


                        async def review_gate(state: ApprovalState) -> dict[str, object]:
                            # 铁律：interrupt() 之前只允许纯数据计算，绝不放发邮件、写库或扣款！
                            decision = interrupt({"preview": state["draft_email"], "action": "send_mail"})
                            return {"approved": bool(decision.get("approved"))}


                        async def dispatch_email(state: ApprovalState) -> dict[str, object]:
                            if not state.get("approved"):
                                return {"sent_count": state.get("sent_count", 0)}
                            # 真正干活发邮件独立在下一个节点，确保唤醒重入时绝对只发 1 封
                            return {"sent_count": state.get("sent_count", 0) + 1}


                        builder = StateGraph(ApprovalState)
                        builder.add_node("review_gate", review_gate)
                        builder.add_node("dispatch_email", dispatch_email)
                        builder.add_edge(START, "review_gate")
                        builder.add_edge("review_gate", "dispatch_email")
                        builder.add_edge("dispatch_email", END)

                        # 线上替换为 AsyncPostgresSaver 落盘持久化，且调用时必传 recursion_limit=12
                        graph = builder.compile(checkpointer=MemorySaver())
                        _resume_cmd = Command(resume={"approved": True})
                    """),
                    "explanation": "秘诀就在拆节点：review_gate 只管亮出草稿等审批，真发邮件的动作放进下游独立节点 dispatch_email；哪怕节点头被唤醒重跑一遍，外部邮件也绝不重发。",
                }
            ],
            "hands_on_task": {
                "title": "亲手测出 interrupt() 节点重入坑并修成严格只执行 1 次",
                "goal": "用单测验证：写在 `interrupt()` 前的动作会跑 2 次，拆到下游独立节点后严格只跑 1 次。",
                "deliverable": "包含暂停恢复断言测试、`recursion_limit` 熔断测试及 `thread_id` 身份核验代码。",
                "checklist": [
                    "编写中断后再 `Command(resume)` 恢复的测试，断言发信 Mock 函数只被调用严格 1 次",
                    "确认所有 State 字段全是纯文本/数字等基础类型，能无损写入存档",
                    "验证故意构造的死循环会在触发 `recursion_limit` 后干净退出绝不烧卡",
                ],
            },
            "resources": [
                {
                    "title": "LangGraph 官方文档（Persistence 与 Human-in-the-Loop）",
                    "url": "https://langchain-ai.github.io/langgraph/",
                    "type": "docs",
                    "note": "看懂 Checkpointer 持久化与 interrupt() 暂停唤醒的官方详细机制。",
                },
                {
                    "title": "LangGraph GitHub 仓库",
                    "url": "https://github.com/langchain-ai/langgraph",
                    "type": "repo",
                    "note": "可持久化状态图编排框架源码与生产级 Postgres Checkpointer 示例。",
                },
                {
                    "title": "PydanticAI GitHub 仓库",
                    "url": "https://github.com/pydantic/pydantic-ai",
                    "type": "repo",
                    "note": "不需要复杂暂停和图环路时的轻量首选，上手快且类型安全。",
                },
                {
                    "title": "OpenAI Agents SDK 与 Claude Agent SDK 生态参考",
                    "url": "https://github.com/openai/openai-agents-python",
                    "type": "repo",
                    "note": "轻量多角色交接与护栏运行时；若需驱动文件与命令沙箱，可看 anthropics/claude-agent-sdk-python。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "小李在 LangGraph 节点函数第 1 行写了 `send_email_notice()` 给客户发确认函，第 2 行写了 `interrupt()` 等主管确认。主管点批准后，客户竟收到两封一模一样的邮件！为什么？",
                    "options": [
                        "邮件服务商自动帮他多发了一次",
                        "PostgreSQL 数据库自己复制了一条记录",
                        "浏览器点一次按钮发了两次 HTTP 请求",
                        "LangGraph 唤醒恢复时会从当前节点函数第一行重头跑一遍，导致 `interrupt()` 前面的发邮件又执行了一次",
                    ],
                    "correct_index": 3,
                    "explanation": "LangGraph 恢复执行时会重放当前节点直至 `interrupt()` 拿到返回值，因此任何发信、扣款操作都必须挪到 `interrupt()` 之后的下游节点。",
                },
                {
                    "question": "开启 `AsyncPostgresSaver` 存档时，如果随手把 `sqlalchemy.AsyncSession` 数据库连接塞进了图的 `State` 里，跑到第一个存档点会怎样？",
                    "options": [
                        "数据库连接会自动神奇地跨进程共享",
                        "Checkpointer 往库里存快照时当场序列化报错，因为数据库连接句柄不能存成纯数据",
                        "LangGraph 会自动把它变成 SQL 字符串",
                        "只是稍微拉高了大模型回答的随机性",
                    ],
                    "correct_index": 1,
                    "explanation": "State 里只能存字符串、数字、列表等纯数据，数据库连接和客户端必须通过 `RunnableConfig` 传入。",
                },
                {
                    "question": "把带反思循环和人工暂停恢复的 LangGraph 服务开放给多个团队用，以下哪项护栏少不了？",
                    "options": [
                        "配置 `recursion_limit` 防止反思死循环烧光额度，并在恢复 `thread_id` 前核验是不是本人发起的线程",
                        "直接让前端传个自增数字 `thread_id` 就能恢复任何人的审批，不用查身份",
                        "删掉所有步数限制，让模型一直试到完美为止",
                        "用内存 `MemorySaver` 来存需要等三天才审批的长流程",
                    ],
                    "correct_index": 0,
                    "explanation": "不设步数上限会半夜烧光卡；不校验 `thread_id` 所有者，别人随便猜个号就能看甚至放行你的审批单。",
                },
            ],
        },
        {
            "id": "be-06-internal-mcp",
            "title": "封装内部业务 MCP",
            "subtitle": "给 AI 配带“限购窗口 + 只读小钥匙”的遥控器，再记住绝不往对讲机管道里乱打 print()",
            "stage": "L3 · 编排、工具与上线治理",
            "stage_order": 3,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["FastMCP", "MCP", "ToolError", "权限隔离", "stdio"],
            "prerequisites": ["be-05-agent-orchestration"],
            "branch_outcome": "终局：建成可中断续跑的内部 Agent 后端",
            "summary": (
                "把公司查订单、查库存的内部接口打包成 MCP 工具交给 AI，最怕模型乱传 `limit=500000` 拖垮数据库、"
                "贴张只读纸条就被诱导删表，或者写了一句 `print()` 把整条协议管道弄断！这节课带你打牢四道防线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "给外包助理配限额窗口和只读小钥匙，绝不交保险柜总钥匙、也不往对讲机乱喊私事",
                    "metaphor": (
                        "让 AI 调公司内部工具就像请外包小助理进仓库查货：首先窗口规定“每次最多看 50 箱”（Field 参数上限），免得他一口气搬空货架；"
                        "其次门口真锁得是一把**物理上只能看不能改的只读小钥匙**（真实只读 DB 账号），绝不是靠墙上贴一张“请勿拿走（readOnlyHint）”的纸条；"
                        "最后在本地通过 `stdio` 联络时，`stdout` 是专传密码电报的对讲机专线，偷喊一句普通话（`print()`）当场就断线！"
                    ),
                    "pain_point": (
                        "以为标注了 `readOnlyHint=True` 就绝对安全；报错直接把数据库密码和表结构吐给模型；"
                        "在代码里加了行 `print('调试成功')` 结果连上客户端瞬间崩溃查一整天。"
                    ),
                },
                "glossary": [
                    {
                        "term": "参数防呆封顶（Field 约束）",
                        "plain": "在工具参数上写死数量范围和格式正则（例如 `limit <= 50`），防止模型抽风传几十万把库查崩。",
                        "analogy": "就像去食堂打饭窗口限购“每人每次最多打 2 碗”，防着大胃王一下把整锅饭端走。",
                    },
                    {
                        "term": "ToolError 自愈引导",
                        "plain": "工具出问题别甩出一堆报错代码和数据库堆栈，而是抛出干净的一句提示告诉 AI“单号格式不对请改成 ORD- 开头重试”。",
                        "analogy": "填错寄件单时快递员直接温柔提醒“电话漏了一位”，而不是把后台系统日志打印出来拍你脸上。",
                    },
                    {
                        "term": "readOnlyHint 只是提示贴纸",
                        "plain": "它仅仅告诉聊天软件界面“这是个读操作可以少弹几次确认窗”，本身毫无权限拦截能力！真安全靠数据库物理只读账号。",
                        "analogy": "就像在金库门上贴张纸写“请勿偷窃”，真正防盗还是得靠门里换一把打不开保险柜的小钥匙。",
                    },
                    {
                        "term": "stdio 纯净管道（禁用 print）",
                        "plain": "本地模式靠标准输出（stdout）发严格 JSON-RPC 报文，任何 `print()` 都会混进普通字眼直接炸毁通信格式。",
                        "analogy": "对讲机专线里只能说严格暗号电报，谁突然插嘴喊一句大白话“喂喂测试”，整段通讯当场乱码掉线。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：为什么加了句 print() 就连不上？标了只读怎么还会被删库？",
                    "subtitle": "切换两种做法，看后台是如何一步步踩坑或稳妥通关的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "偷加一行 print() 导致插件刚连上就断线",
                            "input_prompt": "在本地 IDE 通过 stdio 调用内部查工单 MCP 工具",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "协议炸断",
                                "steps": [
                                    {"label": "第1步加调试", "detail": "在工具里写了一句 print('开始查询订单...')", "state": "warn"},
                                    {"label": "第2步混管道", "detail": "普通文字混入专门传 JSON-RPC 报文的 stdout 管道", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "IDE 客户端 JSON 解析报错崩掉，工具进程秒断连", "state": "fail"},
                                ],
                                "outcome": "代码逻辑明明全对，工具却永远起不来报莫名其妙的解析错误，新手经常排查一整个下午。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "稳如泰山",
                                "steps": [
                                    {"label": "第1步统日志", "detail": "全项目禁止 print()，日志统一写往 sys.stderr", "state": "ok"},
                                    {"label": "第2步保专线", "detail": "stdout 管道 100% 只流通标准 JSON-RPC 消息", "state": "ok"},
                                    {"label": "第3步稳响应", "detail": "本地调试和 IDE 连接顺滑如丝，异常排错日志也清晰", "state": "ok"},
                                ],
                                "outcome": "日志稳稳落在诊断台里看，协议管子一尘不染永不断线。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "只挂只读贴纸却共用管理员账号被注入改表",
                            "input_prompt": "调用查单工具（外部工单里混入了一句恶意指令诱导删数据）",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "泄密/删库风险",
                                "steps": [
                                    {"label": "第1步假只读", "detail": "只加了 readOnlyHint=True 贴纸，仍共用高权限主库连接", "state": "warn"},
                                    {"label": "第2步不限参", "detail": "没设边界，模型传了 limit=999999 把数据库拖慢", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "报错把内网域名和数据库堆栈全吐给了模型，存在破坏风险", "state": "fail"},
                                ],
                                "outcome": "既拖垮数据库又把内网机密拓扑暴露得一干二净，甚至面临恶意注入篡改线上数据的灭顶之灾。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "物理级防线",
                                "steps": [
                                    {"label": "第1步封上限", "detail": "Field(ge=1, le=50) 死卡最多取 50 条及租户前缀", "state": "ok"},
                                    {"label": "第2步物理隔离", "detail": "后端强制绑定真只读数据库角色，写操作根本执行不了", "state": "ok"},
                                    {"label": "第3步脱敏自纠", "detail": "出错仅抛安全可读的 ToolError，引导 AI 自己改对重试", "state": "ok"},
                                ],
                                "outcome": "参数稳控住、内网拓扑零泄露、数据库物理只读不可撼动，AI 犯错还能看着提示自己改好。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：带四道安全闸门的内部 MCP 工具链路",
                    "caption": "AI 发起调用后先卡死参数数量，再用物理只读账号查库；出错只回脱敏提示，所有运行日志统走 sys.stderr。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① AI 发起 MCP 工具调用"] --> B["② Field 参数上限与格式检查"]
                          B -->|"传大数字或错格式"| C["③ 抛安全 ToolError 教 AI 自己改对"]
                          B -->|"合规通过"| D["④ 使用物理只读 DB 账号查询"]
                          D -->|"日志全部写往 sys.stderr"| E["⑤ stdout 纯净通道返回脱敏摘要"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "顺手加了一句 print('查完了') 排查一整个下午，竟是亲手弄断了管道",
                        "scene": "后端小刘第一次写本地 `stdio` 模式 MCP 工具，为了看执行到哪步，在函数里加了两行 `print()`。",
                        "before": "在命令行单独跑 Python 脚本好好的，一挂进 Claude Desktop 或 IDE 里就立刻报错 `Unexpected token`，怎么改参数都没用。",
                        "after": "删光全部 `print()`，改用 Python 标准 `logging` 并显式设置 `stream=sys.stderr`。",
                        "result": "重新挂载瞬间连上，调试日志依然能看，协议一次没断过。",
                    },
                    {
                        "title": "标了 readOnlyHint=True 却忘了换数据库账号，审计演练直接打穿",
                        "scene": "内网工单查询工具偷懒直接复用了后台业务的主库管理员连接池，只在装饰器里写了一句 `readOnlyHint=True`。",
                        "before": "安全演练时红队往工单正文里塞了段诱导提示词，结合动态查询漏洞试探到了管理员连接权限，直接触发高危写操作告警。",
                        "after": "专门给 MCP 读工具建了只有 `SELECT` 权限的 `readonly_role` 账号，并给所有报错接管成脱敏 `ToolError`。",
                        "result": "就算外部千方百计诱导，数据库物理层面一巴掌拍回拒绝任何写入，彻底杜绝删库隐患。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "FastMCP",
                        "repo_or_url": "https://github.com/PrefectHQ/fastmcp",
                        "problem": "AI 调公司接口常常一激动就传个 `limit=100000` 把库卡死，或者遇报错收到一页乱七八糟的技术堆栈原地发懵。",
                        "solution": "借助 FastMCP + `Field(ge=1, le=50)` 锁死数量上限，并且抓到异常统统包装成 `ToolError('请检查 t_ 开头的租户 ID')` 帮 AI 自愈。",
                        "takeaway": "好工具就像自带说明书的限位保险柜：不该拿的尺寸卡死，错了温柔指路让 AI 自己改好。",
                    },
                    {
                        "name": "MCP Python SDK",
                        "repo_or_url": "https://github.com/modelcontextprotocol/python-sdk",
                        "problem": "很多人搞不清本地 `stdio` 和团队共享传输的差异，顺手加几行 `print()` 就把整套 JSON-RPC 通信打崩。",
                        "solution": "严格按官方规范把日志统统打到 `sys.stderr`，单机本地走 `stdio`，给全团队共享则切到带鉴权的 Streamable HTTP。",
                        "takeaway": "在 `stdio` 下把 `stdout` 当成严禁乱讲话的高压电报线，要打日记全往 `sys.stderr` 里倒。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "想把公司查库、查工单、看日志的能力做成一套标准积木，同时喂给 IDE 和好几个内部 Agent 用",
                        "需要在工具网关统一收口参数上限、身份审计和敏感字段脱敏",
                        "希望内部业务接口的迭代和具体用哪家大模型彻底解耦，各自独立发版",
                    ],
                    "avoid_when": [
                        "只给当前这一个接口私用的小工具函数（直接普通 Python 函数调用更省事，别硬套一层 MCP）",
                        "高并发毫秒级微服务之间大批量同步数据库流水",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "加上 `readOnlyHint=True` 就安心共用读写主库管理员连接",
                        "good": "Hint 仅作客户端提示，服务端物理绑定只有 `SELECT` 权限的只读 DB 账号",
                        "why": "贴纸只是给界面看的提示词，黑客或注入提示词完全无视它，真防写必须靠数据库账号权限锁死。",
                    },
                    {
                        "bad": "在 `stdio` 工具里随手用 `print()` 调试，或把原始数据库堆栈吐给大模型",
                        "good": "全库禁用 `print()` 日志走 `sys.stderr`，异常一律包装成脱敏 `ToolError`",
                        "why": "任何 `print()` 都会撕裂 `stdout` 的 JSON 报文致断线；原始报错栈则会泄露内网密码与表名。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先给你所有查询工具的列表条数、天数跨度加好 `Field` 死上限（如最多查 50 条）。",
                        "检查项目里有没有偷写的 `print()`，一律删掉换成输出到 `sys.stderr` 的 `logging`。",
                        "把数据库和接口异常统一包一层：详细栈打进后端日志，只抛给模型一句干净的 `ToolError`。",
                        "把读工具和写工具的数据库连接池彻底拆分，读工具物理绑死只读角色。",
                    ],
                    "prompt_title": "一键复制：让 AI 写出防删库、不断线、能自纠的 FastMCP 服务",
                    "prompt_template": _block(r"""
                        请用 FastMCP 帮我写一个供团队内部使用的安全 MCP 工具服务，严格守住这 4 条规范：
                        1. 所有查询参数必须使用 `Annotated[int, Field(ge=1, le=50)]` 或正则前缀卡死上限，防止大模型一把拉取几十万行拖垮数据库。
                        2. 全项目严禁出现任何向 stdout 输出的 `print()`，把 Python `logging` 强制绑定到 `sys.stderr` 上。
                        3. 捕获内部 DB/HTTP 异常转成 `fastmcp.exceptions.ToolError("脱敏且能引导改对参数的提示")`，严禁把连接串、内网 IP、SQL 原文或栈追踪吐给模型。
                        4. 在写上 `ToolAnnotations(readOnlyHint=True)` 的同时，注明并接入独立的只读数据库角色连接池实现物理隔离。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 给 AI 递工具先装好限位器：死卡数量与脱敏纠错

                内网接口做成 **MCP 工具**后，模型常乱传 `limit=500000` 拖垮数据库。必须用 **`Field(ge=1, le=50)` 卡死数量上限**；查无此单或超时时，严禁把内网 IP 和报错栈吐给 AI，而要转成 **`ToolError` 温和指路**，教它改好重试！

                ### 2. 贴纸防不住小偷：readOnlyHint 绝不等于真只读

                很多同学在工具上标了个 `readOnlyHint=True`，就以为万事大吉共用管理员主库连接。记住：**Annotation 只是给客户端弹窗看的贴纸**，防不住提示词注入诱导执行删改操作！想要真正防删库，必须在服务端给读工具**物理绑定只有 SELECT 权限的真只读数据库账号**。

                ### 3. 本地调试头号杀手：绝不往 stdout 里打 print()

                用本地 `stdio` 模式连 IDE 调试时，有个极坑的玄学报错：**顺手加一句 `print()` 看进度，结果刚连上就报 JSON 解析失败断开**。因为 `stdio` 把 `stdout` 当专有 JSON-RPC 管道，**所有日志必须统一写往 `sys.stderr`**！
            """),
            "code_examples": [
                {
                    "title": "对照看看：带数量限位、ToolError 温柔指路与纯净管道的 MCP 写法",
                    "language": "python",
                    "code": _block(r"""
                        import logging
                        import sys
                        from typing import Annotated

                        from fastmcp import FastMCP
                        from fastmcp.exceptions import ToolError
                        from mcp.types import ToolAnnotations
                        from pydantic import Field

                        # 铁律：stdio 模式下所有日志统统改走 sys.stderr，绝不能污染 stdout
                        logging.basicConfig(stream=sys.stderr, level=logging.INFO)
                        logger = logging.getLogger("internal-mcp")
                        mcp = FastMCP("order-readonly-mcp")


                        @mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=False))
                        async def query_recent_orders(
                            tenant_id: Annotated[str, Field(pattern=r"^t_[a-z0-9]{4,20}$", description="租户 ID")],
                            limit: Annotated[int, Field(ge=1, le=50, description="每次最多查 50 条")] = 10,
                        ) -> dict[str, object]:
                            '''使用物理只读数据库角色安全查询租户近期工单摘要。'''
                            logger.info("query_recent_orders tenant=%s limit=%d", tenant_id, limit)
                            try:
                                # 生产环境下这里必须连物理只读数据库池，绝不靠 readOnlyHint 挡破坏
                                if tenant_id == "t_missing":
                                    raise LookupError("no_such_tenant")
                                return {"tenant_id": tenant_id, "limit": limit, "items": []}
                            except LookupError as exc:
                                # 只回安全可读提示，引导大模型自己改对 t_ 开头的 ID 重试
                                raise ToolError("未找到该租户，请核对 t_ 开头的租户 ID 后重试。") from exc
                            except Exception as exc:
                                logger.exception("unexpected query error")
                                raise ToolError("内部查询暂时不可用，请稍后重试。") from exc
                    """),
                    "explanation": "logging 绑定 stderr 护住了通讯管子；Field 死卡了租户正则和每次最多查 50 条；内部出错时真实报错留给运维日志，发给 AI 的只有安全干净的自愈提示。",
                }
            ],
            "hands_on_task": {
                "title": "打包一个抗住“乱填大数字 + stdout 扫描”的企业内部 MCP 工具",
                "goal": "确认无论怎么传越界参数或遇到数据库异常，管道绝不断线、信息零泄露且模型能自己改对。",
                "deliverable": "带参数封顶限制、ToolError 提示与无 `print()` 检查的 FastMCP 工具代码。",
                "checklist": [
                    "全局搜一遍确认整个 MCP 目录没有任何 `print()`，所有日志均指向 `sys.stderr`",
                    "故意传入 `limit=999` 或错误格式 ID 时被拦截并返回可读提示",
                    "模拟内部数据库异常时只收到干净 `ToolError`，返回字眼里不含表名、连接串和堆栈",
                ],
            },
            "resources": [
                {
                    "title": "FastMCP 官方文档",
                    "url": "https://gofastmcp.com/",
                    "type": "docs",
                    "note": "覆盖工具注册、ToolError 异常处理、中间件和权限控制的最全中文友好指南。",
                },
                {
                    "title": "FastMCP GitHub 仓库",
                    "url": "https://github.com/PrefectHQ/fastmcp",
                    "type": "repo",
                    "note": "目前 Python 生态里用得最顺手的开源 MCP 开发框架。",
                },
                {
                    "title": "MCP Python SDK 官方仓库",
                    "url": "https://github.com/modelcontextprotocol/python-sdk",
                    "type": "repo",
                    "note": "官方底层协议库，用来理解 stdio 管道和 Streamable HTTP 服务端通信。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "小刘写完本地 `stdio` 模式的 MCP 工具后，顺手在函数里加了句 `print('查完了')` 方便看进度，结果连上 IDE 瞬间报 JSON 解析失败断连。原因是？",
                    "options": [
                        "Python 规定异步函数里不能写 print",
                        "FastMCP 禁止代码注释里出现中文",
                        "`stdio` 靠 `stdout` 这根专有管道传 JSON-RPC 报文，任何 `print()` 都会混进去把格式炸碎导致断线",
                        "MCP 客户端强行要求必须同时开启网页端口",
                    ],
                    "correct_index": 2,
                    "explanation": "本地 `stdio` 模式把 `stdout` 当作纯正的 JSON-RPC 协议对讲线，调试输出和日志一律必须导去 `sys.stderr`。",
                },
                {
                    "question": "一个查库存工具明明写好了 `ToolAnnotations(readOnlyHint=True)`，但因为底层连接池偷懒沿用了管理员账号，依然在安全演练中被诱导改坏了数据。教训是什么？",
                    "options": [
                        "把 `readOnlyHint` 改成 `False` 就能防止被改",
                        "应该在工具说明里多加几遍“严禁执行 DELETE 哦”",
                        "必须把数据库改存成纯静态 TXT 文件",
                        "`readOnlyHint` 只是给前端界面看的一张提示贴纸，真防删库必须靠服务端接入物理只读数据库账号",
                    ],
                    "correct_index": 3,
                    "explanation": "前端提示标注绝不等于后端安全控制，数据隔离和只读防线必须在数据库账号权限这一层锁死。",
                },
                {
                    "question": "当 MCP 工具查内网数据库突然超时或者查不到某个 SKU 时，怎么处理报错最既保安全又能让 AI 自己接得住？",
                    "options": [
                        "把完整 Python 报错栈、内网 IP 和 SQL 原文全封不动甩给大模型",
                        "把详细堆栈打到 `sys.stderr` 留给自己查，给模型抛出不带敏感细节、但说明了怎么改参数的 `ToolError`",
                        "假装没事发生，随便编一个 `{'stock': 100}` 骗过模型往下跑",
                        "直接调 `sys.exit(1)` 把整个进程关掉",
                    ],
                    "correct_index": 1,
                    "explanation": "`ToolError` 既防止内网机密随着报错漏给模型和用户，又能给 AI 指明纠正方向让它自己改参数重来。",
                },
            ],
        },
        {
            "id": "be-07-prod-ops",
            "title": "上线追踪监控与部署",
            "subtitle": "给 AI 服务装上黑匣子、按字数走的防爆电表，再穿上防爆隔离服（非 root 容器）稳稳上线",
            "stage": "L3 · 编排、工具与上线治理",
            "stage_order": 3,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["Langfuse", "Arize Phoenix", "TPM 限流", "Docker", "uv"],
            "prerequisites": ["be-04-enterprise-rag"],
            "branch_outcome": "终局：上线带权限与监控的企业 RAG",
            "summary": (
                "线上出了故障只会跟同事说“你再刷新重跑试试”，基本等于闭着眼睛开夜车。"
                "这节课用“黑匣子 + 按字数电表 + 防爆工作服”三个比喻，带你补齐生产可观测性、双维防爆限流与安全容器打包。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "给在线 AI 飞机装黑匣子、给每个项目挂电表，再穿上防爆隔离服上生产",
                    "metaphor": (
                        "没监控追踪直接上线，就像开飞机不装黑匣子，一被用户吐槽“变慢还胡说”只能两眼一抹黑靠猜；"
                        "只限“每分钟最多进 20 个请求”不管吃了多少字（只控 RPM 不控 TPM），就像按人头收电费——进来一个人扛着十台大功率电炉照样烧断全楼总闸！"
                        "而且别忘了：短跑批脚本飞完落地前必须按一下“上传按钮”（`flush()`），不然黑匣子里的最后记录随进程直接清空丢光！"
                    ),
                    "pain_point": (
                        "定时任务跑通了却一条追踪记录也没传上来；只限请求次数没限字数，被人塞十万字大文档三分钟刷爆全公司额度。"
                    ),
                },
                "glossary": [
                    {
                        "term": "全链路 Trace（黑匣子）",
                        "plain": "把用户这次提问经过了哪几步（检索几秒、重排几秒、模型花多少钱、最后吐了啥）串成一条完整录像带。",
                        "analogy": "就像飞机上的黑匣子或快递包裹物流轨迹，哪一站堵车延误、哪一环节掉包一查到底。",
                    },
                    {
                        "term": "flush() 冲刷队列",
                        "plain": "追踪工具为了不拖慢正常业务，会先把日志攒在内存小车里异步往外发；短脚本退出前必须喊它一句发净才能关门。",
                        "analogy": "店打烊锁门前一定要看看传送带上的最后一箱货是不是已经搬上卡车了，不然直接锁门拉电闸全丢光。",
                    },
                    {
                        "term": "RPM + TPM 双维限流",
                        "plain": "不仅限制每分钟能来几次请求（RPM），更要死卡每分钟允许吃掉多少字数预算（TPM）。",
                        "analogy": "自助餐厅不仅限制每人每次拿几个盘子（RPM），更限制每次最多拿几斤牛排（TPM），防止一个大盘装走整头牛。",
                    },
                    {
                        "term": "多阶段 uv --frozen 非 root 镜像",
                        "plain": "先在编译隔间用锁死清单装好环境，只把成品搬进纯净运行容器，且不用 root 最高权限跑服务。",
                        "analogy": "盖房子用的脚手架、电焊机全留在工地，住人时只搬进精装成品，而且管家只拿普通门卡不带万能钥匙。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：为什么脚本跑完监控白板一片？只限请求次数怎么还是烧爆卡？",
                    "subtitle": "切换两种做法，看后台是如何一步步踩坑或稳妥通关的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "定时脚本跑通了，监控面板却空空如也",
                            "input_prompt": "凌晨跑一次的周报汇总脚本接入 Langfuse 记录 Trace",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "黑匣子全丢",
                                "steps": [
                                    {"label": "第1步执行完", "detail": "脚本正常调完大模型生成周报，记录还在 SDK 后台队列", "state": "warn"},
                                    {"label": "第2步秒退出", "detail": "main() 函数结束直接 exit(0)，根本没调 flush()", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "后台异步上报线程被瞬间强杀，监控看板一条不剩", "state": "fail"},
                                ],
                                "outcome": "跑了一个礼拜发现监控台一直是空的，出了慢查或者幻觉事故还是两眼一抹黑无据可查。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "100% 落盘",
                                "steps": [
                                    {"label": "第1步打标签", "detail": "给 Trace 绑死 user_id、project 与检索/模型分段 Span", "state": "ok"},
                                    {"label": "第2步兜底冲", "detail": "用 try...finally 确保任何退出路径都显式执行 flush()", "state": "ok"},
                                    {"label": "第3步完美留档", "detail": "队列清空再关进程，后台每一步耗时与账单一目了然", "state": "ok"},
                                ],
                                "outcome": "无论是长服务还是 3 秒钟跑完的小批处理脚本，每次调用的花费、检索文档和耗时全数稳稳留证。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "只限每分钟 20 次请求，3 分钟照样刷光额度",
                            "input_prompt": "合作项目每分钟只发 10 次请求，但每次请求塞进 10 万字大文档",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "账单打穿",
                                "steps": [
                                    {"label": "第1步只卡次", "detail": "网关看到 10 RPM < 20 RPM 上限，直接开绿灯放行", "state": "warn"},
                                    {"label": "第2步吃巨量", "detail": "每次塞 10 万字加长输出，10 次干掉上百万 Token", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "3 分钟烧穿全公司 TPM 总限额，引发全司所有接口被封", "state": "fail"},
                                ],
                                "outcome": "一个项目的批量脚本拖垮整家公司的上游 API 额度，其他核心线上业务全部跟着停摆报 429。",
                            },
                            "good": {
                                "title": "稳妥架构护栏",
                                "badge": "预算控死",
                                "steps": [
                                    {"label": "第1步双指标", "detail": "DualQuotaGuard 进门同时核对请求次数 RPM 与估算 TPM", "state": "ok"},
                                    {"label": "第2步拦截超", "detail": "发现单次上下文瞬间越过该项目分钟 TPM 预算，礼貌拒绝", "state": "ok"},
                                    {"label": "第3步安全跑", "detail": "其余正常项目丝毫不受干扰，容器以非 root 隔离运行", "state": "ok"},
                                ],
                                "outcome": "不管对方是发高频短问还是低频超长文，预算和机器安全都被稳稳罩在安全网内。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：进门双限流 + 全程黑匣子 + 非 root 安全交付",
                    "caption": "进门先卡死次数和 Token 预算，途中逐段记账并确保退出前 flush 传净，最终靠锁定依赖的非 root 容器稳妥跑在线上。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 进门核查次数（RPM）与字数预算（TPM）"] -->|"预算充足放行"| B["② 全程记下检索、重排与模型 Span"]
                          B --> C["③ 按 user_id 和项目结算本次开销"]
                          C -->|"任务收尾或停机前"| D["④ 显式调用 flush() 传净黑匣子日志"]
                          D --> E["⑤ uv 冻结依赖 + 非 root 容器稳稳跑在线上"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "明明限死了每分钟最多 20 次请求，结果 3 分钟烧光公司一天的钱",
                        "scene": "后台只配了经典的“每分钟 20 RPM”防刷限流，以为稳如泰山了。",
                        "before": "测试同事用脚手架批量丢了十几份 300 页的长合同进去总结，每次请求体积巨大，没超过 20 次就把上游公司总账户 TPM 打爆触发全线限流。",
                        "after": "网关改成“RPM + TPM 双限流守卫”，发往上游前先按字数预估 Token 扣除项目分钟额度，超额即拦下提示。",
                        "result": "单个项目跑批再也拖不垮公司总账户，各项目每月花了多少钱一清二楚。",
                    },
                    {
                        "title": "凌晨跑完的批处理脚本面板永远空白，查一周才发现少了一行 flush()",
                        "scene": "研发写了一个每晚 2 点跑一次的自动化日报脚本并接上 Langfuse，白天去查结果怎么都找不着日志。",
                        "before": "脚本运行 1.5 秒就走完结束了，Langfuse 后台异步发送线程还没来得及把数据传出进程，整个进程就关机把内存清空了。",
                        "after": "用 `try ... finally` 包裹整个主函数，结束时不管成功报错必调一次 `langfuse.flush()`。",
                        "result": "当天晚上所有 200 篇摘要的耗时、原文与花费全数完好呈现在监控看板上。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Langfuse",
                        "repo_or_url": "https://github.com/langfuse/langfuse",
                        "problem": "用户只知道抱怨“今天怎么又变慢又胡说”，研发完全不知道是查库卡住、切片偏了还是哪家模型变慢。",
                        "solution": "接入 Langfuse 给每次对话生成一条完整 Trace，拆分检索/重排/模型步骤打上 `user_id` 和项目标签，并在脚本结束或停机时调 `flush()`。",
                        "takeaway": "把检索原文、步骤耗时和费用全穿在一条线上，排错时间从半天缩到两分钟。",
                    },
                    {
                        "name": "Arize Phoenix",
                        "repo_or_url": "https://github.com/Arize-ai/phoenix",
                        "problem": "涉密部门或者内网项目压根不允许把提示词和用户文档片段上传到公网 SaaS 追踪平台。",
                        "solution": "在内网服务器上用开源的 Arize Phoenix 私有化部署，基于通用 OpenTelemetry 标准收集全套追踪录像和评估质量。",
                        "takeaway": "数据不出内网也能享受开箱即用的黑匣子回放，还完全不会被某一家监控平台锁死。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "只要流程超过两步（比如查知识库 + 总结），想要一眼看穿哪一步最慢或哪里产生幻觉",
                        "需要按部门、客户或项目分别算清 AI 花了多少钱，并守住月度 TPM 预算线",
                        "准备把项目打包成正式 Docker 镜像丢到公司测试环境或生产服务器上跑",
                    ],
                    "avoid_when": [
                        "把还没打码脱敏的身份证号、密码或秘钥直接原封不动录进公开追踪日志里",
                        "只在自己电脑上敲着玩一次的 10 行临时实验代码",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "定时任务或 CLI 脚本跑完直接退出，忘调 `flush()`",
                        "good": "所有短脚本退出前和 FastAPI 停机钩子里，显式调用 `flush()` 或 `shutdown()`",
                        "why": "后台都是异步攒批往外发日志，进程直接退出等于一巴掌拍翻还没发车的日志货车。",
                    },
                    {
                        "bad": "只限制每分钟请求次数 RPM，或者 Docker 容器直接用 root 权限裸奔",
                        "good": "RPM + TPM 双维度限制防长文刷爆，两阶段 `uv --frozen` 切非 root 运行",
                        "why": "20 次 10 万字长文照样秒爆账户预算；而 root 容器一旦被攻破就等于交出宿主机最高控制权。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "在网关入口加上追踪上下文，强制带齐 `user_id` 和 `project` 方便月底拉账单。",
                        "实现 `DualQuotaGuard` 进门同时校验请求次数（RPM）和预估字数开销（TPM）。",
                        "全仓库搜查所有短脚本和 FastAPI `lifespan` 停机处，补齐 `flush()` / `shutdown()`。",
                        "让 AI 按“两阶段构建 + `uv sync --frozen --no-dev` + 非 root `appuser`”写出正式 Dockerfile。",
                    ],
                    "prompt_title": "一键复制：让 AI 补全监控防丢、双限流与安全 Docker 打包配置",
                    "prompt_template": _block(r"""
                        请帮我的 AI 后台服务补齐正式上线前的监控、预算控制与容器部署三件套：
                        1. 监控防丢：接入 Langfuse（或 OpenTelemetry + Phoenix），把检索和调模型拆成清晰 Span 并挂上 `user_id`、`project` 标签；在定时任务和 FastAPI `lifespan` 结束路径务必强制调用 `flush()` / `shutdown()` 确保追踪零丢失。
                        2. 双重限流：实现带估算 Token 检查的 `DualQuotaGuard`（同时管住 RPM 次数与 TPM 字数预算），拦截塞超大文本打爆全公司额度的行为。
                        3. 安全打包：输出两阶段 `Dockerfile`，编译期运行 `uv sync --frozen --no-dev` 锁死依赖，运行期只复制成品并切换非 root `USER appuser` 启动，同时带上 `--timeout-graceful-shutdown 30` 排空正在吐字的流式连接。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 给 AI 服务装黑匣子：出事不再靠“重跑试试”

                用户吐槽“变慢还胡说”却没监控，就只能两眼一抹黑靠猜。用 **Langfuse** 或私有 **Arize Phoenix** 把检索和模型全串成 **Trace**，挂上 `user_id` 与项目算账；注意**短脚本或停机前必调 `flush()`**，不然异步日志车来不及发就被杀光！

                ### 2. 双重电表防烧穿：光管请求次数不管用，还得卡字数

                不少网关只卡“每分钟 20 次请求（RPM）”，照样三分钟烧光全公司额度！因为大模型的**计费大头是 Token 数量而非次数**——每次塞十万字长文，20 次就能吃掉数百万 Token。上线必须配 **RPM + TPM 双维限流**，超预算当场拦下！

                ### 3. 穿上防爆服上生产：锁死依赖与非 root 容器交付

                打镜像别拿 root 跑 `pip install`，又臃肿又不安全。标准姿势是**两阶段 Dockerfile**：构建期用 **`uv sync --frozen --no-dev` 锁死依赖**，运行期只带成品并**切到非 root 的 `appuser`**，再配好 30 秒优雅停机排空连接！
            """),
            "code_examples": [
                {
                    "title": "对照看看：RPM+TPM 双限流守卫与防丢追踪的 flush() 封装",
                    "language": "python",
                    "code": _block(r"""
                        from contextlib import contextmanager
                        from typing import Iterator


                        class QuotaExceededError(RuntimeError):
                            pass


                        class DualQuotaGuard:
                            '''进门同时查 RPM（请求次数）与 TPM（Token 预算），防止少量长文直接打爆全公司额度。'''

                            def __init__(self, max_rpm: int, max_tpm: int) -> None:
                                self.max_rpm = max_rpm
                                self.max_tpm = max_tpm
                                self.used_req = 0
                                self.used_tokens = 0

                            def reserve(self, estimated_tokens: int) -> None:
                                if self.used_req + 1 > self.max_rpm:
                                    raise QuotaExceededError("超出每分钟请求次数上限 (RPM)")
                                if self.used_tokens + estimated_tokens > self.max_tpm:
                                    raise QuotaExceededError("超出每分钟 Token 预算上限 (TPM)")
                                self.used_req += 1
                                self.used_tokens += estimated_tokens


                        @contextmanager
                        def tracked_batch_job(tracer: object) -> Iterator[None]:
                            try:
                                yield
                            finally:
                                # 核心防丢动作：短任务或容器退出前务必冲刷队列，不然刚跑的追踪全随进程消失
                                flush_fn = getattr(tracer, "flush", None)
                                if callable(flush_fn):
                                    flush_fn()
                    """),
                    "explanation": "DualQuotaGuard 从源头挡住拿超长文本刷爆额度的漏网之鱼；tracked_batch_job 用 finally 保底，确保短脚本就算半路抛错也能在退出前把记录冲刷上报完。",
                }
            ],
            "hands_on_task": {
                "title": "完成上线前三件套验收：黑匣子不丢日志、TPM 拦得住、镜像非 root",
                "goal": "确认短脚本追踪一条不丢，超长文攻击稳稳被 TPM 预算拦下，且容器内部不是 root。",
                "deliverable": "TPM 双限流单测、含 `flush()` 的脚本模板及非 root 多阶段 Dockerfile。",
                "checklist": [
                    "在 1 秒结束的短脚本退出时验证加了 `flush()` 后，后台能稳定看到完整 Trace",
                    "模拟只发极少次请求但每次塞超长文本，验证 DualQuotaGuard 按 TPM 精准拒绝",
                    "用 `uv sync --frozen --no-dev` 打出镜像起起来后，进容器跑 `whoami` 不是 root",
                ],
            },
            "resources": [
                {
                    "title": "Langfuse 官方文档（Tracing 与成本统计）",
                    "url": "https://langfuse.com/docs",
                    "type": "docs",
                    "note": "了解怎么把查库/模型动作串成 Trace、怎么按人算钱以及 flush() 的关键用法。",
                },
                {
                    "title": "Langfuse GitHub 仓库",
                    "url": "https://github.com/langfuse/langfuse",
                    "type": "repo",
                    "note": "目前最火的开源 LLM 追踪观察、提示词管理与效果评估平台。",
                },
                {
                    "title": "Arize Phoenix GitHub 仓库",
                    "url": "https://github.com/Arize-ai/phoenix",
                    "type": "repo",
                    "note": "支持内网私有部署、基于 OpenTelemetry 标准的开源追踪与 RAG 质量排查利器。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "小王写了一个每天凌晨运行一次的日报生成定时脚本并接入了 Langfuse，结果脚本明明正常跑完了，监控后台却一条记录也没有！最应该先查哪里？",
                    "options": [
                        "脚本跑完立刻退出进程，忘了在最后显式调 `langfuse.flush()`，后台异步上报线程来不及发车就被杀了",
                        "Langfuse 只能在白天工作时间接收数据",
                        "脚本里没有安装 Docker Compose",
                        "定时脚本没有加上流式响应头",
                    ],
                    "correct_index": 0,
                    "explanation": "可观测 SDK 通常走后台异步批量上报以防拖慢业务，像定时脚本这种短命进程退出前必须显式调 `flush()` 等它发净。",
                },
                {
                    "question": "网关对合作方严格限制了“每分钟最多发 20 次请求（20 RPM）”，但对方还是在三分钟内就把公司一天的模型预算耗光了！这是怎么钻的空子？",
                    "options": [
                        "uv.lock 锁住了老版本依赖",
                        "OpenAI 严格模式禁用了默认值",
                        "连接池复用了同一条网络连接",
                        "只卡了请求次数（RPM）没卡字数预算（TPM），对方每次塞十万字超长上下文，20 次就耗掉数百万 Token",
                    ],
                    "correct_index": 3,
                    "explanation": "AI 算力和账单的核心计量单位是 Token 而不是次数，必须 RPM 与 TPM 双限流一起上。",
                },
                {
                    "question": "准备把 Python AI 网关打包成正式 Docker 镜像上线时，哪套打包和启动方式最稳妥安全？",
                    "options": [
                        "单阶段镜像里直接拿 root 身份跑 `pip install -r requirements.txt`",
                        "把装有密钥的本地 `.env` 文件和 `.git` 直接一块打进镜像里方便调试",
                        "用两阶段构建：先跑 `uv sync --frozen --no-dev` 锁死依赖，运行期只拷成品并用非 `root` 用户启动",
                        "把 `--workers` 一口气设成 64 榨干机器",
                    ],
                    "correct_index": 2,
                    "explanation": "两阶段构建配 `uv --frozen` 既轻巧又保证环境百分百一致，切换非 root 用户更是容器安全上线的基本底线。",
                },
            ],
        },
    ],
}
