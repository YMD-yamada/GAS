export const SHARE_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>おかえり連絡を自分用に始める</title>
  <meta name="description" content="家族への帰宅・夕飯連絡をLINEで。作者の公式アカウントには乗せず、自分のチャネルとSetup Appで誰でも同じ仕組みを作れます。到着時間も自分用にカスタム可能。" />
  <meta property="og:title" content="おかえり連絡 — 自分専用ではじめる" />
  <meta property="og:description" content="フローに従えば誰でも使える。時間パターンは自分用に変更できます。" />
  <meta property="og:type" content="website" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <style>
    :root {
      --ink: #14201a;
      --muted: #5b6b63;
      --accent: #1a7f4b;
      --soft: #e8f6ee;
    }
    body {
      margin: 0;
      color: var(--ink);
      background:
        radial-gradient(circle at 12% 0%, #d9f0e4 0%, transparent 42%),
        radial-gradient(circle at 88% 8%, #e4ecf8 0%, transparent 38%),
        #f5f8f6;
      font-family: "Hiragino Sans", "Noto Sans JP", Meiryo, sans-serif;
    }
    .wrap { max-width: 720px; margin: 0 auto; padding: 2.2rem 1.1rem 3.5rem; }
    .brand {
      font-size: 0.8rem; font-weight: 800; letter-spacing: 0.08em;
      color: var(--accent); text-transform: uppercase; margin: 0 0 0.4rem;
    }
    h1 {
      font-size: clamp(1.7rem, 4vw, 2.35rem);
      line-height: 1.25; margin: 0 0 0.75rem; font-weight: 800;
    }
    .lead { color: var(--muted); font-size: 1.05rem; line-height: 1.65; margin: 0 0 1.4rem; }
    .cta { display: grid; gap: 0.6rem; margin-bottom: 1.75rem; }
    .btn-main {
      display: block; text-align: center; text-decoration: none;
      background: var(--accent); color: #fff; font-weight: 800;
      border-radius: 0.85rem; padding: 0.95rem 1rem;
    }
    .btn-sub {
      display: block; text-align: center; text-decoration: none;
      background: #fff; color: var(--accent); font-weight: 700;
      border: 1.5px solid #cfe6d9; border-radius: 0.85rem; padding: 0.85rem 1rem;
    }
    .card {
      background: #fff; border: 1px solid #d7e3dc; border-radius: 1rem;
      padding: 1.05rem 1.1rem; margin-bottom: 1rem;
      box-shadow: 0 10px 28px rgba(20,32,26,0.04);
    }
    .card h2 { font-size: 1.05rem; margin: 0 0 0.55rem; font-weight: 800; }
    .card p, .card li { color: var(--muted); font-size: 0.95rem; line-height: 1.55; margin: 0; }
    .card ol, .card ul { margin: 0.35rem 0 0; padding-left: 1.15rem; }
    .card li { margin: 0.3rem 0; }
    .pill {
      display: inline-block; background: var(--soft); color: var(--accent);
      font-size: 0.78rem; font-weight: 800; border-radius: 999px;
      padding: 0.25rem 0.65rem; margin-bottom: 0.55rem;
    }
    .note {
      background: #fff8e8; border-left: 4px solid #e0a800;
      border-radius: 0.6rem; padding: 0.85rem 1rem;
      font-size: 0.9rem; color: #7a5a00; line-height: 1.5;
    }
    .foot { margin-top: 1.5rem; text-align: center; font-size: 0.82rem; color: var(--muted); }
    .foot a { color: var(--accent); }
  </style>
</head>
<body>
  <div class="wrap">
    <p class="brand">おかえり連絡</p>
    <h1>家族への帰宅連絡を、<br />自分専用のLINEで。</h1>
    <p class="lead">
      「何時ごろ帰る」「夕飯どうする」をボタン一つで送れます。
      作者の公式アカウントには乗りません。フローに従えば、あなたも同じ仕組みを自分用に作れます。
    </p>

    <div class="cta">
      <a class="btn-main" href="https://github.com/YMD-yamada/GAS/tree/main/setup-app" target="_blank" rel="noopener">
        Setup App で自分用にはじめる
      </a>
      <a class="btn-sub" href="https://github.com/YMD-yamada/GAS/blob/main/setup-app/docs/self-host.md" target="_blank" rel="noopener">
        手順ドキュメントを読む
      </a>
    </div>

    <div class="note">
      LINE のチャネル作成だけは Developers 上での本人操作が必要です（自動作成はできません）。
      Setup App が「次に押す場所」とトークン保存・起動まで案内します。
    </div>

    <div class="card" style="margin-top:1rem">
      <span class="pill">できること</span>
      <h2>フローに倣えば使える？</h2>
      <p>はい。次の流れです。</p>
      <ol>
        <li>リポジトリを取得し <code>cd setup-app && npm start</code></li>
        <li>自分の Messaging API チャネルを作成</li>
        <li>トークンと家族グループ（送信先）を設定</li>
        <li>ローカル起動（または自分の Cloudflare にデプロイ）</li>
      </ol>
    </div>

    <div class="card">
      <span class="pill">カスタム</span>
      <h2>時間や内容は自分用に変えられる？</h2>
      <p>はい。起動後の <strong>設定（/settings）</strong> で到着パターン（表示名と到着目安）を編集できます。プリセット（定時／残業多め／シフト）からも選べます。</p>
      <ul>
        <li>例: 「17:00終了 → 18:30前」「夜勤明け → 翌10:00」など</li>
        <li>予定の内容（買い物・病院など）はその都度入力</li>
        <li>設定はあなたのインスタンスにだけ保存（作者環境とは別）</li>
      </ul>
    </div>

    <div class="card">
      <span class="pill">なぜ共有しないか</span>
      <h2>作者の公式LINEをみんなで使う方式ではない</h2>
      <ul>
        <li>友だち枠・メッセージ枠が作者に集中しない</li>
        <li>送信先やログが混ざらない</li>
        <li>各家庭が自分のチャネルと設定を持つ</li>
      </ul>
    </div>

    <p class="foot">
      <a href="/">作者の個人用アプリ</a> ·
      <a href="/about">このアプリについて</a> ·
      <a href="/privacy">プライバシー</a>
    </p>
  </div>
</body>
</html>`;
