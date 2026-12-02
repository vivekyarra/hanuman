// Ocean: fish-scale water with rows of curling folk-painted crests.
import { anim, C, Defs, ink, n, rng } from './core';

/** one curling crest (breaking wave) — (x, y) = base left, s = size */
const crest = (x: number, y: number, s: number) =>
  `M${n(x)} ${n(y)}C${n(x + s * 0.3)} ${n(y - s * 0.2)} ${n(x + s * 0.55)} ${n(y - s * 0.95)} ${n(x + s * 1.05)} ${n(y - s * 0.95)}` +
  `C${n(x + s * 1.45)} ${n(y - s * 0.95)} ${n(x + s * 1.55)} ${n(y - s * 0.5)} ${n(x + s * 1.25)} ${n(y - s * 0.42)}` +
  `C${n(x + s * 1.02)} ${n(y - s * 0.38)} ${n(x + s * 1.0)} ${n(y - s * 0.66)} ${n(x + s * 1.18)} ${n(y - s * 0.66)}` +
  `C${n(x + s * 1.5)} ${n(y - s * 0.5)} ${n(x + s * 1.7)} ${n(y - s * 0.1)} ${n(x + s * 2)} ${n(y)}`;

/** a row of crests across the canvas */
export const crestRow = (y: number, s: number, offset: number, fill: string, foam: string, w = 2.2) => {
  let p = `M-60 ${n(y + 30)}L-60 ${n(y)}`;
  let f = '';
  for (let x = -60 + offset; x < 460; x += s * 2) {
    p += crest(x, y, s).replace(/^M[^C]+/, `L${n(x)} ${n(y)}`);
    f += `M${n(x + s * 0.55)} ${n(y - s * 0.55)}Q${n(x + s * 0.8)} ${n(y - s * 0.9)} ${n(x + s * 1.1)} ${n(y - s * 0.86)}`;
  }
  p += `L460 ${n(y + 30)}Z`;
  return `<path d="${p}" fill="${fill}" ${ink(w)}/><path d="${f}" fill="none" stroke="${foam}" stroke-width="${n(Math.max(1.2, s * 0.09))}" stroke-linecap="round"/>`;
};

type OceanOpts = { deep?: string; mid?: string; light?: string; foam?: string; rows?: number; still?: boolean; glint?: string };

/** ocean from surface `y` down to the bottom of any canvas */
export const ocean = (d: Defs, seed: number, y: number, o: OceanOpts = {}) => {
  const r = rng(seed);
  const deep = o.deep ?? C.night;
  const mid = o.mid ?? C.indigo;
  const light = o.light ?? '#3A5E94';
  const foam = o.foam ?? C.cream;
  const rows = o.rows ?? 4;
  let out = `<rect x="-40" y="${n(y)}" width="480" height="900" fill="${d.vgrad(
    [
      [0, light],
      [0.25, mid],
      [1, deep],
    ],
    y,
    y + 220,
  )}"/>`;
  out += `<rect x="-40" y="${n(y)}" width="480" height="900" fill="${d.scales('transparent', foam, 16, 1)}" opacity="0.22"/>`;
  if (o.glint) {
    for (let i = 0; i < 12; i++) {
      const gx = 40 + r() * 320;
      const gy = y + 8 + r() * 60;
      out += `<path d="M${n(gx - 8)} ${n(gy)}h16" stroke="${o.glint}" stroke-width="2" stroke-linecap="round" ${anim('hl-glint', 3 + r() * 3, r() * 6)}/>`;
    }
  }
  for (let i = 0; i < rows; i++) {
    const s = 9 + i * 5;
    const ry = y + 6 + i * (10 + i * 7);
    const row = crestRow(ry, s, -r() * s * 2, i % 2 ? mid : light, foam, 1.6 + i * 0.4);
    out += o.still ? row : `<g ${anim(i % 2 ? 'hl-wave' : 'hl-drift', 5 + i * 1.5, r() * 4)}>${row}</g>`;
  }
  return out;
};

/** gentle river / pond band */
export const pond = (d: Defs, x: number, y: number, w: number, h: number) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w / 2)}" ry="${n(h / 2)}" fill="${d.scales('#3A5E94', C.cream, 12, 0.9)}" ${ink(2.4)}/>`;
