/** 小さな設定値の置き場（表 app_kv）。表が無いときは null / 何もしない */
export async function kvGet(db: D1Database, k: string): Promise<string | null> {
  try {
    const row = await db.prepare('SELECT v FROM app_kv WHERE k = ?').bind(k).first<{ v: string }>();
    return row ? row.v : null;
  } catch {
    return null;
  }
}

export async function kvSet(db: D1Database, k: string, v: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO app_kv (k, v, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at`
    )
    .bind(k, v, new Date().toISOString())
    .run();
}

export function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]!);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(s: string): Uint8Array<ArrayBuffer> {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomToken(bytes = 32): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return b64url(a);
}

export async function sha256b64(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return b64url(d);
}

/** 日本時間の今 */
export function jstNow(now = new Date()): { date: string; minutes: number; weekday: number } {
  const t = new Date(now.getTime() + 9 * 3600 * 1000);
  const pad = (n: number) => (n < 10 ? '0' + n : String(n));
  return {
    date: t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()),
    minutes: t.getUTCHours() * 60 + t.getUTCMinutes(),
    weekday: t.getUTCDay()
  };
}

export function parseHm(s: string): number | null {
  const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1]!, 10);
  const mi = parseInt(m[2]!, 10);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}
