import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/', import.meta.url).pathname;
const files = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(entry)) files.push(path);
  }
}
walk(root);

const failures = [];
for (const file of files) {
  const rel = file.slice(root.length);
  const source = readFileSync(file, 'utf8');
  const lines = source.split('\n');
  lines.forEach((line, index) => {
    if (!line.includes("from '@/lib/mock'")) return;
    if (rel === 'lib/data/demo-provider.ts' && line.includes('import * as fixtures')) return;
    if (/^\s*import type\s/.test(line)) return;
    failures.push(`${rel}:${index + 1}: runtime fixture import`);
  });
}

const liveProvider = readFileSync(join(root, 'lib/data/live-provider.ts'), 'utf8');
if (liveProvider.includes("from '@/lib/mock'")) {
  failures.push('lib/data/live-provider.ts: imports fixtures');
}

if (failures.length) {
  console.error('Data boundary check failed:\n' + failures.join('\n'));
  process.exit(1);
}
console.log(`Data boundary check passed (${files.length} files).`);
