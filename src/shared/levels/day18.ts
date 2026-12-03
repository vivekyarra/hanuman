import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 18 — Jambavan Reminds You. "Son of the Wind, remember who you are." The Shakti bar fills for good.
// Seals work again: a celebratory grow/shrink playground. Each gate is a floor ledge with a seal, a full-width lid and a ledge beyond.
// Each ledge makes Hanuman visibly larger (growPerLedge).

const t: Tile[] = [
  // ---- 1. Mount Mahendra's foot (0-12): a calm start; the old strength is just a memory
  { k: 'bubble', y: 5.5, who: 'Jambavan', text: 'Remember who you are.' },
  { k: 'trigger', y: 4.4, event: 'fillShakti' },
  { k: 'plat', x: 4.6, y: 2.2, w: 3.6 },
  { k: 'mote', x: 6.4, y: 3.2 },
  { k: 'plat', x: 1, y: 4.5, w: 3.4 },
  { k: 'mote', x: 2.6, y: 5.5 },
  { k: 'plat', x: 4.6, y: 6.8, w: 3.2 },
  { k: 'shrine', x: 5.4, y: 6.8 },
  { k: 'mote', x: 6.2, y: 7.8 },
  { k: 'bubble', y: 9.2, who: 'Hanuman', text: 'I remember.' },
  { k: 'plat', x: 1.2, y: 9.1, w: 3 },
  // ---- 2. the first gate (11-20): stand in the sun-seal, grow, and burst the stone lid
  { k: 'plat', x: 3.4, y: 11.4, w: 2.4 },
  { k: 'seal', x: 4.6, y: 11.9, power: 'grow' },
  { k: 'block', x: 0, y: 13.25, w: 9, h: 0.3, type: 'brittle' },
  { k: 'hint', x: 4.6, y: 12.9, text: 'Stand in the seal' },
  { k: 'plat', x: 5.4, y: 13.6, w: 3 },
  { k: 'mote', x: 6.9, y: 14.6 },
  { k: 'block', x: 7.4, y: 11.4, w: 1.2, h: 0.7, type: 'brittle' },
  { k: 'mote', x: 8, y: 11.8 },
  { k: 'plat', x: 2, y: 15.9, w: 3 },
  { k: 'plat', x: 5.4, y: 18.2, w: 2.8 },
  { k: 'mote', x: 6.8, y: 19.2 },
  // ---- 3. cloud-high ledges (20-36): you are mighty now; birds cannot turn you aside
  { k: 'plat', x: 1.6, y: 20.5, w: 3 },
  { k: 'enemy', x: 4.5, y: 22.5, type: 'bird', path: [1, 8], period: 280, phase: 0 },
  { k: 'plat', x: 4.8, y: 22.8, w: 2.8 },
  { k: 'mote', x: 6.2, y: 23.8 },
  { k: 'plat', x: 1.4, y: 25.1, w: 2.8 },
  { k: 'mote', x: 2.8, y: 26.1 },
  { k: 'shrine', x: 2.8, y: 25.1 },
  { k: 'plat', x: 4.4, y: 27.4, w: 2.6, type: 'dissolve' },
  { k: 'plat', x: 1.4, y: 29.7, w: 3 },
  { k: 'mote', x: 2.9, y: 30.7 },
  { k: 'plat', x: 4.4, y: 32, w: 2.8, type: 'moving', move: { dx: 2.6, dy: 0, period: 260 } },
  { k: 'mote', x: 6, y: 33.2 },
  // ---- 4. the bramble canopy (36-48): a thicket only a giant can wade through
  { k: 'plat', x: 3.2, y: 34.3, w: 2.4 },
  { k: 'seal', x: 4.4, y: 34.8, power: 'grow' },
  { k: 'hazard', x: 0, y: 36.15, w: 9, h: 0.4, type: 'thorn' },
  { k: 'hint', x: 4.4, y: 35.8, text: 'Grow through thorns' },
  { k: 'plat', x: 5.6, y: 36.5, w: 3 },
  { k: 'mote', x: 7.1, y: 37.5 },
  { k: 'plat', x: 2, y: 38.8, w: 3 },
  { k: 'mote', x: 3.5, y: 39.8 },
  { k: 'plat', x: 5.2, y: 41.1, w: 2.8 },
  // ---- 5. the narrow crevice (48-62): a lotus-seal makes you small enough to slip through
  { k: 'plat', x: 1.6, y: 43.4, w: 3 },
  { k: 'mote', x: 3.1, y: 44.4 },
  { k: 'plat', x: 4.2, y: 45.7, w: 2.4 },
  { k: 'seal', x: 5.4, y: 46.2, power: 'shrink' },
  { k: 'gap', x: 0, y: 47.550000000000004, w: 9, h: 0.3 },
  { k: 'hint', x: 5.4, y: 47.2, text: 'Stand in the lotus' },
  { k: 'mote', x: 5.4, y: 46.800000000000004 },
  { k: 'plat', x: 1, y: 47.9, w: 3 },
  { k: 'mote', x: 2.5, y: 48.9 },
  { k: 'shrine', x: 2.5, y: 47.9 },
  { k: 'gap', x: 3.6, y: 45.7, w: 1.2, h: 0.7 },
  { k: 'mote', x: 4.2, y: 46.1 },
  { k: 'plat', x: 4.4, y: 50.2, w: 2.8 },
  { k: 'mote', x: 5.8, y: 51.2 },
  { k: 'plat', x: 1.6, y: 52.5, w: 2.8 },
  { k: 'enemy', x: 4.5, y: 54.5, type: 'bird', path: [1, 8], period: 240, phase: 60 },
  // ---- 6. the playground (62-92): grow and shrink back to back, rockfall to smash or dodge
  { k: 'plat', x: 4.8, y: 54.8, w: 3 },
  { k: 'mote', x: 6.3, y: 55.8 },
  { k: 'enemy', x: 2.4, y: 62.8, type: 'boulder', path: [7], period: 220, phase: 0 },
  { k: 'plat', x: 1.4, y: 57.1, w: 3 },
  { k: 'mote', x: 2.9, y: 58.1 },
  { k: 'plat', x: 5, y: 59.4, w: 2.4 },
  { k: 'seal', x: 6.2, y: 59.9, power: 'grow' },
  { k: 'block', x: 0, y: 61.25, w: 9, h: 0.3, type: 'brittle' },
  { k: 'hint', x: 6.2, y: 60.9, text: 'Grow again' },
  { k: 'plat', x: 1.4, y: 61.6, w: 2.6 },
  { k: 'mote', x: 2.7, y: 62.6 },
  { k: 'plat', x: 5.4, y: 63.9, w: 3 },
  { k: 'plat', x: 2, y: 66.2, w: 2.8, type: 'dissolve' },
  { k: 'mote', x: 3.4, y: 67.2 },
  { k: 'plat', x: 5, y: 68.5, w: 2.8 },
  { k: 'shrine', x: 6.4, y: 68.5 },
  { k: 'enemy', x: 7, y: 76.5, type: 'boulder', path: [7], period: 200, phase: 80 },
  { k: 'plat', x: 1.6, y: 70.8, w: 2.8 },
  { k: 'mote', x: 3, y: 71.8 },
  { k: 'plat', x: 4.4, y: 73.1, w: 2.4 },
  { k: 'seal', x: 5.6000000000000005, y: 73.6, power: 'shrink' },
  { k: 'gap', x: 0, y: 74.94999999999999, w: 9, h: 0.3 },
  { k: 'hint', x: 5.6000000000000005, y: 74.6, text: 'Shrink again' },
  { k: 'mote', x: 5.6, y: 74.19999999999999 },
  { k: 'plat', x: 1.2, y: 75.3, w: 3 },
  { k: 'plat', x: 4.6, y: 77.6, w: 2.8 },
  { k: 'mote', x: 6, y: 78.6 },
  // ---- 7. the summit climb (92-122): each ledge makes Hanuman larger; one last great stone
  { k: 'plat', x: 1.4, y: 79.9, w: 2.8, type: 'crumble' },
  { k: 'plat', x: 4.4, y: 82.2, w: 2.8 },
  { k: 'mote', x: 5.8, y: 83.2 },
  { k: 'plat', x: 1.6, y: 84.5, w: 2.8, type: 'moving', move: { dx: 2.6, dy: 0, period: 240 } },
  { k: 'plat', x: 5.8, y: 86.8, w: 2.8 },
  { k: 'mote', x: 7.2, y: 87.8 },
  { k: 'enemy', x: 4.5, y: 88.8, type: 'bird', path: [1, 8], period: 230, phase: 40 },
  { k: 'plat', x: 2, y: 89.1, w: 3 },
  { k: 'shrine', x: 3.5, y: 89.1 },
  { k: 'plat', x: 5.2, y: 91.4, w: 2.8 },
  { k: 'mote', x: 6.6, y: 92.4 },
  { k: 'plat', x: 2.4, y: 93.7, w: 2.4 },
  { k: 'seal', x: 3.5999999999999996, y: 94.2, power: 'grow' },
  { k: 'block', x: 0, y: 95.55, w: 9, h: 0.3, type: 'brittle' },
  { k: 'hint', x: 3.5999999999999996, y: 95.2, text: 'Break the mountain' },
  { k: 'plat', x: 4.8, y: 95.9, w: 3.4 },
  { k: 'mote', x: 6.5, y: 96.9 },
  { k: 'deco', x: 6.4, y: 95.9, kind: 'mahendraPeak', s: 2 },
  { k: 'goal', x: 2.5, y: 96.9, w: 4, h: 3 },
];

const base: Level = {
  day: 18,
  title: 'Jambavan Reminds You',
  width: 9,
  height: 100,
  theme: 'himalaya',
  start: { x: 2.2, y: 0 },
  growPerLedge: true,
  heroForm: 'mace',
  gada: true,
  mood: 'rise',
  tiles: t,
  parTimeSec: 55,
  shakti: 'empty',
  pre: [
    '"Son of the Wind, why are you silent?" asks old Jambavan.',
    '"Remember who you are. You can leap the sea."',
    'Strength long forgotten stirs in Hanuman\'s blood.',
  ],
  post: [
    'Hanuman grows, vast as the mountain. The earth trembles.',
    'Mahendra bows beneath his feet.',
  ],
};

// every fight is on open ground: climb, fight, walk out to the right, climb on
const climb18 = withArenas(base, [
  { ledge: 6.8, foes: [
    { k: 'enemy', x: 6.8, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2.2, y: 0, type: 'rakshasa', hp: 2 },
  ], extra: [
    { k: 'hint', x: 4.5, y: 3.4, text: 'Tap toward a foe: smash!' },
  ] },
  { ledge: 38.8, foes: [
    { k: 'enemy', x: 7, y: 0, type: 'rakshasa', hp: 2, atk: 'throw' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2 },
  ] },
  { ledge: 82.2, foes: [
    { k: 'enemy', x: 6.8, y: 0, type: 'rakshasa', hp: 3, atk: 'charge' },
    { k: 'enemy', x: 2, y: 0, type: 'rakshasa', hp: 2, atk: 'throw' },
  ] },
]);

// the journey: the foothills of Mahendra, then up
export const day18 = journey(climb18, [
  { k: 'run', len: 50, seed: 1818, d: 0.5, mix: { foe: 2 } },
  'climb',
]);
