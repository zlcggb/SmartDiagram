"""AI pop-up book generation pipeline (v2).

Art-directed plan -> per chapter: printed page art, wide silhouette backdrop, hero standee and ONE
sprite sheet containing all small pieces (characters + floating sky pieces) that is auto-split into
separate transparent standees. Plus one cover illustration per book. Layout is computed by role rules
so every generated book gets the same full-stage composition as the hand-made samples.
"""

from __future__ import annotations

import asyncio
from io import BytesIO
import json
import re
import time
from typing import Any, AsyncIterator, Awaitable, Callable, Literal

from langchain_core.messages import HumanMessage, SystemMessage
import numpy as np
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.db import async_session
from app.core.llm import create_llm, extract_text_content
from app.core.logger import logger
from app.models.common import utc_now
from app.services.identity_service import ResolvedIdentity
from app.services.popup_book_service import (
    PopupBookGenerationError,
    PopupHotspotModel,
    PopupThemeModel,
    _extract_json_object,
    _request_generated_image,
    _request_generated_image_with_usage,
    get_owned_book,
    load_asset_as_data_url,
    record_generation_log,
    serialize_book,
    store_popup_asset_bytes,
)
from app.services.quota_guard_service import record_ai_usage_event

DEFAULT_STYLE = (
    "soft hand-drawn crayon and watercolor children's picture book illustration, "
    "warm pastel palette, subtle paper grain, cute and cozy"
)
PhotoMode = Literal["redraw", "cutout"]
StylePreset = Literal["auto", "watercolor", "ink", "dunhuang", "papercraft"]
STYLE_PRESET_HINTS: dict[str, str] = {
    "watercolor": (
        "soft hand-drawn crayon and watercolor children's picture book illustration, "
        "warm pastel palette, subtle paper grain, cute and cozy"
    ),
    "ink": (
        "poetic Chinese ink-and-wash light color picture book illustration, "
        "Xuan paper texture, gentle mineral pigments, airy elegance"
    ),
    "dunhuang": (
        "Dunhuang mural mineral-pigment storybook illustration, "
        "cinnabar, malachite green, ochre gold, flowing lines, warm ancient paper grain"
    ),
    "papercraft": (
        "layered handmade art-paper diorama illustration, "
        "tactile textured cardstock, warm theatre lighting, whimsical storybook charm"
    ),
}
CUTOUT_LOOK = "slightly thick matte cardstock paper-cut look with a thin cream die-cut border"
NO_TEXT = "No text, no letters, no numbers, no watermark, no frame."

COVER_W, COVER_H = 1024, 1140


# --------------------------------------------------------------------------- plan


class PlanThinking(BaseModel):
    photo_notes: list[str] = Field(default_factory=list, max_length=6)
    story_concept: str = Field(default="", max_length=360)
    style_reason: str = Field(default="", max_length=200)


class PlanItem(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    prompt: str = Field(default="", max_length=400)
    source: Literal["generate", "upload"] = "generate"
    upload_index: int | None = None
    cutoutPoint: tuple[float, float] | None = None
    side: Literal["left", "right", "center"] | None = None
    motion: Literal["none", "sway", "float", "bob"] | None = None
    hotspot: PopupHotspotModel | None = None


class PlanChapter(BaseModel):
    label: str = Field(default="", max_length=16)
    title: str = Field(min_length=1, max_length=60)
    place: str = Field(default="", max_length=60)
    desc: str = Field(default="", max_length=300)
    page_prompt: str = Field(min_length=1, max_length=500)
    backdrop_prompt: str = Field(min_length=1, max_length=500)
    main: PlanItem
    characters: list[PlanItem] = Field(default_factory=list, max_length=2)
    sky: list[PlanItem] = Field(default_factory=list, max_length=2)


class PlanBook(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    subtitle: str = Field(default="", max_length=80)
    theme: PopupThemeModel = Field(default_factory=PopupThemeModel)
    style: str = Field(default="", max_length=300)
    character_bible: str = Field(default="", max_length=600)
    cover_prompt: str = Field(min_length=1, max_length=500)
    thinking: PlanThinking = Field(default_factory=PlanThinking)
    chapters: list[PlanChapter] = Field(min_length=1, max_length=6)


PLAN_SYSTEM = (
    "You are the art director and storybook writer of an illustrated 3D paper pop-up book. "
    "Users usually give only a short one-line theme and a few everyday photos. "
    "First observe every photo carefully and think through the story arc, character appearance, and paper-craft mood; "
    "then design every spread like a real pop-up book stage: a printed illustration on the open pages, "
    "a wide silhouette backdrop rising at the back, one big hero piece in the middle, 1-2 characters in front "
    "and 1-2 small floating pieces held up on thin paper wires. Return ONLY one valid JSON object."
)


def _plan_instructions(
    topic: str,
    count: int,
    upload_count: int,
    photo_mode: PhotoMode = "redraw",
    style_preset: StylePreset = "auto",
    stream_thoughts: bool = False,
) -> str:
    style_rule = (
        f"style：用户指定了画风基底「{STYLE_PRESET_HINTS[style_preset]}」。请以此为基底，按主题微调成一句英文，统一全书画风。"
        if style_preset in STYLE_PRESET_HINTS
        else "style：一句英文，由你按主题与照片气质挑选最契合的可爱立体绘本插画风（如蜡笔水彩童书风、水墨淡彩风、敦煌壁画矿物颜料风、手工纸雕剧场风等）。"
    )
    if upload_count <= 0:
        photo_rule = "用户未上传图片：thinking.photo_notes 输出空数组 []，所有物件 source 均为 \"generate\"。"
    elif photo_mode == "redraw":
        photo_rule = (
            "照片融合模式为「绘本化重绘 (redraw)」：\n"
            "   - 请逐张仔细观察每张参考图，在 thinking.photo_notes 用中文记录每张图里的主体是谁、毛色/发型/服饰颜色/配饰、神态动作与场景线索；\n"
            "   - 在 character_bible 用英文提炼跨章节固定主角/宠物/标志物的精确外观锚点（物种/年龄感、毛色或发型、服饰颜色、标志性配饰）；\n"
            "   - 所有章节的 main、characters、sky 必须全部设为 source=\"generate\"（不要使用 upload），"
            "并将参考图主体与 character_bible 的关键外观特征具体写进 cover_prompt 以及对应角色/主体的英文 prompt 中，重绘成统一绘本画风。"
        )
    else:
        photo_rule = (
            "照片融合模式为「原照片抠图立牌 (cutout)」：\n"
            "   - 请逐张观察每张参考图，在 thinking.photo_notes 用中文记录主体与画面线索；\n"
            "   - 在 character_bible 简短记录核心主体特征（供封面与其它重绘部件呼应）；\n"
            "   - 把每张上传图作为某章的 main 或 character，设为 source=\"upload\"，填 upload_index（0..N-1）和图中主体中心 cutoutPoint [x,y]（0..1）；"
            "其余背景、天空小件和未对应照片的物件仍设为 source=\"generate\"。"
        )

    stream_prefix = (
        "输出格式（严格遵守）：\n"
        "先在 <thought>...</thought> 标签内用 3-5 句简明生动的中文写出导演思考"
        "（1. 参考图中看到的主角/景物特征；2. 故事起承转合构思；3. 画风与色彩定调），"
        "紧接着在 <json>...</json> 标签内输出唯一一个合法 JSON 对象。\n\n"
        if stream_thoughts
        else ""
    )
    return (
        stream_prefix
        + f"主题：{topic.strip()}\n"
        f"章节数：恰好 {count} 章。用户参考图片：{upload_count} 张（upload_index 0..{max(0, upload_count - 1)}）。\n"
        "要求：\n"
        "1. 导演思考（thinking）：\n"
        "   - photo_notes：有图时恰好逐张给出 1 条中文观察摘要（每条 <=100 字）；无图时为 []。\n"
        "   - story_concept：用 80-160 字有画面感的中文，说明如何把用户简短主题（与照片）扩写成起承转合的 "
        f"{count} 章立体书故事。\n"
        "   - style_reason：用 30-70 字中文说明为何选用这套画风与纸张配色。\n"
        "2. 文案（title/subtitle/label/title/place/desc/hotspot）用优美简洁的中文；label 是 2-4 字小节名；"
        "desc 40-60 字；每个物件 hotspot.body 25-45 字的小故事。\n"
        "3. 所有英文 prompt 只描述画面内容（不要写风格词、不要写 transparent/background/sticker 等技术词）。\n"
        f"4. {style_rule}\n"
        f"5. {photo_rule}\n"
        "6. 每章：\n"
        "   - page_prompt：俯视平铺的地面/水面/云海等「地表」画面，会印满整个跨页，中间留空、细节放边缘，不要建筑和角色。\n"
        "   - backdrop_prompt：横向很宽的远景剪影带（山脉、树林、城墙天际线、珊瑚礁、沙丘等），底边平直，顶边是起伏轮廓。\n"
        "   - main：本章最重要的大物件（建筑、大型器物、交通工具、大树、主角场景等），side 取 center/left/right。\n"
        "   - characters：1-2 个角色或小物件（人物、宠物、动物、道具），motion 可选 bob（走动的角色）/sway（植物、轻摇）/"
        "float（会飞的）。\n"
        "   - sky：1-2 个悬在空中的小件（太阳、月亮、云、星星、飞鸟、风筝、灯笼、飞天彩带等），motion 用 float 或 sway。\n"
        "7. theme：paper 为浅色纸色，ink 深色，accent 点缀色，cover 为适合做封面布料的深色。\n"
        "8. cover_prompt：一张竖版封面插画的英文描述，主角和主体在下 2/3，上 1/3 是安静的天空或背景（留给书名）。\n"
        "输出 JSON：\n"
        "{\n"
        '  "title": "书名(2-6字)", "subtitle": "副标题", "style": "english style sentence",\n'
        '  "character_bible": "english concise appearance anchor of recurring hero/pet, or empty string",\n'
        '  "thinking": {"photo_notes": ["图1观察..."], "story_concept": "故事构思", "style_reason": "画风理由"},\n'
        '  "theme": {"paper":"#f6efe0","ink":"#3a2c1e","accent":"#d9844a","cover":"#2a3f37"},\n'
        '  "cover_prompt": "english",\n'
        '  "chapters": [{\n'
        '    "label": "晨光小铺", "title": "章标题", "place": "地点 · 时间", "desc": "导读",\n'
        '    "page_prompt": "english", "backdrop_prompt": "english",\n'
        '    "main": {"name":"名称","prompt":"english","source":"generate","side":"center","hotspot":{"title":"标题","body":"故事","meta":"主场景"}},\n'
        '    "characters": [{"name":"名称","prompt":"english","source":"generate","motion":"bob","hotspot":{"title":"","body":"","meta":"角色"}}],\n'
        '    "sky": [{"name":"名称","prompt":"english","source":"generate","motion":"float","hotspot":{"title":"","body":"","meta":"悬挂小件"}}]\n'
        "  }]\n"
        "}"
    )


def normalize_plan(
    raw_plan: PlanBook | dict[str, Any],
    *,
    chapter_count: int,
    uploaded_urls: list[str] | None = None,
    photo_mode: PhotoMode = "redraw",
) -> PlanBook:
    """Validate and normalize a generated or user-edited plan before asset rendering."""

    plan = raw_plan if isinstance(raw_plan, PlanBook) else PlanBook.model_validate(raw_plan)
    count = max(1, min(6, int(chapter_count)))
    plan.chapters = plan.chapters[:count]
    urls = list(uploaded_urls or [])
    bible = (plan.character_bible or "").strip()

    for ch in plan.chapters:
        for item in [ch.main, *ch.characters, *ch.sky]:
            if photo_mode == "redraw":
                item.source = "generate"
                item.upload_index = None
                item.cutoutPoint = None
            elif item.source == "upload":
                if not urls:
                    item.source = "generate"
                    item.upload_index = None
                    item.cutoutPoint = None
                else:
                    item.upload_index = max(0, min(len(urls) - 1, item.upload_index or 0))
                    item.cutoutPoint = item.cutoutPoint or (0.5, 0.52)
            if item.source == "generate" and not (item.prompt or "").strip():
                item.prompt = f"{bible}, {item.name}".strip(", ") if bible else item.name
    return plan


def _extract_llm_usage(resp: Any, model_name: str) -> dict[str, Any]:
    usage_meta = getattr(resp, "usage_metadata", None)
    if not isinstance(usage_meta, dict):
        resp_meta = getattr(resp, "response_metadata", None)
        usage_meta = resp_meta.get("token_usage") if isinstance(resp_meta, dict) else None
    if not isinstance(usage_meta, dict):
        return {"model": model_name, "input_tokens": 0, "output_tokens": 0, "total_tokens": 0}
    inp = int(usage_meta.get("input_tokens") or usage_meta.get("prompt_tokens") or 0)
    out = int(usage_meta.get("output_tokens") or usage_meta.get("completion_tokens") or 0)
    tot = int(usage_meta.get("total_tokens") or 0)
    if tot <= 0 and (inp > 0 or out > 0):
        tot = inp + out
    return {
        "model": model_name,
        "input_tokens": max(0, inp),
        "output_tokens": max(0, out),
        "total_tokens": max(0, tot),
    }


def _extract_thought_and_json(raw: str) -> tuple[str, dict[str, Any]]:
    """Extract optional <thought> prose and JSON object from a streamed or complete LLM reply."""

    text = (raw or "").strip()
    thought = ""
    thought_match = re.search(r"<thought>(.*?)</thought>", text, re.DOTALL | re.IGNORECASE)
    if thought_match:
        thought = thought_match.group(1).strip()
        text = (text[: thought_match.start()] + text[thought_match.end() :]).strip()
    json_match = re.search(r"<json>(.*?)</json>", text, re.DOTALL | re.IGNORECASE)
    if json_match:
        text = json_match.group(1).strip()
    return thought, _extract_json_object(text)


def _scan_partial_plan_previews(text: str, seen: set[str]) -> list[dict[str, Any]]:
    """Incrementally pull book title, style, photo notes, and chapter titles from partial JSON text."""

    events: list[dict[str, Any]] = []
    if not text:
        return events

    def _unescape(val: str) -> str:
        try:
            return str(json.loads(f'"{val}"')).strip()
        except Exception:  # noqa: BLE001
            return val.strip()

    if "title" not in seen:
        m = re.search(r'"title"\s*:\s*"((?:\\.|[^"\\]){1,60})"', text)
        if m:
            title_val = _unescape(m.group(1))
            if title_val:
                seen.add("title")
                events.append({"kind": "title", "text": title_val})

    if "style" not in seen:
        m = re.search(r'"style"\s*:\s*"((?:\\.|[^"\\]){6,240})"', text)
        if m:
            style_val = _unescape(m.group(1))
            if style_val:
                seen.add("style")
                events.append({"kind": "style", "text": style_val})

    notes_match = re.search(r'"photo_notes"\s*:\s*\[([^\]]*)', text, re.DOTALL)
    if notes_match:
        for idx, nm in enumerate(re.finditer(r'"((?:\\.|[^"\\]){4,140})"', notes_match.group(1))):
            key = f"photo_note:{idx}"
            if key not in seen:
                note_val = _unescape(nm.group(1))
                if note_val:
                    seen.add(key)
                    events.append({"kind": "photo_note", "text": note_val, "index": idx})

    if "story_concept" not in seen:
        m = re.search(r'"story_concept"\s*:\s*"((?:\\.|[^"\\]){8,360})"', text)
        if m:
            val = _unescape(m.group(1))
            if val:
                seen.add("story_concept")
                events.append({"kind": "story_concept", "text": val})

    if "style_reason" not in seen:
        m = re.search(r'"style_reason"\s*:\s*"((?:\\.|[^"\\]){6,200})"', text)
        if m:
            val = _unescape(m.group(1))
            if val:
                seen.add("style_reason")
                events.append({"kind": "style_reason", "text": val})

    ch_idx = text.find('"chapters"')
    if ch_idx >= 0:
        ch_slice = text[ch_idx:]
        for idx, cm in enumerate(re.finditer(r'"label"\s*:\s*"((?:\\.|[^"\\]){1,24})"', ch_slice)):
            key = f"chapter:{idx}"
            if key not in seen:
                label_val = _unescape(cm.group(1))
                # Try to grab paired chapter title if already streamed shortly after label
                after = ch_slice[cm.end() : cm.end() + 180]
                tm = re.search(r'"title"\s*:\s*"((?:\\.|[^"\\]){1,60})"', after)
                title_text = _unescape(tm.group(1)) if tm else ""
                if tm:
                    seen.add(key)
                    events.append({"kind": "chapter", "text": title_text or label_val, "index": idx})
                elif len(ch_slice) - cm.end() > 120:
                    seen.add(key)
                    events.append({"kind": "chapter", "text": label_val, "index": idx})
    return events


async def plan_book_stream(
    *,
    topic: str,
    chapter_count: int,
    uploaded_urls: list[str] | None = None,
    image_data_urls: list[str] | None = None,
    photo_mode: PhotoMode = "redraw",
    style_preset: StylePreset = "auto",
    usage_out: dict[str, Any] | None = None,
) -> AsyncIterator[str]:
    """SSE stream for visualising director thinking, partial outline previews, and final PlanBook."""

    count = max(1, min(6, int(chapter_count)))
    model_name = (settings.POPUP_BOOK_VLM_MODEL or settings.MODEL_ID).strip()

    data_urls: list[str] = []
    for url in (uploaded_urls or [])[:6]:
        data_url = await load_asset_as_data_url(url, max_side=1024)
        if data_url:
            data_urls.append(data_url)
    for durl in (image_data_urls or []):
        if len(data_urls) >= 6:
            break
        if isinstance(durl, str) and durl.startswith("data:image/"):
            data_urls.append(durl)

    yield _sse(
        "stage",
        {
            "step": "prepare",
            "label": "正在解析主题与参考照片...",
            "progress": 10,
            "detail": f"共 {len(data_urls)} 张参考图 · 规划 {count} 章",
        },
    )

    llm = create_llm(model=model_name, temperature=0.5, max_tokens=8192)
    content: list[dict[str, Any]] = [
        {
            "type": "text",
            "text": _plan_instructions(
                topic,
                count,
                len(data_urls),
                photo_mode=photo_mode,
                style_preset=style_preset,
                stream_thoughts=True,
            ),
        }
    ]
    for idx, durl in enumerate(data_urls):
        content.append({"type": "text", "text": f"参考图片 upload_index={idx}:"})
        content.append({"type": "image_url", "image_url": {"url": durl}})
    system_prompt = (
        PLAN_SYSTEM.replace("Return ONLY one valid JSON object.", "")
        + " Start with a concise Chinese <thought>...</thought> block, then output the valid JSON inside <json>...</json>."
    )
    messages: list[Any] = [SystemMessage(content=system_prompt), HumanMessage(content=content)]

    yield _sse(
        "stage",
        {
            "step": "thinking",
            "label": "AI 导演正在看图构思故事与画风...",
            "progress": 24,
        },
    )

    full_text = ""
    thought_emitted_len = 0
    in_structuring = False
    json_buf = ""
    seen_previews: set[str] = set()
    chapters_previewed = 0
    total_inp = 0
    total_out = 0
    total_tok = 0

    try:
        async for chunk in llm.astream(messages):
            ak = getattr(chunk, "additional_kwargs", None) or {}
            rc = ak.get("reasoning_content") or ak.get("thinking") or ""
            if rc:
                yield _sse("thought", {"delta": str(rc)})

            step_usage = _extract_llm_usage(chunk, model_name)
            if step_usage["total_tokens"] > 0:
                total_inp = max(total_inp, step_usage["input_tokens"])
                total_out = max(total_out, step_usage["output_tokens"])
                total_tok = max(total_tok, step_usage["total_tokens"])

            piece = extract_text_content(getattr(chunk, "content", ""))
            if not piece:
                continue
            full_text += piece

            # Stream prose inside <thought>...</thought>
            lower_full = full_text.lower()
            t_start = lower_full.find("<thought>")
            if t_start >= 0:
                content_start = t_start + len("<thought>")
                t_end = lower_full.find("</thought>", content_start)
                available_end = t_end if t_end >= 0 else len(full_text)
                thought_slice = full_text[content_start:available_end]
                if len(thought_slice) > thought_emitted_len:
                    delta = thought_slice[thought_emitted_len:]
                    thought_emitted_len = len(thought_slice)
                    if delta:
                        yield _sse("thought", {"delta": delta})
                if t_end >= 0 and not in_structuring:
                    in_structuring = True
                    yield _sse(
                        "stage",
                        {
                            "step": "structuring",
                            "label": f"正在编排 {count} 章 3D 舞台分镜与生图提示词...",
                            "progress": 52,
                        },
                    )
                if t_end >= 0:
                    json_buf = full_text[t_end + len("</thought>") :]
            else:
                brace_pos = full_text.find("{")
                if brace_pos >= 0:
                    if not in_structuring:
                        in_structuring = True
                        yield _sse(
                            "stage",
                            {
                                "step": "structuring",
                                "label": f"正在编排 {count} 章 3D 舞台分镜与生图提示词...",
                                "progress": 52,
                            },
                        )
                    json_buf = full_text[brace_pos:]

            if in_structuring and json_buf:
                previews = _scan_partial_plan_previews(json_buf, seen_previews)
                for p in previews:
                    yield _sse("preview", p)
                    if p["kind"] == "photo_note":
                        yield _sse("thought", {"delta": f"【照片{(p.get('index', 0)) + 1}】{p['text']}\n"})
                    elif p["kind"] == "story_concept":
                        yield _sse("thought", {"delta": f"【故事构思】{p['text']}\n"})
                    elif p["kind"] == "style_reason":
                        yield _sse("thought", {"delta": f"【画风定调】{p['text']}\n"})
                    elif p["kind"] == "chapter":
                        chapters_previewed += 1
                        pct = min(92, 56 + int((chapters_previewed / max(1, count)) * 34))
                        yield _sse(
                            "stage",
                            {
                                "step": "structuring",
                                "label": f"已编排第 {chapters_previewed}/{count} 章舞台分镜...",
                                "progress": pct,
                            },
                        )
    except Exception as exc:  # noqa: BLE001
        logger.warning(f"Popup book plan_book_stream LLM error: {exc}")
        yield _sse("error", {"stage": "plan", "message": f"vlm_plan_failed:{str(exc)[:240]}"})
        return

    yield _sse(
        "stage",
        {
            "step": "validating",
            "label": "正在整理导演手稿与配色方案...",
            "progress": 95,
        },
    )

    last_err = ""
    fallback_urls = list(uploaded_urls or []) if uploaded_urls else data_urls
    for attempt in range(2):
        try:
            if attempt == 0:
                _thought_text, raw_obj = _extract_thought_and_json(full_text)
            else:
                yield _sse(
                    "stage",
                    {
                        "step": "validating",
                        "label": "正在修正分镜 JSON 格式...",
                        "progress": 96,
                    },
                )
                retry_msgs = [
                    SystemMessage(content=PLAN_SYSTEM),
                    HumanMessage(
                        content=[
                            *content,
                            {"type": "text", "text": f"上次 JSON 校验失败：{last_err}。请只输出合法 JSON。"},
                        ]
                    ),
                ]
                resp = await llm.ainvoke(retry_msgs)
                step_usage = _extract_llm_usage(resp, model_name)
                total_inp += step_usage["input_tokens"]
                total_out += step_usage["output_tokens"]
                total_tok += step_usage["total_tokens"]
                _thought_text, raw_obj = _extract_thought_and_json(extract_text_content(resp.content))

            plan = normalize_plan(
                raw_obj,
                chapter_count=count,
                uploaded_urls=fallback_urls,
                photo_mode=photo_mode,
            )
            if usage_out is not None:
                usage_out["model"] = model_name
                usage_out["input_tokens"] = total_inp
                usage_out["output_tokens"] = total_out
                usage_out["total_tokens"] = total_tok
            yield _sse("done", {"plan": plan.model_dump()})
            return
        except Exception as exc:  # noqa: BLE001
            last_err = str(exc)[:300]
            logger.warning(f"Popup book plan stream validation failed (attempt {attempt + 1}): {last_err}")

    yield _sse("error", {"stage": "plan", "message": f"vlm_plan_failed:{last_err}"})


async def plan_book(
    *,
    topic: str,
    chapter_count: int,
    uploaded_urls: list[str] | None = None,
    image_data_urls: list[str] | None = None,
    photo_mode: PhotoMode = "redraw",
    style_preset: StylePreset = "auto",
    usage_out: dict[str, Any] | None = None,
) -> PlanBook:
    count = max(1, min(6, int(chapter_count)))
    model_name = (settings.POPUP_BOOK_VLM_MODEL or settings.MODEL_ID).strip()
    llm = create_llm(model=model_name, temperature=0.5, max_tokens=8192)

    data_urls: list[str] = []
    for url in (uploaded_urls or [])[:6]:
        data_url = await load_asset_as_data_url(url, max_side=1024)
        if data_url:
            data_urls.append(data_url)
    for durl in (image_data_urls or []):
        if len(data_urls) >= 6:
            break
        if isinstance(durl, str) and durl.startswith("data:image/"):
            data_urls.append(durl)

    content: list[dict[str, Any]] = [
        {
            "type": "text",
            "text": _plan_instructions(topic, count, len(data_urls), photo_mode=photo_mode, style_preset=style_preset),
        }
    ]
    for idx, durl in enumerate(data_urls):
        content.append({"type": "text", "text": f"参考图片 upload_index={idx}:"})
        content.append({"type": "image_url", "image_url": {"url": durl}})
    messages: list[Any] = [SystemMessage(content=PLAN_SYSTEM), HumanMessage(content=content)]

    total_inp = 0
    total_out = 0
    total_tok = 0
    last_err = ""
    for attempt in range(2):
        if attempt:
            messages.append(HumanMessage(content=f"上次 JSON 校验失败：{last_err}。请只输出合法 JSON。"))
        resp = await llm.ainvoke(messages)
        if usage_out is not None:
            step_usage = _extract_llm_usage(resp, model_name)
            total_inp += step_usage["input_tokens"]
            total_out += step_usage["output_tokens"]
            total_tok += step_usage["total_tokens"]
            usage_out["model"] = model_name
            usage_out["input_tokens"] = total_inp
            usage_out["output_tokens"] = total_out
            usage_out["total_tokens"] = total_tok
        try:
            raw_obj = _extract_json_object(extract_text_content(resp.content))
            # 当仅有 preview data_url 而尚未上传至对象存储时，cutout 模式先保留占位 upload 标记
            plan = normalize_plan(
                raw_obj,
                chapter_count=count,
                uploaded_urls=list(uploaded_urls or []) if uploaded_urls else data_urls,
                photo_mode=photo_mode,
            )
            return plan
        except Exception as exc:  # noqa: BLE001
            last_err = str(exc)[:300]
            logger.warning(f"Popup book plan v2 validation failed (attempt {attempt + 1}): {last_err}")
    raise PopupBookGenerationError(f"vlm_plan_failed:{last_err}")


# --------------------------------------------------------------------------- layout rules

ROLE_BASE_HEIGHT = {"backdrop": 3.0, "main": 2.8, "character": 1.9, "sky": 0.8}
ROLE_MAX_WIDTH = {"backdrop": 9.8, "main": 4.6, "character": 2.6, "sky": 1.5}


def fit_height(role: str, aspect: float, base: float | None = None) -> float:
    """Height from image aspect so wide pieces never overwhelm the spread (world units)."""

    h = base if base is not None else ROLE_BASE_HEIGHT[role]
    if role == "backdrop":
        h = 3.2
    h = min(h, ROLE_MAX_WIDTH[role] / max(aspect, 0.2))
    return round(max(0.5, min(3.2, h)), 3)


def _hotspot(item: PlanItem) -> dict[str, Any] | None:
    if not item.hotspot or not (item.hotspot.title or item.hotspot.body):
        return None
    hs = item.hotspot.model_dump(exclude_none=True)
    hs["title"] = hs.get("title") or item.name
    return hs


def layout_chapter(ch_idx: int, ch: PlanChapter) -> list[dict[str, Any]]:
    """Compose a full stage like the hand-made samples; returns layers with role metadata."""

    cid = f"c{ch_idx + 1}"
    layers: list[dict[str, Any]] = [
        {"id": f"{cid}-backdrop", "name": "远景剪影", "role": "backdrop", "x": 0, "depth": 0.02, "height": 3.0, "yaw": 0, "motion": "none"}
    ]
    for i, item in enumerate(ch.sky[:2]):
        layers.append(
            {
                "id": f"{cid}-sky{i + 1}",
                "name": item.name,
                "role": "sky",
                "item": item,
                "x": [-0.6, 0.6][i] if len(ch.sky) > 1 else 0.6,
                "depth": 0.12,
                "height": 0.8,
                "hang": 2.5,
                "yaw": 0,
                "motion": item.motion if item.motion in ("float", "sway", "bob") else "float",
            }
        )
    main_x = {"left": -0.2, "right": 0.2}.get(ch.main.side or "center", 0)
    layers.append(
        {"id": f"{cid}-main", "name": ch.main.name, "role": "main", "item": ch.main, "x": main_x, "depth": 0.4, "height": 2.8, "yaw": 0, "motion": "none"}
    )
    slots = [(-0.5, 0.74, 1.95, 0.14), (0.48, 0.82, 1.65, -0.14)]
    if len(ch.characters) == 1 and main_x < 0:
        slots = [slots[1]]
    for i, item in enumerate(ch.characters[:2]):
        x, depth, h, yaw = slots[min(i, len(slots) - 1)]
        layers.append(
            {
                "id": f"{cid}-char{i + 1}",
                "name": item.name,
                "role": "character",
                "item": item,
                "x": x,
                "depth": depth,
                "height": h,
                "yaw": yaw,
                "motion": item.motion if item.motion in ("bob", "sway", "float") else "bob",
            }
        )
    return layers


def _public_layer(layer: dict[str, Any]) -> dict[str, Any]:
    out = {k: v for k, v in layer.items() if k not in ("role", "item", "aspect")}
    item: PlanItem | None = layer.get("item")
    if item:
        hs = _hotspot(item)
        if hs:
            out["hotspot"] = hs
    out.setdefault("imageUrl", "")
    return out


# --------------------------------------------------------------------------- image helpers


async def _gen_image(
    prompt: str,
    size: str,
    transparent: bool,
    usage_collector: list[dict[str, Any]] | None = None,
) -> Image.Image:
    model = (settings.POPUP_BOOK_IMAGE_MODEL or settings.LEARN_RADAR_IMAGE_MODEL).strip()
    base = {"model": model, "prompt": prompt[:3500], "n": 1}
    payloads: list[dict[str, Any]] = []
    if transparent:
        payloads.append({**base, "size": size, "background": "transparent", "output_format": "png"})
    payloads.append({**base, "size": size})
    if size != "1024x1024":
        payloads.append({**base, "size": "1024x1024"})
    raw = b""
    usage: dict[str, int] = {}
    for attempt in range(3):
        try:
            raw, usage = await _request_generated_image_with_usage(payloads)
            break
        except Exception as exc:  # noqa: BLE001  网关偶发断连/超时，最多重试 2 次
            if attempt == 2:
                raise
            logger.info(f"Image generation attempt {attempt + 1} failed, retrying: {exc}")
            await asyncio.sleep(1.5 * (attempt + 1))
    if usage_collector is not None:
        usage_collector.append(
            {
                "model": model,
                "input_tokens": int(usage.get("input_tokens") or 0),
                "output_tokens": int(usage.get("output_tokens") or 0),
                "total_tokens": int(usage.get("total_tokens") or 0),
            }
        )
    with Image.open(BytesIO(raw)) as opened:
        img = ImageOps.exif_transpose(opened)
        return img.convert("RGBA") if transparent else img.convert("RGB")


def alpha_ratio(img: Image.Image) -> float:
    if img.mode != "RGBA":
        return 0.0
    hist = img.getchannel("A").histogram()
    return sum(hist[:128]) / max(1, img.width * img.height)


def trim_alpha(img: Image.Image, pad: int = 6) -> Image.Image:
    bbox = img.getchannel("A").point(lambda p: 255 if p > 12 else 0).getbbox()
    if not bbox:
        return img
    return img.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(img.width, bbox[2] + pad), min(img.height, bbox[3] + pad)))


def _fit_max(img: Image.Image, max_side: int) -> Image.Image:
    if max(img.size) > max_side:
        img = img.copy()
        img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    return img


async def _store(book_id: str, img: Image.Image, quality: int = 86) -> str:
    buf = BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=4)
    _key, url = await store_popup_asset_bytes(book_id, buf.getvalue(), "webp", "image/webp")
    return url


def _sheet_grid(n: int) -> tuple[int, int, str]:
    if n <= 3:
        return n, 1, "1536x1024"
    if n == 4:
        return 2, 2, "1024x1024"
    return 3, 2, "1536x1024"


def split_sprite_sheet(img: Image.Image, n: int, cols: int, rows: int) -> list[Image.Image | None]:
    """Split a transparent sprite sheet into n pieces (reading order) by alpha connected components.

    Fragments (e.g. stars around a moon) are merged by dilation; each component is assigned to the grid
    cell containing its centroid, so slightly misaligned layouts still map to the right item.
    """

    alpha = np.asarray(img.getchannel("A")) > 40
    f = 4
    h, w = alpha.shape[0] // f, alpha.shape[1] // f
    small = alpha[: h * f, : w * f].reshape(h, f, w, f).any(axis=(1, 3))
    grown = small.copy()
    for _ in range(3):
        p = np.pad(grown, 1)
        grown = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]

    labels = np.zeros((h, w), dtype=np.int32)
    comps: list[tuple[int, float, float, int]] = []  # (label, cy, cx, area)
    current = 0
    for sy, sx in zip(*np.nonzero(grown)):
        if labels[sy, sx]:
            continue
        current += 1
        stack = [(sy, sx)]
        labels[sy, sx] = current
        ys: list[int] = []
        xs: list[int] = []
        while stack:
            y, x = stack.pop()
            ys.append(y)
            xs.append(x)
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and grown[ny, nx] and not labels[ny, nx]:
                    labels[ny, nx] = current
                    stack.append((ny, nx))
        area = int(small[np.array(ys), np.array(xs)].sum())
        comps.append((current, float(np.mean(ys)), float(np.mean(xs)), area))

    min_area = 0.002 * h * w
    cell_labels: dict[int, list[int]] = {}
    for lab, cy, cx, area in comps:
        if area < min_area:
            continue
        cell = min(rows - 1, int(cy / h * rows)) * cols + min(cols - 1, int(cx / w * cols))
        if cell < n:
            cell_labels.setdefault(cell, []).append(lab)

    full_alpha = np.asarray(img.getchannel("A")).astype(np.float32)
    pieces: list[Image.Image | None] = []
    for cell in range(n):
        labs = cell_labels.get(cell)
        if not labs:
            pieces.append(None)
            continue
        mask_small = np.isin(labels, labs)
        mask = np.zeros(alpha.shape, dtype=bool)
        mask[: h * f, : w * f] = np.kron(mask_small, np.ones((f, f), dtype=bool))
        new_alpha = np.where(mask, full_alpha, 0).astype(np.uint8)
        piece = img.copy()
        piece.putalpha(Image.fromarray(new_alpha))
        piece = trim_alpha(piece, pad=8)
        if piece.width < 24 or piece.height < 24:
            pieces.append(None)
        else:
            pieces.append(piece)
    return pieces


# --------------------------------------------------------------------------- asset jobs


def _style(plan: PlanBook) -> str:
    return (plan.style or DEFAULT_STYLE).strip().rstrip(".")


async def make_page_art(
    book_id: str,
    plan: PlanBook,
    ch: PlanChapter,
    *,
    usage_collector: list[dict[str, Any]] | None = None,
) -> str:
    prompt = (
        f"{_style(plan)}. {ch.page_prompt}. Seen from directly above as one flat, seamless, continuous 2D ground map "
        "that fills the entire frame edge to edge, with no fold line, no seam and no divider in the middle. Keep the "
        "central area calm and open; richer details near the edges. No buildings, no characters, no people, no "
        "animals, no book. " + NO_TEXT
    )
    img = await _gen_image(prompt, "1536x1024", transparent=False, usage_collector=usage_collector)
    target_h = int(img.width / 1.9)
    if target_h < img.height:
        top = (img.height - target_h) // 2
        img = img.crop((0, top, img.width, top + target_h))
    return await _store(book_id, _fit_max(img, 1280), quality=80)


async def make_backdrop(
    book_id: str,
    plan: PlanBook,
    ch: PlanChapter,
    *,
    usage_collector: list[dict[str, Any]] | None = None,
) -> tuple[str, float]:
    prompt = (
        f"{_style(plan)}, {CUTOUT_LOOK}. {ch.backdrop_prompt}. A very wide horizontal panoramic pop-up book backdrop "
        "strip spanning the full image width edge to edge. The bottom edge is perfectly straight and flat; the top edge "
        "is an irregular decorative silhouette. Everything above the silhouette is fully transparent empty background. "
        "Occupies only the lower half of the image. No sky, no characters, no people. " + NO_TEXT
    )
    img = trim_alpha(await _gen_image(prompt, "1536x1024", transparent=True, usage_collector=usage_collector))
    img = _fit_max(img, 1400)
    return await _store(book_id, img), img.width / img.height


async def make_standee(
    book_id: str,
    plan: PlanBook,
    item: PlanItem,
    *,
    usage_collector: list[dict[str, Any]] | None = None,
) -> tuple[dict[str, Any], float]:
    prompt = (
        f"{_style(plan)}, {CUTOUT_LOOK}. {item.prompt}. A single isolated pop-up book standee piece, full body, "
        "centered on a fully transparent background, no ground, no shadow. " + NO_TEXT
    )
    img = await _gen_image(prompt, "1024x1024", transparent=True, usage_collector=usage_collector)
    if alpha_ratio(img) < 0.02:
        url = await _store(book_id, _fit_max(img.convert("RGB"), 1024))
        return {"imageUrl": url, "sourceAssetUrl": url, "needsCutout": True, "cutoutPoint": [0.5, 0.55]}, 1.0
    img = _fit_max(trim_alpha(img), 900)
    return {"imageUrl": await _store(book_id, img)}, img.width / img.height


async def make_sheet(
    book_id: str,
    plan: PlanBook,
    items: list[PlanItem],
    *,
    usage_collector: list[dict[str, Any]] | None = None,
) -> list[tuple[dict[str, Any], float] | None]:
    """One image call for all small pieces of a chapter, auto-split; missing pieces fall back to single calls."""

    n = len(items)
    cols, rows, size = _sheet_grid(n)
    listing = " ".join(f"{i + 1}) {it.prompt}." for i, it in enumerate(items))
    prompt = (
        f"{_style(plan)}, {CUTOUT_LOOK}. A sprite sheet of exactly {n} separate pop-up book paper-cut pieces arranged "
        f"in a neat grid of {cols} columns and {rows} row{'s' if rows > 1 else ''} on a fully transparent background. "
        "Each piece is centered in its own cell, fills about 75% of the cell, and is fully contained in it, with wide "
        "empty transparent gaps between pieces; pieces never touch or overlap. All pieces share the same art style and "
        f"lighting. Pieces in reading order (left to right, top to bottom): {listing} "
        "No ground, no shadows, no grid lines, no labels. " + NO_TEXT
    )
    results: list[tuple[dict[str, Any], float] | None] = [None] * n
    try:
        sheet = await _gen_image(prompt, size, transparent=True, usage_collector=usage_collector)
        if alpha_ratio(sheet) >= 0.2:
            for i, piece in enumerate(split_sprite_sheet(sheet, n, cols, rows)):
                if piece is not None:
                    piece = _fit_max(piece, 640)
                    results[i] = ({"imageUrl": await _store(book_id, piece)}, piece.width / piece.height)
    except Exception as exc:  # noqa: BLE001
        logger.warning(f"Sprite sheet generation failed, falling back to single pieces: {exc}")

    missing = [i for i, r in enumerate(results) if r is None]
    if missing:
        logger.info(f"Sprite sheet missing {len(missing)}/{n} pieces; generating them individually.")
        fallbacks = await asyncio.gather(
            *(make_standee(book_id, plan, items[i], usage_collector=usage_collector) for i in missing),
            return_exceptions=True,
        )
        for i, fb in zip(missing, fallbacks):
            results[i] = None if isinstance(fb, BaseException) else fb
    return results


async def make_cover(
    book_id: str,
    plan: PlanBook,
    *,
    usage_collector: list[dict[str, Any]] | None = None,
) -> str:
    bible = (plan.character_bible or "").strip()
    featuring = f" Featuring: {bible}." if bible and bible.lower() not in plan.cover_prompt.lower() else ""
    prompt = (
        f"{_style(plan)}. {plan.cover_prompt}.{featuring} Vertical storybook cover illustration, rich and polished. "
        "Main subjects in the lower two thirds; the top third is a calm softly textured area reserved for a title. "
        "No book mockup. " + NO_TEXT
    )
    img = await _gen_image(prompt, "1024x1536", transparent=False, usage_collector=usage_collector)
    scale = max(COVER_W / img.width, COVER_H / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.Resampling.LANCZOS)
    left, top = (img.width - COVER_W) // 2, (img.height - COVER_H) // 2
    return await _store(book_id, img.crop((left, top, left + COVER_W, top + COVER_H)), quality=84)


# --------------------------------------------------------------------------- stream


def _sse(event: str, payload: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


async def generate_book_stream(
    *,
    book_id: str,
    user_id: str,
    topic: str,
    chapter_count: int,
    uploaded_urls: list[str],
    photo_mode: PhotoMode = "redraw",
    style_preset: StylePreset = "auto",
    bgm: str | None = None,
    confirmed_plan: dict[str, Any] | None = None,
    identity: ResolvedIdentity | None = None,
    client_ip: str = "unknown",
) -> AsyncIterator[str]:
    """SSE: outline -> layer (one per finished asset job) -> done | error."""

    usage_collector: list[dict[str, Any]] = []
    async with async_session() as session:
        book = await get_owned_book(session, book_id, user_id)
        book.status = "generating"
        book.updated_at = utc_now()
        session.add(book)
        await session.commit()
        if identity is None or identity.kind == "user":
            await record_generation_log(session, user_id=user_id, book_id=book.id, kind="generate")

        try:
            if confirmed_plan is not None:
                plan = normalize_plan(
                    confirmed_plan,
                    chapter_count=chapter_count,
                    uploaded_urls=uploaded_urls,
                    photo_mode=photo_mode,
                )
            else:
                plan_usage: dict[str, Any] = {}
                plan = await plan_book(
                    topic=topic,
                    chapter_count=chapter_count,
                    uploaded_urls=uploaded_urls,
                    photo_mode=photo_mode,
                    style_preset=style_preset,
                    usage_out=plan_usage,
                )
                if identity is not None:
                    vlm_model = str(
                        plan_usage.get("model")
                        or (settings.POPUP_BOOK_VLM_MODEL or settings.MODEL_ID).strip()
                    )
                    raw_tot = int(plan_usage.get("total_tokens") or 0)
                    if raw_tot > 0:
                        vlm_in = int(plan_usage.get("input_tokens") or 0)
                        vlm_out = int(plan_usage.get("output_tokens") or 0)
                        vlm_tot = raw_tot
                    else:
                        vlm_in, vlm_out, vlm_tot = 1200, 1500, 2700
                    try:
                        await record_ai_usage_event(
                            session,
                            identity=identity,
                            client_ip=client_ip,
                            source="popup_book",
                            stage="plan",
                            model=vlm_model,
                            route=f"/api/popup-books/{book_id}/generate/stream",
                            project_id=book_id,
                            input_tokens=vlm_in,
                            output_tokens=vlm_out,
                            total_tokens=vlm_tot,
                            output_summary=topic[:120],
                        )
                        await session.commit()
                    except Exception as exc:  # noqa: BLE001
                        logger.warning(f"Failed to record popup book plan usage for {book_id}: {exc}")
                        await session.rollback()
        except Exception as exc:  # noqa: BLE001
            book.status = "failed"
            book.updated_at = utc_now()
            session.add(book)
            await session.commit()
            yield _sse("error", {"stage": "outline", "message": str(exc)})
            return

        total_ch = len(plan.chapters)
        chapters: list[dict[str, Any]] = []
        layer_meta: list[list[dict[str, Any]]] = []
        for ci, ch in enumerate(plan.chapters):
            layers = layout_chapter(ci, ch)
            for layer in layers:
                item: PlanItem | None = layer.get("item")
                if item and item.source == "upload" and uploaded_urls:
                    src = uploaded_urls[item.upload_index or 0]
                    layer.update(imageUrl=src, sourceAssetUrl=src, needsCutout=True, cutoutPoint=list(item.cutoutPoint or (0.5, 0.52)))
            layer_meta.append(layers)
            label = f" · {ch.label}" if ch.label else ""
            chapters.append(
                {
                    "id": f"ch-{ci + 1}",
                    "kicker": f"CHAPTER {ci + 1:02d} / {total_ch:02d}{label}",
                    "title": ch.title,
                    "place": ch.place,
                    "desc": ch.desc,
                    "layers": [],
                }
            )

        spec: dict[str, Any] = {
            "version": 1,
            "title": plan.title,
            "subtitle": plan.subtitle,
            "theme": plan.theme.model_dump(),
            "cover": {"layout": "fullbleed", "foil": "gold"},
            "chapters": chapters,
        }
        if bgm and bgm.strip():
            spec["bgm"] = bgm.strip()[:64]

        def snapshot() -> dict[str, Any]:
            for ci, layers in enumerate(layer_meta):
                chapters[ci]["layers"] = [_public_layer(ly) for ly in layers]
            return json.loads(json.dumps(spec, ensure_ascii=False))

        def apply_asset(layer: dict[str, Any], data: dict[str, Any], aspect: float) -> None:
            layer.update(data)
            layer["height"] = fit_height(layer["role"], aspect, None if layer["role"] == "backdrop" else layer["height"])

        JobReturn = tuple[Callable[[], None], list[dict[str, str]]]
        jobs: list[tuple[dict[str, Any], Callable[[], Awaitable[JobReturn]]]] = []

        def add_job(
            job_id: str,
            label: str,
            chapter_index: int,
            kind: str,
            factory: Callable[[], Awaitable[JobReturn]],
        ) -> None:
            meta = {
                "id": job_id,
                "label": label,
                "chapterIndex": chapter_index,
                "kind": kind,
            }
            jobs.append((meta, factory))

        for ci, ch in enumerate(plan.chapters):
            layers = layer_meta[ci]
            by_role = {ly["id"]: ly for ly in layers}

            async def page_job(ci: int = ci, ch: PlanChapter = ch) -> JobReturn:
                url = await make_page_art(book_id, plan, ch, usage_collector=usage_collector)
                return (
                    lambda: chapters[ci].__setitem__("pageArt", url),
                    [{"name": f"第 {ci + 1} 章书页底图", "url": url, "kind": "page"}],
                )

            async def backdrop_job(
                ci: int = ci,
                ch: PlanChapter = ch,
                layer: dict[str, Any] = by_role[f"c{ci + 1}-backdrop"],
            ) -> JobReturn:
                url, aspect = await make_backdrop(book_id, plan, ch, usage_collector=usage_collector)
                return (
                    lambda: apply_asset(layer, {"imageUrl": url}, aspect),
                    [{"name": f"第 {ci + 1} 章远景剪影", "url": url, "kind": "backdrop"}],
                )

            add_job(f"c{ci + 1}-page", f"第 {ci + 1} 章书页插画", ci, "page", page_job)
            add_job(f"c{ci + 1}-backdrop", f"第 {ci + 1} 章远景剪影", ci, "backdrop", backdrop_job)

            main_layer = by_role[f"c{ci + 1}-main"]
            if main_layer["item"].source == "generate":

                async def main_job(layer: dict[str, Any] = main_layer) -> JobReturn:
                    data, aspect = await make_standee(book_id, plan, layer["item"], usage_collector=usage_collector)
                    assets = (
                        [{"name": layer["name"], "url": data["imageUrl"], "kind": "main"}]
                        if data.get("imageUrl")
                        else []
                    )
                    return (lambda: apply_asset(layer, data, aspect), assets)

                add_job(
                    f"c{ci + 1}-main",
                    f"第 {ci + 1} 章主体「{main_layer['name']}」",
                    ci,
                    "main",
                    main_job,
                )

            small = [ly for ly in layers if ly["role"] in ("sky", "character") and ly["item"].source == "generate"]
            if small:

                async def sheet_job(group: list[dict[str, Any]] = small) -> JobReturn:
                    results = await make_sheet(
                        book_id,
                        plan,
                        [ly["item"] for ly in group],
                        usage_collector=usage_collector,
                    )
                    assets = [
                        {"name": ly["name"], "url": res[0]["imageUrl"], "kind": ly["role"]}
                        for ly, res in zip(group, results)
                        if res and res[0].get("imageUrl")
                    ]

                    def apply() -> None:
                        for ly, res in zip(group, results):
                            if res:
                                apply_asset(ly, res[0], res[1])

                    return (apply, assets)

                add_job(
                    f"c{ci + 1}-sheet",
                    f"第 {ci + 1} 章角色与天空小件（{len(small)} 个，拼图分割）",
                    ci,
                    "sheet",
                    sheet_job,
                )

        async def cover_job() -> JobReturn:
            url = await make_cover(book_id, plan, usage_collector=usage_collector)
            return (
                lambda: spec["cover"].__setitem__("art", url),
                [{"name": "封面插画", "url": url, "kind": "cover"}],
            )

        add_job("cover", "封面插画", -1, "cover", cover_job)

        state = snapshot()
        book.title = plan.title[:120]
        book.spec_json = state
        book.updated_at = utc_now()
        session.add(book)
        await session.commit()
        yield _sse(
            "outline",
            {
                "spec": state,
                "totalGenerate": len(jobs),
                "jobs": [meta for meta, _factory in jobs],
                "thinking": plan.thinking.model_dump(),
                "style": plan.style,
            },
        )

        sem = asyncio.Semaphore(3)
        queue: asyncio.Queue[
            tuple[str, dict[str, Any], Callable[[], None] | None, list[dict[str, str]], int, str | None]
        ] = asyncio.Queue()

        async def worker(meta: dict[str, Any], factory: Callable[[], Awaitable[JobReturn]]) -> None:
            async with sem:
                started = time.monotonic()
                await queue.put(("start", meta, None, [], 0, None))
                try:
                    apply, assets = await factory()
                    elapsed_ms = int((time.monotonic() - started) * 1000)
                    await queue.put(("done", meta, apply, assets, elapsed_ms, None))
                except Exception as exc:  # noqa: BLE001
                    elapsed_ms = int((time.monotonic() - started) * 1000)
                    logger.warning(f"Popup asset job failed ({meta['label']}): {exc}")
                    await queue.put(("done", meta, None, [], elapsed_ms, str(exc)))

        tasks = [asyncio.create_task(worker(meta, factory)) for meta, factory in jobs]
        failed = 0
        completed = 0
        while completed < len(tasks):
            kind, meta, apply, assets, elapsed_ms, err = await queue.get()
            if kind == "start":
                yield _sse(
                    "job_start",
                    {
                        "jobId": meta["id"],
                        "label": meta["label"],
                        "chapterIndex": meta["chapterIndex"],
                        "kind": meta["kind"],
                    },
                )
                continue
            completed += 1
            if apply is None:
                failed += 1
                yield _sse(
                    "layer",
                    {
                        "jobId": meta["id"],
                        "layerId": meta["label"],
                        "chapterIndex": meta["chapterIndex"],
                        "kind": meta["kind"],
                        "ok": False,
                        "durationMs": elapsed_ms,
                        "error": err or "generation_failed",
                    },
                )
                continue
            apply()
            state = snapshot()
            book.spec_json = state
            if spec["cover"].get("art"):
                book.cover_url = spec["cover"]["art"]
            book.updated_at = utc_now()
            session.add(book)
            await session.commit()
            yield _sse(
                "layer",
                {
                    "jobId": meta["id"],
                    "layerId": meta["label"],
                    "chapterIndex": meta["chapterIndex"],
                    "kind": meta["kind"],
                    "ok": True,
                    "layer": {"name": meta["label"]},
                    "assets": assets,
                    "durationMs": elapsed_ms,
                    "spec": state,
                },
            )
        await asyncio.gather(*tasks, return_exceptions=True)

        # 丢弃生成失败、仍无图片的图层，避免占位卡片留在成书里
        for layers in layer_meta:
            layers[:] = [ly for ly in layers if ly.get("imageUrl")]
        state = snapshot()
        book.status = "failed" if jobs and failed == len(jobs) else "ready"
        book.spec_json = state
        if not book.cover_url and uploaded_urls:
            book.cover_url = uploaded_urls[0]
        book.updated_at = utc_now()
        session.add(book)
        await session.commit()
        await session.refresh(book)
        book_data = serialize_book(book)

        if identity is not None and usage_collector:
            default_image_model = (settings.POPUP_BOOK_IMAGE_MODEL or settings.LEARN_RADAR_IMAGE_MODEL).strip()
            try:
                for entry in usage_collector:
                    raw_total = int(entry.get("total_tokens") or 0)
                    if raw_total > 0:
                        inp = int(entry.get("input_tokens") or 0)
                        out = int(entry.get("output_tokens") or 0)
                        tot = raw_total
                    else:
                        inp, out, tot = 200, 1200, 1400
                    await record_ai_usage_event(
                        session,
                        identity=identity,
                        client_ip=client_ip,
                        source="popup_book",
                        stage="image_gen",
                        model=str(entry.get("model") or default_image_model),
                        route=f"/api/popup-books/{book_id}/generate/stream",
                        project_id=book_id,
                        input_tokens=inp,
                        output_tokens=out,
                        total_tokens=tot,
                        output_summary="popup_book image_gen",
                    )
                await session.commit()
            except Exception as exc:  # noqa: BLE001
                logger.warning(f"Failed to record popup book image usage for {book_id}: {exc}")
                await session.rollback()

        yield _sse("done", {"book": book_data, "failedLayers": failed})
