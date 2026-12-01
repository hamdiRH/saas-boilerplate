import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { ChangePasswordForm } from '@/components/account/change-password-form';
import { ConnectedAccounts } from '@/components/account/connected-accounts';
import { DeleteAccountForm } from '@/components/account/delete-account-form';
import { MfaManage } from '@/components/account/mfa-manage';
import { PasskeysCard } from '@/components/account/passkeys-card';
import { SecurityScore } from '@/components/account/security-score';
import { SecuritySection } from '@/components/account/security-section';
import { SessionsList } from '@/components/account/sessions-list';
import { TotpSetup } from '@/components/account/totp-setup';
import { getSecuritySnapshot } from '@/data/security';
import { requireSession } from '@/data/session';
import { listUserSessions } from '@/data/sessions';
import { routing } from '@/i18n/routing';

export default async function SecurityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  // each page guards itself — layouts are not guards
  await requireSession();

  const [snapshot, sessions, t] = await Promise.all([
    getSecuritySnapshot(),
    listUserSessions(),
    getTranslations(),
  ]);

  return (
    <div className="space-y-6">
      <SecurityScore
        emailVerified={snapshot.emailVerified}
        twoFactorEnabled={snapshot.twoFactorEnabled}
        passkeyCount={snapshot.passkeys.length}
      />

      <SecuritySection
        title={t('account.password.title')}
        description={t('account.password.description')}
      >
        {snapshot.hasPassword ? (
          <ChangePasswordForm />
        ) : (
          <p className="text-muted-foreground text-sm">{t('security.noPassword')}</p>
        )}
      </SecuritySection>

      <SecuritySection
        title={t('security.connected.title')}
        description={t('security.connected.description')}
      >
        <ConnectedAccounts
          providers={snapshot.providers}
          linkedAccounts={snapshot.linkedAccounts}
          accountCount={snapshot.accountCount}
        />
      </SecuritySection>

      <SecuritySection
        title={t('security.passkeys.title')}
        description={t('security.passkeys.description')}
      >
        <PasskeysCard passkeys={snapshot.passkeys} />
      </SecuritySection>

      <SecuritySection title={t('security.mfa.title')} description={t('security.mfa.description')}>
        {!snapshot.hasPassword && (
          <p className="text-muted-foreground text-sm">{t('security.mfa.needsPassword')}</p>
        )}
        {snapshot.hasPassword && snapshot.twoFactorEnabled && <MfaManage />}
        {snapshot.hasPassword && !snapshot.twoFactorEnabled && <TotpSetup />}
      </SecuritySection>

      <SecuritySection
        title={t('account.sessions.title')}
        description={t('account.sessions.description')}
      >
        <SessionsList sessions={sessions} />
      </SecuritySection>

      <SecuritySection
        tone="danger"
        title={t('account.danger.title')}
        description={t('account.danger.description')}
      >
        <DeleteAccountForm />
      </SecuritySection>
    </div>
  );
}
