# Performance

## How it is measured

`pnpm lighthouse` builds the app, starts it on the E2E ports, and runs Lighthouse CI's mobile profile with simulated slow 4G (three runs per URL, median) on `/`, `/fr`, `/pricing`, and `/sign-in`. Each page load is allowed up to 60 seconds to accommodate server-rendered prefetch requests. Reports are written to `.lighthouseci/`. CI uploads them as an artifact. Configuration: `lighthouserc.json`. The build runs without Sentry or PostHog keys because unreachable vendor endpoints would pollute Best Practices results; see `scripts/lighthouse.ts`.

Run `pnpm analyze` and open the report to inspect large third-party libraries, duplicate dependencies, and client components that could be Server Components.

## Baseline (before tuning)

| Page       | Perf | A11y | Best practices | SEO | LCP     | CLS   | TBT    | JS (gz) |
| ---------- | ---- | ---- | -------------- | --- | ------- | ----- | ------ | ------- |
| `/`        | 82   | 100  | 92             | 100 | 1232 ms | 0.016 | 722 ms | 522 KB  |
| `/fr`      | 86   | 100  | 96             | 100 | 1226 ms | 0.009 | 572 ms | 522 KB  |
| `/pricing` | 62   | 100  | 92             | 100 | 5780 ms | 0.001 | 692 ms | 522 KB  |
| `/sign-in` | 58   | 100  | 92             | 66  | 5637 ms | 0.001 | 930 ms | 529 KB  |

Median of three production Lighthouse runs per page (Lighthouse 13.6.0, local Chrome, mobile throttling). The third full-suite sign-in run hit Lighthouse's trace timeout; the sign-in baseline was completed with three runs in isolation using the same build and settings.

## After tuning (S7-T09)

Three valid Lighthouse runs after the T09 changes produced these medians:

| Page       | Perf | A11y | Best practices | SEO |     LCP |   CLS |    TBT | Script transfer |
| ---------- | ---: | ---: | -------------: | --: | ------: | ----: | -----: | --------------: |
| `/`        |   91 |  100 |             92 | 100 | 1216 ms | 0.016 | 382 ms |       322,307 B |
| `/fr`      |   90 |  100 |             96 | 100 | 1213 ms | 0.009 | 401 ms |       322,307 B |
| `/pricing` |   68 |  100 |             92 | 100 | 4867 ms | 0.001 | 552 ms |       322,307 B |
| `/sign-in` |   65 |  100 |             92 |  66 | 4786 ms | 0.001 | 694 ms |       310,424 B |

The full 12-run collection completed successfully after earlier `NO_NAVSTART` failures from Lighthouse 13.6 on local Chrome 158. The recorded table is the final successful run; do not substitute the earlier partial reports.

On the homepage, initial script transfer fell from 385,154 B before Sentry deferral to 322,307 B after it (62,847 B, about 16%). Relative to the pre-tuning baseline table, that is about 38% less initial script transfer. The measured aggregate gzip difference between builds with and without the dummy Sentry DSN was 0 kB; route-level transfer is the useful metric for this decision.

The measured results still miss the tutorial's 95 performance / 200 ms TBT goals. Sentry therefore remains deferred until `load` on marketing pages and initializes immediately on private/auth pages. The remaining TBT is primarily client hydration and needs a separate follow-up; the Lighthouse scores are not represented as passing the original targets.

Cache Components and `"use cache"` are not adopted for v1.0: the marketing pages are already static and CDN-cacheable, so changing app-wide rendering semantics has no measured benefit here. There are no marketing-page raster images today (icons are SVG and OG images are generated). For future images, use `next/image` with explicit dimensions or `sizes`, reserve `priority` for the single LCP image, and prefer AVIF/WebP through Next's optimizer.

## Budgets

`pnpm bundle:size --write` records the aggregate production asset baseline at 902.1 kB gzip JavaScript and 15.2 kB CSS. The earlier 545.8 kB JavaScript baseline predates the Sprint 7 marketing and route chunks; it is not comparable to the current full static asset set. The current baseline is not a per-page transfer budget.

Lighthouse assertions are blocking errors. Per-page script budgets are 355,000 B for `/`, `/fr`, and `/pricing` (322,307 B measured + approximately 10%) and 342,000 B for `/sign-in` (310,424 B + approximately 10%). Route score and timing thresholds are deliberately set to the last observed range rather than the aspirational tutorial targets, so CI can block regressions without claiming the targets are met. Revisit and raise them after hydration improvements. See `lighthouserc.json`.

## Production output and React Compiler evaluation (TD-09, S7-T10)

`e2e/build-output.spec.ts` checks content-hashed immutable assets, compression for assets over 1 KiB, minified JS/CSS, compact cacheable HTML, and the absence of source-map references. The source-map assertion was mutation-checked: enabling `productionBrowserSourceMaps` alone remained safe because Sentry deletes maps; temporarily disabling that cleanup made the test fail on `sourceMappingURL`.

The React Compiler experiment used one local Windows build per mode. Build timings are environment-sensitive; the compiler's aggregate gzip bundle exceeded the adoption limit, and the compiler-enabled full E2E run did not pass cleanly.

|  | Without compiler | With compiler |
| --- | --: | --: |
| Build time | 80.12 s | 50.82 s |
| Total JavaScript (gzip) | 901.9 kB | 942.8 kB (+4.5%) |
| Browser tests | ✅ 103 passed | ✅ 103 passed |
| E2E | — (not run as a paired baseline) | ❌ full run failed; stopped after auth/URL and timeout failures |
| Lighthouse TBT (`/sign-in`) | 694 ms | — (`NO_NAVSTART` before a report was produced) |
| Decision rule | Adopt only if tests pass, JS grows ≤ 2%, build time grows ≤ 50%, and a visible benefit exists. | Not met: JS grew 4.5%, E2E did not pass cleanly, and no benefit was measured. |
| **Decision** | — | **Not adopted**; the config switch and package were removed. |

The clean build-output E2E check passed after restoring the standard Sentry source-map cleanup.

## Load smoke test (staging)

A smoke test, not a benchmark: does the app keep its promises under realistic parallel use on production-like infrastructure? Run it against **staging** (Vercel + Neon), never production and never PGlite (it serves a single connection).

Targets: dashboard p95 **< 500 ms** at **50 virtual users**, marketing p95 < 300 ms, sign-in page p95 < 500 ms, failed requests **< 1 %**.

Prepare staging first:

- seeded demo data (run `pnpm db:seed` once through the Neon `staging` branch's direct URL);
- `AUTH_RATE_LIMIT=off` or a high limit while the test runs;
- `ARCJET_MODE=DRY_RUN` (or no key): k6's user agent looks like a bot, which is Arcjet working, not a bug.

Run it with [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) (`brew install k6`, `winget install k6 --source winget`, or the `grafana/k6` Docker image):

```bash
k6 run -e BASE_URL=https://staging.your-domain.example -e LOAD_EMAIL=demo@example.com \
       -e LOAD_PASSWORD='Demo-Password-123' -e LOAD_ORG_SLUG=demo loadtest/smoke.js
```

or trigger the manual **Load smoke test** workflow (secrets `LOAD_EMAIL` and `LOAD_PASSWORD`; it refuses any URL that does not look like staging or a preview). The script signs in once and reuses the session, so it measures page performance, not password hashing. Restore the staging settings afterwards.

How to read a failing run:

| Finding | Usual cause | Fix |
| --- | --- | --- |
| High p95 on every dashboard page | too many sequential queries per request | cache within a request (`React.cache`), fetch in parallel (`Promise.all`), select fewer columns |
| One page is slow | missing index or N+1 | `select relname, seq_scan, idx_scan from pg_stat_user_tables order by seq_scan desc;` then an additive migration |
| Errors rising with VUs: `too many connections` | per-instance pool too large for the pooler | use the pooled `DATABASE_URL`; keep the per-instance pool small |
| Cold-start spikes | serverless cold starts | Vercel function region equal to the Neon region; smaller bundle |
| 429/403 | Arcjet or rate limits seeing k6 as a bot | `ARCJET_MODE=DRY_RUN` on staging |

### Results

Not measured yet: this section is filled in after the first staging run. Date: \_\_\_\_ · Environment: Vercel (region) + Neon (region, plan).

| Scenario     | VUs | p95 | Errors | Target          |
| ------------ | --- | --- | ------ | --------------- |
| dashboard    | 50  |     |        | < 500 ms, < 1 % |
| marketing    | 25  |     |        | < 300 ms        |
| sign-in page | 10  |     |        | < 500 ms        |

Connection and pooling findings (pooled URL, per-instance pool size, peak connections observed, plan limits): \_\_\_\_

Fixes applied: \_\_\_\_ · Left as debt (each with a `TD-` entry and its measurement): \_\_\_\_
