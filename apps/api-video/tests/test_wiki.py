"""LLM Wiki 编译器单元测试（LLM 注入，不触库）。"""
from __future__ import annotations

import os
import sys
import unittest
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch

API_VIDEO_DIR = Path(__file__).resolve().parent.parent
if str(API_VIDEO_DIR) not in sys.path:
    sys.path.insert(0, str(API_VIDEO_DIR))

import wiki_compiler as wc  # noqa: E402
import wiki_quota as wq  # noqa: E402

REPORT = {
    "title": "LLM Wiki 范式",
    "tldr": "把计算前置到录入期",
    "key_points": ["RAG 即用即抛", "Wiki 持久沉淀"],
    "chapters": [{"time": "00:47", "seconds": 47, "title": "对比", "summary": "x"}],
}


def fake_llm(responses):
    """按调用顺序返回预设 JSON，并记录调用次数。"""
    calls = []

    def _call(messages):
        calls.append(messages)
        return responses[len(calls) - 1]

    _call.calls = calls
    return _call


class TestSlugify(unittest.TestCase):
    def test_slug_normalizes_case_space_and_punct(self):
        self.assertEqual(wc.slugify("  LLM Wiki！ "), "llm-wiki")
        self.assertEqual(wc.slugify("检索增强 生成(RAG)"), "检索增强-生成rag")

    def test_empty_slug(self):
        self.assertEqual(wc.slugify("！！"), "")


class TestBuildOps(unittest.TestCase):
    def test_create_new_concepts_and_links(self):
        llm = fake_llm([
            {"concepts": [
                {"name": "LLM Wiki", "definition": "d1", "match_slug": None,
                 "claims": [{"text": "录入期编译", "ts_seconds": 47}]},
                {"name": "传统 RAG", "definition": "d2", "match_slug": None,
                 "claims": [{"text": "急用急抛", "ts_seconds": 5}]},
            ]},
        ])
        ops = wc.build_ops(REPORT, catalog=[], existing_claims={}, llm_json=llm)
        self.assertEqual([c["slug"] for c in ops["concepts"]], ["llm-wiki", "传统-rag"])
        self.assertTrue(all(c["is_new"] for c in ops["concepts"]))
        self.assertEqual(ops["links"], [("llm-wiki", "传统-rag")])

    def test_links_form_star_from_core_concept(self):
        llm = fake_llm([{"concepts": [
            {"name": n, "definition": "", "match_slug": None, "claims": []}
            for n in ("核心", "a", "b", "c")]}])
        ops = wc.build_ops(REPORT, catalog=[], existing_claims={}, llm_json=llm)
        self.assertEqual(ops["links"], [("核心", "a"), ("核心", "b"), ("核心", "c")])
        self.assertEqual(len(llm.calls), 1)  # 无匹配则不做冲突检测调用

    def test_append_to_existing_and_detect_conflict(self):
        catalog = [{"slug": "竞品成本", "title": "竞品成本", "definition": "d"}]
        existing = {"竞品成本": [{"id": "src-1", "claim": "成本占比 20%", "video_title": "A"}]}
        llm = fake_llm([
            {"concepts": [{"name": "竞品成本", "definition": "d", "match_slug": "竞品成本",
                           "claims": [{"text": "成本占比 15%", "ts_seconds": 30}]}]},
            {"conflicts": [{"slug": "竞品成本", "new_claim_index": 0,
                            "existing_source_id": "src-1", "reason": "20% vs 15%"}]},
        ])
        ops = wc.build_ops(REPORT, catalog=catalog, existing_claims=existing, llm_json=llm)
        c = ops["concepts"][0]
        self.assertFalse(c["is_new"])
        self.assertEqual(c["slug"], "竞品成本")
        self.assertEqual(c["conflicts"], [
            {"claim_index": 0, "existing_source_id": "src-1", "reason": "20% vs 15%"}
        ])
        self.assertEqual(len(llm.calls), 2)

    def test_related_slugs_create_cross_video_links(self):
        catalog = [{"slug": "旧概念", "title": "旧概念", "definition": ""}]
        llm = fake_llm([{"concepts": [
            {"name": "核心", "definition": "", "match_slug": None,
             "related_slugs": ["旧概念", "不存在", "核心"], "claims": []},
            {"name": "旁支", "definition": "", "match_slug": None, "claims": []},
        ]}])
        ops = wc.build_ops(REPORT, catalog=catalog, existing_claims={}, llm_json=llm)
        self.assertEqual(ops["concepts"][0]["related"], ["旧概念"])
        self.assertEqual(ops["links"], [("核心", "旁支"), ("核心", "旧概念")])

    def test_unknown_match_slug_treated_as_new(self):
        llm = fake_llm([{"concepts": [{"name": "新概念", "definition": "d",
                                       "match_slug": "不存在", "claims": []}]}])
        ops = wc.build_ops(REPORT, catalog=[], existing_claims={}, llm_json=llm)
        self.assertTrue(ops["concepts"][0]["is_new"])

    def test_name_collision_with_catalog_becomes_append(self):
        catalog = [{"slug": "llm-wiki", "title": "LLM Wiki", "definition": "d"}]
        llm = fake_llm([{"concepts": [{"name": "LLM Wiki", "definition": "d", "match_slug": None,
                                       "claims": [{"text": "t", "ts_seconds": 1}]}]}])
        ops = wc.build_ops(REPORT, catalog=catalog, existing_claims={}, llm_json=llm)
        self.assertFalse(ops["concepts"][0]["is_new"])

    def test_invalid_conflict_refs_are_dropped(self):
        catalog = [{"slug": "a", "title": "a", "definition": ""}]
        existing = {"a": [{"id": "src-1", "claim": "x", "video_title": "V"}]}
        llm = fake_llm([
            {"concepts": [{"name": "a", "definition": "", "match_slug": "a",
                           "claims": [{"text": "y", "ts_seconds": 0}]}]},
            {"conflicts": [
                {"slug": "a", "new_claim_index": 9, "existing_source_id": "src-1", "reason": ""},
                {"slug": "a", "new_claim_index": 0, "existing_source_id": "nope", "reason": ""},
            ]},
        ])
        ops = wc.build_ops(REPORT, catalog=catalog, existing_claims=existing, llm_json=llm)
        self.assertEqual(ops["concepts"][0]["conflicts"], [])

    def test_limits_and_dedup(self):
        concepts = [{"name": f"c{i}", "definition": "", "match_slug": None,
                     "claims": [{"text": f"t{j}", "ts_seconds": -5} for j in range(10)]}
                    for i in range(12)]
        concepts.append({"name": "C0", "definition": "", "match_slug": None, "claims": []})
        ops = wc.build_ops(REPORT, catalog=[], existing_claims={},
                           llm_json=fake_llm([{"concepts": concepts}]))
        self.assertEqual(len(ops["concepts"]), wc.MAX_CONCEPTS)
        self.assertEqual(len(ops["concepts"][0]["claims"]), wc.MAX_CLAIMS)
        self.assertEqual(ops["concepts"][0]["claims"][0]["ts_seconds"], 0)

    def test_empty_or_malformed_llm_output(self):
        ops = wc.build_ops(REPORT, catalog=[], existing_claims={},
                           llm_json=fake_llm([{"concepts": "bad"}]))
        self.assertEqual(ops, {"concepts": [], "links": []})

    def test_empty_concepts_list_does_not_fail(self):
        ops = wc.build_ops(REPORT, catalog=[], existing_claims={},
                           llm_json=fake_llm([{"concepts": []}]))
        self.assertEqual(ops, {"concepts": [], "links": []})

    def test_skip_conflicts_skips_second_llm_call(self):
        catalog = [{"slug": "竞品成本", "title": "竞品成本", "definition": "d"}]
        existing = {"竞品成本": [{"id": "src-1", "claim": "成本占比 20%", "video_title": "A"}]}
        llm = fake_llm([
            {"concepts": [{"name": "竞品成本", "definition": "d", "match_slug": "竞品成本",
                           "claims": [{"text": "成本占比 15%", "ts_seconds": 30}]}]},
        ])
        ops = wc.build_ops(
            REPORT, catalog=catalog, existing_claims=existing, llm_json=llm, skip_conflicts=True
        )
        self.assertEqual(len(llm.calls), 1)
        self.assertEqual(ops["concepts"][0]["conflicts"], [])


class TestBuildConsolidationOps(unittest.TestCase):
    def test_empty_or_single_catalog_skips_llm(self):
        llm_empty = fake_llm([])
        self.assertEqual(
            wc.build_consolidation_ops([], llm_json=llm_empty),
            {"merges": [], "cross_links": []},
        )
        self.assertEqual(len(llm_empty.calls), 0)

        llm_one = fake_llm([])
        self.assertEqual(
            wc.build_consolidation_ops(
                [{"slug": "a", "title": "A", "definition": "d", "video_count": 1}],
                llm_json=llm_one,
            ),
            {"merges": [], "cross_links": []},
        )
        self.assertEqual(len(llm_one.calls), 0)

    def test_merge_cleaning_prevents_cycles_self_and_duplicates(self):
        catalog = [
            {"slug": s, "title": s.upper(), "definition": f"def-{s}", "video_count": 2}
            for s in ("a", "b", "c", "d", "e")
        ]
        llm = fake_llm([
            {
                "merges": [
                    # 自合并 a 与未知 ghost 应被移除，仅保留 b
                    {
                        "target_slug": "a",
                        "merge_slugs": ["b", "a", "ghost"],
                        "merged_title": "A标准",
                        "merged_definition": "合并定义A",
                    },
                    # b 已被合并，不能再作为 target（防链式/循环合并）
                    {
                        "target_slug": "b",
                        "merge_slugs": ["c"],
                        "merged_title": "B",
                        "merged_definition": "defB",
                    },
                    # a 重复作为 target，应被丢弃
                    {
                        "target_slug": "a",
                        "merge_slugs": ["c"],
                        "merged_title": "A2",
                        "merged_definition": "defA2",
                    },
                    # a 已是 target，b 已被合并，清洗后只剩 e
                    {
                        "target_slug": "d",
                        "merge_slugs": ["a", "b", "e", "e"],
                        "merged_title": "",
                        "merged_definition": "",
                    },
                    # 清洗后 merge_slugs 为空，整条丢弃
                    {
                        "target_slug": "c",
                        "merge_slugs": ["c", "unknown"],
                        "merged_title": "C",
                        "merged_definition": "defC",
                    },
                ],
                "cross_links": [],
            }
        ])
        res = wc.build_consolidation_ops(catalog, llm_json=llm)
        self.assertEqual(len(llm.calls), 1)
        self.assertEqual(
            res["merges"],
            [
                {
                    "target_slug": "a",
                    "merge_slugs": ["b"],
                    "merged_title": "A标准",
                    "merged_definition": "合并定义A",
                },
                {
                    "target_slug": "d",
                    "merge_slugs": ["e"],
                    "merged_title": "D",
                    "merged_definition": "def-d",
                },
            ],
        )

    def test_cross_links_redirect_dedup_and_limit(self):
        catalog = [
            {"slug": f"c{i}", "title": f"C{i}", "definition": "", "video_count": 1}
            for i in range(40)
        ]
        raw_links = [
            # c1 合并进 c0，(c0, c1) 重定向成自环应被过滤
            {"from_slug": "c0", "to_slug": "c1", "reason": "自环"},
            # c1 重定向到 c0，与下一条 (c2, c0) 无向重复
            {"from_slug": "c1", "to_slug": "c2", "reason": "r1"},
            {"from_slug": "c2", "to_slug": "c0", "reason": "r1-dup"},
            {"from_slug": "c0", "to_slug": "not-exist", "reason": "bad"},
        ] + [
            {"from_slug": "c0", "to_slug": f"c{i}", "reason": f"r{i}"}
            for i in range(3, 39)
        ]
        llm = fake_llm([
            {
                "merges": [
                    {
                        "target_slug": "c0",
                        "merge_slugs": ["c1"],
                        "merged_title": "C0",
                        "merged_definition": "d0",
                    }
                ],
                "cross_links": raw_links,
            }
        ])
        res = wc.build_consolidation_ops(catalog, llm_json=llm)
        links = res["cross_links"]
        self.assertEqual(len(links), 30)
        self.assertEqual(links[0], {"from_slug": "c0", "to_slug": "c2", "reason": "r1"})
        self.assertTrue(all(l["from_slug"] != l["to_slug"] for l in links))


class TestDetectCrossVideoConflicts(unittest.TestCase):
    def test_single_video_pages_skip_llm(self):
        pages = [
            {
                "slug": "rag",
                "claims": [
                    {"id": "s1", "video_id": "v1", "analysis_id": "a1", "video_title": "V1", "claim": "c1"},
                    {"id": "s2", "video_id": "v1", "analysis_id": "a1", "video_title": "V1", "claim": "c2"},
                ],
            }
        ]
        llm = fake_llm([])
        self.assertEqual(wc.detect_cross_video_conflicts(pages, llm_json=llm), [])
        self.assertEqual(len(llm.calls), 0)

    def test_filters_same_video_and_dedups_cross_video_conflicts(self):
        pages = [
            {
                "slug": "cost",
                "claims": [
                    {"id": "s1", "video_id": "v1", "analysis_id": "a1", "video_title": "V1", "claim": "成本 20%"},
                    {"id": "s2", "video_id": "v1", "analysis_id": "a1", "video_title": "V1", "claim": "成本 21%"},
                    {"id": "s3", "video_id": "v2", "analysis_id": "a2", "video_title": "V2", "claim": "成本 5%"},
                ],
            }
        ]
        llm = fake_llm([
            {
                "conflicts": [
                    {"slug": "cost", "source_a_id": "s1", "source_b_id": "s2", "reason": "同视频忽略"},
                    {"slug": "cost", "source_a_id": "s1", "source_b_id": "s3", "reason": "20% vs 5%"},
                    {"slug": "cost", "source_a_id": "s3", "source_b_id": "s1", "reason": "无向重复忽略"},
                    {"slug": "unknown", "source_a_id": "s1", "source_b_id": "s3", "reason": "不存在词条"},
                    {"slug": "cost", "source_a_id": "s1", "source_b_id": "missing", "reason": "不存在论点"},
                ]
            }
        ])
        res = wc.detect_cross_video_conflicts(pages, llm_json=llm)
        self.assertEqual(len(llm.calls), 1)
        self.assertEqual(
            res,
            [
                {
                    "slug": "cost",
                    "source_a_id": "s1",
                    "source_b_id": "s3",
                    "analysis_id": "a2",
                    "reason": "20% vs 5%",
                }
            ],
        )


class TestBuildAskMessages(unittest.TestCase):
    def test_citations_neighbors_conflicts_and_history_truncation(self):
        page = {
            "slug": "llm-wiki",
            "title": "LLM Wiki",
            "definition": "将计算前置到录入期的知识库模式",
            "sources": [
                {
                    "id": "src-1",
                    "video_id": "v1",
                    "analysis_id": "a1",
                    "video_title": "视频一",
                    "ts_seconds": 12,
                    "claim": "先编译后查询",
                },
                {
                    "id": "src-2",
                    "video_id": "v2",
                    "analysis_id": "a2",
                    "video_title": "视频二",
                    "ts_seconds": None,
                    "claim": "按需动态检索",
                },
            ],
            "conflicts": [
                {"source_a_id": "src-1", "source_b_id": "src-2", "reason": "检索时机相反"}
            ],
        }
        neighbors = [{"title": f"邻居{i}", "definition": f"定义{i}"} for i in range(10)]
        history = [
            {"role": "system", "content": "应被过滤"},
            {"role": "user", "content": "   "},
            {"role": "user", "content": "q1"},
            {"role": "assistant", "content": "a1"},
            {"role": "user", "content": "q2"},
            {"role": "assistant", "content": "a2"},
            {"role": "user", "content": "q3"},
            {"role": "assistant", "content": "a3"},
            {"role": "user", "content": "q4"},
            {"role": "assistant", "content": "a4"},
        ]
        messages, citations = wc.build_ask_messages(
            page, neighbors, "它适合什么场景？", history=history
        )
        self.assertEqual(
            citations,
            [
                {
                    "index": 1,
                    "source_id": "src-1",
                    "video_id": "v1",
                    "analysis_id": "a1",
                    "video_title": "视频一",
                    "ts_seconds": 12,
                    "claim": "先编译后查询",
                },
                {
                    "index": 2,
                    "source_id": "src-2",
                    "video_id": "v2",
                    "analysis_id": "a2",
                    "video_title": "视频二",
                    "ts_seconds": 0,
                    "claim": "按需动态检索",
                },
            ],
        )
        # 1 条 system + 最近 6 条有效 history + 1 条 user = 8 条
        self.assertEqual(len(messages), 8)
        self.assertEqual(messages[0]["role"], "system")
        self.assertEqual(
            [m["content"] for m in messages[1:7]],
            ["q2", "a2", "q3", "a3", "q4", "a4"],
        )
        user_msg = messages[-1]["content"]
        self.assertIn("[1]《视频一》先编译后查询", user_msg)
        self.assertIn("[2]《视频二》按需动态检索", user_msg)
        self.assertIn("[1] 与 [2]", user_msg)
        self.assertIn("邻居7: 定义7", user_msg)
        self.assertNotIn("邻居8", user_msg)
        self.assertNotIn("邻居9", user_msg)


class TestWikiQuota(unittest.TestCase):
    def _mock_cursor(self, fetchone_results):
        executed = []
        results = list(fetchone_results)

        class _FakeCursor:
            def execute(self, sql, params=()):
                executed.append((sql, params))

            def fetchone(self):
                return results.pop(0) if results else None

        @contextmanager
        def _fake_db_cursor():
            yield _FakeCursor()

        return _fake_db_cursor, executed

    def test_regular_user_status_consume_and_exceeded(self):
        fake_cur, executed = self._mock_cursor([{"count": 5}, {"count": 6}, None, {"count": 30}])
        with patch.dict(os.environ, {"VIDEO_WIKI_DAILY_LIMIT": "30"}), patch.object(
            wq, "db_cursor", fake_cur
        ):
            st = wq.status("user-1")
            self.assertEqual(
                st, {"limit": 30, "used": 5, "remaining": 25, "unlimited": False}
            )
            res = wq.consume("user-1")
            self.assertEqual(
                res, {"limit": 30, "used": 6, "remaining": 24, "unlimited": False}
            )
            with self.assertRaises(wq.WikiQuotaExceeded) as ctx:
                wq.consume("user-1")
            self.assertEqual(
                ctx.exception.status,
                {"limit": 30, "used": 30, "remaining": 0, "unlimited": False},
            )
        self.assertIn("wiki_usage.count < %s", executed[1][0])

    def test_admin_user_unlimited_and_high_count_consumable(self):
        fake_cur, executed = self._mock_cursor([{"count": 500}, {"count": 501}])
        with patch.dict(os.environ, {"VIDEO_WIKI_DAILY_LIMIT": "30"}), patch.object(
            wq, "db_cursor", fake_cur
        ):
            st = wq.status("admin-1", is_admin=True)
            self.assertEqual(
                st, {"limit": 30, "used": 500, "remaining": 999999, "unlimited": True}
            )
            res = wq.consume("admin-1", is_admin=True)
            self.assertEqual(
                res, {"limit": 30, "used": 501, "remaining": 999999, "unlimited": True}
            )
        self.assertNotIn("wiki_usage.count < %s", executed[1][0])


class TestMigration(unittest.TestCase):
    def test_wiki_migration_has_tables(self):
        sql = (API_VIDEO_DIR / "migrations" / "008_wiki.sql").read_text(encoding="utf-8")
        for t in ("wiki_pages", "wiki_links", "wiki_page_sources",
                  "wiki_conflicts", "wiki_ingest_log", "wiki_usage"):
            self.assertIn(f"CREATE TABLE IF NOT EXISTS {t}", sql)
        sql9 = (API_VIDEO_DIR / "migrations" / "009_wiki_links_by_analysis.sql").read_text(encoding="utf-8")
        self.assertIn("analysis_id", sql9)
        sql10 = (API_VIDEO_DIR / "migrations" / "010_wiki_global_links.sql").read_text(encoding="utf-8")
        for needle in (
            "CREATE TABLE IF NOT EXISTS wiki_global_links",
            "user_id",
            "from_page",
            "to_page",
            "reason",
            "created_at",
            "PRIMARY KEY (from_page, to_page)",
            "idx_wiki_global_links_user",
        ):
            self.assertIn(needle, sql10)


class TestExploreSubgraph(unittest.TestCase):
    def test_cleans_invalid_slugs_fixes_focus_and_limits(self):
        catalog = [
            {"slug": f"c{i}", "title": f"概念{i}", "definition": f"关于方法{i}", "video_count": 1}
            for i in range(20)
        ]
        llm = fake_llm([
            {
                "summary": "围绕概念串联",
                "focus_slug": "not-exist",
                "slugs": ["c2", "bad-slug", "c2", "c5"] + [f"c{i}" for i in range(6, 20)],
            }
        ])
        res = wc.build_explore_subgraph(catalog, "方法", llm_json=llm)
        self.assertEqual(res["mode"], "ai")
        self.assertEqual(res["summary"], "围绕概念串联")
        self.assertEqual(len(res["slugs"]), 15)
        self.assertEqual(res["slugs"][0], "c2")
        self.assertNotIn("bad-slug", res["slugs"])
        self.assertEqual(res["focus_slug"], "c2")

    def test_empty_llm_result_falls_back_to_keyword_match(self):
        catalog = [
            {"slug": "a", "title": "零沉没成本决断", "definition": "面对不可挽回资产的理性清空", "video_count": 2},
            {"slug": "b", "title": "咖啡制作", "definition": "手冲水温控制", "video_count": 1},
            {"slug": "c", "title": "沉没成本", "definition": "已发生且不可收回的投入", "video_count": 1},
        ]
        llm = fake_llm([{"summary": "", "focus_slug": "", "slugs": []}])
        res = wc.build_explore_subgraph(catalog, "如何克服沉没成本", llm_json=llm)
        self.assertEqual(res["mode"], "keyword")
        self.assertIn("a", res["slugs"])
        self.assertIn("c", res["slugs"])
        self.assertNotIn("b", res["slugs"])
        self.assertEqual(res["focus_slug"], res["slugs"][0])


if __name__ == "__main__":
    unittest.main()
