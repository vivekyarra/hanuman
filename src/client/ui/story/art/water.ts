// Ocean: soft rolling swells in perspective, lit crests and a path of reflected light.
import { anim, C, Defs, n, rng } from './core';

/** one rolling swell across the canvas: a soft wave band, lit along its crest */
const swell = (d: Defs, seed: number, y: number, amp: number, len: number, fill: string, foam: string, op: number) => {
  const r = rng(seed);
  let p = `M-60 ${n(y + amp * 6)}L-60 ${n(y)}`;
  let crestLine = '';
  for (let x = -60 - r() * len; x < 470; x += len) {
    const h = amp * (0.7 + r() * 0.6);
    p += `Q${n(x + len * 0.25)} ${n(y - h)} ${n(x + len * 0.5)} ${n(y)}T${n(x + len)} ${n(y)}`;
    if (r() < 0.75) crestLine += `M${n(x + len * 0.12)} ${n(y - h * 0.45)}Q${n(x + len * 0.25)} ${n(y - h * 0.95)} ${n(x + len * 0.4)} ${n(y - h * 0.45)}`;
  }
  p += `L470 ${n(y + amp * 6)}Z`;
  return (
    `<path d="${p}" fill="${fill}" opacity="${n(op)}"/>` +
    `<path d="${crestLine}" fill="none" stroke="${foam}" stroke-width="${n(Math.max(0.6, amp * 0.22))}" stroke-linecap="round" opacity="0.55" filter="${d.blur(Math.max(0.3, amp * 0.08))}"/>`
  );
};

/** a crest row kept for callers that draw a single line of surf */
export const crestRow = (y: number, s: number, offset: number, fill: string, foam: string, w = 2.2) => {
  let p = `M-60 ${n(y + 30)}L-60 ${n(y)}`;
  let f = '';
  for (let x = -60 + offset; x < 460; x += s * 2) {
    p += `Q${n(x + s * 0.5)} ${n(y - s * 0.6)} ${n(x + s)} ${n(y)}T${n(x + s * 2)} ${n(y)}`;
    f += `M${n(x + s * 0.2)} ${n(y - s * 0.25)}Q${n(x + s * 0.5)} ${n(y - s * 0.6)} ${n(x + s * 0.8)} ${n(y - s * 0.25)}`;
  }
  p += `L460 ${n(y + 30)}Z`;
  return `<path d="${p}" fill="${fill}" stroke="${C.ink}" stroke-opacity="0.3" stroke-width="${n(w * 0.4)}"/><path d="${f}" fill="none" stroke="${foam}" stroke-width="${n(Math.max(1, s * 0.08))}" stroke-linecap="round" opacity="0.7"/>`;
};

type OceanOpts = { deep?: string; mid?: string; light?: string; foam?: string; rows?: number; still?: boolean; glint?: string };

/** ocean from surface `y` down to the bottom of any canvas: swells grow toward
 *  the viewer; the sky's light lies on the water as a shimmering path */
export const ocean = (d: Defs, seed: number, y: number, o: OceanOpts = {}) => {
  const r = rng(seed);
  const deep = o.deep ?? C.night;
  const mid = o.mid ?? C.indigo;
  const light = o.light ?? '#3A5E94';
  const foam = o.foam ?? C.cream;
  const rows = (o.rows ?? 4) + 3;
  let out = `<rect x="-40" y="${n(y)}" width="480" height="900" fill="${d.vgrad([[0, light], [0.18, mid], [1, deep]], y, y + 220)}"/>`;
  // a bright haze line at the horizon
  out += `<rect x="-40" y="${n(y - 1)}" width="480" height="4" fill="${foam}" opacity="0.35" filter="${d.blur(1.5)}"/>`;
  // reflected light: a column of broken glints widening toward the viewer
  const gc = o.glint ?? foam;
  const gx = 120 + r() * 160;
  let glints = '';
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const yy = y + 3 + t * t * 120;
    const w = 6 + t * 46;
    const xx = gx + (r() - 0.5) * w * 1.4;
    glints += `<path d="M${n(xx - w * 0.3)} ${n(yy)}h${n(w * (0.3 + r() * 0.4))}" stroke="${gc}" stroke-width="${n(0.8 + t * 2)}" stroke-linecap="round" opacity="${n(0.75 - t * 0.4)}" ${anim('hl-glint', 3 + r() * 3, r() * 6)}/>`;
  }
  out += `<g filter="${d.blur(0.4)}">${glints}</g>`;
  for (let i = 0; i < rows; i++) {
    const t = i / Math.max(1, rows - 1);
    const amp = 1.2 + t * t * 9;
    const len = 26 + t * 70;
    const ry = y + 4 + t * t * 110;
    const fill = d.vgrad([[0, i % 2 ? light : mid], [1, deep]], ry - amp, ry + amp * 6);
    const row = swell(d, seed * 7 + i, ry, amp, len, fill, foam, 0.55 + t * 0.35);
    out += o.still ? row : `<g ${anim(i % 2 ? 'hl-wave' : 'hl-drift', 5 + i * 1.5, r() * 4)}>${row}</g>`;
  }
  return out;
};

/** gentle river / pond band: still water with a sky reflection */
export const pond = (d: Defs, x: number, y: number, w: number, h: number) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w / 2)}" ry="${n(h / 2)}" fill="${d.vgrad([[0, '#8AA8C8'], [0.5, '#3A5E94'], [1, '#1E3A5E']], y - h / 2, y + h / 2)}" stroke="#2A3A4A" stroke-width="1" stroke-opacity="0.5"/>` +
  `<path d="M${n(x - w * 0.3)} ${n(y - h * 0.1)}h${n(w * 0.25)}M${n(x + w * 0.05)} ${n(y + h * 0.12)}h${n(w * 0.2)}" stroke="#E8F0F8" stroke-width="1.2" opacity="0.5" stroke-linecap="round"/>`;
