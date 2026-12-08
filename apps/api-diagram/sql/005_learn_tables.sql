-- AI Learning Path tables: node progress, quiz attempts, and AI tutor conversation messages.
-- All records are isolated per account by (tenant_id, owner_id), where owner_id is "user:<id>" or "guest:<id>".

CREATE TABLE IF NOT EXISTS learn_node_progress (
    id VARCHAR NOT NULL PRIMARY KEY,
    tenant_id VARCHAR NOT NULL REFERENCES tenants (id),
    owner_id VARCHAR NOT NULL,
    user_id VARCHAR REFERENCES users (id),
    path_id VARCHAR NOT NULL,
    node_id VARCHAR NOT NULL,
    status VARCHAR NOT NULL DEFAULT 'not_started',
    notes TEXT NOT NULL DEFAULT '',
    submission_url VARCHAR NOT NULL DEFAULT '',
    best_quiz_score INTEGER,
    quiz_attempts_count INTEGER NOT NULL DEFAULT 0,
    completed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_learn_node_progress_tenant_id ON learn_node_progress (tenant_id);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_owner_id ON learn_node_progress (owner_id);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_user_id ON learn_node_progress (user_id);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_path_id ON learn_node_progress (path_id);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_node_id ON learn_node_progress (node_id);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_status ON learn_node_progress (status);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_created_at ON learn_node_progress (created_at);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_updated_at ON learn_node_progress (updated_at);
CREATE UNIQUE INDEX IF NOT EXISTS uq_learn_node_progress_owner
    ON learn_node_progress (tenant_id, owner_id, path_id, node_id);
CREATE INDEX IF NOT EXISTS ix_learn_node_progress_owner_path
    ON learn_node_progress (tenant_id, owner_id, path_id);

CREATE TABLE IF NOT EXISTS learn_quiz_attempts (
    id VARCHAR NOT NULL PRIMARY KEY,
    tenant_id VARCHAR NOT NULL REFERENCES tenants (id),
    owner_id VARCHAR NOT NULL,
    user_id VARCHAR REFERENCES users (id),
    path_id VARCHAR NOT NULL,
    node_id VARCHAR NOT NULL,
    source VARCHAR NOT NULL DEFAULT 'builtin',
    status VARCHAR NOT NULL DEFAULT 'pending',
    questions_json JSON,
    answers_json JSON,
    score INTEGER NOT NULL DEFAULT 0,
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_tenant_id ON learn_quiz_attempts (tenant_id);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_owner_id ON learn_quiz_attempts (owner_id);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_user_id ON learn_quiz_attempts (user_id);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_path_id ON learn_quiz_attempts (path_id);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_node_id ON learn_quiz_attempts (node_id);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_source ON learn_quiz_attempts (source);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_status ON learn_quiz_attempts (status);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_created_at ON learn_quiz_attempts (created_at);
CREATE INDEX IF NOT EXISTS ix_learn_quiz_attempts_owner_node_created
    ON learn_quiz_attempts (tenant_id, owner_id, path_id, node_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learn_tutor_messages (
    id VARCHAR NOT NULL PRIMARY KEY,
    tenant_id VARCHAR NOT NULL REFERENCES tenants (id),
    owner_id VARCHAR NOT NULL,
    user_id VARCHAR REFERENCES users (id),
    path_id VARCHAR NOT NULL,
    node_id VARCHAR NOT NULL,
    role VARCHAR NOT NULL,
    mode VARCHAR NOT NULL DEFAULT 'free',
    content TEXT NOT NULL DEFAULT '',
    citations_json JSON,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_tenant_id ON learn_tutor_messages (tenant_id);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_owner_id ON learn_tutor_messages (owner_id);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_user_id ON learn_tutor_messages (user_id);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_path_id ON learn_tutor_messages (path_id);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_node_id ON learn_tutor_messages (node_id);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_role ON learn_tutor_messages (role);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_mode ON learn_tutor_messages (mode);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_created_at ON learn_tutor_messages (created_at);
CREATE INDEX IF NOT EXISTS ix_learn_tutor_messages_owner_node_created
    ON learn_tutor_messages (tenant_id, owner_id, path_id, node_id, created_at);
