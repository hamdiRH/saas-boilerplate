import { Gauge, Languages, Layers, ShieldCheck, Users, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { IconTile } from '@/components/layout/icon-tile';
import type { IconTone } from '@/components/layout/icon-tile';

const FEATURES = [
  { key: 'auth', icon: ShieldCheck, tone: 'brand' },
  { key: 'tenancy', icon: Users, tone: 'info' },
  { key: 'i18n', icon: Languages, tone: 'teal' },
  { key: 'quality', icon: Wrench, tone: 'warning' },
  { key: 'observability', icon: Layers, tone: 'danger' },
  { key: 'performance', icon: Gauge, tone: 'success' },
] as const satisfies readonly { key: string; icon: unknown; tone: IconTone }[];

export function FeatureGrid() {
  const t = useTranslations('marketing.features');

  return (
    <section className="border-y">
      <div className="mx-auto max-w-6xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-title font-bold md:text-4xl">{t('title')}</h2>
          <p className="text-muted-foreground mt-3">{t('subtitle')}</p>
        </div>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ key, icon, tone }) => (
            <li key={key} className="surface rounded-xl p-6">
              <IconTile icon={icon} tone={tone} className="mb-4" />
              <h3 className="font-heading font-semibold">{t(`items.${key}.title`)}</h3>
              <p className="text-muted-foreground mt-2 text-sm">{t(`items.${key}.body`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
