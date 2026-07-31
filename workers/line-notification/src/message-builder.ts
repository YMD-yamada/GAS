export type MessageMode = 'standard' | 'withSchedule';

export const PATTERNS = [
  { id: 'p1', label: '17時半終了', arrival: '19:00前' },
  { id: 'p2', label: '18時前終了', arrival: '19:00すぎ' },
  { id: 'p3', label: '18時半終了', arrival: '20:00前' },
  { id: 'p4', label: '19時半終了', arrival: '21:00前' },
  { id: 'p5', label: '20時半終了', arrival: '22:00前' }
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
    label: '定時（9〜18時）',
    patterns: [
      { label: '17時半終了', arrival: '19:00前' },
      { label: '18時前終了', arrival: '19:00すぎ' },
      { label: '18時半終了', arrival: '20:00前' }
    ]
  },
  overtime: {
    label: '残業多め',
    patterns: [
      { label: '19時半終了', arrival: '21:00前' },
      { label: '20時半終了', arrival: '22:00前' },
      { label: '21時半終了', arrival: '23:00前' }
    ]
  },
  shift: {
    label: 'シフト制',
    patterns: [
      { label: '15時終了', arrival: '16:30前' },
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

/** LINE 送信用: 中央揃えの Flex メッセージ */
export function buildCenteredFlexMessage(text: string): {
  type: 'flex';
  altText: string;
  contents: Record<string, unknown>;
} {
  const lines = text.split('\n').filter((l) => l.length > 0).slice(0, MAX_MESSAGE_LINES);
  const contents = lines.map((line, i) => ({
    type: 'text',
    text: line,
    wrap: true,
    align: 'center',
    size: i === 0 ? 'md' : 'sm',
    weight: i === 0 ? 'bold' : 'regular',
    color: i === 0 ? '#111111' : '#333333',
    margin: i === 0 ? 'none' : 'md'
  }));

  return {
    type: 'flex',
    altText: text.slice(0, 400),
    contents: {
      type: 'bubble',
      size: 'kilo',
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        paddingAll: '16px',
        contents: contents.length
          ? contents
          : [{ type: 'text', text: ' ', align: 'center' }]
      }
    }
  };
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
