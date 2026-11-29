"""Summarizer _task_report system prompt 排版与时间戳规范单元测试。"""
from __future__ import annotations

import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch

API_VIDEO_DIR = Path(__file__).resolve().parent.parent
if str(API_VIDEO_DIR) not in sys.path:
    sys.path.insert(0, str(API_VIDEO_DIR))

try:
    import transcript  # noqa: F401
except ImportError:
    # 系统 Python 未安装 yt_dlp 等媒体转写依赖时，注入最小 stub 以便隔离测试 prompt
    _transcript_stub = types.ModuleType("transcript")
    _transcript_stub.get_transcript = lambda *args, **kwargs: {}
    _transcript_stub.get_transcript_from_file = lambda *args, **kwargs: {}
    sys.modules["transcript"] = _transcript_stub

import summarizer  # noqa: E402

_FAKE_META_PAYLOAD = {
    "title": "测试视频标题",
    "tldr": "核心结论摘要",
    "key_points": ["【维度一】核心洞察"],
    "actionable_takeaways": ["行动项1：立即验证"],
    "chapters": [{"time": "00:15", "title": "核心章节", "summary": "章节总结"}],
    "mindmap": "# 知识体系\n## 一、核心\n- 要点",
}

_FLOW_SNIPPET = "[阶段一：核心动作] -> [阶段二：关键突破] -> [阶段三：终局闭环]"


class TestSummarizerReportPrompt(unittest.TestCase):
    def _assert_report_system_prompt(self, system_prompt: str) -> None:
        # 1. 不包含会导致模型效仿的反引号包裹时间戳示例
        self.assertNotIn("`[01:23]`", system_prompt)
        self.assertNotIn("`[03:15]`", system_prompt)

        # 2. 明确要求裸写时间戳并严禁反引号包裹
        self.assertIn("[01:23]", system_prompt)
        self.assertIn("[03:15]", system_prompt)
        self.assertIn("裸写", system_prompt)
        self.assertIn("严禁用反引号", system_prompt)

        # 3. 禁止手画 ASCII / Unicode 字符框图，并要求多维度对比使用标准 Markdown 表格
        self.assertIn("严禁手画", system_prompt)
        self.assertIn("ASCII", system_prompt)
        self.assertIn("Unicode", system_prompt)
        self.assertIn("字符框图", system_prompt)
        self.assertIn("标准 Markdown 表格", system_prompt)

        # 4. 保留单行线性流程卡片示范语法
        self.assertIn(_FLOW_SNIPPET, system_prompt)

        # 5. 规范加粗与引语习惯
        self.assertIn("**加粗**", system_prompt)
        self.assertIn("`>` 引用块", system_prompt)
        self.assertIn("不要用单星号 `*...*` 包裹整句", system_prompt)

    def test_short_transcript_prompt_rules(self):
        captured: list[list[dict[str, str]]] = []

        def fake_chat_stream(messages, **_kwargs):
            captured.append(messages)
            yield "## 一、现状痛点与认知破局\n"
            yield "关键观点如视频 [01:23] 所述。"

        with (
            patch.object(summarizer, "chat_json", return_value=_FAKE_META_PAYLOAD),
            patch.object(summarizer, "chat_stream", side_effect=fake_chat_stream),
            patch.object(summarizer, "chat") as mock_chat,
        ):
            result = summarizer._final_summary(
                "[00:10] 视频开场\n[01:23] 核心方法论阐述",
                "中文（简体）",
                is_notes=False,
            )

        mock_chat.assert_not_called()
        self.assertEqual(len(captured), 1)
        messages = captured[0]
        self.assertEqual(messages[0]["role"], "system")
        self.assertIn("带时间戳逐字转写", messages[1]["content"])
        self._assert_report_system_prompt(messages[0]["content"])
        self.assertIn("关键观点如视频 [01:23] 所述。", result["summary"])

    def test_notes_prompt_rules(self):
        captured: list[list[dict[str, str]]] = []

        def fake_chat_stream(messages, **_kwargs):
            captured.append(messages)
            yield "## 一、一句话核心结论与战略价值\n要点汇总 [03:15]"

        with (
            patch.object(summarizer, "chat_json", return_value=_FAKE_META_PAYLOAD),
            patch.object(summarizer, "chat_stream", side_effect=fake_chat_stream),
            patch.object(summarizer, "chat") as mock_chat,
        ):
            result = summarizer._final_summary(
                "- [01:23] 分块笔记 A\n- [03:15] 分块笔记 B",
                "中文（简体）",
                is_notes=True,
                report_style="executive_brief",
            )

        mock_chat.assert_not_called()
        self.assertEqual(len(captured), 1)
        messages = captured[0]
        self.assertEqual(messages[0]["role"], "system")
        self.assertIn("提炼的要点笔记", messages[1]["content"])
        self._assert_report_system_prompt(messages[0]["content"])
        self.assertEqual(result["report_style"], "executive_brief")

    def test_all_report_styles_enforce_prompt_constraints(self):
        for style_key in summarizer._STYLE_REPORT_SPECS:
            captured: list[list[dict[str, str]]] = []

            def fake_chat_stream(messages, **_kwargs):
                captured.append(messages)
                yield "## 一、结论\n内容"

            with (
                patch.object(summarizer, "chat_json", return_value=_FAKE_META_PAYLOAD),
                patch.object(summarizer, "chat_stream", side_effect=fake_chat_stream),
                patch.object(summarizer, "chat"),
            ):
                summarizer._final_summary(
                    "[00:05] 示例片段",
                    "中文（简体）",
                    is_notes=False,
                    report_style=style_key,
                )

            self.assertEqual(len(captured), 1, msg=f"style={style_key}")
            self._assert_report_system_prompt(captured[0][0]["content"])

    def test_long_video_map_reduce_reuses_final_summary_prompt(self):
        captured_stream: list[list[dict[str, str]]] = []
        segments = [
            {"start": 0.0, "end": 5.0, "text": "第一段较长转写文本内容" * 3},
            {"start": 65.0, "end": 70.0, "text": "第二段较长转写文本内容" * 3},
        ]

        def fake_chat_stream(messages, **_kwargs):
            captured_stream.append(messages)
            yield "## 一、综合分析\n综合结论 [01:05]"

        with (
            patch.object(summarizer, "MAX_CHARS_SINGLE", 10),
            patch.object(summarizer, "CHUNK_CHARS", 20),
            patch.object(summarizer, "ensure_not_cancelled"),
            patch.object(summarizer, "chat", return_value="- [00:00] 分段笔记") as mock_map_chat,
            patch.object(summarizer, "chat_json", return_value=_FAKE_META_PAYLOAD),
            patch.object(summarizer, "chat_stream", side_effect=fake_chat_stream),
        ):
            result = summarizer.summarize_from_segments(
                segments,
                source="asr",
                work_id="test_prompt_map_reduce",
                target_lang="zh",
            )

        self.assertGreaterEqual(mock_map_chat.call_count, 2)
        self.assertEqual(len(captured_stream), 1)
        self._assert_report_system_prompt(captured_stream[0][0]["content"])
        self.assertIn("提炼的要点笔记", captured_stream[0][1]["content"])
        self.assertIn("[01:05]", result["summary"])


if __name__ == "__main__":
    unittest.main()
