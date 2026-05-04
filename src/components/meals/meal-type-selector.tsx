'use client';

import { MEAL_TYPES } from '@/lib/constants';
import type { MealType } from '@/hooks/use-daily-meals';

interface MealTypeSelectorProps {
  value: MealType;
  onChange: (next: MealType) => void;
  counts?: Partial<Record<MealType, number>>;
}

export function MealTypeSelector({ value, onChange, counts }: MealTypeSelectorProps) {
  return (
    <div
      role="tablist"
      aria-label="食事タイプ"
      className="grid grid-cols-4 gap-1 bg-gray-100 rounded-lg p-1"
    >
      {MEAL_TYPES.map((m) => {
        const isActive = value === m.value;
        const count = counts?.[m.value as MealType];
        return (
          <button
            key={m.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(m.value as MealType)}
            className={`relative px-2 py-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isActive
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {m.label}
            {count !== undefined && count > 0 && (
              <span
                className={`ml-1 inline-block min-w-5 px-1 rounded-full text-[10px] leading-4 ${
                  isActive ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-700'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
