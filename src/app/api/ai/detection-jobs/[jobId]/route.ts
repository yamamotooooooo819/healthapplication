import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { DetectionCorrectionInput } from '@/types/vision';

const SIGNED_URL_TTL_SECONDS = 60 * 30;

interface RouteContext {
  params: Promise<{ jobId: string }>;
}

export async function GET(_: NextRequest, context: RouteContext) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId } = await context.params;

    const { data: job, error: jobError } = await supabase
      .from('ingredient_detection_jobs')
      .select(
        'id, meal_type, source, detector_name, detector_version, image_storage_path, image_mime_type, image_byte_size, image_sha256, image_width, image_height, created_at, updated_at'
      )
      .eq('id', jobId)
      .eq('user_id', user.id)
      .single();

    if (jobError || !job) {
      return NextResponse.json({ error: 'job not found' }, { status: 404 });
    }

    const { data: detections, error: detectionError } = await supabase
      .from('ingredient_detections')
      .select(
        'id, label, corrected_label, confidence, review_status, bbox_x, bbox_y, bbox_width, bbox_height, mask_polygon'
      )
      .eq('job_id', jobId)
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });

    if (detectionError) {
      return NextResponse.json({ error: detectionError.message }, { status: 500 });
    }

    let imageSignedUrl: string | null = null;
    if (job.image_storage_path) {
      const { data: signedData } = await supabase.storage
        .from('ingredient-images')
        .createSignedUrl(job.image_storage_path, SIGNED_URL_TTL_SECONDS);
      imageSignedUrl = signedData?.signedUrl ?? null;
    }

    return NextResponse.json({
      job,
      image_signed_url: imageSignedUrl,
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
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobId } = await context.params;
    const body = (await request.json()) as { corrections?: DetectionCorrectionInput[] };

    if (!Array.isArray(body.corrections) || body.corrections.length === 0) {
      return NextResponse.json({ error: 'corrections must be a non-empty array' }, { status: 400 });
    }

    const { data: ownedJob } = await supabase
      .from('ingredient_detection_jobs')
      .select('id')
      .eq('id', jobId)
      .eq('user_id', user.id)
      .single();

    if (!ownedJob) {
      return NextResponse.json({ error: 'job not found' }, { status: 404 });
    }

    for (const correction of body.corrections) {
      const patch = {
        review_status: correction.review_status,
        corrected_label: correction.corrected_label ?? null,
        ...(correction.bbox
          ? {
              bbox_x: correction.bbox.x,
              bbox_y: correction.bbox.y,
              bbox_width: correction.bbox.width,
              bbox_height: correction.bbox.height,
            }
          : {}),
        ...(correction.mask_polygon !== undefined
          ? { mask_polygon: correction.mask_polygon }
          : {}),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('ingredient_detections')
        .update(patch)
        .eq('id', correction.id)
        .eq('job_id', jobId)
        .eq('user_id', user.id);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    const { error: jobUpdateError } = await supabase
      .from('ingredient_detection_jobs')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', jobId)
      .eq('user_id', user.id);

    if (jobUpdateError) {
      return NextResponse.json({ error: jobUpdateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
