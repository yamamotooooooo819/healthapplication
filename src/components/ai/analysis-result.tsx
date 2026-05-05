'use client';

import { Card } from '@/components/ui/card';
import { NutritionBadge } from '@/components/foods/nutrition-badge';
import type { FoodAnalysisResult } from '@/types/ai';

interface AnalysisResultProps {
  result: FoodAnalysisResult;
}

function confidenceBadge(c: number) {
  const pct = Math.round(c * 100);
  if (c >= 0.75) {
    return { label: `信頼度 ${pct}%`, className: 'bg-emerald-100 text-emerald-700' };
  }
  if (c >= 0.5) {
    return { label: `信頼度 ${pct}%`, className: 'bg-amber-100 text-amber-700' };
  }
  return { label: `信頼度 ${pct}%`, className: 'bg-red-100 text-red-700' };
}

export function AnalysisResult({ result }: AnalysisResultProps) {
  const overall = confidenceBadge(result.overall_confidence);

  return (
    <Card className="p-4 space-y-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{result.meal_description || '分析結果'}</h3>
          {result.analysis_notes && (
            <p className="text-xs text-gray-500 mt-0.5">{result.analysis_notes}</p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${overall.className}`}>
          ✨ {overall.label}
        </span>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <NutritionBadge type="calories" value={Math.round(result.total_calories)} size="sm" />
        <NutritionBadge type="protein" value={Math.round(result.total_protein_g * 10) / 10} size="sm" />
        <NutritionBadge type="fat" value={Math.round(result.total_fat_g * 10) / 10} size="sm" />
        <NutritionBadge type="carbs" value={Math.round(result.total_carbs_g * 10) / 10} size="sm" />
      </div>

      <ul className="divide-y divide-gray-100 rounded-md border border-gray-200">
        {result.detected_foods.map((food, i) => {
          const conf = confidenceBadge(food.confidence);
          return (
            <li key={`${food.name}-${i}`} className="px-3 py-2">
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="min-w-0">
                  <p className="font-medium truncate">{food.name}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {food.quantity_description} ・ 約 {Math.round(food.estimated_quantity_g)} g
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${conf.className}`}>
                  {conf.label}
                </span>
              </div>
              <p className="text-xs text-gray-600">
                {Math.round(food.calories)} kcal ・ P {food.protein_g} / F {food.fat_g} / C {food.carbs_g}
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
