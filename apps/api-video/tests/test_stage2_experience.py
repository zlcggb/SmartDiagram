"""阶段二体验优化后端单元测试（纯 mock 数据库与 HTTP 响应）。"""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from contextlib import contextmanager
from datetime import datetime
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


def _make_response(payload: object = None, *, status_code: int = 200, json_error: bool = False) -> MagicMock:
    resp = MagicMock()
    resp.status_code = status_code
    if json_error:
        resp.json.side_effect = ValueError("invalid json")
    else:
        resp.json.return_value = payload
    return resp


class TestBatchClaimAnalyses(unittest.TestCase):
    def test_claim_guest_analyses_batch_mixed_records(self):
        import repo

        rows_by_id = {
            "ana_guest_1": {"id": "ana_guest_1", "user_id": None, "video_id": "vid_guest_1"},
            "ana_other": {"id": "ana_other", "user_id": "u_other", "video_id": "vid_other"},
            "ana_mine": {"id": "ana_mine", "user_id": "u_current", "video_id": "vid_mine"},
            "ana_guest_2": {"id": "ana_guest_2", "user_id": None, "video_id": "vid_guest_2"},
        }

        class FakeCursor:
            def __init__(self):
                self.executed: list[tuple[str, tuple]] = []
                self._current_row = None

            def execute(self, sql: str, params=()):
                self.executed.append((sql, tuple(params)))
                if "SELECT id, user_id, video_id FROM analyses" in sql:
                    self._current_row = rows_by_id.get(params[0])
                else:
                    self._current_row = None

            def fetchone(self):
                return self._current_row

        cur = FakeCursor()
        ctx_entries = 0

        @contextmanager
        def fake_db_cursor():
            nonlocal ctx_entries
            ctx_entries += 1
            yield cur

        with patch.object(repo, "db_cursor", fake_db_cursor):
            res = repo.claim_guest_analyses_batch(
                [
                    "",
                    "   ",
                    "ana_guest_1",
                    "ana_other",
                    " ana_guest_1 ",
                    "ana_mine",
                    "ana_missing",
                    "ana_guest_2",
                ],
                "u_current",
            )

        self.assertEqual(ctx_entries, 1)
        self.assertEqual(
            res,
            {
                "ok": True,
                "claimed_ids": ["ana_guest_1", "ana_guest_2"],
                "claimed_count": 2,
                "skipped_ids": ["ana_other", "ana_mine", "ana_missing"],
            },
        )

        # 只更新了 2 条未归属记录对应的 analyses 与 videos，绝不触碰他人数据
        update_calls = [(sql, params) for sql, params in cur.executed if sql.strip().startswith("UPDATE")]
        self.assertEqual(len(update_calls), 4)
        self.assertEqual(
            update_calls[0][1],
            ("u_current", "ana_guest_1"),
        )
        self.assertEqual(
            update_calls[1][1],
            ("u_current", "vid_guest_1"),
        )
        self.assertEqual(
            update_calls[2][1],
            ("u_current", "ana_guest_2"),
        )
        self.assertEqual(
            update_calls[3][1],
            ("u_current", "vid_guest_2"),
        )
        for _, params in update_calls:
            self.assertNotIn("ana_other", params)
            self.assertNotIn("vid_other", params)

    def test_claim_guest_analyses_batch_empty_and_cap_50(self):
        import repo

        with patch.object(repo, "db_cursor") as mock_db:
            empty_res = repo.claim_guest_analyses_batch(["", "  "], "u_1")
        self.assertEqual(
            empty_res,
            {"ok": True, "claimed_ids": [], "claimed_count": 0, "skipped_ids": []},
        )
        mock_db.assert_not_called()

        seen_select_ids: list[str] = []

        class FakeCursor:
            def execute(self, sql: str, params=()):
                if "SELECT id, user_id, video_id FROM analyses" in sql:
                    seen_select_ids.append(params[0])

            def fetchone(self):
                return {"id": seen_select_ids[-1], "user_id": None, "video_id": f"v_{seen_select_ids[-1]}"}

        @contextmanager
        def fake_db_cursor():
            yield FakeCursor()

        raw_ids = [f"ana_{i}" for i in range(60)] + ["ana_0", ""]
        with patch.object(repo, "db_cursor", fake_db_cursor):
            res = repo.claim_guest_analyses_batch(raw_ids, "u_1")

        self.assertEqual(len(seen_select_ids), 50)
        self.assertEqual(seen_select_ids, [f"ana_{i}" for i in range(50)])
        self.assertEqual(res["claimed_count"], 50)
        self.assertEqual(res["claimed_ids"], [f"ana_{i}" for i in range(50)])

    def test_library_claim_route_validation_auth_and_dispatch(self):
        from fastapi.testclient import TestClient
        import library_routes
        import main
        import session_auth

        client = TestClient(main.app)
        normal_user = {"id": "22222222-2222-2222-2222-222222222222", "role": "user", "status": "active"}

        with patch.object(session_auth, "is_auth_configured", return_value=True):
            # 未登录访问 -> 401
            r_unauth = client.post("/api/library/claim", json={"analysis_ids": ["ana_1"]})
            self.assertEqual(r_unauth.status_code, 401)

            with (
                patch("session_auth.verify_platform_token", return_value=None),
                patch("session_auth.decode_access_token", return_value={"id": normal_user["id"]}),
                patch("session_auth.get_user_by_id", return_value=normal_user),
            ):
                # 超过 50 条 -> 422
                over_50 = [f"ana_{i}" for i in range(51)]
                r_422 = client.post(
                    "/api/library/claim",
                    headers={"Authorization": "Bearer usr"},
                    json={"analysis_ids": over_50},
                )
                self.assertEqual(r_422.status_code, 422)

                # 正常批量认领 -> 200
                expected = {
                    "ok": True,
                    "claimed_ids": ["ana_1"],
                    "claimed_count": 1,
                    "skipped_ids": ["ana_other"],
                }
                with patch.object(
                    library_routes,
                    "claim_guest_analyses_batch",
                    return_value=expected,
                ) as mock_batch:
                    r_ok = client.post(
                        "/api/library/claim",
                        headers={"Authorization": "Bearer usr"},
                        json={"analysis_ids": ["ana_1", "ana_other"]},
                    )
                self.assertEqual(r_ok.status_code, 200)
                self.assertEqual(r_ok.json(), expected)
                mock_batch.assert_called_once_with(["ana_1", "ana_other"], normal_user["id"])


class TestVerifySitePlatformCookies(unittest.TestCase):
    def test_verify_site_cookies_bili_vip_and_xhs_success_isolated_from_user_override(self):
        import cookie_store
        import dns_fallback
        import platform_cookies

        admin_uid = "11111111-1111-1111-1111-111111111111"
        bili_secret = "SECRET_SITE_BILI_SESSDATA"
        xhs_secret = "SECRET_SITE_XHS_WEBSESSION"
        personal_secret = "SECRET_PERSONAL_OVERRIDE_SHOULD_NOT_LEAK"

        with tempfile.TemporaryDirectory() as tmpdir:
            root = Path(tmpdir)
            admin_file = root / "admin.cookies.txt"
            users_dir = root / "users"
            anon_file = root / ".anonymous_cookies.txt"
            users_dir.mkdir(parents=True, exist_ok=True)
            user_file = users_dir / f"{admin_uid}.cookies.txt"

            admin_file.write_bytes(
                _netscape_content(
                    _cookie_line(".bilibili.com", "SESSDATA", bili_secret),
                    _cookie_line(".bilibili.com", "buvid3", "BUVID_SITE_1"),
                    _cookie_line(".xiaohongshu.com", "web_session", xhs_secret),
                )
            )
            user_file.write_bytes(
                _netscape_content(
                    _cookie_line(".bilibili.com", "SESSDATA", personal_secret),
                )
            )

            seen_calls: list[dict] = []

            def fake_resilient_get(session: requests.Session, url: str, **kwargs):
                seen_calls.append(
                    {
                        "url": url,
                        "session_id": id(session),
                        "trust_env": session.trust_env,
                        "cookies": dict(session.cookies.get_dict()),
                        "headers": dict(kwargs.get("headers") or {}),
                        "proxies": kwargs.get("proxies"),
                        "timeout": kwargs.get("timeout"),
                    }
                )
                if "bilibili.com" in url:
                    return _make_response(
                        {
                            "code": 0,
                            "data": {
                                "isLogin": True,
                                "vipStatus": 1,
                                "uname": "全站大会员",
                            },
                        }
                    )
                if "xiaohongshu.com" in url:
                    return _make_response(
                        {
                            "success": True,
                            "code": 0,
                            "data": {
                                "user_id": "xhs_u_1",
                                "nickname": "全站小红书",
                            },
                        }
                    )
                raise AssertionError(f"unexpected url: {url}")

            with (
                patch.object(cookie_store, "COOKIES_ROOT", root),
                patch.object(cookie_store, "ADMIN_COOKIE_FILE", admin_file),
                patch.object(cookie_store, "USER_COOKIES_DIR", users_dir),
                patch.object(platform_cookies, "_ANON_COOKIE_FILE", anon_file),
                patch.object(dns_fallback, "resilient_session_get", side_effect=fake_resilient_get),
            ):
                cookie_store.set_request_user_id(admin_uid)
                try:
                    result = platform_cookies.verify_site_platform_cookies()
                    # 调用后必须恢复原有的 request_user_id
                    self.assertEqual(cookie_store.get_request_user_id(), admin_uid)
                finally:
                    cookie_store.set_request_user_id(None)

        # 返回结构、ISO 时间戳与双平台成功状态
        datetime.fromisoformat(result["checked_at"])
        self.assertEqual(result["effective_source"], "admin")
        self.assertTrue(result["bilibili"]["ok"])
        self.assertTrue(result["bilibili"]["logged_in"])
        self.assertTrue(result["bilibili"]["is_vip"])
        self.assertEqual(result["bilibili"]["uname"], "全站大会员")
        self.assertTrue(result["xiaohongshu"]["ok"])
        self.assertTrue(result["xiaohongshu"]["logged_in"])

        # 每次探测使用独立局部 Session（trust_env=False），且仅载入全站 Cookie，未受个人覆盖污染
        self.assertEqual(len(seen_calls), 2)
        self.assertNotEqual(seen_calls[0]["session_id"], seen_calls[1]["session_id"])
        for call in seen_calls:
            self.assertFalse(call["trust_env"])
            self.assertEqual(call["proxies"], {"http": None, "https": None})
            self.assertEqual(call["timeout"], 10)
            self.assertNotEqual(call["cookies"].get("SESSDATA"), personal_secret)
            self.assertEqual(call["cookies"].get("SESSDATA"), bili_secret)
            self.assertIn("User-Agent", call["headers"])
            self.assertIn("Referer", call["headers"])

        self.assertEqual(seen_calls[0]["url"], "https://api.bilibili.com/x/web-interface/nav")
        self.assertEqual(seen_calls[1]["url"], "https://edith.xiaohongshu.com/api/sns/web/v2/user/me")
        self.assertEqual(seen_calls[1]["headers"]["Referer"], "https://www.xiaohongshu.com/")
        self.assertEqual(seen_calls[1]["cookies"].get("web_session"), xhs_secret)

        # 返回体绝不泄露任何 Cookie 原文或磁盘绝对路径
        dumped = json.dumps(result, ensure_ascii=False)
        for sensitive in (bili_secret, xhs_secret, personal_secret, str(root), "admin.cookies.txt"):
            self.assertNotIn(sensitive, dumped)

    def test_verify_bilibili_not_logged_in_and_412_and_network_error(self):
        import cookie_store
        import dns_fallback
        import platform_cookies

        with tempfile.TemporaryDirectory() as tmpdir:
            root = Path(tmpdir)
            anon_file = root / ".anonymous_cookies.txt"
            anon_file.write_bytes(_netscape_content(_cookie_line(".bilibili.com", "buvid3", "ANON_BUVID")))

            with (
                patch.object(cookie_store, "COOKIES_ROOT", root),
                patch.object(cookie_store, "ADMIN_COOKIE_FILE", root / "missing_admin.txt"),
                patch.object(cookie_store, "USER_COOKIES_DIR", root / "users"),
                patch.object(cookie_store, "_COOKIES_FILE_ENV", None),
                patch.object(cookie_store, "_DEFAULT_COOKIES_FILE", root / "missing_legacy.txt"),
                patch.object(platform_cookies, "_ANON_COOKIE_FILE", anon_file),
            ):
                # 1. HTTP 200 未登录（-101）
                with patch.object(
                    dns_fallback,
                    "resilient_session_get",
                    return_value=_make_response({"code": -101, "data": {"isLogin": False}}, status_code=200),
                ):
                    res_anon = platform_cookies.verify_site_platform_cookies()
                self.assertEqual(res_anon["effective_source"], "anonymous")
                self.assertFalse(res_anon["bilibili"]["ok"])
                self.assertFalse(res_anon["bilibili"]["logged_in"])
                self.assertIn("匿名指纹", res_anon["bilibili"]["message"])
                self.assertIn("大会员", res_anon["bilibili"]["message"])
                self.assertFalse(res_anon["xiaohongshu"]["ok"])
                self.assertFalse(res_anon["xiaohongshu"]["logged_in"])

                # 2. HTTP 200 code=0 但 isLogin=False
                with patch.object(
                    dns_fallback,
                    "resilient_session_get",
                    return_value=_make_response({"code": 0, "data": {"isLogin": False}}, status_code=200),
                ):
                    res_false = platform_cookies.verify_site_platform_cookies()
                self.assertFalse(res_false["bilibili"]["ok"])
                self.assertFalse(res_false["bilibili"]["logged_in"])

                # 3. HTTP 412 风控
                with patch.object(
                    dns_fallback,
                    "resilient_session_get",
                    return_value=_make_response({}, status_code=412),
                ):
                    res_412 = platform_cookies.verify_site_platform_cookies()
                self.assertFalse(res_412["bilibili"]["ok"])
                self.assertFalse(res_412["bilibili"]["logged_in"])
                self.assertIn("412", res_412["bilibili"]["message"])

                # 4. 网络错误
                with patch.object(
                    dns_fallback,
                    "resilient_session_get",
                    side_effect=requests.ConnectionError("dns failed"),
                ):
                    res_net = platform_cookies.verify_site_platform_cookies()
                self.assertFalse(res_net["bilibili"]["ok"])
                self.assertFalse(res_net["bilibili"]["logged_in"])
                self.assertIn("探活请求失败", res_net["bilibili"]["message"])

    def test_verify_xiaohongshu_missing_web_session_and_failure_states(self):
        import cookie_store
        import dns_fallback
        import platform_cookies

        with tempfile.TemporaryDirectory() as tmpdir:
            root = Path(tmpdir)
            admin_file = root / "admin.cookies.txt"
            anon_file = root / ".anonymous_cookies.txt"

            # 1. 仅含 B 站 Cookie，无小红书 web_session -> 小红书不发送网络请求并直接提示
            admin_file.write_bytes(_netscape_content(_cookie_line(".bilibili.com", "SESSDATA", "b1")))
            called_urls: list[str] = []

            def fake_get_only_bili(session, url, **kwargs):
                called_urls.append(url)
                return _make_response({"code": 0, "data": {"isLogin": True, "vipStatus": 0, "uname": "B友"}})

            with (
                patch.object(cookie_store, "COOKIES_ROOT", root),
                patch.object(cookie_store, "ADMIN_COOKIE_FILE", admin_file),
                patch.object(cookie_store, "USER_COOKIES_DIR", root / "users"),
                patch.object(platform_cookies, "_ANON_COOKIE_FILE", anon_file),
                patch.object(dns_fallback, "resilient_session_get", side_effect=fake_get_only_bili),
            ):
                res_no_ws = platform_cookies.verify_site_platform_cookies()

            self.assertEqual(called_urls, ["https://api.bilibili.com/x/web-interface/nav"])
            self.assertEqual(
                res_no_ws["xiaohongshu"],
                {
                    "ok": False,
                    "logged_in": False,
                    "message": "当前全站 Cookie 未包含小红书 web_session 登录态，遇到 HTTP 461 风控时需上传含 web_session 的 cookies.txt。",
                },
            )

            # 2. 含 web_session，但服务端返回 guest / 过期 / 461
            admin_file.write_bytes(_netscape_content(_cookie_line(".xiaohongshu.com", "web_session", "ws_old")))
            with (
                patch.object(cookie_store, "COOKIES_ROOT", root),
                patch.object(cookie_store, "ADMIN_COOKIE_FILE", admin_file),
                patch.object(cookie_store, "USER_COOKIES_DIR", root / "users"),
                patch.object(platform_cookies, "_ANON_COOKIE_FILE", anon_file),
            ):
                # 2a. guest=True 必须排除
                with patch.object(
                    dns_fallback,
                    "resilient_session_get",
                    return_value=_make_response({"success": True, "code": 0, "data": {"guest": True}}),
                ):
                    res_guest = platform_cookies.verify_site_platform_cookies()
                self.assertFalse(res_guest["xiaohongshu"]["ok"])
                self.assertFalse(res_guest["xiaohongshu"]["logged_in"])

                # 2b. code=-100 / -101 登录态失效
                with patch.object(
                    dns_fallback,
                    "resilient_session_get",
                    return_value=_make_response({"success": False, "code": -100, "data": {}}),
                ):
                    res_expired = platform_cookies.verify_site_platform_cookies()
                self.assertFalse(res_expired["xiaohongshu"]["ok"])
                self.assertFalse(res_expired["xiaohongshu"]["logged_in"])
                self.assertIn("过期", res_expired["xiaohongshu"]["message"])

                # 2c. HTTP 461 风控
                with patch.object(
                    dns_fallback,
                    "resilient_session_get",
                    return_value=_make_response({}, status_code=461),
                ):
                    res_461 = platform_cookies.verify_site_platform_cookies()
                self.assertFalse(res_461["xiaohongshu"]["ok"])
                self.assertFalse(res_461["xiaohongshu"]["logged_in"])
                self.assertIn("461", res_461["xiaohongshu"]["message"])

    def test_admin_platform_cookies_verify_route_rbac(self):
        from fastapi.testclient import TestClient
        import main
        import platform_cookies
        import session_auth

        client = TestClient(main.app)
        admin_user = {"id": "11111111-1111-1111-1111-111111111111", "role": "admin", "status": "active"}
        normal_user = {"id": "22222222-2222-2222-2222-222222222222", "role": "user", "status": "active"}

        paths = main.app.openapi().get("paths", {})
        self.assertIn("/api/admin/platform-cookies/verify", paths)
        self.assertIn("post", paths["/api/admin/platform-cookies/verify"])

        with patch.object(session_auth, "is_auth_configured", return_value=True):
            # 未登录 -> 401
            self.assertEqual(client.post("/api/admin/platform-cookies/verify").status_code, 401)

            # 普通用户 -> 403
            with (
                patch("session_auth.verify_platform_token", return_value=None),
                patch("session_auth.decode_access_token", return_value={"id": normal_user["id"]}),
                patch("session_auth.get_user_by_id", return_value=normal_user),
            ):
                self.assertEqual(
                    client.post(
                        "/api/admin/platform-cookies/verify",
                        headers={"Authorization": "Bearer usr"},
                    ).status_code,
                    403,
                )

            # 管理员 -> 200 并调用 verify_site_platform_cookies
            mock_payload = {
                "checked_at": "2026-11-28T02:30:00+00:00",
                "effective_source": "admin",
                "bilibili": {"ok": True, "logged_in": True, "is_vip": True, "uname": "Tester"},
                "xiaohongshu": {"ok": True, "logged_in": True},
            }
            with (
                patch("session_auth.verify_platform_token", return_value=None),
                patch("session_auth.decode_access_token", return_value={"id": admin_user["id"]}),
                patch("session_auth.get_user_by_id", return_value=admin_user),
                patch.object(
                    platform_cookies,
                    "verify_site_platform_cookies",
                    return_value=mock_payload,
                ) as mock_verify,
            ):
                resp = client.post(
                    "/api/admin/platform-cookies/verify",
                    headers={"Authorization": "Bearer adm"},
                )
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.json(), mock_payload)
            mock_verify.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
