import { execFileSync, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const COMMUNITY_FILES = ['LICENSE', 'CONTRIBUTING.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md'];

const MANUAL = [
  'Checkly green for 7 days on the demo deployment (dashboard link in the PR)',
  'Deploy rehearsal incl. rollback recorded in docs/guides/deployment.md',
  'Clean-clone run verified on macOS, Linux, Windows/WSL (docs/roadmap/06-project-state.md)',
  'Cross-browser matrix complete (docs/release/browser-matrix.md)',
  'Threat model and ASVS table reviewed; no ❌ without an issue',
];

export function isHealthy(body: string): boolean {
  try {
    return (JSON.parse(body) as { status?: string }).status === 'ok';
  } catch {
    return false;
  }
}

function gh(args: string[]): string | undefined {
  try {
    return execFileSync('gh', args, {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return undefined;
  }
}

function succeeds(command: string): boolean {
  try {
    execSync(command, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const results: { ok: boolean; message: string }[] = [];
  const record = (ok: boolean, message: string) => results.push({ ok, message });

  for (const label of ['P0', 'P1']) {
    const count = gh([
      'api',
      `repos/{owner}/{repo}/issues?labels=${label}&state=open&per_page=100`,
      '--jq',
      '[.[] | select(.pull_request | not)] | length',
    ]);
    record(
      count === '0',
      count === '0'
        ? `no open ${label} issues`
        : `open ${label} issues: ${count ?? 'unknown (is gh logged in?)'}`,
    );
  }

  for (const workflow of ['CI', 'Security']) {
    const conclusion = gh([
      'run',
      'list',
      '--workflow',
      workflow,
      '--branch',
      'main',
      '--limit',
      '1',
      '--json',
      'conclusion',
      '--jq',
      '.[0].conclusion',
    ]);
    record(conclusion === 'success', `${workflow} on main: ${conclusion || 'unknown'}`);
  }

  record(succeeds('pnpm docs:check'), 'docs:check (env table, documented commands)');
  record(succeeds('pnpm audit:prod'), 'no high/critical vulnerabilities (production)');
  record(succeeds('pnpm licenses:check'), 'production licences allowed');
  const missing = COMMUNITY_FILES.filter((file) => !existsSync(file));
  record(
    missing.length === 0,
    missing.length === 0 ? 'community files present' : `missing: ${missing.join(', ')}`,
  );

  const url = process.argv.at(2);
  if (url) {
    try {
      const response = await fetch(`${url.replace(/\/$/u, '')}/api/health`);
      const body = await response.text();
      record(response.ok && isHealthy(body), `production health: ${body.slice(0, 120)}`);
    } catch (error) {
      record(
        false,
        `production health failed (${error instanceof Error ? error.message : String(error)})`,
      );
    }
  }

  for (const { ok, message } of results) {
    console.info(`${ok ? '✅' : '❌'} ${message}`);
  }
  for (const line of MANUAL) {
    console.info(`☐  ${line}  (manual)`);
  }
  process.exit(results.every((result) => result.ok) ? 0 : 1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  void main();
}
