import Link from 'next/link';
import { AddMealTabs } from '@/components/meals/add-meal-tabs';
import type { MealType } from '@/hooks/use-daily-meals';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
const MODES = ['search', 'ai'] as const;
type Mode = (typeof MODES)[number];

export default async function AddMealPage({
  searchParams,
}: {
  searchParams: Promise<{ meal_type?: string; mode?: string }>;
}) {
  const { meal_type, mode } = await searchParams;
  const initialMealType = (MEAL_TYPES as readonly string[]).includes(meal_type ?? '')
    ? (meal_type as MealType)
    : 'breakfast';
  const initialMode = (MODES as readonly string[]).includes(mode ?? '')
    ? (mode as Mode)
    : 'search';

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/meals"
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          ← 食事記録に戻る
        </Link>

        <header className="mb-6">
          <h1 className="text-3xl font-bold">食事を追加</h1>
          <p className="text-gray-600 text-sm mt-1">
            検索 または AI 画像分析で本日の記録に追加します
          </p>
        </header>

        <AddMealTabs initialMealType={initialMealType} initialMode={initialMode} />
      </div>
    </div>
  );
}
