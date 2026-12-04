import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PageHeader } from '@/components/layout/page-header';
import { requireOrgMember } from '@/data/authz';

export default async function OrgOverviewPage({
  params,
}: {
  params: Promise<{ locale: string; orgSlug: string }>;
}) {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  const { org, member } = await requireOrgMember(orgSlug);
  const t = await getTranslations('org');

  return (
    <PageHeader
      title={t('overview.welcome', { org: org.name })}
      description={t('overview.role', {
        role: t(`roles.${member.role as 'owner' | 'admin' | 'member'}`),
      })}
    />
  );
}
