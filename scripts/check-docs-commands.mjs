import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const BUILTINS = new Set([
  'install',
  'i',
  'add',
  'remove',
  'rm',
  'update',
  'up',
  'dlx',
  'exec',
  'run',
  'store',
  'why',
  'list',
  'ls',
  'outdated',
  'audit',
  'config',
  'create',
  'init',
  'link',
  'prune',
  'rebuild',
  'root',
  'setup',
  'self-update',
  'approve-builds',
  'licenses',
]);

export function findInvalidCommands(file, content, scripts) {
  const problems = [];
  for (const [index, line] of content.split('\n').entries()) {
    for (const match of line.matchAll(/\bpnpm\s+(?<command>[a-z][a-z0-9:_-]*)/gu)) {
      const command = match.groups?.command;
      const beforeMatch = line.slice(0, match.index);
      const inlineCode = (beforeMatch.match(/`/gu)?.length ?? 0) % 2 === 1;
      const shellLine = /^\s*(?:[$>]\s*)?pnpm\s/u.test(line);
      if (!inlineCode && !shellLine) {
        continue;
      }
      if (command && !scripts.has(command) && !BUILTINS.has(command)) {
        problems.push(`${file}:${index + 1}  "pnpm ${command}" is not a script`);
      }
    }
  }
  return problems;
}

function main() {
  const packageJson = JSON.parse(readFileSync('package.json', 'utf-8'));
  const scripts = new Set(Object.keys(packageJson.scripts));
  const guides = readdirSync('docs/guides')
    .filter((file) => file.endsWith('.md'))
    .map((file) => `docs/guides/${file}`);
  const files = ['README.md', 'CONTRIBUTING.md', 'AGENTS.md', ...guides].toSorted();
  const problems = files.flatMap((file) =>
    findInvalidCommands(file, readFileSync(file, 'utf-8'), scripts),
  );

  if (problems.length > 0) {
    console.error(`Documented commands that don't exist:\n  ${problems.join('\n  ')}`);
    process.exitCode = 1;
    return;
  }
  console.log(`Every pnpm command found in checked docs exists (${files.length} files checked).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
