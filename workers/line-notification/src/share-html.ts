export const SHARE_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>おかえり連絡 — 友人向けのご案内</title>
  <meta name="description" content="家族への帰宅・夕飯連絡をボタンで。お試しあり。到着時間やLINEの見た目も自分用に変えられます。作者の公式LINEには乗りません。" />
  <meta property="og:title" content="おかえり連絡 — まず触って、自分用にも" />
  <meta property="og:description" content="お試し画面あり。時間カスタム・通知デザイン選択。自分のLINEで動かせます。" />
  <meta property="og:type" content="website" />
  <style>
    :root {
      --ink: #1a241f;
      --muted: #5f6d66;
      --accent: #1a7f4b;
      --soft: #e7f5ee;
      --card: #ffffff;
      --line: #d5e3db;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: var(--ink);
      font-family: "Hiragino Sans", "Noto Sans JP", Meiryo, sans-serif;
      background:
        radial-gradient(circle at 8% 0%, #d8f0e3 0%, transparent 40%),
        radial-gradient(circle at 92% 6%, #e6eef8 0%, transparent 36%),
        #f4f7f5;
    }
    .wrap { max-width: 640px; margin: 0 auto; padding: 1.75rem 1rem 3rem; }
    .brand {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: var(--accent);
    }
    h1 {
      margin: 0.35rem 0 0.65rem;
      font-size: clamp(1.65rem, 5vw, 2.2rem);
      line-height: 1.28;
      font-weight: 800;
    }
    .lead {
      margin: 0 0 1.25rem;
      color: var(--muted);
      font-size: 1.02rem;
      line-height: 1.65;
    }
    .cta { display: grid; gap: 0.55rem; margin-bottom: 1.35rem; }
    .btn {
      display: block; text-align: center; text-decoration: none;
      border-radius: 0.9rem; padding: 0.95rem 1rem; font-weight: 800;
    }
    .btn-main { background: var(--accent); color: #fff; }
    .btn-sub { background: var(--card); color: var(--accent); border: 1.5px solid var(--line); }
    .sample {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 1.1rem;
      padding: 1rem;
      margin-bottom: 1rem;
      box-shadow: 0 12px 30px rgba(20, 32, 26, 0.05);
    }
    .bubble {
      background: #06c755;
      color: #fff;
      border-radius: 1rem 1rem 1rem 0.3rem;
      padding: 0.85rem 1rem;
      white-space: pre-wrap;
      font-weight: 700;
      line-height: 1.55;
      text-align: center;
      margin: 0;
    }
    .caption { margin: 0 0 0.45rem; font-size: 0.8rem; color: var(--muted); font-weight: 700; text-align: center; }
    .styles {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.45rem;
      margin-top: 0.75rem;
    }
    .styles span {
      display: block;
      background: #f3f7f4;
      border: 1px solid var(--line);
      border-radius: 0.65rem;
      padding: 0.55rem 0.6rem;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--ink);
      text-align: center;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 1rem;
      padding: 1rem 1.05rem;
      margin-bottom: 0.85rem;
    }
    .card h2 { margin: 0 0 0.45rem; font-size: 1.02rem; }
    .card p, .card li { margin: 0; color: var(--muted); font-size: 0.95rem; line-height: 1.55; }
    .card ol, .card ul { margin: 0.4rem 0 0; padding-left: 1.15rem; }
    .card li { margin: 0.35rem 0; }
    .card code {
      font-size: 0.86em;
      background: #eef3f0;
      padding: 0.1rem 0.35rem;
      border-radius: 0.35rem;
    }
    .tag {
      display: inline-block;
      background: var(--soft);
      color: var(--accent);
      font-size: 0.75rem;
      font-weight: 800;
      border-radius: 999px;
      padding: 0.22rem 0.6rem;
      margin-bottom: 0.45rem;
    }
    .easy {
      background: #fff8e8;
      border-left: 4px solid #e0a800;
      border-radius: 0.65rem;
      padding: 0.85rem 0.95rem;
      color: #6b4e00;
      font-size: 0.92rem;
      line-height: 1.5;
      margin-bottom: 1rem;
    }
    .copy-box {
      display: flex;
      gap: 0.45rem;
      align-items: stretch;
      margin-top: 0.65rem;
    }
    .copy-box input {
      flex: 1;
      border: 1.5px solid var(--line);
      border-radius: 0.65rem;
      padding: 0.65rem 0.75rem;
      font-size: 0.82rem;
    }
    .copy-box button {
      border: none;
      border-radius: 0.65rem;
      background: var(--accent);
      color: #fff;
      font-weight: 800;
      padding: 0 0.9rem;
      cursor: pointer;
      white-space: nowrap;
    }
    .foot { text-align: center; margin-top: 1.4rem; font-size: 0.82rem; color: var(--muted); }
    .foot a { color: var(--accent); }
    .app-legal {
      margin-top: 1.1rem;
      padding-top: 0.85rem;
      border-top: 1px dashed var(--line);
      text-align: center;
      font-size: 0.78rem;
      color: var(--muted);
      line-height: 1.55;
    }
    .app-legal a { color: var(--accent); }
    @media (max-width: 420px) {
      .styles { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <p class="brand">おかえり連絡 · 友人向け案内</p>
    <h1>帰る時間と夕飯を、<br />ボタンで家族に。</h1>
    <p class="lead">
      登録・ログイン・LINE の設定は<strong>いりません</strong>。
      ボタンを選んで「LINEで送る」を押すだけ。記録とグラフもスマホの中に残ります。
    </p>

    <div class="cta">
      <a class="btn btn-main" href="/app">いますぐ使う（無料・登録なし）</a>
      <a class="btn btn-sub" href="#advanced">LINE で自動送信したい人（上級者向け）</a>
    </div>

    <div class="sample">
      <p class="caption">家族のLINEに届く文面の例</p>
      <p class="bubble">そのまま帰ります
🕒【到着】19:00すぎ
🍚【夕飯】家で食べます</p>
      <p class="caption" style="margin-top:0.85rem">通知の見た目も選べます（残業・通常などの区分ごとに変えられます）</p>
      <div class="styles" aria-label="通知スタイルの例">
        <span>ふつう</span>
        <span>カード中央</span>
        <span>見出し</span>
        <span>やわらか</span>
        <span>リスト</span>
        <span>ナイト</span>
        <span>2列</span>
        <span>バッジ</span>
        <span>区分ごと</span>
      </div>
    </div>

    <div class="easy">
      <strong>はじめ方（1分）</strong><br />
      1. 「いますぐ使う」を開く → 2. ホーム画面に追加 → 3. 状況・時間・夕飯を選んで「LINEで送る」 → 4. 家族のグループを選んで送信。<br />
      設定と記録はあなたのスマホの中だけに保存され、作者にも送られません。
    </div>

    <div class="card">
      <span class="tag">変えられること</span>
      <h2>自分の生活に合わせられる？</h2>
      <ul>
        <li><strong>家に着く時間</strong> … 遅め・翌日も含めて自由に増やせます</li>
        <li><strong>通知の見た目</strong> … ふつう／カード／見出しなど。区分ごとの自動切り替えもOK</li>
        <li><strong>題名・夕飯・予定</strong> … 送るたびに画面で選ぶ／書く</li>
      </ul>
      <p style="margin-top:0.55rem">
        <a href="/app">アプリ</a>の「設定」で、時間・状況・夕飯のボタンと文を自由に変えられます。
      </p>
    </div>

    <div class="card" id="advanced">
      <span class="tag">上級者向け</span>
      <h2>LINE で自動送信・LINE からグラフを見たい人</h2>
      <p>
        自分の LINE 公式アカウント（無料）と Messaging API を用意すると、ボタン1つで自動送信でき、
        LINE で「グラフ」と送ると記録をグラフで返せます。作者の公式LINEには乗りません。
        <a href="/demo">お試し画面</a>で見た目を確認できます。
      </p>
    </div>

    <div class="card" id="start">
      <span class="tag">自分用にはじめる</span>
      <h2>PCがある人（おすすめ）</h2>
      <ol>
        <li>上の<strong>お試し</strong>で使い方を確かめる</li>
        <li><strong>Node.js（LTS）</strong>を入れる（未導入のときだけ）</li>
        <li>下のボタンで<strong>ZIPをダウンロード</strong>し、解凍する</li>
        <li>解凍したフォルダの <strong>はじめる.cmd</strong>（または setup-app の Start-Setup.cmd）をダブルクリック</li>
      </ol>
      <p style="margin-top:0.55rem">
        ブラウザに案内が開きます。「次へ」に従って、自分のLINE用の箱（Messaging APIチャネル）をつくり、トークンを貼れば完了です。
        作者の公式LINEには乗りません。
      </p>
      <div class="cta" style="margin:0.85rem 0 0">
        <a class="btn btn-main" href="https://github.com/YMD-yamada/GAS/archive/refs/heads/main.zip" rel="noopener">
          ZIPをダウンロード
        </a>
        <a class="btn btn-sub" href="https://nodejs.org/" target="_blank" rel="noopener">
          Node.js（LTS）を入れる
        </a>
        <a class="btn btn-sub" href="https://github.com/YMD-yamada/GAS/blob/main/setup-app/docs/self-host.md" target="_blank" rel="noopener">
          くわしい手順（必要な人向け）
        </a>
      </div>
      <p style="margin-top:0.75rem;font-size:0.88rem;color:var(--muted);line-height:1.5">
        すでにGitを使える人は、リポジトリを取得して <code>cd setup-app</code> → <code>npm start</code> でも同じです。
      </p>
    </div>

    <div class="card" id="mobile">
      <span class="tag">スマホしかない人</span>
      <h2>スマホだけで始める</h2>
      <p>
        PCがなくても大丈夫です。自分の LINE 公式アカウント（無料）を作って鍵を2つ貼ると、
        <strong>自分のボットが家族グループに自動で送る</strong>ようになります（作者の公式LINEには乗りません）。
      </p>
      <ol>
        <li>スマホのブラウザで下のボタンを開く</li>
        <li>画面の手順どおりに公式アカウントを作り、鍵を2つ貼る</li>
        <li>ボットに「はじめる ＋ 合言葉」を送り、パスキーを作る → 家族グループに招待</li>
      </ol>
      <div class="cta" style="margin:0.85rem 0 0">
        <a class="btn btn-main" href="/start">スマホではじめる</a>
      </div>
      <p style="margin-top:0.65rem;font-size:0.86rem;color:var(--muted);line-height:1.5">
        鍵はサーバーで暗号化して保存し、設定画面はあなたのパスキーでしか開けません。
      </p>
    </div>

    <div class="card">
      <span class="tag">このページを共有</span>
      <h2>友人に渡すリンク</h2>
      <p>送信画面ではなく、<strong>この紹介ページ</strong>を送ってください。</p>
      <div class="copy-box">
        <input id="shareUrl" type="text" readonly value="https://line-notification-home.ymd-hude.workers.dev/share" />
        <button type="button" id="btnCopy">コピー</button>
      </div>
      <p id="copyMsg" style="margin-top:0.45rem;font-size:0.82rem;color:var(--accent);min-height:1.2rem"></p>
    </div>

    <p class="foot">
      <a href="/app">いますぐ使う</a> ·
      <a href="/demo">お試し</a> ·
      <a href="/start">自分のボットでつかう（上級）</a> ·
      <a href="/about">説明</a> ·
      <a href="/privacy">プライバシー</a>
    </p>
    <footer class="app-legal">
      本アプリは
      <a href="https://ymd-portfolio-site.pages.dev/legal/privacy.html" rel="noopener">プライバシーポリシー</a>
      ・
      <a href="https://ymd-portfolio-site.pages.dev/legal/terms.html" rel="noopener">利用規約</a>
      に従って公開しています。
      <a href="https://ymd-portfolio-site.pages.dev/legal/support.html" rel="noopener">サポート</a>
    </footer>
  </div>
  <script>
    document.getElementById('btnCopy').addEventListener('click', function () {
      var input = document.getElementById('shareUrl');
      var msg = document.getElementById('copyMsg');
      var text = input.value;
      function ok() { msg.textContent = 'コピーしました。チャットに貼り付けて送ってください。'; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok).catch(function () {
          input.select();
          document.execCommand('copy');
          ok();
        });
      } else {
        input.select();
        document.execCommand('copy');
        ok();
      }
    });
  </script>
</body>
</html>`;
