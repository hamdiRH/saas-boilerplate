import { Minus, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Sparkline } from '@/components/charts/sparkline';
import { IconTile, TONE_GLOW } from '@/components/layout/icon-tile';
import type { IconTone } from '@/components/layout/icon-tile';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/cn';

export function StatCard({
  className,
  hint,
  icon,
  label,
  spark,
  tone,
  trend,
  value,
}: {
  className?: string;
  hint?: ReactNode;
  icon: LucideIcon;
  label: string;
  spark?: number[];
  tone?: IconTone;
  trend?: { direction: 'flat' | 'up'; label: string };
  value: ReactNode;
}) {
  const TrendIcon = trend?.direction === 'up' ? TrendingUp : Minus;

  return (
    <div
      className={cn(
        'surface flex flex-col gap-4 rounded-2xl p-5',
        TONE_GLOW[tone ?? 'brand'],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <IconTile icon={icon} tone={tone} />
        {trend ? (
          <Badge variant={trend.direction === 'up' ? 'success' : 'secondary'}>
            <TrendIcon data-icon="inline-start" />
            {trend.label}
          </Badge>
        ) : null}
      </div>
      <div className="min-w-0">
        <p className="text-muted-foreground truncate text-sm">{label}</p>
        <p className="font-heading text-3xl leading-tight font-semibold tracking-tight">{value}</p>
        {hint ? <p className="text-muted-foreground mt-0.5 truncate text-xs">{hint}</p> : null}
      </div>
      {spark && spark.length > 1 ? <Sparkline values={spark} tone={tone ?? 'brand'} /> : null}
    </div>
  );
}
