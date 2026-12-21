import { beforeEach, expect, test, vi } from 'vitest';

import { SessionsList } from '@/components/account/sessions-list';

import { renderWithIntl } from '../../../tests/utils/render';

const { refresh, revokeOtherSessions, revokeSession, toastSuccess } = vi.hoisted(() => ({
  refresh: vi.fn(),
  revokeOtherSessions: vi.fn(),
  revokeSession: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/actions/account', () => ({ revokeOtherSessions, revokeSession }));
vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return { ...navigationModule, useRouter: () => ({ ...navigationModule.useRouter(), refresh }) };
});
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }));

beforeEach(() => {
  vi.clearAllMocks();
  revokeOtherSessions.mockResolvedValue({ ok: true, data: { revoked: true } });
  revokeSession.mockResolvedValue({ ok: true, data: { revoked: true } });
});

test('revokes an individual session and refreshes the session list', async () => {
  const screen = await renderWithIntl(
    <SessionsList
      sessions={[
        {
          id: 'current',
          current: true,
          device: 'This device',
          ip: null,
          updatedAt: '2026-03-01T10:00:00.000Z',
        },
        {
          id: 'other',
          current: false,
          device: 'Other device',
          ip: '192.0.2.1',
          updatedAt: '2026-03-02T10:00:00.000Z',
        },
      ]}
    />,
  );

  await screen.getByRole('button', { name: 'Revoke' }).click();
  await vi.waitFor(() => expect(revokeSession).toHaveBeenCalledWith({ sessionId: 'other' }));
  await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledOnce());
  expect(refresh).toHaveBeenCalledOnce();
});

test('shows an empty state without a revoke-others action', async () => {
  const screen = await renderWithIntl(
    <SessionsList
      sessions={[
        {
          id: 'current',
          current: true,
          device: 'This device',
          ip: null,
          updatedAt: '2026-03-01T10:00:00.000Z',
        },
      ]}
    />,
  );

  await expect.element(screen.getByText('No other active sessions.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Revoke other sessions' }).elements()).toHaveLength(0);
});

test('collapses long session lists and expands them on demand', async () => {
  const sessions = Array.from({ length: 8 }, (_, index) => ({
    id: `session-${index}`,
    current: index === 0,
    device: `Device ${index}`,
    ip: null,
    updatedAt: '2026-03-01T10:00:00.000Z',
  }));
  const screen = await renderWithIntl(<SessionsList sessions={sessions} />);

  await expect.element(screen.getByText('Device 4')).toBeVisible();
  await expect.element(screen.getByText('Device 5')).not.toBeInTheDocument();
  await screen.getByRole('button', { name: 'Show all 8' }).click();
  await expect.element(screen.getByText('Device 7')).toBeVisible();
  await screen.getByRole('button', { name: 'Show fewer' }).click();
  await expect.element(screen.getByText('Device 7')).not.toBeInTheDocument();
});
