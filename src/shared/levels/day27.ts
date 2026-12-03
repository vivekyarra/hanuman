import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 27 — Lanka Burns. Comeback: rooftop to rooftop, roofs ignite as you touch them; a rising fire chases from below;
// rakshasa guards stand on the burning roofs.

const t: Tile[] = [
  // ---- 1. The first rooftops (0-14): the tail is alight — only forward
  { k: 'plat', x: 3, y: 2.2, w: 3.6 },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'hint', x: 4.5, y: 5.6, text: 'Fire follows!' },
  { k: 'plat', x: 0.6, y: 4.6, w: 3.6 },
  { k: 'mote', x: 2.2, y: 5.6 },
  { k: 'plat', x: 4.8, y: 7, w: 3.6 },
  { k: 'mote', x: 6.4, y: 8 },
  { k: 'plat', x: 0.6, y: 9.4, w: 3.8 },
  { k: 'mote', x: 2.4, y: 10.4 },
  { k: 'plat', x: 4.8, y: 11.8, w: 3.6 },
  { k: 'shrine', x: 6.6, y: 11.8 },

  // ---- 2. Burning thatch (14-40): flames flicker on the roofs
  { k: 'plat', x: 0.8, y: 14.2, w: 3.6 },
  { k: 'mote', x: 2.4, y: 15.2 },
  { k: 'plat', x: 4.2, y: 16.6, w: 4.6 },
  { k: 'hazard', x: 7.2, y: 16.6, w: 1.2, h: 1.1, type: 'fire', blink: { on: 70, off: 60, phase: 0 } },
  { k: 'plat', x: 0.6, y: 19, w: 3.6, type: 'crumble' },
  { k: 'mote', x: 2.2, y: 20 },
  { k: 'plat', x: 4.4, y: 21.4, w: 4.6 },
  { k: 'hazard', x: 4.4, y: 21.4, w: 1.2, h: 1.1, type: 'fire', blink: { on: 70, off: 60, phase: 40 } },
  { k: 'mote', x: 7.6, y: 22.4 },
  { k: 'plat', x: 0.2, y: 23.8, w: 4.6 },
  { k: 'hazard', x: 3.4, y: 23.8, w: 1.2, h: 1.1, type: 'fire', blink: { on: 70, off: 60, phase: 0 } },
  { k: 'plat', x: 4.8, y: 26.2, w: 3.6 },
  { k: 'mote', x: 6.4, y: 27.2 },
  { k: 'plat', x: 0.6, y: 28.6, w: 3.6, type: 'crumble' },
  { k: 'mote', x: 2.2, y: 29.6 },
  { k: 'plat', x: 4.2, y: 31, w: 4.6 },
  { k: 'hazard', x: 7.2, y: 31, w: 1.2, h: 1.1, type: 'fire', blink: { on: 65, off: 65, phase: 20 } },
  { k: 'plat', x: 0.6, y: 33.4, w: 3.8 },
  { k: 'shrine', x: 2.5, y: 33.4 },
  { k: 'plat', x: 4.8, y: 35.8, w: 3.6, type: 'crumble' },
  { k: 'mote', x: 6.4, y: 36.8 },

  // ---- 3. The palace of fire (40-68): beams and sparks
  { k: 'hint', x: 4.5, y: 37.8, text: 'Sun-seal: ignore sparks' },
  { k: 'plat', x: 1, y: 38.2, w: 3.4 },
  { k: 'seal', x: 2.7, y: 38.7, power: 'grow' },
  { k: 'hazard', x: 2, y: 41.4, w: 5, h: 1, type: 'ember', blink: { on: 90, off: 40, phase: 0 } },
  { k: 'plat', x: 4.8, y: 40.6, w: 3.6 },
  { k: 'mote', x: 6.4, y: 41.6 },
  { k: 'plat', x: 0.2, y: 43, w: 4.6 },
  { k: 'hazard', x: 3.8, y: 43, w: 1.2, h: 1.1, type: 'fire', blink: { on: 70, off: 60, phase: 10 } },
  { k: 'plat', x: 4.8, y: 45.4, w: 3.6, type: 'crumble' },
  { k: 'mote', x: 6.8, y: 46.4 },
  { k: 'plat', x: 0.6, y: 47.8, w: 3.6 },
  { k: 'mote', x: 2.2, y: 48.8 },
  { k: 'plat', x: 4.2, y: 50.2, w: 4.6 },
  { k: 'hazard', x: 4.4, y: 50.2, w: 1.2, h: 1.1, type: 'fire', blink: { on: 60, off: 70, phase: 30 } },
  { k: 'mote', x: 7.6, y: 51.2 },
  { k: 'plat', x: 0.8, y: 52.6, w: 3.4 },
  { k: 'shrine', x: 2.5, y: 52.6 },
  { k: 'mote', x: 2.4, y: 53.6 },
  { k: 'plat', x: 4.8, y: 55, w: 3.6, type: 'dissolve' },
  { k: 'plat', x: 0.2, y: 57.4, w: 4.6 },
  { k: 'hazard', x: 0.6, y: 57.4, w: 1.2, h: 1.1, type: 'fire', blink: { on: 70, off: 60, phase: 0 } },

  // ---- 4. Rooftop run (68-96): wide gaps, leap and trust the wall
  { k: 'plat', x: 4.8, y: 60, w: 3.6 },
  { k: 'plat', x: 0.6, y: 62.6, w: 3 },
  { k: 'mote', x: 2, y: 63.6 },
  { k: 'plat', x: 4.8, y: 65.2, w: 3, type: 'crumble' },
  { k: 'plat', x: 6, y: 67.2, w: 3 },
  { k: 'mote', x: 7.4, y: 68.2 },
  { k: 'plat', x: 2.6, y: 69.6, w: 3, type: 'crumble' },
  { k: 'plat', x: 5.6, y: 72, w: 3.4 },
  { k: 'hazard', x: 7, y: 72, w: 1.2, h: 1.1, type: 'fire', blink: { on: 60, off: 60, phase: 0 } },
  { k: 'plat', x: 1.6, y: 74.4, w: 3.6 },
  { k: 'shrine', x: 3.4, y: 74.4 },
  { k: 'plat', x: 5.2, y: 76.8, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 6.6, y: 77.8 },
  { k: 'plat', x: 0.4, y: 79.2, w: 4.6 },
  { k: 'hazard', x: 3.2, y: 79.2, w: 1.2, h: 1.1, type: 'fire', blink: { on: 60, off: 60, phase: 30 } },
  { k: 'plat', x: 4.8, y: 81.6, w: 3.6 },
  { k: 'mote', x: 6.4, y: 82.6 },

  // ---- 5. The last roofs (96-124): the city burns beneath
  { k: 'plat', x: 0.2, y: 84, w: 4.6 },
  { k: 'hazard', x: 3.8, y: 84, w: 1.2, h: 1.1, type: 'fire', blink: { on: 60, off: 60, phase: 0 } },
  { k: 'mote', x: 1.2, y: 85 },
  { k: 'plat', x: 4.8, y: 86.4, w: 3.6, type: 'crumble' },
  { k: 'plat', x: 0.2, y: 88.8, w: 4.6 },
  { k: 'hazard', x: 0.6, y: 88.8, w: 1.2, h: 1.1, type: 'fire', blink: { on: 55, off: 60, phase: 30 } },
  { k: 'plat', x: 4.8, y: 91.2, w: 3.6 },
  { k: 'mote', x: 6.4, y: 92.2 },
  { k: 'plat', x: 1, y: 93.6, w: 3.4, type: 'crumble' },
  { k: 'plat', x: 4.6, y: 96, w: 4.4 },
  { k: 'hazard', x: 7.2, y: 96, w: 1.2, h: 1.1, type: 'fire', blink: { on: 55, off: 60, phase: 60 } },
  { k: 'mote', x: 5.4, y: 97 },
  { k: 'plat', x: 0.8, y: 98.4, w: 3.6 },
  { k: 'shrine', x: 2.6, y: 98.4 },
  { k: 'plat', x: 4.8, y: 100.8, w: 3.6 },
  { k: 'mote', x: 6.6, y: 101.8 },
  { k: 'plat', x: 1.2, y: 103.2, w: 4 },
  { k: 'mote', x: 3, y: 104.2 },
  { k: 'goal', x: 1.5, y: 104.6, w: 6, h: 3 },
];

const base: Level = {
  day: 27,
  title: 'Lanka Burns',
  width: 9,
  height: 108,
  theme: 'lanka',
  start: { x: 2.2, y: 0 },
  rising: { speed: 0.95, delayTicks: 300, kind: 'fire' },
  tiles: t,
  parTimeSec: 40,
  shakti: 'full',
  burnRoofs: true,
  heroForm: 'mace',
  gada: true,
  mood: 'boss',
  pre: ['They set his tail alight, to shame him before all Lanka.', 'But the fire does not burn the Son of the Wind. Sita has prayed for him.'],
  post: ['From roof to roof he leaps, and the golden city burns behind him.', 'Only Sita\'s grove is untouched. He bows to the sea, and flies home.'],
};

// every fight is on open ground: climb, fight, walk out to the right, climb on
const climb27 = withArenas(base, [
  { ledge: 16.6, foes: [
    { k: 'enemy', x: 5.6, y: 0, type: 'rakshasa', hp: 2 },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
  ] },
  { ledge: 43, foes: [
    { k: 'enemy', x: 6, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2 },
  ] },
  { ledge: 79.2, foes: [
    { k: 'enemy', x: 6.8, y: 0, type: 'rakshasa', hp: 3, atk: 'throw' },
    { k: 'enemy', x: 2.2, y: 0, type: 'rakshasa', hp: 2, atk: 'throw' },
  ] },
]);

// the journey: up through the flames, across the burning rooftops, down into the sea
export const day27 = journey(climb27, [
  'climb',
  { k: 'run', len: 65, seed: 2727, d: 0.55, haz: 'fire', low: 'fire', mix: { foe: 1 } },
  { k: 'dive', depth: 28, seed: 2728, d: 0.5, haz: 'fire', movers: true },
]);
