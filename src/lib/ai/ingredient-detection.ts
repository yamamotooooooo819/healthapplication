import type {
  DetectIngredientsRequest,
  NormalizedBoundingBox,
  PolygonPoint,
} from '@/types/vision';

export interface ProviderDetection {
  label: string;
  confidence: number;
  bbox: NormalizedBoundingBox;
  mask_polygon?: PolygonPoint[] | null;
}

export interface ProviderResponse {
  detector_name: string;
  detector_version?: string | null;
  image_width: number;
  image_height: number;
  detections: ProviderDetection[];
  raw?: Record<string, unknown>;
}

const DEFAULT_LABELS = [
  'hamburg steak',
  'hamburger steak',
  'hamburg',
  'sauce',
  'rice',
  'bread',
  'noodles',
  'egg',
  'chicken',
  'beef',
  'pork',
  'fish',
  'salmon',
  'shrimp',
  'broccoli',
  'lettuce',
  'tomato',
  'carrot',
  'potato',
  'cheese',
  'soup',
  'salad',
] as const;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function normalizeBbox(bbox: NormalizedBoundingBox): NormalizedBoundingBox {
  return {
    x: clamp01(bbox.x),
    y: clamp01(bbox.y),
    width: clamp01(bbox.width),
    height: clamp01(bbox.height),
  };
}

function normalizePolygon(points?: PolygonPoint[] | null): PolygonPoint[] | null {
  if (!points || points.length === 0) return null;
  return points.map((point) => ({ x: clamp01(point.x), y: clamp01(point.y) }));
}

function validateProviderResponse(response: ProviderResponse): ProviderResponse {
  return {
    ...response,
    detections: response.detections
      .filter((detection) => detection.label && Number.isFinite(detection.confidence))
      .map((detection) => ({
        ...detection,
        confidence: clamp01(detection.confidence),
        bbox: normalizeBbox(detection.bbox),
        mask_polygon: normalizePolygon(detection.mask_polygon),
      })),
  };
}

function buildMockResponse(
  request: DetectIngredientsRequest,
  imageWidth = 1024,
  imageHeight = 1024
): ProviderResponse {
  const labels =
    request.candidateLabels && request.candidateLabels.length > 0
      ? request.candidateLabels
      : [...DEFAULT_LABELS];

  const primary = labels[0] ?? 'rice';
  const secondary = labels[1] ?? 'chicken';

  return {
    detector_name: 'mock-grounding-dino-sam',
    detector_version: 'local-dev',
    image_width: imageWidth,
    image_height: imageHeight,
    raw: {
      mocked: true,
      mealType: request.mealType ?? null,
      labels,
    },
    detections: [
      {
        label: primary,
        confidence: 0.86,
        bbox: { x: 0.5, y: 0.58, width: 0.46, height: 0.36 },
        mask_polygon: [
          { x: 0.28, y: 0.42 },
          { x: 0.72, y: 0.42 },
          { x: 0.75, y: 0.74 },
          { x: 0.26, y: 0.72 },
        ],
      },
      {
        label: secondary,
        confidence: 0.71,
        bbox: { x: 0.34, y: 0.42, width: 0.18, height: 0.18 },
        mask_polygon: [
          { x: 0.25, y: 0.33 },
          { x: 0.42, y: 0.34 },
          { x: 0.44, y: 0.5 },
          { x: 0.27, y: 0.49 },
        ],
      },
    ],
  };
}

export async function detectIngredientsWithProvider(
  request: DetectIngredientsRequest
): Promise<ProviderResponse> {
  const endpoint = process.env.GROUNDING_DINO_SAM_ENDPOINT;
  const authToken = process.env.GROUNDING_DINO_SAM_TOKEN;

  if (!endpoint) {
    return buildMockResponse(request);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: JSON.stringify({
      imageBase64: request.imageBase64,
      mimeType: request.mimeType,
      mealType: request.mealType ?? null,
      candidateLabels: request.candidateLabels ?? DEFAULT_LABELS,
      includeMask: true,
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`detector endpoint failed (HTTP ${response.status})`);
  }

  const json = (await response.json()) as ProviderResponse;
  return validateProviderResponse(json);
}

export function toYoloAnnotationLine(classId: number, bbox: NormalizedBoundingBox) {
  return [
    classId,
    bbox.x.toFixed(6),
    bbox.y.toFixed(6),
    bbox.width.toFixed(6),
    bbox.height.toFixed(6),
  ].join(' ');
}
