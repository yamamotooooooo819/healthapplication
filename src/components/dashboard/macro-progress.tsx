'use client';

import { Card } from '@/components/ui/card';
import { MACRO_COLORS } from '@/lib/constants';
import type { MealTotals } from '@/hooks/use-daily-meals';
import type { GoalAchievement } from '@/hooks/use-nutrition-totals';
import type { UserGoals } from '@/hooks/use-user-goals';

interface MacroProgressProps {
  totals: Pick<MealTotals, 'protein_g' | 'fat_g' | 'carbs_g'>;
  goals: UserGoals;
  achievement: GoalAchievement;
}

interface Row {
  key: 'protein' | 'fat' | 'carbs';
  label: string;
  actual: number;
  goal: number;
  pct: number;
  color: string;
}

export function MacroProgress({ totals, goals, achievement }: MacroProgressProps) {
  const rows: Row[] = [
    {
      key: 'protein',
      label: 'タンパク質',
      actual: totals.protein_g,
      goal: goals.protein_g,
      pct: achievement.protein_g,
      color: MACRO_COLORS.protein,
    },
    {
      key: 'fat',
      label: '脂質',
      actual: totals.fat_g,
      goal: goals.fat_g,
      pct: achievement.fat_g,
      color: MACRO_COLORS.fat,
    },
    {
      key: 'carbs',
      label: '炭水化物',
      actual: totals.carbs_g,
      goal: goals.carbs_g,
      pct: achievement.carbs_g,
      color: MACRO_COLORS.carbs,
    },
  ];

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">マクロ達成率</h2>
      <ul className="space-y-3">
        {rows.map((r) => {
          const widthPct = Math.min(100, r.pct);
          const over = r.pct > 100;
          return (
            <li key={r.key}>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-sm font-medium">{r.label}</span>
                <span className="text-xs tabular-nums text-gray-600">
                  {r.actual} / {r.goal} g
                  <span
                    className={`ml-2 font-semibold ${
                      over ? 'text-red-600' : 'text-gray-700'
                    }`}
                  >
                    {r.pct}%
                  </span>
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-gray-100 overflow-hidden"
                role="progressbar"
                aria-valuenow={r.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${r.label} の達成率`}
              >
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: over ? '#ef4444' : r.color,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
