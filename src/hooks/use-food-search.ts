'use client';

import { useDeferredValue, useEffect, useState } from 'react';
import type { FoodItem } from '@/types/database';

const MIN_QUERY_LENGTH = 2;

export function useFoodSearch() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [results, setResults] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isStale = query !== deferredQuery;

  useEffect(() => {
    const trimmed = deferredQuery.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const ac = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`/api/foods/search?q=${encodeURIComponent(trimmed)}`, { signal: ac.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`検索に失敗しました (HTTP ${res.status})`);
        }
        const json = (await res.json()) as { foods?: FoodItem[]; error?: string };
        if (json.error) throw new Error(json.error);
        setResults(json.foods ?? []);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : '検索に失敗しました');
        setResults([]);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });

    return () => ac.abort();
  }, [deferredQuery]);

  return {
    query,
    setQuery,
    results,
    loading,
    error,
    isStale,
    minQueryLength: MIN_QUERY_LENGTH,
  };
}
