// Level + run data shared by client, server and tools.
// World units (wu): level width = 9 wu. y grows UPWARD. Positions are bottom-left
// for rectangles; x/y of point items are their centers.

export type PlatType = 'solid' | 'cloud' | 'dissolve' | 'crumble' | 'moving' | 'ice' | 'branch';

export type Move = { dx: number; dy: number; period: number; phase?: number };

/** lamp = sweeping lamp-light cone: a SHRUNK Hanuman is hidden from it */
export type HazardType = 'spike' | 'thorn' | 'fire' | 'ember' | 'lightning' | 'lamp' | 'arrow';

export type Tile =
  | { k: 'plat'; x: number; y: number; w: number; type?: PlatType; move?: Move }
  | { k: 'block'; x: number; y: number; w: number; h: number; type: 'stone' | 'brittle' | 'storm' }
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
      type: 'bird' | 'guard' | 'boulder';
      /** bird/guard: patrol range [x1, x2]; boulder: [fallDistance] */
      path?: number[];
      period?: number;
      phase?: number;
    }
  | { k: 'gap'; x: number; y: number; w: number; h: number }
  | { k: 'seal'; x: number; y: number; power: 'grow' | 'shrink'; always?: boolean }
  | { k: 'trigger'; y: number; event: TriggerEvent }
  | { k: 'goal'; x: number; y: number; w: number; h: number }
  | { k: 'hint'; x: number; y: number; text: string }
  | { k: 'bubble'; y: number; who: string; text: string }
  | { k: 'deco'; x: number; y: number; kind: string; s?: number };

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
