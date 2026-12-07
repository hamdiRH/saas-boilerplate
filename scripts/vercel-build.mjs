// The ONE build command Vercel runs.
//  - preview     → the preview has its own Neon branch: bring it up to date and give it demo data
//  - production  → NEVER touches the database here; the deploy workflow migrates BEFORE promoting
import { spawnSync } from 'node:child_process';

const run = (command) => {
  const result = spawnSync(command, { shell: true, stdio: 'inherit', env: process.env });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

if (process.env.VERCEL_ENV === 'preview') {
  run('pnpm db:migrate');
  run('pnpm tsx scripts/seed-if-empty.ts');
}
run('pnpm build');
