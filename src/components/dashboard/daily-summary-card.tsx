'use client';

import { Card } from '@/components/ui/card';

interface DailySummaryCardProps {
  caloriesActual: number;
  caloriesGoal: number;
  caloriesRemaining: number;
  achievementPct: number;
  loading?: boolean;
}

const SIZE = 180;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ringColor(pct: number): string {
  if (pct >= 110) return '#ef4444';
  if (pct >= 95) return '#10b981';
  if (pct >= 70) return '#3b82f6';
  return '#9ca3af';
}

export function DailySummaryCard({
  caloriesActual,
  caloriesGoal,
  caloriesRemaining,
  achievementPct,
  loading = false,
}: DailySummaryCardProps) {
  const pct = Math.min(100, achievementPct);
  const dashOffset = CIRCUMFERENCE * (1 - pct / 100);
  const stroke = ringColor(achievementPct);

  return (
    <Card className="p-5 flex flex-col items-center" aria-busy={loading}>
      <h2 className="text-sm font-semibold text-gray-700 mb-3 self-start">
        本日のカロリー
      </h2>

      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} role="img" aria-label="カロリー達成率">
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={STROKE}
          />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={stroke}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            style={{ transition: 'stroke-dashoffset 400ms ease-out, stroke 200ms' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-3xl font-bold tabular-nums">
            {Math.round(caloriesActual)}
          </p>
          <p className="text-xs text-gray-500">/ {caloriesGoal} kcal</p>
          <p
            className="mt-1 text-xs font-medium"
            style={{ color: stroke }}
          >
            {achievementPct}%
          </p>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-600">
        {caloriesRemaining > 0 ? (
          <>
            残り <span className="font-semibold">{Math.round(caloriesRemaining)}</span> kcal
          </>
        ) : (
          <span className="text-emerald-600 font-medium">本日の目標達成！</span>
        )}
      </p>
    </Card>
  );
}
