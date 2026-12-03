// Usage: npx tsx tools/check-level.ts <day>
// Lints a level: schema sanity, mote count, shrine spacing, reference solution replay.
import { existsSync, readFileSync } from 'node:fs';
import { simulate, formatTime, compile, journeyOf, segAt } from '../src/shared/sim/engine';
import type { Level } from '../src/shared/types';

const day = Number(process.argv[2] ?? '1');
const nn = String(day).padStart(2, '0');
const mod: Record<string, unknown> = await import(`../src/shared/levels/day${nn}.ts`);
const level = mod[`day${nn}`] as Level | undefined;
if (!level) throw new Error(`no export day${nn}`);
const problems: string[] = [];
const c = compile(level);
if (level.day !== day) problems.push(`day field ${level.day} != ${day}`);
const motes = c.motes.length;
if (motes < 20 || motes > 30) problems.push(`motes ${motes} not in 20..30`);
// checkpoints by journey distance (legacy levels: height)
const total = c.legacy ? level.height : (c.segs[c.segs.length - 1]?.j1 ?? level.height);
const js = [journeyOf(c, level.start.x, level.start.y), ...c.shrines.map((s) => s.j), total];
js.sort((a, b) => a - b);
for (let i = 1; i < js.length; i++) if ((js[i] ?? 0) - (js[i - 1] ?? 0) > 32) problems.push(`checkpoint gap ${js[i - 1]}→${js[i]} > 32`);
for (const t of level.tiles) {
  if (!('x' in t) || t.x === undefined) continue;
  const g = c.legacy ? { x0: 0, x1: 9 } : segAt(c, t.x, 'y' in t ? t.y : 0);
  if (t.x < g.x0 - 0.01 || t.x > g.x1 + 0.01) problems.push(`tile x out of range ${JSON.stringify(t)}`);
  if ('w' in t && t.x + t.w > g.x1 + 0.01 && c.legacy) problems.push(`tile past right edge ${JSON.stringify(t)}`);
}
if (!c.legacy) {
  const kinds = new Set(c.segs.map((g) => g.k));
  if (kinds.size < 2) problems.push('a journey needs at least 2 segment kinds');
  for (let i = 1; i < c.segs.length; i++) {
    const a = c.segs[i - 1];
    const b = c.segs[i];
    if (a && b && Math.abs(a.j1 - b.j0) > 0.01) problems.push(`segment ${i} journey not contiguous`);
  }
}
if (level.pre.length > 3 || level.post.length > 2) problems.push('too many story lines (pre ≤3, post ≤2)');
for (const l of [...level.pre, ...level.post]) if (l.split(/\s+/).length > 20) problems.push(`line > 20 words: ${l}`);
for (const t of level.tiles) if (t.k === 'bubble' && t.text.split(/\s+/).length > 6) problems.push(`bubble > 6 words: ${t.text}`);
if (level.tiles.filter((t) => t.k === 'bubble').length > 4) problems.push('more than 4 bubbles');
const sol = `src/shared/levels/solutions/day${nn}.json`;
if (!existsSync(sol)) problems.push('missing reference solution');
else {
  const j = JSON.parse(readFileSync(sol, 'utf8'));
  const r = simulate(level, { inputs: j.inputs });
  if (!r.finished || r.finishTick !== j.finishTick || r.falls !== j.falls || r.motes !== j.motes) problems.push('reference solution does not replay');
  else console.log(`day ${day}: solution ${formatTime(r.ticks)} (par ${level.parTimeSec}s) falls ${r.falls} motes ${r.motes}/${motes}`);
  if (r.ticks / 60 > level.parTimeSec) problems.push(`par ${level.parTimeSec}s is faster than the solver's ${(r.ticks / 60).toFixed(1)}s`);
}
console.log(problems.length ? `day ${day} PROBLEMS:\n - ${problems.join('\n - ')}` : `day ${day} OK`);
process.exit(problems.length ? 1 : 0);
