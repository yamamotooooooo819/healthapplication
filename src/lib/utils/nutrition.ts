export const calculateNutritionFromFoodItem = (
  caloriesPer100g: number,
  proteinPer100g: number,
  fatPer100g: number,
  carbsPer100g: number,
  quantityG: number
) => {
  const factor = quantityG / 100;
  return {
    calories: Math.round(caloriesPer100g * factor),
    protein_g: Math.round(proteinPer100g * factor * 10) / 10,
    fat_g: Math.round(fatPer100g * factor * 10) / 10,
    carbs_g: Math.round(carbsPer100g * factor * 10) / 10,
  };
};

export const calculateMacroPercentages = (
  protein_g: number,
  fat_g: number,
  carbs_g: number
) => {
  const proteinCals = protein_g * 4;
  const fatCals = fat_g * 9;
  const carbsCals = carbs_g * 4;
  const totalCals = proteinCals + fatCals + carbsCals;

  if (totalCals === 0) {
    return { protein: 0, fat: 0, carbs: 0 };
  }

  return {
    protein: Math.round((proteinCals / totalCals) * 100),
    fat: Math.round((fatCals / totalCals) * 100),
    carbs: Math.round((carbsCals / totalCals) * 100),
  };
};

export const isMetGoal = (actual: number, goal: number, tolerance = 0.1) => {
  const tolerance_amount = goal * tolerance;
  return actual >= goal - tolerance_amount && actual <= goal + tolerance_amount;
};
