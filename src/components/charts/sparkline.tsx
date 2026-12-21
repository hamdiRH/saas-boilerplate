import { useId } from 'react';

import { TONE_CLASSES } from '@/components/charts/tones';
import type { ChartTone } from '@/components/charts/tones';
import { Wipe } from '@/components/motion/motion';
import { areaPath, linePath, scalePoints } from '@/libs/chart-geometry';
import { cn } from '@/utils/cn';

export function Sparkline({
  className,
  tone = 'brand',
  values,
}: {
  className?: string;
  tone?: ChartTone;
  values: number[];
}) {
  const id = useId();
  const points = scalePoints(values, Math.max(...values, 1), 100, 100).map((point) => ({
    x: point.x,
    y: 6 + point.y * 0.88,
  }));

  return (
    <Wipe>
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className={cn('block h-10 w-full overflow-visible', TONE_CLASSES[tone].text, className)}
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath(points)} fill={`url(#${id})`} />
        <path
          d={linePath(points)}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </Wipe>
  );
}
