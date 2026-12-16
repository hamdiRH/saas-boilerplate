import type { Route } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Suspense } from 'react';

import { AcceptInvitationButtons } from '@/components/org/accept-invitation-buttons';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getInvitationDetails } from '@/data/organizations';
import { getSession } from '@/data/session';
import { Link } from '@/i18n/navigation';

function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      {children}
    </div>
  );
}

interface AcceptInvitationPageProps {
  params: Promise<{ locale: string; invitationId: string }>;
}

async function AcceptInvitationContent({ params }: AcceptInvitationPageProps) {
  const { locale, invitationId } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const [t, tRoles, session] = await Promise.all([
    getTranslations('org.accept'),
    getTranslations('org.roles'),
    getSession(),
  ]);
  const callbackUrl = `/accept-invitation/${encodeURIComponent(invitationId)}`;

  if (!session) {
    return (
      <Notice title={t('signedOutTitle')}>
        <p className="text-muted-foreground text-sm">{t('signedOutDescription')}</p>
        <Link
          href={`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}` as Route}
          prefetch={false}
          className={buttonVariants({ className: 'w-full' })}
        >
          {t('signIn')}
        </Link>
        <Link
          href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}` as Route}
          prefetch={false}
          className={buttonVariants({ variant: 'outline', className: 'w-full' })}
        >
          {t('signUp')}
        </Link>
      </Notice>
    );
  }

  const details = await getInvitationDetails(invitationId);
  const forThisUser = details?.email.toLowerCase() === session.user.email.toLowerCase();

  if (!details || !forThisUser) {
    return <Notice title={t(details ? 'wrongAccount' : 'invalid')} />;
  }
  if (details.status !== 'pending') {
    return <Notice title={t('invalid')} />;
  }
  if (details.expiresAt.getTime() <= Date.now()) {
    return <Notice title={t('expired')} />;
  }

  const role =
    details.role === 'owner' || details.role === 'admin' || details.role === 'member'
      ? details.role
      : 'member';

  return (
    <>
      <header className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('title', { org: details.orgName })}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t('description', { inviter: details.inviterName, role: tRoles(role) })}
        </p>
      </header>
      <AcceptInvitationButtons
        invitationId={details.id}
        orgName={details.orgName}
        orgSlug={details.orgSlug}
      />
    </>
  );
}

export default function AcceptInvitationPage(props: AcceptInvitationPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden="true">
          <Skeleton className="mx-auto h-6 w-40" />
          <Skeleton className="mx-auto h-4 w-56" />
          <Skeleton className="h-9 w-full" />
        </div>
      }
    >
      <AcceptInvitationContent {...props} />
    </Suspense>
  );
}
