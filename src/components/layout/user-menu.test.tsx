import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { ConsentProvider } from '@/components/consent/consent-provider';
import { UserMenu } from '@/components/layout/user-menu';
import messages from '@/locales/en.json';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
}));

test('opens the user menu with its group label and sign-out action', async () => {
  const screen = await render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ConsentProvider>
        <UserMenu user={{ email: 'ada@example.com', name: 'Ada Lovelace' }} />
      </ConsentProvider>
    </NextIntlClientProvider>,
  );

  await screen.getByRole('button', { name: 'AL Account menu' }).click();

  await expect.element(screen.getByText('Signed in as')).toBeVisible();
  await expect.element(screen.getByText('ada@example.com')).toBeVisible();
  await expect.element(screen.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Admin' }).query()).toBeNull();
  expect(screen.getByRole('menuitem', { name: 'Account' }).query()).toBeNull();
});

test('shows the admin console link only for platform admins', async () => {
  const screen = await render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ConsentProvider>
        <UserMenu isAdmin user={{ email: 'ada@example.com', name: 'Ada Lovelace' }} />
      </ConsentProvider>
    </NextIntlClientProvider>,
  );

  await screen.getByRole('button', { name: 'AL Account menu' }).click();
  await expect.element(screen.getByRole('link', { name: 'Admin' })).toBeVisible();
});
