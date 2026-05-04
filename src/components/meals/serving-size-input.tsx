'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ServingSizeInputProps {
  value: number;
  onChange: (next: number) => void;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
  disabled?: boolean;
}

export function ServingSizeInput({
  value,
  onChange,
  unit = 'g',
  step = 10,
  min = 1,
  max = 5000,
  disabled = false,
}: ServingSizeInputProps) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));

  return (
    <div className="flex items-stretch gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => onChange(clamp(Math.round((value - step) / step) * step))}
        disabled={disabled || value <= min}
        aria-label={`${step}${unit} 減らす`}
        className="px-3"
      >
        −
      </Button>

      <div className="relative flex-1">
        <Input
          type="number"
          inputMode="numeric"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          max={max}
          step={1}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n)) onChange(clamp(n));
            else onChange(min);
          }}
          disabled={disabled}
          className="h-10 text-center pr-8 text-base"
          aria-label="数量"
        />
        <span className="absolute inset-y-0 right-2 flex items-center text-sm text-gray-500 pointer-events-none">
          {unit}
        </span>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={() => onChange(clamp(Math.round((value + step) / step) * step))}
        disabled={disabled || value >= max}
        aria-label={`${step}${unit} 増やす`}
        className="px-3"
      >
        ＋
      </Button>
    </div>
  );
}
