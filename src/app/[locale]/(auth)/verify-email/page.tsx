import { MailCheck, MailWarning } from 'lucide-react';
import type { Route } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';

import { AuthHeader } from '@/components/auth/auth-header';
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
        <AuthHeader
          icon={MailWarning}
          tone="warning"
          title={t('errorTitle')}
          description={t('errorDescription')}
        />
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
      <AuthHeader
        icon={MailCheck}
        tone="success"
        title={t('successTitle')}
        description={session ? t('successDescription') : t('signInDescription')}
      />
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
