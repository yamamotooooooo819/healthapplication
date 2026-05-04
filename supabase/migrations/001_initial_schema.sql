-- ============================================================
-- USER PROFILES
-- Extends Supabase auth.users with fitness-specific data
-- ============================================================
CREATE TABLE public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  TEXT,
  avatar_url    TEXT,
  gender        TEXT CHECK (gender IN ('male', 'female', 'other')),
  birth_date    DATE,
  height_cm     NUMERIC(5,1),
  weight_kg     NUMERIC(5,1),
  body_fat_pct  NUMERIC(4,1),
  activity_level TEXT DEFAULT 'moderate'
    CHECK (activity_level IN ('sedentary','light','moderate','active','very_active')),

  -- Daily nutrition goals
  goal_calories     INTEGER DEFAULT 2500,
  goal_protein_g    NUMERIC(6,1) DEFAULT 150,
  goal_fat_g        NUMERIC(6,1) DEFAULT 70,
  goal_carbs_g      NUMERIC(6,1) DEFAULT 300,

  -- Training goal
  training_goal TEXT DEFAULT 'muscle_gain'
    CHECK (training_goal IN ('muscle_gain','fat_loss','maintenance','recomposition')),

  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- FOOD ITEMS (shared database)
-- ============================================================
CREATE TABLE public.food_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,               -- Japanese name (e.g., "鶏胸肉")
  name_en       TEXT,                        -- English name
  brand         TEXT,                        -- Brand name if packaged food
  category      TEXT NOT NULL,               -- e.g., "肉類", "野菜", "乳製品"

  -- Nutrition per 100g (standard unit)
  calories_per_100g  NUMERIC(7,2) NOT NULL,
  protein_per_100g   NUMERIC(6,2) NOT NULL DEFAULT 0,
  fat_per_100g       NUMERIC(6,2) NOT NULL DEFAULT 0,
  carbs_per_100g     NUMERIC(6,2) NOT NULL DEFAULT 0,
  fiber_per_100g     NUMERIC(6,2) DEFAULT 0,
  sugar_per_100g     NUMERIC(6,2) DEFAULT 0,
  sodium_mg_per_100g NUMERIC(7,2) DEFAULT 0,

  -- Common serving size suggestion
  serving_size_g     NUMERIC(6,1) DEFAULT 100,
  serving_unit       TEXT DEFAULT 'g',       -- g, ml, piece, etc.

  -- Metadata
  is_verified        BOOLEAN DEFAULT FALSE,  -- Verified by admin
  created_by         UUID REFERENCES auth.users(id),  -- NULL = system food
  search_vector      TSVECTOR,               -- Full-text search index

  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Full-text search index (Japanese + English)
CREATE INDEX food_items_search_idx ON public.food_items USING GIN(search_vector);
CREATE INDEX food_items_name_idx ON public.food_items (name);
CREATE INDEX food_items_category_idx ON public.food_items (category);

-- Auto-update search vector
CREATE OR REPLACE FUNCTION update_food_search_vector()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.search_vector :=
    to_tsvector('simple', COALESCE(NEW.name, '')) ||
    to_tsvector('simple', COALESCE(NEW.name_en, '')) ||
    to_tsvector('simple', COALESCE(NEW.brand, '')) ||
    to_tsvector('simple', COALESCE(NEW.category, ''));
  RETURN NEW;
END;
$$;

CREATE TRIGGER food_items_search_update
  BEFORE INSERT OR UPDATE ON public.food_items
  FOR EACH ROW EXECUTE FUNCTION update_food_search_vector();

-- ============================================================
-- MEAL LOGS
-- One record per meal session (e.g., "breakfast on 2024-01-15")
-- ============================================================
CREATE TABLE public.meal_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  logged_date DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_type   TEXT NOT NULL
    CHECK (meal_type IN ('breakfast','lunch','dinner','snack')),
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, logged_date, meal_type)
);

CREATE INDEX meal_logs_user_date_idx ON public.meal_logs (user_id, logged_date DESC);

-- ============================================================
-- MEAL ENTRIES
-- Individual food items within a meal log
-- ============================================================
CREATE TABLE public.meal_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_log_id   UUID NOT NULL REFERENCES public.meal_logs(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Either references a food item OR was AI-analyzed
  food_item_id  UUID REFERENCES public.food_items(id),

  -- For AI-analyzed items without a DB match
  custom_food_name TEXT,

  -- Actual serving consumed
  quantity_g    NUMERIC(7,2) NOT NULL,

  -- Calculated at entry time (denormalized for performance)
  calories      NUMERIC(7,2) NOT NULL,
  protein_g     NUMERIC(6,2) NOT NULL DEFAULT 0,
  fat_g         NUMERIC(6,2) NOT NULL DEFAULT 0,
  carbs_g       NUMERIC(6,2) NOT NULL DEFAULT 0,

  -- AI analysis metadata (if this entry came from image analysis)
  ai_analyzed          BOOLEAN DEFAULT FALSE,
  ai_confidence_score  NUMERIC(3,2),        -- 0.0 to 1.0
  ai_image_url         TEXT,                -- Storage URL of analyzed image

  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX meal_entries_meal_log_idx ON public.meal_entries (meal_log_id);
CREATE INDEX meal_entries_user_date_idx ON public.meal_entries (user_id, created_at DESC);

-- ============================================================
-- AI ANALYSIS HISTORY
-- Tracks all Claude API calls for audit and improvement
-- ============================================================
CREATE TABLE public.ai_analysis_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url       TEXT NOT NULL,
  raw_response    JSONB NOT NULL,            -- Full Claude response
  parsed_result   JSONB,                     -- Parsed structured output
  was_confirmed   BOOLEAN DEFAULT FALSE,     -- User confirmed result
  meal_entry_id   UUID REFERENCES public.meal_entries(id),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- BODY WEIGHT LOG
-- Track weight over time for progress monitoring
-- ============================================================
CREATE TABLE public.weight_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  logged_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  weight_kg     NUMERIC(5,1) NOT NULL,
  body_fat_pct  NUMERIC(4,1),
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, logged_date)
);

-- ============================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================

-- Daily nutrition totals per user per date per meal type
-- security_invoker = true so the underlying RLS on meal_entries/meal_logs is enforced
-- (without it the view runs as owner and leaks every user's data).
CREATE VIEW public.daily_nutrition_totals
  WITH (security_invoker = true) AS
SELECT
  me.user_id,
  ml.logged_date,
  ml.meal_type,
  SUM(me.calories)  AS total_calories,
  SUM(me.protein_g) AS total_protein_g,
  SUM(me.fat_g)     AS total_fat_g,
  SUM(me.carbs_g)   AS total_carbs_g,
  COUNT(me.id)      AS entry_count
FROM public.meal_entries me
JOIN public.meal_logs ml ON me.meal_log_id = ml.id
GROUP BY me.user_id, ml.logged_date, ml.meal_type;

-- Full daily summary across all meals
CREATE VIEW public.daily_summary
  WITH (security_invoker = true) AS
SELECT
  user_id,
  logged_date,
  SUM(total_calories)  AS calories,
  SUM(total_protein_g) AS protein_g,
  SUM(total_fat_g)     AS fat_g,
  SUM(total_carbs_g)   AS carbs_g
FROM public.daily_nutrition_totals
GROUP BY user_id, logged_date;
