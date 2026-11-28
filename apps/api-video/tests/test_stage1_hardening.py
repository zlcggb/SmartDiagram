"""阶段一加固单元测试（纯 mock，不发送外网请求、不依赖第三方 lxml）。"""
from __future__ import annotations

import json
import sys
import threading
import unittest
from contextlib import ExitStack
from pathlib import Path
from unittest.mock import MagicMock, patch

API_VIDEO_DIR = Path(__file__).resolve().parent.parent
if str(API_VIDEO_DIR) not in sys.path:
    sys.path.insert(0, str(API_VIDEO_DIR))


def _make_json_response(payload: dict, status_code: int = 200) -> MagicMock:
    resp = MagicMock()
    resp.status_code = status_code
    resp.raise_for_status.return_value = None
    resp.json.return_value = payload
    return resp


class TestBilibiliHardening(unittest.TestCase):
    def test_no_module_level_global_session(self):
        import bilibili

        self.assertFalse(hasattr(bilibili, "_SESSION"))

    def test_concurrent_extract_bilibili_uses_isolated_session_cookies(self):
        import bilibili

        barrier = threading.Barrier(2, timeout=5.0)
        observed_requests: list[tuple[str, int, dict[str, str]]] = []
        req_lock = threading.Lock()
        results: dict[str, dict] = {}
        errors: list[BaseException] = []

        def fake_prepare_cookies(session, browser=None):
            marker = f"cookie_{browser}"
            session.cookies.set("SESSDATA", marker, domain=".bilibili.com", path="/")
            barrier.wait()
            return "user"

        def fake_resilient_get(session, url, **kwargs):
            params = kwargs.get("params") or {}
            cookies = dict(session.cookies.get_dict())
            with req_lock:
                observed_requests.append((cookies.get("SESSDATA", ""), id(session), cookies))

            if "/x/web-interface/view" in url:
                bvid = params.get("bvid", "BV1xx411c7mD")
                cid = 1001 if bvid.endswith("1") else 2002
                return _make_json_response(
                    {
                        "code": 0,
                        "data": {
                            "bvid": bvid,
                            "cid": cid,
                            "title": f"title-{bvid}",
                            "pic": "https://i0.hdslb.com/cover.jpg",
                            "duration": 60,
                            "owner": {"name": "tester"},
                            "pages": [{"cid": cid, "page": 1}],
                        },
                    }
                )
            if "/x/player/playurl" in url:
                cid = params.get("cid")
                return _make_json_response(
                    {
                        "code": 0,
                        "data": {
                            "accept_quality": [64],
                            "accept_description": ["高清 720P"],
                            "dash": {
                                "video": [
                                    {
                                        "id": 64,
                                        "bandwidth": 1000000,
                                        "height": 720,
                                        "baseUrl": f"https://upos.bilivideo.com/{cid}_v.m4s",
                                    }
                                ],
                                "audio": [
                                    {
                                        "id": 30280,
                                        "bandwidth": 128000,
                                        "baseUrl": f"https://upos.bilivideo.com/{cid}_a.m4s",
                                    }
                                ],
                            },
                        },
                    }
                )
            return _make_json_response({}, status_code=200)

        def worker(key: str, bvid: str, browser: str):
            try:
                results[key] = bilibili.extract_bilibili(
                    f"https://www.bilibili.com/video/{bvid}",
                    browser=browser,
                )
            except BaseException as exc:  # noqa: BLE001
                errors.append(exc)

        with (
            patch.object(bilibili, "get_anonymous_cookie_file", return_value=None),
            patch.object(bilibili, "prepare_session_cookies", side_effect=fake_prepare_cookies),
            patch.object(bilibili, "resilient_session_get", side_effect=fake_resilient_get),
        ):
            t1 = threading.Thread(target=worker, args=("t1", "BV1aa411c7m1", "chrome"))
            t2 = threading.Thread(target=worker, args=("t2", "BV1bb411c7m2", "firefox"))
            t1.start()
            t2.start()
            t1.join(timeout=10.0)
            t2.join(timeout=10.0)

        self.assertEqual(errors, [])
        self.assertEqual(results["t1"]["bvid"], "BV1aa411c7m1")
        self.assertEqual(results["t2"]["bvid"], "BV1bb411c7m2")

        chrome_sids = {sid for marker, sid, _ in observed_requests if marker == "cookie_chrome"}
        firefox_sids = {sid for marker, sid, _ in observed_requests if marker == "cookie_firefox"}
        self.assertEqual(len(chrome_sids), 1)
        self.assertEqual(len(firefox_sids), 1)
        self.assertTrue(chrome_sids.isdisjoint(firefox_sids))
        for marker, _, cookies in observed_requests:
            self.assertIn(marker, {"cookie_chrome", "cookie_firefox"})
            self.assertEqual(cookies.get("SESSDATA"), marker)


class TestBilibiliMuxed(unittest.TestCase):
    def _mock_view_payload(self, bvid: str = "BV1xx411c7mD") -> dict:
        return {
            "code": 0,
            "data": {
                "bvid": bvid,
                "cid": 9988,
                "title": "测试视频",
                "pic": "https://i0.hdslb.com/demo.jpg",
                "duration": 120,
                "owner": {"name": "UP主"},
                "pages": [{"cid": 9988, "page": 1}],
            },
        }

    def test_prefer_muxed_hits_durl_and_omits_audio_url(self):
        import bilibili

        seen_fnvals: list[int] = []

        def fake_get(session, url, **kwargs):
            params = kwargs.get("params") or {}
            if "/x/web-interface/view" in url:
                return _make_json_response(self._mock_view_payload())
            if "/x/player/playurl" in url:
                fnval = int(params.get("fnval") or 0)
                seen_fnvals.append(fnval)
                if fnval < 16:
                    return _make_json_response(
                        {
                            "code": 0,
                            "data": {
                                "quality": 64,
                                "accept_quality": [80, 64, 32],
                                "accept_description": ["高清 1080P", "高清 720P", "清晰 480P"],
                                "durl": [
                                    {
                                        "order": 1,
                                        "url": "https://upos-sz-mirrorcos.bilivideo.com/muxed_720p.mp4",
                                        "size": 5242880,
                                    }
                                ],
                            },
                        }
                    )
                return _make_json_response(
                    {
                        "code": 0,
                        "data": {
                            "accept_quality": [80, 64],
                            "accept_description": ["高清 1080P", "高清 720P"],
                            "dash": {
                                "video": [
                                    {
                                        "id": 80,
                                        "bandwidth": 2000000,
                                        "height": 1080,
                                        "baseUrl": "https://upos.bilivideo.com/dash_1080.m4s",
                                    }
                                ],
                                "audio": [
                                    {
                                        "id": 30280,
                                        "bandwidth": 192000,
                                        "baseUrl": "https://upos.bilivideo.com/dash_audio.m4s",
                                    }
                                ],
                            },
                        },
                    }
                )
            return _make_json_response({}, status_code=200)

        with (
            patch.object(bilibili, "get_anonymous_cookie_file", return_value=None),
            patch.object(bilibili, "prepare_session_cookies", return_value="anonymous"),
            patch.object(bilibili, "resilient_session_get", side_effect=fake_get),
        ):
            info = bilibili.extract_bilibili(
                "https://www.bilibili.com/video/BV1xx411c7mD",
                prefer_muxed=True,
            )

        self.assertEqual(info["video_url"], "https://upos-sz-mirrorcos.bilivideo.com/muxed_720p.mp4")
        self.assertIsNone(info["audio_url"])
        self.assertTrue(any(f < 16 for f in seen_fnvals))

    def test_prefer_muxed_falls_back_to_dash_when_durl_unavailable(self):
        import bilibili

        seen_fnvals: list[int] = []

        def fake_get(session, url, **kwargs):
            params = kwargs.get("params") or {}
            if "/x/web-interface/view" in url:
                return _make_json_response(self._mock_view_payload())
            if "/x/player/playurl" in url:
                fnval = int(params.get("fnval") or 0)
                seen_fnvals.append(fnval)
                if fnval < 16:
                    # 模拟 durl 不可用
                    return _make_json_response(
                        {
                            "code": 0,
                            "data": {
                                "accept_quality": [80, 64],
                                "accept_description": ["高清 1080P", "高清 720P"],
                                "durl": [],
                            },
                        }
                    )
                return _make_json_response(
                    {
                        "code": 0,
                        "data": {
                            "accept_quality": [80, 64],
                            "accept_description": ["高清 1080P", "高清 720P"],
                            "dash": {
                                "video": [
                                    {
                                        "id": 80,
                                        "bandwidth": 2000000,
                                        "height": 1080,
                                        "baseUrl": "https://upos.bilivideo.com/dash_1080.m4s",
                                    },
                                    {
                                        "id": 64,
                                        "bandwidth": 1000000,
                                        "height": 720,
                                        "baseUrl": "https://upos.bilivideo.com/dash_720.m4s",
                                    },
                                ],
                                "audio": [
                                    {
                                        "id": 30280,
                                        "bandwidth": 192000,
                                        "baseUrl": "https://upos.bilivideo.com/dash_audio.m4s",
                                    }
                                ],
                            },
                        },
                    }
                )
            return _make_json_response({}, status_code=200)

        with (
            patch.object(bilibili, "get_anonymous_cookie_file", return_value=None),
            patch.object(bilibili, "prepare_session_cookies", return_value="anonymous"),
            patch.object(bilibili, "resilient_session_get", side_effect=fake_get),
        ):
            info = bilibili.extract_bilibili(
                "https://www.bilibili.com/video/BV1xx411c7mD",
                prefer_muxed=True,
            )

        self.assertEqual(info["video_url"], "https://upos.bilivideo.com/dash_1080.m4s")
        self.assertEqual(info["audio_url"], "https://upos.bilivideo.com/dash_audio.m4s")
        self.assertTrue(any(f < 16 for f in seen_fnvals))
        self.assertTrue(any(f >= 16 for f in seen_fnvals))


class TestMediaPlaybackHardening(unittest.TestCase):
    def test_resolve_bilibili_playback_muxed_and_dash_fallback(self):
        import bilibili
        import media_playback

        page_url = "https://www.bilibili.com/video/BV1xx411c7mD"

        # 1. muxed 命中：不设 dash_separate_audio，且绑定 source_url
        muxed_info = {
            "bvid": "BV1xx411c7mD",
            "cid": 123,
            "video_url": "https://upos.bilivideo.com/muxed.mp4",
            "audio_url": None,
            "webpage_url": page_url,
        }
        with ExitStack() as stack:
            mock_extract = MagicMock(return_value=muxed_info)
            stack.enter_context(patch.object(bilibili, "extract_bilibili", mock_extract))
            if hasattr(media_playback, "extract_bilibili"):
                stack.enter_context(patch.object(media_playback, "extract_bilibili", mock_extract))
            mock_token = stack.enter_context(
                patch.object(media_playback, "create_proxy_token", return_value="tok_bili_muxed")
            )

            out_muxed = media_playback._resolve_bilibili_playback(page_url, None)

        self.assertEqual(out_muxed["src"], "/api/media/proxy/tok_bili_muxed")
        self.assertNotIn("dash_separate_audio", out_muxed)
        self.assertTrue(mock_extract.call_args.kwargs.get("prefer_muxed"))
        self.assertEqual(mock_token.call_args.kwargs.get("source_url"), page_url)

        # 2. DASH 降级：设置 dash_separate_audio=True，且同样绑定 source_url
        dash_info = {
            "bvid": "BV1xx411c7mD",
            "cid": 123,
            "video_url": "https://upos.bilivideo.com/dash_v.m4s",
            "audio_url": "https://upos.bilivideo.com/dash_a.m4s",
            "webpage_url": page_url,
        }
        with ExitStack() as stack:
            mock_extract = MagicMock(return_value=dash_info)
            stack.enter_context(patch.object(bilibili, "extract_bilibili", mock_extract))
            if hasattr(media_playback, "extract_bilibili"):
                stack.enter_context(patch.object(media_playback, "extract_bilibili", mock_extract))
            mock_token = stack.enter_context(
                patch.object(media_playback, "create_proxy_token", return_value="tok_bili_dash")
            )

            out_dash = media_playback._resolve_bilibili_playback(page_url, None)

        self.assertEqual(out_dash["src"], "/api/media/proxy/tok_bili_dash")
        self.assertIs(out_dash.get("dash_separate_audio"), True)
        self.assertEqual(mock_token.call_args.kwargs.get("source_url"), page_url)

    def test_resolve_xhs_playback_forwards_browser_and_constructs_proxy_entry(self):
        import media_playback
        import xiaohongshu

        note_url = "https://www.xiaohongshu.com/explore/66abcdef12345678?xsec_token=tok123"
        expected_headers = {
            "User-Agent": "MockUA/1.0",
            "Referer": "https://www.xiaohongshu.com/",
            "Cookie": "a1=abc; web_session=ws_xyz",
        }
        mock_extract = MagicMock(
            return_value={
                "note_id": "66abcdef12345678",
                "video_url": "http://sns-video-bd.xhscdn.com/stream/demo.mp4",
            }
        )
        spy_normalize = MagicMock(wraps=xiaohongshu.normalize_xhs_media_url)
        mock_headers = MagicMock(return_value=expected_headers)

        with ExitStack() as stack:
            stack.enter_context(patch.object(xiaohongshu, "extract_xiaohongshu", mock_extract))
            stack.enter_context(patch.object(xiaohongshu, "normalize_xhs_media_url", spy_normalize))
            stack.enter_context(patch.object(xiaohongshu, "xhs_request_headers", mock_headers))
            for attr, fn in (
                ("extract_xiaohongshu", mock_extract),
                ("normalize_xhs_media_url", spy_normalize),
                ("xhs_request_headers", mock_headers),
            ):
                if hasattr(media_playback, attr):
                    stack.enter_context(patch.object(media_playback, attr, fn))
            mock_token = stack.enter_context(
                patch.object(media_playback, "create_proxy_token", return_value="tok_xhs_1")
            )

            out = media_playback._resolve_xhs_playback(note_url, browser="chrome")

        self.assertEqual(out["src"], "/api/media/proxy/tok_xhs_1")
        self.assertEqual(out["source"], "xhs")
        mock_extract.assert_called_once_with(note_url, browser="chrome")
        spy_normalize.assert_called_once_with("http://sns-video-bd.xhscdn.com/stream/demo.mp4")

        hdr_args, hdr_kwargs = mock_headers.call_args
        passed_browser = hdr_kwargs.get("browser") if "browser" in hdr_kwargs else (hdr_args[0] if hdr_args else None)
        self.assertEqual(passed_browser, "chrome")

        tok_args, tok_kwargs = mock_token.call_args
        self.assertEqual(tok_args[0], "https://sns-video-bd.xhscdn.com/stream/demo.mp4")
        self.assertEqual(tok_args[1], expected_headers)
        self.assertEqual(tok_kwargs.get("source_url"), note_url)


class TestXhsHtmlZeroDepFallback(unittest.TestCase):
    def _sample_initial_state_html(self, *, video_url: str = "http://sns-video-bd.xhscdn.com/stream/demo_v2.mp4") -> str:
        media_v2 = json.dumps(
            {
                "stream": {
                    "h264": [
                        {"master_url": video_url},
                    ]
                }
            }
        )
        # 故意混入空占位 entry、undefined 属性、字符串内部的 ":undefined" 以及末尾分号
        media_v2_json = json.dumps(media_v2)
        return (
            "<!doctype html><html><head></head><body>"
            "<script>"
            "window.__INITIAL_STATE__ = {"
            '"global": {"appSettings": undefined},'
            '"note": {'
            '"noteDetailMap": {'
            '"undefined": {"note": {}},'
            '"66abcdef12345678": {'
            '"note": {'
            '"noteId": "66abcdef12345678",'
            '"type": "video",'
            '"title": "测试标题:undefined,保留字符串",'
            '"extra": undefined,'
            '"tags": [undefined, "vlog"],'
            '"user": {"nickName": "小红书作者"},'
            '"cover": {"urlDefault": "https://sns-img-bd.xhscdn.com/cover.jpg"},'
            f'"video": {{"media_v2": {media_v2_json}, "consumer": undefined}}'
            "}"
            "}"
            "}"
            "}"
            "};"
            "</script></body></html>"
        )

    def test_parse_note_from_initial_state_html_handles_undefined_and_fallbacks(self):
        import xiaohongshu

        html = self._sample_initial_state_html()
        note = xiaohongshu._parse_note_from_initial_state_html(html)
        self.assertIsNotNone(note)
        assert note is not None
        self.assertEqual(note["noteId"], "66abcdef12345678")
        self.assertEqual(note["title"], "测试标题:undefined,保留字符串")
        self.assertIsNone(note["extra"])
        self.assertEqual(note["tags"], [None, "vlog"])

        # 回退 1：state["note"]["note"]
        html_note_fallback = (
            '<script>window.__INITIAL_STATE__={"note":{"note":{"type":"video","title":"直接note","extra":undefined}}}</script>'
        )
        parsed_1 = xiaohongshu._parse_note_from_initial_state_html(html_note_fallback)
        self.assertEqual(parsed_1, {"type": "video", "title": "直接note", "extra": None})

        # 回退 2：顶层 noteData
        html_notedata = (
            '<script>window.__INITIAL_STATE__={"noteData":{"type":"video","title":"顶层noteData"}};</script>'
        )
        parsed_2 = xiaohongshu._parse_note_from_initial_state_html(html_notedata)
        self.assertEqual(parsed_2, {"type": "video", "title": "顶层noteData"})

        # 无效 HTML 返回 None
        self.assertIsNone(xiaohongshu._parse_note_from_initial_state_html("<html><body>no state</body></html>"))
        self.assertIsNone(xiaohongshu._parse_note_from_initial_state_html("<script>window.__INITIAL_STATE__=invalid;</script>"))

    def test_extract_via_note_html_zero_dep_fallback_when_lxml_missing(self):
        import dns_fallback
        import xiaohongshu

        url = "https://www.xiaohongshu.com/explore/66abcdef12345678?xsec_token=tok_abc"
        html = self._sample_initial_state_html(video_url="http://sns-video-bd.xhscdn.com/stream/demo_v2.mp4")

        mock_resp = MagicMock()
        mock_resp.url = url
        mock_resp.text = html
        mock_resp.raise_for_status.return_value = None

        with (
            patch.object(xiaohongshu, "_load_xhs_converter", side_effect=ImportError("No module named 'lxml'")),
            patch.object(xiaohongshu, "create_anonymous_session", return_value=MagicMock()),
            patch.object(dns_fallback, "resilient_session_get", return_value=mock_resp),
        ):
            info = xiaohongshu._extract_via_note_html(url, browser="chrome")

        self.assertEqual(info["note_id"], "66abcdef12345678")
        self.assertEqual(info["title"], "测试标题:undefined,保留字符串")
        self.assertEqual(info["uploader"], "小红书作者")
        self.assertEqual(info["video_url"], "https://sns-video-bd.xhscdn.com/stream/demo_v2.mp4")

    def test_extract_xiaohongshu_enters_html_fallback_on_461_without_lxml(self):
        import dns_fallback
        import xiaohongshu

        url = "https://www.xiaohongshu.com/explore/66abcdef12345678?xsec_token=tok_abc"
        html = self._sample_initial_state_html(video_url="//sns-video-qc.xhscdn.com/stream/protocol_rel.mp4")

        mock_resp = MagicMock()
        mock_resp.url = url
        mock_resp.text = html
        mock_resp.raise_for_status.return_value = None

        with (
            patch.dict(xiaohongshu._XHS_CACHE, {}, clear=True),
            patch.object(xiaohongshu, "_extract_via_api", side_effect=ValueError("小红书 API 返回 461（风控）")),
            patch.object(xiaohongshu, "_load_xhs_converter", side_effect=ModuleNotFoundError("No module named 'lxml'")),
            patch.object(xiaohongshu, "create_anonymous_session", return_value=MagicMock()),
            patch.object(dns_fallback, "resilient_session_get", return_value=mock_resp),
        ):
            info = xiaohongshu.extract_xiaohongshu(url)

        self.assertEqual(info["video_url"], "https://sns-video-qc.xhscdn.com/stream/protocol_rel.mp4")
        self.assertEqual(info["note_id"], "66abcdef12345678")

    def test_extract_via_note_html_raises_captcha_when_both_converter_and_zero_dep_fail(self):
        import dns_fallback
        import xiaohongshu
        import xhs_session

        url = "https://www.xiaohongshu.com/explore/66abcdef12345678?xsec_token=tok_abc"
        mock_resp = MagicMock()
        mock_resp.url = url
        mock_resp.text = "<html><body>滑块验证</body></html>"
        mock_resp.raise_for_status.return_value = None

        with (
            patch.object(xiaohongshu, "_load_xhs_converter", side_effect=ImportError("No module named 'lxml'")),
            patch.object(xiaohongshu, "create_anonymous_session", return_value=MagicMock()),
            patch.object(dns_fallback, "resilient_session_get", return_value=mock_resp),
        ):
            with self.assertRaises(ValueError) as ctx:
                xiaohongshu._extract_via_note_html(url)
        self.assertEqual(str(ctx.exception), xhs_session.xhs_captcha_user_message())


if __name__ == "__main__":
    unittest.main()
