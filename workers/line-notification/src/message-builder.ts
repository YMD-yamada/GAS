export type MessageMode = 'standard' | 'withSchedule';

/** 標準の到着パターン（遅め・翌日含む） */
export const PATTERNS = [
  { id: 'p1', label: '17時半終了', arrival: '19:00前' },
  { id: 'p2', label: '18時前終了', arrival: '19:00すぎ' },
  { id: 'p3', label: '18時半終了', arrival: '20:00前' },
  { id: 'p4', label: '19時終了', arrival: '20:30前' },
  { id: 'p5', label: '19時半終了', arrival: '21:00前' },
  { id: 'p6', label: '20時終了', arrival: '21:30前' },
  { id: 'p7', label: '20時半終了', arrival: '22:00前' },
  { id: 'p8', label: '21時終了', arrival: '22:30前' },
  { id: 'p9', label: '21時半終了', arrival: '23:00前' },
  { id: 'p10', label: '22時終了', arrival: '23:30前' },
  { id: 'p11', label: '22時半終了', arrival: '翌日 00:00' },
  { id: 'p12', label: '23時終了', arrival: '翌日 00:30' },
  { id: 'p13', label: '23時半終了', arrival: '翌日 01:00' }
] as const;

/** 旧デフォルト（5件）— 自動差し替え判定用 */
export const LEGACY_DEFAULT_ARRIVALS = [
  '19:00前',
  '19:00すぎ',
  '20:00前',
  '21:00前',
  '22:00前'
] as const;

/** 夕飯は「家で食べる」か「いらない（外で食べる）」の2択。eatOut は後方互換で none 扱い */
export const DINNER_LABELS: Record<string, string> = {
  home: '家で食べます',
  none: 'いりません',
  eatOut: 'いりません'
};

export function normalizeDinnerKey(key: string): 'home' | 'none' {
  if (key === 'home') return 'home';
  return 'none';
}

/** 1行目の題名（状態） */
export const SITUATION_TITLES: Record<string, string> = {
  none: 'そのまま帰ります',
  overtime: '残業になりそうです',
  drinking: '飲み会があります',
  late: '少し遅れそうです',
  errand: '寄り道があります'
};

export const PATTERN_PRESETS: Record<string, { label: string; patterns: { label: string; arrival: string }[] }> = {
  regular: {
    label: '定時寄り',
    patterns: [
      { label: '17時半終了', arrival: '19:00前' },
      { label: '18時前終了', arrival: '19:00すぎ' },
      { label: '18時半終了', arrival: '20:00前' },
      { label: '19時終了', arrival: '20:30前' },
      { label: '19時半終了', arrival: '21:00前' }
    ]
  },
  overtime: {
    label: '残業多め',
    patterns: [
      { label: '19時半終了', arrival: '21:00前' },
      { label: '20時半終了', arrival: '22:00前' },
      { label: '21時半終了', arrival: '23:00前' },
      { label: '22時半終了', arrival: '翌日 00:00' },
      { label: '23時終了', arrival: '翌日 00:30' }
    ]
  },
  late: {
    label: '遅め全部（標準）',
    patterns: PATTERNS.map((p) => ({ label: p.label, arrival: p.arrival }))
  },
  shift: {
    label: 'シフト制',
    patterns: [
      { label: '15時終了', arrival: '16:30前' },
      { label: '18時終了', arrival: '19:30前' },
      { label: '22時終了', arrival: '23:00前' },
      { label: '翌1時終了', arrival: '翌2:00前' }
    ]
  }
};

export const FREE_MONTHLY_SEND_LIMIT = 30;
export const FREE_PATTERN_LIMIT = 3;
export const MAX_MESSAGE_LINES = 3;

export function resolveMessageMode(hasSchedule: boolean): MessageMode {
  return hasSchedule ? 'withSchedule' : 'standard';
}

export function resolveTitle(input: {
  messageMode: MessageMode;
  scheduleDetail: string;
  situationKey: string;
}): string {
  if (input.messageMode === 'withSchedule') {
    return '予定：' + input.scheduleDetail;
  }
  const key = input.situationKey || 'none';
  return SITUATION_TITLES[key] ?? SITUATION_TITLES.none;
}

export function buildMessageText(input: {
  messageMode: MessageMode;
  arrival: string;
  dinnerLine: string;
  scheduleTime: string;
  scheduleDetail: string;
  situationKey: string;
}): string {
  const title = resolveTitle({
    messageMode: input.messageMode,
    scheduleDetail: input.scheduleDetail,
    situationKey: input.situationKey
  });

  const arrivalText =
    input.messageMode === 'withSchedule' ? input.scheduleTime : input.arrival;

  const lines = [title, '🕒【到着】' + arrivalText, '🍚【夕飯】' + input.dinnerLine];

  return lines.slice(0, MAX_MESSAGE_LINES).join('\n');
}

export function getSendButtonLabel(): string {
  return 'LINEに送る';
}

/** クライアントプレビュー用（page-html / liff-html に埋め込み） */
export function getMessageBuilderClientScript(): string {
  return `
var SITUATION_TITLES = {
  none: 'そのまま帰ります',
  overtime: '残業になりそうです',
  drinking: '飲み会があります',
  late: '少し遅れそうです',
  errand: '寄り道があります'
};
var MAX_MESSAGE_LINES = 3;
function resolveMessageMode(hasSchedule) {
  return hasSchedule ? 'withSchedule' : 'standard';
}
function resolveTitle(opts) {
  if (opts.messageMode === 'withSchedule') {
    return '予定：' + opts.scheduleDetail;
  }
  var key = opts.situationKey || 'none';
  return SITUATION_TITLES[key] || SITUATION_TITLES.none;
}
function buildMessageText(opts) {
  var title = resolveTitle({
    messageMode: opts.messageMode,
    scheduleDetail: opts.scheduleDetail,
    situationKey: opts.situationKey
  });
  var arrivalText = opts.messageMode === 'withSchedule' ? opts.scheduleTime : opts.arrival;
  var lines = [title, '🕒【到着】' + arrivalText, '🍚【夕飯】' + opts.dinnerLine];
  return lines.slice(0, MAX_MESSAGE_LINES).join('\\n');
}
function getSendButtonLabel() {
  return 'LINEに送る';
}
`.trim();
}
