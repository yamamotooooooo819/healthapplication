'use client';

import Link from 'next/link';
import { MealEntryCard } from '@/components/meals/meal-entry-card';
import type { MealEntryWithFood, MealType } from '@/hooks/use-daily-meals';

interface MealListProps {
  mealType: MealType;
  entries: MealEntryWithFood[];
  loading?: boolean;
  onChanged?: () => void;
}

export function MealList({ mealType, entries, loading, onChanged }: MealListProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        <div className="h-20 rounded-md bg-gray-100 animate-pulse" />
        <div className="h-20 rounded-md bg-gray-100 animate-pulse" />
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-8 border border-dashed border-gray-300 rounded-lg">
        <p className="text-sm text-gray-500 mb-3">まだ記録がありません</p>
        <Link
          href={`/meals/add?meal_type=${mealType}`}
          className="inline-block px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
        >
          + 食事を追加
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => (
        <MealEntryCard key={entry.id} entry={entry} onDeleted={onChanged} />
      ))}
    </div>
  );
}
