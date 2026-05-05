# 実装計画

フェーズ別の実装ステップと進捗状況。

## 進捗サマリー

- ✅ **Phase 1: 基盤構築** - 完了
- ✅ **Phase 2: 認証システム** - 完了
- ✅ **Phase 3: API エンドポイント** - 完了
- ✅ **Phase 4: ページ構造（プレースホルダ）** - 完了
- ✅ **Supabase デプロイ** - 完了（プロジェクト `health-app`、東京リージョン、マイグレーション 5 本適用済み。`food_items` 件数 2,555: 既存シード 77 + MEXT 2020 八訂 2,478）
- 🚧 **Phase 5: 食品データベース UI** - 主要 UI 実装完了、動作確認済み（既知課題は本ドキュメント末尾）
- ✅ **Phase 6: 食事記録 UI** - 完了（コンポーネント・ページ・API・Realtime 購読）
- ⏸ **Phase 7: AI 画像分析 UI** - UI/API 実装完了だが**保留**。ユーザー方針で AI モデルを自作する予定のため Claude API 経路は採用見送り
- ✅ **Phase 8: ダッシュボード（グラフ）** - 完了（recharts donut + SVG ring + マクロ進捗）
- ⏳ **Phase 9: 履歴・プロフィール** - 未着手
- ⏳ **Phase 10: ナビゲーション・仕上げ** - 未着手

---

## Phase 1: 基盤構築 ✅

### 完了した作業

- [x] Next.js 14 プロジェクト初期化（TypeScript + Tailwind + App Router）
- [x] 依存関係インストール
  - `@supabase/supabase-js`, `@supabase/ssr`
  - `@anthropic-ai/sdk`
  - `recharts`, `lucide-react`
  - `class-variance-authority`, `clsx`, `tailwind-merge`
  - Radix UI components
- [x] shadcn/ui 初期化（button, card, dialog, input, progress, tabs, badge, skeleton）
- [x] Supabase クライアント設定
  - `src/lib/supabase/client.ts`
  - `src/lib/supabase/server.ts`
- [x] 認証ミドルウェア（`middleware.ts`）
- [x] 環境変数テンプレート（`.env.example`）
- [x] データベースマイグレーション
  - `001_initial_schema.sql`（views を `security_invoker = true` に修正、`gen_random_uuid()` 化）
  - `002_rls_policies.sql`（`food_items_insert_own` の system food 偽装許容を削除、UPDATE に WITH CHECK 追加）
  - `003_seed_foods.sql`
  - `20260504214839_function_security_hardening.sql`（関数 search_path 固定 + `handle_new_user` の anon/authenticated 実行権限剥奪）
- [x] Supabase へリモート適用（`supabase link` + `supabase db push`、`supabase db advisors --type security` で SQL 由来の WARN 0 件）
- [x] ユーティリティ関数
  - `src/lib/utils/nutrition.ts` - PFC計算
  - `src/lib/utils/image.ts` - 画像リサイズ
  - `src/lib/utils/date.ts` - 日付フォーマット
  - `src/lib/constants.ts` - 定数定義
- [x] 型定義
  - `src/types/database.ts`
  - `src/types/ai.ts`
  - `src/types/nutrition.ts`

---

## Phase 2: 認証システム ✅

### 完了した作業

- [x] ログインページ（`src/app/(auth)/login/page.tsx`）
  - メール/パスワードログイン
  - Google OAuth ボタン
  - エラーハンドリング
- [x] 会員登録ページ（`src/app/(auth)/register/page.tsx`）
  - パスワード確認入力
  - 登録後の自動ログイン
- [x] OAuth コールバック（`src/app/api/auth/callback/route.ts`）
- [x] ログアウトエンドポイント（`src/app/api/auth/logout/route.ts`）
- [x] 認証レイアウト（`src/app/(auth)/layout.tsx`）
  - グラデーション背景
  - 中央寄せカード

---

## Phase 3: API エンドポイント ✅

### 完了した作業

- [x] **AI 画像分析** (`src/app/api/ai/analyze-food/route.ts`)
  - Supabase Auth でユーザー検証
  - Claude API 呼び出し（プロンプトキャッシュ付き）
  - レスポンスのパース
  - `ai_analysis_logs` への保存
- [x] **食品検索** (`src/app/api/foods/search/route.ts`)
  - ILIKE 検索
  - name / name_en / brand / category を検索対象
- [x] **OAuth コールバック** (`src/app/api/auth/callback/route.ts`)
- [x] **ログアウト** (`src/app/api/auth/logout/route.ts`)

---

## Phase 4: ページ構造 ✅

### 完了した作業

- [x] ルートページ（`/`）- 認証状態に応じてリダイレクト
- [x] ダッシュボード（`/dashboard`）- 基本的な栄養情報表示
- [x] プレースホルダページ
  - `/meals`
  - `/meals/add`
  - `/foods`
  - `/history`
  - `/profile`
- [x] アプリ全体レイアウト（`src/app/(app)/layout.tsx`）

---

## Phase 5: 食品データベース UI 🚧

### 進捗

- [x] `<FoodSearchBar>` コンポーネント（`src/components/foods/food-search-bar.tsx`）
  - `useDeferredValue` ベースの遅延更新（フック側で実装）
  - 入力中スピナー、クリアボタン、最低文字数ヒント
- [x] `<FoodSearchResults>` コンポーネント（`src/components/foods/food-search-results.tsx`）
  - 空状態 / 初期状態 / ローディングスケルトン / エラー / 結果リスト
  - クリックで詳細**ページ**遷移（モーダル版は今後 parallel/intercepting routes で追加検討）
- [x] `<FoodItemCard>` コンポーネント（`src/components/foods/food-item-card.tsx`）
  - 食品名・英名・ブランド・カテゴリ + 100g あたり PFC バッジ
- [x] `<NutritionBadge>` コンポーネント（既存：`src/components/foods/nutrition-badge.tsx`）
- [x] `/foods` ページの完全実装（`src/app/(app)/foods/page.tsx`）
- [x] `/foods/[id]` 詳細ページ（`src/app/(app)/foods/[id]/page.tsx`、Server Component、Next.js 16 の async `params` 採用）
- [x] `useFoodSearch` フック（`src/hooks/use-food-search.ts`、`AbortController` で競合排除）
- [x] 動作確認：`tsc --noEmit` 0 件、`/api/foods/search?q=鶏胸` で 2 件 hit、`/foods` HTML フルレンダリング

### 既知の課題

- **検索の最低文字数 2** だと日本語単漢字（例: `鶏`）が検索できない。Phase 6 以降で 1 文字＋デバウンスや条件分岐検討。
- 同左：API は `.or(...ilike...)` を文字列補間しており PostgREST フィルタ式注入が原理的には可能（影響は `food_items` のみで RLS 上 public 読取なので impact 小）。整理待ち。
- `/foods` `/meals` がミドルウェアで未認証保護されない（`/dashboard` は正常に 307）。Phase 5 範囲外、別途調査要。

---

## Phase 6: 食事記録 UI ✅

### 完了した作業

- [x] `<MealEntryCard>` - 個別食事カード（`src/components/meals/meal-entry-card.tsx`）
- [x] `<MealList>` - 食事リスト表示（`src/components/meals/meal-list.tsx`）
- [x] `<MealTypeSelector>` - 朝食/昼食/夕食/間食タブ（`src/components/meals/meal-type-selector.tsx`）
- [x] `<AddMealForm>` - 食事追加フォーム（`src/components/meals/add-meal-form.tsx`）
- [x] `<ServingSizeInput>` - 量入力（単位変換あり）（`src/components/meals/serving-size-input.tsx`）
- [x] `/meals` ページの完全実装（`src/app/(app)/meals/page.tsx`）
- [x] `/meals/add` ページの完全実装（`src/app/(app)/meals/add/page.tsx`、Next.js 16 の async `searchParams`）
- [x] `useDailyMeals` フック（`src/hooks/use-daily-meals.ts`）— Supabase Realtime で `meal_entries` の postgres_changes を購読し自動 refetch
- [x] `/api/meals` POST と `/api/meals/[id]` DELETE（`meal_logs` 上書き、`food_items` ベースで栄養を再計算）

---

## Phase 7: AI 画像分析 UI ⏸（保留）

> **状態:** UI/API 実装は完了しているが、**ユーザー方針で AI モデルを自作する予定**のため Claude API 経路は採用見送り。実装ファイルは残置。自作モデルの仕様が固まり次第、`/api/ai/analyze-food` の実装を差し替えるだけで UI は流用可能。



### 完了した作業

- [x] `<ImageUploadZone>` コンポーネント（`src/components/ai/image-upload-zone.tsx`）
  - 通常 file input ＋ `capture="environment"` のカメラボタン
  - DnD・プレビュー（`URL.createObjectURL` を `useEffect` で revoke）
  - サイズ/種別チェック（`MAX_IMAGE_SIZE` / `ALLOWED_IMAGE_TYPES`）
- [x] `<AnalysisLoading>`（`src/components/ai/analysis-loading.tsx`）— スケルトン + spinner
- [x] `<AnalysisResult>`（`src/components/ai/analysis-result.tsx`）— 信頼度バッジ色分け、合計と各 detected_foods
- [x] `<ConfirmAnalysis>`（`src/components/ai/confirm-analysis.tsx`）
  - 行ごとに enable トグル + `ServingSizeInput`
  - `quantity / estimated_quantity_g` 比で栄養再計算
  - 合計をリアルタイム表示
- [x] `useAIAnalysis` フック（`src/hooks/use-ai-analysis.ts`）— `idle/preparing/analyzing/success/error` 状態マシン、`AbortController`、`retry`/`reset`
- [x] エラー時のリトライ UI（`AIAnalyzeFlow` 内、`retry()` と `reset()`）
- [x] `/api/meals/from-ai` POST（`src/app/api/meals/from-ai/route.ts`）— `meal_logs` upsert + `meal_entries` bulk insert（`ai_analyzed=true`、最大 20 件、栄養 finite/非負バリデーション）
- [x] `/meals/add` をタブ式に統合（`src/components/meals/add-meal-tabs.tsx`、`AddMealForm` を controlled 化、`?mode=ai` / `?meal_type=...` 対応）

### 残課題

- [ ] **本物の AI 動作確認** — `ANTHROPIC_API_KEY` がプレースホルダのまま。差し替えるまで `/api/ai/analyze-food` は 500 を返す（UI のエラー表示パスは確認可能）。
- [ ] 画像の Supabase Storage 保存（`ai_image_url` を埋めるなら別マイグレーション + storage バケット要）— 仕様詰め直し

---

## Phase 8: ダッシュボード（グラフ） ✅

### 完了した作業

- [x] `<DailySummaryCard>` - カロリーリング SVG（`src/components/dashboard/daily-summary-card.tsx`）
  - `strokeDasharray` でリング描画、達成率に応じて色を切り替え（70/95/110% で段階的）
- [x] `<PFCChart>` - recharts donut PieChart（`src/components/dashboard/pfc-chart.tsx`）
  - 中央に総カロリー、Tooltip で g + %、空状態は灰色フル円
- [x] `<MacroProgress>` - PFC 進捗バー（`src/components/dashboard/macro-progress.tsx`）
  - `aria-valuenow` 付きの 3 行プログレス、100% 超で赤
- [x] `<RecentMeals>` - 最近の記録 5 件（`src/components/dashboard/recent-meals.tsx`）
- [x] `<GoalComparison>` - 目標 vs 実績テーブル（`src/components/dashboard/goal-comparison.tsx`）
- [x] `useNutritionTotals` フック（`src/hooks/use-nutrition-totals.ts`）— useDailyMeals をラップして達成率/残り/最近 5 件を計算
- [x] `useUserGoals` フック（`src/hooks/use-user-goals.ts`）— profiles からゴール取得、SSR で取得した初期値を受けてフォールバック
- [x] Server Component でのデータフェッチ最適化（`src/app/(app)/dashboard/page.tsx` で profile を SSR 取得して initialGoals を client へ）

---

## Phase 9: 履歴・プロフィール ⏳

### TODO

- [ ] `/history` ページ
  - `<CalendarGrid>` - 月次カレンダー
  - `<DayDetailPanel>` - 日付クリックで詳細
  - `<WeeklyChart>` - 週次推移
- [ ] `/profile` ページ
  - `<GoalForm>` - カロリー・PFC 目標設定
  - `<BodyStatsForm>` - 身長・体重・体脂肪率
  - `<AvatarUpload>` - プロフィール画像
- [ ] TDEE 計算機能（活動レベルから推奨カロリー算出）
- [ ] 体重ログ機能（`weight_logs` テーブル使用）

---

## Phase 10: ナビゲーション・仕上げ ⏳

### TODO

- [ ] `<Sidebar>` - デスクトップ用サイドバー
- [ ] `<BottomNav>` - モバイル用ボトムナビ
  - 5タブ: ホーム、食事、追加（FAB）、履歴、プロフィール
  - 中央の「+」ボタンは浮き出しデザイン
- [ ] `<Header>` - 上部ヘッダー
- [ ] PWA 対応
  - `public/manifest.json`
  - サービスワーカー
- [ ] エラーバウンダリ
- [ ] トースト通知（`@radix-ui/react-toast`）
- [ ] ローディングスケルトン（全ページ）
- [ ] Vercel デプロイ設定
- [ ] Lighthouse 最適化

---

## 実装順の理由

1. **基盤構築 → 認証 → API**: ユーザーがログインしてデータにアクセスできる最小単位を確立
2. **食品 DB UI → 食事記録**: コアデータの読み書きを実装
3. **AI 画像分析**: 差別化機能、ユーザー体験の核
4. **ダッシュボード**: データの可視化、ユーザーへの価値提供
5. **履歴・プロフィール**: 長期利用のための機能
6. **ナビゲーション・仕上げ**: 全体の体験を統合

各フェーズが独立してテスト可能になるよう設計。
