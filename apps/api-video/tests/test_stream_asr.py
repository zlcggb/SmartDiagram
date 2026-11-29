"""单路满速渐进切片流式 ASR、抖音择小流与鉴权缓存测试。"""
from __future__ import annotations

import os
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

API_VIDEO_DIR = Path(__file__).resolve().parents[1]
if str(API_VIDEO_DIR) not in sys.path:
    sys.path.insert(0, str(API_VIDEO_DIR))

import auth_service
import cloud_asr
import session_auth
import transcript
from summary_tasks import (
    SummaryCancelledError,
    create_summary_task,
    request_summary_cancel,
)


class StreamAsrPipelineTests(unittest.TestCase):
    def test_progressive_stream_plan_short_long_and_tail_merge(self):
        # 短视频（<= 20 + 8 秒）：单段直出
        with patch.object(cloud_asr, "_chunk_seconds", return_value=75):
            self.assertEqual(
                cloud_asr._build_progressive_stream_plan(25.0, first_sec=20.0, chunk_sec=45.0),
                [(0, 0.0, 25.0)],
            )
            # 160s -> 0..20, 20..65, 65..110, 110..160（剩余 5s < 8s 自动并入最后一段）
            self.assertEqual(
                cloud_asr._build_progressive_stream_plan(160.0, first_sec=20.0, chunk_sec=45.0),
                [
                    (0, 0.0, 20.0),
                    (1, 20.0, 65.0),
                    (2, 65.0, 110.0),
                    (3, 110.0, 160.0),
                ],
            )
            # 120s -> 0..20, 20..65, 65..110, 110..120（剩 10s >= 8s 独立成段）
            self.assertEqual(
                cloud_asr._build_progressive_stream_plan(120.0, first_sec=20.0, chunk_sec=45.0),
                [
                    (0, 0.0, 20.0),
                    (1, 20.0, 65.0),
                    (2, 65.0, 110.0),
                    (3, 110.0, 120.0),
                ],
            )

    def test_transcribe_stream_url_pipelines_segments_and_cleans_temp_dir(self):
        work_id = "test_stream_ok"
        seg_dir = Path(cloud_asr.DOWNLOAD_DIR) / f"asr_stream_{work_id}"
        created_files: list[str] = []
        partial_updates: list[tuple[int, int, str]] = []
        extract_updates: list[tuple[int, int]] = []
        progress_updates: list[tuple[int, int]] = []

        def fake_iter_segments(final_url, s_dir, plan, *, headers_str, work_id, stop_event, stall_timeout=90.0):
            os.makedirs(s_dir, exist_ok=True)
            for idx, _, _ in plan:
                if stop_event.is_set():
                    return
                p = os.path.join(s_dir, f"seg_{idx:03d}.mp3")
                with open(p, "wb") as f:
                    f.write(b"ID3" + b"\x00" * 512)
                created_files.append(p)
                yield idx, p

        def fake_transcribe_file(path, topic_context=None):
            self.assertTrue(os.path.isfile(path))
            idx = int(Path(path).stem.rsplit("_", 1)[-1])
            # 模拟第 0 片与第 1 片耗时差异
            if idx == 0:
                time.sleep(0.03)
            return f"这是第{idx}段内容。"

        with (
            patch.object(
                cloud_asr,
                "probe_range_stream",
                return_value=("https://cdn.example.com/v.mp4", 10_000_000, True),
            ),
            patch.object(cloud_asr, "_chunk_seconds", return_value=75),
            patch.object(cloud_asr, "_iter_stream_mp3_segments", side_effect=fake_iter_segments),
            patch.object(cloud_asr, "_transcribe_file", side_effect=fake_transcribe_file),
            patch.object(cloud_asr, "ensure_not_cancelled"),
        ):
            segs = cloud_asr.transcribe_stream_url(
                "https://www.douyin.com/play/123",
                work_id,
                duration=160.0,
                headers={"Referer": "https://www.douyin.com/"},
                progress=lambda d, t: progress_updates.append((d, t)),
                on_chunk_done=lambda idx, _s, all_s: partial_updates.append(
                    (idx, len(all_s), all_s[0]["text"] if all_s else "")
                ),
                on_extract_progress=lambda d, t: extract_updates.append((d, t)),
            )

        self.assertEqual(len(segs), 4)
        self.assertEqual(
            [s["text"] for s in segs],
            ["这是第0段内容。", "这是第1段内容。", "这是第2段内容。", "这是第3段内容。"],
        )
        self.assertEqual(segs[0]["start"], 0.0)
        self.assertEqual(segs[-1]["end"], 160.0)
        self.assertEqual(len(extract_updates), 4)
        self.assertEqual(len(progress_updates), 4)
        self.assertEqual(progress_updates[-1], (4, 4))
        self.assertEqual(len(partial_updates), 4)
        for p in created_files:
            self.assertFalse(os.path.exists(p), f"临时分片未清理: {p}")
        self.assertFalse(seg_dir.exists(), f"临时目录未清理: {seg_dir}")

    def test_transcribe_stream_url_allows_non_range_but_fails_on_probe_http_error(self):
        work_id = "test_no_range_still_streams"

        def fake_iter_segments(final_url, s_dir, plan, **kwargs):
            os.makedirs(s_dir, exist_ok=True)
            p = os.path.join(s_dir, "seg_000.mp3")
            with open(p, "wb") as f:
                f.write(b"ID3" + b"\x00" * 512)
            yield 0, p

        # supports_range=False 时单路顺序流式依然可用
        with (
            patch.object(
                cloud_asr,
                "probe_range_stream",
                return_value=("https://cdn.example.com/v.mp4", 1_000_000, False),
            ),
            patch.object(cloud_asr, "_iter_stream_mp3_segments", side_effect=fake_iter_segments),
            patch.object(cloud_asr, "_transcribe_file", return_value="顺序流式成功。"),
            patch.object(cloud_asr, "ensure_not_cancelled"),
        ):
            segs = cloud_asr.transcribe_stream_url(
                "https://cdn.example.com/v.mp4",
                work_id,
                duration=20.0,
            )
        self.assertEqual([s["text"] for s in segs], ["顺序流式成功。"])

        # 探活报 HTTP 403/异常时才抛 StreamRangeUnsupported
        with patch.object(
            cloud_asr,
            "probe_range_stream",
            side_effect=cloud_asr.StreamRangeUnsupported("流探活 HTTP 403"),
        ):
            with self.assertRaises(cloud_asr.StreamRangeUnsupported):
                cloud_asr.transcribe_stream_url(
                    "https://cdn.example.com/v.mp4",
                    "test_probe_403",
                    duration=120.0,
                )

    def test_transcribe_stream_url_cancel_raises_and_cleans_up(self):
        work_id = "test_stream_cancel"
        create_summary_task(work_id)
        request_summary_cancel(work_id)
        seg_dir = Path(cloud_asr.DOWNLOAD_DIR) / f"asr_stream_{work_id}"

        def fake_iter_cancelled(final_url, s_dir, plan, *, work_id, **kwargs):
            os.makedirs(s_dir, exist_ok=True)
            p = os.path.join(s_dir, "seg_000.mp3")
            with open(p, "wb") as f:
                f.write(b"ID3" + b"\x00" * 512)
            cloud_asr.ensure_not_cancelled(work_id)
            yield 0, p

        with (
            patch.object(
                cloud_asr,
                "probe_range_stream",
                return_value=("https://cdn.example.com/v.mp4", 10_000_000, True),
            ),
            patch.object(cloud_asr, "_iter_stream_mp3_segments", side_effect=fake_iter_cancelled),
        ):
            with self.assertRaises(SummaryCancelledError):
                cloud_asr.transcribe_stream_url(
                    "https://cdn.example.com/v.mp4",
                    work_id,
                    duration=150.0,
                )

        self.assertFalse(seg_dir.exists(), f"取消后临时目录未清理: {seg_dir}")

    def test_resolve_douyin_asr_stream_url_picks_smaller_only(self):
        base = "https://aweme.snssdk.com/aweme/v1/play/?video_id=abc&ratio=720p&line=0"

        def fake_probe_540_smaller(url, headers=None, timeout=10):
            if "ratio=540p" in url:
                return ("https://cdn/540.mp4", 80_000_000, True)
            return ("https://cdn/720.mp4", 112_000_000, True)

        with patch.object(cloud_asr, "probe_range_stream", side_effect=fake_probe_540_smaller):
            picked, probed = transcript._resolve_douyin_asr_stream_url(base)
        self.assertEqual(picked, "https://cdn/540.mp4")
        self.assertTrue(probed)

        # 若 540p 体积反而更大（如某些抖音视频 fallback 原画），必须坚持原链
        def fake_probe_540_larger(url, headers=None, timeout=10):
            if "ratio=540p" in url:
                return ("https://cdn/540_big.mp4", 150_000_000, True)
            return ("https://cdn/720.mp4", 112_000_000, True)

        with patch.object(cloud_asr, "probe_range_stream", side_effect=fake_probe_540_larger):
            picked, probed = transcript._resolve_douyin_asr_stream_url(base)
        self.assertEqual(picked, "https://cdn/720.mp4")
        self.assertTrue(probed)

        # 无高码率 ratio 参数时不做多余并发探活
        plain = "https://cdn.example.com/video.mp4"
        picked, probed = transcript._resolve_douyin_asr_stream_url(plain)
        self.assertEqual(picked, plain)
        self.assertFalse(probed)

    def test_get_transcript_falls_back_to_chunked_download_with_progress(self):
        douyin_payload = {
            "aweme_id": "123456",
            "title": "测试抖音视频",
            "duration": 180.0,
            "play_url": "https://cdn.example.com/video.mp4",
        }
        progress_events: list[tuple] = []

        def fake_progress(stage, pct=None, msg=None, **extra):
            progress_events.append((stage, pct, msg))

        def fake_chunked(url, out_path, *, headers=None, concurrency=4, on_progress=None, **_kw):
            self.assertEqual(concurrency, 6)
            if on_progress:
                on_progress(50.0, 2 * 1024 * 1024, 10)
            with open(out_path, "wb") as f:
                f.write(b"FAKE_MP4")
            return True

        with (
            patch.object(transcript, "extract_douyin", return_value=douyin_payload) as mock_extract,
            patch.object(transcript, "_to_wav", return_value="/tmp/fake_test.wav"),
            patch.object(transcript, "_safe_remove"),
            patch("tasks.find_existing_video_file", return_value=None),
            patch("tasks.wait_for_existing_download", return_value=None),
            patch("tasks.register_video_cache"),
            patch("cloud_asr.is_cloud_asr_available", return_value=True),
            patch("cloud_asr.transcribe_stream_url", side_effect=cloud_asr.StreamRangeUnsupported("403")),
            patch("chunked_downloader.download_file_chunked", side_effect=fake_chunked),
            patch.object(
                transcript,
                "_run_asr_on_wav",
                return_value=("cloud_asr", [{"start": 0.0, "end": 5.0, "text": "兜底转写成功"}]),
            ),
            patch.object(
                transcript,
                "_enrich_with_vision",
                side_effect=lambda res, **_kw: res,
            ),
        ):
            out = transcript.get_transcript(
                "https://www.douyin.com/video/123456",
                None,
                "work_fallback_1",
                progress=fake_progress,
            )

        # 前置取过 douyin_data，流式探活和兜底下载都不应再次请求 extract_douyin
        self.assertEqual(mock_extract.call_count, 1)
        self.assertEqual(out["source"], "cloud_asr")
        self.assertTrue(
            any(msg and "50%" in msg and "2.0 MB/s" in msg for _, _, msg in progress_events),
            f"未上报下载进度: {progress_events}",
        )

    def test_iter_stream_mp3_segments_yields_completed_segments_progressively(self):
        with tempfile.TemporaryDirectory() as td:
            plan = [(0, 0.0, 20.0), (1, 20.0, 65.0), (2, 65.0, 90.0)]
            stop_event = threading.Event()
            captured_cmds: list[list[str]] = []

            class FakeProc:
                def __init__(self, cmd):
                    captured_cmds.append(cmd)
                    self._ticks = 0
                    self.returncode = None
                    self.stderr = self

                def poll(self):
                    self._ticks += 1
                    if self._ticks == 1:
                        Path(td, "seg_000.mp3").write_bytes(b"A" * 400)
                        Path(td, "seg_001.mp3").write_bytes(b"B" * 400)
                    elif self._ticks == 2:
                        Path(td, "seg_002.mp3").write_bytes(b"C" * 400)
                    elif self._ticks >= 3:
                        self.returncode = 0
                        return 0
                    return None

                def terminate(self):
                    self.returncode = 0

                def kill(self):
                    self.returncode = 0

                def wait(self, timeout=None):
                    return 0

                def read(self):
                    return b""

                def close(self):
                    pass

            with (
                patch.object(cloud_asr.subprocess, "Popen", side_effect=lambda cmd, **_kw: FakeProc(cmd)),
                patch.object(cloud_asr, "ensure_not_cancelled"),
                patch.object(cloud_asr.time, "sleep"),
            ):
                emitted = list(
                    cloud_asr._iter_stream_mp3_segments(
                        "https://cdn.example.com/v.mp4",
                        td,
                        plan,
                        headers_str="Referer: https://www.douyin.com/\r\n",
                        work_id="test_iter",
                        stop_event=stop_event,
                    )
                )

            self.assertEqual([idx for idx, _ in emitted], [0, 1, 2])
            self.assertIn("-segment_times", captured_cmds[0])
            idx_st = captured_cmds[0].index("-segment_times")
            self.assertEqual(captured_cmds[0][idx_st + 1], "20.000,65.000")

    def test_get_transcript_bilibili_streams_dash_audio(self):
        bili_payload = {
            "bvid": "BV1xx411c7mD",
            "title": "B站音频流测试",
            "duration": 180.0,
            "audio_url": "https://bili.cdn/audio.m4s",
            "audio_urls": ["https://bili.cdn/audio.m4s"],
        }
        with (
            patch.object(transcript, "fetch_bilibili_subtitles", return_value=None),
            patch.object(transcript, "_bili_api_get", return_value={"title": "B站音频流测试"}),
            patch.object(transcript, "extract_bilibili", return_value=bili_payload),
            patch("tasks.find_existing_video_file", return_value=None),
            patch("tasks.wait_for_existing_download", return_value=None),
            patch("cloud_asr.is_cloud_asr_available", return_value=True),
            patch("cloud_asr.transcribe_stream_url", return_value=[{"start": 0.0, "end": 4.0, "text": "B站流式识别成功"}]) as mock_stream,
            patch.object(transcript, "_enrich_with_vision", side_effect=lambda res, **_kw: res),
        ):
            out = transcript.get_transcript(
                "https://www.bilibili.com/video/BV1xx411c7mD",
                None,
                "work_bili_stream",
            )
        self.assertEqual(out["source"], "cloud_asr")
        self.assertEqual(mock_stream.call_args.args[0], "https://bili.cdn/audio.m4s")
        self.assertFalse(mock_stream.call_args.kwargs["skip_probe"])


class AuthSyncCacheAndContextReuseTests(unittest.TestCase):
    def setUp(self):
        auth_service.invalidate_platform_user_cache()

    def tearDown(self):
        auth_service.invalidate_platform_user_cache()

    def test_ensure_platform_user_synced_uses_cache_and_invalidates(self):
        calls = {"count": 0}
        fake_row = {
            "id": "11111111-1111-1111-1111-111111111111",
            "email": "boss@example.com",
            "role": "admin",
            "status": "active",
            "display_name": "Boss",
            "avatar_url": None,
            "created_at": "2026-11-29T00:00:00",
            "last_login_at": "2026-11-29T00:00:00",
        }

        class FakeCursor:
            def execute(self, sql, params=None):
                pass

            def fetchone(self):
                return dict(fake_row)

            def __enter__(self):
                calls["count"] += 1
                return self

            def __exit__(self, *args):
                return False

        p_user = {
            "id": "11111111-1111-1111-1111-111111111111",
            "email": "boss@example.com",
            "role": "admin",
            "display_name": "Boss",
        }
        with patch.object(auth_service, "db_cursor", return_value=FakeCursor()):
            u1 = auth_service.ensure_platform_user_synced(p_user)
            u2 = auth_service.ensure_platform_user_synced(p_user)
            self.assertEqual(calls["count"], 1)
            self.assertEqual(u1["id"], u2["id"])

            # 验证返回拷贝不会污染缓存
            u1["display_name"] = "mutated"
            u3 = auth_service.ensure_platform_user_synced(p_user)
            self.assertEqual(u3["display_name"], "Boss")
            self.assertEqual(calls["count"], 1)

            # 失效缓存后应重新查库
            auth_service.invalidate_platform_user_cache(p_user["id"])
            auth_service.ensure_platform_user_synced(p_user)
            self.assertEqual(calls["count"], 2)

    def test_optional_user_reuses_middleware_context(self):
        cached = {"id": "u-ctx", "role": "user"}
        tok = session_auth.set_request_resolved_user(cached)
        try:
            with patch.object(session_auth, "resolve_user_from_bearer") as mock_resolve:
                res = session_auth.optional_user("Bearer anything")
                self.assertEqual(res, cached)
                mock_resolve.assert_not_called()
        finally:
            session_auth.reset_request_resolved_user(tok)

        # 退出上下文后应恢复直接解析行为
        with patch.object(session_auth, "resolve_user_from_bearer", return_value=None) as mock_resolve:
            self.assertIsNone(session_auth.optional_user("Bearer guest"))
            mock_resolve.assert_called_once_with("Bearer guest")


if __name__ == "__main__":
    unittest.main()
