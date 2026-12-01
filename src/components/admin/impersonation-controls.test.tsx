import { NextIntlClientProvider } from 'next-intl';
import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { startImpersonation, stopImpersonation } from '@/actions/admin';
import { ImpersonateButton } from '@/components/admin/impersonate-button';
import { StopImpersonationButton } from '@/components/admin/stop-impersonation-button';
import messages from '@/locales/en.json';

const router = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('@/actions/admin', () => ({
  startImpersonation: vi.fn(),
  stopImpersonation: vi.fn(),
}));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => router }));

test('starts impersonation and navigates to the target dashboard', async () => {
  vi.mocked(startImpersonation).mockResolvedValue({ ok: true, data: { started: true } });
  const screen = await render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ImpersonateButton userId="target-1" />
    </NextIntlClientProvider>,
  );

  await screen.getByRole('button', { name: 'Impersonate' }).click();
  await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard'));
});

test('stops impersonation and returns to the admin console', async () => {
  vi.mocked(stopImpersonation).mockResolvedValue({
    ok: true,
    data: { adminId: 'admin-1' },
  });
  const screen = await render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <StopImpersonationButton />
    </NextIntlClientProvider>,
  );

  await screen.getByRole('button', { name: 'Stop impersonating' }).click();
  await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/admin/users'));
});
