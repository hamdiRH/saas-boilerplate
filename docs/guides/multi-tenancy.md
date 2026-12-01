# Multi-tenancy

Organizations are the tenant boundary. Organization roles and permissions are defined in [`src/libs/permissions.ts`](../../src/libs/permissions.ts); platform-admin access is a separate role. For the role matrix and owner/member-management rules, see [`rbac.md`](./rbac.md).

## Authorization layers

1. **Session and membership:** Pages use `requireOrgMember(orgSlug)` or a permission-aware page guard. Server Actions resolve membership with `getOrgMembershipOrThrow`. A user who is not a member gets a not-found response, so tenant existence is not disclosed.
2. **Permission:** `requirePagePermission` handles page access; `withOrgPermission` wraps tenant Server Actions. Roles are read from the database for each request. Client-side permission helpers only control presentation and are never a security boundary.
3. **Data scope:** Tenant feature code accesses data through `tenantDb(orgId)` in `src/data/tenant-db.ts`. Do not import `@/db/client` or `@/db/schema` from `src/app`, `src/components`, or `src/actions`; `src/data/tenant-boundary.test.ts` enforces this boundary.

## Adding a tenant-scoped resource

1. Add a non-null `organization_id` foreign key to the organization table, with cascade behavior where appropriate. Index tenant-scoped list queries, usually by `(organization_id, created_at)`.
2. Add repository methods under `src/data/tenant-db.ts`. Every read, update, and delete must constrain both the tenant ID and resource ID. Create operations take the tenant ID from the trusted repository context, never from client input.
3. Add the resource's permissions in `src/libs/permissions.ts` and update the permission matrix tests and [`rbac.md`](./rbac.md).
4. Guard pages with `requirePagePermission` and mutations with `withOrgPermission`.
5. Add integration tests for listing, reading, searching, updating, and deleting across two tenants. Include a mutation-proof assertion showing an unscoped query would expose another tenant's data.
6. Treat a foreign-tenant resource ID the same as a missing ID: return not found, not forbidden.

## Platform administration and audit

The platform `admin` role is distinct from organization roles. Admin pages call `requireAdmin()`; admin Server Actions call `getAdminOrThrow()`. Non-admin users receive not-found behavior for the admin console. Configure `ADMIN_EMAILS` with verified account addresses and run `pnpm admin:grant` to grant platform-admin access; do not grant it from a sign-up hook.

Administrative mutations must write an audit event through `audit(...)`. The `audit_log` table uses plain-text identifiers so entries survive deletion of the referenced user or organization. A database trigger rejects updates and deletes to keep the log append-only.

Never assign the `owner` role through an invitation or a role change. Ownership changes only through the ownership-transfer flow, which preserves the last-owner invariant. Admins may manage regular members but cannot manage owners or other admins.

## Row-level security

Tenant isolation currently uses application-level `tenantDb` scoping, enforced by boundary and integration tests. PostgreSQL row-level security was evaluated and deferred as `TD-02`; see [`ADR-005`](../adr/005-tenant-scoping-via-tenantdb-helper-rls-evaluated.md) and [`scripts/rls-spike.ts`](../../scripts/rls-spike.ts). The spike demonstrates policies with a non-superuser role and transaction-local tenant context. The database owner/superuser bypasses those policies, and production adoption would require a dedicated runtime role and transaction plumbing for every query.
