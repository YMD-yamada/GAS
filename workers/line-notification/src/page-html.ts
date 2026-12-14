import { DEFAULT_CATEGORY_STYLES, getMessageBuilderClientScript, NOTIFY_STYLES } from './message-builder';
import { UI_STYLES } from './ui-styles';

const CLIENT_SCRIPT = getMessageBuilderClientScript();

const SCHEDULE_TIMES = [
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
  '21:00', '21:30', '22:00', '22:30', '23:00', '23:30',
  '翌日 00:00', '翌日 00:30', '翌日 01:00', '翌日 01:30', '翌日 02:00'
];

/** 本番送信画面 / お試しデモ / スマホBYOKホスト 共通HTML */
export function buildSendPageHtml(
  opts: { demo?: boolean; hostedId?: string; apiBase?: string; botName?: string } = {}
): string {
  const demo = !!opts.demo;
  const apiBase = opts.apiBase && /^\/b\/[A-Za-z0-9_-]+$/.test(opts.apiBase) ? opts.apiBase : '';
  const escHtml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hostedId = opts.hostedId ? String(opts.hostedId) : '';
  const hosted = Boolean(hostedId);
  const title = apiBase
    ? 'おかえり連絡（' + escHtml(opts.botName || '自分のボット') + '）'
    : demo
    ? 'おかえり連絡（お試し）'
    : hosted
      ? 'おかえり連絡（スマホ用）'
      : 'おかえり連絡';
  const demoBanner = demo
    ? `<div class="demo-banner" role="status">お試しです。ボタンを押しても<strong>実際のLINEには送りません</strong>。使い方のイメージをつかんでください。</div>`
    : hosted
      ? `<div class="demo-banner" role="status">スマホ用の自分チャネルです。作者の公式LINEには乗っていません。このページのURL（鍵つき）をブックマークしてください。</div>`
      : '';
  const footer = demo
    ? [
        '<p class="footer-links"><a href="/share">紹介に戻る</a> · <a href="/app">登録なしで使う</a></p>',
        '<p class="footer-links" style="margin-top:0.35rem;font-size:0.78rem;opacity:0.85">気に入ったら、紹介ページから自分用の始め方を見てください</p>'
      ].join('\n')
    : hosted
      ? [
          '<p class="footer-links"><a href="/start">つなぎ直す</a> · <a href="/share">紹介</a></p>',
          '<p class="footer-links" style="margin-top:0.35rem;font-size:0.78rem;opacity:0.85">URLを紛失すると送れなくなります。ホーム画面に追加推奨</p>'
        ].join('\n')
      : apiBase
      ? [
          '<p class="footer-links"><a href="' + apiBase + '/settings">設定</a> · <a href="/privacy">プライバシー</a></p>',
          '<p class="footer-links" style="margin-top:0.35rem;font-size:0.78rem;opacity:0.85">ホーム画面に追加すると、次からすぐ開けます</p>'
        ].join('\n')
      : [
          '<p class="footer-links"><a href="/share">友人に紹介</a> · <a href="/settings">時間を変える</a> · <a href="/about">説明</a> · <a href="/privacy">プライバシー</a></p>',
          '<p class="footer-links" style="margin-top:0.35rem;font-size:0.78rem;opacity:0.85">友人には送信画面ではなく /share を送ってください</p>'
        ].join('\n');
  const sendLabel = demo ? 'お試しで送る' : 'LINEに送る';

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#198754" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <link rel="manifest" href="/manifest.json" />
  <title>${title}</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <style>
    ${UI_STYLES}
    .demo-banner {
      margin: 0 0 0.65rem;
      padding: 0.55rem 0.75rem;
      border-radius: 0.75rem;
      background: #fff6e5;
      border: 1px solid #f0d48a;
      color: #6b4e00;
      font-size: 0.8rem;
      line-height: 1.4;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="layout">
  <div class="app-shell form-column">
    ${demoBanner}
    <h1 class="app-title">おかえり連絡</h1>
    <p class="app-sub">家族に伝えるのは3つだけ · 題名・到着・夕飯</p>

    <section class="section" id="titleSection" aria-labelledby="titleLabel">
      <p class="section-label" id="titleLabel"><span class="step-num">1</span>題名（どう帰る？）</p>
      <p class="section-hint">メッセージの1行目になります</p>

      <p class="chip-group-label">いつもの帰り方</p>
      <div class="chip-grid five" role="group" aria-label="いつもの帰り方">
        <button type="button" class="chip wide active" data-mode="none">そのまま帰る</button>
        <button type="button" class="chip" data-mode="overtime">残業しそう</button>
        <button type="button" class="chip" data-mode="late">遅れそう</button>
        <button type="button" class="chip" data-mode="drinking">飲み会</button>
        <button type="button" class="chip" data-mode="errand">寄り道</button>
      </div>

      <hr class="chip-divider" />

      <p class="chip-group-label">用事があるとき</p>
      <div class="chip-grid" role="group" aria-label="用事があるとき">
        <button type="button" class="chip wide" data-mode="schedule">予定あり（買い物・病院など）</button>
      </div>

      <div id="scheduleFields" class="inline-panel d-none" aria-live="polite">
        <p class="inline-panel-title">予定の内容</p>
        <label for="scheduleDetail" class="field-label">何の予定？</label>
        <input
          id="scheduleDetail"
          type="text"
          maxlength="60"
          class="form-control"
          placeholder="例：買い物、病院、美容院"
          autocomplete="off"
        />
        <p class="section-hint" style="margin:0.45rem 0 0">到着時間は下の「2」で選びます</p>
      </div>
    </section>

    <section class="section" id="arrivalSection" aria-labelledby="arrLabel">
      <p class="section-label" id="arrLabel"><span class="step-num">2</span><span id="arrTitle">家に着く時間</span></p>
      <p class="section-hint" id="arrHint">メッセージの2行目になります</p>
      <div class="chip-grid" id="patternGroup" role="group" aria-label="到着時間"></div>
      <div class="chip-grid d-none" id="scheduleTimeGroup" role="group" aria-label="予定後の到着時間"></div>
      <input type="hidden" id="scheduleTime" value="" />
    </section>

    <section class="section" aria-labelledby="dinLabel">
      <p class="section-label" id="dinLabel"><span class="step-num">3</span>夕飯どうする？</p>
      <p class="section-hint">メッセージの3行目になります</p>
      <div class="segment-wrap" role="group" aria-label="夕飯">
        <input type="radio" name="dinner" id="d-home" value="home" checked />
        <label for="d-home">家で食べる</label>
        <input type="radio" name="dinner" id="d-none" value="none" />
        <label for="d-none">いらない（外で食べる）</label>
      </div>
    </section>

    <section class="section" aria-labelledby="styleLabel">
      <p class="section-label" id="styleLabel"><span class="step-num">4</span>通知の見た目</p>
      <p class="section-hint">選ぶとすぐ下のプレビューに反映されます。「区分ごと」は残業・通常などで見た目が変わり、設定で区分ごとに選べます</p>
      <div class="chip-grid" id="styleGroup" role="group" aria-label="通知の見た目"></div>
    </section>

    ${footer}
  </div>

  <aside class="send-dock" aria-label="プレビューと送信">
    <div class="preview-wrap">
      <p class="preview-caption">届くメッセージ</p>
      <div class="preview-stage">
        <p class="preview-stage-label" id="previewStageLabel">選ぶとすぐここに表示されます</p>
        <div id="preview" aria-live="polite"></div>
      </div>
    </div>
    <button type="button" class="btn btn-send w-100" id="btnSend">${sendLabel}</button>
  </aside>
  </div>

  <div class="toast-container position-fixed bottom-0 start-50 translate-middle-x p-3 toast-above-dock">
    <div id="toast" class="toast align-items-center text-bg-success border-0" role="alert">
      <div class="d-flex">
        <div class="toast-body" id="toastBody">送信しました</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    </div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script>
    ${CLIENT_SCRIPT}

    var IS_DEMO = ${demo ? 'true' : 'false'};
    var API_BASE = ${JSON.stringify(apiBase)};
    var HOSTED_ID = ${JSON.stringify(hostedId)};
    var IS_HOSTED = ${hosted ? 'true' : 'false'};
    var HOSTED_KEY = '';
    if (IS_HOSTED) {
      try {
        HOSTED_KEY = new URLSearchParams(location.search).get('k') || localStorage.getItem('okaeri_hosted_k_' + HOSTED_ID) || '';
        if (HOSTED_KEY) localStorage.setItem('okaeri_hosted_k_' + HOSTED_ID, HOSTED_KEY);
      } catch (e) {}
    }
    var SCHEDULE_TIMES = ${JSON.stringify(SCHEDULE_TIMES)};
    var NOTIFY_STYLES = ${JSON.stringify(NOTIFY_STYLES)};
    var DINNER_TEXT = { home: '家で食べます', none: 'いりません' };
    var DEFAULT_STYLE = 'auto';
    var CATEGORY_STYLES = ${JSON.stringify(DEFAULT_CATEGORY_STYLES)};

    /** 設定画面で変えたボタン名・文言を反映する */
    function applyCustom(c) {
      if (!c) return;
      try {
        Object.keys(c.situations || {}).forEach(function (k) {
          var v = c.situations[k];
          if (v && v.title) SITUATION_TITLES[k] = v.title;
          var chip = document.querySelector('[data-mode="' + k + '"]');
          if (chip && v && v.chip) chip.textContent = v.chip;
        });
        ['home', 'none'].forEach(function (k) {
          var v = (c.dinner || {})[k];
          if (!v) return;
          if (v.text) DINNER_TEXT[k] = v.text;
          var lab = document.querySelector('label[for="d-' + k + '"]');
          if (lab && v.chip) lab.textContent = v.chip;
        });
        if (c.defaultStyle) DEFAULT_STYLE = c.defaultStyle === 'random' ? 'auto' : c.defaultStyle;
        if (c.categoryStyles) Object.keys(c.categoryStyles).forEach(function (k) { CATEGORY_STYLES[k] = c.categoryStyles[k]; });
      } catch (e) {}
    }
    var STYLE_HINT = {
      auto: '区分（通常・残業・遅れ・飲み会・寄り道・予定あり）ごとに決まった見た目',
      text: 'いつものトーク吹き出し',
      flexCenter: '白カード・中央揃え',
      flexHeader: '緑の見出しつきカード',
      flexSoft: 'やわらかい色のカード',
      flexList: '到着・夕飯が分かれたリスト',
      flexNight: '暗いナイトカード',
      flexSplit: '到着と夕飯を2列表示',
      flexBadge: '青バッジつきカード'
    };
    var patterns = [];
    var selectedIndex = 0;
    var selectedMode = 'none';
    var selectedScheduleTime = '';
    var selectedNotifyStyle = 'auto';
    var patternGroup = document.getElementById('patternGroup');
    var scheduleTimeGroup = document.getElementById('scheduleTimeGroup');
    var styleGroup = document.getElementById('styleGroup');
    var titleSection = document.getElementById('titleSection');
    var arrTitle = document.getElementById('arrTitle');
    var arrHint = document.getElementById('arrHint');
    var btnSend = document.getElementById('btnSend');
    var preview = document.getElementById('preview');
    var previewStageLabel = document.getElementById('previewStageLabel');
    var scheduleFields = document.getElementById('scheduleFields');
    var scheduleTime = document.getElementById('scheduleTime');
    var scheduleDetail = document.getElementById('scheduleDetail');
    var modeChips = document.querySelectorAll('[data-mode]');
    var toastEl = document.getElementById('toast');
    var toastBody = document.getElementById('toastBody');
    var toast = toastEl ? new bootstrap.Toast(toastEl, { delay: 2600 }) : null;
    var previewCaption = document.querySelector('.preview-caption');

    function escapeHtml(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function showToast(msg, ok) {
      if (!toast) { alert(msg); return; }
      toastBody.textContent = msg;
      toastEl.classList.toggle('text-bg-success', ok !== false);
      toastEl.classList.toggle('text-bg-danger', ok === false);
      toast.show();
    }

    function hasSchedule() { return selectedMode === 'schedule'; }
    var CATEGORY_LABELS = { none: '通常', overtime: '残業', late: '遅れ', drinking: '飲み会', errand: '寄り道', schedule: '予定あり' };
    /** サーバーの categoryFor と同じ決め方 */
    function currentCategory() {
      if (hasSchedule()) return 'schedule';
      if (selectedMode && selectedMode !== 'none') return selectedMode;
      var p = patterns[selectedIndex] || {};
      var label = String(p.label || '');
      if (label.indexOf('定時') >= 0) return 'none';
      if (label.indexOf('残業') >= 0) return 'overtime';
      return selectedIndex > 0 ? 'overtime' : 'none';
    }
    function situationKeyForApi() { return hasSchedule() ? 'none' : selectedMode; }

    function nowMinutesJst() {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Tokyo', hour: 'numeric', minute: 'numeric', hour12: false
      }).formatToParts(new Date());
      var h = 0, m = 0;
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'hour') h = parseInt(parts[i].value, 10);
        if (parts[i].type === 'minute') m = parseInt(parts[i].value, 10);
      }
      if (h === 24) h = 0;
      return h * 60 + m;
    }

    function parseClockMinutes(text) {
      var s = String(text || '');
      var m = s.match(/(\\d{1,2}):(\\d{2})/);
      if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      m = s.match(/(\\d{1,2})時半/);
      if (m) return parseInt(m[1], 10) * 60 + 30;
      m = s.match(/(\\d{1,2})時/);
      if (m) return parseInt(m[1], 10) * 60;
      return null;
    }

    /**
     * 到着文言を「いまから何分後の目安か」に変換（0:00起点、翌日は+1440）。
     * 「前」= その時刻の15分前、「すぎ」= その時刻の20分後。
     */
    function arrivalEffectiveMinutes(text) {
      var s = String(text || '');
      var nextDay = s.indexOf('翌') >= 0;
      var mins = parseClockMinutes(s);
      if (mins == null) return null;
      if (/すぎ/.test(s)) mins += 20;
      else if (/前/.test(s)) mins -= 15;
      if (nextDay) mins += 24 * 60;
      return mins;
    }

    /** いまから約40分以上先の、いちばん早い到着を既定にする */
    function defaultPatternIndex() {
      if (!patterns.length) return 0;
      var now = nowMinutesJst();
      var minLead = 40;
      var bestIdx = patterns.length - 1;
      var bestLead = Infinity;
      for (var i = 0; i < patterns.length; i++) {
        var eff = arrivalEffectiveMinutes(patterns[i].arrival);
        if (eff == null) continue;
        var lead = eff - now;
        // 日付をまたがない「過去」は翌日扱いしない（翌日表記があるものだけ+1440済み）
        if (lead < minLead) continue;
        if (lead < bestLead) {
          bestLead = lead;
          bestIdx = i;
        }
      }
      // 全部短すぎる／過去なら、いちばん遅い枠
      if (bestLead === Infinity) return patterns.length - 1;
      return bestIdx;
    }

    /** いまから約45分以上先の時計時刻を既定にする */
    function defaultScheduleTime() {
      var now = nowMinutesJst();
      var threshold = now + 45;
      var best = null;
      var bestLead = Infinity;
      for (var i = 0; i < SCHEDULE_TIMES.length; i++) {
        var t = SCHEDULE_TIMES[i];
        var nextDay = String(t).indexOf('翌日') === 0;
        var mins = parseClockMinutes(t);
        if (mins == null) continue;
        var eff = mins + (nextDay ? 24 * 60 : 0);
        var lead = eff - now;
        if (lead < 45) continue;
        if (lead < bestLead) {
          bestLead = lead;
          best = t;
        }
      }
      return best || SCHEDULE_TIMES[SCHEDULE_TIMES.length - 1];
    }

    function clearLegacyPrefs() {
      try {
        ['okaeri_prefs_v5', 'okaeri_prefs_v4', 'okaeri_prefs_v3'].forEach(function (k) {
          localStorage.removeItem(k);
        });
      } catch (e) {}
    }

    function resetFormDefaults() {
      selectedMode = 'none';
      selectedScheduleTime = '';
      selectedNotifyStyle = DEFAULT_STYLE;
      scheduleDetail.value = '';
      var home = document.getElementById('d-home');
      if (home) home.checked = true;
      setMode('none');
      setPattern(defaultPatternIndex());
      setScheduleTime(defaultScheduleTime());
      setNotifyStyle(DEFAULT_STYLE);
    }

    function renderPatterns() {
      patternGroup.innerHTML = '';
      patterns.forEach(function (p, i) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip';
        btn.textContent = p.arrival;
        btn.addEventListener('click', function () { setPattern(i); });
        patternGroup.appendChild(btn);
      });
    }

    function renderScheduleTimes() {
      scheduleTimeGroup.innerHTML = '';
      SCHEDULE_TIMES.forEach(function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip';
        btn.setAttribute('data-time', t);
        btn.textContent = t;
        btn.addEventListener('click', function () { setScheduleTime(t); });
        scheduleTimeGroup.appendChild(btn);
      });
    }

    function renderNotifyStyles() {
      styleGroup.innerHTML = '';
      NOTIFY_STYLES.forEach(function (s) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip' + (s.id === 'auto' ? ' wide' : '');
        btn.setAttribute('data-style', s.id);
        btn.textContent = s.label;
        btn.addEventListener('click', function () { setNotifyStyle(s.id); });
        styleGroup.appendChild(btn);
      });
    }

    function setNotifyStyle(id) {
      selectedNotifyStyle = id || 'auto';
      styleGroup.querySelectorAll('.chip').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-style') === selectedNotifyStyle);
      });
      if (previewCaption) {
        previewCaption.textContent = '家族に届くメッセージ（見た目のイメージ）';
      }
      if (previewStageLabel) {
        previewStageLabel.textContent = STYLE_HINT[selectedNotifyStyle] || '';
      }
      updatePreview();
    }

    function setPattern(index) {
      selectedIndex = index;
      patternGroup.querySelectorAll('.chip').forEach(function (btn, i) {
        btn.classList.toggle('active', i === index);
      });
      updatePreview();
    }

    function setScheduleTime(t) {
      selectedScheduleTime = t || '';
      scheduleTime.value = selectedScheduleTime;
      scheduleTimeGroup.querySelectorAll('.chip').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-time') === selectedScheduleTime);
      });
      updatePreview();
    }

    function setMode(mode) {
      selectedMode = mode || 'none';
      modeChips.forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === selectedMode);
      });
      syncLayout();
      if (hasSchedule()) {
        if (!selectedScheduleTime) setScheduleTime(defaultScheduleTime());
        if (scheduleDetail) setTimeout(function () { scheduleDetail.focus(); }, 40);
      }
      updatePreview();
    }

    function syncLayout() {
      var show = hasSchedule();
      scheduleFields.classList.toggle('d-none', !show);
      titleSection.classList.toggle('is-schedule-mode', show);
      patternGroup.classList.toggle('d-none', show);
      scheduleTimeGroup.classList.toggle('d-none', !show);
      arrTitle.textContent = show ? '予定のあと、家に着く時間' : '家に着く時間';
      arrHint.textContent = show
        ? '予定が終わったあとの到着です'
        : 'メッセージの2行目になります';
    }

    function getDinnerKey() {
      var r = document.querySelector('input[name="dinner"]:checked');
      var v = r ? r.value : 'home';
      return v === 'home' ? 'home' : 'none';
    }

    function messageLines() {
      var mode = resolveMessageMode(hasSchedule());
      var p = patterns[selectedIndex] || { label: '', arrival: '' };
      var text = buildMessageText({
        messageMode: mode,
        arrival: p.arrival,
        dinnerLine: DINNER_TEXT[getDinnerKey()],
        scheduleTime: selectedScheduleTime || '（未選択）',
        scheduleDetail: (scheduleDetail.value || '').trim() || '（内容未入力）',
        situationKey: situationKeyForApi()
      });
      return String(text || '').split('\\n').filter(function (x) { return x.length; });
    }

    function renderMockHtml(style, lines) {
      var L = lines.map(escapeHtml);
      var t0 = L[0] || '';
      var t1 = L[1] || '';
      var t2 = L[2] || '';
      var a = String(t1 || '').replace(/^🕒【到着】/, '');
      var d = String(t2 || '').replace(/^🍚【夕飯】/, '');
      if (style === 'text') {
        return '<div class="mock-text">' + L.join('\\n') + '</div>';
      }
      if (style === 'flexCenter') {
        return (
          '<div class="mock-center">' +
          '<div class="t0">' + t0 + '</div>' +
          (t1 ? '<div class="t">' + t1 + '</div>' : '') +
          (t2 ? '<div class="t">' + t2 + '</div>' : '') +
          '</div>'
        );
      }
      if (style === 'flexHeader') {
        return (
          '<div class="mock-header">' +
          '<div class="hd">' + t0 + '</div>' +
          '<div class="bd">' +
          (t1 ? '<div>' + t1 + '</div>' : '') +
          (t2 ? '<div>' + t2 + '</div>' : '') +
          '</div></div>'
        );
      }
      if (style === 'flexSoft') {
        return (
          '<div class="mock-soft">' +
          '<div class="tag">おかえり連絡</div>' +
          '<div class="t0">' + t0 + '</div>' +
          (t1 ? '<div class="t">' + t1 + '</div>' : '') +
          (t2 ? '<div class="t">' + t2 + '</div>' : '') +
          '</div>'
        );
      }
      if (style === 'flexList') {
        return (
          '<div class="mock-list">' +
          '<div class="t0">' + t0 + '</div>' +
          (t1 ? '<div class="row"><span class="k">到着</span><span class="v">' + a + '</span></div>' : '') +
          (t2 ? '<div class="row"><span class="k">夕飯</span><span class="v">' + d + '</span></div>' : '') +
          '</div>'
        );
      }
      if (style === 'flexNight') {
        return (
          '<div class="mock-night">' +
          '<div class="tag">おかえり連絡</div>' +
          '<div class="t0">' + t0 + '</div>' +
          (t1 ? '<div class="t">' + t1 + '</div>' : '') +
          (t2 ? '<div class="t">' + t2 + '</div>' : '') +
          '</div>'
        );
      }
      if (style === 'flexSplit') {
        return (
          '<div class="mock-split">' +
          '<div class="t0">' + t0 + '</div>' +
          '<div class="cols">' +
          '<div class="col arrive"><span class="k">到着</span><span class="v">' + a + '</span></div>' +
          '<div class="col dinner"><span class="k">夕飯</span><span class="v">' + d + '</span></div>' +
          '</div></div>'
        );
      }
      // flexBadge
      return (
        '<div class="mock-badge">' +
        '<div class="bar"></div>' +
        '<div class="body">' +
        '<span class="pill">HOME</span>' +
        '<div class="t0">' + t0 + '</div>' +
        (t1 ? '<div class="t">' + t1 + '</div>' : '') +
        (t2 ? '<div class="t">' + t2 + '</div>' : '') +
        '</div></div>'
      );
    }

    function renderRandomMosaic(lines) {
      var L = lines.map(escapeHtml);
      var t0 = L[0] || '';
      var t1 = L[1] || '';
      var t2 = L[2] || '';
      var body = (t1 ? t1 + '\\n' : '') + (t2 || '');
      return (
        '<div class="mock-mosaic">' +
        '<div class="cell"><div class="cell-label">ふつう</div><div class="mini-text">' + L.join('\\n') + '</div></div>' +
        '<div class="cell"><div class="cell-label">見出し</div><div class="mini-header"><div class="mh">' + t0 + '</div><div class="mb">' + body.replace(/\\n/g, '<br />') + '</div></div></div>' +
        '<div class="cell"><div class="cell-label">ナイト</div><div class="mini-night">' + t0 + '<br />' + body.replace(/\\n/g, '<br />') + '</div></div>' +
        '<div class="cell"><div class="cell-label">2列／バッジ</div><div class="mini-soft">' + t0 + '<br />' + body.replace(/\\n/g, '<br />') + '</div></div>' +
        '</div>'
      );
    }

    function updatePreview() {
      var lines = messageLines();
      var text = lines.join('\\n');
      if (!text) {
        preview.innerHTML = '';
        preview.classList.add('empty');
      } else if (selectedNotifyStyle === 'auto') {
        var autoCat = currentCategory();
        var autoStyle = CATEGORY_STYLES[autoCat] || 'flexHeader';
        preview.innerHTML = renderMockHtml(autoStyle, lines);
        preview.classList.remove('empty');
        if (previewStageLabel) previewStageLabel.textContent = '区分ごと（' + (CATEGORY_LABELS[autoCat] || '') + '）：' + (STYLE_HINT[autoStyle] || '');
      } else {
        preview.innerHTML = renderMockHtml(selectedNotifyStyle, lines);
        preview.classList.remove('empty');
      }
      if (!IS_DEMO) btnSend.textContent = getSendButtonLabel();
      syncDockPad();
    }

    function syncDockPad() {
      var dock = document.querySelector('.send-dock');
      if (!dock) return;
      if (window.matchMedia('(min-width: 960px)').matches) {
        document.body.style.paddingBottom = '';
        return;
      }
      document.body.style.paddingBottom = (dock.offsetHeight + 16) + 'px';
    }
    window.addEventListener('resize', syncDockPad);

    modeChips.forEach(function (btn) {
      btn.addEventListener('click', function () { setMode(btn.getAttribute('data-mode')); });
    });
    document.querySelectorAll('input[name="dinner"]').forEach(function (el) {
      el.addEventListener('change', updatePreview);
    });
    scheduleDetail.addEventListener('input', updatePreview);

    var fallbackPatterns = [
      { label: '17時半終了', arrival: '19:00前' },
      { label: '18時前終了', arrival: '19:00すぎ' },
      { label: '18時半終了', arrival: '20:00前' },
      { label: '19時終了', arrival: '20:30前' },
      { label: '19時半終了', arrival: '21:00前' },
      { label: '20時終了', arrival: '21:30前' },
      { label: '20時半終了', arrival: '22:00前' },
      { label: '21時終了', arrival: '22:30前' },
      { label: '21時半終了', arrival: '23:00前' },
      { label: '22時終了', arrival: '23:30前' },
      { label: '22時半終了', arrival: '翌日 00:00' },
      { label: '23時終了', arrival: '翌日 00:30' },
      { label: '23時半終了', arrival: '翌日 01:00' }
    ];

    function boot(list) {
      patterns = list && list.length ? list : fallbackPatterns;
      clearLegacyPrefs();
      renderPatterns();
      renderScheduleTimes();
      renderNotifyStyles();
      resetFormDefaults();
    }

    fetch(IS_HOSTED ? ('/api/hosted/' + encodeURIComponent(HOSTED_ID) + '/patterns?k=' + encodeURIComponent(HOSTED_KEY)) : API_BASE + '/api/patterns')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!IS_HOSTED && !IS_DEMO && data && data.custom) applyCustom(data.custom);
        boot((data && data.patterns) || []);
      })
      .catch(function () { boot(fallbackPatterns); });

    btnSend.addEventListener('click', function () {
      if (btnSend.disabled) return;
      if (IS_HOSTED && !HOSTED_KEY) {
        showToast('URLの鍵（k=）がありません。セットアップ完了時のリンクを開き直してください。', false);
        return;
      }
      if (hasSchedule()) {
        if (!(scheduleDetail.value || '').trim()) {
          showToast('予定の内容を入力してください', false);
          scheduleDetail.focus();
          return;
        }
        if (!selectedScheduleTime) {
          showToast('到着時間を選んでください', false);
          return;
        }
      }

      if (IS_DEMO) {
        var hint = STYLE_HINT[selectedNotifyStyle] || '';
        showToast('文面OK。見た目は「' + hint + '」で届きます（お試しのため未送信）', true);
        return;
      }

      btnSend.disabled = true;
      var prevLabel = btnSend.textContent;
      btnSend.textContent = '送信中...';
      var sendUrl = IS_HOSTED
        ? ('/api/hosted/' + encodeURIComponent(HOSTED_ID) + '/send')
        : API_BASE + '/api/send';
      var payload = {
          patternIndex: selectedIndex,
          dinnerKey: getDinnerKey(),
          hasSchedule: hasSchedule(),
          scheduleTime: selectedScheduleTime,
          scheduleDetail: scheduleDetail.value.trim(),
          situationKey: situationKeyForApi(),
          notifyStyle: selectedNotifyStyle
        };
      if (IS_HOSTED) payload.accessKey = HOSTED_KEY;
      fetch(sendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (out) {
          btnSend.disabled = false;
          btnSend.textContent = prevLabel;
          if (out.ok && out.data && out.data.ok) {
            var used = out.data.notifyStyle;
            var usedLabel = STYLE_HINT[used] || used || '';
            showToast(usedLabel ? '送りました（' + usedLabel + '）' : '送りました', true);
            resetFormDefaults();
          } else {
            showToast((out.data && out.data.error) || '送信に失敗しました', false);
          }
        })
        .catch(function (err) {
          btnSend.disabled = false;
          btnSend.textContent = prevLabel;
          showToast(err && err.message ? err.message : String(err), false);
        });
    });
  </script>
</body>
</html>`;
}

export const PAGE_HTML = buildSendPageHtml({ demo: false });
export const DEMO_HTML = buildSendPageHtml({ demo: true });
