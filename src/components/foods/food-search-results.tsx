import { FoodItemCard } from '@/components/foods/food-item-card';
import { Skeleton } from '@/components/ui/skeleton';
import type { FoodItem } from '@/types/database';

interface FoodSearchResultsProps {
  query: string;
  results: FoodItem[];
  loading: boolean;
  error: string | null;
  minQueryLength?: number;
}

export function FoodSearchResults({
  query,
  results,
  loading,
  error,
  minQueryLength = 2,
}: FoodSearchResultsProps) {
  const trimmed = query.trim();

  if (error) {
    return (
      <div
        role="alert"
        className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
      >
        {error}
      </div>
    );
  }

  if (loading && results.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    );
  }

  if (trimmed.length < minQueryLength) {
    return (
      <div className="text-center text-gray-500 text-sm py-12">
        検索ワードを入力すると結果が表示されます
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center text-gray-500 text-sm py-12">
        「{trimmed}」に一致する食品は見つかりませんでした
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">{results.length} 件の結果</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {results.map((food) => (
          <FoodItemCard key={food.id} food={food} />
        ))}
      </div>
    </div>
  );
}
