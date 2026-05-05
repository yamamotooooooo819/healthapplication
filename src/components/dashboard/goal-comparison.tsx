'use client';

import { Card } from '@/components/ui/card';
import type { MealTotals } from '@/hooks/use-daily-meals';
import type { UserGoals } from '@/hooks/use-user-goals';

interface GoalComparisonProps {
  totals: MealTotals;
  goals: UserGoals;
  remaining: MealTotals;
}

interface Row {
  label: string;
  actual: number;
  goal: number;
  remaining: number;
  unit: string;
}

export function GoalComparison({ totals, goals, remaining }: GoalComparisonProps) {
  const rows: Row[] = [
    { label: 'カロリー', actual: Math.round(totals.calories), goal: goals.calories, remaining: Math.round(remaining.calories), unit: 'kcal' },
    { label: 'タンパク質', actual: totals.protein_g, goal: goals.protein_g, remaining: remaining.protein_g, unit: 'g' },
    { label: '脂質', actual: totals.fat_g, goal: goals.fat_g, remaining: remaining.fat_g, unit: 'g' },
    { label: '炭水化物', actual: totals.carbs_g, goal: goals.carbs_g, remaining: remaining.carbs_g, unit: 'g' },
  ];

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">目標 vs 実績</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b">
              <th className="py-2 pr-2 font-medium">項目</th>
              <th className="py-2 px-2 text-right font-medium">実績</th>
              <th className="py-2 px-2 text-right font-medium">目標</th>
              <th className="py-2 pl-2 text-right font-medium">残り</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const reached = r.remaining === 0 && r.actual >= r.goal;
              return (
                <tr key={r.label} className="border-b last:border-0">
                  <td className="py-2 pr-2 font-medium">{r.label}</td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {r.actual} <span className="text-xs text-gray-500">{r.unit}</span>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums text-gray-600">
                    {r.goal} <span className="text-xs text-gray-500">{r.unit}</span>
                  </td>
                  <td
                    className={`py-2 pl-2 text-right tabular-nums font-medium ${
                      reached ? 'text-emerald-600' : 'text-gray-700'
                    }`}
                  >
                    {reached ? '達成' : `${r.remaining} ${r.unit}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
