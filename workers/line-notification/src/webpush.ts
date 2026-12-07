import { b64url, jstNow, kvGet, kvSet, parseHm } from './kv';

/**
 * /app の「決めた時刻のお知らせ」。中身なしのプッシュ（暗号化がいらない）を送り、
 * 文面は端末の service worker が出す。サーバーに置くのは通知の宛先・時刻・曜日だけ。
 */

const ALLOWED_PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^web\.push\.apple\.com$/,
  /\.notify\.windows\.com$/,
  /^push\.services\.mozilla\.com$/
];
const MAX_SUBSCRIPTIONS = 5000;
const PER_RUN_LIMIT = 30; // 無料プランの外部呼び出し上限（1回50）に余裕を残す
const SEND_WINDOW_MIN = 180;

type VapidKeys = { publicKey: string; privateJwk: JsonWebKey };

async function getVapidKeys(db: D1Database): Promise<VapidKeys> {
  const saved = await kvGet(db, 'vapid_keys');
  if (saved) return JSON.parse(saved) as VapidKeys;
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify'
  ])) as CryptoKeyPair;
  const raw = (await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer;
  const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
  const keys: VapidKeys = { publicKey: b64url(raw), privateJwk: jwk };
  await kvSet(db, 'vapid_keys', JSON.stringify(keys));
  return keys;
}

export async function vapidPublicKey(db: D1Database): Promise<string> {
  return (await getVapidKeys(db)).publicKey;
}

export function isAllowedEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    if (u.protocol !== 'https:' || endpoint.length > 800) return false;
    return ALLOWED_PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

export async function saveSubscription(
  db: D1Database,
  input: { endpoint: string; time: string; days: number[] }
): Promise<string | null> {
  if (!isAllowedEndpoint(input.endpoint)) return '通知の宛先が正しくありません。';
  if (parseHm(input.time) === null) return '時刻が正しくありません。';
  const days = Array.from(new Set(input.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort();
  if (!days.length) return '曜日を1つ以上選んでください。';
  const count = await db.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').first<{ n: number }>();
  const exists = await db
    .prepare('SELECT 1 AS x FROM push_subscriptions WHERE endpoint = ?')
    .bind(input.endpoint)
    .first<{ x: number }>();
  if (!exists && (count?.n ?? 0) >= MAX_SUBSCRIPTIONS) return 'いま新しいお知らせを受け付けられません。';
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO push_subscriptions (endpoint, remind_time, days, last_sent_date, created_at, updated_at)
       VALUES (?, ?, ?, NULL, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET remind_time = excluded.remind_time, days = excluded.days, updated_at = excluded.updated_at`
    )
    .bind(input.endpoint, input.time, days.join(','), now, now)
    .run();
  return null;
}

export async function deleteSubscription(db: D1Database, endpoint: string): Promise<void> {
  await db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(endpoint).run();
}

async function vapidAuthHeader(keys: VapidKeys, endpoint: string, subject: string): Promise<string> {
  const aud = new URL(endpoint).origin;
  const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned =
    enc({ typ: 'JWT', alg: 'ES256' }) +
    '.' +
    enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject });
  const key = await crypto.subtle.importKey('jwk', keys.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'sign'
  ]);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned));
  return 'vapid t=' + unsigned + '.' + b64url(sig) + ', k=' + keys.publicKey;
}

/** 時刻になった宛先へ中身なしのプッシュを送る（cron から呼ぶ） */
export async function sendDuePushes(db: D1Database, subject: string, now = new Date()): Promise<number> {
  const j = jstNow(now);
  let rows: { endpoint: string; remind_time: string; days: string; last_sent_date: string | null }[] = [];
  try {
    const { results } = await db
      .prepare(
        `SELECT endpoint, remind_time, days, last_sent_date FROM push_subscriptions
         WHERE last_sent_date IS NULL OR last_sent_date <> ?
         ORDER BY remind_time LIMIT 500`
      )
      .bind(j.date)
      .all<{ endpoint: string; remind_time: string; days: string; last_sent_date: string | null }>();
    rows = results ?? [];
  } catch {
    return 0;
  }
  const due = rows
    .filter((r) => {
      const t = parseHm(r.remind_time);
      if (t === null) return false;
      if (!r.days.split(',').map(Number).includes(j.weekday)) return false;
      return j.minutes >= t && j.minutes < t + SEND_WINDOW_MIN;
    })
    .slice(0, PER_RUN_LIMIT);
  if (!due.length) return 0;
  const keys = await getVapidKeys(db);
  let sent = 0;
  for (const r of due) {
    // 先に「今日は送った」にしておく（失敗してもその日は再送しない）
    await db.prepare('UPDATE push_subscriptions SET last_sent_date = ? WHERE endpoint = ?').bind(j.date, r.endpoint).run();
    try {
      const res = await fetch(r.endpoint, {
        method: 'POST',
        headers: {
          Authorization: await vapidAuthHeader(keys, r.endpoint, subject),
          TTL: String(SEND_WINDOW_MIN * 60),
          Urgency: 'high',
          'Content-Length': '0'
        }
      });
      if (res.status === 404 || res.status === 410) await deleteSubscription(db, r.endpoint);
      else if (res.ok) sent++;
    } catch {
      // 次の日にまた試す
    }
  }
  return sent;
}

