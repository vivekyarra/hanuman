// Canvas-2D painting helpers for the procedural Pattachitra / Kalighat look.
// Everything here draws onto offscreen canvases that become Phaser textures.
import type * as Phaser from 'phaser';

export const INK = '#2B1A12';
export const VERM = '#C8341E';
export const TURM = '#E8A317';
export const INDIGO = '#1F3A6B';
export const LEAF = '#3E7D3A';
export const CREAM = '#F3E3C3';
export const GOLD = '#D9A93B';
export const NIGHT = '#0E1A33';
export const SAFFRON = '#E8742A';

export const INK_N = 0x2b1a12;
export const GOLD_N = 0xd9a93b;
export const CREAM_N = 0xf3e3c3;
export const VERM_N = 0xc8341e;
export const TURM_N = 0xe8a317;

export const FONT_DISPLAY = '"Yatra One", "Rozha One", Georgia, serif';
export const FONT_TITLE = '"Rozha One", "Yatra One", Georgia, serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export type Ctx = CanvasRenderingContext2D;

export const makeCanvas = (w: number, h: number): { c: HTMLCanvasElement; g: Ctx } => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const g = c.getContext('2d');
  if (!g) throw new Error('2d canvas unavailable');
  g.lineJoin = 'round';
  g.lineCap = 'round';
  return { c, g };
};

/** Register (or replace) a canvas as a Phaser texture. */
export const addTex = (scene: Phaser.Scene, key: string, c: HTMLCanvasElement) => {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
};

/** Deterministic tiny PRNG for art (mulberry32). */
export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((ch) => ch + ch).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

/** Mix two hex colours (t=0 → a, t=1 → b). */
export const mix = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
};

export const shade = (hex: string, amt: number) => (amt >= 0 ? mix(hex, '#ffffff', amt) : mix(hex, '#000000', -amt));

export const hexNum = (hex: string) => parseInt(hex.replace('#', ''), 16);

export const rgba = (hex: string, a: number) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

export const ink = (g: Ctx, lw: number, color: string = INK) => {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.stroke();
};

export const fillInk = (g: Ctx, fill: string | CanvasGradient | CanvasPattern, lw: number) => {
  g.fillStyle = fill;
  g.fill();
  if (lw > 0) ink(g, lw);
};

/** Thick stroked limb: ink outline then colour core (gives the bold folk outline). */
export const limb = (g: Ctx, pts: [number, number][], w: number, color: string, lw: number) => {
  const path = () => {
    g.beginPath();
    const p0 = pts[0];
    if (!p0) return;
    g.moveTo(p0[0], p0[1]);
    if (pts.length === 3) {
      const p1 = pts[1];
      const p2 = pts[2];
      if (p1 && p2) g.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    } else {
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i];
        if (p) g.lineTo(p[0], p[1]);
      }
    }
  };
  path();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = INK;
  g.lineWidth = w + lw * 2;
  g.stroke();
  path();
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
};

export const ellipse = (g: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.0001, rx), Math.max(0.0001, ry), rot, 0, Math.PI * 2);
};

export const circle = (g: Ctx, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, Math.max(0.0001, r), 0, Math.PI * 2);
};

/** Scalloped cloud outline: a rounded slab with semicircular bumps on top and bottom. */
export const scallopPath = (g: Ctx, x: number, y: number, w: number, h: number, nTop: number, nBot: number, bumpTop = 1, bumpBot = 0.6) => {
  const r = h / 2;
  g.beginPath();
  // left cap
  g.moveTo(x + r, y + h);
  g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
  // top scallops
  const tw = (w - 2 * r) / Math.max(1, nTop);
  for (let i = 0; i < nTop; i++) {
    const cx = x + r + tw * (i + 0.5);
    g.arc(cx, y, (tw / 2) * bumpTop, Math.PI, 0);
  }
  // right cap
  g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  // bottom scallops (shallower)
  const bw = (w - 2 * r) / Math.max(1, nBot);
  for (let i = nBot - 1; i >= 0; i--) {
    const cx = x + r + bw * (i + 0.5);
    g.ellipse(cx, y + h, bw / 2, (bw / 2) * bumpBot, 0, 0, Math.PI);
  }
  g.closePath();
};

/** Archimedean ink swirl (the Pattachitra cloud curl). */
export const swirl = (g: Ctx, cx: number, cy: number, r: number, turns = 1.6, dir = 1) => {
  g.beginPath();
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = dir * t * turns * Math.PI * 2;
    const rr = r * t;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
};

/** Row of small dots, the classic folk-painting filler. */
export const dotRow = (g: Ctx, x0: number, x1: number, y: number, step: number, r: number, color: string) => {
  g.fillStyle = color;
  for (let x = x0; x <= x1; x += step) {
    circle(g, x, y, r);
    g.fill();
  }
};

/** Lotus flower seen from the side (n petals fanned). */
export const lotus = (g: Ctx, cx: number, cy: number, s: number, petal: string, inner: string, lw: number, n = 5) => {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i - (n - 1) / 2) / n) * Math.PI * 0.95;
    g.save();
    g.translate(cx, cy);
    g.rotate(a + Math.PI / 2);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(s * 0.32, -s * 0.45, 0, -s);
    g.quadraticCurveTo(-s * 0.32, -s * 0.45, 0, 0);
    g.fillStyle = i % 2 ? petal : shade(petal, 0.12);
    g.fill();
    ink(g, lw);
    g.beginPath();
    g.moveTo(0, -s * 0.15);
    g.lineTo(0, -s * 0.7);
    ink(g, lw * 0.6, shade(inner, -0.1));
    g.restore();
  }
  ellipse(g, cx, cy, s * 0.35, s * 0.14);
  fillInk(g, inner, lw);
};

/** Top-down lotus mandala (petal rings). */
export const lotusMandala = (g: Ctx, cx: number, cy: number, r: number, rings: { n: number; r0: number; r1: number; fill: string; off?: number }[], lw: number) => {
  for (const ring of rings) {
    for (let i = 0; i < ring.n; i++) {
      const a = (i / ring.n) * Math.PI * 2 + (ring.off ?? 0);
      g.save();
      g.translate(cx, cy);
      g.rotate(a);
      const w = ((Math.PI * 2 * r * ring.r1) / ring.n) * 0.55;
      g.beginPath();
      g.moveTo(r * ring.r0, 0);
      g.quadraticCurveTo(r * (ring.r0 + ring.r1) * 0.5, -w, r * ring.r1, 0);
      g.quadraticCurveTo(r * (ring.r0 + ring.r1) * 0.5, w, r * ring.r0, 0);
      fillInk(g, ring.fill, lw);
      g.restore();
    }
  }
};

/** Soft radial glow sprite (white core → transparent), tinted at runtime. */
export const glowCanvas = (size: number, inner = 1, falloff = 2.2) => {
  const { c, g } = makeCanvas(size, size);
  const im = g.createImageData(size, size);
  const h = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.min(1, Math.hypot(x + 0.5 - h, y + 0.5 - h) / h);
      const a = Math.pow(1 - d, falloff) * inner;
      const i = (y * size + x) * 4;
      im.data[i] = 255;
      im.data[i + 1] = 255;
      im.data[i + 2] = 255;
      im.data[i + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(im, 0, 0);
  return c;
};

/** Paper grain: fibres, specks and blotches. Tileable. */
export const paperGrain = (size: number) => {
  const { c, g } = makeCanvas(size, size);
  const im = g.createImageData(size, size);
  const r = rng(77);
  for (let i = 0; i < size * size; i++) {
    const n = r();
    const v = n < 0.5 ? 0 : 255;
    const a = Math.abs(n - 0.5) * 2;
    im.data[i * 4] = v === 0 ? 43 : 255;
    im.data[i * 4 + 1] = v === 0 ? 26 : 246;
    im.data[i * 4 + 2] = v === 0 ? 18 : 228;
    im.data[i * 4 + 3] = Math.round(a * a * 150);
  }
  g.putImageData(im, 0, 0);
  // fibres
  for (let i = 0; i < 70; i++) {
    const x = r() * size;
    const y = r() * size;
    const a = r() * Math.PI;
    const l = 6 + r() * 22;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.strokeStyle = r() < 0.5 ? 'rgba(43,26,18,0.55)' : 'rgba(255,248,230,0.7)';
    g.lineWidth = 0.6 + r() * 0.8;
    g.stroke();
  }
  // tileable blotches
  for (let i = 0; i < 10; i++) {
    const x = r() * size;
    const y = r() * size;
    const rad = 10 + r() * 30;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, r() < 0.5 ? 'rgba(120,80,40,0.10)' : 'rgba(255,240,210,0.12)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }
  }
  return c;
};

/** Edge vignette (transparent centre, warm-dark edges). */
export const vignette = (w: number, h: number, strength = 0.55) => {
  const { c, g } = makeCanvas(w, h);
  const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.55);
  gr.addColorStop(0, 'rgba(20,10,5,0)');
  gr.addColorStop(0.65, `rgba(20,10,5,${strength * 0.35})`);
  gr.addColorStop(1, `rgba(20,10,5,${strength})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  return c;
};

/** Vertical gradient strip, stretched at runtime to fill the viewport. */
export const gradientStrip = (stops: [number, string][], h = 256) => {
  const { c, g } = makeCanvas(4, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, h);
  return c;
};

/** Ornamental band of repeating lotus buds / dots for borders. */
export const ornamentBand = (g: Ctx, x: number, y: number, w: number, h: number, bg: string, fg: string, accent: string, lw: number) => {
  g.fillStyle = bg;
  g.fillRect(x, y, w, h);
  g.beginPath();
  g.rect(x, y, w, h);
  ink(g, lw);
  const n = Math.max(1, Math.round(w / (h * 1.2)));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x + step * (i + 0.5);
    g.beginPath();
    g.moveTo(cx, y + h * 0.85);
    g.quadraticCurveTo(cx + step * 0.35, y + h * 0.45, cx, y + h * 0.15);
    g.quadraticCurveTo(cx - step * 0.35, y + h * 0.45, cx, y + h * 0.85);
    fillInk(g, fg, lw * 0.7);
    circle(g, cx + step / 2, y + h / 2, h * 0.1);
    g.fillStyle = accent;
    g.fill();
  }
};

/** Draw text fitted to max width; returns used font size. */
export const fitText = (g: Ctx, text: string, x: number, y: number, maxW: number, size: number, font: string) => {
  let s = size;
  g.font = `${s}px ${font}`;
  while (g.measureText(text).width > maxW && s > 8) {
    s -= 1;
    g.font = `${s}px ${font}`;
  }
  g.fillText(text, x, y);
  return s;
};
