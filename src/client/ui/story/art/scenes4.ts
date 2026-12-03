// Days 8–28: a distinct painting for every story line that used to share its
// chapter's signature scene. Keys are `${day}${phase}${index}`.
import { altar, fort, lamp, lanka } from './arch';
import { debris, dust, fireflies, haze, impact, shaft, speedLines } from './atmos';
import { herbMountain, simhika, vulture } from './beasts';
import { anim, C, glow, n, rng } from './core';
import { noble, POSES, vanara, type FigOpts, type Pose } from './figures';
import { boulders } from './atmos';
import { cliff, ground, hills, mountains, tree } from './land';
import { birds, cloud, lightRays, mist, moon, motes, sky, stars, sun, windCurl } from './sky';
import { army } from './scenes2';
import { skyBanks } from './scenes3';
import { upperClouds, upperStars, type Kit, type SceneFn } from './stage';
import { ocean } from './water';

type HO = Omit<FigOpts, 'x' | 'y'> & { x: number; y: number };
/** the forgotten years: lean, humbled, no aura */
const ordinary = (k: Kit, o: HO) => vanara(k.d, 'hanuman', { dull: true, ...o });
const veera = (k: Kit, o: HO) => vanara(k.d, 'hanuman', { aura: true, ...o });

const walk: Pose = { ...POSES.walk };
const sad: Pose = { ...POSES.sit, head: 30, fa: [30, 60], ba: [20, 50] };
const fireNight = (k: Kit) => sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 150);
const flames = (k: Kit, x: number, y: number, s: number) =>
  glow(k.d, x, y - 20 * s, 90 * s, '#FF8A2A', 0.55, anim('hl-breathe', 1.4)) + altar(k.d, x, y, s);

// ---- Day 8: the friendship before the fire ---------------------------------
const d8meet: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 220) + upperStars(k) + sun(k.d, 200, 210, 40, { face: false, halo: 1.6 }) + lightRays(k.d, 200, 210, 420, 16, Math.PI, Math.PI * 2, '#FFD08A', 0.3),
  far: hills(k.d, 81, 206, 18, '#5A3A4A', { w: 2 }) + haze(k.d, 206, 30, '#F0B080', 0.6),
  mid: ground(226, '#4A3428', 81),
  near:
    noble(k.d, 'rama', { x: 140, y: 240, s: 1.35, pose: { ...POSES.speak, fa: [70, 96] }, rim: '#FFD08A' }) +
    vanara(k.d, 'sugriva', { x: 262, y: 240, s: 1.3, pose: { ...POSES.speak, fa: [70, 96] }, facing: -1, face: 'sad', rim: '#FFD08A' }) +
    ordinary(k, { x: 330, y: 240, s: 0.95, pose: 'namaste', facing: -1 }),
  fx: motes(k.d, 82, 10, 100, 100, 300, 220),
  focus: [80, 40, 360, 240],
});

const d8vow: SceneFn = (k) => ({
  sky: fireNight(k),
  far: hills(k.d, 83, 196, 20, '#1F2E3A', { w: 2 }),
  mid: ground(226, '#2E2420', 83) + flames(k, 200, 240, 1.5),
  near:
    noble(k.d, 'rama', { x: 150, y: 240, s: 1.45, pose: { ...POSES.stand, fa: [96, 92] }, rim: '#FFB060' }) +
    vanara(k.d, 'sugriva', { x: 250, y: 240, s: 1.4, pose: { ...POSES.stand, fa: [96, 92] }, facing: -1, face: 'smile', rim: '#FFB060' }) +
    glow(k.d, 200, 150, 30, '#FFF2C0', 0.8, anim('hl-pulse', 2)),
  fx: motes(k.d, 84, 16, 140, 60, 260, 220, '#FFB040'),
  focus: [90, 20, 310, 240],
});

const d8ornaments: SceneFn = (k) => ({
  sky: fireNight(k),
  far: hills(k.d, 85, 196, 20, '#1F2E3A', { w: 2 }) + glow(k.d, 330, 200, 120, '#FF8A2A', 0.25),
  mid: ground(226, '#2E2420', 85),
  near:
    noble(k.d, 'rama', { x: 150, y: 244, s: 1.6, pose: { ...POSES.kneelGrieve, fa: [80, 110] }, face: 'sad', rim: '#FFB060' }) +
    glow(k.d, 226, 168, 34, '#FFE38A', 0.8, anim('hl-pulse', 2.4)) +
    [0, 1, 2, 3, 4].map((i) => `<circle cx="${212 + i * 7}" cy="${170 + (i % 2) * 4}" r="3" fill="${C.gold}" stroke="#6A4A1A" stroke-width="0.6"/>`).join('') +
    vanara(k.d, 'sugriva', { x: 280, y: 240, s: 1.2, pose: { ...POSES.kneel, fa: [80, 100] }, facing: -1 }) +
    ordinary(k, { x: 350, y: 240, s: 1.0, pose: 'bow', facing: -1 }),
  fx: '',
  focus: [80, 60, 380, 244],
});

// ---- Day 9: Kishkindha ------------------------------------------------------
const stoneKeep = (k: Kit) =>
  sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k) + sun(k.d, 60, 40, 18, { face: false });

const d9climb: SceneFn = (k) => ({
  sky: stoneKeep(k),
  far: mountains(k.d, 91, 230, [{ x: 330, h: 100, w: 220 }], { fill: '#8A6A4A', stripe: '#B89A72', w: 2 }) + haze(k.d, 230, 40, '#E8D8B8', 0.6),
  mid: `<path d="M90 250V20h200V250Z" fill="${k.d.lgrad([[0, '#6A5A48'], [0.5, '#9A8668'], [1, '#5A4A3A']], 0, 0, 1, 0)}"/>` + [40, 80, 120, 160, 200].map((y) => `<path d="M90 ${y}H290" stroke="#4A3A2A" stroke-width="1.4" opacity="0.6"/>`).join('') + `<path d="M90 20h200v-14h-200z" fill="#7A6A54"/>`,
  near: ordinary(k, { x: 200, y: 150, s: 1.3, pose: 'climb', face: 'fierce', rim: '#FFF2C0' }) + birds(92, 3, 320, 60, 40),
  fx: '',
  focus: [90, 0, 300, 220],
});

const d9arrow: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 230) + upperStars(k),
  far: fort(k.d, 94, 214, 60) + haze(k.d, 214, 30, '#C87A6A', 0.5),
  mid: ground(230, '#5A4A3A', 93),
  near:
    `<path d="M40 120L230 168" stroke="#FFE6A0" stroke-width="2.4"/>` + speedLines(95, 150, 144, 1, 0.25, 60, 20, 5, '#FFE6A0') +
    vanara(k.d, 'sugriva', { x: 300, y: 244, s: 1.6, pose: { ...POSES.kneel, fa: [60, 120] }, facing: -1, face: 'sad', rim: '#FFC880' }) +
    vanara(k.d, 'vanara', { x: 230, y: 236, s: 1.4, pose: 'lie', face: 'closed', rim: '#FFC880' }),
  fx: motes(k.d, 96, 8, 160, 100, 360, 220),
  focus: [120, 60, 380, 244],
});

const d9throne: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 240) + upperStars(k) + lightRays(k.d, 200, 80, 420, 18, 0, Math.PI * 2, '#FFE9A0', 0.3),
  far: `<path d="M120 236V90Q200 30 280 90V236Z" fill="${k.d.lgrad([[0, '#7A5A2A'], [0.5, '#D9A93B'], [1, '#7A5A2A']], 0, 0, 1, 0)}"/>` + `<path d="M140 236V110Q200 64 260 110V236Z" fill="#5A1A1A"/>`,
  mid: ground(236, '#4A3A2A', 97) + `<path d="M150 236h100v-46h-100z" fill="${C.gold}"/>`,
  near:
    vanara(k.d, 'sugriva', { x: 200, y: 200, s: 1.25, pose: 'sit', face: 'smile', rim: '#FFE6A0' }) +
    ordinary(k, { x: 90, y: 244, s: 1.15, pose: 'namaste' }) +
    vanara(k.d, 'angada', { x: 320, y: 244, s: 1.1, pose: 'namaste', facing: -1 }),
  fx: motes(k.d, 98, 16, 80, 40, 320, 220),
  focus: [50, 20, 360, 244],
});

// ---- Day 10: the monsoon lifts, the hosts gather -----------------------------
const d10mist: SceneFn = (k) => ({
  sky: sky(k.d, 'monsoon', k.top, k.bot, 230) + upperClouds(k, '#9CA8B8', '#6F8193') + sun(k.d, 330, 40, 22, { face: false, tone: 'pale', halo: 1.2 }),
  far: hills(k.d, 101, 190, 24, '#4E6E5A', { w: 2 }) + mist(200, 196, 560, 40, '#E8EEF0', 0.6, 24),
  mid: tree(k.d, 102, 60, 236, 1.4, 'kadamba', { dark: true }) + tree(k.d, 103, 350, 236, 1.2, 'mango', { dark: true }) + ground(232, '#3E5A3A', 103) + mist(200, 226, 520, 30, '#F0F4F4', 0.7, 30),
  near: ordinary(k, { x: 200, y: 240, s: 1.3, pose: { ...POSES.gaze, fa: [100, 120] }, face: 'wonder', rim: '#F0F0E0' }),
  fx: motes(k.d, 104, 10, 60, 60, 340, 220, '#F0F4F4'),
  focus: [100, 40, 300, 240],
});

const d10gather: SceneFn = (k) => ({
  sky: sky(k.d, 'morning', k.top, k.bot, 230) + upperClouds(k),
  far: boulders(k.d, 105, 200, 170, 420, 60, '#9A8A7A', '#6A5A4A') + army(k, 176, 18, 0.22, 106),
  mid: army(k, 206, 10, 0.5, 107),
  near: vanara(k.d, 'jambavan', { x: 110, y: 244, s: 1.45, pose: 'raise', rim: '#FFF2C0' }) + vanara(k.d, 'angada', { x: 290, y: 244, s: 1.35, pose: 'raise', facing: -1, face: 'joy' }),
  fx: birds(108, 5, 200, 40, 120),
  focus: [40, 40, 360, 244],
});

const d10rama: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 320, 150, 36, { face: false, halo: 1.6 }),
  far: hills(k.d, 109, 200, 18, '#6A5A4A', { w: 2 }) + army(k, 202, 16, 0.24, 110) + haze(k.d, 200, 30, '#FCE2C0', 0.5),
  mid: cliff(k.d, 111, [[-30, 236], [60, 226], [180, 230], [230, 250]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }),
  near: noble(k.d, 'rama', { x: 140, y: 234, s: 1.7, pose: { ...POSES.gaze, fa: [20, 10] }, face: 'smile', rim: '#FFE0A0' }) + noble(k.d, 'lakshmana', { x: 60, y: 236, s: 1.4, pose: 'stand' }),
  fx: motes(k.d, 112, 12, 100, 60, 360, 220),
  focus: [20, 40, 300, 236],
});

// ---- Day 11: south through the Vindhya --------------------------------------
const d11forest: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k),
  far: tree(k.d, 113, 200, 220, 2.0, 'pine', { dark: true }) + haze(k.d, 220, 60, '#1E3A2A', 0.6),
  mid:
    tree(k.d, 114, 20, 236, 2.4, 'pine', { dark: true }) + tree(k.d, 115, 380, 236, 2.2, 'pine', { dark: true }) +
    ground(232, '#22301E', 115) + shaft(k.d, 220, -60, 210, 236, 8, 60, '#E8F0C0', 0.28),
  near: ordinary(k, { x: 210, y: 240, s: 1.1, pose: walk, rim: '#E8F0C0' }) + vanara(k.d, 'angada', { x: 150, y: 242, s: 1.0, pose: walk }),
  fx: fireflies(k.d, 116, 10, 60, 60, 340, 220, '#E8F0A0'),
  focus: [80, 40, 330, 242],
});

const d11search: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 220) + upperClouds(k),
  far: mountains(k.d, 117, 200, [{ x: 100, h: 90, w: 220 }, { x: 320, h: 70, w: 200 }], { fill: '#6A7A5A', stripe: '#8A9A72', w: 2 }) + haze(k.d, 200, 30, '#E0E8D0', 0.6),
  mid: cliff(k.d, 118, [[160, 250], [190, 150], [260, 110], [330, 130], [430, 170]], k.bot + 20, { fill: '#7A6A5A', lump: '#94846A' }) + `<path d="M250 200q20 -40 46 0z" fill="#140E0A"/>`,
  near: ordinary(k, { x: 270, y: 202, s: 1.0, pose: { ...POSES.crouch, head: -10 }, rim: '#FFF2C0' }) + vanara(k.d, 'jambavan', { x: 100, y: 244, s: 1.25, pose: { ...POSES.gaze, fa: [120, 150] } }),
  fx: birds(119, 3, 120, 60, 40),
  focus: [50, 40, 360, 244],
});

const d11night: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 220) + upperStars(k) + stars(k.seed, 40, 0, 0, 400, 150) + moon(k.d, 320, 60, 16, true),
  far: hills(k.d, 120, 206, 18, '#141E2A', { w: 2 }),
  mid: ground(232, '#1A1A1E', 120) + glow(k.d, 200, 220, 70, '#FF9A3A', 0.4) + lamp(k.d, 200, 236, 1.2),
  near:
    ordinary(k, { x: 150, y: 242, s: 1.3, pose: { ...POSES.sit, fa: [50, 120], head: 20 }, face: 'sad', rim: '#FFB060' }) +
    glow(k.d, 170, 186, 14, '#FFF2C0', 0.95, anim('hl-pulse', 2)) +
    `<circle cx="170" cy="186" r="2.8" fill="none" stroke="${C.gold}" stroke-width="1.4"/>` +
    vanara(k.d, 'angada', { x: 270, y: 242, s: 1.1, pose: sad, facing: -1 }),
  fx: '',
  focus: [80, 60, 330, 242],
});

// ---- Day 12: the parched land ----------------------------------------------
const desert = (k: Kit) => sky(k.d, 'desert', k.top, k.bot, 220) + upperClouds(k, '#F7DFA0', '#E9B65C') + sun(k.d, 290, 50, 36, { tone: 'red', face: false, halo: 1.5 });

const d12scan: SceneFn = (k) => ({
  sky: desert(k),
  far: hills(k.d, 121, 210, 18, '#D9A04A', { w: 2 }) + haze(k.d, 210, 30, '#F7DFA0', 0.6),
  mid: cliff(k.d, 122, [[60, 250], [110, 150], [170, 130], [230, 140], [270, 250]], k.bot + 20, { fill: '#A87A4A', lump: '#C89A62' }),
  near: ordinary(k, { x: 176, y: 134, s: 1.2, pose: { ...POSES.gaze, fa: [150, 196] }, face: 'wonder', rim: '#FFF2C0' }) + vanara(k.d, 'angada', { x: 90, y: 244, s: 0.9, pose: sad }),
  fx: '',
  focus: [60, -20, 300, 244],
});

const d12mouth: SceneFn = (k) => ({
  sky: desert(k),
  far: hills(k.d, 123, 200, 20, '#C8904A', { w: 2 }),
  mid:
    cliff(k.d, 124, [[-30, 250], [20, 120], [120, 70], [260, 80], [360, 130], [430, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62' }) +
    `<path d="M140 250Q150 150 210 140Q270 150 280 250Z" fill="#120C08"/>` + mist(210, 200, 120, 30, '#CFE8F0', 0.4, 10),
  near: ordinary(k, { x: 120, y: 246, s: 1.2, pose: { ...POSES.walk, head: -10 }, face: 'wonder' }) + vanara(k.d, 'jambavan', { x: 330, y: 246, s: 1.15, pose: 'stand', facing: -1 }),
  fx: '',
  focus: [60, 40, 360, 246],
});

const d12glimmer: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="#120C08"/>`,
  far: glow(k.d, 230, 140, 160, '#FFC84A', 0.5, anim('hl-breathe', 3)) + shaft(k.d, 230, 140, 160, 250, 20, 120, '#FFE38A', 0.3),
  mid: ground(236, '#2A1E12', 125),
  near: ordinary(k, { x: 130, y: 244, s: 1.4, pose: { ...POSES.gaze, fa: [100, 110] }, face: 'wonder', rim: '#FFD27A' }),
  fx: motes(k.d, 126, 18, 160, 60, 320, 220, '#FFE38A'),
  focus: [60, 40, 320, 244],
});

// ---- Day 13: Swayamprabha's cave ---------------------------------------------
const d13enter: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 220) + upperStars(k),
  far: cliff(k.d, 131, [[-30, 250], [10, 40], [140, 0], [270, 10], [400, 60], [430, 250]], k.bot + 20, { fill: '#5A4434', lump: '#6A5444' }),
  mid: `<path d="M110 250Q120 110 200 96Q280 110 290 250Z" fill="#0A0806"/>` + glow(k.d, 200, 200, 60, '#FFC84A', 0.3),
  near: ordinary(k, { x: 200, y: 246, s: 1.1, pose: walk, rim: '#FFC880' }) + vanara(k.d, 'angada', { x: 150, y: 248, s: 1.0, pose: walk }) + vanara(k.d, 'vanara', { x: 250, y: 248, s: 0.95, pose: walk }),
  fx: '',
  focus: [80, 60, 320, 248],
});

const d13gold: SceneFn = (k) => {
  const r = rng(132);
  let trees = '';
  for (let i = 0; i < 5; i++) {
    const x = 30 + i * 85 + r() * 20;
    trees += `<path d="M${x} 236V${120 - r() * 30}" stroke="#B8862A" stroke-width="5"/>` + glow(k.d, x, 110, 40, '#FFE38A', 0.5) + `<circle cx="${x}" cy="${110 - r() * 20}" r="${26 + r() * 8}" fill="${k.d.rgrad([[0, '#FFF2B0'], [0.6, '#D9A93B'], [1, '#7A5A1A']])}" opacity="0.9"/>`;
  }
  return {
    sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${k.d.vgrad([[0, '#1A0E06'], [1, '#4A2E10']], k.top, 240)}"/>` + stars(133, 40, 0, k.top, 400, 200, C.gold),
    far: trees,
    mid: ground(236, '#5A3A16', 133),
    near: ordinary(k, { x: 200, y: 246, s: 1.3, pose: { ...POSES.gaze, fa: [120, 140] }, face: 'wonder', rim: '#FFD27A' }),
    fx: motes(k.d, 134, 16, 40, 40, 360, 220, '#FFE38A'),
    focus: [60, 40, 340, 246],
  };
};

const d13sea: SceneFn = (k) => ({
  sky: sky(k.d, 'morning', k.top, k.bot, 210) + upperClouds(k) + sun(k.d, 300, 170, 26, { face: false, halo: 1 }),
  far: ocean(k.d, 135, 186, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 186, 30, '#E8F2F8', 0.6),
  mid: `<path d="M-30 250V226Q120 210 240 222Q330 230 430 220V250Z" fill="#D9B47A"/>`,
  near: ordinary(k, { x: 200, y: 240, s: 1.3, pose: { ...POSES.gaze, head: -14 }, face: 'wonder' }) + vanara(k.d, 'jambavan', { x: 100, y: 242, s: 1.15, pose: 'stand' }) + vanara(k.d, 'angada', { x: 300, y: 242, s: 1.1, pose: 'raise', facing: -1, face: 'wonder' }),
  fx: birds(136, 4, 260, 120, 50),
  focus: [40, 60, 360, 242],
});

// ---- Day 14: the deadline ------------------------------------------------------
const d14dark: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 230) + upperStars(k) + moon(k.d, 90, 60, 14, true),
  far: hills(k.d, 141, 200, 16, '#1A1428', { w: 2 }),
  mid:
    cliff(k.d, 142, [[-30, 160], [100, 150], [220, 158], [300, 180], [330, 250]], k.bot + 20, { fill: '#3A2A34', lump: '#4A3A44' }) +
    `<path d="M-30 250V200Q100 170 240 196Q320 210 430 200V250Z" fill="#0A0610" opacity="0.85"/>`,
  near: ordinary(k, { x: 160, y: 156, s: 1.0, pose: { ...POSES.stand, head: 14 }, face: 'sad', rim: '#A8B0D8' }) + vanara(k.d, 'angada', { x: 100, y: 154, s: 0.9, pose: sad }),
  fx: mist(200, 214, 520, 40, '#2A2040', 0.7, 20),
  focus: [40, 40, 300, 220],
});

const d14wrath: SceneFn = (k) => ({
  sky: sky(k.d, 'storm', k.top, k.bot, 230) + upperClouds(k, '#3A4E78', '#1F2E50', C.night),
  far: `<g opacity="0.55">${glow(k.d, 220, 80, 120, '#FF5A2A', 0.4)}${vanara(k.d, 'sugriva', { x: 220, y: 170, s: 1.8, pose: { ...POSES.stand, fa: [120, 170] }, face: 'snarl', facing: -1 })}</g>`,
  mid: ground(226, '#1A1A22', 143),
  near: ordinary(k, { x: 120, y: 244, s: 1.3, pose: { ...POSES.stand, head: 20 }, face: 'sad' }) + vanara(k.d, 'vanara', { x: 330, y: 244, s: 1.0, pose: sad, facing: -1 }),
  fx: '',
  focus: [60, -20, 340, 244],
});

const d14silence: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 210) + upperStars(k) + moon(k.d, 300, 70, 16),
  far: ocean(k.d, 144, 196, { rows: 2, light: '#3A3460', mid: '#2A2650', deep: '#14143A', foam: '#B8A8D8' }),
  mid: cliff(k.d, 145, [[-30, 226], [100, 218], [300, 222], [430, 230]], k.bot + 20, { fill: '#3A3036', lump: '#4A4046' }),
  near:
    ordinary(k, { x: 150, y: 232, s: 1.35, pose: sad, face: 'sad', rim: '#B8A8D8' }) +
    vanara(k.d, 'angada', { x: 225, y: 232, s: 1.25, pose: sad, facing: -1 }) +
    vanara(k.d, 'jambavan', { x: 290, y: 234, s: 1.3, pose: { ...POSES.sit, head: 20 }, facing: -1 }),
  fx: '',
  focus: [100, 110, 330, 234],
});

// ---- Day 15: the fast on the shore --------------------------------------------
const d15fast: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 210) + upperStars(k) + sun(k.d, 320, 192, 22, { face: false, halo: 0.8 }),
  far: ocean(k.d, 151, 194, { rows: 2, light: '#5B4A7A', mid: '#3A3460', deep: '#1A1A3A', foam: '#F2C46A' }),
  mid: `<path d="M-30 250V224Q120 214 240 222Q330 228 430 220V250Z" fill="#B89A6A"/>`,
  near: [120, 160, 200, 240, 280].map((x, i) => (i === 2 ? ordinary(k, { x, y: 236, s: 1.3, pose: { ...POSES.meditate }, face: 'closed' }) : vanara(k.d, i === 1 ? 'angada' : i === 3 ? 'jambavan' : 'vanara', { x, y: 238 + (i % 2) * 4, s: 1.15, pose: 'meditate', face: 'closed', facing: i > 2 ? -1 : 1 }))).join(''),
  fx: '',
  focus: [90, 120, 310, 240],
});

const d15waves: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 220) + upperStars(k) + stars(k.seed, 40, 0, 0, 400, 160) + moon(k.d, 200, 90, 20),
  far: ocean(k.d, 152, 170, { rows: 4, light: '#2A3A6A', mid: '#1A2A5A', foam: '#BFD4F0' }) + `<path d="M200 170L170 250H230Z" fill="#E8F0FF" opacity="0.15"/>`,
  mid: `<path d="M-30 250V230Q200 218 430 230V250Z" fill="#3A3448"/>`,
  near: ordinary(k, { x: 110, y: 240, s: 1.5, pose: sad, face: 'sad', rim: '#BFD4F0' }),
  fx: '',
  focus: [40, 40, 330, 240],
});

// ---- Day 16: Sampati ------------------------------------------------------------
const sampatiCliff = (k: Kit) =>
  cliff(k.d, 161, [[150, 250], [200, 120], [250, 60], [320, 50], [380, 70], [430, 110]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' });

const d16climb: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 80, 150, 26, { face: false, halo: 1.4 }),
  far: ocean(k.d, 162, 200, { rows: 2 }),
  mid: sampatiCliff(k),
  near: vulture(k.d, 330, 56, 0.9) + ordinary(k, { x: 236, y: 120, s: 1.0, pose: 'climb', face: 'fierce', rim: '#FFD08A' }) + vanara(k.d, 'angada', { x: 190, y: 190, s: 0.8, pose: 'climb' }),
  fx: '',
  focus: [150, -10, 400, 220],
});

const d16speak: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070'),
  far: ocean(k.d, 163, 200, { rows: 3, glint: '#FFF2C0' }) + `<path d="M30 196l12 -14l8 6l12 -10l8 18z" fill="#7A6A8A" opacity="0.8"/>` + glow(k.d, 50, 190, 30, '#FFC45A', 0.4),
  mid: sampatiCliff(k),
  near: vulture(k.d, 270, 60, 1.3) + ordinary(k, { x: 340, y: 62, s: 0.85, pose: { ...POSES.gaze, fa: [100, 110] }, facing: -1, face: 'wonder' }) + `<path d="M260 60Q160 100 60 180" fill="none" stroke="#FFF2C0" stroke-width="2" stroke-dasharray="3 6"/>`,
  fx: motes(k.d, 164, 8, 40, 100, 300, 200),
  focus: [110, 0, 390, 200],
});

const d16hope: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 210) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 200, 190, 44, { halo: 1.8, face: false }) + lightRays(k.d, 200, 190, 420, 18, Math.PI, Math.PI * 2, '#FFE38A', 0.35),
  far: ocean(k.d, 165, 196, { rows: 2, glint: '#FFF2C0' }),
  mid: `<path d="M-30 250V222Q200 206 430 222V250Z" fill="#D9B47A"/>`,
  near: vanara(k.d, 'angada', { x: 110, y: 240, s: 1.2, pose: 'raise', face: 'joy' }) + ordinary(k, { x: 200, y: 240, s: 1.25, pose: { ...POSES.stand, head: -10 }, face: 'smile', rim: '#FFE0A0' }) + vanara(k.d, 'vanara', { x: 290, y: 240, s: 1.1, pose: 'raise', facing: -1, face: 'joy' }),
  fx: motes(k.d, 166, 16, 60, 60, 340, 220),
  focus: [50, 60, 350, 240],
});

// ---- Day 17 post1: the waves go on forever ------------------------------------
const d17waves: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 200) + upperClouds(k),
  far: ocean(k.d, 171, 150, { rows: 5, glint: '#FFF2C0' }) + haze(k.d, 150, 30, '#E8F0F8', 0.7),
  mid: `<path d="M-30 250V226Q200 214 430 226V250Z" fill="#D9B47A"/>`,
  near: vanara(k.d, 'hanuman', { build: 'lean', x: 300, y: 236, s: 1.2, pose: { ...POSES.sit, head: 10 }, facing: -1, face: 'sad', rim: '#FFF2C0' }),
  fx: birds(172, 3, 120, 100, 60),
  focus: [140, 60, 400, 236],
});

// ---- Day 19: the great leap -------------------------------------------------------
const d19vast: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 240) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 330, 190, 34, { halo: 1.6 }),
  far: ocean(k.d, 191, 206, { rows: 2, glint: '#FFF2C0' }),
  mid: mountains(k.d, 192, 250, [{ x: 200, h: 60, w: 380 }], { fill: '#5A5A7A', stripe: '#8A8AA8' }) + army(k, 236, 9, 0.16, 193),
  near: veera(k, { x: 200, y: 200, s: 2.6, pose: 'vast', mace: true, maceAngle: 8, face: 'fierce', rim: '#FFE0A0' }),
  fx: motes(k.d, 194, 14, 0, 0, 400, 220),
  focus: [80, -100, 320, 220],
});

const d19memory: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 240) + upperStars(k),
  far: `<g opacity="0.5">${vanara(k.d, 'jambavan', { x: 110, y: 160, s: 1.6, pose: 'speak' })}</g>` + `<g opacity="0.4">${vanara(k.d, 'child', { x: 300, y: 120, s: 1.0, pose: 'leap', rot: -10 })}</g>` + glow(k.d, 300, 110, 50, '#FFE38A', 0.5),
  mid: ground(236, '#3A3A5A', 195),
  near: veera(k, { x: 200, y: 246, s: 1.7, pose: { ...POSES.stand, head: -6 }, face: 'closed', aura: 'strong', mace: true, maceAngle: -64, rim: '#FFF2C0' }),
  fx: motes(k.d, 196, 20, 40, 0, 360, 220),
  focus: [60, -20, 340, 246],
});

const d19crouch: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070'),
  far: ocean(k.d, 197, 206, { rows: 2, glint: '#FFF2C0' }),
  mid: cliff(k.d, 198, [[-30, 236], [100, 226], [300, 230], [430, 240]], k.bot + 20, { fill: '#6A5A6A', lump: '#8A7A8A' }) + debris(198, 200, 226, 140, 14, '#6A5A6A'),
  near: dust(k.d, 199, 200, 236, 260, '#E8C898', 0.6) + veera(k, { x: 200, y: 232, s: 2.0, pose: { ...POSES.crouch, fa: [-30, -50], ba: [-40, -60] }, face: 'fierce', rim: '#FFE0A0' }) + speedLines(199, 200, 160, 0, 1, 80, 120, 10, '#FFF2C0'),
  fx: '',
  focus: [80, 40, 320, 236],
});

const d19golden: SceneFn = (k) => ({
  sky: sky(k.d, 'morning', k.top, k.bot, 120) + upperClouds(k),
  far: ocean(k.d, 200, 120, { rows: 6, glint: '#FFF2C0' }),
  mid: glow(k.d, 220, 210, 120, '#FFD36A', 0.6, anim('hl-breathe', 3)) + `<path d="M180 240Q220 190 260 240Z" fill="${C.gold}" opacity="0.7"/>`,
  near: speedLines(201, 120, 40, -1, 0, 120, 30, 8) + veera(k, { x: 140, y: 40, s: 0.8, pose: 'fly', mace: true, face: 'fierce' }),
  fx: '',
  focus: [40, 0, 360, 240],
});

// ---- Day 22: Simhika -----------------------------------------------------------
const deep = (k: Kit) => sky(k.d, 'night', k.top, k.bot, 200) + upperStars(k) + moon(k.d, 320, 50, 18);

const d22drag: SceneFn = (k) => ({
  sky: deep(k),
  far: ocean(k.d, 221, 170, { rows: 3, light: '#2A3A6A', mid: '#1A2A5A' }),
  mid: simhika(k.d, 200, 250, 0.9) + `<path d="M200 200Q210 140 200 90" fill="none" stroke="#3A1A4A" stroke-width="6" opacity="0.7" ${anim('hl-sway', 2)}/>`,
  near: veera(k, { x: 200, y: 70, s: 1.0, pose: { ...POSES.fly, fa: [150, 170] }, face: 'hurt', mace: true, rim: '#BFD4F0' }) + speedLines(222, 200, 90, 0, 1, 40, 60, 8, '#8A6AA8'),
  fx: '',
  focus: [60, 0, 340, 250],
});

const d22tear: SceneFn = (k) => ({
  sky: deep(k),
  far: ocean(k.d, 223, 180, { rows: 3, light: '#2A3A6A', mid: '#1A2A5A' }),
  mid: simhika(k.d, 210, 260, 0.8) + impact(k.d, 200, 150, 30, '#FFF6D0') + debris(224, 200, 150, 120, 18, '#6A4A8A'),
  near: veera(k, { x: 200, y: 130, s: 2.1, pose: 'vast', mace: true, maceAngle: 8, face: 'snarl', aura: 'strong', rim: '#FFF6D0' }),
  fx: '',
  focus: [80, -60, 320, 200],
});

const d22shine: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 200) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 300, 186, 34, { halo: 1.8, face: false }),
  far: ocean(k.d, 225, 190, { rows: 4, glint: '#FFF2C0' }) + lightRays(k.d, 300, 186, 400, 14, Math.PI, Math.PI * 2, '#FFE38A', 0.3),
  mid: `<ellipse cx="160" cy="214" rx="40" ry="5" fill="#1A2A5A" opacity="0.5"/>`,
  near: veera(k, { x: 160, y: 100, s: 1.2, pose: 'fly', mace: true, face: 'smile', rim: '#FFE0A0' }),
  fx: birds(226, 4, 260, 120, 60, C.cream),
  focus: [40, 20, 360, 220],
});

// ---- Day 24: the search through Lanka at night -----------------------------------
const lankaNight = (k: Kit) => sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(241, 30, 0, 0, 400, 120) + moon(k.d, 320, 50, 20) + skyBanks(k, 245, 320);

const d24roofs: SceneFn = (k) => ({
  sky: lankaNight(k),
  far: lanka(k.d, 243, 190, { night: true, scale: 0.8 }),
  mid: `<path d="M-30 250V170L60 150L140 170L220 140L300 168L430 150V250Z" fill="${k.d.vgrad([[0, '#8A6A2A'], [1, '#2A1E12']], 140, 250)}"/>`,
  near: veera(k, { x: 220, y: 142, s: 0.9, pose: { ...POSES.crouch, head: 0 }, aura: false, face: 'calm', rim: '#BFD4F0' }) + glow(k.d, 220, 120, 30, '#BFD4F0', 0.3),
  fx: fireflies(k.d, 244, 10, 0, 120, 400, 230, '#FFC45A'),
  focus: [120, 40, 320, 200],
});

const d24queen: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${k.d.vgrad([[0, '#1A0E14'], [1, '#4A2418']], k.top, 240)}"/>`,
  far: glow(k.d, 200, 170, 160, '#FFB060', 0.35) + lamp(k.d, 80, 200, 1.2) + lamp(k.d, 320, 200, 1.2),
  mid: `<path d="M60 220h280v-20q-140 -18 -280 0z" fill="${C.gold}"/><path d="M60 220h280v12h-280z" fill="#5A1A1A"/>`,
  near:
    noble(k.d, 'rakshasi', { x: 220, y: 212, s: 1.5, pose: 'lie', face: 'closed', rim: '#FFC880' }) +
    veera(k, { x: 340, y: 150, s: 0.85, pose: 'crouch', aura: false, facing: -1, face: 'wonder', rim: '#FFC880' }),
  fx: '',
  focus: [110, 90, 380, 236],
});

const d24on: SceneFn = (k) => ({
  sky: lankaNight(k),
  far: lanka(k.d, 245, 170, { night: true, scale: 0.9 }),
  mid: lanka(k.d, 246, 236, { night: true, scale: 1.4 }),
  near: speedLines(247, 240, 120, -1, 0, 60, 20, 6, '#BFD4F0') + veera(k, { x: 200, y: 120, s: 0.6, pose: 'leap', aura: false, rim: '#BFD4F0' }),
  fx: fireflies(k.d, 248, 10, 0, 120, 400, 230, '#FFC45A'),
  focus: [60, 20, 340, 236],
});

// ---- Day 28: Sushena, the turn north, the wind -------------------------------------
const d28sushena: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(281, 30, 0, 0, 400, 140),
  far: herbMountain(k.d, 300, 90, 0.5, 8) + `<g opacity="0.6">${glow(k.d, 300, 90, 60, '#C8F08A', 0.4)}</g>`,
  mid: ground(226, '#22201E', 282) + glow(k.d, 160, 210, 70, '#FF9A3A', 0.35) + lamp(k.d, 160, 228, 1.2),
  near: noble(k.d, 'sushena', { x: 110, y: 240, s: 1.5, pose: { ...POSES.speak, fa: [120, 160] }, rim: '#FFB060' }) + veera(k, { x: 250, y: 240, s: 1.4, pose: 'namaste', facing: -1, face: 'fierce', rim: '#FFB060' }),
  fx: '',
  focus: [40, 40, 340, 240],
});

const d28wind: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 230) + upperStars(k) + stars(283, 40, 0, 0, 400, 160) + moon(k.d, 80, 60, 16, true),
  far: mountains(k.d, 284, 230, [{ x: 100, h: 60, w: 220 }, { x: 330, h: 90, w: 240 }], { fill: '#1E2A44', stripe: '#3A4A6A' }),
  mid: cloud(k.d, rng(285), 40, 150, 150, 30, { fill: '#3A4E78', shade: '#1F2E50', drift: 14 }) + windCurl(120, 100, 12, '#BFD4F0', 2.4) + windCurl(300, 160, 10, '#BFD4F0', 2.4),
  near: speedLines(286, 220, 90, -1, 0.3, 160, 90, 18, '#BFD4F0') + veera(k, { x: 220, y: 80, s: 1.4, pose: 'soar', rot: -30, mace: true, face: 'fierce', fury: 0.75, rim: '#BFD4F0' }),
  fx: '',
  focus: [60, -40, 360, 200],
});

export const MORE_LINES: Record<string, SceneFn> = {
  '8pre0': d8meet,
  '8post0': d8vow,
  '8post1': d8ornaments,
  '9pre1': d9climb,
  '9post0': d9arrow,
  '9post1': d9throne,
  '10pre0': d10mist,
  '10post0': d10gather,
  '10post1': d10rama,
  '11pre1': d11forest,
  '11post0': d11search,
  '11post1': d11night,
  '12pre1': d12scan,
  '12post0': d12mouth,
  '12post1': d12glimmer,
  '13pre0': d13enter,
  '13pre1': d13gold,
  '13post1': d13sea,
  '14pre1': d14dark,
  '14post0': d14wrath,
  '14post1': d14silence,
  '15pre1': d15fast,
  '15post0': d15waves,
  '16pre1': d16climb,
  '16post0': d16speak,
  '16post1': d16hope,
  '17post1': d17waves,
  '19pre0': d19vast,
  '19pre1': d19memory,
  '19pre2': d19crouch,
  '19post1': d19golden,
  '22pre1': d22drag,
  '22post0': d22tear,
  '22post1': d22shine,
  '24pre1': d24roofs,
  '24post0': d24queen,
  '24post1': d24on,
  '28pre1': d28sushena,
  '28post1': d28wind,
};
