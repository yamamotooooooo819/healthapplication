-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_logs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_analysis_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weight_logs  ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only read/write their own profile
CREATE POLICY "profiles_own_data" ON public.profiles
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Food items: everyone can read; users can add their own custom items
CREATE POLICY "food_items_read_all" ON public.food_items
  FOR SELECT USING (TRUE);

CREATE POLICY "food_items_insert_own" ON public.food_items
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "food_items_update_own" ON public.food_items
  FOR UPDATE USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

-- Meal logs: users can only access their own
CREATE POLICY "meal_logs_own_data" ON public.meal_logs
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "meal_logs_insert" ON public.meal_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Meal entries: users can only access their own
CREATE POLICY "meal_entries_own_data" ON public.meal_entries
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "meal_entries_insert" ON public.meal_entries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- AI logs: users can only access their own
CREATE POLICY "ai_logs_own_data" ON public.ai_analysis_logs
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "ai_logs_insert" ON public.ai_analysis_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Weight logs: users can only access their own
CREATE POLICY "weight_logs_own_data" ON public.weight_logs
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "weight_logs_insert" ON public.weight_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
