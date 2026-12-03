// Atmosphere and action: haze between depth layers, embers, fireflies,
// light shafts, impact bursts, speed lines, dust and debris.
import { anim, C, Defs, glow, ink, n, rng } from './core';

/** aerial-perspective haze: a band that fades distant layers into the sky */
export const haze = (d: Defs, y: number, h: number, color: string, op = 0.6) =>
  `<rect x="-60" y="${n(y - h)}" width="520" height="${n(h * 1.6)}" fill="${d.vgrad([[0, color, 0], [0.62, color, op], [1, color, 0]], y - h, y + h * 0.6)}"/>`;

/** a whole-scene colour wash (time of day / key light) */
export const wash = (d: Defs, top: number, bot: number, color: string, op: number, from = 0) =>
  `<rect x="-60" y="${n(top - 40)}" width="520" height="${n(bot - top + 80)}" fill="${d.vgrad([[0, color, op * from], [1, color, op]], top, bot)}"/>`;

/** soft cone of light from a source */
export const shaft = (d: Defs, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, color: string, op = 0.4) => {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  const cx = Math.cos(a);
  const sy = Math.sin(a);
  return `<path d="M${n(x0 - cx * w0)} ${n(y0 - sy * w0)}L${n(x0 + cx * w0)} ${n(y0 + sy * w0)}L${n(x1 + cx * w1)} ${n(y1 + sy * w1)}L${n(x1 - cx * w1)} ${n(y1 - sy * w1)}Z" fill="${d.lgrad([[0, color, op], [1, color, 0]], 0, 0, x1 > x0 ? 1 : 0, 1)}"/>`;
};

/** rising embers */
export const embers = (d: Defs, seed: number, count: number, x0: number, y0: number, x1: number, y1: number, color = '#FFB040') => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    out += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(0.8 + r() * 1.6)}" fill="${color}" ${anim('hl-rise', 2 + r() * 3, r() * 4)}/>`;
  }
  return glow(d, (x0 + x1) / 2, y1, (x1 - x0) * 0.5, color, 0.12) + out;
};

/** fireflies in a dark grove */
export const fireflies = (d: Defs, seed: number, count: number, x0: number, y0: number, x1: number, y1: number, color = '#E8FF9A') => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i++) out += `<g ${anim('hl-twinkle', 1.5 + r() * 2, r() * 3)}>${glow(d, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 5, color, 0.95)}</g>`;
  return out;
};

/** impact flash: a jagged star with a white core */
export const impact = (d: Defs, x: number, y: number, s: number, color = '#FFE27A') => {
  let star = '';
  const r = rng(Math.round(x * 7 + y));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rr = i % 2 ? s * (0.35 + r() * 0.1) : s * (0.8 + r() * 0.5);
    star += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * rr)} ${n(y + Math.sin(a) * rr)}`;
  }
  return glow(d, x, y, s * 2.2, color, 0.75) + `<path d="${star}Z" fill="${color}" ${ink(1.6)}/>` + `<circle cx="${n(x)}" cy="${n(y)}" r="${n(s * 0.28)}" fill="#FFFFFF"/>`;
};

/** speed / motion lines trailing in direction (dx, dy) */
export const speedLines = (seed: number, x: number, y: number, dx: number, dy: number, len: number, spread: number, count = 9, color: string = C.cream) => {
  const r = rng(seed);
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  let p = '';
  for (let i = 0; i < count; i++) {
    const o = (r() - 0.5) * spread;
    const sx = x - uy * o + ux * r() * len * 0.3;
    const sy = y + ux * o + uy * r() * len * 0.3;
    const ll = len * (0.4 + r() * 0.6);
    p += `M${n(sx)} ${n(sy)}l${n(ux * ll)} ${n(uy * ll)}`;
  }
  return `<path d="${p}" stroke="${color}" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>`;
};

/** flying rocks / splinters / shield shards */
export const debris = (seed: number, x: number, y: number, spread: number, count: number, fill = '#8A6A4A') => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;
    const dist = spread * (0.3 + r() * 0.7);
    const px = x + Math.cos(a) * dist;
    const py = y + Math.sin(a) * dist * 0.8;
    const s = 2 + r() * 4;
    out += `<path d="M${n(px)} ${n(py)}l${n(s)} ${n(-s * 0.4)}l${n(s * 0.3)} ${n(s)}l${n(-s * 1.1)} ${n(s * 0.3)}z" fill="${fill}" ${ink(1)} transform="rotate(${n(r() * 360)} ${n(px)} ${n(py)})"/>`;
  }
  return out;
};

/** billowing dust cloud */
export const dust = (d: Defs, seed: number, x: number, y: number, w: number, color = '#C8A878', op = 0.7) => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < 7; i++) out += `<circle cx="${n(x + (r() - 0.5) * w)}" cy="${n(y - r() * w * 0.3)}" r="${n(w * (0.12 + r() * 0.16))}" fill="${color}" opacity="${n(op * (0.5 + r() * 0.5))}"/>`;
  return glow(d, x, y, w * 0.6, color, 0.4) + out;
};

/** glowing serpent-coils of the brahmastra around a body */
export const coils = (d: Defs, x: number, y: number, h: number, w: number) => {
  let p = '';
  for (let i = 0; i < 5; i++) {
    const yy = y - h * (0.18 + i * 0.16);
    p += `M${n(x - w)} ${n(yy)}Q${n(x)} ${n(yy + 8)} ${n(x + w)} ${n(yy - 2)}`;
  }
  return glow(d, x, y - h * 0.5, h * 0.8, '#9AD8FF', 0.4, anim('hl-breathe', 1.6)) + `<path d="${p}" fill="none" stroke="#2B3A6A" stroke-width="5.5" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#BFE8FF" stroke-width="3" stroke-linecap="round" ${anim('hl-breathe', 1.2)}/>`;
};

/** Kishkindha's boulder hills: stacked rounded granite */
export const boulders = (d: Defs, seed: number, cx: number, base: number, w: number, h: number, fill = '#9A7A5A', shade = '#6E5238') => {
  const r = rng(seed);
  let out = '';
  const rows = Math.max(2, Math.round(h / 22));
  for (let row = 0; row < rows; row++) {
    const ry = base - row * (h / rows);
    const rw = w * (1 - row / (rows + 0.6));
    const count = Math.max(1, Math.round(rw / 34));
    for (let i = 0; i < count; i++) {
      const bx = cx - rw / 2 + (rw / count) * (i + 0.5) + (r() - 0.5) * 8;
      const bw = (rw / count) * (0.6 + r() * 0.35);
      const bh = (h / rows) * (0.9 + r() * 0.5);
      out += `<ellipse cx="${n(bx)}" cy="${n(ry - bh * 0.4)}" rx="${n(bw * 0.6)}" ry="${n(bh * 0.6)}" fill="${d.lgrad([[0, fill], [1, shade]], 0, 0, 0.6, 1)}" ${ink(2)}/>`;
      out += `<path d="M${n(bx - bw * 0.3)} ${n(ry - bh * 0.75)}q${n(bw * 0.2)} ${n(-bh * 0.18)} ${n(bw * 0.4)} ${n(-bh * 0.05)}" fill="none" stroke="#E8D2A8" stroke-width="1.4" opacity="0.6"/>`;
    }
  }
  return out;
};
