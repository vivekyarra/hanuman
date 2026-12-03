// Level + run data shared by client, server and tools.
// World units (wu): level width = 9 wu. y grows UPWARD. Positions are bottom-left
// for rectangles; x/y of point items are their centers.

export type PlatType = 'solid' | 'cloud' | 'dissolve' | 'crumble' | 'moving' | 'ice' | 'branch';

export type Move = { dx: number; dy: number; period: number; phase?: number };

/** lamp = sweeping lamp-light cone: a SHRUNK Hanuman is hidden from it */
export type HazardType = 'spike' | 'thorn' | 'fire' | 'ember' | 'lightning' | 'lamp' | 'arrow';

export type Tile =
  | { k: 'plat'; x: number; y: number; w: number; type?: PlatType; move?: Move }
  /** gate = a boss barrier: solid until every 'boss' enemy of the level is defeated */
  | { k: 'block'; x: number; y: number; w: number; h: number; type: 'stone' | 'brittle' | 'storm' | 'gate' }
  | {
      k: 'hazard';
      x: number;
      y: number;
      w: number;
      h: number;
      type: HazardType;
      blink?: { on: number; off: number; phase?: number };
      move?: Move;
    }
  | { k: 'mote'; x: number; y: number }
  | { k: 'shrine'; x: number; y: number }
  | { k: 'wind'; x: number; y: number; w: number; h: number; fx: number; fy: number }
  | {
      k: 'enemy';
      x: number;
      y: number;
      type: EnemyType;
      /** bird/guard/rakshasa/croc: patrol range [x1, x2]; boss: arena range [x1, x2]; boulder: [fallDistance] */
      path?: number[];
      period?: number;
      phase?: number;
      /** gada combat: hits to defeat (rakshasa 1–3, boss 5–8; default by type) */
      hp?: number;
      /** shown on the boss HP bar / title card (bosses and named elites) */
      name?: string;
      /** painted look (render only) */
      look?: FoeLook;
      /** boss duel timings (ticks) — see DUEL defaults in the engine */
      duel?: Partial<DuelDef>;
      /** rakshasa/guard on gada days: hurls spears from range, or charges along its ledge */
      atk?: 'throw' | 'charge';
      /** ticks between that foe's attacks (default 150) */
      rate?: number;
      /** boulder: rolls left along the ground at this speed (wu/s) instead of falling */
      roll?: number;
    }
  /**
   * Gada days: a flat fighting ground across the whole width. Floor at y, a ceiling h above it.
   * Every combatant standing on y fights here; when the last one falls the gate on the right
   * opens, Hanuman walks out to the right and a stair takes the climb on upward. x: its left
   * edge (default 0). side: an arena segment on open ground (no ceiling); he walks out at floor
   * level into the next segment.
   */
  | { k: 'arena'; x?: number; y: number; h: number; side?: boolean }
  | { k: 'gap'; x: number; y: number; w: number; h: number }
  | { k: 'seal'; x: number; y: number; power: 'grow' | 'shrink'; always?: boolean }
  | { k: 'trigger'; y: number; event: TriggerEvent }
  | { k: 'goal'; x: number; y: number; w: number; h: number }
  | { k: 'hint'; x: number; y: number; text: string }
  | { k: 'bubble'; y: number; who: string; text: string }
  | { k: 'deco'; x: number; y: number; kind: string; s?: number };

/**
 * bird/boulder: as always. guard: deadly sentry (without the gada) / smashable (with it).
 * rakshasa: a gada-days foot soldier with hp. boss: a duel foe with hp, telegraphed lane
 * attacks and a vulnerable window; defeating it opens 'gate' blocks and unlocks the goal.
 * croc: lurks in a lake, surfaces periodically (lethal unless smashed from above).
 */
export type EnemyType = 'bird' | 'guard' | 'boulder' | 'rakshasa' | 'boss' | 'croc';

export type FoeLook = 'guard' | 'rakshasa' | 'jambumali' | 'lankini' | 'akshaya' | 'kalanemi' | 'croc';

/** A boss attack: lane slam, low sweep across two lanes (leap over it), thrown weapon, charge. */
export type DuelMove = 'slam' | 'sweep' | 'throw' | 'charge';

/** What a thrown attack looks like (the sim treats them alike; fire flies straight). */
export type ShotKind = 'spear' | 'trident' | 'fire';

/**
 * Boss duel cycle: walk → wind-up (telegraph) → attack → vulnerable → walk. Below half hp the
 * boss is enraged: faster wind-ups and a two-attack combo before it tires.
 */
export type DuelDef = {
  walk: number;
  windup: number;
  strike: number;
  vuln: number;
  /** strike lane width (wu), aimed at Hanuman when the wind-up starts */
  lane: number;
  /** walk speed (wu/s) */
  speed: number;
  /** the duel is live while Hanuman is within [y - 0.3, y + reach] */
  reach: number;
  /** attack patterns, picked at random each cycle */
  moves: DuelMove[];
  /** the thrown weapon */
  shot: ShotKind;
};

export type TriggerEvent = 'drainShakti' | 'flicker' | 'thunder' | 'elephant' | 'boon' | 'fillShakti';

export type Theme = 'sky' | 'storm' | 'wind' | 'forest' | 'rock' | 'shore' | 'ocean' | 'lanka' | 'himalaya';

export type BossDef = {
  /** visual flavour only — all kinds use the telegraphed lane-strike pattern */
  kind: 'vajra' | 'lankini' | 'indrajit' | 'serpent' | 'shadow';
  /** number of vertical lanes across the 9 wu width */
  lanes: number;
  startY: number;
  endY: number;
  /** ticks between strikes for phases 1..3 (phase by progress through [startY,endY]) */
  intervals: [number, number, number];
  telegraph: number;
  strike: number;
};

/**
 * A stretch of the journey with its own camera and one-thumb controls.
 *  climb: leap up a 9 wu column (the classic chapter).
 *  run:   auto-run to the right; right tap jumps (again in the air: a high leap), left tap slides
 *         (in the air: drops fast).
 *  dive:  plunge down a 9 wu column, taps steer left / right; land on the target at the bottom.
 *  arena: a flat fighting ground (see the 'arena' tile with side: true).
 * x0..x1 × y0..y1 is the world rectangle; j0..j1 the journey distance it covers (progress, traps,
 * triggers and bubbles are measured in journey distance).
 */
export type SegKind = 'climb' | 'run' | 'dive' | 'arena';
export type Segment = { k: SegKind; x0: number; x1: number; y0: number; y1: number; j0: number; j1: number };

export type ShaktiMode = 'half' | 'full' | 'empty' | 'drain' | 'flicker';

export type Level = {
  day: number;
  title: string;
  width: 9;
  height: number;
  theme: Theme;
  dir?: 'up' | 'down';
  start: { x: number; y: number };
  rising?: { speed: number; delayTicks: number; kind: 'flood' | 'dark' | 'fire' };
  boss?: BossDef;
  tiles: Tile[];
  parTimeSec: number;
  shakti: ShaktiMode;
  /** multiplier on leap vy (Day 7 carrying the princes: heavier) */
  leapScale?: number;
  /** the journey's segments in order (absent: one climb segment, the whole level) */
  segments?: Segment[];
  /** Hanuman carries the gada (Days 18+): leaping into foes smashes them */
  gada?: boolean;
  /**
   * Day 26: the Brahmastra's coils. In [startY, endY], every `every` ticks the coils
   * glow (`warn` ticks before) and then bind Hanuman as soon as he stands on a ledge:
   * he cannot leap for `hold` ticks (a tap made while bound fires when they loosen).
   */
  bind?: { startY: number; endY: number; every: number; warn: number; hold: number };
  /** extra feature flags for rendering */
  dark?: boolean;
  /** heat shimmer: platforms periodically fade out visually (still solid) */
  shimmer?: boolean;
  /** Lanka Burns: every roof touched catches fire (visual) */
  burnRoofs?: boolean;
  /** Day 18: Hanuman visibly grows bigger with each ledge (visual) */
  growPerLedge?: boolean;
  /** collectible look: sun-motes by default */
  moteKind?: 'sun' | 'ornament' | 'herb' | 'lotus' | 'ember';
  /** child (days 1–4) or adult with crown; default by day */
  heroForm?: 'child' | 'adult' | 'mace';
  /** music mood for the synth */
  mood?: 'dawn' | 'tension' | 'boss' | 'quiet' | 'rise' | 'triumph' | 'night';
  /** story panel lines */
  pre: string[];
  post: string[];
  /** end-of-level speech choice (Day 6) */
  choice?: { prompt: string; options: string[]; correct: number };
};

/** One tap: [tick, 0=left | 1=right]. */
export type InputEvent = [number, 0 | 1];

/** Human (invader) strike applied to the run: [tick when telegraph starts, lane center x]. */
export type StrikeEvent = [number, number];

/** Async "Set an Ambush" trap: when the climber nears height y, a strike telegraphs at lane x. */
export type AmbushTrap = { y: number; x: number; by: string };

export type RunInput = {
  inputs: InputEvent[];
  strikes?: StrikeEvent[];
  ambush?: AmbushTrap[];
};

export type RunResult = {
  finished: boolean;
  finishTick: number;
  /** ticks from first input to goal */
  ticks: number;
  falls: number;
  motes: number;
  fallYs: number[];
  /** indices of ambush traps that caused a fall */
  ambushHits: number[];
};
