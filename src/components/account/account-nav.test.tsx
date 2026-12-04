import { expect, test, vi } from 'vitest';

import { AccountNav } from '@/components/account/account-nav';

import { renderWithIntl } from '../../../tests/utils/render';

vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return { ...navigationModule, usePathname: () => '/dashboard/account/security' };
});

test('marks only the current account section as the current page', async () => {
  const screen = await renderWithIntl(<AccountNav />);

  await expect
    .element(screen.getByRole('link', { name: 'Security' }))
    .toHaveAttribute('aria-current', 'page');
  await expect
    .element(screen.getByRole('link', { name: 'Profile' }))
    .not.toHaveAttribute('aria-current');
});
