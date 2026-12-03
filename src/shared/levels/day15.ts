import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 15 — Rock Bottom. The low point: short, quiet, slow. Wide ledges, no hazards, a flute and the sea.
// Angada, young prince, wishes to fast unto death rather than face Sugriva empty-handed.

const t: Tile[] = [
  // ---- 1. the shingle (0-16): grey stone and wet sand, nothing hurries you
  { k: 'bubble', y: 6, who: 'Angada', text: 'I cannot go back.' },
  { k: 'plat', x: 4.6, y: 2, w: 4 },
  { k: 'mote', x: 6.6, y: 3 },
  { k: 'plat', x: 0.8, y: 4.1, w: 3.8 },
  { k: 'mote', x: 2.7, y: 5.1 },
  { k: 'plat', x: 4.8, y: 6.2, w: 3.8 },
  { k: 'mote', x: 6.7, y: 7.2 },
  { k: 'plat', x: 1, y: 8.3, w: 3.6 },
  { k: 'mote', x: 2.8, y: 9.3 },
  { k: 'plat', x: 4.6, y: 10.4, w: 3.6 },
  { k: 'mote', x: 6.4, y: 11.4 },
  { k: 'plat', x: 1, y: 12.5, w: 3.6 },
  { k: 'mote', x: 2.8, y: 13.5 },
  // ---- 2. the tide-cut stair (16-36): a slow drifting ledge, a single patient wait
  { k: 'hint', x: 4.5, y: 16.6, text: 'Take your time' },
  { k: 'plat', x: 4.6, y: 14.6, w: 3.4 },
  { k: 'mote', x: 6.3, y: 15.6 },
  { k: 'shrine', x: 6.3, y: 14.6 },
  { k: 'plat', x: 1.6, y: 16.7, w: 3, type: 'moving', move: { dx: 2.4, dy: 0, period: 360 } },
  { k: 'mote', x: 3, y: 17.9 },
  { k: 'plat', x: 5.4, y: 18.8, w: 3.2 },
  { k: 'mote', x: 7, y: 19.8 },
  { k: 'plat', x: 1.4, y: 20.9, w: 3.2 },
  { k: 'mote', x: 3, y: 21.9 },
  { k: 'plat', x: 4.6, y: 23, w: 3, type: 'dissolve' },
  { k: 'mote', x: 6.1, y: 24 },
  { k: 'plat', x: 1.2, y: 25.1, w: 3 },
  { k: 'mote', x: 2.7, y: 26.1 },
  { k: 'plat', x: 4.4, y: 27.2, w: 3 },
  { k: 'mote', x: 5.9, y: 28.2 },
  { k: 'plat', x: 4.6, y: 29.3, w: 3.2 },
  { k: 'mote', x: 6.2, y: 30.3 },
  { k: 'plat', x: 1.2, y: 31.4, w: 3, type: 'dissolve' },
  { k: 'plat', x: 4.4, y: 33.5, w: 3.2 },
  { k: 'mote', x: 6, y: 34.5 },
  // ---- 3. the lonely cliff (36-56): fewer ledges, longer silence
  { k: 'plat', x: 1, y: 35.6, w: 2.8 },
  { k: 'mote', x: 2.4, y: 36.6 },
  { k: 'plat', x: 4.2, y: 37.7, w: 3, type: 'moving', move: { dx: 2.6, dy: 0, period: 400, phase: 150 } },
  { k: 'plat', x: 1.2, y: 39.8, w: 3 },
  { k: 'mote', x: 2.7, y: 40.8 },
  { k: 'plat', x: 4.8, y: 41.9, w: 3 },
  { k: 'mote', x: 6.3, y: 42.9 },
  { k: 'shrine', x: 6.3, y: 41.9 },
  { k: 'plat', x: 1.4, y: 44, w: 2.8, type: 'dissolve' },
  { k: 'mote', x: 2.8, y: 45 },
  { k: 'plat', x: 4.6, y: 46.1, w: 3 },
  { k: 'mote', x: 6.1, y: 47.1 },
  { k: 'plat', x: 1.2, y: 48.2, w: 3 },
  { k: 'plat', x: 4.2, y: 50.3, w: 3 },
  { k: 'mote', x: 5.7, y: 51.3 },
  { k: 'plat', x: 1, y: 52.4, w: 3, type: 'moving', move: { dx: 2.4, dy: 0, period: 420, phase: 200 } },
  { k: 'plat', x: 5.2, y: 54.5, w: 3 },
  { k: 'shrine', x: 6.7, y: 54.5 },
  { k: 'plat', x: 1.6, y: 56.6, w: 3, type: 'dissolve' },
  { k: 'mote', x: 3.1, y: 57.6 },
  { k: 'plat', x: 4.6, y: 58.7, w: 3 },
  // ---- 4. the last stones (56-72): the sea is vast and grey below
  { k: 'plat', x: 4.4, y: 60.8, w: 3 },
  { k: 'mote', x: 5.9, y: 61.8 },
  { k: 'plat', x: 1.4, y: 62.9, w: 3, type: 'moving', move: { dx: 2.2, dy: 0, period: 380 } },
  { k: 'mote', x: 3, y: 64.1 },
  { k: 'plat', x: 5, y: 65, w: 3 },
  { k: 'mote', x: 6.5, y: 66 },
  { k: 'plat', x: 1.6, y: 67.1, w: 3 },
  { k: 'mote', x: 3.1, y: 68.1 },
  { k: 'plat', x: 3.4, y: 69.2, w: 4 },
  { k: 'mote', x: 5.4, y: 70.2 },
  { k: 'deco', x: 6.6, y: 69.2, kind: 'angadaSitting', s: 1.4 },
  { k: 'goal', x: 2.5, y: 70.2, w: 4, h: 3 },
];

const climb15: Level = {
  day: 15,
  title: 'Rock Bottom',
  width: 9,
  height: 74,
  theme: 'shore',
  start: { x: 2.2, y: 0 },
  heroForm: 'adult',
  mood: 'quiet',
  tiles: t,
  parTimeSec: 35,
  shakti: 'empty',
  pre: [
    'Angada sits on the southern shore and will not rise.',
    'He would rather fast than return with nothing. The others sit with him.',
  ],
  post: [
    'The waves roll on. No one speaks.',
  ],
};

// the journey: along the shore, down to rock bottom, along again, then up
export const day15 = journey(climb15, [
  { k: 'run', len: 40, seed: 1515, d: 0.4 },
  { k: 'dive', depth: 28, seed: 1516, d: 0.4, haz: 'spike' },
  { k: 'run', len: 50, seed: 1517, d: 0.45 },
  'climb',
]);
