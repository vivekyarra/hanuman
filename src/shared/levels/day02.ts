import { journey } from './journey';
import type { Level, Tile } from '../types';

// DAY 2 — Indra's Thunderbolt. First boss: Indra's Vajra.
// Sections: gathering storm (Airavata on the horizon) → rain squalls and
// crows → thunder rolls → VAJRA phase 1 on broad cloud-banks → phase 2 on
// drifting clouds → phase 3 finale up to the sun.
// The lanes only aim where you stand: keep leaping and the bolt finds air.

const t: Tile[] = [
  // ---- 1. the storm gathers (0–22): broad clouds, the white elephant appears
  { k: 'trigger', y: 3.0, event: 'elephant' },
  { k: 'plat', x: 0.6, y: 2.2, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 2.0, y: 3.2 },
  { k: 'plat', x: 4.4, y: 4.6, w: 3.4, type: 'cloud' },
  { k: 'mote', x: 6.6, y: 5.6 },
  { k: 'plat', x: 1.0, y: 7.0, w: 3.0, type: 'cloud' },
  { k: 'plat', x: 4.6, y: 9.4, w: 3.0, type: 'moving', move: { dx: 1.4, dy: 0, period: 220 } },
  { k: 'mote', x: 7.4, y: 10.6 },
  { k: 'plat', x: 1.6, y: 11.8, w: 3.0, type: 'cloud' },
  { k: 'plat', x: 5.0, y: 14.2, w: 3.0, type: 'cloud' },
  { k: 'mote', x: 6.4, y: 15.2 },
  { k: 'plat', x: 0.4, y: 16.6, w: 3.0, type: 'dissolve' },
  { k: 'mote', x: 1.4, y: 17.6 },
  { k: 'plat', x: 3.8, y: 19.0, w: 3.0, type: 'cloud' },
  { k: 'plat', x: 6.2, y: 21.4, w: 2.8, type: 'cloud' },
  { k: 'shrine', x: 7.6, y: 21.4 },

  // ---- 2. rain squalls (22–38): gusts that change sides, a storm-crow
  { k: 'wind', x: 0, y: 22.4, w: 9, h: 6, fx: -5, fy: 0 },
  { k: 'plat', x: 2.6, y: 23.8, w: 2.8, type: 'cloud' },
  { k: 'mote', x: 1.0, y: 25.4 },
  { k: 'plat', x: 0.0, y: 26.2, w: 2.6, type: 'dissolve' },
  { k: 'enemy', x: 4.5, y: 28.2, type: 'bird', path: [1.5, 7.5], period: 260 },
  { k: 'plat', x: 3.6, y: 28.6, w: 2.6, type: 'cloud' },
  { k: 'wind', x: 0, y: 29.6, w: 9, h: 6, fx: 5, fy: 0 },
  { k: 'plat', x: 6.4, y: 31.0, w: 2.6, type: 'dissolve' },
  { k: 'mote', x: 7.7, y: 32.2 },
  { k: 'plat', x: 2.8, y: 33.4, w: 2.8, type: 'cloud' },
  { k: 'mote', x: 4.2, y: 34.6 },
  { k: 'trigger', y: 35.0, event: 'thunder' },
  { k: 'bubble', y: 35.5, who: 'Indra', text: 'Who dares chase the sun?' },
  { k: 'plat', x: 0.2, y: 35.8, w: 3.0, type: 'cloud' },

  // ---- 3. VAJRA phase 1 (40–66): broad cloud-banks, room to step aside
  { k: 'hint', x: 4.5, y: 40.6, text: 'Glowing lanes strike!' },
  { k: 'plat', x: 3.0, y: 38.2, w: 6.0, type: 'cloud' },
  { k: 'shrine', x: 6.0, y: 38.2 },
  { k: 'plat', x: 0.0, y: 40.6, w: 5.0, type: 'cloud' },
  { k: 'mote', x: 1.0, y: 41.8 },
  { k: 'plat', x: 4.0, y: 43.0, w: 5.0, type: 'cloud' },
  { k: 'mote', x: 8.0, y: 44.2 },
  { k: 'plat', x: 0.0, y: 45.4, w: 5.0, type: 'cloud' },
  { k: 'plat', x: 4.0, y: 47.8, w: 5.0, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 50.2 },
  { k: 'plat', x: 0.0, y: 50.2, w: 5.0, type: 'cloud' },
  { k: 'plat', x: 4.2, y: 52.6, w: 4.8, type: 'cloud' },
  { k: 'mote', x: 8.0, y: 53.8 },
  { k: 'plat', x: 0.4, y: 55.0, w: 4.0, type: 'dissolve' },
  { k: 'plat', x: 4.6, y: 57.4, w: 4.4, type: 'cloud' },
  { k: 'mote', x: 1.0, y: 59.0 },
  { k: 'plat', x: 0.0, y: 59.8, w: 4.4, type: 'cloud' },
  { k: 'plat', x: 4.2, y: 62.2, w: 4.8, type: 'cloud' },
  { k: 'shrine', x: 7.6, y: 62.2 },

  // ---- 4. VAJRA phase 2 (64–88): THE THUNDERHEAD CHIMNEY — set-piece.
  // Two black thunderheads leave a 3-wu shaft (exactly two lanes). The bolt
  // hunts your lane, so bounce wall to wall and never linger.
  { k: 'plat', x: 0.6, y: 64.6, w: 3.6, type: 'moving', move: { dx: 1.8, dy: 0, period: 200 } },
  { k: 'mote', x: 2.0, y: 65.8 },
  { k: 'plat', x: 3.0, y: 67.0, w: 3.0, type: 'cloud' },
  { k: 'hint', x: 4.5, y: 69.0, text: 'Bounce wall to wall' },
  { k: 'block', x: 0.0, y: 67.0, w: 3.0, h: 13.0, type: 'stone' },
  { k: 'block', x: 6.0, y: 67.0, w: 3.0, h: 13.0, type: 'stone' },
  { k: 'mote', x: 4.5, y: 71.0 },
  { k: 'mote', x: 4.5, y: 75.0 },
  { k: 'mote', x: 4.5, y: 79.0 },
  // a resting ledge halfway up the shaft
  { k: 'plat', x: 3.0, y: 73.4, w: 1.2, type: 'cloud' },
  { k: 'plat', x: 4.8, y: 76.6, w: 1.2, type: 'cloud' },
  // out over the thunderheads
  { k: 'mote', x: 1.2, y: 81.2 },
  { k: 'plat', x: 4.4, y: 83.0, w: 3.2, type: 'moving', move: { dx: 1.4, dy: 0, period: 180 } },
  { k: 'plat', x: 0.4, y: 85.4, w: 4.0, type: 'cloud' },
  { k: 'shrine', x: 1.6, y: 85.4 },
  { k: 'mote', x: 8.2, y: 86.0 },

  // ---- 5. VAJRA phase 3 finale (88–118): faster strikes, the sun burns above
  { k: 'plat', x: 0.4, y: 88.6, w: 4.0, type: 'cloud' },
  { k: 'mote', x: 0.9, y: 89.8 },
  { k: 'plat', x: 4.6, y: 91.0, w: 4.4, type: 'dissolve' },
  { k: 'plat', x: 0.0, y: 93.4, w: 4.6, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 95.6 },
  { k: 'plat', x: 4.2, y: 95.8, w: 4.8, type: 'cloud' },
  { k: 'plat', x: 0.4, y: 98.2, w: 4.2, type: 'dissolve' },
  { k: 'mote', x: 1.0, y: 99.4 },
  { k: 'plat', x: 4.4, y: 100.6, w: 4.6, type: 'cloud' },
  { k: 'plat', x: 0.0, y: 103.0, w: 4.6, type: 'cloud' },
  { k: 'shrine', x: 3.4, y: 103.0 },
  { k: 'mote', x: 8.0, y: 104.2 },
  { k: 'plat', x: 4.4, y: 105.4, w: 4.6, type: 'moving', move: { dx: -1.2, dy: 0, period: 160 } },
  { k: 'plat', x: 0.2, y: 107.8, w: 4.4, type: 'cloud' },
  { k: 'mote', x: 1.0, y: 109.0 },
  { k: 'plat', x: 4.4, y: 110.2, w: 4.6, type: 'cloud' },
  { k: 'bubble', y: 111.0, who: 'Hanuman', text: 'Almost… the fruit!' },
  { k: 'plat', x: 1.0, y: 112.6, w: 4.0, type: 'cloud' },
  { k: 'mote', x: 4.5, y: 114.6 },
  { k: 'plat', x: 3.0, y: 115.0, w: 3.0, type: 'cloud' },
  { k: 'goal', x: 2.5, y: 116.4, w: 4.0, h: 3.0 },
];

const climb02: Level = {
  day: 2,
  title: "Indra's Thunderbolt",
  width: 9,
  height: 119,
  theme: 'storm',
  mood: 'boss',
  heroForm: 'child',
  start: { x: 4.5, y: 0 },
  boss: { kind: 'vajra', lanes: 6, startY: 40, endY: 117, intervals: [110, 85, 65], telegraph: 48, strike: 15 },
  tiles: t,
  parTimeSec: 53,
  shakti: 'half',
  pre: [
    'The child still climbs toward the burning fruit.',
    'Indra, king of the gods, rides out on his white elephant.',
    'Thunder gathers in his hand.',
  ],
  post: ['The Vajra strikes. The child falls from the sky.'],
};

// the journey: a storm-cloud road, then up through the thunder
export const day02 = journey(climb02, [
  { k: 'run', len: 60, seed: 202, d: 0.3, ground: 'cloud' },
  'climb',
]);
