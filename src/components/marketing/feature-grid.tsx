import { Gauge, Languages, Layers, ShieldCheck, Users, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

const FEATURES = [
  { key: 'auth', icon: ShieldCheck },
  { key: 'tenancy', icon: Users },
  { key: 'i18n', icon: Languages },
  { key: 'quality', icon: Wrench },
  { key: 'observability', icon: Layers },
  { key: 'performance', icon: Gauge },
] as const;

export function FeatureGrid() {
  const t = useTranslations('marketing.features');

  return (
    <section className="bg-muted/40 border-y">
      <div className="mx-auto max-w-6xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight">{t('title')}</h2>
          <p className="text-muted-foreground mt-3">{t('subtitle')}</p>
        </div>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ key, icon: Icon }) => (
            <li key={key} className="bg-background rounded-lg border p-6">
              <Icon className="text-primary mb-4 size-6" aria-hidden />
              <h3 className="font-medium">{t(`items.${key}.title`)}</h3>
              <p className="text-muted-foreground mt-2 text-sm">{t(`items.${key}.body`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
