export const ABOUT_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>おかえり連絡 - 家族への帰宅・夕飯連絡をLINEで</title>
  <meta name="description" content="毎日の「何時に帰る」「夕飯どうする」をボタン一つで家族のLINEに送れるアプリ。自分専用チャネルでセルフホストできます。" />
  <meta property="og:title" content="おかえり連絡" />
  <meta property="og:description" content="家族への帰宅・夕飯連絡をLINEでかんたん送信" />
  <meta property="og:type" content="website" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <style>
    body { background: linear-gradient(180deg, #f0f7ff 0%, #fff 40%); min-height: 100vh; }
    .hero { padding: 2.5rem 0 1.5rem; }
    .feature-icon { font-size: 1.75rem; }
    .note {
      background: #fff8e8;
      border-left: 4px solid #e0a800;
      border-radius: 0.5rem;
      padding: 0.85rem 1rem;
      font-size: 0.92rem;
    }
  </style>
</head>
<body>
  <div class="container hero px-3">
    <h1 class="display-6 fw-bold text-center mb-2">おかえり連絡</h1>
    <p class="lead text-center text-muted mb-4">
      毎日の「何時ごろ帰る」「夕飯どうする」を<br />ボタン一つで家族のLINEに送れます
    </p>

    <div class="col-lg-8 mx-auto mb-4 note">
      <strong>この公開URLは作者の個人用です。</strong>
      他人の公式アカウントには乗せません。
      友人・家族に紹介するときは <a href="/share">紹介ページ</a> を共有してください。
      各自が Setup App で自分のチャネルを用意し、到着時間も自分用にカスタムできます。
    </div>

    <div class="d-grid gap-2 col-md-8 mx-auto mb-4">
      <a href="/share" class="btn btn-success btn-lg">友人に紹介する（LP）</a>
      <a href="/" class="btn btn-outline-primary">送信画面を開く（この環境の利用者向け）</a>
      <a href="/settings" class="btn btn-outline-secondary">到着パターンをカスタム</a>
    </div>

    <div class="row g-3 col-lg-10 mx-auto mb-4">
      <div class="col-md-4">
        <div class="card h-100 border-0 shadow-sm">
          <div class="card-body text-center">
            <div class="feature-icon mb-2">📢</div>
            <h2 class="h6 fw-bold">題名で状態が分かる</h2>
            <p class="small text-muted mb-0">そのまま帰る／残業／飲み会などを1行目で伝えます</p>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card h-100 border-0 shadow-sm">
          <div class="card-body text-center">
            <div class="feature-icon mb-2">🕒</div>
            <h2 class="h6 fw-bold">到着の目安</h2>
            <p class="small text-muted mb-0">何時ごろ家に着くかをボタンで選べます</p>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card h-100 border-0 shadow-sm">
          <div class="card-body text-center">
            <div class="feature-icon mb-2">🍚</div>
            <h2 class="h6 fw-bold">夕飯の連絡</h2>
            <p class="small text-muted mb-0">家で食べる／いらない（外で食べる）をまとめて送信</p>
          </div>
        </div>
      </div>
    </div>

    <p class="text-center small text-muted">
      <a href="/share">紹介ページ</a> ·
      <a href="/">アプリを開く</a> ·
      <a href="/privacy">プライバシー・利用規約</a>
    </p>
  </div>
</body>
</html>`;
