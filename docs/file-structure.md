# ファイル構成詳細

実装済みファイルの一覧と役割。

## ルートディレクトリ

```
healthapplication/
├── README.md                       # プロジェクト概要
├── middleware.ts                   # 認証ミドルウェア（全リクエスト）
├── next.config.ts                  # Next.js 設定
├── tailwind.config.ts              # Tailwind CSS 設定
├── tsconfig.json                   # TypeScript 設定
├── components.json                 # shadcn/ui 設定
├── package.json                    # 依存関係
├── .env.example                    # 環境変数テンプレート
├── .env.local                      # 環境変数（gitignore 対象）
└── .gitignore
```

## docs/ - 設計ドキュメント

```
docs/
├── architecture.md                 # アーキテクチャ全体図
├── database-schema.md              # DB スキーマ詳細
├── ai-integration.md               # Claude AI 統合詳細
├── implementation-plan.md          # 実装計画（フェーズ別）
├── setup-guide.md                  # 環境構築ガイド
└── file-structure.md               # 本ファイル
```

## supabase/ - データベース

```
supabase/
└── migrations/
    ├── 001_initial_schema.sql      # テーブル、トリガー、ビュー
    ├── 002_rls_policies.sql        # Row Level Security
    └── 003_seed_foods.sql          # 食品マスタ（80+ 件）
```

## src/app/ - Next.js App Router

```
src/app/
├── layout.tsx                      # ルートレイアウト（フォント、メタデータ）
├── page.tsx                        # 認証状態に応じてリダイレクト
├── globals.css                     # グローバル CSS（Tailwind 含む）
│
├── (auth)/                         # 認証関連ルートグループ（レイアウト分離）
│   ├── layout.tsx                  # 認証ページ用レイアウト（中央寄せ）
│   ├── login/
│   │   └── page.tsx                # ログインページ
│   └── register/
│       └── page.tsx                # 会員登録ページ
│
├── (app)/                          # 認証必須ルートグループ
│   ├── layout.tsx                  # アプリレイアウト（ナビ含む）
│   ├── dashboard/
│   │   └── page.tsx                # ダッシュボード（Server Component）
│   ├── meals/
│   │   ├── page.tsx                # 食事一覧（プレースホルダ）
│   │   └── add/
│   │       └── page.tsx            # 食事追加（プレースホルダ）
│   ├── foods/
│   │   └── page.tsx                # 食品検索（プレースホルダ）
│   ├── history/
│   │   └── page.tsx                # 履歴（プレースホルダ）
│   └── profile/
│       └── page.tsx                # プロフィール（プレースホルダ）
│
└── api/                            # API ルートハンドラ
    ├── auth/
    │   ├── callback/
    │   │   └── route.ts            # OAuth コールバック
    │   └── logout/
    │       └── route.ts            # ログアウト
    ├── ai/
    │   └── analyze-food/
    │       └── route.ts            # Claude Vision エンドポイント
    └── foods/
        └── search/
            └── route.ts            # 食品検索 API
```

## src/components/ - React コンポーネント

```
src/components/
└── ui/                             # shadcn/ui 自動生成
    ├── badge.tsx
    ├── button.tsx
    ├── card.tsx
    ├── dialog.tsx
    ├── input.tsx
    ├── progress.tsx
    ├── skeleton.tsx
    └── tabs.tsx
```

**今後追加予定**（実装計画 Phase 5-10 を参照）：

```
src/components/
├── layout/
│   ├── app-shell.tsx
│   ├── sidebar.tsx                 # デスクトップナビ
│   ├── bottom-nav.tsx              # モバイルナビ
│   └── header.tsx
├── dashboard/
│   ├── daily-summary-card.tsx      # カロリーリング
│   ├── pfc-chart.tsx               # PFC ドーナツチャート
│   ├── macro-progress.tsx          # PFC 進捗バー
│   ├── recent-meals.tsx
│   └── goal-comparison.tsx
├── meals/
│   ├── meal-entry-card.tsx
│   ├── meal-list.tsx
│   ├── add-meal-form.tsx
│   ├── meal-type-selector.tsx
│   └── serving-size-input.tsx
├── ai-analysis/
│   ├── image-upload-zone.tsx       # カメラ起動 / D&D
│   ├── analysis-result.tsx         # 結果表示
│   ├── analysis-loading.tsx        # スケルトン
│   └── confirm-analysis.tsx        # 量調整UI
├── foods/
│   ├── food-search-bar.tsx
│   ├── food-search-results.tsx
│   ├── food-item-card.tsx
│   └── nutrition-badge.tsx
├── history/
│   ├── calendar-grid.tsx
│   ├── day-detail-panel.tsx
│   └── weekly-chart.tsx
└── profile/
    ├── goal-form.tsx
    ├── body-stats-form.tsx
    └── avatar-upload.tsx
```

## src/lib/ - ライブラリ・SDK

```
src/lib/
├── utils.ts                        # shadcn/ui の cn() ユーティリティ
├── constants.ts                    # 定数定義（食事タイプ、目標、色）
├── supabase/
│   ├── client.ts                   # ブラウザ用 Supabase クライアント
│   └── server.ts                   # サーバー用 Supabase クライアント
├── claude/
│   ├── client.ts                   # Anthropic SDK ファクトリ
│   └── food-analysis.ts            # プロンプト定義 + パーサー
└── utils/
    ├── nutrition.ts                # 栄養素計算
    ├── image.ts                    # 画像リサイズ
    └── date.ts                     # 日本語日付フォーマット
```

## src/types/ - TypeScript 型定義

```
src/types/
├── database.ts                     # Supabase テーブル型
├── ai.ts                           # AI リクエスト/レスポンス型
└── nutrition.ts                    # 栄養素関連型
```

## src/hooks/ - カスタムフック（今後追加）

```
src/hooks/
├── use-daily-meals.ts              # 当日食事のフェッチ + リアルタイム
├── use-food-search.ts              # 食品検索（デバウンス付き）
├── use-ai-analysis.ts              # AI 分析の状態マシン
├── use-nutrition-totals.ts         # 栄養素合計計算
└── use-user-goals.ts               # ユーザー目標フェッチ
```

## 実装済みファイル数

| カテゴリ | ファイル数 |
|---|---|
| 設計ドキュメント | 6 |
| データベース | 3 |
| ページ | 9 |
| API ルート | 4 |
| ライブラリ | 8 |
| 型定義 | 3 |
| UI コンポーネント (shadcn) | 8 |
| **合計** | **41** |
