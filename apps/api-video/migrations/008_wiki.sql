-- 008_wiki.sql: 视频研报 LLM Wiki（用户私有概念网络）
-- 素材层 = analyses.result（只读）；本迁移仅新增展现层与审计表。

CREATE TABLE IF NOT EXISTS wiki_pages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug        TEXT NOT NULL,
  title       TEXT NOT NULL,
  definition  TEXT NOT NULL DEFAULT '',
  version     INT  NOT NULL DEFAULT 1,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, slug)
);

-- 概念间共现链接（每对一行，读取时双向查询）
CREATE TABLE IF NOT EXISTS wiki_links (
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_page UUID NOT NULL REFERENCES wiki_pages(id) ON DELETE CASCADE,
  to_page   UUID NOT NULL REFERENCES wiki_pages(id) ON DELETE CASCADE,
  PRIMARY KEY (from_page, to_page)
);

-- 证据链：页面论点 → 视频 + 时间点
CREATE TABLE IF NOT EXISTS wiki_page_sources (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id     UUID NOT NULL REFERENCES wiki_pages(id) ON DELETE CASCADE,
  video_id    UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  ts_seconds  INT  NOT NULL DEFAULT 0,
  claim       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wiki_sources_page ON wiki_page_sources(page_id);
CREATE INDEX IF NOT EXISTS idx_wiki_sources_analysis ON wiki_page_sources(analysis_id);

-- 显式矛盾：A 为既有论点，B 为本次研报新论点；两者均保留，不覆盖
CREATE TABLE IF NOT EXISTS wiki_conflicts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id     UUID NOT NULL REFERENCES wiki_pages(id) ON DELETE CASCADE,
  analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  source_a_id UUID REFERENCES wiki_page_sources(id) ON DELETE CASCADE,
  source_b_id UUID REFERENCES wiki_page_sources(id) ON DELETE CASCADE,
  reason      TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wiki_conflicts_page ON wiki_conflicts(page_id);

-- 编译幂等与审计
CREATE TABLE IF NOT EXISTS wiki_ingest_log (
  analysis_id TEXT PRIMARY KEY REFERENCES analyses(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status      TEXT NOT NULL CHECK (status IN ('running', 'done', 'error')),
  error       TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Wiki 编译单独计数（计入额度，但与研报/问答额度分开）
CREATE TABLE IF NOT EXISTS wiki_usage (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        DATE NOT NULL DEFAULT CURRENT_DATE,
  count      INT  NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
