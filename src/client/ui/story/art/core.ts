// Painted-art core: palette, seeded randomness, path helpers and a <defs>
// collector. Everything in ui/story/art is painted as plain SVG strings (no
// image files, no fetches): soft gradients, blurred form shadows, rim light.
import './anim.css';

/** Palette (spec §9.1) plus a few mixed tones a painter would grind. */
export const C = {
  verm: '#C8341E',
  turm: '#E8A317',
  indigo: '#1F3A6B',
  leaf: '#3E7D3A',
  cream: '#F3E3C3',
  ink: '#2B1A12',
  gold: '#D9A93B',
  night: '#0E1A33',
  // mixed tones
  saffron: '#E2702A',
  ember: '#9E2A16',
  deepLeaf: '#24502A',
  moss: '#5E8F3E',
  paper: '#F8ECD2',
  peach: '#F4CFA0',
  dusk: '#6B2C4A',
  slate: '#3A4E78',
  stone: '#8A6A4A',
  sand: '#E9C98A',
  sky: '#9CC3D9',
  mist: '#E8D9BC',
} as const;

export type Pt = readonly [number, number];
export type RNG = () => number;

/** mulberry32 — small, deterministic. */
export const rng = (seed: number): RNG => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** compact number formatting for path data */
export const n = (v: number): string => {
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? '0' : String(r);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Catmull-Rom spline through points → cubic Bézier path data. */
export const smooth = (pts: readonly Pt[], closed = false, tension = 1): string => {
  const len = pts.length;
  if (len < 2) return '';
  const at = (i: number): Pt => {
    if (closed) return pts[((i % len) + len) % len]!;
    return pts[Math.max(0, Math.min(len - 1, i))]!;
  };
  const p0 = at(0);
  let d = `M${n(p0[0])} ${n(p0[1])}`;
  const segs = closed ? len : len - 1;
  const k = tension / 6;
  for (let i = 0; i < segs; i++) {
    const a = at(i - 1);
    const b = at(i);
    const c = at(i + 1);
    const e = at(i + 2);
    const c1x = b[0] + (c[0] - a[0]) * k;
    const c1y = b[1] + (c[1] - a[1]) * k;
    const c2x = c[0] - (e[0] - b[0]) * k;
    const c2y = c[1] - (e[1] - b[1]) * k;
    d += `C${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(c[0])} ${n(c[1])}`;
  }
  return closed ? d + 'Z' : d;
};

export const poly = (pts: readonly Pt[], closed = true): string =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])} ${n(p[1])}`).join('') + (closed ? 'Z' : '');

/** An organic closed blob around (cx, cy). */
export const blob = (r: RNG, cx: number, cy: number, rx: number, ry: number, count = 9, wobble = 0.12): string => {
  const pts: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const k = 1 + (r() * 2 - 1) * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts, true);
};

/** contour stroke attributes: a fine, slightly translucent painter's line
 *  (the art is rendered as digital painting, not heavy folk-art outlines) */
export const ink = (w = 3, color: string = C.ink) =>
  `stroke="${color}" stroke-width="${n(w * 0.55 + 0.15)}" stroke-opacity="0.72" stroke-linejoin="round" stroke-linecap="round"`;

export const g = (inner: string, attrs = '') => (inner ? `<g${attrs ? ' ' + attrs : ''}>${inner}</g>` : '');

export const tr = (x: number, y: number, s = 1, rot = 0, flip = 1) =>
  `transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${s !== 1 || flip !== 1 ? ` scale(${n(s * flip)} ${n(s)})` : ''}"`;

/** CSS-animation helper: class + per-element timing so things never sync up. */
export const anim = (cls: string, dur: number, delay = 0) =>
  `class="${cls}" style="animation-duration:${n(dur)}s;animation-delay:${n(-delay)}s"`;

let uidCounter = 0;
/** Gradient / pattern / filter collector with unique ids per drawing. */
export class Defs {
  private readonly prefix: string;
  private readonly keyed = new Map<string, string>();
  private readonly out: string[] = [];
  constructor() {
    uidCounter = (uidCounter + 1) % 1e9;
    this.prefix = 'hl' + uidCounter.toString(36);
  }
  /** register a def under a cache key; `make` receives the final id */
  id(key: string, make: (id: string) => string): string {
    const hit = this.keyed.get(key);
    if (hit) return hit;
    const id = `${this.prefix}_${this.keyed.size.toString(36)}`;
    this.keyed.set(key, id);
    this.out.push(make(id));
    return id;
  }
  url(key: string, make: (id: string) => string) {
    return `url(#${this.id(key, make)})`;
  }
  /** vertical linear gradient in user space (y0 → y1) */
  vgrad(stops: readonly (readonly [number, string, number?])[], y0: number, y1: number): string {
    const key = `vg${y0},${y1},${stops.map((s) => s.join(':')).join('|')}`;
    return this.url(
      key,
      (id) =>
        `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${n(y0)}" x2="0" y2="${n(y1)}">${stopsXml(stops)}</linearGradient>`,
    );
  }
  /** object-bounding-box linear gradient (top → bottom by default) */
  lgrad(stops: readonly (readonly [number, string, number?])[], x1 = 0, y1 = 0, x2 = 0, y2 = 1): string {
    const key = `lg${x1},${y1},${x2},${y2},${stops.map((s) => s.join(':')).join('|')}`;
    return this.url(
      key,
      (id) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopsXml(stops)}</linearGradient>`,
    );
  }
  /** radial gradient on the object's bounding box */
  rgrad(stops: readonly (readonly [number, string, number?])[], cx = 0.5, cy = 0.5, r = 0.5): string {
    const key = `rg${cx},${cy},${r},${stops.map((s) => s.join(':')).join('|')}`;
    return this.url(
      key,
      (id) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stopsXml(stops)}</radialGradient>`,
    );
  }
  pattern(key: string, w: number, h: number, body: string, rot = 0): string {
    return this.url(
      'p' + key,
      (id) =>
        `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${rot ? ` patternTransform="rotate(${rot})"` : ''}>${body}</pattern>`,
    );
  }
  // ---- folk-painting fills ------------------------------------------------
  dots(bg: string, fg: string, size = 8, r = 1.1, op = 1) {
    const h = size / 2;
    return this.pattern(
      `d${bg}${fg}${size}${r}${op}`,
      size,
      size,
      `<rect width="${size}" height="${size}" fill="${bg}"/><g fill="${fg}" opacity="${op}"><circle cx="${h / 2}" cy="${h / 2}" r="${r}"/><circle cx="${h * 1.5}" cy="${h * 1.5}" r="${r}"/></g>`,
    );
  }
  hatch(bg: string, fg: string, size = 6, w = 1, rot = 45, op = 1) {
    return this.pattern(
      `h${bg}${fg}${size}${w}${rot}${op}`,
      size,
      size,
      `<rect width="${size}" height="${size}" fill="${bg}"/><path d="M0 ${size / 2}H${size}" stroke="${fg}" stroke-width="${w}" opacity="${op}"/>`,
      rot,
    );
  }
  /** fish-scale water */
  scales(bg: string, fg: string, size = 14, w = 1.2) {
    const h = size / 2;
    return this.pattern(
      `s${bg}${fg}${size}${w}`,
      size,
      h,
      `<rect width="${size}" height="${h}" fill="${bg}"/><path d="M0 ${h}A${h} ${h} 0 0 1 ${size} ${h}M${-h} 0A${h} ${h} 0 0 1 ${h} 0M${h} 0A${h} ${h} 0 0 1 ${size + h} 0" fill="none" stroke="${fg}" stroke-width="${w}"/>`,
    );
  }
  /** small four-petal flowers (textile motif) */
  flowers(bg: string, fg: string, mid: string, size = 16) {
    const c = size / 2;
    const p = size * 0.17;
    const petals = [0, 90, 180, 270]
      .map((a) => `<ellipse cx="${c}" cy="${c - p}" rx="${p * 0.55}" ry="${p}" transform="rotate(${a} ${c} ${c})"/>`)
      .join('');
    return this.pattern(
      `f${bg}${fg}${mid}${size}`,
      size,
      size,
      `<rect width="${size}" height="${size}" fill="${bg}"/><g fill="${fg}">${petals}</g><circle cx="${c}" cy="${c}" r="${p * 0.45}" fill="${mid}"/><circle cx="0" cy="0" r="${p * 0.35}" fill="${fg}"/><circle cx="${size}" cy="0" r="${p * 0.35}" fill="${fg}"/><circle cx="0" cy="${size}" r="${p * 0.35}" fill="${fg}"/><circle cx="${size}" cy="${size}" r="${p * 0.35}" fill="${fg}"/>`,
    );
  }
  /** leaf-cluster foliage */
  leaves(bg: string, a: string, b: string, size = 14) {
    const s = size;
    return this.pattern(
      `l${bg}${a}${b}${s}`,
      s,
      s,
      `<rect width="${s}" height="${s}" fill="${bg}"/>` +
        `<path d="M${s * 0.2} ${s * 0.45}q${s * 0.15} ${-s * 0.3} ${s * 0.32} ${-s * 0.05}q${-s * 0.15} ${s * 0.18} ${-s * 0.32} ${s * 0.05}z" fill="${a}"/>` +
        `<path d="M${s * 0.6} ${s * 0.95}q${s * 0.15} ${-s * 0.3} ${s * 0.32} ${-s * 0.05}q${-s * 0.15} ${s * 0.18} ${-s * 0.32} ${s * 0.05}z" fill="${b}"/>` +
        `<circle cx="${s * 0.78}" cy="${s * 0.3}" r="${s * 0.06}" fill="${a}"/>`,
    );
  }
  /** zig-zag textile border fill */
  zigzag(bg: string, fg: string, size = 8, w = 1.4) {
    return this.pattern(
      `z${bg}${fg}${size}${w}`,
      size,
      size / 2,
      `<rect width="${size}" height="${size / 2}" fill="${bg}"/><path d="M0 ${size / 2}L${size / 2} 0L${size} ${size / 2}" fill="none" stroke="${fg}" stroke-width="${w}"/>`,
    );
  }
  /** paper grain via fractal noise */
  grain(op = 0.5) {
    return this.url(
      `grain${op}`,
      (id) =>
        `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.17 0 0 0 0 0.1 0 0 0 0 0.07 0 0 0 ${op} -0.12"/></filter>`,
    );
  }
  /** soft blur for glows */
  blur(sd: number) {
    return this.url(
      `blur${sd}`,
      (id) =>
        `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`,
    );
  }
  render() {
    return this.out.length ? `<defs>${this.out.join('')}</defs>` : '';
  }
}

const stopsXml = (stops: readonly (readonly [number, string, number?])[]) =>
  stops
    .map(
      ([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op !== undefined && op !== 1 ? ` stop-opacity="${op}"` : ''}/>`,
    )
    .join('');

/** soft radial light (no filter — cheap on phones) */
export const glow = (d: Defs, cx: number, cy: number, r: number, color: string, op = 0.6, extra = '') =>
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${d.rgrad([
    [0, color, op],
    [0.45, color, op * 0.45],
    [1, color, 0],
  ])}"${extra ? ' ' + extra : ''}/>`;

/** a "drawn" closed shape: fill + ink outline */
export const shape = (dPath: string, fill: string, w = 3, extra = '') =>
  `<path d="${dPath}" fill="${fill}" ${ink(w)}${extra ? ' ' + extra : ''}/>`;

/** dotted line along points (Pattachitra edge beading) */
export const beads = (pts: readonly Pt[], spacing: number, r: number, fill: string) => {
  let out = '';
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let t = carry;
    while (t <= len) {
      const k = t / len;
      out += `<circle cx="${n(lerp(a[0], b[0], k))}" cy="${n(lerp(a[1], b[1], k))}" r="${r}"/>`;
      t += spacing;
    }
    carry = t - len;
  }
  return `<g fill="${fill}">${out}</g>`;
};

/** sample a quadratic/cubic-free polyline approximation of a circle arc */
export const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, count: number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= count; i++) {
    const a = lerp(a0, a1, i / count);
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
};

/** wrap drawn content into a standalone, responsive SVG document */
export const svgDoc = (viewBox: string, d: Defs, body: string, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice" class="hl-art"${extra ? ' ' + extra : ''}>${d.render()}${body}</svg>`;
