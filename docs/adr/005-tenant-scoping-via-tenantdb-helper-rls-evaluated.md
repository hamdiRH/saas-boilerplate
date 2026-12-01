# ADR-005 — Tenant scoping via tenantDb helper (RLS evaluated)

- **Status:** accepted
- **Date:** 2026-11-09

## Context

See `docs/roadmap/02-architecture.md` §14.

## Decision

Tenant scoping via tenantDb helper (RLS evaluated).

## Consequences

- Tenant-scoped feature code uses `tenantDb(orgId)` repositories; the feature-layer import boundary and cross-tenant isolation behavior are covered by tests.
- Application-level scoping keeps tenant predicates explicit and works with the existing database connection model without wrapping every query in a transaction.
- PostgreSQL RLS remains deferred (`TD-02`). Reconsider it if multiple services share the database or a compliance requirement requires database-enforced isolation. Adoption requires a dedicated non-owner runtime role, transaction-local tenant context for every query, and compatible connection-pooler behavior.

## Outcome (Sprint 4 spike)

- Decision: application-level scoping via `tenantDb` plus boundary and isolation tests. RLS is deferred (TD-02).
- RLS works with a non-superuser runtime role and `SET LOCAL app.org_id` in a transaction, as demonstrated by `scripts/rls-spike.ts`. Owner/superuser roles bypass it, and every query would require transaction plumbing.
- Revisit if multiple services share the database or a compliance requirement requires database-enforced isolation.
