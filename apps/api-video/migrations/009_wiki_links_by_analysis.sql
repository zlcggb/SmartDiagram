-- 009_wiki_links_by_analysis.sql: 链接按研报归属，重编译时可精确清理（修复链接累积）
DELETE FROM wiki_links;
ALTER TABLE wiki_links DROP CONSTRAINT IF EXISTS wiki_links_pkey;
ALTER TABLE wiki_links
  ADD COLUMN IF NOT EXISTS analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE;
ALTER TABLE wiki_links ADD PRIMARY KEY (from_page, to_page, analysis_id);
-- 已编译研报需重编译以重建链接
UPDATE wiki_ingest_log SET status = 'error', error = 'relink_required' WHERE status = 'done';
