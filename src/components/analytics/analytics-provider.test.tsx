import { beforeEach, expect, test, vi } from 'vitest';

import { ConsentBanner } from '@/components/consent/consent-banner';
import { ConsentProvider } from '@/components/consent/consent-provider';

import { renderWithIntl } from '../../../tests/utils/render';
import { AnalyticsProvider } from './analytics-provider';

vi.mock('next/dynamic', async () => {
  const { default: dynamicMock } = await import('../../../tests/utils/next-dynamic-mock');
  return { __esModule: true, default: dynamicMock };
});

const analytics = vi.hoisted(() => ({
  activateAnalytics: vi.fn().mockResolvedValue(undefined),
  deactivateAnalytics: vi.fn(),
  capturePageview: vi.fn(),
  isAnalyticsActive: vi.fn().mockReturnValue(true),
}));

vi.mock('@/libs/analytics/client', () => analytics);
vi.mock('@/libs/env', () => ({
  Env: {
    NEXT_PUBLIC_POSTHOG_KEY: 'phc_test',
    NEXT_PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
  },
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));

const mount = () =>
  renderWithIntl(
    <ConsentProvider>
      <AnalyticsProvider>
        <ConsentBanner />
      </AnalyticsProvider>
    </ConsentProvider>,
  );

beforeEach(() => {
  analytics.activateAnalytics.mockReset().mockResolvedValue(undefined);
  analytics.deactivateAnalytics.mockReset();
  analytics.capturePageview.mockReset();
  analytics.isAnalyticsActive.mockReset().mockReturnValue(true);
  // oxlint-disable-next-line unicorn/no-document-cookie
  document.cookie = 'consent=; Max-Age=0; Path=/';
});

test('nothing is activated before the visitor decides', async () => {
  const screen = await mount();
  await expect.element(screen.getByRole('button', { name: 'Accept all' })).toBeVisible();
  expect(analytics.activateAnalytics).not.toHaveBeenCalled();
});

test('rejecting never activates analytics', async () => {
  const screen = await mount();
  await screen.getByRole('button', { name: 'Reject non-essential' }).click();
  await vi.waitFor(() => expect(analytics.deactivateAnalytics).toHaveBeenCalled());
  expect(analytics.activateAnalytics).not.toHaveBeenCalled();
});

test('accepting activates analytics and sends the first pageview', async () => {
  const screen = await mount();
  await screen.getByRole('button', { name: 'Accept all' }).click();

  await vi.waitFor(() =>
    expect(analytics.activateAnalytics).toHaveBeenCalledWith({
      key: 'phc_test',
      host: 'https://eu.i.posthog.com',
    }),
  );
  await vi.waitFor(() => expect(analytics.capturePageview).toHaveBeenCalledWith('/dashboard'));
});
