// ACT 2 — The Forgotten One (Days 5–10). Days 5–7 have per-line panels.
import { altar, fort, lamp } from './arch';
import { seal } from './beasts';
import { anim, C, glow, rng } from './core';
import { noble, POSES, vanara, type Pose } from './figures';
import { cliff, grass, ground, hills, ledge, mountains, tree } from './land';
import { birds, cloud, lightRays, mist, motes, sky, stars, sun } from './sky';
import { boulders, haze } from './atmos';
import { upperClouds, upperStars, type Kit, type SceneFn } from './stage';

const blessing: Pose = { ...POSES.archer, fa: [78, 160] };
const point: Pose = { ...POSES.stand, fa: [100, 96], head: -4 };

const rishyamukha = (k: Kit, base = 236) =>
  cliff(k.d, 51, [[150, base], [180, 150], [220, 104], [262, 86], [306, 92], [344, 120], [380, 168], [420, base]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62', size: 24 });

const valley = (k: Kit, y = 200) =>
  hills(k.d, 52, y, 22, '#5E8F3E', { w: 2 }) + ground(y + 14, k.d.dots('#4E7E36', '#3E6E2E', 9, 1.2), 3) + tree(k.d, 53, 40, y + 16, 0.6, 'mango') + tree(k.d, 54, 110, y + 18, 0.5, 'kadamba');

// ---- Day 5 ----------------------------------------------------------------
const d5hill: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k) + sun(k.d, 70, 54, 20, { face: false, halo: 0.8 }),
  far: mountains(k.d, 55, 206, [{ x: 60, h: 50, w: 160 }, { x: 170, h: 40, w: 140 }], { fill: '#7A93A8', stripe: '#9AB3C8', w: 2 }) + boulders(k.d, 56, 90, 206, 150, 60, '#A8907A', '#7A6450') + haze(k.d, 206, 40, '#DCE6EE', 0.6) + cloud(k.d, rng(5), 20, 120, 110, 30, { drift: 24 }),
  mid: valley(k) + rishyamukha(k) + `<path d="M276 150q14 -18 28 0v30h-28z" fill="${C.ink}"/>` + tree(k.d, 56, 330, 104, 0.55, 'ashoka'),
  near: vanara(k.d, 'hanuman', { dull: true, x: 262, y: 90, s: 0.85, pose: 'stand', facing: -1 }),
  fx: birds(6, 4, 160, 70, 50) + mist(200, 214, 500, 20, C.cream, 0.4, 26),
});

const d5exile: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 240) + upperStars(k) + sun(k.d, 320, 180, 28, { face: false, halo: 1 }),
  far: mountains(k.d, 57, 200, [{ x: 330, h: 60, w: 200 }, { x: 80, h: 44, w: 180 }], { fill: '#5A3460', stripe: '#8A4A72', w: 2 }),
  mid: ground(214, '#6A4A32', 4) + tree(k.d, 58, 108, 214, 1.25, 'banyan') + ledge(80, 186, 70, 30),
  near:
    vanara(k.d, 'sugriva', { x: 116, y: 188, s: 0.95, pose: 'sit' }) +
    vanara(k.d, 'hanuman', { dull: true, x: 236, y: 226, s: 1.0, pose: 'namaste', facing: -1 }) +
    lamp(k.d, 176, 222, 0.9),
  fx: glow(k.d, 320, 180, 160, '#F2B24A', 0.2),
});

const d5climb: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k),
  far: mountains(k.d, 59, 220, [{ x: 330, h: 80, w: 200 }], { fill: '#7A93A8', stripe: '#9AB3C8', w: 2 }),
  mid: cliff(k.d, 60, [[-30, 40], [60, 20], [140, 30], [200, 60], [240, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62', size: 24 }),
  near:
    vanara(k.d, 'hanuman', { dull: true, x: 200, y: 150, s: 0.95, pose: 'climb', facing: -1 }) +
    `<g ${anim('hl-bob', 1.2)}><path d="M250 120l8 -4l6 6l-4 8l-9 -2z" fill="#A88A62" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/></g><path d="M270 150l6 -3l4 5l-3 5l-6 -2z" fill="#A88A62" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/>`,
  fx: birds(9, 3, 320, 60, 40),
});

const d5watch: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k),
  far: mountains(k.d, 61, 190, [{ x: 300, h: 50, w: 200 }, { x: 140, h: 36, w: 170 }], { fill: '#7A93A8', stripe: '#9AB3C8', w: 2 }) + boulders(k.d, 66, 200, 200, 120, 44, '#A8907A', '#7A6450') + haze(k.d, 200, 36, '#DCE6EE', 0.6),
  mid:
    hills(k.d, 62, 206, 14, '#5E8F3E', { w: 2 }) +
    tree(k.d, 63, 240, 208, 0.55, 'banyan') +
    tree(k.d, 64, 360, 210, 0.6, 'mango') +
    noble(k.d, 'rama', { x: 300, y: 214, s: 0.32, pose: 'walk' }) +
    noble(k.d, 'lakshmana', { x: 318, y: 214, s: 0.3, pose: 'walk' }),
  near: cliff(k.d, 65, [[-30, 150], [40, 140], [100, 146], [130, 170], [140, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62' }) + vanara(k.d, 'hanuman', { dull: true, x: 92, y: 146, s: 0.8, pose: point }) + vanara(k.d, 'sugriva', { x: 44, y: 142, s: 0.75, pose: 'crouch' }),
  fx: '',
});

const d5fear: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 12, 0, 0, 400, 80),
  far: rishyamukha(k, 250),
  mid: mist(200, 230, 600, 40, '#B8452E', 0.25),
  near: vanara(k.d, 'sugriva', { x: 140, y: 226, s: 1.15, pose: point }) + vanara(k.d, 'hanuman', { dull: true, x: 282, y: 226, s: 1.15, pose: 'stand', facing: -1 }),
  fx: '',
});

// ---- Day 6 ----------------------------------------------------------------
const forest = (k: Kit) =>
  tree(k.d, 71, 20, 200, 1.4, 'ashoka', { dark: true }) +
  tree(k.d, 72, 380, 200, 1.5, 'ashoka', { dark: true }) +
  tree(k.d, 73, 100, 196, 0.9, 'banyan', { dark: true }) +
  tree(k.d, 74, 310, 196, 0.85, 'banyan', { dark: true });

const d6archers: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k) + lightRays(k.d, 230, -30, 300, 7, 1.3, 2.1, '#FFF2C0', 0.35),
  far: hills(k.d, 75, 186, 20, '#3E6E44', { w: 2 }) + forest(k),
  mid: ground(210, k.d.dots('#4E7E36', '#3E6E2E', 9, 1.2), 6) + `<path d="M150 250Q190 226 200 210Q214 226 270 250Z" fill="#C8A86A" opacity="0.7"/>`,
  near: noble(k.d, 'rama', { x: 184, y: 222, s: 1.0, pose: 'archer' }) + noble(k.d, 'lakshmana', { x: 232, y: 226, s: 0.95, pose: 'archer' }) + grass(76, -10, 410, 236),
  fx: motes(k.d, 7, 10, 120, 60, 300, 200, '#FFF2C0'),
});

const d6disguise: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k),
  far: hills(k.d, 77, 190, 16, '#5E8F3E', { w: 2 }) + tree(k.d, 78, 340, 196, 0.6, 'banyan', { dark: true }),
  mid: cliff(k.d, 79, [[-30, 90], [60, 84], [120, 120], [180, 170], [240, 214], [300, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62', size: 22 }),
  near:
    `<g>${vanara(k.d, 'scholar', { x: 150, y: 150, s: 1.15, pose: 'walk' })}</g>` +
    `<path d="M176 156L184 66" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="2.35" stroke-linecap="round"/><path d="M176 156L184 66" stroke="#8A5A32" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M132 120q-12 4 -16 16q6 -6 12 -6" fill="none" stroke="#D98A4A" stroke-width="3" stroke-linecap="round" opacity="0.8"/>`,
  fx: '',
});

const d6meet: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k) + lightRays(k.d, 270, -30, 300, 6, 1.4, 2.0, '#FFF2C0', 0.3),
  far: hills(k.d, 80, 186, 20, '#3E6E44', { w: 2 }) + forest(k),
  mid: ground(212, k.d.dots('#4E7E36', '#3E6E2E', 9, 1.2), 7),
  near:
    vanara(k.d, 'scholar', { x: 110, y: 226, s: 1.05, pose: 'namaste' }) +
    noble(k.d, 'rama', { x: 260, y: 226, s: 1.0, pose: 'archer', facing: -1 }) +
    noble(k.d, 'lakshmana', { x: 312, y: 228, s: 0.92, pose: 'archer', facing: -1 }),
  fx: '',
});

const d6reveal: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 230) + upperStars(k) + lightRays(k.d, 270, 120, 320, 16, 0, Math.PI * 2, '#FFF2C0', 0.25),
  far: hills(k.d, 81, 196, 20, '#3E6E44', { w: 2 }),
  mid: ground(214, k.d.dots('#4E7E36', '#3E6E2E', 9, 1.2), 8),
  near:
    vanara(k.d, 'hanuman', { dull: true, x: 136, y: 228, s: 1.1, pose: 'kneel' }) +
    noble(k.d, 'rama', { x: 262, y: 228, s: 1.08, pose: 'archer', facing: -1 }) +
    noble(k.d, 'lakshmana', { x: 318, y: 230, s: 0.95, pose: 'archer', facing: -1 }),
  fx: motes(k.d, 8, 12, 120, 60, 340, 220, '#FFF2C0'),
});

const d6praise: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070') + lightRays(k.d, 200, 150, 340, 16, Math.PI, Math.PI * 2, '#FFF2C0', 0.35),
  far: hills(k.d, 82, 200, 20, '#3E6E44', { w: 2 }),
  mid: ground(216, k.d.dots('#4E7E36', '#3E6E2E', 9, 1.2), 9),
  near: vanara(k.d, 'hanuman', { dull: true, x: 150, y: 230, s: 1.1, pose: 'namaste' }) + noble(k.d, 'rama', { x: 252, y: 230, s: 1.1, pose: blessing, facing: -1 }),
  fx: motes(k.d, 9, 14, 120, 60, 320, 220, '#FFF2C0'),
});

// ---- Day 7 ----------------------------------------------------------------
const princes = (k: Kit, x: number, y: number, s: number) =>
  noble(k.d, 'lakshmana', { x: x - 20 * s, y: y - 62 * s, s: 0.5 * s, pose: 'sit' }) + noble(k.d, 'rama', { x: x + 12 * s, y: y - 64 * s, s: 0.52 * s, pose: 'sit' });

const carrying = (k: Kit, x: number, y: number, s: number, pose: 'carry' | 'climb', glowC?: string) => {
  const hn = vanara(k.d, 'hanuman', { dull: true, x, y, s, pose, ...(glowC ? { glow: glowC } : {}) });
  return pose === 'carry' ? hn + princes(k, x, y, s) : princes(k, x + 4 * s, y + 2 * s, s) + hn;
};

const d7carry: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k) + sun(k.d, 330, 50, 20, { face: false }),
  far: mountains(k.d, 83, 200, [{ x: 280, h: 110, w: 200 }, { x: 90, h: 50, w: 170 }], { fill: '#8A6A4A', stripe: '#B89A72', w: 2 }),
  mid: ground(214, '#9A7A4A', 10) + tree(k.d, 84, 50, 214, 0.8, 'banyan'),
  near: carrying(k, 200, 228, 1.15, 'carry') + grass(85, -10, 410, 236, C.deepLeaf, 8),
  fx: '',
});

const d7cliff: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k),
  far: mountains(k.d, 86, 230, [{ x: 330, h: 90, w: 200 }], { fill: '#7A93A8', stripe: '#9AB3C8', w: 2 }),
  mid: cliff(k.d, 87, [[-30, 20], [100, 10], [170, 40], [210, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62', size: 24 }),
  near: vanara(k.d, 'hanuman', { dull: true, x: 212, y: 150, s: 1.0, pose: 'climb', facing: -1 }) + princes(k, 220, 156, 1.0),
  fx: birds(10, 4, 320, 90, 50),
});

const d7seal: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070'),
  far: cliff(k.d, 88, [[-30, 70], [80, 60], [150, 80], [170, 250]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }),
  mid: seal(k.d, 270, 70, 26, 'sun'),
  near: carrying(k, 260, 226, 0.95, 'carry') + `<path d="M170 250V200L400 210V250Z" fill="#7A5A4A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.58"/>`,
  fx: motes(k.d, 10, 10, 220, 40, 330, 200),
});

const d7grow: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 230) + upperStars(k) + lightRays(k.d, 200, 140, 340, 18, 0, Math.PI * 2, '#FFE38A', 0.3),
  far: mountains(k.d, 89, 236, [{ x: 70, h: 70, w: 180 }, { x: 340, h: 80, w: 180 }], { fill: '#6A6BA6', stripe: '#9A9BD0', w: 2 }),
  mid: ground(232, '#7A5A4A', 11),
  near: carrying(k, 200, 236, 1.75, 'carry', '#FFE38A'),
  fx: glow(k.d, 200, 150, 160, '#FFE38A', 0.25, anim('hl-pulse', 2)) + motes(k.d, 12, 16, 60, 40, 340, 230),
});

const d7arrive: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 240) + upperStars(k) + sun(k.d, 226, 196, 26, { face: false }),
  far: mountains(k.d, 90, 200, [{ x: 320, h: 50, w: 200 }], { fill: '#5A3460', stripe: '#8A4A72', w: 2 }),
  mid: ground(214, '#6A4A32', 12) + tree(k.d, 91, 60, 214, 1.1, 'banyan'),
  near:
    vanara(k.d, 'sugriva', { x: 290, y: 228, s: 1.0, pose: 'bow', facing: -1 }) +
    carrying(k, 160, 228, 1.05, 'carry'),
  fx: glow(k.d, 226, 196, 160, '#F2B24A', 0.2),
});

// ---- Days 8–10 (signature scenes) ------------------------------------------
const d8fire: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 150),
  far: hills(k.d, 92, 190, 24, '#1F2E3A', { w: 2 }),
  mid: ground(214, '#2E2420', 13) + glow(k.d, 200, 180, 200, '#FF8A2A', 0.28),
  near:
    noble(k.d, 'rama', { x: 110, y: 232, s: 1.05, pose: 'archer' }) +
    altar(k.d, 200, 232, 1.0) +
    vanara(k.d, 'sugriva', { x: 290, y: 232, s: 1.0, pose: 'namaste', facing: -1 }) +
    vanara(k.d, 'hanuman', { dull: true, x: 340, y: 232, s: 0.85, pose: 'namaste', facing: -1 }) +
    (k.v % 2
      ? ''
      : `<g>${[0, 1, 2, 3, 4].map((i) => glow(k.d, 170 + i * 15, 240, 8, '#FFE38A', 0.8) + `<circle cx="${170 + i * 15}" cy="240" r="3" fill="${C.gold}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.81"/>`).join('')}</g>`),
  fx: motes(k.d, 13, 14, 160, 80, 240, 210, '#FFB040'),
});

const d9fort: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 230) + upperClouds(k) + sun(k.d, 60, 40, 18, { face: false }),
  far: mountains(k.d, 93, 170, [{ x: 70, h: 60, w: 200 }, { x: 330, h: 70, w: 200 }], { fill: '#8A6A4A', stripe: '#B89A72', w: 2 }) + boulders(k.d, 101, 40, 180, 120, 60) + boulders(k.d, 102, 370, 180, 110, 56) + haze(k.d, 180, 40, '#E8D8B8', 0.6),
  mid: fort(k.d, 94, 210, 80) + vanara(k.d, 'vanara', { x: 120, y: 130, s: 0.5, pose: 'stand' }) + vanara(k.d, 'vanara', { x: 280, y: 130, s: 0.5, pose: 'stand', facing: -1 }),
  near: ground(220, '#9A7A4A', 14) + vanara(k.d, 'hanuman', { dull: true, x: 200, y: 214, s: 0.8, pose: 'gaze' }),
  fx: birds(11, 4, 300, 50, 40),
});

const army = (k: Kit, y: number, count: number, s: number, seed: number) => {
  const r = rng(seed);
  const kinds = ['vanara', 'vanara', 'sugriva', 'angada'] as const;
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = -10 + (420 / count) * (i + r() * 0.6);
    out += vanara(k.d, kinds[i % 4]!, { x, y: y + r() * 6, s: s * (0.85 + r() * 0.3), pose: r() < 0.4 ? 'raise' : 'stand', facing: r() < 0.5 ? 1 : -1 });
  }
  return out;
};

const d10army: SceneFn = (k) => ({
  sky: sky(k.d, 'monsoon', k.top, k.bot, 230) + upperClouds(k, '#9CA8B8', '#6F8193') + `<path d="M40 200A170 170 0 0 1 380 200" fill="none" stroke="${C.verm}" stroke-width="5" opacity="0.5"/><path d="M48 200A162 162 0 0 1 372 200" fill="none" stroke="${C.turm}" stroke-width="5" opacity="0.5"/><path d="M56 200A154 154 0 0 1 364 200" fill="none" stroke="${C.leaf}" stroke-width="5" opacity="0.45"/><path d="M64 200A146 146 0 0 1 356 200" fill="none" stroke="${C.indigo}" stroke-width="5" opacity="0.4"/>`,
  far: boulders(k.d, 99, 70, 176, 150, 70, '#9A8A7A', '#6A5A4A') + boulders(k.d, 100, 340, 176, 130, 60, '#9A8A7A', '#6A5A4A') + haze(k.d, 176, 40, '#C8D0D8', 0.6) + hills(k.d, 95, 170, 22, '#4E7E46', { w: 2 }) + army(k, 172, 14, 0.28, 96),
  mid: hills(k.d, 97, 204, 16, '#3E6E3A', { w: 2 }) + army(k, 206, 9, 0.55, 98),
  near: vanara(k.d, 'hanuman', { dull: true, x: 200, y: 240, s: 1.0, pose: 'raise' }),
  fx: '',
});

export const ACT2: Record<string, SceneFn> = {
  '5pre0': d5hill,
  '5pre1': d5exile,
  '5pre2': d5climb,
  '5post0': d5watch,
  '5post1': d5fear,
  '6pre0': d6archers,
  '6pre1': d6disguise,
  '6pre2': d6meet,
  '6post0': d6reveal,
  '6post1': d6praise,
  '7pre0': d7carry,
  '7pre1': d7cliff,
  '7pre2': d7seal,
  '7post0': d7grow,
  '7post1': d7arrive,
  '8': d8fire,
  '9': d9fort,
  '10': d10army,
};

export { army };
