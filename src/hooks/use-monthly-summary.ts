'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { DailySummary } from '@/types/database';

interface FetchedRow {
  logged_date: string;
  calories: number | null;
  protein_g: number | null;
  fat_g: number | null;
  carbs_g: number | null;
}

export interface DailySummaryRow {
  logged_date: string;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
}

function lastDateOfMonth(year: number, month: number): string {
  // month is 1-indexed
  const d = new Date(Date.UTC(year, month, 0));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Fetch daily_summary rows for the given month (YYYY-MM).
 * Returns a map keyed by logged_date for O(1) lookup from CalendarGrid.
 */
export function useMonthlySummary(month: string) {
  const [rows, setRows] = useState<DailySummaryRow[]>([]);
  const [byDate, setByDate] = useState<Record<string, DailySummaryRow>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    (async () => {
      setLoading(true);
      setError(null);

      const m = month.match(/^(\d{4})-(\d{2})$/);
      if (!m) {
        setError('Invalid month');
        setLoading(false);
        return;
      }
      const year = Number(m[1]);
      const mon = Number(m[2]);
      const start = `${m[1]}-${m[2]}-01`;
      const end = lastDateOfMonth(year, mon);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (!cancelled) {
          setRows([]);
          setByDate({});
          setLoading(false);
        }
        return;
      }

      const { data, error: err } = await supabase
        .from('daily_summary')
        .select('logged_date, calories, protein_g, fat_g, carbs_g')
        .eq('user_id', user.id)
        .gte('logged_date', start)
        .lte('logged_date', end)
        .order('logged_date', { ascending: true })
        .returns<FetchedRow[]>();

      if (cancelled) return;

      if (err) {
        setError(err.message);
        setRows([]);
        setByDate({});
        setLoading(false);
        return;
      }

      const flat: DailySummaryRow[] = (data ?? []).map((r) => ({
        logged_date: r.logged_date,
        calories: Number(r.calories ?? 0),
        protein_g: Number(r.protein_g ?? 0),
        fat_g: Number(r.fat_g ?? 0),
        carbs_g: Number(r.carbs_g ?? 0),
      }));
      const map: Record<string, DailySummaryRow> = {};
      for (const r of flat) map[r.logged_date] = r;

      setRows(flat);
      setByDate(map);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [month]);

  return { rows, byDate, loading, error };
}

// Convenience: derive type alias from imported one to keep the file self-contained.
export type _ = DailySummary;
