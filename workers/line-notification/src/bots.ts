import { b64url, b64urlDecode, kvGet, kvSet, randomToken, sha256b64 } from './kv';

/**
 * 利用者ごとの LINE ボット（自分の LINE 公式アカウント）をつなぐ。
 * - 鍵（チャネルアクセストークン・チャネルシークレット）は Worker のシークレット DATA_KEY で暗号化して D1 に置く
 * - 持ち主はセットアップ画面に出る「はじめる ＋ 合言葉」を自分のボットに送った人（24時間・1回）
 * - 送り先は、ボットを招待した家族グループ（ID を自分で調べなくてよい）
 */

export const BOT_ID_RE = /^[A-Za-z0-9_-]{10,24}$/;
const MAX_BOTS = 1000;
const MAX_CREATES_PER_HOUR = 30;

export type BotRow = {
  id: string;
  created_at: string;
  bot_name: string | null;
  token_iv: string;
  token_ct: string;
  secret_iv: string;
  secret_ct: string;
  owner_line_id: string | null;
  to_id: string | null;
  claim_hash: string | null;
  claim_expires: string | null;
  last_webhook_at: string | null;
  token_hash: string | null;
};

export type BotSecrets = { token: string; secret: string };

export const BOTS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bots (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, bot_name TEXT, token_iv TEXT NOT NULL, token_ct TEXT NOT NULL, secret_iv TEXT NOT NULL, secret_ct TEXT NOT NULL, owner_line_id TEXT, to_id TEXT, claim_hash TEXT, claim_expires TEXT, last_webhook_at TEXT, token_hash TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_bots_token_hash ON bots(token_hash)`
];

export function botOwnerId(id: string): string {
  return 'bot:' + id;
}

async function dataKey(raw: string | undefined): Promise<CryptoKey | null> {
  const v = String(raw || '');
  if (v.length < 32) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function hasDataKey(raw: string | undefined): Promise<boolean> {
  return (await dataKey(raw)) !== null;
}

async function enc(key: CryptoKey, plain: string): Promise<{ iv: string; ct: string }> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
  return { iv: b64url(iv), ct: b64url(ct) };
}

async function dec(key: CryptoKey, iv: string, ct: string): Promise<string> {
  const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64urlDecode(iv) }, key, b64urlDecode(ct));
  return new TextDecoder().decode(out);
}

function claimCode(): string {
  // 読み間違えにくい文字だけ（0/O・1/I を除く）
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const a = new Uint8Array(6);
  crypto.getRandomValues(a);
  return Array.from(a, (n) => chars[n % chars.length]).join('');
}

export async function verifyBotToken(token: string): Promise<{ ok: true; botName: string } | { ok: false; error: string }> {
  const res = await fetch('https://api.line.me/v2/bot/info', { headers: { Authorization: 'Bearer ' + token } });
  const data = (await res.json().catch(() => ({}))) as { displayName?: string; message?: string };
  if (!res.ok) return { ok: false, error: 'チャネルアクセストークンが正しくありません（' + (data.message || res.status) + '）' };
  return { ok: true, botName: data.displayName || 'ボット' };
}

export async function createBot(
  db: D1Database,
  dataKeyRaw: string | undefined,
  input: { token: string; secret: string }
): Promise<{ ok: true; id: string; code: string; botName: string } | { ok: false; error: string; status: number }> {
  const key = await dataKey(dataKeyRaw);
  if (!key) return { ok: false, error: 'いまは新しい登録を受け付けていません（管理者の準備待ち）。', status: 503 };
  const token = input.token.trim();
  const secret = input.secret.trim();
  if (token.length < 100 || token.length > 400 || /\s/.test(token)) {
    return { ok: false, error: 'チャネルアクセストークン（長期）を貼ってください。', status: 400 };
  }
  if (!/^[0-9a-f]{32}$/i.test(secret)) {
    return { ok: false, error: 'チャネルシークレット（英数字32文字）を貼ってください。', status: 400 };
  }
  // 作りすぎ・いたずらの歯止め
  const hourKey = 'bot_creates_' + new Date().toISOString().slice(0, 13);
  const created = Number((await kvGet(db, hourKey)) || '0');
  if (created >= MAX_CREATES_PER_HOUR) return { ok: false, error: '混み合っています。1時間ほどしてから試してください。', status: 429 };
  const total = await db.prepare('SELECT COUNT(*) AS n FROM bots').first<{ n: number }>();
  if ((total?.n ?? 0) >= MAX_BOTS) return { ok: false, error: 'いま新しい登録を受け付けていません。', status: 503 };

  const v = await verifyBotToken(token);
  if (!v.ok) return { ok: false, error: v.error, status: 400 };

  // 同じボットをもう一度貼ったとき: 持ち主が決まる前なら合言葉を出し直す（期限切れの救済）
  const tokenHash = await sha256b64('line-token:' + token);
  const same = await db.prepare('SELECT * FROM bots WHERE token_hash = ? LIMIT 1').bind(tokenHash).first<BotRow>();
  if (same) {
    if (same.owner_line_id) {
      return {
        ok: false,
        error: 'このボットはもう登録されています。ボットに「パスキー登録」と送ると、その端末で設定を開けます。',
        status: 409
      };
    }
    const s2 = await enc(key, secret);
    await db.prepare('UPDATE bots SET secret_iv = ?, secret_ct = ?, bot_name = ? WHERE id = ?').bind(s2.iv, s2.ct, v.botName.slice(0, 40), same.id).run();
    const again = await newClaimCode(db, same.id);
    return { ok: true, id: same.id, code: again, botName: v.botName };
  }

  const id = randomToken(12).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16);
  const code = claimCode();
  const t = await enc(key, token);
  const sct = await enc(key, secret);
  await db
    .prepare(
      `INSERT INTO bots (id, created_at, bot_name, token_iv, token_ct, secret_iv, secret_ct, owner_line_id, to_id, claim_hash, claim_expires, last_webhook_at, token_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, NULL, ?)`
    )
    .bind(
      id,
      new Date().toISOString(),
      v.botName.slice(0, 40),
      t.iv,
      t.ct,
      sct.iv,
      sct.ct,
      await sha256b64(code),
      new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      tokenHash
    )
    .run();
  await kvSet(db, hourKey, String(created + 1));
  return { ok: true, id, code, botName: v.botName };
}

export async function getBot(db: D1Database, id: string): Promise<BotRow | null> {
  if (!BOT_ID_RE.test(id)) return null;
  try {
    return await db.prepare('SELECT * FROM bots WHERE id = ?').bind(id).first<BotRow>();
  } catch {
    return null;
  }
}

export async function unlockBot(row: BotRow, dataKeyRaw: string | undefined): Promise<BotSecrets | null> {
  const key = await dataKey(dataKeyRaw);
  if (!key) return null;
  try {
    return { token: await dec(key, row.token_iv, row.token_ct), secret: await dec(key, row.secret_iv, row.secret_ct) };
  } catch {
    return null;
  }
}

/** 「はじめる ＋ 合言葉」を確かめて持ち主を決める */
export async function claimBot(db: D1Database, row: BotRow, code: string, lineUserId: string): Promise<boolean> {
  if (row.owner_line_id) return row.owner_line_id === lineUserId;
  if (!row.claim_hash || !row.claim_expires || row.claim_expires < new Date().toISOString()) return false;
  if ((await sha256b64(code.toUpperCase())) !== row.claim_hash) return false;
  await db
    .prepare('UPDATE bots SET owner_line_id = ?, claim_hash = NULL, claim_expires = NULL WHERE id = ? AND owner_line_id IS NULL')
    .bind(lineUserId, row.id)
    .run();
  return true;
}

export async function newClaimCode(db: D1Database, id: string): Promise<string> {
  const code = claimCode();
  await db
    .prepare('UPDATE bots SET claim_hash = ?, claim_expires = ? WHERE id = ? AND owner_line_id IS NULL')
    .bind(await sha256b64(code), new Date(Date.now() + 24 * 3600 * 1000).toISOString(), id)
    .run();
  return code;
}

export async function setBotDestination(db: D1Database, id: string, toId: string | null): Promise<void> {
  await db.prepare('UPDATE bots SET to_id = ? WHERE id = ?').bind(toId, id).run();
}

export async function touchBotWebhook(db: D1Database, id: string): Promise<void> {
  await db.prepare('UPDATE bots SET last_webhook_at = ? WHERE id = ?').bind(new Date().toISOString(), id).run();
}

/** ボットと、その持ち主のデータを全部消す */
export async function deleteBot(db: D1Database, id: string): Promise<void> {
  const owner = botOwnerId(id);
  await db.batch([
    db.prepare('DELETE FROM bots WHERE id = ?').bind(id),
    db.prepare('DELETE FROM passkeys WHERE owner_id = ?').bind(owner),
    db.prepare('DELETE FROM auth_sessions WHERE owner_id = ?').bind(owner),
    db.prepare('DELETE FROM owner_settings WHERE owner_id = ?').bind(owner),
    db.prepare('DELETE FROM time_patterns WHERE user_line_id = ?').bind(owner),
    db.prepare('DELETE FROM notification_log WHERE owner_id = ?').bind(owner),
    db.prepare('DELETE FROM app_kv WHERE k = ?').bind('reminder_last_' + owner)
  ]);
}

export async function listReminderBots(db: D1Database): Promise<BotRow[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT b.* FROM bots b JOIN owner_settings s ON s.owner_id = 'bot:' || b.id
         WHERE b.owner_line_id IS NOT NULL AND s.settings_json LIKE '%"enabled":true%' LIMIT 200`
      )
      .all<BotRow>();
    return results ?? [];
  } catch {
    return [];
  }
}
