// Journeys: a chapter as a chain of segments — climbs, runs, dives and open-ground fights.
//
// A climb reuses a hand-made 9 wu column (an original chapter); runs and dives are laid out
// here from a seed and a small kit of obstacles, so every journey is fixed and deterministic.
// Segments sit side by side in the world, left to right: each one starts where the last one
// ended (the top of a climb, the end of a run, the foot of a dive, the far side of a fight).
import type { EnemyType, HazardType, Level, PlatType, Segment, Tile } from '../types';

const W = 9;

/** A run: auto-run to the right over `len` wu. */
export type RunPart = {
  k: 'run';
  len: number;
  seed: number;
  /** 0 (gentle) .. 1 (hard) */
  d?: number;
  /** look of the ground */
  ground?: PlatType;
  /** what lies on the ground to leap (thorn logs, fire…) */
  haz?: HazardType;
  /** what hangs low to slide under (branches, arrows…) */
  low?: HazardType;
  /** obstacle mix (relative weights) */
  mix?: Partial<Record<RunObstacle, number>>;
  /** foes on the path (gada days: smash them with a leap) */
  foe?: EnemyType;
  /** tutorial hints the first time a kind of segment appears */
  hints?: boolean;
};
export type RunObstacle = 'gap' | 'wide' | 'log' | 'low' | 'step' | 'boulder' | 'foe';

/** A dive: plunge `depth` wu down a 9 wu column, steering past hazards to the landing. */
export type DivePart = {
  k: 'dive';
  depth: number;
  seed: number;
  d?: number;
  haz?: HazardType;
  /** sea serpents / birds sweeping across */
  movers?: boolean;
  hints?: boolean;
};

/** An open-ground fight: foes stand at x 0..9 (relative); he walks out to the right. */
export type ArenaPart = { k: 'arena'; foes: Tile[]; extra?: Tile[] };

export type Part = 'climb' | RunPart | DivePart | ArenaPart;

/** A small seeded generator (layout only; the sim has its own). */
const rngOf = (seed: number) => {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Move a climb tile by (dx, dy); triggers and bubbles go by journey distance (j0 + height). */
const place = (t: Tile, dx: number, dy: number, j0: number): Tile => {
  switch (t.k) {
    case 'trigger':
    case 'bubble':
      return { ...t, y: r1(t.y + j0) };
    case 'arena':
      return { ...t, x: (t.x ?? 0) + dx, y: t.y + dy };
    case 'enemy': {
      const e = { ...t, x: t.x + dx, y: t.y + dy };
      if (t.path && !(t.type === 'boulder')) e.path = t.path.map((v) => v + dx);
      return e;
    }
    default:
      return { ...t, x: t.x + dx, y: t.y + dy } as Tile;
  }
};

type Out = { tiles: Tile[]; segs: Segment[] };

/** Lay a run from (X, Y) over len wu. */
const layRun = (p: RunPart, X: number, Y: number, gada: boolean, last: boolean, out: Out) => {
  const rnd = rngOf(p.seed);
  const d = p.d ?? 0.4;
  const X1 = X + p.len;
  const ground = p.ground ?? 'solid';
  const haz = p.haz ?? 'thorn';
  const low = p.low ?? 'thorn';
  const mix: Record<RunObstacle, number> = { gap: 3, wide: 1, log: 2, low: 2, step: 1, boulder: 0, foe: 0, ...(p.mix ?? {}) };
  if (!gada) mix.foe = 0;
  const cuts: [number, number][] = [];
  const t = out.tiles;
  const mote = (x: number, y: number) => t.push({ k: 'mote', x: r1(x), y: r1(y) });
  let x = X + 7;
  let lastShrine = X;
  let n = 0;
  const hinted = new Set<string>();
  const hint = (key: string, hx: number, text: string) => {
    if (!p.hints || hinted.has(key)) return;
    hinted.add(key);
    t.push({ k: 'hint', x: r1(hx), y: r1(Y + 3.6), text });
  };
  if (p.hints) t.push({ k: 'hint', x: X + 4.5, y: Y + 3.6, text: 'He runs on his own!' });
  const pick = (): RunObstacle => {
    // the first obstacles teach: a gap, a low branch, a wide gap
    if (p.hints && n === 0) return 'gap';
    if (p.hints && n === 1) return 'low';
    if (p.hints && n === 2) return 'wide';
    let sum = 0;
    for (const k in mix) sum += mix[k as RunObstacle];
    let r = rnd() * sum;
    for (const k in mix) {
      r -= mix[k as RunObstacle];
      if (r < 0) return k as RunObstacle;
    }
    return 'gap';
  };
  while (x < X1 - 9) {
    if (x - lastShrine > 16) {
      t.push({ k: 'shrine', x: r1(x + 0.5), y: Y });
      lastShrine = x + 0.5;
      x += 2.5;
    }
    const o = pick();
    n++;
    switch (o) {
      case 'gap': {
        const w = r1(1.5 + d * 1.0 + rnd() * 0.4);
        hint('gap', x - 2, 'Tap right: jump');
        cuts.push([x, x + w]);
        mote(x + w / 2, Y + 1.9);
        x += w + 3.6;
        break;
      }
      case 'wide': {
        const w = r1(3.6 + d * 0.8 + rnd() * 0.3);
        hint('wide', x - 2, 'Tap right again in the air: high leap');
        cuts.push([x, x + w]);
        mote(x + w * 0.5, Y + 3.4);
        x += w + 4.2;
        break;
      }
      case 'log': {
        const w = r1(0.6 + rnd() * 0.3);
        hint('log', x - 2, 'Leap over it');
        t.push({ k: 'hazard', x: r1(x), y: Y, w, h: 0.55, type: haz });
        mote(x + w / 2, Y + 2.2);
        x += w + 3.8;
        break;
      }
      case 'low': {
        hint('low', x - 2.5, 'Tap left: slide under');
        t.push({ k: 'hazard', x: r1(x), y: r1(Y + 0.62), w: 0.6, h: 2.8, type: low });
        mote(x + 0.3, Y + 0.3);
        x += 0.6 + 4.4;
        break;
      }
      case 'step': {
        // a raised ledge over a pit: jump up onto it, run off its end
        const w = r1(2.6 + rnd() * 1.2);
        t.push({ k: 'plat', x: r1(x + 0.8), y: r1(Y + 1.6), w, type: ground });
        cuts.push([x + 1.6, x + 0.8 + w + 1.2]);
        mote(x + 0.8 + w / 2, Y + 2.6);
        x += 0.8 + w + 1.2 + 3.6;
        break;
      }
      case 'boulder': {
        hint('boulder', x - 2, 'Leap the boulder');
        const period = 240 + Math.floor(rnd() * 60);
        t.push({ k: 'enemy', x: r1(x + 9), y: Y, type: 'boulder', roll: 3, path: [10], period, phase: Math.floor(rnd() * period) });
        x += 5;
        break;
      }
      case 'foe': {
        hint('foe', x - 2, 'Leap into him: smash!');
        const ft = p.foe ?? 'rakshasa';
        t.push({ k: 'enemy', x: r1(x + 1.2), y: Y, type: ft, hp: 1, path: [r1(x + 0.4), r1(x + 2.2)], period: 200 });
        mote(x + 1.2, Y + 2.4);
        x += 4.8;
        break;
      }
    }
  }
  // a checkpoint at the end of the road (unless it ends in the goal)
  if (!last) t.push({ k: 'shrine', x: r1(X1 - 2.4), y: Y });
  else if (X1 - lastShrine > 26) t.push({ k: 'shrine', x: r1(x - 2), y: Y });
  // ground with the pits cut out
  let gx = X;
  for (const [a, b] of cuts) {
    if (a > gx) t.push({ k: 'plat', x: r1(gx), y: Y, w: r1(a - gx), type: ground });
    gx = b;
  }
  if (X1 > gx) t.push({ k: 'plat', x: r1(gx), y: Y, w: r1(X1 - gx), type: ground });
  return { x0: X, x1: X1, y0: Y, y1: Y + 7 };
};

/** Lay a dive from the top (X, Y) down depth wu; the landing is on the right of the bottom. */
const layDive = (p: DivePart, X: number, Y: number, out: Out) => {
  const rnd = rngOf(p.seed);
  const d = p.d ?? 0.4;
  const haz = p.haz ?? 'spike';
  const t = out.tiles;
  const y0 = Y - p.depth;
  if (p.hints) {
    t.push({ k: 'hint', x: X + 4.5, y: Y - 2.5, text: 'Tap left or right to steer' });
  }
  // bars of danger, alternating sides, with a way past each
  let y = Y - 7;
  let side = rnd() < 0.5 ? 0 : 1;
  while (y > y0 + 7) {
    const w = r1(3.6 + d * 1.6 + rnd() * 0.8);
    const bx = side === 0 ? X : X + W - w;
    t.push({ k: 'hazard', x: r1(bx), y: r1(y), w, h: 0.5, type: haz });
    // the mote rewards a tight line past the bar's end
    t.push({ k: 'mote', x: r1(side === 0 ? X + w + 1.2 : X + W - w - 1.2), y: r1(y + 0.4) });
    if (p.movers && rnd() < 0.5 + d * 0.3) {
      const my = y - 3;
      t.push({ k: 'hazard', x: X + 1, y: r1(my), w: 1.2, h: 0.5, type: haz, move: { dx: 5.8, dy: 0, period: 150 + Math.floor(rnd() * 60), phase: Math.floor(rnd() * 150) } });
    }
    side = 1 - side;
    y -= 5.4 + rnd() * 1.4 - d * 0.6;
  }
  // the landing: a ledge on the right, the depths (deadly) on the left
  const lw = r1(4.6 - d * 0.8);
  t.push({ k: 'plat', x: r1(X + W - lw), y: y0, w: lw, type: 'solid' });
  t.push({ k: 'hazard', x: X, y: r1(y0 - 1), w: r1(W - lw), h: 1.1, type: haz });
  t.push({ k: 'shrine', x: r1(X + W - lw / 2), y: y0 });
  return { x0: X, x1: X + W, y0, y1: Y };
};

/**
 * Compose a chapter from its hand-made climb and the stretches around it. `parts` is the
 * journey in order; 'climb' is the climb itself.
 */
export const journey = (climb: Level, parts: Part[], opts: { motes?: number; extra?: Tile[] } = {}): Level => {
  const out: Out = { tiles: [], segs: [] };
  const gada = !!climb.gada;
  let X = 0;
  let Y = 0;
  let J = 0;
  let start = { x: 1.2, y: 0 };
  let boss = climb.boss;
  let bind = climb.bind;
  const climbMotes: Tile[] = [];
  const genMotes: Tile[] = [];
  parts.forEach((p, i) => {
    const last = i === parts.length - 1;
    const first = i === 0;
    if (p === 'climb') {
      const dy = Y;
      const dx = X;
      const goal = climb.tiles.find((t) => t.k === 'goal');
      const top = last ? climb.height : (goal ? goal.y : climb.height) + 0.4;
      // the floor across the foot of the column (the original rests on the world floor)
      out.tiles.push({ k: 'plat', x: X, y: Y, w: W, type: 'solid' });
      // checkpoints at the foot of the climb and on its summit
      if (!first) out.tiles.push({ k: 'shrine', x: X + 1.2, y: Y });
      for (const t of climb.tiles) {
        if (t.k === 'goal' && !last) continue;
        const q = place(t, dx, dy, J);
        if (q.k === 'mote') climbMotes.push(q);
        else out.tiles.push(q);
      }
      if (!last) {
        out.tiles.push({ k: 'plat', x: X, y: r1(Y + top), w: W, type: 'solid' });
        out.tiles.push({ k: 'shrine', x: X + W - 1.2, y: r1(Y + top) });
      }
      if (first) start = { x: climb.start.x + dx, y: climb.start.y + dy };
      if (boss) boss = { ...boss, startY: boss.startY + dy, endY: boss.endY + dy };
      if (bind) bind = { ...bind, startY: bind.startY + dy, endY: bind.endY + dy };
      out.segs.push({ k: 'climb', x0: X, x1: X + W, y0: Y, y1: r1(Y + top), j0: J, j1: r1(J + top) });
      X += W;
      Y = r1(Y + top);
      J = r1(J + top);
      return;
    }
    const before = out.tiles.length;
    if (p.k === 'run') {
      const g = layRun(p, X, Y, gada, last, out);
      if (first) start = { x: X + 1.2, y: Y };
      // a goal at the end of the road
      if (last) out.tiles.push({ k: 'goal', x: X + p.len - 3, y: Y, w: 3, h: 3 });
      out.segs.push({ k: 'run', ...g, j0: J, j1: r1(J + p.len) });
      X = g.x1;
      J = r1(J + p.len);
    } else if (p.k === 'dive') {
      if (first) throw new Error('a journey cannot open with a dive');
      const g = layDive(p, X, Y, out);
      if (last) out.tiles.push({ k: 'goal', x: X + W - 2.4, y: g.y0, w: 2.4, h: 3 });
      out.segs.push({ k: 'dive', ...g, j0: J, j1: r1(J + p.depth) });
      X = g.x1;
      Y = g.y0;
      J = r1(J + p.depth);
    } else {
      out.tiles.push({ k: 'arena', x: X, y: Y, h: 6, side: true });
      out.tiles.push({ k: 'shrine', x: X + 0.8, y: Y });
      for (const f of p.foes) out.tiles.push({ ...(f as Extract<Tile, { k: 'enemy' }>), x: (f as { x: number }).x + X, y: Y, ...(f.k === 'enemy' && f.path ? { path: f.path.map((v) => v + X) } : {}) } as Tile);
      for (const e of p.extra ?? []) out.tiles.push(place(e, X, Y, J));
      if (first) start = { x: X + 1.2, y: Y };
      if (last) throw new Error('a journey cannot end in a fight');
      out.segs.push({ k: 'arena', x0: X, x1: X + W, y0: Y, y1: Y + 6, j0: J, j1: J + W });
      X += W;
      J += W;
    }
    for (const t of out.tiles.slice(before)) if (t.k === 'mote') genMotes.push(t);
  });
  // keep the chapter's motes in the 20..30 range: thin them out evenly when the road adds more
  const cap = opts.motes ?? 30;
  const all = [...genMotes, ...climbMotes];
  const keep = new Set<Tile>(all.length <= cap ? all : Array.from({ length: cap }, (_, i) => all[Math.floor((i * all.length) / cap)] as Tile));
  const tiles = [...out.tiles.filter((t) => t.k !== 'mote' || keep.has(t)), ...climbMotes.filter((t) => keep.has(t)), ...(opts.extra ?? [])];
  const lvl: Level = {
    ...climb,
    height: J,
    start,
    tiles,
    segments: out.segs,
    parTimeSec: Math.round(climb.parTimeSec * 0.6 + parts.reduce((a, p) => a + (p === 'climb' ? climb.parTimeSec * 0.4 : p.k === 'run' ? p.len / 4 : p.k === 'dive' ? p.depth / 6 : 10), 0)),
  };
  delete lvl.dir;
  if (boss) lvl.boss = boss;
  if (bind) lvl.bind = bind;
  return lvl;
};
