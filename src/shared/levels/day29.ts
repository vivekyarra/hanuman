import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 29 — The Mountain. Herb mountain: the false sage Kalanemi (a gada duel) and his crocodile lake; giant sun-seal grow
// smashes whole walls of brittle rock; Bharata's arrow near the top.

const t: Tile[] = [
  // ---- 1. The foothills (0-20): cold air, the first herbs
  { k: 'plat', x: 3, y: 2.2, w: 3.8 },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'hint', x: 4.5, y: 5.6, text: 'Find the herb' },
  { k: 'plat', x: 0.6, y: 4.6, w: 3.8 },
  { k: 'mote', x: 2.2, y: 5.6 },
  { k: 'plat', x: 4.8, y: 7, w: 3.8 },
  { k: 'plat', x: 0.6, y: 9.4, w: 3.8 },
  { k: 'mote', x: 2.2, y: 10.4 },
  { k: 'plat', x: 4.8, y: 11.8, w: 3.8, type: 'dissolve' },
  { k: 'plat', x: 0.6, y: 14.2, w: 3.8 },
  { k: 'mote', x: 2.2, y: 15.2 },
  { k: 'plat', x: 4.8, y: 16.6, w: 3.8 },
  { k: 'plat', x: 0.6, y: 19, w: 3.8 },
  { k: 'mote', x: 2.2, y: 20 },
  { k: 'shrine', x: 2.5, y: 19 },

  // ---- 2. The herb meadows (20-44): glowing plants everywhere — which one?
  { k: 'plat', x: 0.6, y: 21.4, w: 3.8 },
  { k: 'mote', x: 2.2, y: 22.4 },
  { k: 'plat', x: 4.8, y: 23.8, w: 3.8 },
  { k: 'mote', x: 6.4, y: 24.8 },
  // the sage's lake: a crocodile lurks between the lotus pads (strike it from above, or just leap past)
  { k: 'plat', x: 4.8, y: 28.6, w: 3.8 },
  { k: 'mote', x: 6.4, y: 29.6 },

  // ---- 2b. Kalanemi (31-36): the 'sage' is Ravana's demon. Dodge his blow, strike when he reels.
  { k: 'plat', x: 0.6, y: 31, w: 3.8 },
  { k: 'shrine', x: 2.2, y: 31 },
  { k: 'plat', x: 4.8, y: 33.4, w: 3.8 },
  { k: 'mote', x: 6.6, y: 34.4 },
  { k: 'plat', x: 3, y: 35.8, w: 3 },
  { k: 'plat', x: 4.8, y: 38.2, w: 3.8 },
  { k: 'mote', x: 6.4, y: 39.2 },
  { k: 'plat', x: 0.6, y: 40.6, w: 3.8 },
  { k: 'mote', x: 2.2, y: 41.6 },
  { k: 'shrine', x: 2.5, y: 40.6 },

  // ---- 3. Falling stone (44-66): the mountain shrugs off boulders
  { k: 'enemy', x: 2.2, y: 51.6, type: 'boulder', path: [9], period: 260 },
  { k: 'plat', x: 0.6, y: 43, w: 3.8 },
  { k: 'plat', x: 4.8, y: 45.4, w: 3.8 },
  { k: 'mote', x: 6.4, y: 46.4 },
  { k: 'plat', x: 0.6, y: 47.8, w: 3.8 },
  { k: 'plat', x: 4.8, y: 50.2, w: 3.8 },
  { k: 'enemy', x: 6.8, y: 56.2, type: 'boulder', path: [6], period: 240, phase: 80 },
  { k: 'plat', x: 0.6, y: 52.6, w: 3.8 },
  { k: 'plat', x: 4.8, y: 55, w: 3.8, type: 'crumble' },
  { k: 'plat', x: 0.6, y: 57.4, w: 3.8 },
  { k: 'mote', x: 2.2, y: 58.4 },
  { k: 'plat', x: 4.8, y: 59.8, w: 3.8 },
  { k: 'plat', x: 0.6, y: 62.2, w: 3.8, type: 'crumble' },
  { k: 'mote', x: 2.2, y: 63.2 },
  { k: 'shrine', x: 2.5, y: 62.2 },

  // ---- 4. The Mountain itself (66-100): too many herbs — grow, and lift it all!
  { k: 'plat', x: 4, y: 64.6, w: 3.6 },
  { k: 'hint', x: 4.5, y: 66.4, text: 'Giant sun-seal!' },
  { k: 'plat', x: 3.2, y: 67, w: 2.6 },
  { k: 'seal', x: 4.5, y: 67.5, power: 'grow' },
  { k: 'block', x: 0, y: 68.6, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 2.1, y: 69.4, w: 3.6 },
  { k: 'mote', x: 7.6, y: 68.5 },
  { k: 'block', x: 0, y: 71, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 3.9, y: 71.8, w: 3.6 },
  { k: 'mote', x: 1.2, y: 70.9 },
  { k: 'block', x: 0, y: 73.4, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 2.1, y: 74.2, w: 3.6 },
  { k: 'mote', x: 7.6, y: 73.3 },
  { k: 'mote', x: 1.4, y: 75.2 },
  { k: 'mote', x: 7.4, y: 75.2 },
  { k: 'plat', x: 0.6, y: 76.6, w: 3.8 },
  { k: 'shrine', x: 2.5, y: 76.6 },
  { k: 'plat', x: 4.8, y: 79, w: 3.8 },
  { k: 'mote', x: 6.6, y: 80 },
  { k: 'plat', x: 0.6, y: 81.4, w: 3.8 },
  { k: 'plat', x: 4.8, y: 83.8, w: 3.8 },
  { k: 'plat', x: 3.2, y: 86.2, w: 2.6 },
  { k: 'seal', x: 4.5, y: 86.7, power: 'grow' },
  { k: 'block', x: 0, y: 87.8, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 2.1, y: 88.6, w: 3.6 },
  { k: 'mote', x: 7.6, y: 87.7 },
  { k: 'block', x: 0, y: 90.2, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 3.9, y: 91, w: 3.6 },
  { k: 'mote', x: 1.2, y: 90.1 },
  { k: 'block', x: 0, y: 92.6, w: 9, h: 0.8, type: 'brittle' },
  { k: 'plat', x: 2.1, y: 93.4, w: 3.6 },
  { k: 'mote', x: 7.6, y: 92.5 },
  { k: 'mote', x: 2, y: 94.4 },
  { k: 'plat', x: 1, y: 95.8, w: 3.6 },
  { k: 'shrine', x: 2.8, y: 95.8 },

  // ---- 5. Ayodhya below (100-128): the mountain in his hands, the road home
  { k: 'plat', x: 4.8, y: 98.2, w: 3.8, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 99.2 },
  { k: 'plat', x: 1, y: 100.6, w: 3.8, type: 'cloud' },
  { k: 'bubble', y: 105.6, who: 'Bharata', text: 'Who flies over Ayodhya?' },
  { k: 'hazard', x: 0, y: 105.6, w: 1.6, h: 0.4, type: 'arrow', blink: { on: 24, off: 120, phase: 0 }, move: { dx: 7.4, dy: 0, period: 150 } },
  { k: 'plat', x: 4.8, y: 103, w: 3.8 },
  { k: 'mote', x: 6.6, y: 104 },
  { k: 'plat', x: 1, y: 105.4, w: 3.8 },
  { k: 'hazard', x: 0, y: 110.2, w: 1.6, h: 0.4, type: 'arrow', blink: { on: 24, off: 110, phase: 50 }, move: { dx: 7.4, dy: 0, period: 140, phase: 70 } },
  { k: 'plat', x: 4.8, y: 107.8, w: 3.8, type: 'dissolve' },
  { k: 'mote', x: 6.6, y: 108.8 },
  { k: 'plat', x: 1, y: 110.2, w: 3.8 },
  { k: 'shrine', x: 2.9, y: 110.2 },
  { k: 'plat', x: 4.8, y: 112.6, w: 3.8 },
  { k: 'mote', x: 6.6, y: 113.6 },
  { k: 'bubble', y: 118.6, who: 'Hanuman', text: 'I serve Rama, noble prince.' },
  { k: 'plat', x: 1.4, y: 115, w: 4.4 },
  { k: 'mote', x: 3, y: 116 },
  { k: 'goal', x: 1.5, y: 116.4, w: 6, h: 3 },
];

const base: Level = {
  day: 29,
  title: 'The Mountain',
  width: 9,
  height: 120,
  theme: 'himalaya',
  start: { x: 2.2, y: 0 },
  tiles: t,
  parTimeSec: 68,
  shakti: 'full',
  moteKind: 'herb',
  heroForm: 'mace',
  gada: true,
  mood: 'rise',
  pre: ['On the Himalaya, a thousand herbs glow in the dark. Which one is Sanjeevani?', 'A holy sage offers rest by his lake. His eyes are a demon\'s: Kalanemi.', 'No time to search. Hanuman will carry the whole mountain.'],
  post: ['Bharata sees a vast shape in the sky and looses an arrow. Hanuman falls, then rises.', 'Told of Rama\'s need, Bharata bows. The flight goes on.'],
};

// the sage's lake shore (his crocodiles crawl out), then Kalanemi unmasked
const climb29 = withArenas(base, [
  { ledge: 23.8, foes: [
    { k: 'enemy', x: 6.4, y: 0, type: 'croc', hp: 3, look: 'croc' },
    { k: 'enemy', x: 2.2, y: 0, type: 'croc', hp: 2, look: 'croc' },
  ], extra: [
    { k: 'bubble', y: 0, who: 'Sage', text: 'Rest, son. Bathe in my lake.' },
    { k: 'hint', x: 4.5, y: 3.4, text: 'Smash them from above' },
  ] },
  { ledge: 62.2, h: 6.5, foes: [
    { k: 'enemy', x: 6, y: 0, type: 'boss', path: [1.6, 7.4], hp: 8, name: 'Kalanemi', look: 'kalanemi', duel: { walk: 60, windup: 60, strike: 18, vuln: 150, moves: ['slam', 'sweep', 'throw'], shot: 'fire' } },
  ], extra: [
    { k: 'bubble', y: 0.5, who: 'Kalanemi', text: 'No sage. Your death!' },
    { k: 'hint', x: 4.5, y: 3.4, text: 'Strike when he reels' },
  ] },
]);

// the journey: the mountain road, then up to the herbs past Kalanemi
export const day29 = journey(climb29, [
  { k: 'run', len: 50, seed: 2929, d: 0.6, mix: { boulder: 1, foe: 2 } },
  'climb',
]);
