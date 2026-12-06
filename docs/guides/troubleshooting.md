# Troubleshooting

## Install and run

| Symptom | Cause or resolution |
| --- | --- |
| `pnpm` is not recognized | Install Node.js 22+, then enable Corepack with `corepack enable`. On Windows, use Git Bash or WSL for the documented shell commands. |
| Invalid environment variables at startup | Copy `.env.example` to `.env.local`, run `pnpm setup:env`, then compare required values with the [environment reference](./environment.md). |
| Port 3000 or 5433 is already in use | Stop the existing Next.js or embedded database process before starting another dev server. |
| Port 3100 or 5434 is in use during E2E | These ports are reserved for the isolated Playwright server and PGlite database. Stop the prior test run and use `pnpm e2e:reset` if its local state needs clearing. |
| PGlite reports too many connections | The embedded server handles one connection at a time. Stop `db:studio` or other local clients while the app is using the database. |
| `NEXT_PUBLIC_APP_URL` is invalid | Set it to the full origin, such as `http://localhost:3000`, in `.env.local`; use the same origin in the browser. |
| Slow or locked files on Windows | Keep the checkout outside OneDrive/Dropbox and use LF line endings (`git config core.autocrlf false`). |

## Authentication

| Symptom | Cause or resolution |
| --- | --- |
| No verification email appears | Locally, check the terminal and `.emails/`. For production, verify `EMAIL_TRANSPORT`, `EMAIL_FROM`, the provider key, and sender-domain DNS records. |
| Passkey button is missing or fails | Use `localhost` or HTTPS and ensure the origin matches `NEXT_PUBLIC_APP_URL`. |
| `INVALID_ORIGIN` | The URL in the browser does not match the configured trusted origin. |
| Users are signed out after deployment | `BETTER_AUTH_SECRET` changed. Keep it stable between deployments; rotating it invalidates existing sessions. |

## Tests and CI

| Symptom | Cause or resolution |
| --- | --- |
| Visual tests differ locally | Official baselines are generated on Linux in CI. See [visual testing](./visual-testing.md) and run `pnpm e2e:visual` to inspect differences. |
| Coverage threshold fails | Add tests for the changed behavior; do not exclude files or lower the threshold. Run `pnpm coverage:summary` to inspect the areas below the configured floors. |
| `pnpm i18n:check` fails for French | Add the missing key to `src/locales/fr.json` and preserve ICU placeholder names and types. |
| Tenant or authorization tests fail | Review the guard and tenant-scoped query, then extend the world-based suites described in [testing](./testing.md). |

## Windows-specific notes

Use Git Bash or WSL for shell snippets, keep LF line endings, and avoid synchronized folders for the checkout. The [getting started guide](./getting-started.md) covers the supported local setup.
