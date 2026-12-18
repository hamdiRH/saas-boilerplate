import type { CSSProperties } from 'react';

import { TONE_CLASSES } from '@/components/charts/tones';
import type { ChartTone } from '@/components/charts/tones';
import { niceMax, pickLabels } from '@/libs/chart-geometry';
import { cn } from '@/utils/cn';

export function BarChart({
  caption,
  className,
  labels,
  seriesLabel,
  tickLabels,
  tone = 'brand',
  values,
}: {
  caption: string;
  className?: string;
  labels: string[];
  seriesLabel: string;
  tickLabels: string[];
  tone?: ChartTone;
  values: number[];
}) {
  const ceiling = niceMax(Math.max(...values, 0));
  const ticks = pickLabels(tickLabels, 5);

  return (
    <figure className={cn('space-y-2', className)}>
      <figcaption className="sr-only">{caption}</figcaption>
      <div className="flex h-44 items-end gap-1">
        {values.map((value, index) => (
          <div
            key={labels[index]}
            className="group relative flex h-full flex-1 items-end justify-center"
          >
            <div
              style={
                {
                  '--h': `${Math.max((value / ceiling) * 100, value > 0 ? 4 : 1.5)}%`,
                } as CSSProperties
              }
              className={cn(
                'h-(--h) w-full max-w-5 rounded-t-md opacity-90 transition-opacity group-hover:opacity-100',
                value > 0 ? TONE_CLASSES[tone].bg : 'bg-muted',
              )}
            />
            <div
              aria-hidden
              className="bg-popover text-popover-foreground border-border pointer-events-none absolute bottom-full z-10 mb-1 rounded-md border px-2 py-1 text-xs whitespace-nowrap opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
            >
              {labels[index]}: <span className="font-medium tabular-nums">{value}</span>
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden className="text-muted-foreground flex justify-between text-xs">
        {ticks.map((tick) => (
          <span key={tick.index}>{tick.label}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{caption}</th>
            <th scope="col">{seriesLabel}</th>
          </tr>
        </thead>
        <tbody>
          {labels.map((label, index) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{values[index] ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function BarList({
  className,
  emptyLabel,
  items,
}: {
  className?: string;
  emptyLabel: string;
  items: { key: string; label: string; tone?: ChartTone; value: number }[];
}) {
  const max = Math.max(...items.map((item) => item.value), 1);
  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">{emptyLabel}</p>;
  }
  return (
    <ul className={cn('space-y-3', className)}>
      {items.map((item) => (
        <li key={item.key} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{item.label}</span>
            <span className="font-medium tabular-nums">{item.value}</span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div
              style={{ '--w': `${Math.max((item.value / max) * 100, 3)}%` } as CSSProperties}
              className={cn('h-full w-(--w) rounded-full', TONE_CLASSES[item.tone ?? 'brand'].bg)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
