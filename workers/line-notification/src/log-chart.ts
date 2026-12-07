/**
 * 送信ログから「グラフ」の返信（LINE Flex メッセージ）を作る。
 * 画像を作らず、LINE の中で棒グラフとして描く（外部サービスに記録を渡さない・どの端末でもくっきり）。
 */

export type ChartLogRow = {
  created_at: string;
  status: string;
  dinner_key: string | null;
  has_schedule: number;
  schedule_time: string | null;
  arrival: string | null;
};

type DayPoint = {
  key: string; // YYYY-MM-DD (JST)
  label: string; // 12/07(日)
  minutes: number | null; // 連絡した時刻（12:00 起点の分。深夜は 24 時以降として数える）
  timeText: string;
  dinnerHome: boolean | null;
  arrival: string;
};

const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const COLOR_HOME = '#16a34a';
const COLOR_OUT = '#94a3b8';

function jstParts(d: Date): { y: number; m: number; d: number; h: number; min: number; w: number } {
  const t = new Date(d.getTime() + 9 * 3600 * 1000);
  return {
    y: t.getUTCFullYear(),
    m: t.getUTCMonth() + 1,
    d: t.getUTCDate(),
    h: t.getUTCHours(),
    min: t.getUTCMinutes(),
    w: t.getUTCDay()
  };
}

function pad(n: number): string {
  return n < 10 ? '0' + n : String(n);
}

/** 深夜 0〜4 時の連絡は「前の日の夜」として数える */
function nightDayKey(iso: string): { key: string; minutes: number; text: string } {
  const d = new Date(iso);
  const p = jstParts(d);
  let minutes = p.h * 60 + p.min;
  let base = d;
  if (p.h < 4) {
    minutes += 24 * 60;
    base = new Date(d.getTime() - 24 * 3600 * 1000);
  }
  const b = jstParts(base);
  return { key: b.y + '-' + pad(b.m) + '-' + pad(b.d), minutes, text: pad(p.h) + ':' + pad(p.min) };
}

export function buildDayPoints(rows: ChartLogRow[], days: number, now = new Date()): DayPoint[] {
  const latest: Record<string, { minutes: number; text: string; row: ChartLogRow }> = {};
  for (const r of rows) {
    if (r.status !== 'SUCCESS') continue;
    const k = nightDayKey(r.created_at);
    const prev = latest[k.key];
    // その日の最後の連絡を採用（訂正を送り直したときに後のほうを見る）
    if (!prev || k.minutes > prev.minutes) latest[k.key] = { minutes: k.minutes, text: k.text, row: r };
  }
  const today = nightDayKey(now.toISOString());
  const [ty, tm, td] = today.key.split('-').map((v) => parseInt(v, 10));
  const out: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(ty!, tm! - 1, td! - i, 3)); // 12:00 JST
    const p = jstParts(d);
    const key = p.y + '-' + pad(p.m) + '-' + pad(p.d);
    const hit = latest[key];
    out.push({
      key,
      label: p.m + '/' + pad(p.d) + '(' + WEEK[p.w] + ')',
      minutes: hit ? hit.minutes : null,
      timeText: hit ? hit.text : '',
      dinnerHome: hit ? hit.row.dinner_key === 'home' : null,
      arrival: hit ? (hit.row.has_schedule ? hit.row.schedule_time || '' : hit.row.arrival || '') : ''
    });
  }
  return out;
}

function minutesText(m: number): string {
  const h = Math.floor(m / 60);
  return (h >= 24 ? '翌' + pad(h - 24) : pad(h)) + ':' + pad(m % 60);
}

export function summarize(points: DayPoint[]): {
  sentDays: number;
  homeDays: number;
  median: string;
  latest: string;
  text: string;
} {
  const sent = points.filter((p) => p.minutes !== null);
  const homeDays = sent.filter((p) => p.dinnerHome).length;
  const mins = sent.map((p) => p.minutes as number).sort((a, b) => a - b);
  const median = mins.length ? minutesText(mins[Math.floor((mins.length - 1) / 2)]!) : '-';
  let latestPoint: DayPoint | null = null;
  for (const p of sent) if (!latestPoint || (p.minutes as number) > (latestPoint.minutes as number)) latestPoint = p;
  const latest = latestPoint ? latestPoint.label + ' ' + minutesText(latestPoint.minutes as number) : '-';
  const text = [
    '📊 直近' + points.length + '日の帰宅連絡',
    '連絡した日: ' + sent.length + '日',
    '家で夕飯: ' + homeDays + '日',
    'いつもの連絡時刻: ' + median,
    '一番遅かった日: ' + latest
  ].join('\n');
  return { sentDays: sent.length, homeDays, median, latest, text };
}

/** 横棒グラフの Flex メッセージ（1通）。返信なので通数にかからない */
export function buildChartMessage(rows: ChartLogRow[], days: number, now = new Date()): unknown {
  const points = buildDayPoints(rows, days, now);
  const sum = summarize(points);
  const sent = points.filter((p) => p.minutes !== null).map((p) => p.minutes as number);
  // 目盛り: 最も早い連絡の1時間前〜最も遅い連絡の後（最低 4 時間幅）
  let lo = sent.length ? Math.floor(Math.min(...sent) / 60) * 60 - 60 : 16 * 60;
  let hi = sent.length ? Math.ceil(Math.max(...sent) / 60) * 60 : 22 * 60;
  if (hi - lo < 240) hi = lo + 240;
  lo = Math.max(0, lo);

  const rowsUi = points.map((p) => {
    const pct = p.minutes === null ? 0 : Math.max(4, Math.round(((p.minutes - lo) / (hi - lo)) * 100));
    const bar =
      p.minutes === null
        ? { type: 'text', text: '—', size: 'xxs', color: '#cbd5e1' }
        : {
            type: 'box',
            layout: 'vertical',
            width: Math.min(100, pct) + '%',
            height: '10px',
            cornerRadius: '5px',
            backgroundColor: p.dinnerHome ? COLOR_HOME : COLOR_OUT,
            contents: []
          };
    return {
      type: 'box',
      layout: 'horizontal',
      alignItems: 'center',
      spacing: 'sm',
      contents: [
        { type: 'text', text: p.label, size: 'xxs', color: '#475569', flex: 3 },
        { type: 'box', layout: 'vertical', flex: 6, justifyContent: 'center', contents: [bar] },
        {
          type: 'text',
          text: p.minutes === null ? ' ' : minutesText(p.minutes),
          size: 'xxs',
          color: '#0f172a',
          align: 'end',
          flex: 2
        }
      ]
    };
  });

  const stat = (label: string, value: string) => ({
    type: 'box',
    layout: 'vertical',
    flex: 1,
    contents: [
      { type: 'text', text: label, size: 'xxs', color: '#64748b', align: 'center' },
      { type: 'text', text: value, size: 'sm', weight: 'bold', color: '#0f172a', align: 'center', wrap: true }
    ]
  });

  return {
    type: 'flex',
    altText: sum.text.slice(0, 400),
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#0f766e',
        paddingAll: '14px',
        contents: [
          { type: 'text', text: '📊 帰宅連絡グラフ', color: '#ffffff', weight: 'bold', size: 'md' },
          {
            type: 'text',
            text: '直近' + days + '日・その日に連絡した時刻',
            color: '#ccfbf1',
            size: 'xxs',
            margin: 'xs'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        paddingAll: '14px',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            contents: [
              stat('連絡した日', sum.sentDays + '日'),
              stat('家で夕飯', sum.homeDays + '日'),
              stat('いつもの時刻', sum.median)
            ]
          },
          { type: 'separator', margin: 'md' },
          {
            type: 'box',
            layout: 'horizontal',
            margin: 'md',
            contents: [
              { type: 'text', text: ' ', flex: 3, size: 'xxs' },
              { type: 'text', text: minutesText(lo), size: 'xxs', color: '#94a3b8', flex: 3 },
              { type: 'text', text: minutesText(hi), size: 'xxs', color: '#94a3b8', align: 'end', flex: 3 },
              { type: 'text', text: ' ', flex: 2, size: 'xxs' }
            ]
          },
          ...rowsUi,
          { type: 'separator', margin: 'md' },
          {
            type: 'box',
            layout: 'horizontal',
            margin: 'md',
            spacing: 'md',
            contents: [
              { type: 'text', text: '■ 家で夕飯', size: 'xxs', color: COLOR_HOME, flex: 0 },
              { type: 'text', text: '■ いらない', size: 'xxs', color: COLOR_OUT, flex: 0 }
            ]
          },
          {
            type: 'text',
            text: '一番遅かった日: ' + sum.latest,
            size: 'xxs',
            color: '#475569',
            wrap: true
          },
          {
            type: 'text',
            text: '「グラフ 7」「グラフ 30」で日数を変えられます',
            size: 'xxs',
            color: '#94a3b8',
            wrap: true
          }
        ]
      }
    }
  };
}
