# Security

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
