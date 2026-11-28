-- 010_wiki_global_links.sql: 全局百科整理生成的跨视频概念强关联表

CREATE TABLE IF NOT EXISTS wiki_global_links (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_page  UUID NOT NULL REFERENCES wiki_pages(id) ON DELETE CASCADE,
  to_page    UUID NOT NULL REFERENCES wiki_pages(id) ON DELETE CASCADE,
  reason     TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (from_page, to_page)
);
CREATE INDEX IF NOT EXISTS idx_wiki_global_links_user ON wiki_global_links(user_id);
