# おかえり連絡（帰宅連絡くん）

## 目的
帰る時間と夕飯をボタンで家族の LINE に送る。作者（ymd）自分用は LINE 公式アカウント＋Cloudflare Workers、第三者は登録なしの専用アプリ `/app`。

## 決めたルール
- 第三者を作者の公式アカウントに乗せない（Push は月200通までの無料枠を全員で食い合うため）。第三者は `/app`（LINE の共有 `line.me/R/share` で送る・設定と記録は端末の中だけ）が基本（2026-12-07）。
- ログ・グラフの LINE 返信は家族グループのメンバー（または `LOG_VIEWER_IDS`）だけ。返信（Reply）は通数にかからない。
- ログは持ち主（`owner_id`）で分ける。作者のログに `/m/` 利用者の送信を混ぜない。
- `main` に入ると Actions が本番へデプロイ＋D1 マイグレーション。本番反映は ymd のマージで。秘密（トークン等）はシークレットだけに置く。

## 構成
- `workers/line-notification/src/index.ts` 道筋（ルート）・送信・Webhook・ログ
- `src/app-html.ts` 第三者向け専用アプリ（/app, /app-sw.js, /app.webmanifest）
- `src/owner-settings.ts` 題名・夕飯・既定の見た目のカスタム（表 owner_settings）
- `src/log-chart.ts` LINE で「グラフ」と送ったときの棒グラフ（Flex）
- `src/page-html.ts` 作者用送信画面、`src/settings-html.ts` 作者用設定
- リポジトリ直下の `src/Code.gs`（GAS 版）は旧版

## 進め方
`cd workers/line-notification && npm ci && npx tsc --noEmit`。手元確認は `npx wrangler@3.114.0 d1 migrations apply line-notification-log --local` → `npx wrangler@3.114.0 dev --local`。
作業記録は `docs/作業記録.md`、ymd がやることは `docs/TODO.md`。
