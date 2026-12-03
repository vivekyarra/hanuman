import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 21 — Surasa. Serpent mother: lane strikes, then lotus-seal shrink through blinking jaws (gap bands + fangs).

const t: Tile[] = [
  // ---- 1. Open water (0-14): easy steps, the sky darkens
  { k: 'plat', x: 3.4, y: 2.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'plat', x: 0.8, y: 4.6, w: 3.2, type: 'cloud' },
  { k: 'plat', x: 5, y: 7, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 8 },
  { k: 'plat', x: 1.2, y: 9.4, w: 3.2, type: 'cloud' },
  { k: 'plat', x: 5, y: 11.8, w: 3.4, type: 'cloud' },
  { k: 'shrine', x: 6.4, y: 11.8 },
  { k: 'mote', x: 2.4, y: 14.8 },

  // ---- 2. Serpent's coils (14-60): wide ledges, lane strikes — step out of the glow
  { k: 'hint', x: 4.5, y: 14.8, text: 'Dodge the glow' },
  { k: 'plat', x: 0.6, y: 14.2, w: 4.6, type: 'cloud' },
  { k: 'plat', x: 4, y: 16.6, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 7.4, y: 17.6 },
  { k: 'plat', x: 0.4, y: 19, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 1, y: 20 },
  { k: 'plat', x: 4.2, y: 21.4, w: 4.6, type: 'cloud' },
  { k: 'plat', x: 0.6, y: 23.8, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 24.8 },
  { k: 'plat', x: 4, y: 26.2, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 8, y: 27.2 },
  { k: 'plat', x: 0.4, y: 28.6, w: 4.6, type: 'cloud' },
  { k: 'shrine', x: 1.6, y: 28.6 },
  { k: 'plat', x: 4.2, y: 31, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 0.8, y: 34 },
  { k: 'plat', x: 0.6, y: 33.4, w: 4.6, type: 'cloud' },
  { k: 'plat', x: 4, y: 35.8, w: 4.6, type: 'cloud' },
  { k: 'plat', x: 0.4, y: 38.2, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 4, y: 39.2 },
  { k: 'plat', x: 4.2, y: 40.6, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 7.6, y: 41.6 },
  { k: 'plat', x: 0.6, y: 43, w: 4.6, type: 'cloud' },
  { k: 'plat', x: 4, y: 45.4, w: 4.6, type: 'cloud' },
  { k: 'plat', x: 0.4, y: 47.8, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 8, y: 50.8 },
  { k: 'plat', x: 4.2, y: 50.2, w: 4.6, type: 'cloud' },
  { k: 'shrine', x: 6.6, y: 50.2 },

  // ---- 3. The first mouth (60-72): shrink and slip through
  { k: 'plat', x: 2.8, y: 52.8, w: 3.4 },
  { k: 'hint', x: 4.5, y: 54.6, text: 'Lotus: shrink' },
  { k: 'mote', x: 1.4, y: 53.8 },
  { k: 'plat', x: 3.4, y: 55.2, w: 2.2 },
  { k: 'seal', x: 4.5, y: 55.7, power: 'shrink' },
  { k: 'gap', x: 0, y: 56.5, w: 9, h: 0.6 },
  { k: 'plat', x: 2.7, y: 57.3, w: 3.6 },
  { k: 'mote', x: 6.8, y: 58.3 },
  { k: 'plat', x: 5.4, y: 59.3, w: 3, type: 'cloud' },
  { k: 'plat', x: 1.4, y: 61.3, w: 3, type: 'cloud' },
  { k: 'mote', x: 2.8, y: 62.3 },

  // ---- 4. Fangs (72-92): the jaws blink — time your leap
  { k: 'plat', x: 4.6, y: 63.7, w: 3.2, type: 'cloud' },
  { k: 'shrine', x: 5.6, y: 63.7 },
  { k: 'hint', x: 4.5, y: 65.5, text: 'Wait for the gap' },
  { k: 'plat', x: 3.4, y: 66.1, w: 2.2 },
  { k: 'seal', x: 4.5, y: 66.6, power: 'shrink' },
  { k: 'gap', x: 0, y: 67.4, w: 9, h: 0.6 },
  { k: 'hazard', x: 2.5, y: 67, w: 1.4, h: 1, type: 'spike', blink: { on: 70, off: 70, phase: 0 } },
  { k: 'hazard', x: 5.1, y: 67, w: 1.4, h: 1, type: 'spike', blink: { on: 70, off: 70, phase: 70 } },
  { k: 'plat', x: 2.7, y: 68.2, w: 3.6 },
  { k: 'mote', x: 7, y: 69.4 },
  { k: 'plat', x: 5.8, y: 70.2, w: 3, type: 'cloud' },
  { k: 'plat', x: 1.2, y: 72.4, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 2.6, y: 73.4 },
  { k: 'plat', x: 5, y: 74.8, w: 3.2, type: 'dissolve' },
  { k: 'mote', x: 6.6, y: 75.8 },
  { k: 'plat', x: 1.4, y: 77.2, w: 3.2, type: 'cloud' },
  { k: 'shrine', x: 2.6, y: 77.2 },

  // ---- 5. Surasa's last jaws (92-112): quicker fangs
  { k: 'plat', x: 5, y: 79.6, w: 3.2, type: 'cloud' },
  { k: 'plat', x: 3.4, y: 82, w: 2.2 },
  { k: 'seal', x: 4.5, y: 82.5, power: 'shrink' },
  { k: 'gap', x: 0, y: 83.3, w: 9, h: 0.6 },
  { k: 'hazard', x: 2.5, y: 82.9, w: 1.4, h: 1, type: 'spike', blink: { on: 55, off: 55, phase: 0 } },
  { k: 'hazard', x: 5.1, y: 82.9, w: 1.4, h: 1, type: 'spike', blink: { on: 55, off: 55, phase: 55 } },
  { k: 'plat', x: 2.7, y: 84.1, w: 3.6 },
  { k: 'mote', x: 2.2, y: 85.1 },
  { k: 'plat', x: 5.6, y: 86.1, w: 3, type: 'cloud' },
  { k: 'mote', x: 7.4, y: 87.1 },
  { k: 'plat', x: 1.4, y: 88.5, w: 3.2, type: 'cloud' },
  { k: 'mote', x: 2.8, y: 89.5 },
  { k: 'plat', x: 4.8, y: 90.9, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.4, y: 91.9 },
  { k: 'plat', x: 1.6, y: 93.3, w: 3.6, type: 'cloud' },
  { k: 'shrine', x: 3, y: 93.3 },
  { k: 'plat', x: 5, y: 95.7, w: 3.4, type: 'cloud' },
  { k: 'plat', x: 3.4, y: 98.1, w: 2.2 },
  { k: 'seal', x: 4.5, y: 98.6, power: 'shrink' },
  { k: 'gap', x: 0, y: 99.4, w: 9, h: 0.6 },
  { k: 'hazard', x: 2.5, y: 99, w: 1.4, h: 1, type: 'spike', blink: { on: 50, off: 50, phase: 0 } },
  { k: 'hazard', x: 5.1, y: 99, w: 1.4, h: 1, type: 'spike', blink: { on: 50, off: 50, phase: 50 } },
  { k: 'plat', x: 2.7, y: 100.2, w: 3.6 },
  { k: 'plat', x: 5.6, y: 102.2, w: 3, type: 'cloud' },
  { k: 'plat', x: 2.2, y: 104.6, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 3.6, y: 105.6 },
  { k: 'goal', x: 1.5, y: 106, w: 6, h: 3 },
];

const base: Level = {
  day: 21,
  title: 'Surasa',
  width: 9,
  height: 109,
  theme: 'ocean',
  start: { x: 2.2, y: 0 },
  boss: { kind: 'serpent', lanes: 3, startY: 14, endY: 51.2, intervals: [170, 135, 110], telegraph: 54, strike: 18 },
  tiles: t,
  parTimeSec: 60,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'boss',
  pre: ['The gods send Surasa, mother of serpents, to test him.', 'Her jaws open wide as the sky: "Enter my mouth, as the gods decree."', 'Hanuman smiles. A mountain can also be a seed.'],
  post: ['He slips in and out, unharmed. Surasa blesses him.', 'Cleverness, not force, wins the day.'],
};

// every fight is on open ground: climb, fight, walk out to the right, climb on
const climb21 = withArenas(base, [
  { ledge: 7, foes: [
    { k: 'enemy', x: 6.6, y: 0, type: 'rakshasa', hp: 2 },
    { k: 'enemy', x: 2.4, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
  ] },
  { ledge: 68.2, foes: [
    { k: 'enemy', x: 6.5, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2, atk: 'throw' },
  ] },
]);

// the journey: over the waves, then up out of Surasa's jaws
export const day21 = journey(climb21, [
  { k: 'run', len: 45, seed: 2121, d: 0.5, mix: { foe: 2 } },
  'climb',
]);
