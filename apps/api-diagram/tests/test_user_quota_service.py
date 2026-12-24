import unittest
from unittest.mock import AsyncMock, patch

from app.models.platform_quota import PlatformQuotaProfile
from app.models.tenant import User
from app.services.user_quota_service import (
    batch_upsert_quota_profiles,
    evaluate_user_budget,
    merge_quota_limits,
    serialize_quota_profile,
)


class MergeQuotaLimitsTests(unittest.TestCase):
    def test_tier_only_applies(self) -> None:
        merged = merge_quota_limits(
            {
                "daily_token_limit": 100_000,
                "monthly_token_limit": 1_000_000,
                "monthly_cost_limit": 5.0,
                "hard_limit_enabled": True,
            },
            None,
        )
        self.assertEqual(merged["daily_token_limit"], 100_000)
        self.assertEqual(merged["daily_ai_calls_limit"], 0)
        self.assertEqual(merged["daily_popup_books_limit"], 0)
        self.assertTrue(merged["hard_limit_enabled"])

    def test_role_tightens_tier(self) -> None:
        merged = merge_quota_limits(
            {
                "daily_token_limit": 500_000,
                "monthly_token_limit": 5_000_000,
                "monthly_cost_limit": 10.0,
                "daily_ai_calls_limit": 50,
                "daily_popup_books_limit": 10,
                "hard_limit_enabled": True,
            },
            {
                "daily_token_limit": 200_000,
                "monthly_token_limit": 0,
                "monthly_cost_limit": 0.0,
                "daily_ai_calls_limit": 20,
                "daily_popup_books_limit": 3,
                "hard_limit_enabled": True,
            },
        )
        self.assertEqual(merged["daily_token_limit"], 200_000)
        self.assertEqual(merged["monthly_token_limit"], 5_000_000)
        self.assertEqual(merged["daily_ai_calls_limit"], 20)
        self.assertEqual(merged["daily_popup_books_limit"], 3)

    def test_call_or_popup_limit_enables_hard_limit(self) -> None:
        merged = merge_quota_limits(
            {
                "daily_token_limit": 0,
                "monthly_token_limit": 0,
                "monthly_cost_limit": 0.0,
                "daily_ai_calls_limit": 0,
                "daily_popup_books_limit": 2,
                "hard_limit_enabled": True,
            },
            None,
        )
        self.assertTrue(merged["hard_limit_enabled"])
        self.assertEqual(merged["daily_popup_books_limit"], 2)

    def test_all_zero_means_unlimited(self) -> None:
        merged = merge_quota_limits(
            {
                "daily_token_limit": 0,
                "monthly_token_limit": 0,
                "monthly_cost_limit": 0.0,
                "daily_ai_calls_limit": 0,
                "daily_popup_books_limit": 0,
                "hard_limit_enabled": False,
            },
            {
                "daily_token_limit": 0,
                "monthly_token_limit": 0,
                "monthly_cost_limit": 0.0,
                "daily_ai_calls_limit": 0,
                "daily_popup_books_limit": 0,
                "hard_limit_enabled": False,
            },
        )
        self.assertFalse(merged["hard_limit_enabled"])

    def test_serialize_profile_reads_defaults_and_explicit_zero(self) -> None:
        legacy_free = PlatformQuotaProfile(
            profile_type="account_tier",
            profile_key="free",
            daily_token_limit=100_000,
            monthly_token_limit=1_000_000,
            monthly_cost_limit=1.0,
            hard_limit_enabled=True,
            settings_json={},
        )
        self.assertEqual(serialize_quota_profile(legacy_free)["daily_popup_books_limit"], 2)
        explicit_zero = PlatformQuotaProfile(
            profile_type="account_tier",
            profile_key="free",
            daily_token_limit=100_000,
            monthly_token_limit=1_000_000,
            monthly_cost_limit=1.0,
            hard_limit_enabled=True,
            settings_json={"daily_ai_calls_limit": 12, "daily_popup_books_limit": 0},
        )
        serialized = serialize_quota_profile(explicit_zero)
        self.assertEqual(serialized["daily_ai_calls_limit"], 12)
        self.assertEqual(serialized["daily_popup_books_limit"], 0)


class UserQuotaRuntimeTests(unittest.IsolatedAsyncioTestCase):
    async def test_batch_upsert_persists_settings_json_as_new_dict(self) -> None:
        existing = PlatformQuotaProfile(
            profile_type="account_tier",
            profile_key="standard",
            daily_token_limit=500_000,
            monthly_token_limit=5_000_000,
            monthly_cost_limit=5.0,
            hard_limit_enabled=True,
            settings_json={"keep": True},
        )
        original_json = existing.settings_json
        session = AsyncMock()
        with patch(
            "app.services.user_quota_service._load_profile_map",
            new=AsyncMock(return_value={("account_tier", "standard"): existing}),
        ), patch(
            "app.services.user_quota_service.list_quota_profiles",
            new=AsyncMock(side_effect=lambda _session: [serialize_quota_profile(existing)]),
        ):
            saved = await batch_upsert_quota_profiles(
                session,
                [
                    {
                        "profile_type": "account_tier",
                        "profile_key": "standard",
                        "daily_token_limit": 500_000,
                        "monthly_token_limit": 5_000_000,
                        "monthly_cost_limit": 5.0,
                        "daily_ai_calls_limit": 40,
                        "daily_popup_books_limit": 8,
                        "hard_limit_enabled": True,
                    }
                ],
            )
        self.assertIsNot(existing.settings_json, original_json)
        self.assertTrue(existing.settings_json["keep"])
        self.assertEqual(saved[0]["daily_ai_calls_limit"], 40)
        self.assertEqual(saved[0]["daily_popup_books_limit"], 8)

    async def test_evaluate_user_budget_enforces_daily_call_and_popup_limits(self) -> None:
        user = User(id="u1", tenant_id="t1", email="u1@example.com", display_name="U1", role="member")
        session = AsyncMock()
        snapshot = {
            "limits": {
                "daily_token_limit": 0,
                "monthly_token_limit": 0,
                "monthly_cost_limit": 0.0,
                "daily_ai_calls_limit": 5,
                "daily_popup_books_limit": 2,
                "hard_limit_enabled": True,
            },
            "usage": {
                "daily": {"period": "2026-12-23", "call_count": 5, "popup_books_used": 1, "total_tokens": 0},
                "monthly": {"period": "2026-12", "total_tokens": 0, "estimated_cost": 0.0},
            },
            "remaining": {},
        }
        with patch("app.services.user_quota_service.get_user_quota_snapshot", new=AsyncMock(return_value=snapshot)):
            res_calls = await evaluate_user_budget(session, user, {"estimated_total_tokens": 100})
        self.assertFalse(res_calls["allowed"])
        self.assertEqual(res_calls["reason"], "user_daily_call_quota_exceeded")

        snapshot_popup = {
            **snapshot,
            "usage": {
                "daily": {"period": "2026-12-23", "call_count": 1, "popup_books_used": 2, "total_tokens": 0},
                "monthly": {"period": "2026-12", "total_tokens": 0, "estimated_cost": 0.0},
            },
        }
        with patch(
            "app.services.user_quota_service.get_user_quota_snapshot",
            new=AsyncMock(return_value=snapshot_popup),
        ):
            res_non_popup = await evaluate_user_budget(
                session,
                user,
                {"estimated_total_tokens": 100},
                is_popup_book=False,
            )
            res_popup = await evaluate_user_budget(
                session,
                user,
                {"estimated_total_tokens": 100},
                is_popup_book=True,
            )
        self.assertTrue(res_non_popup["allowed"])
        self.assertFalse(res_popup["allowed"])
        self.assertEqual(res_popup["reason"], "user_popup_daily_limit_exceeded")

    def test_build_user_popup_quota_summary(self) -> None:
        from app.api.routes_auth import build_user_popup_quota_summary

        base_snapshot = {
            "limits": {
                "account_tier": "standard",
                "daily_popup_books_limit": 5,
                "daily_ai_calls_limit": 0,
                "daily_token_limit": 500_000,
                "monthly_token_limit": 5_000_000,
                "monthly_cost_limit": 5.0,
                "hard_limit_enabled": True,
            },
            "usage": {
                "daily": {"call_count": 2, "popup_books_used": 2, "total_tokens": 1000},
                "monthly": {"total_tokens": 2000, "estimated_cost": 1.2},
            },
        }
        ok = build_user_popup_quota_summary(base_snapshot)
        self.assertEqual(ok["remaining"], 3)
        self.assertEqual(ok["total"], 5)
        self.assertFalse(ok["exhausted"])

        full_books = {
            **base_snapshot,
            "usage": {
                **base_snapshot["usage"],
                "daily": {"call_count": 5, "popup_books_used": 5, "total_tokens": 1000},
            },
        }
        hit_books = build_user_popup_quota_summary(full_books)
        self.assertEqual(hit_books["remaining"], 0)
        self.assertTrue(hit_books["exhausted"])
        self.assertIn("明天自动重置", hit_books["exhausted_reason"])

        full_cost = {
            **base_snapshot,
            "usage": {
                **base_snapshot["usage"],
                "monthly": {"total_tokens": 2000, "estimated_cost": 5.0},
            },
        }
        hit_cost = build_user_popup_quota_summary(full_cost)
        self.assertTrue(hit_cost["exhausted"])
        self.assertEqual(hit_cost["remaining"], 3)

        unlimited = {
            **base_snapshot,
            "limits": {
                **base_snapshot["limits"],
                "account_tier": "enterprise",
                "daily_popup_books_limit": 0,
                "monthly_cost_limit": 0.0,
                "hard_limit_enabled": False,
            },
        }
        unlim_res = build_user_popup_quota_summary(unlimited)
        self.assertIsNone(unlim_res["remaining"])
        self.assertTrue(unlim_res["unlimited"])
        self.assertFalse(unlim_res["exhausted"])

        tenant_blocked = build_user_popup_quota_summary(base_snapshot, tenant_allowed=False)
        self.assertTrue(tenant_blocked["exhausted"])


if __name__ == "__main__":
    unittest.main()
