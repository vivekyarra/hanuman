// Sky primitives: graded skies, the blazing sun, the moon, painted clouds,
// stars, birds, lightning and light rays.
import { anim, C, Defs, glow, ink, lerp, n, rng, smooth, type Pt, type RNG } from './core';

export type SkyStops = readonly (readonly [number, string, number?])[];

export const SKIES = {
  dawn: [
    [0, '#2A2F5E'],
    [0.38, '#8C3C55'],
    [0.62, '#E2702A'],
    [0.82, '#F2B24A'],
    [1, '#F8DFA0'],
  ],
  morning: [
    [0, '#5F8FB8'],
    [0.5, '#A9C9D6'],
    [0.85, '#F3D9A0'],
    [1, '#F8E7BE'],
  ],
  storm: [
    [0, '#0E1A33'],
    [0.45, '#25365E'],
    [0.8, '#4D5C80'],
    [1, '#8E8A8C'],
  ],
  still: [
    [0, '#5A5470'],
    [0.5, '#9C8C8A'],
    [1, '#D8C3A0'],
  ],
  heaven: [
    [0, '#1F3A6B'],
    [0.45, '#6A6BA6'],
    [0.8, '#E9B65C'],
    [1, '#F8E0A6'],
  ],
  forest: [
    [0, '#7FA8A6'],
    [0.6, '#D4D7A8'],
    [1, '#F1E2B6'],
  ],
  day: [
    [0, '#3E79A8'],
    [0.55, '#8DB9CF'],
    [1, '#F2E2B8'],
  ],
  dusk: [
    [0, '#1A1F45'],
    [0.4, '#5B2C55'],
    [0.7, '#B8452E'],
    [0.9, '#E7953A'],
    [1, '#F2C46A'],
  ],
  night: [
    [0, '#070E22'],
    [0.5, '#0E1A33'],
    [0.85, '#1F3A6B'],
    [1, '#2E4C7E'],
  ],
  fire: [
    [0, '#1A0E1C'],
    [0.4, '#5A1A1A'],
    [0.75, '#B8331C'],
    [1, '#F0902A'],
  ],
  monsoon: [
    [0, '#2E3E5C'],
    [0.6, '#6F8193'],
    [1, '#C9C4A8'],
  ],
  desert: [
    [0, '#D9893A'],
    [0.5, '#EEB35A'],
    [1, '#F7DFA0'],
  ],
  gold: [
    [0, '#2B1A12'],
    [0.5, '#5A3A16'],
    [1, '#A8741E'],
  ],
  predawn: [
    [0, '#0B1430'],
    [0.55, '#25305E'],
    [0.82, '#7A3E5C'],
    [1, '#E0703A'],
  ],
  sunrise: [
    [0, '#3C5A92'],
    [0.4, '#C96A4A'],
    [0.7, '#F0A23A'],
    [1, '#FCE2A0'],
  ],
} as const satisfies Record<string, SkyStops>;
export type SkyName = keyof typeof SKIES;

/** full-bleed sky from `top` (may be negative for tall canvases) to `bot` */
export const sky = (d: Defs, name: SkyName, top: number, bot: number, horizon = 240) => {
  const fill = d.vgrad(SKIES[name], Math.min(top, -60), horizon);
  return `<rect x="-80" y="${n(top - 40)}" width="560" height="${n(bot - top + 80)}" fill="${fill}"/>`;
};

/** faint concentric "painted" bands across the sky (brush texture) */
export const skyBands = (top: number, bot: number, color: string, op = 0.08) => {
  let out = '';
  for (let y = top + 8; y < bot; y += 14) out += `M-20 ${n(y)}Q100 ${n(y - 4)} 200 ${n(y)}T420 ${n(y)}`;
  return `<path d="${out}" fill="none" stroke="${color}" stroke-width="6" opacity="${op}"/>`;
};

type SunOpts = { face?: boolean; mango?: boolean; rays?: number; spin?: boolean; tone?: 'gold' | 'red' | 'pale'; halo?: number; alarm?: boolean };

/** a blazing sun: a white-gold core, a turbulent corona of plasma tendrils and
 *  flares, heat-shimmer rings and a bleached sky. Surya's face is only a hint
 *  in the glare; `alarm` makes the corona flare violently and his eyes open. */
export const sun = (d: Defs, cx: number, cy: number, r: number, o: SunOpts = {}) => {
  const tone = o.tone ?? 'gold';
  const alarm = !!o.alarm;
  const [core, mid, edge, cor] =
    tone === 'red' ? ['#FFE8C0', '#FFA050', '#D8461E', '#E8501E'] : tone === 'pale' ? ['#FFFFF6', '#FFF2C8', '#F4CC78', '#FFD890'] : ['#FFFFF4', '#FFEE9A', '#FFB43A', '#FF8A1E'];
  const rr = rng(Math.round(cx * 7 + cy * 13 + r * 3));
  const halo = o.halo ?? 1;
  const spin = o.spin === false ? '' : anim('hl-spin', alarm ? 60 : 160);
  let out = '';
  // the sky bleached white around it
  if (halo > 0) out += glow(d, 0, 0, r * 6.5 * halo, tone === 'red' ? '#FFB070' : '#FFF0C8', 0.5) + glow(d, 0, 0, r * 3 * halo, '#FFFBEA', 0.7, anim('hl-pulse', 6));
  // heat distortion: faint rings that shimmer
  for (let i = 0; i < 3; i++) out += `<circle r="${n(r * (1.75 + i * 0.6))}" fill="none" stroke="#FFF6DA" stroke-width="${n(r * 0.07)}" opacity="${alarm ? 0.2 : 0.12}" filter="${d.blur(r * 0.05)}" ${anim('hl-pulse', 3 + i, i * 0.8)}/>`;
  // corona: plasma tendrils licking out from the limb
  const N = alarm ? 44 : 36;
  let tend = '';
  let tend2 = '';
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + rr() * 0.25;
    const len = r * (1.2 + rr() * (alarm ? 1.0 : 0.42) + (i % 3 === 0 ? (alarm ? 0.5 : 0.18) : 0));
    const hw = 0.03 + rr() * 0.06;
    const bend = (rr() - 0.5) * (alarm ? 0.9 : 0.5);
    const P = (ang: number, rad: number) => `${n(Math.cos(ang) * rad)} ${n(Math.sin(ang) * rad)}`;
    const path = `M${P(a - hw, r * 0.9)}Q${P(a - hw * 0.4 + bend * 0.5, (r + len) * 0.55)} ${P(a + bend, len)}Q${P(a + hw * 0.4 + bend * 0.5, (r + len) * 0.55)} ${P(a + hw, r * 0.9)}Z`;
    if (i % 2) tend2 += path;
    else tend += path;
  }
  out += `<g ${spin}><path d="${tend}" fill="${cor}" opacity="${alarm ? 0.85 : 0.7}" filter="${d.blur(r * 0.06)}"/><path d="${tend2}" fill="${mid}" opacity="0.55" filter="${d.blur(r * 0.05)}"/></g>`;
  // prominences: looping flares of plasma off the rim
  let fl = '';
  for (let k = 0; k < (alarm ? 5 : 2); k++) {
    const a = rr() * Math.PI * 2;
    const da = 0.18 + rr() * 0.2;
    const h = r * (alarm ? 0.4 + rr() * 0.5 : 0.12 + rr() * 0.16);
    const p0: Pt = [Math.cos(a - da) * r, Math.sin(a - da) * r];
    const p1: Pt = [Math.cos(a + da) * r, Math.sin(a + da) * r];
    const c0: Pt = [Math.cos(a - da * 1.6) * (r + h * 1.5), Math.sin(a - da * 1.6) * (r + h * 1.5)];
    const c1: Pt = [Math.cos(a + da * 1.6) * (r + h * 1.5), Math.sin(a + da * 1.6) * (r + h * 1.5)];
    fl += `M${n(p0[0])} ${n(p0[1])}C${n(c0[0])} ${n(c0[1])} ${n(c1[0])} ${n(c1[1])} ${n(p1[0])} ${n(p1[1])}`;
  }
  out += `<path d="${fl}" fill="none" stroke="${cor}" stroke-width="${n(r * (alarm ? 0.07 : 0.045))}" stroke-linecap="round" opacity="${alarm ? 0.7 : 0.45}" filter="${d.blur(r * 0.05)}" ${alarm ? anim('hl-flash', 1.4) : ''}/>`;
  // the limb: a soft burning edge, then the white-gold core
  out += `<circle r="${n(r * 1.1)}" fill="${d.rgrad([[0.7, mid], [0.88, edge, 0.85], [1, cor, 0]], 0.5, 0.5, 0.5)}" filter="${d.blur(r * 0.04)}"/>`;
  out += `<circle r="${n(r)}" fill="${d.rgrad([[0, core], [0.5, core], [0.78, mid], [1, edge]], 0.5, 0.5, 0.5)}"/>`;
  // churning plasma cells across the disc
  let cells = '';
  for (let i = 0; i < 9; i++) {
    const a = rr() * Math.PI * 2;
    const dd = Math.sqrt(rr()) * r * 0.75;
    cells += `<ellipse cx="${n(Math.cos(a) * dd)}" cy="${n(Math.sin(a) * dd)}" rx="${n(r * (0.12 + rr() * 0.14))}" ry="${n(r * (0.08 + rr() * 0.1))}" fill="${i % 2 ? edge : '#FFFFFF'}" opacity="${i % 2 ? 0.18 : 0.35}"/>`;
  }
  out += `<g filter="${d.blur(r * 0.05)}">${cells}</g>`;
  void o.mango;
  if (o.face !== false || alarm) out += suryaHint(r, alarm);
  return `<g transform="translate(${n(cx)} ${n(cy)})">${out}</g>`;
};

const MANGO = 'M-4 -98C40 -104 72 -66 74 -14C77 36 66 76 46 98C36 110 26 104 14 110C-32 124 -74 84 -76 16C-78 -48 -46 -94 -4 -98Z';

/** a ripe golden-orange mango, r = its half-height; `glint` = when (s) a star
 *  of light runs over its skin. The parts are returned separately so a scene
 *  can grow the leaves and blush in over time. */
export const mangoParts = (d: Defs, r: number) => {
  const k = r / 100;
  const sc = `transform="rotate(-18) scale(${n(k)})"`;
  const body =
    `<path d="${MANGO}" ${sc} fill="${d.rgrad([[0, '#FFF3A8'], [0.3, '#FFCF3A'], [0.72, '#F79A1C'], [1, '#C85A14']], 0.36, 0.3, 0.78)}" stroke="#7A3A10" stroke-width="${n(3.2)}" stroke-opacity="0.6"/>` +
    // the dimple seam running down from the stem
    `<path d="M-4 -96C-20 -50 -24 0 -6 60" ${sc} fill="none" stroke="#C86A14" stroke-width="4" opacity="0.35"/>`;
  const blush = `<g ${sc}><ellipse cx="34" cy="-42" rx="56" ry="46" fill="${d.rgrad([[0, '#E8361E', 0.85], [0.55, '#F05A22', 0.45], [1, '#F79A1C', 0]])}"/><ellipse cx="-10" cy="58" rx="54" ry="30" fill="${d.rgrad([[0, '#B84A10', 0.35], [1, '#B84A10', 0]])}"/></g>`;
  const shine =
    `<g ${sc}><ellipse cx="-40" cy="-46" rx="16" ry="30" transform="rotate(28 -40 -46)" fill="#FFFFFF" opacity="0.65" filter="${d.blur(3)}"/>` +
    `<ellipse cx="-44" cy="-54" rx="6" ry="11" transform="rotate(28 -44 -54)" fill="#FFFFFF" opacity="0.95"/>` +
    `<path d="M-60 30C-56 52 -40 70 -20 78" fill="none" stroke="#FFE6A0" stroke-width="5" stroke-linecap="round" opacity="0.4"/></g>`;
  // the stem and two leaves rise from the top (its pivot: stemAt)
  const stem =
    `<g ${sc}><path d="M-4 -96C-6 -110 0 -122 10 -130" fill="none" stroke="#4A2A10" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M8 -128C30 -160 80 -168 112 -150C84 -126 40 -114 8 -128Z" fill="${d.lgrad([[0, '#2E7A2A'], [0.6, '#4EA03A'], [1, '#86C24A']], 0, 0, 1, 0)}" stroke="#1E4A18" stroke-width="3"/>` +
    `<path d="M12 -128C44 -142 76 -148 106 -150" fill="none" stroke="#C8E890" stroke-width="2.4" opacity="0.8"/>` +
    `<path d="M4 -126C-14 -162 -54 -178 -86 -168C-64 -140 -28 -122 4 -126Z" fill="${d.lgrad([[0, '#86C24A'], [0.5, '#3E8C30'], [1, '#2A6A26']], 0, 0, 1, 0)}" stroke="#1E4A18" stroke-width="3"/>` +
    `<path d="M0 -128C-24 -146 -54 -160 -80 -166" fill="none" stroke="#C8E890" stroke-width="2.4" opacity="0.8"/></g>`;
  const a = rad(-18);
  const stemAt: Pt = [(-4 * Math.cos(a) + 96 * Math.sin(a)) * k, (-4 * Math.sin(a) - 96 * Math.cos(a)) * k];
  // a four-pointed star of light on the shine
  const gx = (-44 * Math.cos(a) + 54 * Math.sin(a)) * k;
  const gy = (-44 * Math.sin(a) - 54 * Math.cos(a)) * k;
  const g = r * 0.55;
  const glint = `<path d="M${n(gx)} ${n(gy - g)}Q${n(gx + g * 0.1)} ${n(gy - g * 0.1)} ${n(gx + g)} ${n(gy)}Q${n(gx + g * 0.1)} ${n(gy + g * 0.1)} ${n(gx)} ${n(gy + g)}Q${n(gx - g * 0.1)} ${n(gy + g * 0.1)} ${n(gx - g)} ${n(gy)}Q${n(gx - g * 0.1)} ${n(gy - g * 0.1)} ${n(gx)} ${n(gy - g)}Z" fill="#FFFFFF"/><circle cx="${n(gx)}" cy="${n(gy)}" r="${n(g * 0.2)}" fill="#FFFFFF"/>`;
  return { body, blush, shine, stem, stemAt, glint, glintAt: [gx, gy] as Pt };
};

/** the sun-fruit, whole: a mango that still burns with the sun's light */
export const mango = (d: Defs, cx: number, cy: number, r: number, light = 1) => {
  const m = mangoParts(d, r);
  const halo = light > 0 ? glow(d, 0, 0, r * 4 * light, '#FFE6A0', 0.55) + glow(d, 0, 0, r * 1.9, '#FFF4C8', 0.6, anim('hl-pulse', 4)) : '';
  return `<g transform="translate(${n(cx)} ${n(cy)})">${halo}${m.stem}${m.body}${m.blush}${m.shine}</g>`;
};

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Surya, half-seen in the glare: serene closed eyes, or (alarmed) open eyes */
const suryaHint = (r: number, open: boolean) => {
  const c = '#A8461A';
  const ey = -r * 0.06;
  const ew = r * 0.22;
  let h = '';
  for (const sx of [-1, 1]) {
    const x = sx * r * 0.32;
    if (open) {
      h +=
        `<path d="M${n(x - ew)} ${n(ey)}Q${n(x)} ${n(ey - ew * 0.95)} ${n(x + ew)} ${n(ey)}Q${n(x)} ${n(ey + ew * 0.7)} ${n(x - ew)} ${n(ey)}Z" fill="#FFFFFF" stroke="${c}" stroke-width="${n(r * 0.035)}"/>` +
        `<circle cx="${n(x)}" cy="${n(ey - ew * 0.05)}" r="${n(ew * 0.36)}" fill="${c}"/>` +
        `<path d="M${n(x - ew * 1.1)} ${n(ey - ew * 1.15)}Q${n(x)} ${n(ey - ew * 1.85)} ${n(x + ew * 1.1)} ${n(ey - ew * 1.2)}" fill="none" stroke="${c}" stroke-width="${n(r * 0.035)}" stroke-linecap="round"/>`;
    } else {
      h +=
        `<path d="M${n(x - ew)} ${n(ey)}Q${n(x)} ${n(ey + ew * 0.6)} ${n(x + ew)} ${n(ey)}" fill="none" stroke="${c}" stroke-width="${n(r * 0.035)}" stroke-linecap="round"/>` +
        `<path d="M${n(x - ew * 1.1)} ${n(ey - ew * 0.75)}Q${n(x)} ${n(ey - ew * 1.25)} ${n(x + ew * 1.1)} ${n(ey - ew * 0.8)}" fill="none" stroke="${c}" stroke-width="${n(r * 0.03)}" stroke-linecap="round"/>`;
    }
  }
  h +=
    `<path d="M0 ${n(-r * 0.05)}Q${n(-r * 0.05)} ${n(r * 0.2)} ${n(r * 0.04)} ${n(r * 0.26)}" fill="none" stroke="${c}" stroke-width="${n(r * 0.025)}"/>` +
    (open
      ? `<path d="M${n(-r * 0.15)} ${n(r * 0.46)}H${n(r * 0.15)}" stroke="${c}" stroke-width="${n(r * 0.035)}" stroke-linecap="round"/>`
      : `<path d="M${n(-r * 0.14)} ${n(r * 0.44)}Q0 ${n(r * 0.52)} ${n(r * 0.14)} ${n(r * 0.44)}" fill="none" stroke="${c}" stroke-width="${n(r * 0.03)}" stroke-linecap="round"/>`) +
    `<path d="M0 ${n(-r * 0.6)}v${n(r * 0.2)}" stroke="#C8341E" stroke-width="${n(r * 0.05)}" stroke-linecap="round"/>`;
  return `<g opacity="${open ? 0.3 : 0.25}">${h}</g>`;
};

/** serene folk face — almond eyes with kohl, bow brows, tilak, small smile */
export const sunFace = (r: number) => {
  const ew = r * 0.25;
  const ey = -r * 0.06;
  const eye = (sx: number) => {
    const x = sx * r * 0.33;
    return (
      `<path d="M${n(x - ew)} ${n(ey)}Q${n(x)} ${n(ey - ew * 0.75)} ${n(x + ew)} ${n(ey)}Q${n(x)} ${n(ey + ew * 0.55)} ${n(x - ew)} ${n(ey)}Z" fill="${C.cream}" ${ink(r * 0.03)}/>` +
      `<circle cx="${n(x + sx * ew * 0.1)}" cy="${n(ey - ew * 0.04)}" r="${n(ew * 0.34)}" fill="${C.ink}"/>` +
      `<circle cx="${n(x + sx * ew * 0.1 - ew * 0.1)}" cy="${n(ey - ew * 0.14)}" r="${n(ew * 0.09)}" fill="${C.cream}"/>` +
      // kohl wing towards the temple
      `<path d="M${n(x + sx * ew)} ${n(ey)}q${n(sx * ew * 0.35)} ${n(-ew * 0.1)} ${n(sx * ew * 0.55)} ${n(-ew * 0.35)}" fill="none" ${ink(r * 0.03)}/>` +
      // heavy upper lid
      `<path d="M${n(x - ew * 1.02)} ${n(ey - ew * 0.04)}Q${n(x)} ${n(ey - ew * 0.86)} ${n(x + ew * 1.02)} ${n(ey - ew * 0.04)}" fill="none" ${ink(r * 0.045)}/>`
    );
  };
  const by = ey - ew * 0.95;
  return (
    `<g>` +
    // warm cheeks
    `<circle cx="${n(-r * 0.46)}" cy="${n(r * 0.24)}" r="${n(r * 0.17)}" fill="${C.verm}" opacity="0.28"/>` +
    `<circle cx="${n(r * 0.46)}" cy="${n(r * 0.24)}" r="${n(r * 0.17)}" fill="${C.verm}" opacity="0.28"/>` +
    eye(-1) +
    eye(1) +
    // joined bow brows flowing into the nose
    `<path d="M${n(-r * 0.62)} ${n(by + ew * 0.35)}Q${n(-r * 0.36)} ${n(by - ew * 0.55)} ${n(-r * 0.06)} ${n(by + ew * 0.1)}Q${n(-r * 0.02)} ${n(r * 0.05)} ${n(-r * 0.04)} ${n(r * 0.2)}q${n(r * 0.06)} ${n(r * 0.06)} ${n(r * 0.12)} 0" fill="none" ${ink(r * 0.035)}/>` +
    `<path d="M${n(r * 0.62)} ${n(by + ew * 0.35)}Q${n(r * 0.36)} ${n(by - ew * 0.55)} ${n(r * 0.06)} ${n(by + ew * 0.1)}" fill="none" ${ink(r * 0.035)}/>` +
    // tilak
    `<path d="M0 ${n(-r * 0.62)}q${n(r * 0.06)} ${n(r * 0.12)} 0 ${n(r * 0.24)}q${n(-r * 0.06)} ${n(-r * 0.12)} 0 ${n(-r * 0.24)}z" fill="${C.verm}" ${ink(r * 0.02)}/>` +
    `<circle cy="${n(-r * 0.4)}" r="${n(r * 0.035)}" fill="${C.ink}"/>` +
    // lips
    `<path d="M${n(-r * 0.15)} ${n(r * 0.4)}Q${n(-r * 0.07)} ${n(r * 0.34)} 0 ${n(r * 0.38)}Q${n(r * 0.07)} ${n(r * 0.34)} ${n(r * 0.15)} ${n(r * 0.4)}Q0 ${n(r * 0.52)} ${n(-r * 0.15)} ${n(r * 0.4)}Z" fill="${C.verm}" ${ink(r * 0.022)}/>` +
    `</g>`
  );
};

/** full moon with soft halo and folk-painted rim */
export const moon = (d: Defs, cx: number, cy: number, r: number, crescent = false) => {
  const body = crescent
    ? `<path d="M${n(-r * 0.2)} ${n(-r)}A${n(r)} ${n(r)} 0 1 0 ${n(-r * 0.2)} ${n(r)}A${n(r * 0.78)} ${n(r * 0.78)} 0 1 1 ${n(-r * 0.2)} ${n(-r)}Z" fill="${C.cream}" ${ink(2.2)}/>`
    : `<circle r="${n(r)}" fill="${d.rgrad([
        [0, '#FFF6DE'],
        [0.7, C.cream],
        [1, '#D9C49A'],
      ], 0.4, 0.4, 0.7)}" ${ink(2.2)}/>` +
      `<circle r="${n(r * 0.82)}" fill="none" stroke="${C.gold}" stroke-width="1" stroke-dasharray="1 3" opacity="0.8"/>` +
      `<g fill="#D8C49C" opacity="0.7"><circle cx="${n(-r * 0.3)}" cy="${n(-r * 0.15)}" r="${n(r * 0.16)}"/><circle cx="${n(r * 0.25)}" cy="${n(r * 0.3)}" r="${n(r * 0.11)}"/><circle cx="${n(r * 0.3)}" cy="${n(-r * 0.32)}" r="${n(r * 0.07)}"/></g>`;
  return `<g transform="translate(${n(cx)} ${n(cy)})">${glow(d, 0, 0, r * 3.4, '#BFD4F0', 0.38, anim('hl-pulse', 9))}${body}</g>`;
};

/** four-point stars and dots, twinkling */
export const stars = (seed: number, count: number, x0: number, y0: number, x1: number, y1: number, color: string = C.cream) => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = lerp(x0, x1, r());
    const y = lerp(y0, y1, r() * r());
    const s = 0.8 + r() * 2.2;
    const body =
      s > 2.1
        ? `<path d="M${n(x)} ${n(y - s * 1.6)}Q${n(x + s * 0.25)} ${n(y - s * 0.25)} ${n(x + s * 1.6)} ${n(y)}Q${n(x + s * 0.25)} ${n(y + s * 0.25)} ${n(x)} ${n(y + s * 1.6)}Q${n(x - s * 0.25)} ${n(y + s * 0.25)} ${n(x - s * 1.6)} ${n(y)}Q${n(x - s * 0.25)} ${n(y - s * 0.25)} ${n(x)} ${n(y - s * 1.6)}Z"/>`
        : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(s * 0.45)}"/>`;
    out += `<g ${anim('hl-twinkle', 2.5 + r() * 4, r() * 6)}>${body}</g>`;
  }
  return `<g fill="${color}">${out}</g>`;
};

type CloudOpts = { fill?: string; shade?: string; line?: string; drift?: number; curls?: boolean; w?: number; dir?: 1 | -1; light?: number };

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const tint = (c: string, k: number) => {
  if (!/^#[0-9a-fA-F]{6}$/.test(c)) return c;
  return '#' + hex(c).map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
};

/** a painted cumulus: many overlapping soft puffs of varied size, lit on the
 *  side facing the light (`light` -1 = left … 1 = right), shadowed beneath.
 *  (x, y) = left end of its base. */
export const cloud = (d: Defs, r: RNG, x: number, y: number, w: number, h: number, o: CloudOpts = {}) => {
  const fill = o.fill ?? C.cream;
  const shade = o.shade ?? '#E4CFA4';
  const lx = o.light ?? -0.4;
  const hi = tint(fill, 0.35);
  const puff = d.rgrad([[0, hi], [0.5, fill], [0.82, fill, 0.7], [1, fill, 0]], Math.round((0.5 + lx * 0.14) * 100) / 100, 0.34, 0.62);
  const under = d.rgrad([[0, shade, 0.9], [1, shade, 0]], 0.5, 0.5, 0.5);
  const count = Math.max(7, Math.round((w / h) * 4.5));
  const puffs: [number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const t = r();
    const env = Math.pow(Math.sin(Math.PI * (0.04 + t * 0.92)), 0.8);
    const pr = h * (0.16 + env * 0.36 + r() * 0.16);
    puffs.push([x + w * (0.04 + t * 0.92), y - pr * 0.55 - r() * env * h * 0.4, pr]);
  }
  // wisps trailing off the ends
  for (let i = 0; i < 3; i++) puffs.push([x + (r() < 0.5 ? r() * w * 0.12 : w * (0.88 + r() * 0.14)), y - h * (0.1 + r() * 0.15), h * (0.1 + r() * 0.08)]);
  puffs.sort((p1, p2) => p2[1] - p1[1]);
  let body = `<ellipse cx="${n(x + w / 2)}" cy="${n(y - h * 0.1)}" rx="${n(w * 0.52)}" ry="${n(h * 0.32)}" fill="${under}"/>`;
  for (const [px, py, pr] of puffs) body += `<circle cx="${n(px)}" cy="${n(py)}" r="${n(pr)}" fill="${puff}"/>`;
  // the shadowed belly
  body += `<ellipse cx="${n(x + w / 2)}" cy="${n(y - h * 0.08)}" rx="${n(w * 0.44)}" ry="${n(h * 0.16)}" fill="${shade}" opacity="0.45" filter="${d.blur(h * 0.08)}"/>`;
  void o.line;
  const drift = o.drift ?? 0;
  const g0 = `<g filter="${d.blur(Math.max(0.4, h * 0.07))}">${body}</g>`;
  if (!drift) return g0;
  return `<g ${anim(o.dir === -1 ? 'hl-driftR' : 'hl-drift', drift, r() * drift)}>${g0}</g>`;
};

/** a soft wisp of mist (no outline) */
export const mist = (x: number, y: number, w: number, h: number, color: string, op = 0.5, drift = 0) => {
  const body = `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w / 2)}" ry="${n(h / 2)}" fill="${color}" opacity="${op}"/>`;
  return drift ? `<g ${anim('hl-drift', drift, drift * 0.3)}>${body}</g>` : body;
};

/** flock of folk birds (two curved strokes each) */
export const birds = (seed: number, count: number, x: number, y: number, spread: number, color: string = C.ink) => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const bx = x + (r() - 0.5) * spread;
    const by = y + (r() - 0.5) * spread * 0.4;
    const s = 3 + r() * 3;
    out += `<path d="M${n(bx - s)} ${n(by)}q${n(s * 0.5)} ${n(-s * 0.7)} ${n(s)} 0q${n(s * 0.5)} ${n(-s * 0.7)} ${n(s)} 0" ${anim('hl-bob', 1.2 + r(), r() * 2)}/>`;
  }
  return `<g fill="none" ${ink(1.6, color)}>${out}</g>`;
};

/** jagged path by midpoint displacement */
const jag = (r: RNG, a: Pt, b: Pt, depth: number, disp: number): Pt[] => {
  if (depth === 0) return [a, b];
  const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const off = (r() - 0.5) * disp;
  const mm: Pt = [m[0] - (dy / len) * off, m[1] + (dx / len) * off];
  return [...jag(r, a, mm, depth - 1, disp * 0.55).slice(0, -1), ...jag(r, mm, b, depth - 1, disp * 0.55)];
};

/** a real lightning strike: a jagged white-hot channel with forks, wrapped in
 *  a blue-violet glow */
export const bolt = (d: Defs, x0: number, y0: number, x1: number, y1: number, seed: number, w = 6, flash = 0) => {
  const r = rng(seed);
  const L = Math.hypot(x1 - x0, y1 - y0);
  const main = jag(r, [x0, y0], [x1, y1], 6, L * 0.32);
  const line = (pts: readonly Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])} ${n(p[1])}`).join('');
  let forks = '';
  let twigs = '';
  const dir = Math.atan2(y1 - y0, x1 - x0);
  for (let f = 0; f < 4; f++) {
    const i = Math.floor(main.length * (0.2 + r() * 0.6));
    const p = main[i]!;
    const a = dir + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.5);
    const fl = L * (0.18 + r() * 0.25);
    const end: Pt = [p[0] + Math.cos(a) * fl, p[1] + Math.sin(a) * fl];
    const fp = jag(r, p, end, 4, fl * 0.35);
    forks += line(fp);
    const j = Math.floor(fp.length * (0.3 + r() * 0.4));
    const q = fp[j]!;
    const a2 = a + (r() - 0.5) * 1.2;
    twigs += line(jag(r, q, [q[0] + Math.cos(a2) * fl * 0.4, q[1] + Math.sin(a2) * fl * 0.4], 3, fl * 0.15));
  }
  const m = line(main);
  const all = m + forks + twigs;
  const body =
    glow(d, x1, y1, w * 9, '#C8C0FF', 0.6) +
    `<path d="${all}" fill="none" stroke="#7A6AF0" stroke-width="${n(w * 3.4)}" opacity="0.35" stroke-linejoin="round" stroke-linecap="round" filter="${d.blur(w * 1.2)}"/>` +
    `<path d="${m + forks}" fill="none" stroke="#B8C4FF" stroke-width="${n(w * 1.2)}" opacity="0.7" stroke-linejoin="round" stroke-linecap="round" filter="${d.blur(w * 0.3)}"/>` +
    `<path d="${twigs}" fill="none" stroke="#E8ECFF" stroke-width="${n(w * 0.18)}" opacity="0.8" stroke-linejoin="round"/>` +
    `<path d="${forks}" fill="none" stroke="#FFFFFF" stroke-width="${n(w * 0.28)}" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="${m}" fill="none" stroke="#FFFFFF" stroke-width="${n(w * 0.5)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  return flash ? `<g ${anim('hl-flash', flash)}>${body}</g>` : body;
};

/** fan of soft light rays from a point */
export const lightRays = (d: Defs, cx: number, cy: number, len: number, count: number, a0: number, a1: number, color: string, op = 0.18) => {
  let p = '';
  for (let i = 0; i < count; i++) {
    const a = lerp(a0, a1, (i + 0.5) / count);
    const w = ((a1 - a0) / count) * 0.32;
    p += `M${n(cx)} ${n(cy)}L${n(cx + Math.cos(a - w) * len)} ${n(cy + Math.sin(a - w) * len)}L${n(cx + Math.cos(a + w) * len)} ${n(cy + Math.sin(a + w) * len)}Z`;
  }
  return `<path d="${p}" fill="${d.rgrad([
    [0, color, op],
    [1, color, 0],
  ], 0.5, 0.5, 0.5)}" ${anim('hl-breathe', 7)}/>`;
};

/** decorative swirl (wind) */
export const windCurl = (x: number, y: number, s: number, color: string = C.cream, w = 2) =>
  `<path d="M${n(x - s * 3)} ${n(y)}C${n(x - s)} ${n(y - s * 0.2)} ${n(x + s * 0.8)} ${n(y - s * 0.2)} ${n(x + s)} ${n(y - s * 0.9)}c${n(s * 0.2)} ${n(-s * 0.7)} ${n(-s * 0.7)} ${n(-s * 0.9)} ${n(-s * 0.8)} ${n(-s * 0.3)}" fill="none" ${ink(w, color)}/>`;

/** a scatter of glowing motes rising */
export const motes = (d: Defs, seed: number, count: number, x0: number, y0: number, x1: number, y1: number, color = '#FFE38A') => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = lerp(x0, x1, r());
    const y = lerp(y0, y1, r());
    const s = 1 + r() * 2;
    out += `<g ${anim('hl-rise', 4 + r() * 4, r() * 8)}>${glow(d, x, y, s * 4, color, 0.6)}<circle cx="${n(x)}" cy="${n(y)}" r="${n(s * 0.6)}" fill="${color}"/></g>`;
  }
  return out;
};

export { smooth };
