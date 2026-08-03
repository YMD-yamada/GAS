# おかえり連絡 Setup App

自分専用の Messaging API チャネルで「おかえり連絡」を動かすためのローカルウィザードです。

## 起動

```bash
cd setup-app
npm start
```

ブラウザで `http://127.0.0.1:8788/` が開きます。

## できないこと

- LINE 公式アカウント／チャネルの **1ボタン自動作成**（LINE 側に代行 API がないため）

## できること

- Developers の正しい画面への誘導
- トークン・送信先の入力と `.dev.vars` 自動保存
- ローカル D1 マイグレーションと `wrangler dev` 起動補助

詳細は [docs/self-host.md](docs/self-host.md) を参照してください。
