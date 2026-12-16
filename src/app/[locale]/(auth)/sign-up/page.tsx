import type { Metadata, Route } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { SignUpForm } from '@/components/auth/sign-up-form';
import { Skeleton } from '@/components/ui/skeleton';
import { requireGuest } from '@/data/session';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { siteMetadata } from '@/libs/site-metadata';
import { sanitizeCallbackUrl } from '@/utils/safe-redirect';

interface SignUpPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ callbackUrl?: string }>;
}

export async function generateMetadata({ params }: SignUpPageProps): Promise<Metadata> {
  const { locale } = await params;
  return siteMetadata({ locale, key: 'signUp', path: '/sign-up', noindex: true });
}

async function SignUpContent({ params, searchParams }: SignUpPageProps) {
  const { locale } = await params;
  const { callbackUrl } = await searchParams;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  await requireGuest();
  const t = await getTranslations('auth.signUp');
  const nextUrl = sanitizeCallbackUrl(callbackUrl, '') || undefined;

  return (
    <>
      <header className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground text-sm">{t('description')}</p>
      </header>
      <SignUpForm nextUrl={nextUrl} />
      <p className="text-muted-foreground text-center text-sm">
        {t('haveAccount')}{' '}
        <Link
          href={
            (nextUrl ? `/sign-in?callbackUrl=${encodeURIComponent(nextUrl)}` : '/sign-in') as Route
          }
          className="text-foreground underline"
        >
          {t('signInLink')}
        </Link>
      </p>
    </>
  );
}

function SignUpFallback() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <header className="space-y-2">
        <Skeleton className="mx-auto h-7 w-36" />
        <Skeleton className="mx-auto h-4 w-56" />
      </header>
      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-1 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full" />
      </div>
      <Skeleton className="mx-auto h-4 w-48" />
    </div>
  );
}

export default function SignUpPage({ params, searchParams }: SignUpPageProps) {
  return (
    <Suspense fallback={<SignUpFallback />}>
      <SignUpContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
