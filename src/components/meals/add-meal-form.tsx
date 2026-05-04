'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FoodSearchBar } from '@/components/foods/food-search-bar';
import { NutritionBadge } from '@/components/foods/nutrition-badge';
import { MealTypeSelector } from '@/components/meals/meal-type-selector';
import { ServingSizeInput } from '@/components/meals/serving-size-input';
import { useFoodSearch } from '@/hooks/use-food-search';
import type { MealType } from '@/hooks/use-daily-meals';
import { calculateNutritionFromFoodItem } from '@/lib/utils/nutrition';
import type { FoodItem } from '@/types/database';

interface AddMealFormProps {
  initialMealType?: MealType;
}

export function AddMealForm({ initialMealType = 'breakfast' }: AddMealFormProps) {
  const router = useRouter();
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [selected, setSelected] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState<number>(100);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { query, setQuery, results, loading, error: searchError, isStale } =
    useFoodSearch();

  const preview = useMemo(() => {
    if (!selected) return null;
    return calculateNutritionFromFoodItem(
      selected.calories_per_100g,
      selected.protein_per_100g,
      selected.fat_per_100g,
      selected.carbs_per_100g,
      quantity
    );
  }, [selected, quantity]);

  const handleSelectFood = (food: FoodItem) => {
    setSelected(food);
    setQuantity(Math.round(food.serving_size_g));
    setError(null);
  };

  const handleSubmit = async () => {
    if (!selected) {
      setError('食品を選択してください');
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError('数量を入力してください');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          food_item_id: selected.id,
          quantity_g: quantity,
          meal_type: mealType,
          logged_date: localTodayISO(),
        }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? `保存に失敗しました (HTTP ${res.status})`);
      }
      router.push('/meals');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '保存に失敗しました');
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-2">1. 食事タイプ</h2>
        <MealTypeSelector value={mealType} onChange={setMealType} />
      </section>

      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-2">2. 食品を検索</h2>
        <FoodSearchBar
          value={query}
          onChange={(v) => {
            setQuery(v);
            if (!v) setSelected(null);
          }}
          loading={loading || isStale}
        />

        {searchError && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {searchError}
          </p>
        )}

        {!selected && results.length > 0 && (
          <ul className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100">
            {results.map((food) => (
              <li key={food.id}>
                <button
                  type="button"
                  onClick={() => handleSelectFood(food)}
                  className="w-full text-left px-3 py-2 hover:bg-blue-50 focus-visible:outline-none focus-visible:bg-blue-50"
                >
                  <p className="font-medium">{food.name}</p>
                  <p className="text-xs text-gray-500">
                    {food.category} ・ {Math.round(food.calories_per_100g)} kcal /100g
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <section>
          <h2 className="text-sm font-semibold text-gray-700 mb-2">3. 量と栄養</h2>
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="min-w-0">
                <p className="font-semibold truncate">{selected.name}</p>
                <p className="text-xs text-gray-500 truncate">{selected.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs text-gray-500 hover:text-gray-900"
              >
                変更
              </button>
            </div>

            <ServingSizeInput
              value={quantity}
              onChange={setQuantity}
              unit={selected.serving_unit ?? 'g'}
              step={10}
              disabled={submitting}
            />

            {preview && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <NutritionBadge type="calories" value={preview.calories} size="sm" />
                <NutritionBadge type="protein" value={preview.protein_g} size="sm" />
                <NutritionBadge type="fat" value={preview.fat_g} size="sm" />
                <NutritionBadge type="carbs" value={preview.carbs_g} size="sm" />
              </div>
            )}
          </Card>
        </section>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <Button
        type="button"
        onClick={handleSubmit}
        disabled={submitting || !selected}
        className="w-full bg-blue-600 hover:bg-blue-700 h-11"
      >
        {submitting ? '保存中…' : '食事を追加'}
      </Button>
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
