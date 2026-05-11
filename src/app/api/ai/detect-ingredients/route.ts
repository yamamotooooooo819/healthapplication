import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomUUID } from 'node:crypto';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { detectIngredientsWithProvider } from '@/lib/ai/ingredient-detection';
import type { DetectIngredientsRequest, DetectIngredientsResponse } from '@/types/vision';

const BUCKET_NAME = 'ingredient-images';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function extensionFromMimeType(mimeType: DetectIngredientsRequest['mimeType']) {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as DetectIngredientsRequest;

    if (!body.imageBase64 || !body.mimeType) {
      return NextResponse.json(
        { error: 'imageBase64 and mimeType are required' },
        { status: 400 }
      );
    }

    const imageBuffer = Buffer.from(body.imageBase64, 'base64');
    if (imageBuffer.byteLength === 0) {
      return NextResponse.json({ error: 'imageBase64 is empty' }, { status: 400 });
    }
    if (imageBuffer.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'image is too large (max 5MB)' }, { status: 413 });
    }

    const providerResult = await detectIngredientsWithProvider(body);
    const imageId = randomUUID();
    const imageStoragePath = `${user.id}/${imageId}.${extensionFromMimeType(body.mimeType)}`;
    const imageSha256 = createHash('sha256').update(imageBuffer).digest('hex');

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(imageStoragePath, imageBuffer, {
        contentType: body.mimeType,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `failed to store ingredient image: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: job, error: jobError } = await supabase
      .from('ingredient_detection_jobs')
      .insert({
        user_id: user.id,
        meal_type: body.mealType ?? null,
        source: 'grounding-dino-sam',
        detector_name: providerResult.detector_name,
        detector_version: providerResult.detector_version ?? null,
        image_storage_path: imageStoragePath,
        image_mime_type: body.mimeType,
        image_byte_size: imageBuffer.byteLength,
        image_sha256: imageSha256,
        image_width: providerResult.image_width,
        image_height: providerResult.image_height,
        raw_result: providerResult.raw ?? providerResult,
      })
      .select(
        'id, meal_type, source, detector_name, detector_version, image_storage_path, image_mime_type, image_byte_size, image_sha256, image_width, image_height, created_at, updated_at'
      )
      .single();

    if (jobError || !job) {
      return NextResponse.json(
        { error: jobError?.message ?? 'failed to create detection job' },
        { status: 500 }
      );
    }

    const rows = providerResult.detections.map((detection) => ({
      job_id: job.id,
      user_id: user.id,
      label: detection.label,
      corrected_label: null,
      confidence: detection.confidence,
      review_status: 'auto',
      bbox_x: detection.bbox.x,
      bbox_y: detection.bbox.y,
      bbox_width: detection.bbox.width,
      bbox_height: detection.bbox.height,
      mask_polygon: detection.mask_polygon ?? null,
    }));

    const { data: detections, error: detectionError } = await supabase
      .from('ingredient_detections')
      .insert(rows)
      .select(
        'id, label, corrected_label, confidence, review_status, bbox_x, bbox_y, bbox_width, bbox_height, mask_polygon'
      );

    if (detectionError) {
      return NextResponse.json({ error: detectionError.message }, { status: 500 });
    }

    const result: DetectIngredientsResponse = {
      success: true,
      job,
      detections: (detections ?? []).map((detection) => ({
        id: detection.id,
        label: detection.label,
        confidence: Number(detection.confidence),
        review_status: detection.review_status,
        corrected_label: detection.corrected_label,
        bbox: {
          x: Number(detection.bbox_x),
          y: Number(detection.bbox_y),
          width: Number(detection.bbox_width),
          height: Number(detection.bbox_height),
        },
        mask_polygon: Array.isArray(detection.mask_polygon)
          ? (detection.mask_polygon as { x: number; y: number }[])
          : null,
      })),
    };

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('POST /api/ai/detect-ingredients error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
