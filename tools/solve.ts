// Usage: npx tsx tools/solve.ts <day> [--write]
import { writeFileSync } from 'node:fs';
import { simulate, formatTime } from '../src/shared/sim/engine';
import { solve } from './solver';
import type { Level } from '../src/shared/types';

const day = Number(process.argv[2] ?? '1');
const write = process.argv.includes('--write');
const nn = String(day).padStart(2, '0');
const mod: Record<string, unknown> = await import(`../src/shared/levels/day${nn}.ts`);
const level = mod[`day${nn}`] as Level | undefined;
if (!level) throw new Error(`no level ${day}`);
const t0 = Date.now();
const r = solve(level, { maxExpand: Number(process.env.MAX ?? 300000) });
if (!r.inputs) {
  console.log(`day ${day}: NO SOLUTION after ${r.expanded} expansions (${Date.now() - t0} ms)`);
  process.exit(1);
}
const v = simulate(level, { inputs: r.inputs });
console.log(
  `day ${day}: solved in ${r.expanded} expansions, ${Date.now() - t0} ms — time ${formatTime(v.ticks)}, taps ${r.inputs.length}, falls ${v.falls}, motes ${v.motes}/${level.tiles.filter((t) => t.k === 'mote').length}, finishTick ${v.finishTick}`
);
if (write) {
  const f = `src/shared/levels/solutions/day${String(day).padStart(2, '0')}.json`;
  writeFileSync(f, JSON.stringify({ day, finishTick: v.finishTick, ticks: v.ticks, falls: v.falls, motes: v.motes, inputs: r.inputs }) + '\n');
  console.log('wrote', f);
}
