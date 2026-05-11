'use client';

import { useState } from 'react';
import { AIAnalyzeFlow } from '@/components/ai/ai-analyze-flow';
import { IngredientDetectionFlow } from '@/components/ai/ingredient-detection-flow';
import { AddMealForm } from '@/components/meals/add-meal-form';
import { MealTypeSelector } from '@/components/meals/meal-type-selector';
import type { MealType } from '@/hooks/use-daily-meals';

type Mode = 'search' | 'ai' | 'dataset';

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
        <h2 className="mb-2 text-sm font-semibold text-gray-700">1. 食事タイプ</h2>
        <MealTypeSelector value={mealType} onChange={setMealType} />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-gray-700">2. 追加方法</h2>
        <div
          role="tablist"
          aria-label="追加方法"
          className="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1"
        >
          <ModeButton active={mode === 'search'} onClick={() => setMode('search')}>
            検索して追加
          </ModeButton>
          <ModeButton active={mode === 'ai'} onClick={() => setMode('ai')}>
            AI栄養推定
          </ModeButton>
          <ModeButton active={mode === 'dataset'} onClick={() => setMode('dataset')}>
            DINO+SAM検出
          </ModeButton>
        </div>
      </section>

      <section
        aria-label={
          mode === 'search'
            ? '食品検索'
            : mode === 'ai'
              ? 'AI栄養推定'
              : 'GroundingDINOとSAMによる食材検出'
        }
      >
        {mode === 'search' && <AddMealForm mealType={mealType} />}
        {mode === 'ai' && <AIAnalyzeFlow mealType={mealType} />}
        {mode === 'dataset' && <IngredientDetectionFlow mealType={mealType} />}
      </section>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={[
        'rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
        active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
