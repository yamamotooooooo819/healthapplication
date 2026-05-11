import { toYoloAnnotationLine } from '@/lib/ai/ingredient-detection';
import type { NormalizedBoundingBox } from '@/types/vision';

export interface YoloDetectionInput {
  label: string;
  corrected_label: string | null;
  bbox: NormalizedBoundingBox;
}

export interface YoloDatasetItem {
  job_id: string;
  image_storage_path: string;
  image_target_path: string;
  label_target_path: string;
  annotation: string;
  detection_count: number;
}

function normalizedLabel(detection: Pick<YoloDetectionInput, 'label' | 'corrected_label'>) {
  return (detection.corrected_label || detection.label).trim().toLowerCase();
}

function extensionFromStoragePath(path: string) {
  const ext = path.split('.').pop()?.toLowerCase();
  if (ext === 'png' || ext === 'webp' || ext === 'jpg' || ext === 'jpeg') {
    return ext === 'jpeg' ? 'jpg' : ext;
  }
  return 'jpg';
}

export function buildYoloClassList(detections: YoloDetectionInput[]) {
  return Array.from(new Set(detections.map(normalizedLabel).filter(Boolean))).sort();
}

export function buildYoloDataYaml(classes: string[]) {
  return [
    'path: .',
    'train: images/train',
    'val: images/val',
    '',
    `nc: ${classes.length}`,
    'names:',
    ...classes.map((label, index) => `  ${index}: ${JSON.stringify(label)}`),
    '',
  ].join('\n');
}

export function buildYoloDatasetItem({
  jobId,
  imageStoragePath,
  detections,
  classes,
}: {
  jobId: string;
  imageStoragePath: string;
  detections: YoloDetectionInput[];
  classes: string[];
}): YoloDatasetItem {
  const labelToIndex = new Map(classes.map((label, index) => [label, index]));
  const annotation = detections
    .map((detection) => {
      const label = normalizedLabel(detection);
      return toYoloAnnotationLine(labelToIndex.get(label) ?? 0, detection.bbox);
    })
    .join('\n');

  const imageExt = extensionFromStoragePath(imageStoragePath);

  return {
    job_id: jobId,
    image_storage_path: imageStoragePath,
    image_target_path: `images/train/${jobId}.${imageExt}`,
    label_target_path: `labels/train/${jobId}.txt`,
    annotation,
    detection_count: detections.length,
  };
}
