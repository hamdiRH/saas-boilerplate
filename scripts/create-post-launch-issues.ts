import { execFileSync } from 'node:child_process';

const MILESTONES = [
  ['v1.1', 'Billing and entitlements'],
  ['v1.2', 'Audit log UI, notifications, onboarding'],
  ['v1.3', 'File uploads, background jobs'],
  ['v1.4', 'Public API, API keys, webhooks'],
  ['v2.0', 'Multi-dialect, SSO/SAML/SCIM, CLI generator, MDX blog'],
] as const;

const ISSUES = [
  ['Billing and entitlements (Stripe), plan limits per organization', 'v1.1'],
  ['Audit log UI (the data already exists)', 'v1.2'],
  ['Notifications', 'v1.2'],
  ['Onboarding wizard', 'v1.2'],
  ['File uploads', 'v1.3'],
  ['Background jobs', 'v1.3'],
  ['Public API, API keys, webhooks', 'v1.4'],
  ['SQLite and MySQL dialects', 'v2.0'],
  ['SSO, SAML and SCIM', 'v2.0'],
  ['CLI generator', 'v2.0'],
  ['Blog with MDX', 'v2.0'],
] as const;

const gh = (args: string[]) => execFileSync('gh', args, { encoding: 'utf-8' });

function main() {
  gh(['label', 'create', 'post-launch', '--color', 'C5DEF5', '--force']);

  for (const [title, description] of MILESTONES) {
    try {
      gh([
        'api',
        'repos/{owner}/{repo}/milestones',
        '-f',
        `title=${title}`,
        '-f',
        `description=${description}`,
      ]);
    } catch {
      console.info(`milestone ${title} exists or could not be created, continuing`);
    }
  }

  for (const [title, milestone] of ISSUES) {
    gh([
      'issue',
      'create',
      '--title',
      title,
      '--body',
      `Post-launch epic for ${milestone}. Scope it with a short design note before starting.`,
      '--label',
      'post-launch',
      '--milestone',
      milestone,
    ]);
    console.info(`created: ${title}`);
  }
  console.info('Also label the beta P2 issues post-launch and give each a milestone.');
}

main();
