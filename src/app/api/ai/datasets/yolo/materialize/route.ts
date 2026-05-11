import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  buildYoloClassList,
  buildYoloDataYaml,
  buildYoloDatasetItem,
  type YoloDetectionInput,
} from '@/lib/ai/yolo-dataset';

export const runtime = 'nodejs';

interface JobRow {
  id: string;
  image_storage_path: string | null;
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

const DEFAULT_OUTPUT_DIR = 'datasets/ingredients-yolo';

function safeOutputRoot(outputDir: string) {
  const root = resolve(process.cwd(), outputDir);
  const workspace = resolve(process.cwd());
  if (!root.startsWith(workspace)) {
    throw new Error('output directory must be inside the project');
  }
  return root;
}

async function writeDatasetFile(root: string, relativePath: string, content: string | Buffer) {
  const target = resolve(root, relativePath);
  if (!target.startsWith(root)) {
    throw new Error(`invalid dataset path: ${relativePath}`);
  }
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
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

    const body = (await request.json().catch(() => ({}))) as {
      outputDir?: string;
      includeAuto?: boolean;
    };
    const outputDir = body.outputDir || DEFAULT_OUTPUT_DIR;
    const includeAuto = body.includeAuto ?? true;
    const outputRoot = safeOutputRoot(outputDir);

    const { data: jobs, error: jobsError } = await supabase
      .from('ingredient_detection_jobs')
      .select('id, image_storage_path')
      .eq('user_id', user.id)
      .not('image_storage_path', 'is', null)
      .order('created_at', { ascending: true })
      .limit(1000)
      .returns<JobRow[]>();

    if (jobsError) {
      return NextResponse.json({ error: jobsError.message }, { status: 500 });
    }

    const usableJobs = (jobs ?? []).filter((job): job is JobRow & { image_storage_path: string } =>
      Boolean(job.image_storage_path)
    );

    if (usableJobs.length === 0) {
      await mkdir(outputRoot, { recursive: true });
      await writeDatasetFile(outputRoot, 'data.yaml', buildYoloDataYaml([]));
      return NextResponse.json({
        success: true,
        output_dir: outputRoot,
        classes: [],
        item_count: 0,
        image_count: 0,
        label_count: 0,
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

    await mkdir(outputRoot, { recursive: true });
    await writeDatasetFile(outputRoot, 'data.yaml', buildYoloDataYaml(classes));

    let imageCount = 0;
    let labelCount = 0;
    const skippedImages: { job_id: string; reason: string }[] = [];

    for (const item of items) {
      const { data: imageBlob, error: imageError } = await supabase.storage
        .from('ingredient-images')
        .download(item.image_storage_path);

      if (imageError || !imageBlob) {
        skippedImages.push({
          job_id: item.job_id,
          reason: imageError?.message ?? 'image download failed',
        });
      } else {
        const imageBytes = Buffer.from(await imageBlob.arrayBuffer());
        await writeDatasetFile(outputRoot, item.image_target_path, imageBytes);
        imageCount += 1;
      }

      await writeDatasetFile(outputRoot, item.label_target_path, item.annotation);
      labelCount += 1;
    }

    return NextResponse.json({
      success: true,
      output_dir: outputRoot,
      classes,
      item_count: items.length,
      image_count: imageCount,
      label_count: labelCount,
      skipped_images: skippedImages,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('POST /api/ai/datasets/yolo/materialize error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
