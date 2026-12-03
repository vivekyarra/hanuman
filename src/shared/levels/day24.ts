import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 24 — Lanka by Night. Stealth: sweeping lamp cones (move), rakshasa guards (shrink past, or smash them), lotus-seals; sleeping-queen beat.

const t: Tile[] = [
  // ---- 1. Over the walls (0-14): quiet rooftops, moonlit
  { k: 'plat', x: 3, y: 2.2, w: 3.6 },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'hint', x: 4.5, y: 5.6, text: 'Stay in the shadows' },
  { k: 'plat', x: 0.6, y: 4.6, w: 3.4 },
  { k: 'plat', x: 4.8, y: 7, w: 3.6 },
  { k: 'mote', x: 6.4, y: 8 },
  { k: 'plat', x: 0.6, y: 9.4, w: 3.6 },
  { k: 'plat', x: 4.6, y: 11.8, w: 3.6 },
  { k: 'shrine', x: 6.4, y: 11.8 },

  // ---- 2. The first lamp (14-34): a cone of light sweeps the roof
  { k: 'plat', x: 1, y: 14.2, w: 3.2 },
  { k: 'mote', x: 2.4, y: 15.2 },
  { k: 'hint', x: 4.5, y: 16, text: 'Light means danger' },
  { k: 'plat', x: 0.6, y: 16.6, w: 8 },
  { k: 'hazard', x: 0, y: 16.5, w: 2, h: 2.8, type: 'lamp', move: { dx: 6, dy: 0, period: 300, phase: 0 } },
  { k: 'mote', x: 7, y: 17.6 },
  { k: 'plat', x: 4.8, y: 19, w: 3.4 },
  { k: 'mote', x: 6.4, y: 20 },
  { k: 'seal', x: 6, y: 19.5, power: 'shrink' },
  { k: 'plat', x: 0.6, y: 21.4, w: 8 },
  { k: 'hazard', x: 6.6, y: 21.3, w: 2, h: 2.8, type: 'lamp', move: { dx: -6, dy: 0, period: 280, phase: 90 } },
  { k: 'mote', x: 2, y: 22.4 },
  { k: 'plat', x: 4.4, y: 23.8, w: 3.4 },
  { k: 'shrine', x: 6.1, y: 23.8 },

  // ---- 3. Sleepless guards (34-58): they pace the rooftops
  { k: 'plat', x: 0.6, y: 26.2, w: 3.6 },
  { k: 'hint', x: 4.5, y: 28, text: 'Lotus: unseen' },
  { k: 'seal', x: 2.4, y: 26.7, power: 'shrink' },
  { k: 'plat', x: 0.4, y: 28.6, w: 8.2 },
  { k: 'mote', x: 7.6, y: 29.6 },
  { k: 'plat', x: 4.8, y: 31, w: 3.4 },
  { k: 'mote', x: 6.4, y: 32 },
  { k: 'plat', x: 0.4, y: 33.4, w: 8.2 },
  { k: 'plat', x: 1, y: 35.8, w: 3.4 },
  { k: 'mote', x: 2.4, y: 36.8 },
  { k: 'plat', x: 0.4, y: 38.2, w: 8.2 },
  { k: 'hazard', x: 0, y: 38.1, w: 2, h: 2.8, type: 'lamp', move: { dx: 6.2, dy: 0, period: 260, phase: 40 } },
  { k: 'mote', x: 1, y: 39.2 },
  { k: 'plat', x: 4.8, y: 40.6, w: 3.6 },
  { k: 'shrine', x: 6.6, y: 40.6 },
  { k: 'mote', x: 6.6, y: 41.6 },

  // ---- 4. The palace (58-84): a sleeping queen
  { k: 'bubble', y: 60, who: 'Hanuman', text: 'Is this Sita?' },
  { k: 'plat', x: 1, y: 43, w: 3.6 },
  { k: 'mote', x: 2.4, y: 44 },
  { k: 'plat', x: 0.4, y: 45.4, w: 8.2 },
  { k: 'plat', x: 4.8, y: 47.8, w: 3.6, type: 'dissolve' },
  { k: 'plat', x: 1, y: 50.2, w: 3.6 },
  { k: 'mote', x: 2.4, y: 51.2 },
  { k: 'bubble', y: 76, who: 'Hanuman', text: 'No. Mandodari, the queen.' },
  { k: 'plat', x: 0.4, y: 52.6, w: 8.2 },
  { k: 'hazard', x: 6.2, y: 52.5, w: 2, h: 2.8, type: 'lamp', move: { dx: -6.2, dy: 0, period: 250, phase: 60 } },
  { k: 'plat', x: 4.4, y: 55, w: 3.6 },
  { k: 'shrine', x: 6.2, y: 55 },
  { k: 'plat', x: 1, y: 57.4, w: 3.4, type: 'crumble' },
  { k: 'seal', x: 2.4, y: 57.9, power: 'shrink' },
  { k: 'plat', x: 0.4, y: 59.8, w: 8.2 },
  { k: 'mote', x: 7.6, y: 60.8 },

  // ---- 5. Through the lamplit courts (84-112): everything watches
  { k: 'plat', x: 4.8, y: 62.2, w: 3.6 },
  { k: 'mote', x: 6.6, y: 63.2 },
  { k: 'plat', x: 0.4, y: 64.6, w: 8.2 },
  { k: 'hazard', x: 0, y: 64.5, w: 2, h: 2.8, type: 'lamp', move: { dx: 6.2, dy: 0, period: 230, phase: 0 } },
  { k: 'plat', x: 4.8, y: 67, w: 3.4 },
  { k: 'mote', x: 6.4, y: 68 },
  { k: 'plat', x: 0.4, y: 69.4, w: 8.2 },
  { k: 'plat', x: 1, y: 71.8, w: 3.4 },
  { k: 'shrine', x: 2.7, y: 71.8 },
  { k: 'plat', x: 0.4, y: 74.2, w: 8.2 },
  { k: 'hazard', x: 6.2, y: 74.1, w: 2, h: 2.8, type: 'lamp', move: { dx: -6.2, dy: 0, period: 220, phase: 30 } },
  { k: 'mote', x: 7.4, y: 75.2 },
  { k: 'plat', x: 4.8, y: 76.6, w: 3.6 },
  { k: 'mote', x: 6.6, y: 77.6 },
  { k: 'plat', x: 1, y: 79, w: 3.4, type: 'dissolve' },
  { k: 'plat', x: 0.4, y: 81.4, w: 8.2 },
  { k: 'plat', x: 4.8, y: 83.8, w: 3.6 },
  { k: 'mote', x: 6.4, y: 84.8 },
  { k: 'plat', x: 1.4, y: 86.2, w: 4 },
  { k: 'mote', x: 3, y: 87.2 },
  { k: 'goal', x: 1.5, y: 87.6, w: 6, h: 3 },
];

const base: Level = {
  day: 24,
  title: 'Lanka by Night',
  width: 9,
  height: 91,
  theme: 'lanka',
  start: { x: 2.2, y: 0 },
  tiles: t,
  parTimeSec: 55,
  shakti: 'full',
  heroForm: 'mace',
  gada: true,
  mood: 'night',
  pre: ['Night falls on Lanka. Hanuman shrinks to the size of a cat.', 'He moves over the rooftops, unseen, searching every palace.', 'Rakshasa guards pace the roofs. Slip past them, or silence them.'],
  post: ['A sleeping queen, jewelled and fair. But no, this is not Sita.', 'Hanuman does not rest. He searches on.'],
};

// every fight is on open ground: climb, fight, walk out to the right, climb on
const climb24 = withArenas(base, [
  { ledge: 28.6, foes: [
    { k: 'enemy', x: 7, y: 0, type: 'guard', hp: 2, atk: 'throw', rate: 170 },
    { k: 'enemy', x: 2, y: 0, type: 'guard', hp: 2 },
  ] },
  { ledge: 45.4, foes: [
    { k: 'enemy', x: 6.5, y: 0, type: 'rakshasa', hp: 3, atk: 'charge' },
    { k: 'enemy', x: 2, y: 0, type: 'guard', hp: 2, atk: 'throw', rate: 170 },
  ] },
  { ledge: 69.4, foes: [
    { k: 'enemy', x: 6.5, y: 0, type: 'rakshasa', hp: 3, atk: 'charge' },
    { k: 'enemy', x: 2.4, y: 0, type: 'guard', hp: 2 },
  ] },
]);

// the journey: Lanka's streets by night: guards in the lanes, then the rooftops
export const day24 = journey(climb24, [
  { k: 'run', len: 40, seed: 2424, d: 0.55, haz: 'fire', low: 'arrow', mix: { foe: 2 }, foe: 'guard' },
  { k: 'arena', foes: [{ k: 'enemy', x: 6.5, y: 0, type: 'guard', hp: 2, atk: 'throw', rate: 170 }, { k: 'enemy', x: 3.4, y: 0, type: 'guard', hp: 2 }] },
  { k: 'run', len: 30, seed: 2425, d: 0.55, haz: 'fire', low: 'arrow', mix: { foe: 1 }, foe: 'guard' },
  'climb',
]);
