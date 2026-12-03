// ACTS 3–7 (Days 11–30). Every chapter has a signature scene (`LATER`); the
// big beats get one painting per story line (`LATER_LINES`, keyed like
// '18pre1'). `k.v` (0 = pre, 1+ = post panels) shifts signature moments.
import { gate, lamp, lanka, tent } from './arch';
import { coils, debris, dust, embers, fireflies, haze, impact, shaft, speedLines } from './atmos';
import { arrow, herbMountain, ring, simhika, surasa, vulture } from './beasts';
import { anim, C, glow, n, rng } from './core';
import { fireTongue, noble, POSES, vanara, sitaSeated, type FigOpts, type Pose } from './figures';
import { cliff, ground, hills, mountains, tree } from './land';
import { birds, cloud, lightRays, moon, motes, sky, stars, sun, windCurl } from './sky';
import { army } from './scenes2';
import { upperClouds, upperStars, type Kit, type SceneFn } from './stage';
import { ocean } from './water';

const walkA: Pose = { ...POSES.walk };
const sad: Pose = { ...POSES.sit, head: 30, fa: [30, 60], ba: [20, 50] };

type HO = Omit<FigOpts, 'x' | 'y'> & { x: number; y: number };
/** the forgotten years (Days 11–16): lean, humbled, no aura, no gada */
const ordinary = (k: Kit, o: HO) => vanara(k.d, 'hanuman', { dull: true, ...o });
/** Day 17: lean, but the old light is beginning to gather */
const waking = (k: Kit, o: HO) => vanara(k.d, 'hanuman', { build: 'lean', aura: true, ...o });
/** Day 18 onward: Veera Hanuman — muscled, radiant */
const veera = (k: Kit, o: HO) => vanara(k.d, 'hanuman', { aura: true, ...o });

// ---------------------------------------------------------------------------
// Act 3 — the search (lean, ordinary)

const d11south: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k) + lightRays(k.d, 200, -30, 300, 6, 1.3, 1.9, '#FFF2C0', 0.3),
  far: mountains(k.d, 111, 180, [{ x: 80, h: 70, w: 200 }, { x: 320, h: 80, w: 220 }], { fill: '#3E6E54', stripe: '#6E9E74', w: 2 }) + haze(k.d, 186, 40, '#CFE0C0', 0.6),
  mid:
    tree(k.d, 112, 30, 214, 1.3, 'pine', { dark: true }) +
    tree(k.d, 113, 370, 214, 1.4, 'pine', { dark: true }) +
    tree(k.d, 114, 80, 210, 0.9, 'pine') +
    tree(k.d, 115, 320, 210, 0.95, 'pine') +
    ground(214, k.d.dots('#4E6E36', '#3E5E2E', 9, 1.2), 15) +
    `<path d="M120 250Q190 222 200 214Q216 222 290 250Z" fill="#C8A86A" opacity="0.7"/>`,
  near:
    vanara(k.d, 'jambavan', { x: 132, y: 232, s: 0.82, pose: walkA }) +
    vanara(k.d, 'angada', { x: 196, y: 230, s: 0.8, pose: walkA }) +
    ordinary(k, { x: 258, y: 232, s: 0.82, pose: walkA }),
  fx: motes(k.d, 116, 8, 100, 60, 300, 200, '#FFF2C0'),
});

/** Day 11 pre: Rama gives Hanuman his signet ring for Sita */
const d11ring: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 220) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 200, 196, 40, { face: false, halo: 1.6 }) + lightRays(k.d, 200, 196, 360, 16, Math.PI, Math.PI * 2, '#FFE9A0', 0.3),
  far: mountains(k.d, 117, 200, [{ x: 70, h: 60, w: 190 }, { x: 330, h: 70, w: 200 }], { fill: '#7A5A6A', stripe: '#A87A8A', w: 2 }) + haze(k.d, 204, 40, '#FCE2C0', 0.7) + army(k, 210, 10, 0.3, 118),
  mid: ground(214, '#7A5A3A', 16),
  near:
    noble(k.d, 'rama', { x: 268, y: 234, s: 1.1, pose: { ...POSES.archer, fa: [80, 100] }, facing: -1 }) +
    ordinary(k, { x: 150, y: 234, s: 1.02, pose: { ...POSES.kneel, fa: [70, 120], head: -14 }, face: 'wonder', rim: '#FFE0A0' }) +
    glow(k.d, 214, 166, 22, '#FFF2C0', 0.95, anim('hl-pulse', 2)) +
    `<circle cx="214" cy="166" r="3.6" fill="none" stroke="${C.ink}" stroke-width="3"/><circle cx="214" cy="166" r="3.6" fill="none" stroke="${C.gold}" stroke-width="1.6"/><circle cx="214" cy="162" r="1.5" fill="${C.verm}"/>`,
  fx: motes(k.d, 119, 12, 120, 100, 300, 220),
});

const dunes = (k: Kit, y: number, fill: string, seed: number) => hills(k.d, seed, y, 26, fill, { lumps: 3, w: 2.2 });

const d12desert: SceneFn = (k) => ({
  sky: sky(k.d, 'desert', k.top, k.bot, 220) + upperClouds(k, '#F7DFA0', '#E9B65C') + sun(k.d, 290, 70, 40, { tone: 'red', face: false, halo: 1.5 }),
  far: dunes(k, 176, '#D9A04A', 121) + `<g ${anim('hl-wave', 2.5)}><path d="M-20 168Q60 162 140 168T300 168T460 168M-20 160Q60 154 140 160T300 160T460 160" fill="none" stroke="#FFF2C0" stroke-width="2" opacity="0.5"/></g>`,
  mid: dunes(k, 206, d12sand(k), 122) + tree(k.d, 123, 330, 208, 0.9, 'bare'),
  near: ordinary(k, { x: 160, y: 230, s: 0.92, pose: { ...POSES.walk, torso: 18, head: 20 }, face: 'sad' }) + vanara(k.d, 'angada', { x: 90, y: 232, s: 0.8, pose: { ...POSES.walk, torso: 22, head: 24 } }),
  fx: birds(124, 2, 300, 110, 30, '#6B2C1A'),
});
const d12sand = (k: Kit) => k.d.hatch('#E9C98A', '#D9A95A', 7, 1.4, -20);

const d13cave: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${C.ink}"/>` + stars(131, 50, 0, k.top, 400, 240, C.gold),
  far: `<path d="M-40 250Q-30 60 80 20Q200 -10 320 20Q430 60 440 250Z" fill="${k.d.vgrad([[0, '#5A3A16'], [1, '#2B1A12']], 0, 240)}" stroke="${C.ink}" stroke-width="3"/>` + glow(k.d, 200, 160, 170, '#D9A93B', 0.35),
  mid: ground(214, k.d.dots('#8A6A2A', '#D9A93B', 8, 1.3), 16) + `<path d="M30 214L46 130L62 214ZM330 214L350 120L368 214ZM90 214L100 170L110 214Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="2"/>`,
  near:
    glow(k.d, 200, 200, 90, '#FFE38A', 0.5, anim('hl-breathe', 3)) +
    noble(k.d, 'sage', { x: 250, y: 228, s: 0.95, pose: 'archer', facing: -1 }) +
    lamp(k.d, 230, 168, 1.1) +
    ordinary(k, { x: 160, y: 228, s: 0.92, pose: 'namaste', rim: '#FFD27A' }),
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
    far: mountains(k.d, 142, 196, [{ x: 90, h: 60, w: 200 }, { x: 300, h: 50, w: 200 }], { fill: '#4A2C58', stripe: '#6A3A6A', w: 2 }) + haze(k.d, 196, 40, '#8A4A6A', 0.5) + hourglass(k, 110, 90, 1.1),
    mid: cliff(k.d, 143, [[-30, 190], [80, 180], [160, 186], [210, 200], [230, 250]], k.bot + 20, { fill: '#6A4A3A', lump: '#8A6A4A' }) + rocks,
    near: ordinary(k, { x: 168, y: 190, s: 0.82, pose: 'stand', face: 'sad' }) + vanara(k.d, 'angada', { x: 62, y: 186, s: 0.76, pose: sad }),
    fx: '',
  };
};

const d15shore: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 210) + upperStars(k) + stars(k.seed, 14, 0, 0, 400, 80) + sun(k.d, 300, 186, 24, { face: false, halo: 0.8 }),
  far: ocean(k.d, 151, 192, { rows: 2, light: '#5B4A7A', mid: '#3A3460', deep: '#1A1A3A', foam: '#F2C46A' }) + haze(k.d, 192, 30, '#B87A8A', 0.5),
  mid: cliff(k.d, 152, [[-30, 208], [60, 200], [150, 210], [190, 230], [200, 250]], k.bot + 20, { fill: '#5A4A4A', lump: '#6A5A5A' }),
  near: vanara(k.d, 'angada', { x: 70, y: 200, s: 0.78, pose: sad }) + ordinary(k, { x: 132, y: 206, s: 0.8, pose: { ...POSES.sit, head: 14 }, face: 'sad' }),
  fx: birds(153, 2, 260, 120, 40, '#1A1A3A'),
});

const d16sampati: SceneFn = (k) => ({
  sky: sky(k.d, k.v ? 'sunrise' : 'dusk', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 90, 150, 30, { face: false, halo: 1.4 }),
  far: ocean(k.d, 161, 196, { rows: 2 }) + haze(k.d, 196, 30, '#FCE2C0', 0.5),
  mid: cliff(k.d, 162, [[200, 250], [240, 150], [280, 104], [330, 96], [380, 110], [430, 140]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }),
  near: vulture(k.d, 322, 100, 1.05) + ordinary(k, { x: 232, y: 164, s: 0.72, pose: 'climb' }),
  fx: motes(k.d, 163, 8, 260, 40, 380, 120, '#FFE38A'),
});

// ---------------------------------------------------------------------------
// Act 4 — remembering

const shore = (_k: Kit) => `<path d="M-30 250V214Q100 200 230 212Q330 222 430 214V250Z" fill="#D9B47A" stroke="${C.ink}" stroke-width="2.6"/>`;
const lankaSpeck = `<path d="M330 184l10 -10l8 6l10 -8l8 12z" fill="#7A6A8A" opacity="0.6"/>`;

const d17who: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 200) + upperClouds(k) + lankaSpeck,
  far: ocean(k.d, 171, 186, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 186, 30, '#E8F0F8', 0.7),
  mid: shore(k) + army(k, 216, 9, 0.42, 172),
  near: cliff(k.d, 173, [[-30, 200], [50, 190], [110, 196], [130, 230], [136, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62' }) + waking(k, { x: 74, y: 200, s: 0.8, pose: { ...POSES.sit, head: 18 }, face: 'sad', aura: false }),
  fx: birds(174, 3, 300, 110, 50),
});

const d17boast: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 200) + upperClouds(k) + lankaSpeck,
  far: ocean(k.d, 175, 186, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 186, 30, '#E8F0F8', 0.7),
  mid: shore(k) + army(k, 218, 6, 0.4, 176),
  near:
    vanara(k.d, 'vanara', { x: 226, y: 150, s: 0.9, pose: 'leap', rot: -10, face: 'joy' }) +
    speedLines(177, 196, 168, -1, 0.5, 50, 30, 6) +
    vanara(k.d, 'angada', { x: 140, y: 232, s: 0.88, pose: 'raise' }) +
    waking(k, { x: 340, y: 232, s: 0.86, pose: { ...POSES.sit, head: 18 }, facing: -1, face: 'sad', aura: false }),
  fx: '',
});

/** Day 17 post: silent and "ordinary" — but Jambavan looks at him, and the light has found him */
const d17silent: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 210) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 330, 196, 28, { face: false, halo: 1.2 }),
  far: ocean(k.d, 178, 196, { rows: 2, glint: '#FFF2C0' }) + haze(k.d, 196, 30, '#FCE2C0', 0.6),
  mid: shore(k) + shaft(k.d, 330, 196, 180, 236, 6, 40, '#FFE6A0', 0.35),
  near: vanara(k.d, 'jambavan', { x: 70, y: 236, s: 0.95, pose: { ...POSES.stand, head: 6 } }) + waking(k, { x: 200, y: 236, s: 1.08, pose: { ...POSES.sit, head: 16 }, face: 'sad', rim: '#FFE0A0' }),
  fx: motes(k.d, 179, 10, 140, 120, 300, 230),
});

const mahendra = (k: Kit) =>
  mountains(k.d, 181, 250, [{ x: 220, h: 150, w: 300 }], { fill: '#5A6A9A', stripe: '#8A9AC8', snow: C.cream }) + haze(k.d, 250, 50, '#FFE9B0', 0.5);

/** Day 18 pre0: "Son of the Wind, why are you silent?" — lamplit, intimate */
const d18ask: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 220) + upperStars(k) + stars(k.seed, 20, 0, 0, 400, 90),
  far: mahendra(k),
  mid: ground(226, '#4A3A44', 18) + glow(k.d, 190, 200, 120, '#FFB060', 0.4),
  near:
    vanara(k.d, 'jambavan', { x: 104, y: 238, s: 1.1, pose: 'speak', rim: '#FFC880' }) +
    lamp(k.d, 176, 236, 1.2) +
    waking(k, { x: 270, y: 238, s: 1.15, pose: { ...POSES.sit, head: 6 }, facing: -1, face: 'wonder', rim: '#FFD08A' }),
  fx: motes(k.d, 183, 10, 140, 120, 320, 230, '#FFC870'),
});

/** Day 18 pre1: "Remember who you are" — the transformation; the gada returns in a burst of light */
const d18remember: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 230) + upperStars(k) + lightRays(k.d, 230, 110, 520, 26, 0, Math.PI * 2, '#FFE38A', 0.42),
  far: mahendra(k),
  mid: ground(236, '#5A5A6A', 18) + glow(k.d, 230, 120, 200, '#FFF2C0', 0.55, anim('hl-pulse', 2.4)),
  near:
    vanara(k.d, 'jambavan', { x: 70, y: 246, s: 0.9, pose: { ...POSES.raise, fa: [120, 150] } }) +
    veera(k, { x: 232, y: 244, s: 1.75, pose: { ...POSES.raise, fa: [170, 178], ba: [60, 100] }, aura: 'strong', mace: true, maceAngle: 0, face: 'fierce', rim: '#FFF6D0' }) +
    impact(k.d, 266, 42, 26, '#FFF6D0') +
    windCurl(150, 150, 8, C.cream),
  fx: motes(k.d, 182, 24, 100, 0, 380, 230) + speedLines(184, 230, 140, 0, -1, 120, 220, 14, '#FFF6D0'),
});

/** Day 18 pre2: strength stirs — Veera Hanuman, low hero shot */
const d18rise: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 240) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 300, 210, 46, { halo: 1.6 }) + lightRays(k.d, 300, 210, 460, 18, Math.PI, Math.PI * 2, '#FFE9A0', 0.3),
  far: ocean(k.d, 185, 214, { rows: 2, glint: '#FFF2C0' }),
  mid: cliff(k.d, 186, [[-30, 250], [60, 236], [200, 232], [330, 240], [430, 250]], k.bot + 20, { fill: '#6A5A6A', lump: '#8A7A8A' }),
  near: veera(k, { x: 190, y: 240, s: 1.95, pose: 'veera', mace: true, maceAngle: -34, face: 'fierce', rim: '#FFE0A0' }) + dust(k.d, 187, 190, 246, 120, '#E8C898', 0.5),
  fx: motes(k.d, 188, 16, 40, 40, 380, 230),
});

/** Day 18 post: grown vast as the mountain; Mahendra bows */
const d18vast: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 230) + upperStars(k) + lightRays(k.d, 200, 60, 460, 20, 0, Math.PI * 2, '#FFE38A', 0.3),
  far: ocean(k.d, 189, 214, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 214, 40, '#E8E0F0', 0.6),
  mid: mountains(k.d, 190, 250, [{ x: 200, h: 70, w: 360 }], { fill: '#4A5A8A', stripe: '#7A8AB8' }) + debris(191, 200, 226, 90, 12, '#6A6A8A') + dust(k.d, 192, 200, 236, 200, '#C8C0D8', 0.5),
  near:
    veera(k, { x: 200, y: 214, s: 2.6, pose: 'vast', mace: true, maceAngle: -50, face: 'fierce' }) +
    army(k, 240, 7, 0.14, 193),
  fx: motes(k.d, 194, 14, 60, 0, 360, 200),
});

const d19leap: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 210) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 350, 176, 30),
  far: ocean(k.d, 191, 196, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 196, 30, '#FCE2C0', 0.6),
  mid: cloud(k.d, rng(192), 30, 100, 110, 30, { fill: '#FCE2C0', shade: '#F0B070', drift: 12 }) + `<path d="M-30 250V214Q30 206 70 214L90 250Z" fill="#D9B47A" stroke="${C.ink}" stroke-width="2.4"/>` + army(k, 220, 4, 0.32, 193),
  near: speedLines(195, 150, 130, -1, 0.5, 90, 70, 12) + veera(k, { x: 220, y: 100, s: 1.15, pose: 'fly', mace: true, face: 'fierce' }),
  fx: motes(k.d, 194, 12, 100, 60, 360, 200),
});

// ---------------------------------------------------------------------------
// Act 5 — the ocean trials (colossal scale)

const mainakaPeak = (k: Kit, x: number, base: number, s: number) =>
  glow(k.d, x, base - 90 * s, 150 * s, '#FFE38A', 0.45, anim('hl-breathe', 4)) +
  mountains(k.d, 202, base, [{ x: x - 30 * s, h: 120 * s, w: 150 * s }, { x: x + 30 * s, h: 90 * s, w: 120 * s }, { x: x - 60 * s, h: 70 * s, w: 110 * s }], { fill: C.gold, fill2: '#C8922E', stripe: '#FFF2C0', snow: '#FFF2C0', dots: C.verm });

const d20 = (line: number): SceneFn => (k) => {
  const bowing = line === 2;
  const onward = line === 4;
  return {
    sky: sky(k.d, 'morning', k.top, k.bot, 200) + upperClouds(k),
    far: ocean(k.d, 201, 190, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 190, 30, '#E8F2F8', 0.6),
    mid: (onward ? mainakaPeak(k, 80, 214, 0.6) : mainakaPeak(k, 130, 220, line === 0 ? 0.75 : 1)) + ocean(k.d, 203, 216, { rows: 1 }) + (line === 0 ? debris(204, 130, 200, 60, 10, '#9AC3D9') : ''),
    near: onward
      ? speedLines(205, 210, 110, -1, 0.3, 90, 60, 10) + veera(k, { x: 280, y: 90, s: 1.1, pose: 'fly', mace: true, face: 'fierce' })
      : bowing
        ? veera(k, { x: 290, y: 236, s: 2.4, pose: { ...POSES.namaste, root: 'feet' }, facing: -1, face: 'calm', mace: false })
        : line === 3
          ? veera(k, { x: 250, y: 90, s: 1.3, pose: { ...POSES.fly, fa: [150, 150] }, facing: -1, mace: true, face: 'smile' })
          : veera(k, { x: 300, y: 70, s: 1.0, pose: 'fly', facing: -1, mace: true }),
    fx: birds(204, 4, 300, 160, 50, C.cream),
  };
};

const surasaSea = (k: Kit) => sky(k.d, 'storm', k.top, k.bot, 220) + upperClouds(k, '#3A4E78', '#1F2E50', C.night);

const d21 = (line: number): SceneFn => (k) => {
  let near: string;
  let mid = surasa(k.d, line === 1 ? 120 : 150, 240, line === 0 ? 0.6 : line === 1 ? 1.15 : 0.92);
  if (line === 0) near = veera(k, { x: 300, y: 70, s: 0.75, pose: 'fly', facing: -1, mace: true });
  else if (line === 1) near = veera(k, { x: 314, y: 244, s: 2.35, pose: 'vast', facing: -1, mace: true, maceAngle: -50, face: 'fierce' }) + speedLines(211, 260, 60, 1, -1, 60, 60, 8);
  else if (line === 2)
    near = glow(k.d, 178, 52, 34, '#FFF6D0', 0.95, anim('hl-pulse', 1.6)) + veera(k, { x: 178, y: 54, s: 0.22, pose: 'fly', facing: -1, face: 'smile' });
  else if (line === 3) near = glow(k.d, 196, 24, 28, '#FFF6D0', 0.9) + veera(k, { x: 200, y: 22, s: 0.24, pose: 'fly', face: 'joy' }) + speedLines(212, 186, 30, -1, 0.4, 30, 16, 5);
  else {
    mid = surasa(k.d, 110, 240, 0.8) + glow(k.d, 120, 60, 80, '#FFF2C0', 0.4);
    near = veera(k, { x: 290, y: 90, s: 1.05, pose: 'fly', mace: true, face: 'smile' });
  }
  return {
    sky: surasaSea(k),
    far: ocean(k.d, 211, 196, { rows: 2 }),
    mid,
    near: near + ocean(k.d, 212, 226, { rows: 1 }),
    fx: line === 1 ? '' : motes(k.d, 213, 8, 100, 20, 300, 160, '#FFF2C0'),
  };
};

const d22simhika: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 200) + upperStars(k) + moon(k.d, 320, 50, 18),
  far: ocean(k.d, 221, 150, { rows: 2, light: '#2A3A6A', mid: '#1A2A5A' }),
  mid: simhika(k.d, 210, 226, 0.68) + `<ellipse cx="190" cy="176" rx="34" ry="6" fill="${C.ink}" opacity="0.55"/>`,
  near: veera(k, { x: 190, y: 62, s: 0.85, pose: 'fly', mace: true, face: 'fierce', rim: '#BFD4F0' }) + ocean(k.d, 222, 226, { rows: 1, light: '#2A3A6A', mid: '#1A2A5A' }),
  fx: '',
});

// ---------------------------------------------------------------------------
// Act 6 — Lanka

const night = (k: Kit, seed: number, mx = 320) => sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(seed, 30, 0, 0, 400, 120) + moon(k.d, mx, 50, 20);

/** Day 23 pre0: Lanka on Trikuta, seen from Mount Lamba */
const d23view: SceneFn = (k) => ({
  sky: night(k, 230, 80),
  far: mountains(k.d, 231, 214, [{ x: 250, h: 110, w: 320 }], { fill: '#2A2E4A', stripe: '#4A4E6A' }) + `<g transform="translate(250 112) scale(0.55) translate(-200 -186)">${lanka(k.d, 232, 186, { night: true, scale: 0.7 })}</g>` + glow(k.d, 250, 100, 120, '#FFC45A', 0.3) + haze(k.d, 214, 40, '#3A4A7A', 0.6),
  mid: ocean(k.d, 233, 214, { rows: 2, light: '#2A3A6A', mid: '#1A2A5A' }),
  near: cliff(k.d, 234, [[-30, 190], [60, 180], [110, 186], [140, 206], [150, 250]], k.bot + 20, { fill: '#3A3440', lump: '#4A4450' }) + veera(k, { x: 76, y: 184, s: 0.9, pose: 'veera', mace: true, maceAngle: -34, face: 'fierce', rim: '#BFD4F0' }),
  fx: '',
});

const lankini = (k: Kit, x: number, y: number, s: number, o: Partial<FigOpts> = {}) =>
  noble(k.d, 'rakshasi', { x, y, s, pose: { ...POSES.stand, fa: [150, 170] }, facing: -1, ...o });

const gateScene = (k: Kit, near: string, fx = '') => ({
  sky: night(k, 235, 70),
  far: lanka(k.d, 231, 186, { night: true, scale: 0.7 }) + haze(k.d, 186, 40, '#2A3A6A', 0.5),
  mid: gate(k.d, 200, 236, 0.95),
  near,
  fx,
});

const d23bar: SceneFn = (k) => gateScene(k, lankini(k, 262, 238, 1.55) + veera(k, { x: 110, y: 238, s: 0.95, pose: 'stand', mace: true, face: 'calm', rim: '#BFD4F0' }));
const d23raise: SceneFn = (k) =>
  gateScene(k, lankini(k, 290, 240, 1.25) + veera(k, { x: 150, y: 250, s: 1.9, pose: { ...POSES.raise, fa: [160, 180], ba: [-30, 20] }, mace: true, maceAngle: -10, face: 'snarl', rim: '#FFC880' }) + speedLines(236, 150, 40, 0, -1, 40, 60, 6));
const d23strike: SceneFn = (k) =>
  gateScene(
    k,
    lankini(k, 300, 196, 1.2, { rot: 70, pose: 'fall' }) +
      impact(k.d, 266, 120, 30) +
      debris(237, 270, 130, 60, 14, '#C8D0E0') +
      veera(k, { x: 176, y: 240, s: 1.55, pose: 'strike', mace: true, maceAngle: 80, face: 'snarl', rim: '#FFC880' }) +
      speedLines(238, 230, 90, 1, 0.6, 50, 50, 8),
    `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="#FFF6D0" opacity="0.12"/>`,
  );
/** Day 23 post1: shrunk small, a tiny figure in the vast sleeping city */
const d23city: SceneFn = (k) => ({
  sky: night(k, 239, 300),
  far: lanka(k.d, 240, 150, { night: true, scale: 0.9 }) + haze(k.d, 160, 40, '#2A3A6A', 0.5),
  mid: lanka(k.d, 241, 236, { night: true, scale: 1.6 }),
  near: glow(k.d, 200, 236, 20, '#FFE6A0', 0.9) + veera(k, { x: 200, y: 246, s: 0.16, pose: 'walk', aura: false }),
  fx: fireflies(k.d, 242, 10, 0, 120, 400, 230, '#FFC45A'),
});

const d24night: SceneFn = (k) => ({
  sky: night(k, 243, 300),
  far: lanka(k.d, 241, 196, { night: true, scale: 0.8 }) + haze(k.d, 196, 40, '#2A3A6A', 0.5),
  mid: lanka(k.d, 242, 236, { night: true, scale: 1.25 }),
  near: veera(k, { x: 214, y: 92, s: 0.3, pose: 'crouch', aura: false, rim: '#BFD4F0' }) + glow(k.d, 214, 86, 16, '#BFD4F0', 0.5),
  fx: '',
});

const grove = (k: Kit) => ({
  sky: night(k, 250, 70),
  far: lanka(k.d, 251, 180, { night: true, scale: 0.6 }) + haze(k.d, 186, 30, '#1E3A3A', 0.6),
  mid: ground(214, '#1E3326', 19) + tree(k.d, 252, 236, 216, 1.6, 'ashoka', { dark: true }) + tree(k.d, 254, 40, 214, 1.1, 'ashoka', { dark: true }),
});

const d25grove: SceneFn = (k) => ({
  ...grove(k),
  near:
    sitaSeated(k.d, 180, 228, 0.95, k.v > 0) +
    (k.v > 0 ? '' : ring(k.d, 248, 110, 0.9)) +
    veera(k, { x: 270, y: 116, s: 0.5, pose: { ...POSES.namaste, fl: [84, 4], bl: [78, 10] }, facing: -1, aura: false }),
  fx: motes(k.d, 253, 8, 150, 60, 300, 200, '#FFE38A') + fireflies(k.d, 255, 12, 0, 100, 400, 220),
});

/** Day 25 post: the ring given; the chudamani received */
const d25gift = (jewel: boolean): SceneFn => (k) => ({
  ...grove(k),
  near:
    sitaSeated(k.d, 150, 234, 1.15, !jewel) +
    veera(k, { x: 268, y: 236, s: 1.18, pose: { ...POSES.kneel, fa: [80, 120] }, facing: -1, face: 'smile', rim: '#FFE6A0' }) +
    (jewel ? glow(k.d, 218, 150, 30, '#BFF0FF', 0.95, anim('hl-pulse', 2)) + `<path d="M218 144l6 6l-6 8l-6 -8z" fill="#E8FAFF" stroke="${C.ink}" stroke-width="1.4"/><circle cx="218" cy="150" r="2" fill="${C.verm}"/>` : ''),
  fx: fireflies(k.d, 256, 14, 0, 100, 400, 220) + motes(k.d, 257, 10, 120, 80, 300, 220, '#FFE38A'),
});

/** shield shattering */
const brokenShield = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 -2A14 14 0 0 1 0 -16L2 -4L-4 2Z" fill="#B8862A" stroke="${C.ink}" stroke-width="1.8"/><path d="M4 -16A14 14 0 0 1 14 4L6 2L8 -6Z" fill="#B8862A" stroke="${C.ink}" stroke-width="1.8" transform="translate(8 -6) rotate(24)"/><path d="M-12 6A14 14 0 0 0 8 12L4 4Z" fill="#B8862A" stroke="${C.ink}" stroke-width="1.8" transform="translate(-6 10) rotate(-30)"/></g>`;

/** Day 26 pre0: the grove torn apart; Jambumali and Akshaya Kumara fall */
const d26battle: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k, '#FFB040'),
  far: lanka(k.d, 260, 180, { night: true, scale: 0.6, tone: 'dark' }) + haze(k.d, 186, 40, '#6A2A2A', 0.6),
  mid:
    ground(222, '#2A1E1A', 20) +
    `<g transform="rotate(-38 110 150)">${tree(k.d, 262, 110, 214, 1.1, 'ashoka', { dark: true, sway: false })}</g>` +
    `<path d="M86 210q-10 10 -24 8M96 214q4 12 -6 22M80 204q-16 0 -22 -10" fill="none" stroke="#5A3A2A" stroke-width="3"/>` +
    dust(k.d, 263, 110, 220, 140, '#A88A6A', 0.6),
  near:
    noble(k.d, 'rakshasa', { x: 300, y: 170, s: 0.95, pose: 'fall', rot: 40 }) +
    brokenShield(300, 120, 1.4) +
    noble(k.d, 'rakshasa', { x: 360, y: 236, s: 1.0, pose: { ...POSES.kneelGrieve }, facing: -1 }) +
    impact(k.d, 284, 140, 24) +
    veera(k, { x: 190, y: 240, s: 1.65, pose: 'strike', mace: true, maceAngle: 70, face: 'snarl', rim: '#FFB070' }) +
    speedLines(264, 250, 110, 1, 0.2, 60, 60, 8) +
    debris(265, 270, 150, 90, 16, '#6A4A3A'),
  fx: embers(k.d, 266, 18, 0, 60, 400, 240),
});

const d26indrajit: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k),
  far: lanka(k.d, 261, 190, { tone: 'dark', night: true, scale: 0.7 }) + haze(k.d, 190, 40, '#5A1A2A', 0.6),
  mid: ground(222, '#3A1E1A', 20),
  near:
    noble(k.d, 'indrajit', { x: 300, y: 236, s: 1.25, pose: 'archer', facing: -1 }) +
    glow(k.d, 250, 140, 30, '#9AD8FF', 0.9, anim('hl-pulse', 1)) +
    arrow(240, 140, 60, 270, '#BFE8FF') +
    speedLines(267, 210, 140, -1, 0, 60, 14, 5, '#BFE8FF') +
    veera(k, { x: 110, y: 236, s: 1.2, pose: 'stand', mace: true, face: 'fierce', aura: false, rim: '#9AD8FF' }),
  fx: embers(k.d, 268, 10, 0, 100, 400, 240),
});

/** Day 26 post0: bound by the brahmastra — calm, out of respect for Brahma */
const d26bound: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k),
  far: lanka(k.d, 261, 190, { tone: 'dark', night: true, scale: 0.7 }),
  mid: ground(222, '#3A1E1A', 20) + arrow(120, 60, 60, 30) + arrow(300, 40, 70, 150) + arrow(60, 120, 50, 10),
  near: veera(k, { x: 200, y: 236, s: 1.45, pose: 'bound', face: 'closed', aura: false, rim: '#9AD8FF' }) + coils(k.d, 200, 236, 150, 30),
  fx: glow(k.d, 200, 150, 120, '#FF6A3A', 0.18),
});

/** Day 26 post1: before Ravana's throne, standing tall */
const throne = (k: Kit) =>
  `<path d="M220 236V120Q290 60 360 120V236Z" fill="${k.d.dots('#B8862A', '#7A5A1A', 8, 1.3)}" stroke="${C.ink}" stroke-width="3"/>` +
  `<path d="M236 236V140Q290 92 344 140V236Z" fill="#5A1A1A" stroke="${C.ink}" stroke-width="2"/>` +
  `<path d="M210 236h160v-40h-160z" fill="${C.gold}" stroke="${C.ink}" stroke-width="2.4"/>`;
const d26court: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${k.d.vgrad([[0, '#1A0E14'], [1, '#4A1E1A']], k.top, 240)}"/>`,
  far: `<g opacity="0.7">${[30, 110, 370].map((x) => `<rect x="${x - 10}" y="20" width="20" height="216" fill="${k.d.dots('#7A5A2A', '#4A3A1A', 7, 1)}" stroke="${C.ink}" stroke-width="2"/>`).join('')}</g>` + glow(k.d, 290, 140, 160, '#FF9A3A', 0.3),
  mid: ground(236, '#3A1A14', 21) + throne(k) + lamp(k.d, 196, 236, 1.2) + lamp(k.d, 384, 236, 1.2),
  near: noble(k.d, 'ravana', { x: 296, y: 200, s: 0.95, pose: 'sit', facing: -1 }) + veera(k, { x: 110, y: 240, s: 1.3, pose: 'bound', face: 'calm', aura: false, rim: '#FFB070' }) + coils(k.d, 110, 240, 130, 24),
  fx: embers(k.d, 269, 8, 180, 160, 400, 240),
});

const d27burn: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k, '#FFB040'),
  far: lanka(k.d, 271, 186, { night: true, burning: true, scale: 0.75 }) + haze(k.d, 186, 40, '#C8341E', 0.45),
  mid: lanka(k.d, 272, 236, { night: true, burning: true, scale: 1.1 }),
  near: speedLines(273, 150, 120, -1, 0.4, 80, 50, 10, '#FFD08A') + veera(k, { x: 220, y: 96, s: 1.15, pose: 'leap', rot: -6, mace: true, face: 'snarl', tailFire: true, rim: '#FFB050' }),
  fx: embers(k.d, 274, 30, 0, 40, 400, 240),
});

/** Day 27 pre0: they set his tail alight in the court */
const d27alight: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${k.d.vgrad([[0, '#1A0E14'], [1, '#5A2418']], k.top, 240)}"/>` + stars(275, 20, 0, k.top, 400, 60, '#FFB040'),
  far: lanka(k.d, 276, 196, { night: true, scale: 0.7, tone: 'dark' }),
  mid: ground(232, '#3A1E14', 22),
  near:
    noble(k.d, 'rakshasa', { x: 60, y: 240, s: 1.05, pose: { ...POSES.archer, fa: [90, 110] }, extra: fireTongue(26, -60, 0.6) }) +
    noble(k.d, 'rakshasa', { x: 350, y: 240, s: 1.0, pose: { ...POSES.archer, fa: [90, 110] }, facing: -1 }) +
    veera(k, { x: 210, y: 242, s: 1.55, pose: { ...POSES.veera, tail: [-120, 30] }, face: 'calm', aura: false, tailFire: true, rim: '#FFB050' }),
  fx: embers(k.d, 277, 18, 60, 60, 340, 240),
});

/** Day 27 pre1: the fire does not burn him — Sita prays in the grove */
const d27pray: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k, '#FFB040'),
  far: lanka(k.d, 278, 200, { night: true, scale: 0.8, tone: 'dark' }) + haze(k.d, 200, 40, '#8A2A1A', 0.5),
  mid: ground(226, '#1E2A1E', 23) + tree(k.d, 279, 70, 230, 1.0, 'ashoka', { dark: true }) + sitaSeated(k.d, 70, 236, 0.75),
  near: veera(k, { x: 250, y: 236, s: 2.1, pose: 'veera', face: 'smile', tailFire: true, rim: '#FFD08A' }),
  fx: embers(k.d, 280, 20, 120, 40, 400, 240),
});

/** Day 27 post1: Sita's grove untouched; he cools his tail in the sea */
const d27sea: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 220) + upperStars(k, '#FFB040'),
  far: lanka(k.d, 281, 180, { night: true, burning: true, scale: 0.6 }) + `<g transform="translate(250 176)">${tree(k.d, 282, 0, 0, 0.6, 'ashoka')}</g>` + glow(k.d, 250, 160, 30, '#BFF0A0', 0.4),
  mid: ocean(k.d, 283, 196, { rows: 3, light: '#6A3A4A', mid: '#3A2A4A', deep: '#1A1A3A', foam: '#FFB070' }),
  near: veera(k, { x: 140, y: 214, s: 1.3, pose: { ...POSES.namaste, tail: [-140, -20] }, face: 'calm', rim: '#FFB070' }) + `<ellipse cx="72" cy="216" rx="24" ry="5" fill="#E8F0FF" opacity="0.7"/>` + `<path d="M60 210q4 -16 0 -26M80 212q4 -12 -2 -22" fill="none" stroke="#E8E0D8" stroke-width="3" opacity="0.5" stroke-linecap="round"/>`,
  fx: embers(k.d, 284, 14, 160, 40, 400, 200),
});

// ---------------------------------------------------------------------------
// Act 7 — the mountain

const d28fallen: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 140),
  far: hills(k.d, 281, 196, 18, '#1A2236', { w: 2 }) + tent(70, 198, 0.8, '#5A2A2A') + tent(330, 196, 0.7, '#5A2A2A') + haze(k.d, 200, 30, '#2A3A5A', 0.5),
  mid: ground(216, '#22201E', 21) + `<rect x="120" y="214" width="150" height="10" rx="4" fill="${C.verm}" stroke="${C.ink}" stroke-width="2"/>`,
  near:
    noble(k.d, 'lakshmana', { x: 138, y: 210, s: 1.05, pose: 'lie' }) +
    noble(k.d, 'rama', { x: 262, y: 232, s: 1.12, pose: 'kneelGrieve', facing: -1 }) +
    noble(k.d, 'sushena', { x: 60, y: 232, s: 0.95, pose: 'speak' }) +
    lamp(k.d, 110, 226, 1.1) +
    (k.v > 0 ? veera(k, { x: 318, y: 120, s: 0.6, pose: 'soar', rot: -20, mace: true }) : ''),
  fx: '',
});

const crocodile = (x: number, y: number, s: number, gape = true) =>
  `<g transform="translate(${x} ${y}) scale(${s})">` +
  `<path d="M-90 10Q-60 -14 -10 -12L40 -10${gape ? 'L84 -40L88 -32L48 -4L90 2L86 10L40 10' : 'L90 -6L90 6L40 10'}Q-30 22 -90 10Z" fill="#3E5A3A" stroke="${C.ink}" stroke-width="2.4"/>` +
  (gape ? `<path d="M48 -4L84 -36M50 6L86 4" stroke="#FFFBF0" stroke-width="2" stroke-dasharray="2 2"/><path d="M48 -4L86 -34L84 -38L42 -8Z" fill="#8A2A1E" opacity="0.6"/>` : '') +
  `<circle cx="30" cy="-14" r="3.4" fill="${C.turm}" stroke="${C.ink}" stroke-width="1.2"/><path d="M-70 4q10 -8 20 0q10 -8 20 0q10 -8 20 0" fill="none" stroke="#24382A" stroke-width="2"/></g>`;

/** Day 28 post0: Kalanemi's false hermitage and the crocodile in the lake */
const d28kalanemi: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 230) + upperStars(k) + moon(k.d, 330, 50, 18),
  far: mountains(k.d, 285, 200, [{ x: 90, h: 70, w: 200 }, { x: 320, h: 90, w: 220 }], { fill: '#2A3A5A', stripe: '#4A5A7A', snow: '#C8D0E0' }) + haze(k.d, 200, 40, '#3A4A6A', 0.6),
  mid: `<ellipse cx="200" cy="226" rx="230" ry="26" fill="${k.d.vgrad([[0, '#2A4A6A'], [1, '#14243A']], 200, 252)}" stroke="${C.ink}" stroke-width="2.4"/>` + noble(k.d, 'kalanemi', { x: 60, y: 206, s: 0.9, pose: { ...POSES.meditate }, extra: `<path d="M-20 -40q-10 -30 4 -50" fill="none" stroke="#7A5A9A" stroke-width="3" opacity="0.6"/>` }),
  near:
    crocodile(250, 214, 1.15) +
    impact(k.d, 300, 170, 22, '#BFE8FF') +
    veera(k, { x: 220, y: 200, s: 1.3, pose: 'strike', mace: true, maceAngle: 90, face: 'snarl', rim: '#BFD4F0' }) +
    `<path d="M150 222q20 -14 40 0q20 -14 40 0q20 -14 40 0" fill="none" stroke="#BFE8FF" stroke-width="2.4" opacity="0.8"/>` +
    debris(286, 300, 190, 50, 10, '#9AC3E9'),
  fx: '',
});

const d28north: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 230) + upperStars(k) + stars(k.seed, 40, 0, 0, 400, 160) + moon(k.d, 80, 60, 16, true),
  far: mountains(k.d, 287, 220, [{ x: 80, h: 60, w: 220 }, { x: 330, h: 90, w: 240 }], { fill: '#1E2A44', stripe: '#3A4A6A' }) + haze(k.d, 220, 50, '#2A3A5A', 0.6),
  mid: hills(k.d, 288, 236, 12, '#141C2E', { w: 2 }),
  near: speedLines(289, 160, 140, -1, 0.5, 120, 80, 14, '#BFD4F0') + veera(k, { x: 250, y: 110, s: 1.2, pose: 'fly', mace: true, face: 'fierce', rim: '#BFD4F0' }),
  fx: '',
});

const himalayaNight = (k: Kit) =>
  sky(k.d, 'predawn', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 40, 0, 0, 400, 120) + moon(k.d, 70, 46, 16, true);
const himalayaFar = (k: Kit) =>
  mountains(k.d, 291, 220, [{ x: 60, h: 150, w: 200 }, { x: 330, h: 170, w: 220 }, { x: 200, h: 120, w: 180 }], { fill: '#3A4E78', fill2: '#2A3E68', stripe: '#6A7EA8', snow: C.cream }) + haze(k.d, 220, 60, '#5A6A9A', 0.55);

const herbs = (k: Kit, seed: number, count: number, x0: number, y0: number, x1: number, y1: number) => fireflies(k.d, seed, count, x0, y0, x1, y1, '#B8F08A');

/** Day 29 pre0: a thousand herbs glow on the Himalaya */
const d29herbs: SceneFn = (k) => ({
  sky: himalayaNight(k),
  far: himalayaFar(k),
  mid: mountains(k.d, 292, 250, [{ x: 200, h: 110, w: 380 }], { fill: '#24345A', stripe: '#4A5A88', snow: '#E8E8F0' }) + herbs(k, 293, 40, 40, 150, 360, 240),
  near: veera(k, { x: 210, y: 236, s: 1.35, pose: { ...POSES.gaze, fa: [70, 100] }, mace: true, maceAngle: -50, face: 'wonder', rim: '#C8F0A0' }),
  fx: '',
});

/** Day 29 pre1: he lifts the whole Dronagiri mountain */
const d29mountain: SceneFn = (k) => ({
  sky: himalayaNight(k),
  far: himalayaFar(k),
  mid: mountains(k.d, 292, 250, [{ x: 120, h: 80, w: 220 }, { x: 320, h: 60, w: 200 }], { fill: '#24345A', stripe: '#4A5A88', snow: '#E8E8F0' }) + debris(294, 210, 150, 80, 14, '#5A6A8A'),
  near: herbMountain(k.d, 232, 64, 1.05) + veera(k, { x: 200, y: 168, s: 1.4, pose: 'lift', mace: true, face: 'fierce', rim: '#C8F0A0' }) + speedLines(295, 200, 220, 0, 1, 50, 80, 8, '#BFD4F0'),
  fx: '',
});

/** Day 29 post0: Bharata's arrow — he falls, then rises */
const d29bharata: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 230) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 120) + moon(k.d, 340, 40, 16),
  far: hills(k.d, 296, 210, 14, '#1E2A3A', { w: 2 }) + `<g opacity="0.85">${[60, 96, 140].map((x, i) => `<path d="M${x} 214V${180 - i * 8}h16V214z" fill="#3A3448" stroke="${C.ink}" stroke-width="1.6"/><path d="M${x - 2} ${180 - i * 8}q10 -14 20 0z" fill="${C.gold}" stroke="${C.ink}" stroke-width="1.4"/>`).join('')}</g>` + haze(k.d, 214, 30, '#2A3A5A', 0.6),
  mid: ground(232, '#1E1E26', 24),
  near:
    noble(k.d, 'bharata', { x: 90, y: 240, s: 1.1, pose: 'archer' }) +
    arrow(214, 112, 70, -28, '#FFE6A0') + speedLines(320, 160, 140, -1, 0.5, 40, 10, 4, '#FFE6A0') +
    impact(k.d, 236, 96, 16) +
    herbMountain(k.d, 300, 70, 0.6, 8) +
    veera(k, { x: 262, y: 110, s: 0.95, pose: 'fall', rot: -30, face: 'hurt', aura: false }),
  fx: '',
});

/** Day 29 post1 / Day 30 pre: carrying the mountain through the night */
const flight = (dawn: number): SceneFn => (k) => ({
  sky: sky(k.d, dawn > 0.5 ? 'sunrise' : 'predawn', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, Math.round(40 * (1 - dawn)), 0, 0, 400, 140) + (dawn > 0 ? glow(k.d, 400, 240, 220 * dawn, '#FFB060', 0.6) : '') + moon(k.d, 60, 50, 14, true),
  far: hills(k.d, 297, 226, 18, '#1E2A44', { w: 2 }) + (dawn > 0.5 ? tent(320, 228, 0.6) + tent(350, 230, 0.5, C.turm) : '') + haze(k.d, 226, 50, dawn > 0 ? '#C87A6A' : '#2A3A6A', 0.5),
  mid: cloud(k.d, rng(298), 40, 200, 140, 30, { fill: '#3A4E78', shade: '#1F2E50', drift: 14 }),
  near: speedLines(299, 150, 140, -1, 0.3, 120, 100, 14, '#E8F0FF') + herbMountain(k.d, 250, 70, 0.95, 8) + veera(k, { x: 220, y: 140, s: 1.1, pose: { ...POSES.fly, fa: [176, 186] }, face: 'fierce' }) + herbs(k, 300, 10, 200, 20, 320, 90),
  fx: '',
});

const d30dawn: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 220) + upperClouds(k, '#FCE2C0', '#F0B070') + lightRays(k.d, 200, 190, 380, 18, Math.PI, Math.PI * 2, '#FFE38A', 0.35) + sun(k.d, 200, 190, 52, { halo: 1.6 }),
  far: hills(k.d, 301, 200, 16, '#7A4A3A', { w: 2 }) + tent(60, 204, 0.8) + tent(110, 206, 0.6, C.turm) + tent(300, 204, 0.75) + tent(350, 206, 0.6, C.leaf) + haze(k.d, 204, 30, '#FCE2C0', 0.5),
  mid: ground(218, '#5A3A2A', 22) + army(k, 220, 8, 0.36, 302),
  near:
    k.v > 0
      ? noble(k.d, 'rama', { x: 230, y: 236, s: 1.1, pose: POSES.raise, facing: -1 }) + veera(k, { x: 170, y: 236, s: 1.0, pose: 'namaste' })
      : herbMountain(k.d, 116, 98, 0.6, 8) + veera(k, { x: 96, y: 160, s: 0.85, pose: 'lift', mace: true }),
  fx: motes(k.d, 303, 16, 0, 40, 400, 220),
});

/** Day 30 post0: the herb's fragrance wakes Lakshmana at dawn */
const d30wake: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 220) + sun(k.d, 330, 200, 40, { halo: 1.4 }) + lightRays(k.d, 330, 200, 380, 14, Math.PI, Math.PI * 2, '#FFE38A', 0.3),
  far: herbMountain(k.d, 90, 196, 0.8, 8) + tent(300, 206, 0.8) + haze(k.d, 206, 30, '#FCE2C0', 0.6),
  mid: ground(218, '#5A3A2A', 25) + `<rect x="150" y="216" width="140" height="10" rx="4" fill="${C.verm}" stroke="${C.ink}" stroke-width="2"/>`,
  near:
    noble(k.d, 'lakshmana', { x: 200, y: 232, s: 1.05, pose: { ...POSES.kneelGrieve, torso: 10, head: -10 } }) +
    noble(k.d, 'sushena', { x: 120, y: 236, s: 0.95, pose: 'bless' }) +
    glow(k.d, 160, 170, 30, '#C8F08A', 0.9, anim('hl-pulse', 2)) +
    veera(k, { x: 320, y: 238, s: 1.1, pose: 'namaste', facing: -1, face: 'smile' }),
  fx: motes(k.d, 304, 14, 100, 120, 260, 220, '#C8F08A'),
});

/** Day 30 post1: Rama embraces Hanuman */
const d30embrace: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 220) + upperClouds(k, '#FCE2C0', '#F0B070') + lightRays(k.d, 210, 150, 420, 22, 0, Math.PI * 2, '#FFE38A', 0.4) + sun(k.d, 210, 200, 56, { halo: 1.8, face: false }),
  far: hills(k.d, 305, 206, 16, '#7A4A3A', { w: 2 }) + army(k, 212, 12, 0.3, 306) + haze(k.d, 212, 30, '#FCE2C0', 0.5),
  mid: ground(222, '#5A3A2A', 26),
  near: veera(k, { x: 186, y: 240, s: 1.2, pose: { ...POSES.bow, torso: 14 }, face: 'closed' }) + noble(k.d, 'rama', { x: 236, y: 240, s: 1.16, pose: 'embrace', facing: -1 }),
  fx: motes(k.d, 307, 20, 60, 40, 360, 220),
});

export const LATER: Record<number, SceneFn> = {
  11: d11ring,
  12: d12desert,
  13: d13cave,
  14: d14deadline,
  15: d15shore,
  16: d16sampati,
  17: d17who,
  18: d18remember,
  19: d19leap,
  20: d20(0),
  21: d21(1),
  22: d22simhika,
  23: d23strike,
  24: d24night,
  25: d25grove,
  26: d26battle,
  27: d27burn,
  28: d28fallen,
  29: d29mountain,
  30: d30dawn,
};

/** one painting per story line for the big beats */
export const LATER_LINES: Record<string, SceneFn> = {
  '11pre0': d11ring,
  '11pre1': d11south,
  '17pre0': d17who,
  '17pre1': d17boast,
  '17post0': d17silent,
  '18pre0': d18ask,
  '18pre1': d18remember,
  '18pre2': d18rise,
  '18post0': d18vast,
  '20pre0': d20(0),
  '20pre1': d20(1),
  '20pre2': d20(2),
  '20post0': d20(3),
  '20post1': d20(4),
  '21pre0': d21(0),
  '21pre1': d21(1),
  '21pre2': d21(2),
  '21post0': d21(3),
  '21post1': d21(4),
  '23pre0': d23view,
  '23pre1': d23bar,
  '23pre2': d23raise,
  '23post0': d23strike,
  '23post1': d23city,
  '25post0': d25gift(false),
  '25post1': d25gift(true),
  '26pre0': d26battle,
  '26pre1': d26indrajit,
  '26post0': d26bound,
  '26post1': d26court,
  '27pre0': d27alight,
  '27pre1': d27pray,
  '27post0': d27burn,
  '27post1': d27sea,
  '28post0': d28kalanemi,
  '28post1': d28north,
  '29pre0': d29herbs,
  '29pre1': d29mountain,
  '29post0': d29bharata,
  '29post1': flight(0),
  '30pre0': flight(0.3),
  '30pre1': flight(0.7),
  '30post0': d30wake,
  '30post1': d30embrace,
};
