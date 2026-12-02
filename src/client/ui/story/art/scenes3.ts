// ACTS 3–7 (Days 11–30): one signature scene per chapter. `k.v` (0 = pre,
// 1+ = post panels) shifts the moment where it matters.
import { flame, gate, lamp, lanka, tent } from './arch';
import { arrow, herbMountain, ring, serpentCord, simhika, surasa, vulture } from './beasts';
import { anim, C, glow, n, rng } from './core';
import { noble, POSES, vanara, sitaSeated, type Pose } from './figures';
import { cliff, ground, hills, mountains, tree } from './land';
import { birds, cloud, lightRays, moon, motes, sky, stars, sun, windCurl } from './sky';
import { army } from './scenes2';
import { upperClouds, upperStars, type Kit, type SceneFn } from './stage';
import { ocean } from './water';

const walkA: Pose = { ...POSES.walk };
const sad: Pose = { ...POSES.sit, head: 30, fa: [30, 60], ba: [20, 50] };

const d11south: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k) + lightRays(k.d, 200, -30, 300, 6, 1.3, 1.9, '#FFF2C0', 0.3),
  far: mountains(k.d, 111, 180, [{ x: 80, h: 70, w: 200 }, { x: 320, h: 80, w: 220 }], { fill: '#3E6E54', stripe: '#6E9E74', w: 2 }),
  mid:
    tree(k.d, 112, 30, 214, 1.3, 'pine', { dark: true }) +
    tree(k.d, 113, 370, 214, 1.4, 'pine', { dark: true }) +
    tree(k.d, 114, 80, 210, 0.9, 'pine') +
    tree(k.d, 115, 320, 210, 0.95, 'pine') +
    ground(214, k.d.dots('#4E6E36', '#3E5E2E', 9, 1.2), 15) +
    `<path d="M120 250Q190 222 200 214Q216 222 290 250Z" fill="#C8A86A" opacity="0.7"/>`,
  near:
    vanara(k.d, 'jambavan', { x: 150, y: 232, s: 0.95, pose: walkA }) +
    vanara(k.d, 'angada', { x: 205, y: 230, s: 0.92, pose: walkA }) +
    vanara(k.d, 'hanuman', { x: 258, y: 232, s: 0.95, pose: walkA }),
  fx: motes(k.d, 116, 8, 100, 60, 300, 200, '#FFF2C0'),
});

const dunes = (k: Kit, y: number, fill: string, seed: number) => hills(k.d, seed, y, 26, fill, { lumps: 3, w: 2.2 });

const d12desert: SceneFn = (k) => ({
  sky: sky(k.d, 'desert', k.top, k.bot, 220) + upperClouds(k, '#F7DFA0', '#E9B65C') + sun(k.d, 290, 70, 40, { tone: 'red', face: false, halo: 1.5 }),
  far: dunes(k, 176, '#D9A04A', 121) + `<g ${anim('hl-wave', 2.5)}><path d="M-20 168Q60 162 140 168T300 168T460 168M-20 160Q60 154 140 160T300 160T460 160" fill="none" stroke="#FFF2C0" stroke-width="2" opacity="0.5"/></g>`,
  mid: dunes(k, 206, d12sand(k), 122) + tree(k.d, 123, 330, 208, 0.9, 'bare'),
  near: vanara(k.d, 'hanuman', { x: 150, y: 230, s: 1.0, pose: { ...POSES.walk, torso: 18, head: 20 } }) + vanara(k.d, 'angada', { x: 90, y: 232, s: 0.85, pose: { ...POSES.walk, torso: 22, head: 24 } }),
  fx: birds(124, 2, 300, 110, 30, '#6B2C1A'),
});
const d12sand = (k: Kit) => k.d.hatch('#E9C98A', '#D9A95A', 7, 1.4, -20);

const d13cave: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${C.ink}"/>` + stars(131, 50, 0, k.top, 400, 240, C.gold),
  far: `<path d="M-40 250Q-30 60 80 20Q200 -10 320 20Q430 60 440 250Z" fill="${k.d.vgrad([[0, '#5A3A16'], [1, '#2B1A12']], 0, 240)}" stroke="${C.ink}" stroke-width="3"/>` + glow(k.d, 200, 160, 170, '#D9A93B', 0.35),
  mid: ground(214, k.d.dots('#8A6A2A', '#D9A93B', 8, 1.3), 16) + `<path d="M30 214L46 130L62 214ZM330 214L350 120L368 214ZM90 214L100 170L110 214Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="2"/>`,
  near:
    glow(k.d, 200, 200, 90, '#FFE38A', 0.5, anim('hl-breathe', 3)) +
    noble(k.d, 'sage', { x: 250, y: 228, s: 1.0, pose: 'archer', facing: -1 }) +
    lamp(k.d, 230, 168, 1.1) +
    vanara(k.d, 'hanuman', { x: 160, y: 228, s: 0.95, pose: 'namaste' }),
  fx: motes(k.d, 132, 10, 80, 80, 320, 220, '#FFE38A'),
});

const hourglass = (k: Kit, x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${glow(k.d, 0, 0, 60, '#FFE38A', 0.3)}<path d="M-22 -36H22L4 -2V2L22 36H-22L-4 2V-2Z" fill="#F3E3C3" fill-opacity="0.35" stroke="${C.ink}" stroke-width="2.4"/>` +
  `<path d="M-10 -24H10L2 -4H-2Z" fill="${C.turm}" stroke="${C.ink}" stroke-width="1"/><path d="M0 0V32" stroke="${C.turm}" stroke-width="1.6" stroke-dasharray="2 2" ${anim('hl-rain', 1.2)}/><path d="M-16 32Q0 18 16 32Z" fill="${C.turm}" stroke="${C.ink}" stroke-width="1"/>` +
  `<path d="M-28 -40H28M-28 40H28" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/><path d="M-28 -40H28M-28 40H28" stroke="${C.gold}" stroke-width="3.4" stroke-linecap="round"/></g>`;

const d14deadline: SceneFn = (k) => {
  const r = rng(141);
  let rocks = '';
  for (let i = 0; i < 9; i++) {
    const x = 220 + r() * 160;
    const y = 150 + r() * 90;
    rocks += `<g ${anim('hl-bob', 0.9 + r(), r())}><path d="M${n(x)} ${n(y)}l${n(8 + r() * 6)} -3l4 ${n(8 + r() * 4)}l-10 4z" fill="#8A6A4A" stroke="${C.ink}" stroke-width="2"/></g>`;
  }
  return {
    sky: sky(k.d, 'dusk', k.top, k.bot, 230) + upperStars(k) + moon(k.d, 300, 60, 18, true),
    far: mountains(k.d, 142, 196, [{ x: 90, h: 60, w: 200 }, { x: 300, h: 50, w: 200 }], { fill: '#4A2C58', stripe: '#6A3A6A', w: 2 }) + hourglass(k, 110, 90, 1.1),
    mid: cliff(k.d, 143, [[-30, 190], [80, 180], [160, 186], [210, 200], [230, 250]], k.bot + 20, { fill: '#6A4A3A', lump: '#8A6A4A' }) + rocks,
    near: vanara(k.d, 'hanuman', { x: 168, y: 190, s: 0.9, pose: 'stand', facing: 1 }) + vanara(k.d, 'angada', { x: 62, y: 186, s: 0.85, pose: sad }),
    fx: '',
  };
};

const d15shore: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 210) + upperStars(k) + stars(k.seed, 14, 0, 0, 400, 80) + sun(k.d, 300, 186, 24, { face: false, halo: 0.8 }),
  far: ocean(k.d, 151, 192, { rows: 2, light: '#5B4A7A', mid: '#3A3460', deep: '#1A1A3A', foam: '#F2C46A' }),
  mid: cliff(k.d, 152, [[-30, 208], [60, 200], [150, 210], [190, 230], [200, 250]], k.bot + 20, { fill: '#5A4A4A', lump: '#6A5A5A' }),
  near: vanara(k.d, 'angada', { x: 70, y: 200, s: 0.85, pose: sad }) + vanara(k.d, 'hanuman', { x: 130, y: 206, s: 0.85, pose: { ...POSES.sit, head: 14 } }),
  fx: birds(153, 2, 260, 120, 40, '#1A1A3A'),
});

const d16sampati: SceneFn = (k) => ({
  sky: sky(k.d, k.v ? 'sunrise' : 'dusk', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 90, 150, 30, { face: false, halo: 1.4 }),
  far: ocean(k.d, 161, 196, { rows: 2 }),
  mid: cliff(k.d, 162, [[200, 250], [240, 150], [280, 104], [330, 96], [380, 110], [430, 140]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }),
  near: vulture(k.d, 322, 100, 1.05) + vanara(k.d, 'hanuman', { x: 232, y: 164, s: 0.8, pose: 'climb' }),
  fx: motes(k.d, 163, 8, 260, 40, 380, 120, '#FFE38A'),
});

const d17who: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 200) + upperClouds(k) + `<path d="M330 184l10 -10l8 6l10 -8l8 12z" fill="#7A6A8A" opacity="0.6"/>`,
  far: ocean(k.d, 171, 186, { rows: 3, glint: '#FFF2C0' }),
  mid: `<path d="M-30 250V214Q100 200 230 212Q330 222 430 214V250Z" fill="#D9B47A" stroke="${C.ink}" stroke-width="2.6"/>` + army(k, 216, 9, 0.45, 172),
  near: cliff(k.d, 173, [[-30, 200], [50, 190], [110, 196], [130, 230], [136, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62' }) + vanara(k.d, 'hanuman', { x: 70, y: 200, s: 0.85, pose: { ...POSES.sit, head: 18 } }),
  fx: birds(174, 3, 300, 110, 50),
});

const d18remember: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 230) + upperStars(k) + lightRays(k.d, 250, 90, 360, 18, 0, Math.PI * 2, '#FFE38A', 0.3),
  far: mountains(k.d, 181, 240, [{ x: 260, h: 170, w: 260 }], { fill: '#5A6A9A', stripe: '#8A9AC8', snow: C.cream }),
  mid: ground(226, '#5A5A6A', 18),
  near:
    vanara(k.d, 'hanuman', { x: 262, y: 200, s: 1.4, pose: 'raise', glow: '#FFE38A' }) +
    vanara(k.d, 'jambavan', { x: 100, y: 236, s: 1.0, pose: { ...POSES.stand, fa: [110, 150] } }) +
    windCurl(160, 140, 8, C.cream),
  fx: motes(k.d, 182, 18, 140, 40, 380, 230),
});

const d19leap: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 210) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 350, 176, 30),
  far: ocean(k.d, 191, 196, { rows: 3, glint: '#FFF2C0' }),
  mid: cloud(k.d, rng(192), 30, 100, 110, 30, { fill: '#FCE2C0', shade: '#F0B070', drift: 12 }) + `<path d="M-30 250V214Q30 206 70 214L90 250Z" fill="#D9B47A" stroke="${C.ink}" stroke-width="2.4"/>` + army(k, 220, 4, 0.35, 193),
  near:
    `<path d="M60 170Q140 120 200 100" fill="none" stroke="${C.cream}" stroke-width="3" stroke-dasharray="8 10" opacity="0.8"/>` +
    vanara(k.d, 'hanuman', { x: 214, y: 92, s: 1.1, pose: 'fly', mace: true, glow: '#FFE38A' }),
  fx: motes(k.d, 194, 12, 100, 60, 360, 200),
});

const d20mainaka: SceneFn = (k) => ({
  sky: sky(k.d, 'morning', k.top, k.bot, 200) + upperClouds(k),
  far: ocean(k.d, 201, 190, { rows: 3, glint: '#FFF2C0' }),
  mid:
    glow(k.d, 120, 160, 120, '#FFE38A', 0.4, anim('hl-breathe', 4)) +
    mountains(k.d, 202, 214, [{ x: 90, h: 120, w: 150 }, { x: 150, h: 90, w: 120 }, { x: 60, h: 70, w: 110 }], { fill: C.gold, fill2: '#C8922E', stripe: '#FFF2C0', snow: '#FFF2C0', dots: C.verm }) +
    ocean(k.d, 203, 214, { rows: 1 }),
  near: vanara(k.d, 'hanuman', { x: 280, y: 90, s: 1.0, pose: 'fly', mace: true }),
  fx: birds(204, 4, 300, 160, 50, C.cream),
});

const d21surasa: SceneFn = (k) => ({
  sky: sky(k.d, 'storm', k.top, k.bot, 220) + upperClouds(k, '#3A4E78', '#1F2E50', C.night),
  far: ocean(k.d, 211, 196, { rows: 2 }),
  mid: surasa(k.d, 170, 236, 0.78),
  near: vanara(k.d, 'hanuman', { x: 286, y: 60, s: 0.5, pose: 'fly', facing: -1, glow: '#FFF2C0' }) + ocean(k.d, 212, 222, { rows: 1 }),
  fx: '',
});

const d22simhika: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 200) + upperStars(k) + moon(k.d, 320, 50, 18),
  far: ocean(k.d, 221, 150, { rows: 2, light: '#2A3A6A', mid: '#1A2A5A' }),
  mid: simhika(k.d, 210, 226, 0.68) + `<ellipse cx="190" cy="176" rx="34" ry="6" fill="${C.ink}" opacity="0.55"/>`,
  near: vanara(k.d, 'hanuman', { x: 190, y: 62, s: 0.85, pose: 'fly', mace: true }) + ocean(k.d, 222, 226, { rows: 1, light: '#2A3A6A', mid: '#1A2A5A' }),
  fx: '',
});

const d23lankini: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + moon(k.d, 70, 50, 20),
  far: lanka(k.d, 231, 186, { night: true, scale: 0.7 }),
  mid: gate(k.d, 200, 236, 0.95),
  near:
    noble(k.d, 'guard', { x: 250, y: 236, s: 1.25, pose: { ...POSES.stand, fa: [150, 170] }, facing: -1, extra: `<path d="M-40 -130l-6 -40" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/><path d="M-40 -130l-6 -40" stroke="${C.gold}" stroke-width="5" stroke-linecap="round"/>` }) +
    vanara(k.d, 'hanuman', { x: 120, y: 236, s: 0.9, pose: 'crouch', mace: true }),
  fx: '',
});

const d24night: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 120) + moon(k.d, 300, 56, 26),
  far: lanka(k.d, 241, 196, { night: true, scale: 0.8 }),
  mid: lanka(k.d, 242, 236, { night: true, scale: 1.25 }),
  near: vanara(k.d, 'hanuman', { x: 214, y: 92, s: 0.42, pose: 'crouch' }) + glow(k.d, 214, 86, 16, '#BFD4F0', 0.5),
  fx: '',
});

const d25grove: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 20, 0, 0, 400, 100) + moon(k.d, 70, 50, 22),
  far: lanka(k.d, 251, 180, { night: true, scale: 0.6 }),
  mid: ground(210, '#1E3326', 19) + tree(k.d, 252, 230, 214, 1.6, 'ashoka', { dark: true }),
  near:
    sitaSeated(k.d, 180, 228, 0.95, k.v > 0) +
    (k.v > 0 ? '' : ring(k.d, 248, 110, 0.9)) +
    vanara(k.d, 'hanuman', { x: 266, y: 112, s: 0.55, pose: { ...POSES.namaste, fl: [84, 4], bl: [78, 10] }, facing: -1 }),
  fx: motes(k.d, 253, 8, 150, 60, 300, 200, '#FFE38A'),
});

const d26bound: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k),
  far: lanka(k.d, 261, 190, { tone: 'dark', night: true, scale: 0.7 }),
  mid: ground(222, '#3A1E1A', 20) + arrow(120, 60, 60, 30) + arrow(300, 40, 70, 150) + arrow(60, 120, 50, 10),
  near:
    vanara(k.d, 'hanuman', { x: 200, y: 232, s: 1.15, pose: 'bound' }) +
    serpentCord([[170, 190], [230, 200], [170, 210], [232, 218], [172, 226], [236, 170]], 5),
  fx: glow(k.d, 200, 150, 120, '#FF6A3A', 0.18),
});

const d27burn: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k, '#FFB040'),
  far: lanka(k.d, 271, 186, { night: true, burning: true, scale: 0.75 }),
  mid: lanka(k.d, 272, 236, { night: true, burning: k.v > 0, scale: 1.1 }),
  near:
    vanara(k.d, 'hanuman', { x: 200, y: 92, s: 0.95, pose: 'leap', rot: -6 }) +
    flame(k.d, 158, 110, 0.7, { seed: 9 }),
  fx: motes(k.d, 273, 20, 0, 60, 400, 240, '#FF9A3A'),
});

const d28fallen: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 140),
  far: hills(k.d, 281, 196, 18, '#1A2236', { w: 2 }) + tent(70, 198, 0.8, '#5A2A2A') + tent(330, 196, 0.7, '#5A2A2A'),
  mid: ground(216, '#22201E', 21) + `<rect x="120" y="214" width="150" height="10" rx="4" fill="${C.verm}" stroke="${C.ink}" stroke-width="2"/>`,
  near:
    noble(k.d, 'lakshmana', { x: 138, y: 210, s: 1.15, pose: 'lie' }) +
    noble(k.d, 'rama', { x: 262, y: 232, s: 1.25, pose: 'kneelGrieve', facing: -1 }) +
    lamp(k.d, 110, 226, 1.1) +
    (k.v > 0 ? vanara(k.d, 'hanuman', { x: 318, y: 120, s: 0.6, pose: 'soar', rot: -20, mace: true, glow: '#FFE38A' }) : ''),
  fx: '',
});

const d29mountain: SceneFn = (k) => ({
  sky: sky(k.d, 'predawn', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 120) + moon(k.d, 70, 46, 16, true),
  far: mountains(k.d, 291, 220, [{ x: 60, h: 150, w: 200 }, { x: 330, h: 170, w: 220 }, { x: 200, h: 120, w: 180 }], { fill: '#3A4E78', fill2: '#2A3E68', stripe: '#6A7EA8', snow: C.cream }),
  mid: mountains(k.d, 292, 250, [{ x: 120, h: 80, w: 220 }, { x: 320, h: 60, w: 200 }], { fill: '#24345A', stripe: '#4A5A88', snow: '#E8E8F0' }),
  near: herbMountain(k.d, 226, 96, 0.78) + vanara(k.d, 'hanuman', { x: 200, y: 166, s: 1.1, pose: 'lift', mace: true }),
  fx: '',
});

const d30dawn: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 220) + upperClouds(k, '#FCE2C0', '#F0B070') + lightRays(k.d, 200, 190, 380, 18, Math.PI, Math.PI * 2, '#FFE38A', 0.35) + sun(k.d, 200, 190, 52, { halo: 1.6 }),
  far: hills(k.d, 301, 200, 16, '#7A4A3A', { w: 2 }) + tent(60, 204, 0.8) + tent(110, 206, 0.6, C.turm) + tent(300, 204, 0.75) + tent(350, 206, 0.6, C.leaf),
  mid: ground(218, '#5A3A2A', 22) + army(k, 220, 8, 0.4, 302),
  near:
    k.v > 0
      ? noble(k.d, 'rama', { x: 230, y: 236, s: 1.1, pose: POSES.raise, facing: -1 }) + vanara(k.d, 'hanuman', { x: 170, y: 236, s: 1.1, pose: 'namaste' })
      : herbMountain(k.d, 116, 98, 0.6, 8) + vanara(k.d, 'hanuman', { x: 96, y: 160, s: 0.85, pose: 'lift', mace: true }),
  fx: motes(k.d, 303, 16, 0, 40, 400, 220),
});

export const LATER: Record<number, SceneFn> = {
  11: d11south,
  12: d12desert,
  13: d13cave,
  14: d14deadline,
  15: d15shore,
  16: d16sampati,
  17: d17who,
  18: d18remember,
  19: d19leap,
  20: d20mainaka,
  21: d21surasa,
  22: d22simhika,
  23: d23lankini,
  24: d24night,
  25: d25grove,
  26: d26bound,
  27: d27burn,
  28: d28fallen,
  29: d29mountain,
  30: d30dawn,
};

