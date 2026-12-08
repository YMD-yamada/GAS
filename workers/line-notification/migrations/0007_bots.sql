-- 利用者が自分の LINE 公式アカウント（ボット）をつなぐ（/start）。鍵は DATA_KEY で暗号化して保存
-- 実行時にも ensureSchema で作られる
CREATE TABLE IF NOT EXISTS bots (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, bot_name TEXT, token_iv TEXT NOT NULL, token_ct TEXT NOT NULL, secret_iv TEXT NOT NULL, secret_ct TEXT NOT NULL, owner_line_id TEXT, to_id TEXT, claim_hash TEXT, claim_expires TEXT, last_webhook_at TEXT, token_hash TEXT);
CREATE INDEX IF NOT EXISTS idx_bots_token_hash ON bots(token_hash);
