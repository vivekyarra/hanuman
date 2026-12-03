import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 30 — Before Dawn. Final flight racing the sunrise: strong updrafts, storm, seals, gap, birds, doom behind.

const t: Tile[] = [
  // ---- 1. Launch from the Himalaya (0-24): the mountain in his arms, the east already pale
  { k: 'plat', x: 3, y: 2.2, w: 3.8 },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'hint', x: 4.5, y: 5.6, text: 'Race the sunrise' },
  { k: 'plat', x: 0.6, y: 4.6, w: 3.6 },
  { k: 'plat', x: 4.8, y: 7, w: 3.6 },
  { k: 'mote', x: 6.4, y: 8 },
  { k: 'wind', x: 0, y: 8, w: 9, h: 22, fx: 0, fy: 14 },
  { k: 'plat', x: 0.6, y: 11.2, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 5, y: 15.6, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 18.1 },
  { k: 'plat', x: 0.6, y: 20, w: 3.4, type: 'cloud' },
  { k: 'shrine', x: 2.3, y: 20 },
  { k: 'plat', x: 5, y: 24.4, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 26.9 },

  // ---- 2. Indra's storm (24-52): lightning flickers between the clouds
  { k: 'plat', x: 0.8, y: 27.4, w: 3.6, type: 'cloud' },
  { k: 'hazard', x: 4.2, y: 29.4, w: 1.2, h: 3.2, type: 'lightning', blink: { on: 22, off: 110, phase: 0 } },
  { k: 'plat', x: 5, y: 29.8, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 30.8 },
  { k: 'plat', x: 0.8, y: 32.2, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 2.4, y: 33.2 },
  { k: 'hazard', x: 4.2, y: 34.2, w: 1.2, h: 3.2, type: 'lightning', blink: { on: 22, off: 110, phase: 60 } },
  { k: 'plat', x: 5, y: 34.6, w: 3.4, type: 'cloud' },
  { k: 'enemy', x: 4.5, y: 38.4, type: 'bird', path: [1, 8], period: 240 },
  { k: 'plat', x: 0.8, y: 37, w: 3.6, type: 'cloud' },
  { k: 'shrine', x: 2.6, y: 37 },
  { k: 'mote', x: 2.4, y: 38 },
  { k: 'plat', x: 5, y: 39.4, w: 3.4, type: 'moving', move: { dx: -1.8, dy: 0, period: 220 } },
  { k: 'plat', x: 0.8, y: 41.8, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 42.8 },
  { k: 'plat', x: 5, y: 44.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 45.2 },

  // ---- 3. The storm wall (52-72): a sun-seal to burst the thunderheads
  { k: 'plat', x: 2.8, y: 46.6, w: 3.6, type: 'cloud' },
  { k: 'hint', x: 4.5, y: 48.4, text: 'Burst through!' },
  { k: 'plat', x: 3.2, y: 49, w: 2.6, type: 'cloud' },
  { k: 'seal', x: 4.5, y: 49.5, power: 'grow' },
  { k: 'block', x: 0, y: 50.6, w: 9, h: 0.8, type: 'storm' },
  { k: 'plat', x: 2.1, y: 51.4, w: 3.6, type: 'cloud' },
  { k: 'block', x: 0, y: 53, w: 9, h: 0.8, type: 'storm' },
  { k: 'plat', x: 3.9, y: 53.8, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 1.4, y: 54.8 },
  { k: 'plat', x: 0.8, y: 56.2, w: 3.6, type: 'cloud' },
  { k: 'shrine', x: 2.6, y: 56.2 },
  { k: 'mote', x: 2.4, y: 57.2 },

  // ---- 4. The needle's eye (72-94): shrink through the narrow cloud-gap
  { k: 'plat', x: 4.8, y: 58.6, w: 3.6, type: 'cloud' },
  { k: 'plat', x: 3.4, y: 61, w: 2.2, type: 'cloud' },
  { k: 'seal', x: 4.5, y: 61.5, power: 'shrink' },
  { k: 'gap', x: 0, y: 62.3, w: 9, h: 0.6 },
  { k: 'plat', x: 2.7, y: 63.1, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 64.1 },
  { k: 'plat', x: 5.4, y: 65.1, w: 3, type: 'cloud' },
  { k: 'plat', x: 1, y: 67.5, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 68.5 },
  { k: 'plat', x: 5, y: 69.9, w: 3.4, type: 'dissolve' },
  { k: 'plat', x: 1, y: 72.3, w: 3.4, type: 'cloud' },
  { k: 'shrine', x: 2.7, y: 72.3 },
  { k: 'mote', x: 2.4, y: 73.3 },

  // ---- 5. The great gale (94-124): everything at once, the sky turning gold
  { k: 'wind', x: 0, y: 73.3, w: 9, h: 30, fx: 0, fy: 18 },
  { k: 'plat', x: 5, y: 75.3, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 1, y: 80.7, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 7, y: 83.7 },
  { k: 'enemy', x: 4.5, y: 88.7, type: 'bird', path: [8, 1], period: 220, phase: 50 },
  { k: 'plat', x: 5, y: 86.1, w: 3.4, type: 'dissolve' },
  { k: 'mote', x: 2.4, y: 89.1 },
  { k: 'plat', x: 1, y: 91.5, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 5, y: 96.9, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 99.9 },
  { k: 'shrine', x: 6.7, y: 96.9 },
  { k: 'plat', x: 1, y: 102.3, w: 3.4, type: 'cloud' },

  // ---- 6. Dawn (124-150): the last stair to the rising sun
  { k: 'plat', x: 5, y: 104.7, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 105.7 },
  { k: 'hazard', x: 2.6, y: 106.7, w: 1.2, h: 3, type: 'lightning', blink: { on: 22, off: 100, phase: 30 } },
  { k: 'plat', x: 1, y: 107.1, w: 3.6, type: 'moving', move: { dx: 2.2, dy: 0, period: 200 } },
  { k: 'plat', x: 5.2, y: 109.5, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 110.5 },
  { k: 'plat', x: 1, y: 111.9, w: 3.6, type: 'dissolve' },
  { k: 'plat', x: 5, y: 114.3, w: 3.4, type: 'cloud' },
  { k: 'shrine', x: 6.7, y: 114.3 },
  { k: 'plat', x: 1.2, y: 116.7, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 2.6, y: 117.7 },
  { k: 'plat', x: 4.8, y: 119.1, w: 3.8, type: 'cloud' },
  { k: 'plat', x: 1.6, y: 121.5, w: 4.4, type: 'cloud' },
  { k: 'mote', x: 3.4, y: 122.5 },
  { k: 'goal', x: 1.5, y: 122.9, w: 6, h: 3 },
];

const climb30: Level = {
  day: 30,
  title: 'Before Dawn',
  width: 9,
  height: 126,
  theme: 'sky',
  start: { x: 2.2, y: 0 },
  rising: { speed: 0.85, delayTicks: 360, kind: 'dark' },
  tiles: t,
  parTimeSec: 50,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'triumph',
  pre: ['The mountain is in his hands, and the east grows pale.', 'Lakshmana lies waiting. Rama waits. Dawn must not come first.'],
  post: ['The herb\'s fragrance wakes Lakshmana, whole and strong.', 'Rama embraces Hanuman: "You are as dear to me as my brother Bharata."'],
};

// the journey: up with the mountain, down through the dark, the last run to Lanka
export const day30 = journey(climb30, [
  'climb',
  { k: 'dive', depth: 28, seed: 3030, d: 0.5, haz: 'lightning', movers: true },
  { k: 'run', len: 50, seed: 3031, d: 0.6, ground: 'cloud', mix: { foe: 1 } },
]);
