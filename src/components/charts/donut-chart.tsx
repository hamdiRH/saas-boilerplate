import { TONE_CLASSES } from '@/components/charts/tones';
import type { ChartTone } from '@/components/charts/tones';
import { percentOf } from '@/libs/chart-geometry';
import { cn } from '@/utils/cn';

export interface DonutSlice {
  key: string;
  label: string;
  tone: ChartTone;
  value: number;
}

const RADIUS = 42;

export function DonutChart({
  caption,
  centerLabel,
  className,
  emptyLabel,
  slices,
}: {
  caption: string;
  centerLabel: string;
  className?: string;
  emptyLabel: string;
  slices: DonutSlice[];
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const visible = slices.filter((slice) => slice.value > 0);
  const starts = visible.map((_, index) =>
    visible.slice(0, index).reduce((sum, slice) => sum + (slice.value / total) * 100, 0),
  );

  return (
    <figure
      className={cn('flex flex-col items-center gap-5 sm:flex-row sm:items-center', className)}
    >
      <figcaption className="sr-only">{caption}</figcaption>
      <div className="relative size-40 shrink-0">
        <svg aria-hidden viewBox="0 0 100 100" className="size-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            className="stroke-muted"
            strokeWidth="11"
          />
          {visible.map((slice, index) => {
            const share = (slice.value / total) * 100;
            const start = starts[index] ?? 0;
            return (
              <circle
                key={slice.key}
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                pathLength="100"
                strokeWidth="11"
                strokeDasharray={`${Math.max(share - 1.2, 0.4)} ${100 - Math.max(share - 1.2, 0.4)}`}
                strokeDashoffset={-start}
                strokeLinecap="round"
                className={TONE_CLASSES[slice.tone].stroke}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-heading text-3xl font-semibold tabular-nums">{total}</span>
          <span className="text-muted-foreground text-xs">{centerLabel}</span>
        </div>
      </div>

      {total === 0 ? (
        <p className="text-muted-foreground text-sm">{emptyLabel}</p>
      ) : (
        <ul className="w-full min-w-0 flex-1 space-y-2.5">
          {slices.map((slice) => (
            <li key={slice.key} className="flex items-center gap-3 text-sm">
              <span
                aria-hidden
                className={cn('size-2.5 shrink-0 rounded-full', TONE_CLASSES[slice.tone].bg)}
              />
              <span className="min-w-0 flex-1 truncate">{slice.label}</span>
              <span className="font-medium tabular-nums">{slice.value}</span>
              <span className="text-muted-foreground w-10 text-end text-xs tabular-nums">
                {percentOf(slice.value, total)}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
