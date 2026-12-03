// Deterministic fixed-step simulation for HANUMAN: THE LEAP.
//
// Rules for determinism (client JSC/V8 and server V8 must agree bit-for-bit):
//  * integer tick counter, fixed dt
//  * only + - * / and comparisons on floats (no Math.sin/cos/pow/exp)
//  * seeded integer RNG (rng.ts)
// No Phaser / DOM imports here: this file runs on the server for validation.

import type { AmbushTrap, DuelDef, InputEvent, Level, RunInput, RunResult, Segment, SegKind, StrikeEvent, Tile } from '../types';
import { makeRng, nextInt, type Rng } from './rng';

export const TICK_HZ = 60;
export const DT = 1 / TICK_HZ;
export const VIEW_W = 9;
export const VIEW_H = 16;

export const PHYS = {
  gravity: 38,
  leapVy: 15.5,
  leapVx: 4.2,
  coyote: 6,
  buffer: 6,
  maxFall: 22,
  wallSlide: 5,
  hw: 0.4,
  h: 0.9,
  respawnTicks: 36,
  growScale: 2.2,
  growTicks: 120,
  shrinkScale: 0.4,
  shrinkTicks: 180,
  scaleAnim: 10,
  crumbleDelay: 30,
  dissolveDelay: 45,
  crumbleRespawn: 180,
  knockTicks: 30,
  maxTicks: 60 * 60 * 15,
  maxInputs: 5000,
} as const;

/** Gada combat tuning (Days 18+). */
export const COMBAT = {
  /** rebound after a smash: Hanuman bounces up and slightly back */
  bounceVy: 8.5,
  bounceVx: 2.4,
  /** knock-back of Hanuman when a foe hits him / a boss blocks */
  hurtVx: 6,
  hurtVy: 5,
  hurtTicks: 24,
  /** foe invulnerability + stagger after any contact */
  staggerTicks: 22,
  /** knock-back impulse given to a smashed foe (wu/s) */
  foeKnock: 9,
  rakshasaHp: 1,
  bossHp: 6,
  crocHp: 2,
  /** Hanuman's vitality: hits a foe / a boss strike / a thrown weapon take */
  foeDmg: 1,
  bossDmg: 2,
  shotDmg: 1,
  /** invulnerability after a hit (0.8 s) */
  invTicks: 48,
  /** rage: each landed smash fills it; full rage turns the next smash into a shockwave */
  rageMax: 100,
  rageGain: 20,
  /** extra rage per chained hit (x2, x3…) */
  comboGain: 10,
  /** hits within this many ticks chain into a combo */
  comboTicks: 120,
  /** shockwave smash reach (wu) and the damage it deals to everything in reach */
  shockR: 3,
  shockDmg: 2,
  /** boss charge */
  chargeSpeed: 7,
  chargeTicks: 40,
  /** gravity on thrown spears and tridents (fire bolts fly straight) */
  shotG: 16,
  shotR: 0.24,
} as const;

/** Hanuman's hit points: 3 on Days 18–22, 4 from Lanka on; none before the gada. */
export const heroMaxHp = (lvl: Level) => (lvl.gada ? (lvl.day >= 23 ? 4 : 3) : 0);

export const DUEL: DuelDef = { walk: 70, windup: 60, strike: 18, vuln: 150, lane: 2.4, speed: 1.1, reach: 4.4, moves: ['slam'], shot: 'spear' };

/**
 * Arena fights (gada days): a tap is a short lunge along the floor, not a leap; after the last foe
 * falls Hanuman stands for a victory beat, then walks out to the right.
 */
export const ARENA = { lungeVx: 5, lungeVy: 10, beat: 36, walkV: 4.5, foeV: 1.25, chargeV: 7, crocV: 0.9, gateW: 2.2, stairW: 2 } as const;

/**
 * RUN segments: auto-run speed, the jump, the high leap (a second right tap in the air), the
 * slide (left tap on the ground: half height) and the drop (left tap in the air).
 */
export const RUN = { v: 5.5, jumpVy: 12.5, boostVy: 11.5, slideTicks: 34, dropVy: -16, fallBelow: 4 } as const;

/** DIVE segments: lighter gravity, a capped plunge, taps push him sideways. */
export const DIVE = { g: 0.45, maxFall: 9, steer: 5.5, drag: 0.93, hopVy: 5, hopVx: 3 } as const;

/** Taps in a RUN or DIVE are acted on at once; elsewhere the solver decides only when he lands. */
export const DECIDE_EVERY = 6;

/** Ordinary foe attack timings (ticks). */
export const FOE_ATK = { rate: 150, throwWindup: 42, chargeWindup: 32, charge: 26, chargeV: 12 } as const;

// ---------------------------------------------------------------- compiled level

/** Arena geometry made by `compile` (render paints these itself). */
export type ArenaPart = 'floor' | 'ceil' | 'gate' | 'stair' | 'top';
type Plat = Extract<Tile, { k: 'plat' }> & { i: number; ar?: number; part?: ArenaPart };
type Block = { i: number; x: number; y: number; w: number; h: number; brittle: boolean; gap: boolean; storm: boolean; gate: boolean; ar: number; part?: ArenaPart };
type Hazard = Extract<Tile, { k: 'hazard' }> & { i: number };
type Enemy = Extract<Tile, { k: 'enemy' }> & { i: number; maxHp: number; d: DuelDef; ar: number; bx0: number; bx1: number };
/** A fighting ground: floor y, ceiling y + h, left edge x0; its foes, the stair plats and the gate block on the right (side arenas: none). */
export type Arena = { i: number; x0: number; y: number; h: number; foes: number[]; stairs: number[]; gate: number; boss: boolean; side: boolean };
/** A compiled journey segment (index i). */
export type Seg = Segment & { i: number };
type Seal = Extract<Tile, { k: 'seal' }> & { i: number };
type Trigger = Extract<Tile, { k: 'trigger' }> & { i: number };
type Wind = Extract<Tile, { k: 'wind' }>;

export type Compiled = {
  level: Level;
  plats: Plat[];
  blocks: Block[];
  hazards: Hazard[];
  enemies: Enemy[];
  motes: { x: number; y: number }[];
  /** checkpoints in journey order (j: journey distance) */
  shrines: { x: number; y: number; j: number }[];
  seals: Seal[];
  winds: Wind[];
  triggers: Trigger[];
  arenas: Arena[];
  /** the journey (legacy levels: one climb segment over the whole level) */
  segs: Seg[];
  /** a level without segments: the original rules (world floor at y 0, y is progress) */
  legacy: boolean;
  goal: { x: number; y: number; w: number; h: number };
  seed: number;
};

export const compile = (level: Level): Compiled => {
  const c: Compiled = {
    level,
    plats: [],
    blocks: [],
    hazards: [],
    enemies: [],
    motes: [],
    shrines: [],
    seals: [],
    winds: [],
    triggers: [],
    arenas: [],
    segs: (level.segments ?? [{ k: 'climb' as SegKind, x0: 0, x1: VIEW_W, y0: 0, y1: level.height, j0: 0, j1: level.height }]).map((g, i) => ({ ...g, i })),
    legacy: !level.segments,
    goal: { x: 0, y: level.height, w: 9, h: 2 },
    seed: (level.day * 2654435761) >>> 0,
  };
  level.tiles.forEach((t) => {
    switch (t.k) {
      case 'plat':
        c.plats.push({ ...t, i: c.plats.length });
        break;
      case 'block':
        c.blocks.push({
          i: c.blocks.length,
          x: t.x,
          y: t.y,
          w: t.w,
          h: t.h,
          brittle: t.type === 'brittle' || t.type === 'storm',
          gap: false,
          storm: t.type === 'storm',
          gate: t.type === 'gate',
          ar: -1,
        });
        break;
      case 'gap':
        c.blocks.push({ i: c.blocks.length, x: t.x, y: t.y, w: t.w, h: t.h, brittle: false, gap: true, storm: false, gate: false, ar: -1 });
        break;
      case 'hazard':
        c.hazards.push({ ...t, i: c.hazards.length });
        break;
      case 'enemy': {
        const maxHp = t.hp ?? (t.type === 'boss' ? COMBAT.bossHp : t.type === 'croc' ? COMBAT.crocHp : COMBAT.rakshasaHp);
        c.enemies.push({ ...t, i: c.enemies.length, maxHp, d: { ...DUEL, ...(t.duel ?? {}) }, ar: -1, bx0: 0, bx1: VIEW_W });
        break;
      }
      case 'mote':
        c.motes.push({ x: t.x, y: t.y });
        break;
      case 'shrine':
        c.shrines.push({ x: t.x, y: t.y, j: 0 });
        break;
      case 'seal':
        c.seals.push({ ...t, i: c.seals.length });
        break;
      case 'wind':
        c.winds.push(t);
        break;
      case 'trigger':
        c.triggers.push({ ...t, i: c.triggers.length });
        break;
      case 'goal':
        c.goal = { x: t.x, y: t.y, w: t.w, h: t.h };
        break;
      case 'arena':
        addArena(c, t.x ?? 0, t.y, t.h, t.side === true);
        break;
      default:
        break;
    }
  });
  for (const e of c.enemies) {
    // a foe keeps to the segment it stands in
    const g = segAt(c, e.x, e.y);
    e.bx0 = g.x0;
    e.bx1 = g.x1;
  }
  for (const a of c.arenas) {
    for (const e of c.enemies) {
      if (!isCombatant(e) || e.ar >= 0 || e.y < a.y - 0.06 || e.y > a.y + 0.06 || e.x < a.x0 || e.x > a.x0 + VIEW_W) continue;
      e.ar = a.i;
      a.foes.push(e.i);
      if (e.type === 'boss') a.boss = true;
    }
  }
  for (const sh of c.shrines) sh.j = journeyOf(c, sh.x, sh.y);
  c.shrines.sort((a, b) => a.j - b.j);
  return c;
};

/**
 * Build an arena: a full-width floor, a stone ceiling with a gate on the right (open once the
 * fight is won), the stair up the right-hand shaft (raised once the fight is won) and a landing
 * on top of the gate.
 */
const addArena = (c: Compiled, x0: number, y: number, h: number, side: boolean) => {
  const i = c.arenas.length;
  const gx = x0 + VIEW_W - ARENA.gateW;
  const plat = (x: number, py: number, w: number, part: ArenaPart) => {
    c.plats.push({ k: 'plat', x, y: py, w, i: c.plats.length, ar: i, part });
    return c.plats.length - 1;
  };
  const block = (x: number, by: number, w: number, bh: number, part: ArenaPart) => {
    c.blocks.push({ i: c.blocks.length, x, y: by, w, h: bh, brittle: false, gap: false, storm: false, gate: false, ar: part === 'gate' ? i : -1, part });
    return c.blocks.length - 1;
  };
  plat(x0, y, VIEW_W, 'floor');
  if (side) {
    // open ground: he leaves at floor level, into the next stretch of the journey
    c.arenas.push({ i, x0, y, h, foes: [], stairs: [], gate: -1, boss: false, side });
    return;
  }
  block(x0, y + h, gx - x0, 0.5, 'ceil');
  const gate = block(gx, y + h, ARENA.gateW, 0.5, 'gate');
  const stairs: number[] = [];
  // each stair is a comfortable leap above the last, until the landing on top is in reach
  for (let reach = 0; reach + 3 < h + 0.5; reach += 2.6) stairs.push(plat(x0 + VIEW_W - ARENA.stairW, y + reach + 2.6, ARENA.stairW, 'stair'));
  plat(gx, y + h + 0.5, ARENA.gateW, 'top');
  c.arenas.push({ i, x0, y, h, foes: [], stairs, gate, boss: false, side });
};

// ---------------------------------------------------------------- the journey

/** The segment a world point belongs to (the first whose rectangle holds it; else the nearest by x). */
export const segAt = (c: { segs: Seg[] }, x: number, y: number): Seg => {
  let best: Seg | undefined;
  let bd = 1e9;
  for (const g of c.segs) {
    if (x >= g.x0 - 0.01 && x <= g.x1 + 0.01 && y >= g.y0 - 1.5 && y <= g.y1 + 1.5) return g;
    const d = (x < g.x0 ? g.x0 - x : x > g.x1 ? x - g.x1 : 0) + (y < g.y0 ? g.y0 - y : y > g.y1 ? y - g.y1 : 0);
    if (d < bd) {
      bd = d;
      best = g;
    }
  }
  return best ?? (c.segs[0] as Seg);
};

/** Journey distance of a point inside segment g (climb: up, dive: down, run / arena: right). */
export const segJ = (g: Segment, x: number, y: number) => {
  const d = g.k === 'climb' ? y - g.y0 : g.k === 'dive' ? g.y1 - y : x - g.x0;
  const len = g.j1 - g.j0;
  return g.j0 + (d < 0 ? 0 : d > len ? len : d);
};

/** Journey distance of any world point (legacy levels: its height; a descent counts down). */
export const journeyOf = (c: Compiled, x: number, y: number) => {
  if (c.legacy) return c.level.dir === 'down' ? c.level.height - y : y;
  return segJ(segAt(c, x, y), x, y);
};

/** Hanuman's journey distance (by the segment he is in). */
export const heroJ = (c: Compiled, s: SimState) => {
  if (c.legacy) return c.level.dir === 'down' ? c.level.height - s.y : s.y;
  const g = c.segs[s.seg];
  return g ? segJ(g, s.x, s.y) : 0;
};

/** The world point (lane x 0..9 across the view) at journey distance j: for traps and the map. */
export const journeyPoint = (c: Compiled, j: number, lane = VIEW_W / 2) => {
  if (c.legacy) return { x: lane, y: c.level.dir === 'down' ? c.level.height - j : j, seg: c.segs[0] as Seg };
  let g = c.segs[0] as Seg;
  for (const q of c.segs) if (j >= q.j0) g = q;
  const d = j - g.j0;
  if (g.k === 'climb') return { x: g.x0 + lane, y: g.y0 + d, seg: g };
  if (g.k === 'dive') return { x: g.x0 + lane, y: g.y1 - d, seg: g };
  return { x: g.x0 + d, y: g.y0, seg: g };
};

/** Where an ambush trap ({x: lane, y: journey distance}) lies in the world. */
export const trapPoint = (c: Compiled, t: { x: number; y: number }) => {
  if (c.legacy) return { x: t.x, y: t.y };
  const p = journeyPoint(c, t.y, t.x);
  return { x: p.x, y: p.y };
};

/** The trap coordinates ({x: lane 0..9, y: journey distance}) of a world point. */
export const trapAt = (c: Compiled, x: number, y: number) => {
  if (c.legacy) return { x, y };
  const g = segAt(c, x, y);
  const lane = g.k === 'climb' || g.k === 'dive' ? x - g.x0 : VIEW_W / 2;
  return { x: lane, y: segJ(g, x, y) };
};

/** Shrines in trap coordinates' y (traps keep clear of them). */
export const shrineMarks = (c: Compiled) => (c.legacy ? c.shrines.map((q) => q.y) : c.shrines.map((q) => q.j));

/** The control feel Hanuman has right now. */
export const modeOf = (c: Compiled, s: SimState): SegKind => {
  if (s.arena >= 0) return 'arena';
  return c.segs[s.seg]?.k ?? 'climb';
};

/**
 * A moment the player (or the solver) can usefully tap: standing or clinging, or every few ticks
 * in the air while running (the high leap / the drop) or diving (steering).
 */
export const decisionPoint = (c: Compiled, s: SimState) => {
  if (s.dead || s.done || s.walking) return false;
  const k = modeOf(c, s);
  if (k === 'run') return s.tick % DECIDE_EVERY === 0 && (s.grounded || s.boost > 0 || s.vy > -6);
  if (s.grounded || s.wall !== 0) return true;
  if (k === 'dive') return s.tick % DECIDE_EVERY === 0;
  return false;
};

// ---------------------------------------------------------------- periodic motion

/** Smooth ping-pong 0→1→0 over `period` ticks; polynomial only (deterministic). */
export const pingPong = (tick: number, period: number, phase = 0): number => {
  const p = ((tick + phase) % period + period) % period;
  const half = period / 2;
  const f = p < half ? p / half : 2 - p / half;
  return f * f * (3 - 2 * f);
};

export const platPos = (p: { x: number; y: number; move?: { dx: number; dy: number; period: number; phase?: number } }, tick: number) => {
  if (!p.move) return { x: p.x, y: p.y };
  const f = pingPong(tick, p.move.period, p.move.phase ?? 0);
  return { x: p.x + p.move.dx * f, y: p.y + p.move.dy * f };
};

export const enemyPos = (e: Extract<Tile, { k: 'enemy' }>, tick: number) => {
  const period = e.period ?? 240;
  if (e.type === 'boulder' && e.roll) {
    // rolls in from the right along the ground, over and over: x falls from x to x - path[0]
    const span = e.path?.[0] ?? 12;
    const p = ((tick + (e.phase ?? 0)) % period + period) % period;
    const d = p * e.roll * DT;
    return { x: e.x - d, y: e.y + 0.55, active: d <= span, dirX: -1 };
  }
  if (e.type === 'boulder') {
    const fall = e.path?.[0] ?? 8;
    const p = ((tick + (e.phase ?? 0)) % period + period) % period;
    // falls during the first 60% of its cycle, then "rests" off-screen
    const active = p < period * 0.6;
    const f = active ? p / (period * 0.6) : 0;
    return { x: e.x, y: e.y - fall * f * f, active };
  }
  const x1 = e.path?.[0] ?? e.x;
  const x2 = e.path?.[1] ?? e.x;
  const f = pingPong(tick, period, e.phase ?? 0);
  const prev = pingPong(tick - 1, period, e.phase ?? 0);
  return { x: x1 + (x2 - x1) * f, y: e.y, active: true, dirX: f >= prev ? 1 : -1 };
};

/** Enemies that fight with (and are smashed by) the gada. */
export const isCombatant = (e: { type: string }) => e.type === 'guard' || e.type === 'rakshasa' || e.type === 'boss' || e.type === 'croc';

/** Croc surfacing cycle: up for the first 45% of its period. */
export const crocUp = (e: Extract<Tile, { k: 'enemy' }>, tick: number) => {
  const period = e.period ?? 200;
  const p = ((tick + (e.phase ?? 0)) % period + period) % period;
  return p < period * 0.45;
};

/** Collision box half-width and height of a foe (bottom-anchored types stand on y). */
export const foeSize = (e: { type: string }) => {
  switch (e.type) {
    case 'bird':
      return { r: 0.4, h: 0.8, feet: false };
    case 'boulder':
      return { r: 0.55, h: 1.1, feet: false };
    case 'guard':
      return { r: 0.45, h: 1.1, feet: true };
    case 'rakshasa':
      return { r: 0.5, h: 1.3, feet: true };
    case 'boss':
      return { r: 0.8, h: 2.2, feet: true };
    default:
      return { r: 0.7, h: 0.8, feet: true };
  }
};

/**
 * Where a foe is (for collision and rendering). Combat state shifts it: smashed foes
 * are knocked back (`kx`), bosses walk on their own (`x`). `tick` may be fractional
 * for rendering.
 */
export const foePos = (e: Enemy | Extract<Tile, { k: 'enemy' }>, f: Foe | undefined, tick: number) => {
  if (e.type === 'boss' && f) return { x: f.x + f.kx, y: e.y, active: true, dirX: f.face };
  // arena foes walk the floor on their own
  if (f && 'ar' in e && e.ar >= 0) return { x: f.x, y: e.y, active: true, dirX: f.face };
  if (e.type === 'croc') {
    const x1 = e.path?.[0] ?? e.x;
    const x2 = e.path?.[1] ?? e.x;
    const fr = pingPong(tick, (e.period ?? 200) * 2, e.phase ?? 0);
    return { x: x1 + (x2 - x1) * fr + (f ? f.kx : 0), y: e.y, active: crocUp(e, Math.floor(tick)), dirX: 1 };
  }
  const p = enemyPos(e, tick);
  if (!f || f.kx === 0) return p;
  const m = e.atk === 'charge' ? 1.2 : 0.8;
  const bx0 = 'bx0' in e ? e.bx0 : 0;
  const bx1 = 'bx1' in e ? e.bx1 : VIEW_W;
  const lo = Math.max(bx0 + 0.5, Math.min(e.path?.[0] ?? e.x, e.path?.[1] ?? e.x) - m);
  const hi = Math.min(bx1 - 0.5, Math.max(e.path?.[0] ?? e.x, e.path?.[1] ?? e.x) + m);
  return { ...p, x: Math.max(lo, Math.min(hi, p.x + f.kx)) };
};

// ---------------------------------------------------------------- state

/**
 * Per-enemy combat state. `st` (bosses): 0 walk, 1 wind-up, 2 strike, 3 vulnerable.
 * `hit` counts down after any contact (stagger + invulnerability).
 */
export type Foe = {
  hp: number;
  down: boolean;
  /** tick the foe was defeated (-1 alive) */
  downTick: number;
  hit: number;
  /** direction of the last impact (the way the foe was knocked) */
  dir: -1 | 1;
  kx: number;
  kv: number;
  st: 0 | 1 | 2 | 3;
  t: number;
  /** boss: current x on its arena floor; facing (ordinary attackers: facing while attacking) */
  x: number;
  face: -1 | 1;
  /** boss: index into its duel moves of the current attack */
  mv: number;
  /** boss (enraged): the second attack of a combo is under way */
  combo: number;
  /** ordinary attacker: 0 idle, 1 wind-up, 2 charging */
  ast: 0 | 1 | 2;
  /** ordinary attacker: ticks until it may attack again */
  at: number;
};

/** A thrown spear / trident / fire bolt. kind: 0 spear, 1 trident, 2 fire. src = enemy index. */
export type Shot = { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; kind: 0 | 1 | 2; src: number };

const SHOT_KIND = { spear: 0, trident: 1, fire: 2 } as const;

export type Power = 'none' | 'grow' | 'shrink';

/**
 * src: -2 scripted boss, -1 live invader, >=0 ambush trap index, <= -10 duel boss (-10 - enemy).
 * y0/y1 (optional): the blow only reaches that height band (a low sweep you can leap over).
 */
export type Strike = { x0: number; x1: number; start: number; telegraph: number; dur: number; human: boolean; src: number; y0?: number; y1?: number };

/** Pre-sorted run inputs handed to `step`. */
export type Feed = { inputs: readonly InputEvent[]; strikes: readonly StrikeEvent[]; ambush: readonly AmbushTrap[] };

export const makeFeed = (run: RunInput): Feed => ({
  inputs: sortInputs(run.inputs.slice(0, PHYS.maxInputs)),
  strikes: (run.strikes ?? []).slice().sort((a, b) => a[0] - b[0]),
  ambush: run.ambush ?? [],
});

export type SimEvent =
  | 'leap'
  | 'wallLeap'
  | 'land'
  | 'bigLand'
  | 'mote'
  | 'fall'
  | 'respawn'
  | 'grow'
  | 'shrink'
  | 'powerEnd'
  | 'sealDull'
  | 'break'
  | 'shrine'
  | 'finish'
  | 'strikeWarn'
  | 'strike'
  | 'drain'
  | 'flicker'
  | 'fill'
  | 'thunder'
  | 'elephant'
  | 'boon'
  | 'knock'
  | 'crumble'
  | 'firstInput'
  // gada combat
  | 'smash'
  | 'enemyHit'
  | 'enemyDown'
  | 'bossHit'
  | 'bossDown'
  | 'block'
  | 'heroHit'
  | 'bossWindup'
  | 'bossStrike'
  | 'bossTired'
  | 'gateOpen'
  // vitality, rage and the foes' new attacks
  | 'heroFelled'
  | 'heal'
  | 'combo'
  | 'rageFull'
  | 'rageSmash'
  | 'throw'
  | 'shotHit'
  | 'foeWindup'
  | 'foeCharge'
  | 'bossCharge'
  | 'bossEnraged'
  // arenas
  | 'arenaEnter'
  | 'arenaClear'
  | 'lunge'
  | 'walkStart'
  | 'walkEnd'
  // the journey
  | 'segment'
  | 'highLeap'
  | 'slide'
  | 'drop'
  | 'steer'
  // Day 26: the Brahmastra
  | 'bindWarn'
  | 'bound'
  | 'unbound';

export type SimState = {
  tick: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  ground: number; // plat index, or -(blockIndex+2) for block tops, -1 none
  coyote: number;
  buffer: number;
  bufferDir: 0 | 1;
  wall: -1 | 0 | 1;
  facing: -1 | 1;
  power: Power;
  powerT: number;
  scale: number;
  knock: number;
  dead: number;
  done: boolean;
  camY: number;
  doomY: number;
  falls: number;
  fallYs: number[];
  motes: boolean[];
  moteCount: number;
  shrine: number; // index into shrines, -1 = start
  checkpoint: { x: number; y: number };
  platT: number[]; // crumble timers: 0 idle, >0 counting down to break, <0 broken (counts up to 0)
  broken: boolean[]; // brittle blocks
  sealCd: number[];
  trig: boolean[];
  shakti: number; // 0..1 shown on HUD
  powersOn: boolean;
  firstInput: number;
  finishTick: number;
  rng: Rng;
  strikes: Strike[];
  bossNext: number;
  inputIdx: number;
  strikeIdx: number;
  ambFired: boolean[];
  ambushHits: number[];
  ev: SimEvent[];
  peakY: number;
  /** gada combat: one entry per compiled enemy */
  foes: Foe[];
  /** enemies defeated this run */
  defeated: number;
  /** every boss of the level is down: gate blocks open, the goal accepts Hanuman */
  gateOpen: boolean;
  /** summed hp of the level's duel bosses (0 when none / all down) */
  bossHp: number;
  /** summed max hp of the level's duel bosses (0 when the level has none) */
  bossMaxHp: number;
  /** a duel boss is alive and Hanuman is in its arena (the fight is on) */
  bossActive: boolean;
  /** Day 26: >0 while the Brahmastra binds Hanuman (ticks left) */
  bound: number;
  /** Day 26: ticks since the coils last let go (counts only inside the bind zone) */
  bindT: number;
  /** Hanuman's vitality (gada days; maxHp 0 = no vitality, every blow is lethal as before) */
  hp: number;
  maxHp: number;
  /** invulnerability ticks left after a hit (render: flicker) */
  inv: number;
  /** the current respawn is a felling (hp ran out), not a plain fall */
  felled: boolean;
  /** 0..COMBAT.rageMax; full = the next smash is a shockwave */
  rage: number;
  /** chained smashes, and ticks left to extend the chain */
  combo: number;
  comboT: number;
  /** thrown weapons in flight */
  shots: Shot[];
  /** the arena Hanuman is fighting in (-1: none) */
  arena: number;
  arenaClear: boolean[];
  /** the arena he is walking out of (-1: none); exitT: victory-beat ticks left before the walk */
  exit: number;
  exitT: number;
  /** the journey segment he is in, and the camera's left edge */
  seg: number;
  camX: number;
  /** segment of the last checkpoint */
  cpSeg: number;
  /** RUN: slide ticks left (half height), the high leap still available in this jump */
  slide: number;
  boost: number;
  /** an automatic walk to the right (out of a won arena, off a summit or a landing) */
  walking: boolean;
  walkTo: number;
  /** the walk leaves the segment (the next one starts at its end) */
  walkSeg: boolean;
};

const shaktiStart = (lvl: Level): { shakti: number; on: boolean } => {
  switch (lvl.shakti) {
    case 'half':
      return { shakti: 0.5, on: true };
    case 'full':
    case 'drain':
      return { shakti: 1, on: true };
    default:
      return { shakti: 0, on: false };
  }
};

export const initState = (c: Compiled): SimState => {
  const lvl = c.level;
  const sh = shaktiStart(lvl);
  const s: SimState = {
    tick: 0,
    x: lvl.start.x,
    y: lvl.start.y,
    vx: 0,
    vy: 0,
    grounded: false,
    ground: -1,
    coyote: 0,
    buffer: 0,
    bufferDir: 1,
    wall: 0,
    facing: 1,
    power: 'none',
    powerT: 0,
    scale: 1,
    knock: 0,
    dead: 0,
    done: false,
    camY: lvl.dir === 'down' ? lvl.start.y - VIEW_H * 0.6 : Math.max(0, lvl.start.y - VIEW_H * 0.4),
    doomY: -1e9,
    falls: 0,
    fallYs: [],
    motes: c.motes.map(() => false),
    moteCount: 0,
    shrine: -1,
    checkpoint: { x: lvl.start.x, y: lvl.start.y },
    platT: c.plats.map(() => 0),
    broken: c.blocks.map(() => false),
    sealCd: c.seals.map(() => 0),
    trig: c.triggers.map(() => false),
    shakti: sh.shakti,
    powersOn: sh.on,
    firstInput: -1,
    finishTick: -1,
    rng: makeRng(c.seed),
    strikes: [],
    bossNext: 0,
    inputIdx: 0,
    strikeIdx: 0,
    ambFired: [],
    ambushHits: [],
    ev: [],
    peakY: lvl.start.y,
    foes: c.enemies.map((e) => ({ hp: e.maxHp, down: false, downTick: -1, hit: 0, dir: 1, kx: 0, kv: 0, st: 0, t: e.d.walk, x: e.x, face: -1, mv: 0, combo: 0, ast: 0, at: atkDelay(e) })),
    defeated: 0,
    gateOpen: !c.enemies.some((e) => e.type === 'boss'),
    bossHp: c.enemies.reduce((a, e) => a + (e.type === 'boss' ? e.maxHp : 0), 0),
    bossMaxHp: c.enemies.reduce((a, e) => a + (e.type === 'boss' ? e.maxHp : 0), 0),
    bossActive: false,
    bound: 0,
    bindT: 0,
    hp: heroMaxHp(lvl),
    maxHp: heroMaxHp(lvl),
    inv: 0,
    felled: false,
    rage: 0,
    combo: 0,
    comboT: 0,
    shots: [],
    arena: -1,
    arenaClear: c.arenas.map(() => false),
    exit: -1,
    exitT: 0,
    seg: 0,
    camX: 0,
    cpSeg: 0,
    slide: 0,
    boost: 0,
    walking: false,
    walkTo: 0,
    walkSeg: false,
  };
  if (!c.legacy) {
    const g = segAt(c, lvl.start.x, lvl.start.y);
    s.seg = g.i;
    s.cpSeg = g.i;
    placeCamera(c, s, true);
  }
  for (const a of c.arenas) for (const i of a.stairs) s.platT[i] = STAIR_DOWN;
  if (lvl.rising) s.doomY = lvl.start.y - 8;
  return s;
};

/** A stair of an unwon arena is "broken" (inactive) until the fight is won. */
const STAIR_DOWN = -1e8;

/** First attack delay of an ordinary attacker: staggered per foe so a group never syncs. */
const atkDelay = (e: { i: number; rate?: number }) => Math.floor((e.rate ?? FOE_ATK.rate) / 2) + ((e.i * 23) % 40);

export const cloneState = (s: SimState): SimState => ({
  ...s,
  fallYs: s.fallYs.slice(),
  motes: s.motes.slice(),
  checkpoint: { ...s.checkpoint },
  platT: s.platT.slice(),
  broken: s.broken.slice(),
  sealCd: s.sealCd.slice(),
  trig: s.trig.slice(),
  rng: { s: s.rng.s },
  strikes: s.strikes.map((k) => ({ ...k })),
  ambFired: s.ambFired.slice(),
  ambushHits: s.ambushHits.slice(),
  ev: [],
  foes: s.foes.map((f) => ({ ...f })),
  shots: s.shots.map((q) => ({ ...q })),
  arenaClear: s.arenaClear.slice(),
});

// ---------------------------------------------------------------- helpers

export const hitbox = (s: SimState) => {
  const hw = PHYS.hw * s.scale;
  const h = PHYS.h * s.scale * (s.slide > 0 ? 0.5 : 1);
  return { x0: s.x - hw, x1: s.x + hw, y0: s.y, y1: s.y + h, hw, h };
};

const overlap = (ax0: number, ax1: number, ay0: number, ay1: number, bx0: number, bx1: number, by0: number, by1: number) =>
  ax0 < bx1 && ax1 > bx0 && ay0 < by1 && ay1 > by0;

export const platActive = (s: SimState, i: number) => (s.platT[i] ?? 0) >= 0;

export const blockSolid = (s: SimState, b: Block) => {
  if (b.gap) return s.power !== 'shrink';
  if (b.gate) return !s.gateOpen;
  if (b.ar >= 0) return !s.arenaClear[b.ar];
  return !s.broken[b.i];
};

export const hazardOn = (hz: Hazard, tick: number) => {
  if (!hz.blink) return true;
  const per = hz.blink.on + hz.blink.off;
  const p = ((tick + (hz.blink.phase ?? 0)) % per + per) % per;
  return p < hz.blink.on;
};

/** Hazard is in its pre-strike glow (render hint): `off` window's last 48 ticks. */
export const hazardWarn = (hz: Hazard, tick: number) => {
  if (!hz.blink) return false;
  const per = hz.blink.on + hz.blink.off;
  const p = ((tick + (hz.blink.phase ?? 0)) % per + per) % per;
  return p >= per - 48;
};

const hazardBox = (hz: Hazard, tick: number) => {
  const p = platPos(hz, tick);
  return { x0: p.x, x1: p.x + hz.w, y0: p.y, y1: p.y + hz.h };
};

/** Nearest x beside block `b` that keeps the hitbox inside the level, or null. */
const sidePush = (x: number, hw: number, b: { x: number; w: number }, bx0 = 0, bx1: number = VIEW_W): number | null => {
  const left = b.x - hw;
  const right = b.x + b.w + hw;
  const leftOk = left - hw >= bx0 - 1e-9;
  const rightOk = right + hw <= bx1 + 1e-9;
  const preferLeft = x < b.x + b.w / 2;
  if (preferLeft && leftOk) return left;
  if (!preferLeft && rightOk) return right;
  if (leftOk) return left;
  if (rightOk) return right;
  return null;
};

const smallHazard = (t: Hazard['type']) => t === 'ember' || t === 'thorn';

// ---------------------------------------------------------------- step

const die = (c: Compiled, s: SimState) => {
  if (s.dead > 0 || s.done) return;
  s.dead = PHYS.respawnTicks;
  s.falls += 1;
  // where he fell: height on a classic climb, distance along the way on a journey
  s.fallYs.push(Math.round((c.legacy ? s.y : heroJ(c, s)) * 10) / 10);
  s.ev.push('fall');
};

const respawn = (c: Compiled, s: SimState) => {
  const lvl = c.level;
  s.x = s.checkpoint.x;
  s.y = s.checkpoint.y + 0.001;
  s.vx = 0;
  s.vy = 0;
  s.grounded = false;
  s.ground = -1;
  s.coyote = 0;
  s.buffer = 0;
  s.wall = 0;
  s.power = 'none';
  s.powerT = 0;
  s.scale = 1;
  s.knock = 0;
  s.strikes = [];
  if (lvl.dir === 'down') s.camY = s.checkpoint.y - VIEW_H * 0.6;
  else s.camY = Math.max(0, s.checkpoint.y - VIEW_H * 0.4);
  if (lvl.rising) s.doomY = Math.min(s.doomY, s.checkpoint.y - 8);
  if (lvl.boss) s.bossNext = s.tick + 90;
  s.bound = 0;
  s.bindT = 0;
  // back at the shrine: whole again, the air clear of spears
  s.hp = s.maxHp;
  s.inv = 0;
  s.felled = false;
  s.combo = 0;
  s.comboT = 0;
  s.shots = [];
  // duel bosses keep their wounds but restart their cycle; foes drop their stagger
  for (const e of c.enemies) {
    const f = s.foes[e.i];
    if (!f || f.down) continue;
    f.hit = 0;
    f.ast = 0;
    f.at = atkDelay(e);
    if (e.ar >= 0 && e.type !== 'boss') {
      f.x = e.x;
      f.kv = 0;
      f.face = -1;
    }
    if (e.type === 'boss') {
      f.st = 0;
      f.t = e.d.walk;
      f.combo = 0;
    }
  }
  // crumbled platforms come back on respawn so the route is always open
  for (let i = 0; i < s.platT.length; i++) s.platT[i] = 0;
  for (const a of c.arenas) if (!s.arenaClear[a.i]) for (const i of a.stairs) s.platT[i] = STAIR_DOWN;
  s.arena = -1;
  s.exit = -1;
  s.exitT = 0;
  s.walking = false;
  s.walkSeg = false;
  s.slide = 0;
  s.boost = 0;
  if (!c.legacy) {
    s.seg = s.cpSeg;
    placeCamera(c, s, true);
    const g = c.segs[s.seg];
    if (lvl.rising && g && g.k === 'climb') s.doomY = Math.min(s.doomY, s.checkpoint.y - 8);
  }
  s.ev.push('respawn');
};

const leap = (c: Compiled, s: SimState, dir: 0 | 1, fromWall: boolean) => {
  const lvl = c.level;
  let sx: number = dir === 0 ? -1 : 1;
  if (fromWall && !s.grounded && s.coyote <= 0) sx = -s.wall;
  let vy: number = PHYS.leapVy * (lvl.leapScale ?? 1);
  let vx: number = PHYS.leapVx;
  if (s.arena >= 0) {
    // on the fighting ground a tap is a low lunge along the floor
    vy = ARENA.lungeVy;
    vx = ARENA.lungeVx;
    s.ev.push('lunge');
  } else if (!c.legacy && c.segs[s.seg]?.k === 'dive') {
    // standing on a rock mid-plunge: a hop off its edge
    vy = DIVE.hopVy;
    vx = DIVE.hopVx;
  }
  if (s.power === 'grow') vx *= 0.8;
  if (s.power === 'shrink') vy *= 0.85;
  s.vx = sx * vx;
  s.vy = vy;
  s.facing = sx > 0 ? 1 : -1;
  const wasWall = fromWall && !s.grounded && s.coyote <= 0;
  s.grounded = false;
  s.ground = -1;
  s.coyote = 0;
  s.buffer = 0;
  s.wall = 0;
  s.ev.push(wasWall ? 'wallLeap' : 'leap');
};

const fireTrigger = (c: Compiled, s: SimState, t: Trigger) => {
  s.trig[t.i] = true;
  switch (t.event) {
    case 'drainShakti':
      s.powersOn = false;
      s.shakti = 0;
      if (s.power !== 'none') s.powerT = Math.min(s.powerT, PHYS.scaleAnim);
      s.ev.push('drain');
      break;
    case 'flicker':
      s.shakti = 0.35;
      s.ev.push('flicker');
      break;
    case 'fillShakti':
      s.powersOn = true;
      s.shakti = 1;
      s.ev.push('fill');
      break;
    case 'boon':
      s.powersOn = true;
      s.shakti = Math.min(1, s.shakti + 1 / 3);
      s.ev.push('boon');
      break;
    case 'thunder':
      s.ev.push('thunder');
      break;
    case 'elephant':
      s.ev.push('elephant');
      break;
  }
  void c;
};

const sealWorks = (c: Compiled, s: SimState, seal: Seal) => {
  if (seal.always) return true;
  if (c.level.shakti === 'flicker') return false;
  return s.powersOn;
};

/** Lane geometry for the Vajra boss / human strikes. */
export const laneOf = (lanes: number, x: number) => {
  const lw = VIEW_W / lanes;
  const i = Math.max(0, Math.min(lanes - 1, Math.floor(x / lw)));
  return { i, x0: i * lw, x1: (i + 1) * lw };
};

const bossStep = (c: Compiled, s: SimState) => {
  const b = c.level.boss;
  if (!b) return;
  if (s.dead > 0) return;
  const bind = c.level.bind;
  if (s.bound > 0 || (bind && s.bindT >= bind.every - bind.warn)) return;
  const inZone = s.y >= b.startY && s.y <= b.endY;
  if (!inZone) return;
  const col = c.segs[s.seg];
  if (!c.legacy && (!col || col.k !== 'climb')) return;
  const ox = c.legacy || !col ? 0 : col.x0;
  if (s.bossNext === 0) s.bossNext = s.tick + 60;
  if (s.tick < s.bossNext) return;
  const prog = (s.y - b.startY) / Math.max(1, b.endY - b.startY);
  const phase = prog < 0.34 ? 0 : prog < 0.67 ? 1 : 2;
  const interval = b.intervals[phase] ?? 80;
  // half the strikes aim at the climber's lane, the rest are random
  const aim = nextInt(s.rng, 2) === 0;
  const lane = aim ? laneOf(b.lanes, s.x - ox).i : nextInt(s.rng, b.lanes);
  const lw = VIEW_W / b.lanes;
  s.strikes.push({ x0: ox + lane * lw, x1: ox + (lane + 1) * lw, start: s.tick, telegraph: b.telegraph, dur: b.strike, human: false, src: -2 });
  // phase 3 sometimes doubles up on a far lane
  if (phase === 2 && nextInt(s.rng, 3) === 0) {
    const l2 = (lane + 2 + nextInt(s.rng, b.lanes - 3)) % b.lanes;
    s.strikes.push({ x0: ox + l2 * lw, x1: ox + (l2 + 1) * lw, start: s.tick, telegraph: b.telegraph, dur: b.strike, human: false, src: -2 });
  }
  s.ev.push('strikeWarn');
  s.bossNext = s.tick + interval;
};

export const HUMAN_STRIKE = { telegraph: 48, dur: 15, width: 1.5 } as const;
/** An ambush fires when the climber gets within this many wu (vertically) of it. */
export const AMBUSH_RANGE = 2.5;

const addHumanStrike = (c: Compiled, s: SimState, x: number, src: number) => {
  const hw = HUMAN_STRIKE.width / 2;
  const g = c.segs[s.seg];
  const lo = c.legacy || !g ? 0 : g.x0;
  const hi = c.legacy || !g ? VIEW_W : g.x1;
  const cx = Math.max(lo + hw, Math.min(hi - hw, x));
  if (!c.legacy && g && g.k === 'run') {
    // on a run the blow is a burst along the ground ahead: leap it
    s.strikes.push({ x0: cx - hw, x1: cx + hw, start: s.tick, telegraph: HUMAN_STRIKE.telegraph, dur: HUMAN_STRIKE.dur, human: true, src, y0: s.y - 2, y1: s.y + 1.1 });
  } else s.strikes.push({ x0: cx - hw, x1: cx + hw, start: s.tick, telegraph: HUMAN_STRIKE.telegraph, dur: HUMAN_STRIKE.dur, human: true, src });
  s.ev.push('strikeWarn');
};

// ---------------------------------------------------------------- gada combat

/** Hanuman is thrown back by a foe's blow (or a boss's guard). */
const hurt = (s: SimState, away: number, ev: SimEvent) => {
  s.vx = away * COMBAT.hurtVx;
  s.vy = Math.max(s.vy, COMBAT.hurtVy);
  s.grounded = false;
  s.ground = -1;
  s.coyote = 0;
  s.wall = 0;
  s.knock = COMBAT.hurtTicks;
  s.ev.push(ev);
};

/** Is Hanuman inside this duel boss's arena (the fight is on)? */
const inArena = (s: SimState, e: Enemy) => s.dead === 0 && s.y >= e.y - 0.3 && s.y <= e.y + e.d.reach;

/**
 * Hanuman's vitality runs out: he is felled. It counts as a fall (respawn at the last shrine),
 * and every boss he was fighting recovers half of the wounds he gave it.
 */
const fell = (c: Compiled, s: SimState) => {
  for (const e of c.enemies) {
    if (e.type !== 'boss') continue;
    const f = s.foes[e.i];
    if (!f || f.down || !inArena(s, e)) continue;
    const back = Math.floor((e.maxHp - f.hp + 1) / 2);
    f.hp += back;
    s.bossHp += back;
  }
  s.felled = true;
  s.ev.push('heroFelled');
  die(c, s);
};

/**
 * A blow lands on Hanuman: knock-back, `n` hit points, then 0.8 s of invulnerability.
 * Returns false when it glanced off (already invulnerable / gone).
 */
const damage = (c: Compiled, s: SimState, n: number, away: number) => {
  if (s.dead > 0 || s.done || s.inv > 0) return false;
  hurt(s, away, 'heroHit');
  s.hp -= n;
  s.inv = COMBAT.invTicks;
  if (s.hp <= 0) {
    s.hp = 0;
    fell(c, s);
  }
  return true;
};

/**
 * Walk him to the right automatically (taps are ignored): to x, or (x < 0) out of the current
 * segment into the next one.
 */
const startWalk = (c: Compiled, s: SimState, x: number, beat: number) => {
  s.walking = true;
  s.walkSeg = x < 0;
  const g = c.segs[s.seg];
  s.walkTo = x < 0 ? (g ? g.x1 : VIEW_W) + PHYS.hw + 0.05 : x;
  s.exitT = beat;
  s.buffer = 0;
  s.slide = 0;
  if (beat === 0) s.ev.push('walkStart');
};

/** Step into the next segment of the journey. */
const enterSeg = (c: Compiled, s: SimState, i: number) => {
  const g = c.segs[i];
  if (!g) return;
  s.seg = i;
  s.slide = 0;
  s.boost = 0;
  s.ev.push('segment');
  // a fresh chase: the doom starts below this climb
  if (c.level.rising && g.k === 'climb') s.doomY = g.y0 - 8;
};

/** The camera for the segment (and arena) he is in; snap: jump straight there. */
const placeCamera = (c: Compiled, s: SimState, snap: boolean) => {
  const g = c.segs[s.seg];
  if (!g) return;
  const a = s.arena >= 0 ? c.arenas[s.arena] : s.exit >= 0 ? c.arenas[s.exit] : undefined;
  let tx = g.x0;
  let ty: number;
  let k = snap ? 1 : 0.1;
  if (a) {
    tx = a.x0;
    ty = a.y - VIEW_H * 0.28;
  } else if (g.k === 'run') {
    const hi = g.x1 - VIEW_W > g.x0 ? g.x1 - VIEW_W : g.x0;
    tx = s.x - VIEW_W * 0.3;
    tx = tx < g.x0 ? g.x0 : tx > hi ? hi : tx;
    ty = s.y - VIEW_H * 0.36;
    if (!snap) k = 0.06;
  } else if (g.k === 'dive') {
    ty = s.y - VIEW_H * 0.62;
    if (!snap) k = 0.2;
  } else if (g.k === 'arena') {
    ty = g.y0 - VIEW_H * 0.28;
  } else {
    const target = s.y - VIEW_H * 0.4;
    ty = snap ? (target > g.y0 - 3 ? target : g.y0 - 3) : target > s.camY ? target : s.camY;
  }
  s.camX += (tx - s.camX) * (snap ? 1 : 0.12);
  s.camY += (ty - s.camY) * k;
};

/** The last foe of an arena is down: the gate opens, the stair rises, Hanuman walks out. */
const arenaCheck = (c: Compiled, s: SimState, ai: number) => {
  const a = c.arenas[ai];
  if (!a || s.arenaClear[ai] || a.foes.some((i) => !s.foes[i]?.down)) return;
  s.arenaClear[ai] = true;
  for (const i of a.stairs) s.platT[i] = 0;
  s.shots = s.shots.filter((q) => !a.foes.includes(q.src));
  s.ev.push('arenaClear');
  if (s.arena === ai) {
    s.arena = -1;
    s.exit = ai;
    startWalk(c, s, a.side ? -1 : a.x0 + VIEW_W - PHYS.hw, ARENA.beat);
  }
};

/** A foe takes `dmg` from the gada (or the shockwave). */
const wound = (c: Compiled, s: SimState, e: Enemy, f: Foe, dir: -1 | 1, dmg: number) => {
  const boss = e.type === 'boss';
  const wasEnraged = boss && f.hp * 2 <= e.maxHp;
  const dealt = Math.min(dmg, f.hp);
  f.hp -= dealt;
  if (boss) s.bossHp = Math.max(0, s.bossHp - dealt);
  f.hit = COMBAT.staggerTicks;
  f.dir = dir;
  f.kv = dir * COMBAT.foeKnock * (boss ? 0.5 : 1);
  if (f.ast === 1) {
    // a blow breaks a wind-up
    f.ast = 0;
    f.at = Math.floor((e.rate ?? FOE_ATK.rate) / 2);
  }
  if (f.hp > 0) {
    s.ev.push(boss ? 'bossHit' : 'enemyHit');
    if (boss && !wasEnraged && f.hp * 2 <= e.maxHp) s.ev.push('bossEnraged');
    return;
  }
  f.hp = 0;
  f.down = true;
  f.downTick = s.tick;
  s.defeated += 1;
  s.ev.push(boss ? 'bossDown' : 'enemyDown');
  if (e.ar >= 0) arenaCheck(c, s, e.ar);
  if (!boss) return;
  s.bossActive = c.enemies.some((q) => q.type === 'boss' && !s.foes[q.i]?.down);
  const src = -10 - e.i;
  s.strikes = s.strikes.filter((k) => k.src !== src);
  s.shots = s.shots.filter((q) => q.src !== e.i);
  if (!s.gateOpen && c.enemies.every((q) => q.type !== 'boss' || s.foes[q.i]?.down)) {
    s.gateOpen = true;
    s.ev.push('gateOpen');
  }
};

const smash = (c: Compiled, s: SimState, e: Enemy, f: Foe, dir: -1 | 1, dmg: number) => {
  const vital = s.maxHp > 0;
  // full rage: this blow is a shockwave smash (double damage, and it hits everything near)
  const shock = vital && s.rage >= COMBAT.rageMax;
  if (shock) {
    s.rage = 0;
    s.ev.push('rageSmash');
  }
  s.ev.push('smash');
  wound(c, s, e, f, dir, shock ? dmg * 2 : dmg);
  // rebound: a short hop up and back, ready for the next blow
  s.vy = COMBAT.bounceVy;
  s.vx = -dir * COMBAT.bounceVx;
  s.grounded = false;
  s.ground = -1;
  s.coyote = 0;
  s.wall = 0;
  s.facing = dir;
  if (!vital) return;
  // chained blows: x2, x3… each fills rage faster
  s.combo = s.comboT > 0 ? s.combo + 1 : 1;
  s.comboT = COMBAT.comboTicks;
  if (s.combo >= 2) s.ev.push('combo');
  if (!shock) {
    const was = s.rage;
    s.rage = Math.min(COMBAT.rageMax, s.rage + COMBAT.rageGain + COMBAT.comboGain * (s.combo - 1));
    if (was < COMBAT.rageMax && s.rage >= COMBAT.rageMax) s.ev.push('rageFull');
    return;
  }
  const cx = s.x;
  const cy = s.y + PHYS.h * 0.5;
  const R2 = COMBAT.shockR * COMBAT.shockR;
  for (const q of c.enemies) {
    if (q === e || !isCombatant(q)) continue;
    const g = s.foes[q.i];
    if (!g || g.down) continue;
    const p = foePos(q, g, s.tick);
    if (!p.active) continue;
    const z = foeSize(q);
    const dx = p.x - cx;
    const dy = p.y + z.h * 0.5 - cy;
    if (dx * dx + dy * dy > R2) continue;
    wound(c, s, q, g, dx < 0 ? -1 : 1, COMBAT.shockDmg);
  }
};

/** Hanuman touches a combatant while carrying the gada. */
const clash = (c: Compiled, s: SimState, e: Enemy, f: Foe, ex: number) => {
  if (f.hit > 0) return; // staggering: no double contact
  const sentry = e.type === 'guard' || e.type === 'rakshasa';
  if (sentry && s.power === 'shrink') return; // too small to be noticed
  const dir: -1 | 1 = s.x < ex ? 1 : -1;
  const air = !s.grounded;
  const boss = e.type === 'boss';
  if (e.type === 'croc') {
    // only a blow from above lands; anything else feeds the crocodile
    if (air && s.vy < 0) smash(c, s, e, f, dir, 1);
    else if (s.maxHp > 0) {
      // the jaws wound him (and he is thrown clear)
      if (s.inv > 0) return;
      f.hit = COMBAT.staggerTicks;
      damage(c, s, COMBAT.bossDmg, -dir);
    } else die(c, s);
    return;
  }
  if (s.power === 'grow') {
    smash(c, s, e, f, dir, boss ? 2 : f.hp);
    return;
  }
  if (air && (!boss || f.st === 3)) {
    smash(c, s, e, f, dir, 1);
    return;
  }
  if (boss && f.st === 3) return; // dazed: harmless while you stand beside it
  if (s.maxHp > 0 && s.inv > 0) return; // still reeling from the last blow: it passes through him
  // the foe lands a blow (or the boss parries): Hanuman is thrown back
  f.hit = COMBAT.staggerTicks;
  f.dir = dir;
  if (s.maxHp <= 0) {
    hurt(s, -dir, air ? 'block' : 'heroHit');
    return;
  }
  if (air) s.ev.push('block');
  const charging = boss && f.st === 2 && moveOf(e, f) === 'charge';
  damage(c, s, charging ? COMBAT.bossDmg : COMBAT.foeDmg, -dir);
};

/** Launch a thrown weapon from (x, y) to land on (tx, ty). Fire flies straight; the rest arc. */
const throwAt = (s: SimState, x: number, y: number, tx: number, ty: number, kind: 0 | 1 | 2, src: number) => {
  const dist = tx > x ? tx - x : x - tx;
  const n = Math.min(66, 30 + Math.round(dist * 4));
  const T = n * DT;
  const g = kind === 2 ? 0 : COMBAT.shotG;
  s.shots.push({ x, y, vx: (tx - x) / T, vy: (ty - y + 0.5 * g * T * T) / T, g, t: 0, life: n + 40, kind, src });
  s.ev.push('throw');
};

const moveOf = (e: Enemy, f: Foe) => e.d.moves[f.mv] ?? 'slam';

/** Wind up the boss's current move (telegraphs go up now; the blow lands when it ends). */
const windup = (s: SimState, e: Enemy, f: Foe) => {
  const d = e.d;
  const rage = f.hp * 2 <= e.maxHp;
  f.st = 1;
  f.t = rage ? Math.round(d.windup * 0.7) : d.windup;
  f.face = s.x < f.x ? -1 : 1;
  const mv = moveOf(e, f);
  if (mv === 'slam') {
    const hw = d.lane / 2;
    const cx = Math.max(e.bx0 + hw, Math.min(e.bx1 - hw, s.x));
    s.strikes.push({ x0: cx - hw, x1: cx + hw, start: s.tick, telegraph: f.t, dur: d.strike, human: false, src: -10 - e.i });
  } else if (mv === 'sweep') {
    // a low sweep from the boss across two lanes toward Hanuman: leap over it
    const x0 = f.face > 0 ? Math.max(e.bx0, f.x - 0.6) : Math.max(e.bx0, f.x - 5);
    const x1 = f.face > 0 ? Math.min(e.bx1, f.x + 5) : Math.min(e.bx1, f.x + 0.6);
    s.strikes.push({ x0, x1, start: s.tick, telegraph: f.t, dur: d.strike, human: false, src: -10 - e.i, y0: e.y - 0.3, y1: e.y + 0.7 });
  }
  s.ev.push('bossWindup');
};

const pickMove = (s: SimState, e: Enemy, f: Foe) => {
  const n = e.d.moves.length;
  f.mv = n > 1 ? nextInt(s.rng, n) : 0;
};

/** Boss duel cycle: walk → wind-up (telegraph) → attack → vulnerable (enraged: a 2-attack combo first). */
const duelStep = (s: SimState, e: Enemy, f: Foe) => {
  const d = e.d;
  const x1 = Math.max(e.bx0 + 0.9, Math.min(e.path?.[0] ?? e.x, e.path?.[1] ?? e.x));
  const x2 = Math.min(e.bx1 - 0.9, Math.max(e.path?.[0] ?? e.x, e.path?.[1] ?? e.x));
  if (f.kv !== 0) {
    f.x += f.kv * DT;
    f.kv *= 0.86;
    if (f.kv < 0.05 && f.kv > -0.05) f.kv = 0;
  }
  if (f.x < x1 - 0.6) f.x = x1 - 0.6;
  if (f.x > x2 + 0.6) f.x = x2 + 0.6;
  const live = inArena(s, e);
  const walk = () => {
    f.x += f.face * d.speed * DT;
    if (f.x <= x1) f.face = 1;
    else if (f.x >= x2) f.face = -1;
  };
  if (!live) {
    f.st = 0;
    f.t = d.walk;
    f.combo = 0;
    walk();
    return;
  }
  f.t -= 1;
  switch (f.st) {
    case 0:
      walk();
      if (f.t <= 0) {
        pickMove(s, e, f);
        windup(s, e, f);
      }
      break;
    case 1:
      if (f.t <= 0) {
        const mv = moveOf(e, f);
        f.st = 2;
        f.t = mv === 'charge' ? COMBAT.chargeTicks : d.strike;
        if (mv === 'throw') {
          const kind = SHOT_KIND[d.shot];
          const hx = f.x + f.face * 0.5;
          throwAt(s, hx, e.y + 2, s.x, s.y + 0.45, kind, e.i);
          // spears come in a pair: the second one leads him
          if (kind === 0) throwAt(s, hx, e.y + 1.7, Math.max(e.bx0 + 0.4, Math.min(e.bx1 - 0.4, s.x - f.face * 1.3)), s.y + 0.45, kind, e.i);
        }
        if (mv === 'charge') s.ev.push('bossCharge');
        s.ev.push('bossStrike');
      }
      break;
    case 2:
      if (moveOf(e, f) === 'charge') {
        f.x += f.face * COMBAT.chargeSpeed * DT;
        if (f.x < x1 - 0.6) f.x = x1 - 0.6;
        if (f.x > x2 + 0.6) f.x = x2 + 0.6;
      }
      if (f.t <= 0) {
        if (f.hp * 2 <= e.maxHp && f.combo === 0) {
          // enraged: straight into a second attack
          f.combo = 1;
          pickMove(s, e, f);
          windup(s, e, f);
          break;
        }
        f.combo = 0;
        f.st = 3;
        f.t = f.hp * 2 <= e.maxHp ? Math.round(d.vuln * 0.75) : d.vuln;
        s.ev.push('bossTired');
      }
      break;
    default:
      if (f.t <= 0) {
        f.st = 0;
        f.t = d.walk;
      }
      break;
  }
};

/** Ordinary rakshasas and guards: some hurl spears from range, some charge along their ledge. */
const foeAttack = (s: SimState, e: Enemy, f: Foe) => {
  const rate = e.rate ?? FOE_ATK.rate;
  if (f.hit > 0) return;
  const p = foePos(e, f, s.tick);
  const dx = s.x - p.x;
  const dy = s.y - e.y;
  if (f.ast === 0) {
    if (f.at > 0) {
      f.at -= 1;
      return;
    }
    if (s.dead > 0) return;
    const adx = dx < 0 ? -dx : dx;
    const ok = e.atk === 'throw' ? dy > -1.5 && dy < 5 && adx > 1.4 && adx < 7.5 : dy > -0.4 && dy < 1.6 && adx < 4;
    if (!ok) return;
    f.ast = 1;
    f.t = e.atk === 'throw' ? FOE_ATK.throwWindup : FOE_ATK.chargeWindup;
    f.face = dx < 0 ? -1 : 1;
    s.ev.push('foeWindup');
    return;
  }
  f.t -= 1;
  if (f.t > 0) return;
  if (f.ast === 1 && e.atk === 'throw') {
    if (s.dead === 0) throwAt(s, p.x + f.face * 0.3, e.y + 1.1, s.x, s.y + 0.45, 0, e.i);
    f.ast = 0;
    f.at = rate;
  } else if (f.ast === 1) {
    f.ast = 2;
    f.t = FOE_ATK.charge;
    f.kv = f.face * FOE_ATK.chargeV;
    s.ev.push('foeCharge');
  } else {
    f.ast = 0;
    f.at = rate;
  }
};

/**
 * An ordinary foe on an arena floor: idle until Hanuman steps onto its ground, then it comes at
 * him along the floor (a thrower keeps its distance and hurls spears, a charger rushes him).
 */
const arenaFoeStep = (s: SimState, e: Enemy, f: Foe) => {
  if (f.ast === 2) f.kv = f.face * ARENA.chargeV;
  if (f.kv !== 0) {
    f.x += f.kv * DT;
    f.kv *= 0.86;
    if (f.kv < 0.05 && f.kv > -0.05) f.kv = 0;
  }
  const lo = e.bx0 + 0.7;
  const hi = e.bx1 - 0.7;
  if (f.x < lo) f.x = lo;
  if (f.x > hi) f.x = hi;
  if (s.arena !== e.ar || s.dead > 0) return;
  if (e.atk && e.type !== 'croc') foeAttack(s, e, f);
  if (f.hit > 0 || f.ast !== 0) return;
  const dx = s.x - f.x;
  const adx = dx < 0 ? -dx : dx;
  const v = (e.type === 'croc' ? ARENA.crocV : ARENA.foeV) * DT;
  let dir = 0;
  if (e.atk === 'throw') {
    // keep a spear's throw away
    if (adx < 2.6) dir = dx < 0 ? 1 : -1;
    else if (adx > 5) dir = dx < 0 ? -1 : 1;
  } else if (adx > 0.3) dir = dx < 0 ? -1 : 1;
  f.face = dx < 0 ? -1 : 1;
  if (dir !== 0) f.x += dir * v;
  if (f.x < lo) f.x = lo;
  if (f.x > hi) f.x = hi;
};

const foesStep = (c: Compiled, s: SimState) => {
  let bossHp = 0;
  let active = false;
  for (const e of c.enemies) {
    if (e.type !== 'boss') continue;
    const f = s.foes[e.i];
    if (!f || f.down) continue;
    bossHp += f.hp;
    if (inArena(s, e)) active = true;
  }
  s.bossActive = active;
  const gada = c.level.gada === true;
  for (const e of c.enemies) {
    const f = s.foes[e.i];
    if (!f || f.down) continue;
    if (f.hit > 0) f.hit -= 1;
    if (e.type === 'boss') {
      duelStep(s, e, f);
      continue;
    }
    if (e.ar >= 0) {
      arenaFoeStep(s, e, f);
      continue;
    }
    if (gada && e.atk && (e.type === 'rakshasa' || e.type === 'guard')) foeAttack(s, e, f);
    if (f.kv !== 0 || f.kx !== 0) {
      f.kx += f.kv * DT;
      f.kv *= 0.86;
      if (f.kv < 0.05 && f.kv > -0.05) f.kv = 0;
      if (f.hit === 0 && f.ast !== 2) {
        f.kx *= 0.97;
        if (f.kx < 0.01 && f.kx > -0.01) f.kx = 0;
      }
    }
  }
};

/** Thrown weapons fly; one that meets Hanuman wounds him. */
const shotsStep = (c: Compiled, s: SimState) => {
  if (!s.shots.length) return;
  const hb = hitbox(s);
  const r = COMBAT.shotR;
  const keep: Shot[] = [];
  for (const q of s.shots) {
    q.t += 1;
    q.vy -= q.g * DT;
    q.x += q.vx * DT;
    q.y += q.vy * DT;
    if (q.t > q.life || q.x < s.x - 12 || q.x > s.x + 12) continue;
    if (s.dead === 0 && s.inv === 0 && overlap(hb.x0 + 0.08, hb.x1 - 0.08, hb.y0 + 0.08, hb.y1 - 0.05, q.x - r, q.x + r, q.y - r, q.y + r)) {
      s.ev.push('shotHit');
      damage(c, s, COMBAT.shotDmg, q.vx < 0 ? -1 : 1);
      continue;
    }
    keep.push(q);
  }
  s.shots = keep;
};

/** Day 26: the Brahmastra's coils. */
const bindStep = (c: Compiled, s: SimState) => {
  const b = c.level.bind;
  if (!b) return;
  if (s.bound > 0) {
    s.bound -= 1;
    if (s.bound === 0) {
      s.bindT = 0;
      s.ev.push('unbound');
      if (c.level.boss) s.bossNext = Math.max(s.bossNext, s.tick + 60);
    }
    return;
  }
  if (s.y < b.startY || s.y > b.endY) {
    s.bindT = 0;
    return;
  }
  s.bindT += 1;
  if (s.bindT === b.every - b.warn) s.ev.push('bindWarn');
  if (s.bindT >= b.every && s.grounded) {
    s.bound = b.hold;
    s.ev.push('bound');
    // the Brahmastra takes the place of the arrows: shots still aiming fade away
    s.strikes = s.strikes.filter((k) => k.src !== -2 || s.tick >= k.start + k.telegraph);
  }
};

const NO_FEED: Feed = { inputs: [], strikes: [], ambush: [] };

/** Advance one tick. Feed arrays must be sorted by tick (use makeFeed). */
export const step = (c: Compiled, s: SimState, feed: Feed = NO_FEED) => {
  const { inputs, strikes, ambush } = feed;
  s.ev = [];
  if (s.done) return;
  const lvl = c.level;
  const down = lvl.dir === 'down';

  // --- platform timers
  for (let i = 0; i < s.platT.length; i++) {
    const t = s.platT[i] ?? 0;
    if (t > 0) {
      s.platT[i] = t - 1;
      if (t - 1 === 0) {
        s.platT[i] = -PHYS.crumbleRespawn;
        s.ev.push('crumble');
        if (s.grounded && s.ground === i) {
          s.grounded = false;
          s.ground = -1;
          s.coyote = PHYS.coyote;
        }
      }
    } else if (t < 0) {
      s.platT[i] = t + 1;
    }
  }
  for (let i = 0; i < s.sealCd.length; i++) if ((s.sealCd[i] ?? 0) > 0) s.sealCd[i] = (s.sealCd[i] ?? 0) - 1;

  // --- inputs (consumed even while respawning so the log stays aligned)
  while (s.inputIdx < inputs.length) {
    const ie = inputs[s.inputIdx];
    if (!ie || ie[0] > s.tick) break;
    if (ie[0] === s.tick && s.dead === 0) {
      if (s.firstInput < 0) {
        s.firstInput = s.tick;
        s.ev.push('firstInput');
      }
      s.buffer = PHYS.buffer;
      s.bufferDir = ie[1];
    }
    s.inputIdx++;
  }
  while (s.strikeIdx < strikes.length) {
    const se = strikes[s.strikeIdx];
    if (!se || se[0] > s.tick) break;
    // a live strike's x is a lane across the climber's view (journeys: from the camera's left edge)
    if (se[0] === s.tick && s.dead === 0) addHumanStrike(c, s, c.legacy ? se[1] : s.camX + se[1], -1);
    s.strikeIdx++;
  }
  if (s.dead === 0) {
    for (let i = 0; i < ambush.length; i++) {
      const a = ambush[i];
      if (!a || s.ambFired[i]) continue;
      // journeys: a trap's y is its distance along the way, x its lane across the view
      const near = c.legacy ? (down ? s.y <= a.y + AMBUSH_RANGE : s.y >= a.y - AMBUSH_RANGE) : heroJ(c, s) >= a.y - AMBUSH_RANGE;
      if (near) {
        s.ambFired[i] = true;
        addHumanStrike(c, s, c.legacy ? a.x : trapPoint(c, a).x, i);
      }
    }
  }

  // --- strikes lifecycle
  if (s.strikes.length) {
    s.strikes = s.strikes.filter((k) => s.tick < k.start + k.telegraph + k.dur);
    for (const k of s.strikes) if (s.tick === k.start + k.telegraph) s.ev.push('strike');
  }

  // --- respawn countdown
  if (s.dead > 0) {
    s.dead -= 1;
    if (s.dead === 0) respawn(c, s);
    s.tick += 1;
    return;
  }

  // --- power timers & scale
  if (s.power !== 'none') {
    s.powerT -= 1;
    const target = s.power === 'grow' ? PHYS.growScale : PHYS.shrinkScale;
    const total = s.power === 'grow' ? PHYS.growTicks : PHYS.shrinkTicks;
    const inT = total - s.powerT;
    if (inT <= PHYS.scaleAnim) s.scale = 1 + (target - 1) * (inT / PHYS.scaleAnim);
    else if (s.powerT <= PHYS.scaleAnim) s.scale = 1 + (target - 1) * (s.powerT / PHYS.scaleAnim);
    else s.scale = target;
    if (s.powerT <= 0) {
      s.power = 'none';
      s.scale = 1;
      s.ev.push('powerEnd');
    }
  }

  // --- the Brahmastra (Day 26) holds off while he fights on an arena floor
  const fighting = s.arena >= 0 || s.walking;
  const mode: SegKind = c.legacy ? 'climb' : modeOf(c, s);
  if (lvl.bind && !fighting && mode === 'climb') bindStep(c, s);

  // --- walking out (a won arena, a summit, a landing): taps are ignored until he is through
  if (s.walking) {
    s.buffer = 0;
    if (s.exitT > 0) {
      s.exitT -= 1;
      if (s.exitT === 0) s.ev.push('walkStart');
    }
  }
  if (s.slide > 0) s.slide -= 1;

  if (mode === 'run' && s.buffer > 0 && s.knock === 0) {
    // --- RUN: right = jump (in the air: the high leap), left = slide (in the air: drop)
    if (s.bufferDir === 1) {
      if (s.grounded || s.coyote > 0) {
        s.vy = RUN.jumpVy;
        s.grounded = false;
        s.ground = -1;
        s.coyote = 0;
        s.boost = 1;
        s.slide = 0;
        s.buffer = 0;
        s.ev.push('leap');
      } else if (s.boost > 0) {
        s.vy = RUN.boostVy;
        s.boost = 0;
        s.buffer = 0;
        s.ev.push('highLeap');
      }
    } else {
      if (s.grounded) {
        s.slide = RUN.slideTicks;
        s.ev.push('slide');
      } else {
        s.vy = s.vy < RUN.dropVy ? s.vy : RUN.dropVy;
        s.boost = 0;
        s.ev.push('drop');
      }
      s.buffer = 0;
    }
  } else if (mode === 'dive' && !s.grounded && s.buffer > 0) {
    // --- DIVE: a tap pushes him toward that side
    s.vx = s.bufferDir === 1 ? DIVE.steer : -DIVE.steer;
    s.facing = s.bufferDir === 1 ? 1 : -1;
    s.buffer = 0;
    s.ev.push('steer');
  }

  // --- leap (a tap made while bound waits for the coils to loosen)
  const canLeap = (s.grounded || s.coyote > 0 || s.wall !== 0) && s.bound === 0;
  if (mode !== 'run' && s.buffer > 0 && canLeap && s.knock === 0) {
    leap(c, s, s.bufferDir, s.wall !== 0);
  }
  if (s.buffer > 0 && s.bound === 0) s.buffer -= 1;
  if (s.coyote > 0) s.coyote -= 1;
  if (s.knock > 0) s.knock -= 1;
  if (s.inv > 0) s.inv -= 1;
  if (s.comboT > 0) {
    s.comboT -= 1;
    if (s.comboT === 0) s.combo = 0;
  }

  // --- forces
  const gScale = (s.power === 'grow' ? 1.2 : 1) * (mode === 'dive' ? DIVE.g : 1);
  if (!s.grounded) {
    s.vy -= PHYS.gravity * gScale * DT;
    if (mode === 'dive') {
      s.vx *= DIVE.drag;
      if (s.vy < -DIVE.maxFall) s.vy = -DIVE.maxFall;
    }
    if (mode === 'run' && s.knock === 0) s.vx = RUN.v;
    const hb = hitbox(s);
    for (const w of c.winds) {
      if (overlap(hb.x0, hb.x1, hb.y0, hb.y1, w.x, w.x + w.w, w.y, w.y + w.h)) {
        s.vx += w.fx * DT;
        s.vy += w.fy * DT;
      }
    }
    if (s.vx > 8) s.vx = 8;
    if (s.vx < -8) s.vx = -8;
    if (s.vy < -PHYS.maxFall) s.vy = -PHYS.maxFall;
    if (s.wall !== 0 && s.vy < -PHYS.wallSlide) s.vy = -PHYS.wallSlide;
  }

  // carry by moving platform / ice slide
  let carryX = 0;
  let carryY = 0;
  if (s.grounded && s.ground >= 0) {
    const p = c.plats[s.ground];
    if (p && p.move) {
      const a = platPos(p, s.tick);
      const b = platPos(p, s.tick + 1);
      carryX = b.x - a.x;
      carryY = b.y - a.y;
    }
    if (p && p.type === 'ice') s.vx *= 0.975;
    else s.vx = 0;
    if (s.walking && s.exitT === 0) {
      s.vx = ARENA.walkV;
      s.facing = 1;
    } else if (mode === 'run' && s.knock === 0) {
      s.vx = RUN.v;
      s.facing = 1;
    }
  }

  // --- move X
  const prevY = s.y;
  s.x += s.vx * DT + carryX;
  // the walls of this stretch (a run, or a walk out of a segment, opens onto the next one)
  const sg = c.segs[s.seg];
  const nx1 = c.segs[s.seg + 1];
  const bx0 = c.legacy || !sg ? 0 : sg.x0;
  const bx1 = c.legacy || !sg ? VIEW_W : (sg.k === 'run' || s.walkSeg) && nx1 ? nx1.x1 : sg.x1;
  let hb = hitbox(s);
  if (hb.x0 < bx0) {
    s.x = bx0 + hb.hw;
    s.vx = 0;
  } else if (hb.x1 > bx1) {
    s.x = bx1 - hb.hw;
    s.vx = 0;
  }
  for (const b of c.blocks) {
    if (!blockSolid(s, b)) continue;
    hb = hitbox(s);
    if (!overlap(hb.x0, hb.x1, hb.y0 + 0.001, hb.y1, b.x, b.x + b.w, b.y, b.y + b.h)) continue;
    if (s.power === 'grow' && b.brittle) continue; // smashed below
    const nx = sidePush(s.x, hb.hw, b, bx0, bx1);
    if (nx === null) continue; // no room beside it (wall-to-wall lid): resolved vertically below
    s.x = nx;
    s.vx = 0;
  }

  // --- move Y
  s.y += s.vy * DT + carryY;
  hb = hitbox(s);
  const wasGrounded = s.grounded;
  if (s.grounded) {
    // stay attached?
    let ok = false;
    if (s.ground >= 0) {
      const p = c.plats[s.ground];
      if (p && platActive(s, p.i)) {
        const pp = platPos(p, s.tick + 1);
        if (hb.x1 > pp.x && hb.x0 < pp.x + p.w && Math.abs(s.y - pp.y) < 0.08) {
          s.y = pp.y;
          ok = true;
        }
      }
    } else if (s.ground <= -2) {
      const b = c.blocks[-s.ground - 2];
      if (b && blockSolid(s, b) && hb.x1 > b.x && hb.x0 < b.x + b.w && Math.abs(s.y - (b.y + b.h)) < 0.08) {
        s.y = b.y + b.h;
        ok = true;
      }
    } else if (s.ground === -1 && s.y <= 0.0001 && !down && c.legacy) {
      ok = true;
      s.y = 0;
    }
    if (!ok) {
      s.grounded = false;
      s.ground = -1;
      s.coyote = PHYS.coyote;
    } else {
      s.vy = 0;
    }
  }
  if (!s.grounded && s.vy <= 0) {
    // one-way platforms: land if we crossed the top this tick
    let best = -1;
    let bestTop = -1e9;
    for (const p of c.plats) {
      if (!platActive(s, p.i)) continue;
      const a = platPos(p, s.tick);
      const b = platPos(p, s.tick + 1);
      if (hb.x1 <= b.x || hb.x0 >= b.x + p.w) continue;
      if (prevY >= a.y - 0.001 && s.y <= b.y && b.y > bestTop) {
        best = p.i;
        bestTop = b.y;
      }
    }
    if (best >= 0) {
      s.y = bestTop;
      landOn(c, s, best);
    }
    // the ground of the world (start floor)
    if (!s.grounded && s.y <= 0 && !down && c.legacy) {
      s.y = 0;
      landOn(c, s, -1);
    }
  }
  // solid blocks vertically
  for (const b of c.blocks) {
    if (!blockSolid(s, b)) continue;
    hb = hitbox(s);
    if (!overlap(hb.x0 + 0.001, hb.x1 - 0.001, hb.y0, hb.y1, b.x, b.x + b.w, b.y, b.y + b.h)) continue;
    if (s.power === 'grow' && b.brittle) continue;
    if (s.vy <= 0 && prevY >= b.y + b.h - 0.05) {
      s.y = b.y + b.h;
      landOn(c, s, -(b.i + 2));
    } else if (s.vy > 0) {
      s.y = b.y - hb.h;
      s.vy = 0;
    } else {
      // embedded (e.g. after a scale change): pop out sideways if there is room,
      // otherwise below the block (never outside the level walls)
      const nx = sidePush(s.x, hb.hw, b, bx0, bx1);
      if (nx !== null) s.x = nx;
      else {
        s.y = b.y - hb.h;
        if (s.vy > 0) s.vy = 0;
      }
    }
  }
  if (!wasGrounded && s.grounded) {
    /* landing handled in landOn */
  }

  // --- wall contact (for wall-leap)
  s.wall = 0;
  if (!s.grounded) {
    hb = hitbox(s);
    if (hb.x0 <= bx0 + 0.02) s.wall = -1;
    else if (hb.x1 >= bx1 - 0.02) s.wall = 1;
    else {
      for (const b of c.blocks) {
        if (!blockSolid(s, b)) continue;
        if (hb.y1 <= b.y + 0.05 || hb.y0 >= b.y + b.h - 0.05) continue;
        if (Math.abs(hb.x0 - (b.x + b.w)) <= 0.02) s.wall = -1;
        else if (Math.abs(hb.x1 - b.x) <= 0.02) s.wall = 1;
      }
    }
  }

  // --- grow smashes brittle blocks
  if (s.power === 'grow') {
    hb = hitbox(s);
    for (const b of c.blocks) {
      if (!b.brittle || s.broken[b.i]) continue;
      if (overlap(hb.x0 - 0.15, hb.x1 + 0.15, hb.y0 - 0.15, hb.y1 + 0.15, b.x, b.x + b.w, b.y, b.y + b.h)) {
        s.broken[b.i] = true;
        s.ev.push('break');
      }
    }
  }

  hb = hitbox(s);
  if (s.y > s.peakY) s.peakY = s.y;

  // --- arenas: stepping onto an unwon fighting ground starts the fight; walking out ends it
  if (s.walking && s.exitT === 0 && s.x >= s.walkTo - 0.001) {
    s.walking = false;
    s.exit = -1;
    s.ev.push('walkEnd');
    if (s.walkSeg) {
      s.walkSeg = false;
      enterSeg(c, s, s.seg + 1);
    }
  }
  if (!c.legacy && !s.walking) {
    // the end of a stretch: run past its end; top out a climb; land at the foot of a dive
    const g = c.segs[s.seg];
    if (g && c.segs[s.seg + 1]) {
      if (g.k === 'run' && hitbox(s).x0 >= g.x1 - 1e-9) enterSeg(c, s, s.seg + 1);
      else if (g.k === 'climb' && s.grounded && s.y >= g.y1 - 0.05) startWalk(c, s, -1, 10);
      else if (g.k === 'dive' && s.grounded && s.y <= g.y0 + 0.05) startWalk(c, s, -1, 10);
    }
  }
  if (!s.walking) {
    let ai = -1;
    for (const a of c.arenas) if (!s.arenaClear[a.i] && s.y >= a.y - 0.05 && s.y < a.y + a.h && s.x >= a.x0 && s.x <= a.x0 + VIEW_W) ai = a.i;
    if (ai >= 0 && s.arena !== ai) {
      s.ev.push('arenaEnter');
      // the lane-strikes and the coils hold off on the fighting ground
      s.strikes = s.strikes.filter((k) => k.src !== -2);
      s.bindT = 0;
    }
    s.arena = ai;
  }

  // --- pickups
  for (let i = 0; i < c.motes.length; i++) {
    if (s.motes[i]) continue;
    const m = c.motes[i];
    if (!m) continue;
    if (overlap(hb.x0, hb.x1, hb.y0, hb.y1, m.x - 0.3, m.x + 0.3, m.y - 0.3, m.y + 0.3)) {
      s.motes[i] = true;
      s.moteCount += 1;
      s.ev.push('mote');
    }
  }
  for (let i = 0; i < c.shrines.length; i++) {
    const sh = c.shrines[i];
    if (!sh || i <= s.shrine) continue;
    // touching the shrine, or standing on any ledge at/past its height, lights it —
    // so an off-route checkpoint can never be missed
    const passed = s.grounded && (c.legacy ? (down ? s.y <= sh.y + 0.05 : s.y >= sh.y - 0.05) : heroJ(c, s) >= sh.j - 0.05);
    if (passed || overlap(hb.x0, hb.x1, hb.y0, hb.y1, sh.x - 0.5, sh.x + 0.5, sh.y, sh.y + 1.4)) {
      s.shrine = i;
      s.checkpoint = { x: sh.x, y: sh.y };
      s.cpSeg = c.legacy ? 0 : segAt(c, sh.x, sh.y).i;
      s.ev.push('shrine');
      // a shrine restores him whole
      if (s.hp < s.maxHp) {
        s.hp = s.maxHp;
        s.ev.push('heal');
      }
    }
  }
  for (const seal of c.seals) {
    if ((s.sealCd[seal.i] ?? 0) > 0) continue;
    if (!overlap(hb.x0, hb.x1, hb.y0, hb.y1, seal.x - 0.55, seal.x + 0.55, seal.y - 0.55, seal.y + 0.55)) continue;
    // the flicker of old strength (Day 7) answers only once
    s.sealCd[seal.i] = seal.always && c.level.shakti === 'flicker' ? 1e9 : 90;
    if (!sealWorks(c, s, seal)) {
      s.ev.push('sealDull');
      continue;
    }
    if (seal.power === 'grow') {
      s.power = 'grow';
      s.powerT = PHYS.growTicks;
      s.ev.push('grow');
    } else {
      s.power = 'shrink';
      s.powerT = PHYS.shrinkTicks;
      s.ev.push('shrink');
    }
  }
  const hj = c.legacy ? 0 : heroJ(c, s);
  for (const t of c.triggers) {
    if (s.trig[t.i]) continue;
    if (c.legacy ? (!down && s.y >= t.y) || (down && s.y <= t.y) : hj >= t.y) fireTrigger(c, s, t);
  }

  // --- hazards
  for (const hz of c.hazards) {
    if (!hazardOn(hz, s.tick)) continue;
    if (s.power === 'grow' && smallHazard(hz.type)) continue;
    if (s.power === 'shrink' && hz.type === 'lamp') continue;
    const b = hazardBox(hz, s.tick);
    // forgiving hitbox (shrunk by 15%)
    const sx = (hb.x1 - hb.x0) * 0.15;
    const sy = (hb.y1 - hb.y0) * 0.15;
    if (overlap(hb.x0 + sx, hb.x1 - sx, hb.y0 + sy * 0.5, hb.y1 - sy, b.x0, b.x1, b.y0, b.y1)) {
      die(c, s);
      break;
    }
  }
  foesStep(c, s);
  shotsStep(c, s);
  hb = hitbox(s);
  const gada = lvl.gada === true;
  for (const e of c.enemies) {
    if (s.dead) break;
    const f = s.foes[e.i];
    if (f && f.down) continue;
    // arena foes only meet him on their own ground (not as he leaps up through the floor)
    if (e.ar >= 0 && s.arena !== e.ar) continue;
    const p = foePos(e, f, s.tick);
    if (!p.active) continue;
    const z = foeSize(e);
    const r = z.r;
    const ey0 = z.feet ? p.y : p.y - r;
    const ey1 = z.feet ? p.y + z.h : p.y + r;
    if (!overlap(hb.x0 + 0.08, hb.x1 - 0.08, hb.y0 + 0.08, hb.y1 - 0.1, p.x - r, p.x + r, ey0, ey1)) continue;
    if (gada && f && isCombatant(e)) {
      clash(c, s, e, f, p.x);
      hb = hitbox(s);
    } else if (e.type === 'bird') {
      if (s.power === 'grow' || s.knock > 0) continue;
      const dir = s.x < p.x ? -1 : 1;
      s.vx = dir * 6;
      s.vy = Math.max(s.vy, 2);
      s.grounded = false;
      s.ground = -1;
      s.knock = PHYS.knockTicks;
      s.ev.push('knock');
    } else if (e.type === 'boulder' && s.power === 'grow') {
      s.ev.push('break');
    } else if ((e.type === 'guard' || e.type === 'rakshasa') && s.power === 'shrink') {
      // too small to be noticed
    } else if ((e.type === 'guard' || e.type === 'rakshasa') && s.power === 'grow') {
      s.ev.push('knock');
    } else {
      die(c, s);
    }
  }
  if (!s.dead) {
    for (const k of s.strikes) {
      const t0 = k.start + k.telegraph;
      if (s.tick < t0 || s.tick >= t0 + k.dur) continue;
      if (!(hb.x1 - 0.1 > k.x0 && hb.x0 + 0.1 < k.x1)) continue;
      if (k.y1 !== undefined && (hb.y0 >= k.y1 || hb.y1 <= (k.y0 ?? -1e9))) continue;
      if (s.maxHp > 0 && !k.human) {
        // a boss's blow: it wounds rather than kills (and glances off while he reels)
        if (s.inv > 0) continue;
        damage(c, s, COMBAT.bossDmg, s.x < (k.x0 + k.x1) / 2 ? -1 : 1);
        break;
      }
      if (k.src >= 0) s.ambushHits.push(k.src);
      die(c, s);
      break;
    }
  }

  // --- boss
  if (s.arena < 0 && !s.walking) bossStep(c, s);

  // --- goal
  const g = c.goal;
  if (!s.dead && s.gateOpen && overlap(hb.x0, hb.x1, hb.y0, hb.y1, g.x, g.x + g.w, g.y, g.y + g.h)) {
    s.done = true;
    s.finishTick = s.tick;
    if (s.firstInput < 0) s.firstInput = 0;
    s.ev.push('finish');
  }

  // --- camera & falling out
  if (!s.done && !c.legacy) {
    placeCamera(c, s, false);
    const g = c.segs[s.seg];
    if (g && !s.dead) {
      if (g.k === 'climb' && s.arena < 0 && !s.walking && s.y < s.camY - 2 && !s.grounded) die(c, s);
      else if ((g.k === 'run' || g.k === 'arena') && s.y < g.y0 - RUN.fallBelow) die(c, s);
      else if (g.k === 'dive' && s.y < g.y0 - 3) die(c, s);
    }
    if (lvl.rising && s.tick >= lvl.rising.delayTicks && g && g.k === 'climb' && s.arena < 0 && !s.walking) {
      s.doomY += lvl.rising.speed * DT;
      if (s.y < s.doomY) die(c, s);
    }
  } else if (!s.done) {
    if (down) {
      const target = s.y - VIEW_H * 0.6;
      if (target < s.camY) s.camY += (target - s.camY) * 0.12;
      if (s.y > s.camY + VIEW_H + 3) s.camY += (s.y - VIEW_H * 0.5 - s.camY) * 0.12;
      if (s.y < 0) die(c, s);
    } else if (s.arena >= 0 || s.exit >= 0) {
      // the fighting ground holds the view still
      const a = c.arenas[s.arena >= 0 ? s.arena : s.exit];
      if (a) s.camY += (a.y - VIEW_H * 0.28 - s.camY) * 0.1;
    } else {
      const target = s.y - VIEW_H * 0.4;
      if (target > s.camY) s.camY += (target - s.camY) * 0.1;
      if (s.y < s.camY - 2 && !s.grounded) die(c, s);
    }
    if (lvl.rising && s.tick >= lvl.rising.delayTicks && s.arena < 0 && !s.walking) {
      s.doomY += lvl.rising.speed * DT;
      if (s.y < s.doomY) die(c, s);
    }
  }

  s.tick += 1;
};

const landOn = (c: Compiled, s: SimState, ground: number) => {
  const impact = -s.vy;
  s.grounded = true;
  s.ground = ground;
  s.wall = 0;
  s.vy = 0;
  const p = ground >= 0 ? c.plats[ground] : undefined;
  if (!(p && p.type === 'ice')) s.vx = 0;
  if (p) {
    const t = p.type ?? 'solid';
    if ((t === 'crumble' || t === 'dissolve') && (s.platT[p.i] ?? 0) === 0) {
      s.platT[p.i] = t === 'crumble' ? PHYS.crumbleDelay : PHYS.dissolveDelay;
    }
  }
  s.ev.push(impact > 14 || s.power === 'grow' ? 'bigLand' : 'land');
};

// ---------------------------------------------------------------- full run

export const sortInputs = (inputs: readonly InputEvent[]): InputEvent[] =>
  inputs.slice().sort((a, b) => a[0] - b[0]);

/** Re-simulate a whole run; used by the server for anti-cheat and by tests. */
export const simulate = (level: Level, run: RunInput, maxTicks: number = PHYS.maxTicks): RunResult & { state: SimState } => {
  const c = compile(level);
  const s = initState(c);
  const feed = makeFeed(run);
  const inputs = feed.inputs;
  while (!s.done && s.tick < maxTicks) {
    step(c, s, feed);
    // stop early once the log is exhausted and we're idle for a long time
    if (s.inputIdx >= inputs.length && s.grounded && s.tick > (inputs[inputs.length - 1]?.[0] ?? 0) + 600) break;
  }
  return {
    finished: s.done,
    finishTick: s.finishTick,
    ticks: s.done ? s.finishTick - Math.max(0, s.firstInput) : -1,
    falls: s.falls,
    motes: s.moteCount,
    fallYs: s.fallYs,
    ambushHits: s.ambushHits,
    state: s,
  };
};

export const formatTime = (ticks: number): string => {
  const cs = Math.round((ticks * 100) / TICK_HZ);
  const m = Math.floor(cs / 6000);
  const sec = Math.floor((cs % 6000) / 100);
  const c2 = cs % 100;
  return `${m}:${sec.toString().padStart(2, '0')}.${c2.toString().padStart(2, '0')}`;
};

export const ticksToMs = (ticks: number) => Math.round((ticks * 1000) / TICK_HZ);
