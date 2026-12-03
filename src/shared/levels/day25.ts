import { journey } from './journey';
import type { Level, Tile } from '../types';
import { withArenas } from './arena';

// DAY 25 — Ashoka Grove. Gentle, emotional climb to Sita; then Hanuman wrecks the grove: Jambumali, then a duel with Akshaya Kumara.

const t: Tile[] = [
  // ---- 1. The grove floor (0-20): soft, wide branches
  { k: 'plat', x: 3, y: 2.2, w: 4, type: 'branch' },
  { k: 'mote', x: 5, y: 3.2 },
  { k: 'hint', x: 4.5, y: 5.6, text: 'A quiet grove' },
  { k: 'plat', x: 0.4, y: 4.5, w: 4, type: 'branch' },
  { k: 'mote', x: 1.6, y: 5.5 },
  { k: 'plat', x: 4.8, y: 6.8, w: 4, type: 'branch' },
  { k: 'mote', x: 7, y: 7.8 },
  { k: 'plat', x: 0.4, y: 9.1, w: 4, type: 'branch' },
  { k: 'mote', x: 2.2, y: 10.1 },
  { k: 'plat', x: 4.8, y: 11.4, w: 4, type: 'branch' },
  { k: 'mote', x: 6.4, y: 12.4 },
  { k: 'plat', x: 0.6, y: 13.7, w: 4, type: 'branch' },
  { k: 'mote', x: 2.4, y: 14.7 },
  { k: 'plat', x: 4.6, y: 16, w: 4, type: 'branch' },
  { k: 'shrine', x: 6.6, y: 16 },

  // ---- 2. Blossom boughs (20-44): the branches sway gently
  { k: 'plat', x: 0.6, y: 18.3, w: 3.8, type: 'branch' },
  { k: 'mote', x: 2, y: 19.3 },
  { k: 'plat', x: 4.6, y: 20.6, w: 3.8, type: 'moving', move: { dx: 1.4, dy: 0, period: 260 } },
  { k: 'mote', x: 6, y: 21.6 },
  { k: 'plat', x: 0.6, y: 22.9, w: 3.8, type: 'branch' },
  { k: 'plat', x: 4.8, y: 25.2, w: 3.6, type: 'branch' },
  { k: 'mote', x: 6.6, y: 26.2 },
  { k: 'bubble', y: 30, who: 'Hanuman', text: 'So many flowers, so much sorrow.' },
  { k: 'plat', x: 0.6, y: 27.5, w: 3.8, type: 'branch' },
  { k: 'mote', x: 2.4, y: 28.5 },
  { k: 'mote', x: 5.4, y: 31.5 },
  { k: 'plat', x: 4.6, y: 29.8, w: 3.6, type: 'branch' },
  { k: 'mote', x: 6.4, y: 30.8 },
  { k: 'plat', x: 0.8, y: 32.1, w: 3.6, type: 'branch' },
  { k: 'shrine', x: 2.6, y: 32.1 },
  { k: 'plat', x: 4.4, y: 34.4, w: 3.6, type: 'moving', move: { dx: 1.8, dy: 0, period: 280, phase: 90 } },
  { k: 'plat', x: 1, y: 36.7, w: 3.6, type: 'branch' },
  { k: 'mote', x: 2.4, y: 37.7 },

  // ---- 3. A rakshasi's shadow (44-66): the breeze lifts you softly
  { k: 'wind', x: 0, y: 37.7, w: 9, h: 10, fx: 0, fy: 7 },
  { k: 'plat', x: 4.6, y: 39.2, w: 3.6, type: 'branch' },
  { k: 'mote', x: 6.4, y: 40.2 },
  { k: 'plat', x: 0.8, y: 41.7, w: 3.6, type: 'branch' },
  { k: 'mote', x: 2.4, y: 42.7 },
  { k: 'plat', x: 4.8, y: 44.2, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 6.6, y: 45.2 },
  { k: 'plat', x: 1, y: 46.7, w: 3.6, type: 'branch' },
  { k: 'plat', x: 4.6, y: 49, w: 3.8, type: 'branch' },

  // ---- 3b. The lotus pond (66-88): pads that bob and a still pool of light
  { k: 'plat', x: 0.6, y: 51.3, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 2, y: 52.3 },
  { k: 'plat', x: 4.6, y: 53.6, w: 3.4, type: 'moving', move: { dx: 1.6, dy: 0, period: 250 } },
  { k: 'mote', x: 6.2, y: 54.6 },
  { k: 'plat', x: 0.8, y: 55.9, w: 3.6, type: 'cloud' },
  { k: 'plat', x: 4.8, y: 58.2, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 59.2 },
  { k: 'plat', x: 0.8, y: 60.5, w: 3.6, type: 'dissolve' },
  { k: 'mote', x: 2.4, y: 61.5 },
  { k: 'plat', x: 4.8, y: 62.8, w: 3.6, type: 'cloud' },
  { k: 'shrine', x: 6.6, y: 62.8 },
  { k: 'plat', x: 0.8, y: 65.1, w: 3.6, type: 'cloud' },
  { k: 'plat', x: 4.6, y: 67.4, w: 3.4, type: 'moving', move: { dx: 1.6, dy: 0, period: 250, phase: 120 } },
  { k: 'mote', x: 6.2, y: 68.4 },
  { k: 'plat', x: 0.8, y: 69.7, w: 3.6, type: 'cloud' },
  { k: 'mote', x: 2.4, y: 70.7 },

  // ---- 3c. Fireflies (88-102): a winding stair of boughs
  { k: 'plat', x: 0.7, y: 72.1, w: 3.6, type: 'branch' },
  { k: 'plat', x: 4.8, y: 74.5, w: 3.6, type: 'branch' },
  { k: 'mote', x: 6.6, y: 75.5 },
  { k: 'plat', x: 0.7, y: 76.9, w: 3.6, type: 'dissolve' },
  { k: 'plat', x: 4.8, y: 79.3, w: 3.6, type: 'branch' },
  { k: 'shrine', x: 6.6, y: 79.3 },
  { k: 'plat', x: 0.7, y: 81.7, w: 3.6, type: 'branch' },
  { k: 'mote', x: 2.4, y: 82.7 },
  { k: 'plat', x: 4.8, y: 84.1, w: 3.6, type: 'branch' },

  // ---- 4. The Ashoka tree (66-90): Sita sits beneath its crown
  { k: 'plat', x: 0.8, y: 86.4, w: 3.8, type: 'branch' },
  { k: 'mote', x: 2.4, y: 87.4 },
  { k: 'plat', x: 4.8, y: 88.7, w: 3.6, type: 'branch' },
  { k: 'mote', x: 6.6, y: 89.7 },
  { k: 'bubble', y: 92.7, who: 'Sita', text: 'Who speaks of my Rama?' },
  { k: 'plat', x: 1, y: 91, w: 3.6, type: 'branch' },
  { k: 'hint', x: 4.5, y: 93.2, text: 'Almost there' },
  { k: 'plat', x: 4.8, y: 93.3, w: 3.6, type: 'branch' },
  { k: 'mote', x: 6.4, y: 94.3 },
  { k: 'bubble', y: 97.3, who: 'Hanuman', text: 'Mother, I bring Rama\'s ring.' },
  { k: 'plat', x: 1, y: 95.6, w: 3.8, type: 'branch' },
  { k: 'mote', x: 2.4, y: 96.6 },
  { k: 'plat', x: 4.6, y: 97.9, w: 3.8, type: 'branch' },
  { k: 'plat', x: 1.4, y: 100.2, w: 4.2, type: 'branch' },
  { k: 'mote', x: 3, y: 101.2 },
  { k: 'shrine', x: 4.6, y: 100.2 },

  // ---- 5. The grove in ruins (100-112): Ravana's warriors come; Jambumali leads them
  { k: 'bubble', y: 101.4, who: 'Hanuman', text: 'Now Lanka will know Rama.' },
  { k: 'plat', x: 4.6, y: 107.4, w: 4, type: 'branch' },
  { k: 'plat', x: 0.6, y: 109.8, w: 4, type: 'branch' },
  { k: 'shrine', x: 2.6, y: 109.8 },

  // ---- 6. Akshaya Kumara (112-120): Ravana's young son. Dodge his blow, strike when he reels.
  { k: 'plat', x: 3, y: 117, w: 3, type: 'branch' },
  { k: 'plat', x: 1.4, y: 119.4, w: 4.2, type: 'branch' },
  { k: 'goal', x: 1.5, y: 120.8, w: 6, h: 3 },
];

const base: Level = {
  day: 25,
  title: 'Ashoka Grove',
  width: 9,
  height: 124,
  theme: 'forest',
  start: { x: 2.2, y: 0 },
  tiles: t,
  parTimeSec: 68,
  shakti: 'full',
  moteKind: 'lotus',
  heroForm: 'mace',
  gada: true,
  mood: 'tension',
  pre: ['In a grove of Ashoka trees, a lone woman sits in sorrow.', 'Hanuman watches from the branches. Could this be Sita?', 'Then Lanka will learn the strength of Rama\'s messenger.'],
  post: ['She took Rama\'s ring, and sent back her jewel with a blessing.', 'Then the grove lay wrecked, and Akshaya Kumara, Ravana\'s son, fell to the gada.'],
};

// Jambumali's band on the wrecked grove floor, then Akshaya Kumara
const climb25 = withArenas(base, [
  { ledge: 100.2, foes: [
    { k: 'enemy', x: 6.6, y: 0, type: 'rakshasa', hp: 2, atk: 'charge' },
    { k: 'enemy', x: 2.2, y: 0, type: 'rakshasa', hp: 3, name: 'Jambumali', look: 'jambumali', atk: 'throw', rate: 130 },
  ] },
  { ledge: 109.8, h: 6.5, foes: [
    { k: 'enemy', x: 6, y: 0, type: 'boss', path: [1.6, 7.4], hp: 7, name: 'Akshaya Kumara', look: 'akshaya', duel: { walk: 55, windup: 60, strike: 18, vuln: 150, speed: 1.4, moves: ['slam', 'charge', 'throw'], shot: 'spear' } },
  ], extra: [
    { k: 'hint', x: 4.5, y: 3.4, text: 'Strike when he reels' },
  ] },
]);

// the journey: through the Ashoka grove, then up
export const day25 = journey(climb25, [
  { k: 'run', len: 45, seed: 2525, d: 0.55, ground: 'branch', mix: { foe: 2 } },
  'climb',
]);
