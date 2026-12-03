// ACTS 3–7 (Days 11–30). Every chapter has a signature scene (`LATER`); the
// big beats get one painting per story line (`LATER_LINES`, keyed like
// '18pre1'). `k.v` (0 = pre, 1+ = post panels) shifts signature moments.
import { gate, lamp, lanka, tent } from './arch';
import { coils, debris, dust, embers, fireflies, haze, impact, shaft, speedLines } from './atmos';
import { arrow, herbMountain, simhika, surasa, vulture } from './beasts';
import { anim, C, glow, n, rng, smooth, type Pt } from './core';
import { act, acts, hide, show } from './motion';
import { fireTongue, guardian, mouthAt, noble, POSES, sita, vanara, type FigOpts, type Pose } from './figures';
import { cliff, ground, hills, mountains, scallop, tree } from './land';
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
  fx: canopy(k, 117, -10, false) + motes(k.d, 116, 8, 100, 60, 300, 200, '#FFF2C0'),
  focus: [90, 90, 320, 236],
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
    `<circle cx="214" cy="166" r="3.6" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.8"/><circle cx="214" cy="166" r="3.6" fill="none" stroke="${C.gold}" stroke-width="1.6"/><circle cx="214" cy="162" r="1.5" fill="${C.verm}"/>`,
  fx: motes(k.d, 119, 12, 120, 100, 300, 220),
  focus: [110, 60, 330, 236],
});

const dunes = (k: Kit, y: number, fill: string, seed: number) => hills(k.d, seed, y, 26, fill, { lumps: 3, w: 2.2 });

const d12desert: SceneFn = (k) => ({
  sky: sky(k.d, 'desert', k.top, k.bot, 220) + upperClouds(k, '#F7DFA0', '#E9B65C') + sun(k.d, 290, 70, 40, { tone: 'red', face: false, halo: 1.5 }),
  far: dunes(k, 176, '#D9A04A', 121) + `<g ${anim('hl-wave', 2.5)}><path d="M-20 168Q60 162 140 168T300 168T460 168M-20 160Q60 154 140 160T300 160T460 160" fill="none" stroke="#FFF2C0" stroke-width="2" opacity="0.5"/></g>`,
  mid: dunes(k, 206, d12sand(k), 122) + tree(k.d, 123, 330, 208, 0.9, 'bare'),
  near: ordinary(k, { x: 160, y: 230, s: 0.92, pose: { ...POSES.walk, torso: 18, head: 20 }, face: 'sad' }) + vanara(k.d, 'angada', { x: 90, y: 232, s: 0.8, pose: { ...POSES.walk, torso: 22, head: 24 } }),
  fx: birds(124, 2, 300, 110, 30, '#6B2C1A'),
  focus: [50, 80, 260, 232],
});
const d12sand = (k: Kit) => k.d.hatch('#E9C98A', '#D9A95A', 7, 1.4, -20);

const d13cave: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${C.ink}"/>` + stars(131, 50, 0, k.top, 400, 240, C.gold),
  far: `<path d="M-40 250Q-30 60 80 20Q200 -10 320 20Q430 60 440 250Z" fill="${k.d.vgrad([[0, '#5A3A16'], [1, '#2B1A12']], 0, 240)}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.8"/>` + glow(k.d, 200, 160, 170, '#D9A93B', 0.35),
  mid: ground(214, k.d.dots('#8A6A2A', '#D9A93B', 8, 1.3), 16) + `<path d="M30 214L46 130L62 214ZM330 214L350 120L368 214ZM90 214L100 170L110 214Z" fill="${C.gold}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/>`,
  near:
    glow(k.d, 200, 200, 90, '#FFE38A', 0.5, anim('hl-breathe', 3)) +
    noble(k.d, 'sage', { x: 250, y: 228, s: 0.95, pose: 'archer', facing: -1 }) +
    lamp(k.d, 230, 168, 1.1) +
    ordinary(k, { x: 160, y: 228, s: 0.92, pose: 'namaste', rim: '#FFD27A' }),
  fx: motes(k.d, 132, 10, 80, 80, 320, 220, '#FFE38A'),
  focus: [110, 60, 330, 230],
});

const hourglass = (k: Kit, x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${glow(k.d, 0, 0, 60, '#FFE38A', 0.3)}<path d="M-22 -36H22L4 -2V2L22 36H-22L-4 2V-2Z" fill="#F3E3C3" fill-opacity="0.35" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.47"/>` +
  `<path d="M-10 -24H10L2 -4H-2Z" fill="${C.turm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.7"/><path d="M0 0V32" stroke="${C.turm}" stroke-width="1.6" stroke-dasharray="2 2" ${anim('hl-rain', 1.2)}/><path d="M-16 32Q0 18 16 32Z" fill="${C.turm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.7"/>` +
  `<path d="M-28 -40H28M-28 40H28" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="3.45" stroke-linecap="round"/><path d="M-28 -40H28M-28 40H28" stroke="${C.gold}" stroke-width="3.4" stroke-linecap="round"/></g>`;

const d14deadline: SceneFn = (k) => {
  const r = rng(141);
  let rocks = '';
  for (let i = 0; i < 9; i++) {
    const x = 220 + r() * 160;
    const y = 150 + r() * 90;
    rocks += `<g ${anim('hl-bob', 0.9 + r(), r())}><path d="M${n(x)} ${n(y)}l${n(8 + r() * 6)} -3l4 ${n(8 + r() * 4)}l-10 4z" fill="#8A6A4A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/></g>`;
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
  focus: [30, 100, 250, 210],
});

const d16sampati: SceneFn = (k) => ({
  sky: sky(k.d, k.v ? 'sunrise' : 'dusk', k.top, k.bot, 230) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 90, 150, 30, { face: false, halo: 1.4 }),
  far: ocean(k.d, 161, 196, { rows: 2 }) + haze(k.d, 196, 30, '#FCE2C0', 0.5),
  mid: cliff(k.d, 162, [[200, 250], [240, 150], [280, 104], [330, 96], [380, 110], [430, 140]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }),
  near: vulture(k.d, 322, 100, 1.05) + ordinary(k, { x: 232, y: 164, s: 0.72, pose: 'climb' }),
  fx: motes(k.d, 163, 8, 260, 40, 380, 120, '#FFE38A'),
  focus: [180, 30, 400, 190],
});

// ---------------------------------------------------------------------------
// Act 4 — remembering

const shore = (_k: Kit) => `<path d="M-30 250V214Q100 200 230 212Q330 222 430 214V250Z" fill="#D9B47A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.58"/>`;
const lankaSpeck = `<path d="M330 184l10 -10l8 6l10 -8l8 12z" fill="#7A6A8A" opacity="0.6"/>`;

const d17who: SceneFn = (k) => ({
  sky: sky(k.d, 'day', k.top, k.bot, 200) + upperClouds(k) + lankaSpeck,
  far: ocean(k.d, 171, 186, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 186, 30, '#E8F0F8', 0.7),
  mid: shore(k) + army(k, 216, 9, 0.42, 172),
  near: cliff(k.d, 173, [[-30, 200], [50, 190], [110, 196], [130, 230], [136, 250]], k.bot + 20, { fill: '#8A6A4A', lump: '#A88A62' }) + waking(k, { x: 74, y: 200, s: 0.8, pose: { ...POSES.sit, head: 18 }, face: 'sad', aura: false }),
  fx: birds(174, 3, 300, 110, 50),
  focus: [20, 100, 250, 206],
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
  focus: [110, 60, 380, 236],
});

/** Day 17 post: silent and "ordinary" — but Jambavan looks at him, and the light has found him */
const d17silent: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 210) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 330, 196, 28, { face: false, halo: 1.2 }),
  far: ocean(k.d, 178, 196, { rows: 2, glint: '#FFF2C0' }) + haze(k.d, 196, 30, '#FCE2C0', 0.6),
  mid: shore(k) + shaft(k.d, 330, 196, 180, 236, 6, 40, '#FFE6A0', 0.35),
  near: vanara(k.d, 'jambavan', { x: 70, y: 236, s: 0.95, pose: { ...POSES.stand, head: 6 } }) + waking(k, { x: 200, y: 236, s: 1.08, pose: { ...POSES.sit, head: 16 }, face: 'sad', rim: '#FFE0A0' }),
  fx: motes(k.d, 179, 10, 140, 120, 300, 230),
  focus: [40, 80, 300, 236],
});

const mahendra = (k: Kit) =>
  mountains(k.d, 181, 250, [{ x: 220, h: 150, w: 300 }], { fill: '#5A6A9A', stripe: '#8A9AC8', snow: C.cream }) + haze(k.d, 250, 50, '#FFE9B0', 0.5);

/** Day 18 pre0: "Son of the Wind, why are you silent?" — lamplit, intimate */
const d18ask: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 220) + upperStars(k) + stars(k.seed, 20, 0, 0, 400, 90) + skyBanks(k, 184, 300, { lit: '#C87A5A', fill: '#5A3A5A', shade: '#24142A', glowC: '#FFB070' }),
  far: mahendra(k),
  mid: ground(226, '#4A3A44', 18) + glow(k.d, 190, 200, 120, '#FFB060', 0.4),
  near:
    vanara(k.d, 'jambavan', { x: 104, y: 238, s: 1.1, pose: 'speak', rim: '#FFC880' }) +
    lamp(k.d, 176, 236, 1.2) +
    waking(k, { x: 270, y: 238, s: 1.15, pose: { ...POSES.sit, head: 6 }, facing: -1, face: 'wonder', rim: '#FFD08A' }),
  fx: motes(k.d, 183, 10, 140, 120, 320, 230, '#FFC870'),
  focus: [60, 60, 330, 238],
});

/** expanding rings of light: a shockwave on the ground */
const shockwave = (k: Kit, x: number, y: number, r: number, color = '#FFF6D0') =>
  [1, 0.72, 0.46]
    .map((f, i) => `<ellipse cx="${x}" cy="${y}" rx="${n(r * f)}" ry="${n(r * f * 0.22)}" fill="none" stroke="${color}" stroke-width="${n(5 - i * 1.4)}" opacity="${n(0.35 + i * 0.2)}" filter="${k.d.blur(1.2)}"/>`)
    .join('');

/** Day 18 pre1: "Remember who you are" — the transformation: an explosion of light, the gada raised high */
const d18remember: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 230) + upperStars(k) + lightRays(k.d, 230, 90, 560, 30, 0, Math.PI * 2, '#FFE38A', 0.5),
  far: mahendra(k),
  mid:
    ground(236, '#5A5A6A', 18) +
    glow(k.d, 230, 120, 260, '#FFF2C0', 0.7, anim('hl-pulse', 2.4)) +
    glow(k.d, 230, 140, 120, '#FFFFFF', 0.55) +
    acts(shockwave(k, 232, 240, 190), [{ k: 'from', t: 1.1, d: 1.4, o: [232, 240], v: { ds: 0.15 }, e: 'out' }, { k: 'in', t: 1.1, d: 0.2 }]) +
    show(debris(181, 232, 200, 160, 18, '#8A8AA0'), 1.1, 0.3),
  near:
    // Jambavan shields his eyes against the blaze
    vanara(k.d, 'jambavan', { x: 100, y: 248, s: 0.95, pose: { ...POSES.stand, fa: [112, 196], ba: [20, 60], head: 16, torso: -6 }, rim: '#FFF6D0', acts: [{ k: 'from', t: 1.1, d: 0.7, v: { dx: 8, dr: -5 }, e: 'out' }] }) +
    // he rises to his full height and the gada goes up
    veera(k, { x: 236, y: 244, s: 1.85, pose: { ...POSES.raise, fa: [176, 180], ba: [-40, 10] }, aura: 'strong', mace: true, maceAngle: 0, maceBurst: true, face: 'fierce', eyesGlow: true, rim: '#FFF6D0', acts: [{ k: 'from', t: 0.2, d: 1.3, v: { dy: 26, ds: 0.82 }, e: 'back' }] }) +
    windCurl(150, 150, 8, C.cream),
  fx: motes(k.d, 182, 30, 40, -40, 400, 230) + show(speedLines(184, 236, 120, 0, -1, 140, 240, 18, '#FFF6D0'), 1.0, 0.4),
  focus: [60, -70, 330, 248],
  flash: [1.1],
  shake: [1.1],
  hold: 6500,
});

/** Day 18 pre2: strength stirs — Veera Hanuman, low hero shot */
const d18rise: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 240) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 300, 210, 46, { halo: 1.6, face: false }) + lightRays(k.d, 300, 210, 460, 18, Math.PI, Math.PI * 2, '#FFE9A0', 0.3),
  far: ocean(k.d, 185, 214, { rows: 2, glint: '#FFF2C0' }),
  mid: cliff(k.d, 186, [[-30, 250], [60, 236], [200, 232], [330, 240], [430, 250]], k.bot + 20, { fill: '#6A5A6A', lump: '#8A7A8A' }),
  near:
    act(glow(k.d, 190, 150, 160, '#FFE9A0', 0.8), { k: 'fl', t: 0.5, d: 2.4 }) +
    veera(k, { x: 190, y: 240, s: 1.95, pose: 'veera', mace: true, maceAngle: -64, face: 'fierce', rim: '#FFE0A0', acts: [{ k: 'from', t: 0.5, d: 2.2, v: { ds: 0.6 }, e: 'out' }] }) +
    show(dust(k.d, 187, 190, 246, 120, '#E8C898', 0.5), 2.2, 0.6),
  fx: motes(k.d, 188, 16, 40, 40, 380, 230),
  focus: [70, -20, 310, 240],
  shake: [2.5],
  hold: 6500,
});

/** Day 18 post: grown vast as the mountain; Mahendra bows */
const d18vast: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 230) + upperStars(k) + lightRays(k.d, 200, 60, 460, 20, 0, Math.PI * 2, '#FFE38A', 0.3),
  far: ocean(k.d, 189, 214, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 214, 40, '#E8E0F0', 0.6),
  mid: mountains(k.d, 190, 250, [{ x: 200, h: 70, w: 360 }], { fill: '#4A5A8A', stripe: '#7A8AB8' }) + show(debris(191, 200, 226, 90, 12, '#6A6A8A') + dust(k.d, 192, 200, 236, 200, '#C8C0D8', 0.5), 2.4, 0.5),
  near:
    veera(k, { x: 200, y: 214, s: 2.6, pose: 'vast', mace: true, maceAngle: 8, face: 'fierce', acts: [{ k: 'from', t: 0.3, d: 2.6, v: { ds: 0.4 }, e: 'out' }] }) +
    army(k, 240, 7, 0.14, 193),
  fx: motes(k.d, 194, 14, 60, 0, 360, 200),
  focus: [60, -80, 340, 240],
  shake: [2.8],
  hold: 7000,
});

/** Day 18 post1: "Mahendra bows beneath his feet" — low angle at the foot of the giant */
const d18bows: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 240) + upperClouds(k, '#FCE2C0', '#F0B070') + lightRays(k.d, 250, 20, 520, 22, 0, Math.PI * 2, '#FFE9A0', 0.36) + sun(k.d, 250, 30, 34, { face: false, halo: 2 }),
  far: haze(k.d, 236, 80, '#FCE2C0', 0.6),
  mid:
    // the peak cracks and bends under him
    mountains(k.d, 196, 262, [{ x: 220, h: 64, w: 420 }], { fill: '#5A5A7A', stripe: '#8A8AA8' }) +
    show(`<path d="M130 220l14 -10l-4 12l16 -6l-6 14M290 214l-10 -12l2 14l-14 -8l4 14" fill="none" stroke="#1A1420" stroke-width="2.4" stroke-linecap="round"/>`, 1.0, 0.15) +
    `<g transform="rotate(-24 60 232)">${act(tree(k.d, 197, 60, 232, 0.7, 'pine', { sway: false }), { k: 'from', t: 1.1, d: 1.0, o: [60, 232], v: { dr: 24 }, e: 'in' })}</g>` +
    `<g transform="rotate(22 350 232)">${act(tree(k.d, 198, 350, 232, 0.66, 'pine', { sway: false }), { k: 'from', t: 1.3, d: 1.0, o: [350, 232], v: { dr: -22 }, e: 'in' })}</g>`,
  near:
    veera(k, { x: 214, y: 236, s: 2.5, pose: { ...POSES.veera, bl: [-22, 2], fl: [18, -4] }, aura: 'strong', mace: true, maceAngle: -64, face: 'fierce', rim: '#FFE0A0', acts: [{ k: 'from', t: 0.5, d: 0.5, v: { dy: -16 }, e: 'in' }] }) +
    show(dust(k.d, 199, 214, 244, 300, '#D8B898', 0.7) + debris(195, 214, 220, 190, 22, '#6A6A80'), 1.0, 0.4),
  fx: motes(k.d, 194, 18, 0, 0, 400, 230),
  focus: [90, -80, 340, 244],
  shake: [1.0, 2.2],
  hold: 6500,
});

const d19leap: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 210) + upperClouds(k, '#FCE2C0', '#F0B070') + sun(k.d, 350, 176, 30),
  far: ocean(k.d, 191, 196, { rows: 3, glint: '#FFF2C0' }) + haze(k.d, 196, 30, '#FCE2C0', 0.6),
  mid: cloud(k.d, rng(192), 30, 100, 110, 30, { fill: '#FCE2C0', shade: '#F0B070', drift: 12 }) + `<path d="M-30 250V214Q30 206 70 214L90 250Z" fill="#D9B47A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.47"/>` + army(k, 220, 4, 0.32, 193),
  near:
    show(speedLines(195, 150, 130, -1, 0.5, 90, 70, 12), 1.2, 0.8) +
    veera(k, { x: 220, y: 100, s: 1.15, pose: 'fly', mace: true, face: 'fierce', acts: [{ k: 'from', t: 0.2, d: 2.8, v: { dx: -170, dy: 150, ds: 2.6, dr: -10 }, e: 'out' }] }),
  fx: motes(k.d, 194, 12, 100, 60, 360, 200),
  focus: [100, 20, 340, 200],
  hold: 6000,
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
  else if (line === 1) near = veera(k, { x: 314, y: 244, s: 2.35, pose: 'vast', facing: -1, mace: true, maceAngle: 8, face: 'fierce' }) + speedLines(211, 260, 60, 1, -1, 60, 60, 8);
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
  focus: [80, 20, 330, 240],
});

// ---------------------------------------------------------------------------
// Act 6 — Lanka

/** banks of cloud filling the upper sky, their rims lit near the light source */
export const skyBanks = (k: Kit, seed: number, lx: number, o: { lit: string; fill: string; shade: string; glowC: string } = { lit: '#5A6A9A', fill: '#2A3660', shade: '#0E142A', glowC: '#9AB4E8' }) => {
  const r = rng(seed);
  let out = glow(k.d, lx, 50, 170, o.glowC, 0.28);
  for (let y = 80; y > k.top - 40; y -= 48 + r() * 26) {
    const w = 180 + r() * 160;
    const h = 30 + r() * 22;
    const x = r() * 470 - 170;
    const near = Math.abs(x + w / 2 - lx) < 170 && y < 120 && y > -60;
    out += cloud(k.d, r, x, y, w, h, { fill: near ? o.lit : o.fill, shade: o.shade, drift: 10 + r() * 10, light: Math.max(-1, Math.min(1, (lx - x - w / 2) / 150)) });
  }
  return out;
};
/** smoke rolling over a burning sky */
export const smokeSky = (k: Kit, seed: number) =>
  skyBanks(k, seed, 200, { lit: '#8A3A22', fill: '#3E1E1A', shade: '#0E0606', glowC: '#FF7A2A' }) + embers(k.d, seed + 1, 16, 0, k.top, 400, 140);

const night = (k: Kit, seed: number, mx = 320) => sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(seed, 30, 0, 0, 400, 120) + moon(k.d, mx, 50, 20) + skyBanks(k, seed + 5, mx);

/** Ashoka boughs reaching in from the top of the frame, heavy with leaves and blossom */
export const canopy = (k: Kit, seed: number, y0 = -70, blossom = true) => {
  const r = rng(seed);
  const c = blossom ? k.d.rgrad([[0, '#6A9A52'], [0.4, '#22462A'], [1, '#081410']], 0.36, 0.3, 0.8) : k.d.rgrad([[0, '#B8D86A'], [0.4, '#4A7A36'], [1, '#14301A']], 0.36, 0.3, 0.8);
  const boughs: Pt[][] = [
    [[-40, y0 - 70], [30, y0 - 10], [110, y0 + 24], [170, y0 + 60]],
    [[440, y0 - 90], [370, y0 - 20], [300, y0 + 14], [250, y0 + 50]],
  ];
  let out = '';
  for (const b of boughs) {
    const p = smooth(b, false, 1);
    out += `<path d="${p}" fill="none" stroke="#120A06" stroke-width="8" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#5A3A24" stroke-width="2.4" stroke-linecap="round" transform="translate(-1 -2)" opacity="0.7"/>`;
    for (let i = 0; i < b.length - 1; i++) {
      for (let q = 0; q < 4; q++) {
        const t = (q + r()) / 4;
        const px = b[i]![0] + (b[i + 1]![0] - b[i]![0]) * t + (r() - 0.5) * 30;
        const py = b[i]![1] + (b[i + 1]![1] - b[i]![1]) * t + (r() - 0.3) * 26;
        const rr = 12 + r() * 14;
        out += `<path d="${scallop(r, px, py, rr, rr * 0.8, 8)}" fill="${c}" stroke="#081410" stroke-width="0.8" stroke-opacity="0.6"/>`;
        if (blossom && r() < 0.45) out += `<g transform="translate(${n(px + (r() - 0.5) * rr)} ${n(py + rr * 0.4)})"><circle r="4" fill="#E8501E" opacity="0.5" filter="${k.d.blur(1)}"/><circle cx="-1.4" r="1.6" fill="#D8341E"/><circle cx="1.4" cy="0.6" r="1.6" fill="#F07A1E"/><circle cy="-1.2" r="1.4" fill="#E8501E"/><circle r="0.8" fill="#FFD24A"/></g>`;
      }
    }
  }
  return out;
};

/** Day 23 pre0: Lanka on Trikuta, seen from Mount Lamba */
const d23view: SceneFn = (k) => ({
  sky: night(k, 230, 250),
  far:
    glow(k.d, 250, 100, 150, '#FFC45A', 0.35) +
    `<g transform="translate(250 112) scale(0.55) translate(-200 -186)">${lanka(k.d, 232, 186, { night: true, scale: 0.7 })}</g>` +
    // Mount Trikuta under the city: moonlit rock falling to the sea
    cliff(k.d, 235, [[30, 218], [110, 198], [160, 160], [196, 118], [250, 110], [304, 116], [336, 156], [380, 194], [450, 218]], 260, { fill: '#2A2E48', lump: '#6A7098', size: 18 }) +
    haze(k.d, 214, 40, '#3A4A7A', 0.6),
  mid: ocean(k.d, 233, 214, { rows: 3, light: '#3A5A8A', mid: '#1A2A5A', glint: '#CFE0FF' }),
  near:
    cliff(k.d, 234, [[-40, 196], [40, 186], [100, 190], [140, 214], [150, 250]], k.bot + 20, { fill: '#2A2632', lump: '#3A3644' }) +
    veera(k, { x: 66, y: 192, s: 1.35, pose: 'veera', mace: true, maceAngle: -64, face: 'fierce', rim: '#BFD4F0' }),
  fx: '',
  focus: [0, 20, 320, 214],
});

/** the Lanka chapters: his fire grows with every day (Day 23 → 30) */
const rage = (day: number) => Math.max(0.15, Math.min(1, (day - 22) / 7));
/** Veera Hanuman in Lanka: snarling, eyes burning, a fiery aura that grows each chapter */
const wrath = (k: Kit, day: number, o: HO) => veera(k, { fury: rage(day), face: 'snarl', ...o });

const gateScene = (k: Kit, near: string, fx = '', focus?: readonly [number, number, number, number]) => ({
  sky: night(k, 235, 70),
  far: lanka(k.d, 231, 186, { night: true, scale: 0.7 }) + haze(k.d, 186, 40, '#2A3A6A', 0.5),
  mid: gate(k.d, 200, 236, 0.95) + glow(k.d, 280, 120, 140, '#B8341E', 0.25),
  near,
  fx,
  ...(focus ? { focus } : {}),
});

/** Day 23 pre1: Lankini bars the gate — twice his height, four arms, trident and sword */
const d23bar: SceneFn = (k) =>
  gateScene(
    k,
    guardian(k.d, { x: 276, y: 244, s: 1.62, facing: -1 }) + veera(k, { x: 136, y: 244, s: 0.9, pose: 'stand', mace: true, face: 'fierce', rim: '#BFD4F0' }),
    embers(k.d, 239, 8, 180, 20, 400, 200),
    [90, -40, 350, 244],
  );
/** Day 23 pre2: he raises the gada; she lunges */
const d23raise: SceneFn = (k) =>
  gateScene(
    k,
    act(guardian(k.d, { x: 300, y: 250, s: 1.55, facing: -1, rot: -8 }), { k: 'from', t: 0.3, d: 1.4, o: [300, 250], v: { dx: 40, dr: 8 }, e: 'out' }) +
      wrath(k, 23, { x: 140, y: 250, s: 1.5, pose: { ...POSES.raise, fa: [160, 180], ba: [-30, 20] }, mace: true, maceAngle: -10, rim: '#FFC880', acts: [{ k: 'from', t: 0.2, d: 1.1, v: { dr: 10, dy: 8 }, e: 'back' }] }) +
      show(speedLines(236, 140, 30, 0, -1, 40, 60, 6), 1.0, 0.4),
    '',
    [100, -40, 360, 250],
  );
/** Day 23 post0: a single blow — the flash, her stagger, the fall */
const d23strike: SceneFn = (k) => {
  const T = 0.75; // the gada lands
  return {
    ...gateScene(
      k,
      // she staggers back from the blow, then topples
      acts(guardian(k.d, { x: 276, y: 250, s: 1.45, facing: -1, rot: 24, stagger: true }), [
        { k: 'from', t: T, d: 0.5, o: [276, 250], v: { dr: -24, dx: -14 }, e: 'out' },
        { k: 'to', t: T + 0.9, d: 1.0, o: [276, 250], v: { dr: 10, dx: -34, dy: 36, ds: 0.92 }, e: 'in' },
      ]) +
        act(glow(k.d, 262, 96, 90, '#FFF6D0', 0.95) + impact(k.d, 262, 96, 40, '#FFF6D0'), { k: 'fl', t: T, d: 1.0 }) +
        show(debris(237, 270, 110, 120, 22, '#C8D0E0'), T, 0.2) +
        show(dust(k.d, 238, 290, 250, 160, '#9A8AA8', 0.35), T + 1.7, 0.6) +
        // wind-up, the smear of the swing, the blow
        hide(wrath(k, 23, { x: 150, y: 248, s: 1.6, pose: { ...POSES.raise, fa: [160, 180], ba: [-30, 20] }, mace: true, maceAngle: -10, rim: '#FFC880' }), T - 0.3, 0.05) +
        act(`<path d="M118 90Q170 10 266 92" fill="none" stroke="#FFF6D0" stroke-width="14" stroke-linecap="round" opacity="0.7" filter="${k.d.blur(3)}"/>`, { k: 'fl', t: T - 0.3, d: 0.6 }) +
        show(wrath(k, 23, { x: 150, y: 248, s: 1.6, pose: 'strike', mace: true, maceAngle: 80, rim: '#FFC880', acts: [{ k: 'from', t: T - 0.3, d: 0.3, v: { dr: -24 }, e: 'in' }] }), T - 0.3, 0.05) +
        show(speedLines(238, 230, 90, 1, -0.6, 60, 50, 8), T, 0.2),
      '',
      [100, -20, 370, 250],
    ),
    flash: [T],
    shake: [T, T + 1.9],
    hold: 7000,
  };
};
/** Day 23 post1: shrunk small, he slips into Lanka — a silhouette against the golden city */
const d23city: SceneFn = (k) => ({
  sky: night(k, 239, 300),
  far: lanka(k.d, 240, 170, { night: true, scale: 0.9 }) + glow(k.d, 200, 160, 220, '#FFB040', 0.45),
  mid:
    lanka(k.d, 241, 228, { night: true, scale: 1.7 }) +
    // a golden haze of lamplight filling the street
    glow(k.d, 200, 214, 150, '#FFC860', 0.7) +
    `<path d="M120 250L190 222H210L280 250Z" fill="#FFD890" opacity="0.35" filter="${k.d.blur(2)}"/>`,
  near:
    `<ellipse cx="208" cy="243" rx="18" ry="2.4" fill="#000000" opacity="0.5" filter="${k.d.blur(1)}"/>` +
    `<g style="filter:brightness(0.08)">${veera(k, { x: 200, y: 242, s: 0.5, pose: walkA, aura: false })}</g>` +
    `<path d="M-30 250V170L40 150V250ZM430 250V160L360 140V250Z" fill="#0E0A0C"/>` +
    flagPole(30, 150, 1.6) + flagPole(370, 140, 1.6),
  fx: fireflies(k.d, 242, 14, 0, 100, 400, 230, '#FFC45A'),
  focus: [120, 120, 280, 246],
});
/** a dark foreground pennant on its pole */
const flagPole = (x: number, y: number, s: number) =>
  `<path d="M${x} ${y}v${n(-60 * s)}" stroke="#0E0A0C" stroke-width="${n(2 * s)}"/><path d="M${x} ${n(y - 60 * s)}q${n(14 * s)} ${n(4 * s)} ${n(26 * s)} ${n(8 * s)}l${n(-10 * s)} ${n(4 * s)}l${n(10 * s)} ${n(4 * s)}q${n(-14 * s)} 0 ${n(-26 * s)} ${n(-2 * s)}Z" fill="#5A1410" ${anim('hl-sway', 2.2)}/>`;

const d24night: SceneFn = (k) => ({
  sky: night(k, 243, 300),
  far: lanka(k.d, 241, 196, { night: true, scale: 0.8 }) + haze(k.d, 196, 40, '#2A3A6A', 0.5),
  mid: lanka(k.d, 242, 236, { night: true, scale: 1.25 }),
  near: veera(k, { x: 214, y: 92, s: 0.3, pose: 'crouch', aura: false, rim: '#BFD4F0' }) + glow(k.d, 214, 86, 16, '#BFD4F0', 0.5),
  fx: '',
  focus: [60, 40, 360, 236],
});

const grove = (k: Kit) => ({
  sky: night(k, 250, 70),
  far: lanka(k.d, 251, 180, { night: true, scale: 0.6 }) + haze(k.d, 186, 30, '#1E3A3A', 0.6),
  mid: ground(214, '#1E3326', 19) + tree(k.d, 252, 236, 216, 1.6, 'ashoka', { dark: true }) + tree(k.d, 254, 40, 214, 1.1, 'ashoka', { dark: true }),
});

/** moonlit leaves framing a shot from inside the canopy */
const leafFrame = (k: Kit, seed: number) => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < 26; i++) {
    const x = i < 13 ? r() * 90 - 20 : 330 + r() * 90;
    const y = k.top + r() * (240 - k.top) * 0.7;
    const a = r() * 360;
    out += `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})" d="M0 0Q10 -9 26 0Q10 9 0 0Z" fill="${r() < 0.5 ? '#1E3A26' : '#2A4A2E'}" opacity="0.92"/>`;
  }
  return canopy(k, seed + 3) + out;
};

/** Day 25 pre0: a lone woman sits in sorrow — the wide grove */
const d25grove: SceneFn = (k) => ({
  ...grove(k),
  near:
    shaft(k.d, 260, -40, 196, 230, 10, 70, '#CFE0FF', 0.22) +
    sita(k.d, { x: 190, y: 232, s: 1.25, gesture: 'sorrow' }) +
    noble(k.d, 'rakshasi', { x: 330, y: 236, s: 0.9, pose: 'stand', facing: -1 }) +
    noble(k.d, 'rakshasi', { x: 46, y: 238, s: 0.85, pose: 'stand' }),
  fx: canopy(k, 270, -40) + motes(k.d, 253, 8, 150, 60, 300, 200, '#FFE38A') + fireflies(k.d, 255, 12, 0, 100, 400, 220),
  focus: [80, 60, 320, 240],
});

/** Day 25 pre1: he watches from the branches — could this be Sita? */
const d25watch: SceneFn = (k) => ({
  sky: night(k, 258, 300),
  far: lanka(k.d, 251, 200, { night: true, scale: 0.6 }) + haze(k.d, 200, 30, '#1E3A3A', 0.6),
  mid: ground(236, '#1E3326', 19) + sita(k.d, { x: 250, y: 238, s: 0.7, gesture: 'sorrow' }) + glow(k.d, 250, 200, 50, '#CFE0FF', 0.3),
  near:
    `<path d="M-30 150C60 136 140 140 230 124L232 134C150 150 70 152 -30 166Z" fill="${k.d.vgrad([[0, '#5A3A26'], [1, '#2A1A12']], 120, 166)}" stroke="#140C08" stroke-width="1.6"/>` +
    veera(k, { x: 120, y: 146, s: 1.2, pose: { ...POSES.crouch, head: 24 }, aura: false, face: 'wonder', rim: '#BFD4F0' }) +
    leafFrame(k, 259),
  fx: fireflies(k.d, 255, 12, 0, 100, 400, 220),
  focus: [20, 40, 290, 200],
});

/** Day 25 post0: close-up — he descends and offers Rama's glowing ring */
const d25ring: SceneFn = (k) => {
  const H: HO = { x: 230, y: 250, s: 2.3, pose: { ...POSES.kneel, fa: [84, 104], ba: [50, 110], head: 10 }, facing: -1, face: 'smile', aura: false, rim: '#FFE6A0' };
  const [rx, ry] = mouthAt('hanuman', H, 'hand');
  const T = 3.2; // she takes it
  return {
    ...grove(k),
    near:
      leafFrame(k, 261) +
      // he lowers himself from the branches and holds the ring out; it flares
      act(
        hide(veera(k, { ...H, holds: 'ring' }), T, 0.3) + show(veera(k, H), T, 0.3) + act(glow(k.d, rx, ry, 60, '#FFE7A0', 0.95), { k: 'fl', t: 1.7, d: 1.4 }),
        { k: 'from', t: 0, d: 1.6, o: [H.x, H.y], v: { dy: -40, dx: 16 }, e: 'out' },
      ) +
      // her hand reaches and the ring passes to her
      hide(sita(k.d, { x: 84, y: 256, s: 1.5, gesture: 'sorrow' }), T, 0.3) +
      show(sita(k.d, { x: 84, y: 256, s: 1.5, gesture: 'ring' }), T, 0.3) +
      act(glow(k.d, 84 + 10 * 1.5, 256 - 53 * 1.5, 40, '#FFE7A0', 0.9), { k: 'fl', t: T, d: 1.4 }),
    fx: motes(k.d, 257, 14, 80, 40, 300, 220, '#FFE38A'),
    focus: [40, -20, 300, 250],
    hold: 7000,
  };
};

/** Day 25 post1: medium shot — Sita gives her chudamani and a blessing for Rama */
const d25jewel: SceneFn = (k) => ({
  ...grove(k),
  near:
    glow(k.d, 170, 110, 120, '#CFE6FF', 0.4) +
    act(sita(k.d, { x: 150, y: 246, s: 2.4, gesture: 'give' }), { k: 'from', t: 0.3, d: 1.6, o: [150, 246], v: { dr: -5 }, e: 'out' }) +
    acts(glow(k.d, 150 + 34 * 2.4, 246 - 57 * 2.4, 70, '#DFF6FF', 0.95), [{ k: 'from', t: 1.6, d: 1.2, o: [150 + 34 * 2.4, 246 - 57 * 2.4], v: { ds: 0.1 }, e: 'out' }, { k: 'fl', t: 1.6, d: 2.0 }]) +
    veera(k, { x: 360, y: 250, s: 1.8, pose: { ...POSES.kneel, fa: [90, 120], head: 6 }, facing: -1, face: 'calm', aura: false, rim: '#BFF0FF' }),
  fx: canopy(k, 272, -60) + fireflies(k.d, 256, 14, 0, 40, 400, 220) + motes(k.d, 257, 10, 120, 80, 300, 220, '#BFF0FF'),
  focus: [60, 40, 330, 250],
  hold: 6000,
});

/** shield shattering */
const brokenShield = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 -2A14 14 0 0 1 0 -16L2 -4L-4 2Z" fill="#B8862A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.14"/><path d="M4 -16A14 14 0 0 1 14 4L6 2L8 -6Z" fill="#B8862A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.14" transform="translate(8 -6) rotate(24)"/><path d="M-12 6A14 14 0 0 0 8 12L4 4Z" fill="#B8862A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.14" transform="translate(-6 10) rotate(-30)"/></g>`;

/** Day 26 pre0: the grove torn apart; Jambumali and Akshaya Kumara fall */
const d26battle: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k, '#FFB040') + smokeSky(k, 290),
  far: lanka(k.d, 260, 180, { night: true, scale: 0.6, tone: 'dark' }) + haze(k.d, 186, 40, '#6A2A2A', 0.6),
  mid:
    ground(222, '#2A1E1A', 20) +
    `<g transform="rotate(-38 110 150)">${act(tree(k.d, 262, 110, 214, 1.1, 'ashoka', { dark: true, sway: false }), { k: 'from', t: 0.6, d: 0.9, o: [110, 214], v: { dr: 38 }, e: 'in' })}</g>` +
    `<path d="M86 210q-10 10 -24 8M96 214q4 12 -6 22M80 204q-16 0 -22 -10" fill="none" stroke="#5A3A2A" stroke-width="3"/>` +
    // more of the grove uprooted and flung
    `<g transform="rotate(64 330 200)">${act(tree(k.d, 267, 330, 214, 0.8, 'ashoka', { dark: true, sway: false }), { k: 'from', t: 1.0, d: 1.0, o: [330, 214], v: { dr: -64 }, e: 'in' })}</g>` +
    act(`<g transform="translate(40 -150) rotate(-120 200 214)" opacity="0.85">${tree(k.d, 268, 200, 214, 0.55, 'ashoka', { dark: true, sway: false })}</g>`, { k: 'from', t: 0.4, d: 1.4, o: [140, 80], v: { dx: 40, dy: 150, dr: 100 }, e: 'out' }) +
    show(dust(k.d, 263, 110, 220, 140, '#A88A6A', 0.6), 1.4, 0.5) +
    show(debris(269, 200, 60, 200, 18, '#3A2A1E'), 0.5, 0.3),
  near:
    act(noble(k.d, 'rakshasa', { x: 300, y: 170, s: 0.95, pose: 'fall', rot: 40 }) + brokenShield(300, 120, 1.4), { k: 'from', t: 0.45, d: 0.9, o: [300, 170], v: { dx: -30, dy: 50, dr: -40 }, e: 'out' }) +
    noble(k.d, 'rakshasa', { x: 360, y: 236, s: 1.0, pose: { ...POSES.kneelGrieve }, facing: -1 }) +
    act(impact(k.d, 284, 140, 24), { k: 'fl', t: 0.45, d: 0.9 }) +
    wrath(k, 26, { x: 190, y: 240, s: 1.75, pose: 'strike', mace: true, maceAngle: 70, rim: '#FFB070', acts: [{ k: 'from', t: 0.1, d: 0.35, v: { dr: -30 }, e: 'in' }] }) +
    show(speedLines(264, 250, 110, 1, 0.2, 60, 60, 8), 0.4, 0.2) +
    show(debris(265, 270, 150, 90, 16, '#6A4A3A'), 0.5, 0.3),
  fx: embers(k.d, 266, 18, 0, 60, 400, 240),
  focus: [40, 20, 390, 244],
  flash: [0.45],
  shake: [0.45, 1.6],
  hold: 6500,
});

const d26indrajit: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k) + smokeSky(k, 292),
  far: lanka(k.d, 261, 190, { tone: 'dark', night: true, scale: 0.7 }) + haze(k.d, 190, 40, '#5A1A2A', 0.6),
  mid: ground(222, '#3A1E1A', 20),
  near:
    noble(k.d, 'indrajit', { x: 300, y: 236, s: 1.25, pose: 'archer', facing: -1 }) +
    glow(k.d, 250, 140, 30, '#9AD8FF', 0.9, anim('hl-pulse', 1)) +
    arrow(240, 140, 60, 270, '#BFE8FF') +
    speedLines(267, 210, 140, -1, 0, 60, 14, 5, '#BFE8FF') +
    wrath(k, 26, { x: 110, y: 236, s: 1.3, pose: 'veera', mace: true, maceAngle: -64, rim: '#9AD8FF' }),
  fx: embers(k.d, 268, 10, 0, 100, 400, 240),
  focus: [60, 50, 360, 236],
});

/** Day 26 post0: bound by the brahmastra — calm, out of respect for Brahma */
const d26bound: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k) + smokeSky(k, 292),
  far: lanka(k.d, 261, 190, { tone: 'dark', night: true, scale: 0.7 }),
  mid: ground(222, '#3A1E1A', 20) + arrow(120, 60, 60, 30) + arrow(300, 40, 70, 150) + arrow(60, 120, 50, 10),
  near: veera(k, { x: 200, y: 236, s: 1.45, pose: 'bound', face: 'closed', aura: false, rim: '#9AD8FF' }) + coils(k.d, 200, 236, 150, 30),
  fx: glow(k.d, 200, 150, 120, '#FF6A3A', 0.18),
  focus: [90, 40, 310, 236],
});

/** Day 26 post1: before Ravana's throne, standing tall */
const throne = (k: Kit) =>
  `<path d="M220 236V120Q290 60 360 120V236Z" fill="${k.d.dots('#B8862A', '#7A5A1A', 8, 1.3)}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.8"/>` +
  `<path d="M236 236V140Q290 92 344 140V236Z" fill="#5A1A1A" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/>` +
  `<path d="M210 236h160v-40h-160z" fill="${C.gold}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.47"/>`;
const d26court: SceneFn = (k) => ({
  sky: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="${k.d.vgrad([[0, '#1A0E14'], [1, '#4A1E1A']], k.top, 240)}"/>`,
  far: `<g opacity="0.7">${[30, 110, 370].map((x) => `<rect x="${x - 10}" y="20" width="20" height="216" fill="${k.d.dots('#7A5A2A', '#4A3A1A', 7, 1)}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/>`).join('')}</g>` + glow(k.d, 290, 140, 160, '#FF9A3A', 0.3),
  mid: ground(236, '#3A1A14', 21) + throne(k) + lamp(k.d, 196, 236, 1.2) + lamp(k.d, 384, 236, 1.2),
  near: noble(k.d, 'ravana', { x: 296, y: 200, s: 0.95, pose: 'sit', facing: -1 }) + veera(k, { x: 110, y: 240, s: 1.3, pose: 'bound', face: 'calm', aura: false, rim: '#FFB070' }) + coils(k.d, 110, 240, 130, 24),
  fx: embers(k.d, 269, 8, 180, 160, 400, 240),
  focus: [60, 40, 360, 240],
});

const d27burn: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k, '#FFB040') + smokeSky(k, 290),
  far: lanka(k.d, 271, 186, { night: true, burning: true, scale: 0.75 }) + haze(k.d, 186, 40, '#C8341E', 0.45),
  mid: lanka(k.d, 272, 236, { night: true, burning: true, scale: 1.1 }) + roofFire(k, 1.0),
  near:
    show(speedLines(273, 150, 120, -1, 0.4, 80, 50, 10, '#FFD08A'), 1.6, 0.5) +
    wrath(k, 27, { x: 220, y: 96, s: 1.25, pose: 'leap', rot: -6, mace: true, tailFire: true, rim: '#FFB050', acts: [{ k: 'arc', t: 0.1, d: 2.2, v: { dx: -230, dy: 70, hy: 60, dr: 14 } }] }),
  fx: embers(k.d, 274, 30, 0, 40, 400, 240),
  focus: [80, 0, 360, 200],
  hold: 6500,
});

/** flames bursting up along the rooftops, left to right, as his tail passes */
const roofFire = (k: Kit, t0: number) => {
  const r = rng(276);
  let out = '';
  for (let i = 0; i < 12; i++) {
    const x = -10 + i * 36 + r() * 14;
    const y = 150 + r() * 40;
    const t = t0 + i * 0.16 + r() * 0.1;
    out += act(glow(k.d, x, y - 8, 34, '#FF8A2A', 0.6) + fireTongue(x, y, 1.1 + r() * 0.7, i + 20), { k: 'from', t, d: 0.6, o: [x, y], v: { ds: 0.05 }, e: 'back' });
  }
  return out;
};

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
  focus: [40, 40, 380, 242],
});

/** Day 27 pre1: the fire does not burn him — Sita prays in the grove */
const d27pray: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 240) + upperStars(k, '#FFB040') + smokeSky(k, 290),
  far: lanka(k.d, 278, 200, { night: true, scale: 0.8, tone: 'dark' }) + haze(k.d, 200, 40, '#8A2A1A', 0.5),
  mid: ground(226, '#1E2A1E', 23) + tree(k.d, 279, 70, 230, 1.0, 'ashoka', { dark: true }) + sita(k.d, { x: 60, y: 236, s: 0.95, gesture: 'sorrow' }),
  near: veera(k, { x: 250, y: 236, s: 2.1, pose: 'veera', face: 'smile', tailFire: true, rim: '#FFD08A' }),
  fx: embers(k.d, 280, 20, 120, 40, 400, 240),
  focus: [40, 30, 330, 236],
});

/** Day 27 post1: Sita's grove untouched; he cools his tail in the sea */
const d27sea: SceneFn = (k) => ({
  sky: sky(k.d, 'fire', k.top, k.bot, 220) + upperStars(k, '#FFB040') + smokeSky(k, 294),
  far: lanka(k.d, 281, 180, { night: true, burning: true, scale: 0.6 }) + `<g transform="translate(250 176)">${tree(k.d, 282, 0, 0, 0.6, 'ashoka')}</g>` + glow(k.d, 250, 160, 30, '#BFF0A0', 0.4),
  mid: ocean(k.d, 283, 196, { rows: 3, light: '#6A3A4A', mid: '#3A2A4A', deep: '#1A1A3A', foam: '#FFB070' }),
  near: veera(k, { x: 140, y: 214, s: 1.3, pose: { ...POSES.namaste, tail: [-140, -20] }, face: 'calm', rim: '#FFB070' }) + `<ellipse cx="72" cy="216" rx="24" ry="5" fill="#E8F0FF" opacity="0.7"/>` + `<path d="M60 210q4 -16 0 -26M80 212q4 -12 -2 -22" fill="none" stroke="#E8E0D8" stroke-width="3" opacity="0.5" stroke-linecap="round"/>`,
  fx: embers(k.d, 284, 14, 160, 40, 400, 200),
  focus: [40, 60, 300, 222],
});

// ---------------------------------------------------------------------------
// Act 7 — the mountain

const d28fallen: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 140),
  far: hills(k.d, 281, 196, 18, '#1A2236', { w: 2 }) + tent(70, 198, 0.8, '#5A2A2A') + tent(330, 196, 0.7, '#5A2A2A') + haze(k.d, 200, 30, '#2A3A5A', 0.5),
  mid: ground(216, '#22201E', 21) + `<rect x="120" y="214" width="150" height="10" rx="4" fill="${C.verm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/>`,
  near:
    noble(k.d, 'lakshmana', { x: 138, y: 210, s: 1.05, pose: 'lie' }) +
    noble(k.d, 'rama', { x: 262, y: 232, s: 1.12, pose: 'kneelGrieve', facing: -1 }) +
    noble(k.d, 'sushena', { x: 60, y: 232, s: 0.95, pose: 'speak' }) +
    lamp(k.d, 110, 226, 1.1) +
    (k.v > 0 ? veera(k, { x: 318, y: 120, s: 0.6, pose: 'soar', rot: -20, mace: true }) : ''),
  fx: '',
  focus: [30, 90, 330, 236],
});

const d28north: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 230) + upperStars(k) + stars(k.seed, 40, 0, 0, 400, 160) + moon(k.d, 80, 60, 16, true),
  far: mountains(k.d, 287, 220, [{ x: 80, h: 60, w: 220 }, { x: 330, h: 90, w: 240 }], { fill: '#1E2A44', stripe: '#3A4A6A' }) + haze(k.d, 220, 50, '#2A3A5A', 0.6),
  mid: hills(k.d, 288, 236, 12, '#141C2E', { w: 2 }),
  near: speedLines(289, 160, 140, -1, 0.5, 120, 80, 14, '#BFD4F0') + wrath(k, 28, { x: 250, y: 110, s: 1.3, pose: 'fly', mace: true, face: 'fierce', rim: '#BFD4F0' }),
  fx: '',
  focus: [100, 20, 380, 200],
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
  focus: [80, 60, 340, 236],
});

/** Day 29 pre1: he lifts the whole Dronagiri mountain */
const d29mountain: SceneFn = (k) => ({
  sky: himalayaNight(k),
  far: himalayaFar(k),
  mid: mountains(k.d, 292, 250, [{ x: 120, h: 80, w: 220 }, { x: 320, h: 60, w: 200 }], { fill: '#24345A', stripe: '#4A5A88', snow: '#E8E8F0' }) + debris(294, 210, 150, 80, 14, '#5A6A8A'),
  near: herbMountain(k.d, 232, 64, 1.05) + wrath(k, 29, { x: 200, y: 168, s: 1.5, pose: 'lift', mace: true, rim: '#C8F0A0' }) + speedLines(295, 200, 220, 0, 1, 50, 80, 8, '#BFD4F0'),
  fx: '',
  focus: [90, 0, 340, 240],
});

/** Day 29 post0: Bharata's arrow — he falls, then rises */
const d29bharata: SceneFn = (k) => ({
  sky: sky(k.d, 'night', k.top, k.bot, 230) + upperStars(k) + stars(k.seed, 30, 0, 0, 400, 120) + moon(k.d, 340, 40, 16),
  far: hills(k.d, 296, 210, 14, '#1E2A3A', { w: 2 }) + `<g opacity="0.85">${[60, 96, 140].map((x, i) => `<path d="M${x} 214V${180 - i * 8}h16V214z" fill="#3A3448" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.03"/><path d="M${x - 2} ${180 - i * 8}q10 -14 20 0z" fill="${C.gold}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.92"/>`).join('')}</g>` + haze(k.d, 214, 30, '#2A3A5A', 0.6),
  mid: ground(232, '#1E1E26', 24),
  near:
    noble(k.d, 'bharata', { x: 90, y: 240, s: 1.1, pose: 'archer' }) +
    arrow(214, 112, 70, -28, '#FFE6A0') + speedLines(320, 160, 140, -1, 0.5, 40, 10, 4, '#FFE6A0') +
    impact(k.d, 236, 96, 16) +
    herbMountain(k.d, 300, 70, 0.6, 8) +
    veera(k, { x: 262, y: 110, s: 0.95, pose: 'fall', rot: -30, face: 'hurt', aura: false }),
  fx: '',
  focus: [50, 40, 340, 240],
});

/** Day 29 post1 / Day 30 pre: carrying the mountain through the night */
const flight = (dawn: number): SceneFn => (k) => ({
  sky: sky(k.d, dawn > 0.5 ? 'sunrise' : 'predawn', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, Math.round(40 * (1 - dawn)), 0, 0, 400, 140) + (dawn > 0 ? glow(k.d, 400, 240, 220 * dawn, '#FFB060', 0.6) : '') + moon(k.d, 60, 50, 14, true) + skyBanks(k, 296, dawn > 0.5 ? 380 : 60, dawn > 0.5 ? { lit: '#E8906A', fill: '#5A3A5E', shade: '#1E1430', glowC: '#FFB060' } : undefined),
  far: hills(k.d, 297, 226, 18, '#1E2A44', { w: 2 }) + (dawn > 0.5 ? tent(320, 228, 0.6) + tent(350, 230, 0.5, C.turm) : '') + haze(k.d, 226, 50, dawn > 0 ? '#C87A6A' : '#2A3A6A', 0.5),
  mid: cloud(k.d, rng(298), 40, 200, 140, 30, { fill: '#3A4E78', shade: '#1F2E50', drift: 14 }),
  near:
    show(speedLines(299, 150, 140, -1, 0.3, 120, 100, 14, '#E8F0FF'), 1.0, 0.6) +
    act(
      act(herbMountain(k.d, 250, 70, 0.95, 8), { k: 'from', t: 0.2, d: 1.8, o: [250, 70], v: { dy: 70, ds: 0.85 }, e: 'back' }) +
        wrath(k, 29, { x: 220, y: 140, s: 1.2, pose: { ...POSES.fly, fa: [176, 186] }, face: 'fierce' }) +
        herbs(k, 300, 10, 200, 20, 320, 90),
      { k: 'from', t: 0, d: 3.2, o: [220, 140], v: { dx: -120, dy: 30 }, e: 'out' },
    ),
  fx: '',
  focus: [80, -10, 380, 190],
  hold: 6500,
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
  mid: ground(218, '#5A3A2A', 25) + `<rect x="150" y="216" width="140" height="10" rx="4" fill="${C.verm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/>`,
  near:
    act(noble(k.d, 'lakshmana', { x: 200, y: 232, s: 1.05, pose: { ...POSES.kneelGrieve, torso: 10, head: -10 } }), { k: 'from', t: 1.6, d: 1.8, o: [200, 232], v: { dr: 22, dy: 8 }, e: 'out' }) +
    noble(k.d, 'sushena', { x: 120, y: 236, s: 0.95, pose: 'bless' }) +
    acts(glow(k.d, 160, 170, 30, '#C8F08A', 0.9, anim('hl-pulse', 2)), [{ k: 'from', t: 0.4, d: 1.4, o: [160, 170], v: { ds: 0.2 }, e: 'out' }]) +
    veera(k, { x: 320, y: 238, s: 1.1, pose: 'namaste', facing: -1, face: 'smile' }),
  fx: show(motes(k.d, 304, 14, 100, 120, 260, 220, '#C8F08A'), 0.8, 1.2),
  focus: [60, 80, 360, 238],
  hold: 6000,
});

/** Day 30 post1: Rama embraces Hanuman */
const d30embrace: SceneFn = (k) => ({
  sky: sky(k.d, 'sunrise', k.top, k.bot, 220) + upperClouds(k, '#FCE2C0', '#F0B070') + lightRays(k.d, 210, 150, 420, 22, 0, Math.PI * 2, '#FFE38A', 0.4) + sun(k.d, 210, 200, 56, { halo: 1.8, face: false }),
  far: hills(k.d, 305, 206, 16, '#7A4A3A', { w: 2 }) + army(k, 212, 12, 0.3, 306) + haze(k.d, 212, 30, '#FCE2C0', 0.5),
  mid: ground(222, '#5A3A2A', 26),
  near: veera(k, { x: 186, y: 240, s: 1.2, pose: { ...POSES.bow, torso: 14 }, face: 'closed' }) + act(noble(k.d, 'rama', { x: 236, y: 240, s: 1.16, pose: 'embrace', facing: -1 }), { k: 'from', t: 0.3, d: 1.6, o: [236, 240], v: { dx: 34 }, e: 'out' }),
  fx: motes(k.d, 307, 20, 60, 40, 360, 220),
  focus: [80, 60, 320, 240],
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
  '11pre0': d11south,
  '12pre0': d12desert,
  '13post0': d13cave,
  '14pre0': d14deadline,
  '15pre0': d15shore,
  '16pre0': d16sampati,
  '19post0': d19leap,
  '22pre0': d22simhika,
  '24pre0': d24night,
  '28pre0': d28fallen,
  '17pre0': d17who,
  '17pre1': d17boast,
  '17post0': d17silent,
  '18pre0': d18ask,
  '18pre1': d18remember,
  '18pre2': d18rise,
  '18post0': d18vast,
  '18post1': d18bows,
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
  '25pre0': d25grove,
  '25pre1': d25watch,
  '25post0': d25ring,
  '25post1': d25jewel,
  '26pre0': d26battle,
  '26pre1': d26indrajit,
  '26post0': d26bound,
  '26post1': d26court,
  '27pre0': d27alight,
  '27pre1': d27pray,
  '27post0': d27burn,
  '27post1': d27sea,
  '28post0': d28north,
  '29pre0': d29herbs,
  '29pre1': d29mountain,
  '29post0': d29bharata,
  '29post1': flight(0),
  '30pre0': flight(0.3),
  '30pre1': flight(0.7),
  '30post0': d30wake,
  '30post1': d30embrace,
};
