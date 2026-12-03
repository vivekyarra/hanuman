// Best-first search that finds a no-fall input log for a level.
// Used to (1) prove every level is solvable, (2) produce reference
// solutions for tests/server validation, (3) estimate par times.
import { cloneState, compile, initState, makeFeed, step, type SimState } from '../src/shared/sim/engine';
import type { InputEvent, Level } from '../src/shared/types';

type Node = { s: SimState; inputs: InputEvent[]; waits: number; score: number };

// walking out of a won arena is automatic: no decisions until he reaches the right edge
const decision = (s: SimState) => !s.dead && !s.done && s.exit < 0 && (s.grounded || s.wall !== 0);

export type SolveOpts = { maxExpand?: number; waitTicks?: number[]; allowFalls?: boolean; seedInputs?: InputEvent[] };

export const solve = (level: Level, opts: SolveOpts = {}) => {
  const c = compile(level);
  const down = level.dir === 'down';
  const maxExpand = opts.maxExpand ?? 400000;
  const waits = opts.waitTicks ?? [8, 20];
  const heap: Node[] = [];
  const push = (n: Node) => {
    heap.push(n);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p]!.score >= n.score) break;
      heap[i] = heap[p]!;
      i = p;
    }
    heap[i] = n;
  };
  const pop = (): Node | undefined => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length && last) {
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l]!.score > (m === i ? last.score : heap[m]!.score)) m = l;
        if (r < heap.length && heap[r]!.score > (m === i ? last.score : heap[m]!.score)) m = r;
        if (m === i) break;
        heap[i] = heap[m]!;
        i = m;
      }
      heap[i] = last;
    }
    return top;
  };
  // combat: every blow landed on a boss is worth 4 wu of height (the gate above stays shut until it falls);
  // each hit point Hanuman loses costs 2.5 wu, a full rage meter is worth a little
  const bossDmg = (s: SimState) => c.enemies.reduce((a, e) => a + (e.type === 'boss' || e.ar >= 0 ? e.maxHp - (s.foes[e.i]?.hp ?? 0) : 0), 0);
  const scoreOf = (s: SimState) => (down ? -s.y : s.y) * 10 - s.tick * 0.02 + s.moteCount * 0.5 + bossDmg(s) * 40 - (s.maxHp - s.hp) * 25 + s.rage * 0.05;
  const seen = new Set<string>();
  const keyOf = (s: SimState) =>
    `${Math.round(s.x * 6)},${Math.round(s.y * 6)},${s.wall},${s.power},${Math.floor(s.tick / 30)},${s.ground},${s.bound > 0 ? 1 : 0},${s.foes.map((f, i) => (c.enemies[i]!.ar >= 0 && !f.down ? `${f.hp}@${Math.round(f.x)}` : f.hp)).join('.')},${s.hp},${Math.floor(s.rage / 25)}`;

  // advance until next decision point (or failure)
  const advance = (s: SimState, inputs: InputEvent[]): boolean => {
    const start = s.tick;
    const feed = makeFeed({ inputs });
    for (;;) {
      step(c, s, feed);
      if (s.done) return true;
      if (s.dead && !opts.allowFalls) return false;
      if (s.tick - start > 600) return false;
      if (s.tick - start >= 2 && decision(s)) return true;
    }
  };

  const s0 = initState(c);
  // settle on the ground
  for (let i = 0; i < 3; i++) step(c, s0);
  push({ s: s0, inputs: [], waits: 0, score: scoreOf(s0) });
  let expanded = 0;
  while (heap.length && expanded < maxExpand) {
    const n = pop()!;
    expanded++;
    if (n.s.done) return { inputs: n.inputs, state: n.s, expanded };
    for (const d of [0, 1] as const) {
      const s = cloneState(n.s);
      const inputs: InputEvent[] = [...n.inputs, [s.tick, d]];
      if (!advance(s, inputs)) continue;
      if (s.done) return { inputs, state: s, expanded };
      const k = keyOf(s);
      if (seen.has(k)) continue;
      seen.add(k);
      push({ s, inputs, waits: 0, score: scoreOf(s) });
    }
    if (n.waits < 6) {
      for (const w of waits) {
        const s = cloneState(n.s);
        let ok = true;
        const feed = makeFeed({ inputs: n.inputs });
        for (let i = 0; i < w; i++) {
          step(c, s, feed);
          if (s.dead || s.done) {
            ok = !s.dead;
            break;
          }
        }
        if (!ok) continue;
        if (!decision(s) && !s.done) {
          if (!advance(s, n.inputs)) continue;
        }
        const k = keyOf(s) + 'w';
        if (seen.has(k)) continue;
        seen.add(k);
        push({ s, inputs: n.inputs, waits: n.waits + 1, score: scoreOf(s) - 0.5 });
      }
    }
  }
  return { inputs: null, state: null, expanded };
};
