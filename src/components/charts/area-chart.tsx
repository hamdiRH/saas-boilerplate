import { useId } from 'react';
import type { CSSProperties } from 'react';

import { TONE_CLASSES } from '@/components/charts/tones';
import type { ChartTone } from '@/components/charts/tones';
import { Wipe } from '@/components/motion/motion';
import { areaPath, linePath, niceMax, pickLabels, scalePoints } from '@/libs/chart-geometry';
import { cn } from '@/utils/cn';

export interface AreaSeries {
  key: string;
  label: string;
  tone: ChartTone;
  values: number[];
}

const GRID_LINES = [0, 25, 50, 75, 100];

function tooltipAlign(index: number, count: number) {
  if (index < count * 0.18) {
    return 'start-0';
  }
  if (index > count * 0.82) {
    return 'end-0';
  }
  return 'start-1/2 -translate-x-1/2';
}

export function AreaChart({
  caption,
  className,
  labels,
  series,
  tickLabels,
}: {
  caption: string;
  className?: string;
  labels: string[];
  series: AreaSeries[];
  tickLabels: string[];
}) {
  const id = useId();
  const ceiling = niceMax(Math.max(...series.flatMap((item) => item.values), 0));
  const count = labels.length;
  const ticks = pickLabels(tickLabels, 5);

  return (
    <figure className={cn('space-y-3', className)}>
      <figcaption className="sr-only">{caption}</figcaption>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {series.map((item) => (
          <span key={item.key} className="text-muted-foreground flex items-center gap-2 text-xs">
            <span aria-hidden className={cn('size-2.5 rounded-full', TONE_CLASSES[item.tone].bg)} />
            {item.label}
          </span>
        ))}
      </div>

      <div className="flex gap-3">
        <div
          aria-hidden
          className="text-muted-foreground flex h-56 flex-col justify-between text-end text-xs tabular-nums"
        >
          {GRID_LINES.toReversed().map((line) => (
            <span key={line}>{Math.round((ceiling * line) / 100)}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-56">
            <Wipe className="absolute inset-0">
              <svg
                aria-hidden
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="size-full overflow-visible"
              >
                {GRID_LINES.map((line) => (
                  <line
                    key={line}
                    x1="0"
                    x2="100"
                    y1={line}
                    y2={line}
                    className="stroke-border"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {series.map((item) => {
                  const points = scalePoints(item.values, ceiling);
                  return (
                    <g key={item.key} className={TONE_CLASSES[item.tone].text}>
                      <defs>
                        <linearGradient id={`${id}-${item.key}`} x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path d={areaPath(points)} fill={`url(#${id}-${item.key})`} />
                      <path
                        d={linePath(points)}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  );
                })}
              </svg>
            </Wipe>

            <div className="absolute inset-0 flex">
              {labels.map((label, index) => (
                <div key={label} className="group relative flex-1">
                  <span className="bg-border pointer-events-none absolute inset-y-0 start-1/2 w-px opacity-0 transition-opacity group-hover:opacity-100" />
                  {series.map((item) => (
                    <span
                      key={item.key}
                      aria-hidden
                      style={
                        {
                          '--y': `${100 - ((item.values[index] ?? 0) / ceiling) * 100}%`,
                        } as CSSProperties
                      }
                      className={cn(
                        'ring-card pointer-events-none absolute start-1/2 top-(--y) size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 ring-2 transition-opacity group-hover:opacity-100',
                        TONE_CLASSES[item.tone].bg,
                      )}
                    />
                  ))}
                  <div
                    aria-hidden
                    className={cn(
                      'bg-popover text-popover-foreground border-border pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border p-2.5 text-xs opacity-0 shadow-lg transition-opacity group-hover:opacity-100',
                      tooltipAlign(index, count),
                    )}
                  >
                    <p className="mb-1.5 font-medium">{label}</p>
                    {series.map((item) => (
                      <p key={item.key} className="flex items-center justify-between gap-4">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <span className={cn('size-2 rounded-full', TONE_CLASSES[item.tone].bg)} />
                          {item.label}
                        </span>
                        <span className="font-medium tabular-nums">{item.values[index] ?? 0}</span>
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            aria-hidden
            className="text-muted-foreground relative mt-2 flex justify-between text-xs"
          >
            {ticks.map((tick) => (
              <span key={tick.index}>{tick.label}</span>
            ))}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{caption}</th>
            {series.map((item) => (
              <th key={item.key} scope="col">
                {item.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, index) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {series.map((item) => (
                <td key={item.key}>{item.values[index] ?? 0}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
