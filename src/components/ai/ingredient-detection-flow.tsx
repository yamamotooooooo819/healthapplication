'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { AnalysisLoading } from '@/components/ai/analysis-loading';
import { ImageUploadZone } from '@/components/ai/image-upload-zone';
import { IngredientDetectionReview } from '@/components/ai/ingredient-detection-review';
import { useIngredientDetection } from '@/hooks/use-ingredient-detection';
import type { MealType } from '@/hooks/use-daily-meals';
import type { DetectionCorrectionInput } from '@/types/vision';

interface IngredientDetectionFlowProps {
  mealType: MealType;
}

export function IngredientDetectionFlow({ mealType }: IngredientDetectionFlowProps) {
  const {
    status,
    job,
    detections,
    imagePreviewUrl,
    error,
    detect,
    retry,
    reset,
    applyCorrections,
    isWorking,
  } = useIngredientDetection();

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [materializing, setMaterializing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [yoloExport, setYoloExport] = useState<string | null>(null);
  const [localExport, setLocalExport] = useState<string | null>(null);

  const hasReview = job && detections.length > 0;
  const helperText = useMemo(() => {
    if (status === 'preparing') return '画像を整えています';
    if (status === 'detecting') return 'GroundingDINO + MobileSAM で検出しています';
    return '料理画像をアップロードすると、検出結果を学習データとして保存できます';
  }, [status]);

  const handleSelect = (file: File) => {
    setActionError(null);
    setYoloExport(null);
    setLocalExport(null);
    void detect(file, mealType);
  };

  const handleSave = async (corrections: DetectionCorrectionInput[]) => {
    if (!job) return;
    setSaving(true);
    setActionError(null);

    try {
      const response = await fetch(`/api/ai/detection-jobs/${job.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ corrections }),
      });
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(json.error ?? `failed to save corrections (HTTP ${response.status})`);
      }
      applyCorrections(corrections);
      setLocalExport(null);
    } catch (saveError: unknown) {
      setActionError(saveError instanceof Error ? saveError.message : 'failed to save corrections');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!job) return;
    setExporting(true);
    setActionError(null);

    try {
      const response = await fetch(`/api/ai/detection-jobs/${job.id}/export-yolo`);
      const json = (await response.json().catch(() => ({}))) as {
        error?: string;
        annotation?: string;
        classes?: string[];
        image_storage_path?: string | null;
      };
      if (!response.ok) {
        throw new Error(json.error ?? `failed to export yolo (HTTP ${response.status})`);
      }
      const body = [
        `image: ${json.image_storage_path ?? '(not stored)'}`,
        `classes: ${(json.classes ?? []).join(', ')}`,
        '',
        json.annotation ?? '',
      ].join('\n');
      setYoloExport(body);
    } catch (exportError: unknown) {
      setActionError(exportError instanceof Error ? exportError.message : 'failed to export yolo');
    } finally {
      setExporting(false);
    }
  };

  const handleMaterialize = async () => {
    setMaterializing(true);
    setActionError(null);
    setLocalExport(null);

    try {
      const response = await fetch('/api/ai/datasets/yolo/materialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outputDir: 'datasets/ingredients-yolo',
          includeAuto: true,
        }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        error?: string;
        output_dir?: string;
        item_count?: number;
        image_count?: number;
        label_count?: number;
        classes?: string[];
      };
      if (!response.ok) {
        throw new Error(json.error ?? `failed to save local dataset (HTTP ${response.status})`);
      }
      setLocalExport(
        [
          `保存先: ${json.output_dir ?? 'datasets/ingredients-yolo'}`,
          `画像: ${json.image_count ?? 0}`,
          `ラベル: ${json.label_count ?? 0}`,
          `クラス: ${(json.classes ?? []).join(', ') || '(なし)'}`,
        ].join('\n')
      );
    } catch (materializeError: unknown) {
      setActionError(
        materializeError instanceof Error
          ? materializeError.message
          : 'failed to save local dataset'
      );
    } finally {
      setMaterializing(false);
    }
  };

  return (
    <div className="space-y-4">
      <ImageUploadZone
        onSelect={handleSelect}
        disabled={isWorking || saving || exporting || materializing}
      />

      {!hasReview && status === 'idle' && <p className="text-sm text-gray-600">{helperText}</p>}

      {isWorking && <AnalysisLoading label={helperText} />}

      {status === 'error' && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p className="font-medium">検出に失敗しました</p>
          <p className="mt-1 text-xs">{error}</p>
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="outline" onClick={() => void retry(mealType)}>
              再試行
            </Button>
            <Button type="button" variant="outline" onClick={reset}>
              リセット
            </Button>
          </div>
        </div>
      )}

      {hasReview && job && (
        <IngredientDetectionReview
          job={job}
          detections={detections}
          imagePreviewUrl={imagePreviewUrl}
          saving={saving}
          exporting={exporting}
          materializing={materializing}
          error={actionError}
          onSave={handleSave}
          onExport={handleExport}
          onMaterialize={handleMaterialize}
        />
      )}

      {yoloExport && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="mb-2 text-sm font-medium text-gray-900">YOLO出力プレビュー</p>
          <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-gray-700">
            {yoloExport}
          </pre>
        </div>
      )}

      {localExport && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="mb-2 text-sm font-medium text-emerald-900">ローカル保存が完了しました</p>
          <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-emerald-800">
            {localExport}
          </pre>
        </div>
      )}
    </div>
  );
}
