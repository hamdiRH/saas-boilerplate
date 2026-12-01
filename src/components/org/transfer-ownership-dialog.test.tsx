import { beforeEach, expect, test, vi } from 'vitest';

import { TransferOwnershipDialog } from '@/components/org/transfer-ownership-dialog';

import { renderWithIntl } from '../../../tests/utils/render';

const { refresh, transferOwnership } = vi.hoisted(() => ({
  refresh: vi.fn(),
  transferOwnership: vi.fn(),
}));

vi.mock('@/actions/organization', () => ({ transferOwnership }));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  transferOwnership.mockResolvedValue({ data: { transferred: true }, ok: true });
});

test('requires a selected candidate before offering ownership transfer', async () => {
  const screen = await renderWithIntl(
    <TransferOwnershipDialog
      candidates={[{ memberId: 'member-id', label: 'Teammate (teammate@example.com)' }]}
      orgSlug="acme"
    />,
  );
  await screen.getByRole('button', { name: 'Transfer ownership' }).click();

  const dialog = screen.getByRole('dialog');
  await expect
    .element(
      dialog.getByText(
        'The selected member becomes the owner and you become an admin. This needs a recent sign-in.',
      ),
    )
    .toBeVisible();
  await expect.element(dialog.getByRole('button', { name: 'Transfer ownership' })).toBeDisabled();
});

test('does not render a transfer action without candidates', async () => {
  const screen = await renderWithIntl(<TransferOwnershipDialog candidates={[]} orgSlug="acme" />);
  expect(screen.getByRole('button', { name: 'Transfer ownership' }).elements()).toHaveLength(0);
});
