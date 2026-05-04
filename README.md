# 筋トレ向け食事管理Webアプリ

筋トレをする人向けの食事管理・カロリー記録Webアプリ。
**核心機能はAI画像分析**で、料理の写真からカロリーとPFC（タンパク質・脂質・炭水化物）を自動算出します。

## 主な機能

- 食事・カロリー記録（朝食/昼食/夕食/間食）
- PFCバランス管理（リアルタイム可視化）
- 食品データベース（日本食 80+ 品目を初期搭載）
- AI 画像分析によるカロリー自動算出（Claude Vision）
- ユーザー認証（メール + Google OAuth）
- 体重・体脂肪率の記録と推移グラフ

## Tech Stack

| 役割 | 技術 |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript |
| DB / Auth | Supabase (PostgreSQL + Auth) |
| AI | Claude Haiku 4.5 (Vision) |
| UI | Tailwind CSS + shadcn/ui |
| Charts | recharts |

## ドキュメント

詳細な設計ドキュメントは [`docs/`](./docs) フォルダにあります：

- [`docs/architecture.md`](./docs/architecture.md) - アーキテクチャ設計
- [`docs/database-schema.md`](./docs/database-schema.md) - データベース設計
- [`docs/ai-integration.md`](./docs/ai-integration.md) - AI 画像分析の統合
- [`docs/implementation-plan.md`](./docs/implementation-plan.md) - 実装計画（フェーズ別）
- [`docs/setup-guide.md`](./docs/setup-guide.md) - 初期セットアップガイド

## クイックスタート

```bash
# 依存関係のインストール
npm install

# 環境変数の設定
cp .env.example .env.local
# .env.local を編集して Supabase / Anthropic のキーを入力

# 開発サーバー起動
npm run dev
```

詳細は [`docs/setup-guide.md`](./docs/setup-guide.md) を参照してください。

## プロジェクト構成

```
healthapplication/
├── docs/                         # 設計ドキュメント
├── supabase/migrations/          # DB マイグレーション
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (auth)/               # 認証関連ページ
│   │   ├── (app)/                # 認証必須ページ（ダッシュボード等）
│   │   └── api/                  # API ルートハンドラ
│   ├── components/               # React コンポーネント
│   ├── lib/                      # ユーティリティ・SDK 設定
│   └── types/                    # TypeScript 型定義
└── middleware.ts                 # 認証ガード
```

##　メモ(自分用なので関係ないです)
 次のステップ:

  1. Supabase プロジェクト作成 - データベーストップルの初期化✅
  2. 環境変数設定 - .env.local に Supabase / Anthropic キーを入力✅
    - env.localに書いたキーの不適合修正✅
  3. Phase 2: AI 画像分析 UI - <ImageUploadZone>, <AnalysisResult> コンポーネント実装
  4. Phase 3: ダッシュボード完成 - <PFCChart>, <MacroProgress> グラフ実装