// pnpm licenses:check — production dependencies must use licences we can live with.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ALLOWED = new Set([
  'MIT',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'CC-BY-4.0',
  'Python-2.0',
  'Unlicense',
  'MPL-2.0',
  'Zlib',
]);

const EXCEPTIONS_FILE = 'docs/security/license-exceptions.json';

interface Pkg {
  name: string;
}

export function isAllowed(expression: string, allowed: Set<string> = ALLOWED): boolean {
  const cleaned = expression.replaceAll(/[()]/gu, ' ').trim();
  if (/\bAND\b/u.test(cleaned)) {
    return cleaned.split(/\bAND\b/u).every((part) => isAllowed(part, allowed));
  }
  return cleaned.split(/\bOR\b/u).some((part) => allowed.has(part.trim()));
}

export function findProblems(
  byLicense: Record<string, Pkg[]>,
  exceptions: Record<string, string>,
): string[] {
  return Object.entries(byLicense)
    .filter(([license]) => !isAllowed(license))
    .flatMap(([license, packages]) =>
      packages.filter((pkg) => !exceptions[pkg.name]).map((pkg) => `${pkg.name} (${license})`),
    );
}

const main = () => {
  const exceptions: Record<string, string> = existsSync(EXCEPTIONS_FILE)
    ? JSON.parse(readFileSync(EXCEPTIONS_FILE, 'utf-8'))
    : {};
  const byLicense: Record<string, Pkg[]> = JSON.parse(
    execSync('pnpm licenses list --prod --json', {
      encoding: 'utf-8',
      maxBuffer: 64 * 1024 * 1024,
    }),
  );

  const problems = findProblems(byLicense, exceptions);
  if (problems.length > 0) {
    console.error(
      `❌ Packages with a licence that is not on the allow-list:\n  ${problems.join('\n  ')}\n\n` +
        `Replace them, or document an exception (with the reason) in ${EXCEPTIONS_FILE}.`,
    );
    process.exit(1);
  }
  console.info(
    `✅ all production dependencies use allowed licences (${Object.keys(byLicense).length} licence types)`,
  );
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
