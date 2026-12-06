# Adding a feature: a worked example (Tasks inside an organization)

Use the existing tenant-scoped Projects feature as the implementation pattern. Keep authorization and data access out of UI components, and add tests at each boundary.

1. **Schema:** add `src/db/schema/task.ts` with an organization foreign key, indexed tenant queries, and the task fields. Export the schema from the appropriate index. Run `pnpm db:generate`, review the generated SQL in `drizzle/`, then apply locally with `pnpm db:migrate`.
2. **Tenant-scoped data access:** add task queries through `tenantDb(orgId)` in `src/data/tenant-db.ts`. Every read, update, and delete must constrain the organization and resource IDs. The tenant-boundary test rejects raw database imports from `src/app`, `src/components`, and `src/actions`.
3. **Permissions:** add a `task` resource and its actions to `src/libs/permissions.ts`. Update the role matrix in [RBAC](./rbac.md) and `tests/security/authz-matrix.test.ts`.
4. **Validation:** define `src/validations/task.ts` with Zod. Use translation keys for user-facing messages and `noNullBytes` for free text.
5. **Server Actions:** add `src/actions/tasks.ts` using `createAction` and `withOrgPermission`. Register each action in `tests/security/action-registry.ts`, add an authorization-matrix case, and stub it in `.storybook/stubs/actions.ts`.
6. **Pages:** add the route below `src/app/[locale]/(app)/dashboard/[orgSlug]/tasks/`. Each page must enforce `requirePagePermission`; use the shared empty/loading states and localized notifications.
7. **Translations and navigation:** add matching keys to `src/locales/en.json` and `src/locales/fr.json`, add the navigation entry, and run `pnpm i18n:check`.
8. **Tests:** cover repository isolation across two organizations, action behavior, form components, and a foreign-tenant IDOR case. Use the existing factories and `buildWorld()` rather than hand-built global fixtures.
9. **UI quality:** add a Storybook story for each new component, an E2E test for the main user flow, and an accessibility assertion for the new page. Follow the [testing](./testing.md), [accessibility](./accessibility.md), and [visual testing](./visual-testing.md) guides.
10. **Optional analytics:** add a typed event in `src/libs/analytics/events.ts` only when the feature needs a measured product event.
11. **Documentation:** add the user-visible behavior and operational implications to the relevant guide.
12. Run `pnpm docs:check` and `pnpm check`, then commit using a Conventional Commit such as `feat(tasks): add organization task tracking`.

For multi-step schema changes, follow the expand/contract sequence in the [database guide](./database.md#expandcontract). Never accept an organization ID from the browser as an authorization decision.
