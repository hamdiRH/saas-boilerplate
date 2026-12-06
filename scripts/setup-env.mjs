// scripts/setup-env.mjs — creates .env.local with a random BETTER_AUTH_SECRET if missing.
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = '.env.local';
const current = existsSync(file) ? readFileSync(file, 'utf-8') : '';
const secretLine = /^BETTER_AUTH_SECRET=(?<secret>.*)$/mu;
const existingSecret = secretLine.exec(current);

if (existingSecret?.groups?.secret.trim()) {
  console.log('✅ BETTER_AUTH_SECRET already set in .env.local');
  process.exit(0);
}

const secret = randomBytes(32).toString('base64url');
if (existingSecret) {
  writeFileSync(file, current.replace(secretLine, `BETTER_AUTH_SECRET=${secret}`));
  console.log('✅ Generated BETTER_AUTH_SECRET in .env.local');
  process.exit(0);
}

const prefix = current && !current.endsWith('\n') ? '\n' : '';
appendFileSync(file, `${prefix}BETTER_AUTH_SECRET=${secret}\n`);
console.log('✅ Generated BETTER_AUTH_SECRET in .env.local');
