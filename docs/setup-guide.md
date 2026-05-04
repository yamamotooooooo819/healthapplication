# 初期セットアップガイド

開発環境を立ち上げるための手順。

## 必要なもの

- **Node.js** 20 以上
- **npm**（Node.js に同梱）
- **Supabase アカウント**（無料プランで OK）- https://supabase.com
- **Anthropic API キー** - https://console.anthropic.com
- **Google Cloud プロジェクト**（OAuth ログイン用、任意）

## 1. リポジトリのセットアップ

```bash
# 既にプロジェクトディレクトリ内にいる前提
cd C:\Users\satos\Documents\healthapplication

# 依存関係インストール
npm install
```

## 2. Supabase プロジェクトの作成

1. https://supabase.com にログイン
2. 「New project」をクリック
3. プロジェクト名（例: `kintore-meal-app`）、データベースパスワード、リージョン（東京推奨）を設定
4. プロジェクト作成を待つ（~2分）

### API キーの取得

「Project Settings」→「API」から以下を取得：

- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` キー → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` キー → `SUPABASE_SERVICE_ROLE_KEY`（公開禁止）

### マイグレーション実行

「SQL Editor」を開き、以下のファイルの内容を順に実行：

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_seed_foods.sql`

各ファイルをコピー → SQL Editor に貼り付け → 「Run」

### Google OAuth の設定（任意）

「Authentication」→「Providers」→「Google」を有効化：

1. Google Cloud Console で OAuth クライアント ID を作成
   - 承認済みリダイレクト URI: `https://<your-project>.supabase.co/auth/v1/callback`
2. クライアント ID とシークレットを Supabase に登録

## 3. Anthropic API キーの取得

1. https://console.anthropic.com にログイン
2. 「API Keys」→「Create Key」
3. キーを生成（このキーは一度しか表示されない、コピーして保存）

**注意**: API クレジットを購入してください（有料）。本アプリでは `claude-haiku-4-5-20251001` モデルを使用。

## 4. 環境変数の設定

```bash
# .env.example を .env.local としてコピー
cp .env.example .env.local
```

`.env.local` を編集：

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Next.js
NEXTAUTH_URL=http://localhost:3000
```

## 5. 開発サーバーの起動

```bash
npm run dev
```

http://localhost:3000 にアクセス。

## 6. 動作確認

- [ ] `/login` ページが表示される
- [ ] 会員登録ができる（メール/パスワード）
- [ ] ログイン後、`/dashboard` にリダイレクトされる
- [ ] ダッシュボードに目標値が表示される（profiles テーブルから取得）

### Supabase 側で確認

「Table Editor」→「auth.users」: 登録したアカウントが見える
「Table Editor」→「profiles」: トリガーで自動作成された profile が見える
「Table Editor」→「food_items」: シードデータ 80+ 行が入っている

## 7. AI 画像分析のテスト

```bash
# 簡単な curl テスト（要：認証 Cookie）
curl -X POST http://localhost:3000/api/ai/analyze-food \
  -H "Content-Type: application/json" \
  -d '{
    "imageBase64": "<base64 encoded image>",
    "mimeType": "image/jpeg"
  }'
```

## トラブルシューティング

### `npm run dev` でエラー

- Node.js バージョン確認: `node -v`（20 以上）
- 依存関係再インストール: `rm -rf node_modules && npm install`

### Supabase 接続エラー

- `.env.local` のキーが正しいか確認
- Supabase プロジェクトが起動しているか確認（ダッシュボードで Status を確認）

### Claude API エラー

- API キーが有効か確認
- Anthropic アカウントにクレジットがあるか確認
- モデル名が正しいか: `claude-haiku-4-5-20251001`

### 認証後リダイレクトループ

- middleware.ts のセッション処理を確認
- ブラウザの Cookie をクリアして再ログイン

## 本番デプロイ（Vercel）

```bash
# Vercel CLI のインストール
npm i -g vercel

# デプロイ
vercel
```

Vercel ダッシュボードで環境変数を設定：

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`

`NEXTAUTH_URL` は本番 URL（例: `https://your-app.vercel.app`）に変更。

Supabase の Authentication 設定で `Site URL` と `Redirect URLs` も本番 URL を追加。
