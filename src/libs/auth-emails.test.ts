import { expect, test, vi } from 'vitest';

import { sendInvitationEmail } from './auth-emails';

const { sendEmail } = vi.hoisted(() => ({ sendEmail: vi.fn() }));

vi.mock('@/libs/email', () => ({ sendEmail }));

test('sends invitation email with the request locale and link', async () => {
  const url = 'https://app.test/accept-invitation/invite-123';
  await sendInvitationEmail({
    to: 'invitee@example.com',
    inviter: 'Ada',
    org: 'Acme',
    role: 'admin',
    url,
    request: new Request('https://app.test', { headers: { cookie: 'NEXT_LOCALE=fr' } }),
  });

  expect(sendEmail).toHaveBeenCalledWith(
    expect.objectContaining({
      to: 'invitee@example.com',
      subject: 'Ada vous invite à rejoindre Acme',
      tags: { type: 'invitation' },
      text: expect.stringContaining(url),
    }),
  );
});
