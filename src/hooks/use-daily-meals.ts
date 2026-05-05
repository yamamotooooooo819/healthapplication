'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { FoodItem, MealEntry, MealLog } from '@/types/database';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealEntryWithFood extends MealEntry {
  meal_type: MealType;
  food_item: Pick<FoodItem, 'id' | 'name' | 'name_en' | 'serving_unit'> | null;
}

export interface MealTotals {
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  count: number;
}

interface FetchedRow extends MealEntry {
  meal_logs: Pick<MealLog, 'meal_type' | 'logged_date'> | null;
  food_items: Pick<FoodItem, 'id' | 'name' | 'name_en' | 'serving_unit'> | null;
}

const EMPTY_TOTALS: MealTotals = {
  calories: 0,
  protein_g: 0,
  fat_g: 0,
  carbs_g: 0,
  count: 0,
};

const sumTotals = (entries: MealEntryWithFood[]): MealTotals =>
  entries.reduce<MealTotals>(
    (acc, e) => ({
      calories: acc.calories + Number(e.calories ?? 0),
      protein_g: acc.protein_g + Number(e.protein_g ?? 0),
      fat_g: acc.fat_g + Number(e.fat_g ?? 0),
      carbs_g: acc.carbs_g + Number(e.carbs_g ?? 0),
      count: acc.count + 1,
    }),
    EMPTY_TOTALS
  );

export function useDailyMeals(loggedDate: string) {
  const [entries, setEntries] = useState<MealEntryWithFood[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const refetch = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      setLoading(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (!cancelled) {
          setEntries([]);
          setLoading(false);
        }
        return;
      }

      const { data, error: err } = await supabase
        .from('meal_entries')
        .select(
          `id, meal_log_id, user_id, food_item_id, custom_food_name,
           quantity_g, calories, protein_g, fat_g, carbs_g,
           ai_analyzed, ai_confidence_score, ai_image_url, created_at,
           meal_logs!inner ( meal_type, logged_date ),
           food_items ( id, name, name_en, serving_unit )`
        )
        .eq('user_id', user.id)
        .eq('meal_logs.logged_date', loggedDate)
        .order('created_at', { ascending: true })
        .returns<FetchedRow[]>();

      if (cancelled) return;

      if (err) {
        setError(err.message);
        setEntries([]);
        setLoading(false);
        return;
      }

      const flattened: MealEntryWithFood[] = (data ?? []).map((row) => ({
        ...row,
        meal_type: (row.meal_logs?.meal_type ?? 'snack') as MealType,
        food_item: row.food_items,
      }));

      setEntries(flattened);
      setLoading(false);

      channel = supabase
        .channel(`meal_entries:${user.id}:${loggedDate}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'meal_entries',
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            if (!cancelled) setVersion((v) => v + 1);
          }
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [loggedDate, version]);

  const byMealType = entries.reduce<Record<MealType, MealEntryWithFood[]>>(
    (acc, e) => {
      acc[e.meal_type].push(e);
      return acc;
    },
    { breakfast: [], lunch: [], dinner: [], snack: [] }
  );

  const totals = sumTotals(entries);
  const totalsByMealType: Record<MealType, MealTotals> = {
    breakfast: sumTotals(byMealType.breakfast),
    lunch: sumTotals(byMealType.lunch),
    dinner: sumTotals(byMealType.dinner),
    snack: sumTotals(byMealType.snack),
  };

  return {
    entries,
    byMealType,
    totals,
    totalsByMealType,
    loading,
    error,
    refetch,
  };
}
