import Link from 'next/link';
import { AddMealTabs } from '@/components/meals/add-meal-tabs';
import type { MealType } from '@/hooks/use-daily-meals';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
const MODES = ['search', 'ai', 'dataset'] as const;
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
      <div className="mx-auto max-w-2xl">
        <Link href="/meals" className="mb-4 inline-block text-sm text-blue-600 hover:underline">
          ← 食事記録に戻る
        </Link>

        <header className="mb-6">
          <h1 className="text-3xl font-bold">食事を追加</h1>
          <p className="mt-1 text-sm text-gray-600">
            食品検索、AI栄養推定、GroundingDINO+SAM の食材検出から選べます。
          </p>
        </header>

        <AddMealTabs initialMealType={initialMealType} initialMode={initialMode} />
      </div>
    </div>
  );
}
