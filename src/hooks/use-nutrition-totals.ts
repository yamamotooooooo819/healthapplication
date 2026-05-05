'use client';

import { useMemo } from 'react';
import { useDailyMeals, type MealEntryWithFood, type MealTotals, type MealType } from '@/hooks/use-daily-meals';
import { calculateMacroPercentages } from '@/lib/utils/nutrition';
import type { UserGoals } from '@/hooks/use-user-goals';

export interface MacroPercentages {
  protein: number;
  fat: number;
  carbs: number;
}

export interface GoalAchievement {
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
}

export interface NutritionTotalsResult {
  totals: MealTotals;
  byMealType: Record<MealType, MealEntryWithFood[]>;
  totalsByMealType: Record<MealType, MealTotals>;
  macroPercents: MacroPercentages;
  achievement: GoalAchievement;
  remaining: MealTotals;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  recentEntries: MealEntryWithFood[];
}

const MAX_PCT = 200;

function clampAchievement(actual: number, goal: number): number {
  if (!Number.isFinite(goal) || goal <= 0) return 0;
  return Math.min(MAX_PCT, Math.round((actual / goal) * 100));
}

export function useNutritionTotals(
  loggedDate: string,
  goals: UserGoals
): NutritionTotalsResult {
  const { entries, byMealType, totals, totalsByMealType, loading, error, refetch } =
    useDailyMeals(loggedDate);

  const macroPercents = useMemo(
    () => calculateMacroPercentages(totals.protein_g, totals.fat_g, totals.carbs_g),
    [totals.protein_g, totals.fat_g, totals.carbs_g]
  );

  const achievement = useMemo<GoalAchievement>(
    () => ({
      calories: clampAchievement(totals.calories, goals.calories),
      protein_g: clampAchievement(totals.protein_g, goals.protein_g),
      fat_g: clampAchievement(totals.fat_g, goals.fat_g),
      carbs_g: clampAchievement(totals.carbs_g, goals.carbs_g),
    }),
    [totals, goals]
  );

  const remaining = useMemo<MealTotals>(
    () => ({
      calories: Math.max(0, goals.calories - totals.calories),
      protein_g: Math.max(0, Math.round((goals.protein_g - totals.protein_g) * 10) / 10),
      fat_g: Math.max(0, Math.round((goals.fat_g - totals.fat_g) * 10) / 10),
      carbs_g: Math.max(0, Math.round((goals.carbs_g - totals.carbs_g) * 10) / 10),
      count: 0,
    }),
    [totals, goals]
  );

  const recentEntries = useMemo(
    () =>
      [...entries]
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, 5),
    [entries]
  );

  return {
    totals,
    byMealType,
    totalsByMealType,
    macroPercents,
    achievement,
    remaining,
    loading,
    error,
    refetch,
    recentEntries,
  };
}
