# OWASP ASVS 4.0, Level 2 subset

Legend: ✅ verified · ⚠️ partly / accepted risk (explain) · ❌ gap (ticket) · n/a

Run date: \_\_\_\_ · Environment: staging · Tester: \_\_\_\_

The **Status** column is deliberately empty: a row is ticked only after someone has performed the check named in **Evidence** on a real environment. The evidence column lists the automated tests that back each row; run them, then do the manual step.

| ASVS | Requirement (short) | Status | Evidence / how verified |
| --- | --- | --- | --- |
| 2.1.1 | Passwords ≥ 12 characters |  | `src/validations/auth.ts` (`min(12)`), `src/validations/auth.test.ts`; sign up with a short password |
| 2.1.2 | Long passwords (≥ 64 chars) accepted |  | try a 100-character password |
| 2.2.1 | Anti-automation on authentication |  | `src/libs/auth-rate-limit.test.ts`, `e2e/auth.spec.ts`; Arcjet logs |
| 2.5.1 | Reset secrets are single-use, time-limited, not guessable |  | reset with the same link twice; wait past expiry |
| 2.7 | Out-of-band (email) verifiers expire quickly |  | magic link / OTP expiry |
| 2.8 | TOTP: replay protection and throttling |  | reuse a code; brute-force attempts |
| 2.9 | Passkeys (cryptographic verifiers) |  | `e2e/auth-advanced.spec.ts` |
| 3.2.1 | New session token on every sign-in |  | compare cookies before/after sign-in |
| 3.3.1 | Sign-out invalidates the session server-side |  | replay the old cookie after sign-out |
| 3.4.1–3.4.3 | Cookies: `Secure`, `HttpOnly`, `SameSite` |  | `curl -i` the sign-in response; DevTools → Application |
| 4.1.1 | Access control enforced server-side |  | `tests/security/authz-matrix.test.ts` |
| 4.1.3 | Least privilege (roles) |  | `docs/guides/rbac.md` matrix + matrix test |
| 4.2.1 | No IDOR on object ids |  | `tests/security/idor.test.ts`, `src/data/tenant-boundary.test.ts` + manual id swapping on staging |
| 4.2.2 | CSRF protection |  | cross-origin form POST to a Server Action / auth endpoint is rejected |
| 4.3.1 | Administrative interfaces need strong auth |  | `ADMIN_REQUIRE_MFA=true` on staging; non-admin gets 404; `e2e/admin.spec.ts` |
| 5.1.3 | All input validated (allow-list) |  | Zod schemas in `src/validations/`; hostile-input tests |
| 5.3.4 | Parameterised queries |  | review `git grep -n "sql\`" src`; injection test in `tests/security/idor.test.ts` |
| 7.1.1 | Credentials/tokens never logged |  | `src/libs/logger-redaction.test.ts`; grep the production logs for a test password |
| 7.1.2 | Other sensitive data not logged |  | same |
| 8.2.1 | Authenticated pages not cached by shared caches |  | `curl -I` an authenticated page: `Cache-Control` must be `private` or `no-store` (`next.config.ts` sets `no-store` for some routes only: confirm which) |
| 9.1.1 | TLS everywhere; HSTS |  | SSL Labs on the production domain; HSTS header |
| 14.2.1 | Components free of known vulnerabilities |  | `.github/workflows/audit.yml` green; `docs/security/dependency-exceptions.md` |
| 14.4.3 | Content-Security-Policy |  | `e2e/csp.spec.ts`; `CSP_MODE=enforce` in production. Note: scripts are `'unsafe-inline'`, see the threat model's accepted risks, so mark ⚠️ at best |
| 14.4.4 | `X-Content-Type-Options: nosniff` |  | `e2e/security-headers.spec.ts` |
| 14.4.5 | HSTS |  | same |
| 14.4.6 | `Referrer-Policy` |  | same |
| 14.4.7 | Anti-framing |  | same |
| 11.1.4 | Business-logic anti-automation (forms, invitations, emails) |  | per-address limits (`src/libs/arcjet.test.ts`, `src/actions/contact.test.ts`) |

## Automated sweep (optional but recommended)

OWASP ZAP baseline against **staging**:

```bash
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://staging.your-domain.example -I
```

Triage its warnings into the table above (false positives noted, real ones ticketed). **Never** run active scans against production.
