// Ornamental painted borders, paper grain and vignette.
import { beads, C, Defs, ink, n } from './core';

/** paper grain overlay (feTurbulence) */
export const grain = (d: Defs, x: number, y: number, w: number, h: number, op = 0.55) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" filter="${d.grain(op)}" style="mix-blend-mode:multiply" pointer-events="none"/>`;

/** warm painterly vignette */
export const vignette = (d: Defs, x: number, y: number, w: number, h: number, op = 0.5) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${d.rgrad([
    [0.55, C.ink, 0],
    [1, C.ink, op],
  ], 0.5, 0.5, 0.75)}" pointer-events="none"/>`;

/** a row of lotus-petal / scroll motifs along a horizontal band */
const band = (x0: number, x1: number, y: number, size: number, petal: string) => {
  let p = '';
  let dots = '';
  for (let x = x0 + size / 2; x < x1; x += size) {
    p += `M${n(x - size * 0.38)} ${n(y + size * 0.3)}Q${n(x - size * 0.3)} ${n(y - size * 0.38)} ${n(x)} ${n(y - size * 0.42)}Q${n(x + size * 0.3)} ${n(y - size * 0.38)} ${n(x + size * 0.38)} ${n(y + size * 0.3)}Q${n(x)} ${n(y + size * 0.05)} ${n(x - size * 0.38)} ${n(y + size * 0.3)}Z`;
    dots += `<circle cx="${n(x + size / 2)}" cy="${n(y)}" r="${n(size * 0.1)}"/>`;
  }
  return `<path d="${p}" fill="${petal}" ${ink(1.1)}/><g fill="${C.cream}">${dots}</g>`;
};

/** ornate Pattachitra border around (0,0)-(w,h). Content should be drawn first. */
export const frame = (_d: Defs, w: number, h: number, o: { size?: number; color?: string; petal?: string } = {}) => {
  const s = o.size ?? 11;
  const color = o.color ?? C.verm;
  const petal = o.petal ?? C.turm;
  const outer = `M0 0H${w}V${h}H0Z`;
  const inner = `M${s} ${s}V${h - s}H${w - s}V${s}Z`;
  let out = `<path d="${outer}${inner}" fill="${color}" fill-rule="evenodd"/>`;
  // top & bottom petal rows
  out += band(s, w - s, s / 2, s, petal);
  out += band(s, w - s, h - s / 2, s, petal).replace(/<path d="/, `<path transform="rotate(180 ${w / 2} ${h - s / 2})" d="`);
  // side bead columns
  out += beads([[s / 2, s], [s / 2, h - s]], s * 0.7, s * 0.2, petal) + beads([[w - s / 2, s], [w - s / 2, h - s]], s * 0.7, s * 0.2, petal);
  out += `<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" fill="none" ${ink(3)}/>`;
  out += `<rect x="${s}" y="${s}" width="${w - s * 2}" height="${h - s * 2}" fill="none" ${ink(2.4)}/>`;
  out += `<rect x="${s + 3}" y="${s + 3}" width="${w - s * 2 - 6}" height="${h - s * 2 - 6}" fill="none" stroke="${C.gold}" stroke-width="1.2"/>`;
  // corner rosettes
  for (const [cx, cy] of [
    [s / 2 + 1, s / 2 + 1],
    [w - s / 2 - 1, s / 2 + 1],
    [s / 2 + 1, h - s / 2 - 1],
    [w - s / 2 - 1, h - s / 2 - 1],
  ] as const) {
    out += `<circle cx="${cx}" cy="${cy}" r="${n(s * 0.72)}" fill="${C.gold}" ${ink(1.8)}/><circle cx="${cx}" cy="${cy}" r="${n(s * 0.3)}" fill="${color}" ${ink(1)}/>`;
  }
  return out;
};

/** CSS data-URI of a horizontal lotus border strip (for HTML chrome) */
export const borderStripUri = (h = 14, color: string = C.verm, petal: string = C.turm) => {
  const w = h * 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${color}"/>${band(0, w, h / 2, h, petal)}<path d="M0 0.75H${w}M0 ${h - 0.75}H${w}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.98"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
