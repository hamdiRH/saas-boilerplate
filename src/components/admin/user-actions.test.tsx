import { NextIntlClientProvider } from 'next-intl';
import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { UserActions } from '@/components/admin/user-actions';
import messages from '@/locales/en.json';

vi.mock('@/actions/admin', () => ({
  banUser: vi.fn(),
  revokeUserSessions: vi.fn(),
  setUserRole: vi.fn(),
  unbanUser: vi.fn(),
}));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

test('hides all editable actions for the current admin account', async () => {
  const screen = await render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <UserActions userId="admin-1" banned={false} role="admin" isSelf isAdmin />
    </NextIntlClientProvider>,
  );

  await expect.element(screen.getByText(/Ban and session controls are unavailable/u)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Ban user' }).query()).toBeNull();
  expect(screen.getByRole('button', { name: 'Save role' }).query()).toBeNull();
});

test('does not offer ban controls for another administrator', async () => {
  const screen = await render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <UserActions userId="other-admin" banned={false} role="admin" isSelf={false} isAdmin />
    </NextIntlClientProvider>,
  );

  expect(screen.getByRole('button', { name: 'Ban user' }).query()).toBeNull();
  await expect.element(screen.getByRole('button', { name: 'Save role' })).toBeVisible();
});
