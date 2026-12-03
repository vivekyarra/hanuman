import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 5 — Rishyamukha. Years later: Hanuman, grown, serves the exiled Sugriva
// on his rocky hill. No powers (no seals at all): an ordinary vanara's climb.
// Sections: foothills → first rockfall → overhang face (solid rock you
// cannot leap through from below) → THE ROCKSLIDE GULLY (set-piece: crumbling
// ledges under rhythmic falling rocks) → a quiet shelf → the lookout crag.

const t: Tile[] = [
  // ---- 1. foothills (0–14): solid ledges, the first loose one
  { k: 'plat', x: 0.6, y: 2.2, w: 3.4 },
  { k: 'mote', x: 1.4, y: 3.4 },
  { k: 'plat', x: 4.6, y: 4.6, w: 3.2 },
  { k: 'mote', x: 7.4, y: 5.8 },
  { k: 'plat', x: 1.2, y: 7.0, w: 3.0 },
  { k: 'hint', x: 6.0, y: 10.4, text: 'Loose rock crumbles' },
  { k: 'plat', x: 4.8, y: 9.4, w: 2.8, type: 'crumble' },
  { k: 'mote', x: 6.2, y: 10.6 },
  { k: 'plat', x: 1.4, y: 11.8, w: 3.0 },

  // ---- 2. the first rockfall (13–24): one column of falling stones
  { k: 'hint', x: 4.5, y: 16.6, text: 'Rocks fall here' },
  { k: 'enemy', x: 4.5, y: 26.0, type: 'boulder', path: [14], period: 150 },
  { k: 'plat', x: 5.2, y: 14.2, w: 3.0 },
  { k: 'mote', x: 4.5, y: 15.4 },
  { k: 'plat', x: 0.8, y: 16.6, w: 3.0 },
  { k: 'plat', x: 5.4, y: 19.0, w: 3.0 },
  { k: 'mote', x: 8.2, y: 20.2 },
  { k: 'plat', x: 0.6, y: 21.4, w: 3.2 },
  { k: 'shrine', x: 2.2, y: 21.4 },

  // ---- 3. the overhang face (23–44): rock shelves are solid from below —
  // leap AROUND their lips, push off the cliff faces
  { k: 'hint', x: 6.0, y: 25.6, text: 'Leap around the rock' },
  { k: 'plat', x: 5.4, y: 23.8, w: 3.6 },
  { k: 'block', x: 0.0, y: 25.8, w: 3.4, h: 0.8, type: 'stone' },
  { k: 'mote', x: 1.6, y: 27.6 },
  { k: 'block', x: 5.6, y: 28.4, w: 3.4, h: 0.8, type: 'stone' },
  { k: 'mote', x: 7.6, y: 30.2 },
  { k: 'block', x: 0.0, y: 31.0, w: 3.2, h: 0.8, type: 'stone' },
  { k: 'plat', x: 4.0, y: 32.2, w: 1.6, type: 'crumble' },
  { k: 'block', x: 6.0, y: 34.4, w: 3.0, h: 0.8, type: 'stone' },
  { k: 'mote', x: 4.5, y: 36.2 },
  { k: 'block', x: 0.0, y: 36.8, w: 3.4, h: 0.8, type: 'stone' },
  { k: 'enemy', x: 4.6, y: 48.0, type: 'boulder', path: [14], period: 170, phase: 60 },
  { k: 'block', x: 5.6, y: 39.4, w: 3.4, h: 0.8, type: 'stone' },
  { k: 'mote', x: 1.4, y: 42.4 },
  { k: 'block', x: 0.0, y: 42.0, w: 3.6, h: 0.8, type: 'stone' },
  { k: 'shrine', x: 2.8, y: 42.8 },

  // ---- 4. THE ROCKSLIDE GULLY (44–70): set-piece. Walls of rock either side,
  // three columns of stones falling in turn, ledges that crumble under you.
  // Read the rhythm; keep moving.
  { k: 'block', x: 0.0, y: 46.0, w: 1.2, h: 22.0, type: 'stone' },
  { k: 'block', x: 7.8, y: 46.0, w: 1.2, h: 22.0, type: 'stone' },
  { k: 'plat', x: 4.4, y: 45.0, w: 3.4 },
  { k: 'enemy', x: 2.6, y: 72.0, type: 'boulder', path: [26], period: 200, phase: 0 },
  { k: 'enemy', x: 4.5, y: 72.0, type: 'boulder', path: [26], period: 200, phase: 66 },
  { k: 'enemy', x: 6.4, y: 72.0, type: 'boulder', path: [26], period: 200, phase: 133 },
  { k: 'plat', x: 1.2, y: 47.4, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 2.0, y: 48.6 },
  { k: 'plat', x: 5.0, y: 49.8, w: 2.8, type: 'crumble' },
  { k: 'plat', x: 1.2, y: 52.2, w: 2.6 },
  { k: 'mote', x: 6.8, y: 53.4 },
  { k: 'plat', x: 5.0, y: 54.6, w: 2.8, type: 'crumble' },
  { k: 'plat', x: 1.2, y: 57.0, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 4.5, y: 58.4 },
  { k: 'plat', x: 5.0, y: 59.4, w: 2.8 },
  { k: 'plat', x: 1.2, y: 61.8, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 2.0, y: 63.0 },
  { k: 'plat', x: 5.0, y: 64.2, w: 2.8, type: 'crumble' },
  { k: 'plat', x: 1.2, y: 66.6, w: 2.8 },
  { k: 'mote', x: 0.6, y: 69.2 },
  { k: 'plat', x: 5.4, y: 68.0, w: 3.6 },
  { k: 'shrine', x: 7.2, y: 68.0 },

  // ---- 5. a quiet shelf (70–86): the kingdom far below, a breather
  { k: 'plat', x: 1.6, y: 70.4, w: 3.6 },
  { k: 'mote', x: 1.0, y: 71.6 },
  { k: 'plat', x: 5.2, y: 72.8, w: 3.6 },
  { k: 'plat', x: 1.4, y: 75.2, w: 3.6 },
  { k: 'mote', x: 8.0, y: 77.0 },
  { k: 'plat', x: 5.0, y: 77.6, w: 3.6 },
  { k: 'plat', x: 0.6, y: 80.0, w: 3.6, type: 'crumble' },
  { k: 'mote', x: 4.5, y: 82.0 },
  { k: 'plat', x: 4.8, y: 82.4, w: 3.4 },

  // ---- 6. the lookout crag (84–118): everything at once
  { k: 'enemy', x: 2.4, y: 100.0, type: 'boulder', path: [16], period: 160, phase: 40 },
  { k: 'plat', x: 1.2, y: 84.8, w: 2.6, type: 'crumble' },
  { k: 'block', x: 5.4, y: 86.6, w: 3.6, h: 0.8, type: 'stone' },
  { k: 'mote', x: 7.2, y: 88.4 },
  { k: 'plat', x: 2.0, y: 89.4, w: 2.4, type: 'crumble' },
  { k: 'block', x: 0.0, y: 91.6, w: 1.6, h: 0.8, type: 'stone' },
  { k: 'plat', x: 5.0, y: 92.0, w: 2.6 },
  { k: 'shrine', x: 6.6, y: 92.0 },
  { k: 'mote', x: 0.8, y: 93.4 },
  { k: 'enemy', x: 6.6, y: 112.0, type: 'boulder', path: [16], period: 140, phase: 0 },
  { k: 'plat', x: 2.6, y: 94.4, w: 2.4, type: 'crumble' },
  { k: 'block', x: 6.2, y: 96.2, w: 2.8, h: 0.8, type: 'stone' },
  { k: 'mote', x: 7.6, y: 98.0 },
  { k: 'plat', x: 1.6, y: 99.2, w: 2.6, type: 'crumble' },
  { k: 'block', x: 0.0, y: 101.6, w: 2.0, h: 0.8, type: 'stone' },
  { k: 'plat', x: 4.6, y: 101.6, w: 2.6 },
  { k: 'mote', x: 1.0, y: 103.4 },
  { k: 'plat', x: 1.4, y: 104.0, w: 2.4, type: 'crumble' },
  { k: 'plat', x: 5.2, y: 106.4, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 8.2, y: 107.6 },
  { k: 'bubble', y: 107.0, who: 'Sugriva', text: 'Who comes through the forest?' },
  { k: 'plat', x: 2.2, y: 108.8, w: 2.6 },
  { k: 'plat', x: 5.4, y: 111.2, w: 2.6, type: 'crumble' },
  { k: 'mote', x: 4.5, y: 113.4 },
  { k: 'plat', x: 2.4, y: 113.6, w: 4.2 },
  { k: 'goal', x: 2.5, y: 115.0, w: 4.0, h: 3.0 },
];

const climb05: Level = {
  day: 5,
  title: 'Rishyamukha',
  width: 9,
  height: 118,
  theme: 'rock',
  mood: 'quiet',
  heroForm: 'adult',
  start: { x: 4.5, y: 0 },
  tiles: t,
  parTimeSec: 48,
  shakti: 'empty',
  pre: [
    'Years pass. The child has grown, and remembers nothing of his strength.',
    'Hanuman serves Sugriva, exiled on Rishyamukha hill, hiding from his brother Vali.',
  ],
  post: ['From the lookout, Sugriva sees two archers dressed in bark.', '"Go, Hanuman. Learn who they are."'],
};

// the journey: along the rocky path under falling stones, then up Rishyamukha
export const day05 = journey(climb05, [
  { k: 'run', len: 70, seed: 505, d: 0.4, haz: 'spike', mix: { boulder: 2 } },
  'climb',
]);
