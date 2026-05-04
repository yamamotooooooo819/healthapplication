export interface NutritionInfo {
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g?: number;
  sugar_g?: number;
}

export interface MacroGoal {
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
}

export interface MacroProgress {
  actual: NutritionInfo;
  goal: MacroGoal;
  remaining: NutritionInfo;
  percentageOfGoal: {
    calories: number;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
  };
}

export interface DailyMealEntry {
  id: string;
  meal_log_id: string;
  food_name: string;
  quantity_g: number;
  nutrition: NutritionInfo;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  created_at: string;
}
