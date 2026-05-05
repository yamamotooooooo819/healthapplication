'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ImageUploadZone } from '@/components/ai/image-upload-zone';
import { AnalysisLoading } from '@/components/ai/analysis-loading';
import { ConfirmAnalysis, type ConfirmEntryDraft } from '@/components/ai/confirm-analysis';
import { useAIAnalysis } from '@/hooks/use-ai-analysis';
import type { MealType } from '@/hooks/use-daily-meals';

interface AIAnalyzeFlowProps {
  mealType: MealType;
}

export function AIAnalyzeFlow({ mealType }: AIAnalyzeFlowProps) {
  const router = useRouter();
  const { status, result, error, analyze, retry, reset, isWorking } = useAIAnalysis();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSelect = (file: File) => {
    setSubmitError(null);
    analyze(file);
  };

  const handleConfirm = async (entries: ConfirmEntryDraft[]) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/meals/from-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meal_type: mealType,
          logged_date: localTodayISO(),
          entries,
        }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? `保存に失敗しました (HTTP ${res.status})`);
      }
      router.push('/meals');
      router.refresh();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : '保存に失敗しました');
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <ImageUploadZone onSelect={handleSelect} disabled={isWorking || submitting} />

      {isWorking && (
        <AnalysisLoading
          label={status === 'preparing' ? '画像を準備中…' : 'Claude で分析中…'}
        />
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <p className="font-medium">分析に失敗しました</p>
          <p className="mt-0.5 text-xs">{error}</p>
          <div className="mt-2 flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={retry}
              className="flex-1"
            >
              もう一度試す
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={reset}
              className="flex-1"
            >
              リセット
            </Button>
          </div>
        </div>
      )}

      {status === 'success' && result && (
        <ConfirmAnalysis
          result={result}
          mealType={mealType}
          onCancel={reset}
          onConfirm={handleConfirm}
          submitting={submitting}
          errorMessage={submitError}
        />
      )}
    </div>
  );
}

function localTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
