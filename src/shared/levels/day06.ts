import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 6 — Two Strangers in Bark. DESCENT (dir: 'down'): Hanuman starts on
// Sugriva's crag and climbs DOWN through the forest to meet the two archers.
// Leaps still go up-left / up-right; each one drops you ~3.5 wu onto the
// ledges below (too far to climb back), and the camera follows you down.
// Ledges sit at the walls and in the centre, so every leap is a choice of
// side. Thorns are the danger.
// Sections: crag steps → thorn forks (pick the bare side) → THE SWAYING VINES
// (set-piece: ride the vines and drop through the one gap in a thorn hedge)
// → snapping boughs (wait and let them break) → the clearing → speech choice.

const t: Tile[] = [
  // ---- 1. down from the crag (129–112): broad steps, wall–centre–wall
  { k: 'plat', x: 0.0, y: 129.2, w: 3.0 },
  { k: 'bubble', y: 128.2, who: 'Sugriva', text: 'Go softly. Learn their hearts.' },
  { k: 'hint', x: 4.5, y: 131.4, text: 'Leap down to them' },
  { k: 'mote', x: 2.6, y: 131.4 },
  { k: 'plat', x: 3.0, y: 125.7, w: 3.0 },
  { k: 'mote', x: 6.6, y: 127.6 },
  { k: 'plat', x: 6.2, y: 122.2, w: 2.8, type: 'branch' },
  { k: 'mote', x: 8.6, y: 123.8 },
  { k: 'plat', x: 3.0, y: 118.7, w: 3.0, type: 'branch' },
  { k: 'mote', x: 2.4, y: 120.6 },
  { k: 'plat', x: 0.0, y: 115.2, w: 2.8, type: 'branch' },
  { k: 'plat', x: 3.0, y: 111.7, w: 3.0, type: 'branch' },
  { k: 'shrine', x: 4.5, y: 111.7 },

  // ---- 2. thorn forks (108–87): one side bare, one side thorns — choose.
  // (4.2 wu drops here, so no leap ever brushes the thorns above you)
  { k: 'hint', x: 4.5, y: 109.8, text: 'Pick the bare branch' },
  { k: 'plat', x: 0.0, y: 107.5, w: 2.8, type: 'branch' },
  { k: 'hazard', x: 0.0, y: 107.5, w: 2.8, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 6.2, y: 107.5, w: 2.8, type: 'branch' },
  { k: 'mote', x: 7.0, y: 109.8 },
  { k: 'plat', x: 3.0, y: 103.3, w: 3.0, type: 'branch' },
  { k: 'mote', x: 2.4, y: 105.4 },
  { k: 'plat', x: 0.0, y: 99.1, w: 2.8, type: 'branch' },
  { k: 'plat', x: 6.2, y: 99.1, w: 2.8, type: 'branch' },
  { k: 'hazard', x: 6.2, y: 99.1, w: 2.8, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 3.0, y: 94.9, w: 3.0, type: 'branch' },
  { k: 'mote', x: 6.6, y: 97.2 },
  { k: 'enemy', x: 4.5, y: 93.0, type: 'bird', path: [1.5, 7.5], period: 240 },
  { k: 'plat', x: 0.0, y: 90.7, w: 2.8, type: 'branch' },
  { k: 'hazard', x: 0.0, y: 90.7, w: 2.8, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 6.2, y: 90.7, w: 2.8, type: 'branch' },
  { k: 'mote', x: 8.4, y: 92.4 },
  { k: 'plat', x: 3.0, y: 86.5, w: 3.0, type: 'branch' },
  { k: 'shrine', x: 4.5, y: 86.5 },

  // ---- 3. THE SWAYING VINES (86–69): set-piece. A thorn hedge spans the
  // forest with one gap; ride the swinging vines until you can drop through.
  { k: 'hint', x: 4.5, y: 84.6, text: 'Ride the vines' },
  { k: 'plat', x: 0.0, y: 83.0, w: 2.4, type: 'moving', move: { dx: 2.4, dy: 0, period: 220 } },
  { k: 'mote', x: 1.4, y: 84.2 },
  { k: 'plat', x: 4.2, y: 79.5, w: 2.4, type: 'moving', move: { dx: 2.4, dy: 0, period: 200, phase: 100 } },
  { k: 'mote', x: 6.6, y: 80.8 },
  { k: 'plat', x: 5.2, y: 76.0, w: 2.2, type: 'moving', move: { dx: 1.6, dy: 0, period: 180 } },
  { k: 'mote', x: 3.0, y: 74.6 },
  // thorny creepers on both cliff walls: no sliding down past the vines
  { k: 'hazard', x: 0.0, y: 73.0, w: 0.3, h: 9.0, type: 'thorn' },
  { k: 'hazard', x: 8.7, y: 73.0, w: 0.3, h: 12.5, type: 'thorn' },
  // the hedge: thorns everywhere but one gap (x 2.2–3.8)
  { k: 'hazard', x: 0.0, y: 72.5, w: 2.2, h: 0.6, type: 'thorn' },
  { k: 'hazard', x: 3.8, y: 72.5, w: 5.2, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 0.6, y: 68.0, w: 3.8, type: 'branch' },
  { k: 'shrine', x: 2.4, y: 68.0 },

  // ---- 4. snapping boughs (69–40): some ledges are a way through, not a
  // place to stand — wait, and let them break
  { k: 'hazard', x: 0.0, y: 64.5, w: 2.0, h: 0.7, type: 'thorn' },
  { k: 'plat', x: 6.0, y: 64.5, w: 3.0, type: 'branch' },
  { k: 'mote', x: 8.2, y: 65.9 },
  { k: 'hint', x: 2.4, y: 63.1, text: 'Let it break' },
  { k: 'plat', x: 1.2, y: 61.0, w: 3.0, type: 'crumble' },
  { k: 'hazard', x: 0.0, y: 50.5, w: 0.6, h: 9.0, type: 'thorn' },
  { k: 'hazard', x: 4.6, y: 57.1, w: 4.4, h: 0.7, type: 'thorn' },
  { k: 'mote', x: 2.4, y: 59.3 },
  { k: 'plat', x: 1.2, y: 57.5, w: 3.0, type: 'crumble' },
  { k: 'mote', x: 2.4, y: 55.7 },
  { k: 'plat', x: 1.2, y: 54.0, w: 3.0, type: 'crumble' },
  { k: 'plat', x: 1.0, y: 50.5, w: 3.8, type: 'branch' },
  { k: 'mote', x: 2.4, y: 51.9 },
  { k: 'plat', x: 0.0, y: 43.5, w: 4.0, type: 'branch' },
  { k: 'plat', x: 5.0, y: 47.0, w: 4.0, type: 'crumble' },
  { k: 'mote', x: 8.4, y: 48.5 },
  { k: 'enemy', x: 4.5, y: 41.9, type: 'bird', path: [7.5, 1.5], period: 220 },
  { k: 'plat', x: 4.6, y: 40.0, w: 4.4, type: 'crumble' },
  { k: 'mote', x: 1.2, y: 45.1 },
  { k: 'plat', x: 0.4, y: 36.5, w: 3.8, type: 'branch' },
  { k: 'shrine', x: 2.4, y: 36.5 },

  // ---- 5. down to the clearing (38–0): swaying boughs, forks, the strangers
  { k: 'plat', x: 4.4, y: 33.0, w: 3.6, type: 'moving', move: { dx: 1.0, dy: 0, period: 160 } },
  { k: 'mote', x: 6.4, y: 34.5 },
  { k: 'plat', x: 0.0, y: 29.5, w: 3.0, type: 'branch' },
  { k: 'hazard', x: 0.0, y: 29.5, w: 1.0, h: 0.6, type: 'thorn' },
  { k: 'plat', x: 6.0, y: 29.5, w: 3.0, type: 'crumble' },
  { k: 'mote', x: 2.2, y: 31.1 },
  { k: 'plat', x: 3.0, y: 26.0, w: 3.2, type: 'branch' },
  { k: 'mote', x: 4.6, y: 27.3 },
  { k: 'plat', x: 0.0, y: 22.5, w: 2.8, type: 'branch' },
  { k: 'hazard', x: 6.2, y: 22.5, w: 2.8, h: 0.7, type: 'thorn' },
  { k: 'plat', x: 6.2, y: 22.5, w: 2.8, type: 'branch' },
  { k: 'mote', x: 1.4, y: 23.9 },
  { k: 'plat', x: 3.0, y: 19.0, w: 3.0, type: 'moving', move: { dx: 0.8, dy: 0, period: 140 } },
  { k: 'plat', x: 6.0, y: 15.5, w: 3.0, type: 'crumble' },
  { k: 'mote', x: 8.0, y: 17.1 },
  { k: 'plat', x: 0.0, y: 15.5, w: 3.0, type: 'branch' },
  { k: 'hazard', x: 0.0, y: 15.5, w: 3.0, h: 0.7, type: 'thorn' },
  { k: 'plat', x: 3.0, y: 12.0, w: 3.2, type: 'branch' },
  { k: 'shrine', x: 4.5, y: 12.0 },
  { k: 'mote', x: 2.4, y: 13.9 },
  { k: 'plat', x: 0.0, y: 8.5, w: 2.8, type: 'branch' },
  { k: 'bubble', y: 8.5, who: 'Hanuman', text: 'Such noble faces… who are they?' },
  { k: 'plat', x: 6.2, y: 8.5, w: 2.8, type: 'branch' },
  { k: 'mote', x: 4.5, y: 6.5 },
  { k: 'plat', x: 3.0, y: 5.0, w: 3.0, type: 'branch' },
  { k: 'mote', x: 1.2, y: 2.9 },
  // the clearing
  { k: 'plat', x: 0.0, y: 1.0, w: 9.0 },
  { k: 'deco', x: 6.8, y: 1.0, kind: 'rama' },
  { k: 'deco', x: 7.9, y: 1.0, kind: 'lakshmana' },
  { k: 'goal', x: 0.0, y: 1.0, w: 9.0, h: 2.0 },
];

const climb06: Level = {
  day: 6,
  title: 'Two Strangers in Bark',
  width: 9,
  height: 132,
  theme: 'forest',
  dir: 'down',
  mood: 'quiet',
  heroForm: 'adult',
  start: { x: 1.2, y: 129.2 },
  tiles: t,
  parTimeSec: 60,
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

// the journey: down the mountain to the two strangers
export const day06 = journey(climb06, [
  { k: 'run', len: 75, seed: 606, d: 0.3, ground: 'branch' },
  { k: 'dive', depth: 28, seed: 607, d: 0.25, haz: 'thorn' },
  { k: 'run', len: 70, seed: 608, d: 0.4, ground: 'branch' },
  { k: 'dive', depth: 28, seed: 609, d: 0.35, haz: 'thorn' },
  { k: 'run', len: 45, seed: 610, d: 0.4, ground: 'branch' },
], { extra: [
    { k: 'bubble', y: 30, who: 'Sugriva', text: 'Go, Hanuman. Learn who they are.' },
    { k: 'bubble', y: 150, who: 'Hanuman', text: 'Who are these two princes?' },
  ] });
