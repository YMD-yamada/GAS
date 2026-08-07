# おかえり連絡 Setup App

自分専用の Messaging API チャネルで「おかえり連絡」を動かすためのローカルウィザードです。

## いちばん簡単な起動（Windows）

1. リポジトリ全体を ZIP で入手するか Git で取得する  
2. 解凍したフォルダ直下の **`はじめる.cmd`** をダブルクリック  
   （または `setup-app/Start-Setup.cmd`）

ブラウザで `http://127.0.0.1:8788/` が開きます。

## コマンドで起動

```bash
cd setup-app
npm start
```

## できること

- LINE Developers への誘導
- Channel access token / secret / 送信先の入力と `.dev.vars` 自動保存
- **トークン確認**（LINE Bot Info）
- **テスト送信**（設定が通るか即確認）
- ローカル D1 マイグレーションと `wrangler dev` 起動補助

## できないこと

- LINE 公式アカウント／チャネルの **1ボタン自動作成**（LINE 側に代行 API がないため）

詳細は [docs/self-host.md](docs/self-host.md) を参照してください。
