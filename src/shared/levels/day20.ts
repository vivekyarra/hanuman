import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 20 — Mainaka. Golden mountain: tempting rest ledges full of motes vs the faster direct route.

const t: Tile[] = [
  // ---- 1. The golden shore (0-20): easy gold steps, first resting ledge
  { k: 'plat', x: 3, y: 2.2, w: 3.4 },
  { k: 'hint', x: 4.5, y: 5.6, text: 'A golden mountain!' },
  { k: 'plat', x: 5.8, y: 4.6, w: 3 },
  { k: 'mote', x: 7.2, y: 5.6 },
  { k: 'plat', x: 3, y: 7, w: 3 },
  { k: 'plat', x: 0, y: 8, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 0.5, y: 9 },
  { k: 'mote', x: 2.1, y: 9 },
  { k: 'plat', x: 5.8, y: 9.4, w: 3 },
  { k: 'plat', x: 3, y: 11.8, w: 3 },
  { k: 'mote', x: 4.4, y: 12.8 },
  { k: 'hint', x: 4.5, y: 15.4, text: 'Rest can wait' },
  { k: 'plat', x: 5.8, y: 14.2, w: 3 },
  { k: 'plat', x: 3, y: 16.6, w: 3 },
  { k: 'shrine', x: 4.2, y: 16.6 },
  { k: 'plat', x: 0, y: 17.6, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 0.5, y: 18.6 },
  { k: 'mote', x: 2.1, y: 18.6 },

  // ---- 2. Mainaka's flanks (20-48): crumbling gold, tempting terraces
  { k: 'plat', x: 5.8, y: 19, w: 3, type: 'crumble' },
  { k: 'plat', x: 3, y: 21.4, w: 3, type: 'crumble' },
  { k: 'mote', x: 4.4, y: 22.4 },
  { k: 'plat', x: 0, y: 22.4, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 0.5, y: 23.4 },
  { k: 'mote', x: 2.1, y: 23.4 },
  { k: 'plat', x: 5.8, y: 23.8, w: 3, type: 'crumble' },
  { k: 'enemy', x: 4.5, y: 31, type: 'bird', path: [1, 8], period: 280 },
  { k: 'plat', x: 3, y: 26.2, w: 3 },
  { k: 'mote', x: 7, y: 28.6 },
  { k: 'plat', x: 5.8, y: 28.6, w: 3, type: 'crumble' },
  { k: 'plat', x: 3, y: 31, w: 3, type: 'crumble' },
  { k: 'plat', x: 0, y: 32, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 0.5, y: 33 },
  { k: 'mote', x: 2.1, y: 33 },
  { k: 'plat', x: 5.8, y: 33.4, w: 3 },
  { k: 'shrine', x: 7.2, y: 33.4 },
  { k: 'plat', x: 3, y: 35.8, w: 3, type: 'crumble' },
  { k: 'mote', x: 1.4, y: 36.8 },

  // ---- 3. The great terrace (48-72): a wide golden plateau offers rest, the quick road goes around
  { k: 'plat', x: 5.8, y: 38.2, w: 3, type: 'moving', move: { dx: -1.8, dy: 0, period: 220 } },
  { k: 'plat', x: 6, y: 40.6, w: 3 },
  { k: 'plat', x: 2.8, y: 43, w: 3, type: 'moving', move: { dx: 1.6, dy: 0, period: 200, phase: 80 } },
  { k: 'plat', x: 0, y: 43.2, w: 4.4 },
  { k: 'mote', x: 0.8, y: 44.2 },
  { k: 'mote', x: 1.8, y: 44.2 },
  { k: 'mote', x: 2.8, y: 44.2 },
  { k: 'mote', x: 3.8, y: 44.2 },
  { k: 'plat', x: 6, y: 45.4, w: 3 },
  { k: 'mote', x: 7.4, y: 46.4 },
  { k: 'plat', x: 3, y: 47.8, w: 3 },
  { k: 'plat', x: 6, y: 50.2, w: 3, type: 'dissolve' },
  { k: 'plat', x: 3, y: 52.6, w: 3, type: 'dissolve' },
  { k: 'shrine', x: 4.4, y: 52.6 },

  // ---- 4. The direct road (72-100): a gust along the right, wall to wall
  { k: 'wind', x: 0, y: 53.6, w: 9, h: 16, fx: 0, fy: 12 },
  { k: 'plat', x: 6, y: 55.6, w: 3, type: 'cloud' },
  { k: 'plat', x: 2.4, y: 59.6, w: 3, type: 'cloud' },
  { k: 'mote', x: 6.8, y: 62 },
  { k: 'plat', x: 6, y: 63.6, w: 3, type: 'cloud' },
  { k: 'enemy', x: 4.5, y: 67.6, type: 'bird', path: [8, 1], period: 240, phase: 60 },
  { k: 'plat', x: 2.4, y: 66, w: 3, type: 'dissolve' },
  { k: 'plat', x: 6, y: 68.4, w: 3, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 71.4 },
  { k: 'plat', x: 2.6, y: 70.8, w: 3, type: 'moving', move: { dx: 2.6, dy: 0, period: 210 } },
  { k: 'plat', x: 6, y: 73.2, w: 3, type: 'dissolve' },
  { k: 'shrine', x: 7.2, y: 73.2 },
  { k: 'plat', x: 2.6, y: 75.6, w: 3, type: 'cloud' },
  { k: 'plat', x: 0, y: 76.6, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 0.5, y: 77.6 },
  { k: 'mote', x: 2.1, y: 77.6 },

  // ---- 4b. Spray ridge (flowing hops, side winds)
  { k: 'plat', x: 6, y: 78, w: 3, type: 'crumble' },
  { k: 'mote', x: 7.2, y: 79 },
  { k: 'plat', x: 2.8, y: 80.4, w: 3, type: 'crumble' },
  { k: 'enemy', x: 4.5, y: 84.8, type: 'bird', path: [1, 8], period: 260, phase: 30 },
  { k: 'plat', x: 6, y: 82.8, w: 3, type: 'moving', move: { dx: -2, dy: 0, period: 200 } },
  { k: 'plat', x: 2.8, y: 85.2, w: 3 },
  { k: 'shrine', x: 4.2, y: 85.2 },
  { k: 'plat', x: 6, y: 87.6, w: 3, type: 'dissolve' },
  { k: 'plat', x: 0, y: 88.6, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 0.5, y: 89.6 },
  { k: 'mote', x: 2.1, y: 89.6 },
  { k: 'plat', x: 2.8, y: 90, w: 3, type: 'dissolve' },
  { k: 'plat', x: 6, y: 92.4, w: 3 },
  { k: 'plat', x: 2.8, y: 94.8, w: 3, type: 'moving', move: { dx: 2.6, dy: 0, period: 190, phase: 50 } },
  { k: 'plat', x: 6, y: 97.2, w: 3, type: 'dissolve' },
  { k: 'mote', x: 7.4, y: 98.2 },
  { k: 'plat', x: 2.8, y: 99.6, w: 3 },
  { k: 'shrine', x: 4.2, y: 99.6 },

  // ---- 5. Summit (100-118): the mountain falls behind
  { k: 'plat', x: 6, y: 102, w: 3, type: 'dissolve' },
  { k: 'plat', x: 2.8, y: 104.4, w: 3, type: 'dissolve' },
  { k: 'mote', x: 1.4, y: 105.4 },
  { k: 'plat', x: 6, y: 106.8, w: 3, type: 'cloud' },
  { k: 'plat', x: 2.8, y: 109.2, w: 3, type: 'cloud' },
  { k: 'mote', x: 4.4, y: 110.2 },
  { k: 'plat', x: 5.6, y: 111.6, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 2.4, y: 114, w: 4, type: 'cloud' },
  { k: 'mote', x: 4, y: 115 },
  { k: 'goal', x: 1.5, y: 115.4, w: 6, h: 3 },
];

const base: Level = {
  day: 20,
  title: 'Mainaka',
  width: 9,
  height: 119,
  theme: 'ocean',
  start: { x: 2.2, y: 0 },
  tiles: t,
  parTimeSec: 45,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'rise',
  pre: ['From the waves a golden mountain rises, and a gentle voice calls.', 'Mainaka offers rest, honouring the Wind God who was his friend.', 'Hanuman bows. He has a promise to keep.'],
  post: ['He touches the peak in thanks, and flies on.', 'Duty first. The sea is wide, and the day is long.'],
};

// every fight is on open ground: climb, fight, walk out to the right, climb on
const climb20 = withArenas(base, [
  { ledge: 26.2, foes: [
    { k: 'enemy', x: 6.8, y: 0, type: 'rakshasa', hp: 2, atk: 'throw' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2 },
  ] },
  { ledge: 47.8, foes: [
    { k: 'enemy', x: 6.5, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2 },
  ] },
  { ledge: 92.4, foes: [
    { k: 'enemy', x: 7, y: 0, type: 'rakshasa', hp: 3, atk: 'throw' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
  ] },
]);

// the journey: down into the sea; Mainaka rises beneath him
export const day20 = journey(climb20, [
  { k: 'run', len: 30, seed: 2020, d: 0.5 },
  { k: 'dive', depth: 28, seed: 2021, d: 0.45, haz: 'spike', movers: true },
  'climb',
]);
