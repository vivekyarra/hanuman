// ACT 1 — The Child Who Leapt for the Sun (Days 1–4): per-line panels.
import { altar, hut, lamp } from './arch';
import { airavata, seal, vajra } from './beasts';
import { anim, C, glow, n, rng } from './core';
import { act, acts, burst, hide, show } from './motion';
import { haze, impact, speedLines } from './atmos';
import { mouthAt, noble, POSES, vanara, type Pose } from './figures';
import { cliff, grass, ground, hills, lotus, mountains, tree } from './land';
import { birds, bolt, cloud, lightRays, mango, mangoParts, mist, motes, sky, sun, windCurl, stars } from './sky';
import { upperClouds, upperStars, type Kit, type SceneFn } from './stage';
import { pond } from './water';

const dawnPeaks = (k: Kit, base = 192) =>
  mountains(k.d, 11, base, [
    { x: 30, h: 74, w: 170 },
    { x: 370, h: 86, w: 180 },
    { x: 150, h: 52, w: 150 },
    { x: 260, h: 44, w: 160 },
  ], { fill: '#5A3460', fill2: '#4A2C58', stripe: '#8A4A72', line: '#2B1A2A', w: 2 });

const cloudBank = (k: Kit, y: number, fill: string = C.cream, shade = '#E4CFA4', line: string = C.ink) => {
  const r = rng(k.seed + y);
  let out = '';
  for (let x = -40; x < 420; x += 70 + r() * 30) out += cloud(k.d, r, x, y + r() * 10, 90 + r() * 50, 34 + r() * 12, { fill, shade, line, drift: 18 + r() * 10 });
  return out;
};

// ---- Day 1 ----------------------------------------------------------------
const d1wake: SceneFn = (k) => ({
  sky: sky(k.d, 'dawn', k.top, k.bot, 200) + upperStars(k) + stars(k.seed, 18, 0, 0, 400, 90) + upperClouds(k, '#C88A8A', '#6A3A5A', '#3A1A2A') + sun(k.d, 292, 168, 30, { halo: 1.4 }),
  far: dawnPeaks(k) + mist(200, 192, 520, 26, '#F2B24A', 0.35, 30),
  mid:
    mountains(k.d, 4, 214, [{ x: 330, h: 40, w: 220 }], { fill: '#3A2440', stripe: '#6A3A5A', w: 2 }) +
    cliff(k.d, 7, [[-30, 150], [30, 140], [100, 134], [150, 142], [176, 166], [196, 250]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }) +
    tree(k.d, 3, 46, 142, 0.72, 'mango'),
  near: vanara(k.d, 'child', { x: 128, y: 138, s: 1.2, pose: 'raise' }) + grass(4, 70, 160, 140, C.deepLeaf, 8),
  fx: birds(5, 5, 250, 120, 60) + glow(k.d, 292, 168, 120, '#FFB040', 0.25),
  focus: [30, 70, 250, 214],
});

// The Day 1 cinematic: the sun ripens into a mango, the child springs and
// grows on the wind, swallows it whole, and Indra's vajra strikes him down.
const SUN1: [number, number] = [262, 92];
const d1see: SceneFn = (k) => {
  const m = mangoParts(k.d, 50);
  const at = (t: number) => ({ o: [0, 0] as const, t });
  // the blazing sun pulses twice, then its fire draws in and goes out…
  const blaze = acts(sun(k.d, SUN1[0], SUN1[1], 54, { halo: 0.7 }), [
    { k: 'pulse', t: 0.2, d: 1.1, o: SUN1, v: { ds: 1.1 } },
    { k: 'pulse', t: 1.3, d: 1.0, o: SUN1, v: { ds: 1.16 } },
    { k: 'to', t: 2.1, d: 1.2, o: SUN1, v: { ds: 0.55, dr: 40 }, e: 'in' },
    { k: 'out', t: 2.5, d: 0.9 },
  ]);
  // …and in its place hangs a ripe mango: the corona curls into a stem and two leaves
  const fruit =
    act(glow(k.d, 0, 0, 120, '#FFFBEA', 0.95), { k: 'fl', t: 2.5, d: 1.4 }) +
    acts(m.stem, [{ k: 'from', ...at(3.0), d: 0.9, o: m.stemAt, v: { ds: 0.05, dr: -30 }, e: 'back' }, { k: 'in', t: 3.0, d: 0.3 }]) +
    acts(m.body, [{ k: 'from', ...at(2.5), d: 1.3, v: { ds: 1.3 }, e: 'out' }, { k: 'in', t: 2.5, d: 1.0 }]) +
    show(m.blush, 3.2, 1.2) +
    show(m.shine, 3.5, 0.6) +
    acts(m.glint, [{ k: 'from', t: 4.1, d: 1.0, o: m.glintAt, v: { ds: 0.1, dr: -90 }, e: 'out' }, { k: 'fl', t: 4.1, d: 1.0 }]) +
    acts(m.glint, [{ k: 'from', t: 6.6, d: 1.0, o: m.glintAt, v: { ds: 0.1, dr: -90 }, e: 'out' }, { k: 'fl', t: 6.6, d: 1.0 }]);
  return {
    sky:
      sky(k.d, 'sunrise', k.top, k.bot, 210) +
      upperClouds(k, '#FCE2C0', '#F0B070') +
      lightRays(k.d, SUN1[0], SUN1[1], 330, 14, 0, Math.PI * 2, '#FFE38A', 0.22) +
      glow(k.d, SUN1[0], SUN1[1], 150, '#FFE6A0', 0.5) +
      blaze +
      `<g transform="translate(${SUN1[0]} ${SUN1[1]})">${fruit}</g>`,
    far: cloud(k.d, rng(2), 300, 196, 140, 40, { fill: '#FCE2C0', shade: '#F0B070', drift: 22 }) + cloud(k.d, rng(3), 150, 210, 120, 34, { fill: '#FCE2C0', shade: '#F0B070', drift: 26 }),
    mid: cliff(k.d, 9, [[-30, 196], [40, 186], [110, 188], [150, 202], [168, 250]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }),
    // he sees it: a hungry little hop, then another
    near: vanara(k.d, 'child', { x: 96, y: 189, s: 1.45, pose: 'gaze', face: 'wonder', acts: [{ k: 'hop', t: 4.4, d: 0.6, v: { hy: 9 } }, { k: 'hop', t: 5.1, d: 0.6, v: { hy: 6 } }] }),
    fx: motes(k.d, 4, 10, 160, 40, 360, 200),
    hold: 8500,
  };
};

const d1leap: SceneFn = (k) => {
  const sky0 = '#FCE2C0';
  const fly = { x: 232, y: 112, s: 1.9, pose: 'leap' as const, rot: -6, glow: '#FFD36A' };
  // clouds stream past him once he is airborne
  let stream = '';
  const r = rng(31);
  for (let i = 0; i < 5; i++) {
    const cy = 40 + r() * 170;
    stream += act(cloud(k.d, r, 430 + r() * 60, cy, 90 + r() * 60, 28 + r() * 12, { fill: sky0, shade: '#F0B070' }), { k: 'to', t: 1.5 + i * 0.7, d: 3.2 + r(), v: { dx: -640 }, e: 'lin' });
  }
  return {
    sky: sky(k.d, 'sunrise', k.top, k.bot, 230) + upperClouds(k, sky0, '#F0B070') + mango(k.d, 336, 56, 30),
    far: cloud(k.d, rng(6), 250, 150, 120, 36, { fill: sky0, shade: '#F0B070', drift: 16 }) + cloud(k.d, rng(7), 20, 90, 110, 32, { fill: sky0, shade: '#F0B070', drift: 20 }),
    mid: cliff(k.d, 12, [[-30, 222], [30, 212], [70, 216], [86, 250]], k.bot + 20, { fill: '#7A5A4A', lump: '#94705A' }) + cloudBank(k, 236, sky0, '#F0B070') + stream,
    near:
      // he crouches, tail coiled, gathers himself…
      hide(vanara(k.d, 'child', { x: 58, y: 216, s: 1.3, pose: 'crouch', face: 'wonder', acts: [{ k: 'to', t: 0.2, d: 1.0, o: [58, 216], v: { ds: 0.94 }, e: 'in' }] }), 1.25, 0.08) +
      burst(60, 214, 1.25, 10, 26, ['#B48A6A', '#E0C09A', '#8A6A4A'], 5) +
      // …and springs: the wind trail unrolls behind him
      show(
        windCurl(120, 170, 10, C.cream, 2.4) +
          windCurl(96, 150, 7, C.cream, 2) +
          `<path d="M60 196Q130 150 190 126M52 176Q110 140 170 118" fill="none" stroke="${C.cream}" stroke-width="2" stroke-dasharray="6 8" opacity="0.8"/>`,
        1.4,
        0.8,
      ) +
      show(speedLines(13, 190, 128, -1, 0.5, 120, 70, 10, '#FFF6D8'), 2.2, 0.6) +
      // mid-flight he grows: a ring of light and he swells to twice his size
      act(`<circle cx="${fly.x}" cy="${fly.y - 30}" r="80" fill="none" stroke="#FFF2C0" stroke-width="5"/>`, { k: 'fl', t: 2.3, d: 1.0 }) +
      act(act(`<circle cx="${fly.x}" cy="${fly.y - 30}" r="90" fill="none" stroke="#FFE38A" stroke-width="3"/>`, { k: 'from', t: 2.3, d: 1.0, o: [fly.x, fly.y - 30], v: { ds: 0.3 }, e: 'out' }), { k: 'fl', t: 2.3, d: 1.1 }) +
      show(vanara(k.d, 'child', { ...fly, bob: 2.6, acts: [{ k: 'arc', t: 1.25, d: 1.3, v: { dx: -170, dy: 96, hy: 40, dr: 30 } }, { k: 'from', t: 2.3, d: 1.0, v: { ds: 0.55 }, e: 'back' }] }), 1.22, 0.06),
    fx: motes(k.d, 8, 12, 150, 40, 380, 220),
    hold: 8000,
  };
};

/** Day 1 post0: the bite — a close-up lunge, jaws wide; then CHOMP: cheeks ballooning */
const lunge: Pose = { torso: 64, head: -34, fa: [-30, -60], ba: [-60, -90], fl: [-60, -96], bl: [-84, -120], tail: [-150, -30], root: 'hip' };
const d1reach: SceneFn = (k) => {
  const fig = { x: 176, y: 200, s: 3.1, pose: lunge, rot: -22, rim: '#FFF2B0' };
  const [mx, my] = mouthAt('child', fig);
  const M: [number, number] = [316, 36];
  const T = 3.0; // the chomp
  const child =
    hide(vanara(k.d, 'child', { ...fig, face: 'bite' }), T, 0.08) +
    show(vanara(k.d, 'child', { ...fig, face: 'puff', acts: [{ k: 'pulse', t: T + 0.05, d: 0.7, o: [mx, my], v: { ds: 1.06 } }, { k: 'pulse', t: T + 1.6, d: 0.9, o: [mx, my], v: { ds: 1.03 } }] }), T, 0.08);
  return {
    sky:
      sky(k.d, 'heaven', k.top, k.bot, 240) +
      upperStars(k) +
      hide(`<g filter="${k.d.blur(3)}">${lightRays(k.d, M[0], M[1], 560, 40, 0, Math.PI * 2, '#FFF4D0', 0.16)}</g>` + glow(k.d, M[0], M[1], 380, '#FFF6DC', 0.55), T + 0.1, 1.8),
    far: cloudBank(k, 238, '#F8E0A6', '#E9B65C') + haze(k.d, 230, 60, '#FFE9B0', 0.7),
    mid:
      hide(glow(k.d, M[0], M[1], 210, '#FFF2C0', 0.7), T, 1.2) +
      // the mango-sun is pulled into his jaws
      hide(acts(mango(k.d, M[0], M[1], 62, 0.8), [{ k: 'to', t: 2.2, d: T - 2.2, o: M, v: { dx: mx - M[0], dy: my - M[1], ds: 0.28, dr: 20 }, e: 'in' }]), T, 0.06) +
      // the world dims: the sun is gone from the sky
      show(`<rect x="-80" y="${n(k.top - 20)}" width="560" height="${n(k.bot - k.top + 40)}" fill="#1C1430" opacity="0.55"/>`, T + 0.1, 1.8),
    near:
      speedLines(13, 120, 190, -1, 0.75, 110, 90, 12, '#FFF6D8') +
      glow(k.d, 200, 110, 90, '#FFF2C0', 0.45) +
      act(child, { k: 'from', t: 0, d: 2.6, o: [fig.x, fig.y], v: { dx: -80, dy: 70, ds: 0.78 }, e: 'out' }) +
      // juice and light spray from the bite; the swallowed sun glows in his cheeks
      act(glow(k.d, mx, my, 70, '#FFE38A', 0.95), { k: 'fl', t: T, d: 1.2 }) +
      burst(mx, my, T, 26, 80, ['#FFE36A', '#FFB030', '#FFF6C0', '#F07A1E'], 9) +
      burst(mx, my, T + 0.1, 16, 46, ['#FFFFFF', '#FFE36A'], 4) +
      show(act(glow(k.d, mx - 10, my + 4, 34, '#FFC23A', 0.45), { k: 'pulse', t: T + 0.8, d: 1.6, o: [mx, my], v: { ds: 1.2 } }), T + 0.2, 0.6),
    fx: hide(motes(k.d, 9, 16, 60, 20, 400, 230), T, 1),
    focus: [100, -40, 400, 220],
    shake: [T],
    hold: 9000,
  };
};

const d1tremble: SceneFn = (k) => {
  const fig = { x: 256, y: 124, s: 1.4, pose: 'reach' as const, rot: 10 };
  const [mx, my] = mouthAt('child', fig);
  const S: [number, number] = [316, 82];
  const T = 1.6; // the vajra
  return {
    sky:
      sky(k.d, 'dusk', k.top, k.bot, 240) +
      upperStars(k) +
      upperClouds(k, '#3A4E78', '#25365E', '#0E1A33') +
      // the dark before the sun is let go
      hide(`<rect x="-80" y="${n(k.top - 20)}" width="560" height="${n(k.bot - k.top + 40)}" fill="#0E0A1E" opacity="0.5"/>`, T + 0.8, 2.4) +
      // Surya, spat out, rises back into the sky
      acts(sun(k.d, S[0], S[1], 40), [{ k: 'from', t: T + 0.2, d: 1.8, o: S, v: { dx: mx - S[0], dy: my - S[1], ds: 0.12 }, e: 'out' }, { k: 'in', t: T + 0.2, d: 0.3 }]) +
      act(`<g opacity="0.32">${airavata(k.d, 110, 120, 0.9, { vajraUp: false })}</g>`, { k: 'in', t: 0, d: 1.4, v: { o0: 0.2 } }),
    far:
      cloud(k.d, rng(21), -40, 120, 200, 70, { fill: '#25365E', shade: C.night, line: '#0E1A33', drift: 14 }) +
      cloud(k.d, rng(22), 40, 168, 190, 56, { fill: '#3A4E78', shade: '#25365E', line: '#0E1A33', drift: 18 }),
    mid: cloudBank(k, 236, '#C9A0A0', '#8C5A6A', '#2B1A2A'),
    near:
      // cheeks full of sun… until the vajra strikes his jaw
      hide(vanara(k.d, 'child', { ...fig, face: 'puff', glow: '#FFC23A', acts: [{ k: 'hop', t: 0.4, d: 1.0, v: { hy: 3 } }] }), T + 0.05, 0.08) +
      show(vanara(k.d, 'child', { ...fig, face: 'hurt', jaw: 'bruise', acts: [{ k: 'to', t: T + 0.1, d: 2.6, v: { dx: -40, dy: 92, dr: -130, ds: 0.85 }, e: 'in' }] }), T + 0.05, 0.08),
    fx:
      act(bolt(k.d, 70, 10, mx, my, 3, 3, 4), { k: 'fl', t: T - 0.05, d: 0.9 }) +
      act(bolt(k.d, 90, 0, mx - 4, my + 2, 5, 2.4, 2), { k: 'fl', t: T + 0.25, d: 0.45 }) +
      act(glow(k.d, mx, my, 60, '#E8F0FF', 1), { k: 'fl', t: T, d: 0.8 }) +
      burst(mx, my, T + 0.05, 14, 40, ['#FFFFFF', '#C8D8FF', '#FFE38A'], 3) +
      birds(8, 6, 220, 60, 80, '#2B1A2A'),
    focus: [60, 20, 390, 230],
    flash: [T],
    shake: [T],
    hold: 8500,
  };
};

// ---- Day 2 ----------------------------------------------------------------
const rain = (k: Kit, op = 0.35) => {
  let p = '';
  const r = rng(k.seed + 3);
  for (let i = 0; i < 70; i++) {
    const x = r() * 440 - 20;
    const y = k.top + r() * (k.bot - k.top);
    p += `M${n(x)} ${n(y)}l-5 14`;
  }
  return `<g ${anim('hl-rain', 0.7)}><path d="${p}" stroke="#BFD4F0" stroke-width="1.2" opacity="${op}"/></g>`;
};
const stormClouds = (k: Kit, y: number) => {
  const r = rng(k.seed + y);
  let out = '';
  for (let x = -50; x < 420; x += 80 + r() * 30) out += cloud(k.d, r, x, y + r() * 14, 120 + r() * 50, 44 + r() * 14, { fill: '#3A4E78', shade: '#1F2E50', line: C.night, drift: 16 + r() * 10 });
  return out;
};

const d2ride: SceneFn = (k) => ({
  sky: sky(k.d, 'storm', k.top, k.bot, 240) + upperClouds(k, '#3A4E78', '#1F2E50', C.night) + bolt(k.d, 330, -10, 370, 120, 7, 3, 5) + bolt(k.d, 40, -10, 20, 90, 9, 2.4, 7),
  far: stormClouds(k, 150),
  mid: airavata(k.d, 168, 200, 1.12),
  near: stormClouds(k, 244),
  fx: rain(k),
});

const d2raise: SceneFn = (k) => ({
  sky: sky(k.d, 'storm', k.top, k.bot, 240) + upperClouds(k, '#3A4E78', '#1F2E50', C.night) + sun(k.d, 336, 58, 30, { tone: 'red' }),
  far: stormClouds(k, 130),
  mid: airavata(k.d, 120, 214, 0.95, { vajraUp: false }) + vajra(k.d, 132, 60, 1.5, 24),
  near: stormClouds(k, 246) + vanara(k.d, 'child', { x: 300, y: 104, s: 0.85, pose: 'reach', rot: 20, face: 'bite' }),
  fx: rain(k, 0.25),
});

const d2climb: SceneFn = (k) => ({
  sky: sky(k.d, 'storm', k.top, k.bot, 240) + upperClouds(k, '#3A4E78', '#1F2E50', C.night) + sun(k.d, 300, 30, 40, { tone: 'red' }) + bolt(k.d, 40, -10, 80, 110, 4, 2.6, 6),
  far: stormClouds(k, 120),
  mid: stormClouds(k, 200),
  near: vanara(k.d, 'child', { x: 196, y: 132, s: 1.35, pose: 'leap', rot: -18, glow: '#FFD36A', face: 'joy' }) + stormClouds(k, 256),
  fx: rain(k, 0.3),
});

const d2strike: SceneFn = (k) => ({
  sky: sky(k.d, 'storm', k.top, k.bot, 240) + upperClouds(k, '#3A4E78', '#1F2E50', C.night) + sun(k.d, 330, 50, 30, { tone: 'red' }),
  far: stormClouds(k, 160),
  mid: glow(k.d, 230, 110, 170, '#FFF6D0', 0.6, anim('hl-pulse', 0.9)) + bolt(k.d, 30, -120, 232, 88, 12, 8),
  near:
    vanara(k.d, 'child', { x: 250, y: 150, s: 2.0, pose: 'struck', face: 'hurt', jaw: 'bruise', rim: '#E8F2FF' }) +
    impact(k.d, 232, 88, 13, '#FFF6D0') +
    speedLines(22, 250, 140, 1, 1.4, 60, 90, 10, '#E8F2FF') +
    stormClouds(k, 262),
  fx: `<rect x="-40" y="${n(k.top - 40)}" width="480" height="${n(k.bot - k.top + 80)}" fill="#FFF6D0" opacity="0" ${anim('hl-flash', 3)}/>`,
});

const d2fall: SceneFn = (k) => ({
  sky: sky(k.d, 'still', k.top, k.bot, 240) + upperClouds(k, '#9C8C8A', '#6A5A60') + sun(k.d, 336, 40, 22, { tone: 'pale', face: false }),
  far: mountains(k.d, 31, 250, [{ x: 80, h: 90, w: 190 }, { x: 320, h: 110, w: 200 }, { x: 200, h: 60, w: 180 }], { fill: '#5A5470', fill2: '#4A4460', stripe: '#7A7090' }),
  mid: cloud(k.d, rng(2), 20, 90, 120, 34, { fill: '#D8C3A0', shade: '#9C8C8A', drift: 12 }) + cloud(k.d, rng(3), 260, 150, 130, 34, { fill: '#D8C3A0', shade: '#9C8C8A', drift: 14 }),
  near:
    `<path d="M220 10L206 80M240 4L228 74M200 20L190 70" stroke="${C.cream}" stroke-width="2" stroke-linecap="round" opacity="0.6"/>` +
    vanara(k.d, 'child', { x: 198, y: 120, s: 1.5, pose: 'fall', rot: 10, face: 'closed', jaw: 'bruise' }),
  fx: '',
});

// ---- Day 3 ----------------------------------------------------------------
const caveArch = (k: Kit) =>
  `<path d="M-40 ${n(k.top - 40)}H440V${n(k.bot + 40)}H-40Z M40 250 C30 120 110 40 200 36 C300 40 372 120 360 250Z" fill="${k.d.vgrad([[0, '#3A2A2A'], [1, '#1A1214']], k.top, 240)}" fill-rule="evenodd"/>` +
  `<path d="M40 250 C30 120 110 40 200 36 C300 40 372 120 360 250" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="2.35"/>` +
  `<path d="M52 250 C44 130 118 54 200 50 C290 54 358 130 348 250" fill="none" stroke="#8A6A4A" stroke-width="2.4" opacity="0.6"/>`;

const d3grieve: SceneFn = (k) => ({
  sky: sky(k.d, 'still', k.top, k.bot, 240),
  far: mountains(k.d, 41, 200, [{ x: 120, h: 60, w: 180 }, { x: 290, h: 70, w: 200 }], { fill: '#7A7090', fill2: '#6A6080', stripe: '#9A90A8' }),
  mid: ground(200, '#4A3A34', 3) + caveArch(k),
  near:
    noble(k.d, 'vayu', { x: 206, y: 226, s: 1.32, pose: 'cradle' }) +
    vanara(k.d, 'child', { x: 214, y: 166, s: 0.9, pose: 'lie', rot: -14, face: 'closed', jaw: 'bruise' }) +
    lamp(k.d, 110, 232, 1.2),
  fx: glow(k.d, 214, 168, 50, '#FFE38A', 0.3),
  focus: [90, 96, 320, 236],
});

const d3still: SceneFn = (k) => {
  const limp = (x: number) => `<path d="M${x} 210V120" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.8"/><path d="M${x} 122q4 18 0 40q-6 -4 -10 2q2 -22 10 -42z" fill="${C.verm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.14"/>`;
  return {
    sky: sky(k.d, 'still', k.top, k.bot, 210) + upperClouds(k, '#B8A8A0', '#8C7C7A') + sun(k.d, 300, 70, 24, { tone: 'pale', face: false, halo: 0.5 }),
    far: hills(k.d, 8, 196, 30, '#8A8060', { w: 2 }),
    mid:
      ground(206, '#9A8A5A', 5) +
      pond(k.d, 210, 222, 170, 22) +
      `<g transform="skewX(-6)">${tree(k.d, 21, 90, 206, 0.8, 'mango', { sway: false })}</g>` +
      tree(k.d, 22, 340, 206, 0.6, 'bare', { sway: false }) +
      limp(150),
    near: lotus(170, 220, 0.8, '#B89A8A', 0.3) + lotus(250, 224, 0.7, '#B89A8A', 0.2) + birds(4, 3, 300, 200, 40) + grass(5, 0, 400, 236, '#6A6A3A', 7),
    fx: mist(200, 180, 600, 60, '#E8D9BC', 0.25),
  };
};

const d3gods: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 240) + upperStars(k) + lightRays(k.d, 200, -20, 300, 12, 0.6, 2.5, '#FFF2C0', 0.25),
  far:
    cloud(k.d, rng(31), 20, 92, 120, 34, { fill: '#F8E0A6', shade: '#E9B65C' }) +
    cloud(k.d, rng(32), 270, 86, 120, 34, { fill: '#F8E0A6', shade: '#E9B65C' }) +
    noble(k.d, 'god', { x: 70, y: 74, s: 0.62, pose: 'bless' }) +
    noble(k.d, 'indra', { x: 325, y: 68, s: 0.62, pose: 'bless', facing: -1 }) +
    noble(k.d, 'sage', { x: 120, y: 70, s: 0.55, pose: 'meditate' }) +
    noble(k.d, 'god', { x: 280, y: 70, s: 0.55, pose: 'meditate', facing: -1 }),
  mid: cloudBank(k, 250, '#F8E0A6', '#E9B65C'),
  near: noble(k.d, 'vayu', { x: 200, y: 236, s: 1.0, pose: 'cradle' }) + vanara(k.d, 'child', { x: 204, y: 186, s: 0.7, pose: 'lie', rot: -14, face: 'closed', jaw: 'bruise' }),
  fx: glow(k.d, 206, 190, 60, '#FFF2C0', 0.6, anim('hl-pulse', 3)) + motes(k.d, 3, 10, 120, 80, 280, 220),
  focus: [60, 40, 340, 240],
});

const treasurePot = (k: Kit, x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})">` +
  glow(k.d, 0, -14, 30, '#FFE38A', 0.7) +
  `<path d="M-14 0Q-20 -14 -10 -22H10Q20 -14 14 0Z" fill="${C.gold}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/><path d="M-11 -22h22v-4h-22z" fill="${C.verm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.03"/>` +
  `<circle cx="-5" cy="-30" r="4" fill="${C.gold}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.81"/><circle cx="4" cy="-31" r="3.4" fill="#E8F0FF" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.81"/><circle cx="0" cy="-36" r="3" fill="${C.verm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.81"/></g>`;

const d3boons: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 240) + upperStars(k) + lightRays(k.d, 190, 120, 380, 20, 0, Math.PI * 2, '#FFF2C0', 0.3),
  far: seal(k.d, 80, 60, 18, 'sun') + seal(k.d, 330, 50, 18, 'lotus') + seal(k.d, 200, 18, 14, 'fire') + cloudBank(k, 250, '#F8E0A6', '#E9B65C') + haze(k.d, 240, 50, '#FFF0C8', 0.6),
  mid:
    noble(k.d, 'indra', { x: 330, y: 196, s: 0.78, pose: 'bless', facing: -1 }) +
    `<path d="M310 110Q270 120 250 140" fill="none" stroke="#FFF2C0" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>`,
  near:
    // Kubera, lord of treasure, looms large in front, bestowing the mace
    glow(k.d, 120, 120, 110, '#FFE9A0', 0.55) +
    noble(k.d, 'kubera', { x: 118, y: 250, s: 1.85, pose: { ...POSES.archer, fa: [78, 96], ba: [-20, 10] }, rim: '#FFF2C0' }) +
    treasurePot(k, 52, 248, 1.6) +
    `<path d="M180 140Q214 128 236 150" fill="none" stroke="#FFF2C0" stroke-width="3.4" stroke-dasharray="2 7" stroke-linecap="round"/>` +
    vanara(k.d, 'child', { x: 236, y: 236, s: 1.5, pose: { ...POSES.raise, fa: [120, 160] }, face: 'joy', jaw: 'marked', glow: '#FFE38A', mace: true, maceAngle: 30 }) +
    glow(k.d, 300, 120, 40, '#FFF6D0', 0.8, anim('hl-pulse', 2)),
  fx: motes(k.d, 5, 18, 60, 40, 340, 220),
  focus: [20, 60, 320, 250],
});

const d3vast: SceneFn = (k) => ({
  sky: sky(k.d, 'heaven', k.top, k.bot, 240) + upperStars(k) + upperClouds(k, '#F8E0A6', '#E9B65C'),
  far: mountains(k.d, 51, 226, [{ x: 70, h: 120, w: 200 }, { x: 340, h: 70, w: 160 }], { fill: '#4A5A8A', stripe: '#7A8AB8', snow: C.cream }),
  mid:
    `<g opacity="0.88">${vanara(k.d, 'child', { x: 118, y: 232, s: 2.1, pose: 'raise', glow: '#FFE38A', jaw: 'marked' })}</g>` +
    seal(k.d, 230, 70, 18, 'sun') +
    seal(k.d, 300, 120, 14, 'lotus'),
  near: ground(226, '#3E5A3A', 9) + lotus(310, 222, 1.6, '#E7837A') + vanara(k.d, 'child', { x: 312, y: 206, s: 0.24, pose: 'stand', jaw: 'marked' }) + glow(k.d, 312, 200, 20, '#FFF2C0', 0.8),
  fx: motes(k.d, 6, 10, 200, 40, 400, 220),
  focus: [20, 40, 300, 236],
});

// ---- Day 4 ----------------------------------------------------------------
const ashramGround = (k: Kit) => ground(206, d4grass(k), 14) + grass(6, -10, 410, 208, C.deepLeaf, 9);
const d4grass = (k: Kit) => k.d.dots('#6E8E3E', '#4E6E2E', 9, 1.2);

const d4play: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k) + sun(k.d, 330, 44, 20, { face: false, halo: 0.8 }),
  far: hills(k.d, 41, 176, 26, '#5E8F3E', { w: 2 }) + hut(k.d, 300, 196, 0.9) + `<path d="M300 120q-8 -20 4 -36q-10 -16 2 -30" fill="none" stroke="${C.cream}" stroke-width="3" opacity="0.5" stroke-linecap="round"/>`,
  mid: ashramGround(k) + tree(k.d, 42, 70, 210, 1.05, 'mango') + tree(k.d, 43, 200, 212, 0.95, 'mango'),
  near: vanara(k.d, 'child', { jaw: 'marked', x: 140, y: 78, s: 1.15, pose: 'leap', rot: -4 }) + `<path d="M64 120q-4 14 4 30M98 104q-2 12 6 28" fill="none" stroke="${C.cream}" stroke-width="1.6" stroke-dasharray="3 4"/>`,
  fx: motes(k.d, 4, 6, 40, 60, 260, 200, '#FFE38A'),
});

const fallingFruit = (_k: Kit, x: number, y: number) => {
  const r = rng(x + y);
  let out = '';
  for (let i = 0; i < 6; i++) {
    const fx = x + (r() - 0.5) * 80;
    const fy = y + r() * 70;
    out += `<path d="M${n(fx)} ${n(fy)}q5 1 4 7q-1 4 -5 2q-3 -3 1 -9z" fill="${C.turm}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.87" ${anim('hl-bob', 0.8 + r(), r())}/>`;
    out += `<path d="M${n(fx + 20)} ${n(fy - 6)}q6 -4 10 2q-6 3 -10 -2z" fill="${C.leaf}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.7" transform="rotate(${n(r() * 90)} ${n(fx + 20)} ${n(fy - 6)})"/>`;
  }
  return out;
};

const d4shake: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k),
  far: hills(k.d, 44, 180, 24, '#5E8F3E', { w: 2 }) + tree(k.d, 45, 340, 186, 0.6, 'kadamba'),
  mid: ashramGround(k) + `<g transform="rotate(-2 170 210)">${tree(k.d, 46, 170, 212, 1.45, 'mango', { sway: false })}</g>`,
  near:
    vanara(k.d, 'child', { jaw: 'marked', x: 190, y: 92, s: 1.0, pose: 'climb' }) +
    fallingFruit(k, 170, 120) +
    noble(k.d, 'sage', { x: 300, y: 222, s: 0.9, pose: 'meditate', facing: -1 }) +
    `<path d="M300 140q6 -6 12 0M318 132q6 -6 12 0" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.03"/>`,
  fx: '',
});

const d4tumble: SceneFn = (k) => ({
  sky: sky(k.d, 'forest', k.top, k.bot, 220) + upperClouds(k),
  far: hills(k.d, 47, 186, 22, '#5E8F3E', { w: 2 }) + hut(k.d, 70, 200, 0.75),
  mid: ashramGround(k) + tree(k.d, 48, 330, 212, 1.1, 'ashoka') + tree(k.d, 49, 30, 212, 0.9, 'mango'),
  near:
    vanara(k.d, 'child', { jaw: 'marked', x: 200, y: 130, s: 1.2, pose: 'fall', rot: 160 }) +
    `<g transform="translate(150 206) rotate(-30)"><path d="M-10 0q0 -16 10 -18q10 2 10 18q-10 6 -20 0z" fill="#A0522D" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/><path d="M0 -18v-6" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/></g>` +
    `<path d="M164 196q16 -2 30 6q12 6 26 2" fill="none" stroke="#6FA3D0" stroke-width="3" stroke-linecap="round"/>` +
    fallingFruit(k, 230, 70),
  fx: '',
});

const d4curse: SceneFn = (k) => ({
  sky: sky(k.d, 'dusk', k.top, k.bot, 230) + upperStars(k) + sun(k.d, 200, 214, 26, { face: false, halo: 0.6 }),
  far: hills(k.d, 52, 190, 26, '#3E4A3A', { w: 2 }),
  mid: ground(214, '#4A5A32', 15) + tree(k.d, 53, 360, 214, 1.0, 'banyan', { dark: true }) + altar(k.d, 200, 228, 0.6),
  near:
    noble(k.d, 'sage', { x: 74, y: 230, s: 1.15, pose: 'raise' }) +
    noble(k.d, 'sage', { x: 122, y: 234, s: 1.0, pose: 'raise' }) +
    `<path d="M90 80Q190 70 278 160" fill="none" stroke="#FFF2C0" stroke-width="3" stroke-dasharray="2 8" opacity="0.8" stroke-linecap="round"/>` +
    vanara(k.d, 'child', { jaw: 'marked', x: 290, y: 228, s: 1.05, pose: 'sit', facing: -1 }),
  fx: glow(k.d, 280, 200, 30, '#FFB040', 0.5, anim('hl-breathe', 1.5)),
});

const d4forget: SceneFn = (k) => {
  const r = rng(77);
  let flies = '';
  for (let i = 0; i < 12; i++) flies += `<g ${anim('hl-twinkle', 1.5 + r() * 2, r() * 3)}>${glow(k.d, 60 + r() * 280, 120 + r() * 100, 6, '#E8FF9A', 0.9)}</g>`;
  return {
    sky: sky(k.d, 'night', k.top, k.bot, 240) + upperStars(k) + stars(k.seed, 40, 0, 0, 400, 170) + `<path d="M120 40a24 24 0 1 0 22 30a19 19 0 1 1 -22 -30z" fill="${C.cream}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.25"/>`,
    far: hills(k.d, 61, 186, 28, '#1F3A3A', { w: 2 }),
    mid: ground(212, '#1E3326', 16) + tree(k.d, 62, 220, 214, 1.3, 'banyan', { dark: true, sway: false }),
    near: vanara(k.d, 'child', { jaw: 'marked', x: 238, y: 214, s: 1.0, pose: 'lie', facing: -1, rot: 0 }) + glow(k.d, 236, 202, 14, '#FFB040', 0.6, anim('hl-breathe', 3)),
    fx: flies,
  };
};

export const ACT1: Record<string, SceneFn> = {
  '1pre0': d1wake,
  '1pre1': d1see,
  '1pre2': d1leap,
  '1post0': d1reach,
  '1post1': d1tremble,
  '2pre0': d2climb,
  '2pre1': d2ride,
  '2pre2': d2raise,
  '2post0': d2strike,
  '2post1': d2fall,
  '3pre0': d3grieve,
  '3pre1': d3gods,
  '3pre2': d3still,
  '3post0': d3boons,
  '3post1': d3vast,
  '4pre0': d4play,
  '4pre1': d4shake,
  '4pre2': d4tumble,
  '4post0': d4curse,
  '4post1': d4forget,
};

