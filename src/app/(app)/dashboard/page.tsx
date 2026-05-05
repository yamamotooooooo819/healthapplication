import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DashboardClient } from '@/components/dashboard/dashboard-client';
import { DEFAULT_GOALS, type UserGoals } from '@/hooks/use-user-goals';
import { formatJapaneseDateShort } from '@/lib/utils/date';

function localTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, goal_calories, goal_protein_g, goal_fat_g, goal_carbs_g')
    .eq('id', user.id)
    .maybeSingle();

  const initialGoals: UserGoals = profile
    ? {
        calories: profile.goal_calories ?? DEFAULT_GOALS.calories,
        protein_g: profile.goal_protein_g ?? DEFAULT_GOALS.protein_g,
        fat_g: profile.goal_fat_g ?? DEFAULT_GOALS.fat_g,
        carbs_g: profile.goal_carbs_g ?? DEFAULT_GOALS.carbs_g,
      }
    : DEFAULT_GOALS;

  const today = localTodayISO();
  const greetingName = profile?.display_name?.trim() || user.email?.split('@')[0] || 'ゲスト';

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-gray-500">{formatJapaneseDateShort(today)}</p>
            <h1 className="text-3xl font-bold mt-0.5">
              ようこそ、{greetingName} さん
            </h1>
          </div>
          <Link
            href="/meals/add"
            className="hidden md:inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
          >
            + 食事を追加
          </Link>
        </header>

        <DashboardClient loggedDate={today} initialGoals={initialGoals} />

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link
            href="/meals/add"
            className="md:hidden p-4 rounded-lg bg-blue-600 text-white text-center font-medium hover:bg-blue-700"
          >
            + 食事を追加
          </Link>
          <Link
            href="/foods"
            className="p-4 rounded-lg bg-white border border-gray-200 text-center text-sm font-medium hover:border-green-400 hover:bg-green-50"
          >
            🔍 食品を検索
          </Link>
          <Link
            href="/history"
            className="p-4 rounded-lg bg-white border border-gray-200 text-center text-sm font-medium hover:border-blue-400 hover:bg-blue-50"
          >
            📅 履歴
          </Link>
          <Link
            href="/profile"
            className="p-4 rounded-lg bg-white border border-gray-200 text-center text-sm font-medium hover:border-purple-400 hover:bg-purple-50"
          >
            ⚙️ 目標を設定
          </Link>
        </div>

        <div className="mt-6">
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="text-red-600 hover:text-red-700 text-sm"
            >
              ログアウト
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
