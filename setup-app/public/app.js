const STEPS = [
  { id: 'intro', label: '1. はじめに' },
  { id: 'channel', label: '2. チャネル作成' },
  { id: 'tokens', label: '3. トークン' },
  { id: 'destination', label: '4. 送信先' },
  { id: 'patterns', label: '5. 時間カスタム' },
  { id: 'launch', label: '6. 起動' },
  { id: 'done', label: '7. 完了' }
];

let state = {
  step: 'intro',
  config: null,
  worker: null
};

const panels = document.getElementById('panels');
const stepNav = document.getElementById('stepNav');

function go(step) {
  state.step = step;
  render();
}

function renderNav() {
  stepNav.innerHTML = '';
  const idx = STEPS.findIndex((s) => s.id === state.step);
  STEPS.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = s.label;
    if (s.id === state.step) btn.classList.add('on');
    else if (i < idx) btn.classList.add('done');
    btn.addEventListener('click', () => go(s.id));
    stepNav.appendChild(btn);
  });
}

function openUrl(url) {
  fetch('/api/open-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  }).catch(() => {
    window.open(url, '_blank', 'noopener');
  });
}

function panelShell(title, bodyHtml) {
  return `<section class="panel"><h2>${title}</h2>${bodyHtml}</section>`;
}

function renderIntro() {
  panels.innerHTML = panelShell(
    '自分専用インスタンスを作る',
    `
    <p>この案内は、<strong>あなた専用</strong>の「おかえり連絡」を作るためのものです。</p>
    <ul class="checklist">
      <li>他人の公式 LINE には乗りません</li>
      <li>むずかしい言葉はできるだけ使いません。画面の「次へ」に従ってください</li>
      <li>LINE の箱（チャネル）だけは、公式サイトでの作成が必要です（自動作成はできません）</li>
      <li>不安なら、詳しい人にこの画面を見せてください</li>
    </ul>
    <div class="actions">
      <button type="button" class="btn btn-primary" id="btnNext">はじめる</button>
      <button type="button" class="btn btn-secondary" id="btnDemo">先にお試し画面を見る</button>
      <button type="button" class="btn btn-ghost" id="btnDocs">くわしい説明</button>
    </div>`
  );
  document.getElementById('btnNext').onclick = () => go('channel');
  document.getElementById('btnDemo').onclick = () =>
    openUrl('https://line-notification-home.ymd-hude.workers.dev/demo');
  document.getElementById('btnDocs').onclick = () => openUrl('/docs/self-host.md');
}

function renderChannel() {
  panels.innerHTML = panelShell(
    '自分用のLINEの箱を作る',
    `
    <p>家族にメッセージを送るための<strong>あなた専用の箱</strong>を、LINEの公式サイトで作ります。</p>
    <ol class="checklist">
      <li>下のボタンで公式サイトを開く</li>
      <li>ログインする</li>
      <li>「Messaging API」という種類の箱（チャネル）を新しく作る</li>
      <li>名前は「おかえり連絡」などでOK</li>
    </ol>
    <p class="hint">ここだけはLINEの画面操作が必要です。わからないところはスクショを撮って詳しい人に聞いてください。</p>
    <div class="actions">
      <button type="button" class="btn btn-secondary" id="btnOpenDev">公式サイトを開く</button>
      <button type="button" class="btn btn-primary" id="btnNext">作った → 次へ</button>
      <button type="button" class="btn btn-ghost" id="btnBack">戻る</button>
    </div>`
  );
  document.getElementById('btnOpenDev').onclick = () =>
    openUrl('https://developers.line.biz/console/');
  document.getElementById('btnNext').onclick = () => go('tokens');
  document.getElementById('btnBack').onclick = () => go('intro');
}

function renderTokens() {
  const c = state.config || {};
  panels.innerHTML = panelShell(
    'トークンを貼り付ける',
    `
    <p>チャネルの「Messaging API」設定から次をコピーして貼り付けます。</p>
    <div class="field">
      <label for="token">Channel access token（長期）</label>
      <textarea id="token" rows="3" placeholder="発行したアクセストークン"></textarea>
      <p class="hint">${c.hasToken ? '保存済み（変更する場合だけ再入力）' : 'Messaging API設定 → チャネルアクセストークン（長期）を発行してコピー'}</p>
    </div>
    <div class="field">
      <label for="secret">Channel secret（推奨）</label>
      <input id="secret" type="password" autocomplete="off" placeholder="${c.hasSecret ? '保存済み（変更時のみ入力）' : 'チャネル基本設定の Channel secret'}" />
    </div>
    <div class="actions">
      <button type="button" class="btn btn-primary" id="btnSave">保存して次へ</button>
      <button type="button" class="btn btn-secondary" id="btnVerify">トークンを確認</button>
      <button type="button" class="btn btn-ghost" id="btnBack">戻る</button>
    </div>
    <div class="status" id="status" hidden></div>`
  );
  document.getElementById('btnBack').onclick = () => go('channel');
  document.getElementById('btnVerify').onclick = async () => {
    const status = document.getElementById('status');
    const token = document.getElementById('token').value.trim();
    status.hidden = false;
    status.className = 'status';
    status.textContent = '確認中...';
    const body = {};
    if (token) body.LINE_CHANNEL_ACCESS_TOKEN = token;
    const res = await fetch('/api/verify-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    status.className = res.ok && data.ok ? 'status ok' : 'status err';
    status.textContent = data.message || data.error || '確認に失敗しました';
  };
  document.getElementById('btnSave').onclick = async () => {
    const token = document.getElementById('token').value.trim();
    const secret = document.getElementById('secret').value.trim();
    const status = document.getElementById('status');
    if (!token && !c.hasToken) {
      status.hidden = false;
      status.className = 'status err';
      status.textContent = 'Channel access token を入力してください。';
      return;
    }
    const body = {};
    if (token) body.LINE_CHANNEL_ACCESS_TOKEN = token;
    if (secret) body.LINE_CHANNEL_SECRET = secret;
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    status.hidden = false;
    if (!res.ok || !data.ok) {
      status.className = 'status err';
      status.textContent = data.error || '保存に失敗しました';
      return;
    }
    state.config = data.config;
    status.className = 'status ok';
    status.textContent = '.dev.vars に保存しました。';
    setTimeout(() => go('destination'), 400);
  };
}

function renderDestination() {
  const c = state.config || {};
  panels.innerHTML = panelShell(
    'どこに届けるか（送信先）',
    `
    <p>まずは<strong>自分宛</strong>でテストするのがおすすめです。</p>
    <ol class="checklist">
      <li>作った公式アカウントを、自分のLINEで友だち追加する</li>
      <li>LINE Developers のチャネル画面で「あなたのユーザーID」（Uで始まる）をコピーする</li>
      <li>下に貼り付けて保存 → あとで「テスト送信」できます</li>
    </ol>
    <p class="hint">家族グループ本番にする場合は、ボットをグループに招待し、Webhook設定後にグループで発言すると groupId（Cで始まる）が届きます。詳細ドキュメント参照。</p>
    <div class="field">
      <label for="toId">送信先 ID（userId または groupId）</label>
      <input id="toId" type="text" value="${escapeAttr(c.lineToId || '')}" placeholder="Uxxxxxxxx または Cxxxxxxxx" />
    </div>
    <div class="actions">
      <button type="button" class="btn btn-primary" id="btnSave">保存して次へ</button>
      <button type="button" class="btn btn-secondary" id="btnTest">テスト送信</button>
      <button type="button" class="btn btn-ghost" id="btnOpenDocs">くわしい取り方</button>
      <button type="button" class="btn btn-ghost" id="btnBack">戻る</button>
    </div>
    <div class="status" id="status" hidden></div>`
  );
  document.getElementById('btnBack').onclick = () => go('tokens');
  document.getElementById('btnOpenDocs').onclick = () => openUrl('/docs/self-host.md#destination');
  document.getElementById('btnTest').onclick = async () => {
    const status = document.getElementById('status');
    const toId = document.getElementById('toId').value.trim();
    if (toId) {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ LINE_TO_ID: toId })
      });
    }
    status.hidden = false;
    status.className = 'status';
    status.textContent = '送信中...';
    const res = await fetch('/api/test-send', { method: 'POST' });
    const data = await res.json();
    status.className = res.ok && data.ok ? 'status ok' : 'status err';
    status.textContent = data.message || data.error || '失敗しました';
    if (data.config) state.config = data.config;
    await refreshStatus();
  };
  document.getElementById('btnSave').onclick = async () => {
    const toId = document.getElementById('toId').value.trim();
    const status = document.getElementById('status');
    if (!toId) {
      status.hidden = false;
      status.className = 'status err';
      status.textContent = '送信先 ID を入力してください。';
      return;
    }
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ LINE_TO_ID: toId })
    });
    const data = await res.json();
    status.hidden = false;
    if (!res.ok || !data.ok) {
      status.className = 'status err';
      status.textContent = data.error || '保存に失敗しました';
      return;
    }
    state.config = data.config;
    go('patterns');
  };
}

function renderPatterns() {
  panels.innerHTML = panelShell(
    '到着時間を自分用にする（任意）',
    `
    <p>デフォルトのままでも使えます。あとからアプリの <code>/settings</code> でも変更できます。</p>
    <ul class="checklist">
      <li>プリセット: 定時 / 残業多め / シフト制</li>
      <li>1行ずつ「メモ」と「到着の表示文言」を編集</li>
      <li>例: 「17:00終了」「18:30前」</li>
    </ul>
    <p class="hint">ここでは案内のみです。Worker 起動後に <code>http://127.0.0.1:8787/settings</code> を開いて保存してください（D1 マイグレーション 0003 が必要）。</p>
    <div class="actions">
      <button type="button" class="btn btn-primary" id="btnNext">次へ（起動）</button>
      <button type="button" class="btn btn-ghost" id="btnBack">戻る</button>
    </div>`
  );
  document.getElementById('btnNext').onclick = () => go('launch');
  document.getElementById('btnBack').onclick = () => go('destination');
}

function renderLaunch() {
  const w = state.worker || {};
  panels.innerHTML = panelShell(
    'ローカルで起動する',
    `
    <p>設定ファイルを書いたうえで、Worker をローカル起動します。初回は D1 マイグレーションも実行します。</p>
    <div class="actions">
      <button type="button" class="btn btn-secondary" id="btnMigrate">1. マイグレーション</button>
      <button type="button" class="btn btn-primary" id="btnStart">2. ローカル起動</button>
      <button type="button" class="btn btn-ghost" id="btnStop" ${w.running ? '' : 'disabled'}>停止</button>
      <button type="button" class="btn btn-ghost" id="btnBack">戻る</button>
    </div>
    <div class="status ${w.running ? 'ok' : ''}" id="status">${w.running ? '起動中: ' + (w.url || '') : 'まだ起動していません。'}</div>
    <p class="hint">Windows ARM 等で wrangler が動かない場合は、表示されるコマンドを別環境で実行するか、後から自分の Cloudflare にデプロイしてください。</p>`
  );
  document.getElementById('btnBack').onclick = () => go('patterns');
  document.getElementById('btnMigrate').onclick = () => runAction('/api/migrate', 'マイグレーション');
  document.getElementById('btnStart').onclick = () => runAction('/api/start-worker', '起動');
  document.getElementById('btnStop').onclick = () => runAction('/api/stop-worker', '停止');
}

async function runAction(path, label) {
  const status = document.getElementById('status');
  status.className = 'status';
  status.textContent = label + '中...';
  try {
    const res = await fetch(path, { method: 'POST' });
    const data = await res.json();
    if (data.worker) state.worker = data.worker;
    status.className = res.ok && data.ok ? 'status ok' : 'status err';
    status.textContent = data.message || data.error || JSON.stringify(data);
    if (path === '/api/start-worker' && data.ok) {
      setTimeout(() => go('done'), 600);
    }
    if (path === '/api/stop-worker') render();
  } catch (err) {
    status.className = 'status err';
    status.textContent = String(err && err.message ? err.message : err);
  }
}

function renderDone() {
  const url = (state.worker && state.worker.url) || 'http://127.0.0.1:8787';
  panels.innerHTML = panelShell(
    '準備完了',
    `
    <p>自分専用の「おかえり連絡」が使える状態です。</p>
    <div class="codebox">${escapeHtml(url)}</div>
    <ul class="checklist">
      <li>上の URL を開いて送信画面を使う</li>
      <li>到着時間のカスタムは <code>/settings</code></li>
      <li>友人にはアプリ本体ではなく紹介ページ <code>/share</code> を渡す</li>
      <li>常時公開したい場合は、自分の Cloudflare にデプロイ（詳細ドキュメント）</li>
    </ul>
    <div class="actions">
      <a class="btn btn-primary" href="${escapeAttr(url)}" target="_blank" rel="noopener">アプリを開く</a>
      <button type="button" class="btn btn-secondary" id="btnTest">もう一度テスト送信</button>
      <button type="button" class="btn btn-ghost" id="btnRefresh">状態を更新</button>
      <button type="button" class="btn btn-ghost" id="btnBack">起動に戻る</button>
    </div>
    <div class="status" id="status"></div>`
  );
  document.getElementById('btnBack').onclick = () => go('launch');
  document.getElementById('btnTest').onclick = async () => {
    const status = document.getElementById('status');
    status.className = 'status';
    status.textContent = '送信中...';
    const res = await fetch('/api/test-send', { method: 'POST' });
    const data = await res.json();
    status.className = res.ok && data.ok ? 'status ok' : 'status err';
    status.textContent = data.message || data.error || '失敗しました';
  };
  document.getElementById('btnRefresh').onclick = async () => {
    await refreshStatus();
    const status = document.getElementById('status');
    status.className = 'status ok';
    status.textContent = state.worker && state.worker.running
      ? 'Worker 起動中: ' + (state.worker.url || '')
      : 'Worker は停止しています。起動ステップから再実行してください。';
  };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}

function render() {
  renderNav();
  const map = {
    intro: renderIntro,
    channel: renderChannel,
    tokens: renderTokens,
    destination: renderDestination,
    patterns: renderPatterns,
    launch: renderLaunch,
    done: renderDone
  };
  (map[state.step] || renderIntro)();
}

async function refreshStatus() {
  const res = await fetch('/api/status');
  const data = await res.json();
  if (data.config) state.config = data.config;
  if (data.worker) state.worker = data.worker;
}

refreshStatus()
  .then(() => {
    if (state.config && state.config.ready) state.step = 'launch';
    render();
  })
  .catch(() => render());
