// pnpm check:migrations — destructive SQL in a migration needs an explicit, reviewed approval.
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const RULES: [RegExp, string][] = [
  [/\bDROP\s+TABLE\b/iu, 'DROP TABLE'],
  [/\bDROP\s+COLUMN\b/iu, 'DROP COLUMN'],
  [/\bALTER\s+COLUMN\b[^;]*\bSET\s+NOT\s+NULL\b/iu, 'SET NOT NULL'],
  [/\bALTER\s+COLUMN\b[^;]*\bTYPE\b/iu, 'ALTER COLUMN TYPE'],
  [/\bRENAME\s+(?:COLUMN|TO)\b/iu, 'RENAME'],
  [/\bTRUNCATE\b/iu, 'TRUNCATE'],
  [/\bDELETE\s+FROM\b(?![^;]*\bWHERE\b)/iu, 'DELETE without WHERE'],
];

/** Statements that break the *previous* version of the code (so can't ship in the same release). */
export function findDestructive(sql: string): string[] {
  // Drizzle separates statements with `--> statement-breakpoint`; comments never count
  const withoutComments = sql.replaceAll(/--[^\n]*/gu, '');
  return RULES.filter(([pattern]) => pattern.test(withoutComments)).map(([, label]) => label);
}

// migration file → reason
type Approvals = Record<string, string>;

const main = (): void => {
  const approvals = JSON.parse(
    readFileSync('drizzle/destructive-approved.json', 'utf-8'),
  ) as Approvals;
  const problems: string[] = [];

  for (const file of readdirSync('drizzle')
    .filter((name) => name.endsWith('.sql'))
    .toSorted()) {
    const found = findDestructive(readFileSync(`drizzle/${file}`, 'utf-8'));
    if (found.length > 0 && !approvals[file]) {
      problems.push(`${file}: ${found.join(', ')}`);
    }
  }

  if (problems.length > 0) {
    console.error(
      `❌ Destructive migration(s) without approval:\n  ${problems.join('\n  ')}\n\n` +
        `Expand/contract: split it over two releases (see docs/guides/database.md).\n` +
        `If this IS the contract step (code no longer uses the old column), add the file to drizzle/destructive-approved.json with a reason.`,
    );
    process.exit(1);
  }
  console.info('✅ no unapproved destructive migrations');
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
