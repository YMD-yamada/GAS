CREATE TABLE IF NOT EXISTS hosted_instances (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  label TEXT,
  bot_name TEXT,
  token_iv TEXT NOT NULL,
  token_ct TEXT NOT NULL,
  to_id_iv TEXT NOT NULL,
  to_id_ct TEXT NOT NULL,
  access_key_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hosted_created ON hosted_instances (created_at);
