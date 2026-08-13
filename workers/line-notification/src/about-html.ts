export const ABOUT_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>おかえり連絡 - 家族への帰宅・夕飯連絡をLINEで</title>
  <meta name="description" content="毎日の「何時に帰る」「夕飯どうする」をボタン一つで家族のLINEに送れるアプリ。通知の見た目も選べます。" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <style>
    body { background: linear-gradient(180deg, #f0f7ff 0%, #fff 40%); min-height: 100vh; }
    .hero { padding: 2.5rem 0 1.5rem; }
    .note {
      background: #fff8e8; border-left: 4px solid #e0a800; border-radius: 0.5rem;
      padding: 0.85rem 1rem; font-size: 0.92rem;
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
      <strong>友人に紹介するときは送信画面ではなく</strong>
      <a href="/share">紹介ページ（/share）</a> を共有してください。
      お試し・時間カスタム・通知デザイン・自分用の始め方がまとまっています。
      作者の公式LINEには第三者は乗りません。
    </div>

    <div class="d-grid gap-2 col-md-8 mx-auto mb-4">
      <a href="/share" class="btn btn-success btn-lg">友人向けの紹介ページを開く</a>
      <a href="/demo" class="btn btn-outline-primary">お試し（送信されません）</a>
      <a href="/" class="btn btn-outline-secondary">本番の送信画面（この環境の利用者）</a>
      <a href="/settings" class="btn btn-outline-secondary">時間の変え方</a>
    </div>

    <p class="text-center small text-muted">
      <a href="/share">紹介</a> ·
      <a href="/demo">お試し</a> ·
      <a href="/m/setup">スマホではじめる</a> ·
      <a href="/privacy">プライバシー</a>
    </p>
    <p class="text-center small text-muted mt-2">
      <a href="https://ymd-portfolio-site.pages.dev/legal/privacy.html" rel="noopener">共通プライバシー</a> ·
      <a href="https://ymd-portfolio-site.pages.dev/legal/terms.html" rel="noopener">利用規約</a> ·
      <a href="https://ymd-portfolio-site.pages.dev/legal/support.html" rel="noopener">サポート</a>
    </p>
  </div>
</body>
</html>`;
