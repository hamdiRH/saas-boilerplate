import { readFileSync } from 'node:fs';
import path from 'node:path';

export function formatCoverageSummary(summary, cwd = process.cwd()) {
  const folders = new Map();

  for (const [file, data] of Object.entries(summary)) {
    if (file === 'total') {
      continue;
    }
    const rel = path.relative(cwd, file).split(path.sep).join('/');
    const key = rel.split('/').slice(0, 3).join('/');
    const entry = folders.get(key) ?? { covered: 0, total: 0 };
    entry.covered += data.lines.covered;
    entry.total += data.lines.total;
    folders.set(key, entry);
  }

  const output = [
    `TOTAL lines: ${summary.total.lines.pct}%  branches: ${summary.total.branches.pct}%`,
    '',
    ...[...folders]
      .toSorted()
      .map(
        ([folder, { covered, total }]) =>
          `${String(total ? ((covered / total) * 100).toFixed(0) : 100).padStart(3)}%  ${folder}  (${covered}/${total})`,
      ),
  ];

  return output.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const summary = JSON.parse(readFileSync('coverage/coverage-summary.json', 'utf-8'));
  console.log(formatCoverageSummary(summary));
}
