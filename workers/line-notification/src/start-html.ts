/** 自分の LINE 公式アカウントをつなぐ手順（/start）。鍵はサーバーで暗号化して保存する */
export const START_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="theme-color" content="#1a2347" />
<meta name="referrer" content="no-referrer" />
<title>自分の LINE でつかう — おかえり連絡</title>
<link rel="icon" href="/app-icon.svg" type="image/svg+xml" />
<style>
  * { box-sizing:border-box; }
  body { margin:0; background:#f3f4f6; color:#1f2937; font-family: system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif; line-height:1.7; }
  header { background:#1a2347; color:#eef1fb; padding:22px 16px 18px; text-align:center; }
  header img { width:56px; height:56px; border-radius:14px; }
  header h1 { font-size:20px; margin:8px 0 4px; }
  header p { margin:0; font-size:13px; color:#c9d1ea; }
  main { max-width:560px; margin:0 auto; padding:14px 14px 60px; }
  .card { background:#fff; border:1px solid #e5e7eb; border-radius:16px; padding:14px 16px; margin:12px 0; }
  .card h2 { font-size:16px; margin:0 0 6px; display:flex; gap:8px; align-items:center; }
  .num { flex:none; width:26px; height:26px; border-radius:50%; background:#1a2347; color:#fff; font-size:13px; display:inline-grid; place-items:center; }
  .done .num { background:#16a34a; }
  ol { margin:6px 0; padding-left:1.3em; font-size:14px; }
  li { margin:4px 0; }
  .note { font-size:12.5px; color:#6b7280; }
  .warn { background:#fff7ed; border:1px solid #fed7aa; border-radius:12px; padding:10px 12px; font-size:13px; }
  .safe { background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px; padding:10px 12px; font-size:13px; }
  a.btn, button { display:block; width:100%; text-align:center; border:0; border-radius:12px; padding:13px; font-size:15px; font-weight:800; background:#1a2347; color:#fff; text-decoration:none; margin-top:10px; cursor:pointer; }
  a.btn.sub, button.sub { background:#e7ecfb; color:#1a2347; }
  button:disabled { opacity:.55; }
  label { display:block; font-weight:700; font-size:14px; margin-top:12px; }
  textarea, input { width:100%; font-size:14px; padding:10px; border:1px solid #cbd5e1; border-radius:10px; font-family: ui-monospace, monospace; }
  textarea { height:84px; resize:vertical; }
  .copy { display:flex; gap:6px; align-items:stretch; margin-top:6px; }
  .copy code { flex:1; background:#f1f5f9; border-radius:10px; padding:10px; font-size:13px; word-break:break-all; }
  .copy button { width:auto; margin:0; padding:0 14px; font-size:13px; }
  .big { font-size:22px; letter-spacing:.08em; font-weight:800; }
  .msg { min-height:1.4em; color:#b91c1c; font-size:13px; margin-top:6px; }
  .hidden { display:none; }
  b.k { background:#eef2ff; border-radius:6px; padding:0 4px; }
  footer { text-align:center; font-size:12px; color:#6b7280; margin-top:20px; }
  footer a { color:#1a2347; }
</style>
</head>
<body>
<header>
  <img src="/app-icon.svg" alt="" />
  <h1>自分の LINE 公式アカウントでつかう</h1>
  <p>家族の LINE グループに、ボットから自動で帰宅連絡が届くようになります。<br />無料・約20分。スマホだけでできます。</p>
</header>
<main>
  <div class="card">
    <b>まずは、こちらで足りるかもしれません</b>
    <p class="note" style="margin:4px 0 0">ボタンを押すと LINE が開き、自分で家族に送るだけの<a href="/app">専用アプリ（登録なし）</a>なら1分ではじめられます。毎日の定時のお知らせも使えます。<br />このページは「ボットが自分の名前で家族グループに自動で送る」ようにしたい人向けです。</p>
  </div>

  <div id="closed" class="card hidden">
    <h2>いまは新しい登録を受け付けていません</h2>
    <p class="note">管理者の準備（暗号化の鍵の設定）が終わると使えるようになります。</p>
    <details>
      <summary class="note">管理者の方へ</summary>
      <ol>
        <li>下の「鍵を作る」を押す（この端末の中で作ります。どこにも送りません）</li>
        <li>出てきた文字をコピーする</li>
        <li>Cloudflare の Workers → この Worker → Settings（設定）→ Variables and Secrets（変数とシークレット）→ Add（追加）で、種類 Secret・名前 <b class="k">DATA_KEY</b>・値に貼り付けて Deploy（反映）</li>
        <li>鍵は控えに残さなくて大丈夫です（変えると、登録済みのボットはつなぎ直しになります）</li>
      </ol>
      <button class="sub" id="genKey" type="button">鍵を作る</button>
      <div class="copy hidden" id="keyBox"><code id="keyVal"></code><button type="button" data-copy="keyVal">コピー</button></div>
    </details>
  </div>

  <div id="steps">
  <div class="safe">
    <b>安全のしくみ</b>
    <ol style="margin:4px 0 0">
      <li>LINE のパスワードは使いません。貼るのはボット用の「鍵」2つだけで、サーバーで暗号化して保存します。</li>
      <li>設定画面はあなたのパスキー（指紋・顔・画面ロック）でしか開けません。</li>
      <li>ボットが送るのは、あなたが LINE で持ち主になったあと、あなたがいるグループだけです。</li>
      <li>設定画面の「登録を消す」で、鍵も記録も全部消えます。</li>
    </ol>
  </div>

  <div class="card" id="s1">
    <h2><span class="num">1</span>LINE 公式アカウントを作る（無料）</h2>
    <ol>
      <li>下のボタンを開き、「LINE アカウントで登録」を押す</li>
      <li>アカウント名（例: ○○家の帰宅連絡）・業種（「個人」など）を入れて作る</li>
    </ol>
    <a class="btn" href="https://entry.line.biz/start/jp/" target="_blank" rel="noopener">LINE 公式アカウントを作る</a>
    <p class="note">すでに持っているときは、とばしてください。無料プランで使えます。</p>
  </div>

  <div class="card" id="s2">
    <h2><span class="num">2</span>ボットとして動くようにする</h2>
    <p class="note" style="margin:0">LINE Official Account Manager（公式アカウントの管理画面）で操作します。</p>
    <a class="btn sub" href="https://manager.line.biz/" target="_blank" rel="noopener">管理画面を開く</a>
    <ol>
      <li>作ったアカウントを選び、右上の <b class="k">設定</b> を押す</li>
      <li>左の <b class="k">Messaging API</b> →「Messaging APIを利用する」→ プロバイダー（自分の名前など）を作って「同意する」→「OK」</li>
      <li>左の <b class="k">応答設定</b> で「チャット」をオフ、「Webhook」をオン、「応答メッセージ」をオフにする</li>
      <li>左の <b class="k">アカウント設定</b> で「グループトーク・複数人トークへの参加を許可する」をオンにする</li>
    </ol>
    <p class="note">名前はスマホのブラウザだと少し違うことがあります。見つからないときは画面を横にしてください。</p>
  </div>

  <div class="card" id="s3">
    <h2><span class="num">3</span>鍵を2つコピーして貼る</h2>
    <a class="btn sub" href="https://developers.line.biz/console/" target="_blank" rel="noopener">LINE Developers を開く</a>
    <ol>
      <li>「LINE アカウントでログイン」→ 手順2で作ったプロバイダー → 公式アカウントと同じ名前のチャネルを押す</li>
      <li><b class="k">チャネル基本設定</b> のタブで、下の方の「チャネルシークレット」をコピーして下の①に貼る</li>
      <li><b class="k">Messaging API設定</b> のタブで、いちばん下の「チャネルアクセストークン（長期）」の「発行」を押し、出てきた長い文字をコピーして下の②に貼る</li>
    </ol>
    <form id="form" autocomplete="off">
      <label for="secret">① チャネルシークレット（英数字32文字）</label>
      <input id="secret" inputmode="latin" spellcheck="false" autocapitalize="off" />
      <label for="token">② チャネルアクセストークン（長期）</label>
      <textarea id="token" spellcheck="false" autocapitalize="off"></textarea>
      <button id="regBtn" type="submit">つなぐ</button>
      <p class="msg" id="regMsg"></p>
    </form>
    <p class="note">この2つはボットを動かすための鍵です。人に見せたり、チャットに貼ったりしないでください。</p>
  </div>

  <div id="after" class="hidden">
    <div class="card done">
      <h2><span class="num">✓</span><span id="botName"></span> をつなぎました</h2>
      <p class="note" style="margin:0">この画面は閉じても、同じ端末で開けば続きから見られます（24時間）。</p>
    </div>

    <div class="card" id="s4">
      <h2><span class="num">4</span>Webhook URL を貼る</h2>
      <div class="copy"><code id="hookUrl"></code><button type="button" data-copy="hookUrl">コピー</button></div>
      <ol>
        <li>LINE Developers の <b class="k">Messaging API設定</b> タブを開く</li>
        <li>「Webhook URL」の「編集」→ 上の URL を貼って「更新」</li>
        <li>「検証」を押して「成功」と出ることを確かめる</li>
        <li>「Webhookの利用」をオンにする</li>
      </ol>
    </div>

    <div class="card" id="s5">
      <h2><span class="num">5</span>ボットに「はじめる」と送る</h2>
      <ol>
        <li>同じ <b class="k">Messaging API設定</b> タブの QR コードから、ボットを友だちに追加する（スマホなら QR を長押し、または別の端末で表示して読み取る）</li>
        <li>ボットとの1対1のトークで、次の文をそのまま送る（24時間以内）</li>
      </ol>
      <div class="copy"><code id="claimText" class="big"></code><button type="button" data-copy="claimText">コピー</button></div>
      <p class="note">送った人がこのボットの持ち主になります。返事にパスキーを作るリンクが届くので、開いて指紋・顔などで登録してください。</p>
    </div>

    <div class="card" id="s6">
      <h2><span class="num">6</span>家族の LINE グループに招待する</h2>
      <ol>
        <li>家族のグループを開き、右上のメニュー →「招待」→ ボットを選ぶ</li>
        <li>グループに「✅ このグループに帰宅連絡を送ります。」と出たら準備完了</li>
      </ol>
      <p class="note">持ち主（あなた）がいるグループだけが送り先になります。</p>
    </div>

    <div class="card" id="s7">
      <h2><span class="num">7</span>送る・定時のお知らせを決める</h2>
      <a class="btn" id="homeLink" href="/">送る画面を開く</a>
      <a class="btn sub" id="settingsLink" href="/">設定（言葉・毎日のお知らせ）を開く</a>
      <ol>
        <li>設定の「毎日のお知らせ」で時刻と曜日を決めると、その時刻にボットから「何時に帰る？」がボタン付きで届きます</li>
        <li>ボタンを2回押すだけで、家族のグループに送られます</li>
        <li>ボットに「グラフ」と送ると、帰った時刻のグラフが返ってきます</li>
      </ol>
      <p class="note">無料プランは月200通まで。グループに送ると人数分を数えます（3人のグループなら1回で3通）。「グラフ」などの返事は数えません。</p>
    </div>
    <button class="sub" id="reset" type="button">別のボットをつなぐ</button>
  </div>
  </div>

  <footer><a href="/privacy">プライバシー</a> · <a href="/app">専用アプリ（登録なし）</a></footer>
</main>
<script>
(function () {
  var KEY = 'okaeri_start_v1';
  function $(id) { return document.getElementById(id); }
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.at && Date.now() - v.at < 24 * 3600 * 1000) return v; } catch (e) {} return null; }
  function show(v) {
    $('botName').textContent = v.botName || 'ボット';
    $('hookUrl').textContent = v.webhookUrl;
    $('claimText').textContent = 'はじめる ' + v.code;
    $('homeLink').href = '/b/' + v.id + '/';
    $('settingsLink').href = '/b/' + v.id + '/settings';
    $('after').classList.remove('hidden');
    ['s1', 's2', 's3'].forEach(function (id) { $(id).classList.add('done'); });
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var id = t.getAttribute('data-copy');
    if (!id) return;
    var text = $(id).textContent || '';
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
      var old = t.textContent; t.textContent = 'コピーしました'; setTimeout(function () { t.textContent = old; }, 1500);
    }).catch(function () { window.getSelection().selectAllChildren($(id)); });
  });

  fetch('/api/start/status').then(function (r) { return r.json(); }).then(function (j) {
    if (!j.accepting) { $('closed').classList.remove('hidden'); $('steps').classList.add('hidden'); }
  }).catch(function () {});

  $('genKey').onclick = function () {
    var a = new Uint8Array(32); crypto.getRandomValues(a);
    var s = Array.prototype.map.call(a, function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
    $('keyVal').textContent = s; $('keyBox').classList.remove('hidden');
  };

  var saved = load();
  if (saved) show(saved);

  $('form').onsubmit = function (e) {
    e.preventDefault();
    var btn = $('regBtn'); btn.disabled = true; $('regMsg').textContent = '確かめています…';
    fetch('/api/start/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: $('secret').value, token: $('token').value })
    }).then(function (r) { return r.json(); }).then(function (j) {
      btn.disabled = false;
      if (!j.ok) { $('regMsg').textContent = j.error || 'つなげませんでした'; return; }
      $('regMsg').textContent = '';
      $('secret').value = ''; $('token').value = '';
      var v = { id: j.id, code: j.code, botName: j.botName, webhookUrl: j.webhookUrl, at: Date.now() };
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e2) {}
      show(v);
      $('s4').scrollIntoView({ behavior: 'smooth' });
    }).catch(function () { btn.disabled = false; $('regMsg').textContent = '通信できませんでした。電波のよい所でもう一度押してください。'; });
  };
  $('reset').onclick = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    location.reload();
  };
})();
</script>
</body>
</html>
`;
