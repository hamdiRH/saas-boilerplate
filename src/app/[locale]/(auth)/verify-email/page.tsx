import type { Route } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';

import { ResendVerificationForm } from '@/components/auth/resend-verification-form';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/data/session';
import { Link } from '@/i18n/navigation';
import { sanitizeCallbackUrl } from '@/utils/safe-redirect';

async function VerifyEmailContent({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { callbackUrl, error } = await searchParams;
  const t = await getTranslations('auth.verify');

  if (error) {
    return (
      <>
        <header className="space-y-1 text-center">
          <h1 className="text-xl font-semibold">{t('errorTitle')}</h1>
          <p className="text-muted-foreground text-sm">{t('errorDescription')}</p>
        </header>
        <ResendVerificationForm />
      </>
    );
  }

  // Verified. Auto sign-in normally gives us a session; if not, ask the user to sign in.
  const session = await getSession();
  const destination = sanitizeCallbackUrl(callbackUrl, '/dashboard');
  const signInHref =
    destination === '/dashboard'
      ? '/sign-in'
      : `/sign-in?callbackUrl=${encodeURIComponent(destination)}`;

  return (
    <div className="space-y-4 text-center">
      <h1 className="text-xl font-semibold">{t('successTitle')}</h1>
      <p className="text-muted-foreground text-sm">
        {session ? t('successDescription') : t('signInDescription')}
      </p>
      <Link
        href={(session ? destination : signInHref) as Route}
        className={buttonVariants({ className: 'w-full' })}
      >
        {session ? t('continue') : t('signIn')}
      </Link>
    </div>
  );
}

function VerifyEmailFallback() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <Skeleton className="mx-auto h-6 w-40" />
      <Skeleton className="mx-auto h-4 w-56" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export default function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<VerifyEmailFallback />}>
      <VerifyEmailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
