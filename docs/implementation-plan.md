# 実装計画

フェーズ別の実装ステップと進捗状況。

## 進捗サマリー

- ✅ **Phase 1: 基盤構築** - 完了
- ✅ **Phase 2: 認証システム** - 完了
- ✅ **Phase 3: API エンドポイント** - 完了
- ✅ **Phase 4: ページ構造（プレースホルダ）** - 完了
- ✅ **Supabase デプロイ** - 完了（プロジェクト `health-app`、東京リージョン、マイグレーション 4 本適用済み）
- 🚧 **Phase 5: 食品データベース UI** - 主要 UI 実装完了、動作確認済み（既知課題は本ドキュメント末尾）
- ⏳ **Phase 6: 食事記録 UI** - 未着手
- ⏳ **Phase 7: AI 画像分析 UI** - 未着手
- ⏳ **Phase 8: ダッシュボード（グラフ）** - 未着手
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

## Phase 6: 食事記録 UI ⏳

### TODO

- [ ] `<MealEntryCard>` - 個別食事カード
- [ ] `<MealList>` - 食事リスト表示
- [ ] `<MealTypeSelector>` - 朝食/昼食/夕食/間食タブ
- [ ] `<AddMealForm>` - 食事追加フォーム
- [ ] `<ServingSizeInput>` - 量入力（単位変換あり）
- [ ] `/meals` ページの完全実装
- [ ] `/meals/add` ページの完全実装
- [ ] `useDailyMeals` フック（リアルタイム購読）

---

## Phase 7: AI 画像分析 UI ⏳

### TODO

- [ ] `<ImageUploadZone>` コンポーネント
  - モバイルカメラ起動（capture="environment"）
  - デスクトップでドラッグ&ドロップ
  - 画像プレビュー
- [ ] `<AnalysisLoading>` - ローディングスケルトン
- [ ] `<AnalysisResult>` - 結果表示
- [ ] `<ConfirmAnalysis>` - 量調整・確定UI
  - 信頼度に応じた色分け
  - スライダーで量調整
  - リアルタイム栄養素再計算
- [ ] `useAIAnalysis` フック（状態マシン）
- [ ] エラー時のリトライUI

---

## Phase 8: ダッシュボード（グラフ） ⏳

### TODO

- [ ] `<DailySummaryCard>` - カロリーリング
  - SVG circular progress
- [ ] `<PFCChart>` - PFC ドーナツチャート
  - recharts PieChart
  - 中央に総カロリー表示
- [ ] `<MacroProgress>` - PFC 進捗バー
  - 各マクロごとの目標達成率
- [ ] `<RecentMeals>` - 最近の食事ウィジェット
- [ ] `<GoalComparison>` - 目標 vs 実績比較
- [ ] `useNutritionTotals` フック
- [ ] `useUserGoals` フック
- [ ] Server Component でのデータフェッチ最適化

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
