import { expect, test, vi } from 'vitest';

import { SignInPanel } from '@/components/auth/sign-in-panel';

import { renderWithIntl } from '../../../tests/utils/render';

vi.mock('@/components/auth/sign-in-form', () => ({
  SignInForm: () => <div>Password sign-in form</div>,
}));
vi.mock('@/components/auth/magic-link-form', () => ({
  MagicLinkForm: () => <div>Magic-link form</div>,
}));
vi.mock('@/components/auth/passkey-button', () => ({
  PasskeyButton: () => <div>Passkey control</div>,
}));
vi.mock('@/components/auth/social-buttons', () => ({
  SocialButtons: () => <div>Social sign-in controls</div>,
}));
vi.mock('@/i18n/navigation', async () => {
  const { navigationModule } = await import('../../../tests/utils/browser-mocks');
  return navigationModule;
});

test('switches between password and magic-link modes when enabled', async () => {
  const screen = await renderWithIntl(
    <SignInPanel callbackUrl="/dashboard" initialErrorKey={null} magicLinkEnabled providers={[]} />,
  );

  await expect.element(screen.getByText('Password sign-in form')).toBeVisible();
  await screen.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await expect.element(screen.getByText('Magic-link form')).toBeVisible();
  await screen.getByRole('button', { name: 'Use a password instead' }).click();
  await expect.element(screen.getByText('Password sign-in form')).toBeVisible();
});
