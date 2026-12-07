-- 2026-12: 設定のカスタム（文言・夕飯・既定の見た目）と、ログの持ち主
CREATE TABLE IF NOT EXISTS owner_settings (
  owner_id TEXT PRIMARY KEY,
  settings_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 作者個人の送信と、/m/ のホスト利用者の送信をログで分ける
ALTER TABLE notification_log ADD COLUMN owner_id TEXT;
CREATE INDEX IF NOT EXISTS idx_notification_log_owner ON notification_log (owner_id, id);
