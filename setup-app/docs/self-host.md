# 自分専用で「おかえり連絡」を動かす

このドキュメントは **第三者／セルフホスト** 向けです。  
公開中の `line-notification-home.ymd-hude.workers.dev` は作者個人用であり、**他人の公式 LINE には乗せません**（友だち枠の枯渇・設定共有を避けるため）。

## なぜ共有 OA ではないか

| 共有公式アカウント方式 | 各自チャネル方式（推奨） |
|------------------------|--------------------------|
| 作者の友だち枠が埋まる | 各人の枠を使う |
| 送信先・ログが混ざる | 完全に分離 |
| LIFF 設定が作者依存 | 自分のトークンだけ |

**LINE アカウント／Messaging API チャネルをアプリが自動作成することはできません。**  
LINE Developers 上での本人操作が必須です。Setup App はその手順を案内し、貼り付け後の設定とローカル起動を自動化します。

## 最短手順（Setup App）

1. Node.js 18+ を入れる
2. このリポジトリを取得する
3. 次を実行する:

```bash
cd setup-app
npm start
```

4. ブラウザで `http://127.0.0.1:8788/` が開く
5. 画面のステップに従う:
   1. はじめに（制約の確認）
   2. [LINE Developers](https://developers.line.biz/console/) で **自分の** Messaging API チャネルを作成
   3. Channel access token / Channel secret を貼り付け → `.dev.vars` 保存
   4. 送信先 `LINE_TO_ID`（家族グループの `groupId` または自分の `userId`）
   5. 到着時間のカスタム案内（起動後 `/settings`）
   6. マイグレーション → ローカル起動
   7. `http://127.0.0.1:8787/` で送信 UI

秘密情報の保存先: `workers/line-notification/.dev.vars`（git 管理外）

## 到着時間・内容・見た目のカスタム

### 到着時間 — `/settings`

- プリセット（定時寄り／残業多め／**遅め全部**／シフト）
- 「メモ」と「到着の表示」を手編集（最大12件）
- 遅め・翌日の枠あり

### 通知の見た目 — 送信画面の「4」

- **ランダム**（おすすめ）／ふつう／カード中央／見出しつき／やわらか／リスト風
- 文面は同じでも、LINEに届くデザインを変えられます

### その都度選ぶもの

題名・夕飯・予定の内容は送信のたびに画面で選びます。

紹介用 LP（友人に渡すURL）: **`https://line-notification-home.ymd-hude.workers.dev/share`**  
お試し: `https://line-notification-home.ymd-hude.workers.dev/demo`

## 送信先 ID の取り方 {#destination}

### 自分の userId（手軽なテスト）

1. Messaging API チャネルの「チャネル基本設定」などで Bot の基本 ID を確認しつつ、  
   友だち追加した自分宛にメッセージを送れる状態にする
2. 開発用に Webhook や「あなたのユーザーID」取得手段を使う  
   （LINE Developers のドキュメント「ユーザー ID を取得する」を参照）
3. `U` で始まる ID を `LINE_TO_ID` に入れる

### 家族グループの groupId（本番向け）

1. ボットを家族グループに招待する
2. Webhook URL を Worker の `/webhook` に設定する（ローカルならトンネルが必要）
3. グループでメッセージを送ると、個人運用モードでは groupId が通知される実装がある  
   （セルフホストでも同様に Webhook を有効化）
4. `C` で始まる ID を `LINE_TO_ID` に入れる

## ローカル起動（App を使わない場合）

```bash
cd workers/line-notification
npm install
# .dev.vars を手で作成:
# LINE_CHANNEL_ACCESS_TOKEN=...
# LINE_TO_ID=...
# LINE_CHANNEL_SECRET=...   # 任意だが推奨
npm run d1:migrate:local
npm run dev
```

## 自分の Cloudflare にデプロイ（任意・次ステップ）

ローカルで動いたら、自分の Cloudflare アカウントで:

1. D1 データベースを新規作成し `wrangler.toml` の `database_id` を差し替え（またはコピーを編集）
2. `npx wrangler secret put LINE_CHANNEL_ACCESS_TOKEN` など
3. `npm run d1:migrate:remote` → `npm run deploy`
4. LINE Developers の Webhook に `https://<あなたのWorker>/webhook` を設定

**作者の Worker や Secrets には書き込まないでください。**

## 作者個人用クラウドについて

- URL: 作者のみが使う本番
- `/liff` マルチテナントコードは残っていますが、**一般公開の入口にはしません**
- 第三者が使う場合は本 Setup App / セルフホスト経路のみ

## トラブルシュート

- **wrangler が落ちる（Windows ARM など）**: Setup App のマイグレーション／起動が失敗することがあります。x64 環境や CI、Dashboard デプロイを使ってください。
- **送信 500 / トークンエラー**: `.dev.vars` のトークンとチャネルが一致しているか確認
- **Webhook 401**: `LINE_CHANNEL_SECRET` の不一致
