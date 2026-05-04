import { MACRO_COLORS } from '@/lib/constants';

interface NutritionBadgeProps {
  type: 'protein' | 'fat' | 'carbs' | 'calories';
  value: number;
  unit?: string;
  size?: 'sm' | 'md';
}

const labels = {
  protein: 'P',
  fat: 'F',
  carbs: 'C',
  calories: 'kcal',
};

const colors = {
  protein: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  fat: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  carbs: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  calories: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
};

export function NutritionBadge({ type, value, unit, size = 'md' }: NutritionBadgeProps) {
  const color = colors[type];
  const label = labels[type];
  const displayUnit = unit ?? (type === 'calories' ? '' : 'g');

  const sizeClasses = size === 'sm'
    ? 'px-2 py-0.5 text-xs'
    : 'px-2.5 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium ${color.bg} ${color.text} ${color.border} ${sizeClasses}`}
    >
      {type !== 'calories' && <span className="font-bold">{label}</span>}
      <span>{value}{displayUnit}</span>
      {type === 'calories' && <span className="text-xs opacity-75">{label}</span>}
    </span>
  );
}
