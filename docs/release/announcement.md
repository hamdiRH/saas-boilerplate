# Announcement draft

Fill in the bracketed parts, then publish where your audience is (GitHub Release, your blog, social, the communities you belong to).

**Title:** [Name] 1.0: an open-source Next.js SaaS starter you can actually trust

**What it is.** A production-minded Next.js 16 starter: authentication (passwords, passkeys, magic links, two-factor, social), organizations with roles, an admin console, English and French, observability, and a real test suite. PostgreSQL first (PGlite locally, Neon in production).

**Three things that set it apart**

1. **Optional by design.** Every integration (Sentry, PostHog, Arcjet, Better Stack, Checkly, Crowdin, Storybook) sits behind an adapter and does nothing without its keys. `pnpm init:template --remove sentry,posthog` deletes the ones you do not want, and a nightly job proves the build stays green.
2. **Secure and tested.** A written threat model where every high-severity threat maps to a test, an ASVS checklist, dependency and licence checks in CI, and tenant isolation proven by tests.
3. **Ships like a product.** Conventional commits drive versions and changelogs, a gated deploy migrates before it promotes, and the rollback runbook has been rehearsed.

**Try it:** [demo link]

**Quick start**

```bash
git clone https://github.com/[owner]/[repo] my-app && cd my-app
pnpm install
pnpm init:template
pnpm dev
```

**Contribute:** read `CONTRIBUTING.md`, pick a `good first issue` or one of the `post-launch` epics, and open a discussion before large changes.
