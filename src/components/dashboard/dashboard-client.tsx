'use client';

import { DailySummaryCard } from '@/components/dashboard/daily-summary-card';
import { PFCChart } from '@/components/dashboard/pfc-chart';
import { MacroProgress } from '@/components/dashboard/macro-progress';
import { GoalComparison } from '@/components/dashboard/goal-comparison';
import { RecentMeals } from '@/components/dashboard/recent-meals';
import { useNutritionTotals } from '@/hooks/use-nutrition-totals';
import { useUserGoals, type UserGoals } from '@/hooks/use-user-goals';

interface DashboardClientProps {
  loggedDate: string;
  initialGoals: UserGoals;
}

export function DashboardClient({ loggedDate, initialGoals }: DashboardClientProps) {
  const { goals } = useUserGoals(initialGoals);
  const { totals, achievement, remaining, recentEntries, loading, error } =
    useNutritionTotals(loggedDate, goals);

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DailySummaryCard
          caloriesActual={totals.calories}
          caloriesGoal={goals.calories}
          caloriesRemaining={remaining.calories}
          achievementPct={achievement.calories}
          loading={loading}
        />

        <PFCChart
          protein_g={totals.protein_g}
          fat_g={totals.fat_g}
          carbs_g={totals.carbs_g}
          totalCalories={totals.calories}
        />
      </div>

      <MacroProgress totals={totals} goals={goals} achievement={achievement} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <GoalComparison totals={totals} goals={goals} remaining={remaining} />
        <RecentMeals entries={recentEntries} loading={loading} />
      </div>
    </div>
  );
}
