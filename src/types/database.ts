// Generated from Supabase schema - these are the core types

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  gender: 'male' | 'female' | 'other' | null;
  birth_date: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  body_fat_pct: number | null;
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  goal_calories: number;
  goal_protein_g: number;
  goal_fat_g: number;
  goal_carbs_g: number;
  training_goal: 'muscle_gain' | 'fat_loss' | 'maintenance' | 'recomposition';
  created_at: string;
  updated_at: string;
}

export interface FoodItem {
  id: string;
  name: string;
  name_en: string | null;
  brand: string | null;
  category: string;
  calories_per_100g: number;
  protein_per_100g: number;
  fat_per_100g: number;
  carbs_per_100g: number;
  fiber_per_100g: number | null;
  sugar_per_100g: number | null;
  sodium_mg_per_100g: number | null;
  serving_size_g: number;
  serving_unit: string;
  is_verified: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MealLog {
  id: string;
  user_id: string;
  logged_date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  notes: string | null;
  created_at: string;
}

export interface MealEntry {
  id: string;
  meal_log_id: string;
  user_id: string;
  food_item_id: string | null;
  custom_food_name: string | null;
  quantity_g: number;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  ai_analyzed: boolean;
  ai_confidence_score: number | null;
  ai_image_url: string | null;
  created_at: string;
}

export interface AIAnalysisLog {
  id: string;
  user_id: string;
  image_url: string;
  raw_response: Record<string, unknown>;
  parsed_result: Record<string, unknown> | null;
  was_confirmed: boolean;
  meal_entry_id: string | null;
  created_at: string;
}

export interface WeightLog {
  id: string;
  user_id: string;
  logged_date: string;
  weight_kg: number;
  body_fat_pct: number | null;
  notes: string | null;
  created_at: string;
}

export interface DailyNutritionTotal {
  user_id: string;
  logged_date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carbs_g: number;
  entry_count: number;
}

export interface DailySummary {
  user_id: string;
  logged_date: string;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
}

export interface IngredientDetectionJob {
  id: string;
  user_id: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack' | null;
  source: string;
  detector_name: string;
  detector_version: string | null;
  image_storage_path: string | null;
  image_mime_type: string | null;
  image_byte_size: number | null;
  image_sha256: string | null;
  image_width: number;
  image_height: number;
  raw_result: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface IngredientDetection {
  id: string;
  job_id: string;
  user_id: string;
  label: string;
  corrected_label: string | null;
  confidence: number;
  review_status: 'auto' | 'confirmed' | 'rejected';
  bbox_x: number;
  bbox_y: number;
  bbox_width: number;
  bbox_height: number;
  mask_polygon: Array<{ x: number; y: number }> | null;
  created_at: string;
  updated_at: string;
}
