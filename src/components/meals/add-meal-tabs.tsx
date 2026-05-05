'use client';

import { useState } from 'react';
import { AddMealForm } from '@/components/meals/add-meal-form';
import { MealTypeSelector } from '@/components/meals/meal-type-selector';
import { AIAnalyzeFlow } from '@/components/ai/ai-analyze-flow';
import type { MealType } from '@/hooks/use-daily-meals';

type Mode = 'search' | 'ai';

interface AddMealTabsProps {
  initialMealType?: MealType;
  initialMode?: Mode;
}

export function AddMealTabs({
  initialMealType = 'breakfast',
  initialMode = 'search',
}: AddMealTabsProps) {
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [mode, setMode] = useState<Mode>(initialMode);

  return (
    <div className="space-y-5">
      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-2">1. 食事タイプ</h2>
        <MealTypeSelector value={mealType} onChange={setMealType} />
      </section>

      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-2">2. 入力方法</h2>
        <div
          role="tablist"
          aria-label="入力方法"
          className="grid grid-cols-2 gap-1 bg-gray-100 rounded-lg p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'search'}
            onClick={() => setMode('search')}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              mode === 'search'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            🔍 検索して追加
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'ai'}
            onClick={() => setMode('ai')}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
              mode === 'ai'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            ✨ AI 画像分析
          </button>
        </div>
      </section>

      <section aria-label={mode === 'search' ? '食品検索' : 'AI 画像分析'}>
        {mode === 'search' ? (
          <AddMealForm mealType={mealType} />
        ) : (
          <AIAnalyzeFlow mealType={mealType} />
        )}
      </section>
    </div>
  );
}
