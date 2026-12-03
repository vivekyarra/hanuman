import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 1 — The Fruit in the Sky. Tutorial: very forgiving sky ascent.
// Sections: first leaps → drifting clouds → dissolving clouds + birds →
// wind gusts → finale up to the sun.

const t: Tile[] = [
  // ---- 1. first leaps (0–14): wide solid clouds, zig-zag
  { k: 'hint', x: 4.5, y: 3.2, text: 'Tap left or right' },
  { k: 'plat', x: 4.6, y: 2.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.3, y: 3.2 },
  { k: 'plat', x: 1.0, y: 4.4, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.6, y: 5.4 },
  { k: 'plat', x: 4.6, y: 6.7, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 1.0, y: 9.0, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 2.5, y: 10.0 },
  { k: 'plat', x: 4.8, y: 11.3, w: 3.2, type: 'cloud' },
  { k: 'hint', x: 4.5, y: 14.6, text: 'Leap off the walls too' },
  { k: 'plat', x: 0.0, y: 13.6, w: 3.0, type: 'cloud' },
  { k: 'mote', x: 1.4, y: 14.6 },

  // ---- 2. drifting clouds (14–28)
  { k: 'plat', x: 3.0, y: 16.0, w: 2.6, type: 'moving', move: { dx: 2.6, dy: 0, period: 240 } },
  { k: 'mote', x: 5.6, y: 17.6 },
  { k: 'plat', x: 0.6, y: 18.4, w: 2.8, type: 'cloud' },
  { k: 'plat', x: 3.6, y: 20.8, w: 2.4, type: 'moving', move: { dx: 2.4, dy: 0, period: 200, phase: 100 } },
  { k: 'plat', x: 6.0, y: 23.2, w: 3.0, type: 'cloud' },
  { k: 'mote', x: 7.5, y: 24.2 },
  { k: 'shrine', x: 7.3, y: 23.2 },
  { k: 'plat', x: 2.6, y: 25.4, w: 2.8, type: 'cloud' },
  { k: 'mote', x: 4.0, y: 26.4 },

  // ---- 3. dissolving clouds + storm crows (28–52)
  { k: 'hint', x: 4.5, y: 29.2, text: 'Pale clouds fade!' },
  { k: 'plat', x: 0.2, y: 27.8, w: 2.6, type: 'dissolve' },
  { k: 'plat', x: 3.4, y: 30.2, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 4.7, y: 31.2 },
  { k: 'plat', x: 6.2, y: 32.6, w: 2.8, type: 'cloud' },
  { k: 'enemy', x: 4.5, y: 34.6, type: 'bird', path: [1.0, 8.0], period: 300 },
  { k: 'plat', x: 2.8, y: 35.0, w: 2.6, type: 'dissolve' },
  { k: 'plat', x: 0.0, y: 37.4, w: 2.8, type: 'cloud' },
  { k: 'mote', x: 1.4, y: 38.4 },
  { k: 'plat', x: 3.4, y: 39.8, w: 2.4, type: 'dissolve' },
  { k: 'plat', x: 6.4, y: 42.0, w: 2.6, type: 'cloud' },
  { k: 'mote', x: 7.6, y: 43.0 },
  { k: 'enemy', x: 4.5, y: 44.0, type: 'bird', path: [8.0, 1.0], period: 260, phase: 60 },
  { k: 'plat', x: 3.2, y: 44.4, w: 2.6, type: 'dissolve' },
  { k: 'plat', x: 0.4, y: 46.8, w: 3.0, type: 'cloud' },
  { k: 'shrine', x: 1.6, y: 46.8 },
  { k: 'mote', x: 2.4, y: 47.8 },
  { k: 'plat', x: 4.0, y: 49.2, w: 2.6, type: 'cloud' },

  // ---- 4. wind gusts (52–76): a breeze pushes you right
  { k: 'hint', x: 4.5, y: 52.6, text: 'The wind carries you' },
  { k: 'wind', x: 0, y: 51.6, w: 9, h: 9, fx: 5, fy: 0 },
  { k: 'plat', x: 0.6, y: 51.6, w: 2.8, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 54.0 },
  { k: 'plat', x: 5.2, y: 54.0, w: 3.0, type: 'cloud' },
  { k: 'plat', x: 2.0, y: 56.4, w: 2.8, type: 'cloud' },
  { k: 'mote', x: 6.4, y: 58.6 },
  { k: 'plat', x: 5.6, y: 58.8, w: 3.0, type: 'cloud' },
  { k: 'wind', x: 0, y: 61.0, w: 9, h: 9, fx: -5, fy: 0 },
  { k: 'plat', x: 0.8, y: 61.2, w: 3.0, type: 'cloud' },
  { k: 'mote', x: 2.6, y: 63.6 },
  { k: 'plat', x: 4.0, y: 63.6, w: 2.8, type: 'cloud' },
  { k: 'plat', x: 0.6, y: 66.0, w: 2.8, type: 'cloud' },
  { k: 'plat', x: 4.4, y: 68.4, w: 3.0, type: 'cloud' },
  { k: 'shrine', x: 5.8, y: 68.4 },
  { k: 'mote', x: 6.6, y: 69.4 },

  // ---- 5. finale (70–100): everything together, sun grows above
  { k: 'plat', x: 1.6, y: 70.8, w: 2.6, type: 'moving', move: { dx: -1.6, dy: 0, period: 220 } },
  { k: 'mote', x: 1.2, y: 71.8 },
  { k: 'plat', x: 3.8, y: 73.2, w: 2.6, type: 'dissolve' },
  { k: 'enemy', x: 4.5, y: 75.6, type: 'bird', path: [1.5, 7.5], period: 220 },
  { k: 'plat', x: 6.4, y: 75.6, w: 2.6, type: 'cloud' },
  { k: 'mote', x: 7.6, y: 76.6 },
  { k: 'plat', x: 3.0, y: 78.0, w: 2.6, type: 'cloud' },
  { k: 'plat', x: 0.0, y: 80.4, w: 2.8, type: 'dissolve' },
  { k: 'mote', x: 1.3, y: 81.4 },
  { k: 'plat', x: 3.2, y: 82.8, w: 2.4, type: 'moving', move: { dx: 2.6, dy: 0, period: 200 } },
  { k: 'plat', x: 6.2, y: 85.2, w: 2.8, type: 'cloud' },
  { k: 'shrine', x: 7.5, y: 85.2 },
  { k: 'mote', x: 4.5, y: 87.0 },
  { k: 'wind', x: 0, y: 86.0, w: 9, h: 6, fx: -4, fy: 0 },
  { k: 'plat', x: 2.8, y: 87.6, w: 2.6, type: 'cloud' },
  { k: 'plat', x: 0.2, y: 90.0, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 1.5, y: 91.0 },
  { k: 'enemy', x: 4.5, y: 92.2, type: 'bird', path: [7.5, 1.5], period: 200, phase: 50 },
  { k: 'plat', x: 3.4, y: 92.4, w: 2.4, type: 'cloud' },
  { k: 'plat', x: 6.2, y: 94.8, w: 2.8, type: 'cloud' },
  { k: 'mote', x: 7.6, y: 95.8 },
  { k: 'plat', x: 3.0, y: 97.2, w: 3.0, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 98.6 },
  { k: 'goal', x: 2.5, y: 99.4, w: 4.0, h: 3.0 },
];

const climb01: Level = {
  day: 1,
  title: 'The Fruit in the Sky',
  width: 9,
  height: 102,
  theme: 'sky',
  start: { x: 2.2, y: 0 },
  tiles: t,
  parTimeSec: 55,
  shakti: 'half',
  pre: [
    'Dawn. A hungry child of the wind wakes on the mountain.',
    'He sees the rising sun — a ripe, glowing fruit.',
    'He leaps.',
  ],
  post: ['His small hands reach the burning fruit.', 'The sky itself trembles. Who dares to reach the sun?'],
};

// the journey: the dawn ridge, then the cloud pillars to the sun
export const day01 = journey(climb01, [
  { k: 'run', len: 95, seed: 101, d: 0.15, ground: 'cloud', hints: true },
  'climb',
]);
