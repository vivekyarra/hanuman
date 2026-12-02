import type { Level, Tile } from '../types';

// DAY 6 — Two Strangers in Bark. DESCENT (dir: 'down'): Hanuman starts on
// Sugriva's crag and climbs DOWN through the forest to meet the two archers.
// Leaps still go up-left / up-right; you drop onto the lower ledges and the
// camera follows you down. Thorns are the danger here.
// Sections: the crag steps → thorn brakes → THE SWAYING VINES (set-piece:
// time each drop onto a swinging vine over a thorn floor) → snapping boughs →
// the clearing where Rama and Lakshmana wait → the speech choice.

const t: Tile[] = [
  // ---- 1. down from the crag (128–102): broad steps, no danger yet
  { k: 'plat', x: 0.0, y: 125.0, w: 3.6 },
  { k: 'bubble', y: 125.0, who: 'Sugriva', text: 'Go softly. Learn their hearts.' },
  { k: 'hint', x: 4.5, y: 127.0, text: 'Leap down to them' },
  { k: 'plat', x: 4.8, y: 122.6, w: 4.2 },
  { k: 'mote', x: 5.6, y: 123.8 },
  { k: 'plat', x: 0.2, y: 120.2, w: 3.6 },
  { k: 'mote', x: 1.4, y: 121.4 },
  { k: 'plat', x: 4.6, y: 117.6, w: 3.8, type: 'branch' },
  { k: 'plat', x: 0.6, y: 114.8, w: 3.4, type: 'branch' },
  { k: 'mote', x: 8.0, y: 116.0 },
  { k: 'plat', x: 5.0, y: 112.2, w: 3.6, type: 'branch' },
  { k: 'mote', x: 3.4, y: 110.4 },
  { k: 'plat', x: 0.4, y: 109.6, w: 3.6, type: 'branch' },
  { k: 'plat', x: 4.4, y: 106.8, w: 4.0, type: 'branch' },
  { k: 'shrine', x: 5.4, y: 106.8 },
  { k: 'mote', x: 8.4, y: 108.0 },

  // ---- 2. thorn brakes (106–80): land on the bare wood, never the thorns
  { k: 'hint', x: 4.5, y: 104.0, text: 'Mind the thorns' },
  { k: 'plat', x: 0.4, y: 104.0, w: 3.6, type: 'branch' },
  { k: 'hazard', x: 3.0, y: 104.0, w: 1.0, h: 0.6, type: 'thorn' },
  { k: 'mote', x: 1.4, y: 105.2 },
  { k: 'plat', x: 4.6, y: 101.2, w: 4.4, type: 'branch' },
  { k: 'hazard', x: 7.6, y: 101.2, w: 1.4, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 0.0, y: 98.4, w: 3.8, type: 'branch' },
  { k: 'hazard', x: 0.0, y: 98.4, w: 0.9, h: 0.6, type: 'thorn' },
  { k: 'mote', x: 2.0, y: 99.6 },
  // a thorn bush hangs over the right side: drop past it, not into it
  { k: 'hazard', x: 6.6, y: 96.8, w: 2.4, h: 0.8, type: 'thorn' },
  { k: 'plat', x: 4.4, y: 95.4, w: 4.0, type: 'branch' },
  { k: 'mote', x: 5.4, y: 96.6 },
  { k: 'plat', x: 0.4, y: 92.6, w: 3.4, type: 'branch' },
  { k: 'hazard', x: 2.8, y: 92.6, w: 1.0, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 4.8, y: 89.8, w: 4.2, type: 'branch' },
  { k: 'mote', x: 8.4, y: 91.0 },
  { k: 'enemy', x: 4.5, y: 88.2, type: 'bird', path: [1.5, 7.5], period: 260 },
  { k: 'plat', x: 0.2, y: 87.0, w: 3.8, type: 'branch' },
  { k: 'hazard', x: 0.0, y: 87.0, w: 0.6, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 4.4, y: 84.2, w: 4.6, type: 'branch' },
  { k: 'shrine', x: 5.6, y: 84.2 },
  { k: 'mote', x: 8.0, y: 85.4 },

  // ---- 3. THE SWAYING VINES (82–60): set-piece. A floor of thorns; vines
  // swing back and forth beneath you. Wait for the vine, then drop.
  { k: 'hint', x: 4.5, y: 82.0, text: 'Wait for the vine' },
  { k: 'hazard', x: 0.0, y: 60.0, w: 9.0, h: 0.8, type: 'thorn' },
  { k: 'plat', x: 0.6, y: 81.4, w: 2.6, type: 'moving', move: { dx: 2.0, dy: 0, period: 220 } },
  { k: 'mote', x: 2.4, y: 82.6 },
  { k: 'plat', x: 4.4, y: 78.6, w: 2.4, type: 'moving', move: { dx: 2.2, dy: 0, period: 200, phase: 100 } },
  { k: 'mote', x: 7.4, y: 79.8 },
  { k: 'plat', x: 0.4, y: 75.8, w: 2.6, type: 'moving', move: { dx: 2.0, dy: 0, period: 240 } },
  { k: 'plat', x: 6.4, y: 73.0, w: 2.6 },
  { k: 'mote', x: 7.6, y: 74.2 },
  { k: 'plat', x: 2.6, y: 70.2, w: 2.2, type: 'moving', move: { dx: -2.2, dy: 0, period: 200 } },
  { k: 'mote', x: 3.6, y: 71.4 },
  { k: 'plat', x: 4.4, y: 67.4, w: 2.4, type: 'moving', move: { dx: 2.2, dy: 0, period: 180, phase: 60 } },
  { k: 'plat', x: 0.2, y: 64.6, w: 2.8, type: 'moving', move: { dx: 1.6, dy: 0, period: 220, phase: 110 } },
  { k: 'mote', x: 1.0, y: 65.8 },
  // safe ground on the far side of the thorn floor
  { k: 'plat', x: 5.0, y: 61.8, w: 4.0, type: 'branch' },
  { k: 'shrine', x: 6.8, y: 61.8 },

  // ---- 4. snapping boughs (60–30): crumbling wood, thorns, a parrot
  { k: 'hint', x: 2.2, y: 58.0, text: "Don't linger" },
  { k: 'plat', x: 0.4, y: 59.0, w: 3.4, type: 'crumble' },
  { k: 'mote', x: 2.6, y: 60.2 },
  { k: 'plat', x: 4.6, y: 56.2, w: 3.6, type: 'crumble' },
  { k: 'hazard', x: 8.2, y: 54.0, w: 0.8, h: 2.0, type: 'thorn' },
  { k: 'plat', x: 0.2, y: 53.4, w: 3.6, type: 'branch' },
  { k: 'mote', x: 1.4, y: 54.6 },
  { k: 'plat', x: 4.4, y: 50.6, w: 3.4, type: 'crumble' },
  { k: 'hazard', x: 0.0, y: 47.8, w: 1.0, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 0.0, y: 47.8, w: 3.8, type: 'crumble' },
  { k: 'enemy', x: 4.5, y: 46.4, type: 'bird', path: [7.5, 1.5], period: 220 },
  { k: 'mote', x: 7.6, y: 46.2 },
  { k: 'plat', x: 4.6, y: 45.0, w: 4.4, type: 'branch' },
  { k: 'plat', x: 0.6, y: 42.2, w: 3.4, type: 'crumble' },
  { k: 'hazard', x: 3.2, y: 42.2, w: 0.8, h: 0.6, type: 'thorn' },
  { k: 'mote', x: 1.4, y: 43.4 },
  { k: 'plat', x: 4.8, y: 39.4, w: 4.0, type: 'crumble' },
  { k: 'plat', x: 0.4, y: 36.6, w: 3.6, type: 'branch' },
  { k: 'shrine', x: 1.6, y: 36.6 },
  { k: 'mote', x: 4.5, y: 35.0 },

  // ---- 5. down to the clearing (36–0): the strangers come into view
  { k: 'plat', x: 4.6, y: 33.8, w: 3.6, type: 'moving', move: { dx: 0.8, dy: 0, period: 160 } },
  { k: 'hazard', x: 0.0, y: 31.0, w: 1.2, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 0.0, y: 31.0, w: 3.8, type: 'branch' },
  { k: 'mote', x: 2.6, y: 32.2 },
  { k: 'plat', x: 4.4, y: 28.2, w: 4.2, type: 'crumble' },
  { k: 'mote', x: 8.2, y: 29.4 },
  { k: 'hazard', x: 3.4, y: 26.2, w: 1.6, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 0.4, y: 25.4, w: 3.4, type: 'branch' },
  { k: 'plat', x: 4.8, y: 22.6, w: 4.2, type: 'branch' },
  { k: 'hazard', x: 8.0, y: 22.6, w: 1.0, h: 0.6, type: 'thorn' },
  { k: 'mote', x: 5.6, y: 23.8 },
  { k: 'plat', x: 0.2, y: 19.8, w: 3.6, type: 'crumble' },
  { k: 'plat', x: 4.6, y: 17.0, w: 4.0, type: 'branch' },
  { k: 'mote', x: 8.0, y: 18.2 },
  { k: 'plat', x: 0.4, y: 14.2, w: 3.6, type: 'branch' },
  { k: 'shrine', x: 1.6, y: 14.2 },
  { k: 'plat', x: 4.8, y: 11.4, w: 3.8, type: 'crumble' },
  { k: 'mote', x: 5.8, y: 12.6 },
  { k: 'plat', x: 0.6, y: 8.6, w: 3.6, type: 'branch' },
  { k: 'bubble', y: 8.6, who: 'Hanuman', text: 'Such noble faces… who are they?' },
  { k: 'plat', x: 4.6, y: 5.8, w: 4.0, type: 'branch' },
  { k: 'mote', x: 4.5, y: 4.0 },
  // the clearing
  { k: 'plat', x: 0.0, y: 1.0, w: 9.0 },
  { k: 'deco', x: 6.6, y: 1.0, kind: 'rama' },
  { k: 'deco', x: 7.8, y: 1.0, kind: 'lakshmana' },
  { k: 'goal', x: 1.0, y: 1.0, w: 7.0, h: 2.0 },
];

export const day06: Level = {
  day: 6,
  title: 'Two Strangers in Bark',
  width: 9,
  height: 128,
  theme: 'forest',
  dir: 'down',
  mood: 'quiet',
  heroForm: 'adult',
  start: { x: 1.6, y: 125.0 },
  tiles: t,
  parTimeSec: 70,
  shakti: 'empty',
  pre: [
    'Two archers in bark garments walk through the forest below.',
    'Sugriva fears they are Vali’s men.',
    'Hanuman goes down to meet them, disguised as a wandering scholar.',
  ],
  post: [
    'Rama turns to Lakshmana: "Not one word out of place. Only a master of the Vedas speaks so."',
    'Hanuman bows. He has found his Lord.',
  ],
  choice: {
    prompt: 'How will you greet the strangers?',
    options: [
      'Halt! Who dares walk on Sugriva’s hill?',
      'Welcome, noble ones. I serve Sugriva, who seeks your friendship.',
      'I am only a wandering hermit. I serve no one.',
    ],
    correct: 1,
  },
};
