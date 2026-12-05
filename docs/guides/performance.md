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

_(same table)_

## Budgets

_(filled in S7-T09)_
