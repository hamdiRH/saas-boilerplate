# Sprint dependencies and risks

## Known technical debt

- `TD-07` — Facebook / X / Apple account linking is not E2E tested. Account-linking rules are configured and the takeover scenario is documented for manual verification.
- `TD-08` — Coverage excludes shadcn primitives and Next.js route files (pages/layouts). These are vendor-style or glue code; E2E and guard tests cover them. Reassess in v1.1.
- `TD-11` — Passkey verification failures do not have dedicated server-side audit logging. Signature-counter anomalies remain limited to the passkey library's own errors.
- `TD-12` — "Trust this device" is still available to administrators. The admin role decision belongs in Sprint 4.
- `TD-13` — Arcjet per-email and bot protection is deferred to Sprint 6. Until then, authentication abuse protection uses per-IP limits only.
