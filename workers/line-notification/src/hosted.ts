/** スマホ向け BYOK ホスト（各自の Messaging API トークン。作者 OA には乗せない） */

export type HostedCredentials = {
  token: string;
  toId: string;
};

export type HostedInstanceRow = {
  id: string;
  created_at: string;
  label: string | null;
  bot_name: string | null;
  token_iv: string;
  token_ct: string;
  to_id_iv: string;
  to_id_ct: string;
  access_key_hash: string;
};

export function hostedOwnerId(instanceId: string): string {
  return 'hosted:' + instanceId;
}

function bytesToB64(bytes: ArrayBuffer | Uint8Array): string {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]!);
  return btoa(s);
}

function b64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function aesKeyFromAccessKey(accessKey: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('okaeri-hosted-v1:' + accessKey));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function encryptText(accessKey: string, plain: string): Promise<{ iv: string; ct: string }> {
  const key = await aesKeyFromAccessKey(accessKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
  return { iv: bytesToB64(iv), ct: bytesToB64(ct) };
}

async function decryptText(accessKey: string, ivB64: string, ctB64: string): Promise<string | null> {
  try {
    const key = await aesKeyFromAccessKey(accessKey);
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(ivB64) },
      key,
      b64ToBytes(ctB64)
    );
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return bytesToB64(bytes).replace(/\+/g, '').replace(/\//g, '').replace(/=+$/g, '').slice(0, 12);
}

function randomAccessKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return bytesToB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function createHostedInstance(
  db: D1Database,
  input: { token: string; toId: string; label?: string; botName?: string }
): Promise<{ id: string; accessKey: string }> {
  const id = randomId();
  const accessKey = randomAccessKey();
  const tokenEnc = await encryptText(accessKey, input.token);
  const toEnc = await encryptText(accessKey, input.toId);
  const hash = await sha256Hex(accessKey);
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO hosted_instances
        (id, created_at, label, bot_name, token_iv, token_ct, to_id_iv, to_id_ct, access_key_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      now,
      input.label || 'おかえり連絡',
      input.botName || null,
      tokenEnc.iv,
      tokenEnc.ct,
      toEnc.iv,
      toEnc.ct,
      hash
    )
    .run();
  return { id, accessKey };
}

export async function getHostedInstance(
  db: D1Database,
  id: string
): Promise<HostedInstanceRow | null> {
  const row = await db
    .prepare(
      `SELECT id, created_at, label, bot_name, token_iv, token_ct, to_id_iv, to_id_ct, access_key_hash
       FROM hosted_instances WHERE id = ?`
    )
    .bind(id)
    .first<HostedInstanceRow>();
  return row ?? null;
}

export async function unlockHostedCredentials(
  row: HostedInstanceRow,
  accessKey: string
): Promise<HostedCredentials | null> {
  const hash = await sha256Hex(accessKey);
  if (hash !== row.access_key_hash) return null;
  const token = await decryptText(accessKey, row.token_iv, row.token_ct);
  const toId = await decryptText(accessKey, row.to_id_iv, row.to_id_ct);
  if (!token || !toId) return null;
  return { token, toId };
}

export async function verifyLineToken(token: string): Promise<{ ok: true; botName: string } | { ok: false; error: string }> {
  const res = await fetch('https://api.line.me/v2/bot/info', {
    headers: { Authorization: 'Bearer ' + token }
  });
  const data = (await res.json().catch(() => ({}))) as { displayName?: string; message?: string };
  if (!res.ok) {
    return { ok: false, error: data.message || 'トークンが無効です（HTTP ' + res.status + '）' };
  }
  return { ok: true, botName: data.displayName || 'Bot' };
}

export async function linePushWithToken(
  toId: string,
  messages: unknown[],
  token: string
): Promise<{ ok: boolean; status: number; body: string }> {
  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token
    },
    body: JSON.stringify({ to: toId, messages })
  });
  const body = await res.text();
  return { ok: res.ok, status: res.status, body };
}
