"""方案 A 流式 HTTP Range 并发抽音、边切边识别与鉴权缓存测试。"""
from __future__ import annotations

import os
import sys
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
    def test_transcribe_stream_url_pipelines_chunks_and_cleans_temp_files(self):
        work_id = "test_stream_ok"
        created_files: list[str] = []
        partial_updates: list[tuple[int, int]] = []
        extract_updates: list[tuple[int, int]] = []
        progress_updates: list[tuple[int, int]] = []

        def fake_extract(final_url, out, *, start, duration, headers_str, timeout=60):
            # 故意让后面的分片稍早或并发完成，验证按时间序重组和线程安全
            if start == 0:
                time.sleep(0.03)
            with open(out, "wb") as f:
                f.write(b"ID3FAKE_MP3")
            created_files.append(out)

        def fake_transcribe_file(path, topic_context=None):
            self.assertTrue(os.path.isfile(path))
            idx = int(Path(path).stem.rsplit("_", 1)[-1])
            return f"这是第{idx}段内容。"

        with (
            patch.object(
                cloud_asr,
                "probe_range_stream",
                return_value=("https://cdn.example.com/v.mp4", 10_000_000, True),
            ),
            patch.object(cloud_asr, "_chunk_seconds", return_value=75),
            patch.object(cloud_asr, "_extract_stream_mp3_chunk", side_effect=fake_extract),
            patch.object(cloud_asr, "_transcribe_file", side_effect=fake_transcribe_file),
            patch.object(cloud_asr, "ensure_not_cancelled"),
        ):
            segs = cloud_asr.transcribe_stream_url(
                "https://www.douyin.com/play/123",
                work_id,
                duration=160.0,
                headers={"Referer": "https://www.douyin.com/"},
                progress=lambda d, t: progress_updates.append((d, t)),
                on_chunk_done=lambda idx, _s, all_s: partial_updates.append((idx, len(all_s))),
                on_extract_progress=lambda d, t: extract_updates.append((d, t)),
            )

        self.assertEqual(len(segs), 3)
        self.assertEqual([s["text"] for s in segs], ["这是第0段内容。", "这是第1段内容。", "这是第2段内容。"])
        self.assertEqual(segs[0]["start"], 0.0)
        self.assertEqual(segs[-1]["end"], 160.0)
        self.assertEqual(len(extract_updates), 3)
        self.assertEqual(len(progress_updates), 3)
        self.assertEqual(progress_updates[-1], (3, 3))
        self.assertEqual(len(partial_updates), 3)
        for p in created_files:
            self.assertFalse(os.path.exists(p), f"临时分片未清理: {p}")

    def test_transcribe_stream_url_rejects_non_range_upstream(self):
        with patch.object(
            cloud_asr,
            "probe_range_stream",
            return_value=("https://cdn.example.com/v.mp4", 10_000_000, False),
        ):
            with self.assertRaises(cloud_asr.StreamRangeUnsupported):
                cloud_asr.transcribe_stream_url(
                    "https://cdn.example.com/v.mp4",
                    "test_no_range",
                    duration=120.0,
                )

    def test_transcribe_stream_url_cancel_raises_and_cleans_up(self):
        work_id = "test_stream_cancel"
        create_summary_task(work_id)
        request_summary_cancel(work_id)

        with patch.object(
            cloud_asr,
            "probe_range_stream",
            return_value=("https://cdn.example.com/v.mp4", 10_000_000, True),
        ):
            with self.assertRaises(SummaryCancelledError):
                cloud_asr.transcribe_stream_url(
                    "https://cdn.example.com/v.mp4",
                    work_id,
                    duration=150.0,
                )

        leftovers = list(Path(cloud_asr.DOWNLOAD_DIR).glob(f"asr_stream_{work_id}_*.mp3"))
        self.assertEqual(leftovers, [])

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
