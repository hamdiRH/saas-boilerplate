import { afterEach, describe, expect, it, vi } from 'vitest';

const baseline = () => {
  vi.stubEnv('ALLOW_LOCAL_SERVICES', 'false');
  vi.stubEnv('NEXT_PUBLIC_ACCENT', '');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
  vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');
  vi.stubEnv('NODE_ENV', 'production');
};

describe('Env', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('requires all VAPID values when PUSH_ENABLED=true', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    baseline();
    vi.stubEnv('DATABASE_URL', 'postgres://user:pw@db.example.com/app?sslmode=require');
    vi.stubEnv('EMAIL_TRANSPORT', 'resend');
    vi.stubEnv('PUSH_ENABLED', 'true');

    await expect(import('./env')).rejects.toThrow(/Invalid environment variables/iu);
  });

  it('accepts push when every VAPID value is present', async () => {
    baseline();
    vi.stubEnv('DATABASE_URL', 'postgres://user:pw@db.example.com/app?sslmode=require');
    vi.stubEnv('EMAIL_TRANSPORT', 'resend');
    vi.stubEnv('PUSH_ENABLED', 'true');
    vi.stubEnv('NEXT_PUBLIC_VAPID_PUBLIC_KEY', 'public-key');
    vi.stubEnv('VAPID_PRIVATE_KEY', 'private-key');
    vi.stubEnv('VAPID_SUBJECT', 'mailto:ops@example.com');

    const { Env } = await import('./env');

    expect(Env.PUSH_ENABLED).toBe(true);
  });

  it('leaves push disabled by default and the PWA enabled', async () => {
    baseline();
    vi.stubEnv('DATABASE_URL', 'postgres://user:pw@db.example.com/app?sslmode=require');
    vi.stubEnv('EMAIL_TRANSPORT', 'resend');

    const { Env } = await import('./env');

    expect(Env.PUSH_ENABLED).toBe(false);
    expect(Env.NEXT_PUBLIC_PWA_ENABLED).toBe(true);
    expect(Env.NEXT_PUBLIC_ACCENT).toBe('neutral');
  });

  it('accepts a configured accent preset', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_ACCENT', 'blue');

    const { Env } = await import('./env');

    expect(Env.NEXT_PUBLIC_ACCENT).toBe('blue');
  });

  it('rejects unsupported accent presets', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_ACCENT', 'purple');

    await expect(import('./env')).rejects.toThrow(/Invalid environment variables/iu);
  });

  it('accepts the optional Arcjet key and supported mode', async () => {
    baseline();
    vi.stubEnv('DATABASE_URL', 'postgres://user:pw@db.example.com/app?sslmode=require');
    vi.stubEnv('EMAIL_TRANSPORT', 'resend');
    vi.stubEnv('ARCJET_KEY', 'ajkey_test');
    vi.stubEnv('ARCJET_MODE', 'DRY_RUN');

    const { Env } = await import('./env');

    expect(Env.ARCJET_KEY).toBe('ajkey_test');
    expect(Env.ARCJET_MODE).toBe('DRY_RUN');
  });

  it('rejects unsupported Arcjet modes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    baseline();
    vi.stubEnv('DATABASE_URL', 'postgres://user:pw@db.example.com/app?sslmode=require');
    vi.stubEnv('EMAIL_TRANSPORT', 'resend');
    vi.stubEnv('ARCJET_MODE', 'observe');

    await expect(import('./env')).rejects.toThrow(/Invalid environment variables/iu);
  });

  it('loads when all variables are valid', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');
    vi.stubEnv('APP_VERSION', 'v1.2.3');

    const { Env } = await import('./env');

    expect(Env.NEXT_PUBLIC_APP_URL).toBe('https://example.com');
    expect(Env.NEXT_PUBLIC_APP_NAME).toBe('My App');
    expect(Env.APP_VERSION).toBe('v1.2.3');
  });

  it('loads optional PostHog configuration', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', 'https://us.i.posthog.com');

    const { Env } = await import('./env');

    expect(Env.NEXT_PUBLIC_POSTHOG_KEY).toBe('phc_test');
    expect(Env.NEXT_PUBLIC_POSTHOG_HOST).toBe('https://us.i.posthog.com');
  });

  it('defaults CSP to report-only and accepts enforce', async () => {
    // ci.yml sets CSP_MODE=enforce for the whole job: the default must be tested without it
    vi.stubEnv('CSP_MODE', undefined);
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');

    const { Env: defaultEnv } = await import('./env');
    expect(defaultEnv.CSP_MODE).toBe('report-only');

    vi.resetModules();
    vi.stubEnv('CSP_MODE', 'enforce');
    const { Env: enforcedEnv } = await import('./env');
    expect(enforcedEnv.CSP_MODE).toBe('enforce');
  });

  it('throws when NEXT_PUBLIC_APP_URL is not a URL', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'not-a-url');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');

    await expect(import('./env')).rejects.toThrow(/Invalid environment variables/iu);
  });

  it('defaults the product name when the optional setting is empty', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', '');

    const { Env } = await import('./env');

    expect(Env.NEXT_PUBLIC_APP_NAME).toBe('Nexora');
  });

  it('does not supply a default sender address', async () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');
    vi.stubEnv('EMAIL_FROM', '');

    const { Env } = await import('./env');

    expect(Env.EMAIL_FROM).toBeUndefined();
  });

  describe('production safety', () => {
    it('requires DATABASE_URL in production', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      baseline();
      vi.stubEnv('DATABASE_URL', '');

      await expect(import('./env')).rejects.toThrow(/Invalid environment variables/iu);
    });

    it('rejects the console and memory email transports in production', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      baseline();
      vi.stubEnv('DATABASE_URL', 'postgres://user:pw@db.example.com/app?sslmode=require');
      vi.stubEnv('EMAIL_TRANSPORT', 'console');

      await expect(import('./env')).rejects.toThrow(/Invalid environment variables/iu);
    });

    it('accepts a proper production configuration', async () => {
      baseline();
      vi.stubEnv('DATABASE_URL', 'postgres://user:pw@db.example.com/app?sslmode=require');
      vi.stubEnv('EMAIL_TRANSPORT', 'resend');

      const { Env } = await import('./env');

      expect(Env.NODE_ENV).toBe('production');
    });

    it('lets CI/e2e opt in to local services with ALLOW_LOCAL_SERVICES', async () => {
      baseline();
      vi.stubEnv('DATABASE_URL', '');
      vi.stubEnv('EMAIL_TRANSPORT', 'console');
      vi.stubEnv('ALLOW_LOCAL_SERVICES', 'true');

      const { Env } = await import('./env');

      expect(Env.ALLOW_LOCAL_SERVICES).toBe(true);
    });

    it('defaults the trusted IP header to x-forwarded-for', async () => {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com');
      vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'My App');

      const { Env } = await import('./env');

      expect(Env.AUTH_IP_HEADER).toBe('x-forwarded-for');
    });
  });
});
