# Security

## Response headers

`next.config.ts` applies the baseline headers to all routes through `src/libs/security-headers.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, a restrictive `Referrer-Policy`, a `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin`. Production responses also receive HSTS (`max-age=63072000; includeSubDomains; preload`); only enable HSTS once every covered subdomain is HTTPS-ready.

## Content-Security-Policy

`CSP_MODE` supports `off`, `report-only`, and `enforce`. The default is `report-only`.

The policy builder is implemented in `src/libs/csp.ts`. Dynamic application areas use the strict script policy for same-origin framework scripts; static marketing pages use the relaxed script policy because they do not render dynamic application code.

Browsers send violation reports to `/api/csp-report`, which logs clipped values in the `security` log category.

### Rollout

1. Deploy with `CSP_MODE=report-only`.
2. Browse every public and authenticated area and review `CSP violation` security logs.
3. Determine whether each violation is legitimate or caused by an application problem.
4. Add legitimate origins to the matching directive in `src/libs/csp.ts` and add a test.
5. Remove actual injection or unsafe inline-script problems.
6. After traffic has been clean for a review period, set `CSP_MODE=enforce`.

The enforced E2E suite in `e2e/csp.spec.ts` must remain clean when adding integrations or third-party resources.

## If a secret leaks

Assume any exposed credential is compromised.

1. Revoke or rotate the secret first, then clean repository content.
2. Check application logs and vendor audit logs for use of the old value.
3. Replace the secret in the deployment environment and redeploy.
4. Optionally rewrite repository history after rotation.

| Secret | Where it lives | Rotation |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | environment | Generate a new value with `pnpm exec node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`, store it in the deployment secret manager, and redeploy; existing sessions are invalidated. Avoid printing the value in CI logs. |
| Database URL/password | environment | Reset the database password, update both database URLs, and redeploy |
| `RESEND_API_KEY` | environment | Create and deploy a replacement key, then revoke the old key |
| OAuth client secrets | environment/providers | Regenerate at the provider and redeploy |
| `SENTRY_AUTH_TOKEN`, `CHECKLY_API_KEY`, `ARCJET_KEY` | environment/CI | Regenerate in the vendor UI and update the deployment or secrets |
| `NEXT_PUBLIC_*` keys | client bundle | Public by design; rotate if abused |

## Secret guards

- `.env*` files are ignored except for documented examples.
- The pre-commit hook runs Gitleaks when the local binary is installed.
- CI scans the complete Git history with Gitleaks.
- CI runs CodeQL analysis for supported code paths.
- GitHub secret scanning and push protection should be enabled in repository settings.

## Security review documents

- [Threat model](../security/threat-model.md): STRIDE per trust boundary, each control mapped to the test that proves it, plus the accepted risks.
- [OWASP ASVS checklist](../security/asvs-checklist.md): the Level 2 subset to verify by hand on staging before launch.
- [Dependency exceptions](../security/dependency-exceptions.md) and [licence exceptions](../security/license-exceptions.json): every ignored advisory or non-standard licence, with its reason.
- `pnpm audit:prod` and `pnpm licenses:check` run in the **Dependency audit** workflow (weekly, and on lockfile changes).
