import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse
} from '@simplewebauthn/server';
import { b64url, b64urlDecode, randomToken, sha256b64 } from './kv';

/**
 * 作者用画面（/, /settings, /api/send, /api/personal/*）のパスキー。
 * 最初の端末は LINE のボットに「パスキー登録」と送って届く一回きりのリンクから作る（合言葉やパスワードは使わない）。
 */

const OWNER = '__personal__';
const SESSION_COOKIE = 'okaeri_sess';
const SESSION_DAYS = 180;
const CHALLENGE_MINUTES = 5;
const REGISTER_TOKEN_MINUTES = 15;

function minutesFromNow(m: number): string {
  return new Date(Date.now() + m * 60 * 1000).toISOString();
}

export async function hasAnyPasskey(db: D1Database): Promise<boolean> {
  try {
    const row = await db.prepare('SELECT 1 AS x FROM passkeys LIMIT 1').first<{ x: number }>();
    return !!row;
  } catch {
    return false;
  }
}

/** パスキーの表があるか（0006 未適用なら守りを有効にしない） */
export async function passkeyTablesReady(db: D1Database): Promise<boolean> {
  try {
    await db.prepare('SELECT 1 FROM auth_sessions LIMIT 1').all();
    return true;
  } catch {
    return false;
  }
}

export async function createRegisterToken(db: D1Database, lineUserId: string): Promise<string> {
  const token = randomToken(24);
  await db
    .prepare('INSERT INTO register_tokens (token_hash, line_user_id, expires_at, used) VALUES (?, ?, ?, 0)')
    .bind(await sha256b64(token), lineUserId, minutesFromNow(REGISTER_TOKEN_MINUTES))
    .run();
  return token;
}

async function checkRegisterToken(db: D1Database, token: string): Promise<string | null> {
  if (!token || token.length > 100) return null;
  const hash = await sha256b64(token);
  const row = await db
    .prepare('SELECT token_hash, expires_at, used FROM register_tokens WHERE token_hash = ?')
    .bind(hash)
    .first<{ token_hash: string; expires_at: string; used: number }>();
  if (!row || row.used || row.expires_at < new Date().toISOString()) return null;
  return hash;
}

async function saveChallenge(db: D1Database, id: string, kind: string, challenge: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO auth_challenges (id, kind, challenge, expires_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET challenge = excluded.challenge, expires_at = excluded.expires_at, kind = excluded.kind`
    )
    .bind(id, kind, challenge, minutesFromNow(CHALLENGE_MINUTES))
    .run();
}

async function takeChallenge(db: D1Database, id: string, kind: string): Promise<string | null> {
  const row = await db
    .prepare('SELECT challenge, expires_at, kind FROM auth_challenges WHERE id = ?')
    .bind(id)
    .first<{ challenge: string; expires_at: string; kind: string }>();
  await db.prepare('DELETE FROM auth_challenges WHERE id = ?').bind(id).run();
  if (!row || row.kind !== kind || row.expires_at < new Date().toISOString()) return null;
  return row.challenge;
}

export async function registrationOptions(db: D1Database, token: string, rpID: string): Promise<unknown | null> {
  const hash = await checkRegisterToken(db, token);
  if (!hash) return null;
  const { results } = await db
    .prepare('SELECT id, transports FROM passkeys WHERE owner_id = ?')
    .bind(OWNER)
    .all<{ id: string; transports: string | null }>();
  const options = await generateRegistrationOptions({
    rpName: 'おかえり連絡',
    rpID,
    userName: 'okaeri-owner',
    userDisplayName: 'おかえり連絡（自分用）',
    userID: new Uint8Array(new TextEncoder().encode(OWNER)),
    attestationType: 'none',
    excludeCredentials: (results ?? []).map((r) => ({ id: r.id })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' }
  });
  await saveChallenge(db, 'reg:' + hash, 'reg', options.challenge);
  return options;
}

export async function registrationVerify(
  db: D1Database,
  token: string,
  response: unknown,
  origin: string,
  rpID: string,
  label: string
): Promise<boolean> {
  const hash = await checkRegisterToken(db, token);
  if (!hash) return false;
  const challenge = await takeChallenge(db, 'reg:' + hash, 'reg');
  if (!challenge) return false;
  const v = await verifyRegistrationResponse({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    response: response as any,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false
  });
  if (!v.verified) return false;
  const cred = v.registrationInfo.credential;
  await db
    .prepare(
      'INSERT INTO passkeys (id, owner_id, public_key, counter, transports, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .bind(
      cred.id,
      OWNER,
      b64url(cred.publicKey),
      cred.counter,
      JSON.stringify(cred.transports ?? []),
      label.slice(0, 40),
      new Date().toISOString()
    )
    .run();
  await db.prepare('UPDATE register_tokens SET used = 1 WHERE token_hash = ?').bind(hash).run();
  return true;
}

export async function authenticationOptions(db: D1Database, rpID: string): Promise<{ id: string; options: unknown }> {
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'preferred' });
  const id = randomToken(16);
  await saveChallenge(db, 'auth:' + id, 'auth', options.challenge);
  return { id, options };
}

export async function authenticationVerify(
  db: D1Database,
  id: string,
  response: { id?: string },
  origin: string,
  rpID: string
): Promise<boolean> {
  if (!id || !response || typeof response.id !== 'string') return false;
  const challenge = await takeChallenge(db, 'auth:' + id, 'auth');
  if (!challenge) return false;
  const row = await db
    .prepare('SELECT id, public_key, counter, transports FROM passkeys WHERE id = ? AND owner_id = ?')
    .bind(response.id, OWNER)
    .first<{ id: string; public_key: string; counter: number; transports: string | null }>();
  if (!row) return false;
  const v = await verifyAuthenticationResponse({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    response: response as any,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
    credential: {
      id: row.id,
      publicKey: new Uint8Array(b64urlDecode(row.public_key)),
      counter: row.counter,
      transports: row.transports ? JSON.parse(row.transports) : undefined
    }
  });
  if (!v.verified) return false;
  await db
    .prepare('UPDATE passkeys SET counter = ?, last_used_at = ? WHERE id = ?')
    .bind(v.authenticationInfo.newCounter, new Date().toISOString(), row.id)
    .run();
  return true;
}

export async function createSessionCookie(db: D1Database): Promise<string> {
  const token = randomToken(32);
  await db
    .prepare('INSERT INTO auth_sessions (token_hash, owner_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256b64(token), OWNER, new Date().toISOString(), minutesFromNow(SESSION_DAYS * 24 * 60))
    .run();
  return (
    SESSION_COOKIE +
    '=' +
    token +
    '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' +
    SESSION_DAYS * 24 * 3600
  );
}

export function clearSessionCookie(): string {
  return SESSION_COOKIE + '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
}

function readCookie(request: Request, name: string): string {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
}

export async function hasValidSession(request: Request, db: D1Database): Promise<boolean> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || token.length > 100) return false;
  try {
    const row = await db
      .prepare('SELECT expires_at FROM auth_sessions WHERE token_hash = ?')
      .bind(await sha256b64(token))
      .first<{ expires_at: string }>();
    return !!row && row.expires_at > new Date().toISOString();
  } catch {
    return false;
  }
}

export async function endSession(request: Request, db: D1Database): Promise<void> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return;
  try {
    await db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(await sha256b64(token)).run();
  } catch {
    // 何もしない
  }
}

export async function cleanupAuth(db: D1Database): Promise<void> {
  const now = new Date().toISOString();
  try {
    await db.batch([
      db.prepare('DELETE FROM auth_challenges WHERE expires_at < ?').bind(now),
      db.prepare('DELETE FROM register_tokens WHERE expires_at < ?').bind(now),
      db.prepare('DELETE FROM auth_sessions WHERE expires_at < ?').bind(now)
    ]);
  } catch {
    // 表が無いときは何もしない
  }
}
