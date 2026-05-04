import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { calculateNutritionFromFoodItem } from '@/lib/utils/nutrition';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
type MealType = (typeof MEAL_TYPES)[number];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

interface CreateBody {
  food_item_id?: string;
  quantity_g?: number;
  meal_type?: string;
  logged_date?: string;
  notes?: string | null;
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

    if (!body.food_item_id || typeof body.food_item_id !== 'string') {
      return NextResponse.json({ error: 'food_item_id is required' }, { status: 400 });
    }
    if (
      typeof body.quantity_g !== 'number' ||
      !Number.isFinite(body.quantity_g) ||
      body.quantity_g <= 0 ||
      body.quantity_g > 5000
    ) {
      return NextResponse.json(
        { error: 'quantity_g must be a positive number up to 5000' },
        { status: 400 }
      );
    }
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

    const mealType = body.meal_type as MealType;
    const loggedDate = body.logged_date ?? localTodayISO();

    const { data: food, error: foodErr } = await supabase
      .from('food_items')
      .select(
        'id, calories_per_100g, protein_per_100g, fat_per_100g, carbs_per_100g'
      )
      .eq('id', body.food_item_id)
      .single();
    if (foodErr || !food) {
      return NextResponse.json({ error: 'food_item not found' }, { status: 404 });
    }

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

    const nutrition = calculateNutritionFromFoodItem(
      food.calories_per_100g,
      food.protein_per_100g,
      food.fat_per_100g,
      food.carbs_per_100g,
      body.quantity_g
    );

    const { data: entry, error: entryErr } = await supabase
      .from('meal_entries')
      .insert({
        meal_log_id: log.id,
        user_id: user.id,
        food_item_id: food.id,
        quantity_g: body.quantity_g,
        ...nutrition,
      })
      .select('*')
      .single();
    if (entryErr || !entry) {
      return NextResponse.json(
        { error: entryErr?.message ?? 'failed to insert meal entry' },
        { status: 500 }
      );
    }

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('POST /api/meals error:', err);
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
