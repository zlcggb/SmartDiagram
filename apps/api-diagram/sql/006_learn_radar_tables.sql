-- AI Learning Radar tables: daily GitHub AI issues, team project shares, and per-user likes.
-- Designed without mandatory tenants/users foreign keys so public reads and seed data work cleanly across setups.

CREATE TABLE IF NOT EXISTS learn_daily_issues (
    id VARCHAR NOT NULL PRIMARY KEY,
    issue_date VARCHAR(10) NOT NULL,
    title VARCHAR(200) NOT NULL DEFAULT '',
    subtitle VARCHAR(300) NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    methodology_note TEXT NOT NULL DEFAULT '',
    source_mode VARCHAR(64) NOT NULL DEFAULT 'curated_daily',
    featured_repo_key VARCHAR(200) NOT NULL DEFAULT '',
    runner_up_repo_keys_json JSON,
    items_json JSON,
    created_by_user_id VARCHAR(128),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_learn_daily_issues_issue_date
    ON learn_daily_issues (issue_date);
CREATE INDEX IF NOT EXISTS ix_learn_daily_issues_source_mode
    ON learn_daily_issues (source_mode);
CREATE INDEX IF NOT EXISTS ix_learn_daily_issues_created_by_user_id
    ON learn_daily_issues (created_by_user_id);
CREATE INDEX IF NOT EXISTS ix_learn_daily_issues_created_at
    ON learn_daily_issues (created_at);
CREATE INDEX IF NOT EXISTS ix_learn_daily_issues_updated_at
    ON learn_daily_issues (updated_at);

CREATE TABLE IF NOT EXISTS learn_project_shares (
    id VARCHAR NOT NULL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
    author_user_id VARCHAR(128),
    author_name VARCHAR(80) NOT NULL DEFAULT '团队成员',
    author_avatar_url VARCHAR(500),
    title VARCHAR(80) NOT NULL,
    one_liner VARCHAR(160) NOT NULL DEFAULT '',
    project_url VARCHAR(500) NOT NULL DEFAULT '',
    repo_full_name VARCHAR(200) NOT NULL DEFAULT '',
    category VARCHAR(40) NOT NULL DEFAULT '其他',
    tags_json JSON,
    why_recommend TEXT NOT NULL DEFAULT '',
    likes_count INTEGER NOT NULL DEFAULT 0,
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_learn_project_shares_tenant_id
    ON learn_project_shares (tenant_id);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_author_user_id
    ON learn_project_shares (author_user_id);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_title
    ON learn_project_shares (title);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_repo_full_name
    ON learn_project_shares (repo_full_name);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_category
    ON learn_project_shares (category);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_likes_count
    ON learn_project_shares (likes_count);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_pinned
    ON learn_project_shares (pinned);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_created_at
    ON learn_project_shares (created_at);
CREATE INDEX IF NOT EXISTS ix_learn_project_shares_pinned_created
    ON learn_project_shares (pinned DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS learn_project_share_likes (
    id VARCHAR NOT NULL PRIMARY KEY,
    share_id VARCHAR NOT NULL REFERENCES learn_project_shares (id) ON DELETE CASCADE,
    user_id VARCHAR(128) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_learn_project_share_like_user
    ON learn_project_share_likes (share_id, user_id);
CREATE INDEX IF NOT EXISTS ix_learn_project_share_likes_share_id
    ON learn_project_share_likes (share_id);
CREATE INDEX IF NOT EXISTS ix_learn_project_share_likes_user_id
    ON learn_project_share_likes (user_id);
CREATE INDEX IF NOT EXISTS ix_learn_project_share_likes_created_at
    ON learn_project_share_likes (created_at);
