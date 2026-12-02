// Runs check-level for every registered day.
import { execFileSync } from 'node:child_process';
import { LEVELS } from '../src/shared/levels/index.ts';

let bad = 0;
for (const day of Object.keys(LEVELS).map(Number)) {
  try {
    process.stdout.write(execFileSync('npx', ['tsx', 'tools/check-level.ts', String(day)], { encoding: 'utf8' }));
  } catch (e) {
    bad++;
    const out = (e as { stdout?: string }).stdout;
    process.stdout.write(out ?? String(e));
  }
}
process.exit(bad ? 1 : 0);
