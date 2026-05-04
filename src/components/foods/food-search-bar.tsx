'use client';

import { Input } from '@/components/ui/input';

interface FoodSearchBarProps {
  value: string;
  onChange: (next: string) => void;
  loading?: boolean;
  placeholder?: string;
  minQueryLength?: number;
}

export function FoodSearchBar({
  value,
  onChange,
  loading = false,
  placeholder = '食品名・カテゴリ・ブランドで検索（例: 鶏胸肉）',
  minQueryLength = 2,
}: FoodSearchBarProps) {
  const showHint = value.trim().length > 0 && value.trim().length < minQueryLength;

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Input
          type="search"
          inputMode="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-11 text-base pr-24"
          aria-label="食品検索"
        />

        <div className="absolute inset-y-0 right-2 flex items-center gap-2 text-xs text-gray-500">
          {loading && (
            <span
              className="inline-block size-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
              aria-label="検索中"
            />
          )}
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="text-gray-400 hover:text-gray-700 px-1"
              aria-label="検索をクリア"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {showHint && (
        <p className="text-xs text-gray-500">
          {minQueryLength}文字以上で検索します
        </p>
      )}
    </div>
  );
}
