# Authentication security notes

| Method | What proves identity | MFA behaviour | Main risks → mitigations |
| --- | --- | --- | --- |
| Password | Knowledge | TOTP/backup/email-OTP required when enabled | Credential stuffing → per-IP rate limits (Arcjet in Sprint 6), 12+ chars |
| Magic link | Mailbox access | **Blocked** for users with 2FA (`decideMagicLink`) | Mailbox takeover → single-use, 5 min, no enumeration |
| Social (Google/GitHub) | The provider's own login (+ their MFA) | Not asked again | Email-based takeover → only verifying providers are trusted for linking |
| Passkey | Possession + biometrics/PIN (phishing-resistant) | Counts as a strong factor; no TOTP prompt | Lost device → register several passkeys, keep backup codes |
| TOTP / backup / email OTP | Possession | — | Brute force → 5 attempts / 10 min; codes single-use |

## Policies

- Sensitive actions (`deletePasskey`, account deletion…) require a **fresh** session (`requireFreshSession`, 10 min).
- 2FA secrets and backup codes are encrypted at rest; backup codes are shown **once**.
- Logs never contain codes, secrets or tokens (`logger-redaction.ts`). Emails in dev (`.emails/`) do contain links — never enable the console transport in production.
- The console email transport must not be used in production (`EMAIL_TRANSPORT=console` is for CI only).

## Known gaps (tracked)

- `TD-07` Facebook / X / Apple not E2E tested; account-linking takeover scenario verified manually.
- `TD-11` No server-side logging of passkey verification failures (e.g. signature-counter anomalies) beyond the library's own errors.
- `TD-12` "Trust this device" is not disabled for admins yet (decide in Sprint 4 with the admin role).
- `TD-13` Arcjet adds per-email and bot protection in Sprint 6; until then per-IP limits only.
