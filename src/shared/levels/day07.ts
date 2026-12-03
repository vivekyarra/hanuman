import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 7 — Carrying the Princes. Hanuman carries Rama and Lakshmana on his
// shoulders up Rishyamukha to Sugriva: every leap is 20% lower (leapScale
// 0.894 → apex ≈ 2.5 wu), so ledges sit only ~1.9 wu apart.
// Sections: the first heavy steps → loose scree and a rockfall → a resting
// shelf (Rama speaks) → the steep face → THE LAST CLIFF (set-piece): a
// cracked rock lip seals the summit; the Shakti bar flickers, one sun-seal
// glows (always: true) and, for a moment, the old strength returns.

const t: Tile[] = [
  // ---- 1. heavy steps (0–20)
  { k: 'hint', x: 4.5, y: 3.4, text: 'Shorter leaps now' },
  { k: 'plat', x: 0.8, y: 1.9, w: 3.2 },
  { k: 'mote', x: 1.4, y: 3.0 },
  { k: 'plat', x: 4.4, y: 3.8, w: 3.2 },
  { k: 'mote', x: 7.0, y: 4.9 },
  { k: 'plat', x: 1.4, y: 5.7, w: 3.0 },
  { k: 'plat', x: 4.6, y: 7.6, w: 3.0 },
  { k: 'mote', x: 4.5, y: 9.6 },
  { k: 'plat', x: 1.2, y: 9.5, w: 3.0 },
  { k: 'plat', x: 4.4, y: 11.4, w: 3.0 },
  { k: 'mote', x: 7.6, y: 12.6 },
  { k: 'plat', x: 1.4, y: 13.3, w: 3.0 },
  { k: 'plat', x: 4.8, y: 15.2, w: 3.0 },
  { k: 'mote', x: 1.4, y: 18.2 },
  { k: 'plat', x: 1.6, y: 17.1, w: 3.0 },
  { k: 'plat', x: 5.0, y: 19.0, w: 3.4 },
  { k: 'shrine', x: 5.6, y: 19.0 },

  // ---- 2. loose scree and a rockfall (20–40)
  { k: 'plat', x: 1.8, y: 20.9, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 1.0, y: 22.4 },
  { k: 'plat', x: 4.8, y: 22.8, w: 2.6, type: 'crumble' },
  { k: 'plat', x: 1.6, y: 24.7, w: 2.8 },
  { k: 'enemy', x: 4.5, y: 36.0, type: 'boulder', path: [12], period: 150 },
  { k: 'mote', x: 4.5, y: 27.6 },
  { k: 'plat', x: 5.0, y: 26.6, w: 2.6, type: 'crumble' },
  { k: 'plat', x: 1.8, y: 28.5, w: 2.6 },
  { k: 'mote', x: 7.6, y: 30.6 },
  { k: 'plat', x: 5.0, y: 30.4, w: 2.8, type: 'crumble' },
  { k: 'plat', x: 1.6, y: 32.3, w: 2.6 },
  { k: 'plat', x: 4.8, y: 34.2, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 1.2, y: 36.8 },
  { k: 'plat', x: 0.6, y: 36.1, w: 3.2 },
  { k: 'plat', x: 4.4, y: 38.0, w: 3.0 },
  { k: 'mote', x: 7.8, y: 39.2 },

  // ---- 3. the resting shelf (40–50): broad ledges; Rama speaks
  { k: 'plat', x: 0.4, y: 40.0, w: 4.4 },
  { k: 'shrine', x: 2.6, y: 40.0 },
  { k: 'bubble', y: 40.5, who: 'Rama', text: 'You carry us so gently.' },
  { k: 'plat', x: 4.6, y: 41.9, w: 4.0 },
  { k: 'mote', x: 7.4, y: 43.0 },
  { k: 'plat', x: 0.8, y: 43.8, w: 4.0 },
  { k: 'mote', x: 1.4, y: 44.9 },
  { k: 'plat', x: 4.4, y: 45.7, w: 4.0 },
  { k: 'plat', x: 0.6, y: 47.6, w: 4.0 },

  // ---- 3b. the goat-track (49–62): shifting slabs over the drop — time them
  { k: 'hint', x: 4.5, y: 50.6, text: 'Wait for the slab' },
  { k: 'plat', x: 4.4, y: 49.5, w: 2.4, type: 'moving', move: { dx: 2.0, dy: 0, period: 200 } },
  { k: 'mote', x: 7.6, y: 50.8 },
  { k: 'plat', x: 0.4, y: 51.4, w: 2.8 },
  { k: 'plat', x: 3.6, y: 53.3, w: 2.2, type: 'moving', move: { dx: 2.6, dy: 0, period: 220, phase: 110 } },
  { k: 'mote', x: 4.5, y: 55.6 },
  { k: 'plat', x: 0.6, y: 55.2, w: 2.2, type: 'moving', move: { dx: 1.6, dy: 0, period: 180 } },
  { k: 'plat', x: 5.0, y: 57.1, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 8.4, y: 58.6 },
  { k: 'plat', x: 2.0, y: 59.0, w: 2.6 },
  { k: 'shrine', x: 3.2, y: 59.0 },
  { k: 'plat', x: 5.6, y: 60.9, w: 2.8, type: 'moving', move: { dx: -1.4, dy: 0, period: 160 } },

  // ---- 4. the steep face (49–74): rock shelves, wall pushes, rockfalls
  { k: 'mote', x: 4.5, y: 63.9 },
  { k: 'plat', x: 4.6, y: 62.8, w: 2.6 },
  { k: 'block', x: 7.6, y: 63.3, w: 1.4, h: 4.6, type: 'stone' },
  { k: 'plat', x: 3.4, y: 64.7, w: 2.2, type: 'crumble' },
  { k: 'plat', x: 0.6, y: 66.6, w: 2.6 },
  { k: 'mote', x: 0.8, y: 67.9 },
  { k: 'plat', x: 3.8, y: 68.5, w: 2.4 },
  { k: 'enemy', x: 6.8, y: 81.3, type: 'boulder', path: [14], period: 160, phase: 50 },
  { k: 'plat', x: 6.2, y: 70.4, w: 2.8, type: 'crumble' },
  { k: 'mote', x: 8.2, y: 71.7 },
  { k: 'plat', x: 3.0, y: 72.3, w: 2.6 },
  { k: 'block', x: 0.0, y: 72.3, w: 1.6, h: 3.0, type: 'stone' },
  { k: 'plat', x: 5.4, y: 74.2, w: 2.4, type: 'crumble' },
  { k: 'mote', x: 4.5, y: 75.9 },
  { k: 'plat', x: 2.2, y: 76.1, w: 2.6 },
  { k: 'shrine', x: 3.4, y: 76.1 },
  { k: 'enemy', x: 2.4, y: 91.3, type: 'boulder', path: [13], period: 150, phase: 20 },
  { k: 'plat', x: 5.2, y: 78.0, w: 2.6, type: 'crumble' },
  { k: 'plat', x: 2.0, y: 79.9, w: 2.4, type: 'crumble' },
  { k: 'mote', x: 0.6, y: 81.1 },
  { k: 'plat', x: 5.0, y: 81.8, w: 2.6 },
  { k: 'plat', x: 1.8, y: 83.7, w: 2.4, type: 'crumble' },
  { k: 'mote', x: 8.2, y: 84.7 },
  { k: 'plat', x: 5.2, y: 85.6, w: 2.8 },

  // ---- 5. THE LAST CLIFF (74–90): set-piece
  { k: 'plat', x: 1.6, y: 87.5, w: 2.8 },
  { k: 'mote', x: 1.0, y: 88.7 },
  { k: 'plat', x: 4.8, y: 89.4, w: 3.0 },
  { k: 'trigger', y: 89.4, event: 'flicker' },
  { k: 'bubble', y: 89.9, who: 'Hanuman', text: 'The old strength… stirs?' },
  { k: 'plat', x: 3.4, y: 91.3, w: 2.2 },
  { k: 'seal', x: 4.5, y: 91.9, power: 'grow', always: true },
  // the cracked lip of the summit, right across the cliff
  { k: 'block', x: 0.0, y: 93.3, w: 2.0, h: 0.4, type: 'stone' },
  { k: 'block', x: 2.0, y: 93.3, w: 1.7, h: 0.4, type: 'brittle' },
  { k: 'block', x: 3.7, y: 93.3, w: 1.6, h: 0.4, type: 'brittle' },
  { k: 'block', x: 5.3, y: 93.3, w: 1.7, h: 0.4, type: 'brittle' },
  { k: 'block', x: 7.0, y: 93.3, w: 2.0, h: 0.4, type: 'stone' },
  // the ledge behind the lip, once it is broken open
  { k: 'plat', x: 2.0, y: 93.7, w: 5.0 },
  { k: 'mote', x: 4.5, y: 94.9 },
  // the summit: Sugriva's camp
  { k: 'plat', x: 0.8, y: 95.6, w: 3.2 },
  { k: 'mote', x: 7.6, y: 96.9 },
  { k: 'plat', x: 5.0, y: 97.5, w: 3.2 },
  { k: 'plat', x: 2.0, y: 99.4, w: 3.0 },
  { k: 'mote', x: 4.5, y: 101.3 },
  { k: 'deco', x: 6.8, y: 101.3, kind: 'sugriva' },
  { k: 'plat', x: 4.6, y: 101.3, w: 3.6 },
  { k: 'goal', x: 2.5, y: 102.5, w: 4.0, h: 3.0 },
];

const climb07: Level = {
  day: 7,
  title: 'Carrying the Princes',
  width: 9,
  height: 105,
  theme: 'rock',
  mood: 'dawn',
  heroForm: 'adult',
  start: { x: 4.5, y: 0 },
  leapScale: 0.894,
  tiles: t,
  parTimeSec: 47,
  shakti: 'flicker',
  pre: [
    'Rama tells of Sita, stolen away. Hanuman’s heart goes out to him.',
    'He lifts the two princes onto his shoulders and climbs to Sugriva.',
  ],
  post: ['Sugriva comes out to greet the princes. A great friendship is about to begin.', 'Hanuman wonders: what stirred in him on the cliff?'],
};

// the journey: the princes on his shoulders: across the slopes, then up
export const day07 = journey(climb07, [
  { k: 'run', len: 70, seed: 707, d: 0.35, haz: 'spike', mix: { boulder: 2 } },
  'climb',
]);
