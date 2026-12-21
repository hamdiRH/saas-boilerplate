import {
  ChartNoAxesColumnIncreasing,
  Globe,
  Layers,
  Puzzle,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Reveal } from '@/components/motion/motion';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/cn';

type Tone = 'brand' | 'info' | 'success' | 'teal' | 'warning';

const FEATURES = [
  { key: 'production', icon: Rocket, tone: 'brand' },
  { key: 'security', icon: ShieldCheck, tone: 'info' },
  { key: 'analytics', icon: ChartNoAxesColumnIncreasing, tone: 'success' },
  { key: 'tenancy', icon: Layers, tone: 'warning' },
  { key: 'i18n', icon: Globe, tone: 'teal' },
  { key: 'extensible', icon: Puzzle, tone: 'brand' },
] as const satisfies readonly { key: string; icon: LucideIcon; tone: Tone }[];

const NEON: Record<Tone, string> = {
  brand: 'neon-brand',
  info: 'neon-info',
  success: 'neon-success',
  teal: 'neon-teal',
  warning: 'neon-warning',
};

export function FeatureGrid() {
  const t = useTranslations('marketing.features');

  return (
    <section id="features" className="relative scroll-mt-16 overflow-hidden">
      <div aria-hidden className="section-glow absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-4 py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <Badge variant="outline" className="mb-5">
            {t('badge')}
          </Badge>
          <h2 className="text-title font-bold text-balance md:text-4xl">
            {t('titleLead')} <span className="text-gradient-accent">{t('titleAccent')}</span>
          </h2>
          <p className="text-muted-foreground mt-3">{t('subtitle')}</p>
        </Reveal>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, key, tone }) => (
            <Reveal
              key={key}
              className={cn(
                'surface feature-glow neon-card flex gap-4 rounded-2xl p-5',
                NEON[tone],
              )}
              as="li"
            >
              <span
                aria-hidden
                className="neon-tile grid size-12 shrink-0 place-items-center rounded-xl"
              >
                <Icon className="neon-icon size-6" strokeWidth={2} />
              </span>
              <div>
                <h3 className="font-heading font-semibold">{t(`items.${key}.title`)}</h3>
                <p className="text-muted-foreground mt-1.5 text-sm">{t(`items.${key}.body`)}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
