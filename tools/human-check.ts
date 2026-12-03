// "Human hands" playability check. The reference solver taps on the exact tick
// Hanuman lands, which no person can do. This variant only accepts a tap if the
// run survives when that tap fires anywhere from 0 to SLACK ticks late
// (default 6 ticks = 100 ms). Then it continues from a mid-slop timing. A level
// that passes can be cleared with imperfect human timing.
//
//   npx tsx tools/human-check.ts            # all days, 100 ms slop
//   SLACK=9 npx tsx tools/human-check.ts 14 # one day, 150 ms slop
import { cloneState, compile, decisionPoint, heroJ, initState, makeFeed, step, type SimState } from '../src/shared/sim/engine';
import { pathToFileURL } from 'node:url';
import { LEVELS } from '../src/shared/levels/index';
import type { InputEvent, Level } from '../src/shared/types';

const SLACK = Number(process.env.SLACK ?? 6);
const MAX_EXPAND = Number(process.env.MAX_EXPAND ?? 60000);

type Node = { s: SimState; inputs: InputEvent[]; waits: number; score: number };

export const check = (level: Level) => {
  const c = compile(level);
  const decision = (s: SimState) => decisionPoint(c, s);
  const heap: Node[] = [];
  const push = (n: Node) => {
    heap.push(n);
    heap.sort((a, b) => b.score - a.score);
  };
  const bossDmg = (s: SimState) => c.enemies.reduce((a, e) => a + (e.type === 'boss' || e.ar >= 0 ? e.maxHp - (s.foes[e.i]?.hp ?? 0) : 0), 0);
  const scoreOf = (s: SimState) => heroJ(c, s) * 10 - s.tick * 0.02 + bossDmg(s) * 40 - (s.maxHp - s.hp) * 25 + s.rage * 0.05;
  const seen = new Set<string>();
  const keyOf = (s: SimState) => `${Math.round(s.x * 4)},${Math.round(s.y * 4)},${s.wall},${s.power},${Math.floor(s.tick / 30)},${s.ground},${s.bound > 0 ? 1 : 0},${s.foes.map((f, i) => (c.enemies[i]!.ar >= 0 && !f.down ? `${f.hp}@${Math.round(f.x)}` : f.hp)).join('.')},${s.hp},${Math.floor(s.rage / 25)},${s.seg},${Math.round(s.vx)},${Math.round(s.vy / 3)},${s.slide > 0 ? 1 : 0},${s.boost}`;

  // run until the next decision point; false on a fall or a stall
  const advance = (s: SimState, inputs: InputEvent[], from: number): boolean => {
    const feed = makeFeed({ inputs });
    for (;;) {
      step(c, s, feed);
      if (s.done) return true;
      if (s.dead) return false;
      if (s.tick - from > 600) return false;
      if (s.tick - from >= 2 && decision(s)) return true;
    }
  };

  // tap `d` intended at node n, actually fired `delay` ticks late
  const tapWithDelay = (n: Node, d: 0 | 1, delay: number) => {
    const s = cloneState(n.s);
    const pre = makeFeed({ inputs: n.inputs });
    for (let i = 0; i < delay; i++) {
      step(c, s, pre);
      if (s.dead) return null;
      if (s.done) return { s, inputs: n.inputs };
    }
    const inputs: InputEvent[] = [...n.inputs, [s.tick, d]];
    return advance(s, inputs, s.tick) ? { s, inputs } : null;
  };

  const s0 = initState(c);
  for (let i = 0; i < 3; i++) step(c, s0);
  push({ s: s0, inputs: [], waits: 0, score: scoreOf(s0) });
  let expanded = 0;
  let best = 0;
  while (heap.length && expanded < MAX_EXPAND) {
    const n = heap.shift()!;
    expanded++;
    best = Math.max(best, heroJ(c, n.s));
    for (const d of [0, 1] as const) {
      // every timing in the slop window must survive
      let ok = true;
      for (let delay = 0; delay <= SLACK && ok; delay += 2) if (!tapWithDelay(n, d, delay)) ok = false;
      if (!ok) continue;
      const mid = tapWithDelay(n, d, Math.floor(SLACK / 2));
      if (!mid) continue;
      if (mid.s.done) return { ok: true, expanded, ticks: mid.s.tick, taps: mid.inputs.length };
      const k = keyOf(mid.s);
      if (seen.has(k)) continue;
      seen.add(k);
      push({ s: mid.s, inputs: mid.inputs, waits: 0, score: scoreOf(mid.s) });
    }
    if (n.waits < 6) {
      for (const w of [8, 20]) {
        const s = cloneState(n.s);
        const feed = makeFeed({ inputs: n.inputs });
        let ok = true;
        for (let i = 0; i < w; i++) {
          step(c, s, feed);
          if (s.dead || s.done) {
            ok = !s.dead;
            break;
          }
        }
        if (!ok) continue;
        if (s.done) return { ok: true, expanded, ticks: s.tick, taps: n.inputs.length };
        if (!decision(s) && !advance(s, n.inputs, s.tick)) continue;
        const k = keyOf(s) + 'w';
        if (seen.has(k)) continue;
        seen.add(k);
        push({ s, inputs: n.inputs, waits: n.waits + 1, score: scoreOf(s) - 0.5 });
      }
    }
  }
  return { ok: false, expanded, ticks: 0, taps: 0, stuckAt: best };
};

const main = () => {
  const days = process.argv.slice(2).map(Number);
  const list = days.length ? days : Object.keys(LEVELS).map(Number);
  let bad = 0;
  for (const day of list) {
    const lvl = LEVELS[day];
    if (!lvl) continue;
    const t0 = Date.now();
    const r = check(lvl);
    if (!r.ok) bad++;
    console.log(
      `day ${String(day).padStart(2)} ${r.ok ? 'OK  ' : 'HARD'} slack=${SLACK}t ${r.ok ? `${(r.ticks / 60).toFixed(1)}s ${r.taps} taps` : `stuck at journey ${('stuckAt' in r ? r.stuckAt : 0)?.toFixed(1)}`} (${r.expanded} nodes, ${Date.now() - t0} ms)`,
    );
  }
  console.log(bad ? `${bad} day(s) need frame-tight timing` : 'all days clear with human timing slop');
  process.exitCode = bad ? 1 : 0;
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
