import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

interface CreateBody {
  logged_date?: string;
  weight_kg?: number;
  body_fat_pct?: number | null;
  notes?: string | null;
}

function localTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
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

    if (
      typeof body.weight_kg !== 'number' ||
      !Number.isFinite(body.weight_kg) ||
      body.weight_kg <= 0 ||
      body.weight_kg > 500
    ) {
      return NextResponse.json({ error: 'weight_kg must be 0 < n <= 500' }, { status: 400 });
    }
    if (body.logged_date && !ISO_DATE.test(body.logged_date)) {
      return NextResponse.json({ error: 'logged_date must be YYYY-MM-DD' }, { status: 400 });
    }

    let bodyFat: number | null = null;
    if (body.body_fat_pct !== undefined && body.body_fat_pct !== null) {
      if (
        typeof body.body_fat_pct !== 'number' ||
        !Number.isFinite(body.body_fat_pct) ||
        body.body_fat_pct < 0 ||
        body.body_fat_pct > 70
      ) {
        return NextResponse.json({ error: 'body_fat_pct must be 0..70' }, { status: 400 });
      }
      bodyFat = body.body_fat_pct;
    }

    let notes: string | null = null;
    if (typeof body.notes === 'string') {
      notes = body.notes.length > 500 ? body.notes.slice(0, 500) : body.notes;
    }

    const loggedDate = body.logged_date ?? localTodayISO();

    const { data, error } = await supabase
      .from('weight_logs')
      .upsert(
        {
          user_id: user.id,
          logged_date: loggedDate,
          weight_kg: body.weight_kg,
          body_fat_pct: bodyFat,
          notes,
        },
        { onConflict: 'user_id,logged_date' }
      )
      .select('*')
      .single();
    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? 'failed to upsert' }, { status: 500 });
    }

    return NextResponse.json({ weight_log: data }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('POST /api/weight-logs error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
