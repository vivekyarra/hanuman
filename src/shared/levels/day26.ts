import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 26 — Bound. Fight in the grove, then Indrajit's arrows and the Brahmastra: glowing coils seize Hanuman on every ledge
// for a moment; he strains free and climbs on. The level ends at the goal; the story ends in capture.

const t: Tile[] = [
  // ---- 1. Into the grove (0-14): Hanuman has torn the garden — guards gather
  { k: 'plat', x: 3, y: 2.2, w: 4, type: 'branch' },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'plat', x: 0.4, y: 4.6, w: 4, type: 'branch' },
  { k: 'plat', x: 4.8, y: 7, w: 4, type: 'branch' },
  { k: 'mote', x: 7, y: 8 },
  { k: 'plat', x: 0.4, y: 9.4, w: 4.2, type: 'branch' },
  { k: 'plat', x: 4.8, y: 11.8, w: 4, type: 'branch' },
  { k: 'shrine', x: 6.8, y: 11.8 },

  // ---- 2. Indrajit's arrows (14-50): glowing lanes strike — step aside
  { k: 'hint', x: 4.5, y: 14.8, text: 'Arrows from above' },
  { k: 'plat', x: 0.4, y: 14.2, w: 4.6, type: 'branch' },
  { k: 'plat', x: 4.2, y: 16.6, w: 4.6, type: 'branch' },
  { k: 'mote', x: 7.4, y: 17.6 },
  { k: 'plat', x: 0.4, y: 19, w: 4.6, type: 'branch' },
  { k: 'hint', x: 4.5, y: 20.4, text: 'Bound? Tap. Break free!' },
  { k: 'plat', x: 4.2, y: 21.4, w: 4.6, type: 'dissolve' },
  { k: 'mote', x: 7.4, y: 22.4 },
  { k: 'plat', x: 0.4, y: 23.8, w: 4.6, type: 'branch' },
  { k: 'plat', x: 4.2, y: 26.2, w: 4.6, type: 'branch' },
  { k: 'mote', x: 7.4, y: 27.2 },
  { k: 'plat', x: 0.4, y: 28.6, w: 4.6, type: 'branch' },
  { k: 'plat', x: 4.2, y: 31, w: 4.6, type: 'dissolve' },
  { k: 'mote', x: 7.4, y: 32 },
  { k: 'shrine', x: 6.5, y: 31 },
  { k: 'plat', x: 0.4, y: 33.4, w: 4.6, type: 'branch' },
  { k: 'mote', x: 1.4, y: 34.4 },
  { k: 'plat', x: 4.2, y: 35.8, w: 4.6, type: 'branch' },
  { k: 'plat', x: 0.4, y: 38.2, w: 4.6, type: 'branch' },
  { k: 'mote', x: 1.4, y: 39.2 },
  { k: 'plat', x: 4.2, y: 40.6, w: 4.6, type: 'branch' },
  { k: 'plat', x: 0.4, y: 43, w: 4.6, type: 'branch' },
  { k: 'mote', x: 1.4, y: 44 },
  { k: 'plat', x: 4.2, y: 45.4, w: 4.6, type: 'branch' },

  // ---- 3. The watch-tower (50-66): uproot it
  { k: 'plat', x: 4.2, y: 47.8, w: 3.6, type: 'branch' },
  { k: 'hint', x: 4.5, y: 49.6, text: 'Sun-seal: smash the tower' },
  { k: 'plat', x: 3.2, y: 50.2, w: 2.6 },
  { k: 'seal', x: 4.5, y: 50.7, power: 'grow' },
  { k: 'block', x: 0, y: 51.8, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 2.1, y: 52.6, w: 3.6 },
  { k: 'mote', x: 6.8, y: 53.6 },
  { k: 'plat', x: 0.6, y: 55, w: 3.6, type: 'branch' },
  { k: 'shrine', x: 2.4, y: 55 },

  // ---- 4. Arrow-lines (66-90): quick shafts cross the trees
  { k: 'hazard', x: 0, y: 58.4, w: 9, h: 0.35, type: 'arrow', blink: { on: 22, off: 130, phase: 0 } },
  { k: 'plat', x: 0.4, y: 57.4, w: 4.4, type: 'branch' },
  { k: 'plat', x: 4.2, y: 59.8, w: 4.4, type: 'branch' },
  { k: 'mote', x: 7.4, y: 60.8 },
  { k: 'plat', x: 0.4, y: 62.2, w: 4.4, type: 'branch' },
  { k: 'hazard', x: 0, y: 65.6, w: 9, h: 0.35, type: 'arrow', blink: { on: 22, off: 130, phase: 70 } },
  { k: 'plat', x: 0.4, y: 64.6, w: 4.4, type: 'branch' },
  { k: 'mote', x: 1.4, y: 65.6 },
  { k: 'plat', x: 4.2, y: 67, w: 4.4, type: 'dissolve' },
  { k: 'plat', x: 0.4, y: 69.4, w: 4.4, type: 'branch' },
  { k: 'mote', x: 1.4, y: 70.4 },
  { k: 'plat', x: 4.2, y: 71.8, w: 4.4, type: 'branch' },
  { k: 'plat', x: 0.4, y: 74.2, w: 4.4, type: 'dissolve' },
  { k: 'mote', x: 1.4, y: 75.2 },
  { k: 'shrine', x: 2.6, y: 74.2 },

  // ---- 5. The Brahmastra (90-118): the final volley
  { k: 'plat', x: 0.4, y: 76.6, w: 4.4, type: 'branch' },
  { k: 'plat', x: 4.2, y: 79, w: 4.4, type: 'branch' },
  { k: 'mote', x: 7.4, y: 80 },
  { k: 'plat', x: 0.4, y: 81.4, w: 4.4, type: 'crumble' },
  { k: 'plat', x: 4.2, y: 83.8, w: 4.4, type: 'branch' },
  { k: 'mote', x: 7.4, y: 84.8 },
  { k: 'plat', x: 0.4, y: 86.2, w: 4.4, type: 'branch' },
  { k: 'plat', x: 4.2, y: 88.6, w: 4.4, type: 'crumble' },
  { k: 'plat', x: 0.4, y: 91, w: 4.4, type: 'branch' },
  { k: 'mote', x: 1.4, y: 92 },
  { k: 'shrine', x: 2.6, y: 91 },
  { k: 'plat', x: 2.7, y: 93.4, w: 2.6 },
  { k: 'seal', x: 4, y: 93.9, power: 'grow' },
  { k: 'block', x: 0, y: 95, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 1.6, y: 95.8, w: 3.6 },
  { k: 'block', x: 0, y: 97.4, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 3.4, y: 98.2, w: 3.6 },
  { k: 'mote', x: 1.4, y: 99.2 },
  { k: 'mote', x: 7, y: 99.2 },
  { k: 'plat', x: 0.4, y: 100.6, w: 4.4, type: 'branch' },
  { k: 'plat', x: 4.2, y: 103, w: 4.4, type: 'branch' },
  { k: 'mote', x: 7.4, y: 104 },
  { k: 'plat', x: 0.4, y: 105.4, w: 4.4, type: 'branch' },
  { k: 'plat', x: 4.2, y: 107.8, w: 4.4, type: 'branch' },
  { k: 'plat', x: 1, y: 110.2, w: 4.4, type: 'branch' },
  { k: 'mote', x: 3, y: 111.2 },
  { k: 'goal', x: 1.5, y: 111.6, w: 6, h: 3 },
];

const base: Level = {
  day: 26,
  title: 'Bound',
  width: 9,
  height: 115,
  theme: 'forest',
  start: { x: 2.2, y: 0 },
  boss: { kind: 'indrajit', lanes: 4, startY: 12, endY: 110.2, intervals: [150, 115, 90], telegraph: 50, strike: 18 },
  bind: { startY: 16, endY: 110.2, every: 330, warn: 75, hold: 48 },
  tiles: t,
  parTimeSec: 52,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'boss',
  pre: ['Hanuman has shaken Ravana\'s grove, and the rakshasas rush upon him.', 'Last comes Indrajit, the king\'s great son, with a bow that never misses.', 'He looses the Brahmastra. Its coils bind, again and again.'],
  post: ['The Brahmastra binds him. Honouring Brahma, he does not break free.', 'Dragged before Ravana, Hanuman stands tall. He is Rama\'s messenger.'],
};

// every fight is on open ground: climb, fight, walk out to the right, climb on
const climb26 = withArenas(base, [
  { ledge: 7, foes: [
    { k: 'enemy', x: 6.8, y: 0, type: 'rakshasa', hp: 2 },
    { k: 'enemy', x: 2.4, y: 0, type: 'rakshasa', hp: 3, atk: 'throw' },
  ] },
  { ledge: 57.4, foes: [
    { k: 'enemy', x: 6.5, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2, atk: 'throw' },
  ] },
]);

// the journey: Indrajit's arrows on the run, then the climb
export const day26 = journey(climb26, [
  { k: 'run', len: 45, seed: 2626, d: 0.55, ground: 'branch', low: 'arrow', mix: { foe: 2, low: 3 } },
  'climb',
]);
