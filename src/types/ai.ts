export interface FoodAnalysisRequest {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  mealContext?: string;
}

export interface DetectedFood {
  name: string;
  name_en: string;
  estimated_quantity_g: number;
  quantity_description: string;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  confidence: number;
}

export interface FoodAnalysisResult {
  detected_foods: DetectedFood[];
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carbs_g: number;
  meal_description: string;
  analysis_notes: string;
  overall_confidence: number;
}

export interface FoodAnalysisResponse {
  success: boolean;
  result?: FoodAnalysisResult;
  error?: string;
}
