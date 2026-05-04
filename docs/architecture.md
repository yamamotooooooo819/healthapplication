# アーキテクチャ設計

## 全体構成

```
┌─────────────────────────────────────────────────────────────┐
│                      ブラウザ（クライアント）                    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Next.js Client Components (React)                   │  │
│  │  - 食事記録UI / 画像アップロード / 検索バー             │  │
│  │  - クライアントで画像リサイズ（最大1920px、JPEG 85%）   │  │
│  └────────────────┬─────────────────────────────────────┘  │
└───────────────────┼─────────────────────────────────────────┘
                    │ HTTPS
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                    Vercel（Next.js Server）                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Server Components / Server Actions                  │  │
│  │  - データフェッチ（SSR）                               │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  API Routes                                          │  │
│  │  - /api/ai/analyze-food → Claude API へプロキシ        │  │
│  │  - /api/foods/search → Supabase 検索                 │  │
│  │  - /api/auth/callback → OAuth コールバック             │  │
│  └────────┬──────────────────────────┬──────────────────┘  │
│  ┌────────┴────────────┐  ┌──────────┴──────────┐         │
│  │ Supabase クライアント │  │ Anthropic SDK       │         │
│  └────────┬────────────┘  └──────────┬──────────┘         │
└───────────┼──────────────────────────┼─────────────────────┘
            │                          │
            ▼                          ▼
   ┌────────────────┐       ┌──────────────────┐
   │  Supabase      │       │  Claude API      │
   │  - PostgreSQL  │       │  - claude-haiku  │
   │  - Auth (OAuth)│       │    -4-5 (vision) │
   │  - Storage     │       │                  │
   │  - RLS         │       │                  │
   └────────────────┘       └──────────────────┘
```

## レイヤー構成

### 1. プレゼンテーション層

**Server Components（デフォルト）**
- `/dashboard`、`/history`、`/profile` などの初回表示時にデータフェッチ
- HTML を SSR してクライアントへ送信、初回表示が高速

**Client Components**
- 画像アップロード、食品検索バーなどインタラクティブな UI
- `'use client'` ディレクティブを明示

### 2. ビジネスロジック層

`src/lib/` 配下に集約：

```
src/lib/
├── supabase/
│   ├── client.ts        # ブラウザ用 Supabase クライアント
│   └── server.ts        # サーバー用 Supabase クライアント
├── claude/
│   ├── client.ts        # Anthropic SDK ファクトリ
│   └── food-analysis.ts # 画像分析プロンプト・レスポンスパーサ
├── utils/
│   ├── nutrition.ts     # PFC 計算ロジック
│   ├── image.ts         # クライアント画像リサイズ
│   └── date.ts          # 日本語日付フォーマット
└── constants.ts         # 定数（食事タイプ、目標値、色など）
```

### 3. データ層

**Supabase（PostgreSQL）**
- ユーザー認証は Supabase Auth が管理
- アプリデータは `public` スキーマに格納
- Row Level Security（RLS）でユーザーごとにデータを隔離
- 詳細は [`database-schema.md`](./database-schema.md)

## 認証フロー

```
①ユーザーがログインページでメール/パスワード入力 or Googleボタンクリック
       │
       ▼
②supabase.auth.signInWithPassword() / signInWithOAuth()
       │
       ▼
③Supabase Auth がトークンを生成、Cookie へ書き込み
       │
       ▼
④/dashboard へリダイレクト
       │
       ▼
⑤middleware.ts が全リクエストでセッションを検証
       │
       ▼
⑥未認証なら /login へ強制リダイレクト
```

**認証ガード（middleware.ts）**
- `/dashboard`, `/meals`, `/foods`, `/history`, `/profile` が保護対象
- セッション無効時は `/login` にリダイレクト
- リクエスト毎にセッションを refresh（自動延長）

## データフロー（食事記録の例）

```
①ユーザーが食事追加ページで食品検索
       │
       ▼
②useFoodSearch フックが /api/foods/search?q=xxx をデバウンス（300ms）でコール
       │
       ▼
③API ルートが Supabase に ILIKE クエリを発行、結果を返す
       │
       ▼
④ユーザーが食品を選択し、量（g）を入力
       │
       ▼
⑤クライアント側で栄養素を計算（lib/utils/nutrition.ts）
       │
       ▼
⑥Supabase クライアントが meal_logs と meal_entries を INSERT
       │
       ▼
⑦Server Component が再フェッチしてダッシュボードを更新
```

## レスポンシブ戦略

モバイルファースト設計：

| ブレイクポイント | 表示 |
|---|---|
| ~768px (mobile) | ボトムナビ、1カラム、フルスクリーン |
| 768px+ (tablet) | サイドバー出現、2カラムグリッド |
| 1024px+ (desktop) | 3カラムダッシュボード |

**モバイル特化機能**
- カメラ直接起動（`<input type="file" capture="environment">`）
- ボトムナビにフローティング「+」ボタン
- スワイプ操作対応（履歴カレンダー）

## パフォーマンス最適化

1. **Server Components 優先**: 初回フェッチを SSR で行いクライアントに JS を送らない
2. **Suspense ストリーミング**: グラフ等を `<Suspense>` でラップして並列ロード
3. **Claude プロンプトキャッシュ**: `cache_control: { type: 'ephemeral' }` でシステムプロンプトをキャッシュ（コスト約80%削減）
4. **画像のクライアント側リサイズ**: アップロード前に最大 1920px に縮小、AI API 呼び出しを高速化
5. **検索デバウンス**: 食品検索は 300ms デバウンスでサーバー負荷を抑制
