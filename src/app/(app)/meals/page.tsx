'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { NutritionBadge } from '@/components/foods/nutrition-badge';
import { MealTypeSelector } from '@/components/meals/meal-type-selector';
import { MealList } from '@/components/meals/meal-list';
import { useDailyMeals, type MealType } from '@/hooks/use-daily-meals';
import { formatJapaneseDateShort, getMealTypeInJapanese } from '@/lib/utils/date';

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function MealsPage() {
  const today = useMemo(() => localTodayISO(), []);
  const [mealType, setMealType] = useState<MealType>('breakfast');

  const { byMealType, totals, totalsByMealType, loading, error, refetch } =
    useDailyMeals(today);

  const counts = MEAL_ORDER.reduce<Record<MealType, number>>(
    (acc, m) => {
      acc[m] = byMealType[m].length;
      return acc;
    },
    { breakfast: 0, lunch: 0, dinner: 0, snack: 0 }
  );

  const sectionTotals = totalsByMealType[mealType];

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/dashboard"
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          ← ダッシュボードに戻る
        </Link>

        <header className="flex items-end justify-between mb-6 gap-3">
          <div>
            <h1 className="text-3xl font-bold">食事記録</h1>
            <p className="text-gray-600 text-sm mt-1">
              {formatJapaneseDateShort(today)}
            </p>
          </div>
          <Link
            href={`/meals/add?meal_type=${mealType}`}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
          >
            + 食事を追加
          </Link>
        </header>

        <Card className="p-4 mb-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">本日の合計</h2>
          <div className="flex flex-wrap gap-2">
            <NutritionBadge type="calories" value={Math.round(totals.calories)} />
            <NutritionBadge
              type="protein"
              value={Math.round(totals.protein_g * 10) / 10}
            />
            <NutritionBadge
              type="fat"
              value={Math.round(totals.fat_g * 10) / 10}
            />
            <NutritionBadge
              type="carbs"
              value={Math.round(totals.carbs_g * 10) / 10}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">{totals.count} 件の記録</p>
        </Card>

        <div className="mb-4">
          <MealTypeSelector
            value={mealType}
            onChange={setMealType}
            counts={counts}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <section aria-label={`${getMealTypeInJapanese(mealType)} の記録`}>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-base font-semibold">
              {getMealTypeInJapanese(mealType)}
            </h2>
            {sectionTotals.count > 0 && (
              <p className="text-xs text-gray-500">
                {Math.round(sectionTotals.calories)} kcal ・ P{' '}
                {Math.round(sectionTotals.protein_g * 10) / 10} g
              </p>
            )}
          </div>

          <MealList
            mealType={mealType}
            entries={byMealType[mealType]}
            loading={loading}
            onChanged={refetch}
          />
        </section>
      </div>
    </div>
  );
}

function localTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
