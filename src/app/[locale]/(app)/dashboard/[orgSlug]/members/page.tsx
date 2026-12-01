import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PageHeader } from '@/components/layout/page-header';
import { InviteMemberForm } from '@/components/org/invite-member-form';
import { requireOrgMember } from '@/data/authz';

export default async function MembersPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org } = await requireOrgMember(orgSlug);
  const t = await getTranslations('org');

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title={t('members.title')} description={t('members.description')} />
      <section className="space-y-4">
        <h2 className="text-lg font-medium">{t('invitations.title')}</h2>
        <InviteMemberForm organizationId={org.id} roles={['admin', 'member']} />
      </section>
    </div>
  );
}
