import type { Level, Tile } from '../types';

// DAY 22 — Simhika. Shadow-grasp boss + slow dark doom; sun-seal grow to smash brittle walls and break free.

const t: Tile[] = [
  // ---- 1. The shore of shadows (0-14): easy, the sea-bed darkens
  { k: 'plat', x: 3.2, y: 2.2, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'plat', x: 0.6, y: 4.6, w: 3.6, type: 'cloud' },
  { k: 'plat', x: 4.8, y: 7, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 6.4, y: 8 },
  { k: 'plat', x: 0.6, y: 9.4, w: 3.6, type: 'cloud' },
  { k: 'plat', x: 4.8, y: 11.8, w: 3.6, type: 'cloud' },
  { k: 'shrine', x: 6, y: 11.8 },

  // ---- 2. A shadow stirs (14-42): Simhika's grasp strikes in lanes, darkness creeps up
  { k: 'hint', x: 4.5, y: 14.8, text: 'The dark rises' },
  { k: 'plat', x: 0.5, y: 14.2, w: 4.4, type: 'cloud' },
  { k: 'plat', x: 4.2, y: 16.6, w: 4.4, type: 'cloud' },
  { k: 'mote', x: 7.4, y: 17.6 },
  { k: 'plat', x: 0.5, y: 19, w: 4.4, type: 'cloud' },
  { k: 'plat', x: 4.2, y: 21.4, w: 4.4, type: 'cloud' },
  { k: 'mote', x: 7.4, y: 22.4 },
  { k: 'plat', x: 0.5, y: 23.8, w: 4.4, type: 'dissolve' },
  { k: 'plat', x: 4.2, y: 26.2, w: 4.4, type: 'cloud' },
  { k: 'plat', x: 0.5, y: 28.6, w: 4.4, type: 'cloud' },
  { k: 'mote', x: 1.4, y: 29.6 },
  { k: 'plat', x: 4.2, y: 31, w: 4.4, type: 'cloud' },
  { k: 'plat', x: 0.5, y: 33.4, w: 4.4, type: 'cloud' },
  { k: 'plat', x: 4.2, y: 35.8, w: 4.4, type: 'dissolve' },
  { k: 'mote', x: 7.4, y: 36.8 },
  { k: 'plat', x: 0.5, y: 38.2, w: 4.4, type: 'cloud' },
  { k: 'plat', x: 4.2, y: 40.6, w: 4.4, type: 'cloud' },
  { k: 'shrine', x: 1.4, y: 40.6 },

  // ---- 3. Break free! (42-58): the first brittle wall — leap through the sun-seal
  { k: 'plat', x: 4.2, y: 43, w: 3.6, type: 'cloud' },
  { k: 'hint', x: 4.5, y: 44.8, text: 'Sun-seal: grow!' },
  { k: 'plat', x: 3.2, y: 45.4, w: 2.6 },
  { k: 'seal', x: 4.5, y: 45.9, power: 'grow' },
  { k: 'block', x: 0, y: 47, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 2.1, y: 47.8, w: 3.6 },
  { k: 'mote', x: 6.6, y: 48.8 },
  { k: 'plat', x: 0.8, y: 50.2, w: 3.4, type: 'cloud' },
  { k: 'shrine', x: 2, y: 50.2 },

  // ---- 4. Her claws (58-82): faster strikes, the dark closer
  { k: 'plat', x: 0.5, y: 52.6, w: 4.2, type: 'cloud' },
  { k: 'mote', x: 1.4, y: 53.6 },
  { k: 'plat', x: 4.2, y: 55, w: 4.2, type: 'cloud' },
  { k: 'plat', x: 0.5, y: 57.4, w: 4.2, type: 'dissolve' },
  { k: 'mote', x: 1.4, y: 58.4 },
  { k: 'plat', x: 4.2, y: 59.8, w: 4.2, type: 'cloud' },
  { k: 'plat', x: 0.5, y: 62.2, w: 4.2, type: 'cloud' },
  { k: 'mote', x: 1.4, y: 63.2 },
  { k: 'plat', x: 4.2, y: 64.6, w: 4.2, type: 'dissolve' },
  { k: 'plat', x: 0.5, y: 67, w: 4.2, type: 'cloud' },
  { k: 'mote', x: 1.4, y: 68 },
  { k: 'plat', x: 4.2, y: 69.4, w: 4.2, type: 'cloud' },

  // ---- 5. Two walls (82-104): a seal, then smash and smash again
  { k: 'plat', x: 0.8, y: 71.8, w: 3.6, type: 'cloud' },
  { k: 'shrine', x: 2, y: 71.8 },
  { k: 'plat', x: 4.8, y: 74.2, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 7.2, y: 75.2 },
  { k: 'plat', x: 2.7, y: 76.6, w: 2.6 },
  { k: 'seal', x: 4, y: 77.1, power: 'grow' },
  { k: 'block', x: 0, y: 78.2, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 1.6, y: 79, w: 3.6 },
  { k: 'block', x: 0, y: 80.6, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 3.4, y: 81.4, w: 3.6 },
  { k: 'mote', x: 1.2, y: 82.4 },
  { k: 'mote', x: 7, y: 82.4 },
  { k: 'plat', x: 0.6, y: 83.8, w: 3.8, type: 'cloud' },
  { k: 'plat', x: 4.6, y: 86.2, w: 3.8, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 87.2 },
  { k: 'shrine', x: 6, y: 86.2 },

  // ---- 6. Daylight (104-118): free of her shadow
  { k: 'plat', x: 0.8, y: 88.6, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 2, y: 89.6 },
  { k: 'plat', x: 4.8, y: 91, w: 3.6, type: 'cloud' },
  { k: 'plat', x: 1.2, y: 93.4, w: 4, type: 'cloud' },
  { k: 'mote', x: 3, y: 94.4 },
  { k: 'goal', x: 1.5, y: 94.8, w: 6, h: 3 },
];

export const day22: Level = {
  day: 22,
  title: 'Simhika',
  width: 9,
  height: 98,
  theme: 'ocean',
  start: { x: 2.2, y: 0 },
  rising: { speed: 0.65, delayTicks: 420, kind: 'dark' },
  boss: { kind: 'shadow', lanes: 4, startY: 14, endY: 87.4, intervals: [160, 125, 100], telegraph: 54, strike: 18 },
  tiles: t,
  parTimeSec: 40,
  shakti: 'full',
  heroForm: 'mace',
  mood: 'boss',
  pre: ['Beneath the waves, the demoness Simhika seizes his shadow.', 'Something unseen drags at him, and the dark begins to rise.'],
  post: ['Hanuman swells, and tears her grasp apart.', 'The shadow is his own again, and the ocean shines.'],
};
