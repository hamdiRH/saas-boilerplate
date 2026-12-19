import { ShieldCheck } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';

import { AuthHeader } from '@/components/auth/auth-header';
import { TwoFactorForm } from '@/components/auth/two-factor-form';
import { Skeleton } from '@/components/ui/skeleton';
import { requireGuest } from '@/data/session';
import { getPathname } from '@/i18n/navigation';
import { sanitizeCallbackUrl } from '@/utils/safe-redirect';

interface TwoFactorPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

async function TwoFactorContent({ params, searchParams }: TwoFactorPageProps) {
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
      <AuthHeader
        icon={ShieldCheck}
        tone="success"
        title={t('title')}
        description={t('description')}
      />
      <TwoFactorForm callbackUrl={destination} />
    </>
  );
}

function TwoFactorFallback() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <header className="space-y-2">
        <Skeleton className="mx-auto h-7 w-44" />
        <Skeleton className="mx-auto h-4 w-56" />
      </header>
      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-10 w-full" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export default function TwoFactorPage(props: TwoFactorPageProps) {
  return (
    <Suspense fallback={<TwoFactorFallback />}>
      <TwoFactorContent {...props} />
    </Suspense>
  );
}
