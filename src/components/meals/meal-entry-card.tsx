'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { NutritionBadge } from '@/components/foods/nutrition-badge';
import type { MealEntryWithFood } from '@/hooks/use-daily-meals';

interface MealEntryCardProps {
  entry: MealEntryWithFood;
  onDeleted?: () => void;
}

export function MealEntryCard({ entry, onDeleted }: MealEntryCardProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name =
    entry.food_item?.name ??
    entry.custom_food_name ??
    (entry.ai_analyzed ? 'AI 分析' : '不明な食品');

  const handleDelete = async () => {
    if (!confirm('この食事を削除しますか？')) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/meals/${entry.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? `削除に失敗しました (HTTP ${res.status})`);
      }
      onDeleted?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '削除に失敗しました');
      setDeleting(false);
    }
  };

  return (
    <Card className="p-3">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <h4 className="font-semibold truncate">{name}</h4>
          <p className="text-xs text-gray-500">
            {entry.quantity_g} {entry.food_item?.serving_unit ?? 'g'}
            {entry.ai_analyzed && (
              <span className="ml-2 text-purple-600">✨ AI 分析</span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="shrink-0 text-gray-400 hover:text-red-600 disabled:opacity-50 px-2 text-sm"
          aria-label="削除"
        >
          {deleting ? '削除中…' : '削除'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <NutritionBadge type="calories" value={Math.round(entry.calories)} size="sm" />
        <NutritionBadge type="protein" value={entry.protein_g} size="sm" />
        <NutritionBadge type="fat" value={entry.fat_g} size="sm" />
        <NutritionBadge type="carbs" value={entry.carbs_g} size="sm" />
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </Card>
  );
}
