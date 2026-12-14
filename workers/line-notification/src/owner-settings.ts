import {
  DEFAULT_CATEGORY_STYLES,
  DINNER_LABELS,
  NOTIFY_STYLES,
  SITUATION_TITLES,
  STYLE_CATEGORIES,
  isConcreteStyle,
  normalizeNotifyStyle,
  type ConcreteStyleId,
  type NotifyStyleId
} from './message-builder';

/** 画面と文面のカスタム設定（持ち主ごと） */
export type OwnerSettings = {
  /** 1行目の題名。キーは none / overtime / late / drinking / errand */
  situations: Record<string, { chip: string; title: string }>;
  /** 夕飯の2択。chip は画面のボタン、text は LINE に載る文 */
  dinner: { home: { chip: string; text: string }; none: { chip: string; text: string } };
  /** 通知の見た目の既定 */
  defaultStyle: NotifyStyleId;
  /** 「区分ごと」のときの、区分（none / overtime / late / drinking / errand / schedule）ごとの見た目 */
  categoryStyles: Record<string, ConcreteStyleId>;
  /** 定時に LINE で「何時に帰る？」を届ける（作者用） */
  reminder: { enabled: boolean; time: string; days: number[] };
};

export const SITUATION_KEYS = ['none', 'overtime', 'late', 'drinking', 'errand'] as const;

const DEFAULT_CHIPS: Record<string, string> = {
  none: 'そのまま帰る',
  overtime: '残業しそう',
  late: '遅れそう',
  drinking: '飲み会',
  errand: '寄り道'
};

export function defaultOwnerSettings(): OwnerSettings {
  const situations: OwnerSettings['situations'] = {};
  for (const k of SITUATION_KEYS) {
    situations[k] = { chip: DEFAULT_CHIPS[k] ?? k, title: SITUATION_TITLES[k] ?? '' };
  }
  return {
    situations,
    dinner: {
      home: { chip: '家で食べる', text: DINNER_LABELS.home },
      none: { chip: 'いらない（外で食べる）', text: DINNER_LABELS.none }
    },
    defaultStyle: 'auto',
    categoryStyles: { ...DEFAULT_CATEGORY_STYLES },
    reminder: { enabled: false, time: '17:30', days: [1, 2, 3, 4, 5] }
  };
}

function clean(v: unknown, fallback: string, max: number): string {
  const s = String(v ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, max);
  return s || fallback;
}

/** 受け取った値を検証して、足りないところは既定で埋める */
export function normalizeOwnerSettings(raw: unknown): OwnerSettings {
  const base = defaultOwnerSettings();
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const sit = (src.situations && typeof src.situations === 'object' ? src.situations : {}) as Record<
    string,
    { chip?: unknown; title?: unknown }
  >;
  for (const k of SITUATION_KEYS) {
    const cur = sit[k] || {};
    base.situations[k] = {
      chip: clean(cur.chip, base.situations[k]!.chip, 16),
      title: clean(cur.title, base.situations[k]!.title, 30)
    };
  }
  const din = (src.dinner && typeof src.dinner === 'object' ? src.dinner : {}) as Record<
    string,
    { chip?: unknown; text?: unknown }
  >;
  for (const k of ['home', 'none'] as const) {
    const cur = din[k] || {};
    base.dinner[k] = {
      chip: clean(cur.chip, base.dinner[k].chip, 16),
      text: clean(cur.text, base.dinner[k].text, 30)
    };
  }
  base.defaultStyle = normalizeNotifyStyle(String(src.defaultStyle ?? 'auto'));
  const cs = (src.categoryStyles && typeof src.categoryStyles === 'object' ? src.categoryStyles : {}) as Record<string, unknown>;
  for (const c of STYLE_CATEGORIES) {
    const v = String(cs[c.key] ?? '');
    if (isConcreteStyle(v)) base.categoryStyles[c.key] = v;
  }
  const rem = (src.reminder && typeof src.reminder === 'object' ? src.reminder : {}) as {
    enabled?: unknown;
    time?: unknown;
    days?: unknown;
  };
  const time = String(rem.time ?? '');
  const days = Array.isArray(rem.days)
    ? Array.from(new Set(rem.days.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort()
    : base.reminder.days;
  base.reminder = {
    enabled: rem.enabled === true,
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : base.reminder.time,
    days
  };
  return base;
}

export async function getOwnerSettings(db: D1Database, ownerId: string): Promise<OwnerSettings> {
  try {
    const row = await db
      .prepare('SELECT settings_json FROM owner_settings WHERE owner_id = ?')
      .bind(ownerId)
      .first<{ settings_json: string }>();
    if (!row) return defaultOwnerSettings();
    return normalizeOwnerSettings(JSON.parse(row.settings_json));
  } catch {
    // テーブル未作成・壊れた JSON は既定で動かす
    return defaultOwnerSettings();
  }
}

export async function saveOwnerSettings(
  db: D1Database,
  ownerId: string,
  raw: unknown
): Promise<OwnerSettings> {
  const settings = normalizeOwnerSettings(raw);
  await db
    .prepare(
      `INSERT INTO owner_settings (owner_id, settings_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(owner_id) DO UPDATE SET settings_json = excluded.settings_json, updated_at = excluded.updated_at`
    )
    .bind(ownerId, JSON.stringify(settings), new Date().toISOString())
    .run();
  return settings;
}

export function situationTitles(settings: OwnerSettings): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of SITUATION_KEYS) out[k] = settings.situations[k]!.title;
  return out;
}

export function notifyStyleChoices(): { id: string; label: string }[] {
  return NOTIFY_STYLES.map((s) => ({ id: s.id, label: s.label }));
}

export function styleCategories(): { key: string; label: string }[] {
  return STYLE_CATEGORIES;
}
