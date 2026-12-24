-- AI Popup Book (/popup) tables: persisted books and daily generation logs.

CREATE TABLE IF NOT EXISTS popup_books (
    id VARCHAR NOT NULL PRIMARY KEY,
    tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
    owner_user_id VARCHAR(128) NOT NULL,
    title VARCHAR(120) NOT NULL DEFAULT '未命名立体书',
    spec_json JSON,
    cover_url VARCHAR(500),
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    share_slug VARCHAR(64),
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_popup_books_tenant_id
    ON popup_books (tenant_id);
CREATE INDEX IF NOT EXISTS ix_popup_books_owner_user_id
    ON popup_books (owner_user_id);
CREATE INDEX IF NOT EXISTS ix_popup_books_status
    ON popup_books (status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_popup_books_share_slug
    ON popup_books (share_slug);
CREATE INDEX IF NOT EXISTS ix_popup_books_is_public
    ON popup_books (is_public);
CREATE INDEX IF NOT EXISTS ix_popup_books_created_at
    ON popup_books (created_at);
CREATE INDEX IF NOT EXISTS ix_popup_books_updated_at
    ON popup_books (updated_at);

CREATE TABLE IF NOT EXISTS popup_book_generation_logs (
    id VARCHAR NOT NULL PRIMARY KEY,
    user_id VARCHAR(128) NOT NULL,
    book_id VARCHAR(128),
    kind VARCHAR(32) NOT NULL DEFAULT 'generate',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_popup_book_generation_logs_user_id
    ON popup_book_generation_logs (user_id);
CREATE INDEX IF NOT EXISTS ix_popup_book_generation_logs_book_id
    ON popup_book_generation_logs (book_id);
CREATE INDEX IF NOT EXISTS ix_popup_book_generation_logs_created_at
    ON popup_book_generation_logs (created_at);
