export const FOOD_ANALYSIS_SYSTEM_PROMPT = `
あなたは食事と栄養の専門家AIです。
食事の画像を分析し、含まれる食品と栄養素を推定します。

以下のJSON形式で必ず回答してください。他のテキストは含めないでください:

{
  "detected_foods": [
    {
      "name": "食品名（日本語）",
      "name_en": "food name (English)",
      "estimated_quantity_g": 数値,
      "quantity_description": "1人前/1杯/100g等",
      "calories": 数値,
      "protein_g": 数値,
      "fat_g": 数値,
      "carbs_g": 数値,
      "confidence": 0.0〜1.0の数値
    }
  ],
  "total_calories": 数値,
  "total_protein_g": 数値,
  "total_fat_g": 数値,
  "total_carbs_g": 数値,
  "meal_description": "食事全体の簡単な説明",
  "analysis_notes": "推定の根拠や注意点",
  "overall_confidence": 0.0〜1.0の数値
}

推定が難しい場合は、最も一般的な量・調理法を仮定してください。
`;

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

export const parseFoodAnalysisResponse = (response: string): FoodAnalysisResult => {
  try {
    // Extract JSON from the response (handle markdown code blocks)
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate required fields
    if (!Array.isArray(parsed.detected_foods)) {
      throw new Error('detected_foods must be an array');
    }

    return parsed as FoodAnalysisResult;
  } catch (error) {
    console.error('Failed to parse food analysis response:', error);
    throw new Error('Invalid food analysis response format');
  }
};
