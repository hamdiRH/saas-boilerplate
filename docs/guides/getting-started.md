# Getting started

## Prerequisites

- **Node.js 22+** and **pnpm 10+** (`corepack enable`).
- Git. On Windows, use Git Bash or WSL.
- No local database installation; development uses embedded PostgreSQL (PGlite).

## Run the application

```bash
git clone https://github.com/hamdiRH/saas-boilerplate.git my-app
cd my-app
pnpm install
cp .env.example .env.local
pnpm setup:env
pnpm dev
```

The example file supplies `NEXT_PUBLIC_APP_URL` and other safe local defaults. `pnpm setup:env` adds a random `BETTER_AUTH_SECRET` without overwriting an existing value. The combined development command starts the PGlite server on port 5433 and Next.js on port 3000.

In another terminal, apply the schema and create local demo data the first time:

```bash
pnpm db:migrate
pnpm db:seed
```

Open <http://localhost:3000/sign-up> to create an account. Verification links are printed in the terminal and stored under `.emails/`. Or sign in with the local seed account `demo@example.com` / `Demo-Password-123`.

To grant platform-admin access to a verified user, add their email to `ADMIN_EMAILS` in `.env.local`, restart the app, and run `pnpm admin:grant`.

## Rebrand

Set the product name and accent in `.env.local`, then follow the [theming guide](./theming.md) to customize colors, logo, icons, and fonts.

## Before opening a pull request

Run `pnpm check`. See the [testing guide](./testing.md) for the test layers and [contributing guide](../../CONTRIBUTING.md) for the review workflow.

## Common setup problems

| Symptom | Resolution |
| --- | --- |
| `Invalid environment variables` at startup | Copy `.env.example` to `.env.local`; run `pnpm setup:env` and compare the required values in the [environment reference](./environment.md). |
| Port 3000 or 5433 is already in use | Stop the existing Next.js or database process before starting another dev server. |
| Passkey sign-in is unavailable | Use `http://localhost:3000` or HTTPS, and make sure it matches `NEXT_PUBLIC_APP_URL`. |
| Line-ending changes on Windows | Set `git config core.autocrlf false`; the repository uses LF. |
| Slow or locked files | Keep the checkout outside synchronized folders such as OneDrive. |

For more setup issues, see the [troubleshooting guide](./troubleshooting.md).
