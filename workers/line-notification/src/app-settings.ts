import { kvGet, kvSet } from './kv';
import type { OwnerSettings } from './owner-settings';

/**
 * 専用アプリ（/app）と LINE 版で同じ「項目」の形（2026-12-16 ymd「どちらも使い勝手は同じで、通知方法だけ異なるように」）。
 * /app は端末の中に、LINE 版はサーバー（app_kv）に置く。定時の LINE ボタンもこの項目を使う。
 */
export type AppSettings = {
  arrivals: { memo: string; text: string }[];
  situations: { chip: string; text: string; plan?: boolean }[];
  dinners: { chip: string; text: string; home: boolean }[];
  sign: string;
};

export const APP_LIMITS = { arrivals: 16, situations: 10, dinners: 6 };

export function defaultAppSettings(): AppSettings {
  return {
    arrivals: [
      { memo: '定時', text: '19:00前' },
      { memo: '少し残業', text: '20:00前' },
      { memo: '残業', text: '21:00前' },
      { memo: '遅め', text: '22:00前' },
      { memo: 'かなり遅め', text: '23:00前' },
      { memo: '終電', text: '翌日 00:30' }
    ],
    situations: [
      { chip: 'そのまま帰る', text: 'そのまま帰ります' },
      { chip: '残業しそう', text: '残業になりそうです' },
      { chip: '遅れそう', text: '少し遅れそうです' },
      { chip: '飲み会', text: '飲み会があります' },
      { chip: '寄り道', text: '寄り道があります' },
      { chip: '予定あり', text: '予定：', plan: true }
    ],
    dinners: [
      { chip: '家で食べる', text: '家で食べます', home: true },
      { chip: 'いらない', text: 'いりません', home: false }
    ],
    sign: ''
  };
}

function str(v: unknown, max: number): string {
  return String(v ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, max);
}

/** 受け取った値を確かめる。空や壊れた欄は落とし、全部なくなったら既定に戻す */
export function normalizeAppSettings(raw: unknown): AppSettings {
  const d = defaultAppSettings();
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[];
  const arrivals = arr(src.arrivals)
    .map((x) => ({ memo: str(x.memo, 16), text: str(x.text, 30) }))
    .filter((x) => x.text)
    .slice(0, APP_LIMITS.arrivals);
  const situations = arr(src.situations)
    .map((x) => {
      const o: AppSettings['situations'][number] = { chip: str(x.chip, 16), text: str(x.text, 30) };
      if (x.plan === true) o.plan = true;
      return o;
    })
    .filter((x) => x.chip && (x.text || x.plan))
    .slice(0, APP_LIMITS.situations);
  const dinners = arr(src.dinners)
    .map((x) => ({ chip: str(x.chip, 16), text: str(x.text, 30), home: x.home === true }))
    .filter((x) => x.chip && x.text)
    .slice(0, APP_LIMITS.dinners);
  return {
    arrivals: arrivals.length ? arrivals : d.arrivals,
    situations: situations.length ? situations : d.situations,
    dinners: dinners.length ? dinners : d.dinners,
    sign: str(src.sign, 30)
  };
}

/** まだ新しい形で保存していない人は、今までの時間ボタン・題名・夕飯から作る */
export function appFromLegacy(patterns: { label: string; arrival: string }[], custom: OwnerSettings): AppSettings {
  const d = defaultAppSettings();
  const arrivals = patterns.length ? patterns.map((p) => ({ memo: p.label, text: p.arrival })) : d.arrivals;
  const order = ['none', 'overtime', 'late', 'drinking', 'errand'];
  const situations: AppSettings['situations'] = order.map((k) => ({
    chip: custom.situations[k]?.chip || '',
    text: custom.situations[k]?.title || ''
  }));
  situations.push({ chip: '予定あり', text: '予定：', plan: true });
  const dinners = [
    { chip: custom.dinner.home.chip, text: custom.dinner.home.text, home: true },
    { chip: custom.dinner.none.chip, text: custom.dinner.none.text, home: false }
  ];
  return normalizeAppSettings({ arrivals, situations, dinners, sign: '' });
}

const kvKey = (ownerId: string) => 'app_settings:' + ownerId;

export async function getAppSettings(
  db: D1Database,
  ownerId: string,
  legacy: () => Promise<AppSettings>
): Promise<AppSettings> {
  const raw = await kvGet(db, kvKey(ownerId));
  if (raw) {
    try {
      return normalizeAppSettings(JSON.parse(raw));
    } catch {
      // 壊れていたら作り直す
    }
  }
  return legacy();
}

export async function saveAppSettings(db: D1Database, ownerId: string, s: AppSettings): Promise<void> {
  await kvSet(db, kvKey(ownerId), JSON.stringify(s));
}

/** 送る文（/app と同じ形） */
export function buildAppText(s: AppSettings, sit: number, arr: number, din: number, plan: string): string {
  const si = s.situations[sit] || s.situations[0]!;
  const title = si.plan ? (si.text || '予定：') + (plan.trim().slice(0, 40) || '（内容）') : si.text;
  const lines = [title, '🕒【到着】' + (s.arrivals[arr]?.text || ''), '🍚【夕飯】' + (s.dinners[din]?.text || '')];
  if (s.sign) lines.push(s.sign);
  return lines.join('\n');
}

/**
 * カードの区分を決める（画面のプレビューも同じ決め方）。
 * 状況ボタンの名前・文に「残業」「遅」「飲」「寄」があればその区分、予定ありは予定。
 * どれでもないときは時間ボタンで: メモに「定時」→通常、「残業」→残業、それ以外は一番上だけ通常。
 */
export function appCategory(s: AppSettings, sit: number, arr: number): string {
  const si = s.situations[sit];
  if (si?.plan) return 'schedule';
  const t = (si?.chip || '') + ' ' + (si?.text || '');
  if (t.includes('残業')) return 'overtime';
  if (t.includes('遅')) return 'late';
  if (t.includes('飲')) return 'drinking';
  if (t.includes('寄')) return 'errand';
  const memo = s.arrivals[arr]?.memo || '';
  if (memo.includes('定時')) return 'none';
  if (memo.includes('残業')) return 'overtime';
  return arr > 0 ? 'overtime' : 'none';
}
