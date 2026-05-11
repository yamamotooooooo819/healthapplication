import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`failed to download image (HTTP ${response.status})`);
  }
  return Buffer.from(await response.arrayBuffer());
}

function parseArgs(argv) {
  const args = new Map();
  for (let i = 0; i < argv.length; i += 2) {
    args.set(argv[i], argv[i + 1]);
  }
  return {
    input: args.get('--input') ?? 'yolo-export.json',
    output: args.get('--output') ?? 'datasets/ingredients-yolo',
  };
}

async function writeNestedFile(root, relativePath, content) {
  const target = join(root, relativePath);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
}

const { input, output } = parseArgs(process.argv.slice(2));
const exportJson = JSON.parse(await readFile(input, 'utf8'));

await mkdir(output, { recursive: true });
await writeNestedFile(output, 'data.yaml', exportJson.data_yaml ?? '');

for (const item of exportJson.items ?? []) {
  if (!item.image_signed_url) {
    console.warn(`skip image download for ${item.job_id}: image_signed_url is missing`);
  } else {
    const imageBytes = await download(item.image_signed_url);
    await writeNestedFile(output, item.image_target_path, imageBytes);
  }

  await writeNestedFile(output, item.label_target_path, item.annotation ?? '');
  console.log(`wrote ${basename(item.label_target_path)} (${item.detection_count} detections)`);
}

console.log(`dataset materialized at ${output}`);
