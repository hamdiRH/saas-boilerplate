import {
  ChartNoAxesColumnIncreasing,
  ClipboardCheck,
  Cloud,
  LockKeyhole,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/cn';

type Tone = 'brand' | 'info' | 'success' | 'teal' | 'warning';

const FEATURES = [
  { key: 'projects', icon: ClipboardCheck, tone: 'brand' },
  { key: 'collaboration', icon: Users, tone: 'info' },
  { key: 'analytics', icon: ChartNoAxesColumnIncreasing, tone: 'success' },
  { key: 'security', icon: ShieldCheck, tone: 'warning' },
  { key: 'permissions', icon: LockKeyhole, tone: 'teal' },
  { key: 'architecture', icon: Cloud, tone: 'brand' },
] as const satisfies readonly { key: string; icon: LucideIcon; tone: Tone }[];

const GLOW: Record<Tone, string> = {
  brand: 'from-brand/35 to-brand/5 text-brand ring-brand/40 shadow-brand/30',
  info: 'from-info/35 to-info/5 text-info ring-info/40 shadow-info/30',
  success: 'from-success/35 to-success/5 text-success ring-success/40 shadow-success/30',
  teal: 'from-teal/35 to-teal/5 text-teal ring-teal/40 shadow-teal/30',
  warning: 'from-warning/35 to-warning/5 text-warning ring-warning/40 shadow-warning/30',
};

export function FeatureGrid() {
  const t = useTranslations('marketing.features');

  return (
    <section>
      <div className="mx-auto max-w-6xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="outline" className="mb-5">
            {t('badge')}
          </Badge>
          <h2 className="text-title font-bold text-balance md:text-4xl">
            {t('titleLead')} <span className="text-gradient-accent">{t('titleAccent')}</span>
          </h2>
          <p className="text-muted-foreground mt-3">{t('subtitle')}</p>
        </div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, key, tone }) => (
            <li key={key} className="surface feature-glow flex gap-4 rounded-2xl p-6">
              <span
                aria-hidden
                className={cn(
                  'grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br shadow-lg ring-1 ring-inset',
                  GLOW[tone],
                )}
              >
                <Icon className="size-7 drop-shadow-md" strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="font-heading font-semibold">{t(`items.${key}.title`)}</h3>
                <p className="text-muted-foreground mt-1.5 text-sm">{t(`items.${key}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
