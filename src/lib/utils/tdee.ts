// Mifflin-St Jeor 基礎代謝 + 活動係数 + トレーニング目標補正で 1 日推奨カロリーを算出。

import {
  DEFAULT_CARBS_GOAL,
  DEFAULT_FAT_GOAL,
  DEFAULT_PROTEIN_GOAL,
} from '@/lib/constants';

export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';
export type TrainingGoal =
  | 'muscle_gain'
  | 'fat_loss'
  | 'maintenance'
  | 'recomposition';

export interface TDEEInput {
  gender: Gender;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: ActivityLevel;
  training_goal?: TrainingGoal;
}

export interface TDEEResult {
  bmr: number;
  tdee: number;
  recommendedCalories: number;
  recommendedProteinG: number;
  recommendedFatG: number;
  recommendedCarbsG: number;
}

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_DELTA: Record<TrainingGoal, number> = {
  muscle_gain: 300,
  fat_loss: -500,
  maintenance: 0,
  recomposition: -200,
};

// g/kg of body weight per goal — 一般的な筋トレ向けレンジ
const PROTEIN_PER_KG: Record<TrainingGoal, number> = {
  muscle_gain: 2.0,
  fat_loss: 2.2,
  maintenance: 1.8,
  recomposition: 2.2,
};

// 脂質: 総 kcal の % で算出
const FAT_PCT: Record<TrainingGoal, number> = {
  muscle_gain: 0.25,
  fat_loss: 0.3,
  maintenance: 0.27,
  recomposition: 0.27,
};

export function calculateBMR(input: Pick<TDEEInput, 'gender' | 'age' | 'height_cm' | 'weight_kg'>): number {
  const { gender, age, height_cm, weight_kg } = input;
  // Mifflin-St Jeor
  const base = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  if (gender === 'male') return base + 5;
  if (gender === 'female') return base - 161;
  // 'other' → 平均
  return base - 78;
}

export function calculateTDEE(input: TDEEInput): TDEEResult {
  if (
    !Number.isFinite(input.age) ||
    input.age <= 0 ||
    !Number.isFinite(input.height_cm) ||
    input.height_cm <= 0 ||
    !Number.isFinite(input.weight_kg) ||
    input.weight_kg <= 0
  ) {
    return {
      bmr: 0,
      tdee: 0,
      recommendedCalories: 0,
      recommendedProteinG: DEFAULT_PROTEIN_GOAL,
      recommendedFatG: DEFAULT_FAT_GOAL,
      recommendedCarbsG: DEFAULT_CARBS_GOAL,
    };
  }

  const bmr = calculateBMR(input);
  const tdee = bmr * ACTIVITY_MULTIPLIER[input.activity_level];
  const goal = input.training_goal ?? 'maintenance';
  const recommendedCalories = Math.max(1200, Math.round(tdee + GOAL_DELTA[goal]));

  const recommendedProteinG = Math.round(input.weight_kg * PROTEIN_PER_KG[goal]);
  const fatCalories = recommendedCalories * FAT_PCT[goal];
  const recommendedFatG = Math.round(fatCalories / 9);
  const proteinCalories = recommendedProteinG * 4;
  const carbsCalories = Math.max(0, recommendedCalories - proteinCalories - fatCalories);
  const recommendedCarbsG = Math.round(carbsCalories / 4);

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    recommendedCalories,
    recommendedProteinG,
    recommendedFatG,
    recommendedCarbsG,
  };
}

export function calculateAge(birthDateISO: string | null): number {
  if (!birthDateISO) return 0;
  const birth = new Date(birthDateISO);
  if (Number.isNaN(birth.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  return Math.max(0, age);
}
