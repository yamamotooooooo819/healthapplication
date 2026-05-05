'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import type { MealEntryWithFood } from '@/hooks/use-daily-meals';
import { getMealTypeInJapanese } from '@/lib/utils/date';

interface RecentMealsProps {
  entries: MealEntryWithFood[];
  loading?: boolean;
}

function timeAgoJa(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffMin = Math.max(0, Math.round((now - then) / 60000));
  if (diffMin < 1) return 'たった今';
  if (diffMin < 60) return `${diffMin} 分前`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} 時間前`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay} 日前`;
}

export function RecentMeals({ entries, loading }: RecentMealsProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-700">最近の記録</h2>
        <Link
          href="/meals"
          className="text-xs text-blue-600 hover:underline"
        >
          すべて見る →
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 rounded bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm text-gray-500 mb-2">まだ本日の記録はありません</p>
          <Link
            href="/meals/add"
            className="inline-block px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
          >
            + 食事を追加
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100">
          {entries.map((e) => {
            const name =
              e.food_item?.name ??
              e.custom_food_name ??
              (e.ai_analyzed ? 'AI 分析' : '不明な食品');
            return (
              <li key={e.id} className="py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-medium truncate">{name}</p>
                  <p className="text-xs text-gray-500 shrink-0 tabular-nums">
                    {Math.round(e.calories)} kcal
                  </p>
                </div>
                <p className="text-xs text-gray-500">
                  {getMealTypeInJapanese(e.meal_type)} ・ {e.quantity_g} g ・{' '}
                  {timeAgoJa(e.created_at)}
                  {e.ai_analyzed && (
                    <span className="ml-2 text-purple-600">✨ AI</span>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
