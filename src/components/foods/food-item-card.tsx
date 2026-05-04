import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { NutritionBadge } from '@/components/foods/nutrition-badge';
import type { FoodItem } from '@/types/database';

interface FoodItemCardProps {
  food: FoodItem;
}

export function FoodItemCard({ food }: FoodItemCardProps) {
  return (
    <Link
      href={`/foods/${food.id}`}
      className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl"
    >
      <Card className="p-4 hover:shadow-md hover:border-blue-200 transition-all">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-base truncate">{food.name}</h3>
            {food.name_en && (
              <p className="text-xs text-gray-500 truncate">{food.name_en}</p>
            )}
            {food.brand && (
              <p className="text-xs text-gray-500 truncate">{food.brand}</p>
            )}
          </div>
          <span className="shrink-0 px-2 py-0.5 bg-gray-100 rounded text-xs text-gray-700">
            {food.category}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <NutritionBadge
            type="calories"
            value={Math.round(food.calories_per_100g)}
            size="sm"
          />
          <NutritionBadge type="protein" value={food.protein_per_100g} size="sm" />
          <NutritionBadge type="fat" value={food.fat_per_100g} size="sm" />
          <NutritionBadge type="carbs" value={food.carbs_per_100g} size="sm" />
        </div>

        <p className="text-xs text-gray-400 mt-2">100g あたり</p>
      </Card>
    </Link>
  );
}
