// Story-reactive world composition: which landmarks, light, weather and colour grade
// each chapter's backdrop uses. Pure data + tiny helpers (rendering lives in backdrop.ts).
import type { Theme } from '../../shared/types';
import type { PaintOpts } from './landscape';

export type Weather = 'rain' | 'lightning' | 'snow' | 'leaves' | 'petals' | 'embers' | 'smoke' | 'fireflies' | 'spray' | 'gulls' | 'birds' | 'mist' | 'motes' | 'heat' | 'stars' | 'herbglow';

/** One colour-grade keyframe; frames are spread evenly over climb progress 0 → 1. */
export type Frame = {
  /** sky gradient, zenith → horizon (4 stops) */
  sky: [string, string, string, string];
  /** multiply tint on the painted landmark layers */
  land: string;
  /** multiply tint on the mid / near side tiles */
  tile: string;
  /** celestial body glow 0..1 */
  glow: number;
  /** star field alpha 0..1 */
  stars: number;
  /** mist / smoke tint */
  mist: string;
};

export type LayerDef = {
  /** painter id (landscape.ts PAINTERS) */
  p: string;
  /** canvas height at 640 px width */
  h: number;
  /** bottom edge as a fraction of the screen height at altitude 0 → 1 */
  y: [number, number];
  /** display scale (1 = column width) */
  s?: number;
  /** atmospheric wash toward the world haze colour */
  haze: number;
  /** extra mist pooled at the layer's feet */
  valley: number;
  o: PaintOpts;
  seed?: number;
  /** horizontal offset as a fraction of the column width */
  x?: number;
};

export type Celestial = {
  k: 'sun' | 'moon';
  /** x as a fraction of the column width */
  x: number;
  /** y as a fraction of the screen height at prog 0 → 1 */
  y: [number, number];
  /** disc diameter as a fraction of the column width */
  size: number;
  glow: number;
};

export type WorldSpec = {
  id: string;
  theme: Theme;
  frames: Frame[];
  haze: string;
  layers: LayerDef[];
  /** Act 2–3 dusty desaturation baked into the textures (0..1) */
  mute: number;
  celestial?: Celestial;
  /** Surya's chariot follows the rising sun (Day 30) */
  chariot?: boolean;
  weather: Weather[];
  /** rain strength at prog 0 → 1 */
  rain?: [number, number];
  /** lightning flashes per second at prog 0 → 1 */
  lightning?: [number, number];
  /** divine god-ray alpha at prog 0 → 1 */
  divine?: [number, number];
  /** fire glow from below at prog 0 → 1 (Lanka Burns) */
  fire?: [number, number];
  /** heat shimmer at prog 0 → 1 */
  heat?: [number, number];
  /** warm sun wash at prog 0 → 1 */
  warm?: [number, number];
  /** rainbow alpha at prog 0 → 1 (monsoon ends) */
  rainbow?: [number, number];
  /** tint of the mist wisps / birds */
  birdTint?: number;
};

const F = (sky: string, land: string, tile: string, glow: number, stars: number, mist = '#FFFFFF'): Frame => {
  const s = sky.split(' ');
  return { sky: [s[0] ?? '#000', s[1] ?? '#000', s[2] ?? '#000', s[3] ?? '#000'], land, tile, glow, stars, mist };
};

// ---------------------------------------------------------------- reusable layer recipes

const RANGE = (cols: string[], y: [number, number], haze = 0.55, h = 260): LayerDef => ({ p: 'range', h, y, haze, valley: 0.5, o: { lx: 1, cols } });
const HILLS = (cols: string[] | undefined, y: [number, number], o: Partial<PaintOpts> = {}, h = 360, haze = 0.28): LayerDef => ({ p: 'hills', h, y, haze, valley: 0.45, o: { lx: 1, ...(cols ? { cols } : {}), ...o } });
const FOREST = (cols: string[] | undefined, y: [number, number], o: Partial<PaintOpts> = {}, h = 300, haze = 0.15): LayerDef => ({ p: 'forest', h, y, haze, valley: 0.3, o: { lx: 1, ...(cols ? { cols } : {}), ...o } });

const KISH_ROCK = ['#B08460', '#9A7050', '#4A7A40', '#38663A', '#C89A5E'];
const KISH_DRY = ['#B08A68', '#987458', '#6A7A48', '#5A6A40', '#C89A5E'];

// ---------------------------------------------------------------- the chapters

const W: Record<number, Omit<WorldSpec, 'id'>> = {
  // Day 1 — dawn; the sun grows bigger, brighter and hotter as you climb
  1: {
    theme: 'sky',
    frames: [
      F('#141B44 #2E2F68 #7A4478 #E07A58', '#A89CC0', '#8C88BC', 0.4, 0.9, '#C8B8E0'),
      F('#2E3C7E #6A5A9A #E08C78 #FFC484', '#E0C8C8', '#C0B4D4', 0.7, 0.2, '#F8D8D0'),
      F('#E89A2A #F6C050 #FFDC90 #FFF0D0', '#FFE4B8', '#F4D4A8', 1, 0, '#FFF0D8'),
    ],
    haze: '#C8A8C8',
    layers: [
      RANGE(['#6A5A90', '#7E6A9E'], [0.98, 1.35]),
      HILLS(['#8A6A70', '#7A5E68', '#4A5A50', '#3E4E46'], [1.02, 1.75], { lx: 1 }, 300, 0.35),
      { p: 'cloudBank', h: 340, y: [-0.05, 0.62], haze: 0.15, valley: 0.2, o: { lx: 1, v: 'palace', cols: ['#FFF0E0', '#F0C8B8', '#C890A0'] } },
    ],
    mute: 0,
    weather: ['stars', 'birds', 'mist', 'motes', 'heat'],
    heat: [0, 0.75],
    warm: [0, 0.9],
  },
  // Day 2 — Indra rides out: a storm of towering cloud, rain and lightning
  2: {
    theme: 'storm',
    frames: [
      F('#070B1E #121C40 #26305E #3A3E6E', '#7A7EA8', '#8088B8', 0.3, 0.2, '#8A90C0'),
      F('#0A0E26 #1A2450 #34386A #524A78', '#8A88B0', '#9098C0', 0.4, 0, '#9A98C8'),
      F('#1A2250 #3E3E70 #8A6A80 #D0A060', '#B0A0B8', '#B0A8C8', 0.6, 0, '#D0C0D0'),
    ],
    haze: '#3A4070',
    layers: [
      RANGE(['#2A3060', '#323A6E'], [0.98, 1.3], 0.4),
      { p: 'cloudBank', h: 460, y: [0.95, 1.55], haze: 0.2, valley: 0.4, o: { lx: 1, v: 'storm', cols: ['#4A5288', '#2E3666', '#9A94D8'] } },
    ],
    mute: 0,
    celestial: { k: 'moon', x: 0.62, y: [0.2, 0.16], size: 0.18, glow: 0.5 },
    weather: ['rain', 'lightning', 'mist'],
    rain: [0.8, 1],
    lightning: [0.12, 0.3],
  },
  // Day 3 — the gods come with their boons: a fresh, windswept golden morning
  3: {
    theme: 'wind',
    frames: [
      F('#4A7EB0 #7EAAD0 #C8D8D8 #F6E2B0', '#E8E8E8', '#D0E0EC', 0.6, 0),
      F('#3E78B0 #78A8D0 #D0E0E0 #FFE8B8', '#FFFFFF', '#E0ECF4', 0.8, 0),
      F('#D89A30 #F0C468 #FFE2A8 #FFF4DA', '#FFF0D8', '#F4E8D8', 1, 0, '#FFF4E0'),
    ],
    haze: '#B8D0E0',
    layers: [
      RANGE(['#8AA8C4', '#7898B8'], [0.98, 1.3]),
      HILLS(['#A89070', '#988060', '#5E8A4A', '#4A7A40'], [1.02, 1.7], {}, 320, 0.25),
      { p: 'cloudBank', h: 320, y: [-0.02, 0.6], haze: 0.1, valley: 0.15, o: { lx: -1, v: 'palace', cols: ['#FFFFFF', '#E0E8F0', '#8AAAD0'] } },
    ],
    mute: 0,
    celestial: { k: 'sun', x: 0.24, y: [0.24, 0.14], size: 0.2, glow: 0.8 },
    weather: ['birds', 'leaves', 'mist', 'motes'],
    divine: [0.1, 0.45],
  },
  // Day 4 — the forest of the sages at dawn (the curse dims it mid-climb)
  4: {
    theme: 'forest',
    frames: [
      F('#3A5A6A #6A8A80 #C8B890 #F6D8A0', '#E0E0D0', '#C8D4B8', 0.6, 0.1, '#F0F0E0'),
      F('#4A7A8A #88A898 #D8C8A0 #FFE4B0', '#FFFFFF', '#D8E4C8', 0.8, 0, '#FFFFF0'),
      F('#5A8A90 #98B8A0 #E8D8A8 #FFF0C8', '#FFFFFF', '#E0ECD0', 0.9, 0, '#FFFFF0'),
    ],
    haze: '#A8C0B0',
    layers: [RANGE(['#7A98A0', '#6A8890'], [0.98, 1.3]), FOREST(['#3E7A4A', '#4A8A44', '#2F6A3E'], [1.0, 1.6], { v: 'hermitage', lx: -1 }, 320)],
    mute: 0,
    celestial: { k: 'sun', x: 0.3, y: [0.4, 0.22], size: 0.17, glow: 0.7 },
    weather: ['leaves', 'birds', 'mist', 'motes'],
  },
  // Day 5 — Rishyamukha: years later, a dry and dusty hill
  5: {
    theme: 'rock',
    frames: [
      F('#6A88A8 #A0A8A8 #D0B890 #E8C898', '#F0E8E0', '#E0D0C0', 0.6, 0),
      F('#6A84A0 #A8A8A0 #D8B888 #ECC890', '#F0E4D8', '#E0CCB8', 0.7, 0),
      F('#7A7A98 #B89A90 #E0A878 #F0C080', '#F0DCC8', '#E0C4A8', 0.8, 0, '#F8E8D8'),
    ],
    haze: '#C8B8A0',
    layers: [RANGE(['#8A90A0', '#7E8494'], [0.97, 1.25]), HILLS(KISH_DRY, [0.98, 1.45], { v: 'rishyamukha' }, 520, 0.18)],
    mute: 0.5,
    celestial: { k: 'sun', x: 0.6, y: [0.2, 0.26], size: 0.13, glow: 0.5 },
    weather: ['birds', 'mist'],
  },
  // Day 6 — two strangers in bark, through the forest near Pampa (descent)
  6: {
    theme: 'forest',
    frames: [
      F('#5A7A98 #8AA0A8 #C8C0A0 #E8D8B0', '#F0F0E8', '#D8DCC8', 0.6, 0),
      F('#5A7A98 #8AA0A8 #C8C0A0 #E8D8B0', '#F0F0E8', '#D8DCC8', 0.6, 0),
    ],
    haze: '#A8B8B0',
    layers: [HILLS(KISH_DRY, [0.98, 1.3], { v: 'rishyamukha', lx: -1 }, 420, 0.4), FOREST(['#4A7A4A', '#3E6A40', '#5A8A50'], [1.02, 1.55], {}, 300)],
    mute: 0.45,
    celestial: { k: 'sun', x: 0.32, y: [0.18, 0.18], size: 0.12, glow: 0.5 },
    weather: ['leaves', 'birds', 'mist'],
  },
  // Day 7 — carrying the princes up at dawn; one flicker of the old strength
  7: {
    theme: 'rock',
    frames: [
      F('#4A5A88 #8A7A98 #D89A80 #F4C890', '#E8D8D0', '#D8C4B8', 0.6, 0.2),
      F('#5A78A0 #A0A0A8 #E0B890 #F6D4A0', '#F8ECE0', '#E4D0C0', 0.8, 0),
    ],
    haze: '#C8B0A8',
    layers: [RANGE(['#8088A8', '#747CA0'], [0.97, 1.25]), HILLS(KISH_ROCK, [0.98, 1.45], { v: 'rishyamukha', lx: -1 }, 520, 0.18)],
    mute: 0.35,
    celestial: { k: 'sun', x: 0.32, y: [0.42, 0.24], size: 0.15, glow: 0.7 },
    weather: ['birds', 'mist', 'motes'],
  },
  // Day 8 — fire witness: the alliance sworn at a sacred fire, warm evening
  8: {
    theme: 'forest',
    frames: [
      F('#4A5A80 #8A7A8A #D8A078 #F0C088', '#F0E0D0', '#D8D0B8', 0.6, 0.1, '#F8E0C8'),
      F('#3A4A78 #6A5A7A #C07A60 #E8A070', '#E0C8C0', '#C8C0A8', 0.5, 0.4, '#F0D0B8'),
    ],
    haze: '#B8A090',
    layers: [HILLS(KISH_ROCK, [0.98, 1.3], {}, 360, 0.4), FOREST(undefined, [1.02, 1.55], {}, 300)],
    mute: 0.4,
    celestial: { k: 'sun', x: 0.66, y: [0.36, 0.46], size: 0.14, glow: 0.7 },
    weather: ['leaves', 'embers', 'fireflies', 'mist', 'stars'],
  },
  // Day 9 — the walls of Kishkindha and Vali's guards, a hard bright noon
  9: {
    theme: 'rock',
    frames: [
      F('#5A86B0 #90B0C0 #D8C8A0 #ECD8A8', '#FFFFFF', '#E8D8C8', 0.7, 0),
      F('#6A7A9A #A09090 #D8A878 #E8B880', '#F0E0D0', '#E0CCB8', 0.7, 0),
    ],
    haze: '#C0B8A8',
    layers: [RANGE(['#8898B0', '#7C8CA4'], [0.97, 1.25]), { p: 'fort', h: 420, y: [0.98, 1.45], haze: 0.15, valley: 0.4, o: { lx: 1, cols: KISH_ROCK } }],
    mute: 0.4,
    celestial: { k: 'sun', x: 0.58, y: [0.12, 0.16], size: 0.12, glow: 0.6 },
    weather: ['birds', 'mist'],
  },
  // Day 10 — the monsoon ends: rain early, then the sky washes clean
  10: {
    theme: 'forest',
    frames: [
      F('#3A4658 #56647A #7E8A90 #9AA4A0', '#B8C0C0', '#A8B4B0', 0.1, 0, '#C8D0D8'),
      F('#4A6078 #7A90A0 #A8B4B0 #C8C8B8', '#D8E0DC', '#C4D0C4', 0.4, 0, '#E0E8E8'),
      F('#4A84B8 #88B4D0 #E0D8B8 #FFE0A8', '#FFFFFF', '#E0ECD8', 0.9, 0, '#FFFFF0'),
    ],
    haze: '#A0B0B0',
    layers: [RANGE(['#7A8A98', '#6E7E8C'], [0.98, 1.3]), HILLS(KISH_ROCK, [0.99, 1.4], {}, 380, 0.3), FOREST(undefined, [1.03, 1.65], {}, 280)],
    mute: 0.3,
    celestial: { k: 'sun', x: 0.62, y: [0.3, 0.2], size: 0.14, glow: 0.8 },
    weather: ['rain', 'leaves', 'birds', 'mist'],
    rain: [1, 0],
    rainbow: [0, 0.75],
  },
  // Day 11 — south into the Vindhya hills
  11: {
    theme: 'forest',
    frames: [
      F('#5A6E90 #90A0A8 #D0C0A0 #ECD8B0', '#F0ECE0', '#D8D8C4', 0.6, 0),
      F('#6A7A98 #A0A4A8 #D8C098 #F0D0A0', '#F0E8DC', '#D8D4C0', 0.7, 0),
    ],
    haze: '#A8B0A8',
    layers: [RANGE(['#7A8498', '#6C768C'], [0.97, 1.25]), HILLS(['#8A8070', '#7A7062', '#4A6A44', '#3E5E3C'], [0.98, 1.35], {}, 380, 0.35), FOREST(undefined, [1.02, 1.6], {}, 300)],
    mute: 0.45,
    celestial: { k: 'sun', x: 0.36, y: [0.3, 0.24], size: 0.12, glow: 0.5 },
    weather: ['leaves', 'birds', 'mist'],
  },
  // Day 12 — thirsty lands: a white-hot desert sky over mesas
  12: {
    theme: 'rock',
    frames: [
      F('#8AA0B0 #C8C0A8 #ECD8A8 #F8E8C0', '#FFF4E8', '#F0E0C8', 0.9, 0, '#FFF4E0'),
      F('#9A98A0 #D0B898 #F0D098 #FAE0B0', '#FFF0E0', '#F0DCC0', 1, 0, '#FFF0D8'),
    ],
    haze: '#E0D0B0',
    layers: [RANGE(['#C0B0A0', '#B4A494'], [0.97, 1.2], 0.6), { p: 'mesas', h: 360, y: [0.99, 1.4], haze: 0.25, valley: 0.4, o: { lx: -1 } }],
    mute: 0.3,
    celestial: { k: 'sun', x: 0.5, y: [0.1, 0.12], size: 0.14, glow: 1 },
    weather: ['heat', 'birds'],
    heat: [0.6, 0.9],
    warm: [0.3, 0.5],
  },
  // Day 13 — Swayamprabha's golden cave (mostly hidden by the dark)
  13: {
    theme: 'rock',
    frames: [F('#2A2238 #4A3A48 #8A6A58 #C8985A', '#C8B8A8', '#B8A890', 0.4, 0.3, '#E0C890')],
    haze: '#6A5A58',
    layers: [HILLS(KISH_DRY, [0.98, 1.3], { v: 'bare' }, 360, 0.3)],
    mute: 0.3,
    weather: ['fireflies', 'stars'],
  },
  // Day 14 — the deadline passes: the day bleeds away as you climb
  14: {
    theme: 'rock',
    frames: [
      F('#6A7A98 #A09A98 #D8A880 #ECC090', '#F0E4D8', '#E0CCB8', 0.6, 0),
      F('#4A3E68 #7A5068 #C06A50 #E09060', '#D8B8B0', '#C8A8A0', 0.7, 0.1, '#E8C8C0'),
      F('#1A1A38 #3A2A48 #7A3A3A #A85040', '#988898', '#988898', 0.4, 0.5, '#9A8AA0'),
    ],
    haze: '#A89890',
    layers: [RANGE(['#7A7A98', '#6E6E8C'], [0.97, 1.25]), HILLS(KISH_DRY, [0.98, 1.4], {}, 420, 0.25)],
    mute: 0.45,
    celestial: { k: 'sun', x: 0.38, y: [0.3, 0.62], size: 0.14, glow: 0.8 },
    weather: ['birds', 'mist', 'stars'],
  },
  // Day 15 — rock bottom: a grey, lonely shore going quiet into dusk
  15: {
    theme: 'shore',
    frames: [
      F('#5A6478 #7E8490 #A8A098 #C0B4A0', '#E0DCD8', '#D0CCC4', 0.3, 0, '#D0D0D0'),
      F('#2E3450 #4E5068 #7A7078 #988478', '#A8A8B8', '#A8A8B0', 0.2, 0.35, '#A8A8B8'),
    ],
    haze: '#9098A0',
    layers: [{ p: 'shore', h: 420, y: [0.98, 1.3], haze: 0.25, valley: 0.3, o: { lx: 1, v: 'left', cols: ['#7A6A5A', '#B8A890', '#3E5A48', '#3A5068', '#8A98A8', '#E0D8C8'] } }],
    mute: 0.6,
    weather: ['gulls', 'spray', 'mist', 'stars'],
  },
  // Day 16 — the vulture's word: grey sea cliffs, and hope breaking through at the top
  16: {
    theme: 'wind',
    frames: [
      F('#5A6A80 #8A949C #B8B0A0 #D0C4A8', '#E8E4DC', '#D4D8DC', 0.4, 0),
      F('#5A7898 #90A8B8 #D0C8A8 #EED8A8', '#F4F0E4', '#E0E4E4', 0.6, 0),
      F('#C8903A #E8B868 #FAD8A0 #FFEED0', '#FFF0D8', '#F0E4D0', 1, 0, '#FFF0D8'),
    ],
    haze: '#A8B0B8',
    layers: [{ p: 'shore', h: 420, y: [0.98, 1.4], haze: 0.25, valley: 0.3, o: { lx: -1, v: 'right', cols: ['#8A7258', '#C8B490', '#4A6A48', '#3A5E80', '#8AA8C0', '#FFE6A8'] } }],
    mute: 0.4,
    celestial: { k: 'sun', x: 0.36, y: [0.3, 0.14], size: 0.14, glow: 0.8 },
    weather: ['birds', 'gulls', 'mist'],
    divine: [0, 0.4],
  },
  // Day 17 — who can leap the ocean? the sea impossibly wide; light returns
  17: {
    theme: 'shore',
    frames: [
      F('#4A6A98 #7E9CC0 #C8C8C0 #E8DCC0', '#F0F0EC', '#E0E0DC', 0.6, 0),
      F('#3E70B0 #78A4D0 #E0D8C0 #FFE8C0', '#FFFFFF', '#ECECE8', 0.9, 0, '#FFF8E8'),
    ],
    haze: '#B0C4D8',
    layers: [
      { p: 'ocean', h: 540, y: [1.0, 1.1], haze: 0.15, valley: 0, o: { lx: 1, cols: ['#2A5A8A', '#9ABCD8', '#FFF0C0'] } },
      { p: 'shore', h: 380, y: [1.0, 1.4], haze: 0.15, valley: 0.2, o: { lx: 1, v: 'left' } },
    ],
    mute: 0.15,
    celestial: { k: 'sun', x: 0.62, y: [0.24, 0.16], size: 0.14, glow: 0.8 },
    weather: ['gulls', 'spray', 'mist'],
    divine: [0, 0.45],
  },
  // Day 18 — Jambavan reminds you: Mount Mahendra in a blaze of golden dawn
  18: {
    theme: 'himalaya',
    frames: [
      F('#26306A #5A5A98 #D08890 #F8B888', '#D8C8D8', '#C8C0D8', 0.6, 0.4, '#F0D8E0'),
      F('#3A5AA0 #8A88C0 #F0B098 #FFD8A0', '#FFF0E8', '#E8E0E8', 0.9, 0, '#FFF0E8'),
      F('#E0902A #F6C058 #FFE0A0 #FFF6E0', '#FFF4E0', '#FFF0DC', 1, 0, '#FFF8E8'),
    ],
    haze: '#C8B8D0',
    layers: [RANGE(['#8A88B8', '#7C7CAC'], [0.97, 1.25]), { p: 'snowPeaks', h: 520, y: [0.98, 1.4], haze: 0.12, valley: 0.4, o: { lx: -1, v: 'single', cols: ['#8A6A78', '#FFF4E8'] } }],
    mute: 0,
    celestial: { k: 'sun', x: 0.4, y: [0.72, 0.2], size: 0.2, glow: 1 },
    weather: ['mist', 'motes', 'birds', 'stars'],
    divine: [0.15, 0.85],
    warm: [0, 0.4],
  },
  // Day 19 — the leap: open ocean in triumphant daylight
  19: {
    theme: 'ocean',
    frames: [
      F('#2A68B0 #5A98D0 #A8D0E0 #E8F0E8', '#FFFFFF', '#E8F0F8', 0.9, 0),
      F('#2A70C0 #68A8D8 #B8DCE8 #F4F4E8', '#FFFFFF', '#F0F6FA', 1, 0, '#FFFFFF'),
    ],
    haze: '#B8D4E8',
    layers: [
      { p: 'ocean', h: 540, y: [1.0, 1.1], haze: 0.1, valley: 0, o: { lx: 1, cols: ['#1F5A90', '#8ABCDC', '#FFFFFF'] } },
      { p: 'cloudBank', h: 200, y: [0.86, 1.05], haze: 0.35, valley: 0.3, o: { lx: 1, cols: ['#FFFFFF', '#D8E4F0', '#8AAAD0'] } },
      { p: 'snowPeaks', h: 360, y: [1.0, 1.9], haze: 0.25, valley: 0.4, o: { lx: 1, v: 'single', cols: ['#7A7070', '#F4F0E8'] }, x: -0.25, s: 0.8 },
    ],
    mute: 0,
    celestial: { k: 'sun', x: 0.76, y: [0.16, 0.14], size: 0.15, glow: 1 },
    weather: ['gulls', 'spray', 'mist', 'birds'],
    divine: [0.3, 0.5],
  },
  // Day 20 — Mainaka rises golden from the sea and offers rest
  20: {
    theme: 'ocean',
    frames: [
      F('#2A68B0 #6AA0D0 #C8D8D8 #F4E4C0', '#FFFFFF', '#E8F0F4', 0.9, 0),
      F('#3A60A8 #7A98C8 #E0C8A8 #F8D8A0', '#FFF4E8', '#F0ECE8', 1, 0, '#FFF4E0'),
    ],
    haze: '#C0D0E0',
    layers: [
      { p: 'ocean', h: 540, y: [1.0, 1.1], haze: 0.1, valley: 0, o: { lx: 1, cols: ['#1F5A90', '#9AC0DC', '#FFF0C0'] } },
      { p: 'mainaka', h: 460, y: [1.25, 1.02], haze: 0.15, valley: 0.15, o: { lx: 1 }, s: 0.9 },
    ],
    mute: 0,
    celestial: { k: 'sun', x: 0.7, y: [0.2, 0.26], size: 0.14, glow: 1 },
    weather: ['gulls', 'spray', 'mist', 'motes'],
    divine: [0.2, 0.3],
  },
  // Day 21 — Surasa: the sky darkens over the serpent mother's sea
  21: {
    theme: 'ocean',
    frames: [
      F('#3A6AA0 #7AA0C0 #B8CCD0 #E0E4D8', '#FFFFFF', '#E8EEF0', 0.7, 0),
      F('#24345A #3E5070 #6A7A80 #8A9488', '#B8C0C0', '#B8C4C4', 0.3, 0, '#A8B8B8'),
      F('#1A2440 #2E3E58 #4A6068 #6A8078', '#A0ACB0', '#A8B4B4', 0.2, 0.1, '#98A8A8'),
    ],
    haze: '#8098A8',
    layers: [{ p: 'ocean', h: 540, y: [1.0, 1.1], haze: 0.15, valley: 0, o: { lx: 1, cols: ['#1A4870', '#6A90B0', '#E0F0E0'] } }, { p: 'cloudBank', h: 380, y: [0.86, 1.15], haze: 0.2, valley: 0.4, o: { lx: 1, v: 'storm', cols: ['#4A6070', '#304050', '#90C0B0'] } }],
    mute: 0,
    weather: ['spray', 'mist', 'rain'],
    rain: [0, 0.5],
    lightning: [0, 0.05],
  },
  // Day 22 — Simhika: dusk falling, and far ahead the golden speck of Lanka
  22: {
    theme: 'ocean',
    frames: [
      F('#4A4A80 #8A7098 #D8988A #F0C090', '#F0E0E0', '#E0D8E0', 0.7, 0.1),
      F('#1E1A40 #3E2E5A #7A4A6A #B06A60', '#A898B8', '#A8A0C0', 0.5, 0.5, '#A898C0'),
    ],
    haze: '#7A6A90',
    layers: [{ p: 'ocean', h: 540, y: [1.0, 1.1], haze: 0.15, valley: 0, o: { lx: -1, v: 'lanka', cols: ['#2A3060', '#8A80A8', '#FFD8A8'] } }],
    mute: 0,
    celestial: { k: 'moon', x: 0.78, y: [0.42, 0.2], size: 0.14, glow: 0.6 },
    weather: ['spray', 'mist', 'stars', 'gulls'],
  },
  // Day 23 — Lankini guards the golden city at sunset
  23: {
    theme: 'lanka',
    frames: [
      F('#3A2A5A #8A4A68 #E08060 #F8C080', '#FFF0E0', '#E8D0C0', 0.9, 0.1, '#F8D0C0'),
      F('#241A44 #5A2A50 #B05048 #E0904A', '#E8C8C0', '#D0B0A8', 0.7, 0.3, '#E0B0B0'),
    ],
    haze: '#A86A70',
    layers: [
      { p: 'ocean', h: 380, y: [1.0, 1.05], haze: 0.2, valley: 0, o: { lx: -1, cols: ['#3A3060', '#C08080', '#FFD090'] } },
      { p: 'lanka', h: 440, y: [0.84, 1.02], s: 0.8, x: 0.18, haze: 0.55, valley: 0.6, seed: 3, o: { lx: -1, night: true } },
      { p: 'lanka', h: 560, y: [1.0, 1.35], haze: 0.1, valley: 0.3, o: { lx: -1 } },
    ],
    mute: 0,
    celestial: { k: 'sun', x: 0.36, y: [0.5, 0.62], size: 0.16, glow: 1 },
    weather: ['birds', 'mist', 'stars'],
    birdTint: 0x2b1a12,
  },
  // Day 24 — Lanka by night: moonlight and lamplight
  24: {
    theme: 'lanka',
    frames: [
      F('#0A0C26 #18183E #2E2450 #4A3060', '#B8B0D8', '#9A90C0', 0.8, 1, '#8A88C0'),
      F('#0A0C26 #1A1A44 #34285A #50366A', '#C0B8E0', '#A098C8', 0.9, 1, '#9A98D0'),
    ],
    haze: '#2A2650',
    layers: [
      RANGE(['#1E1E44', '#262650'], [0.96, 1.2], 0.3),
      { p: 'lanka', h: 440, y: [0.84, 1.02], s: 0.8, x: 0.18, haze: 0.55, valley: 0.6, seed: 3, o: { lx: 1, night: true } },
      { p: 'lanka', h: 560, y: [1.0, 1.35], haze: 0.08, valley: 0.35, o: { lx: 1, night: true } },
    ],
    mute: 0,
    celestial: { k: 'moon', x: 0.62, y: [0.17, 0.15], size: 0.2, glow: 0.9 },
    weather: ['stars', 'fireflies', 'mist'],
  },
  // Day 25 — Ashoka grove: moonlit blossoms, the heart of the story
  25: {
    theme: 'forest',
    frames: [
      F('#0E1430 #1E2448 #34345E #4E4470', '#B8B8E0', '#9AA4C8', 0.8, 0.9, '#9AA0D0'),
      F('#121A3A #26305A #444474 #64547E', '#C8C8E8', '#A8B0D0', 0.9, 0.8, '#A8B0E0'),
    ],
    haze: '#2E3458',
    layers: [
      { p: 'lanka', h: 520, y: [0.9, 1.15], haze: 0.25, valley: 0.4, o: { lx: 1, night: true } },
      FOREST(['#2E5A48', '#3A6A4E', '#24503E'], [1.0, 1.5], { v: 'ashoka', night: true }, 320, 0.1),
    ],
    mute: 0,
    celestial: { k: 'moon', x: 0.38, y: [0.17, 0.14], size: 0.18, glow: 0.9 },
    weather: ['stars', 'fireflies', 'petals', 'mist'],
  },
  // Day 26 — bound: the grove turns ominous under a blood-red dusk
  26: {
    theme: 'forest',
    frames: [
      F('#24183A #4A2448 #8A3A40 #C0604A', '#D8B8B8', '#C0A8A8', 0.6, 0.3, '#C89098'),
      F('#140E26 #2E1834 #5A2434 #8A3838', '#B89898', '#A89090', 0.4, 0.5, '#A87888'),
    ],
    haze: '#5A3048',
    layers: [
      { p: 'lanka', h: 520, y: [0.9, 1.15], haze: 0.3, valley: 0.4, o: { lx: -1, night: true } },
      FOREST(['#3A4A3E', '#465444', '#2E3E34'], [1.0, 1.5], { v: 'ashoka', lx: -1 }, 320, 0.1),
    ],
    mute: 0,
    celestial: { k: 'sun', x: 0.36, y: [0.56, 0.66], size: 0.14, glow: 0.8 },
    weather: ['petals', 'embers', 'mist', 'stars'],
  },
  // Day 27 — Lanka burns: fire, embers and smoke, rising as you climb
  27: {
    theme: 'lanka',
    frames: [
      F('#140A20 #2E1430 #6A2430 #B04428', '#F0B8A0', '#C89888', 0.3, 0.4, '#5A4048'),
      F('#1E0A1A #46142A #9A2A24 #E0602A', '#FFC8A8', '#E0A890', 0.3, 0.15, '#4A3038'),
      F('#2A0E14 #6A1E20 #C83E1E #FF9A3A', '#FFD8B8', '#F0B8A0', 0.3, 0, '#3A2830'),
    ],
    haze: '#6A2A2A',
    layers: [
      RANGE(['#3A1828', '#44202C'], [0.96, 1.2], 0.3),
      { p: 'lanka', h: 440, y: [0.84, 1.02], s: 0.8, x: 0.18, haze: 0.55, valley: 0.6, seed: 3, o: { lx: 1, night: true } },
      { p: 'lanka', h: 560, y: [1.0, 1.35], haze: 0.05, valley: 0.3, o: { lx: 1, night: true, fire: true } },
    ],
    mute: 0,
    weather: ['embers', 'smoke', 'heat', 'stars'],
    fire: [0.45, 1],
    heat: [0.3, 0.6],
  },
  // Day 28 — Lakshmana falls: the darkest night, a race north to the Himalaya
  28: {
    theme: 'himalaya',
    frames: [
      F('#050A1E #0E1838 #1E2C56 #34406E', '#8A98C8', '#8090C0', 0.9, 1, '#8090C0'),
      F('#081028 #142246 #2A3A66 #48507E', '#98A4D0', '#8C9CC8', 0.9, 0.9, '#90A0D0'),
      F('#14204A #2E3E74 #6A6492 #B08898', '#B8B8D8', '#A8B0D4', 0.7, 0.4, '#B0B0D8'),
    ],
    haze: '#2A3A68',
    layers: [
      RANGE(['#1E2A54', '#26345E'], [0.96, 1.2], 0.3),
      { p: 'snowPeaks', h: 440, y: [0.98, 1.35], haze: 0.12, valley: 0.35, o: { lx: -1, night: true, v: 'pines' } },
    ],
    mute: 0,
    celestial: { k: 'moon', x: 0.36, y: [0.16, 0.3], size: 0.17, glow: 1 },
    weather: ['stars', 'snow', 'mist'],
    divine: [0, 0.15],
  },
  // Day 29 — the mountain: Dronagiri's herbs glow; first light at the top
  29: {
    theme: 'himalaya',
    frames: [
      F('#060C22 #101C40 #22305C #384474', '#9AA8D8', '#8898C8', 0.9, 1, '#90A0D0'),
      F('#0A1430 #1A2A54 #32406E #525A88', '#A8B0D8', '#98A4D0', 0.8, 0.8, '#A0A8D8'),
      F('#1A2A5A #3E4A84 #8A78A0 #E0A090', '#D0C8E0', '#C0C0DC', 0.6, 0.2, '#D8C8E0'),
    ],
    haze: '#2A3A68',
    layers: [
      RANGE(['#1E2A54', '#26345E'], [0.96, 1.2], 0.3),
      { p: 'snowPeaks', h: 520, y: [0.98, 1.38], haze: 0.1, valley: 0.3, o: { lx: 1, night: true, v: 'herbs' } },
    ],
    mute: 0,
    celestial: { k: 'moon', x: 0.62, y: [0.16, 0.36], size: 0.16, glow: 0.9 },
    weather: ['stars', 'snow', 'herbglow', 'mist'],
    divine: [0.05, 0.35],
  },
  // Day 30 — before dawn: race the sunrise; Surya's chariot climbs the sky
  30: {
    theme: 'sky',
    frames: [
      F('#060A20 #101840 #1E2858 #2E3468', '#8890C0', '#7C84B8', 0.2, 1, '#8890C0'),
      F('#121C48 #2E3470 #6A4A80 #C0707A', '#B8A8C8', '#A8A0C8', 0.6, 0.5, '#C8A8C8'),
      F('#3A4A98 #A07AA8 #F4A070 #FFE0A0', '#FFE8D0', '#F0D8C8', 1, 0, '#FFE8D8'),
    ],
    haze: '#5A5A90',
    layers: [
      RANGE(['#2A2E5E', '#343A6A'], [0.97, 1.25], 0.3),
      { p: 'ocean', h: 220, y: [0.98, 1.2], haze: 0.25, valley: 0, o: { lx: 1, v: 'lankaTiny', cols: ['#1A2A58', '#5A6A98', '#FFD8A0'] } },
      { p: 'cloudBank', h: 300, y: [1.02, 1.45], haze: 0.25, valley: 0.3, o: { lx: 1, cols: ['#C8C0E0', '#9890C0', '#6A6AA0'] } },
    ],
    mute: 0,
    chariot: true,
    weather: ['stars', 'birds', 'mist', 'motes'],
    divine: [0, 0.6],
    warm: [0, 0.6],
  },
};

/** The representative chapter for each theme (menus, invader view). */
const THEME_DAY: Record<Theme, number> = { sky: 1, storm: 2, wind: 3, forest: 4, rock: 5, shore: 17, himalaya: 29, ocean: 19, lanka: 24 };

/** The world for a chapter; falls back to the theme's representative chapter. */
export const worldFor = (theme: Theme, day?: number): WorldSpec => {
  const d = day !== undefined && W[day]?.theme === theme ? day : THEME_DAY[theme];
  const w = W[d] ?? W[1];
  if (!w) throw new Error('no worlds');
  return { id: `d${d}`, ...w };
};
