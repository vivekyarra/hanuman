import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 4 — The Sages' Curse. Forest treetops around the sages' hermitage.
// Shakti starts FULL ('drain'); the child plays with his gifts — grows to
// burst the fruit-crates in a hollow tree, shrinks through a double hedge,
// strides grown over a thorn bramble. Midway the sages speak: the bar drains,
// the next seal cracks before his eyes and the crates he'd have smashed now
// bar the way. The rest is a harder climb on plain leaps.

const t: Tile[] = [
  // ---- 1. mischief in the treetops (0–12): the hollow fruit-tree
  { k: 'plat', x: 0.8, y: 2.2, w: 3.2, type: 'branch' },
  { k: 'mote', x: 1.6, y: 3.4 },
  { k: 'plat', x: 4.6, y: 4.4, w: 3.0, type: 'branch' },
  { k: 'mote', x: 7.0, y: 5.6 },
  { k: 'plat', x: 3.0, y: 6.6, w: 3.0, type: 'branch' },
  // the hollow trunk: crates of the sages' fruit plug it
  { k: 'block', x: 0.0, y: 8.6, w: 3.0, h: 3.4, type: 'stone' },
  { k: 'block', x: 6.0, y: 8.6, w: 3.0, h: 3.4, type: 'stone' },
  { k: 'plat', x: 3.0, y: 9.0, w: 3.0, type: 'branch' },
  { k: 'seal', x: 4.5, y: 9.6, power: 'grow' },
  { k: 'hint', x: 4.5, y: 8.0, text: 'Burst the crates!' },
  { k: 'block', x: 3.0, y: 10.8, w: 3.0, h: 1.2, type: 'brittle' },
  { k: 'bubble', y: 9.0, who: 'Sage', text: 'Not our fruit again!' },
  { k: 'mote', x: 4.5, y: 12.6 },

  // ---- 2. the orchard canopy (12–24)
  { k: 'plat', x: 0.4, y: 14.4, w: 3.0, type: 'branch' },
  { k: 'mote', x: 1.0, y: 15.6 },
  { k: 'plat', x: 4.2, y: 16.6, w: 3.0, type: 'branch' },
  { k: 'enemy', x: 4.5, y: 18.6, type: 'bird', path: [1.5, 7.5], period: 280 },
  { k: 'plat', x: 1.0, y: 19.0, w: 3.0, type: 'branch' },
  { k: 'mote', x: 7.8, y: 20.6 },
  { k: 'plat', x: 5.0, y: 21.4, w: 3.4, type: 'branch' },
  { k: 'shrine', x: 6.6, y: 21.4 },

  // ---- 3. the double hedge (23–31): shrink, and slip through both
  { k: 'plat', x: 3.2, y: 23.6, w: 2.6, type: 'branch' },
  { k: 'seal', x: 4.5, y: 24.2, power: 'shrink' },
  { k: 'hint', x: 4.5, y: 22.6, text: 'Seed-small' },
  { k: 'block', x: 0.0, y: 25.0, w: 3.0, h: 0.5, type: 'stone' },
  { k: 'gap', x: 3.0, y: 25.0, w: 3.0, h: 0.5 },
  { k: 'block', x: 6.0, y: 25.0, w: 3.0, h: 0.5, type: 'stone' },
  { k: 'plat', x: 3.0, y: 25.5, w: 3.0, type: 'branch' },
  // a second lotus on the middle ledge: never stuck between the hedges
  { k: 'seal', x: 4.5, y: 26.1, power: 'shrink' },
  { k: 'block', x: 0.0, y: 26.9, w: 2.5, h: 0.5, type: 'stone' },
  { k: 'gap', x: 2.5, y: 26.9, w: 3.0, h: 0.5 },
  { k: 'block', x: 5.5, y: 26.9, w: 3.5, h: 0.5, type: 'stone' },
  { k: 'plat', x: 2.5, y: 27.4, w: 3.0, type: 'branch' },
  { k: 'mote', x: 0.6, y: 28.0 },
  { k: 'mote', x: 8.4, y: 28.0 },

  // ---- 4. the thorn bramble (29–46): grown, a child fears no thorns
  { k: 'plat', x: 5.6, y: 29.6, w: 3.4, type: 'branch' },
  { k: 'plat', x: 1.4, y: 31.8, w: 3.0, type: 'branch' },
  { k: 'seal', x: 2.4, y: 32.4, power: 'grow' },
  { k: 'mote', x: 0.6, y: 33.0 },
  { k: 'hazard', x: 4.4, y: 33.0, w: 4.6, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 4.4, y: 33.0, w: 4.6, type: 'branch' },
  { k: 'mote', x: 6.0, y: 34.4 },
  { k: 'mote', x: 8.0, y: 34.4 },
  { k: 'plat', x: 1.8, y: 34.4, w: 2.8, type: 'branch' },
  { k: 'plat', x: 5.6, y: 37.8, w: 3.0, type: 'branch' },
  { k: 'mote', x: 7.0, y: 39.0 },
  { k: 'plat', x: 1.6, y: 40.2, w: 3.0, type: 'branch' },
  { k: 'plat', x: 5.0, y: 42.6, w: 3.0, type: 'branch' },
  { k: 'mote', x: 1.0, y: 44.4 },
  { k: 'plat', x: 0.4, y: 45.0, w: 4.0, type: 'branch' },
  { k: 'shrine', x: 3.0, y: 45.0 },

  // ---- 5. THE CURSE (47–54): the sages speak; the bar drains; the seal cracks
  { k: 'deco', x: 6.6, y: 47.4, kind: 'sage' },
  { k: 'plat', x: 4.6, y: 47.4, w: 4.0, type: 'branch' },
  { k: 'trigger', y: 47.4, event: 'drainShakti' },
  { k: 'bubble', y: 47.4, who: 'Sages', text: 'You will forget your strength.' },
  // the old trick no longer works: the seal is dull, the crates stay
  { k: 'plat', x: 0.4, y: 49.8, w: 3.2, type: 'branch' },
  { k: 'seal', x: 2.0, y: 50.4, power: 'grow' },
  { k: 'block', x: 0.0, y: 51.8, w: 4.0, h: 1.6, type: 'brittle' },
  // so: the long way round, on plain leaps
  { k: 'plat', x: 5.6, y: 51.6, w: 2.6, type: 'branch' },
  { k: 'plat', x: 4.4, y: 54.0, w: 2.2, type: 'crumble' },
  { k: 'mote', x: 2.0, y: 54.0 },
  { k: 'plat', x: 0.4, y: 56.2, w: 3.0, type: 'branch' },

  // ---- 6. plain leaps, harder (56–80): crumbling twigs and thorn tips
  { k: 'hint', x: 6.0, y: 59.6, text: 'Twigs snap!' },
  { k: 'plat', x: 4.2, y: 58.6, w: 2.4, type: 'crumble' },
  { k: 'mote', x: 7.6, y: 60.4 },
  { k: 'plat', x: 6.8, y: 61.0, w: 2.2, type: 'branch' },
  { k: 'plat', x: 3.0, y: 63.2, w: 2.2, type: 'crumble' },
  { k: 'hazard', x: 0.0, y: 64.6, w: 1.2, h: 0.8, type: 'thorn' },
  { k: 'plat', x: 0.4, y: 65.6, w: 2.4, type: 'branch' },
  { k: 'mote', x: 1.4, y: 66.8 },
  { k: 'plat', x: 4.0, y: 67.8, w: 2.2, type: 'crumble' },
  { k: 'enemy', x: 4.5, y: 69.8, type: 'bird', path: [7.5, 1.5], period: 240 },
  { k: 'plat', x: 6.6, y: 70.2, w: 2.4, type: 'branch' },
  { k: 'shrine', x: 7.2, y: 70.2 },
  { k: 'mote', x: 4.5, y: 72.6 },
  { k: 'plat', x: 2.6, y: 72.4, w: 2.4, type: 'crumble' },
  { k: 'hazard', x: 2.8, y: 75.2, w: 1.6, h: 0.5, type: 'thorn', blink: { on: 90, off: 90 } },
  { k: 'plat', x: 0.0, y: 74.8, w: 2.6, type: 'branch' },
  { k: 'mote', x: 0.6, y: 76.0 },
  { k: 'plat', x: 3.4, y: 77.0, w: 2.4, type: 'crumble' },

  // ---- 7. breather (79–90): a quiet canopy, the sages' lamps below
  { k: 'plat', x: 5.6, y: 79.4, w: 3.4, type: 'branch' },
  { k: 'mote', x: 8.0, y: 80.6 },
  { k: 'plat', x: 1.6, y: 81.8, w: 3.6, type: 'branch' },
  { k: 'plat', x: 5.0, y: 84.2, w: 3.6, type: 'branch' },
  { k: 'mote', x: 1.4, y: 86.0 },
  { k: 'plat', x: 0.6, y: 86.6, w: 3.6, type: 'branch' },
  { k: 'plat', x: 4.6, y: 89.0, w: 3.6, type: 'branch' },
  { k: 'shrine', x: 6.4, y: 89.0 },

  // ---- 8. finale (91–116): swaying boughs, snapping twigs, thorns
  { k: 'plat', x: 1.2, y: 91.4, w: 2.6, type: 'moving', move: { dx: 1.6, dy: 0, period: 200 } },
  { k: 'mote', x: 1.0, y: 92.6 },
  { k: 'plat', x: 5.6, y: 93.8, w: 2.4, type: 'crumble' },
  { k: 'hazard', x: 8.2, y: 94.6, w: 0.8, h: 1.6, type: 'thorn' },
  { k: 'plat', x: 2.2, y: 96.2, w: 2.4, type: 'branch' },
  { k: 'mote', x: 4.5, y: 98.0 },
  { k: 'plat', x: 4.8, y: 98.6, w: 2.4, type: 'moving', move: { dx: 1.6, dy: 0, period: 180, phase: 90 } },
  { k: 'enemy', x: 4.5, y: 100.8, type: 'bird', path: [1.5, 7.5], period: 220 },
  { k: 'plat', x: 0.4, y: 101.0, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 0.8, y: 102.2 },
  { k: 'plat', x: 3.6, y: 103.4, w: 2.4, type: 'branch' },
  { k: 'hazard', x: 0.0, y: 105.4, w: 2.0, h: 0.5, type: 'thorn', blink: { on: 80, off: 100 } },
  { k: 'plat', x: 6.2, y: 105.8, w: 2.8, type: 'crumble' },
  { k: 'mote', x: 8.4, y: 107.0 },
  { k: 'plat', x: 2.8, y: 108.2, w: 2.6, type: 'branch' },
  { k: 'plat', x: 0.0, y: 110.6, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 4.5, y: 112.6 },
  { k: 'plat', x: 3.2, y: 113.0, w: 3.0, type: 'branch' },
  { k: 'goal', x: 2.5, y: 114.4, w: 4.0, h: 3.0 },
];

const climb04: Level = {
  day: 4,
  title: "The Sages' Curse",
  width: 9,
  height: 117,
  theme: 'forest',
  mood: 'dawn',
  heroForm: 'child',
  start: { x: 4.5, y: 0 },
  tiles: t,
  parTimeSec: 57,
  shakti: 'drain',
  pre: [
    'Full of power and play, the child tumbles through the forest of the sages.',
    'He bursts their fruit and scatters their offerings.',
    'The sages are patient. Then they are not.',
  ],
  post: ["'You will forget your strength,' they say, 'until someone reminds you.'"],
};

// the journey: chased through the forest by the sages' curse, then up the trees
export const day04 = journey(climb04, [
  { k: 'run', len: 85, seed: 404, d: 0.35, ground: 'branch', mix: { boulder: 0 } },
  'climb',
]);
