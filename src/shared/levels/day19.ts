import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 19 — The Leap. Soaring flight: great upward currents, long chained leaps across the ocean.

const t: Tile[] = [
  // ---- 1. Mahendra summit (0-17): rocky steps, then the great leap begins
  { k: 'hint', x: 4.5, y: 3.4, text: 'Leap!' },
  { k: 'plat', x: 3.6, y: 2.2, w: 3.4 },
  { k: 'mote', x: 5.2, y: 3.2 },
  { k: 'plat', x: 0.8, y: 4.5, w: 3.2 },
  { k: 'mote', x: 2.3, y: 5.5 },
  { k: 'plat', x: 4.8, y: 6.9, w: 3.2 },
  { k: 'plat', x: 1.2, y: 9.3, w: 3.2 },
  { k: 'mote', x: 2.6, y: 10.3 },
  { k: 'plat', x: 4.8, y: 11.7, w: 3.4 },
  { k: 'bubble', y: 10, who: 'Hanuman', text: 'Jai Shri Ram!' },
  { k: 'plat', x: 1, y: 14.2, w: 3.2 },
  { k: 'shrine', x: 2.4, y: 14.2 },
  { k: 'plat', x: 4.8, y: 16.7, w: 3.2 },

  // ---- 2. First updraft (17-48): long leaps, clouds 4.5 apart
  { k: 'wind', x: 0, y: 17.5, w: 9, h: 31, fx: 0, fy: 13 },
  { k: 'hint', x: 4.5, y: 19.2, text: 'Ride the wind' },
  { k: 'plat', x: 1, y: 20.2, w: 3.2, type: 'cloud' },
  { k: 'plat', x: 5.2, y: 24.6, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 7, y: 25.8 },
  { k: 'plat', x: 1.2, y: 29, w: 3.2, type: 'cloud' },
  { k: 'plat', x: 5.2, y: 33.5, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 2.8, y: 36.5 },
  { k: 'shrine', x: 6.4, y: 33.5 },
  { k: 'plat', x: 1, y: 37.9, w: 3.2, type: 'cloud' },
  { k: 'plat', x: 5, y: 42.4, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.9, y: 43.2 },
  { k: 'plat', x: 1, y: 46.8, w: 3.2, type: 'cloud' },
  { k: 'shrine', x: 2.4, y: 46.8 },

  // ---- 3. Wave crests (48-70): calm air, drifting spray, sea birds
  { k: 'plat', x: 4.4, y: 49.4, w: 3, type: 'moving', move: { dx: 2, dy: 0, period: 220 } },
  { k: 'enemy', x: 4.5, y: 53, type: 'bird', path: [1, 8], period: 300 },
  { k: 'plat', x: 1, y: 51.8, w: 3, type: 'cloud' },
  { k: 'mote', x: 2.2, y: 52.8 },
  { k: 'mote', x: 6, y: 55 },
  { k: 'plat', x: 4.8, y: 54.2, w: 3, type: 'moving', move: { dx: -2, dy: 0, period: 200, phase: 60 } },
  { k: 'plat', x: 5.2, y: 56.6, w: 3, type: 'cloud' },
  { k: 'mote', x: 7, y: 57.6 },
  { k: 'shrine', x: 6.6, y: 56.6 },
  { k: 'plat', x: 1, y: 59, w: 3, type: 'dissolve' },
  { k: 'mote', x: 7, y: 61.5 },
  { k: 'enemy', x: 4.5, y: 62, type: 'bird', path: [8, 1], period: 260, phase: 80 },
  { k: 'plat', x: 4.2, y: 61.4, w: 3, type: 'cloud' },
  { k: 'mote', x: 5.6, y: 62.4 },
  { k: 'plat', x: 0.6, y: 63.8, w: 3, type: 'cloud' },
  { k: 'plat', x: 4.6, y: 66.2, w: 3, type: 'moving', move: { dx: 2.4, dy: 0, period: 220 } },

  // ---- 4. The great gale (70-104): a mighty current, chained leaps
  { k: 'wind', x: 0, y: 71, w: 9, h: 32, fx: 0, fy: 19 },
  { k: 'hint', x: 4.5, y: 68.4, text: 'Soar!' },
  { k: 'plat', x: 1, y: 69.2, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 5.2, y: 75.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2, y: 78.2 },
  { k: 'shrine', x: 6.4, y: 75.2 },
  { k: 'plat', x: 1, y: 81.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 7, y: 84.7 },
  { k: 'plat', x: 5.2, y: 87.2, w: 3.4, type: 'dissolve' },
  { k: 'mote', x: 2.4, y: 90.2 },
  { k: 'plat', x: 1, y: 93.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 7.2, y: 96.2 },
  { k: 'shrine', x: 2.4, y: 93.2 },
  { k: 'plat', x: 5, y: 99.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.2, y: 102.2 },
  { k: 'plat', x: 1, y: 105.2, w: 3.4, type: 'cloud' },

  // ---- 5. Thermals and spray (104-128): everything together
  { k: 'wind', x: 0, y: 104, w: 9, h: 9, fx: 0, fy: 13 },
  { k: 'wind', x: 0, y: 117, w: 9, h: 9, fx: 0, fy: 13 },
  { k: 'plat', x: 4.8, y: 109.2, w: 3.2, type: 'cloud' },
  { k: 'shrine', x: 6.4, y: 109.2 },
  { k: 'mote', x: 2.4, y: 110.2 },
  { k: 'enemy', x: 4.5, y: 112, type: 'bird', path: [1, 8], period: 240, phase: 40 },
  { k: 'plat', x: 1, y: 113.6, w: 3, type: 'moving', move: { dx: 2.4, dy: 0, period: 210 } },
  { k: 'plat', x: 5.4, y: 118, w: 3, type: 'dissolve' },
  { k: 'mote', x: 7.4, y: 119 },
  { k: 'plat', x: 1, y: 122.4, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 2.5, y: 125.4 },
  { k: 'shrine', x: 2.4, y: 122.4 },
  { k: 'plat', x: 5, y: 125.4, w: 3.2, type: 'cloud' },
  { k: 'plat', x: 1.2, y: 127.9, w: 3, type: 'cloud' },
  { k: 'plat', x: 5, y: 130.3, w: 3, type: 'cloud' },

  // ---- 6. The far shore (128-142): the leap lands
  { k: 'plat', x: 1.2, y: 132.7, w: 3.2 },
  { k: 'mote', x: 2.8, y: 133.7 },
  { k: 'plat', x: 4.8, y: 135.1, w: 3.2 },
  { k: 'mote', x: 6.4, y: 136.1 },
  { k: 'plat', x: 1.6, y: 137.5, w: 3.6 },
  { k: 'mote', x: 3, y: 138.5 },
  { k: 'goal', x: 2, y: 132, w: 4, h: 3 },
];

const base: Level = {
  day: 19,
  title: 'The Leap',
  width: 9,
  height: 135,
  theme: 'ocean',
  start: { x: 2.2, y: 0 },
  tiles: t,
  parTimeSec: 50,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'triumph',
  pre: ['On Mount Mahendra, Hanuman grows vast as a mountain.', 'Jambavan\'s words ring in his heart: remember who you are.', 'He crouches, and leaps.'],
  post: ['Like an arrow loosed by Rama, he streaks across the sea.', 'Far below, something golden stirs in the waves.'],
};

// every fight is on open ground: climb, fight, walk out to the right, climb on
const climb19 = withArenas(base, [
  { ledge: 61.4, foes: [
    { k: 'enemy', x: 6.8, y: 0, type: 'rakshasa', hp: 2, atk: 'throw' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2 },
  ] },
  { ledge: 113.6, foes: [
    { k: 'enemy', x: 6.6, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2.4, y: 0, type: 'rakshasa', hp: 3 },
  ] },
]);

// the journey: the Mahendra ridge, the great leap, the glide down to the far shore
export const day19 = journey(climb19, [
  { k: 'run', len: 60, seed: 1919, d: 0.5, mix: { foe: 2 } },
  'climb',
  { k: 'dive', depth: 28, seed: 1920, d: 0.4, haz: 'spike', movers: true },
]);
