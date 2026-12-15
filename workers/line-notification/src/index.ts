import { getBearerToken, verifyLineIdToken } from './auth';
import { createStripeCheckoutSession, verifyStripeWebhook } from './billing';
import { buildLiffHtml } from './liff-html';
import {
  DINNER_LABELS,
  FREE_MONTHLY_SEND_LIMIT,
  FREE_PATTERN_LIMIT,
  PATTERN_PRESETS,
  PATTERNS,
  SITUATION_TITLES,
  buildMessageText,
  normalizeDinnerKey,
  normalizeNotifyStyle,
  buildLineMessages,
  categoryFor,
  resolveMessageMode,
  type MessageMode
} from './message-builder';
import { ABOUT_HTML } from './about-html';
import { PRIVACY_HTML } from './privacy-html';
import { SHARE_HTML } from './share-html';
import { APP_HTML, APP_ICON_SVG, APP_MANIFEST, APP_SW_JS, buildAppHtml } from './app-html';
import { buildSendPageHtml, DEMO_HTML, PAGE_HTML } from './page-html';
import {
  createHostedInstance,
  getHostedInstance,
  hostedOwnerId,
  linePushWithToken,
  unlockHostedCredentials,
  verifyLineToken
} from './hosted';
import {
  PERSONAL_OWNER_ID,
  applyPatternPreset,
  ensureDefaultPatterns,
  getDestinations,
  getMonthlySendCount,
  getPersonalPatterns,
  getPrimaryDestination,
  getTimePatterns,
  getUser,
  incrementMonthlySendCount,
  limitPatternsForPlan,
  replacePersonalPatterns,
  setUserPlan,
  upsertPrimaryGroupDestination,
  upsertUser
} from './tenant';
import { buildChartMessage, type ChartLogRow } from './log-chart';
import { jstNow, kvGet, kvSet, parseHm } from './kv';
import { LOGIN_HTML } from './login-html';
import {
  authenticationOptions,
  authenticationVerify,
  cleanupAuth,
  clearSessionCookie,
  createRegisterToken,
  createSessionCookie,
  endSession,
  hasValidSession,
  registrationOptions,
  registrationVerify
} from './passkey';
import { deleteSubscription, saveSubscription, sendDuePushes, vapidPublicKey } from './webpush';
import {
  BOTS_SCHEMA,
  BOT_ID_RE,
  botOwnerId,
  claimBot,
  createBot,
  deleteBot,
  getBot,
  hasDataKey,
  listReminderBots,
  newClaimCode,
  setBotDestination,
  touchBotWebhook,
  unlockBot,
  type BotRow
} from './bots';
import { START_HTML } from './start-html';
import {
  appCategory,
  appFromLegacy,
  buildAppText,
  getAppSettings,
  normalizeAppSettings,
  saveAppSettings,
  type AppSettings
} from './app-settings';
import {
  getOwnerSettings,
  notifyStyleChoices,
  styleCategories,
  saveOwnerSettings,
  situationTitles,
  type OwnerSettings
} from './owner-settings';

export interface Env {
  DB: D1Database;
  LINE_CHANNEL_ACCESS_TOKEN: string;
  LINE_TO_ID: string;
  LINE_CHANNEL_SECRET?: string;
  LIFF_ID?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_PRICE_ID?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  /** LINE でログ・グラフを見てよい人の userId（カンマ区切り・任意）。未設定なら家族グループのメンバーだけ */
  LOG_VIEWER_IDS?: string;
  /** 利用者のボットの鍵を暗号化する鍵（32文字以上の文字列）。未設定なら新しい利用者は受け付けない */
  DATA_KEY?: string;
}

type LogRow = {
  created_at: string;
  status: string;
  to_id: string;
  pattern_id: string | null;
  pattern_label: string | null;
  arrival: string | null;
  dinner_key: string | null;
  dinner_label: string | null;
  has_schedule: number;
  schedule_time: string | null;
  schedule_detail: string | null;
  sent_text: string | null;
  error_message: string | null;
  message_mode: string | null;
};

/** 0006 の表は実行時にも用意する（Actions のマイグレーションが動かなくても守りが効くように） */
const SCHEMA_0006 = [
  `CREATE TABLE IF NOT EXISTS app_kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, public_key TEXT NOT NULL, counter INTEGER NOT NULL DEFAULT 0, transports TEXT, label TEXT, created_at TEXT NOT NULL, last_used_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS auth_sessions (token_hash TEXT PRIMARY KEY, owner_id TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS auth_challenges (id TEXT PRIMARY KEY, kind TEXT NOT NULL, challenge TEXT NOT NULL, expires_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS register_tokens (token_hash TEXT PRIMARY KEY, line_user_id TEXT NOT NULL, expires_at TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (endpoint TEXT PRIMARY KEY, remind_time TEXT NOT NULL, days TEXT NOT NULL, last_sent_date TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS owner_settings (owner_id TEXT PRIMARY KEY, settings_json TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  // 0003・0004 も本番に入っていなかったため、ここで用意する（2026-12-08）
  `CREATE TABLE IF NOT EXISTS users (line_user_id TEXT PRIMARY KEY, display_name TEXT, plan TEXT NOT NULL DEFAULT 'free', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS destinations (id INTEGER PRIMARY KEY AUTOINCREMENT, user_line_id TEXT NOT NULL, type TEXT NOT NULL, line_id TEXT NOT NULL, label TEXT, is_primary INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_destinations_user ON destinations (user_line_id)`,
  `CREATE TABLE IF NOT EXISTS time_patterns (id INTEGER PRIMARY KEY AUTOINCREMENT, user_line_id TEXT NOT NULL, sort_order INTEGER NOT NULL, label TEXT NOT NULL, arrival_text TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_time_patterns_user ON time_patterns (user_line_id)`,
  `CREATE TABLE IF NOT EXISTS usage_monthly (user_line_id TEXT NOT NULL, year_month TEXT NOT NULL, send_count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_line_id, year_month))`,
  ...BOTS_SCHEMA,
  `CREATE TABLE IF NOT EXISTS hosted_instances (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, label TEXT, bot_name TEXT, token_iv TEXT NOT NULL, token_ct TEXT NOT NULL, to_id_iv TEXT NOT NULL, to_id_ct TEXT NOT NULL, access_key_hash TEXT NOT NULL)`
];

/** 列の追加（すでにあれば何もしない） */
const COLUMN_ADDS: [string, string, string][] = [
  ['notification_log', 'message_mode', 'TEXT'],
  ['notification_log', 'owner_id', 'TEXT']
];
let schemaReady = false;
let schemaError = '';
async function ensureSchema(env: Env): Promise<void> {
  if (schemaReady) return;
  const errors: string[] = [];
  for (const sql of SCHEMA_0006) {
    try {
      await env.DB.prepare(sql).run();
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  for (const [table, col, type] of COLUMN_ADDS) {
    try {
      const { results } = await env.DB.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
      if (results && results.length && !results.some((r) => r.name === col)) {
        await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`).run();
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  schemaError = errors.join(' / ');
  schemaReady = errors.length === 0;
}

/** 状態の確認（秘密は出さない）。スマホで開いて、つながり具合を見るため */
async function handleHealth(env: Env): Promise<Response> {
  const toId = String(env.LINE_TO_ID || '');
  const check = async (sql: string) => {
    try {
      await env.DB.prepare(sql).first();
      return 'ok';
    } catch (err) {
      return 'NG: ' + (err instanceof Error ? err.message : String(err)).slice(0, 120);
    }
  };
  let lastWebhook = '';
  let lastWebhookError = '';
  try {
    lastWebhook = (await kvGet(env.DB, 'last_webhook_at')) || 'まだ届いていません';
    lastWebhookError = (await kvGet(env.DB, 'last_webhook_error')) || 'なし';
  } catch {
    // 表が無いとき
  }
  return jsonResponse({
    ok: true,
    worker: 'ok',
    lineToken: env.LINE_CHANNEL_ACCESS_TOKEN ? 'あり' : 'なし',
    lineSecret: env.LINE_CHANNEL_SECRET ? 'あり（署名を確認する）' : 'なし（署名を確認しない）',
    sendTo: toId.startsWith('C') ? 'グループ' : toId.startsWith('U') ? '個人' : toId.startsWith('R') ? '複数人トーク' : '未設定',
    logViewerIds: env.LOG_VIEWER_IDS ? 'あり' : 'なし',
    ownerRegistered: (await kvGet(env.DB, OWNER_LINE_KEY)) ? 'はい' : 'まだ',
    lastWebhook,
    lastWebhookError,
    schemaError: schemaError || 'なし',
    tables: {
      app_kv: await check('SELECT 1 FROM app_kv LIMIT 1'),
      passkeys: await check('SELECT 1 FROM passkeys LIMIT 1'),
      register_tokens: await check('SELECT 1 FROM register_tokens LIMIT 1'),
      owner_settings: await check('SELECT 1 FROM owner_settings LIMIT 1'),
      notification_log_owner: await check('SELECT owner_id, message_mode FROM notification_log LIMIT 1'),
      time_patterns: await check('SELECT 1 FROM time_patterns LIMIT 1'),
      hosted_instances: await check('SELECT 1 FROM hosted_instances LIMIT 1')
    }
  });
}

const OWNER_LINE_KEY = 'owner_line_user_id';
const PUBLIC_ORIGIN = 'https://line-notification-home.ymd-hude.workers.dev';

/** 送信・LINE のボタン・ログ・定時のお知らせを、自分用と利用者のボットで共通に扱うための入れ物 */
type OwnerCtx = {
  ownerId: string;
  token: string;
  toId: string;
  logViewerIds: string[];
  base: string; // 画面の場所（自分用は ''、利用者は '/b/<id>'）
  isPersonal: boolean;
  getOwnerLine(): Promise<string | null>;
  setOwnerLine(id: string): Promise<void>;
};

function personalCtx(env: Env): OwnerCtx {
  return {
    ownerId: PERSONAL_OWNER_ID,
    token: env.LINE_CHANNEL_ACCESS_TOKEN || '',
    toId: env.LINE_TO_ID || '',
    logViewerIds: String(env.LOG_VIEWER_IDS || '')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean),
    base: '',
    isPersonal: true,
    getOwnerLine: () => kvGet(env.DB, OWNER_LINE_KEY),
    setOwnerLine: (id) => kvSet(env.DB, OWNER_LINE_KEY, id)
  };
}

async function botCtx(env: Env, row: BotRow): Promise<OwnerCtx | null> {
  const secrets = await unlockBot(row, env.DATA_KEY);
  if (!secrets) return null;
  return {
    ownerId: botOwnerId(row.id),
    token: secrets.token,
    toId: row.to_id || '',
    logViewerIds: [],
    base: '/b/' + row.id,
    isPersonal: false,
    getOwnerLine: async () => row.owner_line_id,
    setOwnerLine: async () => {
      // 利用者のボットの持ち主は「はじめる ＋ 合言葉」でだけ決まる
    }
  };
}

function isValidOwnerId(o: string): boolean {
  return o === PERSONAL_OWNER_ID || (o.startsWith('bot:') && BOT_ID_RE.test(o.slice(4)));
}

/** 持ち主用の画面と API はパスキーのログインが必要 */
async function requireOwner(
  request: Request,
  env: Env,
  url: URL,
  kind: 'page' | 'api',
  ownerId: string = PERSONAL_OWNER_ID
): Promise<Response | null> {
  if (await hasValidSession(request, env.DB, ownerId)) return null;
  if (kind === 'api') return jsonResponse({ ok: false, error: 'ログインが必要です。画面を開き直してパスキーでログインしてください。' }, 401);
  return new Response(null, {
    status: 302,
    headers: { Location: '/login?next=' + encodeURIComponent(url.pathname) }
  });
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduled(env));
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    await ensureSchema(env);

    if (request.method === 'GET' && url.pathname === '/health') {
      return handleHealth(env);
    }
    // ---- パスキー ----
    if (request.method === 'GET' && url.pathname === '/login') {
      return htmlResponse(LOGIN_HTML);
    }
    if (request.method === 'GET' && url.pathname === '/logout') {
      const o = String(url.searchParams.get('o') || PERSONAL_OWNER_ID);
      const owner = isValidOwnerId(o) ? o : PERSONAL_OWNER_ID;
      await endSession(request, env.DB, owner);
      return new Response(null, { status: 302, headers: { Location: '/login', 'Set-Cookie': clearSessionCookie(owner) } });
    }
    // ---- 利用者が自分のボットをつなぐ ----
    if (request.method === 'GET' && (url.pathname === '/start' || url.pathname === '/m' || url.pathname === '/m/setup')) {
      return htmlResponse(START_HTML);
    }
    if (request.method === 'GET' && url.pathname === '/api/start/status') {
      return jsonResponse({ ok: true, accepting: await hasDataKey(env.DATA_KEY) });
    }
    if (request.method === 'POST' && url.pathname === '/api/start/register') {
      return handleStartRegister(request, env);
    }
    {
      const hook = url.pathname.match(/^\/hook\/([A-Za-z0-9_-]{10,24})$/);
      if (request.method === 'POST' && hook) return handleBotWebhook(request, env, hook[1]!);
    }
    {
      const m = url.pathname.match(/^\/b\/([A-Za-z0-9_-]{10,24})(\/.*)?$/);
      if (m) return handleBotRoutes(request, env, url, m[1]!, m[2] || '/');
    }
    if (request.method === 'POST' && url.pathname.startsWith('/api/passkey/')) {
      return handlePasskeyApi(request, env, url);
    }
    // ---- /app のお知らせ ----
    if (request.method === 'GET' && url.pathname === '/api/push/key') {
      return jsonResponse({ ok: true, publicKey: await vapidPublicKey(env.DB) });
    }
    if (request.method === 'POST' && (url.pathname === '/api/push/subscribe' || url.pathname === '/api/push/unsubscribe')) {
      return handlePushApi(request, env, url.pathname.endsWith('unsubscribe'));
    }
    // ---- 作者用の画面と API はログインが必要 ----
    {
      const p = url.pathname;
      const ownerPage = request.method === 'GET' && (p === '/' || p === '/settings' || p === '/old');
      const ownerApi =
        p.startsWith('/api/personal/') ||
        p === '/api/send-app' ||
        ((p === '/api/send' || p === '/api/patterns') && !request.headers.get('authorization'));
      if (ownerPage || ownerApi) {
        const blocked = await requireOwner(request, env, url, ownerPage ? 'page' : 'api');
        if (blocked) return blocked;
      }
    }

    if (request.method === 'GET' && url.pathname === '/') {
      // LINE 版も専用アプリと同じ画面（送り方だけ違う）
      return htmlResponse(buildAppHtml({ mode: 'line', api: '', ownerId: PERSONAL_OWNER_ID }));
    }
    if (request.method === 'GET' && url.pathname === '/old') {
      return htmlResponse(PAGE_HTML);
    }
    if (url.pathname === '/api/personal/app' || url.pathname === '/api/personal/logs' || url.pathname === '/api/send-app') {
      const r = await handleAppApi(request, env, PERSONAL_OWNER_ID, url.pathname, async () => personalCtx(env));
      if (r) return r;
    }
    if (request.method === 'GET' && (url.pathname === '/app' || url.pathname === '/app/')) {
      return htmlResponse(APP_HTML);
    }
    if (request.method === 'GET' && url.pathname === '/app-sw.js') {
      return new Response(APP_SW_JS, {
        headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }
      });
    }
    if (request.method === 'GET' && url.pathname === '/app.webmanifest') {
      return new Response(APP_MANIFEST, { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } });
    }
    if (request.method === 'GET' && url.pathname === '/app-icon.svg') {
      return new Response(APP_ICON_SVG, {
        headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' }
      });
    }
    if (request.method === 'GET' && url.pathname === '/demo') {
      return htmlResponse(DEMO_HTML);
    }
    if (request.method === 'GET' && url.pathname === '/about') {
      return htmlResponse(ABOUT_HTML);
    }
    if (request.method === 'GET' && url.pathname === '/share') {
      return htmlResponse(SHARE_HTML);
    }
    {
      const hostedPage = url.pathname.match(/^\/m\/([A-Za-z0-9_-]{6,20})$/);
      if (request.method === 'GET' && hostedPage) {
        return htmlResponse(buildSendPageHtml({ hostedId: hostedPage[1] }));
      }
    }
    if (request.method === 'POST' && url.pathname === '/api/hosted/register') {
      return handleHostedRegister(request, env, url.origin);
    }
    {
      const hostedPatterns = url.pathname.match(/^\/api\/hosted\/([A-Za-z0-9_-]{6,20})\/patterns$/);
      if (request.method === 'GET' && hostedPatterns) {
        return handleHostedPatterns(request, env, hostedPatterns[1]!);
      }
    }
    {
      const hostedSend = url.pathname.match(/^\/api\/hosted\/([A-Za-z0-9_-]{6,20})\/send$/);
      if (request.method === 'POST' && hostedSend) {
        return handleHostedSend(request, env, hostedSend[1]!);
      }
    }
    if (request.method === 'GET' && url.pathname === '/settings') {
      return new Response(null, { status: 302, headers: { Location: '/?tab=set' } });
    }
    if (request.method === 'GET' && url.pathname === '/privacy') {
      return htmlResponse(PRIVACY_HTML);
    }
    if (request.method === 'GET' && url.pathname === '/liff') {
      return htmlResponse(buildLiffHtml(env.LIFF_ID ?? ''));
    }
    if (request.method === 'GET' && url.pathname === '/manifest.json') {
      return jsonResponse({
        // 友だち向けの /app と見分けられるよう、名前を変える（同じ名前だとホーム画面で区別できない）
        id: '/',
        name: 'おかえり連絡 LINE版（自分用）',
        short_name: '帰宅LINE',
        start_url: '/',
        scope: '/',
        icons: [{ src: '/app-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
        display: 'standalone',
        background_color: '#f8f9fa',
        theme_color: '#198754',
        lang: 'ja'
      });
    }

    if (request.method === 'GET' && url.pathname === '/api/patterns') {
      return handleGetPatterns(request, env);
    }
    if (request.method === 'GET' && url.pathname === '/api/personal/patterns') {
      return handleGetPersonalPatterns(env);
    }
    if (request.method === 'PUT' && url.pathname === '/api/personal/patterns') {
      return handlePutPersonalPatterns(request, env);
    }
    if (request.method === 'GET' && url.pathname === '/api/personal/settings') {
      return handleGetPersonalSettings(env);
    }
    if (request.method === 'PUT' && url.pathname === '/api/personal/settings') {
      return handlePutPersonalSettings(request, env);
    }
    if (request.method === 'POST' && url.pathname === '/api/auth/liff') {
      return handleLiffAuth(request, env);
    }
    if (request.method === 'GET' && url.pathname === '/api/settings') {
      return handleGetSettings(request, env);
    }
    if (request.method === 'PUT' && url.pathname === '/api/settings') {
      return handlePutSettings(request, env);
    }
    if (request.method === 'POST' && url.pathname === '/api/send') {
      return handleSend(request, env);
    }
    if (request.method === 'POST' && url.pathname === '/api/billing/checkout') {
      return handleBillingCheckout(request, env);
    }
    if (request.method === 'POST' && url.pathname === '/webhook/stripe') {
      return handleStripeWebhook(request, env);
    }
    if (request.method === 'POST' && url.pathname === '/webhook') {
      return handleWebhook(request, env);
    }

    return new Response('Not Found', { status: 404 });
  }
};

async function handlePasskeyApi(request: Request, env: Env, url: URL): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // 空でもよい
  }
  const rpID = url.hostname;
  const origin = url.origin;
  try {
    if (url.pathname === '/api/passkey/register/options') {
      const options = await registrationOptions(env.DB, String(body.t || ''), rpID, async (ownerId) => {
        if (ownerId === PERSONAL_OWNER_ID) return 'おかえり連絡（自分用）';
        const row = await getBot(env.DB, ownerId.slice(4));
        return 'おかえり連絡（' + (row?.bot_name || 'ボット') + '）';
      });
      if (!options) return jsonResponse({ ok: false, error: 'リンクの期限が切れているか、使用済みです。' }, 400);
      return jsonResponse({ ok: true, options });
    }
    if (url.pathname === '/api/passkey/register/verify') {
      const owner = await registrationVerify(env.DB, String(body.t || ''), body.response, origin, rpID, String(body.label || ''));
      if (!owner) return jsonResponse({ ok: false, error: 'パスキーを作れませんでした。' }, 400);
      return jsonResponse({ ok: true, home: ownerHome(owner) }, 200, { 'Set-Cookie': await createSessionCookie(env.DB, owner) });
    }
    if (url.pathname === '/api/passkey/login/options') {
      const out = await authenticationOptions(env.DB, rpID);
      return jsonResponse({ ok: true, id: out.id, options: out.options });
    }
    if (url.pathname === '/api/passkey/login/verify') {
      const owner = await authenticationVerify(env.DB, String(body.id || ''), body.response as { id?: string }, origin, rpID);
      if (!owner) return jsonResponse({ ok: false, error: 'ログインできませんでした。この端末にパスキーがない場合は、LINE で「パスキー登録」と送ってください。' }, 401);
      return jsonResponse({ ok: true, home: ownerHome(owner) }, 200, { 'Set-Cookie': await createSessionCookie(env.DB, owner) });
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: err instanceof Error ? err.message : String(err) }, 400);
  }
  return jsonResponse({ ok: false, error: 'not found' }, 404);
}

function ownerHome(ownerId: string): string {
  return ownerId.startsWith('bot:') ? '/b/' + ownerId.slice(4) : '/';
}

async function handlePushApi(request: Request, env: Env, unsubscribe: boolean): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }
  const endpoint = String(body.endpoint || '');
  if (unsubscribe) {
    await deleteSubscription(env.DB, endpoint);
    return jsonResponse({ ok: true });
  }
  const days = Array.isArray(body.days) ? body.days.map((d) => Number(d)) : [];
  const err = await saveSubscription(env.DB, { endpoint, time: String(body.time || ''), days });
  if (err) return jsonResponse({ ok: false, error: err }, 400);
  return jsonResponse({ ok: true });
}

async function runScheduled(env: Env): Promise<void> {
  await ensureSchema(env);
  await cleanupAuth(env.DB);
  try {
    await sendOwnerReminder(env, personalCtx(env));
  } catch {
    // 次の回に任せる
  }
  for (const row of await listReminderBots(env.DB)) {
    try {
      const ctx = await botCtx(env, row);
      if (ctx) await sendOwnerReminder(env, ctx);
    } catch {
      // 1つの失敗で他を止めない
    }
  }
  try {
    await sendDuePushes(env.DB, 'https://line-notification-home.ymd-hude.workers.dev');
  } catch {
    // 次の回に任せる
  }
}

/** 定時に、持ち主の LINE へ「何時に帰る？」をボタン付きで送る（1日1回） */
async function sendOwnerReminder(env: Env, ctx: OwnerCtx, now = new Date()): Promise<void> {
  const token = ctx.token;
  if (!token) return;
  const settings = await getOwnerSettings(env.DB, ctx.ownerId);
  const r = settings.reminder;
  if (!r.enabled) return;
  const t = parseHm(r.time);
  const j = jstNow(now);
  if (t === null || !r.days.includes(j.weekday)) return;
  if (j.minutes < t || j.minutes >= t + 120) return;
  const lastKey = ctx.isPersonal ? 'owner_reminder_last' : 'reminder_last_' + ctx.ownerId;
  if ((await kvGet(env.DB, lastKey)) === j.date) return;
  const ownerLineId = await ctx.getOwnerLine();
  if (!ownerLineId) return;
  await kvSet(env.DB, lastKey, j.date);
  const app = await loadAppSettings(env, ctx.ownerId);
  await linePush(ownerLineId, [arrivalQuestion(app, 'おつかれさまです。今日は何時ごろ帰りますか？')], token);
}

function arrivalQuestion(app: AppSettings, text: string): unknown {
  const items = app.arrivals.slice(0, 12).map((p, i) => ({
    type: 'action',
    action: {
      type: 'postback',
      label: p.text.slice(0, 20),
      data: 'kitaku|a|' + i,
      displayText: p.text + 'に帰る'
    }
  }));
  items.push({
    type: 'action',
    action: { type: 'postback', label: '今日は送らない', data: 'kitaku|skip', displayText: '今日は送らない' }
  });
  return { type: 'text', text, quickReply: { items } };
}

/** 「パスキー登録」「帰る」と、ボタン（postback）の処理。持ち主だけ */
async function handleOwnerCommand(event: unknown, ctx: OwnerCtx, env: Env): Promise<boolean> {
  const token = ctx.token;
  const ev = event as {
    type?: string;
    source?: { type?: string; userId?: string };
    message?: { type?: string; text?: string };
    postback?: { data?: string };
    replyToken?: string;
  };
  if (!ev.source || ev.source.type !== 'user' || !ev.source.userId || !ev.replyToken) return false;
  const userId = ev.source.userId;
  const text = ev.type === 'message' && ev.message?.type === 'text' ? String(ev.message.text || '').replace(/\s+/g, '') : '';
  const data = ev.type === 'postback' ? String(ev.postback?.data || '') : '';
  const isRegister = text === 'パスキー登録' || text === 'パスキー' || text === 'ログイン';
  const isGoHome = text === '帰る' || text === 'かえる' || text === '帰宅' || text === '帰ります';
  if (!isRegister && !isGoHome && !data.startsWith('kitaku|')) return false;

  const reply = (messages: unknown[]) => lineReplyMessages(ev.replyToken!, messages, token);
  let owner = await ctx.getOwnerLine();

  if (isRegister) {
    if (!owner && ctx.isPersonal) {
      // 自分用だけ: 最初の1人が家族グループのメンバーなら持ち主になれる
      if (!(await canViewLogs(userId, ctx))) {
        await reply([{ type: 'text', text: 'この操作は持ち主だけができます。' }]);
        return true;
      }
      await ctx.setOwnerLine(userId);
      owner = userId;
    }
    if (owner !== userId) {
      await reply([{ type: 'text', text: 'この操作は持ち主だけができます。' }]);
      return true;
    }
    const t = await createRegisterToken(env.DB, userId, ctx.ownerId);
    const base = PUBLIC_ORIGIN;
    await reply([
      {
        type: 'text',
        text:
          '🔑 パスキーを作るリンクです（15分・1回だけ）。\nパスキーを作りたい端末（スマホ・PC）のブラウザで開いてください。PCで使うときは、このリンクをPCに送ってから開きます。\n' +
          base +
          '/login?t=' +
          encodeURIComponent(t)
      }
    ]);
    return true;
  }

  if (!owner || owner !== userId) {
    if (isGoHome) return false; // 持ち主以外の「帰る」は無視
    await reply([{ type: 'text', text: 'このボタンは持ち主だけが使えます。' }]);
    return true;
  }

  const app = await loadAppSettings(env, ctx.ownerId);
  if (isGoHome) {
    await reply([arrivalQuestion(app, '何時ごろ帰りますか？')]);
    return true;
  }
  const parts = data.split('|');
  if (parts[1] === 'skip') {
    await reply([{ type: 'text', text: '了解です。今日は送りません。送るときは「帰る」と送ってください。' }]);
    return true;
  }
  if (parts[1] === 'a') {
    const i = Number(parts[2]);
    const p = app.arrivals[i];
    if (!p) {
      await reply([{ type: 'text', text: '時間の候補が変わりました。もう一度「帰る」と送ってください。' }]);
      return true;
    }
    await reply([
      {
        type: 'text',
        text: '🕒 ' + p.text + '。夕飯はどうしますか？',
        quickReply: {
          items: app.dinners.slice(0, 12).map((d, k) => ({
            type: 'action',
            action: {
              type: 'postback',
              label: d.chip.slice(0, 20),
              data: 'kitaku|d|' + i + '|' + k,
              displayText: d.chip
            }
          }))
        }
      }
    ]);
    return true;
  }
  if (parts[1] === 'd') {
    // 古いボタン（home / none）にも対応する
    let din = Number(parts[3]);
    if (parts[3] === 'home' || parts[3] === 'none') {
      const want = parts[3] === 'home';
      din = Math.max(0, app.dinners.findIndex((d) => d.home === want));
    }
    const sit = Math.max(0, app.situations.findIndex((x) => !x.plan));
    const result = await sendAppMessage(env, ctx, { sit, arr: Number(parts[2]), din, plan: '' });
    await reply([
      {
        type: 'text',
        text: result.ok ? '✅ 家族に送りました\n———\n' + result.text : '⚠️ 送れませんでした: ' + result.error
      }
    ]);
    return true;
  }
  return false;
}

/** 作者個人の送信（画面と LINE のボタンの両方から使う） */
async function sendPersonalMessage(
  env: Env,
  ctx: OwnerCtx,
  input: {
    patternIndex: number;
    dinnerKey: string;
    situationKey: string;
    hasSchedule: boolean;
    scheduleTime: string;
    scheduleDetail: string;
    notifyStyle: string;
  }
): Promise<{ ok: true; text: string; styleUsed: string } | { ok: false; error: string; status: number }> {
  const token = ctx.token;
  const toId = ctx.toId;
  if (!token) return { ok: false, error: 'LINE のトークンが未設定です。', status: 500 };
  if (!toId) {
    return { ok: false, error: '送り先がまだ決まっていません。ボットを家族の LINE グループに招待してください。', status: 400 };
  }
  const custom = await getOwnerSettings(env.DB, ctx.ownerId);
  const patterns = await getPersonalPatterns(env.DB, ctx.ownerId);
  const pattern = patterns[input.patternIndex];
  if (!Number.isInteger(input.patternIndex) || !pattern) return { ok: false, error: '到着パターンが不正です。', status: 400 };
  if (!Object.prototype.hasOwnProperty.call(DINNER_LABELS, input.dinnerKey)) {
    return { ok: false, error: '夕飯オプションが不正です。', status: 400 };
  }
  if (!Object.prototype.hasOwnProperty.call(SITUATION_TITLES, input.situationKey)) {
    return { ok: false, error: '状態の選択が不正です。', status: 400 };
  }
  if (input.hasSchedule && input.situationKey !== 'none') {
    return { ok: false, error: '予定ありのときは状態を選べません。予定の内容に書いてください。', status: 400 };
  }
  if (input.hasSchedule && !input.scheduleTime) return { ok: false, error: '予想帰宅時間を選択してください。', status: 400 };
  if (input.hasSchedule && !input.scheduleDetail) return { ok: false, error: '予定の内容を入力してください。', status: 400 };
  const dinnerKey = normalizeDinnerKey(input.dinnerKey);
  const dinnerLine = custom.dinner[dinnerKey].text;
  const messageMode = resolveMessageMode(input.hasSchedule);
  const text = buildMessageText({
    messageMode,
    arrival: pattern.arrival,
    dinnerLine,
    scheduleTime: input.scheduleTime,
    scheduleDetail: input.scheduleDetail,
    situationKey: input.situationKey,
    titles: situationTitles(custom)
  });
  const { messages, styleUsed } = buildLineMessages(
    text,
    normalizeNotifyStyle(input.notifyStyle),
    categoryFor({
      situationKey: input.situationKey,
      hasSchedule: input.hasSchedule,
      patternIndex: input.patternIndex,
      patternLabel: pattern.label
    }),
    custom.categoryStyles
  );
  const lineRes = await linePush(toId, messages, token);
  const logBase = {
    ownerId: ctx.ownerId,
    toId,
    patternId: pattern.id,
    patternLabel: pattern.label,
    arrival: pattern.arrival,
    dinnerKey,
    dinnerLabel: dinnerLine,
    hasSchedule: input.hasSchedule,
    scheduleTime: input.scheduleTime,
    scheduleDetail: input.scheduleDetail,
    sentText: text + '\n[style:' + styleUsed + ']',
    messageMode
  };
  if (lineRes.ok) {
    await appendLog(env, { status: 'SUCCESS', ...logBase, errorMessage: '' });
    return { ok: true, text, styleUsed };
  }
  const errMsg = `LINE API エラー (${lineRes.status}): ${lineRes.body}`;
  await appendLog(env, { status: 'FAILED', ...logBase, errorMessage: errMsg });
  return { ok: false, error: errMsg, status: 502 };
}

// ================= 専用アプリと同じ画面の LINE 版 =================

async function loadAppSettings(env: Env, ownerId: string): Promise<AppSettings> {
  return getAppSettings(env.DB, ownerId, async () =>
    appFromLegacy(await getPersonalPatterns(env.DB, ownerId), await getOwnerSettings(env.DB, ownerId))
  );
}

/** LINE 版（自分用・各自のボット）の画面が使う API。持ち主の確認は呼ぶ側で済ませる */
async function handleAppApi(
  request: Request,
  env: Env,
  ownerId: string,
  path: string,
  getCtx: () => Promise<OwnerCtx | null>
): Promise<Response | null> {
  if (path === '/api/personal/app' && request.method === 'GET') {
    const custom = await getOwnerSettings(env.DB, ownerId);
    return jsonResponse({
      ok: true,
      settings: await loadAppSettings(env, ownerId),
      reminder: custom.reminder,
      defaultStyle: custom.defaultStyle,
      categoryStyles: custom.categoryStyles,
      styles: notifyStyleChoices(),
      categories: styleCategories()
    });
  }
  if (path === '/api/personal/app' && request.method === 'PUT') {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
    }
    let settings: AppSettings | undefined;
    if (body.settings) {
      settings = normalizeAppSettings(body.settings);
      await saveAppSettings(env.DB, ownerId, settings);
    }
    if (body.reminder || body.categoryStyles || body.defaultStyle) {
      const custom = await getOwnerSettings(env.DB, ownerId);
      await saveOwnerSettings(env.DB, ownerId, {
        ...custom,
        ...(body.reminder ? { reminder: body.reminder } : {}),
        ...(body.categoryStyles ? { categoryStyles: { ...custom.categoryStyles, ...(body.categoryStyles as object) } } : {}),
        ...(body.defaultStyle ? { defaultStyle: body.defaultStyle } : {})
      });
    }
    return jsonResponse({ ok: true, settings: settings ?? (await loadAppSettings(env, ownerId)) });
  }
  if (path === '/api/personal/logs' && request.method === 'GET') {
    const days = Math.max(1, Math.min(400, Number(new URL(request.url).searchParams.get('days') || '120') || 120));
    const rows = await getLogsSinceDays(env, days, ownerId);
    return jsonResponse({
      ok: true,
      logs: rows
        .filter((r) => r.status === 'SUCCESS')
        .map((r) => ({
          at: r.created_at,
          via: 'LINE（自動）',
          situation: String(r.sent_text || '').split('\n')[0] || '',
          arrival: r.arrival || '',
          dinner: r.dinner_label || '',
          home: r.dinner_key === 'home',
          text: String(r.sent_text || '').replace(/\n\[style:[^\]]*\]$/, '')
        }))
    });
  }
  if (path === '/api/send-app' && request.method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
    }
    const ctx = await getCtx();
    if (!ctx) return jsonResponse({ ok: false, error: 'いまは送れません（管理者の設定待ち）。' }, 503);
    const r = await sendAppMessage(env, ctx, {
      sit: Number(body.sit),
      arr: Number(body.arr),
      din: Number(body.din),
      plan: String(body.plan ?? '')
    });
    if (r.ok) return jsonResponse({ ok: true, text: r.text, notifyStyle: r.styleUsed });
    return jsonResponse({ ok: false, error: r.error }, r.status);
  }
  return null;
}

/** LINE 版の送信（画面からも、定時の LINE ボタンからも） */
async function sendAppMessage(
  env: Env,
  ctx: OwnerCtx,
  input: { sit: number; arr: number; din: number; plan: string }
): Promise<{ ok: true; text: string; styleUsed: string } | { ok: false; error: string; status: number }> {
  if (!ctx.token) return { ok: false, error: 'LINE のトークンが未設定です。', status: 500 };
  if (!ctx.toId) {
    return { ok: false, error: '送り先がまだ決まっていません。ボットを家族の LINE グループに招待してください。', status: 400 };
  }
  const s = await loadAppSettings(env, ctx.ownerId);
  const ok = (n: number, len: number) => Number.isInteger(n) && n >= 0 && n < len;
  if (!ok(input.sit, s.situations.length) || !ok(input.arr, s.arrivals.length) || !ok(input.din, s.dinners.length)) {
    return { ok: false, error: 'ボタンの内容が変わりました。画面を開き直してください。', status: 400 };
  }
  const si = s.situations[input.sit]!;
  const ar = s.arrivals[input.arr]!;
  const di = s.dinners[input.din]!;
  if (si.plan && !input.plan.trim()) return { ok: false, error: '予定の内容を入れてください。', status: 400 };
  const custom = await getOwnerSettings(env.DB, ctx.ownerId);
  const text = buildAppText(s, input.sit, input.arr, input.din, input.plan);
  const { messages, styleUsed } = buildLineMessages(
    text,
    custom.defaultStyle,
    appCategory(s, input.sit, input.arr),
    custom.categoryStyles
  );
  const lineRes = await linePush(ctx.toId, messages, ctx.token);
  const logBase = {
    ownerId: ctx.ownerId,
    toId: ctx.toId,
    patternId: 'app:' + input.arr,
    patternLabel: ar.memo,
    arrival: ar.text,
    dinnerKey: di.home ? 'home' : 'none',
    dinnerLabel: di.text,
    hasSchedule: !!si.plan,
    scheduleTime: '',
    scheduleDetail: si.plan ? input.plan.trim().slice(0, 40) : '',
    sentText: text + '\n[style:' + styleUsed + ']',
    messageMode: resolveMessageMode(!!si.plan)
  };
  if (lineRes.ok) {
    await appendLog(env, { status: 'SUCCESS', ...logBase, errorMessage: '' });
    return { ok: true, text, styleUsed };
  }
  const errMsg = `LINE API エラー (${lineRes.status}): ${lineRes.body}`;
  await appendLog(env, { status: 'FAILED', ...logBase, errorMessage: errMsg });
  return { ok: false, error: errMsg, status: 502 };
}

// ================= 利用者のボット =================

async function handleStartRegister(request: Request, env: Env): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }
  const r = await createBot(env.DB, env.DATA_KEY, { token: String(body.token || ''), secret: String(body.secret || '') });
  if (!r.ok) return jsonResponse({ ok: false, error: r.error }, r.status);
  return jsonResponse({
    ok: true,
    id: r.id,
    botName: r.botName,
    code: r.code,
    webhookUrl: PUBLIC_ORIGIN + '/hook/' + r.id
  });
}

/** 利用者のボットの Webhook。署名はそのボットのチャネルシークレットで必ず確かめる */
async function handleBotWebhook(request: Request, env: Env, id: string): Promise<Response> {
  const row = await getBot(env.DB, id);
  if (!row) return new Response('Not Found', { status: 404 });
  const secrets = await unlockBot(row, env.DATA_KEY);
  if (!secrets) return new Response('Unavailable', { status: 503 });
  const rawBody = await request.text();
  if (!(await verifyLineSignature(rawBody, request.headers.get('x-line-signature'), secrets.secret))) {
    return new Response('Unauthorized', { status: 401 });
  }
  await touchBotWebhook(env.DB, id);
  let data: { events?: unknown[] };
  try {
    data = JSON.parse(rawBody) as { events?: unknown[] };
  } catch {
    return new Response('OK');
  }
  for (const ev of Array.isArray(data.events) ? data.events : []) {
    try {
      const fresh = (await getBot(env.DB, id)) || row;
      await handleBotEvent(ev, env, fresh, secrets.token);
    } catch {
      // 1件の失敗で他を止めない
    }
  }
  return new Response('OK');
}

async function handleBotEvent(event: unknown, env: Env, row: BotRow, token: string): Promise<void> {
  const ev = event as {
    type?: string;
    replyToken?: string;
    source?: { type?: string; userId?: string; groupId?: string; roomId?: string };
    message?: { type?: string; text?: string };
  };
  const src = ev.source || {};
  const reply = (text: string) =>
    ev.replyToken ? lineReplyMessages(ev.replyToken, [{ type: 'text', text }], token) : Promise.resolve();

  // 1対1で「はじめる 合言葉」 → 持ち主を決めてパスキーのリンクを渡す
  if (ev.type === 'message' && src.type === 'user' && src.userId && ev.message?.type === 'text') {
    const text = String(ev.message.text || '').replace(/[\s　]+/g, ' ').trim();
    const m = text.match(/^はじめる\s*([A-Za-z0-9]{6})$/);
    if (m) {
      if (row.owner_line_id && row.owner_line_id !== src.userId) {
        await reply('このボットにはすでに持ち主がいます。');
        return;
      }
      if (!(await claimBot(env.DB, row, m[1]!, src.userId))) {
        await reply('合言葉が違うか、期限（24時間）が切れています。はじめの画面でもう一度2つを貼り付けると、新しい合言葉が出ます。');
        return;
      }
      const t = await createRegisterToken(env.DB, src.userId, botOwnerId(row.id));
      await reply(
        '✅ あなたをこのボットの持ち主にしました。\n\n' +
          '① 次のリンクを開いて、パスキーを作ってください（15分・1回だけ）\n' +
          PUBLIC_ORIGIN +
          '/login?t=' +
          encodeURIComponent(t) +
          '\n\n② このボットを家族の LINE グループに招待してください。招待したグループが送り先になります（先に招待していたときは、一度グループから外して招待し直してください）。\n\n' +
          'あとで別の端末にパスキーを作るときは「パスキー登録」と送ってください。'
      );
      return;
    }
  }

  // グループに招待された → 持ち主が決まっていれば送り先にする
  if (ev.type === 'join' && (src.groupId || src.roomId)) {
    if (!row.owner_line_id) {
      await reply('先に、このボットと1対1のトークで「はじめる 合言葉」を送ってください。');
      return;
    }
    const gid = (src.groupId || src.roomId)!;
    // 知らない人が自分のグループに招待して送り先を横取りしないよう、持ち主がそのグループにいるときだけ
    if (!(await isChatMember(gid, row.owner_line_id, token))) {
      await reply('持ち主がいないグループなので、ここには送りません。持ち主がいる家族グループに招待してください。');
      return;
    }
    await setBotDestination(env.DB, row.id, gid);
    await reply('✅ このグループに帰宅連絡を送ります。');
    return;
  }
  if (ev.type === 'leave' && (src.groupId || src.roomId) && row.to_id === (src.groupId || src.roomId)) {
    await setBotDestination(env.DB, row.id, null);
    return;
  }

  const ctx = await botCtx(env, row);
  if (!ctx) return;
  const handled = await handleOwnerCommand(ev, ctx, env);
  if (!handled) await handleDirectLogRequest(ev, ctx, env);
}

/** /b/<id>/... の画面と API（持ち主のパスキーが必要） */
async function handleBotRoutes(request: Request, env: Env, url: URL, id: string, rest: string): Promise<Response> {
  const row = await getBot(env.DB, id);
  if (!row) return new Response('Not Found', { status: 404 });
  const ownerId = botOwnerId(id);
  if (request.method === 'GET' && rest === '/manifest.json') {
    return jsonResponse({
      id: '/b/' + id + '/',
      name: (row.bot_name || '帰宅LINE').slice(0, 30) + '（帰宅LINE）',
      short_name: '帰宅LINE',
      start_url: '/b/' + id + '/',
      scope: '/b/' + id + '/',
      display: 'standalone',
      background_color: '#f1f5f4',
      theme_color: '#0f766e',
      lang: 'ja',
      icons: [{ src: '/app-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }]
    });
  }
  const isPage = request.method === 'GET' && (rest === '/' || rest === '/settings' || rest === '/old');
  const blocked = await requireOwner(request, env, url, isPage ? 'page' : 'api', ownerId);
  if (blocked) return blocked;
  const base = '/b/' + id;

  if (isPage && rest === '/') {
    return htmlResponse(
      buildAppHtml({ mode: 'line', api: base, ownerId, botName: row.bot_name || '', canDelete: true, hasDestination: !!row.to_id })
    );
  }
  if (isPage && rest === '/settings') {
    return new Response(null, { status: 302, headers: { Location: base + '/?tab=set' } });
  }
  if (request.method === 'GET' && rest === '/old') {
    return htmlResponse(buildSendPageHtml({ apiBase: base, botName: row.bot_name || '' }));
  }
  {
    const r = await handleAppApi(request, env, ownerId, rest, () => botCtx(env, row));
    if (r) return r;
  }
  if (request.method === 'GET' && rest === '/api/patterns') return handleGetOwnerPatterns(env, ownerId, base + '/settings');
  if (request.method === 'GET' && rest === '/api/personal/patterns') return handleGetPersonalPatterns(env, ownerId);
  if (request.method === 'PUT' && rest === '/api/personal/patterns') return handlePutPersonalPatterns(request, env, ownerId);
  if (request.method === 'GET' && rest === '/api/personal/settings') return handleGetPersonalSettings(env, ownerId);
  if (request.method === 'PUT' && rest === '/api/personal/settings') return handlePutPersonalSettings(request, env, ownerId);
  if (request.method === 'POST' && rest === '/api/send') {
    const ctx = await botCtx(env, row);
    if (!ctx) return jsonResponse({ ok: false, error: 'いまは送れません（管理者の設定待ち）。' }, 503);
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
    }
    const r = await sendPersonalMessage(env, ctx, {
      patternIndex: Number(body.patternIndex),
      dinnerKey: String(body.dinnerKey ?? ''),
      situationKey: String(body.situationKey ?? 'none'),
      hasSchedule: coerceBool(body.hasSchedule),
      scheduleTime: String(body.scheduleTime ?? '').trim(),
      scheduleDetail: String(body.scheduleDetail ?? '').trim(),
      notifyStyle: String(body.notifyStyle ?? 'auto')
    });
    if (r.ok) return jsonResponse({ ok: true, notifyStyle: r.styleUsed });
    return jsonResponse({ ok: false, error: r.error }, r.status);
  }
  if (request.method === 'POST' && rest === '/api/delete') {
    await deleteBot(env.DB, id);
    return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie(ownerId) });
  }
  return new Response('Not Found', { status: 404 });
}

async function handleHostedRegister(request: Request, env: Env, origin: string): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }
  const token = String(body.token || '').trim();
  const toId = String(body.toId || '').trim();
  if (!token || !toId) {
    return jsonResponse({ ok: false, error: 'トークンと送信先が必要です。' }, 400);
  }
  if (!/^[UCR][A-Za-z0-9_-]{10,}$/i.test(toId)) {
    return jsonResponse(
      { ok: false, error: '送信先は U / C / R で始まる LINE ID を指定してください。' },
      400
    );
  }

  const verified = await verifyLineToken(token);
  if (!verified.ok) {
    return jsonResponse({ ok: false, error: verified.error }, 400);
  }

  try {
    const created = await createHostedInstance(env.DB, {
      token,
      toId,
      botName: verified.botName
    });
    await ensureDefaultPatterns(env.DB, hostedOwnerId(created.id), 'free');
    const url = origin + '/m/' + created.id + '?k=' + encodeURIComponent(created.accessKey);
    return jsonResponse({
      ok: true,
      id: created.id,
      accessKey: created.accessKey,
      url,
      botName: verified.botName
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/no such table/i.test(msg)) {
      return jsonResponse(
        { ok: false, error: 'ホスト用テーブル未作成です。デプロイ側で D1 マイグレーションを適用してください。' },
        503
      );
    }
    return jsonResponse({ ok: false, error: msg }, 500);
  }
}

async function resolveHostedAccess(
  request: Request,
  env: Env,
  instanceId: string,
  accessKeyRaw?: string
): Promise<{ creds: { token: string; toId: string }; ownerId: string } | Response> {
  const row = await getHostedInstance(env.DB, instanceId);
  if (!row) return jsonResponse({ ok: false, error: 'インスタンスが見つかりません。' }, 404);
  const url = new URL(request.url);
  const accessKey = String(accessKeyRaw || url.searchParams.get('k') || '').trim();
  if (!accessKey) return jsonResponse({ ok: false, error: 'アクセス鍵（k）が必要です。' }, 401);
  const creds = await unlockHostedCredentials(row, accessKey);
  if (!creds) return jsonResponse({ ok: false, error: 'アクセス鍵が正しくありません。' }, 401);
  return { creds, ownerId: hostedOwnerId(instanceId) };
}

async function handleHostedPatterns(request: Request, env: Env, instanceId: string): Promise<Response> {
  const unlocked = await resolveHostedAccess(request, env, instanceId);
  if (unlocked instanceof Response) return unlocked;
  const rows = await ensureDefaultPatterns(env.DB, unlocked.ownerId, 'free');
  return jsonResponse({
    patterns: rows.map((r) => ({ label: r.label, arrival: r.arrival_text, id: String(r.id) })),
    patternLimit: FREE_PATTERN_LIMIT
  });
}

async function handleHostedSend(request: Request, env: Env, instanceId: string): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }

  const unlocked = await resolveHostedAccess(request, env, instanceId, String(body.accessKey || ''));
  if (unlocked instanceof Response) return unlocked;

  const count = await getMonthlySendCount(env.DB, unlocked.ownerId);
  if (count >= FREE_MONTHLY_SEND_LIMIT) {
    return jsonResponse(
      {
        ok: false,
        error: `月間送信上限（${FREE_MONTHLY_SEND_LIMIT}通）に達しました。PCの Setup App で自分のクラウドに移すと制限を外せます。`
      },
      402
    );
  }

  const userPatterns = await ensureDefaultPatterns(env.DB, unlocked.ownerId, 'free');
  const patterns = limitPatternsForPlan(userPatterns, 'free').map((p, i) => ({
    id: String(p.id),
    label: p.label,
    arrival: p.arrival_text,
    index: i
  }));

  const patternIndex = Number(body.patternIndex);
  const dinnerKeyRaw = String(body.dinnerKey ?? '');
  const hasSchedule = coerceBool(body.hasSchedule);
  const scheduleTime = String(body.scheduleTime ?? '').trim();
  const scheduleDetail = String(body.scheduleDetail ?? '').trim();
  const situationKey = String(body.situationKey ?? 'none');
  const notifyStyle = normalizeNotifyStyle(String(body.notifyStyle ?? 'auto'));
  const messageMode = resolveMessageMode(hasSchedule);

  if (!Number.isInteger(patternIndex) || patternIndex < 0 || patternIndex >= patterns.length) {
    return jsonResponse({ ok: false, error: '到着パターンが不正です。' }, 400);
  }
  if (!Object.prototype.hasOwnProperty.call(DINNER_LABELS, dinnerKeyRaw)) {
    return jsonResponse({ ok: false, error: '夕飯オプションが不正です。' }, 400);
  }
  const dinnerKey = normalizeDinnerKey(dinnerKeyRaw);
  if (!Object.prototype.hasOwnProperty.call(SITUATION_TITLES, situationKey)) {
    return jsonResponse({ ok: false, error: '状態の選択が不正です。' }, 400);
  }
  if (hasSchedule && situationKey !== 'none') {
    return jsonResponse({ ok: false, error: '予定ありのときは状態を選べません。' }, 400);
  }
  if (hasSchedule && (!scheduleTime || !scheduleDetail)) {
    return jsonResponse({ ok: false, error: '予定の時間と内容を入力してください。' }, 400);
  }

  const pattern = patterns[patternIndex]!;
  const dinnerLine = DINNER_LABELS[dinnerKey];
  const text = buildMessageText({
    messageMode,
    arrival: pattern.arrival,
    dinnerLine,
    scheduleTime,
    scheduleDetail,
    situationKey
  });
  const { messages, styleUsed } = buildLineMessages(text, notifyStyle, hasSchedule ? 'schedule' : situationKey);
  const lineRes = await linePushWithToken(unlocked.creds.toId, messages, unlocked.creds.token);
  const logBase = {
    ownerId: unlocked.ownerId,
    toId: unlocked.creds.toId,
    patternId: pattern.id,
    patternLabel: pattern.label,
    arrival: pattern.arrival,
    dinnerKey,
    dinnerLabel: dinnerLine,
    hasSchedule,
    scheduleTime,
    scheduleDetail,
    sentText: text + '\n[style:' + styleUsed + '][hosted:' + instanceId + ']',
    messageMode
  };

  if (lineRes.ok) {
    await incrementMonthlySendCount(env.DB, unlocked.ownerId);
    await appendLog(env, { status: 'SUCCESS', ...logBase, errorMessage: '' });
    return jsonResponse({ ok: true, notifyStyle: styleUsed });
  }

  const errMsg = `LINE API エラー (${lineRes.status}): ${lineRes.body}`;
  await appendLog(env, { status: 'FAILED', ...logBase, errorMessage: errMsg });
  return jsonResponse({ ok: false, error: errMsg }, 502);
}

async function handleGetPatterns(request: Request, env: Env): Promise<Response> {
  const user = await resolveUser(request, env);
  if (user) {
    const u = await getUser(env.DB, user.lineUserId);
    const rows = await ensureDefaultPatterns(env.DB, user.lineUserId, u?.plan ?? 'free');
    return jsonResponse({
      patterns: rows.map((r) => ({ label: r.label, arrival: r.arrival_text, id: r.id })),
      patternLimit: u?.plan === 'premium' ? null : FREE_PATTERN_LIMIT
    });
  }
  return handleGetOwnerPatterns(env, PERSONAL_OWNER_ID, '/settings');
}

async function handleGetOwnerPatterns(env: Env, ownerId: string, settingsPath: string): Promise<Response> {
  const patterns = await getPersonalPatterns(env.DB, ownerId);
  const custom = await getOwnerSettings(env.DB, ownerId);
  return jsonResponse({
    patterns,
    patternLimit: null,
    editable: true,
    settingsPath,
    custom
  });
}

async function handleGetPersonalPatterns(env: Env, ownerId: string = PERSONAL_OWNER_ID): Promise<Response> {
  const patterns = await getPersonalPatterns(env.DB, ownerId);
  return jsonResponse({
    ok: true,
    patterns,
    presets: Object.keys(PATTERN_PRESETS).map((key) => ({
      key,
      label: PATTERN_PRESETS[key].label
    }))
  });
}

async function handleGetPersonalSettings(env: Env, ownerId: string = PERSONAL_OWNER_ID): Promise<Response> {
  const settings = await getOwnerSettings(env.DB, ownerId);
  return jsonResponse({ ok: true, settings, styles: notifyStyleChoices(), categories: styleCategories() });
}

async function handlePutPersonalSettings(request: Request, env: Env, ownerId: string = PERSONAL_OWNER_ID): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }
  try {
    const settings = await saveOwnerSettings(env.DB, ownerId, body);
    return jsonResponse({ ok: true, settings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/no such table/i.test(msg)) {
      return jsonResponse(
        { ok: false, error: '設定用の表がまだありません。D1 マイグレーション（0005）を適用してください。' },
        503
      );
    }
    return jsonResponse({ ok: false, error: msg }, 500);
  }
}

async function handlePutPersonalPatterns(request: Request, env: Env, ownerId: string = PERSONAL_OWNER_ID): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }

  try {
    if (typeof body.preset === 'string' && body.preset) {
      await applyPatternPreset(env.DB, ownerId, body.preset);
      // applyPatternPreset uses free-style insert; re-read
      const patterns = await getPersonalPatterns(env.DB, ownerId);
      return jsonResponse({ ok: true, patterns });
    }

    const list = Array.isArray(body.patterns) ? body.patterns : [];
    const normalized = list.map((item) => {
      const row = item as { label?: string; arrival?: string };
      return { label: String(row.label ?? ''), arrival: String(row.arrival ?? '') };
    });
    const patterns = await replacePersonalPatterns(env.DB, normalized, ownerId);
    return jsonResponse({
      ok: true,
      patterns: patterns.map((r) => ({
        id: String(r.id),
        label: r.label,
        arrival: r.arrival_text
      }))
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('no such table') || msg.includes('time_patterns')) {
      return jsonResponse(
        {
          ok: false,
          error:
            'パターン保存用テーブルがありません。D1 マイグレーション（0003）を適用してください。'
        },
        500
      );
    }
    return jsonResponse({ ok: false, error: msg }, 400);
  }
}

async function handleLiffAuth(request: Request, env: Env): Promise<Response> {
  const idToken = getBearerToken(request);
  if (!idToken || !env.LIFF_ID) {
    return jsonResponse({ ok: false, error: 'LIFF 認証に必要な設定がありません。' }, 401);
  }

  const verified = await verifyLineIdToken(idToken, env.LIFF_ID);
  if (!verified) {
    return jsonResponse({ ok: false, error: 'IDトークンが無効です。' }, 401);
  }

  await upsertUser(env.DB, verified.sub, verified.name);
  const destinations = await getDestinations(env.DB, verified.sub);
  const user = await getUser(env.DB, verified.sub);
  const patterns = await getTimePatterns(env.DB, verified.sub);
  const needsOnboarding = patterns.length === 0;
  const limited = await ensureDefaultPatterns(env.DB, verified.sub, user?.plan ?? 'free');

  return jsonResponse({
    ok: true,
    user: user ?? { line_user_id: verified.sub, display_name: verified.name, plan: 'free' },
    destinations,
    patterns: limited.map((p) => ({ id: p.id, label: p.label, arrival: p.arrival_text })),
    needsOnboarding,
    monthlySends: await getMonthlySendCount(env.DB, verified.sub),
    sendLimit: user?.plan === 'premium' ? null : FREE_MONTHLY_SEND_LIMIT,
    patternLimit: user?.plan === 'premium' ? null : FREE_PATTERN_LIMIT
  });
}

async function handleGetSettings(request: Request, env: Env): Promise<Response> {
  const user = await resolveUser(request, env);
  if (!user) return jsonResponse({ ok: false, error: '認証が必要です。' }, 401);

  const u = await getUser(env.DB, user.lineUserId);
  const destinations = await getDestinations(env.DB, user.lineUserId);
  const patterns = await ensureDefaultPatterns(env.DB, user.lineUserId, u?.plan ?? 'free');

  return jsonResponse({
    ok: true,
    user: u,
    destinations,
    patterns: patterns.map((p) => ({ id: p.id, label: p.label, arrival: p.arrival_text })),
    monthlySends: await getMonthlySendCount(env.DB, user.lineUserId),
    sendLimit: u?.plan === 'premium' ? null : FREE_MONTHLY_SEND_LIMIT,
    patternLimit: u?.plan === 'premium' ? null : FREE_PATTERN_LIMIT
  });
}

async function handlePutSettings(request: Request, env: Env): Promise<Response> {
  const user = await resolveUser(request, env);
  if (!user) return jsonResponse({ ok: false, error: '認証が必要です。' }, 401);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }

  const preset = String(body.preset ?? '');
  if (preset) {
    await applyPatternPreset(env.DB, user.lineUserId, preset);
  } else if (body.completeOnboarding) {
    const patterns = await getTimePatterns(env.DB, user.lineUserId);
    if (patterns.length === 0) {
      await applyPatternPreset(env.DB, user.lineUserId, 'regular');
    }
  }

  return handleGetSettings(request, env);
}

async function handleSend(request: Request, env: Env): Promise<Response> {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) {
    return jsonResponse(
      { ok: false, error: 'シークレットに LINE_CHANNEL_ACCESS_TOKEN を設定してください。' },
      500
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON が不正です。' }, 400);
  }

  const authUser = await resolveUser(request, env);
  if (!authUser) {
    const r = await sendPersonalMessage(env, personalCtx(env), {
      patternIndex: Number(body.patternIndex),
      dinnerKey: String(body.dinnerKey ?? ''),
      situationKey: String(body.situationKey ?? 'none'),
      hasSchedule: coerceBool(body.hasSchedule),
      scheduleTime: String(body.scheduleTime ?? '').trim(),
      scheduleDetail: String(body.scheduleDetail ?? '').trim(),
      notifyStyle: String(body.notifyStyle ?? 'auto')
    });
    if (r.ok) return jsonResponse({ ok: true, notifyStyle: r.styleUsed });
    return jsonResponse({ ok: false, error: r.error }, r.status);
  }
  let toId = env.LINE_TO_ID;
  let patterns: { id: string; label: string; arrival: string; index: number }[] = [];
  let lineUserId: string | null = null;
  let userPlan = 'free';
  let custom: OwnerSettings | null = null;
  let ownerId = PERSONAL_OWNER_ID;

  if (authUser) {
    ownerId = authUser.lineUserId;
    lineUserId = authUser.lineUserId;
    const u = await getUser(env.DB, lineUserId);
    userPlan = u?.plan ?? 'free';

    const dest = await getPrimaryDestination(env.DB, lineUserId);
    if (dest) {
      toId = dest.line_id;
    }

    const userPatterns = await ensureDefaultPatterns(env.DB, lineUserId, userPlan);
    patterns = limitPatternsForPlan(userPatterns, userPlan).map((p, i) => ({
      id: String(p.id),
      label: p.label,
      arrival: p.arrival_text,
      index: i
    }));

    if (userPlan !== 'premium') {
      const count = await getMonthlySendCount(env.DB, lineUserId);
      if (count >= FREE_MONTHLY_SEND_LIMIT) {
        return jsonResponse(
          {
            ok: false,
            error: `無料プランの月間送信上限（${FREE_MONTHLY_SEND_LIMIT}通）に達しました。プレミアムをご検討ください。`
          },
          402
        );
      }
    }
  } else {
    custom = await getOwnerSettings(env.DB, PERSONAL_OWNER_ID);
    const personal = await getPersonalPatterns(env.DB);
    patterns = personal.map((p, i) => ({
      id: p.id,
      label: p.label,
      arrival: p.arrival,
      index: i
    }));
  }

  if (!toId) {
    return jsonResponse(
      { ok: false, error: '送信先が設定されていません。LINE_TO_ID または家族グループの連携を行ってください。' },
      500
    );
  }

  const patternIndex = Number(body.patternIndex);
  const dinnerKeyRaw = String(body.dinnerKey ?? '');
  const hasSchedule = coerceBool(body.hasSchedule);
  const scheduleTime = String(body.scheduleTime ?? '').trim();
  const scheduleDetail = String(body.scheduleDetail ?? '').trim();
  const situationKey = String(body.situationKey ?? 'none');
  const notifyStyle = normalizeNotifyStyle(String(body.notifyStyle ?? 'auto'));
  const messageMode = resolveMessageMode(hasSchedule);

  if (!Number.isInteger(patternIndex) || patternIndex < 0 || patternIndex >= patterns.length) {
    return jsonResponse({ ok: false, error: '到着パターンが不正です。' }, 400);
  }
  if (!Object.prototype.hasOwnProperty.call(DINNER_LABELS, dinnerKeyRaw)) {
    return jsonResponse({ ok: false, error: '夕飯オプションが不正です。' }, 400);
  }
  const dinnerKey = normalizeDinnerKey(dinnerKeyRaw);
  if (!Object.prototype.hasOwnProperty.call(SITUATION_TITLES, situationKey)) {
    return jsonResponse({ ok: false, error: '状態の選択が不正です。' }, 400);
  }
  if (hasSchedule && situationKey !== 'none') {
    return jsonResponse({ ok: false, error: '予定ありのときは状態を選べません。予定の内容に書いてください。' }, 400);
  }

  const pattern = patterns[patternIndex];
  const dinnerLine = custom ? custom.dinner[dinnerKey].text : DINNER_LABELS[dinnerKey];

  if (hasSchedule) {
    if (!scheduleTime) {
      return jsonResponse({ ok: false, error: '予想帰宅時間を選択してください。' }, 400);
    }
    if (!scheduleDetail) {
      return jsonResponse({ ok: false, error: '予定の内容を入力してください。' }, 400);
    }
  }

  const text = buildMessageText({
    messageMode,
    arrival: pattern.arrival,
    dinnerLine,
    scheduleTime,
    scheduleDetail,
    situationKey,
    titles: custom ? situationTitles(custom) : undefined
  });

  const { messages, styleUsed } = buildLineMessages(text, notifyStyle, hasSchedule ? 'schedule' : situationKey);
  const lineRes = await linePush(toId, messages, token);
  const logBase = {
    ownerId,
    toId,
    patternId: pattern.id,
    patternLabel: pattern.label,
    arrival: pattern.arrival,
    dinnerKey,
    dinnerLabel: dinnerLine,
    hasSchedule,
    scheduleTime,
    scheduleDetail,
    sentText: text + '\n[style:' + styleUsed + ']',
    messageMode
  };

  if (lineRes.ok) {
    if (lineUserId) {
      await incrementMonthlySendCount(env.DB, lineUserId);
    }
    await appendLog(env, { status: 'SUCCESS', ...logBase, errorMessage: '' });
    return jsonResponse({ ok: true, notifyStyle: styleUsed });
  }

  const errMsg = `LINE API エラー (${lineRes.status}): ${lineRes.body}`;
  await appendLog(env, { status: 'FAILED', ...logBase, errorMessage: errMsg });
  return jsonResponse({ ok: false, error: errMsg }, 502);
}

async function handleBillingCheckout(request: Request, env: Env): Promise<Response> {
  const user = await resolveUser(request, env);
  if (!user) return jsonResponse({ ok: false, error: 'LINEでログインしてください。' }, 401);
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_PRICE_ID) {
    return jsonResponse({ ok: false, error: '決済が未設定です。' }, 503);
  }

  const origin = new URL(request.url).origin;
  const result = await createStripeCheckoutSession(
    env.STRIPE_SECRET_KEY,
    env.STRIPE_PRICE_ID,
    user.lineUserId,
    origin + '/liff?billing=success',
    origin + '/about?billing=cancel'
  );

  if ('error' in result) {
    return jsonResponse({ ok: false, error: result.error }, 502);
  }
  return jsonResponse({ ok: true, url: result.url });
}

async function handleStripeWebhook(request: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    return new Response('Not configured', { status: 503 });
  }
  const payload = await request.text();
  const sig = request.headers.get('stripe-signature') ?? '';
  const event = await verifyStripeWebhook(payload, sig, env.STRIPE_WEBHOOK_SECRET);
  if (!event) return new Response('Invalid signature', { status: 400 });

  if (event.type === 'checkout.session.completed' && event.lineUserId) {
    await setUserPlan(env.DB, event.lineUserId, 'premium');
  }
  return new Response('OK');
}

async function handleWebhook(request: Request, env: Env): Promise<Response> {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN;
  const toId = env.LINE_TO_ID;
  const rawBody = await request.text();

  if (env.LINE_CHANNEL_SECRET) {
    const sig = request.headers.get('x-line-signature');
    const ok = await verifyLineSignature(rawBody, sig, env.LINE_CHANNEL_SECRET);
    if (!ok) {
      try {
        await kvSet(env.DB, 'last_webhook_error', new Date().toISOString() + ' 署名が合いません（LINE_CHANNEL_SECRET を確認）');
      } catch {
        // 何もしない
      }
      return new Response('Unauthorized', { status: 401 });
    }
  }

  let data: { events?: unknown[] };
  try {
    data = JSON.parse(rawBody) as { events?: unknown[] };
  } catch {
    return new Response('OK');
  }
  try {
    const n = Array.isArray(data.events) ? data.events.length : 0;
    await kvSet(env.DB, 'last_webhook_at', new Date().toISOString() + '（' + n + '件）');
  } catch {
    // 何もしない
  }

  const events = Array.isArray(data.events) ? data.events : [];
  const seen: Record<string, boolean> = {};
  const groupIds: string[] = [];

  for (const ev of events) {
    if (token) {
      try {
        const pctx = personalCtx(env);
        const handled = await handleOwnerCommand(ev, pctx, env);
        if (!handled) await handleDirectLogRequest(ev, pctx, env);
        await handleGroupLinkEvent(ev, env);
      } catch (err) {
        // 1件の失敗で他のイベントと LINE への 200 応答を止めない。原因は /health と本人への返信で分かるように
        const msg = (err instanceof Error ? err.message : String(err)).slice(0, 200);
        try {
          await kvSet(env.DB, 'last_webhook_error', new Date().toISOString() + ' ' + msg);
        } catch {
          // 何もしない
        }
        const e = ev as { replyToken?: string; source?: { type?: string } };
        if (e.replyToken && e.source?.type === 'user') {
          try {
            await lineReplyMessages(e.replyToken, [{ type: 'text', text: '⚠️ うまく処理できませんでした: ' + msg }], token);
          } catch {
            // 何もしない
          }
        }
      }
    }
    const src = (ev as { source?: { type?: string; groupId?: string; userId?: string } }).source;
    if (src && src.type === 'group' && src.groupId && !seen[src.groupId]) {
      seen[src.groupId] = true;
      groupIds.push(src.groupId);
    }
  }

  if (groupIds.length > 0 && token && toId && !env.LIFF_ID) {
    const text = '取得した groupId:\n' + groupIds.join('\n');
    await linePush(toId, [{ type: 'text', text }], token);
  }

  return new Response('OK');
}

async function handleGroupLinkEvent(event: unknown, env: Env): Promise<void> {
  const ev = event as {
    type?: string;
    source?: { type?: string; groupId?: string; userId?: string };
  };
  if (!ev.source || ev.source.type !== 'group' || !ev.source.groupId || !ev.source.userId) return;
  if (ev.type !== 'message' && ev.type !== 'join' && ev.type !== 'memberJoined') return;

  try {
    await upsertPrimaryGroupDestination(env.DB, ev.source.userId, ev.source.groupId);
  } catch {
    // マルチテナント未マイグレーション時は無視
  }
}

async function resolveUser(
  request: Request,
  env: Env
): Promise<{ lineUserId: string } | null> {
  const idToken = getBearerToken(request);
  if (!idToken || !env.LIFF_ID) return null;
  const verified = await verifyLineIdToken(idToken, env.LIFF_ID);
  if (!verified) return null;
  return { lineUserId: verified.sub };
}

async function linePush(
  to: string,
  messages: unknown[],
  token: string
): Promise<{ ok: boolean; status: number; body: string }> {
  let res: Response;
  try {
    res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ to, messages })
    });
  } catch (err) {
    // 通信できないときも画面に理由を返す（500 で落とさない）
    return { ok: false, status: 0, body: err instanceof Error ? err.message : String(err) };
  }
  const body = await res.text();
  return { ok: res.ok, status: res.status, body };
}

async function lineReplyMessages(replyToken: string, messages: unknown[], token: string): Promise<void> {
  await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ replyToken, messages })
  });
}

async function lineReply(replyToken: string, text: string, token: string): Promise<void> {
  await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      replyToken,
      messages: [{ type: 'text', text }]
    })
  });
}

async function appendLog(
  env: Env,
  entry: {
    status: string;
    ownerId: string;
    toId: string;
    patternId: string;
    patternLabel: string;
    arrival: string;
    dinnerKey: string;
    dinnerLabel: string;
    hasSchedule: boolean;
    scheduleTime: string;
    scheduleDetail: string;
    sentText: string;
    errorMessage: string;
    messageMode: MessageMode;
  }
): Promise<void> {
  try {
    const created = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO notification_log (
        created_at, status, to_id, pattern_id, pattern_label, arrival,
        dinner_key, dinner_label, has_schedule, schedule_time, schedule_detail,
        sent_text, error_message, message_mode, owner_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        created,
        entry.status,
        entry.toId,
        entry.patternId,
        entry.patternLabel,
        entry.arrival,
        entry.dinnerKey,
        entry.dinnerLabel,
        entry.hasSchedule ? 1 : 0,
        entry.scheduleTime,
        entry.scheduleDetail,
        entry.sentText,
        entry.errorMessage,
        entry.messageMode,
        entry.ownerId
      )
      .run();
    return;
  } catch {
    // owner_id 列がまだない（0005 未適用）ときは従来の書き方へ
  }
  try {
    const created = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO notification_log (
        created_at, status, to_id, pattern_id, pattern_label, arrival,
        dinner_key, dinner_label, has_schedule, schedule_time, schedule_detail,
        sent_text, error_message, message_mode
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        created,
        entry.status,
        entry.toId,
        entry.patternId,
        entry.patternLabel,
        entry.arrival,
        entry.dinnerKey,
        entry.dinnerLabel,
        entry.hasSchedule ? 1 : 0,
        entry.scheduleTime,
        entry.scheduleDetail,
        entry.sentText,
        entry.errorMessage,
        entry.messageMode
      )
      .run();
  } catch {
    try {
      const created = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO notification_log (
          created_at, status, to_id, pattern_id, pattern_label, arrival,
          dinner_key, dinner_label, has_schedule, schedule_time, schedule_detail, sent_text, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          created,
          entry.status,
          entry.toId,
          entry.patternId,
          entry.patternLabel,
          entry.arrival,
          entry.dinnerKey,
          entry.dinnerLabel,
          entry.hasSchedule ? 1 : 0,
          entry.scheduleTime,
          entry.scheduleDetail,
          entry.sentText,
          entry.errorMessage
        )
        .run();
    } catch {
      // ログ失敗は送信応答を壊さない
    }
  }
}

const LOG_COLUMNS = `created_at, status, to_id, pattern_id, pattern_label, arrival,
              dinner_key, dinner_label, has_schedule, schedule_time, schedule_detail,
              sent_text, error_message, message_mode`;

/** 作者個人のログだけ（/m/ のホスト利用者の送信は混ぜない） */
const PERSONAL_LOG_FILTER = `(owner_id = '${PERSONAL_OWNER_ID}' OR (owner_id IS NULL AND (sent_text IS NULL OR sent_text NOT LIKE '%[hosted:%')))`;
const LEGACY_PERSONAL_LOG_FILTER = `(sent_text IS NULL OR sent_text NOT LIKE '%[hosted:%')`;

async function queryPersonalLogs(
  env: Env,
  extraWhere: string,
  binds: unknown[],
  limit: number,
  ownerId: string = PERSONAL_OWNER_ID
): Promise<LogRow[]> {
  if (ownerId !== PERSONAL_OWNER_ID) {
    try {
      const { results } = await env.DB.prepare(
        `SELECT ${LOG_COLUMNS} FROM notification_log
         WHERE owner_id = ?${extraWhere ? ' AND ' + extraWhere : ''}
         ORDER BY id DESC LIMIT ?`
      )
        .bind(ownerId, ...binds, limit)
        .all<LogRow>();
      return results ?? [];
    } catch {
      return [];
    }
  }
  for (const filter of [PERSONAL_LOG_FILTER, LEGACY_PERSONAL_LOG_FILTER]) {
    try {
      const { results } = await env.DB.prepare(
        `SELECT ${LOG_COLUMNS}
         FROM notification_log
         WHERE ${filter}${extraWhere ? ' AND ' + extraWhere : ''}
         ORDER BY id DESC
         LIMIT ?`
      )
        .bind(...binds, limit)
        .all<LogRow>();
      return results ?? [];
    } catch {
      // owner_id 列がまだないときは次の書き方で
    }
  }
  return [];
}

async function getRecentLogs(env: Env, limit: number, ownerId: string = PERSONAL_OWNER_ID): Promise<LogRow[]> {
  return queryPersonalLogs(env, '', [], limit, ownerId);
}

async function getLogsSinceDays(env: Env, days: number, ownerId: string = PERSONAL_OWNER_ID): Promise<LogRow[]> {
  const since = new Date(Date.now() - (days + 1) * 24 * 3600 * 1000).toISOString();
  return queryPersonalLogs(env, 'created_at >= ?', [since], 500, ownerId);
}

/** そのグループ（または複数人トーク）に、その人がいるか */
async function isChatMember(chatId: string, userId: string, token: string): Promise<boolean> {
  let path = '';
  if (chatId.startsWith('C')) path = '/v2/bot/group/' + encodeURIComponent(chatId) + '/member/';
  else if (chatId.startsWith('R')) path = '/v2/bot/room/' + encodeURIComponent(chatId) + '/member/';
  else return false;
  try {
    const res = await fetch('https://api.line.me' + path + encodeURIComponent(userId), {
      headers: { Authorization: 'Bearer ' + token }
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** ログを見てよい人か（家族グループのメンバー・送信先本人・LOG_VIEWER_IDS） */
async function canViewLogs(userId: string, ctx: OwnerCtx): Promise<boolean> {
  const token = ctx.token;
  if (ctx.logViewerIds.includes(userId)) return true;
  if ((await ctx.getOwnerLine()) === userId) return true;
  const toId = ctx.toId;
  if (!toId) return false;
  if (toId === userId) return true;
  return isChatMember(toId, userId, token);
}

async function handleDirectLogRequest(event: unknown, ctx: OwnerCtx, env: Env): Promise<void> {
  const token = ctx.token;
  const ev = event as {
    type?: string;
    source?: { type?: string };
    message?: { type?: string; text?: string };
    replyToken?: string;
  };
  if (ev.type !== 'message' || !ev.source) return;
  // ログ照会は1:1（user）のみ。グループでは応答しない
  if (ev.source.type !== 'user') return;
  if (!ev.message || ev.message.type !== 'text' || !ev.replyToken) return;

  const text = String(ev.message.text ?? '').trim();
  const chartDays = parseChartCommand(text);
  const responseText = chartDays ? '' : await buildLogResponseText(text, env, ctx.ownerId);
  if (!chartDays && !responseText) return;

  const userId = String((ev.source as { userId?: string }).userId || '');
  if (!userId || !(await canViewLogs(userId, ctx))) {
    await lineReplyMessages(
      ev.replyToken,
      [
        {
          type: 'text',
          text: 'ログとグラフは家族グループのメンバーだけが見られます。\n（見られるようにするには、管理者がこのIDを登録します）\nID: ' + (userId || '不明')
        }
      ],
      token
    );
    return;
  }

  if (chartDays) {
    const rows = await getLogsSinceDays(env, chartDays, ctx.ownerId);
    await lineReplyMessages(ev.replyToken, [buildChartMessage(rows as ChartLogRow[], chartDays)], token);
    return;
  }

  await lineReply(ev.replyToken, responseText, token);
}

/** 「グラフ」「グラフ 30」「グラフ1か月」など → 日数。違えば 0 */
function parseChartCommand(text: string): number {
  const n = text.replace(/\s+/g, '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  if (!/^(グラフ|ぐらふ|graph|チャート|週間|月間|今週|今月)/i.test(n)) return 0;
  if (/^(月間|今月)/.test(n) || /(1か月|1ヶ月|一か月|ひと月|月)$/.test(n)) return 30;
  if (/^(週間|今週)/.test(n) || /(1週間|週)$/.test(n)) return 7;
  const m = n.match(/(\d{1,2})/);
  if (m) return Math.min(31, Math.max(3, parseInt(m[1]!, 10)));
  return 14;
}

async function buildLogResponseText(commandText: string, env: Env, ownerId: string = PERSONAL_OWNER_ID): Promise<string> {
  if (!commandText) return '';
  const text = commandText.trim();
  const normalized = text.replace(/\s+/g, ' ');
  const lower = normalized.toLowerCase();

  const isHelp =
    normalized === 'ログ ヘルプ' ||
    normalized === 'ログヘルプ' ||
    lower === 'help' ||
    normalized === 'ヘルプ' ||
    normalized === '使い方';
  if (isHelp) {
    return [
      '📒 おかえり連絡ログ',
      '・ログ / 最新  …最新1件',
      '・ログ 3  …直近N件（最大20）',
      '・今日  …本日の送信',
      '・夕飯 / 到着 / 予定  …最新の該当項目',
      '・グラフ  …直近14日の連絡時刻と夕飯をグラフで',
      '・グラフ 7 / グラフ 30  …日数を変える',
      '・統計  …よく使う到着・夕飯',
      '・失敗  …直近の失敗',
      '・ログ ヘルプ'
    ].join('\n');
  }

  if (
    normalized === '最新' ||
    normalized === 'ログ' ||
    normalized === '履歴' ||
    normalized === 'どうなった' ||
    normalized === '帰った？' ||
    normalized === 'かえった？'
  ) {
    const rows = await getRecentLogs(env, 1, ownerId);
    return formatLatestLog(rows[0]);
  }

  if (normalized === '夕飯' || normalized === '到着' || normalized === '予定') {
    const rows = await getRecentLogs(env, 1, ownerId);
    return formatLatestField(rows[0], normalized);
  }

  if (normalized === '今日' || normalized === 'きょう' || normalized === '本日') {
    const rows = await getRecentLogs(env, 30, ownerId);
    return formatTodayLogs(rows);
  }

  if (normalized === '統計' || normalized === 'よく使う' || normalized === 'まとめ') {
    const rows = await getRecentLogs(env, 40, ownerId);
    return formatLogStats(rows);
  }

  if (normalized === '失敗' || normalized === 'エラー') {
    const rows = await getRecentLogs(env, 20, ownerId);
    const failed = rows.filter((r) => r.status !== 'SUCCESS');
    if (!failed.length) return '✅ 直近に失敗ログはありません。';
    return formatRecentLogs(failed.slice(0, 5));
  }

  const match = normalized.match(/^ログ\s*(\d{1,2})$/);
  if (match) {
    const n = Math.min(20, Math.max(1, parseInt(match[1], 10)));
    const rows = await getRecentLogs(env, n, ownerId);
    return formatRecentLogs(rows);
  }

  return '';
}

function tokyoDateKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(iso));
}

function todayTokyoKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function formatLatestLog(row: LogRow | undefined): string {
  if (!row) return '📭 ログがまだありません。';
  const lines = [
    '📌 最新の連絡',
    '🕒 ' + formatDate(row.created_at),
    '🚦 ' + row.status
  ];
  if (row.sent_text) {
    lines.push('———', row.sent_text);
  } else {
    lines.push(
      '🧭 到着: ' + (row.arrival ?? ''),
      '🍚 夕飯: ' + (row.dinner_label ?? ''),
      '📝 予定: ' + (row.schedule_detail || 'なし')
    );
  }
  if (row.status !== 'SUCCESS' && row.error_message) {
    lines.push('⚠️ ' + row.error_message);
  }
  return lines.join('\n');
}

function formatLatestField(row: LogRow | undefined, fieldName: string): string {
  if (!row) return '📭 ログがまだありません。';
  if (fieldName === '夕飯') return '🍚 最新の夕飯: ' + (row.dinner_label || '未設定');
  if (fieldName === '到着') {
    const arrival = row.has_schedule ? row.schedule_time || row.arrival : row.arrival;
    return '🕒 最新の到着予定: ' + (arrival || '未設定');
  }
  return [
    '📌 最新の予定',
    '📝 内容: ' + (row.schedule_detail || 'なし'),
    '⏰ 時刻: ' + (row.schedule_time || 'なし')
  ].join('\n');
}

function formatRecentLogs(rows: LogRow[]): string {
  if (!rows.length) return '📭 ログがまだありません。';
  const lines = ['📚 直近' + rows.length + '件'];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const arrival = r.has_schedule ? r.schedule_time || r.arrival : r.arrival;
    const title =
      r.has_schedule && r.schedule_detail
        ? '予定:' + r.schedule_detail
        : (r.sent_text || '').split('\n')[0] || r.pattern_label || '-';
    lines.push(
      String(i + 1) +
        '. ' +
        formatDate(r.created_at) +
        ' / ' +
        (r.status === 'SUCCESS' ? 'OK' : r.status) +
        ' / ' +
        title +
        ' / 着:' +
        (arrival ?? '') +
        ' / 夕:' +
        (r.dinner_label ?? '')
    );
  }
  return lines.join('\n');
}

function formatTodayLogs(rows: LogRow[]): string {
  const key = todayTokyoKey();
  const today = rows.filter((r) => tokyoDateKey(r.created_at) === key);
  if (!today.length) return '📭 今日の送信ログはまだありません。';
  return ['📅 今日の連絡（' + today.length + '件）', ...formatRecentLogs(today).split('\n').slice(1)].join(
    '\n'
  );
}

function formatLogStats(rows: LogRow[]): string {
  const ok = rows.filter((r) => r.status === 'SUCCESS');
  if (!ok.length) return '📭 統計に使える成功ログがまだありません。';

  const arrivals: Record<string, number> = {};
  const dinners: Record<string, number> = {};
  let scheduleCount = 0;
  for (const r of ok) {
    const arrival = (r.has_schedule ? r.schedule_time || r.arrival : r.arrival) || '不明';
    arrivals[arrival] = (arrivals[arrival] || 0) + 1;
    const dinner = r.dinner_label || '不明';
    dinners[dinner] = (dinners[dinner] || 0) + 1;
    if (r.has_schedule) scheduleCount += 1;
  }

  function topKey(map: Record<string, number>): string {
    let best = '';
    let n = -1;
    for (const k of Object.keys(map)) {
      if (map[k] > n) {
        n = map[k];
        best = k;
      }
    }
    return best + '（' + n + '回）';
  }

  return [
    '📊 直近' + ok.length + '件の傾向',
    '🕒 よく使う到着: ' + topKey(arrivals),
    '🍚 よく使う夕飯: ' + topKey(dinners),
    '📝 予定あり: ' + scheduleCount + '件 / ' + ok.length + '件',
    '✅ 成功率: ' + Math.round((ok.length / rows.length) * 100) + '%（参照' + rows.length + '件）'
  ].join('\n');
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso || '-';
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(d);
}

function coerceBool(v: unknown): boolean {
  return v === true || v === 'true' || v === 1 || v === '1';
}

function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...extraHeaders }
  });
}

function htmlResponse(html: string): Response {
  // ホーム画面に置いたアプリでも、毎回新しい画面を取りに来るように（古い画面が残って直っていないように見えないように）
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
}

async function verifyLineSignature(body: string, signature: string | null, secret: string): Promise<boolean> {
  if (!signature) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(body));
  const expected = new Uint8Array(sigBuf);
  const actual = base64ToBytes(signature);
  if (!actual || actual.length !== expected.length) return false;
  let out = 0;
  for (let i = 0; i < actual.length; i++) {
    out |= actual[i] ^ expected[i];
  }
  return out === 0;
}

function base64ToBytes(b64: string): Uint8Array | null {
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i) & 0xff;
    }
    return out;
  } catch {
    return null;
  }
}
