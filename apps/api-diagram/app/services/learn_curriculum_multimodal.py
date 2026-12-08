"""Visual-first multimodal AI engineering curriculum: Multimodal & Real-Time AV.

Exports ``PATH_MULTIMODAL_AI_APP`` for the ``multimodal`` track (8-node DAG),
covering VLM document parsing with bbox grounding, streaming/VAD concurrent ASR,
keyframe video RAG, full-duplex Live Voice barge-in, edge-cloud vision coaching,
consistent media generation, ASR-calibrated narration directing, and Three-Live
sandboxed 3D/AR delivery.
"""

from __future__ import annotations

from textwrap import dedent
from typing import Any

__all__ = ["PATH_MULTIMODAL_AI_APP"]


def _block(text: str) -> str:
    """Normalize indentation and outer whitespace for multi-line text and snippets."""
    return dedent(text).strip()


PATH_MULTIMODAL_AI_APP: dict[str, Any] = {
    "id": "multimodal-ai-app",
    "title": "多模态与实时音视频",
    "subtitle": "打通视觉文档抽取、并发音频转写、跨模态检索、低延迟语音对话与导演级音画合成",
    "track": "multimodal",
    "level": "多模态 / 实时交互实战",
    "estimated_hours": 9,
    "tags": ["VLM", "ASR", "Live API", "WebRTC", "MediaPipe", "Consistent Gen", "FFmpeg", "Three-Live"],
    "accent_color": "#ea580c",
    "summary": (
        "面向想走出纯文本聊天框的 AI 应用工程师。真实业务里满是扫描报销单、长会议录像、多镜头视频与随时抢话的语音交互。"
        "本路径用工程实践带你打通复杂文档看懂定位、长音视频不卡死切转、跨模态秒级跳帧检索、全双工语音打断控制，再到端云视觉协同与导演级音画对齐成片。"
    ),
    "nodes": [
        {
            "id": "mm-01-vision-doc-parse",
            "title": "视觉理解与复杂文档解析",
            "subtitle": "告别糊图硬猜和“108 变 180”幻觉：用 DPI 预算切片 + 结构化红框锚定让每笔数字可溯源",
            "stage": "L1 · 视觉与长媒体感知",
            "stage_order": 1,
            "difficulty": "beginner",
            "estimated_minutes": 40,
            "tags": ["VLM", "DPI 切片", "BBox Grounding", "PDF 解析", "Token 预算"],
            "prerequisites": [],
            "summary": (
                "把扫描件和复杂报表塞给 AI 时，72 DPI 糊图会让模型把 108.00 瞎看成 180.00，400 DPI 整本硬塞又瞬间烧爆上下文和账单。"
                "这节课用“档案识别工作室”的比喻，教你把切片清晰度、Token 预算与几何红框坐标锚定跑成一条零幻觉流水线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "先拿合适倍率的放大镜切页，再要求录单员在原图画红框指认出处，否则拒收",
                    "metaphor": (
                        "让视觉大模型读复杂扫描件，就像请档案室的验单员核对泛黄报销单：直接递一张缩略图过去，他连小数点和表头斜线都糊成一团，"
                        "看不清就开始凭感觉猜数字；但若每一页都冲洗成超巨幅海报整箱推进去，桌子瞬间堆满根本看不过来。正确做法是先用 150~200 DPI 的灯箱按页切好、"
                        "密集小表格局部放大，再要求每填出一个字段，必须在扫描件原图上画出几何红框（BBox）指明出处。"
                    ),
                    "pain_point": (
                        "老式纯文本 OCR 一遇到合并单元格、跨栏或手写批注就彻底错行；而直接塞图给 VLM 时要么因为分辨率太低把数字读错、"
                        "要么因为没有坐标锚点，模型顺口编出一行原文里根本不存在的“合计金额”，财务对账完全查无此数。"
                    ),
                },
                "glossary": [
                    {
                        "term": "DPI 切片与 Token 预算",
                        "plain": "把 PDF 每页按 150~200 DPI 渲染成标准图像分块，按预设视觉 Token 上限控制每批页数与局部高分裁剪。",
                        "analogy": "就像寄清晰证件照去审核：既不用模糊的 1 寸小头像让人猜，也不必传 200MB 原片堵死邮箱。",
                    },
                    {
                        "term": "VLM 结构化抽取",
                        "plain": "让视觉语言模型直接看着图片输出符合 Pydantic Schema 的 JSON 行项，保留表格行列与图文关系。",
                        "analogy": "不像传统 OCR 先抄成散乱草稿再猜谁归谁，而是看一眼原件直接填入固定格子的记账单。",
                    },
                    {
                        "term": "版面坐标锚定（BBox Grounding）",
                        "plain": "要求模型返回抽取字段的同时输出归一化坐标框 `[ymin, xmin, ymax, xmax]`（0~1000），供前端回看高亮。",
                        "analogy": "就像考卷里要求每道阅读理解答案旁边必须写上“出自第 2 页第 4 段红框内”，杜绝口头胡编。",
                    },
                    {
                        "term": "坐标越界与空框兜底",
                        "plain": "程序自动校验返回的坐标是否合法、面积是否过小或越界，无合法坐标框的关键金额一律标为待人工复核。",
                        "analogy": "财务盖章前的机械检查尺：交上来的台账没附出处坐标尺子的，直接退回标注“待核查”不准自动入账。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：解析 40 页带表格扫描件，“糊图硬塞”和“预算切片 + 坐标锚定”差在哪？",
                    "subtitle": "切换两种跑法，观察小数点幻觉与账单爆炸是怎么发生或被拦住的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "密集财务报销表识别数字",
                            "input_prompt": "识别 1 张扫描发票里手写批注与密集小字明细表，抽取每项单价与金额。",
                            "bad": {
                                "title": "踩坑裸奔做法：低清缩略图直接问",
                                "badge": "数字幻觉",
                                "steps": [
                                    {"label": "第1步缩略输入", "detail": "整页压成 600px 宽缩略图直接塞进 VLM 对话框", "state": "warn"},
                                    {"label": "第2步裸吐文本", "detail": "只让模型“输出所有金额”，不要求 Schema 与框坐标", "state": "warn"},
                                    {"label": "第3步对账翻车", "detail": "把 108.00 看成 180.00，还脑补出一行不存在的服务费", "state": "fail"},
                                ],
                                "outcome": "财务拿到假数字无法在原图定位核查，只能一张张人肉重核。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：合适 DPI + BBox 锚定",
                                "badge": "精准可溯源",
                                "steps": [
                                    {"label": "第1步灯箱切页", "detail": "按 180 DPI 渲染整页，表格密集区自动切出 2 倍放大局部片", "state": "ok"},
                                    {"label": "第2步带框抽表", "detail": "强制按 JSON Schema 输出字段并附 `[ymin, xmin, ymax, xmax]`", "state": "ok"},
                                    {"label": "第3步验框落库", "detail": "校验坐标合法，点击台账金额直接在原图亮出红框溯源", "state": "ok"},
                                ],
                                "outcome": "关键金额准确率突破 99%，人工抽检只需点一下数字即可秒核原图区域。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "60 页招标书批量抽取关键条款",
                            "input_prompt": "客户上传 60 页扫描版 PDF，需要抽取报价汇总表与违约条款。",
                            "bad": {
                                "title": "踩坑裸奔做法：全本 400 DPI 硬塞",
                                "badge": "Token 炸裂",
                                "steps": [
                                    {"label": "第1步暴力转图", "detail": "60 页全按 400 DPI 渲染成巨型图片准备一次提交", "state": "warn"},
                                    {"label": "第2步单批超限", "detail": "单次视觉 Token 飙破上限，接口直接报 400 拒绝", "state": "warn"},
                                    {"label": "第3步漏页截断", "detail": "强行压缩后半本细节全糊，违约赔付比例整段漏抽", "state": "fail"},
                                ],
                                "outcome": "费用狂飙数倍却只拿到半残报告，漏掉关键赔付条款酿成合同风险。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：目录粗筛 + 预算分批",
                                "badge": "省钱不漏页",
                                "steps": [
                                    {"label": "第1步低分粗筛", "detail": "先用 96 DPI 快速定位目录与含报价表格的目标页码", "state": "ok"},
                                    {"label": "第2步预算精抽", "detail": "仅对命中 8 页按 180 DPI 分批精抽，严格卡死单批 Token 预算", "state": "ok"},
                                    {"label": "第3步页码回链", "detail": "汇总 JSON 时保留每条条款的 `page + bbox` 双重定位锚点", "state": "ok"},
                                ],
                                "outcome": "耗时与 Token 成本砍掉 75%，核心表格与条款 100% 完整落库且可跳页回看。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：从扫描 PDF 到可点击溯源台账的安全流水线",
                    "caption": "先按预算分级渲染控制分辨率，再通过结构化 Schema 与 BBox 坐标双重校验拦截视觉幻觉。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 收到 PDF 或扫描件"] --> B["② 低分粗筛页码与版面区域"]
                          B --> C["③ 按 Token 预算 180 DPI 切片/局部放大"]
                          C --> D["④ VLM 结构化抽取 + BBox 坐标输出"]
                          D --> E{"⑤ 坐标合法且数值校验通过?"}
                          E -->|"通过"| F["⑥ 落库台账：点击数字高亮原图红框"]
                          E -->|"越界或无框"| G["⑦ 标灰转人工复核，禁止自动入账"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "报销审核系统总把小数点看错，加上 BBox 锚定与局部切片后准确率飙到 99%",
                        "scene": "企业差旅报销系统每天处理上千张手机歪拍的增值税发票与行程单，之前直接把前端压缩缩略图发给多模态模型。",
                        "before": "缩略图里的“108.00”与“180.00”经常识别串号，模型偶尔还会自己凑出一笔“服务费 20.00”凑平总价，财务对账苦不堪言。",
                        "after": "改成先做倾斜校正与 180 DPI 表格裁剪，同时在 Schema 里强制每个金额带回 `bbox_2d` 坐标；无合法坐标的条目一律高亮标记复核。",
                        "result": "假数字幻觉基本归零，财务点击界面上的金额就能直接弹出原图红框，审单时间缩短了 70%。",
                    },
                    {
                        "title": "60 页扫描标书一次转 400 DPI 图像塞爆上下文，分级路由后费用直降 75%",
                        "scene": "售前团队需要从长达 60 页的纯扫描版采购标书中抽取技术参数表和评分标准。",
                        "before": "一上来全本转成 400 DPI 高清图直推接口，每页消耗数千视觉 Token，不仅频繁触发限流超时，单份标书解析费高达数十元。",
                        "after": "引入“96 DPI 目录页粗筛定位 + 命中的核心页再切 180 DPI 精读”两段式策略，并设定每批最多 4 页的 Token 预算上限。",
                        "result": "单份标书解析费用降到四分之一，且不再出现因为上下文爆满被截断漏页的事故。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "MinerU",
                        "repo_or_url": "https://github.com/opendatalab/MinerU",
                        "problem": "学术论文与行业报告普遍存在双栏排版、跨页表格、公式混排，传统 OCR 直接抽取会把阅读顺序完全打乱。",
                        "solution": "先做版面区域检测区分正文、表格、公式与页眉页脚，再按阅读顺序分块提取结构化 Markdown 与坐标信息。",
                        "takeaway": "复杂文档绝对不能把整页当纯文本硬读，先识别版面区域和阅读序再局部精抽才是正路。",
                    },
                    {
                        "name": "Docling",
                        "repo_or_url": "https://github.com/docling-project/docling",
                        "problem": "企业 RAG 与抽取管线对接 PDF/DOCX/图片时格式五花八门，缺少统一的页面元素位置与表格结构契约。",
                        "solution": "将异构文档统一解析成带页码、层级与 Bounding Box 的标准文档对象模型，方便下游检索和引用溯源。",
                        "takeaway": "把位置坐标和文档结构当成一等公民保存下来，后续无论是 RAG 溯源还是人工核验都能直接复用。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "面对扫描版 PDF、拍照发票、双栏财报、带标注的工程图纸或复杂合并单元格报表",
                        "业务对数字和条款要求严格溯源，需要点击抽取结果跳回原图高亮位置核对",
                        "批量文档页数多、密度差异大，需要靠分级 DPI 控制视觉 Token 账单",
                    ],
                    "avoid_when": [
                        "原生可复制的纯文字电子文档（如简单 TXT/Markdown/结构规整的 DOCX），直接用轻量文本解析更快更省钱",
                        "只要求“大概看图说话”的闲聊场景，硬上复杂多阶段切块与红框校验属于过度设计",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "图省事把 72 DPI 模糊预览图直接丢给 VLM 抽关键金额",
                        "good": "按 150~200 DPI 渲染标准页，密集小字表格再切 2 倍局部放大块",
                        "why": "视觉模型不是超分软件，字迹一旦在低分下粘连，它就会顺理成章靠“常识概率”猜一个假数字。",
                    },
                    {
                        "bad": "抽取结果只存纯字段 JSON，丢掉页码和 BBox 位置坐标",
                        "good": "每个核心字段绑定 `page` 与归一化 `bbox_2d` 坐标，校验失败标待复核",
                        "why": "没有出处坐标的抽取结果无法做自动化置信门槛，也无法让人类一秒验真。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先写死 PDF 渲染与 Token 预算守护函数：默认 180 DPI、单批页数封顶、超宽长图自动竖向分片。",
                        "在 Pydantic Schema 里强制每个抽取条目带 `page` 和 `[ymin, xmin, ymax, xmax]` 归一化坐标字段。",
                        "增加后置坐标尺校验器：坐标出界 `[0, 1000]` 或宽高为 0 时打上 `needs_review=True`。",
                        "前端预览台直接用返回的百分比红框叠在原页图上，做到“点数字即亮原图区域”。",
                    ],
                    "prompt_title": "一键复制：让 AI 生成带 DPI 预算与 BBox 坐标校验的 VLM 抽取器",
                    "prompt_template": _block(r"""
                        请帮我写一个 Python 视觉文档抽取管线，处理带复杂表格的扫描版 PDF：
                        1. 使用 PyMuPDF (`fitz`) 按 180 DPI 渲染页面，限制单次批处理的视觉 Token 估算预算（单批不超过 4 页或总像素上限）。
                        2. 用 Pydantic 定义抽取模型 `ExtractedItem`：必须包含 `field_name`、`value`、`page` 与归一化 `bbox_2d: tuple[int, int, int, int]`（0~1000 范围 `[ymin, xmin, ymax, xmax]`）。
                        3. 增加坐标尺校验函数：确保 `0 <= ymin < ymax <= 1000` 且 `0 <= xmin < xmax <= 1000`；一旦越界或缺少坐标，自动标记 `needs_review=True` 而绝不直接静默入库。
                    """),
                },
            },
            "content_markdown": _block(r"""
                把发票、财报和工程图纸交给 AI 处理时，最常见的新手误区是把整份文件转成几张模糊缩略图直接丢给视觉模型，或者全本按超高分辨率一股脑塞爆上下文。多模态文档工程的第一课，就是用清晰的清晰度预算和位置坐标契约锁住准确率。

                ### 1. DPI 切片与 Token 预算：看清小数点的省钱法则

                视觉模型不是修图工具，图片一旦在 72 DPI 下粘连，模型就会顺手把“108.00”猜成“180.00”；反过来全本 60 页都用 400 DPI 渲染，视觉 Token 会瞬间撞破上下文上限且账单翻倍。生产实践里应当先用 96 DPI 快速粗筛目录和关键页码，再对命中的目标页按 **150~200 DPI** 渲染切片，遇到密密麻麻的小字表格则单独按区域裁剪出 2 倍局部放大图，并给每批请求设好页数与总像素上限。

                ### 2. VLM 结构化抽取：告别文本 OCR 的断行灾难

                传统纯文本 OCR 只管按行扫字，一碰到合并单元格、双栏或手写批注，表头和数字就会彻底错位。让 **VLM（视觉语言模型）** 直接看图并按严格的 JSON Schema 填表，能完整保留“第几行、哪一列”的空间语义，一次吐出类型安全、可直接入库的明细列表。

                ### 3. 版面坐标锚定（BBox Grounding）：专治一本正经胡编

                仅仅拿回一段 JSON 仍然不够安全——模型偶尔还是会脑补出一行原图里没有的数字。务必在 Schema 中强制要求每个关键字段附带 **`[ymin, xmin, ymax, xmax]` 归一化红框坐标** 与页码。系统入库前先过一遍坐标合法性尺子，没有合法红框出处的数据一律标为待复核，前端也能借此实现“点击数字立刻跳回原图高亮区域”的极致验真体验。
            """),
            "code_examples": [
                {
                    "title": "生产级骨架：PyMuPDF 按预算 DPI 渲染 + BBox 坐标锚定校验",
                    "language": "python",
                    "code": _block(r"""
                        from pydantic import BaseModel, Field, model_validator
                        import fitz

                        class GroundedField(BaseModel):
                            name: str
                            value: str
                            page: int = Field(ge=1)
                            bbox_2d: tuple[int, int, int, int]
                            needs_review: bool = False

                            @model_validator(mode="after")
                            def validate_bbox(self) -> "GroundedField":
                                y1, x1, y2, x2 = self.bbox_2d
                                if not (0 <= y1 < y2 <= 1000 and 0 <= x1 < x2 <= 1000):
                                    self.needs_review = True
                                return self

                        def render_pages_with_budget(pdf_path: str, pages: list[int], dpi: int = 180, max_tok: int = 12000):
                            doc, out, used = fitz.open(pdf_path), [], 0
                            mat = fitz.Matrix(dpi / 72.0, dpi / 72.0)
                            for p in pages:
                                pix = doc[p - 1].get_pixmap(matrix=mat)
                                tok = max(256, (pix.width * pix.height) // 750)
                                if used + tok > max_tok:
                                    break  # 超出单批视觉 Token 预算即截断分批
                                used += tok
                                out.append((p, pix.tobytes("png")))
                            return out
                    """),
                    "explanation": "这段骨架把两道硬护栏焊进了代码：1）按像素估算视觉 Token 防止单批 400 超限；2）每个抽取字段强制校验 `bbox_2d` 是否落在 `0..1000` 合法区，异常坐标自动打上 `needs_review=True`。",
                }
            ],
            "hands_on_task": {
                "title": "为手头的 PDF 抽取脚本加上 DPI 预算和红框坐标校验",
                "goal": "实现按页切图与预算截断，并确保抽取结果里的每笔关键数字都能对应原图合法矩形坐标。",
                "deliverable": "一份带 `render_pages_with_budget` 分批渲染和 `GroundedField` 坐标校验的抽取脚本及原图高亮预览图。",
                "checklist": [
                    "使用 150~200 DPI 分批渲染目标页并设置了单批最大视觉 Token / 像素预算",
                    "输出 Schema 包含 `page` 与归一化 `[ymin, xmin, ymax, xmax]` 坐标，并拦截了越界坐标",
                    "将返回的坐标画框叠加到原图上，肉眼确认金额与红框 100% 对齐",
                ],
            },
            "resources": [
                {
                    "title": "MinerU 复杂文档智能解析仓库",
                    "url": "https://github.com/opendatalab/MinerU",
                    "type": "repo",
                    "note": "处理双栏论文、表格与公式 PDF 的开源版面感知解析标杆工具。",
                },
                {
                    "title": "Docling 多格式文档结构化库",
                    "url": "https://github.com/docling-project/docling",
                    "type": "repo",
                    "note": "IBM 开源的文档统一转换工具，保留完整页码、层级与 Bounding Box。",
                },
                {
                    "title": "PyMuPDF 官方开发文档",
                    "url": "https://pymupdf.readthedocs.io/en/latest/",
                    "type": "docs",
                    "note": "高性能 PDF 按 DPI 切图、区域裁剪与矢量坐标提取官方手册。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "把 10 张带密集小数点的扫描发票直接压成 72 DPI 小图发给 VLM，模型把 `108.00` 识别成了 `180.00` 且还编出一行原文没有的费用，最根本的改进组合是？",
                    "options": [
                        "把请求参数 `temperature` 调高到 1.5 让模型多发挥",
                        "提升到 180 DPI 合理切片（必要时局部放大表格），并强制要求每个金额返回原图 `bbox` 红框坐标做校验",
                        "直接改成传统纯文本正则匹配，完全不用视觉模型",
                        "一次把 100 张发票拼成一张超长竖图发送",
                    ],
                    "correct_index": 1,
                    "explanation": "清晰分辨率解决“看不清”，BBox 坐标锚定与合法性校验解决“无依据编数字”。",
                },
                {
                    "question": "团队需要将 60 页扫描版采购合同送进 VLM 抽取报价表，一上来全本按 400 DPI 渲染发送导致频频报 Token 超限且账单翻倍，该如何优雅优化？",
                    "options": [
                        "把所有 60 页强行压成 300 像素宽缩略图一次发完",
                        "直接忽略第 30 页之后的内容不再识别",
                        "先用低分辨率粗筛定位含目录和报价表的目标页码，再仅对命中页按 180 DPI 分批精抽并卡死单批 Token 预算",
                        "改用更高价格的推理模型硬抗",
                    ],
                    "correct_index": 2,
                    "explanation": "先低分定位目标页，再按预算对重点页精抽，兼顾完整性与 Token 成本。",
                },
                {
                    "question": "在解析结果 Schema 中强制加入 `bbox_2d` 坐标并在入库前校验，工程上能立刻解决哪两个痛点？",
                    "options": [
                        "既能让前端点击抽取字段瞬间高亮原图对应位置供人工一秒验真，又能拦截无坐标依据的幻觉数值",
                        "可以绕过 PDF 文件加密密码直接破解内容",
                        "能让模型彻底不用联网就能本地识别",
                        "自动把扫描图片里的手写字迹修改成印刷体",
                    ],
                    "correct_index": 0,
                    "explanation": "BBox Grounding 把模型输出强行绑定回原图几何区域，是可溯源与防幻觉的核心抓手。",
                },
            ],
        },
        {
            "id": "mm-02-long-media-asr",
            "title": "长音视频切片与并发转写",
            "subtitle": "告别百兆视频下载卡死和半个词被腰斩：流式抽音 + VAD 静音凹槽剪辑 + 偏移对齐拼接",
            "stage": "L1 · 视觉与长媒体感知",
            "stage_order": 1,
            "difficulty": "intermediate",
            "estimated_minutes": 50,
            "tags": ["FFmpeg", "流式抽音", "VAD 切片", "并发 ASR", "时间戳对齐"],
            "prerequisites": ["mm-01-vision-doc-parse"],
            "summary": (
                "把 2 小时的会议录像直接整包喂给语音转写接口，不是内存爆掉就是半路超时；按固定 60 秒生硬切刀又会把关键句子砍成两截。"
                "这节课带你走进“复古广播审听室”，用流式抽音、静音凹槽智能切段、限流并发转写和偏移时间校准搭建高速转写管线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "先把厚重的母带瘦身成纯音轨，专挑主持人换气静音处下剪刀，多台听写机分头开工再按刻度拼回",
                    "metaphor": (
                        "处理两小时的高清大会录像，如果非要先把 1GB 完整视频连画面带声音整盘搬上听写桌，桌子早就被压塌了；"
                        "聪明的广播审听室会先边读边抽出一卷轻巧的 16kHz 单声道纯音带（流式抽音），再派拿着放大镜的剪辑师顺着波形看——"
                        "绝不闭着眼睛每 60 秒咔嚓一刀把“微服务架构”砍成“微服”和“务架构”，而是专等说话人换气停顿的静音凹槽才落剪。"
                        "最后把切好的几十盘小带子分给带牌照的多台听写机并发听写，抄完后每段各自加上起始时间刻度拼回双人速记本。"
                    ),
                    "pain_point": (
                        "很多脚本一口气把几百兆 MP4 下载到内存，触发 ASR 文件大小限制（如 25MB 上限）报错；"
                        "或者硬按固定秒数切分，导致边界上的词句被腰斩漏字，甚至把各分段返回的 `00:02.1` 直接叠在一起导致时间轴全乱。"
                    ),
                },
                "glossary": [
                    {
                        "term": "流式抽音（Streaming Demux）",
                        "plain": "通过 FFmpeg 直接从远端流或本地大文件中剥离 16kHz 单声道低码率音频，彻底丢掉不需要的视频画面流。",
                        "analogy": "就像审听会议内容时只带走录音笔里极轻的音轨，不用扛着 4K 摄影机巨型机身跑来跑去。",
                    },
                    {
                        "term": "VAD 静音凹槽切段",
                        "plain": "利用语音活动检测（如 Silero VAD）定位说话人换气停顿的静音谷底作为切点，并设最短/最长时长上下限。",
                        "analogy": "好比读文章只在句号和换段处剪纸条，绝不会从某个成语正中间一剪刀剪开。",
                    },
                    {
                        "term": "限流并发转写（Semaphore ASR）",
                        "plain": "切好数十段语音后用异步信号量控制并发度并行调用 ASR，既大幅缩短耗时又防止 429 限流封号。",
                        "analogy": "四台听写机同时领号听写不同片段，进度条瞬间跑完，又不至于挤爆接听总台。",
                    },
                    {
                        "term": "时间偏移累加对齐",
                        "plain": "每段切片转写返回的相对时间戳 `seg.start` 必须加上该切片在原媒体里的起始秒数 `chunk.offset_sec`。",
                        "analogy": "第 3 盘小磁带里记的“第 5 秒响铃”，放到整场大会里其实是“第 20 分 05 秒”，必须加上开头的 20 分钟刻度。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：转写 90 分钟圆桌录像，“硬塞死切”和“流式抽音 + VAD 并发”差多少？",
                    "subtitle": "切换两种管线，看看文件超限、半个词被腰斩和时间轴错位是如何被化解的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "90 分钟高清会议视频转写",
                            "input_prompt": "用户丢来一个 920MB 的 1080p MP4 录屏链接，要求 1 分钟内输出带精确时间的逐字稿。",
                            "bad": {
                                "title": "踩坑裸奔做法：整包硬塞单次转写",
                                "badge": "超时报错",
                                "steps": [
                                    {"label": "第1步全量拖包", "detail": "先同步下载整整 920MB 视频占满内存和磁盘", "state": "warn"},
                                    {"label": "第2步直调接口", "detail": "整个文件打包发给语音识别接口等待一次性返回", "state": "warn"},
                                    {"label": "第3步直接崩盘", "detail": "触发 25MB 载荷上限与网关 60 秒超时直接报 413/504", "state": "fail"},
                                ],
                                "outcome": "前端转圈 1 分钟后报错失败，服务器磁盘还被数百兆临时视频塞满。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：流式抽音 + 并发转写",
                                "badge": "秒级出稿",
                                "steps": [
                                    {"label": "第1步流式瘦身", "detail": "FFmpeg 边读边抽出 16kHz 单声道音频，920MB 瘦成 40MB", "state": "ok"},
                                    {"label": "第2步并发切片", "detail": "切出 20 段小片，通过 Semaphore(6) 并发飞速送转写", "state": "ok"},
                                    {"label": "第3步偏移还原", "detail": "汇总时加上每段起始偏移，42 秒内交付完整时间轴文稿", "state": "ok"},
                                ],
                                "outcome": "内存峰值不到几十兆，90 分钟长会议不到一分钟即可稳稳出稿。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "切分边界刚好撞上关键报价词",
                            "input_prompt": "主讲人正在说“最终采购预算定在三百二十万人民币”，刚好位于 60.0 秒附近。",
                            "bad": {
                                "title": "踩坑裸奔做法：每 60 秒机械硬切",
                                "badge": "词语腰斩",
                                "steps": [
                                    {"label": "第1步到点砍断", "detail": "脚本写死每满 60.0 秒一刀切，丝毫不看有没有人说话", "state": "warn"},
                                    {"label": "第2步各自乱认", "detail": "前段尾音只剩“三”，后段开头只剩“二十万”", "state": "warn"},
                                    {"label": "第3步拼错漏数", "detail": "合并成“预算定在三。二十万”，重要数字直接丢掉一百倍", "state": "fail"},
                                ],
                                "outcome": "纪要里写错核心报价引发业务误判，而且分段越多丢失的边界词越多。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：VAD 静音凹槽切段",
                                "badge": "字词完整",
                                "steps": [
                                    {"label": "第1步检测语音谷", "detail": "目标 60~90 秒窗口内，Silero VAD 寻找能量塌陷静音点", "state": "ok"},
                                    {"label": "第2步顺延找停顿", "detail": "跳过正在念的数字，等到 62.4 秒说完换气停顿时再下剪", "state": "ok"},
                                    {"label": "第3步加缓冲保底", "detail": "再保留 200ms 静音边界余量，整句话完整留在同一切片里", "state": "ok"},
                                ],
                                "outcome": "“三百二十万”一字不差稳稳识别，边界断词错字率几乎归零。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：长音视频流式抽音、VAD 切段与偏移对齐全链路",
                    "caption": "先剥离画面瘦身音频，再顺着静音凹槽切段并限流并发转写，最后用起始偏移累加还原全局时间轴。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 传入长视频或大音频地址"] --> B["② FFmpeg 流式提取 16kHz 单声道音轨"]
                          B --> C["③ Silero VAD 扫描静音凹槽切段"]
                          C --> D["④ Semaphore 限流多路并发调 ASR"]
                          D --> E["⑤ 全局时间戳 = chunk起始偏移 + 段内局部时间"]
                          E --> F["⑥ 输出带说话人刻度的双人对话速记本"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "2 小时培训视频转写从 18 分钟超崩溃，改完流式抽音 + VAD 并发缩到 45 秒",
                        "scene": "内训平台需要把讲师上传的 1.4GB MP4 录播课自动转成带时间跳转的文字讲义。",
                        "before": "早期架构先把完整 MP4 下到本地再跑单线程转写，经常遇到大文件下载超时、磁盘爆满，跑一段两小时课要等近二十分钟。",
                        "after": "改成直接通过 FFmpeg 流式抽成 16kHz 单声道音频，使用 Silero VAD 按 45~90 秒静音停顿切片，并用 8 路并发协程送 ASR。",
                        "result": "带宽占用下降 93%，2 小时课程不到 45 秒就全部对齐完成并存库。",
                    },
                    {
                        "title": "机械按 60 秒切音频把产品型号腰斩认错，换上静音谷切分后错误归零",
                        "scene": "医疗器械学术讲座录音转写，演讲者经常在整分整秒交界处连续报出英文型号和剂量。",
                        "before": "固定 60 秒切分让约 15% 的分界线直接劈在单词和数字中间，前后两片各自听歪，还得人工挨个听原声修错别字。",
                        "after": "设定目标分片 60 秒、允许前后弹性搜寻 ±15 秒，由 VAD 专找大于 300ms 的静音凹槽下刀，并把每段局部时间戳加上 `chunk.offset_sec`。",
                        "result": "跨切片断词彻底消失，全局时间戳与原视频播放进度条偏差控制在 0.1 秒内。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Silero VAD",
                        "repo_or_url": "https://github.com/snakers4/silero-vad",
                        "problem": "按固定秒数切分长音频容易把句子拦腰截断，而简单按音量阈值切分遇到环境底噪就会切得稀碎。",
                        "solution": "提供极轻量（约 2MB）且高精度的神经网络语音活动检测，毫秒级找准人声起止与静音凹槽，支持流式边读边切。",
                        "takeaway": "长音频分片前先过一遍 VAD 找真正的话语停顿，几乎零额外算力就能保住边界词完整。",
                    },
                    {
                        "name": "faster-whisper",
                        "repo_or_url": "https://github.com/SYSTRAN/faster-whisper",
                        "problem": "原版 Whisper 推理速度较慢、显存占用大，面对并发长音频任务很容易排队阻塞。",
                        "solution": "基于 CTranslate2 重写并支持内置 VAD 过滤静音空白与批处理推理，在同等精度下速度提升数倍且内存大幅降低。",
                        "takeaway": "自建并发 ASR 服务时，优先选择支持量化、内置 VAD 与批处理的推理后端来扛吞吐。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要处理超过 5 分钟的长音频、会议录像、网课或播客，且要求快速出全稿",
                        "接口对上传体积有限制（如 25MB），需要流式抽取单声道并拆分分片",
                        "下游需要点击文本跳回原视频精确秒数，必须保留无漂移的全局时间戳",
                    ],
                    "avoid_when": [
                        "5 秒钟以内的超短语音指令（如“帮我关灯”），直接一口气单次识别即可，切分并发反而增加调度开销",
                        "需要毫秒级边说边出字的实时对讲场景（应走下一阶段的 Live API 全双工流式传输）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "先下载 1GB 高清 MP4 整包到服务器，再传整包给转写接口",
                        "good": "用 FFmpeg 流式剥离视频流，只抽出 16kHz 单声道瘦身音频",
                        "why": "语音识别根本不需要画面像素和高采样立体声，抽成 16kHz 单声道可直接甩掉 90% 以上冗余体积。",
                    },
                    {
                        "bad": "写死 `chunk_len = 60s` 机械切段，拼接时忘记加上片段起始偏移",
                        "good": "在弹性时间窗内用 VAD 找静音凹槽下刀，合并时统一 `global_t = chunk_start + local_t`",
                        "why": "机械切段必腰斩词汇，忘记累加起始偏移则会导致第二段以后的所有时间戳全部叠回第 0 分钟。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先写一条 FFmpeg 抽音命令模板：`-vn -ac 1 -ar 16000` 丢掉视频流只留 16kHz 单声道。",
                        "接入 Silero VAD 在“最短 30s、最长 90s”窗口里寻找静音停顿点，切出不伤词汇的小分片并记下每片 `start_sec`。",
                        "用 `asyncio.Semaphore(6)` 包装异步 ASR 调用，做到有序限流高并发。",
                        "写死合并器函数：`global_start = chunk.start_sec + seg.start`，确保双人时间轴严丝合缝。",
                    ],
                    "prompt_title": "一键复制：让 AI 写出流式抽音 + VAD 智能切段 + 并发对齐转写管线",
                    "prompt_template": _block(r"""
                        请帮我写一个 Python 长音频并发转写管线，包含以下 4 个关键环节：
                        1. 使用 `ffmpeg` 子进程命令将输入音视频流式抽取为 `16kHz、单声道、16-bit WAV` 音频（禁止加载整部视频进内存）。
                        2. 编写分段器：结合 VAD 静音停顿点在 `[30s, 90s]` 弹性窗口内切分音频片段，返回每个片段的 `(chunk_bytes, offset_sec)`，避免在人声中间腰斩词汇。
                        3. 使用 `asyncio.Semaphore(6)` 并发调用异步 ASR 函数转写所有片段，防止触发上游 429 限流。
                        4. 按片段顺序合并结果时，将每条局部时间戳加上 `offset_sec` 还原精确全局时间轴并按时间排序输出。
                    """),
                },
            },
            "content_markdown": _block(r"""
                做长视频或两小时会议录音转写时，最容易写崩的不是模型调用本身，而是直接把数百兆原始视频整坨拖进内存硬转。只要把视频像素剥离干净、顺着说话换气处切段再并发校准时间轴，就能把二十分钟的苦等压成几十秒。

                ### 1. 流式抽音瘦身：绝不扛着 4K 画面跑转写

                语音识别模型只听声音、不看画面，把 1GB 的高清 MP4 整包拉下来送接口纯属白费带宽与存储。工程第一步应当借助 **FFmpeg 流式抽音**，直接丢掉视频轨并重采样成 **16kHz 单声道** 音频（`-vn -ac 1 -ar 16000`）。短短一条管道命令就能把体积瘦身 90% 以上，彻底躲开单文件 25MB 载荷上限和磁盘爆满风险。

                ### 2. VAD 静音凹槽切段：保护边界关键词不被腰斩

                很多人切长音频图省事写死每 60 秒砍一刀，结果分界点经常一刀劈在“三百二十万”或英文专有名词正中间，前后两片各自听歪。正确做法是在弹性时间窗口（如 30~90 秒）内调用 **Silero VAD** 扫描波形能量塌陷的静音凹槽，专挑说话人换气停顿的那一瞬间落剪，守住每个词的完整语义。

                ### 3. 并发转写与全局偏移校准：速度与刻度兼得

                切好的几十段小片不能靠 `for` 循环一条条干等，应当通过 **`asyncio.Semaphore` 限流池** 多路并发听写，把总耗时缩成几分之一。最后一步最容易踩漏：每段切片返回的时间戳都是从 `0.0s` 算起的局部时间，拼接全局逐字稿时必须严格执行 **起始偏移累加（`offset_sec + local_sec`）**，才能还原出丝毫不差的双人对话时间刻度。
            """),
            "code_examples": [
                {
                    "title": "生产级骨架：FFmpeg 瘦身抽音参数 + 限流并发 ASR + 偏移时间轴对齐",
                    "language": "python",
                    "code": _block(r"""
                        import asyncio
                        from dataclasses import dataclass

                        @dataclass(frozen=True)
                        class AudioChunk:
                            offset_sec: float
                            audio: bytes

                        def ffmpeg_extract_cmd(src: str, out_wav: str) -> list[str]:
                            # 丢掉视频流(-vn)，统一转为 ASR 最省带宽的 16kHz 单声道 WAV
                            return ["ffmpeg", "-y", "-i", src, "-vn", "-ac", "1", "-ar", "16000", out_wav]

                        async def transcribe_concurrent(chunks: list[AudioChunk], asr_fn, limit: int = 6):
                            sem = asyncio.Semaphore(limit)

                            async def _run(c: AudioChunk):
                                async with sem:
                                    segs = await asr_fn(c.audio)
                                    return [
                                        {
                                            "speaker": s["speaker"],
                                            "start": round(c.offset_sec + s["start"], 2),
                                            "end": round(c.offset_sec + s["end"], 2),
                                            "text": s["text"],
                                        }
                                        for s in segs
                                    ]

                            parts = await asyncio.gather(*(_run(c) for c in chunks))
                            return sorted([x for g in parts for x in g], key=lambda item: float(item["start"]))
                    """),
                    "explanation": "先把大视频瘦身成 16kHz 单声道，再靠 `Semaphore(6)` 并发调度各静音切片转写，并在归并时把 `chunk.offset_sec` 严格加回每个句段起止时间。",
                }
            ],
            "hands_on_task": {
                "title": "把一段 30 分钟以上的会议录像改造为“流式抽音 + VAD 并发对齐”转写器",
                "goal": "验证在不下载完整高清视频副本的前提下，高效并发转写出带全局精确时间戳的对话稿。",
                "deliverable": "可运行的抽音切片转写脚本及随机抽检 3 个片段时间戳与原视频同步的验证记录。",
                "checklist": [
                    "使用 FFmpeg 参数 `-vn -ac 1 -ar 16000` 抽出轻量音轨，避免大文件占满内存",
                    "切片边界基于 VAD 静音停顿而非固定死秒数，抽检切点处前后无断词错字",
                    "汇总后第 20 分钟之后的片段时间戳与原视频实际播放秒数误差小于 0.5 秒",
                ],
            },
            "resources": [
                {
                    "title": "Silero VAD 语音活动检测仓库",
                    "url": "https://github.com/snakers4/silero-vad",
                    "type": "repo",
                    "note": "轻量级高精度离线 VAD 模型，是寻找音频静音切点的工业标准。",
                },
                {
                    "title": "faster-whisper 高性能语音识别库",
                    "url": "https://github.com/SYSTRAN/faster-whisper",
                    "type": "repo",
                    "note": "支持量化与内置 VAD 滤波的高并发 Whisper 推理引擎。",
                },
                {
                    "title": "FFmpeg 官方命令行指南",
                    "url": "https://ffmpeg.org/ffmpeg.html",
                    "type": "docs",
                    "note": "流式音视频解复用、重采样与管道输出参数权威参考。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "产品要把一个 900MB 的 1080p 培训视频转成文字稿，研发直接把整个 MP4 文件按 `for` 循环每秒重传去调语音接口，结果频频超时或报 413 超限。最立竿见影的改造第一步是？",
                    "options": [
                        "把视频转码成 4K 高清后再上传",
                        "强行调大接口网关的超时时间到 1 小时",
                        "使用 FFmpeg 流式丢弃视频画面，仅抽取 16kHz 单声道瘦身音频再切分",
                        "让用户自己手动用剪映把视频拆成 30 个小视频分别上传",
                    ],
                    "correct_index": 2,
                    "explanation": "转写不需要视频像素与多声道高采样，流式抽取 16kHz 单声道即可甩掉 90% 以上冗余体积。",
                },
                {
                    "question": "为什么切分长音频时强调用 VAD 在“静音凹槽”下剪刀，而不要简单写死 `每 60 秒切一段`？",
                    "options": [
                        "固定 60 秒切容易刚好把完整词语或报价数字拦腰砍成两半，造成边界丢字认错",
                        "VAD 可以把外语录音直接翻译成中文",
                        "固定 60 秒切会让文件体积变大 10 倍",
                        "ASR 接口不支持长度正好是 60 秒的音频",
                    ],
                    "correct_index": 0,
                    "explanation": "静音谷切分保证人声语句留在同一个切片里，从根源上消除边界腰斩断词。",
                },
                {
                    "question": "把长音频切成 15 段并发拿去转写后，发现第 2 段和第 3 段返回的所有句子时间都在 `0s~45s` 之间，全部堆在了播放条最开头。代码里漏了哪一步？",
                    "options": [
                        "忘了把音频采样率调成 48kHz",
                        "忘了在合并时过滤掉标点符号",
                        "忘了把并发数 `Semaphore` 调成 1",
                        "忘了把每段切片在原媒体里的 `offset_sec` 起始偏移累加到返回的局部时间上",
                    ],
                    "correct_index": 3,
                    "explanation": "每个分片独立识别出的时间戳都是相对片头 0 秒计算的，合并必须加上切片的全局起始偏移。",
                },
            ],
        },
        {
            "id": "mm-03-visual-video-rag",
            "title": "跨模态检索与关键帧锚定",
            "subtitle": "告别“每秒抽一帧烧光账单”和“搜不到图上表格”：帧差滤冗余 + 双轨索引 + 秒级跳帧回看",
            "stage": "L2 · 跨模态索引与对齐",
            "stage_order": 2,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["关键帧抽样", "帧差去重", "双路建库", "跨模态检索", "秒级跳帧"],
            "prerequisites": ["mm-02-long-media-asr"],
            "summary": (
                "拿上一步转出的字幕直接做视频检索，遇到讲师只说“看屏幕这张红框表格”就会当场失明；可要是每秒抽 1 帧全丢给 VLM 建库，"
                "1 小时 PPT 录像 95% 画面静止不动，白烧几千张图的算力。这节课用“影视剪辑归档馆”带你建成听看双轨同步、点哪秒跳哪帧的视频知识库。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "拿帧差筛子抖掉一模一样的静止废胶片，再给字幕卡和画板挂同一块时间号牌",
                    "metaphor": (
                        "整理几百小时教学录像带就像管理一间影视剪辑归档馆：如果不管画面变没变，每秒剪下一帧存进仓库，"
                        "半小时演讲翻来覆去就 20 页 PPT，却剪出 1800 张几乎一模一样的废胶片堆成山；但若只抄口播台词不记画面，"
                        "讲师光指着白板说“按这排绿按钮就行”，后人拿着黑盒录像带搜“绿按钮”永远找不到！正确做法是先用像素帧差筛子滤掉静止帧、"
                        "只留下翻页和转场关键帧让 VLM 写下画面摘要，再和同时间桶的语音字幕卡绑定编号，搜索一命中放映机立刻咔哒跳到那一秒。"
                    ),
                    "pain_point": (
                        "纯语音字幕检索对“画面里一闪而过的配置界面、代码截图、图表数字”完全是盲区；"
                        "而固定频率暴力抽帧送 VLM 描述又会导致 95% 预算全浪费在反复描述同一张静态页面上，甚至回答完找不到精确秒数跳回去看。"
                    ),
                },
                "glossary": [
                    {
                        "term": "像素帧差过滤（Frame-Diff Dedup）",
                        "plain": "计算相邻采样帧的灰度像素均值差或直方图变化率，低于变化阈值的静止重复帧直接丢弃，只保留转场关键帧。",
                        "analogy": "就像保安看监控，画面里整整三分钟没人动弹就不截快照，只有有人走过或换了 PPT 才按一下快门。",
                    },
                    {
                        "term": "字幕时间桶（Time-Bucket Transcript）",
                        "plain": "把零散碎句按固定或语义窗口（如 20~30 秒一桶）聚合成上下文完整的小段落，并记录起止秒数。",
                        "analogy": "单句字幕太碎就像单个词卡，装进 20 秒小篮子里才够一段完整的知识语境。",
                    },
                    {
                        "term": "音画双路索引（Dual-Track Index）",
                        "plain": "同一时间桶同时关联“语音字幕文本”和“该时段关键帧的 VLM 画面摘要”，双路向量入库并共享视频与时间元数据。",
                        "analogy": "同一条电影档案同时贴上“台词本摘录”和“剧照画面描述”两张标签，搜声音或搜画面都能一网打尽。",
                    },
                    {
                        "term": "秒级跳帧锚点（Seek Anchor）",
                        "plain": "检索命中后除了生成文本答复，还带回 `video_id + start_sec + keyframe_url`，前端点击引用按钮直接 seek 播放。",
                        "analogy": "不像旧手册只写“好像在第三盘带子里”，而是给出带时间戳的超链接，一点直接拉开帷幕开播那一秒。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：为 1 小时培训视频建知识库，“暴力抽帧 / 只建字幕”和“帧差 + 双轨”差在哪？",
                    "subtitle": "切换两种建库与检索流，看账单暴涨与“看图提问搜不到”是怎么被同时解决的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "1 小时 PPT 录屏建库费用失控",
                            "input_prompt": "给 60 分钟共 3600 秒的架构分享视频提取视觉画面信息入库。",
                            "bad": {
                                "title": "踩坑裸奔做法：每秒固定抽 1 帧全送 VLM",
                                "badge": "95% 浪费",
                                "steps": [
                                    {"label": "第1步暴力抽帧", "detail": "每满 1 秒机械截图，一共吐出 3600 张高清大图", "state": "warn"},
                                    {"label": "第2步全量跑模型", "detail": "3600 张图不加筛查统统并发扔给 VLM 生成画面描述", "state": "warn"},
                                    {"label": "第3步冗余爆表", "detail": "95% 全在重复描述同一页架构图，算力账单飙升 20 倍", "state": "fail"},
                                ],
                                "outcome": "烧掉大量费用不说，向量库里还塞满几千条重复无用的废话片段拉低检索排序。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：像素帧差去重过滤",
                                "badge": "降本 95%",
                                "steps": [
                                    {"label": "第1步轻量预扫", "detail": "用 OpenCV 快速对比相邻帧灰度差与最小间隔防抖", "state": "ok"},
                                    {"label": "第2步只留转场帧", "detail": "静止翻页间歇直接跳过，1 小时仅保留 92 张关键变化帧", "state": "ok"},
                                    {"label": "第3步精算描述", "detail": "仅对 92 张高价值关键帧调 VLM 写摘要，立省 97% 费用", "state": "ok"},
                                ],
                                "outcome": "不仅预算砍成零头，向量库里每张关键帧都干净对应一次有效知识翻页。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "学员搜索“告警阈值红色表格在哪讲”",
                            "input_prompt": "讲师口头上只说了一句“看屏幕右边这张表就行”，重要参数全写在画面表格里。",
                            "bad": {
                                "title": "踩坑裸奔做法：仅靠语音字幕建纯文本 RAG",
                                "badge": "彻底失明",
                                "steps": [
                                    {"label": "第1步只抽音频", "detail": "直接跳过所有画面处理，只把 ASR 转写稿塞进向量库", "state": "warn"},
                                    {"label": "第2步关键词落空", "detail": "字幕里只有“看右边这张表”，压根没念出“告警阈值”四个字", "state": "warn"},
                                    {"label": "第3步答非所问", "detail": "搜不到相关内容，直接回答“本视频未提及该表格”", "state": "fail"},
                                ],
                                "outcome": "视频明明清清楚楚展示了十秒钟完整参数表，系统却瞎眼错过导致学员白找半天。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：字幕桶 + 关键帧双轨锚定",
                                "badge": "一搜直达",
                                "steps": [
                                    {"label": "第1步同步编目", "detail": "VLM 看懂关键帧写下“红色告警阈值配置表：CPU>85%...”", "state": "ok"},
                                    {"label": "第2步绑定时间桶", "detail": "该帧摘要与同窗口 20 秒口播字幕共用 `[1120s, 1140s]` 号牌", "state": "ok"},
                                    {"label": "第3步点击跳播放", "detail": "命中答案附带引用标签 `[18:42]`，一点直接跳帧亮出表格", "state": "ok"},
                                ],
                                "outcome": "哪怕讲师全程没念表格里的字，搜表名和数字一样毫秒命中并秒级跳回原帧。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：视频帧差去重与音画双轨跨模态检索闭环",
                    "caption": "先通过像素帧差抖掉静止重复帧，再将关键帧 VLM 画面摘要与字幕时间桶双轨绑定入库，支持回答直跳原画秒数。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 输入原视频与 ASR 带时间戳字幕"] --> B["② 像素帧差筛除静止冗余帧"]
                          B --> C["③ 仅对转场关键帧调 VLM 写画面摘要"]
                          A --> D["④ 字幕聚合为 20~30s 语义时间桶"]
                          C --> E["⑤ 共享 video_id + start_sec 双路向量建库"]
                          D --> E
                          E --> F["⑥ 用户检索命中：带时间戳点击秒跳回看"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "1 小时软件操作教学视频秒级跳帧：加入帧差去重后建库成本直降 96%",
                        "scene": "SaaS 客服团队把 80 节产品操作录播课做成内部问答视频助手，早期每节视频每秒抽 1 帧调 VLM 写描述。",
                        "before": "每小时 3600 张图里有 3400 多张几乎纹丝不动，建库成本极高，且大量相同描述把检索得分全部稀释。",
                        "after": "上线灰度帧差阈值过滤 + 最少 3 秒冷却间隔，将每小时关键帧浓缩到约 110 帧，再与 25 秒字幕时间桶绑定写入向量库。",
                        "result": "全库 VLM 费用直降 96%，客服搜任何操作按钮都能带时间戳一步跳播到对应演示画面。",
                    },
                    {
                        "title": "只建字幕索引漏掉全部看板演示，双轨建库补齐“口播不说画面说”盲区",
                        "scene": "线上故障复盘视频里，架构师经常指着监控大盘说“你们看这条红线突然掉了”，并不口述指标名称。",
                        "before": "同事搜“数据库连接池耗尽曲线”时永远查无结果，不得不从头到尾拖进度条人肉找一个半小时。",
                        "after": "用双轨索引把关键帧里 OCR/VLM 读出的图表标题与坐标轴信息写入视觉摘要轨，并对齐共享时间锚点。",
                        "result": "命中率从 48% 跃升到 91%，点开引用卡片一秒跳到对应故障截图瞬间。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "PySceneDetect",
                        "repo_or_url": "https://github.com/Breakthrough/PySceneDetect",
                        "problem": "按固定时间间隔抽帧不仅在静止片段产生海量重复图片，还经常漏掉快速切换的转场瞬间。",
                        "solution": "通过内容感知阈值与自适应帧差算法精准捕捉镜头切变、幻灯片翻页与视觉转场点，只导出高变化关键帧。",
                        "takeaway": "别拿固定 `1 fps` 硬抽帧烧预算，先做一层轻量的视觉变化检测再交给大模型看图。",
                    },
                    {
                        "name": "Qdrant",
                        "repo_or_url": "https://github.com/qdrant/qdrant",
                        "problem": "视频问答同时涉及口播文本与关键帧画面多向量检索，且必须按权限与精确时间段过滤并返回播放锚点。",
                        "solution": "支持同一条记录挂多组命名向量（如 `transcript_vec` 与 `visual_vec`）搭配结构化 Payload 时间范围索引，实现双路混合召回。",
                        "takeaway": "把文字向量、画面向量与 `video_id + start_sec` 元数据放进同一条检索文档，跳帧回看无需再做复杂二次表关联。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要检索教学录播、产品演示、会议录屏、监控片段或包含大量画面图表信息的长视频库",
                        "用户不仅要文字总结，还要求点击回答里的引用标签直接跳播到视频原画面那一秒",
                        "视频长度较长、静止画面比例高，必须靠抽帧去重控制 VLM 理解费用",
                    ],
                    "avoid_when": [
                        "纯语音访谈播客且全程只有一个静态封面图标，无需做视觉关键帧抽取，纯字幕分桶检索足矣",
                        "只有几秒钟的极短动图，直接整段送支持视频输入的 VLM 理解更快，不必专门建向量库",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "图省事直接设置 `fps=1`，1 小时视频狂抽 3600 张图全送 VLM",
                        "good": "先跑灰度帧差与转场过滤，静止画面一律跳过，仅保留有效变化关键帧",
                        "why": "屏幕录制与课件演讲有 90% 以上时间是静止画面，直接 `fps=1` 等于 9 成预算全打水漂。",
                    },
                    {
                        "bad": "只把语音字幕丢进向量库，忽略画面里的 PPT 标题、图表与按钮状态",
                        "good": "建立“字幕时间桶 + 关键帧视觉摘要”双路向量索引，共享统一时间戳锚点",
                        "why": "讲师往往指着图说“看这儿”，口语里根本不含关键词，必须靠视觉轨补全画面信息。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "写一个 OpenCV 预筛器：按 1fps 读帧，计算与上一保留帧的平均像素变化率，低于阈值且未达最大兜底间隔就丢弃。",
                        "将留下的关键帧送 VLM 抽取简明画面结构描述（页面标题、图表数据、界面按钮、动作状态），保留精确 `timestamp_sec`。",
                        "按 20~30 秒窗口合并带时间戳 ASR 字幕成时间桶，把同桶内的关键帧摘要一起拼装成双路索引记录。",
                        "规定问答结果返回规范：每条结论必须附带 `[video_id, start_sec, keyframe_url]`，供前端播放器点击秒跳。",
                    ],
                    "prompt_title": "一键复制：让 AI 实现像素帧差去重 + 双轨时间桶检索建库",
                    "prompt_template": _block(r"""
                        请帮我写一个 Python 视频跨模态建库骨架，满足以下工程约束：
                        1. 使用 OpenCV 读取视频流，每秒采样检查一次灰度图与上一保留帧的均值像素绝对差（MAD）；变化率低于阈值时跳过，避免静止 PPT 重复建库。
                        2. 将保留的关键帧与对应时段（按 25 秒分桶）的 ASR 字幕合并，构建包含 `video_id`、`bucket_start_sec`、`bucket_end_sec`、`transcript_text`、`visual_summary` 与 `keyframe_timestamp` 的双轨索引条目。
                        3. 编写检索结果格式化函数，确保前端收到的每条引用都携带可点击直接 seek 的整数秒数锚点 `jump_sec`。
                    """),
                },
            },
            "content_markdown": _block(r"""
                有了上一步转出的带时间轴字幕后，很多人直接把台词文本塞进普通检索库，结果视频里最核心的架构图、报错界面和数字表格全成了盲区。要把视频做成“搜得到画面、点一下就跳回原帧”的多模态知识库，必须跨过抽帧去重、双轨绑定和秒级锚定这三道关。

                ### 1. 像素帧差滤冗余：别为静止屏幕反复交智商税

                最容易烧钱的笨办法是每秒固定截一张图送给视觉模型：一小时会议录像有 3600 秒，但常常连续几分钟都停留在同一页 PPT 上。建库前必须先过一道轻量级的 **像素帧差过滤**（对比相邻采样帧的灰度变化率与直方图差），只要画面静止就立刻跳过，只在翻页、板书改动或镜头转场时才抽出一张关键帧，直接砍掉 90% 以上的无效视觉调用。

                ### 2. 字幕时间桶 + 画面摘要双轨建库

                单抽语音会漏掉“只放在屏幕里没念出口的表格”，单抽画面又缺了口头前因后果。稳妥架构是先把碎句字幕按 20~30 秒聚成 **语义时间桶**，再将同一时间窗口内关键帧的 **VLM 画面摘要** 一并写入索引，让听觉文字和视觉描述在同一个时间号牌下彼此呼应。

                ### 3. 引用带锚点秒级跳帧：让回答眼见为实

                视频问答最怕只给一段飘在空中的文字总结。检索阶段必须把 **`video_id + timestamp_sec + keyframe_url`** 作为强元数据一并召回；当用户在界面上点击回答里的引用标签时，播放器立刻精确跳到指定秒数高亮那一帧，真正做到秒级定位回看。
            """),
            "code_examples": [
                {
                    "title": "生产级骨架：灰度像素帧差去重 + 字幕时间桶双轨绑定与跳帧锚点",
                    "language": "python",
                    "code": _block(r"""
                        from dataclasses import dataclass
                        import cv2
                        import numpy as np

                        @dataclass(frozen=True)
                        class VideoTimeBucket:
                            video_id: str
                            start_sec: float
                            transcript: str
                            visual_summary: str
                            jump_sec: int

                        def extract_keyframes(video_path: str, diff_th: float = 12.0, min_gap_sec: float = 3.0):
                            cap = cv2.VideoCapture(video_path)
                            fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
                            step = max(1, int(round(fps)))
                            kept, prev, idx, last_ts = [], None, 0, -min_gap_sec
                            while True:
                                ok, frame = cap.read()
                                if not ok:
                                    break
                                if idx % step == 0:
                                    ts = idx / fps
                                    gray = cv2.cvtColor(cv2.resize(frame, (320, 180)), cv2.COLOR_BGR2GRAY)
                                    mad = 999.0 if prev is None else float(np.mean(cv2.absdiff(gray, prev)))
                                    if mad >= diff_th and (ts - last_ts) >= min_gap_sec:
                                        kept.append((round(ts, 2), frame))
                                        prev, last_ts = gray, ts
                                idx += 1
                            cap.release()
                            return kept
                    """),
                    "explanation": "用低分辨率灰度图算均值绝对差（MAD）几乎不耗 CPU，却能在入库前拦住 90% 以上的静止 PPT 重复帧，再结合 `min_gap_sec` 防抖，把留下的关键帧连同跳帧秒数一起绑进双轨索引。",
                }
            ],
            "hands_on_task": {
                "title": "为一节 20 分钟演示视频搭建“帧差抽帧 + 字幕双轨索引”原型",
                "goal": "大幅砍掉静止重复帧的数量，并验证搜索画面内出现但口播未提及的词汇时仍可准确跳播到对应秒数。",
                "deliverable": "关键帧抽帧去重统计报告（原帧数 vs 保留帧数）及命中回答点击直跳原视频时间戳的测试记录。",
                "checklist": [
                    "帧差过滤后保留的关键帧数量相比 `fps=1` 暴力抽帧减少 70% 以上，且无漏掉重要翻页",
                    "索引结构同时包含对应时段字幕文本、关键帧 VLM 视觉摘要与整数 `jump_sec`",
                    "输入一个仅出现在屏幕表格或标题栏、讲师未口播的关键词，依然命中正确时间点",
                ],
            },
            "resources": [
                {
                    "title": "PySceneDetect 智能转场检测库",
                    "url": "https://github.com/Breakthrough/PySceneDetect",
                    "type": "repo",
                    "note": "开源视频转场与关键帧切割工具，适合处理镜头切换与课件翻页。",
                },
                {
                    "title": "Qdrant 多向量检索数据库",
                    "url": "https://github.com/qdrant/qdrant",
                    "type": "repo",
                    "note": "原生支持命名多向量（字幕轨 + 画面轨）与时间范围过滤。",
                },
                {
                    "title": "Gemini 视频理解官方指南",
                    "url": "https://ai.google.dev/gemini-api/docs/video-understanding",
                    "type": "guide",
                    "note": "查阅原生多模态视频抽样率、Token 预算与时间锚点提问最佳实践。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "某团队给一小时技术分享录像做视频 RAG，直接设置 `fps=1` 抽了 3600 张图全送 VLM 描述，结果账单炸裂且搜索排名混乱。最有效的工程优化是？",
                    "options": [
                        "先做像素帧差与最小间隔防抖过滤掉静止重复帧，只对发生翻页或转场的关键帧调 VLM 建库",
                        "改成每隔 0.5 秒抽一帧以增加图像密度",
                        "把图片全转成黑白再全部照原样 3600 张一起发送",
                        "彻底不建视觉索引，只靠视频文件名搜索",
                    ],
                    "correct_index": 0,
                    "explanation": "教学与分享视频静止画面极多，像素帧差能用极低成本筛出真正发生信息变化的关键帧。",
                },
                {
                    "question": "讲师在视频第 18 分钟放了一张写满数据库阈值参数的表格，但口头上只说了一句“大家看屏幕这张表”。如果只把 ASR 字幕建库会怎样，怎么根治？",
                    "options": [
                        "用户搜参数名能秒级命中，不用任何额外改造",
                        "增加模型 `temperature` 就能自己猜出表格内容",
                        "调大音频切片并发数就能提取出表格文字",
                        "纯字幕库完全搜不到表格参数；必须将关键帧 VLM 画面摘要与字幕时间桶双路建库并共享时间锚点",
                    ],
                    "correct_index": 3,
                    "explanation": "只靠声音会对“画面独有信息”失明，双轨建库才能打通视觉与听觉两条检索通路。",
                },
                {
                    "question": "为了实现用户点击 AI 回答中的引用来源就能直接跳到原视频对应那一秒开始播放，建库 Payload 必须保留什么核心字段？",
                    "options": [
                        "只需要保存一段高度浓缩的纯文本摘要",
                        "必须保留与字幕桶、关键帧强绑定的 `video_id`、精确起止秒数 `start_sec / jump_sec` 及关键帧预览路径",
                        "只需要保存整个视频文件的总时长",
                        "只需要保存视频作者的昵称和上传日期",
                    ],
                    "correct_index": 1,
                    "explanation": "只有携带确切视频标识与秒级时间锚点，前端才能在点击引用时精确驱动播放器 seek 到原画位置。",
                },
            ],
        },
        {
            "id": "mm-04-realtime-voice-live",
            "title": "实时双向语音与打断控制",
            "subtitle": "告别三秒跨国对讲机与插不上嘴：全双工 Live 流 + 端侧开口急停清队列 + 弱网抗抖动",
            "stage": "L3 · 实时交互与生成管线",
            "stage_order": 3,
            "difficulty": "advanced",
            "estimated_minutes": 65,
            "tags": ["Live API", "WebRTC", "全双工", "Barge-in 打断", "Jitter Buffer"],
            "prerequisites": ["mm-03-visual-video-rag"],
            "branch_label": "路线 A · 实时语音视觉交互",
            "summary": (
                "传统的“听完转字→大模型生成整段→TTS 念稿”串行管线延迟动辄三四秒，用户想打断改口时 AI 还在继续背完剩下一长串废话。"
                "这节课带你走进“现场广播连麦间”，彻底吃透全双工双向音频流、端侧 VAD 开口打断（Barge-in）清空播放缓冲与截断上下文，以及弱网抗抖动。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "把单向发报机升级成全双工对讲专线，一听见真人抢话就拉下急停阀清空残留播音管",
                    "metaphor": (
                        "早期语音助手像对着老式单向广播喇叭说话：你必须等对方彻底说完闭嘴，机器再慢吞吞转成文字、写完回答、录好一盘长语音广播出来，"
                        "中间隔着 3 秒死寂就像跨国卫星对讲机；你刚发现它答偏了喊“停”，喇叭里已经排队好的 15 秒录音依然自顾自播完！"
                        "现代实时语音架构则是在连麦间拉起双向发光全双工专线：听写与回话并行流式传输，并且装上灵敏的红色开口急停阀（Barge-in）——"
                        "一旦麦克风端测到你开口插话，毫秒内直接倒空扬声器待播缓存管，并告诉后台“后面的你其实没来得及说出口，快从对话历史里剪掉！”"
                    ),
                    "pain_point": (
                        "串行架构 TTFA（首音延迟）动辄 2~4 秒让人毫无沟通欲；打断时只停后端却忘了清浏览器音频播放队列，导致重叠双声鬼畜；"
                        "或者没告诉模型实际只播放到第 3 秒，结果下一轮模型自以为把后面的话也说完了；外放场景还容易因为回声让自己无限打断自己。"
                    ),
                },
                "glossary": [
                    {
                        "term": "全双工流式传输（Full-Duplex Live）",
                        "plain": "基于 WebRTC 或 WebSocket 在一条持久双向连接上同时上传麦克风分片与下发流式回复音频，首音延迟压进 400ms。",
                        "analogy": "就像真人打电话可以随时听、随时插话，而不是像发电报一样必须等一整封电文敲完才轮到下一个人。",
                    },
                    {
                        "term": "开口打断（Barge-in）",
                        "plain": "用户开口抢话瞬间，客户端立即清空本地音频播放队列、停止扬声器发声，并通知服务端中止本轮生成与播报。",
                        "analogy": "导播发现嘉宾急着插嘴，一巴掌拍下急停闸门，瞬间掐断喇叭里还在排队的半截播音。",
                    },
                    {
                        "term": "播放位置截断上下文（Context Truncation）",
                        "plain": "打断发生时上报真实已播放毫秒数 `played_ms`，把模型生成了但根本没放进用户耳朵里的后半句从对话记忆里裁掉。",
                        "analogy": "书本才念到第 3 行就被叫停，记笔记时绝对不能假装第 4~10 行对方已经听过。",
                    },
                    {
                        "term": "弱网抖动缓冲（Jitter Buffer）",
                        "plain": "播放端维护一个几十毫秒的小型蓄水池缓冲音频包，平滑网络忽快忽慢带来的咔哒卡顿，并配合回声消除（AEC）。",
                        "analogy": "像水龙头下面接个小水碗再匀速往外流，外头水管就算一冲一停，水碗里照样流出顺滑稳当的水流。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：实时连麦被客户当场抢话打断，后台和浏览器怎么处理才不鬼畜？",
                    "subtitle": "切换两种语音交互实现，看延迟、打断抢话和记忆污染是如何发生的",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "AI 正播报时用户开口喊“等等换一个”",
                            "input_prompt": "AI 正在播报长达 12 秒的产品介绍，播到第 3 秒时用户开口打断说“等等，我问的是企业版价格”。",
                            "bad": {
                                "title": "踩坑裸奔做法：串行播报无清队列",
                                "badge": "抢话失控",
                                "steps": [
                                    {"label": "第1步全量合成", "detail": "服务端一口气生成 12 秒完整语音音频全推给了浏览器", "state": "warn"},
                                    {"label": "第2步只听不刹车", "detail": "就算后端收到新语音，浏览器旧播放队列依然排着 9 秒废话", "state": "warn"},
                                    {"label": "第3步混音错乱", "detail": "两段语音叠在一起同时放，AI 还以为 12 秒介绍已全部听完", "state": "fail"},
                                ],
                                "outcome": "用户对着还在唠叨的喇叭反复喊“停停停”，体验极度烦躁且上下文全乱套。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：Barge-in 秒清 + 截断",
                                "badge": "丝滑自然",
                                "steps": [
                                    {"label": "第1步端侧侦测", "detail": "本地 VAD（带 AEC 防回声）100ms 内捕获用户开口信号", "state": "ok"},
                                    {"label": "第2步秒清播放管", "detail": "立即清空 AudioWorklet 播放队列静音，发中断事件与 `played_ms=3000`", "state": "ok"},
                                    {"label": "第3步截断重答", "detail": "服务端按 3 秒截断未播记忆，立即流式回播企业版价格", "state": "ok"},
                                ],
                                "outcome": "就像和真人客服对话一样，话音刚起对方立刻停下倾听，零叠音、零记忆串味。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "地铁弱网环境下的连续音频流播放",
                            "input_prompt": "用户端网络数据包间隔时而 20ms 时而 160ms，要求声音流畅且外放不自断。",
                            "bad": {
                                "title": "踩坑裸奔做法：裸放收包且无 AEC",
                                "badge": "爆音自断",
                                "steps": [
                                    {"label": "第1步收一包放一包", "detail": "网络稍微慢 80ms 音频就瞬间断流发出刺耳咔哒爆音", "state": "warn"},
                                    {"label": "第2步麦克收进喇叭声", "detail": "未开回声消除，AI 自己念出的声波立刻被麦克风录回来", "state": "warn"},
                                    {"label": "第3步自说自话自停", "detail": "VAD 误以为用户开口，自己打断自己陷入死循环卡壳", "state": "fail"},
                                ],
                                "outcome": "声音噼啪断续且 AI 每说三个字就莫名自我消音，外放场景完全不可用。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：Jitter Buffer + 硬件 AEC",
                                "badge": "顺滑清晰",
                                "steps": [
                                    {"label": "第1步微缓冲蓄水", "detail": "AudioWorklet 设 80ms 低水位 Jitter Buffer 平滑弱网抖动", "state": "ok"},
                                    {"label": "第2步启用回声消除", "detail": "采集端强制 `echoCancellation: true` 与播放态高门限防自激", "state": "ok"},
                                    {"label": "第3步稳健双向流", "detail": "抖动下音质依然连贯自然，真人一开口照样秒级响应打断", "state": "ok"},
                                ],
                                "outcome": "兼顾低延迟与抗抖抗回声，无论戴耳机还是免提外放都顺滑对答。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：全双工 Live 语音会话与 Barge-in 打断闭环",
                    "caption": "全双工通道上并行跑音频上行与下行流；端侧 VAD 检测真人开口即清空播放管并上报实际播放毫秒数截断记忆。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 浏览器开启 AEC 麦克风采集上行帧"] --> B{"② 端侧 VAD 是否侦测真人开口？"}
                          B -->|"正常对话中"| C["③ 双向 Live 流实时推音频给模型并收流"]
                          C --> D["④ 经过微 Jitter Buffer 平滑播放声音"]
                          B -->|"正在播音时被打断"| E["⑤ 立刻清空本地音频播放队列并停止发声"]
                          E --> F["⑥ 上报 interrupt + 已播放 played_ms 截断上下文"]
                          F --> C
                    """),
                },
                "real_cases": [
                    {
                        "title": "传统串行语音客服延迟 3.4 秒被吐槽“像卫星电话”，切换 Live 全双工降到 380ms",
                        "scene": "英语口语陪练应用原本采用“用户说完停 1 秒 → ASR → LLM 全句生成 → TTS 合成”四段串联。",
                        "before": "学员每次说完都要干等三四秒才听到回复，且想打断纠正发音时必须傻等老师把整段点评念完。",
                        "after": "迁移到全双工 WebSocket/WebRTC Live 会话，并在前端 AudioWorklet 里实现毫秒级队列清空与 `played_ms` 上报截断。",
                        "result": "首音延迟从 3.4 秒降到 380ms，打断插话响应在 150ms 内静音，日均会话时长翻倍。",
                    },
                    {
                        "title": "手机免提外放场景 AI 总“自己打断自己”，打开 AEC + 双态能量门限立刻治好",
                        "scene": "车载与客厅场景下用户不戴耳机，直接用手机扬声器免提和语音助手聊行程。",
                        "before": "只要助手一出声，手机麦克风立刻把扬声器回声当成真人说话触发 Barge-in，助手刚吐出两个字就瞬间闭嘴，全场陷入死寂。",
                        "after": "采集流强制开启浏览器 `echoCancellation`、噪声抑制与自动增益，并在本地播音期间动态抬高 VAD 唤醒置信度门槛。",
                        "result": "回声误打断率从 45% 降到 1% 以下，用户真正开口插话时依然能第一时间拦停。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "LiveKit Agents",
                        "repo_or_url": "https://github.com/livekit/agents",
                        "problem": "自建纯 WebSocket 传音频在公网弱网下丢包严重、抖动难控，且缺少现成的房间连接、VAD 打断与多人音视频调度底座。",
                        "solution": "基于 WebRTC（UDP 优先抗丢包）与服务端 Agent 框架，内置 Silero VAD 抢话检测、回声控制与流式音频轨道调度。",
                        "takeaway": "严肃生产级实时语音优先选 WebRTC 通道扛弱网，不要用 TCP WebSocket 硬扛跨网高丢包音频。",
                    },
                    {
                        "name": "Pipecat",
                        "repo_or_url": "https://github.com/pipecat-ai/pipecat",
                        "problem": "实时音视频 Agent 涉及传输、VAD、STT/LLM/TTS 或 Live API、中断信号与缓冲帧拼接，手写异步状态机极易耦合出错。",
                        "solution": "采用轻量 Frame Pipeline 架构把音频帧、打断控制帧和上下文截断帧统一串成双向流，开箱对接多种 Live 模型与传输层。",
                        "takeaway": "把打断信号（Interruption Frame）当成高优先级控制消息在管线中广播，能干净解耦缓冲清理和状态重置。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要像打电话一样自然对答、允许用户随时抢话打断并切换话题的实时语音交互",
                        "语音陪伴、外语陪练、客服连麦、驾驶或厨房等解放双手的交互应用",
                        "端到端首音延迟预算要求低于 500ms 的实时音视频产品",
                    ],
                    "avoid_when": [
                        "对录音内容做离线高精度会议纪要或法务审计归档（应走 `mm-02` 并发离线转写，成本低且更稳）",
                        "不需要连续语音抢话、只靠用户点一下麦克风录一句短指令然后慢慢展示长文本卡片的轻量场景",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "打断时只给后台发个取消信号，却忘了立刻清空浏览器正在排队的音频缓冲",
                        "good": "端侧 VAD 触发瞬间先做 `playbackQueue.clear()` 秒静音，再异步发中断与截断信息",
                        "why": "本地喇叭哪怕已经多收了 2 秒缓存音频，不清队列用户听起来就是“打断根本没反应，还在一直念”。",
                    },
                    {
                        "bad": "被打断后仍把服务端已生成的全部 200 字回复原封不动留进对话历史",
                        "good": "随中断信号上报本地实际播出的 `played_ms`（或已播放字数），只把真放进耳朵的内容留在记忆里",
                        "why": "保留没播出来的字会让下一轮模型误以为用户已经听过重要前提，造成沟通逻辑断层。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "浏览器端采集音频强制配置 `echoCancellation: true, noiseSuppression: true`，避开免提自激误打断。",
                        "在音频播放播放器（AudioWorklet）中维护低水位 Jitter Buffer 与可瞬间重置的播放代次版本号 `turnEpoch`。",
                        "端侧 VAD 监测到用户开口时立即递增 `turnEpoch` 并清零本地播放队列，毫秒级静音。",
                        "向后端发送 `interrupt` 控制包并带上已播放毫秒数 `played_ms`，确保后端同步中止生成并裁齐上下文。",
                    ],
                    "prompt_title": "一键复制：让 AI 写出带 Barge-in 清队列与抗抖动缓冲的语音客户端控制器",
                    "prompt_template": _block(r"""
                        请帮我用 TypeScript 写一个全双工实时语音客户端的音频播放与打断控制器：
                        1. 维护音频输出缓冲队列与微型 Jitter Buffer（最小起播水位 60ms~80ms），防止弱网到包抖动造成爆音卡顿。
                        2. 维护当前回复轮次标识 `currentTurnId` 与精确累计已播放时长 `playedMs`。
                        3. 提供 `handleUserBargeIn()` 方法：一旦端侧 VAD 监测到用户开口抢话，必须在 10ms 内清空本地待播队列、停止当前 AudioNode 发声，并向服务端发送 `{ type: "interrupt", turnId, playedMs }` 用于截断未播上下文。
                        4. 所有迟到抵达的旧 `turnId` 音频分片必须直接丢弃，绝不允许死灰复燃播出来。
                    """),
                },
            },
            "content_markdown": _block(r"""
                许多团队第一次做语音助手时，会直接把“录音转文字 → 大模型生成整段文本 → 语音合成”串成一条龙。结果说一句话要等三秒多才开口，用户一旦急着插话，机器依然把排好队的十秒废话念完才肯停，沟通感瞬间崩溃。要把语音对话做成自然连麦体验，关键在全双工通道、秒级打断清队列与弱网抗抖这三件事。

                ### 1. 全双工 Live 通道：把“发报机”换成“对讲专线”

                串行管线的最大死穴在于“等前一步彻底干完才开始下一步”。切换到基于 **WebRTC 或 WebSocket 的全双工 Live API** 后，浏览器一边实时推入麦克风音频碎片，服务端一边直接流式吐出回复声波，不再傻等整段字写完再合成，把 **首音延迟（TTFA）** 直接压进 400 毫秒内。

                ### 2. Barge-in 开口打断：秒清播放管 + 截断未播记忆

                真人聊天最常发生抢话，处理 **Barge-in（开口打断）** 绝不能只发一条请求给后端就算完。端侧 VAD（语音活动检测）一旦听见用户开口，必须在本地立刻做两件事：第一，**瞬间清空音频播放队列** 并丢弃迟到的旧轮次音频块，做到开口即静音；第二，把真实已播放进用户耳朵的毫秒数 **`played_ms`** 报给后台，截断那些“模型生成了但根本没放出来”的半截台词，防止污染下一轮记忆。

                ### 3. 弱网抖动缓冲与回声消除：稳住真实环境

                真实移动网络数据包总是忽快忽慢，外放模式下扬声器声音还极易回流进麦克风引起“自己打断自己”。客户端必须开启硬件级 **AEC 回声消除**，并在播放侧设置几十毫秒的小水位 **Jitter Buffer（抖动缓冲）**，才能同时保住音质连贯和毫秒级打断手感。
            """),
            "code_examples": [
                {
                    "title": "生产级骨架：支持 Barge-in 秒清队列、轮次防串与弱网水位的语音播放控制器",
                    "language": "typescript",
                    "code": _block(r"""
                        export interface InterruptSignal { type: "interrupt"; turnId: string; playedMs: number }

                        export class DuplexAudioQueueController {
                          private activeTurnId = "";
                          private queue: Float32Array[] = [];
                          private playedSamples = 0;
                          private primed = false;
                          private readonly minBuf: number;

                          constructor(private sr = 24000, private emit: (m: InterruptSignal) => void, jitterMs = 80) {
                            this.minBuf = Math.floor((sr * jitterMs) / 1000);
                          }

                          pushChunk(turnId: string, pcm: Float32Array): void {
                            if (turnId !== this.activeTurnId) return; // 丢弃被打断旧轮次的迟到残包
                            this.queue.push(pcm);
                            const buf = this.queue.reduce((acc, b) => acc + b.length, 0);
                            if (!this.primed && buf >= this.minBuf) this.primed = true;
                          }

                          handleUserBargeIn(nextTurnId: string): void {
                            const playedMs = Math.round((this.playedSamples / this.sr) * 1000);
                            const prev = this.activeTurnId;
                            this.queue = [];
                            this.primed = false;
                            this.playedSamples = 0;
                            this.activeTurnId = nextTurnId;
                            if (prev) this.emit({ type: "interrupt", turnId: prev, playedMs });
                          }
                        }
                    """),
                    "explanation": "核心做好三层防线：1）`minBufferSamples` 充当 80ms 弱网抗抖蓄水池；2）`handleUserBargeIn` 一瞬清零队列并上报真实 `playedMs` 截断上下文；3）用 `activeTurnId` 拦截打断后迟到的旧音频包。",
                }
            ],
            "hands_on_task": {
                "title": "在语音对话 Demo 中实现“开口即清播放列 + 上报已播放毫秒数”",
                "goal": "消除打断后残留语音继续播出的叠音现象，并确保免提外放场景不会自己打断自己。",
                "deliverable": "包含 `echoCancellation` 采集配置、Jitter Buffer 播放队列与 `handleUserBargeIn` 逻辑的前端音频控制模块。",
                "checklist": [
                    "浏览器麦克风获取时已明确开启 `echoCancellation: true` 与噪声抑制",
                    "AI 播音到一半用户开口打断，本地在 150ms 内停止发声且迟到音频片被 `turnId` 拦截丢弃",
                    "抓包验证服务端收到了精确 `playedMs` 并成功截断了未播出口的上下文文本",
                ],
            },
            "resources": [
                {
                    "title": "LiveKit Agents 实时音视频框架",
                    "url": "https://github.com/livekit/agents",
                    "type": "repo",
                    "note": "生产级 WebRTC 语音 Agent 框架，内置打断控制与弱网传输。",
                },
                {
                    "title": "Pipecat 多模态语音管线仓库",
                    "url": "https://github.com/pipecat-ai/pipecat",
                    "type": "repo",
                    "note": "开源实时语音/视频 Agent 流式编排框架，深入学习 Frame 与打断信号流。",
                },
                {
                    "title": "MDN WebRTC API 官方文档",
                    "url": "https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API",
                    "type": "docs",
                    "note": "浏览器端低延迟媒体采集、回声消除约束与实时流传输基础手册。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "语音助手播音到一半时用户开口说“停，换个问题”。开发人员只在后端停止了继续生成新音频，却发现浏览器喇叭接下来两秒还在念旧内容并和新作答混在一起，漏了哪步？",
                    "options": [
                        "忘了把采样率从 24kHz 调到 48kHz",
                        "后端忘了改用更大的模型",
                        "用户在说话前没有先点击页面刷新按钮",
                        "前端端侧检测到打断时，没有立刻清空本地音频播放队列并用 `turnId` 丢弃迟到的旧分片",
                    ],
                    "correct_index": 3,
                    "explanation": "网络在途音频包和本地缓冲池里的声音不会因为后端停算就自动消失，端侧必须同步秒清播放队列并按轮次丢弃迟到残包。",
                },
                {
                    "question": "打断发生时，为什么要让客户端把真实已播放的 `played_ms`（或字数偏移）上报给服务端去截断历史记录，而不是把大模型刚生成完的整段话留在上下文？",
                    "options": [
                        "为了把播放音频文件直接删掉节省硬盘",
                        "因为没放进用户耳朵的那后半段其实用户根本没听到，留进记忆会导致下一轮模型产生认知错位",
                        "因为大模型上下文只接受整数毫秒参数",
                        "为了让用户下一句不能再使用麦克风",
                    ],
                    "correct_index": 1,
                    "explanation": "只有用户实际听到的内容才算真正发生过的对话历史，精确截断未播部分才能维持多轮逻辑一致。",
                },
                {
                    "question": "在免提外放场景下上线语音助手后，发现 AI 每次刚念出半句话就突然莫名静音，排查发现它把自己的喇叭声当成用户在打断。该怎么同时开启“抗回声”与“抗网络抖动”？",
                    "options": [
                        "关闭所有本地 VAD，彻底禁用打断功能",
                        "要求用户必须拔掉麦克风只准打字",
                        "采集端开启浏览器 `echoCancellation: true` 回声消除并调高播音态 VAD 门限，同时播放侧维持小水位 Jitter Buffer 平滑卡顿",
                        "把网络数据包全部改成同步阻塞发送",
                    ],
                    "correct_index": 2,
                    "explanation": "硬件 AEC + 播放态门限防回声自激，小水位 Jitter Buffer 平滑弱网抖动，双管齐下兼顾自然对答与音质连贯。",
                },
            ],
        },
        {
            "id": "mm-05-consistent-media-gen",
            "title": "可控生图与分镜一致性管线",
            "subtitle": "告别随机抽盲盒和“鬼画符汉字”：风格契约锁主角 + 纯无字底图叠矢量浮层 + WebP 统一裁切",
            "stage": "L3 · 实时交互与生成管线",
            "stage_order": 3,
            "difficulty": "intermediate",
            "estimated_minutes": 55,
            "tags": ["无字底图", "SVG 浮层", "风格蓝图契约", "智能裁切", "WebP 转码"],
            "prerequisites": ["mm-03-visual-video-rag"],
            "branch_label": "路线 B · 多模态内容生产",
            "summary": (
                "把生图模型直接搬进产品里画连环分镜或配图，最常见两大灾难就是“图里中文字全成鬼画符”和“每一幕主角换一张脸”。"
                "这节课带你走进“绘本画室与排版台”，掌握底图与文字彻底剥离、风格蓝图契约锁定一致性和自动裁切压缩上线的工业管线。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "让 AI 当只管画干净插画的画师，字和气泡交回活字排版师用透明胶片叠上去",
                    "metaphor": (
                        "直接在生图提示词里写“在画面左上角写中文标题‘防卡死网关’”，就像逼一个根本不认识汉字的外国插画师硬临摹中文书法——"
                        "画出来的多半是歪扭鬼画符，而且产品经理临时改一个字就得整幅画撕了重画！成熟画室会把工作分成两半：先用风格规范板钉牢主角的三视图、服装配色与构图比例（风格契约），"
                        "让生图模型只画**绝对不带任何文字和气泡的纯净无字底图**；接着再铺上前端的透明矢量胶片（SVG/HTML 浮层）印上清晰锐利的中文标题与聚光坐标，最后裁准 16:9 压成轻量 WebP 装订成册。"
                    ),
                    "pain_point": (
                        "图里直接让 AI 写中文频繁出现错别字乱码且无法事后编辑；分镜连画 5 张图时主角发型衣服每幕乱变；"
                        "生成出来的原图是 4MB 的 PNG 或奇怪正方形比例，直接放进网页把首屏加载拖到卡死、卡片排版到处跳动。"
                    ),
                },
                "glossary": [
                    {
                        "term": "纯无字底图 + SVG/HTML 浮层分离",
                        "plain": "强制生图模型只生成无文字、无 UI 气泡、无边框的纯净底画；所有文本标签、箭头与坐标提示由前端代码矢量渲染叠加。",
                        "analogy": "先请油画家专心画好水彩背景，最后要写的中文说明印在透明玻璃板上盖上去，改字永远不用动原画。",
                    },
                    {
                        "term": "风格蓝图契约（Style Blueprint）",
                        "plain": "把主角特征、固定色板、笔触光影与禁用元素抽取成不可变公共契约前缀，跨分镜共享并辅以参考图锁定一致性。",
                        "analogy": "给整个绘本组发一套统一的角色设定卡和标准色卡，保证第 1 页和第 20 页的小人长得一模一样。",
                    },
                    {
                        "term": "留白安全区构图（Safe Zone）",
                        "plain": "生成分镜底图时明确预留顶部/四周干净留白空间或四象限布局，供后续 SVG 标签与对话框叠加而不遮挡主角。",
                        "analogy": "拍杂志封面照时摄影师故意在人物头顶留出三分之一纯色天空，方便美编后期放杂志大标题。",
                    },
                    {
                        "term": "智能裁切与 WebP 瘦身",
                        "plain": "入库前用 Pillow / Sharp 自动按 16:9 目标画幅智能居中/安全区裁切，并转为有损高画质 WebP 压缩到百 KB 级。",
                        "analogy": "把高矮胖瘦不一的原画冲印纸统一放进标准相框裁整齐，再换成轻便耐看的小册子发行。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：批量生产 7 幕教学分镜图，“让 AI 直接画带字图”和“蓝图 + 无字分层”差在哪？",
                    "subtitle": "切换两种视觉生产流，看看乱码返工、主角变脸和 20MB 巨图卡顿怎么被彻底根治",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "产品要改插画里的一个中文术语",
                            "input_prompt": "7 幕系统原理插画上线前夕，教研需要把图上“语义路由”统一改名成“快慢分级路由”。",
                            "bad": {
                                "title": "踩坑裸奔做法：文字直接画死进图片里",
                                "badge": "推倒重画",
                                "steps": [
                                    {"label": "第1步图内嵌字", "detail": "提示词里要求生图模型把中文气泡和标签直接画在画布里", "state": "warn"},
                                    {"label": "第2步乱码频出", "detail": "每抽 5 张才勉强蒙对 1 张没缺胳膊少腿的汉字", "state": "warn"},
                                    {"label": "第3步改字崩盘", "detail": "临时改一个名词只能整套全部重抽重跑，连好构图也丢了", "state": "fail"},
                                ],
                                "outcome": "每次文案小调整都要花半天重新抽盲盒，且不同清晰度屏幕上文字依然糊成一团。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：纯无字底图 + 前端矢量层",
                                "badge": "一秒改字",
                                "steps": [
                                    {"label": "第1步纯画底图", "detail": "提示词严禁任何文字与气泡，留好四象限干净安全构图区", "state": "ok"},
                                    {"label": "第2步叠矢量层", "detail": "中文标牌、引导光束和提示框全由 SVG / HTML 实时叠加", "state": "ok"},
                                    {"label": "第3步改配置生效", "detail": "改文案只需改一行 JSON 词条，1 秒刷新零乱码且支持多语言", "state": "ok"},
                                ],
                                "outcome": "无论改多少遍文案、切多高清屏幕，文字永远像系统原生 UI 一样锐利无错。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "连画 7 幕连环分镜上线展示",
                            "input_prompt": "为一个新课程生成 7 张统一视觉风格的场景图，放进课程首页与学习页加载。",
                            "bad": {
                                "title": "踩坑裸奔做法：每幕单写提示词直出 PNG",
                                "badge": "串戏拖慢",
                                "steps": [
                                    {"label": "第1步自由发挥", "detail": "第 1 幕是扁平水彩、第 2 幕变赛博 3D、第 3 幕主角换了服装", "state": "warn"},
                                    {"label": "第2步尺寸杂乱", "detail": "有的正方形有的竖长条，塞进页面卡片全被强行拉伸裁歪", "state": "warn"},
                                    {"label": "第3步巨图堵网", "detail": "每张 3.8MB PNG 原图直接上线，7 幕一口气吃掉 26MB 流量", "state": "fail"},
                                ],
                                "outcome": "整套教程看起来像东拼西凑来的图库，手机端打开白屏转圈五秒钟。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：蓝图契约 + 自动裁切 WebP",
                                "badge": "统一轻快",
                                "steps": [
                                    {"label": "第1步锁蓝图头", "detail": "7 张图共享同一份 Style Blueprint 色板、画风与角色特征契约", "state": "ok"},
                                    {"label": "第2步裁准 16:9", "detail": "出图脚本统一智能裁切到标准 `1600×900` 安全比例不裁头", "state": "ok"},
                                    {"label": "第3步压成 WebP", "detail": "批量转为高质量 WebP（每张 ~160KB），整体体积砍掉 94%", "state": "ok"},
                                ],
                                "outcome": "整套课程插画仿佛出自同一位主美之手，网页端毫秒秒开不闪跳。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：从风格蓝图契约到无字底图 + 矢量浮层的可控生成流水线",
                    "caption": "先锁定风格角色契约并严禁底图出字，再经自动化 16:9 裁切与 WebP 瘦身，最终在前端叠加锐利矢量浮层。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 编写 Style Blueprint 风格与角色契约"] --> B["② 注入严禁文字/气泡约束生成纯无字底图"]
                          B --> C{"③ 是否满足无字且四象限留白干净？"}
                          C -->|"不通过"| B
                          C -->|"通过"| D["④ 自动裁切至统一 16:9 规格并转码 WebP"]
                          D --> E["⑤ 前端加载底图 + 叠加可编辑 SVG/HTML 浮层"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "课程平台彻底去掉图片内嵌 AI 文字后，文案返工耗时从两天降到一分钟",
                        "scene": "在线工程课程批量生成 23 组技术场景插画，最初把中文编号和吐槽气泡一起写进生图 Prompt。",
                        "before": "生图模型画中文经常出现“少笔画、错别字”，哪怕画面完美也得因一个错字整张丢弃重抽；上线后一旦改课名更是噩梦。",
                        "after": "彻底贯彻“模型只画纯无字四象限场景底图 + 前端 SVG/HTML 浮层贴坐标标签和对话框”，底图一次生成长期复用。",
                        "result": "全站插画实现了零错别字、任意分辨率 Retina 锐利渲染，还能一键做动画聚光与多语言切换。",
                    },
                    {
                        "title": "7 张课程原图从 27MB PNG 压成 1.2MB WebP，移动端首屏提速 6 倍",
                        "scene": "多图分镜页最初直接把模型返回的 2K 无损 PNG 丢进静态资源目录。",
                        "before": "单图高达 3.8MB 且长宽比略有偏差，用户在 4G 下打开学习页等待漫长，图片撑开时还会导致布局抖动（CLS）。",
                        "after": "在资源入库流水线中加入自动化裁切脚本：统一裁到精确 16:9（如 `1600×900`）并转码成 WebP（`quality=84`）。",
                        "result": "单图体积缩水到约 170KB，肉眼画质几乎无损，页面加载与切换动效变得丝般顺滑。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Sharp",
                        "repo_or_url": "https://github.com/lovell/sharp",
                        "problem": "AI 生图产物往往是数兆体积的非标准尺寸 PNG，直接给前端用会严重拖垮加载性能与排版对齐。",
                        "solution": "基于 libvips 的超高速图像处理管道，支持批量执行注意力安全裁切、精确缩放与高质量 WebP/AVIF 自动转码。",
                        "takeaway": "AI 生图结束只是半成品，工程流水线末尾必须有自动裁切、规格校验和格式压缩这最后一道质检门。",
                    },
                    {
                        "name": "ComfyUI",
                        "repo_or_url": "https://github.com/comfyanonymous/ComfyUI",
                        "problem": "单靠纯文本对话生成系列图片时，人物五官、画风色板和镜头比例每次随机漂移，很难形成整套品牌资产。",
                        "solution": "通过节点化工作流固化角色三视图参考、IP-Adapter/ControlNet 构图约束与统一种子参数，把生成过程变成可复现管线。",
                        "takeaway": "批量视觉一致性靠的不是“反复祷告调词”，而是把参考图、色板和构图约束写死进可重复执行的模板契约。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要批量生产系列配图、绘本分镜、教学图解或广告海报，要求角色与画风高度统一",
                        "画面上需要出现准确的中文标题、数字、数据指标或随时需要修改的多语言文案",
                        "需要将生成资产直接部署到 Web/App 生产环境，对画幅比例和首屏加载体积有硬性要求",
                    ],
                    "avoid_when": [
                        "只需要随手画一张仅供内部灵感冒泡的纯概念草图，不必投入精力搭建风格契约和裁切转码流",
                        "高度写实的纯摄影新闻配图场景（真实产品照或新闻现场严禁 AI 伪造替代真实摄影）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "在 Prompt 里要求模型“把中文标题、气泡和箭头直接画在图片里”",
                        "good": "提示词里强制写死“纯无字底图（No text, no labels, no speech bubbles）”，所有文字走前端 SVG/HTML 浮层",
                        "why": "位图里的文字既极易乱码又无法被搜索引擎选中或无损修改，图文分离才是最稳的工程架构。",
                    },
                    {
                        "bad": "把生图接口直出的 4MB 原始 PNG 直接放进项目 `public/` 目录上线",
                        "good": "建立自动化后处理：统一裁准目标画幅比例（如 16:9）并转为轻量 WebP",
                        "why": "原图不仅大 10~20 倍拖垮首屏，还会因为比例不一致造成前端响应式布局裁剪错位。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "编写一份全局 `StyleBlueprint` 契约：锁定主角造型、主辅色十六进制色卡、光影笔触以及禁止画字/水印的红线。",
                        "给每张分镜场景预留四象限安全区，让生成图把视觉主体落在坐标约定区内，方便后续悬浮标签不遮挡。",
                        "在产物落盘前强制跑一次自动化处理脚本（Pillow 或 Sharp）：检查宽高并裁切至 `16:9` 后转存为 `quality=84` 的 WebP。",
                        "前端读取底图路径与独立 JSON/TS 分幕规格，在客户端叠加清晰锐利的矢量标注、引导线与对话气泡。",
                    ],
                    "prompt_title": "一键复制：让 AI 写出“蓝图契约 + 无字守护 + 自动裁切 WebP”生产管线",
                    "prompt_template": _block(r"""
                        请帮我写一个 Python 多分镜可控生图后处理与契约组装模块：
                        1. 定义 Pydantic `StyleBlueprint`（包含角色固定描述、标准色板 hex、统一画风前缀，以及不可省略的 `negative_text_guard` 严禁画任何文字、水印与气泡规则）。
                        2. 编写 `build_scene_prompt(blueprint, scene_desc)`，将风格契约头、分镜描述与无字安全区约束拼装为确定性生图提示词。
                        3. 编写 `finalize_to_16_9_webp(src_bytes, out_path, width=1600, quality=84)` 函数，使用 Pillow 按 16:9 目标比例中心安全裁切并转码为轻量化 WebP 文件，校验体积压缩比后输出最终路径。
                    """),
                },
            },
            "content_markdown": _block(r"""
                许多产品接入生图模型做营销图或系列教学分镜时，往往停留在“单次抽盲盒”阶段：今天画出来的人物下一幕就换了脸，画面里自己画的中文标语满屏鬼画符，直接把 4MB 原图扔上网页还会卡死首屏。要把 AI 生图变成工业级资产流水线，核心靠底图文字分离、风格契约锁定与自动转码裁切这三板斧。

                ### 1. 纯无字底图 + 前端浮层：彻底根治文字乱码

                指望生图模型在位图里写好精准汉字，既容易缺笔少划，改一个标点符号还必须整张重抽。成熟方案是在工程契约中强制要求 **模型只画纯无字底图**，提示词明确禁止任何标签、文字与气泡，并预留好视觉安全留白区；所有的中文标题、坐标标签与对话框，全部交由前端 **SVG 或 HTML 矢量浮层** 在浏览器端精准叠加。

                ### 2. 风格蓝图契约：让跨幕分镜绝不串戏

                连续生成多幕故事图时，如果每张图都随手另起炉灶写描述，画风和主角衣着必然每张漂移。开画前必须先制定 **Style Blueprint（风格蓝图契约）**，把角色三视图特征、标准色板、线稿材质与构图规范写成固定契约前缀，让所有分镜提示词继承同一份底层约束。

                ### 3. 智能裁切与 WebP 轻量化：打通上线最后一公里

                生图模型返回的高分辨率 PNG 原图动辄三四兆，而且画幅比例偶有偏差。资产入库前务必经过自动化后处理脚本：**统一安全裁切到标准 16:9 比例**，再转为高画质 **WebP** 压缩进百 KB 级，网页才能稳稳秒开不抖动。
            """),
            "code_examples": [
                {
                    "title": "生产级骨架：风格蓝图无字契约 + Pillow 智能 16:9 裁切转 WebP",
                    "language": "python",
                    "code": _block(r"""
                        from io import BytesIO
                        from pathlib import Path
                        from PIL import Image
                        from pydantic import BaseModel

                        class StyleBlueprint(BaseModel):
                            character_lock: str
                            palette_hex: list[str]
                            art_direction: str
                            no_text: str = "pure textless illustration, zero words, zero bubbles"

                        def build_consistent_prompt(bp: StyleBlueprint, scene: str) -> str:
                            return f"{bp.art_direction}. {bp.character_lock}. {', '.join(bp.palette_hex)}. {scene}. {bp.no_text}."

                        def crop_16_9_and_save_webp(raw: bytes, out_path: Path, width: int = 1600) -> int:
                            rgb = Image.open(BytesIO(raw)).convert("RGB")
                            w, h = rgb.size
                            if w / h > 16 / 9:
                                nw = int(h * 16 / 9)
                                rgb = rgb.crop(((w - nw) // 2, 0, (w + nw) // 2, h))
                            else:
                                nh = int(w * 9 / 16)
                                rgb = rgb.crop((0, (h - nh) // 2, w, (h + nh) // 2))
                            out = rgb.resize((width, int(width * 9 / 16)), Image.Resampling.LANCZOS)
                            out_path.parent.mkdir(parents=True, exist_ok=True)
                            out.save(out_path, format="WEBP", quality=84)
                            return out_path.stat().st_size
                    """),
                    "explanation": "把“无字底图守护约束”与“人物色板契约”写死进 `build_consistent_prompt`，并在落盘前通过 `crop_16_9_and_save_webp` 自动裁准 16:9 与压小 90% 以上的体积。",
                }
            ],
            "hands_on_task": {
                "title": "为一套 4 幕故事插画搭建“无字契约 + 16:9 WebP 转码 + 矢量浮层”管线",
                "goal": "验证无需改原图即可通过前端层修改中文标签，并把多张 PNG 原图统一裁切压缩至 200KB 以内。",
                "deliverable": "风格契约 Prompt 模板、16:9 WebP 批量转码脚本及叠上矢量标牌的网页展示截图。",
                "checklist": [
                    "生成的底图画面干净，不含任何畸形汉字、字母或写死在像素里的对话框",
                    "同一组 4 张分镜共享 `StyleBlueprint` 契约头，主角造型与主色调高度统一",
                    "经自动化脚本裁切转码后，全部资产均为精确 `1600×900` 尺寸且单张小于 220KB",
                ],
            },
            "resources": [
                {
                    "title": "Gemini 图像生成与编辑官方指南",
                    "url": "https://ai.google.dev/gemini-api/docs/image-generation",
                    "type": "docs",
                    "note": "掌握参考图约束、风格一致性与高画质构图控制参数。",
                },
                {
                    "title": "Sharp 高性能 Node 图像处理仓库",
                    "url": "https://github.com/lovell/sharp",
                    "type": "repo",
                    "note": "服务端智能裁切、缩放与 WebP/AVIF 高速批量转码利器。",
                },
                {
                    "title": "MDN SVG 矢量浮层官方手册",
                    "url": "https://developer.mozilla.org/en-US/docs/Web/SVG",
                    "type": "guide",
                    "note": "配合底图做响应式坐标标注、引导连线与任意缩放锐利文字层。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "做一组包含大量中文名词和箭头注释的科普插画时，直接在生图 Prompt 里让 AI 把中文字画进图里，最致命的工程问题是什么？",
                    "options": [
                        "生成的图片分辨率只能是黑白的",
                        "图内汉字极易错乱畸形，且日后业务改一个字就必须整张重抽无法无损修改",
                        "WebP 格式不支持显示任何颜色的文字",
                        "前端浏览器无法展示包含中文像素的 PNG 图片",
                    ],
                    "correct_index": 1,
                    "explanation": "把文字画死在位图里既难保零错字，又彻底丧失了动态编辑、无障碍阅读与高清矢量缩放能力。",
                },
                {
                    "question": "连续为一个故事生成 6 张分镜图时，发现前 3 张和后 3 张的画风材质、主角衣服颜色全乱变，应该怎么工程化治理？",
                    "options": [
                        "把 6 张图全都调成极低分辨率糊在一起",
                        "每次生成前随机更换不同的艺术风格流派",
                        "放弃生成连环图，每页放同一张图片不动",
                        "抽象出统一的 `StyleBlueprint` 契约头（锁死角色特征、标准色板与材质）并搭配三视图/参考图约束",
                    ],
                    "correct_index": 3,
                    "explanation": "用不变的风格契约头加参考图锁定跨幕一致性，才能让多张图看起来出自同一套体系。",
                },
                {
                    "question": "多张模型直出的 4MB 原始 PNG 直接放进网页展示，既拖慢首屏加载又因为宽高比略异把卡片撑歪。上线前自动化流水线必须补哪两道处理？",
                    "options": [
                        "按统一 16:9（如 `1600×900`）标准安全裁切，并批量转码为高质量轻量 WebP",
                        "把所有 PNG 放大一倍改成 BMP 无损格式",
                        "在前端 CSS 里直接用 `blur()` 把整张图片糊掉",
                        "让用户每次打开网页自己手动裁剪图片",
                    ],
                    "correct_index": 0,
                    "explanation": "统一规格裁切消除布局跳动，WebP 压缩将体积压低 90% 以上大幅优化加载性能。",
                },
            ],
        },
        {
            "id": "mm-06-edge-vision-coach",
            "title": "端云协同与实时视觉感知",
            "subtitle": "告别高清视频狂塞云端烧穿账单：端侧 MediaPipe 本地算骨骼 + 动作达峰拼 2×2 网格轻量诊断",
            "stage": "L4 · 端云协同与导演成片",
            "stage_order": 4,
            "difficulty": "advanced",
            "estimated_minutes": 60,
            "tags": ["MediaPipe", "WebGPU", "动作门控", "2×2 时序网格", "端云协同"],
            "prerequisites": ["mm-04-realtime-voice-live"],
            "branch_outcome": "终局：交付低延迟实时语音与视觉教练应用",
            "summary": (
                "把实时摄像头画面每秒 30 帧全部往云端视觉大模型塞，不仅网络堵车延迟两秒，五分钟运动指导就能烧红账单。"
                "这节课带你走进“智能运动与本地感知实验室”，拆解 SmartDiagram 视觉教练同款架构：浏览器端侧免费算满 30fps 骨骼角度，只在达峰瞬间把 4 帧拼成 2×2 时序网格轻装上云流式纠偏。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "门卫小芯片本地免费盯紧动作曲线，只有动作做到顶点那一下才拍一组四连拍请远方教练诊断",
                    "metaphor": (
                        "做 AI 运动教练或实操监考时，如果把健身房高清监控每秒 30 张照片全都专车送去总部给名师看——"
                        "马路瞬间堵成停车场，95% 时候学员只是站着喘气根本没开始发力，专家费却一分不少照扣！聪明的实验室把高频巡检留在本地摄像头旁的绿光小芯片上："
                        "浏览器自己用 MediaPipe / WebGPU 免费跑 30fps 骨骼关键点，实时算出膝盖和手肘夹角；只有动作刚好下探到达峰触发门控那一瞬，"
                        "才抓出前后 4 帧拼成一张轻巧的 2×2 四格过程拼图送上云端，总教练看清来龙去脉一秒给出语音和画面建议。"
                    ),
                    "pain_point": (
                        "全帧高频上传导致带宽占用暴涨、云端视觉 Token 账单飙红且画面声音永远慢两拍；"
                        "若只截单张静态照片问 VLM，模型根本分不清用户“正在往下蹲”还是“已经起身”，误判率居高不下。"
                    ),
                },
                "glossary": [
                    {
                        "term": "端侧高频感知（Edge 30fps）",
                        "plain": "利用浏览器 WebAssembly / WebGPU 本地运行 MediaPipe 骨骼或手势模型，零服务器算力、零网络传输实现 30fps 连续追踪。",
                        "analogy": "就像把心率手环戴在自己手腕上秒秒测脉搏，不用每秒打一次长途电话让医院化验。",
                    },
                    {
                        "term": "动作触发门控（Peak Trigger Gate）",
                        "plain": "基于本地关节夹角、角速度或状态机判断动作是否进入临界达峰点，仅在有效发力或违规瞬间放行上云请求并设冷却窗。",
                        "analogy": "智能测速相机平时根本不拍照浪费胶卷，只有车子真超速压线那一刻才咔嚓闪灯。",
                    },
                    {
                        "term": "2×2 时序网格拼图（Temporal Grid）",
                        "plain": "将触发时刻前后的 4 个关键帧按顺序编号拼成 1 张 2×2 组合图送云端，既只花 1 张图的费用又让 VLM 看清动态轨迹。",
                        "analogy": "给裁判寄一张带“①起→②落→③最低点→④起”四格连环画，比单送一张静止照片好懂十倍。",
                    },
                    {
                        "term": "原始视频不出端（Privacy-First）",
                        "plain": "日常连续视频帧全部留在客户端内存即算即丢，仅上传触发诊断瞬间的低清拼图和数值角度，极大保护隐私。",
                        "analogy": "只把摔倒那一瞬的动作简图拿去问医生，平时在家里走来走去的录像半秒都不会离开自己手机。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：打造 AI 深蹲与姿势教练，“全帧上云”和“端侧门控 + 2×2 拼图”差在哪？",
                    "subtitle": "切换两种端云分工策略，对比延迟、账单和动作轨迹判断准确度",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "用户连续做 20 分钟居家深蹲训练",
                            "input_prompt": "需要全程盯住膝盖内扣与下蹲深度，并实时语音弹出姿势纠正建议。",
                            "bad": {
                                "title": "踩坑裸奔做法：每秒 2~5 帧无脑传原图",
                                "badge": "账单爆炸",
                                "steps": [
                                    {"label": "第1步全量推流", "detail": "不管站着休息还是喝水，每 500ms 截一张高清图直传云端", "state": "warn"},
                                    {"label": "第2步队列堵死", "detail": "20 分钟发出 2400 次 VLM 请求，网络一抖队列积压 5 秒以上", "state": "warn"},
                                    {"label": "第3步贵且迟钝", "detail": "单次训练烧掉几十元视觉账单，提醒播出来时动作早做完了", "state": "fail"},
                                ],
                                "outcome": "算力烧钱速度惊人，用户体感延迟卡顿，产品根本无法大规模免费或平价开放。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：MediaPipe 30fps + 峰值门控",
                                "badge": "省 95% 费",
                                "steps": [
                                    {"label": "第1步本地零元跑", "detail": "浏览器端 MediaPipe 30fps 实时计算髋、膝、踝三维夹角", "state": "ok"},
                                    {"label": "第2步达峰拼四格", "detail": "检测到膝角触底达峰或内扣越界，在离屏画布拼出 2×2 时序图", "state": "ok"},
                                    {"label": "第3步流式秒诊断", "detail": "连同角度数值上云，流式吐出精准点评并在起身时同步播报", "state": "ok"},
                                ],
                                "outcome": "全程只触发 30 多次轻量云端诊断，省掉 95% 流量费用，且语音指导精准踩在发力点。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "判断用户“是否完成有效动作轨迹”",
                            "input_prompt": "VLM 需要判断用户是“半程偷懒没蹲到位就起身”，还是“标准全幅度蹲到底”。",
                            "bad": {
                                "title": "踩坑裸奔做法：只拍单张静态图送审",
                                "badge": "盲人摸象",
                                "steps": [
                                    {"label": "第1步单帧抽样", "detail": "抓一张膝盖弯曲约 110 度的瞬间静态图发给云端模型", "state": "warn"},
                                    {"label": "第2步丢失方向", "detail": "模型看不出接下来会继续下蹲还是已经开始往回站起", "state": "warn"},
                                    {"label": "第3步频繁误判", "detail": "明明正在往下蹲的过程中，却被冤枉提示“蹲太浅”", "state": "fail"},
                                ],
                                "outcome": "教练整场误报瞎指挥，用户很快关掉摄像头不再信任产品。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：2×2 带标号时序网格",
                                "badge": "看穿过程",
                                "steps": [
                                    {"label": "第1步环形缓存帧", "detail": "客户端本地维护最近 1.2 秒的小型环形历史帧缓存", "state": "ok"},
                                    {"label": "第2步带号拼网格", "detail": "触发门控时取 `[t-450ms, t-150ms, peak, t+150ms]` 标上 ①②③④", "state": "ok"},
                                    {"label": "第3步对齐数值判", "detail": "云端 VLM 一眼看清完整下降转折轨迹，结合最低角度准确评判", "state": "ok"},
                                ],
                                "outcome": "一次单图调用就具备完整时间动态理解力，错怪误报率暴跌 80%。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：端侧 30fps 感知 + 达峰门控 + 2×2 网格云端协同架构",
                    "caption": "高频计算与隐私帧留在本机零成本跑满，低频高价值的时序拼图才送云端流式诊断，打通实时视觉与语音反馈。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 浏览器摄像头 30fps 本地输入"] --> B["② MediaPipe / WebGPU 本地零成本算骨骼角度"]
                          B --> C["③ 写入本地 1.2s 环形历史帧缓冲"]
                          B --> D{"④ 动作是否达峰或姿势告警且过冷却窗？"}
                          D -->|"常规站立或未触发"| A
                          D -->|"触发动作门控"| E["⑤ 离屏 Canvas 拼接 2×2 四格时序网格"]
                          E --> F["⑥ 网格图 + 本地角度指标送云端 VLM 流式诊断"]
                          F --> G["⑦ 实时弹出纠偏卡并联动语音播报"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "SmartDiagram 视觉教练实验室：端侧三合一感知 + 2×2 拼图把每次训练费用压到几分钱",
                        "scene": "网页端在线姿态、手部与面部视觉分析教练需要高响应度反馈，同时又要扛住长时间连续训练成本。",
                        "before": "早期把摄像头抽帧持续直传大模型，不仅每分钟耗费大量视觉 Token，网络略微波动建议就滞后两三个动作节拍。",
                        "after": "将高频骨骼角度提取全部下沉到浏览器 MediaPipe + WebGPU 跑 30fps，只在峰值触发窗口截取 4 帧拼成 2×2 网格附带精确关节角发送给云端 VLM。",
                        "result": "节省了超过 95% 的视频上传带宽与大模型账单，流式点评能精准配合用户节奏实时弹出。",
                    },
                    {
                        "title": "用 2×2 时序网格替代单张图，解决了“分辨不出下蹲中还是已起身”的误判难题",
                        "scene": "康复理疗引导程序要求识别患者抬臂复健动作是否出现代偿耸肩与提前下落。",
                        "before": "每次单传 1 张静止帧给 VLM，模型只能看到手臂停在半空，频繁误报“未举到最高点”，引起患者困惑。",
                        "after": "改成本地记录 1 秒环形帧缓冲，触顶折返时抽出等间隔 4 帧合成为带左上标号的 2×2 时序拼接图上云。",
                        "result": "VLM 对动作起落转折方向的理解准确率大幅跃升，单次诊断信息密度提升 4 倍而 Token 价格不变。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Google MediaPipe",
                        "repo_or_url": "https://github.com/google-ai-edge/mediapipe",
                        "problem": "把人像骨骼、手掌关节、面部微表情这些高频实时识别任务全部丢给云端服务器，算力成本和延迟根本无法承受。",
                        "solution": "提供直接在浏览器 WebAssembly / WebGPU 与移动端本地跑满 30fps 的高精度视觉轻量模型（Pose/Hand/Face Landmarker）。",
                        "takeaway": "端侧能免费且确定性算出来的坐标和角度（距离、夹角、速度），永远不要花钱发去云端让大模型估算。",
                    },
                    {
                        "name": "Transformers.js",
                        "repo_or_url": "https://github.com/huggingface/transformers.js",
                        "problem": "除了姿态骨骼之外，端侧应用有时还需要本地跑轻量目标检测、图像特征或端侧小模型做预筛门控。",
                        "solution": "借助 ONNX Runtime Web 与 WebGPU，直接在浏览器沙箱里本地执行轻量视觉与多模态推理任务。",
                        "takeaway": "善用浏览器本地越来越强的 WebGPU 算力做第一道滤网，让云端旗舰模型只负责最关键的语义诊断。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "健身指导、康复评估、乐器手型纠正、实验操作安全巡检等需要盯紧连续人体或物体动态的实时应用",
                        "面临高昂视觉 API 账单和带宽限制，需要通过端侧滤波大幅削减上云帧率",
                        "对隐私保护要求极高，不希望连续监控画面离开用户本地设备",
                    ],
                    "avoid_when": [
                        "离线上传一份已经拍好的完整录像做深度回顾分析（直接走 `mm-03` 关键帧抽样批处理即可）",
                        "只需要用户手动点击拍一张静态照片问问题的低频情景，不必强行引入 30fps 本地视觉引擎",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "把浏览器 1080p 摄像头每半秒截图直接推给云端 VLM",
                        "good": "端侧 MediaPipe 本地免费算 30fps 骨骼角度，仅在动作达峰或越界时拼 2×2 图低频上云",
                        "why": "95% 的平庸过渡帧毫无诊断价值，本地算骨骼做触发门控可直接把成本和带宽打掉一个数量级。",
                    },
                    {
                        "bad": "触发门控后只传孤零零 1 张瞬间照片给云端模型评价动作好坏",
                        "good": "从本地环形缓冲取出“前—中—峰—后”4 帧合成 1 张带编号的 2×2 时序网格再发送",
                        "why": "动作是动态过程，单帧照片缺少运动方向与发力轨迹，2×2 网格用同一份视觉价格补齐了时序上下文。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "在前端接入 MediaPipe Pose/Hand Landmarker，利用 `requestAnimationFrame` 本地算出关键关节角度（如膝角、肘角）。",
                        "维护一个固定长度的离屏图像环形队列（如最近 30 帧缩略图），不向网络发送任何连续帧。",
                        "编写峰值门控状态机：监测角度经过局部最低点拐回且距离上次诊断大于 `cooldownMs`（如 2500ms）时触发一次诊断。",
                        "将挑出的 4 帧绘制到一张 `768×768` 离屏 Canvas 的 2×2 象限上，附加精确本地角度数值流式发往后端 VLM 并在语音流中提示。",
                    ],
                    "prompt_title": "一键复制：让 AI 实现端侧关节角门控 + 2×2 时序网格拼图触发器",
                    "prompt_template": _block(r"""
                        请帮我用 TypeScript 写一个浏览器端“视觉动作门控与 2×2 时序拼图生成器”：
                        1. 编写三点关节夹角计算函数 `calcJointAngleDeg(a, b, c)`（输入 MediaPipe 归一化关键点）。
                        2. 维护一个长度 36 帧的环形帧缓存和冷却计时器 `cooldownMs = 2500`，防止同一秒内连续触发多次云端调用。
                        3. 编写峰值拐点状态机：当检测到关节角度下探到低于阈值后开始回升（达峰），从环形缓存取出 `[t-450ms, t-150ms, peak, t+150ms]` 共 4 帧。
                        4. 使用离屏 Canvas 将这 4 帧合成为 1 张带清晰象限编号（1..4）的 `768×768` WebP/JPEG 2×2 时序网格图并触发云端诊断回调。
                    """),
                },
            },
            "content_markdown": _block(r"""
                许多实时视觉产品做着做着就被迫下线，不是模型不够聪明，而是把每秒 30 帧的高清画面源源不断传给云端视觉大模型——网络大堵车导致指导慢半拍，五分钟健身视频烧掉的账单比真人私教还贵。要把视觉教练与感知交互真正做进生产，必须学会让端侧承担高频算力、让云端只干低频精诊的端云协同架构。

                ### 1. 浏览器端侧 30fps 感知：零账单盯紧每毫秒动态

                借助 **MediaPipe 与 WebGPU**，现代浏览器完全能在本地显卡和 CPU 上零服务器成本跑满 30fps 骨骼、手部与姿态关键点提取，并利用向量点积算出精确关节夹角。更妙的是，常规视频流全程留在本地内存即算即丢，原始画面压根不离开用户设备，从根源兼顾零费用与强隐私。

                ### 2. 动作触发门控：只在“高光拐点”惊动云端

                用户站着喘气、准备动作或重复平缓过渡时，根本不需要任何大模型介入。在客户端写好一套轻量级 **峰值触发门控（Peak Trigger Gate）** 状态机：只有当本地角度波形下探触底回升或姿态指标突破告警阈值，并且走过预设冷却时间窗时，才真正放行一次云端诊断请求，一举砍掉 95% 以上的无效上传。

                ### 3. 2×2 时序网格拼图：用单图价钱传递动态过程

                仅仅截一张孤零零的静止照片发给云端 VLM，模型往往分不清用户正在下蹲还是正准备站起来。成熟做法是配合客户端环形帧缓冲，把动作峰前后的 4 个关键瞬间在离屏画布拼成一张带编号的 **2×2 时序网格图** 连同本地角度数字一起上云流式诊断，再结合全双工语音播报给出即刻指导。
            """),
            "code_examples": [
                {
                    "title": "生产级骨架：浏览器关节夹角峰值门控 + 2×2 时序网格合成器",
                    "language": "typescript",
                    "code": _block(r"""
                        export interface Point2D { x: number; y: number }

                        export function calcJointAngleDeg(a: Point2D, b: Point2D, c: Point2D): number {
                          const [bax, bay, bcx, bcy] = [a.x - b.x, a.y - b.y, c.x - b.x, c.y - b.y];
                          const denom = Math.hypot(bax, bay) * Math.hypot(bcx, bcy) || 1e-6;
                          const cos = Math.max(-1, Math.min(1, (bax * bcx + bay * bcy) / denom));
                          return (Math.acos(cos) * 180) / Math.PI;
                        }

                        export function compose2x2TemporalGrid(
                          frames: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement],
                          tile = 384,
                        ): HTMLCanvasElement {
                          const grid = Object.assign(document.createElement("canvas"), { width: tile * 2, height: tile * 2 });
                          const ctx = grid.getContext("2d")!;
                          const pos = [[0, 0], [tile, 0], [0, tile], [tile, tile]];
                          frames.forEach((f, i) => {
                            const [ox, oy] = pos[i];
                            ctx.drawImage(f, ox, oy, tile, tile);
                            ctx.fillStyle = "rgba(0,0,0,0.65)";
                            ctx.fillRect(ox + 8, oy + 8, 28, 24);
                            ctx.fillStyle = "#fff";
                            ctx.font = "bold 16px sans-serif";
                            ctx.fillText(String(i + 1), ox + 17, oy + 26);
                          });
                          return grid;
                        }
                    """),
                    "explanation": "本地 `calcJointAngleDeg` 以几乎零开销算出关节角度触发峰值门控，触发后再通过 `compose2x2TemporalGrid` 把 4 个时刻绘成带 1~4 编号的单张拼图送云端 VLM。",
                }
            ],
            "hands_on_task": {
                "title": "搭建一个本地骨骼角度门控与 2×2 拼图送审触发原型",
                "goal": "验证在连续 1 分钟视频动作过程中，只在真实完成动作拐点时触发少数几张 2×2 网格上传，省下 90% 以上流量。",
                "deliverable": "可运行的端侧门控调试页截图（展示实时角度曲线、达峰抓拍的 2×2 网格与流式点评返回）。",
                "checklist": [
                    "浏览器本地实时算出的关节夹角与帧率稳定，静止站立时云端调用次数严格为 0",
                    "动作达峰时成功触发冷却防抖，生成带 1~4 序号标记的 2×2 时序组合图",
                    "结合本地夹角数值和 2×2 网格，云端 VLM 返回准确的发力阶段判断与纠正建议",
                ],
            },
            "resources": [
                {
                    "title": "Google MediaPipe 开源项目仓库",
                    "url": "https://github.com/google-ai-edge/mediapipe",
                    "type": "repo",
                    "note": "端侧实时姿态、手部与面部多点识别跨平台核心基础设施。",
                },
                {
                    "title": "MediaPipe Pose Landmarker Web 指南",
                    "url": "https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js",
                    "type": "docs",
                    "note": "浏览器端接入 WebGPU 加速人体关键点识别的官方接口示例。",
                },
                {
                    "title": "MDN WebGPU API 文档",
                    "url": "https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API",
                    "type": "guide",
                    "note": "掌握新一代浏览器硬件加速计算通道，释放端侧本地推理性能。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "开发实时深蹲动作指导应用时，团队直接每隔 400ms 把摄像头 1080p 截图传给云端视觉模型，结果延迟高且账单失控。最优的端云分工改造是？",
                    "options": [
                        "把所有视频流改成每天凌晨离线处理一次",
                        "把图片分辨率强行压缩到 16×16 像素再每 100ms 传云端",
                        "在浏览器本地跑 MediaPipe 30fps 免费计算关节角度，仅在动作达峰门控触发时将 4 帧拼图低频送云端 VLM 诊断",
                        "关闭摄像头，让用户每次自己口述膝盖弯了多少度",
                    ],
                    "correct_index": 2,
                    "explanation": "高频确定性角度计算留端侧零费运行，低频语义诊断交云端，直接把传输量与费用压缩 95% 以上。",
                },
                {
                    "question": "既然已经触发了门控，为什么还要在本地把前后 4 个瞬间拼成一张带 `1~4` 序号的 `2×2` 时序网格再上传，而不是只发触底那 1 张静态照片？",
                    "options": [
                        "因为云端模型只允许接收 `2×2` 尺寸的正方形图",
                        "单张图丢掉了动作轨迹与起落方向，2×2 时序网格能以单张图的价格让 VLM 看清完整的动态变化过程",
                        "拼成 2×2 可以让单张照片的像素分辨率增加 4 倍",
                        "为了在本地多消耗一点浏览器的内存占用",
                    ],
                    "correct_index": 1,
                    "explanation": "动作纠偏依赖时间先后过程，2×2 网格在不显著增加调用次数的前提下补齐了时序上下文。",
                },
                {
                    "question": "某视觉教练上线后发现用户下蹲刚触底 1 秒内竟然连发了 8 次云端诊断请求，造成同一组动作播报了好几遍重复语音。最可能缺少了哪项端侧保护机制？",
                    "options": [
                        "忘了把 Canvas 画布设成透明背景",
                        "忘了给云端接口换成 HTTP GET 请求",
                        "忘了把本地录像上传到永久存储桶",
                        "忘了在客户端设置 `cooldownMs` 冷却时间窗与状态机滞回防抖，导致谷底边界连续反复触发",
                    ],
                    "correct_index": 3,
                    "explanation": "关节角度在谷底附近常有微幅波动，状态机必须配合冷却窗与滞回区间才能做到每个动作只触发一次有效诊断。",
                },
            ],
        },
        {
            "id": "mm-07-narration-video-director",
            "title": "音画时间轴对齐与导演合成",
            "subtitle": "告别盲猜时长导致音画脱节：先锁锚点再写词 + TTS 后用 ASR 反校时间 + 帧量化双流质检",
            "stage": "L4 · 端云协同与导演成片",
            "stage_order": 4,
            "difficulty": "advanced",
            "estimated_minutes": 60,
            "tags": ["确定性锚点", "TTS", "ASR 校准", "Ken Burns 运镜", "FFmpeg 合成"],
            "prerequisites": ["mm-05-consistent-media-gen"],
            "summary": (
                "自动化解说视频最常见的尴尬就是“声音还在讲左上角，聚光灯却按瞎猜秒数早跑到了右下角”，甚至在页面空白处瞎放大。"
                "这节课带你走进“纪录片导演剪辑台”，跑通先锁画面确定性锚点写稿、TTS 成音后用 ASR 反校真实词级时间戳、覆盖率门禁安全降级与帧量化 FFmpeg 双流质检的导演合成闭环。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "先给舞台道具钉好固定位置号牌再写旁白，录完音再拿示波器对照每个词的实际秒数打追光灯",
                    "metaphor": (
                        "想让机器全自动给技术架构图或绘本配音加聚光灯运镜，千万不能先闷头写一段长讲稿，再拍脑袋算“平均每秒念 4 个字，第 8 秒把聚光灯照去右上角”——"
                        "配音员一处停顿或重音就会把整段节拍彻底带歪，更惨的是让大模型凭空编坐标结果照向墙角空气！"
                        "导演级制作台会把顺序彻底倒过来：先从画面里提取出带唯一 ID 和真实坐标框的道具清单（确定性锚点）再按号牌写稿；"
                        "TTS 配完真实音频后立刻跑一遍 ASR 词级时间戳把实际每句落点摸得一清二楚；万一匹配覆盖率没过门禁直接安全降级成稳妥全幅字幕不瞎动，"
                        "达标了就按整数帧平滑移动矩形聚光遮罩，最后 FFmpeg 合成再用 ffprobe 验明音画双流齐备才杀青。"
                    ),
                    "pain_point": (
                        "按字符数估算时间导致第 30 秒以后音画累积偏移数秒；大模型自由发挥乱编聚光坐标照偏；"
                        "运动轨迹出现小数像素引起画面边缘闪烁撕裂；或者静音、单轨残片视频直接悄悄流出给终端用户。"
                    ),
                },
                "glossary": [
                    {
                        "term": "确定性锚点先锁（Anchor-First）",
                        "plain": "编写解说词之前，先从图元/分镜元数据提取所有合法元素 ID 与精确矩形坐标，脚本仅允许引用清单内已有锚点。",
                        "analogy": "就像戏台上先标好“1 号桌、2 号灯”在地面上的精确坐标胶带，编剧写台词只能点名这几个真实机位。",
                    },
                    {
                        "term": "ASR 波形反向校准",
                        "plain": "TTS 合成真实音频之后，立刻对音频波形跑一次字词级 ASR 对齐，拿真实发音起始毫秒来触发镜头与聚光切换。",
                        "analogy": "不等着嘴念字数瞎猜，而是真录完音拿示波器一帧一帧数清楚“第 14.32 秒刚念到网关这个词”。",
                    },
                    {
                        "term": "覆盖率门禁安全降级",
                        "plain": "校对词级时间戳成功绑定了多少锚点词；若匹配覆盖率低于门禁阈值（如 60%），立即降级为全幅静态展示 + 字幕，绝不拿错位框瞎聚焦。",
                        "analogy": "追光灯师发现剧本改词对不上节拍时，干脆亮起稳妥的全场柔和暖光，绝不瞎追着墙角乱晃让观众晕车。",
                    },
                    {
                        "term": "帧量化运镜与双流质检",
                        "plain": "将运镜矩形遮罩坐标按整数帧步进量化避免亚像素抖动撕裂，FFmpeg 合成后强制跑 `ffprobe` 校验音视频双流长度与完整度。",
                        "analogy": "剪辑师把滑轨刻度卡准整格齿轮推拉不发抖，出片前检查机还要确认画面轨、配音轨双双绿灯齐备。",
                    },
                ],
                "interactive_demo": {
                    "kind": "pipeline-sandbox-sim",
                    "title": "动手点一点：自动合成 60 秒解说成片，“盲猜字数算时长”和“锚点 + ASR 反校”差在哪？",
                    "subtitle": "切换两种导演合成流水线，看看聚光灯指偏、覆盖率失准和残片导出怎么被根治",
                    "scenarios": [
                        {
                            "id": "sc-1",
                            "label": "配音员停顿较多导致后半段全错拍",
                            "input_prompt": "一段带 4 个核心模块聚焦的 60 秒解说视频，TTS 在第 2 句加入了深长语气停顿。",
                            "bad": {
                                "title": "踩坑裸奔做法：按字数估算切镜头时间",
                                "badge": "音画脱节",
                                "steps": [
                                    {"label": "第1步拍脑算秒", "detail": "脚本按“每 4.5 个字算 1 秒”硬算出 4 个镜头的切换时间表", "state": "warn"},
                                    {"label": "第2步自由写坐标", "detail": "大模型凭大概印象自己估算模块坐标框准备放大聚焦", "state": "warn"},
                                    {"label": "第3步全场看晕", "detail": "声音才念完第 2 段，聚光框已歪歪斜斜切去了第 4 个空角落", "state": "fail"},
                                ],
                                "outcome": "观众越看越糊涂，说话跟画面指的东西完全错开，专业感荡然无存。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：锁锚点 + ASR 波形反校",
                                "badge": "毫秒咬合",
                                "steps": [
                                    {"label": "第1步锁真实锚点", "detail": "从画布 JSON 提取 4 个组件精确坐标框与 ID 喂给编剧写稿", "state": "ok"},
                                    {"label": "第2步真音频反测", "detail": "TTS 合成完立刻跑词级 ASR 对齐，拿准每段锚点真正开口毫秒", "state": "ok"},
                                    {"label": "第3步帧对齐推进", "detail": "按整数帧量化插值矩形遮罩，聚光框踩着字音一分不差到位", "state": "ok"},
                                ],
                                "outcome": "声音落到哪个名词，聚光灯框就像装了磁铁一样丝滑跟到那个准确位置。",
                            },
                        },
                        {
                            "id": "sc-2",
                            "label": "口播改写过多且压片遇隐性断音",
                            "input_prompt": "某次自动写稿把模块名称改成了代称，ASR 对齐后只有 35% 的聚焦锚点能匹配上词句。",
                            "bad": {
                                "title": "踩坑裸奔做法：硬凑强切不验流",
                                "badge": "坏片流出",
                                "steps": [
                                    {"label": "第1步瞎蒙硬补", "detail": "匹配不到时间点就强行等分视频时长，随手瞎切镜头", "state": "warn"},
                                    {"label": "第2步糊弄导片", "detail": "FFmpeg 合并命令只看返回码为 0，不管音轨是不是空的", "state": "warn"},
                                    {"label": "第3步线上出丑", "detail": "导出视频聚光灯乱跳、或者干脆是一段哑巴无声黑片发给了客户", "state": "fail"},
                                ],
                                "outcome": "用户收到无法观看的哑巴错位成片，直接引发严重产品信任危机。",
                            },
                            "good": {
                                "title": "稳妥架构护栏：覆盖率降级 + ffprobe 质检",
                                "badge": "稳妥过关",
                                "steps": [
                                    {"label": "第1步过覆盖门禁", "detail": "发现锚点词对齐覆盖率仅 35% < 60% 阈值，立刻拒绝对齐错框", "state": "ok"},
                                    {"label": "第2步优雅降全幅", "detail": "安全降级为整图温和展示 + 清晰同步字幕，绝不乱放大遮挡", "state": "ok"},
                                    {"label": "第3步探针验双流", "detail": "成片强制跑 `ffprobe` 校验音视频双流存在且时长偏差 < 0.3s", "state": "ok"},
                                ],
                                "outcome": "坏片被门禁与质检死死拦在机房内，交付给用户的每条视频都画稳音全。",
                            },
                        },
                    ],
                },
                "diagram": {
                    "title": "一图看懂：Anchor-First + ASR 反校降级与 FFmpeg 双流质检导演管线",
                    "caption": "先锁确定性锚点再写词，TTS 成音后用 ASR 反测时间轴并过覆盖率门禁，最后帧量化合成并跑 ffprobe 验片。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 提取画布确定性锚点清单并写讲稿"] --> B["② TTS 合成真实 WAV 配音文件"]
                          B --> C["③ ASR 词级时间戳对齐锚点时刻"]
                          C --> D{"④ 锚点匹配覆盖率 >= 60% 门禁？"}
                          D -->|"达标"| E["⑤ 按整数帧量化矩形遮罩平滑运镜"]
                          D -->|"未达标"| F["⑥ 安全降级整图展示与全幅字幕"]
                          E --> G["⑦ FFmpeg 合成 + ffprobe 双流质检交付"]
                          F --> G
                    """),
                },
                "real_cases": [
                    {
                        "title": "自动产品解说视频从“瞎算字数经常脱节”，改用 TTS+ASR 反校后误差缩至 ±100ms",
                        "scene": "文档转解说视频功能需要把系统结构图配合 45 秒语音自动剪辑成带局部放大的介绍短片。",
                        "before": "用“字数 ÷ 4.2”估算分镜切换点，结果遇到数字、英文缩写或标点换气时误差越滚越大，末尾镜头往往提前 4 秒切走。",
                        "after": "引入先锁图元坐标锚点、TTS 输出真音频后再跑 WhisperX 词级强制对齐；低于 60% 覆盖率则优雅退回全画幅呈现。",
                        "result": "音画节拍咬合精准到百毫秒级，彻底消除了聚光灯指歪与镜头瞎跑的尴尬画面。",
                    },
                    {
                        "title": "在合成尾部加上 ffprobe 双流检查，拦住了 3% 因空音轨引起的哑巴视频事故",
                        "scene": "高并发异步渲染长视频时偶发 TTS 上游返回空片段，但 FFmpeg 依然正常退出了并生成一个纯无声视频文件。",
                        "before": "只检查命令行退出码 `returncode == 0`，结果部分无声视频悄无声息发给了导出用户。",
                        "after": "在成片最后硬加 `ffprobe -show_streams` 质检门：必须同时验出有效视频流与有效音频流，且二者时长差在允许区间内才允许落盘。",
                        "result": "上线半年内哑巴坏片流出率降为 0，偶发异常音频第一时间触发自动重试自愈。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "WhisperX",
                        "repo_or_url": "https://github.com/m-bain/whisperX",
                        "problem": "TTS 语音合成或配音完成后，单纯估算字符停顿无法获得精确到每一个关键词的发声时间毫秒点。",
                        "solution": "结合音素级别强制对齐模型，对给定音频和文稿精准标出每个单词/词组的真实起止时间戳，误差收窄到百毫秒以内。",
                        "takeaway": "别用字符长度反推时间，直接对已生成的音频跑一次词级强制对齐是最靠谱的音画同步钥匙。",
                    },
                    {
                        "name": "Remotion",
                        "repo_or_url": "https://github.com/remotion-dev/remotion",
                        "problem": "手写复杂动态字幕、平滑矩形遮罩和 React 矢量组件动画如果用零散脚本拼图，很难保证整数帧精度与一致渲染。",
                        "solution": "以帧编号 `frame` 作为唯一确定性输入变量驱动所有缩放、运镜与叠加层，告别非确定性浏览器时钟带来的闪烁和跳帧。",
                        "takeaway": "无论用代码框架还是 FFmpeg 表达式，所有视频动画必须以确定性整数帧号为唯一驱动源。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "需要将技术架构图、PPT 分页、科普绘本或产品截图全自动合成为带局部聚光运镜的有声视频",
                        "配音朗读节奏包含动态英文词、数字、感叹停顿，不允许出现音画先后脱节",
                        "面向终端用户批量交付成片，必须通过自动门禁防止错位放大或无声坏片流出",
                    ],
                    "avoid_when": [
                        "真人实拍的口播 Vlog 剪辑（不需要根据静态架构图反推聚光坐标，直接走普通非编剪辑轨迹即可）",
                        "只是发一段不要求同步镜头聚焦的纯音频广播配静态封面，不必上复杂的 ASR 对齐和遮罩插值",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "先让大模型自由写解说稿再凭印象猜画面坐标，最后按字数算切换时间",
                        "good": "先锁定图元确定性锚点 ID 再写词，TTS 成音后用 ASR 反测真实词级时间戳驱动运镜",
                        "why": "没有锚点锁死位置和真波形对齐，任何停顿和改写都会瞬间放大为肉眼可见的音画脱节。",
                    },
                    {
                        "bad": "锚点匹配度很低时硬凑等分切镜，且 FFmpeg 退出码为 0 就直接上线发布",
                        "good": "覆盖率低于 60% 门禁立刻安全降级为全幅平稳展示，并用 `ffprobe` 校验双流完整再交付",
                        "why": "宁可温和展现整页画面绝不拿错位框瞎聚焦；流探测能 100% 揪出无声轨或音画长度严重撕裂的次品。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "构建 `SceneAnchor` 清单提取器，把每个要解说模块的真实 `[x, y, w, h]` 坐标与唯一 `anchor_id` 先锁死。",
                        "强制脚本生成器每段口播必须标注对应的 `anchor_id` 与用于波形对齐的关键词 `focus_cue`。",
                        "TTS 合成真实 WAV 后跑词级 ASR 对齐，统计成功命中 `anchor_id` 的覆盖率；低于 0.60 直接触发全幅安全降级方案。",
                        "将有效轨道量化到整数帧驱动矩形遮罩或 FFmpeg 滤镜合成，末尾执行 `ffprobe` 双流与时长差验收。",
                    ],
                    "prompt_title": "一键复制：让 AI 实现“锚点对齐 + ASR 覆盖门禁降级 + ffprobe 双流质检”导演管线",
                    "prompt_template": _block(r"""
                        请帮我写一个 Python 音画导演时间轴校准与成片质检模块：
                        1. 接收画布确定性锚点列表 `anchors`（含 `anchor_id`、`bbox`）与分段讲稿 `scripts`（含 `anchor_id`、`cue_word`）。
                        2. 接收 TTS 音频经过 ASR 对齐后的词级时间戳列表 `word_timings`：匹配每个 `cue_word` 真正发声的毫秒窗口，计算成功匹配覆盖率 `coverage`。
                        3. 加上覆盖率门禁：当 `coverage < 0.60` 时，自动返回 `fallback_full_frame=True`（安全降级为全幅展示绝不瞎切聚光框）；达标则把每个镜头起止量化成整数帧号（按 `fps=30`）。
                        4. 编写 `verify_muxed_video(video_path)` 调用 `ffprobe -of json -show_streams`，校验同时存在 `video` 和 `audio` 两条有效流且时长差不超过 `0.3` 秒。
                    """),
                },
            },
            "content_markdown": _block(r"""
                把静态流程图或绘本分镜全自动合成有声解说视频时，最常翻车的场景就是：配音正念着左边的模块，聚光框却按盲猜时间提前切去了右边，或者干脆照向一片空白。要把自动化成片做成真正能上线的导演级流水线，关键在于锚点前置、波形反校和双流核验这三道把关。

                ### 1. 先锁确定性锚点再写稿：告别胡编坐标框

                千万不要先写满纸洋洋洒洒的文字，再让模型凭记忆去猜“那个图标大概在右下角”。正确流程是把顺序倒过来：**先从画布结构里提取出带唯一 ID 和真实坐标框的确定性锚点清单**，再要求编剧写解说词时严格引用这些锚点 ID。聚光灯的起落位置从源头上就绝不指空。

                ### 2. TTS 后用 ASR 反校时间戳，过覆盖率门禁再运镜

                按“每秒几个字”估算语音时长注定随着停顿与重音越偏越远。TTS 合成出真音频后，必须用 **词级 ASR 对齐** 反扫出每个锚点词真正发声的毫秒位置，并用 **帧量化** 算出整数帧移动轨迹。更关键的是加上 **覆盖率门禁**（如低于 60%）：一旦匹配不够稳妥，宁可安全降级为整图展示加字幕，也绝不拿错位框瞎聚焦。

                ### 3. FFmpeg 合成与 ffprobe 双流硬质检

                命令行退出码为 0 不代表片子没坏。视频合成收尾阶段必须强制调用 **`ffprobe`** 核验成片同时包含有效视频轨和有效音频轨，且双流时长误差控制在安全阈值内，把哑巴片和撕裂片彻底挡在出厂大门之前。
            """),
            "code_examples": [
                {
                    "title": "生产级骨架：ASR 词级校准 + 覆盖率门禁降级 + ffprobe 双流质检",
                    "language": "python",
                    "code": _block(r"""
                        import json, subprocess
                        from dataclasses import dataclass

                        @dataclass(frozen=True)
                        class TimelineCue:
                            anchor_id: str
                            start_frame: int
                            end_frame: int

                        def build_calibrated_cues(scripts: list[dict], words: list[dict], fps: int = 30, gate: float = 0.60):
                            cues: list[TimelineCue] = []
                            for s in scripts:
                                hit = next((w for w in words if str(w["word"]) == s["cue_word"]), None)
                                if hit is not None:
                                    sf = int(round(float(hit["start_sec"]) * fps))
                                    cues.append(TimelineCue(s["anchor_id"], sf, max(sf + 1, int(round(float(hit["end_sec"]) * fps)))))
                            if len(cues) / max(1, len(scripts)) < gate:
                                return True, []  # 低于门禁安全降级整页展示
                            return False, cues

                        def verify_dual_streams(video_path: str) -> bool:
                            out = subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", video_path], text=True)
                            st = {s.get("codec_type"): float(s.get("duration") or 0.0) for s in json.loads(out).get("streams", [])}
                            return "video" in st and "audio" in st and abs(st["video"] - st["audio"]) <= 0.3
                    """),
                    "explanation": "把两道防线写进确定性代码：1）`build_calibrated_cues` 用真 ASR 词时间戳量化整数帧并在低于 60% 覆盖率时触发安全降级；2）`verify_dual_streams` 确保导出成品音画双流齐全不残缺。",
                }
            ],
            "hands_on_task": {
                "title": "为一份带坐标锚点的分镜稿跑通“TTS → ASR 反校 → 门禁降级 → ffprobe 验片”",
                "goal": "实现音画严格按实际发音时间切换镜头，并在低匹配测试样本下验证自动安全降级和双流检测。",
                "deliverable": "合成成片 MP4、词级时间戳对齐 JSON 日志及 `ffprobe` 双流校验通过输出。",
                "checklist": [
                    "所有聚光运镜目标坐标全部来自画布预设确定性锚点，无大模型临时估算的坐标",
                    "模拟故意改写一半讲稿词使覆盖率跌破 60% 时，管线自动退回全幅温和展示而不瞎切框",
                    "运行 `verify_dual_streams` 确认成片同时含有效 `video` 与 `audio` 流且时长差小于 0.3 秒",
                ],
            },
            "resources": [
                {
                    "title": "WhisperX 词级时间戳对齐仓库",
                    "url": "https://github.com/m-bain/whisperX",
                    "type": "repo",
                    "note": "对合成音频或配音做音素/词级强制时间戳校准的标准利器。",
                },
                {
                    "title": "FFmpeg 官方滤镜文档（zoompan / overlay）",
                    "url": "https://ffmpeg.org/ffmpeg-filters.html",
                    "type": "docs",
                    "note": "帧对齐平滑缩放运镜、矩形遮罩叠加与音视频滤镜图核心语法手册。",
                },
                {
                    "title": "FFprobe 媒体流检查官方指南",
                    "url": "https://ffmpeg.org/ffprobe.html",
                    "type": "guide",
                    "note": "导出成片自动化校验音频轨、视频轨、帧率与时长的必备探针工具。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "某自动化解说视频生成工具在画图后让大模型写解说词，再用“中文每秒 4.5 个字”估算聚光框切换秒数，结果第 25 秒以后聚光灯全打偏了。正确治本流程是？",
                    "options": [
                        "先锁定画面里元素的确定性坐标锚点再写稿，TTS 成音后再用 ASR 词级时间戳反向校准真实发声时刻",
                        "把估算公式改成每秒 4.8 个字再重导一遍",
                        "把所有语音合成加速到 2.0 倍速播放",
                        "取消所有视觉坐标，全程只放一张黑屏背景",
                    ],
                    "correct_index": 0,
                    "explanation": "Anchor-First 保证坐标真确，TTS 后跑 ASR 反校才把镜头精确踩在真音频的毫秒节奏上。",
                },
                {
                    "question": "TTS 合成完音频后跑 ASR 对齐，系统算出本片锚点关键词的成功匹配覆盖率只有 `38%`（低于预设门禁 `60%`）。此时系统应该采取什么策略？",
                    "options": [
                        "无视覆盖率，强行按段落数量均分总时长瞎切聚光灯",
                        "直接把整段配音静音删掉，只留无声动画",
                        "立即触发安全降级为整页稳妥展示配合字幕，绝不拿可能错位的聚光框在页面上乱跳",
                        "把画面放大到 500% 掩盖错位",
                    ],
                    "correct_index": 2,
                    "explanation": "对不上号强行特写放大比不放大更灾难，守住覆盖率门禁做优雅降级是导演级管线的核心稳健性设计。",
                },
                {
                    "question": "成片 FFmpeg 命令执行返回码为 0，但在上线前最后一步还要强制用 `ffprobe` 校验一遍成片，主要为了截获哪类隐蔽故障？",
                    "options": [
                        "检查视频文件的创作者名字是不是拼写正确",
                        "校验是否同时存在有效的视频轨和音频轨且双流时长同步，防止哑巴无声片或单轨残片流出",
                        "自动帮视频加上背景摇滚配乐",
                        "把 MP4 文件自动重命名为 WebP 图片",
                    ],
                    "correct_index": 1,
                    "explanation": "FFmpeg 在缺失某条流或空输入时仍可能返回 0 退出码，`ffprobe` 双流探针是成片交付前的最后一道铁门。",
                },
            ],
        },
        {
            "id": "mm-08-three-live-3d",
            "title": "Three-Live 交互式 3D 与 AR",
            "subtitle": "从 1 行 <three-live> 点亮棚拍级 3D 展台：商品换肤、机械爆炸拆解、手机桌面 AR 与 CLI 四视图验收",
            "stage": "L4 · 端云协同与导演成片",
            "stage_order": 4,
            "difficulty": "advanced",
            "estimated_minutes": 60,
            "tags": ["Three-Live", "<three-live>", "PBR 材质", "meshclick", "KHR_interactivity", "AR 预览", "three-live-cli"],
            "prerequisites": ["mm-07-narration-video-director"],
            "branch_outcome": "终局：掌握从 1 行 HTML 到 React 交互换肤、手机 AR 与 CLI 四视图验收的 3D 实战链路",
            "summary": (
                "用 <three-live> 声明式组件把网页 3D 展示、电商商品换肤、机械爆炸拆解、3D 架构拓扑与手机桌面 AR 一站式落地。"
                "先看清它能做出哪些惊艳效果，再手把手从 1 行 HTML 写到 React 部件点击控制与 CLI 四视图验收。"
            ),
            "visual_guide": {
                "analogy": {
                    "headline": "自带棚拍柔光灯、遥控滑轨和 AR 传送门的一体化展台，告别每次都要木工搭暗房的 200 行胶水代码",
                    "metaphor": (
                        "过去要在网页上把一件咖啡机或工业阀门立体地摆出来，就像每次拍新品都得自己拿木板搭暗房、拉电线架三盏柔光灯、手工焊旋转轨道，还要另起炉灶写 iOS/Android AR 跳转——"
                        "照着教程硬啃 200 行 Three.js 模板代码，画出来的常常还是缺反光的死黑塑料块。"
                        "而使用 Google 开源的 `<three-live>` 声明式组件，就像直接把商品摆进全自动一体化摄影棚：棚拍 HDRI 柔光灯、阻尼拖拽轨道、Worker 安全沙盒和手机 AR 出口出厂自带；"
                        "你只需要专心做好三件事——调对金属度与粗糙度、给关键部件起好 `mesh.name`、用 `meshclick` 和 `toggleTransform` 接好换肤与拆解交互。"
                    ),
                    "pain_point": (
                        "手写 Three.js 模板动辄 200 行起步，既难调出逼真的金属漆面反光（常糊成死黑塑料白模），"
                        "又要在浏览器旋转、点击零件高亮和手机桌面 AR 之间反复写三套互不兼容的适配代码。"
                    ),
                },
                "glossary": [
                    {
                        "term": "<three-live> 声明式组件",
                        "plain": "npm 包 `three-live` 提供的 Web Component，支持用 `src` 加载 `.glb` 或在 `<script type=\"text/three\">` 中运行受限场景脚本，开箱自带 WebGL2 PBR 棚拍光、`camera-controls` 轨道控制与 `ar` 移动端直出。",
                        "analogy": "相当于插电即用的智能 3D 摄影棚：相机、灯光、防抖滑轨和 AR 传送门全预装好了，不用每次从零焊电路。",
                    },
                    {
                        "term": "PBR 材质（metalness / roughness）",
                        "plain": "基于物理的渲染参数：`metalness`（0~1）决定是塑料/陶瓷还是高反光金属，`roughness`（0~1）决定是镜面拉丝还是磨砂漫反射，必须配合棚拍环境光才能呈现真实质感。",
                        "analogy": "就像调摄影棚里的材质表：不锈钢打磨到低粗糙度才亮出环境高光，磨砂机身则调高粗糙度让光线柔和漫开。",
                    },
                    {
                        "term": "meshclick 部件点击事件",
                        "plain": "用户点击 3D 画布中任意零件时 `<three-live>` 派发的原生 DOM 自定义事件，从 `event.detail.meshName` 读取点中的部件名（如 `body_shell`、`handwheel`），即可联动右侧面板换肤或展示详情。",
                        "analogy": "好比给展品每个可拆卸零件贴上编号传感器，手指点哪一块，展台立刻把它的编号报给网页界面。",
                    },
                    {
                        "term": "toggleTransform & KHR_interactivity",
                        "plain": "`toggleTransform` 用于在装配闭合态与爆炸拆解态之间平滑切换位移/缩放；配合 `mesh.userData.interactivity`，Three-Live 可把交互规则编译成 Khronos 标准的 `KHR_interactivity` 行为图嵌进 `.glb`/`.usdz`，跨端原生生效。",
                        "analogy": "把“一按就沿轴线散开看内部齿轮”的机关直接铸进 3D 模型档案里，网页里能按、放进手机 AR 照样能按。",
                    },
                    {
                        "term": "three-live-cli 四视图验收",
                        "plain": "通过 `npx three-live-cli validate` 静态检查配额与空间隐患，并用 `render --view=quad --grid --annotations` 在无头环境输出透视+前/顶/右四视图拼图做视觉回归。",
                        "analogy": "产品上架前用四台正交工业相机从正面、顶面、侧面和斜角拍一圈验货照，灯光改暗或零件穿模一眼揪出。",
                    },
                ],
                "interactive_demo": {
                    "kind": "three-live-studio-sim",
                    "title": "Three-Live 3D / AR 效果实验室",
                    "subtitle": "切换咖啡机换肤、多通阀爆炸拆解与 3D 网关拓扑；拖拽旋转、点击部件触发 meshclick、调金属/粗糙度，并体验手机桌面 AR 与 CLI 四视图",
                },
                "diagram": {
                    "title": "一图看懂：从 1 行 <three-live> 到交互换肤、桌面 AR 与 CLI 四视图的实战链路",
                    "caption": "先准备带规范部件名的模型或脚本，再用一行标签点亮棚拍光与 AR，接着在 React 中接通 meshclick 与 toggleTransform，最后用 CLI 四视图守住交付质量。",
                    "mermaid": _block(r"""
                        flowchart TD
                          A["① 模型规范命名部件 mesh.name\n(或写受控 Three.js 场景脚本)"] --> B["② 一行 <three-live camera-controls ar>\n自动开启棚拍 HDRI 柔光与拖拽轨道"]
                          B --> C["③ 监听 meshclick 获取点中零件\n实时调色与 metalness / roughness"]
                          C --> D["④ 调用 toggleTransform / KHR_interactivity\n一键爆炸拆解且跨端保留交互"]
                          D --> E["⑤ 手机桌面 AR 1:1 试摆\n(Quick Look / Scene Viewer / WebXR)"]
                          D --> F["⑥ CI 跑 three-live-cli validate 与\nrender --view=quad 四视图回归验收"]
                    """),
                },
                "real_cases": [
                    {
                        "title": "电商 3D 商品换肤展台",
                        "scene": "精品意式咖啡机商品页希望顾客能 360° 看清不锈钢冲煮头与机身烤漆质感，并当场试配不同外壳颜色。",
                        "before": "详情页只放 6 张静态棚拍图，顾客看不清侧面比例，更分不出磨砂漆与拉丝不锈钢的区别，犹豫下单率高。",
                        "after": "嵌入 `<three-live>` 开启棚拍环境光，为 `body_shell`、`brew_head` 等部件规范命名后绑定 `meshclick`，联动色卡与 `metalness`/`roughness` 滑杆实时换肤。",
                        "result": "顾客平均在商品页旋转把玩时长显著增加，退货中“色差/质感不符预期”大幅下降。",
                    },
                    {
                        "title": "工业设备爆炸图与四视图巡检",
                        "scene": "工业多通阀与泵体售后培训需要让工程师看清铸造阀体、高压密封环、中心阀芯与压盖的装配顺序。",
                        "before": "一线人员只能翻上百页静态二维装配 PDF，遇到隐蔽的密封环安装方向极易看漏装错。",
                        "after": "用 `<three-live kits=\"mechanical\">` 配合 `toggleTransform` 做出一键轴向爆炸拆解与复位，并在发版前用 `npx three-live-cli render --view=quad --grid --annotations` 出四视图核对零穿模。",
                        "result": "新员工装机拆检培训一目了然，每次改版由 CLI 自动出四视图比对，再也没有部件浮空或遮挡问题。",
                    },
                    {
                        "title": "网页一键投射真实桌面 AR",
                        "scene": "用户在电脑或手机浏览器选中中意的咖啡机配色后，想直接放到自家厨房台面看看真实尺寸和摆放效果。",
                        "before": "Web 端写了一套 Three.js，到手机 AR 又得单独导出两份文件再写 iOS Quick Look 与 Android Scene Viewer 桥接，而且点选交互进 AR 就失效。",
                        "after": "在 `<three-live>` 上直接开启 `ar` 与 `ar-modes=\"webxr scene-viewer quick-look\"`，并把点击动作声明在 `userData.interactivity` 编译进 `KHR_interactivity`。",
                        "result": "用户点一下 AR 按钮就能 1:1 投射到真实桌面查看阴影与尺寸，点击零件依然能切换状态。",
                    },
                    {
                        "title": "3D AI 网关架构交互演示",
                        "scene": "产品官网与客户架构汇报需要讲清楚客户端接入、API 网关中心调度塔、双 GPU 推理节点与分布式向量库的立体分层关系。",
                        "before": "传统 2D 框线图在节点增多时连线交叉打架，很难直观展示入口流量如何扇出到推理集群再落入向量存储。",
                        "after": "用 `<three-live>` 构建分层 3D 拓扑场景，给 `gateway_core`、`inference_worker_a`、`vector_storage` 绑定 `meshclick`，点中哪一层右侧立刻高亮指标与说明。",
                        "result": "官网演示与方案汇报可自由推拉视角、点选节点讲解链路，客户理解系统分层的时间明显缩短。",
                    },
                ],
                "case_studies": [
                    {
                        "name": "Google Live 3D Studio（google/three-live）",
                        "repo_or_url": "https://github.com/google/three-live",
                        "problem": "传统网页做 3D 动辄手写几百行 Three.js 模板，既缺统一棚拍照明与沙盒安全保护，又无法让同一份交互逻辑跨 Web 与手机原生 AR 通用。",
                        "solution": "提供轻量 `<three-live>` Web Component（Gzip 约 36~50KB 零外部 Three.js 依赖）、自带棚拍 HDRI 的 WebGL2 PBR 渲染内核、`KHR_interactivity` 编译管线与 `three-live-cli` 无头四视图回归工具。",
                        "takeaway": "把控制器、棚拍光、Worker 沙盒与三端 AR 入口全部收口到声明式标签里，业务代码只需专注部件命名、换肤联动与行为声明。",
                    },
                    {
                        "name": "Google XR Blocks（google/xrblocks）",
                        "repo_or_url": "https://github.com/google/xrblocks",
                        "problem": "当业务从单品 3D 展台进一步扩展到头显空间 UI、裸手追踪与 Gemini 多模态实时交互时，仍缺少轻量的 WebXR 空间原型基座。",
                        "solution": "基于 Three.js 与 WebXR 封装模块化空间交互框架，内置手势追踪、空间 UI 面板、物理引擎与桌面模拟器，高效衔接大模型空间感知体验。",
                        "takeaway": "`three-live` 负责把产品 3D 展台、换肤与 AR 资产稳健交付上线；需要头显手势与多模态空间面板时再平滑接力 `xrblocks`。",
                    },
                ],
                "when_to_use": {
                    "use_when": [
                        "电商商品页、硬件官网需要高质感 360° 展台、实时部件换肤与 PBR 材质展示",
                        "工业装备、教育结构拆解或 3D 架构拓扑需要点击部件联动 UI、一键爆炸拆解与四视图巡检",
                        "希望网页预览与手机桌面 AR（Quick Look / Scene Viewer / WebXR）共用同一套组件和交互逻辑",
                    ],
                    "avoid_when": [
                        "只需要一张静态海报或纯 2D 流程图就能讲清的简单页面，强上 3D 只会增加加载负担",
                        "千万级三角面影视离线光线追踪渲染（应使用专业 DCC 离线渲染，而非浏览器实时 PBR 展台）",
                    ],
                },
                "pitfall_compare": [
                    {
                        "bad": "只放纯色网格不配棚拍 HDR 环境光，还把 roughness 设得过高，导出变成一块死黑灰暗塑料白模",
                        "good": "打开 `<three-live>` 棚拍 HDRI 柔光环境，按材质物理特性区分金属度（`metalness`）与粗糙度（`roughness`）",
                        "why": "金属与漆面 80% 的高级质感靠环境反射与高光衰减体现；缺棚拍环境光与合理 PBR 参数，模型就像没刷漆的廉价塑料件。",
                    },
                    {
                        "bad": "每次做 3D 都手写 200 行 Three.js 相机/灯光/Raycaster 胶水代码，或主线程裸跑 eval，到手机 AR 又得重写一遍",
                        "good": "用 `<three-live camera-controls ar>` 声明式组件承接渲染与沙盒，React 监听 `meshclick` 并用 `toggleTransform` / `KHR_interactivity` 驱动交互",
                        "why": "声明式标签一步接管轨道控制、柔光布景、Worker 沙盒与手机 AR 跳转，彻底省去重复样板代码与跨端失灵隐患。",
                    },
                ],
                "ai_playbook": {
                    "steps": [
                        "先在上方「Three-Live 3D / AR 效果实验室」切一遍咖啡机、多通阀与 3D 网关拓扑，亲手拖动金属度/粗糙度滑杆并点击部件触发 `meshclick`。",
                        "准备 `.glb` 模型或 `<script type=\"text/three\">` 场景脚本时，先为每个需交互的部件起好规范的 `mesh.name`（如 `body_shell`、`handwheel`、`gateway_core`）。",
                        "在 React + TypeScript 组件中定义 `ThreeLiveElement` 类型引用，通过 `useEffect` 绑定 `meshclick` 事件实现点击换色、PBR 参数微调和 `toggleTransform` 爆炸拆解。",
                        "发版前把 `npx three-live-cli validate` 与 `npx three-live-cli render --view=quad --grid --annotations` 写进脚本，自动拍四视图核对灯光、尺寸与零穿模。",
                    ],
                    "prompt_title": "一键复制：让 AI 用 <three-live> 搭建带换肤、爆炸拆解与 CLI 验收的 3D 展台",
                    "prompt_template": _block(r"""
                        请帮我用 React + TypeScript + `three-live` 搭建一个产品级 3D 交互展台组件：
                        1. 挂载 `<three-live camera-controls ar ar-modes="webxr scene-viewer quick-look" shadow-intensity="0.8">`，开启棚拍环境光避免塑料感。
                        2. 声明 `ThreeLiveElement` 接口与 JSX 类型，用 `useRef` + `useEffect` 监听 `meshclick`，读取 `event.detail.meshName` 高亮当前选中部件。
                        3. 提供色卡按钮实时更新选中部件的 `color`、`metalness` 与 `roughness`，并提供“爆炸拆解 / 收拢复位”按钮调用 `toggleTransform`。
                        4. 最后附带一条 `npx three-live-cli render ./scene.js --view=quad --grid --annotations -o ./quad-check.png` 视觉回归命令。
                    """),
                },
            },
            "content_markdown": _block(r"""
                ### 一、Three-Live 能做什么：4 种一眼惊艳的网页 3D 场景

                很多人一听到“网页 3D”，脑海里还是转起来卡顿、灰暗像塑料块的技术 Demo。而用 **Three-Live**，开发者只需要一个轻量的 Web Component 标签，就能直接做出 4 种真正能上生产的产品级效果：
                - **电商 3D 商品换肤展台**：顾客可以 360° 拖看意式咖啡机的不锈钢冲煮头与温杯架，随手切换赤陶红铜、曜石黑、拉丝银等配色，实时感受 **金属度（metalness）** 与 **粗糙度（roughness）** 带来的高光反射差异。
                - **工业装备交互与爆炸拆解**：把多通阀、泵体等复杂装配体一键沿着装配轴线平滑炸开，点中任意法兰、铜质密封环或阀芯立刻弹出部件说明，售后巡检与拆装培训不再靠翻厚重的平面 PDF。
                - **PC 预览直出真实桌面 AR**：在网页上看好配色后，手机端一键唤起 AR（支持 iOS AR Quick Look、Android Scene Viewer 与 WebXR），直接把 1:1 真实尺寸的设备摆到自家书桌或工位上比对空间与光影。
                - **比 2D 框线更立体的 3D 架构拓扑**：展示微服务网关、GPU 推理节点与向量库集群时，用 Z 轴纵深与流动光点直观呈现请求路径，点击核心节点还能联动右侧指标卡片。

                ### 二、第 1 步（1 分钟跑通）：用一行 `<three-live>` 点亮棚拍级 3D 展台

                过去用原生 Three.js 做同样的展示，光初始化 `Scene`、透视相机、`WebGLRenderer`、`OrbitControls` 阻尼轨道、三点柔光灯、窗口 Resize 监听和手机 AR 导出就得手写 **200 行以上胶水代码**。一不小心忘了加环境贴图，模型直接变成一团死黑塑料。

                引入 Google 开源的 `three-live`（Web 核心运行时 Gzip 仅约 36~50KB，内置零依赖 WebGL2 PBR 内核与 Worker 隔离沙盒）后，复杂布景全部收口成声明式 HTML 属性：
                - **用 `src` 载入 `.glb` 资产，或用 `allow-client-scripts` 包裹 `<script type="text/three">`**：既支持展示现成的商品模型，也能在内置安全沙盒里用精简脚本动态拼装构件与 `kits="mechanical"` 参数化零件库。
                - **自带棚拍 HDRI 柔光与接触阴影**：加上 `shadow-intensity="0.8"` 等属性即可获得摄影棚软箱反射与地面阴影，无需手动调一堆点光源。
                - **一行属性同时打开拖拽轨道与手机 AR**：加上 `camera-controls`、`ar` 与 `ar-modes="webxr scene-viewer quick-look"`，PC 上可丝滑阻尼旋转缩放，移动端一键进真实桌面 AR。

                ### 三、第 2 步（做出交互灵魂）：响应 `meshclick` 换色与 `toggleTransform` 爆炸拆解

                能转只是第一步，真正让 3D 展台变成“交互产品”的关键，在于让网页 UI 与 3D 部件双向对话：
                - **在建模或脚本里规范命名 `mesh.name`**：导出 `.glb` 前（或在 Three.js 脚本中）为每个要交互的独立零件起可读名称，例如咖啡机的 `body_shell`、`brew_head`，或者多通阀的 `valve_body`、`seal_ring`、`handwheel`。
                - **在 React / TypeScript 中监听 `meshclick`**：通过 `useRef<ThreeLiveElement>` 拿到 `<three-live>` 元素实例，在 `useEffect` 里用原生 `addEventListener('meshclick', handler)` 捕获点击事件，从 `event.detail.meshName` 拿到点中的零件名，同步刷新高亮状态与属性面板。
                - **实时调校 PBR 材质与触发 `toggleTransform`**：选色卡时修改该部件材质的 `color`、`metalness`（金属与非金属分界）和 `roughness`（镜面拉丝或磨砂），让质感立现；同时在零件 `userData.interactivity` 中声明 `toggleTransform`（或调用实例变换控制），一键在闭合装配与轴向爆炸图间切换，并且动作可随 **`KHR_interactivity`** 标准行为图一起打包进 `.glb` 跨端运行。

                ### 四、第 3 步（交付与验收）：让模型落地 AR 桌面并做 CLI 四视图自动化回归

                把 3D 展台推向生产环境，还要过好“跨端 AR 体验”与“自动化防改坏”这两道交付关：
                - **桌面 AR 落地要点**：确保模型主包围盒中心对齐原点且底部贴近地面（避免进入 AR 后模型浮在半空或偏出视野），配置好 `ar-modes="webxr scene-viewer quick-look"` 覆盖安卓与苹果双端，并保留 `KHR_interactivity` 声明让点击换色在手机 AR 里依然可用。
                - **用 `three-live-cli` 做无头四视图回归**：团队多人协作或让 AI 修改 3D 脚本时，最怕无意改偏比例、遮挡部件或弄暗灯光。在 CI 中直接运行 `npx three-live-cli validate --json` 检查配额与空间错误，再用 `npx three-live-cli render --view=quad --grid --annotations` 自动生成“透视 + 前视 + 顶视 + 右视”四宫格工程联系表，无需 GPU 和浏览器即可像工程质检员一样把穿模、悬空和灯光异常挡在上线前。
            """),
            "code_examples": [
                {
                    "title": "1 分钟起步：一行标签跑通 3D 展台 + 手机 AR",
                    "language": "html",
                    "code": _block(r"""
                        <!DOCTYPE html>
                        <html lang="zh-CN">
                        <head>
                          <meta charset="UTF-8" />
                          <title>Three-Live 1 分钟 3D 商品展台</title>
                          <script type="module" src="https://unpkg.com/three-live/dist/three-live.min.js"></script>
                        </head>
                        <body style="margin: 0; background: #f8fafc;">
                          <!-- 一行声明式标签：自带棚拍柔光 HDRI、阻尼轨道控制与手机桌面 AR 入口 -->
                          <three-live
                            src="/models/espresso-machine.glb"
                            camera-controls
                            auto-rotate
                            ar
                            ar-modes="webxr scene-viewer quick-look"
                            shadow-intensity="0.8"
                            environment-image="studio"
                            style="width: 100vw; height: 100vh; display: block;"
                          ></three-live>
                        </body>
                        </html>
                    """),
                    "explanation": "引入 `three-live` 运行时后，只需一个 `<three-live>` 标签并配好 `camera-controls`、`ar` 与 `environment-image=\"studio\"`，无需手写 200 行 Three.js 模板即可获得棚拍柔光、拖拽缩放与手机桌面 AR 能力；如需用代码动态拼零件，也可改为加上 `allow-client-scripts` 并内嵌 `<script type=\"text/three\">`。",
                },
                {
                    "title": "React / TypeScript 进阶：监听 meshclick 换肤 + toggleTransform 爆炸拆解 + PBR 材质调节",
                    "language": "typescript",
                    "code": _block(r"""
                        import type { DetailedHTMLProps, HTMLAttributes } from "react";
                        import { useEffect, useRef, useState } from "react";
                        import "three-live";

                        export interface ThreeLiveMeshClickDetail {
                          meshName?: string;
                          hitPoint?: [number, number, number];
                        }

                        export interface ThreeLiveElement extends HTMLElement {
                          setMaterial?: (
                            meshName: string,
                            props: { color?: string; metalness?: number; roughness?: number }
                          ) => void;
                          toggleTransform?: (exploded?: boolean) => void;
                        }

                        declare module "react" {
                          namespace JSX {
                            interface IntrinsicElements {
                              "three-live": DetailedHTMLProps<
                                HTMLAttributes<ThreeLiveElement> & {
                                  src?: string;
                                  "camera-controls"?: boolean;
                                  ar?: boolean;
                                  "ar-modes"?: string;
                                  "shadow-intensity"?: string | number;
                                  "environment-image"?: string;
                                },
                                ThreeLiveElement
                              >;
                            }
                          }
                        }

                        export function ProductStudioPanel() {
                          const viewerRef = useRef<ThreeLiveElement | null>(null);
                          const [selectedPart, setSelectedPart] = useState("body_shell");
                          const [exploded, setExploded] = useState(false);

                          useEffect(() => {
                            const viewer = viewerRef.current;
                            if (!viewer) return;
                            const onMeshClick = (event: Event) => {
                              const detail = (event as CustomEvent<ThreeLiveMeshClickDetail>).detail;
                              if (detail?.meshName) setSelectedPart(detail.meshName);
                            };
                            viewer.addEventListener("meshclick", onMeshClick);
                            return () => viewer.removeEventListener("meshclick", onMeshClick);
                          }, []);

                          const applyFinish = (color: string, metalness: number, roughness: number) => {
                            viewerRef.current?.setMaterial?.(selectedPart, { color, metalness, roughness });
                          };

                          const handleToggleExplode = () => {
                            const next = !exploded;
                            setExploded(next);
                            viewerRef.current?.toggleTransform?.(next);
                          };

                          return (
                            <div>
                              <div>
                                <span>当前部件：{selectedPart}</span>
                                <button onClick={() => applyFinish("#b45309", 0.72, 0.26)}>赤陶红铜</button>
                                <button onClick={() => applyFinish("#94a3b8", 0.92, 0.16)}>拉丝银</button>
                                <button onClick={handleToggleExplode}>
                                  {exploded ? "收拢复位" : "爆炸拆解"}
                                </button>
                              </div>
                              <three-live
                                ref={viewerRef}
                                src="/models/espresso-machine.glb"
                                camera-controls
                                ar
                                ar-modes="webxr scene-viewer quick-look"
                                shadow-intensity="0.8"
                                environment-image="studio"
                                style={{ width: "100%", height: "480px", display: "block" }}
                              />
                            </div>
                          );
                        }
                    """),
                    "explanation": "1）显式声明 `ThreeLiveElement` 与 JSX 元素类型保证 TS 严格模式编译通过；2）通过 `useEffect` 绑定原生 `meshclick` 获取点击部件 `meshName`；3）用 `setMaterial` 动态调节色彩与 `metalness`/`roughness` 质感，并用 `toggleTransform` 切换装配与爆炸拆解视图。",
                },
                {
                    "title": "交付验收：用 three-live-cli 自动化渲染四视图做视觉回归",
                    "language": "bash",
                    "code": _block(r"""
                        # 1. 安装 three-live（包含 three-live-cli 验收工具链）
                        npm install --save-dev three-live

                        # 2. 静态空间与配额校验（检查顶点数上限、出框与悬空诊断码 TL100-TL403）
                        npx three-live-cli validate ./scene.js --json

                        # 3. 免 GPU 无头渲染透视 + 前/顶/右四视图联系表（含 1m 网格与 AABB 尺寸标注）
                        npx three-live-cli render ./scene.js --view=quad --grid --annotations -o ./quad-check.png

                        # 4. 与黄金参考图做轮廓 IoU 与像素差异对比，防止改坏灯光或部件比例
                        npx three-live-cli render ./scene.js --reference ./golden-frame.png -o ./diff-report.png

                        # 5. 编译导出跨端标准 .glb（含 KHR_interactivity）与 Apple .usdz
                        npx three-live-cli convert ./scene.js -o ./dist/product.glb
                        npx three-live-cli convert ./scene.js -o ./dist/product.usdz
                    """),
                    "explanation": "`three-live-cli` 内置纯 Rust 编译器与软件光栅化管线，无需安装 GPU 驱动或打开浏览器即可在 CI 中完成静态诊断、四视图视觉回归比对与跨端 `.glb`/`.usdz` 打包。",
                },
            ],
            "hands_on_task": {
                "title": "从实验室参数调校到跑通“换肤 + 爆炸拆解 + 四视图验收”网页展台",
                "goal": "掌握如何用 `<three-live>` 搭建带真实金属/磨砂质感的 3D 展台，在 React 中响应 `meshclick` 与 `toggleTransform`，并用 `three-live-cli render` 生成四视图验收快照。",
                "deliverable": "包含 `ThreeLiveElement` 事件监听与 PBR 换肤控制的前端组件代码，以及 `validate`、`render --view=quad` 的验收输出图。",
                "checklist": [
                    "在实验台中分别切换咖啡机、多通阀与 3D 网关拓扑，调节 `metalness` 与 `roughness` 观察材质高光变化",
                    "页面内点击不同 `mesh.name` 部件成功触发 `meshclick` 更新 UI，并能通过色卡与 `toggleTransform` 联动换色与爆炸拆解",
                    "开启 `ar` 与 `ar-modes` 核对桌面 AR 投放配置，并用 `npx three-live-cli render --view=quad --grid --annotations` 生成四视图联系表检查无穿模",
                ],
            },
            "resources": [
                {
                    "title": "google/three-live 官方开源仓库",
                    "url": "https://github.com/google/three-live",
                    "type": "repo",
                    "note": "Google 官方声明式 `<three-live>` 运行时、`KHR_interactivity` 编译与 `three-live-cli` 源码和示例。",
                },
                {
                    "title": "google/xrblocks 空间计算与 WebXR 框架",
                    "url": "https://github.com/google/xrblocks",
                    "type": "repo",
                    "note": "Google 开源的 Three.js + WebXR 空间交互原型框架，适合需要手势追踪与空间 UI 的进阶 XR 应用。",
                },
                {
                    "title": "MDN WebXR Device API 官方指南",
                    "url": "https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API",
                    "type": "docs",
                    "note": "浏览器端空间渲染、AR 会话生命周期与跨设备射线交互基础参考文档。",
                },
            ],
            "builtin_quiz": [
                {
                    "question": "团队要在电商详情页和企业官网落地可旋转看材质、可点击换肤并支持手机桌面 AR 的 3D 展台，以下哪种技术选型最省心且效果稳定？",
                    "options": [
                        "使用 `<three-live camera-controls ar environment-image=\"studio\">` 声明式组件，自带棚拍柔光、拖拽轨道、沙盒隔离与三端 AR 出口",
                        "要求后端每次请求现拼 200 行原生 Three.js 灯光、相机和射线代码并用 `eval()` 在主线程执行",
                        "把 3D 模型截成 3 张静态 PNG 拼成轮播图替代交互",
                        "要求每位用户先安装桌面端建模软件才能在浏览器里看模型",
                    ],
                    "correct_index": 0,
                    "explanation": "`<three-live>` 将棚拍 HDRI 柔光、轨道交互、沙盒隔离和 WebXR/Quick Look/Scene Viewer AR 入口收口进一个轻量 Web Component，避免了手写 200 行模板代码的维护泥潭。",
                },
                {
                    "question": "在 React + TypeScript 页面中，想做到“点中咖啡机机身 `body_shell` 后切换其颜色，并让不锈钢表面呈现拉丝金属质感而不是灰暗塑料感”，正确做法是？",
                    "options": [
                        "关闭所有环境光并把所有部件的 `roughness` 强制调到 `1.0`",
                        "用 `useRef<ThreeLiveElement>` 监听 `meshclick` 读取 `detail.meshName`，再按真实材质把金属部件的 `metalness` 调高、`roughness` 调低",
                        "给整个浏览器窗口绑 `window.onclick` 然后随机修改网页背景色",
                        "把模型导出成纯文本 JSON 后删掉全部材质字段",
                    ],
                    "correct_index": 1,
                    "explanation": "通过 `meshclick` 精确定位点中部件 `meshName`，结合棚拍环境光合理调节 `metalness`（高金属度）与 `roughness`（较低粗糙度），才能呈现逼真的金属拉丝反光质感。",
                },
                {
                    "question": "为了让模型进入手机桌面 AR 后依然能点击展开零件，并且在每次代码改动发版前自动排查比例失调或灯光改坏，最合适的组合方案是？",
                    "options": [
                        "只在自己电脑上截一张正面图肉眼看一眼就直接发布",
                        "删除模型内部所有零件名称，把全部几何体合并成单一死网格",
                        "通过 `toggleTransform` / `userData.interactivity` 编译 `KHR_interactivity` 保留跨端交互，并在 CI 中跑 `npx three-live-cli validate` 与 `render --view=quad` 四视图回归",
                        "把手机屏幕亮度拉满后再重新上传一次页面 HTML",
                    ],
                    "correct_index": 2,
                    "explanation": "`KHR_interactivity` 让 `toggleTransform` 等交互随 `.glb`/`.usdz` 跨端生效，而 `three-live-cli validate` 与 `render --view=quad` 可在无头 CI 中自动输出前/顶/右/透视四视图进行视觉验收。",
                },
            ],
        },
    ],
}
