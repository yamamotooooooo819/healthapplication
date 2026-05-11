'use client';

import { useMemo, useState } from 'react';
import { Database, Download, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type {
  DetectionCorrectionInput,
  IngredientDetectionJobRecord,
  IngredientDetectionRecord,
} from '@/types/vision';

interface IngredientDetectionReviewProps {
  job: IngredientDetectionJobRecord;
  detections: IngredientDetectionRecord[];
  imagePreviewUrl?: string | null;
  saving?: boolean;
  exporting?: boolean;
  materializing?: boolean;
  error?: string | null;
  onSave: (corrections: DetectionCorrectionInput[]) => Promise<void> | void;
  onExport: () => Promise<void> | void;
  onMaterialize: () => Promise<void> | void;
}

type ReviewMode = 'confirmed' | 'rejected';

interface RowState {
  id: string;
  label: string;
  reviewStatus: ReviewMode;
}

function defaultEditableLabel(label: string) {
  const normalized = label.trim().toLowerCase();
  if (
    normalized === 'hamburg steak' ||
    normalized === 'hamburger steak' ||
    normalized === 'hamburg'
  ) {
    return 'ハンバーグ';
  }
  return label;
}

export function IngredientDetectionReview({
  job,
  detections,
  imagePreviewUrl,
  saving = false,
  exporting = false,
  materializing = false,
  error,
  onSave,
  onExport,
  onMaterialize,
}: IngredientDetectionReviewProps) {
  const [activeId, setActiveId] = useState(detections[0]?.id ?? null);
  const [rows, setRows] = useState<RowState[]>(() =>
    detections.map((detection) => ({
      id: detection.id,
      label: detection.corrected_label || defaultEditableLabel(detection.label),
      reviewStatus: detection.review_status === 'rejected' ? 'rejected' : 'confirmed',
    }))
  );

  const rowById = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);

  const summary = useMemo(() => {
    return rows.reduce(
      (acc, row) => {
        if (row.reviewStatus === 'confirmed') acc.confirmed += 1;
        if (row.reviewStatus === 'rejected') acc.rejected += 1;
        return acc;
      },
      { confirmed: 0, rejected: 0 }
    );
  }, [rows]);

  const updateRow = (id: string, patch: Partial<RowState>) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const handleSave = async () => {
    const corrections: DetectionCorrectionInput[] = rows.map((row) => ({
      id: row.id,
      review_status: row.reviewStatus,
      corrected_label: row.label.trim() || null,
    }));
    await onSave(corrections);
  };

  const busy = saving || exporting || materializing;

  return (
    <Card className="space-y-4 p-4">
      <header className="space-y-1">
        <h3 className="font-semibold text-gray-900">検出レビュー</h3>
        <p className="text-xs text-gray-500">
          {job.detector_name} / {job.detector_version ?? 'unknown version'}
        </p>
        {job.image_storage_path && (
          <p className="break-all text-xs text-gray-500">image: {job.image_storage_path}</p>
        )}
      </header>

      <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-3 text-sm sm:grid-cols-4">
        <Stat label="検出数" value={String(detections.length)} />
        <Stat label="採用" value={String(summary.confirmed)} />
        <Stat label="除外" value={String(summary.rejected)} />
        <Stat label="画像" value={`${job.image_width}x${job.image_height}`} />
      </div>

      {imagePreviewUrl && (
        <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-950">
          <img
            src={imagePreviewUrl}
            alt="検出対象の料理画像"
            className="block max-h-[460px] w-full object-contain"
          />
          <div className="absolute inset-0">
            {detections.map((detection, index) => {
              const row = rowById.get(detection.id);
              const rejected = row?.reviewStatus === 'rejected';
              const active = detection.id === activeId;
              const left = (detection.bbox.x - detection.bbox.width / 2) * 100;
              const top = (detection.bbox.y - detection.bbox.height / 2) * 100;
              return (
                <button
                  key={detection.id}
                  type="button"
                  onClick={() => setActiveId(detection.id)}
                  className={[
                    'absolute rounded-sm border-2 text-left outline-none transition',
                    rejected
                      ? 'border-gray-300/80 bg-gray-950/20'
                      : active
                        ? 'border-blue-400 bg-blue-500/15 shadow-[0_0_0_2px_rgba(59,130,246,0.35)]'
                        : 'border-emerald-300 bg-emerald-500/10 hover:border-blue-300',
                  ].join(' ')}
                  style={{
                    left: `${Math.max(0, left)}%`,
                    top: `${Math.max(0, top)}%`,
                    width: `${Math.min(100, detection.bbox.width * 100)}%`,
                    height: `${Math.min(100, detection.bbox.height * 100)}%`,
                  }}
                  aria-label={`${row?.label ?? detection.label} bbox`}
                >
                  <span
                    className={[
                      'absolute left-0 top-0 max-w-full truncate px-1.5 py-0.5 text-[11px] font-medium text-white',
                      rejected ? 'bg-gray-700/90' : active ? 'bg-blue-600/90' : 'bg-emerald-700/90',
                    ].join(' ')}
                  >
                    {index + 1}. {row?.label || detection.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ul className="space-y-3">
        {detections.map((detection, index) => {
          const row = rowById.get(detection.id);
          if (!row) return null;
          const active = activeId === detection.id;
          return (
            <li
              key={detection.id}
              className={[
                'rounded-lg border p-3 transition',
                active ? 'border-blue-300 bg-blue-50/50' : 'border-gray-200',
              ].join(' ')}
            >
              <button
                type="button"
                onClick={() => setActiveId(detection.id)}
                className="mb-3 flex w-full items-start justify-between gap-3 text-left"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {index + 1}. {detection.label}
                  </p>
                  <p className="text-xs text-gray-500">
                    confidence {Math.round(detection.confidence * 100)}% / bbox{' '}
                    {[
                      detection.bbox.x.toFixed(2),
                      detection.bbox.y.toFixed(2),
                      detection.bbox.width.toFixed(2),
                      detection.bbox.height.toFixed(2),
                    ].join(', ')}
                  </p>
                </div>
                <div
                  className={[
                    'rounded-full px-2 py-1 text-xs font-medium',
                    row.reviewStatus === 'confirmed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-gray-200 text-gray-700',
                  ].join(' ')}
                >
                  {row.reviewStatus === 'confirmed' ? '採用' : '除外'}
                </div>
              </button>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <input
                  value={row.label}
                  onChange={(event) => updateRow(detection.id, { label: event.target.value })}
                  className="h-10 rounded-md border border-gray-300 px-3 text-sm outline-none ring-0 focus:border-blue-500"
                  placeholder="修正ラベル"
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={row.reviewStatus === 'confirmed' ? 'default' : 'outline'}
                    onClick={() => updateRow(detection.id, { reviewStatus: 'confirmed' })}
                  >
                    採用
                  </Button>
                  <Button
                    type="button"
                    variant={row.reviewStatus === 'rejected' ? 'secondary' : 'outline'}
                    onClick={() => updateRow(detection.id, { reviewStatus: 'rejected' })}
                  >
                    除外
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid gap-2 sm:grid-cols-3">
        <Button type="button" onClick={handleSave} disabled={busy}>
          <Save />
          {saving ? '保存中...' : '修正を保存'}
        </Button>
        <Button type="button" variant="outline" onClick={onExport} disabled={busy}>
          <Download />
          {exporting ? '出力中...' : 'YOLOを確認'}
        </Button>
        <Button type="button" variant="outline" onClick={onMaterialize} disabled={busy}>
          <Database />
          {materializing ? '保存中...' : 'ローカル保存'}
        </Button>
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-medium text-gray-900">{value}</p>
    </div>
  );
}
