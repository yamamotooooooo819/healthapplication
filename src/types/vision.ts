export type DetectionReviewStatus = 'auto' | 'confirmed' | 'rejected';

export interface NormalizedBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PolygonPoint {
  x: number;
  y: number;
}

export interface IngredientDetectionRecord {
  id: string;
  label: string;
  confidence: number;
  review_status: DetectionReviewStatus;
  corrected_label: string | null;
  bbox: NormalizedBoundingBox;
  mask_polygon: PolygonPoint[] | null;
}

export interface IngredientDetectionJobRecord {
  id: string;
  meal_type: string | null;
  source: string;
  detector_name: string;
  detector_version: string | null;
  image_storage_path: string | null;
  image_mime_type: string | null;
  image_byte_size: number | null;
  image_sha256: string | null;
  image_width: number;
  image_height: number;
  created_at: string;
  updated_at: string;
}

export interface DetectIngredientsRequest {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  originalFileName?: string;
  mealType?: string;
  candidateLabels?: string[];
}

export interface DetectIngredientsResponse {
  success: boolean;
  job?: IngredientDetectionJobRecord;
  detections?: IngredientDetectionRecord[];
  error?: string;
}

export interface IngredientDetectionJobResponse {
  job: IngredientDetectionJobRecord;
  image_signed_url: string | null;
  detections: IngredientDetectionRecord[];
}

export interface DetectionCorrectionInput {
  id: string;
  review_status: DetectionReviewStatus;
  corrected_label?: string | null;
  bbox?: NormalizedBoundingBox;
  mask_polygon?: PolygonPoint[] | null;
}
