import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 28 — Lakshmana Falls. Race north before the night ends: brisk dark doom, updrafts, ice and a final gale.

const t: Tile[] = [
  // ---- 1. The healer speaks (0-26): sprint, the doom is already rising
  { k: 'bubble', y: 4, who: 'Sushena', text: 'Sanjeevani, before dawn!' },
  { k: 'plat', x: 3, y: 2.2, w: 3.6 },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'hint', x: 4.5, y: 5.6, text: 'Race the dark' },
  { k: 'plat', x: 0.8, y: 4.6, w: 3.6 },
  { k: 'plat', x: 4.8, y: 7, w: 3.6 },
  { k: 'mote', x: 6.4, y: 8 },
  { k: 'plat', x: 0.8, y: 9.4, w: 3.6 },
  { k: 'plat', x: 4.8, y: 11.8, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 6.4, y: 12.8 },
  { k: 'plat', x: 0.8, y: 14.2, w: 3.6 },
  { k: 'plat', x: 4.8, y: 16.6, w: 3.6 },
  { k: 'mote', x: 6.4, y: 17.6 },
  { k: 'plat', x: 0.8, y: 19, w: 3.6 },
  { k: 'plat', x: 4.8, y: 21.4, w: 3.6, type: 'dissolve' },
  { k: 'plat', x: 0.8, y: 23.8, w: 3.6 },
  { k: 'mote', x: 2.4, y: 24.8 },
  { k: 'shrine', x: 2.6, y: 23.8 },

  // ---- 2. Updrafts of the north (26-56): ride the wind, skip the stairs
  { k: 'wind', x: 0, y: 24.8, w: 9, h: 24, fx: 0, fy: 12 },
  { k: 'plat', x: 0.8, y: 28, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 5, y: 32.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 33.2 },
  { k: 'plat', x: 0.8, y: 36.4, w: 3.4, type: 'dissolve' },
  { k: 'plat', x: 5, y: 40.6, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 41.6 },
  { k: 'shrine', x: 6.7, y: 40.6 },
  { k: 'plat', x: 0.8, y: 44.8, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 5, y: 49, w: 3.4, type: 'dissolve' },
  { k: 'mote', x: 6.6, y: 50 },

  // ---- 3. The frozen passes (56-84): ice, and a shifting ledge
  { k: 'hint', x: 4.5, y: 50.8, text: 'Ice slides!' },
  { k: 'plat', x: 1, y: 51.4, w: 4.6, type: 'ice' },
  { k: 'mote', x: 3, y: 52.4 },
  { k: 'plat', x: 4.2, y: 53.8, w: 4 },
  { k: 'mote', x: 7.4, y: 54.8 },
  { k: 'plat', x: 0.8, y: 56.2, w: 4.6, type: 'ice' },
  { k: 'mote', x: 2.4, y: 57.2 },
  { k: 'plat', x: 4.4, y: 58.6, w: 3.6, type: 'moving', move: { dx: 1.2, dy: 0, period: 220 } },
  { k: 'plat', x: 1, y: 61, w: 4.6, type: 'ice' },
  { k: 'plat', x: 4.2, y: 63.4, w: 4 },
  { k: 'shrine', x: 6.2, y: 63.4 },
  { k: 'mote', x: 7, y: 64.4 },
  { k: 'plat', x: 0.8, y: 65.8, w: 4.6, type: 'ice' },
  { k: 'mote', x: 2.4, y: 66.8 },
  { k: 'enemy', x: 4.5, y: 69.6, type: 'bird', path: [1, 8], period: 240 },
  { k: 'plat', x: 4.4, y: 68.2, w: 3.6 },
  { k: 'mote', x: 6, y: 69.2 },
  { k: 'plat', x: 1, y: 70.6, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 2.4, y: 71.6 },
  { k: 'plat', x: 4.8, y: 73, w: 3.6 },

  // ---- 4. The long gale (84-112): great leaps toward the peaks
  { k: 'wind', x: 0, y: 74, w: 9, h: 28.6, fx: 0, fy: 16 },
  { k: 'plat', x: 0.8, y: 76, w: 3.6, type: 'cloud' },
  { k: 'shrine', x: 2.6, y: 76 },
  { k: 'plat', x: 5, y: 81.2, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 84.2 },
  { k: 'plat', x: 0.8, y: 86.4, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 7, y: 89.4 },
  { k: 'plat', x: 5, y: 91.6, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 94.6 },
  { k: 'shrine', x: 6.8, y: 91.6 },
  { k: 'plat', x: 0.8, y: 96.8, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 6.8, y: 99.8 },
  { k: 'plat', x: 5, y: 102, w: 3.6, type: 'cloud' },

  // ---- 5. The Himalayan ridge (112-134): the peak is in sight
  { k: 'plat', x: 0.8, y: 104.4, w: 3.6 },
  { k: 'plat', x: 4.8, y: 106.8, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 6.4, y: 107.8 },
  { k: 'plat', x: 0.8, y: 109.2, w: 3.6 },
  { k: 'plat', x: 4.8, y: 111.6, w: 3.6 },
  { k: 'plat', x: 0.8, y: 114, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 2.4, y: 115 },
  { k: 'plat', x: 4.8, y: 116.4, w: 3.6 },
  { k: 'plat', x: 0.8, y: 118.8, w: 3.6 },
  { k: 'mote', x: 2.4, y: 119.8 },
  { k: 'plat', x: 4.8, y: 121.2, w: 3.6, type: 'dissolve' },
  { k: 'shrine', x: 6.6, y: 121.2 },
  { k: 'plat', x: 1.4, y: 123.6, w: 4.4 },
  { k: 'mote', x: 3, y: 124.6 },
  { k: 'goal', x: 1.5, y: 125, w: 6, h: 3 },
];

const climb28: Level = {
  day: 28,
  title: 'Lakshmana Falls',
  width: 9,
  height: 128,
  theme: 'himalaya',
  start: { x: 2.2, y: 0 },
  rising: { speed: 1.05, delayTicks: 240, kind: 'dark' },
  tiles: t,
  parTimeSec: 50,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'tension',
  pre: ['In the battle, Lakshmana falls, struck by Ravana\'s spear. All Rama\'s hope grows dim.', 'Healer Sushena speaks: only the Sanjeevani herb, from the Himalaya, before dawn.'],
  post: ['Hanuman turns north. Night is short and the road is long.', 'He leaps, and the wind itself runs to keep pace.'],
};

// the journey: racing north to the Himalaya, then up
export const day28 = journey(climb28, [
  { k: 'run', len: 90, seed: 2828, d: 0.55, mix: { boulder: 2, foe: 1 } },
  'climb',
]);
