import Link from 'next/link';
import { AddMealForm } from '@/components/meals/add-meal-form';
import type { MealType } from '@/hooks/use-daily-meals';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

export default async function AddMealPage({
  searchParams,
}: {
  searchParams: Promise<{ meal_type?: string }>;
}) {
  const { meal_type } = await searchParams;
  const initial = (MEAL_TYPES as readonly string[]).includes(meal_type ?? '')
    ? (meal_type as MealType)
    : 'breakfast';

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
            食品を選んで量を指定し、本日の記録に追加します
          </p>
        </header>

        <AddMealForm initialMealType={initial} />
      </div>
    </div>
  );
}
