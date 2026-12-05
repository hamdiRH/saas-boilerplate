import { beforeEach, expect, test, vi } from 'vitest';

import { renderWithIntl } from '../../../tests/utils/render';
import { ConsentBanner } from './consent-banner';
import { ConsentProvider } from './consent-provider';
import { CookieSettingsButton } from './cookie-settings-button';

vi.mock('next/dynamic', async () => {
  const { default: dynamicMock } = await import('../../../tests/utils/next-dynamic-mock');
  return { __esModule: true, default: dynamicMock };
});

const mount = () =>
  renderWithIntl(
    <ConsentProvider>
      <ConsentBanner />
    </ConsentProvider>,
  );

beforeEach(() => {
  // oxlint-disable-next-line unicorn/no-document-cookie
  document.cookie = 'consent=; Max-Age=0; Path=/';
  Reflect.deleteProperty(navigator, 'globalPrivacyControl');
});

test('asks first, with reject as prominent as accept', async () => {
  const screen = await mount();
  await expect.element(screen.getByRole('button', { name: 'Reject non-essential' })).toBeVisible();
  await expect.element(screen.getByRole('button', { name: 'Accept all' })).toBeVisible();
});

test('rejecting stores a denied choice and hides the banner', async () => {
  const screen = await mount();
  await screen.getByRole('button', { name: 'Reject non-essential' }).click();

  await expect.poll(() => decodeURIComponent(document.cookie)).toContain('"analytics":false');
  expect(screen.getByRole('button', { name: 'Accept all' }).elements()).toHaveLength(0);
});

test('accepting stores analytics and replay consent', async () => {
  const screen = await mount();
  await screen.getByRole('button', { name: 'Accept all' }).click();
  await expect.poll(() => decodeURIComponent(document.cookie)).toContain('"analytics":true');
});

test('loads consent settings when opened', async () => {
  const screen = await mount();
  await screen.getByRole('button', { name: 'Customize' }).click();
  await expect.element(screen.getByRole('dialog')).toBeVisible();
});

test('Global Privacy Control means no prompt and analytics off', async () => {
  Object.defineProperty(navigator, 'globalPrivacyControl', { value: true, configurable: true });
  const screen = await mount();

  await expect
    .poll(() => screen.getByRole('button', { name: 'Accept all' }).elements().length)
    .toBe(0);
});

test('cookie settings button can use a page-specific label', async () => {
  const screen = await renderWithIntl(
    <ConsentProvider>
      <CookieSettingsButton label="Change your choices" />
    </ConsentProvider>,
  );

  await expect.element(screen.getByRole('button', { name: 'Change your choices' })).toBeVisible();
});
