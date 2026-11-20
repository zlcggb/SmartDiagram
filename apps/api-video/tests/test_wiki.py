"""LLM Wiki 编译器单元测试（LLM 注入，不触库）。"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

API_VIDEO_DIR = Path(__file__).resolve().parent.parent
if str(API_VIDEO_DIR) not in sys.path:
    sys.path.insert(0, str(API_VIDEO_DIR))

import wiki_compiler as wc  # noqa: E402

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


class TestMigration(unittest.TestCase):
    def test_wiki_migration_has_tables(self):
        sql = (API_VIDEO_DIR / "migrations" / "008_wiki.sql").read_text(encoding="utf-8")
        for t in ("wiki_pages", "wiki_links", "wiki_page_sources",
                  "wiki_conflicts", "wiki_ingest_log", "wiki_usage"):
            self.assertIn(f"CREATE TABLE IF NOT EXISTS {t}", sql)
        sql9 = (API_VIDEO_DIR / "migrations" / "009_wiki_links_by_analysis.sql").read_text(encoding="utf-8")
        self.assertIn("analysis_id", sql9)


if __name__ == "__main__":
    unittest.main()
