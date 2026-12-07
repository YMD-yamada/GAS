# Cloudflare Workers 版（推奨）

Google アカウントに依存せず、**Cloudflare** 上で Web 画面・LINE Webhook・送信ログをまとめて動かせます。  
トークン類は **Wrangler のシークレット** にだけ置き、GitHub には載せません。

## 個人利用で公開する（いまやること）

すでに Worker がデプロイ済みの場合は、`main` へ push するだけで更新されます。

### チェックリスト

1. **Cloudflare シークレット**（[Workers 設定](https://dash.cloudflare.com/?to=/:account/workers) → `line-notification-home` → Settings → Variables）
   - `LINE_CHANNEL_ACCESS_TOKEN` — Messaging API トークン
   - `LINE_TO_ID` — 送信先の userId または groupId
   - （推奨）`LINE_CHANNEL_SECRET` — Webhook 署名検証用

2. **D1 マイグレーション** — GitHub Actions が push 時に自動適用します。手動の場合は `0002_add_message_mode.sql` まで実行（個人利用に必須）。

3. **LINE Developers**
   - Webhook URL: `https://line-notification-home.ymd-hude.workers.dev/webhook`
   - Webhook の利用: オン

4. **スマホで使う** — https://line-notification-home.ymd-hude.workers.dev/ を開き、ホーム画面に追加（PWA）

### 送信画面の使い方

| 項目 | 内容 |
|------|------|
| **題名** | そのまま帰る / 残業・飲み会など（1行目になる） |
| **何ごろ帰る？** | 到着の目安（2行目） |
| **夕飯** | 食事の有無（3行目） |
| **予定あり** | 題名が「予定：〇〇」になる（内容を入力） |

---

## 前提

- [Cloudflare](https://dash.cloudflare.com/) のアカウント
- [Node.js](https://nodejs.org/)（LTS 推奨）
- LINE Developers の Messaging API チャネル（チャネルアクセストークン、送信先 `userId` / `groupId`）

### Windows（ARM64）での注意

`wrangler` が依存する **workerd** は、環境によって **Windows ARM64 未対応**で落ちます。  
ローカル CLI が使えない場合は **Cloudflare Dashboard + GitHub Actions** で進めてください。

## 1. D1 データベースを作る（初回のみ）

- Dashboard: [Cloudflare D1](https://dash.cloudflare.com/?to=/:account/workers/d1)
- `Create database` → 名前 `line-notification-log`
- `workers/line-notification/wrangler.toml` の `database_id` を置換

## 2. GitHub Actions でデプロイ

リポジトリ Settings → [Actions secrets](https://github.com/YMD-yamada/GAS/settings/secrets/actions)

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

`main` に push すると自動デプロイされます。

## 3. マイグレーション

GitHub Actions が `d1 migrations apply --remote` を実行します（失敗してもデプロイは続行）。

手動の場合（D1 SQL コンソール）:

```sql
-- 0002（個人利用で推奨）
ALTER TABLE notification_log ADD COLUMN message_mode TEXT;
```

`0003_multi_tenant.sql` は第三者向け機能を使うときだけ必要です。

## 4. LINE ログコマンド

**個別トーク（1:1）のみ**応答します。グループ内ではログ照会に応答しません。
見られるのは **家族グループ（`LINE_TO_ID`）のメンバー**か、シークレット `LOG_VIEWER_IDS`（userId をカンマ区切り）に入れた人だけです。
それ以外の人には「見られません」と自分の userId だけを返します（その ID を `LOG_VIEWER_IDS` に足せば見られます）。

- `グラフ` — 直近14日の「連絡した時刻」と夕飯を棒グラフ（Flex）で返す。`グラフ 7` / `グラフ 30` / `今月` で日数を変更。返信なので月の通数にかからない

- `ログ` / `最新` — 最新1件（送信文面つき）
- `ログ 3` — 直近N件（最大20）
- `今日` — 本日の送信一覧
- `夕飯` / `到着` / `予定` — 最新の該当項目
- `統計` — よく使う到着・夕飯の傾向
- `失敗` — 直近の失敗ログ
- `ログ ヘルプ` — コマンド一覧

家族への帰宅連絡は Flex メッセージ（中央揃え）で送信されます。

Webhook URL: `https://line-notification-home.ymd-hude.workers.dev/webhook` が有効であること。

## 第三者向け（共有 OA は使わない）

**作者の公式 LINE / 公開 Worker に第三者を乗せません。**  
友だち枠の枯渇と個人設定の共有を避けるため、各利用者が **自分の Messaging API チャネル** を用意します。

| 経路 | 用途 |
|------|------|
| `/` | 作者個人用の送信画面（`LINE_TO_ID`） |
| `/share` | **友人に渡す紹介 LP**（お試し・カスタム・始め方） |
| `/demo` | 完成UIのお試し（実送信なし・通知見た目も触れる） |
| `/app` | **第三者向けの専用アプリ（登録・公式アカウント不要）**。LINE の共有で送る、設定と記録は端末内だけ、グラフ付き、オフラインで開ける |
| `/settings` | 作者個人用：到着パターン・題名・夕飯の文言・見た目のカスタム |
| `/about` | 説明・案内 |
| `/privacy` | プライバシーポリシー・利用規約 |
| `setup-app/` | **第三者向けローカル Setup App** |

```bash
cd setup-app
npm start
# → http://127.0.0.1:8788/ でウィザード
```

- LINE チャネルの **1ボタン自動作成は不可**（LINE の制約）
- Setup App が Developers 手順・`.dev.vars` 保存・ローカル起動を案内
- 詳細: [`setup-app/docs/self-host.md`](../setup-app/docs/self-host.md)

`/liff`・Stripe・マルチテナント用コードはリポジトリに残っていますが、**一般公開の導線には使いません**。

無料プラン制限（LIFF 認証ユーザー）は共有テナント案用の名残です。セルフホストでは各人のチャネル枠に従います。

## トラブルシュート

- **401 on webhook**: `LINE_CHANNEL_SECRET` と LINE 側のチャネルシークレットの不一致
- **ログが空**: D1 の `database_id` 未設定・マイグレーション未適用
- **`npx wrangler` が動かない**: GitHub Actions 経由でデプロイ、または Setup App のエラー表示を確認

---

## 将来メモ

個人利用だけで十分な場合は `LINE_*` シークレットのみで運用できます。  
第三者には Setup App / セルフホストを案内し、作者 OA は共有しない方針です。
