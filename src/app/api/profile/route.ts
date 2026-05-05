import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'active', 'very_active'] as const;
const TRAINING_GOALS = ['muscle_gain', 'fat_loss', 'maintenance', 'recomposition'] as const;
const GENDERS = ['male', 'female', 'other'] as const;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

interface PatchBody {
  display_name?: string | null;
  gender?: string | null;
  birth_date?: string | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  body_fat_pct?: number | null;
  activity_level?: string;
  training_goal?: string;
  goal_calories?: number;
  goal_protein_g?: number;
  goal_fat_g?: number;
  goal_carbs_g?: number;
}

function isPositive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isNonNegative(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0;
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as PatchBody;
    const update: Record<string, unknown> = {};

    if (body.display_name !== undefined) {
      if (body.display_name === null) update.display_name = null;
      else if (typeof body.display_name === 'string' && body.display_name.length <= 100) {
        update.display_name = body.display_name.trim() || null;
      } else {
        return NextResponse.json({ error: 'display_name invalid' }, { status: 400 });
      }
    }

    if (body.gender !== undefined) {
      if (body.gender === null) update.gender = null;
      else if (typeof body.gender === 'string' && (GENDERS as readonly string[]).includes(body.gender)) {
        update.gender = body.gender;
      } else {
        return NextResponse.json({ error: `gender must be one of ${GENDERS.join(', ')}` }, { status: 400 });
      }
    }

    if (body.birth_date !== undefined) {
      if (body.birth_date === null) update.birth_date = null;
      else if (typeof body.birth_date === 'string' && ISO_DATE.test(body.birth_date)) {
        update.birth_date = body.birth_date;
      } else {
        return NextResponse.json({ error: 'birth_date must be YYYY-MM-DD' }, { status: 400 });
      }
    }

    if (body.height_cm !== undefined) {
      if (body.height_cm === null) update.height_cm = null;
      else if (isPositive(body.height_cm) && body.height_cm <= 300) update.height_cm = body.height_cm;
      else return NextResponse.json({ error: 'height_cm must be 0 < n <= 300' }, { status: 400 });
    }

    if (body.weight_kg !== undefined) {
      if (body.weight_kg === null) update.weight_kg = null;
      else if (isPositive(body.weight_kg) && body.weight_kg <= 500) update.weight_kg = body.weight_kg;
      else return NextResponse.json({ error: 'weight_kg must be 0 < n <= 500' }, { status: 400 });
    }

    if (body.body_fat_pct !== undefined) {
      if (body.body_fat_pct === null) update.body_fat_pct = null;
      else if (isNonNegative(body.body_fat_pct) && body.body_fat_pct <= 70) update.body_fat_pct = body.body_fat_pct;
      else return NextResponse.json({ error: 'body_fat_pct must be 0..70' }, { status: 400 });
    }

    if (body.activity_level !== undefined) {
      if (typeof body.activity_level === 'string' && (ACTIVITY_LEVELS as readonly string[]).includes(body.activity_level)) {
        update.activity_level = body.activity_level;
      } else {
        return NextResponse.json({ error: `activity_level must be one of ${ACTIVITY_LEVELS.join(', ')}` }, { status: 400 });
      }
    }

    if (body.training_goal !== undefined) {
      if (typeof body.training_goal === 'string' && (TRAINING_GOALS as readonly string[]).includes(body.training_goal)) {
        update.training_goal = body.training_goal;
      } else {
        return NextResponse.json({ error: `training_goal must be one of ${TRAINING_GOALS.join(', ')}` }, { status: 400 });
      }
    }

    if (body.goal_calories !== undefined) {
      if (isPositive(body.goal_calories) && body.goal_calories <= 10000) update.goal_calories = Math.round(body.goal_calories);
      else return NextResponse.json({ error: 'goal_calories must be 0 < n <= 10000' }, { status: 400 });
    }

    for (const key of ['goal_protein_g', 'goal_fat_g', 'goal_carbs_g'] as const) {
      const v = body[key];
      if (v !== undefined) {
        if (isNonNegative(v) && v <= 1000) update[key] = v;
        else return NextResponse.json({ error: `${key} must be 0 <= n <= 1000` }, { status: 400 });
      }
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'no fields to update' }, { status: 400 });
    }

    update.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('profiles')
      .update(update)
      .eq('id', user.id)
      .select('*')
      .single();
    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? 'update failed' }, { status: 500 });
    }

    return NextResponse.json({ profile: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('PATCH /api/profile error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
