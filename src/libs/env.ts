import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

import { resolveAppUrl } from './app-url';

export const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const flag = (fallback: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(fallback)
    .transform((value) => value === 'true');

export const Env = createEnv({
  client: {
    NEXT_PUBLIC_APP_NAME: z.string().min(1).default('Nexora'),
    NEXT_PUBLIC_APP_URL: z.url(),
    NEXT_PUBLIC_SUPPORT_EMAIL: z.email().default('support@example.com'),
    NEXT_PUBLIC_ACCENT: z.enum(['neutral', 'blue', 'green']).default('neutral'),
    NEXT_PUBLIC_FORCE_DIR: z.enum(['ltr', 'rtl']).optional(),
    NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1).optional(),
    NEXT_PUBLIC_POSTHOG_HOST: z.url().default('https://eu.i.posthog.com'),
    NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),
    NEXT_PUBLIC_SENTRY_SPOTLIGHT: flag('false'),
    // Kill switch: "false" at build time ships a worker that unregisters itself (docs/guides/pwa.md).
    NEXT_PUBLIC_PWA_ENABLED: z.stringbool().default(true),
    // Public half of the VAPID key pair. The private half NEVER gets a NEXT_PUBLIC_ name.
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1).optional(),
  },
  // Production-only safety checks (see the refinements below). Server-side only.
  createFinalSchema: (shape, isServer) => {
    const schema = z.object(shape);
    if (!isServer) {
      return schema;
    }
    return schema.superRefine((env, ctx) => {
      if (env.PUSH_ENABLED) {
        const missing = (
          [
            ['NEXT_PUBLIC_VAPID_PUBLIC_KEY', env.NEXT_PUBLIC_VAPID_PUBLIC_KEY],
            ['VAPID_PRIVATE_KEY', env.VAPID_PRIVATE_KEY],
            ['VAPID_SUBJECT', env.VAPID_SUBJECT],
          ] as const
        ).filter(([, value]) => !value);
        for (const [name] of missing) {
          ctx.addIssue({
            code: 'custom',
            message: `${name} is required when PUSH_ENABLED=true (generate keys: pnpm exec web-push generate-vapid-keys)`,
            path: [name],
          });
        }
      }
      if (env.NODE_ENV !== 'production' || env.ALLOW_LOCAL_SERVICES) {
        return;
      }
      if (!env.DATABASE_URL) {
        ctx.addIssue({
          code: 'custom',
          message:
            'DATABASE_URL is required in production (set ALLOW_LOCAL_SERVICES=true only for CI/e2e)',
          path: ['DATABASE_URL'],
        });
      }
      if (env.EMAIL_TRANSPORT === 'console' || env.EMAIL_TRANSPORT === 'memory') {
        ctx.addIssue({
          code: 'custom',
          message: `EMAIL_TRANSPORT=${env.EMAIL_TRANSPORT} is not allowed in production: it logs or drops auth links (set ALLOW_LOCAL_SERVICES=true only for CI/e2e)`,
          path: ['EMAIL_TRANSPORT'],
        });
      }
    });
  },
  emptyStringAsUndefined: true,
  // Next.js inlines NEXT_PUBLIC_* at build time, so each var must be listed explicitly.
  runtimeEnv: {
    ALLOW_LOCAL_SERVICES: process.env.ALLOW_LOCAL_SERVICES,
    APP_VERSION: process.env.APP_VERSION,
    ARCJET_KEY: process.env.ARCJET_KEY,
    ARCJET_MODE: process.env.ARCJET_MODE,
    AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK: process.env.AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK,
    AUTH_IP_HEADER: process.env.AUTH_IP_HEADER,
    AUTH_MAGIC_LINK_ENABLED: process.env.AUTH_MAGIC_LINK_ENABLED,
    AUTH_RATE_LIMIT: process.env.AUTH_RATE_LIMIT,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_STACK_SOURCE_TOKEN: process.env.BETTER_STACK_SOURCE_TOKEN,
    BETTER_STACK_INGESTING_HOST: process.env.BETTER_STACK_INGESTING_HOST,
    CSP_MODE: process.env.CSP_MODE,
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
    DB_DATA_DIR: process.env.DB_DATA_DIR,
    DB_SERVER_PORT: process.env.DB_SERVER_PORT,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_TRANSPORT: process.env.EMAIL_TRANSPORT,
    LOG_LEVEL: process.env.LOG_LEVEL,
    LEGAL_NOINDEX: process.env.LEGAL_NOINDEX,
    SITE_INDEXING: process.env.SITE_INDEXING,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: resolveAppUrl({
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
      // Exposed by Vercel when "system environment variables" are enabled (previews only need it)
      vercelUrl: process.env.NEXT_PUBLIC_VERCEL_URL,
    }),
    NEXT_PUBLIC_SUPPORT_EMAIL: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
    NEXT_PUBLIC_ACCENT: process.env.NEXT_PUBLIC_ACCENT,
    NEXT_PUBLIC_FORCE_DIR: process.env.NEXT_PUBLIC_FORCE_DIR,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_SENTRY_SPOTLIGHT: process.env.NEXT_PUBLIC_SENTRY_SPOTLIGHT,
    NEXT_PUBLIC_PWA_ENABLED: process.env.NEXT_PUBLIC_PWA_ENABLED,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    NODE_ENV: process.env.NODE_ENV,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    SENTRY_ORG: process.env.SENTRY_ORG,
    SENTRY_PROJECT: process.env.SENTRY_PROJECT,
    SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
    PUSH_ENABLED: process.env.PUSH_ENABLED,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
    FACEBOOK_CLIENT_ID: process.env.FACEBOOK_CLIENT_ID,
    FACEBOOK_CLIENT_SECRET: process.env.FACEBOOK_CLIENT_SECRET,
    TWITTER_CLIENT_ID: process.env.TWITTER_CLIENT_ID,
    TWITTER_CLIENT_SECRET: process.env.TWITTER_CLIENT_SECRET,
    APPLE_CLIENT_ID: process.env.APPLE_CLIENT_ID,
    APPLE_CLIENT_SECRET: process.env.APPLE_CLIENT_SECRET,
    PASSKEY_RP_ID: process.env.PASSKEY_RP_ID,
    PASSKEY_RP_NAME: process.env.PASSKEY_RP_NAME,
    TOTP_ISSUER: process.env.TOTP_ISSUER,
    AUTH_EMAIL_OTP_ENABLED: process.env.AUTH_EMAIL_OTP_ENABLED,
    AUTO_CREATE_PERSONAL_ORG: process.env.AUTO_CREATE_PERSONAL_ORG,
    ORG_CREATION_LIMIT_PER_USER: process.env.ORG_CREATION_LIMIT_PER_USER,
    INVITATION_EXPIRES_DAYS: process.env.INVITATION_EXPIRES_DAYS,
    ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    ADMIN_REQUIRE_MFA: process.env.ADMIN_REQUIRE_MFA,
  },
  server: {
    APP_VERSION: z.string().min(1).optional(),
    CSP_MODE: z.enum(['off', 'report-only', 'enforce']).default('report-only'),
    ARCJET_KEY: z.string().min(1).optional(),
    ARCJET_MODE: z.enum(['DRY_RUN', 'LIVE']).optional(),
    // CI/e2e only: lets a production build use the embedded database and the console email transport.
    ALLOW_LOCAL_SERVICES: z.stringbool().default(false),
    LEGAL_NOINDEX: flag('true'),
    // Search engines may index the site only when explicitly enabled for production.
    SITE_INDEXING: flag('false'),
    // Header that carries the real client IP for rate limiting. Default is correct on Vercel
    // (it overwrites x-forwarded-for). Behind any other proxy, set the header YOUR proxy controls.
    AUTH_IP_HEADER: z.string().min(1).default('x-forwarded-for'),
    // Better Auth rate limiting. "off" is only for local development.
    AUTH_RATE_LIMIT: z.enum(['on', 'off']).default('on'),
    // ≥ 32 chars. Generate with: pnpm setup:env
    BETTER_AUTH_SECRET: z.string().min(32),
    // Both Better Stack values are required to enable the optional server-side log sink.
    BETTER_STACK_SOURCE_TOKEN: z.string().min(1).optional(),
    BETTER_STACK_INGESTING_HOST: z.string().min(1).optional(),
    // Optional locally: when absent we use the PGlite socket server (see S1-T04).
    // Required in production (enforced by createFinalSchema above).
    DATABASE_URL: z.url().optional(),
    // Direct (non-pooled) URL used for migrations in production
    DATABASE_URL_UNPOOLED: z.url().optional(),
    DB_DATA_DIR: z.string().min(1).optional(),
    DB_SERVER_PORT: z.coerce.number().int().positive().default(5433),
    EMAIL_FROM: z.string().min(3).optional(),
    // Optional override. Default: resend if a key exists, console in development, otherwise unset (sending fails loudly).
    EMAIL_TRANSPORT: z.enum(['console', 'resend', 'memory']).optional(),
    LOG_LEVEL: z.enum(['debug', 'info', 'warning', 'error']).default('info'),
    SENTRY_ORG: z.string().min(1).optional(),
    SENTRY_PROJECT: z.string().min(1).optional(),
    SENTRY_AUTH_TOKEN: z.string().min(1).optional(),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    RESEND_API_KEY: z.string().min(1).optional(),

    PUSH_ENABLED: z.stringbool().default(false),
    // SERVER ONLY. Never log it, never expose it to the client.
    VAPID_PRIVATE_KEY: z.string().min(1).optional(),
    // Contact for push services, e.g. "mailto:ops@example.com" or an https URL.
    VAPID_SUBJECT: z
      .string()
      .regex(/^(?:mailto:|https:\/\/)/u)
      .optional(),
    AUTH_MAGIC_LINK_ENABLED: flag('true'),
    // false → unknown emails never receive a link (response stays identical)
    AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK: flag('true'),
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    GITHUB_CLIENT_ID: z.string().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
    FACEBOOK_CLIENT_ID: z.string().min(1).optional(),
    FACEBOOK_CLIENT_SECRET: z.string().min(1).optional(),
    TWITTER_CLIENT_ID: z.string().min(1).optional(),
    TWITTER_CLIENT_SECRET: z.string().min(1).optional(),
    APPLE_CLIENT_ID: z.string().min(1).optional(),
    APPLE_CLIENT_SECRET: z.string().min(1).optional(),
    // Defaults: hostname of NEXT_PUBLIC_APP_URL / app name
    PASSKEY_RP_ID: z.string().min(1).optional(),
    PASSKEY_RP_NAME: z.string().min(1).optional(),
    TOTP_ISSUER: z.string().min(1).optional(),
    AUTH_EMAIL_OTP_ENABLED: flag('false'),
    AUTO_CREATE_PERSONAL_ORG: flag('true'),
    ORG_CREATION_LIMIT_PER_USER: z.coerce.number().int().positive().default(5),
    INVITATION_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
    ADMIN_EMAILS: z.string().optional(),
    ADMIN_REQUIRE_MFA: flag('false'),
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
