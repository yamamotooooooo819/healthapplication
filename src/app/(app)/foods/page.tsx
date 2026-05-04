'use client';

import Link from 'next/link';
import { FoodSearchBar } from '@/components/foods/food-search-bar';
import { FoodSearchResults } from '@/components/foods/food-search-results';
import { useFoodSearch } from '@/hooks/use-food-search';

export default function FoodsPage() {
  const { query, setQuery, results, loading, error, isStale, minQueryLength } =
    useFoodSearch();

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/dashboard"
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          ← ダッシュボードに戻る
        </Link>

        <header className="mb-6">
          <h1 className="text-3xl font-bold">食品検索</h1>
          <p className="text-gray-600 mt-1 text-sm">
            食品データベースから検索して栄養情報を確認できます
          </p>
        </header>

        <div className="mb-6">
          <FoodSearchBar
            value={query}
            onChange={setQuery}
            loading={loading || isStale}
            minQueryLength={minQueryLength}
          />
        </div>

        <FoodSearchResults
          query={query}
          results={results}
          loading={loading}
          error={error}
          minQueryLength={minQueryLength}
        />
      </div>
    </div>
  );
}
