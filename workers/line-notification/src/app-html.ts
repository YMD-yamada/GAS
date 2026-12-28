/**
 * 第三者向け「おかえり連絡」専用アプリ（/app）。
 * 公式アカウント・API キー・登録なしで使える。送信は LINE の共有（line.me/R/share）、
 * 設定と記録は端末の localStorage だけに置き、サーバーには送らない。オフラインでも開ける（/app-sw.js）。
 */
export type AppPageConfig = {
  mode: 'app' | 'line';
  /** LINE 版の API の前置き（自分用は ''、各自のボットは /b/<id>） */
  api?: string;
  ownerId?: string;
  botName?: string;
  canDelete?: boolean;
  hasDestination?: boolean;
};

/**
 * 専用アプリ（/app）と LINE 版（/ と /b/<id>/）の画面。中身と使い勝手は同じで、送り方だけ違う（2026-12-16 ymd）。
 * - app: LINE の共有で送る。設定と記録は端末の中
 * - line: ボットが家族の LINE グループに送る。設定と記録はサーバー（定時の LINE ボタンも同じ項目を使う）
 */
export function buildAppHtml(cfg: AppPageConfig = { mode: 'app' }): string {
  const line = cfg.mode === 'line';
  const title = line ? (cfg.botName ? cfg.botName + ' — 帰宅LINE' : '帰宅LINE') : 'おかえり連絡';
  const manifest = line ? (cfg.api ? cfg.api + '/manifest.json' : '/manifest.json') : '/app.webmanifest';
  const cfgJson = JSON.stringify({
    mode: cfg.mode,
    api: cfg.api || '',
    ownerId: cfg.ownerId || '',
    botName: cfg.botName || '',
    canDelete: !!cfg.canDelete,
    hasDestination: cfg.hasDestination !== false
  }).replace(/</g, '\\u003c');
  const escHtml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#0f766e" />
<title>${escHtml(title)}</title>
<link rel="manifest" href="${manifest}" />
<link rel="icon" href="/app-icon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/app-icon.svg" />
<style>
  :root { --ink:#0f172a; --sub:#64748b; --line:#e2e8f0; --bg:#f1f5f4; --main:#0f766e; --main2:#ccfbf1; --line-green:#06c755; --home:#16a34a; --out:#94a3b8; }
  * { box-sizing:border-box; }
  html,body { margin:0; background:var(--bg); color:var(--ink); font-family: system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif; -webkit-text-size-adjust:100%; }
  .wrap { max-width:520px; margin:0 auto; padding:14px 14px 210px; }
  header { display:flex; align-items:center; gap:10px; padding:6px 2px 12px; }
  header img { width:36px; height:36px; border-radius:10px; }
  header h1 { font-size:18px; margin:0; }
  header p { margin:0; font-size:12px; color:var(--sub); }
  .tabs { display:flex; gap:6px; background:#fff; border:1px solid var(--line); border-radius:14px; padding:4px; margin-bottom:12px; }
  .tabs button { flex:1; border:0; background:transparent; padding:10px 0; border-radius:10px; font-size:14px; font-weight:700; color:var(--sub); }
  .tabs button.on { background:var(--main); color:#fff; }
  .card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:14px; margin-bottom:12px; }
  .label { font-size:13px; font-weight:800; margin:0 0 8px; display:flex; align-items:center; gap:6px; }
  .num { display:inline-grid; place-items:center; width:20px; height:20px; border-radius:50%; background:var(--main); color:#fff; font-size:12px; }
  .chips { display:flex; flex-wrap:wrap; gap:8px; }
  .chip { border:1.5px solid var(--line); background:#fff; border-radius:999px; padding:9px 14px; font-size:14px; color:var(--ink); }
  .chip.on { border-color:var(--main); background:var(--main2); color:#134e4a; font-weight:700; }
  input[type=text], input[type=time], textarea, select { width:100%; border:1.5px solid var(--line); border-radius:10px; padding:10px; font-size:15px; font-family:inherit; background:#fff; }
  .hint { font-size:12px; color:var(--sub); margin:6px 0 0; }
  .dock { position:fixed; left:0; right:0; bottom:0; background:rgba(255,255,255,.97); border-top:1px solid var(--line); padding:10px 14px calc(10px + env(safe-area-inset-bottom)); }
  .dock-in { max-width:520px; margin:0 auto; }
  .bubble { background:#e7f7ee; border-radius:14px; padding:10px 12px; font-size:14px; line-height:1.55; white-space:pre-wrap; margin-bottom:8px; max-height:96px; overflow:auto; }
  .row { display:flex; gap:8px; }
  .btn { border:0; border-radius:12px; padding:14px; font-size:16px; font-weight:800; }
  .btn-line { flex:1; background:var(--line-green); color:#fff; }
  .btn-sub { background:#fff; border:1.5px solid var(--line); color:var(--ink); font-size:14px; padding:12px; }
  .btn-main { background:var(--main); color:#fff; width:100%; }
  .btn-danger { background:#fff; color:#b91c1c; border:1.5px solid #fecaca; font-size:14px; padding:10px; }
  .stats { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:10px; }
  .stat { background:#f8fafc; border-radius:12px; padding:10px 6px; text-align:center; }
  .stat b { display:block; font-size:18px; }
  .stat span { font-size:11px; color:var(--sub); }
  .log { border-top:1px solid var(--line); padding:9px 0; font-size:13px; }
  .log small { color:var(--sub); }
  .pair { display:grid; grid-template-columns:auto 1fr 1.3fr auto; gap:6px; margin-bottom:6px; align-items:center; background:var(--bg); border-radius:10px; }
  .pair.drag { position:relative; z-index:5; box-shadow:0 6px 18px rgba(15,23,42,.18); background:#fff; }
  .grip { width:28px; height:36px; display:grid; place-items:center; color:var(--sub); font-size:18px; cursor:grab; touch-action:none; user-select:none; -webkit-user-select:none; }
  .savebar { position:fixed; left:0; right:0; bottom:0; z-index:8; padding:10px 14px calc(10px + env(safe-area-inset-bottom)); background:#fff7ed; border-top:2px solid #fdba74; }
  .savebar-in { max-width:520px; margin:0 auto; display:flex; gap:10px; align-items:center; }
  .savebar p { flex:1; margin:0; font-size:13px; font-weight:700; color:#9a3412; }
  .savebar .btn { width:auto; padding:12px 18px; }
  .pair input { padding:8px; font-size:14px; }
  .x { border:0; background:#f1f5f9; border-radius:8px; width:34px; height:36px; font-size:16px; color:var(--sub); }
  .seg { display:flex; gap:6px; }
  .seg button { flex:1; }
  .toast { position:fixed; left:50%; bottom:170px; transform:translateX(-50%); background:#0f172a; color:#fff; padding:10px 16px; border-radius:999px; font-size:13px; opacity:0; transition:opacity .2s; pointer-events:none; z-index:9; }
  .toast.on { opacity:.95; }
  .hide { display:none !important; }
  .legend { display:flex; gap:12px; font-size:11px; color:var(--sub); margin-top:4px; }
  .legend i { display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:4px; vertical-align:-1px; }
  .install { margin:0 0 10px; }
  .instrow { display:flex; gap:6px; align-items:center; }
  .instopen { flex:1; text-align:left; border:1px dashed var(--main2); background:#f0fdf8; color:var(--main); border-radius:12px; padding:10px 12px; font-size:14px; font-weight:700; transition:transform .12s; }
  .instopen:active, .instx:active { transform:scale(0.97); }
  .instx { border:0; background:none; color:var(--sub); width:40px; height:40px; font-size:16px; }
  .install ol { margin:8px 0 0; padding:10px 12px 10px 2em; font-size:13px; line-height:1.7; background:#fff; border-radius:12px; border:1px solid var(--line); }
  details.more summary { cursor:pointer; list-style:none; }
  details.more summary::-webkit-details-marker { display:none; }
  details.more summary::after { content:' ▾'; color:var(--sub); }
  details.more[open] summary::after { content:' ▴'; }
  .bubble.flash { animation: bubble-flash .35s ease; }
  @keyframes bubble-flash { 0% { transform:scale(0.97); background:#d1fae5; } 100% { transform:scale(1); } }
  @media (prefers-reduced-motion: reduce) { .bubble.flash { animation:none; } }
  .note { font-size:12px; color:var(--sub); line-height:1.6; }
  .line-only { display:none; }
  body.line .line-only { display:block; }
  body.line .app-only { display:none !important; }
  .cardnote { font-size:12px; color:var(--sub); margin:6px 2px 0; }
  .catrow { display:grid; grid-template-columns:1fr 1.3fr; gap:8px; align-items:center; margin-bottom:6px; font-size:13px; }
  .catrow select { padding:8px; border:1px solid var(--line); border-radius:10px; font-size:14px; background:#fff; }
  a { color:var(--main); }
</style>
</head>
<body class="${line ? 'line' : ''}">
<div class="wrap">
  <header>
    <img src="/app-icon.svg" alt="" />
    <div><h1>${line ? '帰宅LINE' : 'おかえり連絡'}</h1><p>${line ? 'ボットが家族の LINE に自動で送ります' + (cfg.botName ? '（' + escHtml(cfg.botName) + '）' : '') : '登録なし・無料。記録はこのスマホの中だけ'}</p></div>
  </header>

  <nav class="tabs" role="tablist">
    <button class="on" data-tab="send">送る</button>
    <button data-tab="log">記録・グラフ</button>
    <button data-tab="set">設定</button>
  </nav>

  <section id="tab-send">
    <div class="install hide" id="installCard">
      <div class="instrow">
        <button class="instopen" id="installOpen" type="button">📲 ホーム画面に置く</button>
        <button class="instx" id="installClose" type="button" aria-label="閉じる">✕</button>
      </div>
      <ol id="installHow" class="hide"></ol>
    </div>
    <div class="card">
      <p class="label"><span class="num">1</span>いまの状況</p>
      <div class="chips" id="sitChips"></div>
      <div id="planBox" class="hide" style="margin-top:10px">
        <input type="text" id="planText" maxlength="40" placeholder="予定の内容（例：買い物、病院）" />
      </div>
    </div>
    <div class="card">
      <p class="label"><span class="num">2</span>家に着く時間</p>
      <div class="chips" id="arrChips"></div>
    </div>
    <div class="card">
      <p class="label"><span class="num">3</span>夕飯</p>
      <div class="chips" id="dinChips"></div>
    </div>
    <p class="note line-only" id="noDest">まだ送り先が決まっていません。ボットを家族の LINE グループに招待してください。</p>
  </section>

  <section id="tab-log" class="hide">
    <div class="card">
      <p class="label">直近の帰宅連絡</p>
      <div class="seg" style="margin-bottom:10px">
        <button class="chip" data-days="7">7日</button>
        <button class="chip on" data-days="14">14日</button>
        <button class="chip" data-days="30">30日</button>
      </div>
      <div class="stats">
        <div class="stat"><b id="stDays">0日</b><span>連絡した日</span></div>
        <div class="stat"><b id="stHome">0日</b><span>家で夕飯</span></div>
        <div class="stat"><b id="stMed">-</b><span>いつもの時刻</span></div>
      </div>
      <div id="chart"></div>
      <div class="legend"><span><i style="background:var(--home)"></i>家で夕飯</span><span><i style="background:var(--out)"></i>いらない</span><span>棒＝その日に連絡した時刻</span></div>
    </div>
    <div class="card">
      <p class="label">記録（新しい順）</p>
      <div id="logList"></div>
      <div class="row" style="margin-top:10px">
        <button class="btn btn-sub" id="btnCsv" style="flex:1">CSVで書き出す</button>
        <button class="btn btn-danger app-only" id="btnClear">記録を全部消す</button>
      </div>
      <p class="hint">記録は「LINEで送る」などを押した時点で、このスマホの中に残ります。サーバーには送りません。</p>
    </div>
  </section>

  <section id="tab-set" class="hide">
    <div class="card">
      <p class="label">家に着く時間のボタン</p>
      <p class="hint" style="margin:0 0 8px">メモ ｜ 家族に届く文</p>
      <div id="setArr"></div>
      <button class="btn btn-sub" id="btnAddArr">＋ 行を足す</button>
    </div>
    <div class="card">
      <p class="label">状況のボタン（1行目）</p>
      <p class="hint" style="margin:0 0 8px">ボタン ｜ 家族に届く1行目</p>
      <div id="setSit"></div>
      <button class="btn btn-sub" id="btnAddSit">＋ 行を足す</button>
    </div>
    <div class="card">
      <p class="label">夕飯のボタン（3行目）</p>
      <p class="hint" style="margin:0 0 8px">ボタン ｜ 家族に届く文</p>
      <div id="setDin"></div>
      <button class="btn btn-sub" id="btnAddDin">＋ 行を足す</button>
    </div>
    <div class="card" id="remCard">
      <p class="label">🔔 毎日のお知らせ</p>
      <p class="hint app-only" style="margin:0 0 8px">この時刻にスマホへ通知</p>
      <p class="hint line-only" style="margin:0 0 8px">この時刻に LINE で「何時に帰る？」（ボタン2回で家族へ）</p>
      <div class="row" style="align-items:center;flex-wrap:wrap">
        <input type="time" id="remTime" value="17:30" style="width:130px" />
        <div class="chips" id="remDays"></div>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn btn-main" id="btnRemOn" style="flex:1">お知らせをオンにする</button>
        <button class="btn btn-sub hide" id="btnRemOff">オフ</button>
      </div>
      <p class="hint" id="remState"></p>
      <details class="hint more"><summary>くわしく</summary>
        時刻を過ぎてもまだ連絡していない日は、アプリのアイコンに印（バッジ）が付きます（ホーム画面・デスクトップに置いたとき）。
        <span class="app-only">iPhone は「共有」→「ホーム画面に追加」で置いたアプリから開いたときだけ使えます（iOS 16.4 以上）。お知らせを使う場合だけ、通知の宛先と時刻・曜日をサーバーに置きます（連絡の中身や記録は送りません）。</span>
      </details>
    </div>
    <div class="card">
      <p class="label">最後に付ける一言（なくてもOK）</p>
      <input type="text" id="setSign" maxlength="30" placeholder="例：— パパより" />
    </div>
    <button class="btn btn-main" id="btnSaveSet">保存する</button>
    <p class="hint" style="text-align:center"><button class="btn btn-sub" id="btnResetSet" style="margin-top:8px">最初の状態に戻す</button></p>
    <div class="card line-only">
      <p class="label">カードの見た目（区分ごと）</p>
      <details class="hint more" style="margin:0 0 8px"><summary>区分の決まり方</summary>区分は状況ボタンの名前（残業・遅れ・飲み会・寄り道・予定あり）で決まり、「そのまま帰る」のときは時間ボタンのメモ（定時／残業）か、一番上の時間かどうかで決まります。</details>
      <div id="catList"></div>
    </div>
    <div class="card note line-only">
      <b>LINE 版について</b><br />
      設定と記録はサーバーに置き、パスキーでログインした人だけが見られます。LINE で「グラフ」と送ると、記録のグラフが返ってきます。<br />
      <a href="/logout?o=${encodeURIComponent(cfg.ownerId || '__personal__')}">この端末からログアウト</a> · <a href="${cfg.api || ''}/old">前の画面</a> · <a href="/privacy">プライバシー</a>
      <div id="dangerBox" class="${cfg.canDelete ? '' : 'hide'}" style="margin-top:10px"><button class="btn btn-danger" id="btnDeleteBot" type="button">このボットの登録を消す</button><br />鍵・設定・記録・パスキーをすべて消します。元に戻せません。</div>
    </div>
    <details class="card app-only more">
      <summary class="label">🤖 LINE のボットから自動で送る（上級）</summary>
      <ol class="note" style="padding-left:1.3em;margin:6px 0">
        <li>決めた時刻に、ボットが LINE で「何時に帰る？」とボタン付きで聞いてくる</li>
        <li>ボタンを2回押すだけで、ボットが家族のグループに送る（送り先を選ばなくてよい）</li>
        <li>ボットに「グラフ」と送ると、帰った時刻のグラフが返ってくる</li>
      </ol>
      <p class="hint" style="margin:0 0 8px">約20分。無料プランは月200通まで（グループに送ると人数分を数えます）。</p>
      <a class="btn btn-sub" href="/start" style="display:block;text-align:center;text-decoration:none">手順を見る</a>
    </details>
    <div class="card note app-only">
      <b>このアプリについて</b><br />
      登録・ログインはいりません。設定と記録はこのスマホのブラウザの中だけに保存され、作者を含めて誰にも送られません（「毎日のお知らせ」をオンにしたときだけ、通知の宛先と時刻をサーバーに置きます）。ネットがなくても開けます（送るときは LINE を使います）。<br />
      <a href="/privacy">プライバシーと利用規約</a>
    </div>
  </section>
</div>

<div class="dock" id="dock">
  <div class="dock-in">
    <div class="bubble" id="preview"></div>
    <p class="cardnote line-only" id="cardNote"></p>
    <div class="row">
      <button class="btn btn-line" id="btnLine">LINEで送る</button>
      <button class="btn btn-sub app-only" id="btnShare">ほか</button>
      <button class="btn btn-sub" id="btnCopy">コピー</button>
    </div>
  </div>
</div>
<div class="savebar hide" id="saveBar" role="status">
  <div class="savebar-in">
    <p>変更がまだ保存されていません</p>
    <button class="btn btn-sub" id="saveBarUndo" type="button">戻す</button>
    <button class="btn btn-main" id="saveBarSave" type="button">保存する</button>
  </div>
</div>
<div class="toast" id="toast"></div>

<script>window.OKAERI_CFG = ${cfgJson};</script>
<script>
(function () {
  var NL = String.fromCharCode(10);
  var CFG = window.OKAERI_CFG || { mode: 'app' };
  var LINE = CFG.mode === 'line';
  var API = CFG.api || '';
  var KEY_SET = LINE ? 'okaeri_line_settings_' + (CFG.ownerId || '') : 'okaeri_app_settings_v1';
  var KEY_LOG = LINE ? 'okaeri_line_log_cache_' + (CFG.ownerId || '') : 'okaeri_app_log_v1';
  var DEFAULTS = {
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

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load(key, fb) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v || fb; } catch (e) { return fb; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { toast('保存できませんでした（ブラウザの設定を確認してください）'); } }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function $(id) { return document.getElementById(id); }

  var settings = load(KEY_SET, clone(DEFAULTS));
  if (!settings.arrivals || !settings.arrivals.length) settings = clone(DEFAULTS);
  var logs = load(KEY_LOG, []);
  var state = { sit: 0, arr: 0, din: 0 };
  var chartDays = 14;

  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  // ---------- 送る ----------
  function chips(el, list, labelKey, cur, onPick) {
    el.innerHTML = list.map(function (x, i) {
      return '<button class="chip' + (i === cur ? ' on' : '') + '" data-i="' + i + '">' + esc(x[labelKey]) + '</button>';
    }).join('');
    Array.prototype.forEach.call(el.querySelectorAll('button'), function (b) {
      b.onclick = function () { onPick(parseInt(b.getAttribute('data-i'), 10)); };
    });
  }

  function guessArrival() {
    // いまの時刻 + 約1時間に一番近いボタンを最初に選ぶ
    var now = new Date(); var target = now.getHours() * 60 + now.getMinutes() + 60;
    var best = 0, bestDiff = 1e9;
    settings.arrivals.forEach(function (a, i) {
      var m = String(a.text).match(/(\\d{1,2}):(\\d{2})/); if (!m) return;
      var mins = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      if (/翌/.test(a.text)) mins += 1440;
      var d = Math.abs(mins - target); if (d < bestDiff) { bestDiff = d; best = i; }
    });
    return best;
  }

  function messageText() {
    var s = settings.situations[state.sit] || settings.situations[0];
    var title = s.plan ? (s.text || '予定：') + (($('planText').value || '').trim() || '（内容）') : s.text;
    var a = settings.arrivals[state.arr] || { text: '' };
    var d = settings.dinners[state.din] || { text: '' };
    var lines = [title, '🕒【到着】' + a.text, '🍚【夕飯】' + d.text];
    if (settings.sign) lines.push(settings.sign);
    return lines.join(NL);
  }

  function renderSend() {
    if (state.sit >= settings.situations.length) state.sit = 0;
    if (state.arr >= settings.arrivals.length) state.arr = 0;
    if (state.din >= settings.dinners.length) state.din = 0;
    chips($('sitChips'), settings.situations, 'chip', state.sit, function (i) { state.sit = i; renderSend(); });
    chips($('arrChips'), settings.arrivals.map(function (a) { return { label: a.text + (a.memo ? '（' + a.memo + '）' : '') }; }), 'label', state.arr, function (i) { state.arr = i; renderSend(); });
    chips($('dinChips'), settings.dinners, 'chip', state.din, function (i) { state.din = i; renderSend(); });
    var s = settings.situations[state.sit];
    $('planBox').classList.toggle('hide', !(s && s.plan));
    $('preview').textContent = messageText();
    var pv = $('preview'); pv.classList.remove('flash'); void pv.offsetWidth; pv.classList.add('flash');
    if (LINE) updateCardNote();
  }
  $('planText').addEventListener('input', function () { $('preview').textContent = messageText(); });

  function record(via) {
    var s = settings.situations[state.sit] || {};
    var a = settings.arrivals[state.arr] || {};
    var d = settings.dinners[state.din] || {};
    logs.unshift({ at: new Date().toISOString(), via: via, situation: s.chip || '', arrival: a.text || '', dinner: LINE ? (d.text || '') : (d.chip || ''), home: !!d.home, text: messageText() });
    if (logs.length > 2000) logs.length = 2000;
    save(KEY_LOG, logs);
    updateBadge();
  }

  // ---- アイコンの印（バッジ）: お知らせの曜日・時刻を過ぎて、今日まだ連絡していないとき ----
  function todayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function sentToday() {
    var now = new Date();
    return logs.some(function (l) { var t = new Date(l.at); return todayKey(t) === todayKey(now); });
  }
  function shouldBadge() {
    if (typeof rem === 'undefined' || !rem.on || sentToday()) return false;
    var now = new Date();
    if (rem.days.indexOf(now.getDay()) < 0) return false;
    var hm = String(rem.time || '17:30').split(':');
    return now.getHours() * 60 + now.getMinutes() >= parseInt(hm[0], 10) * 60 + parseInt(hm[1] || '0', 10);
  }
  function updateBadge() {
    var on = shouldBadge();
    try {
      if (navigator.setAppBadge) { if (on) navigator.setAppBadge(1).catch(function () {}); else navigator.clearAppBadge().catch(function () {}); }
    } catch (e) {}
    // お知らせが届いたとき（アプリが閉じていても）印を付けるか決めるために、今日送ったかを置いておく
    try {
      if (window.caches) caches.open('okaeri-state').then(function (c) { return c.put('/app-state/sent', new Response(sentToday() ? todayKey(new Date()) : '')); }).catch(function () {});
    } catch (e) {}
  }

  $('btnLine').onclick = function () {
    var text = messageText();
    if (LINE) {
      var s0 = settings.situations[state.sit] || {};
      var plan = ($('planText').value || '').trim();
      if (s0.plan && !plan) { toast('予定の内容を入れてください'); return; }
      var btn = $('btnLine'); btn.disabled = true; btn.textContent = '送っています…';
      fetch(API + '/api/send-app', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sit: state.sit, arr: state.arr, din: state.din, plan: plan }) })
        .then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
        .then(function (o) {
          btn.disabled = false; btn.textContent = 'LINEに送る（自動）';
          if (o.r.status === 401) { location.href = '/login?next=' + encodeURIComponent(location.pathname); return; }
          if (!o.j.ok) { toast(o.j.error || '送れませんでした'); return; }
          record('LINE（自動）'); toast('家族の LINE に送りました'); $('planText').value = ''; renderSend();
        })
        .catch(function () { btn.disabled = false; btn.textContent = 'LINEに送る（自動）'; toast('通信できませんでした。電波のよい所でもう一度押してください'); });
      return;
    }
    record('LINE');
    location.href = 'https://line.me/R/share?text=' + encodeURIComponent(text);
  };
  $('btnShare').onclick = function () {
    var text = messageText();
    if (navigator.share) {
      navigator.share({ text: text }).then(function () { record('共有'); toast('記録しました'); }).catch(function () {});
    } else { copyText(text, '共有'); }
  };
  $('btnCopy').onclick = function () { copyText(messageText(), 'コピー'); };
  function copyText(text, via) {
    var done = function () { record(via); toast('コピーしました。貼り付けて送ってください'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta);
  }

  // ---------- 記録・グラフ ----------
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  var WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  function nightKey(d) {
    // 深夜0〜4時の連絡は前の日の夜として数える
    var mins = d.getHours() * 60 + d.getMinutes(); var base = new Date(d.getTime());
    if (d.getHours() < 4) { mins += 1440; base = new Date(d.getTime() - 86400000); }
    return { key: base.getFullYear() + '-' + pad(base.getMonth() + 1) + '-' + pad(base.getDate()), mins: mins };
  }
  function mtext(m) { var h = Math.floor(m / 60); return (h >= 24 ? '翌' + pad(h - 24) : pad(h)) + ':' + pad(m % 60); }

  function renderLog() {
    var latest = {};
    logs.forEach(function (l) {
      var k = nightKey(new Date(l.at));
      if (!latest[k.key] || k.mins > latest[k.key].mins) latest[k.key] = { mins: k.mins, home: l.home };
    });
    var pts = []; var today = nightKey(new Date());
    var tp = today.key.split('-');
    for (var i = chartDays - 1; i >= 0; i--) {
      var d = new Date(parseInt(tp[0], 10), parseInt(tp[1], 10) - 1, parseInt(tp[2], 10) - i, 12);
      var key = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      var hit = latest[key];
      pts.push({ label: (d.getMonth() + 1) + '/' + pad(d.getDate()), week: WEEK[d.getDay()], mins: hit ? hit.mins : null, home: hit ? hit.home : null });
    }
    var sent = pts.filter(function (p) { return p.mins !== null; });
    var sorted = sent.map(function (p) { return p.mins; }).sort(function (a, b) { return a - b; });
    $('stDays').textContent = sent.length + '日';
    $('stHome').textContent = sent.filter(function (p) { return p.home; }).length + '日';
    $('stMed').textContent = sorted.length ? mtext(sorted[Math.floor((sorted.length - 1) / 2)]) : '-';

    // 縦棒グラフ（SVG）: 高さ＝その日に連絡した時刻
    var lo = sorted.length ? Math.floor(sorted[0] / 60) * 60 - 60 : 960;
    var hi = sorted.length ? Math.ceil(sorted[sorted.length - 1] / 60) * 60 : 1320;
    if (hi - lo < 240) hi = lo + 240;
    var W = 340, H = 190, L = 40, B = 34, T = 8, R = 6;
    var cw = (W - L - R) / pts.length; var bw = Math.max(4, Math.min(18, cw * 0.62));
    var y = function (m) { return T + (H - T - B) * (1 - (m - lo) / (hi - lo)); };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="連絡した時刻のグラフ">';
    var step = (hi - lo) > 480 ? 120 : 60;
    for (var g = lo; g <= hi; g += step) {
      svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#e2e8f0" />';
      svg += '<text x="' + (L - 4) + '" y="' + (y(g) + 4) + '" font-size="10" text-anchor="end" fill="#64748b">' + mtext(g) + '</text>';
    }
    pts.forEach(function (p, i) {
      var cx = L + cw * i + cw / 2;
      if (p.mins !== null) {
        var top = y(p.mins);
        svg += '<rect x="' + (cx - bw / 2) + '" y="' + top + '" width="' + bw + '" height="' + Math.max(2, H - B - top) + '" rx="3" fill="' + (p.home ? '#16a34a' : '#94a3b8') + '"><title>' + p.label + ' ' + mtext(p.mins) + '</title></rect>';
      }
      var every = pts.length > 16 ? 5 : pts.length > 8 ? 2 : 1;
      if ((pts.length - 1 - i) % every === 0) {
        svg += '<text x="' + cx + '" y="' + (H - B + 14) + '" font-size="9.5" text-anchor="middle" fill="#475569">' + p.label + '</text>';
        svg += '<text x="' + cx + '" y="' + (H - B + 26) + '" font-size="9" text-anchor="middle" fill="' + (p.week === '日' ? '#dc2626' : p.week === '土' ? '#2563eb' : '#94a3b8') + '">' + p.week + '</text>';
      }
    });
    svg += '</svg>';
    $('chart').innerHTML = svg;

    $('logList').innerHTML = logs.length ? logs.slice(0, 60).map(function (l) {
      var d = new Date(l.at);
      return '<div class="log"><small>' + (d.getMonth() + 1) + '/' + d.getDate() + '(' + WEEK[d.getDay()] + ') ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '・' + esc(l.via) + '</small><br />' + esc(l.situation) + '／着 ' + esc(l.arrival) + '／夕飯 ' + esc(l.dinner) + '</div>';
    }).join('') : '<p class="note">まだ記録がありません。「送る」から1回送るとここに出ます。</p>';
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-days]'), function (b) {
    b.onclick = function () {
      chartDays = parseInt(b.getAttribute('data-days'), 10);
      Array.prototype.forEach.call(document.querySelectorAll('[data-days]'), function (x) { x.classList.toggle('on', x === b); });
      renderLog();
    };
  });
  $('btnCsv').onclick = function () {
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var rows = [['日時', '送り方', '状況', '到着', '夕飯', '本文'].map(q).join(',')];
    logs.forEach(function (l) { rows.push([l.at, l.via, l.situation, l.arrival, l.dinner, l.text].map(q).join(',')); });
    var blob = new Blob([String.fromCharCode(0xfeff) + rows.join(String.fromCharCode(13, 10))], { type: 'text/csv' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'okaeri-log.csv'; a.click();
  };
  $('btnClear').onclick = function () {
    if (!logs.length) return;
    if (!window.confirm('記録を全部消します。元に戻せません。よろしいですか？')) return;
    logs = []; save(KEY_LOG, logs); renderLog(); toast('記録を消しました');
  };

  // ---------- 設定 ----------
  function pairs(el, list, aKey, bKey, aPh, bPh) {
    el.innerHTML = list.map(function (x, i) {
      return '<div class="pair" data-row="' + i + '"><span class="grip" title="押したまま上下にずらすと順番を変えられます" aria-label="並べ替え">≡</span><input type="text" maxlength="16" data-i="' + i + '" data-k="' + aKey + '" value="' + esc(x[aKey]) + '" placeholder="' + aPh + '" />' +
        '<input type="text" maxlength="30" data-i="' + i + '" data-k="' + bKey + '" value="' + esc(x[bKey]) + '" placeholder="' + bPh + '" />' +
        '<button class="x" data-del="' + i + '" aria-label="消す">×</button></div>';
    }).join('');
    Array.prototype.forEach.call(el.querySelectorAll('input'), function (inp) {
      inp.oninput = function () { list[parseInt(inp.getAttribute('data-i'), 10)][inp.getAttribute('data-k')] = inp.value; checkDirty(); };
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () { if (list.length <= 1) { toast('1つは残してください'); return; } list.splice(parseInt(b.getAttribute('data-del'), 10), 1); renderSet(); };
    });
    // つまみ（≡）を押したまま上下にずらして並べ替え（指でもマウスでも）
    Array.prototype.forEach.call(el.querySelectorAll('.grip'), function (g) {
      g.addEventListener('pointerdown', function (e) {
        var row = g.parentNode; var rows = Array.prototype.slice.call(el.querySelectorAll('.pair'));
        var from = rows.indexOf(row); var startY = e.clientY; var h = row.getBoundingClientRect().height + 6; var to = from;
        e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch (err) {}
        row.classList.add('drag');
        function move(ev) {
          var dy = ev.clientY - startY;
          to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / h)));
          row.style.transform = 'translateY(' + dy + 'px)';
          rows.forEach(function (r, k) {
            if (r === row) return;
            var shift = 0;
            if (from < to && k > from && k <= to) shift = -h;
            if (from > to && k < from && k >= to) shift = h;
            r.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
            r.style.transition = 'transform .12s';
          });
        }
        function up() {
          g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
          if (to !== from) { var item = list.splice(from, 1)[0]; list.splice(to, 0, item); }
          renderSet();
        }
        g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      });
    });
  }
  // 保存していない変更があるか
  function draftNow() { var d = clone(draft); d.sign = ($('setSign').value || '').trim(); return d; }
  function isDirty() { return !!draft && JSON.stringify(draftNow()) !== JSON.stringify(Object.assign(clone(settings), { sign: settings.sign || '' })); }
  function checkDirty() {
    var onSet = !$('tab-set').classList.contains('hide');
    $('saveBar').classList.toggle('hide', !(onSet && isDirty()));
  }
  var draft;
  function renderSet() {
    pairs($('setArr'), draft.arrivals, 'memo', 'text', 'メモ', '例：20:00前');
    pairs($('setSit'), draft.situations, 'chip', 'text', 'ボタン名', '1行目の文');
    pairs($('setDin'), draft.dinners, 'chip', 'text', 'ボタン名', '夕飯の文');
    $('setSign').value = draft.sign || '';
    checkDirty();
  }
  $('setSign').addEventListener('input', checkDirty);
  window.addEventListener('beforeunload', function (e) { if (!$('tab-set').classList.contains('hide') && isDirty()) { e.preventDefault(); e.returnValue = ''; } });
  $('saveBarSave').onclick = function () { $('btnSaveSet').onclick(); };
  $('saveBarUndo').onclick = function () { draft = clone(settings); renderSet(); toast('元に戻しました'); };
  $('btnAddArr').onclick = function () { if (draft.arrivals.length >= 16) return toast('16個までです'); draft.arrivals.push({ memo: '', text: '' }); renderSet(); };
  $('btnAddSit').onclick = function () { if (draft.situations.length >= 10) return toast('10個までです'); draft.situations.push({ chip: '', text: '' }); renderSet(); };
  $('btnAddDin').onclick = function () { if (draft.dinners.length >= 6) return toast('6個までです'); draft.dinners.push({ chip: '', text: '', home: false }); renderSet(); };
  $('btnSaveSet').onclick = function () {
    draft.arrivals = draft.arrivals.filter(function (a) { return String(a.text).trim(); });
    draft.situations = draft.situations.filter(function (a) { return String(a.chip).trim() && (String(a.text).trim() || a.plan); });
    draft.dinners = draft.dinners.filter(function (a) { return String(a.chip).trim() && String(a.text).trim(); });
    if (!draft.arrivals.length || !draft.situations.length || !draft.dinners.length) { toast('空の欄があります'); return; }
    draft.sign = ($('setSign').value || '').trim();
    settings = clone(draft); save(KEY_SET, settings); renderSet(); renderSend();
    if (LINE) { putApp({ settings: settings }, '保存しました（LINE のボタンにも反映）'); } else { toast('保存しました'); }
    return true;
  };
  $('btnResetSet').onclick = function () {
    if (!window.confirm('設定を最初の状態に戻します。よろしいですか？（記録は消えません）')) return;
    settings = clone(DEFAULTS); save(KEY_SET, settings); draft = clone(settings); renderSet(); renderSend();
    if (LINE) putApp({ settings: settings }, '最初の状態に戻しました'); else toast('最初の状態に戻しました');
  };

  // ---------- 毎日のお知らせ ----------
  var KEY_REM = LINE ? 'okaeri_line_reminder_' + (CFG.ownerId || '') : 'okaeri_app_reminder_v1';
  var rem = load(KEY_REM, { on: false, time: '17:30', days: [1, 2, 3, 4, 5] });
  function renderRem() {
    $('remTime').value = rem.time;
    $('remDays').innerHTML = WEEK.map(function (w, i) {
      return '<button class="chip' + (rem.days.indexOf(i) >= 0 ? ' on' : '') + '" data-rd="' + i + '" style="padding:7px 10px">' + w + '</button>';
    }).join('');
    Array.prototype.forEach.call($('remDays').querySelectorAll('[data-rd]'), function (b) {
      b.onclick = function () {
        var d = parseInt(b.getAttribute('data-rd'), 10); var at = rem.days.indexOf(d);
        if (at >= 0) rem.days.splice(at, 1); else rem.days.push(d);
        renderRem();
      };
    });
    $('btnRemOn').textContent = rem.on ? '時刻・曜日を保存' : 'お知らせをオンにする';
    $('btnRemOff').classList.toggle('hide', !rem.on);
    if (typeof updateBadge === 'function') updateBadge();
    $('remState').textContent = rem.on ? (LINE ? '✅ ' + rem.time + ' に、選んだ曜日に LINE で聞きます' : '✅ ' + rem.time + ' に、選んだ曜日にお知らせします') : '';
  }
  function keyToBytes(s) {
    var b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    var a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a;
  }
  function postJson(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || '失敗しました'); return j; });
  }
  $('btnRemOn').onclick = function () {
    rem.time = $('remTime').value || '17:30';
    if (!rem.days.length) { toast('曜日を1つ以上選んでください'); return; }
    if (LINE) {
      putApp({ reminder: { enabled: true, time: rem.time, days: rem.days } }, 'オンにしました。' + rem.time + ' に LINE で聞きます')
        .then(function (ok) { if (ok) { rem.on = true; save(KEY_REM, rem); renderRem(); } });
      return;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !window.Notification) {
      toast('この開き方ではお知らせが使えません。ホーム画面に追加したアプリから開いてください'); return;
    }
    var reg;
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error('通知が許可されませんでした。端末の設定で通知を許可してください');
      return navigator.serviceWorker.register('/app-sw.js');
    }).then(function () { return navigator.serviceWorker.ready; })
      .then(function (r) { reg = r; return fetch('/api/push/key').then(function (x) { return x.json(); }); })
      .then(function (k) {
        return reg.pushManager.getSubscription().then(function (sub) {
          return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(k.publicKey) });
        });
      })
      .then(function (sub) { return postJson('/api/push/subscribe', { endpoint: sub.endpoint, time: rem.time, days: rem.days }); })
      .then(function () { rem.on = true; save(KEY_REM, rem); renderRem(); toast('お知らせをオンにしました'); })
      .catch(function (e) { toast(String((e && e.message) || e)); });
  };
  $('btnRemOff').onclick = function () {
    if (LINE) {
      putApp({ reminder: { enabled: false, time: rem.time, days: rem.days } }, 'オフにしました')
        .then(function (ok) { if (ok) { rem.on = false; save(KEY_REM, rem); renderRem(); } });
      return;
    }
    navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); })
      .then(function (sub) {
        if (!sub) return;
        return postJson('/api/push/unsubscribe', { endpoint: sub.endpoint }).then(function () { return sub.unsubscribe(); });
      })
      .then(function () { rem.on = false; save(KEY_REM, rem); renderRem(); toast('お知らせをオフにしました'); })
      .catch(function (e) { toast(String((e && e.message) || e)); });
  };

  // ---------- LINE 版（設定と記録はサーバー） ----------
  var CAT_LABEL = { none: '通常', overtime: '残業', late: '遅れ', drinking: '飲み会', errand: '寄り道', schedule: '予定あり' };
  var DEFAULT_CAT_STYLE = { none: 'flexHeader', overtime: 'flexNight', late: 'flexBadge', drinking: 'flexSoft', errand: 'flexList', schedule: 'flexSplit' };
  var line = { styles: [], categories: [], catStyles: {}, defaultStyle: 'auto' };
  function lineCategory() {
    // サーバーの appCategory と同じ決め方
    var si = settings.situations[state.sit] || {};
    if (si.plan) return 'schedule';
    var t = (si.chip || '') + ' ' + (si.text || '');
    if (t.indexOf('残業') >= 0) return 'overtime';
    if (t.indexOf('遅') >= 0) return 'late';
    if (t.indexOf('飲') >= 0) return 'drinking';
    if (t.indexOf('寄') >= 0) return 'errand';
    var memo = (settings.arrivals[state.arr] || {}).memo || '';
    if (memo.indexOf('定時') >= 0) return 'none';
    if (memo.indexOf('残業') >= 0) return 'overtime';
    return state.arr > 0 ? 'overtime' : 'none';
  }
  function styleLabel(id) {
    for (var i = 0; i < line.styles.length; i++) if (line.styles[i].id === id) return line.styles[i].label;
    return id;
  }
  function updateCardNote() {
    var c = lineCategory();
    var st = line.defaultStyle === 'auto' ? (line.catStyles[c] || DEFAULT_CAT_STYLE[c]) : line.defaultStyle;
    $('cardNote').textContent = '家族に届くカード：' + (CAT_LABEL[c] || '') + '（' + styleLabel(st) + '）';
  }
  function renderCats() {
    var opts = line.styles.filter(function (st) { return st.id !== 'auto'; });
    $('catList').innerHTML = line.categories.map(function (c) {
      var cur = line.catStyles[c.key] || DEFAULT_CAT_STYLE[c.key];
      return '<div class="catrow"><span>' + esc(c.label) + '</span><select data-cat="' + c.key + '">' +
        opts.map(function (st) { return '<option value="' + st.id + '"' + (st.id === cur ? ' selected' : '') + '>' + esc(st.label) + '</option>'; }).join('') +
        '</select></div>';
    }).join('');
    Array.prototype.forEach.call($('catList').querySelectorAll('[data-cat]'), function (sel) {
      sel.onchange = function () {
        var patch = {}; patch[sel.getAttribute('data-cat')] = sel.value;
        line.catStyles[sel.getAttribute('data-cat')] = sel.value;
        putApp({ categoryStyles: patch, defaultStyle: 'auto' }, 'カードの見た目を変えました');
        line.defaultStyle = 'auto'; updateCardNote();
      };
    });
  }
  function putApp(body, okMsg) {
    return fetch(API + '/api/personal/app', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
      .then(function (o) {
        if (o.r.status === 401) { location.href = '/login?next=' + encodeURIComponent(location.pathname); return false; }
        if (!o.j.ok) { toast(o.j.error || '保存できませんでした'); return false; }
        if (o.j.settings && body.settings) { settings = o.j.settings; save(KEY_SET, settings); renderSend(); }
        if (okMsg) toast(okMsg);
        return true;
      })
      .catch(function () { toast('保存できませんでした（通信できません）。電波のよい所でもう一度保存してください'); return false; });
  }
  function lineInit() {
    $('btnLine').textContent = 'LINEに送る（自動）';
    if (CFG.hasDestination) $('noDest').classList.add('hide');
    fetch(API + '/api/personal/app', { credentials: 'same-origin' })
      .then(function (r) { if (r.status === 401) { location.href = '/login?next=' + encodeURIComponent(location.pathname); throw new Error('login'); } return r.json(); })
      .then(function (j) {
        if (!j.ok) return;
        settings = j.settings; save(KEY_SET, settings);
        line.styles = j.styles || []; line.categories = j.categories || [];
        line.catStyles = j.categoryStyles || {}; line.defaultStyle = j.defaultStyle || 'auto';
        var r0 = j.reminder || {};
        rem = { on: !!r0.enabled, time: r0.time || '17:30', days: r0.days || [1, 2, 3, 4, 5] }; save(KEY_REM, rem);
        state.arr = guessArrival(); renderSend(); renderCats(); renderRem();
        if (!$('tab-set').classList.contains('hide')) { draft = clone(settings); renderSet(); }
      })
      .catch(function () {});
    fetch(API + '/api/personal/logs?days=120', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j.ok) { logs = j.logs || []; save(KEY_LOG, logs); updateBadge(); if (!$('tab-log').classList.contains('hide')) renderLog(); } })
      .catch(function () {});
    var del = $('btnDeleteBot');
    if (del) del.onclick = function () {
      if (!window.confirm('このボットの登録と記録をすべて消します。元に戻せません。よろしいですか？')) return;
      fetch(API + '/api/delete', { method: 'POST', credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.ok) throw new Error(j.error || '消せませんでした'); location.href = '/start'; })
        .catch(function (e) { toast(String((e && e.message) || e)); });
    };
  }

  // ---------- タブ ----------
  Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) {
    b.onclick = function () {
      var t = b.getAttribute('data-tab');
      if (t !== 'set' && !$('tab-set').classList.contains('hide') && isDirty()) {
        if (window.confirm('変更がまだ保存されていません。保存してから移動しますか？（キャンセルでこの画面に残ります）')) {
          if ($('btnSaveSet').onclick() !== true) return;
        } else { return; }
      }
      Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (x) { x.classList.toggle('on', x === b); });
      ['send', 'log', 'set'].forEach(function (n) { $('tab-' + n).classList.toggle('hide', n !== t); });
      $('dock').classList.toggle('hide', t !== 'send');
      if (t === 'log') renderLog();
      if (t === 'set') { draft = clone(settings); renderSet(); renderRem(); }
      checkDirty();
      window.scrollTo(0, 0);
    };
  });

  // ---- ホーム画面・デスクトップに置く案内 ----
  (function () {
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (standalone) return;
    var KEY_INS = 'okaeri_app_install_closed';
    try { if (localStorage.getItem(KEY_INS)) return; } catch (e) {}
    var ua = navigator.userAgent;
    var how = [];
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document)) {
      how = ['Safari で開く（LINE の中で開いているときは、右下の「…」→「Safariで開く」）', '下の「共有」ボタン（□に↑）を押す', '「ホーム画面に追加」→「追加」を押す'];
    } else if (/Android/.test(ua)) {
      how = ['Chrome の右上「︙」を押す', '「ホーム画面に追加」または「アプリをインストール」を押す'];
    } else if (ua.indexOf("Edg/") >= 0) {
      how = ['右上の「…」を押す', '「アプリ」→「このサイトをアプリとしてインストール」を押す', 'デスクトップやタスクバーにアイコンができます'];
    } else {
      how = ['アドレスバーの右にある「インストール」の印を押す（無いときは右上の「︙」→「キャスト、保存、共有」→「ページをアプリとしてインストール」）', 'デスクトップやタスクバーにアイコンができます'];
    }
    $('installHow').innerHTML = how.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    $('installCard').classList.remove('hide');
    var deferred = null;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
    $('installOpen').onclick = function () {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function (r) { if (r && r.outcome === 'accepted') $('installCard').classList.add('hide'); deferred = null; });
        return;
      }
      $('installHow').classList.toggle('hide');
    };
    window.addEventListener('appinstalled', function () { $('installCard').classList.add('hide'); });
    $('installClose').onclick = function () {
      $('installCard').classList.add('hide');
      try { localStorage.setItem(KEY_INS, '1'); } catch (e) {}
    };
  })();
  updateBadge();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) updateBadge(); });
  setInterval(updateBadge, 60000);

  state.arr = guessArrival();
  renderSend();
  if (!LINE && 'serviceWorker' in navigator) { navigator.serviceWorker.register('/app-sw.js').catch(function () {}); }
  if (LINE) lineInit();
  try { if (new URLSearchParams(location.search).get('tab') === 'set') document.querySelector('[data-tab="set"]').click(); } catch (e) {}
})();
</script>
</body>
</html>
`;
}

export const APP_HTML = buildAppHtml();

export const APP_SW_JS = `const CACHE = 'okaeri-app-v3';
const FILES = ['/app', '/app.webmanifest', '/app-icon.svg'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'okaeri-state').map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
// 決めた時刻のお知らせ（中身なしのプッシュ）
function todayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
async function markBadge() {
  try {
    const c = await caches.open('okaeri-state');
    const r = await c.match('/app-state/sent');
    const sent = r ? await r.text() : '';
    if (sent === todayKey(new Date())) return;
    if (self.navigator.setAppBadge) await self.navigator.setAppBadge(1);
  } catch (err) {}
}
self.addEventListener('push', (e) => {
  e.waitUntil(
    markBadge().then(() => self.registration.showNotification('おかえり連絡', {
      body: 'そろそろ帰る時間です。タップして家族に連絡しましょう',
      icon: '/app-icon.svg',
      tag: 'okaeri-remind',
      renotify: true,
      data: { url: '/app' }
    }))
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (new URL(c.url).pathname === '/app' && 'focus' in c) return c.focus();
      }
      return self.clients.openWindow('/app');
    })
  );
});
// 画面はネット優先・つながらなければ保存した画面を出す（ネットなしでも開ける）
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !FILES.includes(url.pathname)) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
`;

export const APP_MANIFEST = `{
  "name": "おかえり連絡",
  "short_name": "おかえり連絡",
  "id": "/app",
  "start_url": "/app",
  "scope": "/app",
  "display": "standalone",
  "background_color": "#f1f5f4",
  "theme_color": "#0f766e",
  "lang": "ja",
  "icons": [{ "src": "/app-icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" }]
}
`;

export const APP_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" xmlns:c2pa="http://c2pa.org/manifest">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B3A6B"/><stop offset="1" stop-color="#1A2347"/></linearGradient>
<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1024" height="1024" fill="url(#bg)"/>
<circle cx="236" cy="230" r="10" fill="#fff" opacity=".7"/><circle cx="330" cy="170" r="6" fill="#fff" opacity=".5"/><circle cx="170" cy="380" r="6" fill="#fff" opacity=".5"/>
<path d="M190 300 a70 70 0 1 0 70 -90 a56 56 0 1 1 -70 90 Z" fill="#FFE3A3" transform="translate(560 -80)"/>
<circle cx="420" cy="640" r="260" fill="url(#gl)"/>
<path d="M420 360 L 660 560 L 660 820 L 180 820 L 180 560 Z" fill="#F4EEE3" stroke="#F4EEE3" stroke-width="40" stroke-linejoin="round"/>
<rect x="264" y="610" width="112" height="112" rx="18" fill="#FFC857"/>
<rect x="464" y="640" width="96" height="180" rx="16" fill="#3C4A7A"/>
<g transform="translate(600 300)"><path d="M0 60 C0 26 26 0 60 0 L 220 0 C 254 0 280 26 280 60 L 280 150 C 280 184 254 210 220 210 L 110 210 L 50 262 L 62 210 L 60 210 C 26 210 0 184 0 150 Z" fill="#4CC38A"/>
<path d="M82 104 L 124 146 L 200 66" fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/></g>
<metadata><c2pa:manifest>AAAWgmp1bWIAAAAeanVtZGMycGEAEQAQgAAAqgA4m3EDYzJwYQAAABZcanVtYgAAAEdqdW1kYzJtYQARABCAAACqADibcQN1cm46YzJwYToxMzYxYjQwYy01OWRlLTQ5YzctOGFhZi0wNTZlZGQxODk0M2IAAAADl2p1bWIAAAApanVtZGMyYXMAEQAQgAAAqgA4m3EDYzJwYS5hc3NlcnRpb25zAAAAALxqdW1iAAAARGp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuaW5ncmVkaWVudC52MwAAAAAYYzJzaD45s0DtIg4MyAcJCq3rLqwAAABwY2JvcqNpZGM6Zm9ybWF0bWltYWdlL3N2Zyt4bWxqaW5zdGFuY2VJRHgseG1wOmlpZDpmMjQ5ZDc0NS05YjUwLTRiMjUtYWQyMy1mZjBkNDhiMTQ2NWJscmVsYXRpb25zaGlwaHBhcmVudE9mAAAB4mp1bWIAAABBanVtZGNib3IAEQAQgAAAqgA4m3ETYzJwYS5hY3Rpb25zLnYyAAAAABhjMnNowdvPlZm0UA0xoq2sjMZbJwAAAZljYm9yomdhY3Rpb25zgqJmYWN0aW9ua2MycGEub3BlbmVkanBhcmFtZXRlcnOha2luZ3JlZGllbnRzgaJjdXJseC1zZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmluZ3JlZGllbnQudjNkaGFzaFgg2PalXnxezZuKC26S4t2IKAE28mIKgHwGk/vhaZGdSiakZmFjdGlvbngdY29tLmFudGhyb3BpYy5jbGF1ZGUucHJvdmlkZWRqcGFyYW1ldGVyc6F4H2NvbS5hbnRocm9waWMub3JpZ2luLWNvbmZpZGVuY2VndW5rbm93bmtkZXNjcmlwdGlvbnhmQ2xhdWRlIHByb3ZpZGVkIHRoaXMgZmlsZSBhdCB0aGUgcmVxdWVzdCBvZiBhIHVzZXIgYW5kIG1heSBoYXZlIGNyZWF0ZWQgb3IgbW9kaWZpZWQgdGhlIGZpbGUgY29udGVudHMubXNvZnR3YXJlQWdlbnShZG5hbWVmQ2xhdWRlcmFsbEFjdGlvbnNJbmNsdWRlZPUAAADIanVtYgAAAEBqdW1kY2JvcgARABCAAACqADibcRNjMnBhLmhhc2guZGF0YQAAAAAYYzJzaAvN7ODcfQBA+Rj4PoOAjxMAAACAY2JvcqVjYWxnZnNoYTI1NmNwYWRMAAAAAAAAAAAAAAAAZGhhc2hYINPwVEVBr4ENWPSBXhpXypj9tlFjVHkDYZKAQgNnOFAsZG5hbWVuanVtYmYgbWFuaWZlc3RqZXhjbHVzaW9uc4GiZXN0YXJ0GQXJZmxlbmd0aBkeBAAAAj5qdW1iAAAAJ2p1bWRjMmNsABEAEIAAAKoAOJtxA2MycGEuY2xhaW0udjIAAAACD2Nib3KlY2FsZ2ZzaGEyNTZpc2lnbmF0dXJleE1zZWxmI2p1bWJmPS9jMnBhL3VybjpjMnBhOjEzNjFiNDBjLTU5ZGUtNDljNy04YWFmLTA1NmVkZDE4OTQzYi9jMnBhLnNpZ25hdHVyZWppbnN0YW5jZUlEeCx4bXA6aWlkOmE1ODI1NmFjLWUzNzktNGVkNC1hYWI4LWI2MTI3YTU1MTc3NHJjcmVhdGVkX2Fzc2VydGlvbnODomN1cmx4LXNlbGYjanVtYmY9YzJwYS5hc3NlcnRpb25zL2MycGEuaW5ncmVkaWVudC52M2RoYXNoWCDY9qVefF7Nm4oLbpLi3YgoATbyYgqAfAaT++FpkZ1KJqJjdXJseCpzZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmFjdGlvbnMudjJkaGFzaFggzKON4Pj9KJu8/q4F+AmDXSA48cr3Z6r43+3zN8U7l3miY3VybHgpc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5oYXNoLmRhdGFkaGFzaFggUYmCVw0R7xuc+PnO3HiEXbeuZvcOfHdQ6OIT8Wm2VoB0Y2xhaW1fZ2VuZXJhdG9yX2luZm+jZG5hbWVvQW50aHJvcGljIEZpbGVzZ3ZlcnNpb25lMS4wLjBrc3BlY1ZlcnNpb25lMi40LjAAABA4anVtYgAAAChqdW1kYzJjcwARABCAAACqADibcQNjMnBhLnNpZ25hdHVyZQAAABAIY2JvctKEWQISogEmGCFZAgowggIGMIIBjaADAgECAhRA5aAK7sI50L64g/oGQgU9Z1UTADAKBggqhkjOPQQDAzBJMRcwFQYDVQQKEw5BbnRocm9waWMsIFBCQzEuMCwGA1UEAxMlQW50aHJvcGljIENvbnRlbnQgQ3JlZGVudGlhbHMgUm9vdCBDQTAeFw0yNjA4MDcxODQzNTZaFw0yODA4MDYxOTQzNTZaMEQxFzAVBgNVBAoTDkFudGhyb3BpYywgUEJDMSkwJwYDVQQDEyBBbnRocm9waWMgQ2xhdWRlIENvbnRlbnQgU2lnbmluZzBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABJh6CmvLUBgFFNU0vUKlOVtE6djd17L5SuwX0LemFisBM3dkd/3cyjxFA3Qo5S46fX0/ihY0VZ7mfb9KF703t5OjWDBWMA4GA1UdDwEB/wQEAwIHgDAVBgNVHSUEDjAMBgorBgEEAYPoXgIBMAwGA1UdEwEB/wQCMAAwHwYDVR0jBBgwFoAUzlHiBIFOZFsj+OPEz5o+nMHXXMIwCgYIKoZIzj0EAwMDZwAwZAIwMXMdFJ4BetLLVY7ORuE9noqbbAZOZn/aArXyTwFAZfKrPzxF2vPoJNf1+UCdg1XGAjBwX1zd9WGqYkqmL5SFqw1QySjr1zJfpJM9+1rdDwSPLMOPOjKuiXjoU/pUUeG9RwmhY3BhZFkNngAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPZYQLL22xSDMCIXBp/gcEd167KYgPT3Ut/aIRB2Ihcmc9/XhC/yoiyAFoc5ZMg55pIregX9Ym76ja9PMeWh7Wi70ao=</c2pa:manifest></metadata></svg>
`;
