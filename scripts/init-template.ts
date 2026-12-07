import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';

import type { Accent, Answers } from './lib/init-transforms';
import { applyInit, buildEnvLocal, INIT_PATHS, parseRepoUrl, slugify } from './lib/init-transforms';
import { ALL_MODULE_IDS, removeModules } from './lib/strip';

const USAGE = `pnpm init:template [--name "Acme" --slug acme --description "..." --repo https://github.com/acme/acme
                    --locale en --accent neutral|blue|green --yes --dry-run --fresh-git --remove-roadmap
                    --remove sentry,posthog --no-install --check]`;

const { values } = parseArgs({
  options: {
    name: { type: 'string' },
    slug: { type: 'string' },
    description: { type: 'string' },
    repo: { type: 'string' },
    locale: { type: 'string' },
    accent: { type: 'string' },
    remove: { type: 'string' },
    yes: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
    'fresh-git': { type: 'boolean', default: false },
    'remove-roadmap': { type: 'boolean', default: false },
    'no-install': { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
});

const dryRun = values['dry-run'];
const interactive = !values.yes && process.stdin.isTTY;
const rl = interactive
  ? createInterface({ input: process.stdin, output: process.stdout })
  : undefined;

async function ask(question: string, fallback: string) {
  if (!rl) {
    return fallback;
  }
  const answer = await rl.question(`${question} (${fallback}) `);
  return answer.trim() || fallback;
}

const read = (path: string) => (existsSync(path) ? readFileSync(path, 'utf-8') : undefined);

function write(path: string, content: string) {
  console.log(`${dryRun ? 'would write' : 'wrote'} ${path}`);
  if (!dryRun) {
    writeFileSync(path, content);
  }
}

async function collectAnswers(): Promise<Answers> {
  const name = values.name ?? (await ask('Project name', 'My SaaS'));
  const slug = values.slug ?? (await ask('Package slug', slugify(name)));
  const description =
    values.description ??
    (await ask('One-line description', `${name} - a SaaS built on the starter`));
  const repoUrl =
    values.repo ?? (await ask('GitHub repository URL', 'https://github.com/OWNER/REPO'));
  const locale = values.locale ?? (await ask('Default language', 'en'));
  const accent = values.accent ?? (await ask('Accent colour (neutral|blue|green)', 'neutral'));

  const repo = parseRepoUrl(repoUrl);
  if (!repo) {
    throw new Error(`"${repoUrl}" is not a GitHub URL (https://github.com/<owner>/<repo>)`);
  }
  if (!/^[a-z0-9][a-z0-9-]*$/u.test(slug)) {
    throw new Error(`Invalid slug "${slug}" (lower-case letters, digits, dashes)`);
  }
  if (!existsSync(`src/locales/${locale}.json`)) {
    throw new Error(`No src/locales/${locale}.json - add the language first (docs/guides/i18n.md)`);
  }
  if (!['neutral', 'blue', 'green'].includes(accent)) {
    throw new Error(`Unknown accent "${accent}"`);
  }
  return { name, slug, description, repoUrl, locale, accent: accent as Accent, ...repo };
}

function rewriteFiles(answers: Answers) {
  const before = Object.fromEntries(
    INIT_PATHS.flatMap((path) => {
      const text = read(path);
      return text === undefined ? [] : [[path, text]];
    }),
  );
  for (const [path, text] of Object.entries(applyInit(before, answers))) {
    if (text !== before[path]) {
      write(path, text);
    }
  }
}

function writeEnvLocal(answers: Answers) {
  const existing = read('.env.local');
  const next = buildEnvLocal(
    existing,
    read('.env.example') ?? '',
    randomBytes(32).toString('base64url'),
    answers,
  );
  if (next !== existing) {
    write('.env.local', next);
  }
}

function removeRoadmap() {
  for (const dir of ['docs/roadmap', 'docs/tutorial']) {
    console.log(`${dryRun ? 'would remove' : 'removed'} ${dir}`);
    if (!dryRun) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

function formatPackageJson() {
  try {
    execSync('pnpm exec oxfmt package.json', { stdio: 'ignore' });
  } catch {
    console.warn('Could not format package.json - run pnpm format.');
  }
}

async function freshGit() {
  let confirmed = Boolean(values.yes);
  if (!confirmed && rl) {
    const reply = await rl.question('This DELETES the git history. Type "reset" to continue: ');
    confirmed = reply === 'reset';
  }
  if (!confirmed) {
    throw new Error('Not confirmed - git history untouched.');
  }
  console.log(`${dryRun ? 'would reset' : 'reset'} git history`);
  if (!dryRun) {
    rmSync('.git', { recursive: true, force: true });
    execSync('git init -b main', { stdio: 'inherit' });
    execSync('git add -A', { stdio: 'inherit' });
    execSync('git commit -m "chore: initial commit from template"', { stdio: 'inherit' });
  }
}

async function main() {
  if (values.help) {
    console.log(USAGE);
    return;
  }

  const answers = await collectAnswers();
  rewriteFiles(answers);
  writeEnvLocal(answers);

  const remove = (values.remove ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  if (remove.length > 0) {
    removeModules(remove, { dryRun, log: console.log });
  }
  if (!dryRun) {
    formatPackageJson();
  }
  if (values['remove-roadmap']) {
    removeRoadmap();
  }
  if (values['fresh-git']) {
    await freshGit();
  }
  rl?.close();

  if (!dryRun && !values['no-install'] && remove.length > 0) {
    execSync('pnpm install --no-frozen-lockfile', { stdio: 'inherit' });
  }
  if (!dryRun && values.check) {
    execSync('pnpm check', { stdio: 'inherit' });
  }

  if (dryRun) {
    console.log('\nDry run - nothing was changed.');
    return;
  }
  console.log(
    `\n${answers.name} is ready.\n  pnpm install && pnpm dev\n  Next: docs/guides/theming.md (logo, colours), docs/guides/deployment.md`,
  );
  if (remove.length === 0) {
    console.log(`  Modules you can remove: ${ALL_MODULE_IDS.join(', ')}  (--remove a,b)`);
  }
}

async function run() {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

void run();
