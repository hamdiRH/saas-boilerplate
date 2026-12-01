# ADR-005 — Tenant scoping via tenantDb helper (RLS evaluated)

- **Status:** accepted
- **Date:** 2026-11-09

## Context

See `docs/roadmap/02-architecture.md` §14.

## Decision

Tenant scoping via tenantDb helper (RLS evaluated).

## Consequences

_Fill in details when the related sprint is implemented._

## Outcome (Sprint 4 spike)

- Decision: application-level scoping via `tenantDb` plus boundary and isolation tests. RLS is deferred (TD-02).
- RLS works with a non-superuser runtime role and `SET LOCAL app.org_id` in a transaction, as demonstrated by `scripts/rls-spike.ts`. Owner/superuser roles bypass it, and every query would require transaction plumbing.
- Revisit if multiple services share the database or a compliance requirement requires database-enforced isolation.
