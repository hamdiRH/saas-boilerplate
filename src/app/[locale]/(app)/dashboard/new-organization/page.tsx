import { getTranslations, setRequestLocale } from 'next-intl/server';

import { Stagger } from '@/components/motion/motion';
import { CreateOrganizationForm } from '@/components/org/create-organization-form';
import { buttonVariants } from '@/components/ui/button';
import { listMyInvitations } from '@/data/organizations';
import { requireSession } from '@/data/session';
import { Link } from '@/i18n/navigation';

export default async function NewOrganizationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as 'en' | 'fr');
  await requireSession();
  const [invitations, t, tOnboarding, tRoles] = await Promise.all([
    listMyInvitations(),
    getTranslations('org.create'),
    getTranslations('org.onboarding'),
    getTranslations('org.roles'),
  ]);

  return (
    <Stagger className="mx-auto max-w-md space-y-6">
      {invitations.length > 0 ? (
        <section className="surface space-y-2 rounded-xl p-5">
          <h2 className="font-medium">{tOnboarding('invitationsTitle')}</h2>
          <ul className="space-y-2">
            {invitations.map((item) => {
              const role =
                item.role === 'owner' || item.role === 'admin' || item.role === 'member'
                  ? item.role
                  : 'member';
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    {tOnboarding('invitationLine', {
                      inviter: item.inviterName,
                      org: item.orgName,
                      role: tRoles(role),
                    })}
                  </span>
                  <Link
                    href={`/accept-invitation/${item.id}`}
                    className={buttonVariants({ size: 'sm', variant: 'outline' })}
                  >
                    {tOnboarding('view')}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <header className="space-y-1">
        <h1 className="text-title font-semibold">{t('title')}</h1>
        <p className="text-muted-foreground text-sm">{t('description')}</p>
      </header>
      <CreateOrganizationForm />
    </Stagger>
  );
}
