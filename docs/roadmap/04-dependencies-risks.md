# Sprint dependencies and risks

## Known technical debt

- `TD-07` — Facebook / X / Apple account linking is not E2E tested. Account-linking rules are configured and the takeover scenario is documented for manual verification.
- `TD-08` — Coverage excludes shadcn primitives and Next.js route files (pages/layouts). These are vendor-style or glue code; E2E and guard tests cover them. Reassess in v1.1.
- `TD-09` — React Compiler was evaluated in Sprint 7 and not adopted: aggregate gzip JavaScript grew 4.5%, compiler-enabled E2E did not pass cleanly, and no reliable Lighthouse TBT improvement was measured. Reassess after the compiler and E2E environment are stable.
- `TD-11` — Passkey verification failures do not have dedicated server-side audit logging. Signature-counter anomalies remain limited to the passkey library's own errors.
- `TD-12` — "Trust this device" is still available to administrators. The admin role decision belongs in Sprint 4.
- `TD-13` — Arcjet per-email and bot protection is deferred to Sprint 6. Until then, authentication abuse protection uses per-IP limits only.
