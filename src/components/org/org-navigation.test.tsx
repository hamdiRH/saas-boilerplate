import { beforeEach, expect, test, vi } from 'vitest';

import { MobileNav } from '@/components/layout/mobile-nav';
import { AppNav } from '@/components/org/app-nav';
import { OrgSwitcher } from '@/components/org/org-switcher';

import { renderWithIntl } from '../../../tests/utils/render';

vi.mock('next/dynamic', async () => {
  const { default: dynamicMock } = await import('../../../tests/utils/next-dynamic-mock');
  return { __esModule: true, default: dynamicMock };
});

const { push, setActive } = vi.hoisted(() => ({
  push: vi.fn(),
  setActive: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ orgSlug: 'acme' }),
}));

vi.mock('@/i18n/navigation', async () => {
  const React = await import('react');

  return {
    Link: ({
      href,
      children,
      ...props
    }: {
      href: string;
      children: string;
      className?: string;
      'aria-current'?: string;
      onClick?: () => void;
    }) => React.createElement('a', { href, ...props }, children),
    usePathname: () => '/dashboard/acme',
    useRouter: () => ({ push }),
  };
});

vi.mock('@/libs/auth-client', () => ({
  authClient: { organization: { setActive } },
}));

beforeEach(() => {
  vi.clearAllMocks();
  setActive.mockResolvedValue({ data: { id: 'session-id' }, error: null });
});

test('shows organization navigation and marks the current route', async () => {
  const screen = await renderWithIntl(<AppNav />);

  await expect
    .element(screen.getByRole('link', { name: 'Overview' }))
    .toHaveAttribute('aria-current', 'page');
  await expect
    .element(screen.getByRole('link', { name: 'Projects' }))
    .toHaveAttribute('href', '/dashboard/acme/projects');
});

test('uses the organization links in the mobile menu by default', async () => {
  const screen = await renderWithIntl(<MobileNav />);
  await screen.getByRole('button', { name: 'Open menu' }).click();

  await expect
    .element(screen.getByRole('link', { name: 'Members' }))
    .toHaveAttribute('href', '/dashboard/acme/members');
});

test('sets the selected organization active and navigates to it', async () => {
  const screen = await renderWithIntl(
    <OrgSwitcher
      organizations={[
        { id: 'org-acme', name: 'Acme Inc.', slug: 'acme' },
        { id: 'org-contoso', name: 'Contoso', slug: 'contoso' },
      ]}
    />,
  );

  await screen.getByRole('button', { name: 'Acme Inc. Switch organization' }).click();
  await screen.getByRole('menuitem', { name: 'Contoso' }).click();

  expect(setActive).toHaveBeenCalledWith({ organizationId: 'org-contoso' });
  expect(push).toHaveBeenCalledWith('/dashboard/contoso');
});
