/** スマホだけの人向けセットアップ（BYOK・作者 OA 非共有） */
export const MOBILE_SETUP_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#1a7f4b" />
  <title>おかえり連絡 — スマホではじめる</title>
  <style>
    :root {
      --ink: #1a241f; --muted: #5f6d66; --accent: #1a7f4b; --soft: #e7f5ee;
      --card: #fff; --line: #d5e3db; --danger: #b42318;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; color: var(--ink);
      font-family: "Hiragino Sans", "Noto Sans JP", Meiryo, sans-serif;
      background: linear-gradient(180deg, #e8f6ee 0%, #f4f7f5 40%, #f4f7f5 100%);
      min-height: 100dvh;
    }
    .wrap { max-width: 28rem; margin: 0 auto; padding: 1.25rem 1rem 2.5rem; }
    .brand { margin: 0; font-size: 0.75rem; font-weight: 800; letter-spacing: 0.08em; color: var(--accent); }
    h1 { margin: 0.35rem 0 0.5rem; font-size: 1.45rem; line-height: 1.3; font-weight: 800; }
    .lead { margin: 0 0 1rem; color: var(--muted); font-size: 0.95rem; line-height: 1.55; }
    .steps { display: flex; gap: 0.35rem; margin-bottom: 1rem; flex-wrap: wrap; }
    .steps span {
      font-size: 0.72rem; font-weight: 800; padding: 0.28rem 0.55rem; border-radius: 999px;
      background: #fff; border: 1px solid var(--line); color: var(--muted);
    }
    .steps span.on { background: var(--accent); color: #fff; border-color: var(--accent); }
    .card {
      background: var(--card); border: 1px solid var(--line); border-radius: 1rem;
      padding: 1rem; margin-bottom: 0.85rem;
    }
    .card h2 { margin: 0 0 0.45rem; font-size: 1.02rem; }
    .card p, .card li { margin: 0; color: var(--muted); font-size: 0.92rem; line-height: 1.5; }
    .card ol { margin: 0.4rem 0 0; padding-left: 1.15rem; }
    .card li { margin: 0.35rem 0; }
    .hint { margin-top: 0.55rem !important; font-size: 0.82rem !important; }
    label { display: block; font-size: 0.8rem; font-weight: 800; margin: 0.7rem 0 0.3rem; }
    input, textarea {
      width: 100%; border: 1.5px solid var(--line); border-radius: 0.7rem;
      padding: 0.75rem 0.8rem; font-size: 1rem; font-family: inherit;
    }
    textarea { min-height: 5rem; resize: vertical; }
    .actions { display: grid; gap: 0.5rem; margin-top: 0.9rem; }
    .btn {
      display: block; text-align: center; text-decoration: none; border: none; cursor: pointer;
      border-radius: 0.85rem; padding: 0.9rem 1rem; font-weight: 800; font-size: 0.98rem;
    }
    .btn-main { background: var(--accent); color: #fff; }
    .btn-sub { background: #fff; color: var(--accent); border: 1.5px solid var(--line); }
    .btn:disabled { opacity: 0.55; }
    .status { margin-top: 0.7rem; padding: 0.65rem 0.75rem; border-radius: 0.65rem; font-size: 0.86rem; line-height: 1.45; display: none; white-space: pre-wrap; }
    .status.ok { display: block; background: var(--soft); color: #0f5132; }
    .status.err { display: block; background: #fdecea; color: var(--danger); }
    .urlbox {
      word-break: break-all; background: #f3f7f4; border-radius: 0.65rem;
      padding: 0.75rem; font-size: 0.8rem; margin-top: 0.55rem; border: 1px solid var(--line);
    }
    .foot { text-align: center; margin-top: 1rem; font-size: 0.8rem; color: var(--muted); }
    .foot a { color: var(--accent); }
  </style>
</head>
<body>
  <div class="wrap">
    <p class="brand">おかえり連絡 · スマホ専用ルート</p>
    <h1>スマホだけで自分用を用意</h1>
    <p class="lead">作者の公式LINEには乗りません。あなた自身の Messaging API チャネルのトークンだけを使い、この場で送信画面を作れます。</p>
    <div class="steps" id="stepNav" aria-label="手順"></div>
    <div id="panel"></div>
    <p class="foot"><a href="/share">紹介に戻る</a> · <a href="/demo">お試し</a> · PC向けは Setup App</p>
    <p class="foot" style="margin-top:0.55rem">
      <a href="https://ymd-portfolio-site.pages.dev/legal/privacy.html" rel="noopener">プライバシー</a> ·
      <a href="https://ymd-portfolio-site.pages.dev/legal/terms.html" rel="noopener">利用規約</a> ·
      <a href="https://ymd-portfolio-site.pages.dev/legal/support.html" rel="noopener">サポート</a>
    </p>
  </div>
  <script>
    var step = 1;
    var createdUrl = '';

    function nav() {
      var el = document.getElementById('stepNav');
      el.innerHTML = '';
      [1,2,3,4].forEach(function (n) {
        var s = document.createElement('span');
        s.textContent = n + '. ' + ({1:'説明',2:'チャネル',3:'貼付け',4:'完了'}[n]);
        if (n === step) s.className = 'on';
        el.appendChild(s);
      });
    }

    function setStatus(ok, text) {
      var s = document.getElementById('status');
      if (!s) return;
      s.className = 'status ' + (ok ? 'ok' : 'err');
      s.textContent = text;
    }

    function render() {
      nav();
      var p = document.getElementById('panel');
      if (step === 1) {
        p.innerHTML = '<div class="card"><h2>できること</h2><ol>' +
          '<li>LINE Developers で自分用の箱（Messaging API）を作る</li>' +
          '<li>トークンと送信先をこの画面に貼る</li>' +
          '<li>すぐ使える送信URLが発行される（ブックマーク必須）</li>' +
          '</ol><p class="hint">トークンは暗号化して保存します。発行URLの「鍵」がないと送れません。</p>' +
          '<div class="actions"><button type="button" class="btn btn-main" id="next">はじめる</button>' +
          '<a class="btn btn-sub" href="/demo">先にお試し</a></div></div>';
        document.getElementById('next').onclick = function () { step = 2; render(); };
        return;
      }
      if (step === 2) {
        p.innerHTML = '<div class="card"><h2>自分のLINEの箱を作る</h2><ol>' +
          '<li>下のボタンで LINE Developers を開く</li>' +
          '<li>ログインし、Messaging API チャネルを新規作成</li>' +
          '<li>公式アカウントを友だち追加する</li>' +
          '<li>チャネルの「あなたのユーザーID」（U…）を控える</li>' +
          '</ol><p class="hint">チャネル作成だけはLINE公式サイトでの操作が必要です（自動作成は不可）。</p>' +
          '<div class="actions">' +
          '<a class="btn btn-main" href="https://developers.line.biz/console/" target="_blank" rel="noopener">LINE Developers を開く</a>' +
          '<button type="button" class="btn btn-sub" id="next">作った → 次へ</button>' +
          '<button type="button" class="btn btn-sub" id="back">戻る</button></div></div>';
        document.getElementById('next').onclick = function () { step = 3; render(); };
        document.getElementById('back').onclick = function () { step = 1; render(); };
        return;
      }
      if (step === 3) {
        p.innerHTML = '<div class="card"><h2>トークンを貼る</h2>' +
          '<label for="token">Channel access token（長期）</label>' +
          '<textarea id="token" placeholder="発行したトークン" autocomplete="off"></textarea>' +
          '<label for="toId">送信先（自分の userId でOK）</label>' +
          '<input id="toId" placeholder="Uxxxxxxxx" autocomplete="off" />' +
          '<p class="hint">まずは自分宛でテスト。家族グループはあとからPCの Setup App でも切り替え可。</p>' +
          '<div class="actions">' +
          '<button type="button" class="btn btn-main" id="create">作成する</button>' +
          '<button type="button" class="btn btn-sub" id="back">戻る</button></div>' +
          '<div class="status" id="status"></div></div>';
        document.getElementById('back').onclick = function () { step = 2; render(); };
        document.getElementById('create').onclick = createInstance;
        return;
      }
      p.innerHTML = '<div class="card"><h2>完了 — このURLを保存</h2>' +
        '<p>下のリンクを<strong>ブックマーク</strong>するか、ホーム画面に追加してください。鍵つきURLを紛失すると送信できなくなります。</p>' +
        '<div class="urlbox" id="urlbox"></div>' +
        '<div class="actions">' +
        '<a class="btn btn-main" id="openApp" href="#">送信画面を開く</a>' +
        '<button type="button" class="btn btn-sub" id="copy">URLをコピー</button>' +
        '</div><div class="status" id="status"></div></div>';
      document.getElementById('urlbox').textContent = createdUrl;
      document.getElementById('openApp').href = createdUrl;
      document.getElementById('copy').onclick = function () {
        var msg = document.getElementById('status');
        function ok() { msg.className = 'status ok'; msg.textContent = 'コピーしました'; }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(createdUrl).then(ok).catch(function () {
            prompt('このURLをコピーしてください', createdUrl);
            ok();
          });
        } else {
          prompt('このURLをコピーしてください', createdUrl);
          ok();
        }
      };
    }

    async function createInstance() {
      var token = document.getElementById('token').value.trim();
      var toId = document.getElementById('toId').value.trim();
      var btn = document.getElementById('create');
      if (!token || !toId) { setStatus(false, 'トークンと送信先を入力してください'); return; }
      btn.disabled = true;
      setStatus(true, '確認中...');
      try {
        var res = await fetch('/api/hosted/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: token, toId: toId })
        });
        var data = await res.json();
        if (!res.ok || !data.ok) {
          setStatus(false, data.error || '作成に失敗しました');
          btn.disabled = false;
          return;
        }
        createdUrl = data.url;
        try { localStorage.setItem('okaeri_hosted_k_' + data.id, data.accessKey); } catch (e) {}
        step = 4;
        render();
        setStatus(true, '作成しました。テスト送信は送信画面からどうぞ。');
      } catch (err) {
        setStatus(false, String(err && err.message ? err.message : err));
        btn.disabled = false;
      }
    }

    render();
  </script>
</body>
</html>`;
