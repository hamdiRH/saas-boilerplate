import { beforeEach, describe, expect, it, vi } from 'vitest';

const posthog = vi.hoisted(() => ({
  init: vi.fn(),
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  reset: vi.fn(),
  identify: vi.fn(),
  group: vi.fn(),
}));

vi.mock('posthog-js', () => ({ default: posthog }));

function load() {
  vi.resetModules();
  return import('./client');
}

beforeEach(() => {
  for (const fn of Object.values(posthog)) {
    fn.mockReset();
  }
});

describe('analytics client', () => {
  it('does nothing before activation', async () => {
    const analytics = await load();
    analytics.capturePageview('/x');
    analytics.trackEvent('org_created', { via: 'form' });
    analytics.identifyUser('u1');
    expect(posthog.init).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(posthog.identify).not.toHaveBeenCalled();
  });

  it('initialises through the first-party proxy without autocapture or recordings', async () => {
    const analytics = await load();
    await analytics.activateAnalytics({ key: 'phc_x', host: 'https://eu.i.posthog.com' });

    expect(posthog.init).toHaveBeenCalledWith(
      'phc_x',
      expect.objectContaining({
        api_host: '/ingest',
        autocapture: false,
        capture_pageview: false,
        disable_session_recording: true,
      }),
    );
    expect(posthog.opt_in_capturing).toHaveBeenCalled();
  });

  it('captures typed events and strips query strings from pageviews', async () => {
    const analytics = await load();
    await analytics.activateAnalytics({ key: 'phc_x', host: 'https://eu.i.posthog.com' });

    analytics.trackEvent('member_invited', { role: 'admin' });
    analytics.capturePageview('/reset-password?token=SECRET');

    expect(posthog.capture).toHaveBeenCalledWith('member_invited', { role: 'admin' });
    expect(JSON.stringify(posthog.capture.mock.calls)).not.toContain('SECRET');
  });

  it('identifies with the internal id only', async () => {
    const analytics = await load();
    await analytics.activateAnalytics({ key: 'phc_x', host: 'https://eu.i.posthog.com' });
    analytics.identifyUser('user_123');
    expect(posthog.identify).toHaveBeenCalledWith('user_123');
  });

  it('stops capturing and resets when consent is withdrawn', async () => {
    const analytics = await load();
    await analytics.activateAnalytics({ key: 'phc_x', host: 'https://eu.i.posthog.com' });
    analytics.deactivateAnalytics();

    expect(posthog.opt_out_capturing).toHaveBeenCalled();
    expect(posthog.reset).toHaveBeenCalled();
    posthog.capture.mockReset();
    analytics.trackEvent('org_created', { via: 'form' });
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it('does not activate after consent is withdrawn while the library downloads', async () => {
    const analytics = await load();
    const pending = analytics.activateAnalytics({
      key: 'phc_x',
      host: 'https://eu.i.posthog.com',
    });
    analytics.deactivateAnalytics();
    await pending;

    analytics.trackEvent('org_created', { via: 'form' });
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(posthog.opt_in_capturing).not.toHaveBeenCalled();
  });
});

it('typed event names and properties are compile-time checked', async () => {
  const { trackEvent } = await load();
  // @ts-expect-error unknown event name
  trackEvent('made_up_event', {});
  // @ts-expect-error unexpected property
  trackEvent('org_created', { via: 'form', email: 'ada@example.com' });
});
