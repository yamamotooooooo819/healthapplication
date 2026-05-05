'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NutritionBadge } from '@/components/foods/nutrition-badge';
import { ServingSizeInput } from '@/components/meals/serving-size-input';
import type { MealType } from '@/hooks/use-daily-meals';
import type { DetectedFood, FoodAnalysisResult } from '@/types/ai';

export interface ConfirmEntryDraft {
  custom_food_name: string;
  quantity_g: number;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  ai_confidence_score: number;
}

interface ConfirmAnalysisProps {
  result: FoodAnalysisResult;
  mealType: MealType;
  onCancel: () => void;
  onConfirm: (entries: ConfirmEntryDraft[]) => Promise<void> | void;
  submitting?: boolean;
  errorMessage?: string | null;
}

interface RowState {
  enabled: boolean;
  quantity: number;
}

function confidenceClassName(c: number) {
  if (c >= 0.75) return 'border-emerald-300 bg-emerald-50/50';
  if (c >= 0.5) return 'border-amber-300 bg-amber-50/50';
  return 'border-red-300 bg-red-50/50';
}

function scaleNutrition(food: DetectedFood, quantity: number) {
  const ratio = food.estimated_quantity_g > 0 ? quantity / food.estimated_quantity_g : 1;
  return {
    calories: Math.round(food.calories * ratio),
    protein_g: Math.round(food.protein_g * ratio * 10) / 10,
    fat_g: Math.round(food.fat_g * ratio * 10) / 10,
    carbs_g: Math.round(food.carbs_g * ratio * 10) / 10,
  };
}

export function ConfirmAnalysis({
  result,
  onCancel,
  onConfirm,
  submitting = false,
  errorMessage,
}: ConfirmAnalysisProps) {
  const [rows, setRows] = useState<RowState[]>(() =>
    result.detected_foods.map((f) => ({
      enabled: true,
      quantity: Math.max(1, Math.round(f.estimated_quantity_g)),
    }))
  );

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, row, i) => {
        if (!row.enabled) return acc;
        const n = scaleNutrition(result.detected_foods[i], row.quantity);
        return {
          calories: acc.calories + n.calories,
          protein_g: Math.round((acc.protein_g + n.protein_g) * 10) / 10,
          fat_g: Math.round((acc.fat_g + n.fat_g) * 10) / 10,
          carbs_g: Math.round((acc.carbs_g + n.carbs_g) * 10) / 10,
        };
      },
      { calories: 0, protein_g: 0, fat_g: 0, carbs_g: 0 }
    );
  }, [rows, result.detected_foods]);

  const handleChange = (idx: number, patch: Partial<RowState>) => {
    setRows((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleConfirm = async () => {
    const entries: ConfirmEntryDraft[] = rows.flatMap((row, i) => {
      if (!row.enabled) return [];
      const food = result.detected_foods[i];
      const nutrition = scaleNutrition(food, row.quantity);
      return [
        {
          custom_food_name: food.name,
          quantity_g: row.quantity,
          ...nutrition,
          ai_confidence_score: food.confidence,
        },
      ];
    });
    if (entries.length === 0) return;
    await onConfirm(entries);
  };

  const enabledCount = rows.filter((r) => r.enabled).length;

  return (
    <Card className="p-4 space-y-4">
      <header>
        <h3 className="font-semibold">記録する食品を確認</h3>
        <p className="text-xs text-gray-500 mt-0.5">
          量を調整して、不要な行はチェックを外してください
        </p>
      </header>

      <ul className="space-y-2">
        {result.detected_foods.map((food, i) => {
          const row = rows[i];
          const n = scaleNutrition(food, row.quantity);
          return (
            <li
              key={`${food.name}-${i}`}
              className={`rounded-md border p-3 ${
                row.enabled ? confidenceClassName(food.confidence) : 'border-gray-200 bg-gray-50 opacity-60'
              }`}
            >
              <label className="flex items-start gap-2 mb-2">
                <input
                  type="checkbox"
                  checked={row.enabled}
                  onChange={(e) => handleChange(i, { enabled: e.target.checked })}
                  disabled={submitting}
                  className="mt-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{food.name}</p>
                  <p className="text-xs text-gray-500">
                    {food.quantity_description} ・ 信頼度 {Math.round(food.confidence * 100)}%
                  </p>
                </div>
              </label>

              {row.enabled && (
                <>
                  <ServingSizeInput
                    value={row.quantity}
                    onChange={(q) => handleChange(i, { quantity: q })}
                    unit="g"
                    step={10}
                    disabled={submitting}
                  />
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    <NutritionBadge type="calories" value={n.calories} size="sm" />
                    <NutritionBadge type="protein" value={n.protein_g} size="sm" />
                    <NutritionBadge type="fat" value={n.fat_g} size="sm" />
                    <NutritionBadge type="carbs" value={n.carbs_g} size="sm" />
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="rounded-md bg-gray-50 p-3">
        <p className="text-xs text-gray-500 mb-2">合計（{enabledCount} 件）</p>
        <div className="grid grid-cols-4 gap-1.5">
          <NutritionBadge type="calories" value={totals.calories} size="sm" />
          <NutritionBadge type="protein" value={totals.protein_g} size="sm" />
          <NutritionBadge type="fat" value={totals.fat_g} size="sm" />
          <NutritionBadge type="carbs" value={totals.carbs_g} size="sm" />
        </div>
      </div>

      {errorMessage && (
        <p role="alert" className="text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={submitting}
          className="flex-1"
        >
          やり直す
        </Button>
        <Button
          type="button"
          onClick={handleConfirm}
          disabled={submitting || enabledCount === 0}
          className="flex-1 bg-blue-600 hover:bg-blue-700"
        >
          {submitting ? '保存中…' : `${enabledCount} 件を記録`}
        </Button>
      </div>
    </Card>
  );
}
