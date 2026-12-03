// Sky primitives: graded skies, the folk-art sun with a face, the moon,
// scalloped clouds, stars, birds, lightning and light rays.
import { anim, arcPts, beads, C, Defs, glow, ink, lerp, n, rng, smooth, type Pt, type RNG } from './core';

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

/** Pattachitra sun: flame-petal rays, beaded rings, and (optionally) a serene face. */
export const sun = (d: Defs, cx: number, cy: number, r: number, o: SunOpts = {}) => {
  const rays = o.rays ?? 16;
  const tone = o.tone ?? 'gold';
  const c1 = tone === 'red' ? '#F0663A' : tone === 'pale' ? '#FBE6B0' : '#FFE38A';
  const c2 = tone === 'red' ? C.verm : tone === 'pale' ? '#F1C66A' : C.turm;
  const c3 = tone === 'red' ? C.ember : tone === 'pale' ? C.turm : C.saffron;
  let rayPaths = '';
  let rayPaths2 = '';
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const hw = (Math.PI / rays) * 0.78;
    const long = i % 2 === 0;
    const tip = r * (long ? 1.62 : 1.38);
    const b0: Pt = [Math.cos(a - hw) * r * 0.98, Math.sin(a - hw) * r * 0.98];
    const b1: Pt = [Math.cos(a + hw) * r * 0.98, Math.sin(a + hw) * r * 0.98];
    const t: Pt = [Math.cos(a + 0.06) * tip, Math.sin(a + 0.06) * tip];
    const m0: Pt = [Math.cos(a - hw * 0.2) * r * 1.25, Math.sin(a - hw * 0.2) * r * 1.25];
    const m1: Pt = [Math.cos(a + hw * 0.9) * r * 1.22, Math.sin(a + hw * 0.9) * r * 1.22];
    const p = `M${n(b0[0])} ${n(b0[1])}Q${n(m0[0])} ${n(m0[1])} ${n(t[0])} ${n(t[1])}Q${n(m1[0])} ${n(m1[1])} ${n(b1[0])} ${n(b1[1])}Z`;
    if (long) rayPaths += p;
    else rayPaths2 += p;
  }
  const halo = o.halo ?? 1;
  const ringDots = beads(arcPts(0, 0, r * 1.1, 0, Math.PI * 2, 48), (Math.PI * 2 * r * 1.1) / 40, r * 0.035, C.ink);
  const spin = o.spin === false ? '' : anim('hl-spin', 140);
  const glowA = halo > 0 ? glow(d, 0, 0, r * 3.2 * halo, '#FFD36A', 0.55, anim('hl-pulse', 6)) : '';
  let out =
    glowA +
    `<g ${spin}><path d="${rayPaths}" fill="${c2}" ${ink(Math.max(1.6, r * 0.04))}/><path d="${rayPaths2}" fill="${tone === 'pale' ? C.cream : C.verm}" ${ink(Math.max(1.6, r * 0.04))}/></g>` +
    ringDots +
    `<circle r="${n(r)}" fill="${d.rgrad([
      [0, c1],
      [0.62, c2],
      [1, c3],
    ], 0.42, 0.38, 0.7)}" ${ink(Math.max(2, r * 0.05))}/>` +
    `<circle r="${n(r * 0.86)}" fill="none" stroke="${C.ink}" stroke-width="${n(r * 0.018 + 0.6)}" opacity="0.55"/>` +
    beads(arcPts(0, 0, r * 0.93, 0, Math.PI * 2, 60), (Math.PI * 2 * r * 0.93) / 44, r * 0.022 + 0.3, C.cream);
  if (o.mango) {
    // the child's "fruit": a mango stem and two leaves crown the disc
    out +=
      `<path d="M${n(r * 0.12)} ${n(-r * 0.98)}q${n(r * 0.05)} ${n(-r * 0.2)} ${n(r * 0.2)} ${n(-r * 0.28)}" fill="none" ${ink(r * 0.07)}/>` +
      `<path d="M${n(r * 0.3)} ${n(-r * 1.25)}q${n(r * 0.45)} ${n(-r * 0.3)} ${n(r * 0.85)} ${n(-r * 0.05)}q${n(-r * 0.42)} ${n(r * 0.32)} ${n(-r * 0.85)} ${n(r * 0.05)}z" fill="${C.leaf}" ${ink(r * 0.04)}/>` +
      `<path d="M${n(r * 0.32)} ${n(-r * 1.25)}q${n(r * 0.42)} ${n(-r * 0.08)} ${n(r * 0.8)} ${n(-r * 0.04)}" fill="none" stroke="${C.cream}" stroke-width="${n(r * 0.025)}" opacity="0.7"/>` +
      `<path d="M${n(r * 0.22)} ${n(-r * 1.22)}q${n(-r * 0.2)} ${n(-r * 0.45)} ${n(-r * 0.62)} ${n(-r * 0.48)}q${n(r * 0.1)} ${n(r * 0.4)} ${n(r * 0.62)} ${n(r * 0.48)}z" fill="${C.moss}" ${ink(r * 0.04)}/>`;
  }
  if (o.alarm) out += sunAlarm(r);
  else if (o.face !== false) out += sunFace(r);
  return `<g transform="translate(${n(cx)} ${n(cy)})">${out}</g>`;
};

/** Surya alarmed: eyes wide, brows flung up, mouth an O, a bead of sweat */
const sunAlarm = (r: number) => {
  const ey = -r * 0.08;
  const eye = (sx: number) => {
    const x = sx * r * 0.32;
    return (
      `<ellipse cx="${n(x)}" cy="${n(ey)}" rx="${n(r * 0.17)}" ry="${n(r * 0.2)}" fill="${C.cream}" ${ink(r * 0.035)}/>` +
      `<circle cx="${n(x - sx * r * 0.05)}" cy="${n(ey + r * 0.02)}" r="${n(r * 0.055)}" fill="${C.ink}"/>` +
      `<path d="M${n(x - r * 0.2)} ${n(ey - r * 0.32 - sx * r * 0.02)}Q${n(x)} ${n(ey - r * 0.46)} ${n(x + r * 0.2)} ${n(ey - r * 0.32 + sx * r * 0.02)}" fill="none" ${ink(r * 0.045)}/>`
    );
  };
  return (
    `<g>` +
    `<circle cx="${n(-r * 0.5)}" cy="${n(r * 0.26)}" r="${n(r * 0.15)}" fill="${C.verm}" opacity="0.35"/><circle cx="${n(r * 0.5)}" cy="${n(r * 0.26)}" r="${n(r * 0.15)}" fill="${C.verm}" opacity="0.35"/>` +
    eye(-1) +
    eye(1) +
    `<path d="M0 ${n(-r * 0.66)}q${n(r * 0.06)} ${n(r * 0.12)} 0 ${n(r * 0.24)}q${n(-r * 0.06)} ${n(-r * 0.12)} 0 ${n(-r * 0.24)}z" fill="${C.verm}" ${ink(r * 0.02)}/>` +
    `<path d="M${n(-r * 0.03)} ${n(r * 0.04)}q${n(r * 0.06)} ${n(r * 0.1)} ${n(r * 0.1)} ${n(r * 0.12)}" fill="none" ${ink(r * 0.03)}/>` +
    `<ellipse cx="0" cy="${n(r * 0.44)}" rx="${n(r * 0.12)}" ry="${n(r * 0.16)}" fill="#6A1A12" ${ink(r * 0.035)}/>` +
    `<path d="M${n(r * 0.62)} ${n(-r * 0.42)}q${n(r * 0.08)} ${n(r * 0.14)} 0 ${n(r * 0.2)}q${n(-r * 0.08)} ${n(-r * 0.06)} 0 ${n(-r * 0.2)}z" fill="#E8F6FF" ${ink(r * 0.02)}/>` +
    `<path d="M${n(-r * 0.78)} ${n(-r * 0.5)}l${n(-r * 0.14)} ${n(-r * 0.1)}M${n(-r * 0.8)} ${n(-r * 0.34)}l${n(-r * 0.16)} 0M${n(r * 0.8)} ${n(-r * 0.6)}l${n(r * 0.12)} ${n(-r * 0.12)}" stroke="${C.ink}" stroke-width="${n(r * 0.03)}" stroke-linecap="round"/>` +
    `</g>`
  );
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

type CloudOpts = { fill?: string; shade?: string; line?: string; drift?: number; curls?: boolean; w?: number; dir?: 1 | -1 };

/** scalloped folk cloud. (x, y) = left end of its flat base. */
export const cloud = (d: Defs, r: RNG, x: number, y: number, w: number, h: number, o: CloudOpts = {}) => {
  const fill = o.fill ?? C.cream;
  const shade = o.shade ?? '#E4CFA4';
  const line = o.line ?? C.ink;
  const bumps = Math.max(3, Math.round(w / (h * 0.62)));
  const tops: Pt[] = [];
  for (let i = 0; i <= bumps; i++) {
    const t = i / bumps;
    const env = Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.75);
    const jitter = i === 0 || i === bumps ? 0 : (r() - 0.5) * h * 0.18;
    tops.push([x + t * w, y - h * 0.18 - env * h * 0.72 + jitter]);
  }
  let p = `M${n(x)} ${n(y)}L${n(tops[0]![0])} ${n(tops[0]![1])}`;
  for (let i = 1; i < tops.length; i++) {
    const a = tops[i - 1]!;
    const b = tops[i]!;
    const rr = (Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) * (1.0 + r() * 0.1);
    p += `A${n(rr)} ${n(rr)} 0 0 1 ${n(b[0])} ${n(b[1])}`;
  }
  // flat-ish base with small hanging scallops
  const lb = Math.max(2, Math.round(w / 34));
  p += `L${n(x + w)} ${n(y)}`;
  for (let i = lb - 1; i >= 0; i--) {
    const bx = x + (i / lb) * w;
    const rr = w / lb / 2;
    p += `A${n(rr)} ${n(rr * 0.42)} 0 0 1 ${n(bx)} ${n(y)}`;
  }
  p += 'Z';
  // inner echo line (double-line Pattachitra edge)
  let echo = '';
  for (let i = 1; i < tops.length - 1; i++) {
    const a = tops[i]!;
    const b = tops[i + 1]!;
    if (r() < 0.25) continue;
    const ax = lerp(a[0], b[0], 0.12);
    const bx = lerp(a[0], b[0], 0.88);
    const ay = a[1] + h * 0.16;
    const by = b[1] + h * 0.16;
    const rr = (Math.hypot(bx - ax, by - ay) / 2) * 1.05;
    echo += `M${n(ax)} ${n(ay)}A${n(rr)} ${n(rr)} 0 0 1 ${n(bx)} ${n(by)}`;
  }
  let curls = '';
  if (o.curls !== false) {
    const cnum = Math.max(1, Math.round(w / 70));
    for (let i = 0; i < cnum; i++) {
      const cx = x + w * ((i + 0.5) / cnum) + (r() - 0.5) * 10;
      const cy = y - h * 0.32;
      const s = h * 0.16;
      curls += `M${n(cx - s * 1.6)} ${n(cy + s * 0.6)}q${n(s * 0.2)} ${n(-s * 1.8)} ${n(s * 1.6)} ${n(-s * 1.6)}q${n(s * 1.3)} ${n(s * 0.3)} ${n(s * 0.6)} ${n(s * 1.3)}q${n(-s * 0.6)} ${n(s * 0.6)} ${n(-s * 0.9)} ${n(-s * 0.2)}`;
    }
  }
  // painted volumetric cloud: soft-edged, lit from above, shadowed beneath
  void line;
  void curls;
  const grad = d.lgrad([
    [0, '#FFFFFF', 0.9],
    [0.25, fill],
    [0.7, shade],
    [1, shade, 0.7],
  ]);
  const body =
    `<path d="${p}" fill="${grad}" filter="${d.blur(Math.max(0.8, h * 0.07))}" opacity="0.92"/>` +
    (echo ? `<path d="${echo}" fill="none" stroke="#FFFFFF" stroke-width="${n(h * 0.12)}" stroke-linecap="round" opacity="0.35" filter="${d.blur(Math.max(0.8, h * 0.06))}"/>` : '');
  const drift = o.drift ?? 0;
  if (!drift) return `<g>${body}</g>`;
  return `<g ${anim(o.dir === -1 ? 'hl-driftR' : 'hl-drift', drift, r() * drift)}>${body}</g>`;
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

/** zig-zag lightning bolt with a glow */
export const bolt = (d: Defs, x0: number, y0: number, x1: number, y1: number, seed: number, w = 6, flash = 0) => {
  const r = rng(seed);
  const pts: Pt[] = [[x0, y0]];
  const steps = 7;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    pts.push([lerp(x0, x1, t) + (i % 2 ? 1 : -1) * (8 + r() * 10), lerp(y0, y1, t)]);
  }
  pts.push([x1, y1]);
  const dd = pts.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])} ${n(p[1])}`).join('');
  const body =
    `<path d="${dd}" fill="none" stroke="#FFF3C0" stroke-width="${w * 3.2}" opacity="0.35" stroke-linejoin="round" filter="${d.blur(4)}"/>` +
    `<path d="${dd}" fill="none" stroke="${C.ink}" stroke-width="${w + 3}" stroke-linejoin="miter"/>` +
    `<path d="${dd}" fill="none" stroke="${C.turm}" stroke-width="${w}" stroke-linejoin="miter"/>` +
    `<path d="${dd}" fill="none" stroke="#FFF6D0" stroke-width="${w * 0.35}" stroke-linejoin="miter"/>`;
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
