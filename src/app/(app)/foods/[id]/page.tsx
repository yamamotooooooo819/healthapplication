import { createServerSupabaseClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { NutritionBadge } from '@/components/foods/nutrition-badge';
import { calculateMacroPercentages } from '@/lib/utils/nutrition';

export default async function FoodDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createServerSupabaseClient();
  const { data: food, error } = await supabase
    .from('food_items')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !food) notFound();

  const macroPct = calculateMacroPercentages(
    food.protein_per_100g,
    food.fat_per_100g,
    food.carbs_per_100g
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/foods"
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          ← 食品検索に戻る
        </Link>

        <Card className="p-6">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold">{food.name}</h1>
              {food.name_en && (
                <p className="text-sm text-gray-600">{food.name_en}</p>
              )}
              {food.brand && (
                <p className="text-sm text-gray-500">{food.brand}</p>
              )}
            </div>
            <span className="shrink-0 px-2 py-1 bg-gray-100 rounded text-xs text-gray-700">
              {food.category}
            </span>
          </div>

          {food.is_verified && (
            <p className="text-xs text-green-600 mb-4">✓ 検証済み</p>
          )}

          <section className="mt-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">
              100g あたりの栄養成分
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <NutritionBadge
                type="calories"
                value={Math.round(food.calories_per_100g)}
              />
              <NutritionBadge type="protein" value={food.protein_per_100g} />
              <NutritionBadge type="fat" value={food.fat_per_100g} />
              <NutritionBadge type="carbs" value={food.carbs_per_100g} />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 bg-blue-50 rounded">
                <p className="text-blue-700 font-semibold">P {macroPct.protein}%</p>
              </div>
              <div className="p-2 bg-amber-50 rounded">
                <p className="text-amber-700 font-semibold">F {macroPct.fat}%</p>
              </div>
              <div className="p-2 bg-green-50 rounded">
                <p className="text-green-700 font-semibold">C {macroPct.carbs}%</p>
              </div>
            </div>
          </section>

          {(food.fiber_per_100g != null ||
            food.sugar_per_100g != null ||
            food.sodium_mg_per_100g != null) && (
            <section className="mt-6">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">
                その他の栄養素（100g あたり）
              </h2>
              <dl className="space-y-1 text-sm">
                {food.fiber_per_100g != null && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <dt className="text-gray-600">食物繊維</dt>
                    <dd>{food.fiber_per_100g} g</dd>
                  </div>
                )}
                {food.sugar_per_100g != null && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <dt className="text-gray-600">糖質</dt>
                    <dd>{food.sugar_per_100g} g</dd>
                  </div>
                )}
                {food.sodium_mg_per_100g != null && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <dt className="text-gray-600">ナトリウム</dt>
                    <dd>{food.sodium_mg_per_100g} mg</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          <section className="mt-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-2">
              標準的な1食分
            </h2>
            <p className="text-sm text-gray-700">
              {food.serving_size_g} {food.serving_unit}
            </p>
          </section>
        </Card>
      </div>
    </div>
  );
}
