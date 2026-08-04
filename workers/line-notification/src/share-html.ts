export const SHARE_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>おかえり連絡 — まず触ってみる</title>
  <meta name="description" content="家族への帰宅・夕飯連絡をボタンで送るアプリ。お試し画面で使い方をイメージできます。専門知識がなくても、案内どおり進められます。" />
  <meta property="og:title" content="おかえり連絡 — まず触ってみる" />
  <meta property="og:description" content="専門用語なしでわかる紹介。完成イメージのお試しあり。" />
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
    .sample h2 { margin: 0 0 0.55rem; font-size: 1rem; }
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
    .foot { text-align: center; margin-top: 1.4rem; font-size: 0.82rem; color: var(--muted); }
    .foot a { color: var(--accent); }
  </style>
</head>
<body>
  <div class="wrap">
    <p class="brand">おかえり連絡</p>
    <h1>帰る時間と夕飯を、<br />ボタンで家族に。</h1>
    <p class="lead">
      むずかしい設定の説明より先に、<strong>完成した画面</strong>を触ってみてください。
      どんなふうに使うか、すぐにイメージできます。
    </p>

    <div class="cta">
      <a class="btn btn-main" href="/demo">まずお試し（送信されません）</a>
      <a class="btn btn-sub" href="/settings">自分の時間の変え方を見る</a>
    </div>

    <div class="sample">
      <p class="caption">家族のLINEに届くイメージ</p>
      <p class="bubble">そのまま帰ります
🕒【到着】19:00すぎ
🍚【夕飯】家で食べます</p>
      <p style="margin:0.7rem 0 0;color:var(--muted);font-size:0.88rem;line-height:1.5;text-align:center">
        上のような文面を、画面のボタンで組み立てます。
      </p>
    </div>

    <div class="easy">
      パソコンや設定が苦手でも大丈夫です。<br />
      <strong>①お試しで触る → ②必要なら詳しい人にこのページを見せる</strong>だけで進められます。
    </div>

    <div class="card">
      <span class="tag">変えられること</span>
      <h2>自分用に合わせられる？</h2>
      <ul>
        <li><strong>家に着く時間のボタン</strong> … 自分の退勤・通勤に合わせて変更（設定画面）</li>
        <li><strong>予定の内容</strong> … 買い物・病院など、送るたびに入力</li>
        <li><strong>題名・夕飯</strong> … 送るときに画面で選ぶ（その場で変更）</li>
      </ul>
      <p style="margin-top:0.55rem">くわしくは <a href="/settings">時間の変え方</a> に、わかりやすく書いてあります。</p>
    </div>

    <div class="card">
      <span class="tag">自分用にはじめる</span>
      <h2>専門知識は必要？</h2>
      <p>最初の用意だけ、パソコンでの案内に沿って進みます（所要目安 20〜40分）。</p>
      <ol>
        <li>お試しで使い方を確かめる</li>
        <li>案内アプリ（Setup）をパソコンで開く</li>
        <li>画面の「次へ」に従って、自分のLINE用の箱を用意する</li>
        <li>家族グループへ届くようにする</li>
      </ol>
      <p style="margin-top:0.55rem">
        ひとりで不安なときは、<strong>詳しい人にこのページのリンクを送る</strong>のがおすすめです。
      </p>
    </div>

    <div class="cta" style="margin-top:0.4rem">
      <a class="btn btn-main" href="/demo">完成イメージを触る</a>
      <a class="btn btn-sub" href="https://github.com/YMD-yamada/GAS/tree/main/setup-app" target="_blank" rel="noopener">
        自分用の始め方（案内アプリ）
      </a>
    </div>

    <p class="foot">
      <a href="/demo">お試し</a> ·
      <a href="/settings">時間の変え方</a> ·
      <a href="/about">説明</a>
    </p>
  </div>
</body>
</html>`;
