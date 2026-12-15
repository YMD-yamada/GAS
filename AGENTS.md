# おかえり連絡（帰宅連絡くん）

## 目的
帰る時間と夕飯をボタンで家族の LINE に送る。作者（ymd）自分用は LINE 公式アカウント＋Cloudflare Workers、第三者は登録なしの専用アプリ `/app`。

## 決めたルール
- 基本の形（2026-12-08 ymd）: /app をホーム画面・デスクトップに置くだけでアプリのように使える。まだ連絡していない日はアイコンにバッジ。LINE ボット化（/start）は上級として /app の設定タブから手順へ。
- 第三者を作者の公式アカウントに乗せない（Push は月200通までの無料枠を全員で食い合うため）。第三者は `/app`（LINE の共有 `line.me/R/share` で送る・設定と記録は端末の中だけ）が基本（2026-12-07）。
- ログ・グラフの LINE 返信は家族グループのメンバー（または `LOG_VIEWER_IDS`）だけ。返信（Reply）は通数にかからない。
- ログは持ち主（`owner_id`）で分ける。作者のログに `/m/` 利用者の送信を混ぜない。
- 作者用の画面（`/`・`/settings`）と API（`/api/send`・`/api/patterns`・`/api/personal/*`）はパスキー必須（2026-12-07 ymd）。最初の端末は LINE の1対1で「パスキー登録」→15分・1回きりのリンク。最初にそれを送った家族グループのメンバーが持ち主（app_kv の owner_line_user_id）。
- 定時の自動化（2026-12-07 ymd）: 作者は LINE に「何時に帰る？」がボタン付きで届き、2回押すと家族に送られる（cron 5分ごと、`/settings` で時刻・曜日）。友だちは /app の「毎日のお知らせ」（中身なしの Web Push、宛先と時刻だけ保存）。
- 利用者ごとのボット（2026-12-08 ymd「利用者ごとの連携と自動通知を、運用しやすく安全に」）: `/start` で自分の公式アカウントの鍵2つを貼る。鍵は DATA_KEY（Worker のシークレット）で暗号化して表 bots へ。Webhook は `/hook/<id>` で必ず署名確認。持ち主は「はじめる ＋ 合言葉」、送り先は持ち主がいるグループに招待されたときだけ。画面と API は `/b/<id>/...`、持ち主は `bot:<id>`（パスキー・設定・ログ・定時もこれで分ける）。
- `main` に入ると Actions が本番へデプロイ＋D1 マイグレーション。本番反映は ymd のマージで。秘密（トークン等）はシークレットだけに置く。

## 構成
- `workers/line-notification/src/index.ts` 道筋（ルート）・送信・Webhook・ログ
- `src/app-html.ts` 専用アプリと LINE 版の共通画面 `buildAppHtml({mode})`（/app は mode 'app'、/ と /b/<id>/ は mode 'line'。2026-12-16 ymd「使い勝手は同じで通知方法だけ違う」）。`src/app-settings.ts` 項目の形・送る文・カードの区分（LINE 版はサーバーに保存、定時の LINE ボタンも同じ項目）
- `src/owner-settings.ts` 題名・夕飯・既定の見た目のカスタム（表 owner_settings）
- `src/passkey.ts`・`src/login-html.ts` パスキー（@simplewebauthn/server）。`src/webpush.ts` /app のお知らせ。`src/kv.ts` 小さな設定値
- 0006 の表は実行時にも `ensureSchema` で作る（Actions のマイグレーション手順は出力なしで失敗することがある）
- `src/bots.ts`（利用者のボットの暗号化保存・持ち主・削除）、`src/start-html.ts`（/start の手順画面）
- `src/log-chart.ts` LINE で「グラフ」と送ったときの棒グラフ（Flex）
- `src/page-html.ts` 前の作者用送信画面（/old と /demo・/m/ で使用）、`src/settings-html.ts` 前の設定画面（今は未使用）
- リポジトリ直下の `src/Code.gs`（GAS 版）は旧版

## 進め方
`cd workers/line-notification && npm ci && npx tsc --noEmit`。手元確認は `npx wrangler@3.114.0 d1 migrations apply line-notification-log --local` → `npx wrangler@3.114.0 dev --local`。
作業記録は `docs/作業記録.md`、ymd がやることは `docs/TODO.md`。
