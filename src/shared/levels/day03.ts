import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 3 — Gifts of the Gods. Wind level; the Shakti bar starts EMPTY and each
// of the three glowing boons fills a third of it (seals work after boon 1).
// Sections: breathless sky (no wind at all: Vayu has stopped the world's
// breath) → BOON 1 + first sun-seal → smash the storm-cloud wall → the wind
// returns → BOON 2 + first lotus-seal → slip through the hedge → both powers
// with the winds → BOON 3 → finale: ride Vayu's great updraft to the top.

const t: Tile[] = [
  // ---- 1. the breathless sky (0–17): still air, fading clouds
  { k: 'bubble', y: 1.0, who: 'Vayu', text: 'My son… breathe again.' },
  { k: 'plat', x: 0.8, y: 2.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 1.6, y: 3.4 },
  { k: 'plat', x: 4.6, y: 4.6, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 7.0, y: 5.8 },
  { k: 'plat', x: 1.0, y: 7.0, w: 3.0, type: 'dissolve' },
  { k: 'plat', x: 4.8, y: 9.4, w: 3.0, type: 'cloud' },
  { k: 'mote', x: 4.6, y: 11.4 },
  { k: 'plat', x: 1.2, y: 11.8, w: 3.0, type: 'dissolve' },
  { k: 'plat', x: 5.0, y: 14.2, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 7.4, y: 15.4 },

  // ---- 2. BOON 1 → first sun-seal → the storm-cloud wall (16–24)
  { k: 'plat', x: 0.6, y: 16.6, w: 4.4, type: 'cloud' },
  { k: 'deco', x: 2.6, y: 17.8, kind: 'boon' },
  { k: 'trigger', y: 16.6, event: 'boon' },
  { k: 'hint', x: 6.0, y: 18.2, text: 'Leap through' },
  { k: 'plat', x: 4.6, y: 19.0, w: 2.8, type: 'cloud' },
  { k: 'seal', x: 6.0, y: 19.6, power: 'grow' },
  // storm clouds seal the sky: only a GROWN child bursts them
  { k: 'block', x: 0.0, y: 21.0, w: 3.0, h: 0.6, type: 'storm' },
  { k: 'block', x: 3.0, y: 21.0, w: 3.0, h: 0.6, type: 'storm' },
  { k: 'block', x: 6.0, y: 21.0, w: 3.0, h: 0.6, type: 'storm' },
  { k: 'mote', x: 1.4, y: 22.6 },
  { k: 'plat', x: 4.8, y: 23.8, w: 4.2, type: 'cloud' },
  { k: 'shrine', x: 7.6, y: 23.8 },

  // ---- 3. the wind returns (24–44): a tailwind, then a headwind, then a lift
  { k: 'hint', x: 4.5, y: 27.4, text: 'The wind is back!' },
  { k: 'wind', x: 0, y: 24.6, w: 9, h: 6.4, fx: 5, fy: 0 },
  { k: 'plat', x: 1.8, y: 26.2, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 1.0, y: 27.4 },
  { k: 'plat', x: 5.6, y: 28.6, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 8.2, y: 29.8 },
  { k: 'wind', x: 0, y: 31.0, w: 9, h: 3.4, fx: -5, fy: 0 },
  { k: 'plat', x: 2.4, y: 31.0, w: 3.4, type: 'dissolve' },
  { k: 'plat', x: 4.8, y: 33.4, w: 3.0, type: 'cloud' },
  // a rising current: leap into it and it lifts you higher than any leap
  { k: 'hint', x: 7.4, y: 36.4, text: 'Ride the updraft' },
  { k: 'wind', x: 6.0, y: 34.0, w: 3.0, h: 7.0, fx: 0, fy: 16 },
  { k: 'mote', x: 7.6, y: 38.6 },
  { k: 'plat', x: 2.4, y: 40.8, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 4.6, y: 42.0 },
  { k: 'plat', x: 5.6, y: 43.2, w: 3.0, type: 'cloud' },

  // ---- 4. BOON 2 → first lotus-seal → the hedge of thorny vines (45–52)
  { k: 'plat', x: 0.4, y: 45.6, w: 4.4, type: 'cloud' },
  { k: 'deco', x: 2.0, y: 46.8, kind: 'boon' },
  { k: 'trigger', y: 45.6, event: 'boon' },
  { k: 'hint', x: 5.0, y: 47.4, text: 'Small slips through' },
  { k: 'plat', x: 4.2, y: 48.0, w: 2.8, type: 'cloud' },
  { k: 'seal', x: 5.6, y: 48.6, power: 'shrink' },
  // a hedge right across the sky; only a seed-sized child slips through
  { k: 'block', x: 0.0, y: 49.4, w: 2.5, h: 0.5, type: 'stone' },
  { k: 'gap', x: 2.5, y: 49.4, w: 4.0, h: 0.5 },
  { k: 'block', x: 6.5, y: 49.4, w: 2.5, h: 0.5, type: 'stone' },
  { k: 'plat', x: 2.5, y: 49.9, w: 4.0, type: 'cloud' },
  { k: 'shrine', x: 4.5, y: 49.9 },

  // ---- 5. both gifts with the winds (52–80)
  { k: 'mote', x: 1.4, y: 51.6 },
  { k: 'plat', x: 0.4, y: 52.4, w: 3.0, type: 'cloud' },
  { k: 'wind', x: 0, y: 53.0, w: 9, h: 4, fx: 6, fy: 0 },
  { k: 'plat', x: 4.8, y: 54.8, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 7.8, y: 56.0 },
  { k: 'plat', x: 1.6, y: 57.2, w: 3.0, type: 'dissolve' },
  { k: 'wind', x: 0.0, y: 58.0, w: 3.0, h: 6.0, fx: 0, fy: 16 },
  { k: 'mote', x: 1.4, y: 61.0 },
  { k: 'plat', x: 4.2, y: 62.0, w: 3.2, type: 'cloud' },
  // second storm wall, a sun-seal waits on the ledge below it
  { k: 'plat', x: 0.2, y: 64.4, w: 2.8, type: 'cloud' },
  { k: 'seal', x: 1.6, y: 65.0, power: 'grow' },
  { k: 'block', x: 0.0, y: 66.6, w: 3.0, h: 0.6, type: 'storm' },
  { k: 'block', x: 3.0, y: 66.6, w: 3.0, h: 0.6, type: 'storm' },
  { k: 'block', x: 6.0, y: 66.6, w: 3.0, h: 0.6, type: 'storm' },
  { k: 'mote', x: 4.5, y: 68.4 },
  { k: 'plat', x: 3.4, y: 69.4, w: 3.0, type: 'cloud' },
  { k: 'wind', x: 0, y: 70.0, w: 9, h: 4, fx: -6, fy: 0 },
  { k: 'plat', x: 0.0, y: 71.8, w: 3.0, type: 'cloud' },
  // and a second hedge, the lotus-seal hangs over its ledge
  { k: 'plat', x: 3.4, y: 74.2, w: 2.8, type: 'cloud' },
  { k: 'seal', x: 4.8, y: 74.8, power: 'shrink' },
  { k: 'mote', x: 7.6, y: 75.4 },
  { k: 'block', x: 0.0, y: 75.6, w: 2.0, h: 0.5, type: 'stone' },
  { k: 'gap', x: 2.0, y: 75.6, w: 5.0, h: 0.5 },
  { k: 'block', x: 7.0, y: 75.6, w: 2.0, h: 0.5, type: 'stone' },
  { k: 'plat', x: 2.0, y: 76.1, w: 5.0, type: 'cloud' },
  { k: 'shrine', x: 4.5, y: 76.1 },

  // ---- 6. BOON 3 (78) → finale: Vayu breathes again (78–108)
  { k: 'plat', x: 0.4, y: 78.6, w: 3.2, type: 'cloud' },
  { k: 'deco', x: 1.8, y: 79.8, kind: 'boon' },
  { k: 'trigger', y: 78.6, event: 'boon' },
  { k: 'bubble', y: 80.0, who: 'Brahma', text: 'No weapon shall harm him.' },
  { k: 'plat', x: 4.4, y: 81.0, w: 3.0, type: 'cloud' },
  { k: 'mote', x: 7.8, y: 82.4 },
  // the great breath: the whole sky lifts you, every leap a soaring arc
  { k: 'hint', x: 4.5, y: 84.6, text: 'Vayu lifts you!' },
  { k: 'wind', x: 0, y: 82.0, w: 9, h: 24.0, fx: 0, fy: 14 },
  { k: 'plat', x: 0.2, y: 85.0, w: 3.8, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 88.4 },
  { k: 'plat', x: 4.8, y: 88.6, w: 3.8, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 92.0 },
  { k: 'plat', x: 0.2, y: 92.2, w: 3.8, type: 'cloud' },
  { k: 'shrine', x: 2.4, y: 92.2 },
  { k: 'mote', x: 4.5, y: 95.6 },
  { k: 'mote', x: 0.6, y: 96.6 },
  { k: 'plat', x: 4.8, y: 95.8, w: 3.8, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 99.2 },
  { k: 'mote', x: 8.4, y: 100.2 },
  { k: 'plat', x: 0.2, y: 99.4, w: 3.8, type: 'cloud' },
  { k: 'plat', x: 3.6, y: 103.0, w: 4.4, type: 'cloud' },
  { k: 'goal', x: 2.5, y: 105.4, w: 4.0, h: 3.0 },
];

const climb03: Level = {
  day: 3,
  title: 'Gifts of the Gods',
  width: 9,
  height: 108,
  theme: 'wind',
  mood: 'dawn',
  heroForm: 'child',
  start: { x: 4.5, y: 0 },
  tiles: t,
  parTimeSec: 50,
  shakti: 'empty',
  pre: [
    'The child lies still. Grieving, the Wind God stops all breath in the world.',
    'The gods come down to heal the son of Vayu.',
  ],
  post: ['Every god gives a boon.', 'The child can grow as vast as a mountain, or small as a seed.'],
};

// the journey: up to the gods, down again with their gifts, home across the clouds
export const day03 = journey(climb03, [
  'climb',
  { k: 'dive', depth: 28, seed: 303, d: 0.2, haz: 'lightning', hints: true },
  { k: 'run', len: 45, seed: 304, d: 0.3, ground: 'cloud' },
]);
