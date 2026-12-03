import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 23 — Lankini. Guardian of the gate on Lanka's walls: wall-leap chimney, lane-strike ramparts, then a gada duel at the gate.

const t: Tile[] = [
  // ---- 1. The outer wall (0-12): golden ramparts, solid stone
  { k: 'plat', x: 3, y: 2.2, w: 3.6 },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'plat', x: 0.6, y: 4.6, w: 3.4 },
  { k: 'plat', x: 4.8, y: 7, w: 3.4 },
  { k: 'mote', x: 6.4, y: 8 },
  { k: 'plat', x: 0.6, y: 9.4, w: 3.6 },
  { k: 'plat', x: 4.6, y: 11.8, w: 3.6 },
  { k: 'shrine', x: 6.4, y: 11.8 },

  // ---- 2. The watch-tower chimney (12-28): leap wall to wall
  { k: 'plat', x: 3.2, y: 14.2, w: 2.6 },
  { k: 'hint', x: 4.5, y: 16, text: 'Leap off the walls' },
  { k: 'block', x: 0, y: 13.6, w: 3.2, h: 14, type: 'stone' },
  { k: 'block', x: 5.8, y: 13.6, w: 3.2, h: 14, type: 'stone' },
  { k: 'mote', x: 4.5, y: 18.2 },
  { k: 'mote', x: 4.5, y: 23.2 },
  { k: 'mote', x: 4.5, y: 13 },
  { k: 'shrine', x: 1.6, y: 27.6 },

  // ---- 3. Lankini's ramparts (28-78): the guardian strikes in lanes
  { k: 'bubble', y: 30, who: 'Lankini', text: 'Who dares enter Lanka?' },
  { k: 'plat', x: 3.4, y: 29.6, w: 2.4 },
  { k: 'hint', x: 4.5, y: 31.8, text: 'Mind the glow' },
  { k: 'plat', x: 0.6, y: 32, w: 4.4 },
  { k: 'plat', x: 4.4, y: 34.4, w: 4.4, type: 'crumble' },
  { k: 'mote', x: 7.6, y: 35.4 },
  { k: 'plat', x: 0.4, y: 36.8, w: 4.4 },
  { k: 'mote', x: 1.6, y: 37.8 },
  { k: 'plat', x: 4.6, y: 39.2, w: 4.4 },
  { k: 'mote', x: 8, y: 40.2 },
  { k: 'plat', x: 0.4, y: 41.6, w: 4.4, type: 'dissolve' },
  { k: 'mote', x: 1.2, y: 42.6 },
  { k: 'plat', x: 4.6, y: 44, w: 4.4 },
  { k: 'shrine', x: 6.8, y: 44 },
  { k: 'plat', x: 0.4, y: 46.4, w: 4.4, type: 'crumble' },
  { k: 'enemy', x: 4.5, y: 50.2, type: 'bird', path: [1, 8], period: 280 },
  { k: 'plat', x: 4.6, y: 48.8, w: 4.4 },
  { k: 'mote', x: 6, y: 49.8 },
  { k: 'plat', x: 0.4, y: 51.2, w: 4.4 },
  { k: 'mote', x: 1.6, y: 52.2 },
  { k: 'plat', x: 4.2, y: 53.6, w: 3.6, type: 'moving', move: { dx: 1.6, dy: 0, period: 190 } },
  { k: 'plat', x: 0.6, y: 56, w: 4 },
  { k: 'mote', x: 2.4, y: 57 },
  { k: 'plat', x: 4.6, y: 58.4, w: 4.4, type: 'dissolve' },
  { k: 'plat', x: 0.4, y: 60.8, w: 4.4 },
  { k: 'shrine', x: 2.6, y: 60.8 },
  { k: 'plat', x: 4.6, y: 63.2, w: 4.4, type: 'crumble' },
  { k: 'mote', x: 7, y: 64.2 },
  { k: 'plat', x: 0.4, y: 65.6, w: 4.4 },
  { k: 'mote', x: 1.6, y: 66.6 },
  { k: 'plat', x: 4.6, y: 68, w: 4.4 },
  { k: 'mote', x: 7.4, y: 69 },

  // ---- 4. The golden gate (78-110): a final stair, the guardian falls silent
  { k: 'plat', x: 0.6, y: 70.4, w: 3.6 },
  { k: 'shrine', x: 2.4, y: 70.4 },
  { k: 'mote', x: 2.4, y: 71.4 },
  { k: 'plat', x: 4.8, y: 72.8, w: 3.6 },

  // ---- 4b. The inner tower (torchlit chimney): wall-leap past blinking torches
  { k: 'plat', x: 3.2, y: 75.2, w: 2.6 },
  { k: 'hint', x: 4.5, y: 77, text: 'Time the torches' },
  { k: 'block', x: 0, y: 74.6, w: 3.2, h: 14, type: 'stone' },
  { k: 'block', x: 5.8, y: 74.6, w: 3.2, h: 14, type: 'stone' },
  { k: 'hazard', x: 3.2, y: 79.8, w: 0.7, h: 1.2, type: 'fire', blink: { on: 70, off: 70, phase: 0 } },
  { k: 'hazard', x: 5.1, y: 83.6, w: 0.7, h: 1.2, type: 'fire', blink: { on: 70, off: 70, phase: 70 } },
  { k: 'mote', x: 4.5, y: 78.2 },
  { k: 'mote', x: 4.5, y: 81.7 },
  { k: 'mote', x: 4.5, y: 86.2 },
  { k: 'shrine', x: 7.4, y: 88.6 },
  { k: 'plat', x: 3.4, y: 91, w: 3.2 },
  { k: 'plat', x: 1, y: 93.4, w: 3.4 },
  { k: 'mote', x: 2.4, y: 94.4 },

  // ---- 5. The golden gate (96-104): Lankini herself bars the way. Dodge her mace, strike when she staggers.
  { k: 'shrine', x: 2.6, y: 93.4 },
  { k: 'plat', x: 3, y: 100.6, w: 3 },
  { k: 'mote', x: 4.5, y: 101.6 },
  { k: 'plat', x: 1.4, y: 103, w: 3.4 },
  { k: 'plat', x: 4, y: 105.4, w: 3.8 },
  { k: 'plat', x: 1.6, y: 107.8, w: 4 },
  { k: 'mote', x: 3.4, y: 108.8 },
  { k: 'goal', x: 1.5, y: 109.2, w: 6, h: 3 },
];

const base: Level = {
  day: 23,
  title: 'Lankini',
  width: 9,
  height: 112,
  theme: 'lanka',
  start: { x: 2.2, y: 0 },
  boss: { kind: 'lankini', lanes: 3, startY: 29, endY: 68, intervals: [165, 130, 105], telegraph: 54, strike: 18 },
  tiles: t,
  parTimeSec: 75,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'boss',
  pre: ['Lanka rises golden from the island, guarded by a fierce rakshasi.', 'Lankini bars the gate: "Who dares enter?"', 'Hanuman raises his gada. Let her strike first, then answer.'],
  post: ['She falls, and remembers Brahma\'s words: Lanka\'s end is near.', 'The gate stands open. The city sleeps.'],
};

// the guards of the ramparts, then Lankini on the open ground before her gate
const climb23 = withArenas(base, [
  { ledge: 44, foes: [
    { k: 'enemy', x: 6.6, y: 0, type: 'guard', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2, y: 0, type: 'guard', hp: 2, atk: 'throw', rate: 170 },
  ] },
  { ledge: 93.4, h: 6.5, foes: [
    { k: 'enemy', x: 6, y: 0, type: 'boss', path: [1.6, 7.4], hp: 7, name: 'Lankini', look: 'lankini', duel: { walk: 60, windup: 60, strike: 18, vuln: 150, moves: ['slam', 'sweep', 'throw'], shot: 'trident' } },
  ], extra: [
    { k: 'bubble', y: 0, who: 'Lankini', text: 'None passes my gate!' },
    { k: 'hint', x: 4.5, y: 3.4, text: 'Smash her when she reels' },
  ] },
]);

// the journey: the road to Lanka's gate, then up past Lankini
export const day23 = journey(climb23, [
  { k: 'run', len: 50, seed: 2323, d: 0.55, haz: 'fire', low: 'arrow', mix: { foe: 2 } },
  'climb',
]);
