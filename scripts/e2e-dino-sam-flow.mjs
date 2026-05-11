import { readFile, writeFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import { createBrowserClient } from '@supabase/ssr';

async function loadEnv(path) {
  const text = await readFile(path, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    const value = rawValue.replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = value;
  }
}

function cookieHeader(cookies) {
  return cookies
    .map(({ name, value }) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`)
    .join('; ');
}

async function readJson(response, label) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label} returned non-JSON HTTP ${response.status}: ${text.slice(0, 300)}`);
  }
}

async function main() {
  console.log('[1/8] loading env');
  await loadEnv('.env.local');

  const appUrl = process.env.APP_URL ?? 'http://127.0.0.1:3000';
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error('Missing Supabase env vars in .env.local');
  }

  const email = process.env.E2E_TEST_EMAIL ?? 'dino-sam-e2e@example.com';
  const password = process.env.E2E_TEST_PASSWORD ?? 'DinoSamE2E-123456';

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log('[2/8] ensuring test user');
  const { data: users, error: listError } = await admin.auth.admin.listUsers();
  if (listError) throw listError;

  const existing = users.users.find((user) => user.email === email);
  if (!existing) {
    const { error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createError) throw createError;
  }

  const cookieJar = [];
  console.log('[3/8] signing in and building SSR cookies');
  const authClient = createBrowserClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return cookieJar;
      },
      setAll(cookiesToSet) {
        for (const cookie of cookiesToSet) {
          const index = cookieJar.findIndex((item) => item.name === cookie.name);
          if (index >= 0) cookieJar[index] = cookie;
          else cookieJar.push(cookie);
        }
      },
    },
  });

  const { error: signInError } = await authClient.auth.signInWithPassword({
    email,
    password,
  });
  if (signInError) throw signInError;

  const headers = {
    'Content-Type': 'application/json',
    Cookie: cookieHeader(cookieJar),
  };

  const imageBase64 =
    process.env.E2E_IMAGE_BASE64 ??
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/Aaf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/Aaf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAY/Al//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IV//2gAMAwEAAgADAAAAEP/EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQMBAT8QH//EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQIBAT8QH//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAT8QH//Z';

  console.log('[4/8] detecting ingredients through Next.js API');
  const detectResponse = await fetch(`${appUrl}/api/ai/detect-ingredients`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      imageBase64,
      mimeType: 'image/jpeg',
      originalFileName: 'codex-test.jpg',
      mealType: 'lunch',
      candidateLabels: ['hamburg steak', 'sauce', 'broccoli'],
    }),
  });

  const detectJson = await readJson(detectResponse, 'detect');
  if (!detectResponse.ok || !detectJson.success) {
    throw new Error(`detect failed: ${JSON.stringify(detectJson)}`);
  }

  const corrections = detectJson.detections.map((detection, index) => ({
    id: detection.id,
    review_status: index === 0 ? 'confirmed' : 'rejected',
    corrected_label: index === 0 ? 'ハンバーグ' : detection.label,
  }));

  console.log('[5/8] saving review corrections');
  const patchResponse = await fetch(
    `${appUrl}/api/ai/detection-jobs/${detectJson.job.id}`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ corrections }),
    }
  );
  const patchJson = await readJson(patchResponse, 'patch');
  if (!patchResponse.ok || !patchJson.success) {
    throw new Error(`patch failed: ${JSON.stringify(patchJson)}`);
  }

  console.log('[6/8] fetching detection job with signed image URL');
  const jobResponse = await fetch(`${appUrl}/api/ai/detection-jobs/${detectJson.job.id}`, {
    headers: { Cookie: headers.Cookie },
  });
  const jobJson = await readJson(jobResponse, 'job fetch');
  if (!jobResponse.ok || !jobJson.image_signed_url) {
    throw new Error(`job fetch failed: ${JSON.stringify(jobJson)}`);
  }

  console.log('[7/8] exporting single YOLO annotation');
  const yoloResponse = await fetch(
    `${appUrl}/api/ai/detection-jobs/${detectJson.job.id}/export-yolo`,
    { headers: { Cookie: headers.Cookie } }
  );
  const yoloJson = await readJson(yoloResponse, 'yolo export');
  if (!yoloResponse.ok || !yoloJson.annotation) {
    throw new Error(`yolo export failed: ${JSON.stringify(yoloJson)}`);
  }

  console.log('[8/8] exporting YOLO dataset manifest');
  const datasetResponse = await fetch(
    `${appUrl}/api/ai/datasets/yolo?signed_urls=true`,
    { headers: { Cookie: headers.Cookie } }
  );
  const datasetJson = await readJson(datasetResponse, 'dataset export');
  if (!datasetResponse.ok || !Array.isArray(datasetJson.items)) {
    throw new Error(`dataset export failed: ${JSON.stringify(datasetJson)}`);
  }

  if (process.env.E2E_EXPORT_PATH) {
    await writeFile(process.env.E2E_EXPORT_PATH, JSON.stringify(datasetJson, null, 2));
    console.log(`[export] wrote ${process.env.E2E_EXPORT_PATH}`);
  }

  let materializeJson = null;
  if (process.env.E2E_MATERIALIZE === 'true') {
    console.log('[export] materializing YOLO dataset locally');
    const materializeResponse = await fetch(`${appUrl}/api/ai/datasets/yolo/materialize`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        outputDir: process.env.E2E_MATERIALIZE_OUTPUT ?? 'datasets/ingredients-yolo',
        includeAuto: true,
      }),
    });
    materializeJson = await readJson(materializeResponse, 'materialize dataset');
    if (!materializeResponse.ok || !materializeJson.success) {
      throw new Error(`materialize failed: ${JSON.stringify(materializeJson)}`);
    }
  }

  console.log(
    JSON.stringify(
      {
        jobId: detectJson.job.id,
        storedImage: detectJson.job.image_storage_path,
        detections: detectJson.detections.length,
        signedImageUrl: Boolean(jobJson.image_signed_url),
        yoloAnnotation: yoloJson.annotation,
        datasetItems: datasetJson.items.length,
        datasetClasses: datasetJson.classes,
        materialized: materializeJson
          ? {
              outputDir: materializeJson.output_dir,
              images: materializeJson.image_count,
              labels: materializeJson.label_count,
            }
          : null,
      },
      null,
      2
    )
  );

  if (process.env.E2E_CLEANUP === 'true') {
    console.log('[cleanup] removing test storage objects and user');
    const userId = detectJson.job.image_storage_path?.split('/')?.[0];
    if (userId) {
      const { data: files } = await admin.storage.from('ingredient-images').list(userId);
      if (files && files.length > 0) {
        await admin.storage
          .from('ingredient-images')
          .remove(files.map((file) => `${userId}/${file.name}`));
      }
      await admin.auth.admin.deleteUser(userId);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
