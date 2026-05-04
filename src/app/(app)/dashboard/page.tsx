import { createServerSupabaseClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Card } from '@/components/ui/card';

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">ダッシュボード</h1>

        <Card className="p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">本日の栄養情報</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-sm text-gray-600">カロリー</p>
              <p className="text-2xl font-bold">0 / {profile?.goal_calories || 2500}</p>
              <p className="text-xs text-gray-500">kcal</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">タンパク質</p>
              <p className="text-2xl font-bold">0 / {profile?.goal_protein_g || 150}</p>
              <p className="text-xs text-gray-500">g</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">脂質</p>
              <p className="text-2xl font-bold">0 / {profile?.goal_fat_g || 70}</p>
              <p className="text-xs text-gray-500">g</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">炭水化物</p>
              <p className="text-2xl font-bold">0 / {profile?.goal_carbs_g || 300}</p>
              <p className="text-xs text-gray-500">g</p>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-6 text-center hover:shadow-lg transition-shadow">
            <h3 className="text-lg font-semibold mb-2">食事を記録</h3>
            <p className="text-gray-600 text-sm mb-4">本日の食事を追加します</p>
            <a href="/meals/add" className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              追加
            </a>
          </Card>

          <Card className="p-6 text-center hover:shadow-lg transition-shadow">
            <h3 className="text-lg font-semibold mb-2">食品検索</h3>
            <p className="text-gray-600 text-sm mb-4">食品データベースから検索</p>
            <a href="/foods" className="inline-block px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
              検索
            </a>
          </Card>

          <Card className="p-6 text-center hover:shadow-lg transition-shadow">
            <h3 className="text-lg font-semibold mb-2">プロフィール</h3>
            <p className="text-gray-600 text-sm mb-4">目標を設定・変更</p>
            <a href="/profile" className="inline-block px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700">
              設定
            </a>
          </Card>
        </div>

        <div className="mt-8">
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="text-red-600 hover:text-red-700 text-sm">
              ログアウト
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
