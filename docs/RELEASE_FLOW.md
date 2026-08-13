# リリースフロー（おかえり連絡）

## 作者本番（触らない）

- URL: https://line-notification-home.ymd-hude.workers.dev/
- 用途: 作者個人の送信画面のみ
- 第三者公開の対象外。リリース作業で `/` の挙動・Secrets・送信先は変更しない

## 第三者公開（これだけ出す）

- **渡すURL:** https://line-notification-home.ymd-hude.workers.dev/share
- お試し: `/demo`（送信しない）
- PCセットアップ: ZIP → `はじめる.cmd` / `setup-app/`
- スマホセットアップ: `/m/setup`（各自 Messaging API。作者 OA 非共有）

## デプロイ

`main` push → GitHub Actions → Worker `line-notification-home`（D1 マイグレーション含む）

## 掲載

- ポートフォリオ: https://ymd-portfolio-site.pages.dev/ （公開 Web）
- ストア法務ハブ: https://personal-site-taupe-gamma.vercel.app/ （slug: `okaeri-renraku`）
- エージェント: personal-site の `tools/publish-app-listing.mjs`

## 人間必須

なし（第三者への URL 共有以外）。課金・作者 OA への他人追加はしない。
