/** 作者用画面のパスキー ログイン／登録ページ（/login） */
export const LOGIN_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="theme-color" content="#1a2347" />
<title>ログイン — おかえり連絡</title>
<link rel="icon" href="/app-icon.svg" type="image/svg+xml" />
<style>
  * { box-sizing:border-box; }
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#1a2347; color:#eef1fb; font-family: system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif; }
  .box { width:min(420px, 92vw); background:#232d58; border-radius:20px; padding:26px 22px; text-align:center; }
  img { width:64px; height:64px; border-radius:16px; }
  h1 { font-size:20px; margin:12px 0 6px; }
  p { color:#c9d1ea; font-size:14px; line-height:1.7; margin:8px 0; }
  button { width:100%; border:0; border-radius:14px; padding:15px; font-size:16px; font-weight:800; background:#f6c453; color:#2b2000; margin-top:14px; }
  button:disabled { opacity:.6; }
  .msg { min-height:1.4em; font-size:13px; color:#fecaca; }
  .ok { color:#bbf7d0; }
  .how { text-align:left; background:#1a2347; border-radius:12px; padding:12px 14px; margin-top:16px; font-size:13px; }
  .how ol { margin:6px 0 0; padding-left:1.2em; color:#c9d1ea; }
</style>
</head>
<body>
<div class="box">
  <img src="/app-icon.svg" alt="" />
  <h1 id="title">おかえり連絡</h1>
  <p id="lead">この画面は持ち主だけが使えます。パスキー（指紋・顔・画面ロック）でログインしてください。</p>
  <button id="btn">パスキーでログイン</button>
  <p class="msg" id="msg"></p>
  <div class="how" id="how">
    <b>はじめての端末のとき</b>
    <ol>
      <li>スマホの LINE で、帰宅連絡のボット（自分の LINE 公式アカウント）との1対1トークを開く</li>
      <li>「パスキー登録」と送る</li>
      <li>返ってきたリンクを、パスキーを作りたい端末で開く（15分以内）</li>
    </ol>
    <p style="margin:8px 0 0">PCでは、スマホのパスキーで QR コードを読んでログインすることもできます。</p>
  </div>
</div>
<script>
(function () {
  var params = new URLSearchParams(location.search);
  var token = params.get('t') || '';
  var hasNext = !!params.get('next');
  var next = params.get('next') || '/';
  if (!/^\\/[A-Za-z0-9_\\/-]*$/.test(next)) next = '/';
  var btn = document.getElementById('btn');
  var msg = document.getElementById('msg');

  function toBuf(s) {
    var b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    var a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a.buffer;
  }
  function toB64(buf) {
    var a = new Uint8Array(buf), s = '';
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  }
  function say(t, ok) { msg.textContent = t || ''; msg.className = 'msg' + (ok ? ' ok' : ''); }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || '失敗しました'); return j; }); });
  }

  if (!window.PublicKeyCredential) {
    say('このブラウザはパスキーに対応していません。Chrome か Safari の新しい版で開いてください。');
    btn.disabled = true;
    return;
  }

  if (token) {
    document.getElementById('title').textContent = 'この端末にパスキーを作る';
    document.getElementById('lead').textContent = 'ボタンを押すと、指紋・顔・画面ロックでこの端末にパスキーができます。次からはこれでログインします。';
    document.getElementById('how').style.display = 'none';
    btn.textContent = 'パスキーを作る';
    btn.onclick = function () {
      btn.disabled = true; say('');
      post('/api/passkey/register/options', { t: token })
        .then(function (j) {
          var o = j.options;
          o.challenge = toBuf(o.challenge);
          o.user.id = toBuf(o.user.id);
          (o.excludeCredentials || []).forEach(function (c) { c.id = toBuf(c.id); });
          return navigator.credentials.create({ publicKey: o });
        })
        .then(function (cred) {
          var r = cred.response;
          return post('/api/passkey/register/verify', {
            t: token,
            label: (navigator.userAgent.match(/iPhone|iPad|Android|Windows|Macintosh/) || ['端末'])[0],
            response: {
              id: cred.id, rawId: toB64(cred.rawId), type: cred.type,
              clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {},
              response: {
                clientDataJSON: toB64(r.clientDataJSON),
                attestationObject: toB64(r.attestationObject),
                transports: r.getTransports ? r.getTransports() : []
              }
            }
          });
        })
        .then(function (j) { say('パスキーを作りました。開きます…', true); location.replace(hasNext ? next : ((j && j.home) || '/')); })
        .catch(function (e) { btn.disabled = false; say(String((e && e.message) || e) + '（リンクの期限切れなら、LINE でもう一度「パスキー登録」と送ってください）'); });
    };
    return;
  }

  btn.onclick = function () {
    btn.disabled = true; say('');
    var challengeId = '';
    post('/api/passkey/login/options', {})
      .then(function (j) {
        challengeId = j.id;
        var o = j.options;
        o.challenge = toBuf(o.challenge);
        (o.allowCredentials || []).forEach(function (c) { c.id = toBuf(c.id); });
        return navigator.credentials.get({ publicKey: o });
      })
      .then(function (cred) {
        var r = cred.response;
        return post('/api/passkey/login/verify', {
          id: challengeId,
          response: {
            id: cred.id, rawId: toB64(cred.rawId), type: cred.type,
            clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {},
            response: {
              clientDataJSON: toB64(r.clientDataJSON),
              authenticatorData: toB64(r.authenticatorData),
              signature: toB64(r.signature),
              userHandle: r.userHandle ? toB64(r.userHandle) : undefined
            }
          }
        });
      })
      .then(function (j) { location.replace(hasNext ? next : ((j && j.home) || '/')); })
      .catch(function (e) { btn.disabled = false; say(String((e && e.message) || e)); });
  };
})();
</script>
</body>
</html>
`;
