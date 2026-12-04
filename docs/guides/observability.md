# Observability

## Sentry

- Sentry is optional. Set `NEXT_PUBLIC_SENTRY_DSN` to enable reporting; without it, reporting is disabled unless local Spotlight is enabled.
- Unexpected errors are reported through `reportError` in `src/libs/sentry.ts`. `AppError` subclasses are expected application outcomes and are not reported.
- Events are scrubbed before they are sent to Sentry or Spotlight. Request cookies, bodies, environment data, query strings, and identifying user fields are removed. Sensitive headers are removed; email addresses, IP addresses, secret-looking URL parameters, tags, extras, and breadcrumb data are scrubbed.
- Source maps are uploaded during `next build` only when `SENTRY_ORG`, `SENTRY_PROJECT`, and `SENTRY_AUTH_TOKEN` are all set. Maps are deleted after upload. Expose these secrets only to trusted release builds, never to pull-request builds from forks.
- For local debugging without a Sentry account, run `pnpm spotlight` and set `NEXT_PUBLIC_SENTRY_SPOTLIGHT=true` in `.env.local`. No Sentry DSN is required. Spotlight is disabled in production.
- Session Replay is off by default and must remain disabled until it is loaded after visitor consent (S6-T10).
