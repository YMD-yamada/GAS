export const PRIVACY_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>プライバシーポリシー・利用規約 | おかえり連絡</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
</head>
<body class="bg-light">
  <div class="container py-4 px-3 col-lg-8">
    <h1 class="h4 fw-bold mb-3">プライバシーポリシー・利用規約</h1>
    <p class="small text-muted">おかえり連絡（以下「本サービス」）のご利用にあたって</p>

    <h2 class="h6 fw-bold mt-4">1. 取得する情報</h2>
    <ul class="small">
      <li>LINE ログインによるユーザー ID・表示名</li>
      <li>家族グループ等の送信先 ID（groupId / userId）</li>
      <li>帰宅連絡の送信内容・送信ログ</li>
      <li>プラン情報・月間送信回数（課金利用者）</li>
      <li>スマホ用セットアップ利用時: Messaging API のアクセストークン等（アクセス鍵で暗号化して保存）</li>
    </ul>

    <h2 class="h6 fw-bold mt-4">2. 利用目的</h2>
    <p class="small">家族への帰宅・夕飯連絡の送信、サービス改善、課金管理、不正防止のためのみに利用します。</p>

    <h2 class="h6 fw-bold mt-4">3. 第三者提供</h2>
    <p class="small">法令に基づく場合を除き、個人を特定できる情報を第三者に販売・提供しません。メッセージ送信には LINE Messaging API を利用します。</p>

    <h2 class="h6 fw-bold mt-4">4. グループ通知について</h2>
    <p class="small">家族グループにボットを招待した場合、グループ内のメンバー全員が通知内容を閲覧できます。招待前にご家族の同意を確認してください。</p>

    <h2 class="h6 fw-bold mt-4">5. 料金・無料枠</h2>
    <ul class="small">
      <li>無料プラン: 月30通・到着パターン最大3つ</li>
      <li>プレミアム: 送信・パターン無制限（別途課金）</li>
    </ul>

    <h2 class="h6 fw-bold mt-4">6. 免責</h2>
    <p class="small">LINE・Cloudflare 等の仕様変更や通信障害により通知が届かない場合があります。本サービスの利用により生じた損害について、運営者は責任を負いません。</p>

    <p class="small text-muted mt-4">最終更新: 2026-07-08</p>
    <p class="mb-0"><a href="/about">サービス紹介に戻る</a> · <a href="/">アプリを開く</a></p>
  </div>
</body>
</html>`;
