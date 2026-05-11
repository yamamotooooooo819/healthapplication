import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  buildYoloClassList,
  buildYoloDataYaml,
  buildYoloDatasetItem,
  type YoloDetectionInput,
} from '@/lib/ai/yolo-dataset';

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
      .select('id, image_storage_path, image_width, image_height')
      .eq('id', jobId)
      .eq('user_id', user.id)
      .single();

    if (jobError || !job) {
      return NextResponse.json({ error: 'job not found' }, { status: 404 });
    }

    const { data: detections, error } = await supabase
      .from('ingredient_detections')
      .select(
        'label, corrected_label, review_status, bbox_x, bbox_y, bbox_width, bbox_height'
      )
      .eq('job_id', jobId)
      .eq('user_id', user.id)
      .neq('review_status', 'rejected');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const activeDetections = (detections ?? []).filter(
      (detection) => detection.review_status === 'confirmed' || detection.review_status === 'auto'
    );

    const yoloDetections: YoloDetectionInput[] = activeDetections.map((detection) => ({
      label: detection.label,
      corrected_label: detection.corrected_label,
      bbox: {
          x: Number(detection.bbox_x),
          y: Number(detection.bbox_y),
          width: Number(detection.bbox_width),
          height: Number(detection.bbox_height),
      },
    }));

    const classes = buildYoloClassList(yoloDetections);
    const item = buildYoloDatasetItem({
      jobId,
      imageStoragePath: job.image_storage_path ?? `${jobId}.jpg`,
      detections: yoloDetections,
      classes,
    });

    return NextResponse.json({
      job_id: jobId,
      image_storage_path: job.image_storage_path,
      image_width: job.image_width,
      image_height: job.image_height,
      classes,
      data_yaml: buildYoloDataYaml(classes),
      annotation: item.annotation,
      image_target_path: item.image_target_path,
      label_target_path: item.label_target_path,
      count: item.detection_count,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
