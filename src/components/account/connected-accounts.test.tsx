import { expect, test, vi } from 'vitest';

import { renderWithIntl } from '../../../tests/utils/render';
import { ConnectedAccounts } from './connected-accounts';

vi.mock('@/libs/auth-client', () => ({
  authClient: { linkSocial: vi.fn(), unlinkAccount: vi.fn() },
}));
vi.mock('@/i18n/navigation', () => ({
  getPathname: ({ href }: { href: string }) => href,
  useRouter: () => ({ refresh: vi.fn() }),
}));

const providers = [{ id: 'github' as const, label: 'GitHub' }];

test('the only sign-in method cannot be disconnected', async () => {
  const screen = await renderWithIntl(
    <ConnectedAccounts
      providers={providers}
      linkedAccounts={[{ accountId: 'github-account', providerId: 'github' }]}
      accountCount={1}
    />,
  );
  await expect.element(screen.getByRole('button', { name: 'Disconnect' })).toBeDisabled();
});

test('a linked provider can be disconnected when another method exists', async () => {
  const screen = await renderWithIntl(
    <ConnectedAccounts
      providers={providers}
      linkedAccounts={[{ accountId: 'github-account', providerId: 'github' }]}
      accountCount={2}
    />,
  );
  await expect.element(screen.getByRole('button', { name: 'Disconnect' })).toBeEnabled();
});

test('shows a hint when no provider is configured', async () => {
  const screen = await renderWithIntl(
    <ConnectedAccounts providers={[]} linkedAccounts={[]} accountCount={1} />,
  );
  await expect.element(screen.getByText('No social providers are configured.')).toBeVisible();
});
