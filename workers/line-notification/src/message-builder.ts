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
  /** 持ち主が設定画面で変えた題名（なければ既定） */
  titles?: Record<string, string>;
}): string {
  if (input.messageMode === 'withSchedule') {
    return '予定：' + input.scheduleDetail;
  }
  const key = input.situationKey || 'none';
  const custom = input.titles && input.titles[key];
  if (custom) return custom;
  return SITUATION_TITLES[key] ?? SITUATION_TITLES.none;
}

export function buildMessageText(input: {
  messageMode: MessageMode;
  arrival: string;
  dinnerLine: string;
  scheduleTime: string;
  scheduleDetail: string;
  situationKey: string;
  titles?: Record<string, string>;
}): string {
  const title = resolveTitle({
    messageMode: input.messageMode,
    scheduleDetail: input.scheduleDetail,
    situationKey: input.situationKey,
    titles: input.titles
  });

  const arrivalText =
    input.messageMode === 'withSchedule' ? input.scheduleTime : input.arrival;

  const lines = [title, '🕒【到着】' + arrivalText, '🍚【夕飯】' + input.dinnerLine];

  return lines.slice(0, MAX_MESSAGE_LINES).join('\n');
}

export function getSendButtonLabel(): string {
  return 'LINEに送る';
}

export type NotifyStyleId =
  | 'auto'
  | 'random'
  | 'text'
  | 'flexCenter'
  | 'flexHeader'
  | 'flexSoft'
  | 'flexList'
  | 'flexNight'
  | 'flexSplit'
  | 'flexBadge';

export const NOTIFY_STYLES: { id: NotifyStyleId; label: string; concrete?: boolean }[] = [
  { id: 'auto', label: '区分ごと（おすすめ）' },
  { id: 'text', label: 'ふつう', concrete: true },
  { id: 'flexCenter', label: 'カード中央', concrete: true },
  { id: 'flexHeader', label: '見出しつき', concrete: true },
  { id: 'flexSoft', label: 'やわらか', concrete: true },
  { id: 'flexList', label: 'リスト風', concrete: true },
  { id: 'flexNight', label: 'ナイト', concrete: true },
  { id: 'flexSplit', label: '2列カード', concrete: true },
  { id: 'flexBadge', label: 'バッジ', concrete: true }
];

export type ConcreteStyleId = Exclude<NotifyStyleId, 'random' | 'auto'>;

/** 区分（いまの状況＋予定あり）。区分ごとに見た目を決める（2026-12-14 ymd「ランダムでなく残業・通常などの区分で分ける」） */
export const STYLE_CATEGORIES: { key: string; label: string }[] = [
  { key: 'none', label: '通常（そのまま帰る）' },
  { key: 'overtime', label: '残業' },
  { key: 'late', label: '遅れ' },
  { key: 'drinking', label: '飲み会' },
  { key: 'errand', label: '寄り道' },
  { key: 'schedule', label: '予定あり' }
];

/** 区分ごとの見た目の既定。ひと目で区分がわかる色にする */
export const DEFAULT_CATEGORY_STYLES: Record<string, ConcreteStyleId> = {
  none: 'flexHeader', // 緑の見出し＝いつもどおり
  overtime: 'flexNight', // 暗いカード＝残業
  late: 'flexBadge', // 青バッジ＝遅れ
  drinking: 'flexSoft', // やわらか＝飲み会
  errand: 'flexList', // リスト＝寄り道
  schedule: 'flexSplit' // 2列＝予定と時刻
};

/**
 * 送る内容から区分を決める。状況ボタン（残業しそう等）や予定ありを選んだときはそれ。
 * 「そのまま帰る」のときは、時間ボタンで判断する（ymd 2026-12-15「直っていない」→ 時間ボタンで残業を選んでも通常の見た目だったため）:
 * ボタン名に「定時」→通常、「残業」→残業、それ以外は一番上（いちばん早い時間）だけ通常、2つ目からは残業。
 */
export function categoryFor(input: { situationKey: string; hasSchedule: boolean; patternIndex: number; patternLabel?: string }): string {
  if (input.hasSchedule) return 'schedule';
  if (input.situationKey && input.situationKey !== 'none') return input.situationKey;
  const label = String(input.patternLabel || '');
  if (label.includes('定時')) return 'none';
  if (label.includes('残業')) return 'overtime';
  return input.patternIndex > 0 ? 'overtime' : 'none';
}

export function isConcreteStyle(id: string): id is ConcreteStyleId {
  return NOTIFY_STYLES.some((s) => s.concrete && s.id === id);
}

export function normalizeNotifyStyle(raw: string): NotifyStyleId {
  const id = String(raw || 'auto') as NotifyStyleId;
  if (id === 'random') return 'auto'; // ランダムはやめた。前の設定は「区分ごと」に読み替える
  if (NOTIFY_STYLES.some((s) => s.id === id)) return id;
  return 'auto';
}

/** 区分（none / overtime / … / schedule）から見た目を決める */
export function resolveConcreteNotifyStyle(
  style: NotifyStyleId,
  category = 'none',
  map?: Record<string, string>
): ConcreteStyleId {
  if (style !== 'auto' && style !== 'random') return style;
  const chosen = map?.[category];
  if (chosen && isConcreteStyle(chosen)) return chosen;
  return DEFAULT_CATEGORY_STYLES[category] ?? 'flexHeader';
}

function splitMessageLines(text: string): string[] {
  return text.split('\n').filter((l) => l.length > 0).slice(0, MAX_MESSAGE_LINES);
}

function flexBubble(
  altText: string,
  body: Record<string, unknown>
): { type: 'flex'; altText: string; contents: Record<string, unknown> } {
  return {
    type: 'flex',
    altText: altText.slice(0, 400),
    contents: body
  };
}

/** LINE 送信用メッセージ配列を組み立てる */
export function buildLineMessages(
  text: string,
  styleInput: string,
  category = 'none',
  map?: Record<string, string>
): { messages: unknown[]; styleUsed: ConcreteStyleId } {
  const styleUsed = resolveConcreteNotifyStyle(normalizeNotifyStyle(styleInput), category, map);
  const lines = splitMessageLines(text);
  const title = lines[0] || 'おかえり連絡';
  const detail = lines.slice(1);

  if (styleUsed === 'text') {
    return { messages: [{ type: 'text', text }], styleUsed };
  }

  if (styleUsed === 'flexCenter') {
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
      styleUsed,
      messages: [
        flexBubble(text, {
          type: 'bubble',
          size: 'kilo',
          body: {
            type: 'box',
            layout: 'vertical',
            spacing: 'sm',
            paddingAll: '16px',
            contents: contents.length ? contents : [{ type: 'text', text: ' ', align: 'center' }]
          }
        })
      ]
    };
  }

  if (styleUsed === 'flexHeader') {
    return {
      styleUsed,
      messages: [
        flexBubble(text, {
          type: 'bubble',
          size: 'mega',
          header: {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#06C755',
            paddingAll: '14px',
            contents: [
              {
                type: 'text',
                text: title,
                color: '#FFFFFF',
                weight: 'bold',
                size: 'md',
                wrap: true,
                align: 'center'
              }
            ]
          },
          body: {
            type: 'box',
            layout: 'vertical',
            spacing: 'md',
            paddingAll: '16px',
            contents: detail.map((line) => ({
              type: 'text',
              text: line,
              wrap: true,
              size: 'sm',
              color: '#222222'
            }))
          }
        })
      ]
    };
  }

  if (styleUsed === 'flexSoft') {
    return {
      styleUsed,
      messages: [
        flexBubble(text, {
          type: 'bubble',
          size: 'kilo',
          styles: { body: { backgroundColor: '#FFF8F0' } },
          body: {
            type: 'box',
            layout: 'vertical',
            spacing: 'lg',
            paddingAll: '18px',
            contents: [
              {
                type: 'text',
                text: '🏠 おかえり連絡',
                size: 'xs',
                color: '#A67C52',
                weight: 'bold'
              },
              {
                type: 'text',
                text: title,
                wrap: true,
                weight: 'bold',
                size: 'md',
                color: '#3D2C1E'
              },
              ...detail.map((line) => ({
                type: 'text',
                text: line,
                wrap: true,
                size: 'sm',
                color: '#5C4A3A'
              }))
            ]
          }
        })
      ]
    };
  }

  if (styleUsed === 'flexList') {
    return {
      styleUsed,
      messages: [
        flexBubble(text, {
          type: 'bubble',
          size: 'mega',
          body: {
            type: 'box',
            layout: 'vertical',
            spacing: 'sm',
            paddingAll: '14px',
            contents: [
              {
                type: 'text',
                text: title,
                weight: 'bold',
                size: 'md',
                wrap: true,
                color: '#111111'
              },
              { type: 'separator', margin: 'md' },
              ...detail.map((line) => ({
                type: 'box',
                layout: 'horizontal',
                spacing: 'md',
                margin: 'md',
                contents: [
                  {
                    type: 'text',
                    text: line.startsWith('🕒') ? '到着' : line.startsWith('🍚') ? '夕飯' : '・',
                    size: 'xs',
                    color: '#06C755',
                    weight: 'bold',
                    flex: 2
                  },
                  {
                    type: 'text',
                    text: line.replace(/^🕒【到着】/, '').replace(/^🍚【夕飯】/, ''),
                    size: 'sm',
                    color: '#333333',
                    wrap: true,
                    flex: 5
                  }
                ]
              }))
            ]
          }
        })
      ]
    };
  }

  if (styleUsed === 'flexNight') {
    return {
      styleUsed,
      messages: [
        flexBubble(text, {
          type: 'bubble',
          size: 'kilo',
          styles: { body: { backgroundColor: '#1A1F2C' } },
          body: {
            type: 'box',
            layout: 'vertical',
            spacing: 'md',
            paddingAll: '16px',
            contents: [
              {
                type: 'text',
                text: 'おかえり連絡',
                size: 'xs',
                color: '#8B9BB4',
                weight: 'bold'
              },
              {
                type: 'text',
                text: title,
                wrap: true,
                weight: 'bold',
                size: 'md',
                color: '#F3F6FB'
              },
              ...detail.map((line) => ({
                type: 'text',
                text: line,
                wrap: true,
                size: 'sm',
                color: '#C5CEDC'
              }))
            ]
          }
        })
      ]
    };
  }

  if (styleUsed === 'flexSplit') {
    const arrival = (detail[0] || '').replace(/^🕒【到着】/, '') || '—';
    const dinner = (detail[1] || '').replace(/^🍚【夕飯】/, '') || '—';
    return {
      styleUsed,
      messages: [
        flexBubble(text, {
          type: 'bubble',
          size: 'mega',
          body: {
            type: 'box',
            layout: 'vertical',
            spacing: 'md',
            paddingAll: '14px',
            contents: [
              {
                type: 'text',
                text: title,
                weight: 'bold',
                size: 'md',
                wrap: true,
                align: 'center',
                color: '#111111'
              },
              {
                type: 'box',
                layout: 'horizontal',
                spacing: 'md',
                margin: 'lg',
                contents: [
                  {
                    type: 'box',
                    layout: 'vertical',
                    flex: 1,
                    backgroundColor: '#E8F8EE',
                    cornerRadius: '10px',
                    paddingAll: '12px',
                    contents: [
                      {
                        type: 'text',
                        text: '到着',
                        size: 'xs',
                        color: '#06C755',
                        weight: 'bold',
                        align: 'center'
                      },
                      {
                        type: 'text',
                        text: arrival,
                        size: 'sm',
                        color: '#1F2937',
                        wrap: true,
                        align: 'center',
                        margin: 'sm',
                        weight: 'bold'
                      }
                    ]
                  },
                  {
                    type: 'box',
                    layout: 'vertical',
                    flex: 1,
                    backgroundColor: '#FFF4E8',
                    cornerRadius: '10px',
                    paddingAll: '12px',
                    contents: [
                      {
                        type: 'text',
                        text: '夕飯',
                        size: 'xs',
                        color: '#C47A2C',
                        weight: 'bold',
                        align: 'center'
                      },
                      {
                        type: 'text',
                        text: dinner,
                        size: 'sm',
                        color: '#1F2937',
                        wrap: true,
                        align: 'center',
                        margin: 'sm',
                        weight: 'bold'
                      }
                    ]
                  }
                ]
              }
            ]
          }
        })
      ]
    };
  }

  // flexBadge
  return {
    styleUsed,
    messages: [
      flexBubble(text, {
        type: 'bubble',
        size: 'mega',
        body: {
          type: 'box',
          layout: 'horizontal',
          spacing: 'none',
          paddingAll: '0px',
          contents: [
            {
              type: 'box',
              layout: 'vertical',
              width: '8px',
              backgroundColor: '#0D6EFD',
              contents: [{ type: 'filler' }]
            },
            {
              type: 'box',
              layout: 'vertical',
              spacing: 'sm',
              paddingAll: '14px',
              flex: 1,
              contents: [
                {
                  type: 'box',
                  layout: 'horizontal',
                  contents: [
                    {
                      type: 'text',
                      text: 'HOME',
                      size: 'xxs',
                      color: '#FFFFFF',
                      weight: 'bold',
                      align: 'center'
                    }
                  ],
                  backgroundColor: '#0D6EFD',
                  cornerRadius: '999px',
                  paddingAll: '4px',
                  width: '52px'
                },
                {
                  type: 'text',
                  text: title,
                  weight: 'bold',
                  size: 'md',
                  wrap: true,
                  color: '#111111',
                  margin: 'md'
                },
                ...detail.map((line) => ({
                  type: 'text',
                  text: line,
                  wrap: true,
                  size: 'sm',
                  color: '#374151',
                  margin: 'sm'
                }))
              ]
            }
          ]
        }
      })
    ]
  };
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
