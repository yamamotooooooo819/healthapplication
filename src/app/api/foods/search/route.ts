import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q');
    const limit = parseInt(searchParams.get('limit') || '20');

    if (!query || query.length < 2) {
      return NextResponse.json({ foods: [] });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    // Search using ILIKE for case-insensitive substring search
    const { data: foods, error } = await supabase
      .from('food_items')
      .select('*')
      .or(
        `name.ilike.%${query}%,name_en.ilike.%${query}%,brand.ilike.%${query}%,category.ilike.%${query}%`
      )
      .limit(limit);

    if (error) throw error;

    return NextResponse.json({ foods });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    console.error('Food search error:', error);

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
