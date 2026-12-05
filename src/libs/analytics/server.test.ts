import { beforeEach, describe, expect, it, vi } from 'vitest';

import { serializeConsent } from '@/libs/consent';

import { trackServer } from './server';

vi.mock('server-only', () => ({}));

const cookieValue = vi.hoisted(() => ({ current: undefined as string | undefined }));
const capture = vi.hoisted(() => vi.fn());
const shutdown = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const env = vi.hoisted(() => ({
  NEXT_PUBLIC_POSTHOG_KEY: 'phc_x' as string | undefined,
  NEXT_PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
}));

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({
      get: () => (cookieValue.current ? { value: cookieValue.current } : undefined),
    }),
}));
vi.mock('next/server', () => ({ after: (task: () => unknown) => task() }));
vi.mock('posthog-node', () => ({
  PostHog: class {
    capture = capture;
    shutdown = shutdown;
  },
}));
vi.mock('@/libs/env', () => ({ Env: env }));

beforeEach(() => {
  capture.mockReset();
  cookieValue.current = undefined;
  env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_x';
});

describe('trackServer', () => {
  it('sends nothing without consent, with analytics declined, or without a key', async () => {
    await trackServer('u1', 'project_created', { status: 'active' });
    cookieValue.current = serializeConsent({ analytics: false, replay: false });
    await trackServer('u1', 'project_created', { status: 'active' });
    cookieValue.current = serializeConsent({ analytics: true, replay: false });
    env.NEXT_PUBLIC_POSTHOG_KEY = undefined;
    await trackServer('u1', 'project_created', { status: 'active' });

    expect(capture).not.toHaveBeenCalled();
  });

  it('sends once the visitor consented', async () => {
    cookieValue.current = serializeConsent({ analytics: true, replay: false });
    await trackServer('u1', 'project_created', { status: 'active' });
    expect(capture).toHaveBeenCalledWith({
      distinctId: 'u1',
      event: 'project_created',
      properties: { status: 'active' },
    });
  });
});
