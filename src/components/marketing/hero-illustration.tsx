import {
  ChartNoAxesColumn,
  Check,
  Rocket,
  ShieldCheck,
  FolderKanban,
  LayoutDashboard,
  Search,
  Settings,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Sparkline } from '@/components/charts/sparkline';
import { IconTile } from '@/components/layout/icon-tile';
import type { IconTone } from '@/components/layout/icon-tile';
import { Float, Rise } from '@/components/motion/motion';
import { cn } from '@/utils/cn';

const NAV: { icon: LucideIcon; active?: boolean }[] = [
  { icon: LayoutDashboard, active: true },
  { icon: FolderKanban },
  { icon: Users },
  { icon: ChartNoAxesColumn },
  { icon: Settings },
];

const TILES: { icon: LucideIcon; tone: IconTone; spark: number[] }[] = [
  { icon: Users, tone: 'brand', spark: [2, 4, 3, 6, 5, 8, 7, 10] },
  { icon: FolderKanban, tone: 'info', spark: [3, 3, 5, 4, 7, 6, 9, 9] },
];

const GROWTH_BARS = ['h-3', 'h-5', 'h-4', 'h-7', 'h-6', 'h-9', 'h-11'];

export function HeroIllustration({ className }: { className?: string }) {
  const t = useTranslations('marketing.hero.chips');

  return (
    <Rise aria-hidden className={cn('relative mx-auto w-full max-w-3xl', className)}>
      <div className="hero-orb absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
      <div className="hero-orb absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-75 opacity-40" />
      <div className="bg-brand/25 absolute end-10 -top-6 size-40 rounded-full blur-3xl" />

      <div className="hero-tilt relative">
        <div className="glass-panel shadow-glow overflow-hidden rounded-2xl">
          <div className="border-border flex items-center gap-3 border-b px-4 py-3">
            <span className="bg-brand/80 size-2.5 rounded-full" />
            <div className="bg-field text-muted-foreground flex h-7 flex-1 items-center gap-2 rounded-lg px-3">
              <Search className="size-3.5" />
              <span className="bg-muted h-1.5 w-20 rounded-full" />
            </div>
            <span className="bg-brand-soft size-6 rounded-full" />
          </div>

          <div className="flex">
            <div className="border-border flex flex-col gap-2 border-e p-3">
              {NAV.map(({ active, icon: Icon }, index) => (
                <span
                  key={index}
                  className={cn(
                    'text-muted-foreground grid size-9 place-items-center rounded-lg',
                    active && 'neon-tile neon-brand',
                  )}
                >
                  <Icon className="size-4" />
                </span>
              ))}
            </div>

            <div className="min-w-0 flex-1 space-y-3 p-4">
              <div className="space-y-1.5">
                <span className="bg-foreground/80 block h-2.5 w-2/5 rounded-full" />
                <span className="bg-muted block h-1.5 w-3/5 rounded-full" />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {TILES.map(({ icon, spark, tone }) => (
                  <div
                    key={tone}
                    className="bg-field border-border space-y-2 rounded-xl border p-2.5"
                  >
                    <IconTile icon={icon} tone={tone} size="sm" />
                    <span className="bg-muted block h-1.5 w-2/3 rounded-full" />
                    <Sparkline
                      values={spark}
                      tone={tone === 'info' ? 'info' : 'brand'}
                      className="h-6"
                    />
                  </div>
                ))}
                <div className="bg-field neon-card neon-success grid place-items-center rounded-xl p-2.5">
                  <span className="neon-tile neon-success grid size-12 place-items-center rounded-full">
                    <Check className="neon-icon size-6" />
                  </span>
                </div>
              </div>

              <div className="bg-field neon-card neon-brand rounded-xl p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="bg-muted block h-1.5 w-16 rounded-full" />
                  <span className="bg-brand-soft block h-4 w-9 rounded-full" />
                </div>
                <Sparkline
                  values={[2, 3, 3, 5, 4, 7, 6, 9, 8, 6, 9, 12, 10, 14, 13, 17]}
                  className="neon-line h-24"
                />
              </div>
            </div>
          </div>
        </div>

        <Float
          className="glass-panel absolute -end-2 -top-14 flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold sm:-end-6"
          delay={2}
        >
          <span className="neon-tile neon-brand grid size-8 place-items-center rounded-lg">
            <Rocket className="neon-icon size-4" />
          </span>
          {t('deploy')}
        </Float>

        <Float className="glass-panel absolute -start-6 -bottom-8 flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold">
          <span className="neon-tile neon-info grid size-8 place-items-center rounded-lg">
            <ShieldCheck className="neon-icon size-4" />
          </span>
          {t('secure')}
        </Float>

        <Float
          className="glass-panel absolute -end-4 -bottom-10 w-44 rounded-xl p-3 sm:-end-8"
          delay={1}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">{t('scale')}</span>
            <span className="neon-tile neon-success grid size-6 place-items-center rounded-full">
              <TrendingUp className="neon-icon size-3.5" />
            </span>
          </div>
          <div className="mt-3 flex items-end gap-1.5">
            {GROWTH_BARS.map((height, index) => (
              <span
                key={height}
                className={cn(
                  'w-full rounded-t-sm',
                  height,
                  index > 4 ? 'bg-gradient-brand shadow-glow' : 'bg-brand/50',
                )}
              />
            ))}
          </div>
        </Float>
      </div>
    </Rise>
  );
}
