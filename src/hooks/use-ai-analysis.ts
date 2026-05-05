'use client';

import { useCallback, useRef, useState } from 'react';
import { fileToBase64, getMimeType, resizeImage } from '@/lib/utils/image';
import type { FoodAnalysisResponse, FoodAnalysisResult } from '@/types/ai';

export type AIAnalysisStatus =
  | 'idle'
  | 'preparing'
  | 'analyzing'
  | 'success'
  | 'error';

interface State {
  status: AIAnalysisStatus;
  result: FoodAnalysisResult | null;
  error: string | null;
}

const INITIAL: State = { status: 'idle', result: null, error: null };

export function useAIAnalysis() {
  const [state, setState] = useState<State>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);
  const lastFileRef = useRef<File | null>(null);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const reset = useCallback(() => {
    cancel();
    lastFileRef.current = null;
    setState(INITIAL);
  }, [cancel]);

  const analyze = useCallback(async (file: File) => {
    cancel();
    lastFileRef.current = file;
    const controller = new AbortController();
    abortRef.current = controller;

    setState({ status: 'preparing', result: null, error: null });

    try {
      const resized = await resizeImage(file, 1600, 1600, 0.85);
      const resizedFile = new File([resized], file.name, { type: 'image/jpeg' });
      const base64 = await fileToBase64(resizedFile);
      const mimeType = getMimeType(resizedFile);

      if (controller.signal.aborted) return;

      setState({ status: 'analyzing', result: null, error: null });

      const res = await fetch('/api/ai/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
        signal: controller.signal,
      });

      const json = (await res.json().catch(() => ({}))) as FoodAnalysisResponse;

      if (!res.ok || !json.success || !json.result) {
        throw new Error(json.error ?? `分析に失敗しました (HTTP ${res.status})`);
      }

      if (controller.signal.aborted) return;

      setState({ status: 'success', result: json.result, error: null });
    } catch (err: unknown) {
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        return;
      }
      const message = err instanceof Error ? err.message : '分析に失敗しました';
      setState({ status: 'error', result: null, error: message });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [cancel]);

  const retry = useCallback(() => {
    if (lastFileRef.current) analyze(lastFileRef.current);
  }, [analyze]);

  return {
    status: state.status,
    result: state.result,
    error: state.error,
    analyze,
    retry,
    cancel,
    reset,
    isWorking: state.status === 'preparing' || state.status === 'analyzing',
  };
}
