'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card } from '@/components/ui/card';
import { MACRO_COLORS } from '@/lib/constants';

interface PFCChartProps {
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  totalCalories: number;
}

interface SliceDatum {
  name: string;
  key: 'protein' | 'fat' | 'carbs';
  value: number;
  grams: number;
}

export function PFCChart({ protein_g, fat_g, carbs_g, totalCalories }: PFCChartProps) {
  const proteinCals = protein_g * 4;
  const fatCals = fat_g * 9;
  const carbsCals = carbs_g * 4;
  const sum = proteinCals + fatCals + carbsCals;

  const data: SliceDatum[] = sum > 0
    ? [
        { name: 'タンパク質', key: 'protein', value: proteinCals, grams: protein_g },
        { name: '脂質', key: 'fat', value: fatCals, grams: fat_g },
        { name: '炭水化物', key: 'carbs', value: carbsCals, grams: carbs_g },
      ]
    : [{ name: '記録なし', key: 'carbs', value: 1, grams: 0 }];

  const isEmpty = sum === 0;

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">PFC バランス</h2>

      <div className="relative h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={isEmpty ? 0 : 2}
              dataKey="value"
              stroke="none"
              isAnimationActive={!isEmpty}
            >
              {data.map((d) => (
                <Cell
                  key={d.key}
                  fill={isEmpty ? '#e5e7eb' : MACRO_COLORS[d.key]}
                />
              ))}
            </Pie>
            {!isEmpty && (
              <Tooltip
                formatter={(value, _name, item) => {
                  const numeric = typeof value === 'number' ? value : Number(value);
                  const datum = item.payload as SliceDatum;
                  const pct = sum > 0 ? Math.round((numeric / sum) * 100) : 0;
                  return [`${datum.grams} g (${pct}%)`, datum.name];
                }}
                contentStyle={{ fontSize: 12 }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-2xl font-bold tabular-nums">{Math.round(totalCalories)}</p>
          <p className="text-xs text-gray-500">kcal</p>
        </div>
      </div>

      <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
        {(['protein', 'fat', 'carbs'] as const).map((k) => {
          const grams = k === 'protein' ? protein_g : k === 'fat' ? fat_g : carbs_g;
          const cals = k === 'protein' ? proteinCals : k === 'fat' ? fatCals : carbsCals;
          const pct = sum > 0 ? Math.round((cals / sum) * 100) : 0;
          const label = k === 'protein' ? 'P' : k === 'fat' ? 'F' : 'C';
          return (
            <li key={k} className="text-xs">
              <span
                className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                style={{ backgroundColor: MACRO_COLORS[k] }}
              />
              <span className="font-semibold">{label}</span>{' '}
              <span className="tabular-nums">{grams} g</span>
              <span className="block text-gray-500">{pct}%</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
