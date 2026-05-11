'use client';

import { useCallback, useRef, useState } from 'react';
import { fileToBase64, getMimeType, resizeImage } from '@/lib/utils/image';
import type {
  DetectionCorrectionInput,
  DetectIngredientsResponse,
  IngredientDetectionJobRecord,
  IngredientDetectionRecord,
} from '@/types/vision';

type DetectionStatus = 'idle' | 'preparing' | 'detecting' | 'ready' | 'error';

interface State {
  status: DetectionStatus;
  job: IngredientDetectionJobRecord | null;
  detections: IngredientDetectionRecord[];
  imagePreviewUrl: string | null;
  error: string | null;
}

const INITIAL_STATE: State = {
  status: 'idle',
  job: null,
  detections: [],
  imagePreviewUrl: null,
  error: null,
};

export function useIngredientDetection() {
  const [state, setState] = useState<State>(INITIAL_STATE);
  const abortRef = useRef<AbortController | null>(null);
  const lastFileRef = useRef<File | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const reset = useCallback(() => {
    cancel();
    lastFileRef.current = null;
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setState(INITIAL_STATE);
  }, [cancel]);

  const detect = useCallback(
    async (file: File, mealType?: string) => {
      cancel();
      lastFileRef.current = file;
      const controller = new AbortController();
      abortRef.current = controller;
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      previewUrlRef.current = URL.createObjectURL(file);

      setState({
        status: 'preparing',
        job: null,
        detections: [],
        imagePreviewUrl: previewUrlRef.current,
        error: null,
      });

      try {
        const resized = await resizeImage(file, 1600, 1600, 0.9);
        const resizedFile = new File([resized], file.name, { type: 'image/jpeg' });
        const imageBase64 = await fileToBase64(resizedFile);
        const mimeType = getMimeType(resizedFile) as 'image/jpeg' | 'image/png' | 'image/webp';

        if (controller.signal.aborted) return;
        setState({
          status: 'detecting',
          job: null,
          detections: [],
          imagePreviewUrl: previewUrlRef.current,
          error: null,
        });

        const response = await fetch('/api/ai/detect-ingredients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64,
            mimeType,
            originalFileName: file.name,
            mealType,
            candidateLabels: [
              'hamburg steak',
              'hamburger steak',
              'sauce',
              'broccoli',
              'carrot',
              'potato',
              'rice',
              'bread',
              'chicken',
              'fish',
              'salad',
            ],
          }),
          signal: controller.signal,
        });

        const json = (await response.json().catch(() => ({}))) as DetectIngredientsResponse;
        if (!response.ok || !json.success || !json.job) {
          throw new Error(json.error ?? `ingredient detection failed (HTTP ${response.status})`);
        }

        if (controller.signal.aborted) return;

        setState({
          status: 'ready',
          job: json.job,
          detections: json.detections ?? [],
          imagePreviewUrl: previewUrlRef.current,
          error: null,
        });
      } catch (error: unknown) {
        if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
          return;
        }
        setState({
          status: 'error',
          job: null,
          detections: [],
          imagePreviewUrl: previewUrlRef.current,
          error: error instanceof Error ? error.message : 'ingredient detection failed',
        });
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [cancel]
  );

  const retry = useCallback(
    async (mealType?: string) => {
      if (lastFileRef.current) {
        await detect(lastFileRef.current, mealType);
      }
    },
    [detect]
  );

  const applyCorrections = useCallback((corrections: DetectionCorrectionInput[]) => {
    setState((current) => ({
      ...current,
      detections: current.detections.map((detection) => {
        const correction = corrections.find((item) => item.id === detection.id);
        if (!correction) return detection;
        return {
          ...detection,
          review_status: correction.review_status,
          corrected_label: correction.corrected_label ?? detection.corrected_label,
          bbox: correction.bbox ?? detection.bbox,
          mask_polygon:
            correction.mask_polygon !== undefined
              ? correction.mask_polygon
              : detection.mask_polygon,
        };
      }),
    }));
  }, []);

  return {
    ...state,
    detect,
    retry,
    cancel,
    reset,
    applyCorrections,
    isWorking: state.status === 'preparing' || state.status === 'detecting',
  };
}
