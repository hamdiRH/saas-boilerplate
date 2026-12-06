# Observability

## Sentry

- Sentry is optional. Set `NEXT_PUBLIC_SENTRY_DSN` to enable reporting; without it, reporting is disabled unless local Spotlight is enabled.
- Unexpected errors are reported through `reportError` in `src/libs/sentry.ts`. `AppError` subclasses are expected application outcomes and are not reported.
- Events are scrubbed before they are sent to Sentry or Spotlight. Request cookies, bodies, environment data, query strings, and identifying user fields are removed. Sensitive headers are removed; email addresses, IP addresses, secret-looking URL parameters, tags, extras, and breadcrumb data are scrubbed.
- Source maps are uploaded during `next build` only when `SENTRY_ORG`, `SENTRY_PROJECT`, and `SENTRY_AUTH_TOKEN` are all set. Maps are deleted after upload. Expose these secrets only to trusted release builds, never to pull-request builds from forks.
- For local debugging without a Sentry account, run `pnpm spotlight` and set `NEXT_PUBLIC_SENTRY_SPOTLIGHT=true` in `.env.local`. No Sentry DSN is required. Spotlight is disabled in production.
- Session Replay is off by default and must remain disabled until it is loaded after visitor consent (S6-T10).

## Better Stack logs

- The HTTP log sink is optional. Set both `BETTER_STACK_SOURCE_TOKEN` and `BETTER_STACK_INGESTING_HOST` on the server to enable it; if either is missing, logs remain console-only. Never expose the source token to client code.
- The sink sends JSON batches over HTTPS with a bounded in-memory queue, a request timeout, and brief retries for network errors, HTTP 408/429, and server errors. When the queue is full, oldest records are dropped and a warning is written to the console-only LogTape meta category. Final delivery failures are logged there without including tokens, log payloads, or response bodies.
- Log properties and interpolated message values are redacted before delivery. Server Actions schedule `flushLogs()` through the existing `runInBackground()` helper so pending batches can be sent after the response.
- In serverless deployments a function can be frozen before an in-memory batch is delivered. See **TD-14** in [project state](../roadmap/06-project-state.md); use Better Stack's Vercel integration for production delivery guarantees.

## Health checks and Checkly

`GET /api/health` is uncached and returns the application version plus a database status. It responds `200` with `status: "ok"` when the database check succeeds and `503` otherwise. Use this endpoint for platform liveness/readiness checks; do not treat it as an authentication or authorization check.

The optional Checkly monitors probe `/api/health` and render the public landing and sign-in pages every 10 minutes from `eu-west-1` and `us-east-1`. The `Checkly` workflow deploys them from `main` only when `CHECKLY_API_KEY`, `CHECKLY_ACCOUNT_ID`, and `CHECKLY_BASE_URL` are configured. `pnpm checkly:test` runs checks locally; point `CHECKLY_BASE_URL` at the deployment under test.

## Arcjet

Arcjet is an optional additional layer in `src/proxy.ts` for page, auth, contact, and selected email requests. Set `ARCJET_KEY` to enable it. The default mode is `DRY_RUN` outside production and `LIVE` in production; `ARCJET_MODE` can override the mode for staged rollout. The request limiter uses separate rules for auth, contact, and email operations. Arcjet failures are logged and fail open, so keep Better Auth database-backed rate limiting enabled independently.

## Following one request

- Responses handled by `src/proxy.ts` carry an `x-request-id` header. The existing matcher excludes API and tRPC paths.
- Search `requestId:"<id>"` in Better Stack or the terminal logs. Authenticated Server Action logs also include `userId`; organization actions also include `orgId`.
- Search the Sentry `requestId` tag to find the matching event.
- Unexpected Server Action errors show the request ID as a **Reference** in forms that render `FormError`.
