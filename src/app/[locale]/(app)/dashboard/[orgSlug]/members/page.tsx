import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PageHeader } from '@/components/layout/page-header';
import { InviteMemberForm } from '@/components/org/invite-member-form';
import { PendingInvitations } from '@/components/org/pending-invitations';
import { requireOrgMember } from '@/data/authz';
import { listPendingInvitations } from '@/data/org-queries';
import { db } from '@/db/client';

export default async function MembersPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org } = await requireOrgMember(orgSlug);
  const [invitations, t] = await Promise.all([
    listPendingInvitations(db, org.id),
    getTranslations('org'),
  ]);
  const now = new Date();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title={t('members.title')} description={t('members.description')} />
      <section className="space-y-4">
        <h2 className="text-lg font-medium">{t('invitations.title')}</h2>
        <InviteMemberForm organizationId={org.id} roles={['admin', 'member']} />
      </section>
      <section className="space-y-3">
        <h2 className="font-medium">{t('invitations.pending')}</h2>
        <PendingInvitations
          organizationId={org.id}
          canManage
          invitations={invitations.map((item) => ({
            ...item,
            expiresAt: item.expiresAt.toISOString(),
            expired: item.expiresAt.getTime() <= now.getTime(),
          }))}
        />
      </section>
    </div>
  );
}
