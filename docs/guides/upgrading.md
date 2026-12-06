# Upgrading from the template

A repository created from a GitHub template has no shared commit history with the upstream template. Merge updates deliberately so product-specific work and infrastructure changes are reviewed separately.

1. Read the upstream `CHANGELOG.md` from your current template version to the target version. Identify breaking changes and review their migration notes.
2. Add the source template as a remote once, replacing the example URL with its real repository:

   ```bash
   git remote add template https://github.com/OWNER/REPO.git
   git fetch template --tags
   ```

3. Create an upgrade branch. On the first merge only, histories may be unrelated:

   ```bash
   git switch -c chore/upgrade-template
   git merge template/main --allow-unrelated-histories
   ```

   Later updates use `git merge template/main` on a fresh upgrade branch.

4. Resolve conflicts intentionally. Product copy, locale messages, brand configuration, README, and theme tokens usually belong to your application. Infrastructure such as CI workflows, scripts, and security tests should be compared carefully rather than accepted wholesale.
5. Run `pnpm install --frozen-lockfile`. Review any newly merged SQL migrations in `drizzle/` and apply them to a local database with `pnpm db:migrate`. Only run `pnpm db:generate` for schema changes you intentionally make; do not generate migrations merely because upstream migrations were merged.
6. Run `pnpm check` and `pnpm e2e`. Review visual changes with `pnpm e2e:visual`; update baselines only through the documented CI process in [visual testing](./visual-testing.md).
7. Open a pull request from the upgrade branch and deploy through your normal release process. Use expand/contract migrations so the previous application version remains compatible during rollback.

Keep customizations concentrated in brand settings, theme tokens, locale messages, and new routes. Smaller, intentional differences make later merges easier.
