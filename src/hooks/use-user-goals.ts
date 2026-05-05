'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  DEFAULT_CALORIE_GOAL,
  DEFAULT_PROTEIN_GOAL,
  DEFAULT_FAT_GOAL,
  DEFAULT_CARBS_GOAL,
} from '@/lib/constants';

export interface UserGoals {
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
}

export const DEFAULT_GOALS: UserGoals = {
  calories: DEFAULT_CALORIE_GOAL,
  protein_g: DEFAULT_PROTEIN_GOAL,
  fat_g: DEFAULT_FAT_GOAL,
  carbs_g: DEFAULT_CARBS_GOAL,
};

export function useUserGoals(initial?: UserGoals) {
  const [goals, setGoals] = useState<UserGoals>(initial ?? DEFAULT_GOALS);
  const [loading, setLoading] = useState(initial === undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (!cancelled) setLoading(false);
        return;
      }

      const { data, error: err } = await supabase
        .from('profiles')
        .select('goal_calories, goal_protein_g, goal_fat_g, goal_carbs_g')
        .eq('id', user.id)
        .maybeSingle();

      if (cancelled) return;

      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }

      if (data) {
        setGoals({
          calories: data.goal_calories ?? DEFAULT_CALORIE_GOAL,
          protein_g: data.goal_protein_g ?? DEFAULT_PROTEIN_GOAL,
          fat_g: data.goal_fat_g ?? DEFAULT_FAT_GOAL,
          carbs_g: data.goal_carbs_g ?? DEFAULT_CARBS_GOAL,
        });
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { goals, loading, error };
}
