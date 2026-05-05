import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
type MealType = (typeof MEAL_TYPES)[number];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

interface AIEntryInput {
  custom_food_name?: string;
  quantity_g?: number;
  calories?: number;
  protein_g?: number;
  fat_g?: number;
  carbs_g?: number;
  ai_confidence_score?: number;
}

interface CreateBody {
  meal_type?: string;
  logged_date?: string;
  notes?: string | null;
  entries?: AIEntryInput[];
}

function isFiniteNonNegative(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0;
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

    const body = (await request.json()) as CreateBody;

    if (!body.meal_type || !MEAL_TYPES.includes(body.meal_type as MealType)) {
      return NextResponse.json(
        { error: `meal_type must be one of ${MEAL_TYPES.join(', ')}` },
        { status: 400 }
      );
    }
    if (body.logged_date && !ISO_DATE.test(body.logged_date)) {
      return NextResponse.json(
        { error: 'logged_date must be YYYY-MM-DD' },
        { status: 400 }
      );
    }
    if (!Array.isArray(body.entries) || body.entries.length === 0) {
      return NextResponse.json(
        { error: 'entries must be a non-empty array' },
        { status: 400 }
      );
    }
    if (body.entries.length > 20) {
      return NextResponse.json(
        { error: 'entries must contain at most 20 items' },
        { status: 400 }
      );
    }

    const validated = body.entries.map((e, idx) => {
      if (typeof e.custom_food_name !== 'string' || e.custom_food_name.trim().length === 0) {
        throw new Error(`entries[${idx}].custom_food_name is required`);
      }
      if (e.custom_food_name.length > 200) {
        throw new Error(`entries[${idx}].custom_food_name must be <= 200 chars`);
      }
      if (
        typeof e.quantity_g !== 'number' ||
        !Number.isFinite(e.quantity_g) ||
        e.quantity_g <= 0 ||
        e.quantity_g > 5000
      ) {
        throw new Error(`entries[${idx}].quantity_g must be 0 < q <= 5000`);
      }
      if (
        !isFiniteNonNegative(e.calories) ||
        !isFiniteNonNegative(e.protein_g) ||
        !isFiniteNonNegative(e.fat_g) ||
        !isFiniteNonNegative(e.carbs_g)
      ) {
        throw new Error(`entries[${idx}] nutrition fields must be finite and >= 0`);
      }
      const confidence =
        typeof e.ai_confidence_score === 'number' &&
        Number.isFinite(e.ai_confidence_score) &&
        e.ai_confidence_score >= 0 &&
        e.ai_confidence_score <= 1
          ? e.ai_confidence_score
          : null;

      return {
        custom_food_name: e.custom_food_name.trim(),
        quantity_g: e.quantity_g,
        calories: e.calories,
        protein_g: e.protein_g,
        fat_g: e.fat_g,
        carbs_g: e.carbs_g,
        ai_confidence_score: confidence,
      };
    });

    const mealType = body.meal_type as MealType;
    const loggedDate = body.logged_date ?? localTodayISO();

    const { data: log, error: logErr } = await supabase
      .from('meal_logs')
      .upsert(
        {
          user_id: user.id,
          logged_date: loggedDate,
          meal_type: mealType,
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
        },
        { onConflict: 'user_id,logged_date,meal_type' }
      )
      .select('id')
      .single();
    if (logErr || !log) {
      return NextResponse.json(
        { error: logErr?.message ?? 'failed to create meal log' },
        { status: 500 }
      );
    }

    const rows = validated.map((v) => ({
      meal_log_id: log.id,
      user_id: user.id,
      food_item_id: null,
      custom_food_name: v.custom_food_name,
      quantity_g: v.quantity_g,
      calories: v.calories,
      protein_g: v.protein_g,
      fat_g: v.fat_g,
      carbs_g: v.carbs_g,
      ai_analyzed: true,
      ai_confidence_score: v.ai_confidence_score,
    }));

    const { data: entries, error: entryErr } = await supabase
      .from('meal_entries')
      .insert(rows)
      .select('id');
    if (entryErr) {
      return NextResponse.json({ error: entryErr.message }, { status: 500 });
    }

    return NextResponse.json(
      { count: entries?.length ?? 0, ids: entries?.map((e) => e.id) ?? [] },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    if (err instanceof Error && err.message.startsWith('entries[')) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error('POST /api/meals/from-ai error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function localTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
