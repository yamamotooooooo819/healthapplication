CREATE TABLE IF NOT EXISTS public.ingredient_detection_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_type TEXT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  source TEXT NOT NULL DEFAULT 'grounding-dino-sam',
  detector_name TEXT NOT NULL,
  detector_version TEXT NULL,
  image_storage_path TEXT NULL,
  image_mime_type TEXT NULL CHECK (
    image_mime_type IS NULL OR image_mime_type IN ('image/jpeg', 'image/png', 'image/webp')
  ),
  image_byte_size INTEGER NULL CHECK (image_byte_size IS NULL OR image_byte_size > 0),
  image_sha256 TEXT NULL,
  image_width INTEGER NOT NULL CHECK (image_width > 0),
  image_height INTEGER NOT NULL CHECK (image_height > 0),
  raw_result JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ingredient_detections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.ingredient_detection_jobs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  corrected_label TEXT NULL,
  confidence NUMERIC(4,3) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  review_status TEXT NOT NULL DEFAULT 'auto'
    CHECK (review_status IN ('auto', 'confirmed', 'rejected')),
  bbox_x NUMERIC(8,6) NOT NULL CHECK (bbox_x >= 0 AND bbox_x <= 1),
  bbox_y NUMERIC(8,6) NOT NULL CHECK (bbox_y >= 0 AND bbox_y <= 1),
  bbox_width NUMERIC(8,6) NOT NULL CHECK (bbox_width >= 0 AND bbox_width <= 1),
  bbox_height NUMERIC(8,6) NOT NULL CHECK (bbox_height >= 0 AND bbox_height <= 1),
  mask_polygon JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ingredient_detection_jobs_user_created
  ON public.ingredient_detection_jobs(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ingredient_detections_job
  ON public.ingredient_detections(job_id);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ingredient-images',
  'ingredient-images',
  FALSE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE public.ingredient_detection_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredient_detections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ingredient_detection_jobs_select_own ON public.ingredient_detection_jobs;
CREATE POLICY ingredient_detection_jobs_select_own
  ON public.ingredient_detection_jobs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS ingredient_detection_jobs_insert_own ON public.ingredient_detection_jobs;
CREATE POLICY ingredient_detection_jobs_insert_own
  ON public.ingredient_detection_jobs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS ingredient_detection_jobs_update_own ON public.ingredient_detection_jobs;
CREATE POLICY ingredient_detection_jobs_update_own
  ON public.ingredient_detection_jobs
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS ingredient_detections_select_own ON public.ingredient_detections;
CREATE POLICY ingredient_detections_select_own
  ON public.ingredient_detections
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS ingredient_detections_insert_own ON public.ingredient_detections;
CREATE POLICY ingredient_detections_insert_own
  ON public.ingredient_detections
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS ingredient_detections_update_own ON public.ingredient_detections;
CREATE POLICY ingredient_detections_update_own
  ON public.ingredient_detections
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS ingredient_images_select_own ON storage.objects;
CREATE POLICY ingredient_images_select_own
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'ingredient-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS ingredient_images_insert_own ON storage.objects;
CREATE POLICY ingredient_images_insert_own
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'ingredient-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS ingredient_images_update_own ON storage.objects;
CREATE POLICY ingredient_images_update_own
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'ingredient-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'ingredient-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
