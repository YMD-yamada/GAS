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

### Windows（おすすめ）

1. [Node.js LTS](https://nodejs.org/) を入れる（未導入のときだけ）
2. [ZIP をダウンロード](https://github.com/YMD-yamada/GAS/archive/refs/heads/main.zip)して解凍
3. 解凍フォルダ直下の **`はじめる.cmd`** をダブルクリック
4. ブラウザ（`http://127.0.0.1:8788/`）の「次へ」に従う

### コマンド

```bash
cd setup-app
npm start
```

画面のステップ:

1. はじめに（制約の確認）
2. [LINE Developers](https://developers.line.biz/console/) で **自分の** Messaging API チャネルを作成
3. Channel access token / Channel secret を貼り付け → `.dev.vars` 保存（トークン確認あり）
4. 送信先 `LINE_TO_ID`（まずは自分の userId でテスト送信）
5. 到着時間のカスタム案内（起動後 `/settings`）
6. マイグレーション → ローカル起動
7. `http://127.0.0.1:8787/` で送信 UI

秘密情報の保存先: `workers/line-notification/.dev.vars`（git 管理外）

## 到着時間・内容・見た目のカスタム

### 到着時間 — `/settings`

- プリセット（定時寄り／残業多め／**遅め全部**／シフト）
- 「メモ」と「到着の表示」を手編集
- 遅め・翌日の枠あり

### 通知の見た目 — 送信画面の「4」

- **ランダム**／ふつう／カード中央／見出し／やわらか／リスト／ナイト／2列／バッジ
- 文面は同じでも、LINEに届くデザインを変えられます（公式アカウントの Flex Message）

### その都度選ぶもの

題名・夕飯・予定の内容は送信のたびに画面で選びます。

紹介用 LP（友人に渡すURL）: **`https://line-notification-home.ymd-hude.workers.dev/share`**  
お試し: `https://line-notification-home.ymd-hude.workers.dev/demo`  
**スマホ専用セットアップ:** `https://line-notification-home.ymd-hude.workers.dev/m/setup`

## スマホしかない場合

PCの Setup App が使えなくても、`/m/setup` から自分の Messaging API トークンを登録できます。

- 作者の公式 LINE には乗りません（各自チャネルのトークンで送信）
- 発行された **鍵つきURLをブックマーク**（紛失すると送信不可）
- 月間送信には無料上限あり。本格運用はあとから PC Setup / 自分の Cloudflare へ移行推奨

## 送信先 ID の取り方 {#destination}

### 自分の userId（いちばん簡単・テスト向け）

1. 作った公式アカウントを友だち追加する
2. LINE Developers のチャネル画面で「あなたのユーザーID」（`U` で始まる）をコピー
3. Setup App の送信先に貼り、「テスト送信」で届くか確認
4. 届いたら設定成功。家族グループ運用は後からでも可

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
