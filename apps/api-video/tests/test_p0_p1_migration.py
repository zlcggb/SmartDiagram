"""P0/P1 迁移单元与路由契约回归测试（不触库、不发外网请求）。"""
from __future__ import annotations

import json
import os
import socket
import sys
import tempfile
import time
import unittest
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import MagicMock, patch

import requests

API_VIDEO_DIR = Path(__file__).resolve().parent.parent
if str(API_VIDEO_DIR) not in sys.path:
    sys.path.insert(0, str(API_VIDEO_DIR))


def _netscape_content(*lines: str) -> bytes:
    header = "# Netscape HTTP Cookie File\n# https://curl.se/docs/http-cookies.html\n\n"
    body = "\n".join(lines) + "\n"
    return (header + body).encode("utf-8")


def _cookie_line(domain: str, name: str, value: str, *, include_sub: str = "TRUE") -> str:
    return f"{domain}\t{include_sub}\t/\tTRUE\t1893456000\t{name}\t{value}"


class TestCookieStore(unittest.TestCase):
    def test_validate_netscape_cookie_file(self):
        import cookie_store

        with self.assertRaises(ValueError):
            cookie_store.validate_netscape_cookie_file(b"   \n  ")

        with self.assertRaises(ValueError):
            cookie_store.validate_netscape_cookie_file(b"x" * (cookie_store.MAX_COOKIE_BYTES + 1))

        # 无 Netscape 头且不含支持平台域名
        with self.assertRaises(ValueError):
            cookie_store.validate_netscape_cookie_file(b"invalid plain text")

        # 有 Netscape 头但只有不相关域名
        only_other = _netscape_content(_cookie_line(".example.com", "sid", "123"))
        with self.assertRaises(ValueError):
            cookie_store.validate_netscape_cookie_file(only_other)

        # 合法 B 站 / 小红书 cookies
        valid_bili = _netscape_content(_cookie_line(".bilibili.com", "SESSDATA", "abc123"))
        cookie_store.validate_netscape_cookie_file(valid_bili)

        valid_xhs = _netscape_content(_cookie_line(".xiaohongshu.com", "web_session", "xhs_tok"))
        cookie_store.validate_netscape_cookie_file(valid_xhs)

    def test_platform_flags_detection(self):
        import cookie_store

        with tempfile.TemporaryDirectory() as tmpdir:
            p = Path(tmpdir) / "multi.cookies.txt"
            p.write_bytes(
                _netscape_content(
                    _cookie_line(".bilibili.com", "buvid3", "B1"),
                    _cookie_line(".xiaohongshu.com", "a1", "A1"),
                    _cookie_line(".xiaohongshu.com", "web_session", "WS1"),
                )
            )
            flags = cookie_store.platform_flags_from_path(p)
            self.assertEqual(
                flags,
                {
                    "has_bilibili": True,
                    "has_xiaohongshu": True,
                    "has_xhs_web_session": True,
                },
            )

            # web_session 为空时不应视为有效登录态
            p_empty_ws = Path(tmpdir) / "xhs_empty.cookies.txt"
            p_empty_ws.write_bytes(
                _netscape_content(
                    _cookie_line(".xiaohongshu.com", "a1", "A1"),
                    _cookie_line(".xiaohongshu.com", "web_session", ""),
                )
            )
            flags_empty = cookie_store.platform_flags_from_path(p_empty_ws)
            self.assertTrue(flags_empty["has_xiaohongshu"])
            self.assertFalse(flags_empty["has_xhs_web_session"])

    def test_safe_user_id_path_safety(self):
        import uuid
        import cookie_store

        uid = "11111111-2222-3333-4444-555555555555"
        self.assertEqual(cookie_store._safe_user_id(uid), uid)

        for empty in ("", "   "):
            with self.assertRaises(ValueError):
                cookie_store._safe_user_id(empty)

        # 非 UUID 或路径穿越输入必须被清洗为安全 UUID，绝不可逃逸 USER_COOKIES_DIR
        for bad in ("../etc/passwd", "not-a-uuid", "11111111/../../evil", "a\\b\\c"):
            safe = cookie_store._safe_user_id(bad)
            self.assertNotIn("/", safe)
            self.assertNotIn("\\", safe)
            self.assertNotIn("..", safe)
            self.assertEqual(str(uuid.UUID(safe)), safe)
            resolved_path = cookie_store.user_cookies_path(bad).resolve()
            self.assertEqual(resolved_path.parent, cookie_store.USER_COOKIES_DIR.resolve())

    def test_cookie_priority_order(self):
        import cookie_store

        uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
        with tempfile.TemporaryDirectory() as tmpdir:
            root = Path(tmpdir)
            admin_file = root / "admin.cookies.txt"
            users_dir = root / "users"
            env_file = root / "env.cookies.txt"
            legacy_file = root / "legacy.cookies.txt"
            users_dir.mkdir(parents=True, exist_ok=True)
            user_file = users_dir / f"{uid}.cookies.txt"

            with (
                patch.object(cookie_store, "COOKIES_ROOT", root),
                patch.object(cookie_store, "ADMIN_COOKIE_FILE", admin_file),
                patch.object(cookie_store, "USER_COOKIES_DIR", users_dir),
                patch.object(cookie_store, "_COOKIES_FILE_ENV", str(env_file)),
                patch.object(cookie_store, "_DEFAULT_COOKIES_FILE", legacy_file),
            ):
                cookie_store.set_request_user_id(uid)
                try:
                    # 1. 无任何文件 -> anonymous
                    self.assertEqual(cookie_store.effective_cookie_source(), "anonymous")
                    self.assertIsNone(cookie_store.resolve_effective_cookies_path())

                    # 2. legacy 存在 -> legacy_file
                    legacy_file.write_text("legacy", encoding="utf-8")
                    self.assertEqual(cookie_store.effective_cookie_source(), "legacy_file")
                    self.assertEqual(cookie_store.resolve_effective_cookies_path(), str(legacy_file))

                    # 3. env 覆盖 legacy
                    env_file.write_text("env", encoding="utf-8")
                    self.assertEqual(cookie_store.effective_cookie_source(), "env_file")
                    self.assertEqual(cookie_store.resolve_effective_cookies_path(), str(env_file))

                    # 4. admin 覆盖 env
                    admin_file.write_text("admin", encoding="utf-8")
                    self.assertEqual(cookie_store.effective_cookie_source(), "admin")
                    self.assertEqual(cookie_store.resolve_effective_cookies_path(), str(admin_file))

                    # 5. user 覆盖 admin
                    user_file.write_text("user", encoding="utf-8")
                    self.assertEqual(cookie_store.effective_cookie_source(), "user")
                    self.assertEqual(cookie_store.resolve_effective_cookies_path(), str(user_file))

                    # 清除请求用户后应回落至 admin
                    cookie_store.set_request_user_id(None)
                    self.assertEqual(cookie_store.effective_cookie_source(), "admin")
                    self.assertEqual(cookie_store.resolve_effective_cookies_path(), str(admin_file))
                finally:
                    cookie_store.set_request_user_id(None)


class TestDnsFallback(unittest.TestCase):
    def test_is_dns_resolution_error(self):
        import dns_fallback

        self.assertTrue(dns_fallback.is_dns_resolution_error(socket.gaierror(-2, "Name or service not known")))

        nested = requests.ConnectionError("connection failed")
        nested.__cause__ = socket.gaierror(8, "nodename nor servname provided")
        self.assertTrue(dns_fallback.is_dns_resolution_error(nested))

        self.assertTrue(
            dns_fallback.is_dns_resolution_error(
                requests.ConnectionError("Failed to resolve 'api.bilibili.com': [Errno 11001] getaddrinfo failed")
            )
        )
        self.assertTrue(
            dns_fallback.is_dns_resolution_error(RuntimeError("NameResolutionError: temporary failure"))
        )
        self.assertFalse(dns_fallback.is_dns_resolution_error(requests.Timeout("read timed out")))

    def test_doh_json_parsing_and_cache(self):
        import dns_fallback

        resp_fail = MagicMock()
        resp_fail.raise_for_status.return_value = None
        resp_fail.json.return_value = {"Status": 2, "Answer": []}

        resp_ok = MagicMock()
        resp_ok.raise_for_status.return_value = None
        resp_ok.json.return_value = {
            "Status": 0,
            "Answer": [
                {"type": 5, "data": "alias.bilivideo.com."},
                {"type": 1, "data": "114.114.114.114"},
                {"type": 1, "data": "223.5.5.5"},
            ],
        }

        with (
            patch.dict(dns_fallback._RESOLVE_CACHE, {}, clear=True),
            patch.object(dns_fallback.requests, "get", side_effect=[resp_fail, resp_ok]) as mock_get,
        ):
            ips_1 = dns_fallback.resolve_ipv4_via_doh("api.bilibili.com")
            self.assertEqual(ips_1, ["114.114.114.114", "223.5.5.5"])
            self.assertEqual(mock_get.call_count, 2)

            # 第二次应在 TTL 内直接命中缓存，不再请求 DoH
            ips_2 = dns_fallback.resolve_ipv4_via_doh("api.bilibili.com")
            self.assertEqual(ips_2, ["114.114.114.114", "223.5.5.5"])
            self.assertEqual(mock_get.call_count, 2)

    def test_resilient_session_get_fallback_and_passthrough(self):
        import dns_fallback

        ok_resp = MagicMock(status_code=200)
        sess = MagicMock(spec=requests.Session)
        sess.get.side_effect = [
            requests.ConnectionError("NameResolutionError: getaddrinfo failed"),
            ok_resp,
        ]

        real_getaddrinfo = socket.getaddrinfo
        with (
            patch.object(dns_fallback, "_doh_enabled", return_value=True),
            patch.object(dns_fallback, "_platform_doh_only", return_value=False),
            patch.object(dns_fallback, "_system_dns_works", return_value=True),
        ):
            res = dns_fallback.resilient_session_get(sess, "https://api.bilibili.com/x/web-interface/nav")
            self.assertIs(res, ok_resp)
            self.assertEqual(sess.get.call_count, 2)
            # 退出 contextmanager 后 socket.getaddrinfo 必须恢复原引用
            self.assertIs(socket.getaddrinfo, real_getaddrinfo)

        # 非 DNS 异常不应走 DoH 重试
        sess_timeout = MagicMock(spec=requests.Session)
        sess_timeout.get.side_effect = requests.Timeout("connect timed out")
        with (
            patch.object(dns_fallback, "_doh_enabled", return_value=True),
            patch.object(dns_fallback, "_platform_doh_only", return_value=False),
            patch.object(dns_fallback, "_system_dns_works", return_value=True),
        ):
            with self.assertRaises(requests.Timeout):
                dns_fallback.resilient_session_get(sess_timeout, "https://example.com/")
            self.assertEqual(sess_timeout.get.call_count, 1)


class TestUrlNormalize(unittest.TestCase):
    def test_reject_incomplete_xhs_fragment(self):
        import url_normalize

        for fragment in (
            "xsec_token=AB123456&xsec_source=pc_feed",
            "https://www.xiaohongshu.com/explore?xsec_token=AB123456",
            "xsec_source=pc_share 一些无主链接文本",
        ):
            with self.assertRaises(ValueError):
                url_normalize.normalize_url(fragment)

        valid = "https://www.xiaohongshu.com/explore/66abcdef12345678?xsec_token=tok123&xsec_source=pc_feed"
        with patch("xiaohongshu.is_xhs_short_link", return_value=False):
            out = url_normalize.normalize_url(valid)
            self.assertIn("66abcdef12345678", out)
            self.assertIn("xsec_token=tok123", out)

    def test_xhslink_cn_detection_and_resolution(self):
        import url_normalize

        short = "http://xhslink.cn/o/5abcDEF123"
        self.assertTrue(url_normalize.is_xhs_url(short))
        self.assertEqual(url_normalize.detect_platform(short), "xhs")
        self.assertFalse(url_normalize.needs_overseas_proxy(short))

        resolved = "https://www.xiaohongshu.com/explore/66abcdef12345678?xsec_token=tok"
        with (
            patch("xiaohongshu.is_xhs_short_link", return_value=True) as mock_is_short,
            patch("xiaohongshu.resolve_xhs_share_url", return_value=resolved) as mock_resolve,
        ):
            out = url_normalize.normalize_url(f"小红书分享口令 {short} 复制打开")
            self.assertEqual(out, resolved)
            mock_is_short.assert_called_once()
            mock_resolve.assert_called_once()


class TestXhsSession(unittest.TestCase):
    def test_media_v2_parsing(self):
        import xhs_session

        note_str = {
            "video": {
                "media_v2": json.dumps(
                    {
                        "stream": {
                            "h264": [
                                {"master_url": "//sns-video-bd.xhscdn.com/stream/demo_h264.mp4"},
                            ]
                        }
                    }
                )
            }
        }
        self.assertEqual(
            xhs_session.video_url_from_note(note_str),
            "https://sns-video-bd.xhscdn.com/stream/demo_h264.mp4",
        )

        note_dict = {
            "video": {
                "media_v2": {
                    "stream": {
                        "h265": [
                            {"masterUrl": "https://sns-video-qc.xhscdn.com/stream/demo_h265.mp4"},
                        ]
                    }
                }
            }
        }
        self.assertEqual(
            xhs_session.video_url_from_note(note_dict),
            "https://sns-video-qc.xhscdn.com/stream/demo_h265.mp4",
        )

    def test_skip_xhs_activate_protects_existing_web_session(self):
        import cookie_store
        import xhs_session

        self.assertTrue(xhs_session._skip_xhs_activate("firefox", None))
        self.assertTrue(xhs_session._skip_xhs_activate(None, "a1=abc; web_session=real_sess"))

        with tempfile.TemporaryDirectory() as tmpdir:
            cookie_file = Path(tmpdir) / "xhs.cookies.txt"
            cookie_file.write_bytes(
                _netscape_content(_cookie_line(".xiaohongshu.com", "web_session", "real_ws"))
            )
            with patch.object(cookie_store, "resolve_effective_cookies_path", return_value=str(cookie_file)):
                self.assertTrue(xhs_session._skip_xhs_activate(None, None))

            empty_file = Path(tmpdir) / "bili_only.cookies.txt"
            empty_file.write_bytes(_netscape_content(_cookie_line(".bilibili.com", "buvid3", "B1")))
            with patch.object(cookie_store, "resolve_effective_cookies_path", return_value=str(empty_file)):
                self.assertFalse(xhs_session._skip_xhs_activate(None, None))

        with patch.object(cookie_store, "resolve_effective_cookies_path", return_value=None):
            self.assertFalse(xhs_session._skip_xhs_activate(None, None))


class TestCommunityAndRepoMigration(unittest.TestCase):
    def test_claim_guest_analysis_for_user(self):
        import repo

        class FakeCursor:
            def __init__(self, row):
                self.row = row
                self.executed = []

            def execute(self, sql, params=()):
                self.executed.append((sql, params))

            def fetchone(self):
                return self.row

        # 1. 游客分析（user_id is None）-> 同时认领 analyses 与 videos
        cur_guest = FakeCursor({"id": "ana_1", "user_id": None, "video_id": "vid_1"})

        @contextmanager
        def fake_ctx_guest():
            yield cur_guest

        with patch.object(repo, "db_cursor", fake_ctx_guest):
            repo.claim_guest_analysis_for_user("ana_1", "u_1")
        self.assertEqual(len(cur_guest.executed), 3)
        self.assertIn("UPDATE analyses SET user_id", cur_guest.executed[1][0])
        self.assertIn("UPDATE videos SET user_id", cur_guest.executed[2][0])

        # 2. 已归属本人 -> 幂等返回，不更新
        cur_same = FakeCursor({"id": "ana_1", "user_id": "u_1", "video_id": "vid_1"})

        @contextmanager
        def fake_ctx_same():
            yield cur_same

        with patch.object(repo, "db_cursor", fake_ctx_same):
            repo.claim_guest_analysis_for_user("ana_1", "u_1")
        self.assertEqual(len(cur_same.executed), 1)

        # 3. 归属他人 -> forbidden
        cur_other = FakeCursor({"id": "ana_1", "user_id": "u_other", "video_id": "vid_1"})

        @contextmanager
        def fake_ctx_other():
            yield cur_other

        with patch.object(repo, "db_cursor", fake_ctx_other):
            with self.assertRaises(ValueError) as ctx:
                repo.claim_guest_analysis_for_user("ana_1", "u_1")
            self.assertEqual(str(ctx.exception), "forbidden")

        # 4. 不存在 -> not_found
        cur_missing = FakeCursor(None)

        @contextmanager
        def fake_ctx_missing():
            yield cur_missing

        with patch.object(repo, "db_cursor", fake_ctx_missing):
            with self.assertRaises(ValueError) as ctx:
                repo.claim_guest_analysis_for_user("ana_missing", "u_1")
            self.assertEqual(str(ctx.exception), "not_found")

    def test_publish_post_claims_guest_analysis(self):
        import community_repo
        import repo

        with patch.object(repo, "claim_guest_analysis_for_user", side_effect=ValueError("forbidden")) as mock_claim:
            with self.assertRaises(ValueError) as ctx:
                community_repo.publish_post(author_id="u_1", analysis_id="ana_other")
            self.assertEqual(str(ctx.exception), "forbidden")
            mock_claim.assert_called_once_with("ana_other", "u_1")

    def test_delete_comment_by_user_permissions(self):
        import community_repo

        def _make_ctx(row, count_val=2):
            class FakeCursor:
                def __init__(self):
                    self.last_sql = ""

                def execute(self, sql, params=()):
                    self.last_sql = sql

                def fetchone(self):
                    if "SELECT comment_count" in self.last_sql:
                        return {"comment_count": count_val}
                    return row

            @contextmanager
            def _ctx():
                yield FakeCursor()

            return _ctx

        # 1. 评论作者本人删除 -> 允许
        row_commenter = {
            "user_id": "u_commenter",
            "post_id": "p_1",
            "status": "visible",
            "author_id": "u_post_author",
        }
        with (
            patch.object(community_repo, "db_cursor", _make_ctx(row_commenter, count_val=1)),
            patch.object(community_repo, "hide_comment", return_value=True) as mock_hide,
        ):
            res = community_repo.delete_comment_by_user("c_1", "u_commenter")
            self.assertEqual(res, {"ok": True, "post_id": "p_1", "comment_count": 1})
            mock_hide.assert_called_once_with("c_1")

        # 2. 帖子作者删除他人评论 -> 允许
        with (
            patch.object(community_repo, "db_cursor", _make_ctx(row_commenter, count_val=0)),
            patch.object(community_repo, "hide_comment", return_value=True) as mock_hide,
        ):
            res = community_repo.delete_comment_by_user("c_1", "u_post_author")
            self.assertEqual(res, {"ok": True, "post_id": "p_1", "comment_count": 0})
            mock_hide.assert_called_once_with("c_1")

        # 3. 无关第三人 -> 返回 None，不触发 hide_comment
        with (
            patch.object(community_repo, "db_cursor", _make_ctx(row_commenter)),
            patch.object(community_repo, "hide_comment") as mock_hide,
        ):
            self.assertIsNone(community_repo.delete_comment_by_user("c_1", "u_stranger"))
            mock_hide.assert_not_called()

        # 4. 已隐藏评论 -> 返回 None
        row_hidden = {**row_commenter, "status": "hidden"}
        with (
            patch.object(community_repo, "db_cursor", _make_ctx(row_hidden)),
            patch.object(community_repo, "hide_comment") as mock_hide,
        ):
            self.assertIsNone(community_repo.delete_comment_by_user("c_1", "u_commenter"))
            mock_hide.assert_not_called()


class TestSessionAuthAndRoutes(unittest.TestCase):
    def _sign_platform_token(self, payload: dict, secret: str) -> str:
        import auth_service

        payload_text = auth_service._b64_encode(json.dumps(payload).encode("utf-8"))
        sig = auth_service._platform_sign(payload_text, secret)
        return f"{payload_text}.{sig}"

    def test_resolve_user_from_bearer_guest_and_user_tokens(self):
        import auth_service
        import session_auth
        from fastapi import HTTPException

        secret = "unit-test-secret-key"
        with patch.dict(os.environ, {"AUTH_SESSION_SECRET": secret}):
            guest_token = self._sign_platform_token(
                {
                    "kind": "guest",
                    "iss": "smartdiagram-guest-auth",
                    "guest_id": "guest-123",
                    "exp": int(time.time()) + 3600,
                },
                secret,
            )
            # 访客 token 返回 None
            self.assertIsNone(session_auth.resolve_user_from_bearer(f"Bearer {guest_token}"))
            self.assertIsNone(session_auth.optional_user(f"Bearer {guest_token}"))
            self.assertIsNone(session_auth.resolve_user_from_bearer(None))
            self.assertIsNone(session_auth.resolve_user_from_bearer("Bearer bad.token"))

            # require_user 对访客 token 仍抛 401
            with self.assertRaises(HTTPException) as ctx:
                session_auth.require_user(f"Bearer {guest_token}")
            self.assertEqual(ctx.exception.status_code, 401)

            # 正常平台用户 token 走同步逻辑
            user_token = self._sign_platform_token(
                {
                    "kind": "user",
                    "user": {"id": "u-100", "email": "alice@corp.com", "role": "user"},
                    "exp": int(time.time()) + 3600,
                },
                secret,
            )
            fake_user = {"id": auth_service._to_valid_uuid("u-100"), "email": "alice@corp.com", "role": "user"}
            with patch.object(session_auth, "ensure_platform_user_synced", return_value=fake_user) as mock_sync:
                resolved = session_auth.resolve_user_from_bearer(f"Bearer {user_token}")
                self.assertEqual(resolved, fake_user)
                mock_sync.assert_called_once()

    def test_routes_and_health_and_cookie_middleware_contract(self):
        from fastapi.testclient import TestClient
        import cookie_store
        import main
        import session_auth

        paths = main.app.openapi().get("paths", {})
        self.assertIn("/api/admin/platform-cookies", paths)
        self.assertEqual(
            {"get", "post", "delete"}.issubset(set(paths["/api/admin/platform-cookies"].keys())),
            True,
        )
        self.assertIn("/api/auth/me/platform-cookies", paths)
        self.assertEqual(
            {"get", "post", "delete"}.issubset(set(paths["/api/auth/me/platform-cookies"].keys())),
            True,
        )
        self.assertIn("/api/community/comments/{comment_id}", paths)
        self.assertIn("delete", paths["/api/community/comments/{comment_id}"])

        seen_uids: list[str | None] = []
        orig_set = cookie_store.set_request_user_id

        def spy_set(uid):
            seen_uids.append(uid)
            orig_set(uid)

        with (
            patch.object(cookie_store, "set_request_user_id", side_effect=spy_set),
            patch.object(
                session_auth,
                "resolve_user_from_bearer",
                return_value={"id": "11111111-1111-1111-1111-111111111111", "role": "user"},
            ),
            patch.object(main, "_bilibili_cookie_status", return_value={"user_cookies_configured": False}),
            patch.object(main, "_xiaohongshu_cookie_status", return_value={"user_cookies_configured": False}),
            patch("db.is_app_db_configured", return_value=False),
            patch("db.is_db_ready", return_value=False),
        ):
            client = TestClient(main.app)
            resp = client.get("/api/health", headers={"Authorization": "Bearer dummy"})
            self.assertEqual(resp.status_code, 200)
            data = resp.json()
            self.assertIn("bilibili", data)
            self.assertIn("xiaohongshu", data)
            self.assertEqual(seen_uids, ["11111111-1111-1111-1111-111111111111", None])

    def test_platform_cookie_admin_and_user_routes_and_delete_comment_route(self):
        from fastapi.testclient import TestClient
        import admin_routes
        import auth_routes
        import community_repo
        import cookie_store
        import main
        import session_auth

        client = TestClient(main.app)
        admin_user = {"id": "11111111-1111-1111-1111-111111111111", "role": "admin", "status": "active"}
        normal_user = {"id": "22222222-2222-2222-2222-222222222222", "role": "user", "status": "active"}
        valid_cookies = _netscape_content(_cookie_line(".bilibili.com", "SESSDATA", "s1"))

        with patch.object(session_auth, "is_auth_configured", return_value=True):
            # 1. 普通用户访问 admin 接口 -> 403
            with (
                patch("session_auth.verify_platform_token", return_value=None),
                patch("session_auth.decode_access_token", return_value={"id": normal_user["id"]}),
                patch("session_auth.get_user_by_id", return_value=normal_user),
            ):
                r_forbidden = client.get(
                    "/api/admin/platform-cookies",
                    headers={"Authorization": "Bearer user-tok"},
                )
                self.assertEqual(r_forbidden.status_code, 403)

            # 2. 管理员 GET / POST / DELETE /api/admin/platform-cookies
            with (
                patch("session_auth.verify_platform_token", return_value=None),
                patch("session_auth.decode_access_token", return_value={"id": admin_user["id"]}),
                patch("session_auth.get_user_by_id", return_value=admin_user),
                patch.object(cookie_store, "admin_cookie_management_status", return_value={"admin_configured": True}),
                patch.object(cookie_store, "save_admin_cookies") as mock_save_admin,
                patch.object(cookie_store, "delete_admin_cookies") as mock_del_admin,
            ):
                r_get = client.get("/api/admin/platform-cookies", headers={"Authorization": "Bearer adm"})
                self.assertEqual(r_get.status_code, 200)
                self.assertEqual(r_get.json(), {"admin_configured": True})

                r_post = client.post(
                    "/api/admin/platform-cookies",
                    headers={"Authorization": "Bearer adm"},
                    files={"file": ("cookies.txt", valid_cookies, "text/plain")},
                )
                self.assertEqual(r_post.status_code, 200)
                mock_save_admin.assert_called_once_with(valid_cookies)

                r_del = client.delete("/api/admin/platform-cookies", headers={"Authorization": "Bearer adm"})
                self.assertEqual(r_del.status_code, 200)
                mock_del_admin.assert_called_once()

            # 3. 普通用户 GET / POST / DELETE /api/auth/me/platform-cookies + DELETE comment
            with (
                patch("session_auth.verify_platform_token", return_value=None),
                patch("session_auth.decode_access_token", return_value={"id": normal_user["id"]}),
                patch("session_auth.get_user_by_id", return_value=normal_user),
                patch.object(cookie_store, "user_cookie_status", return_value={"user_configured": False}),
                patch.object(cookie_store, "save_user_cookies", return_value={"user_configured": True}) as mock_save_user,
                patch.object(cookie_store, "delete_user_cookies", return_value={"user_configured": False}) as mock_del_user,
                patch.object(
                    community_repo,
                    "delete_comment_by_user",
                    side_effect=[{"ok": True, "post_id": "p1", "comment_count": 3}, None],
                ),
            ):
                r_me_get = client.get("/api/auth/me/platform-cookies", headers={"Authorization": "Bearer usr"})
                self.assertEqual(r_me_get.status_code, 200)

                r_me_post = client.post(
                    "/api/auth/me/platform-cookies",
                    headers={"Authorization": "Bearer usr"},
                    files={"file": ("cookies.txt", valid_cookies, "text/plain")},
                )
                self.assertEqual(r_me_post.status_code, 200)
                mock_save_user.assert_called_once_with(normal_user["id"], valid_cookies)

                r_me_del = client.delete("/api/auth/me/platform-cookies", headers={"Authorization": "Bearer usr"})
                self.assertEqual(r_me_del.status_code, 200)
                mock_del_user.assert_called_once_with(normal_user["id"])

                r_del_c_ok = client.delete("/api/community/comments/c1", headers={"Authorization": "Bearer usr"})
                self.assertEqual(r_del_c_ok.status_code, 200)
                self.assertEqual(r_del_c_ok.json(), {"ok": True, "post_id": "p1", "comment_count": 3})

                r_del_c_404 = client.delete("/api/community/comments/c2", headers={"Authorization": "Bearer usr"})
                self.assertEqual(r_del_c_404.status_code, 404)

    def test_background_cookie_context_wrappers(self):
        import ai_routes
        import cookie_store
        import main

        observed: list[str | None] = []
        orig_set = cookie_store.set_request_user_id

        def track_set(uid):
            observed.append(uid)
            orig_set(uid)

        with patch.object(cookie_store, "set_request_user_id", side_effect=track_set):
            # 1. _download_with_user_cookies
            with patch.object(main, "download_video", side_effect=RuntimeError("boom")):
                with self.assertRaises(RuntimeError):
                    main._download_with_user_cookies("u-dl", "https://example.com", None, "t1", None, None)
            self.assertEqual(observed, ["u-dl", None])

            # 2. _run_summary
            observed.clear()
            with patch.object(ai_routes, "_run_summary_body") as mock_body:
                ai_routes._run_summary("t2", "https://example.com", None, "zh", user_id="u-sum")
                mock_body.assert_called_once()
            self.assertEqual(observed, ["u-sum", None])

            # 3. _run_summary_upload
            observed.clear()
            with patch.object(ai_routes, "_run_summary_upload_body") as mock_up_body:
                ai_routes._run_summary_upload("t3", "f1", "zh", user_id=None)
                mock_up_body.assert_called_once()
            self.assertEqual(observed, [None, None])


if __name__ == "__main__":
    unittest.main()
