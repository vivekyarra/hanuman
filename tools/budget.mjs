// Fails CI if bundles exceed the performance budgets in SPEC §10.8.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = 'dist/client';
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(dir).filter((f) => /\.(js|css|html)$/.test(f));
const gz = (f) => gzipSync(readFileSync(f)).length;
const html = (name) => readFileSync(join(dir, name), 'utf8');
const assetsOf = (name) => [...html(name).matchAll(/(?:src|href)="\.?\/?([^"]+\.(?:js|css))"/g)].map((m) => join(dir, m[1]));
const sumFor = (name) => {
  const seen = new Set();
  const queue = assetsOf(name);
  // follow static imports of entry chunks
  while (queue.length) {
    const f = queue.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    if (f.endsWith('.js')) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/(?:^|[;\n])\s*import\s*(?:[^'"]*from\s*)?["']\.\/([^"']+\.js)["']/g)) queue.push(join(f, '..', m[1]));
    }
  }
  return [...seen].reduce((a, f) => a + gz(f), 0) + gz(join(dir, name));
};
let fail = false;
const check = (label, bytes, max) => {
  const ok = bytes <= max;
  if (!ok) fail = true;
  console.log(`${ok ? '✓' : '✗'} ${label}: ${(bytes / 1024).toFixed(1)} KB gz (budget ${(max / 1024).toFixed(0)} KB)`);
};
check('splash (inline feed view)', sumFor('splash.html'), 60 * 1024);
check('game (expanded view)', sumFor('game.html'), 1536 * 1024);
console.log(`total client files: ${files.length}`);
process.exit(fail ? 1 : 0);
