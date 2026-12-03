// Replays the reference solutions of the gada days and tallies what happens in each fight.
//   npx tsx tools/combat-stats.ts [day…]
//   CUT=<tick> npx tsx tools/combat-stats.ts <day>   # stop tapping at that tick (see what follows)
import { readFileSync } from 'node:fs';
import { compile, initState, makeFeed, step } from '../src/shared/sim/engine';
import { LEVELS } from '../src/shared/levels/index';

const cut = Number(process.env.CUT ?? 0);
const days = process.argv.slice(2).map(Number);
for (const day of days.length ? days : Object.keys(LEVELS).map(Number)) {
  const lvl = LEVELS[day];
  if (!lvl?.gada) continue;
  const sol = JSON.parse(readFileSync(`src/shared/levels/solutions/day${String(day).padStart(2, '0')}.json`, 'utf8'));
  const inputs = cut ? sol.inputs.filter((e: [number, number]) => e[0] < cut) : sol.inputs;
  const c = compile(lvl);
  const s = initState(c);
  const feed = makeFeed({ inputs });
  const n: Record<string, number> = {};
  const firsts: Record<string, number> = {};
  let minHp = s.hp;
  const end = cut ? cut + 1500 : 60 * 60 * 5;
  while (!s.done && s.tick < end) {
    step(c, s, feed);
    for (const e of s.ev) {
      n[e] = (n[e] ?? 0) + 1;
      if (firsts[e] === undefined) firsts[e] = s.tick;
    }
    minHp = Math.min(minHp, s.hp);
  }
  const keys = ['arenaEnter', 'arenaClear', 'walkStart', 'walkEnd', 'lunge', 'enemyDown', 'heroHit', 'shotHit', 'throw', 'foeWindup', 'foeCharge', 'bossWindup', 'bossCharge', 'bossEnraged', 'smash', 'combo', 'rageFull', 'rageSmash', 'heal', 'heroFelled', 'fall'];
  console.log(`day ${day} t=${(s.finishTick / 60).toFixed(1)}s hp ${s.hp}/${s.maxHp} min ${minHp} ` + keys.map((k) => `${k}:${n[k] ?? 0}${firsts[k] !== undefined ? `@${firsts[k]}` : ''}`).join(' '));
}
