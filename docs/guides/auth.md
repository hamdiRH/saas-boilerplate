# Authentication (Better Auth)

## Flows

| Flow                    | Where                                                       |
| ----------------------- | ----------------------------------------------------------- |
| Sign up → verify email  | `/sign-up` → email link → `/verify-email`                   |
| Sign in / out           | `/sign-in`, avatar menu                                     |
| Forgot / reset password | `/forgot-password` → email link → `/reset-password`         |
| Account                 | `/dashboard/account/profile`, `/dashboard/account/security` |

## Layers (never skip the second one)

1. `src/proxy.ts` — optimistic: redirects when there is **no session cookie**.
2. `src/data/session.ts` — authoritative: `requireSession()` in **every** protected page, `withAuth()` in every Server Action. Bypasses Better Auth's cookie cache so revocation is immediate.

## Environment

| Variable | Notes |
| --- | --- |
| `BETTER_AUTH_SECRET` | ≥ 32 chars. `pnpm setup:env` generates one into `.env.local` |
| `NEXT_PUBLIC_APP_URL` | Base URL used in email links and as the trusted origin |
| `EMAIL_FROM`, `RESEND_API_KEY`, `EMAIL_TRANSPORT` | Configure email delivery; see the [environment reference](./environment.md#email) |
| `AUTH_RATE_LIMIT` | `on` (default) / `off` (local dev only) |

## Email

- Dev: links are printed in the terminal and stored in `.emails/` (git-ignored).
- Production: set `RESEND_API_KEY` and verify your sending domain (SPF, DKIM, DMARC).
- Production **refuses** to start sending without a transport instead of silently dropping mail.

## Methods at a glance

| Method | Default | How to disable or configure it |
| --- | --- | --- |
| Email and password | Enabled | Core sign-in method; keep it unless replacing the authentication flow. |
| Email verification | Required | Core account protection; do not remove without replacing its verification flow. |
| Magic link | Enabled | Set `AUTH_MAGIC_LINK_ENABLED=false` to disable delivery and hide the sign-in option. `AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK=false` prevents unknown email addresses from receiving signup links. |
| Social sign-in | Enabled only when both credentials are set | Unset a provider's `*_CLIENT_ID` and `*_CLIENT_SECRET` to disable it. See [social auth](./social-auth.md) for provider setup. |
| Passkeys | Enabled | Remove the `passkey()` plugin in [`src/libs/auth.ts`](../../src/libs/auth.ts), the passkey controls on sign-in and account security pages, and the passkey autofill hook. Keep its database table until a later, separately deployed migration. |
| TOTP and backup codes | Enabled | Remove the `twoFactor()` plugin and the related MFA setup/manage sections from the account security page. Remove their tests and translations too; retain existing user data until a deliberate migration. |
| Email OTP fallback | Disabled | Set `AUTH_EMAIL_OTP_ENABLED=true` to send email one-time codes as a two-factor fallback. |
| Admin impersonation | Enabled for platform admins | Remove the Better Auth `admin()` plugin and the associated protected admin pages, actions, controls, and tests. Retain `user.role` if platform-admin authorization still depends on it. |

After changing auth features, run `pnpm typecheck`, the focused auth tests, and `pnpm check`. Database tables are not removed automatically when a plugin is removed; handle schema cleanup in a separate expand/contract migration. See [auth security](./auth-security.md) for MFA, re-authentication, and threat notes.

## Security notes

- Passwords: min 12 chars (policy in `src/validations/auth.ts`), hashed by Better Auth.
- No account enumeration: identical responses for sign-up conflicts, forgot-password and resend.
- Post-login redirects only accept same-origin relative paths (`sanitizeCallbackUrl`).
- Sessions are revoked on password reset; users can revoke others from the Security page.
- Per-IP rate limits only stop single-source abuse; the optional Arcjet integration adds bot detection when configured.

## Changing the schema

After adding a Better Auth plugin: `pnpm auth:schema`, copy changes into `src/db/schema/auth.ts`, `pnpm db:generate`, commit the migration.
