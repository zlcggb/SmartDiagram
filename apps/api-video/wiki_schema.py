"""Wiki 约定层（Schema & Policy）：编译 prompt 与冲突仲裁协议。

调整 LLM 的编纂行为只改本文件，不动编译逻辑。
"""

MAX_CONCEPTS = 8
MAX_CLAIMS = 6

EXTRACT_SYSTEM = (
    "你是个人学习知识库的编纂者。从视频研报中抽取可沉淀为百科词条的核心概念，"
    "并与用户已有词条目录比对。只输出 JSON，不要解释。"
)

EXTRACT_USER = """【研报】
标题：{title}
一句话结论：{tldr}
要点：
{key_points}
章节（秒数|标题|摘要）：
{chapters}

【用户已有词条目录】（slug|标题|定义）
{catalog}

规则：
1. 抽取 3-{max_concepts} 个概念（专有名词、方法论、关键论点主题），不要抽泛泛的通用词；
   按重要性降序排列，第 1 个必须是本视频的核心主题概念（其余概念都围绕它展开）。
2. 若概念与已有词条是同一事物（含同义/缩写），match_slug 填该词条 slug，否则填 null。
   优先复用已有词条，避免同一事物产生多个词条。
3. related_slugs：从已有词条目录中挑出与该概念有实质关联（因果、包含、对立、方法与场景）的词条 slug，0-3 个；
   这是跨视频建立知识关联的关键，宁缺毋滥，不得填写目录中不存在的 slug。
4. definition 为一句话定义（<=60 字）；claims 为该概念在本研报中的具体论点（<=%d 条，一句话一条，须忠实于研报，不得编造），
   ts_seconds 取最相关章节的秒数（无法判断填 0）。

输出格式：
{{"concepts":[{{"name":"","definition":"","match_slug":null,"related_slugs":[],"claims":[{{"text":"","ts_seconds":0}}]}}]}}
""" % MAX_CLAIMS

CONFLICT_SYSTEM = (
    "你是严谨的事实核查编辑。判断新论点与既有论点是否【实质矛盾】"
    "（结论、数值、因果方向相反）；仅补充、细化、角度不同均不算矛盾。只输出 JSON。"
)

CONFLICT_USER = """【版本仲裁协议】矛盾双方都会被保留并并列展示，禁止合并、覆盖或折中。

以下每个词条给出「既有论点」与「新论点」：
{blocks}

输出格式（无矛盾则 conflicts 为空数组）：
{{"conflicts":[{{"slug":"","new_claim_index":0,"existing_source_id":"","reason":"一句话说明矛盾点"}}]}}
"""
