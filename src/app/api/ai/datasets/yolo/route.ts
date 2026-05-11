import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  buildYoloClassList,
  buildYoloDataYaml,
  buildYoloDatasetItem,
  type YoloDetectionInput,
} from '@/lib/ai/yolo-dataset';

interface JobRow {
  id: string;
  image_storage_path: string | null;
  image_width: number;
  image_height: number;
}

interface DetectionRow {
  job_id: string;
  label: string;
  corrected_label: string | null;
  review_status: 'auto' | 'confirmed' | 'rejected';
  bbox_x: number | string;
  bbox_y: number | string;
  bbox_width: number | string;
  bbox_height: number | string;
}

const SIGNED_URL_TTL_SECONDS = 60 * 60;

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const includeAuto = request.nextUrl.searchParams.get('include_auto') !== 'false';
    const includeSignedUrls = request.nextUrl.searchParams.get('signed_urls') === 'true';

    const { data: jobs, error: jobsError } = await supabase
      .from('ingredient_detection_jobs')
      .select('id, image_storage_path, image_width, image_height')
      .eq('user_id', user.id)
      .not('image_storage_path', 'is', null)
      .order('created_at', { ascending: true })
      .limit(500)
      .returns<JobRow[]>();

    if (jobsError) {
      return NextResponse.json({ error: jobsError.message }, { status: 500 });
    }

    const usableJobs = (jobs ?? []).filter((job): job is JobRow & { image_storage_path: string } =>
      Boolean(job.image_storage_path)
    );

    if (usableJobs.length === 0) {
      return NextResponse.json({
        generated_at: new Date().toISOString(),
        classes: [],
        data_yaml: buildYoloDataYaml([]),
        items: [],
      });
    }

    const jobIds = usableJobs.map((job) => job.id);

    let detectionQuery = supabase
      .from('ingredient_detections')
      .select(
        'job_id, label, corrected_label, review_status, bbox_x, bbox_y, bbox_width, bbox_height'
      )
      .eq('user_id', user.id)
      .in('job_id', jobIds)
      .neq('review_status', 'rejected');

    if (!includeAuto) {
      detectionQuery = detectionQuery.eq('review_status', 'confirmed');
    }

    const { data: detections, error: detectionsError } =
      await detectionQuery.returns<DetectionRow[]>();

    if (detectionsError) {
      return NextResponse.json({ error: detectionsError.message }, { status: 500 });
    }

    const detectionsByJob = new Map<string, YoloDetectionInput[]>();
    for (const detection of detections ?? []) {
      const list = detectionsByJob.get(detection.job_id) ?? [];
      list.push({
        label: detection.label,
        corrected_label: detection.corrected_label,
        bbox: {
          x: Number(detection.bbox_x),
          y: Number(detection.bbox_y),
          width: Number(detection.bbox_width),
          height: Number(detection.bbox_height),
        },
      });
      detectionsByJob.set(detection.job_id, list);
    }

    const allDetections = Array.from(detectionsByJob.values()).flat();
    const classes = buildYoloClassList(allDetections);

    const items = usableJobs.flatMap((job) => {
      const jobDetections = detectionsByJob.get(job.id) ?? [];
      if (jobDetections.length === 0) return [];
      return [
        buildYoloDatasetItem({
          jobId: job.id,
          imageStoragePath: job.image_storage_path,
          detections: jobDetections,
          classes,
        }),
      ];
    });

    let signedUrls: Record<string, string> = {};
    if (includeSignedUrls && items.length > 0) {
      const { data: signedData, error: signedError } = await supabase.storage
        .from('ingredient-images')
        .createSignedUrls(
          items.map((item) => item.image_storage_path),
          SIGNED_URL_TTL_SECONDS
        );

      if (signedError) {
        return NextResponse.json({ error: signedError.message }, { status: 500 });
      }

      signedUrls = Object.fromEntries(
        (signedData ?? [])
          .filter((item) => item.path && item.signedUrl)
          .map((item) => [item.path, item.signedUrl])
      );
    }

    return NextResponse.json({
      generated_at: new Date().toISOString(),
      include_auto: includeAuto,
      classes,
      data_yaml: buildYoloDataYaml(classes),
      items: items.map((item) => ({
        ...item,
        image_signed_url: signedUrls[item.image_storage_path] ?? null,
      })),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('GET /api/ai/datasets/yolo error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
