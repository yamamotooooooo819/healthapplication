# データベース設計

PostgreSQL（Supabase）上のテーブル設計と Row Level Security ポリシー。

## ER図（テキスト表現）

```
auth.users (Supabase 管理)
   │
   │ 1:1
   ▼
profiles ──────────────┐
   │ 1:N               │ 1:N
   ▼                   ▼
weight_logs       meal_logs ──── 1:N ──── meal_entries
                                              │ N:1
                                              ▼
                                          food_items
                                              ▲
                                              │ N:1
                                          ai_analysis_logs
```

## テーブル一覧

### 1. `profiles` - ユーザープロフィール

`auth.users` の拡張。筋トレに必要なフィットネスデータを格納。

| カラム | 型 | 説明 |
|---|---|---|
| `id` | UUID PK FK | `auth.users.id` への参照 |
| `display_name` | TEXT | 表示名 |
| `avatar_url` | TEXT | アバター画像 URL |
| `gender` | TEXT | male / female / other |
| `birth_date` | DATE | 生年月日 |
| `height_cm` | NUMERIC(5,1) | 身長 |
| `weight_kg` | NUMERIC(5,1) | 体重 |
| `body_fat_pct` | NUMERIC(4,1) | 体脂肪率 |
| `activity_level` | TEXT | sedentary / light / moderate / active / very_active |
| `goal_calories` | INTEGER | 1日の目標カロリー（デフォルト 2500） |
| `goal_protein_g` | NUMERIC(6,1) | 目標タンパク質（デフォルト 150g） |
| `goal_fat_g` | NUMERIC(6,1) | 目標脂質（デフォルト 70g） |
| `goal_carbs_g` | NUMERIC(6,1) | 目標炭水化物（デフォルト 300g） |
| `training_goal` | TEXT | muscle_gain / fat_loss / maintenance / recomposition |

**自動生成トリガー**
- `auth.users` への INSERT 時に `handle_new_user()` 関数が実行され、profiles 行が自動生成される

### 2. `food_items` - 食品マスタ

全ユーザー共有の食品データベース。

| カラム | 型 | 説明 |
|---|---|---|
| `id` | UUID PK | |
| `name` | TEXT NOT NULL | 日本語名（例: 鶏胸肉） |
| `name_en` | TEXT | 英語名 |
| `brand` | TEXT | ブランド名 |
| `category` | TEXT NOT NULL | 肉類 / 野菜 / 大豆製品 など |
| `calories_per_100g` | NUMERIC(7,2) | 100g あたりカロリー |
| `protein_per_100g` | NUMERIC(6,2) | 100g あたりタンパク質 |
| `fat_per_100g` | NUMERIC(6,2) | 100g あたり脂質 |
| `carbs_per_100g` | NUMERIC(6,2) | 100g あたり炭水化物 |
| `fiber_per_100g` | NUMERIC(6,2) | 食物繊維 |
| `sugar_per_100g` | NUMERIC(6,2) | 糖質 |
| `sodium_mg_per_100g` | NUMERIC(7,2) | ナトリウム |
| `serving_size_g` | NUMERIC(6,1) | 1人前の標準量 |
| `serving_unit` | TEXT | g / ml / piece など |
| `is_verified` | BOOLEAN | 管理者が検証済みか |
| `created_by` | UUID | NULL=システム食品、それ以外=ユーザー追加 |
| `search_vector` | TSVECTOR | 全文検索用（自動更新） |

**インデックス**
- `food_items_search_idx` - GIN インデックス（全文検索）
- `food_items_name_idx` - 名前検索
- `food_items_category_idx` - カテゴリ検索

### 3. `meal_logs` - 食事ログ

ユーザーの食事セッション（朝食/昼食/夕食/間食）。

| カラム | 型 | 説明 |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK | auth.users への参照 |
| `logged_date` | DATE | 食事の日付 |
| `meal_type` | TEXT | breakfast / lunch / dinner / snack |
| `notes` | TEXT | メモ |

**ユニーク制約**: `(user_id, logged_date, meal_type)` - 1日1食事タイプ1レコード

### 4. `meal_entries` - 食事エントリ

`meal_logs` 内の個別食品アイテム。

| カラム | 型 | 説明 |
|---|---|---|
| `id` | UUID PK | |
| `meal_log_id` | UUID FK | meal_logs への参照 |
| `user_id` | UUID FK | auth.users への参照（RLS 用） |
| `food_item_id` | UUID FK | food_items への参照（NULL 可） |
| `custom_food_name` | TEXT | AI 分析でDB に存在しない食品の名前 |
| `quantity_g` | NUMERIC(7,2) | 摂取量（g） |
| `calories` | NUMERIC(7,2) | 計算済みカロリー（非正規化） |
| `protein_g` | NUMERIC(6,2) | 計算済みタンパク質 |
| `fat_g` | NUMERIC(6,2) | 計算済み脂質 |
| `carbs_g` | NUMERIC(6,2) | 計算済み炭水化物 |
| `ai_analyzed` | BOOLEAN | AI 分析由来か |
| `ai_confidence_score` | NUMERIC(3,2) | 0.0〜1.0 の信頼度 |
| `ai_image_url` | TEXT | 分析した画像の Storage URL |

**設計判断**
- 栄養素は **保存時に計算して非正規化**。`food_items` の値が後から修正されても過去データは変わらない（履歴の正確性優先）
- `food_item_id` は NULL 可。AI 分析で DB にない料理を記録する場合は `custom_food_name` を使用

### 5. `ai_analysis_logs` - AI 分析履歴

Claude API 呼び出しの監査ログ。

| カラム | 型 | 説明 |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK | |
| `image_url` | TEXT | 分析した画像 URL |
| `raw_response` | JSONB | Claude の生レスポンス |
| `parsed_result` | JSONB | パースされた結果 |
| `was_confirmed` | BOOLEAN | ユーザーが結果を確認・保存したか |
| `meal_entry_id` | UUID FK | 紐づく meal_entries（あれば） |

### 6. `weight_logs` - 体重ログ

体重・体脂肪率の推移を記録。

| カラム | 型 | 説明 |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK | |
| `logged_date` | DATE | |
| `weight_kg` | NUMERIC(5,1) NOT NULL | |
| `body_fat_pct` | NUMERIC(4,1) | |
| `notes` | TEXT | |

**ユニーク制約**: `(user_id, logged_date)` - 1日1レコード

## ビュー

### `daily_nutrition_totals`

ユーザー × 日付 × 食事タイプ の栄養素合計。

```sql
SELECT user_id, logged_date, meal_type,
       SUM(calories), SUM(protein_g), SUM(fat_g), SUM(carbs_g),
       COUNT(*) AS entry_count
FROM meal_entries JOIN meal_logs ...
GROUP BY user_id, logged_date, meal_type;
```

### `daily_summary`

ユーザー × 日付 の栄養素合計（食事タイプ別の集約）。ダッシュボード表示の基となる。

## Row Level Security ポリシー

すべてのユーザーデータテーブルで RLS を有効化。

| テーブル | ポリシー |
|---|---|
| `profiles` | `auth.uid() = id`（自分のみ R/W） |
| `food_items` | 全員 SELECT 可、INSERT は自分が created_by の場合のみ |
| `meal_logs` | `auth.uid() = user_id`（自分のみ R/W） |
| `meal_entries` | `auth.uid() = user_id`（自分のみ R/W） |
| `ai_analysis_logs` | `auth.uid() = user_id`（自分のみ R/W） |
| `weight_logs` | `auth.uid() = user_id`（自分のみ R/W） |

**重要**: RLS により、たとえ API ルートで他ユーザーの ID を渡しても、Supabase 側で自動的に拒否される。バックエンド側で改めて認可チェックを書く必要がない。

## マイグレーションファイル

```
supabase/migrations/
├── 001_initial_schema.sql   # テーブル、トリガー、ビュー
├── 002_rls_policies.sql     # RLS ポリシー
└── 003_seed_foods.sql       # 日本食品マスタ 80+ 品目
```

## シードデータ（食品カテゴリ別）

| カテゴリ | 例 |
|---|---|
| 肉類 | 鶏胸肉、鶏もも肉、牛赤身肉、豚ロース、ツナ缶 |
| 魚介類 | サーモン、マグロ赤身、サバ、イワシ、エビ |
| 大豆製品 | 木綿豆腐、絹ごし豆腐、納豆、枝豆、豆乳 |
| 卵・乳製品 | 全卵、卵白、ギリシャヨーグルト、カッテージチーズ |
| 炭水化物 | 白米、玄米、オートミール、さつまいも、そば |
| 野菜 | ブロッコリー、ほうれん草、キャベツ、トマト |
| 果物 | リンゴ、イチゴ、バナナ、アボカド |
| ナッツ | アーモンド、ピーナッツバター、くるみ |
| サプリメント | ホエイプロテイン、カゼインプロテイン |
