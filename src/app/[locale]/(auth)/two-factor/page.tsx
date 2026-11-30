import { getTranslations, setRequestLocale } from 'next-intl/server';

import { TwoFactorForm } from '@/components/auth/two-factor-form';
import { requireGuest } from '@/data/session';
import { getPathname } from '@/i18n/navigation';
import { sanitizeCallbackUrl } from '@/utils/safe-redirect';

interface TwoFactorPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

export default async function TwoFactorPage({ params, searchParams }: TwoFactorPageProps) {
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  await requireGuest();

  const { callbackUrl } = await searchParams;
  const destination = sanitizeCallbackUrl(
    typeof callbackUrl === 'string' ? callbackUrl : undefined,
    getPathname({ href: '/dashboard', locale: locale as 'en' | 'fr' }),
  );
  const t = await getTranslations('auth.twoFactor');

  return (
    <>
      <header className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground text-sm">{t('description')}</p>
      </header>
      <TwoFactorForm callbackUrl={destination} />
    </>
  );
}
