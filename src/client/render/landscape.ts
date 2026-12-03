// Distant painted landmarks for the parallax backdrop (Pattachitra landscapes with
// atmospheric perspective). Each painter draws a bottom-anchored silhouette band
// onto an offscreen canvas once; the backdrop then only moves/tints the textures.
import { circle, ellipse, GOLD, hexToRgb, INK, makeCanvas, mix, rgba, rgbToHex, rng, shade, TURM, VERM, type Ctx } from './paint';
// background art never gets hard cartoon outlines: dark ink becomes a faint tonal edge
import { blurred as blurredSprite, clump, mottleCanvas, paintRealTree, tonalFill as fillInk, tonalInk as ink, volCloud } from './realism';

/** Light direction: -1 = light from the left, 1 = from the right. */
export type PaintOpts = {
  lx: number;
  night?: boolean;
  /** Lanka Burns: flames on the roofs, smoke smudges */
  fire?: boolean;
  /** palette override (painter specific) */
  cols?: string[];
  /** painter specific variant switch */
  v?: string;
};

export type Painter = (g: Ctx, w: number, h: number, r: () => number, o: PaintOpts) => void;

const lit = (col: string, o: PaintOpts, k = 0.18) => (o.night ? mix(col, '#C8D4F0', k * 0.8) : shade(col, k));
const dim = (col: string, o: PaintOpts, k = 0.22) => (o.night ? mix(col, '#0A1028', k * 1.4) : mix(col, '#2B1A30', k));
const lw = (k = 1) => 2.4 * k;

// ---------------------------------------------------------------- post-process

/** Atmospheric perspective: wash the painted layer toward the haze colour, more in the valleys. */
export const atmos = (g: Ctx, w: number, h: number, col: string, k: number, valley: number) => {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  if (k > 0) {
    g.globalAlpha = k;
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
  }
  if (valley > 0) {
    g.globalAlpha = 1;
    const gr = g.createLinearGradient(0, h * 0.35, 0, h);
    gr.addColorStop(0, rgba(col, 0));
    gr.addColorStop(1, rgba(col, Math.min(1, valley)));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
};

/** Dusty, desaturated "forgotten years" grade (Acts 2–3), baked into a canvas. */
export const muteCanvas = (c: HTMLCanvasElement, k: number, dust = '#B39A74') => {
  if (k <= 0) return;
  const g = c.getContext('2d');
  if (!g) return;
  const im = g.getImageData(0, 0, c.width, c.height);
  const d = im.data;
  const [dr, dg, db] = hexToRgb(dust);
  const kd = k * 0.22;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i] ?? 0;
    const gg = d[i + 1] ?? 0;
    const b = d[i + 2] ?? 0;
    const l = r * 0.3 + gg * 0.59 + b * 0.11;
    d[i] = r + (l - r) * k + (dr - l) * kd;
    d[i + 1] = gg + (l - gg) * k + (dg - l) * kd;
    d[i + 2] = b + (l - b) * k + (db - l) * kd;
  }
  g.putImageData(im, 0, 0);
};

/**
 * Painterly finish, baked once: depth-of-field softness for far layers (canvas blur filter,
 * silently skipped where unsupported) and dry-brush grain so fills read as pigment on paper.
 */
export const painterly = (c: HTMLCanvasElement, blur: number, grain: number, seed: number): HTMLCanvasElement => {
  let out = c;
  if (blur > 0.05) {
    const m = makeCanvas(c.width, c.height);
    m.g.filter = `blur(${blur.toFixed(2)}px)`;
    m.g.drawImage(c, 0, 0);
    m.g.filter = 'none';
    out = m.c;
  }
  if (grain > 0) mottleCanvas(out, Math.min(1, grain * 0.8), seed + 3, 1.5);
  const g = out.getContext('2d');
  if (!g || grain <= 0) return out;
  const r = rng(seed);
  const n = Math.round(((out.width * out.height) / 160) * grain);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  for (const [col, lwid] of [['rgba(255,246,226,0.16)', 1.4], ['rgba(36,18,10,0.14)', 1.2], ['rgba(255,255,255,0.08)', 3]] as const) {
    g.beginPath();
    for (let i = 0; i < n / 3; i++) {
      const x = r() * out.width;
      const y = r() * out.height;
      const a = (r() - 0.5) * 0.9;
      const l = 2 + r() * (lwid > 2 ? 14 : 7);
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    g.strokeStyle = col;
    g.lineWidth = lwid;
    g.lineCap = 'round';
    g.stroke();
  }
  g.restore();
  return out;
};

/** Mute a single hex colour the same way (for runtime sky colours). */
export const muteHex = (hex: string, k: number, dust = '#B39A74') => {
  if (k <= 0) return hex;
  const [r, g, b] = hexToRgb(hex);
  const [dr, dg, db] = hexToRgb(dust);
  const l = r * 0.3 + g * 0.59 + b * 0.11;
  const kd = k * 0.22;
  return rgbToHex(r + (l - r) * k + (dr - l) * kd, g + (l - g) * k + (dg - l) * kd, b + (l - b) * k + (db - l) * kd);
};

// ---------------------------------------------------------------- shared shapes

/** Round boulder with a two-tone painted crescent and ink rim. */
const boulder = (g: Ctx, x: number, y: number, rx: number, ry: number, col: string, o: PaintOpts, line: number) => {
  ellipse(g, x, y, rx, ry);
  g.fillStyle = dim(col, o, 0.28);
  g.fill();
  ellipse(g, x + o.lx * rx * 0.18, y - ry * 0.16, rx * 0.8, ry * 0.78);
  g.fillStyle = col;
  g.fill();
  ellipse(g, x + o.lx * rx * 0.38, y - ry * 0.4, rx * 0.28, ry * 0.18);
  g.fillStyle = lit(col, o, 0.22);
  g.fill();
  ellipse(g, x, y, rx, ry);
  ink(g, line, rgba(INK, 0.85));
};

/** An irregular foliage clump (forest crowns): shadow mass, leaves leaning to the light. */
const canopy = (g: Ctx, x: number, y: number, rad: number, col: string, o: PaintOpts, r: () => number, line: number, flowers?: string) => {
  void line;
  // a few branch tips peeking between clumps
  g.strokeStyle = o.night ? '#2A2630' : '#4A3020';
  g.lineWidth = Math.max(1, rad * 0.06);
  g.beginPath();
  g.moveTo(x, y + rad * 0.9);
  g.quadraticCurveTo(x + (r() - 0.5) * rad * 0.4, y + rad * 0.2, x + (r() - 0.5) * rad * 0.6, y - rad * 0.3);
  g.stroke();
  clump(g, x, y, rad * 1.05, o.night ? mix(col, '#1A2238', 0.35) : col, o.lx, r, flowers);
};

/** Band of dense forest canopy along the bottom edge. */
const forestBand = (g: Ctx, w: number, h: number, top: number, cols: string[], o: PaintOpts, r: () => number, size: number, flowers?: string) => {
  const rows = 2;
  for (let row = 0; row < rows; row++) {
    const y0 = top + row * size * 0.6;
    let x = -size * (0.4 + r() * 0.5);
    while (x < w + size) {
      const rad = size * (0.6 + r() * 0.45) * (row ? 1.05 : 0.9);
      const col = cols[(row + Math.floor(r() * 3)) % cols.length] ?? '#2F5A3A';
      canopy(g, x, y0 + (r() - 0.5) * size * 0.4 + rad * 0.5, rad, row ? col : dim(col, o, 0.12), o, r, lw(0.8), flowers && r() < 0.6 ? flowers : undefined);
      x += rad * (1.1 + r() * 0.4);
    }
  }
  g.fillStyle = dim(cols[0] ?? '#2F5A3A', o, 0.35);
  g.fillRect(0, top + size * 1.6, w, h);
};

/** Small temple / hermitage hut with a saffron pennant. */
const shrineHut = (g: Ctx, x: number, y: number, s: number, o: PaintOpts, kind: 'temple' | 'hut') => {
  if (kind === 'hut') {
    g.beginPath();
    g.rect(x - s * 0.4, y - s * 0.45, s * 0.8, s * 0.45);
    fillInk(g, o.night ? '#8A7A68' : '#D8C098', 1.6);
    g.beginPath();
    g.moveTo(x - s * 0.6, y - s * 0.4);
    g.quadraticCurveTo(x, y - s * 1.15, x + s * 0.6, y - s * 0.4);
    g.closePath();
    fillInk(g, o.night ? '#6A5A48' : '#B8935A', 1.6);
    g.beginPath();
    g.rect(x - s * 0.1, y - s * 0.3, s * 0.2, s * 0.3);
    g.fillStyle = o.night ? '#FFC860' : INK;
    g.fill();
    return;
  }
  g.beginPath();
  g.moveTo(x - s * 0.42, y);
  g.lineTo(x - s * 0.42, y - s * 0.4);
  g.quadraticCurveTo(x - s * 0.38, y - s * 1.1, x, y - s * 1.3);
  g.quadraticCurveTo(x + s * 0.38, y - s * 1.1, x + s * 0.42, y - s * 0.4);
  g.lineTo(x + s * 0.42, y);
  g.closePath();
  fillInk(g, o.night ? '#B8B4C8' : '#F3E3C3', 1.8);
  g.beginPath();
  g.moveTo(x, y - s * 1.3);
  g.lineTo(x, y - s * 1.75);
  g.lineTo(x + s * 0.42, y - s * 1.6);
  g.lineTo(x, y - s * 1.48);
  fillInk(g, VERM, 1.4);
};

// ---------------------------------------------------------------- painters

/** Generic soft far range: rounded ridges, almost no detail (the backmost layer). */
const range: Painter = (g, w, h, r, o) => {
  const cols = o.cols ?? ['#5A6E9A', '#4A5E8A'];
  cols.forEach((col, li) => {
    const top = h * (0.15 + li * 0.22);
    g.beginPath();
    g.moveTo(-10, h);
    let x = -10;
    g.lineTo(x, top + r() * h * 0.2);
    while (x < w + 10) {
      const nx = x + 70 + r() * 130;
      const py = top + r() * h * 0.28;
      g.quadraticCurveTo((x + nx) / 2, py - h * 0.12, nx, py);
      x = nx;
    }
    g.lineTo(w + 10, h);
    g.closePath();
    fillInk(g, col, lw(0.7));
  });
};

/** Kishkindha: rounded hills piled with great boulders, forest at their feet. */
const hills: Painter = (g, w, h, r, o) => {
  const cols = o.cols ?? ['#A07A58', '#8A6448', '#3E6A3A', '#2F5A32'];
  const rock = cols[0] ?? '#A07A58';
  const rock2 = cols[1] ?? rock;
  const v = o.v ?? '';
  const mounds: [number, number, number][] =
    v === 'rishyamukha'
      ? [
          [w * 0.12, h * 0.45, w * 0.22],
          [w * 0.86, h * 0.4, w * 0.24],
          [w * 0.5, h * 0.08, w * 0.3],
        ]
      : [
          [w * 0.18, h * 0.3, w * 0.26],
          [w * 0.62, h * 0.22, w * 0.28],
          [w * 0.95, h * 0.38, w * 0.2],
        ];
  mounds.forEach(([cx, top, hw], mi) => {
    const col = mi % 2 ? rock2 : rock;
    const path = () => {
      g.beginPath();
      g.moveTo(cx - hw * 1.25, h);
      g.bezierCurveTo(cx - hw * 0.95, h * 0.6, cx - hw * 0.6, top, cx, top);
      g.bezierCurveTo(cx + hw * 0.6, top, cx + hw * 0.95, h * 0.6, cx + hw * 1.25, h);
      g.closePath();
    };
    path();
    g.save();
    g.fillStyle = col;
    g.fill();
    g.clip();
    // shadow flank
    g.beginPath();
    g.moveTo(cx + o.lx * hw * 0.05, top);
    g.bezierCurveTo(cx - o.lx * hw * 0.1, h * 0.55, cx - o.lx * hw * 0.2, h * 0.8, cx - o.lx * hw * 0.15, h);
    g.lineTo(cx - o.lx * hw * 1.4, h);
    g.lineTo(cx - o.lx * hw * 1.4, top);
    g.closePath();
    g.fillStyle = dim(col, o, 0.22);
    g.fill();
    // piled boulders, rows following the dome
    const rows = 9;
    for (let ri = 0; ri < rows; ri++) {
      const yy = top + ((ri + 0.6) / rows) * (h - top);
      const t = (yy - top) / (h - top);
      const half = hw * (0.25 + Math.sqrt(t) * 0.95);
      const br = 7 + t * 14;
      for (let xx = cx - half; xx < cx + half; xx += br * (1.6 + r() * 0.9)) {
        if (r() < 0.35) continue;
        const side = Math.sign(xx - cx) === -o.lx ? -1 : 1;
        boulder(g, xx + (r() - 0.5) * br, yy + (r() - 0.5) * br * 0.6, br * (0.8 + r() * 0.5), br * (0.6 + r() * 0.3), side < 0 ? dim(col, o, 0.12) : col, o, 1.3);
      }
    }
    g.restore();
    path();
    ink(g, lw(), rgba(INK, 0.9));
    // the famous balanced boulders crowning the hill
    const n = v === 'rishyamukha' && mi === 2 ? 3 : 1 + Math.floor(r() * 2);
    let by = top + 4;
    for (let k = 0; k < n; k++) {
      const rx = (v === 'rishyamukha' && mi === 2 ? 26 : 18) * (1 - k * 0.22) * (0.9 + r() * 0.3);
      const ry = rx * (0.62 + r() * 0.15);
      const bx = cx + (r() - 0.5) * rx * 0.6;
      by -= ry * 0.85;
      boulder(g, bx, by, rx, ry, col, o, 1.8);
      by -= ry * 0.75;
    }
    if (v === 'rishyamukha' && mi === 2) shrineHut(g, cx + 34, top + 6, 26, o, 'hut');
  });
  if (v !== 'bare') forestBand(g, w, h, h * 0.72, [cols[2] ?? '#3E6A3A', cols[3] ?? '#2F5A32', shade(cols[2] ?? '#3E6A3A', -0.1)], o, r, 22);
};

/** Kishkindha walls of Vali's city across the boulder hills. */
const fort: Painter = (g, w, h, r, o) => {
  hills(g, w, h, r, { ...o, v: 'bare' });
  const wallTop = h * 0.56;
  const stone = o.cols?.[4] ?? '#C89A5E';
  g.beginPath();
  g.rect(-4, wallTop, w + 8, h);
  fillInk(g, stone, lw());
  // course lines
  g.save();
  g.beginPath();
  g.rect(0, wallTop, w, h);
  g.clip();
  for (let y = wallTop + 12; y < h; y += 13) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    ink(g, 1, rgba(INK, 0.3));
  }
  g.fillStyle = dim(stone, o, 0.25);
  g.fillRect(0, wallTop, w, 6);
  g.restore();
  // merlons
  for (let x = 4; x < w; x += 16) {
    g.beginPath();
    g.moveTo(x, wallTop);
    g.lineTo(x, wallTop - 7);
    g.quadraticCurveTo(x + 5, wallTop - 13, x + 10, wallTop - 7);
    g.lineTo(x + 10, wallTop);
    fillInk(g, stone, 1.3);
  }
  // round bastions and the gate
  for (const bx of [w * 0.14, w * 0.5, w * 0.86]) {
    const bw = bx === w * 0.5 ? 70 : 44;
    const bt = wallTop - (bx === w * 0.5 ? 48 : 30);
    g.beginPath();
    g.rect(bx - bw / 2, bt, bw, h - bt);
    fillInk(g, lit(stone, o, 0.08), lw());
    g.fillStyle = dim(stone, o, 0.2);
    g.fillRect(bx - o.lx * bw * 0.25 - bw * 0.25, bt + 2, bw * 0.5, h - bt);
    g.beginPath();
    g.rect(bx - bw / 2, bt, bw, h - bt);
    ink(g, lw());
    for (let x = bx - bw / 2 + 2; x < bx + bw / 2 - 6; x += 12) {
      g.beginPath();
      g.rect(x, bt - 8, 8, 8);
      fillInk(g, stone, 1.2);
    }
    if (bx === w * 0.5) {
      g.beginPath();
      g.moveTo(bx - 16, h);
      g.lineTo(bx - 16, h - 38);
      g.quadraticCurveTo(bx, h - 62, bx + 16, h - 38);
      g.lineTo(bx + 16, h);
      fillInk(g, '#2A1810', lw());
      // pennants
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(bx + s * 26, bt - 8);
        g.lineTo(bx + s * 26, bt - 34);
        g.lineTo(bx + s * 26 + 16, bt - 28);
        g.lineTo(bx + s * 26, bt - 22);
        fillInk(g, VERM, 1.4);
      }
    } else {
      g.beginPath();
      g.rect(bx - 4, bt + 14, 8, 12);
      g.fillStyle = '#2A1810';
      g.fill();
    }
  }
  void r;
};

/** Dense forest: tall back canopy row with crowns breaking the skyline. */
const forest: Painter = (g, w, h, r, o) => {
  const cols = o.cols ?? ['#2F6A3E', '#3E7D3A', '#285A34'];
  const flowers = o.v === 'ashoka' ? '#E0452A' : undefined;
  // a few tall crowned trees rising above the band
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.3 + r() * 0.4) * (w / 6);
    const s = h * (0.5 + r() * 0.35);
    const base = h * 0.75;
    g.beginPath();
    g.moveTo(x - 5, h);
    g.quadraticCurveTo(x - 2, base - s * 0.3, x - 3, base - s * 0.55);
    g.lineTo(x + 3, base - s * 0.55);
    g.quadraticCurveTo(x + 3, base - s * 0.3, x + 6, h);
    fillInk(g, o.night ? '#3A2A22' : '#5A3A22', 1.6);
    const col = cols[i % cols.length] ?? '#2F6A3E';
    canopy(g, x, base - s * 0.62, s * 0.3, dim(col, o, 0.06), o, r, lw(0.9), flowers);
  }
  forestBand(g, w, h, h * 0.5, cols, o, r, 30, flowers);
  if (o.v === 'hermitage') {
    for (const [x, s] of [[w * 0.3, 26], [w * 0.74, 22]] as const) shrineHut(g, x, h * 0.62, s, o, 'hut');
  }
};

/** Snow-capped Himalaya (or Mount Mahendra): jagged two-tone peaks under deep snow. */
const snowPeaks: Painter = (g, w, h, r, o) => {
  const night = !!o.night;
  const rockC = o.cols?.[0] ?? (night ? '#2E3A66' : '#7A6E8A');
  const snowC = o.cols?.[1] ?? (night ? '#E4ECFF' : '#FFF6EC');
  const snowSh = night ? '#6474AC' : mix(snowC, '#7A84B8', 0.42);
  const rockDark = night ? mix(rockC, '#0A1028', 0.45) : mix(rockC, '#2B1A30', 0.35);
  const single = o.v === 'single';
  const sx = o.lx >= 0 ? 1 : -1;
  /** midpoint-displaced ridge line between two points */
  const ridgeLine = (a: [number, number], b: [number, number], rough: number, depth: number): [number, number][] => {
    if (depth <= 0) return [a, b];
    const m: [number, number] = [(a[0] + b[0]) / 2 + (r() - 0.5) * rough * 0.4, (a[1] + b[1]) / 2 + (r() - 0.5) * rough];
    const L = ridgeLine(a, m, rough * 0.55, depth - 1);
    const R2 = ridgeLine(m, b, rough * 0.55, depth - 1);
    return [...L.slice(0, -1), ...R2];
  };
  const peaks: [number, number, number][] = [];
  if (single) peaks.push([w * 0.55, h * 0.03, w * 0.46], [w * 0.14, h * 0.4, w * 0.3], [w * 0.95, h * 0.34, w * 0.3]);
  else {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const top = h * (0.04 + r() * 0.34);
      peaks.push([(i + 0.2 + r() * 0.6) * (w / n), top, (h - top) * (0.9 + r() * 0.4)]);
    }
  }
  // back ranges first, a haze veil between them
  peaks.sort((a, b) => a[1] - b[1]);
  peaks.forEach(([cx, top, hw], pi) => {
    const ph = h - top;
    const Lp = ridgeLine([cx - hw * 1.1, h + 4], [cx, top], ph * 0.14, 5);
    const Rp = ridgeLine([cx, top], [cx + hw * 1.1, h + 4], ph * 0.14, 5);
    const outline = () => {
      g.beginPath();
      Lp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      Rp.slice(1).forEach((p) => g.lineTo(p[0], p[1]));
      g.closePath();
    };
    // spur ridges running down from the summit: each splits light from shadow
    const spurs: [number, number][][] = [];
    const ns = 4 + Math.floor(r() * 3);
    for (let k = 0; k < ns; k++) {
      const t = (k + 0.5) / ns;
      const ex = cx + (t - 0.5) * hw * 2.1;
      const st: [number, number] = [cx + (t - 0.5) * hw * 0.3, top + ph * (0.04 + Math.abs(t - 0.5) * 0.3)];
      spurs.push(ridgeLine(st, [ex, h + 4], ph * 0.08, 4));
    }
    outline();
    g.save();
    g.clip();
    // base: shadowed rock
    g.fillStyle = rockDark;
    g.fillRect(cx - hw * 1.3, top - 4, hw * 2.6, ph + 8);
    // lit faces: wedge from each spur toward the light
    for (const sp of spurs) {
      g.beginPath();
      sp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      for (let i = sp.length - 1; i >= 0; i--) {
        const p = sp[i];
        if (p) g.lineTo(p[0] + sx * hw * (0.16 + r() * 0.06), p[1] + ph * 0.03);
      }
      g.closePath();
      g.fillStyle = night ? mix(rockC, '#8090C8', 0.25) : shade(rockC, 0.14);
      g.fill();
    }
    // the main summit ridge: whole sunlit/moonlit side
    g.beginPath();
    g.moveTo(cx, top - 4);
    const main = ridgeLine([cx, top], [cx - sx * hw * 0.12, h + 4], ph * 0.06, 4);
    main.forEach((p) => g.lineTo(p[0], p[1]));
    g.lineTo(cx + sx * hw * 1.4, h + 4);
    g.lineTo(cx + sx * hw * 1.4, top - 4);
    g.closePath();
    g.fillStyle = rgba(night ? '#A8B8E8' : '#FFF0DC', 0.12);
    g.fill();
    // snow: a noisy snowline, deep in the gullies, thin on the ribs
    const snowLine = top + ph * (single ? 0.52 : 0.38 + r() * 0.18);
    const snowPath = () => {
      g.beginPath();
      g.moveTo(cx - hw * 1.4, top - 10);
      g.lineTo(cx + hw * 1.4, top - 10);
      const steps = 40;
      for (let i = steps; i >= 0; i--) {
        const x = cx - hw * 1.3 + (i / steps) * hw * 2.6;
        const d = Math.abs(x - cx) / hw;
        const gully = Math.sin(i * 1.7 + pi) * 0.5 + Math.sin(i * 0.63) * 0.5;
        g.lineTo(x, snowLine + gully * ph * 0.09 + (r() - 0.5) * ph * 0.03 + d * ph * 0.1);
      }
      g.closePath();
    };
    snowPath();
    g.fillStyle = snowSh;
    g.fill();
    // lit snow on the light-facing planes
    g.save();
    snowPath();
    g.clip();
    g.fillStyle = snowC;
    g.beginPath();
    g.moveTo(cx, top - 6);
    main.forEach((p) => g.lineTo(p[0], p[1]));
    g.lineTo(cx + sx * hw * 1.4, h);
    g.lineTo(cx + sx * hw * 1.4, top - 6);
    g.closePath();
    g.fill();
    for (const sp of spurs) {
      g.beginPath();
      sp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      for (let i = sp.length - 1; i >= 0; i--) {
        const p = sp[i];
        if (p) g.lineTo(p[0] + sx * hw * 0.14, p[1] + ph * 0.02);
      }
      g.closePath();
      g.fillStyle = rgba(snowC, 0.85);
      g.fill();
    }
    // exposed rock ribs streaking down through the snow
    g.filter = 'blur(1.5px)';
    for (const sp of spurs) {
      g.beginPath();
      sp.forEach((p, i) => (i ? g.lineTo(p[0] - sx * 2, p[1]) : g.moveTo(p[0] - sx * 2, p[1])));
      g.strokeStyle = rgba(rockDark, 0.45);
      g.lineWidth = 3 + r() * 3;
      g.stroke();
    }
    g.filter = 'none';
    // wind-scoured texture
    g.strokeStyle = rgba(night ? '#4A5890' : '#9A94B8', 0.35);
    g.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const gx = cx + (r() - 0.5) * hw * 1.6;
      const gy = top + ph * (0.08 + r() * 0.4);
      g.beginPath();
      g.moveTo(gx, gy);
      g.lineTo(gx + (r() - 0.5) * 6, gy + ph * (0.04 + r() * 0.07));
      g.stroke();
    }
    g.restore();
    // glacier glow pooling in the cirques under the snowline
    const gl = g.createRadialGradient(cx - sx * hw * 0.2, snowLine + ph * 0.1, 2, cx - sx * hw * 0.2, snowLine + ph * 0.1, hw * 0.7);
    gl.addColorStop(0, night ? 'rgba(150,210,255,0.32)' : 'rgba(180,230,255,0.3)');
    gl.addColorStop(1, 'rgba(150,210,255,0)');
    g.fillStyle = gl;
    g.fillRect(cx - hw * 1.3, top, hw * 2.6, ph);
    // the foot of each range dissolves into valley haze
    const hz = g.createLinearGradient(0, top + ph * 0.55, 0, h);
    hz.addColorStop(0, rgba(night ? '#3A4A7A' : '#C8C0D8', 0));
    hz.addColorStop(1, rgba(night ? '#3A4A7A' : '#C8C0D8', 0.55));
    g.fillStyle = hz;
    g.fillRect(cx - hw * 1.3, top, hw * 2.6, ph + 4);
    g.restore();
    // haze veil between this range and the next one in front
    if (pi < peaks.length - 1) {
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = rgba(night ? '#2A3866' : '#D8D0E4', 0.14);
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  });
  if (o.v === 'herbs') {
    // Dronagiri: the herb-mountain's slopes glow faintly in the dark
    for (let i = 0; i < 40; i++) {
      const x = r() * w;
      const y = h * (0.55 + r() * 0.42);
      const rr = 1.5 + r() * 2.5;
      const gr = g.createRadialGradient(x, y, 0, x, y, rr * 4);
      gr.addColorStop(0, 'rgba(200,255,160,0.95)');
      gr.addColorStop(1, 'rgba(120,255,140,0)');
      g.fillStyle = gr;
      g.fillRect(x - rr * 4, y - rr * 4, rr * 8, rr * 8);
    }
  }
  if (o.v === 'pines') {
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * w + r() * 12;
      paintRealTree(g, x, h * (0.92 + r() * 0.08), 26 + r() * 20, 'pine', '#2E5A4A', '#3A2A22', o.lx, r);
    }
  }
};

/** Endless ocean with folk wave scallops shrinking toward the horizon and a light path. */
const ocean: Painter = (g, w, h, r, o) => {
  const deep = o.cols?.[0] ?? '#1F4E7A';
  const far = o.cols?.[1] ?? '#6E9CC0';
  const glint = o.cols?.[2] ?? '#FFE6A8';
  const hz = 6;
  const gr = g.createLinearGradient(0, hz, 0, h);
  gr.addColorStop(0, far);
  gr.addColorStop(1, deep);
  g.fillStyle = gr;
  g.fillRect(0, hz, w, h - hz);
  g.beginPath();
  g.moveTo(0, hz);
  g.lineTo(w, hz);
  ink(g, 1.6, rgba(INK, 0.6));
  // perspective wave rows
  let y = hz + 4;
  let row = 0;
  while (y < h + 10) {
    const t = (y - hz) / (h - hz);
    const s = 3 + t * 16;
    const off = (row % 2) * s;
    g.globalAlpha = 0.35 + t * 0.4;
    for (let x = -s * 2 + off + (r() - 0.5) * s; x < w + s; x += s * 2) {
      g.beginPath();
      g.arc(x, y, s, Math.PI * 1.05, Math.PI * 1.95);
      ink(g, 0.8 + t * 1.4, shade(mix(far, deep, t), 0.35));
    }
    y += s * 0.75 + 1;
    row++;
  }
  g.globalAlpha = 1;
  // glittering light path toward the light source
  const lx = w * (0.5 + o.lx * 0.22);
  for (let i = 0; i < 70; i++) {
    const t = r();
    const yy = hz + 2 + t * t * (h - hz);
    const spread = 6 + t * w * 0.14;
    const x = lx + (r() - 0.5) * spread * 2;
    const len = 2 + t * 14;
    g.beginPath();
    g.moveTo(x - len / 2, yy);
    g.lineTo(x + len / 2, yy);
    ink(g, 1 + t * 1.5, rgba(glint, 0.85 - t * 0.4));
  }
  if (o.v === 'lanka' || o.v === 'lankaTiny') {
    // the golden city: a speck of gold on the far horizon
    const s = o.v === 'lanka' ? 1 : 0.55;
    const cx = w * (0.5 - o.lx * 0.2);
    g.beginPath();
    g.moveTo(cx - 60 * s, hz + 1);
    g.quadraticCurveTo(cx - 30 * s, hz - 16 * s, cx, hz - 22 * s);
    g.quadraticCurveTo(cx + 30 * s, hz - 16 * s, cx + 60 * s, hz + 1);
    fillInk(g, mix(far, '#3A3A5A', 0.4), 1.2);
    for (let i = -3; i <= 3; i++) {
      const tx = cx + i * 9 * s;
      const th = (14 + (3 - Math.abs(i)) * 5) * s;
      g.beginPath();
      g.rect(tx - 2.5 * s, hz - 16 * s - th, 5 * s, th);
      fillInk(g, GOLD, 0.8);
      circle(g, tx, hz - 16 * s - th, 3 * s);
      fillInk(g, TURM, 0.8);
    }
  }
};

/** The southern shore: a headland with palms on one side, beach and the sea. */
const shore: Painter = (g, w, h, r, o) => {
  const seaTop = h * 0.42;
  g.save();
  g.translate(0, seaTop);
  ocean(g, w, h - seaTop, r, { ...o, cols: o.cols?.slice(3, 6) ?? ['#24507A', '#7AA4C4', '#FFE6A8'] });
  g.restore();
  const cliff = o.cols?.[0] ?? '#8A6A4A';
  const sand = o.cols?.[1] ?? '#D8BE8A';
  const palm = o.cols?.[2] ?? '#2F5A3A';
  const side = o.v === 'right' ? 1 : -1;
  const X = (f: number) => (side < 0 ? f * w : w - f * w);
  // sandy beach curve
  g.beginPath();
  g.moveTo(X(0), h);
  g.lineTo(X(0), h * 0.62);
  g.quadraticCurveTo(X(0.5), h * 0.8, X(1.05), h * 0.98);
  g.lineTo(X(1.05), h);
  g.closePath();
  fillInk(g, sand, lw());
  // surf line
  g.beginPath();
  g.moveTo(X(0.05), h * 0.66);
  g.quadraticCurveTo(X(0.5), h * 0.84, X(1.05), h * 1.0);
  ink(g, 3, rgba('#FFFFFF', 0.7));
  // headland cliff
  g.beginPath();
  g.moveTo(X(-0.02), h);
  g.lineTo(X(-0.02), h * 0.12);
  g.quadraticCurveTo(X(0.12), h * 0.05, X(0.24), h * 0.16);
  g.lineTo(X(0.3), h * 0.42);
  g.quadraticCurveTo(X(0.34), h * 0.58, X(0.27), h * 0.7);
  g.lineTo(X(0.2), h);
  g.closePath();
  g.save();
  fillInk(g, cliff, lw());
  g.clip();
  g.fillStyle = dim(cliff, o, 0.25);
  g.fillRect(side < 0 ? X(0.16) : X(0.4), 0, w * 0.24, h);
  for (let y = h * 0.2; y < h; y += 14 + r() * 8) {
    g.beginPath();
    g.moveTo(X(0), y);
    g.quadraticCurveTo(X(0.15), y + 6, X(0.34), y - 4);
    ink(g, 1.2, rgba(INK, 0.35));
  }
  g.restore();
  // palms on the headland
  for (let i = 0; i < 4; i++) {
    const bx = X(0.03 + i * 0.06 + r() * 0.03);
    const by = h * (0.12 + r() * 0.05);
    const tx = bx + side * -1 * (8 + r() * 10) + (r() - 0.5) * 8;
    const ty = by - 34 - r() * 14;
    g.beginPath();
    g.moveTo(bx, by);
    g.quadraticCurveTo((bx + tx) / 2 + 6, (by + ty) / 2, tx, ty);
    ink(g, 3.5, INK);
    g.beginPath();
    g.moveTo(bx, by);
    g.quadraticCurveTo((bx + tx) / 2 + 6, (by + ty) / 2, tx, ty);
    ink(g, 2, '#7A5A3A');
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI + (k / 5) * Math.PI + (r() - 0.5) * 0.3;
      const ex = tx + Math.cos(a) * 18;
      const ey = ty + Math.sin(a) * 9 + 8;
      g.beginPath();
      g.moveTo(tx, ty);
      g.quadraticCurveTo(tx + Math.cos(a) * 12, ty + Math.sin(a) * 12 - 4, ex, ey);
      ink(g, 3.2, palm);
    }
  }
};

/** Tiered gopuram-like tower with a gold kalasha finial. */
const tower = (g: Ctx, x: number, base: number, bw: number, ht: number, col: string, o: PaintOpts, r: () => number, glowWin: boolean) => {
  const tiers = 4 + Math.floor(r() * 2);
  const th = ht / (tiers + 0.6);
  let y = base;
  let half = bw / 2;
  for (let i = 0; i < tiers; i++) {
    const nh = half * 0.8;
    g.beginPath();
    g.moveTo(x - half, y);
    g.lineTo(x - nh, y - th);
    g.lineTo(x + nh, y - th);
    g.lineTo(x + half, y);
    g.closePath();
    fillInk(g, i % 2 ? lit(col, o, 0.08) : col, 1.4);
    // shadow half
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - th);
    g.lineTo(x - o.lx * nh, y - th);
    g.lineTo(x - o.lx * half, y);
    g.closePath();
    g.fillStyle = rgba(o.night ? '#0A0A28' : '#3A1A10', 0.25);
    g.fill();
    // little arched windows
    for (let k = -1; k <= 1; k++) {
      const wx = x + k * half * 0.5;
      g.beginPath();
      g.moveTo(wx - 2, y - th * 0.2);
      g.lineTo(wx - 2, y - th * 0.55);
      g.quadraticCurveTo(wx, y - th * 0.8, wx + 2, y - th * 0.55);
      g.lineTo(wx + 2, y - th * 0.2);
      g.fillStyle = glowWin && r() < 0.75 ? '#FFC860' : rgba(INK, 0.7);
      g.fill();
    }
    y -= th;
    half = nh;
  }
  // barrel vault + kalasha
  ellipse(g, x, y, half * 1.05, th * 0.45);
  fillInk(g, GOLD, 1.4);
  for (let k = -1; k <= 1; k++) {
    circle(g, x + k * half * 0.6, y - th * 0.45, 2.2);
    fillInk(g, TURM, 0.8);
  }
  g.beginPath();
  g.moveTo(x, y - th * 0.4);
  g.lineTo(x, y - th * 1.1);
  ink(g, 1.4);
  circle(g, x, y - th * 1.15, 2.6);
  fillInk(g, GOLD, 1);
};

/** Bulb dome on a drum. */
const dome = (g: Ctx, x: number, base: number, bw: number, ht: number, col: string, o: PaintOpts, glowWin: boolean) => {
  const drumH = ht * 0.45;
  g.beginPath();
  g.rect(x - bw / 2, base - drumH, bw, drumH);
  fillInk(g, col, 1.4);
  for (let k = 0; k < 3; k++) {
    const wx = x - bw / 2 + bw * (0.22 + k * 0.28);
    g.beginPath();
    g.moveTo(wx - 2.5, base - 3);
    g.lineTo(wx - 2.5, base - drumH * 0.6);
    g.quadraticCurveTo(wx, base - drumH * 0.85, wx + 2.5, base - drumH * 0.6);
    g.lineTo(wx + 2.5, base - 3);
    g.fillStyle = glowWin ? '#FFC860' : rgba(INK, 0.7);
    g.fill();
  }
  const top = base - ht;
  g.beginPath();
  g.moveTo(x - bw * 0.55, base - drumH);
  g.bezierCurveTo(x - bw * 0.75, base - drumH - ht * 0.35, x - bw * 0.1, top + ht * 0.12, x, top);
  g.bezierCurveTo(x + bw * 0.1, top + ht * 0.12, x + bw * 0.75, base - drumH - ht * 0.35, x + bw * 0.55, base - drumH);
  g.closePath();
  g.save();
  fillInk(g, GOLD, 1.6);
  g.clip();
  g.fillStyle = rgba(o.night ? '#1A1040' : '#7A3A10', 0.3);
  g.fillRect(x - o.lx * bw * 0.1 - (o.lx > 0 ? bw : 0), top, bw, ht);
  g.fillStyle = rgba('#FFF4C0', 0.55);
  ellipse(g, x + o.lx * bw * 0.18, base - drumH - ht * 0.2, bw * 0.08, ht * 0.12);
  g.fill();
  g.restore();
  g.beginPath();
  g.moveTo(x, top);
  g.lineTo(x, top - 9);
  ink(g, 1.3);
  g.beginPath();
  g.moveTo(x, top - 9);
  g.lineTo(x + 9, top - 6);
  g.lineTo(x, top - 3);
  g.fillStyle = VERM;
  g.fill();
};

const flameShape = (g: Ctx, x: number, base: number, s: number) => {
  g.beginPath();
  g.moveTo(x - s * 0.45, base);
  g.bezierCurveTo(x - s * 0.6, base - s * 0.6, x - s * 0.1, base - s * 0.8, x, base - s * 1.5);
  g.bezierCurveTo(x + s * 0.15, base - s * 0.8, x + s * 0.6, base - s * 0.6, x + s * 0.45, base);
  g.closePath();
  fillInk(g, '#FF7A1A', 1.4);
  g.beginPath();
  g.moveTo(x - s * 0.22, base);
  g.bezierCurveTo(x - s * 0.3, base - s * 0.4, x - s * 0.05, base - s * 0.5, x, base - s * 0.95);
  g.bezierCurveTo(x + s * 0.08, base - s * 0.5, x + s * 0.3, base - s * 0.4, x + s * 0.22, base);
  g.closePath();
  g.fillStyle = '#FFD84A';
  g.fill();
};

/** Golden Lanka on Mount Trikuta: walls, gopurams and domes; lamplit at night, ablaze when burning. */
const lanka: Painter = (g, w, h, r, o) => {
  const hill = o.cols?.[0] ?? (o.night ? '#2A1E3A' : '#5A3A3A');
  const wallC = o.cols?.[1] ?? '#C8962E';
  const bldC = o.cols?.[2] ?? '#E0B048';
  // Trikuta: three summits
  g.beginPath();
  g.moveTo(-10, h);
  g.lineTo(-10, h * 0.62);
  g.quadraticCurveTo(w * 0.12, h * 0.45, w * 0.22, h * 0.5);
  g.quadraticCurveTo(w * 0.36, h * 0.3, w * 0.5, h * 0.36);
  g.quadraticCurveTo(w * 0.66, h * 0.28, w * 0.8, h * 0.48);
  g.quadraticCurveTo(w * 0.92, h * 0.44, w + 10, h * 0.58);
  g.lineTo(w + 10, h);
  g.closePath();
  g.save();
  fillInk(g, hill, lw());
  g.clip();
  g.globalAlpha = 0.3;
  for (let y = h * 0.4; y < h; y += 12) {
    for (let x = ((y / 12) % 2) * 8; x < w; x += 16) {
      g.beginPath();
      g.arc(x, y, 7, Math.PI, 0);
      ink(g, 1, shade(hill, 0.3));
    }
  }
  g.globalAlpha = 1;
  g.restore();
  // buildings, back row then front row
  const wallTop = h * 0.66;
  const glow = !!o.night || !!o.fire;
  const backs: [number, number][] = [];
  for (let i = 0; i < 9; i++) backs.push([(i + 0.2 + r() * 0.6) * (w / 9), r()]);
  for (const [x, k] of backs) {
    const ht = h * (0.16 + k * 0.16) * (1 - Math.abs(x / w - 0.5) * 0.5);
    if (k < 0.55) tower(g, x, wallTop + 4, ht * 0.62, ht, mix(bldC, hill, 0.3), o, r, glow);
    else dome(g, x, wallTop + 4, ht * 0.5, ht, mix(bldC, hill, 0.25), o, glow);
  }
  // Ravana's palace: the great central gopuram flanked by golden domes
  dome(g, w * 0.33, wallTop + 4, 52, h * 0.3, bldC, o, glow);
  dome(g, w * 0.67, wallTop + 4, 52, h * 0.32, bldC, o, glow);
  tower(g, w * 0.5, wallTop + 6, 96, h * 0.5, bldC, o, r, glow);
  // city wall with crenellations and lamps
  g.beginPath();
  g.rect(-4, wallTop, w + 8, h - wallTop + 4);
  fillInk(g, wallC, lw());
  g.save();
  g.beginPath();
  g.rect(0, wallTop, w, h);
  g.clip();
  g.fillStyle = shade(wallC, 0.2);
  g.fillRect(0, wallTop + 6, w, 5);
  for (let x = 6; x < w; x += 18) {
    g.beginPath();
    g.moveTo(x, wallTop + 6);
    g.lineTo(x + 4.5, wallTop + 11);
    g.lineTo(x + 9, wallTop + 6);
    g.fillStyle = VERM;
    g.fill();
  }
  for (let x = 14; x < w; x += 34) {
    g.beginPath();
    g.moveTo(x - 4, h);
    g.lineTo(x - 4, wallTop + 24);
    g.quadraticCurveTo(x, wallTop + 17, x + 4, wallTop + 24);
    g.lineTo(x + 4, h);
    g.fillStyle = glow ? '#FFB848' : rgba(INK, 0.6);
    g.fill();
  }
  g.restore();
  for (let x = 2; x < w; x += 14) {
    g.beginPath();
    g.moveTo(x, wallTop);
    g.lineTo(x, wallTop - 6);
    g.quadraticCurveTo(x + 4, wallTop - 12, x + 8, wallTop - 6);
    g.lineTo(x + 8, wallTop);
    fillInk(g, wallC, 1.2);
  }
  if (o.fire) {
    // the city burning: flames on many roofs, a red underlight
    g.save();
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, h * 0.2, 0, h);
    gr.addColorStop(0, 'rgba(255,90,20,0)');
    gr.addColorStop(1, 'rgba(255,90,20,0.45)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.restore();
    for (let i = 0; i < 16; i++) {
      const x = r() * w;
      const base = wallTop - r() * h * 0.25;
      flameShape(g, x, base, 9 + r() * 12);
    }
  }
};

/** Desert mesas and dunes (Thirsty Lands). */
const mesas: Painter = (g, w, h, r, o) => {
  const cols = o.cols ?? ['#C88A4A', '#B0703A', '#E0B070', '#D8A868'];
  for (let i = 0; i < 4; i++) {
    const cx = (i + 0.2 + r() * 0.6) * (w / 4);
    const top = h * (0.18 + r() * 0.3);
    const tw = 40 + r() * 70;
    const bw = tw + 60 + r() * 50;
    const col = cols[i % 2] ?? '#C88A4A';
    g.beginPath();
    g.moveTo(cx - bw, h);
    g.lineTo(cx - tw * 0.9, top + 18);
    g.lineTo(cx - tw, top);
    g.lineTo(cx + tw, top);
    g.lineTo(cx + tw * 0.9, top + 18);
    g.lineTo(cx + bw, h);
    g.closePath();
    g.save();
    fillInk(g, col, lw());
    g.clip();
    for (let y = top + 10; y < h; y += 12 + r() * 10) {
      g.fillStyle = r() < 0.5 ? shade(col, 0.15) : shade(col, -0.12);
      g.fillRect(cx - bw, y, bw * 2, 5);
    }
    g.fillStyle = dim(col, o, 0.25);
    g.beginPath();
    g.moveTo(cx - o.lx * tw * 0.2, top);
    g.lineTo(cx - o.lx * bw * 0.3, h);
    g.lineTo(cx - o.lx * bw * 1.2, h);
    g.lineTo(cx - o.lx * tw * 1.2, top);
    g.closePath();
    g.fill();
    g.restore();
  }
  // dunes
  for (let k = 0; k < 2; k++) {
    const y0 = h * (0.72 + k * 0.12);
    g.beginPath();
    g.moveTo(-10, h);
    g.lineTo(-10, y0);
    let x = -10;
    while (x < w) {
      const nx = x + 120 + r() * 120;
      g.quadraticCurveTo((x + nx) / 2, y0 - 26 - r() * 20, nx, y0 + (r() - 0.5) * 14);
      x = nx;
    }
    g.lineTo(w + 10, h);
    g.closePath();
    fillInk(g, cols[2 + k] ?? '#E0B070', lw(0.9));
  }
};

/** Billowing cloud banks; optional heavenly palaces (Svarga) or storm anvils. */
const cloudBank: Painter = (g, w, h, r, o) => {
  const cols = o.cols ?? ['#F6E6D8', '#D8C0C8', '#8A86B8'];
  const fill = cols[0] ?? '#F6E6D8';
  const shadeC = cols[1] ?? '#D8C0C8';
  const storm = o.v === 'storm';
  const heaps: [number, number, number][] = [];
  const n = storm ? 4 : 6;
  for (let i = 0; i < n; i++) heaps.push([(i + 0.1 + r() * 0.8) * (w / n), h * (storm ? 0.02 + r() * 0.25 : 0.25 + r() * 0.35), (storm ? 90 : 60) + r() * 50]);
  // a low continuous deck first, then the towering heaps on it
  volCloud(g, -40, h * 0.62, w + 80, h * 0.4, { light: fill, shadow: shadeC, lx: o.lx, seed: 11, alpha: 0.95, rim: storm ? 'rgba(232,224,255,0.7)' : undefined });
  for (const [cx, top, rad] of heaps) {
    const hh = h - top;
    volCloud(g, cx - rad * 1.3, top, rad * 2.6, hh * 0.85, { light: fill, shadow: shadeC, lx: o.lx, seed: Math.floor(cx * 7 + top), rim: storm ? 'rgba(232,224,255,0.7)' : undefined });
  }
  if (o.v !== 'storm') {
    // banks seen from above float on haze: dissolve their feet
    g.save();
    g.globalCompositeOperation = 'destination-out';
    const fade = g.createLinearGradient(0, h * 0.55, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = fade;
    g.fillRect(0, h * 0.55, w, h * 0.45 + 2);
    g.restore();
  }
  if (o.v === 'palace') {
    // Svarga: white-and-gold pavilions riding the cloud tops
    for (const [cx, top] of heaps.slice(1, 5)) {
      const base = top + 14;
      const s = 0.7 + r() * 0.4;
      g.beginPath();
      g.rect(cx - 20 * s, base - 26 * s, 40 * s, 26 * s);
      fillInk(g, '#FFF8EC', 1.4);
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.rect(cx + k * 12 * s - 2.5 * s, base - 22 * s, 5 * s, 22 * s);
        g.fillStyle = '#E8C060';
        g.fill();
      }
      dome(g, cx, base - 26 * s, 26 * s, 34 * s, '#FFF8EC', o, false);
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + sx * 24 * s, base);
        g.lineTo(cx + sx * 24 * s, base - 40 * s);
        ink(g, 1.2);
        g.beginPath();
        g.moveTo(cx + sx * 24 * s, base - 40 * s);
        g.lineTo(cx + sx * 24 * s + 10 * s, base - 36 * s);
        g.lineTo(cx + sx * 24 * s, base - 32 * s);
        g.fillStyle = VERM;
        g.fill();
      }
    }
  }
};

/** Mainaka: the golden mountain rising out of the sea to offer rest. */
const mainaka: Painter = (g, w, h, r, o) => {
  // golden boulder-hills, glinting, with green crowns, standing in the sea
  hills(g, w, h, r, { ...o, v: 'bare', cols: ['#E8B040', '#D09A30', '#4E8A44', '#3E7A3A'] });
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(255,240,170,0.35)');
  gr.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.restore();
  for (let i = 0; i < 9; i++) canopy(g, w * (0.15 + r() * 0.7), h * (0.35 + r() * 0.3), 10 + r() * 8, '#3E7D3A', o, r, 1.4);
  g.save();
  g.translate(0, h * 0.8);
  ocean(g, w, h * 0.2 + 2, r, { ...o, cols: ['#2A6A9A', '#4A8AB8', '#FFE6A8'] });
  g.restore();
};

export const PAINTERS: Record<string, Painter> = { range, hills, fort, forest, snowPeaks, ocean, shore, lanka, mesas, cloudBank, mainaka };

// ---------------------------------------------------------------- sprites

/** Paint the shared backdrop sprites (moon, sun disc, chariot, birds, mist, smoke, rays…). */
export const paintSprite = (key: string): HTMLCanvasElement | null => {
  switch (key) {
    case 'bg_moon': {
      // a luminous moon: bloom, limb darkening, soft maria — no outline or ornament ring
      const { c, g } = makeCanvas(256, 256);
      const x = 128;
      const y = 128;
      const R = 56;
      const bloom = g.createRadialGradient(x, y, R * 0.9, x, y, 128);
      bloom.addColorStop(0, 'rgba(230,236,255,0.55)');
      bloom.addColorStop(0.35, 'rgba(200,214,255,0.18)');
      bloom.addColorStop(1, 'rgba(200,214,255,0)');
      g.fillStyle = bloom;
      g.fillRect(0, 0, 256, 256);
      circle(g, x, y, R);
      const gr = g.createRadialGradient(x - R * 0.25, y - R * 0.25, R * 0.1, x, y, R);
      gr.addColorStop(0, '#FFFDF4');
      gr.addColorStop(0.75, '#F2EEDC');
      gr.addColorStop(1, '#D6D0C4');
      g.fillStyle = gr;
      g.fill();
      g.save();
      circle(g, x, y, R);
      g.clip();
      g.filter = 'blur(3px)';
      g.fillStyle = 'rgba(150,146,170,0.4)';
      for (const [mx, my, mr] of [[-14, -10, 15], [16, 8, 11], [-4, 22, 9], [20, -18, 7], [-24, 12, 6]] as const) {
        ellipse(g, x + mx, y + my, mr, mr * 0.8);
        g.fill();
      }
      g.filter = 'none';
      for (let i = 0; i < 18; i++) {
        const a = Math.sin(i * 12.9) * Math.PI;
        const d = R * Math.abs(Math.sin(i * 4.1)) * 0.85;
        circle(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + (i % 3));
        g.fillStyle = 'rgba(140,136,160,0.25)';
        g.fill();
      }
      g.restore();
      return c;
    }
    case 'bg_sun': {
      // a glowing sun disc: white-hot core, limb darkening, bloom and lens haze
      // (no spiky rays: those belong to the collectible sun-motes and Surya's face)
      const { c, g } = makeCanvas(256, 256);
      const x = 128;
      const y = 128;
      const R = 40;
      const bloom = g.createRadialGradient(x, y, R * 0.8, x, y, 128);
      bloom.addColorStop(0, 'rgba(255,236,170,0.7)');
      bloom.addColorStop(0.3, 'rgba(255,210,120,0.22)');
      bloom.addColorStop(1, 'rgba(255,200,110,0)');
      g.fillStyle = bloom;
      g.fillRect(0, 0, 256, 256);
      // faint lens-haze ring
      circle(g, x, y, R * 2.3);
      g.strokeStyle = 'rgba(255,230,180,0.08)';
      g.lineWidth = 6;
      g.stroke();
      circle(g, x, y, R);
      const gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, '#FFFFF6');
      gr.addColorStop(0.55, '#FFF4C8');
      gr.addColorStop(0.9, '#FFD878');
      gr.addColorStop(1, '#F8B850');
      g.fillStyle = gr;
      g.fill();
      return c;
    }
    case 'bg_chariot': {
      // Surya's chariot: the great wheel and seven galloping horses
      const { c, g } = makeCanvas(320, 150);
      const cols = ['#FFF3DA', '#F6E2B8', '#FFF3DA', '#EED6A6', '#FFF3DA', '#F6E2B8', '#FFF3DA'];
      for (let i = 6; i >= 0; i--) {
        const hx = 150 + i * 20;
        const hy = 96 - (i % 2) * 6;
        const s = 1;
        g.save();
        g.translate(hx, hy);
        g.scale(s, s);
        g.beginPath();
        // body
        g.ellipse(0, 0, 26, 11, -0.1, 0, Math.PI * 2);
        g.moveTo(20, -6);
        g.quadraticCurveTo(34, -26, 44, -24);
        g.lineTo(50, -18);
        g.quadraticCurveTo(40, -14, 28, 2);
        fillInk(g, cols[i] ?? '#FFF3DA', 2);
        // legs at gallop
        for (const [x0, a] of [[-18, -0.9], [-12, -0.4], [14, 0.7], [20, 1.1]] as const) {
          g.beginPath();
          g.moveTo(x0, 6);
          g.lineTo(x0 + Math.cos(a + Math.PI / 2) * 22, 6 + Math.sin(a + Math.PI / 2) * 22);
          ink(g, 4);
          g.beginPath();
          g.moveTo(x0, 6);
          g.lineTo(x0 + Math.cos(a + Math.PI / 2) * 22, 6 + Math.sin(a + Math.PI / 2) * 22);
          ink(g, 2, cols[i] ?? '#FFF3DA');
        }
        // mane + plume
        g.beginPath();
        g.moveTo(28, -14);
        g.quadraticCurveTo(34, -30, 44, -26);
        ink(g, 3, VERM);
        circle(g, 44, -21, 1.6);
        g.fillStyle = INK;
        g.fill();
        g.restore();
      }
      // reins
      g.beginPath();
      g.moveTo(108, 58);
      g.quadraticCurveTo(200, 50, 290, 72);
      ink(g, 1.4, rgba(INK, 0.8));
      // chariot body
      g.beginPath();
      g.moveTo(40, 92);
      g.lineTo(52, 50);
      g.lineTo(120, 50);
      g.lineTo(128, 92);
      g.closePath();
      fillInk(g, GOLD, 2.5);
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(54 + k * 18, 58);
        g.lineTo(60 + k * 18, 86);
        ink(g, 1.2, VERM);
      }
      // canopy
      g.beginPath();
      g.moveTo(46, 50);
      g.quadraticCurveTo(86, 18, 126, 50);
      fillInk(g, VERM, 2.5);
      // the wheel (Konark)
      const wx = 76;
      const wy = 102;
      circle(g, wx, wy, 30);
      fillInk(g, '#C8962E', 3);
      circle(g, wx, wy, 23);
      ink(g, 2);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        g.beginPath();
        g.moveTo(wx, wy);
        g.lineTo(wx + Math.cos(a) * 23, wy + Math.sin(a) * 23);
        ink(g, 2);
        circle(g, wx + Math.cos(a + 0.4) * 15, wy + Math.sin(a + 0.4) * 15, 2.2);
        g.fillStyle = VERM;
        g.fill();
      }
      circle(g, wx, wy, 6);
      fillInk(g, TURM, 2);
      return c;
    }
    case 'bg_bird0':
    case 'bg_bird1': {
      // distant bird: a plain ink "M" stroke — never confusable with the crow enemies
      const { c, g } = makeCanvas(40, 20);
      const up = key === 'bg_bird0';
      g.beginPath();
      g.moveTo(3, up ? 6 : 13);
      g.quadraticCurveTo(11, up ? 2 : 15, 20, 11);
      g.quadraticCurveTo(29, up ? 2 : 15, 37, up ? 6 : 13);
      ink(g, 3, '#FFFFFF');
      return c;
    }
    case 'bg_gull0':
    case 'bg_gull1': {
      const { c, g } = makeCanvas(56, 28);
      const up = key === 'bg_gull0';
      const path = () => {
        g.beginPath();
        g.moveTo(4, up ? 8 : 18);
        g.quadraticCurveTo(14, up ? 2 : 22, 28, 15);
        g.quadraticCurveTo(42, up ? 2 : 22, 52, up ? 8 : 18);
      };
      path();
      ink(g, 6, INK);
      path();
      ink(g, 3, '#FFFFFF');
      ellipse(g, 28, 16, 5, 3);
      fillInk(g, '#FFFFFF', 1.5);
      return c;
    }
    case 'bg_mist': {
      const { c, g } = makeCanvas(256, 72);
      // soft scalloped wisp with curled ends, painted in translucent layers
      for (let k = 0; k < 6; k++) {
        g.globalAlpha = 0.16;
        const inset = k * 6;
        g.beginPath();
        g.moveTo(20 + inset, 52);
        for (let i = 0; i < 5; i++) {
          const x0 = 20 + inset + i * ((216 - inset * 2) / 5);
          const x1 = x0 + (216 - inset * 2) / 5;
          g.quadraticCurveTo((x0 + x1) / 2, 18 + inset * 0.8 + (i % 2) * 8, x1, 46 - (i % 2) * 4);
        }
        g.quadraticCurveTo(250 - inset, 52, 236 - inset, 58);
        g.lineTo(20 + inset, 58);
        g.quadraticCurveTo(4 + inset, 54, 20 + inset, 52);
        g.fillStyle = '#FFFFFF';
        g.fill();
      }
      g.globalAlpha = 1;
      return blurredSprite(c, 4);
    }
    case 'bg_smoke': {
      const { c, g } = makeCanvas(128, 128);
      const puffs: [number, number, number][] = [[64, 70, 34], [40, 78, 24], [88, 80, 22], [58, 44, 24], [80, 52, 18]];
      for (const [x, y, rr] of puffs) {
        const gr = g.createRadialGradient(x, y, rr * 0.2, x, y, rr);
        gr.addColorStop(0, 'rgba(255,255,255,0.9)');
        gr.addColorStop(0.75, 'rgba(255,255,255,0.65)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        circle(g, x, y, rr);
        g.fill();
      }
      return blurredSprite(c, 3);
    }
    case 'bg_rays': {
      // a fan of soft light shafts from the top centre (divine / dawn light)
      const W = 256;
      const H = 256;
      const { c, g } = makeCanvas(W, H);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + ((i - (n - 1) / 2) / n) * 1.5;
        const spread = 0.05 + (i % 3) * 0.025;
        const gr = g.createLinearGradient(W / 2, 0, W / 2 + Math.cos(a) * H, Math.sin(a) * H);
        gr.addColorStop(0, 'rgba(255,255,255,0.75)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(W / 2, 0);
        g.lineTo(W / 2 + Math.cos(a - spread) * H * 1.2, Math.sin(a - spread) * H * 1.2);
        g.lineTo(W / 2 + Math.cos(a + spread) * H * 1.2, Math.sin(a + spread) * H * 1.2);
        g.closePath();
        g.fill();
      }
      return c;
    }
    case 'bg_heat': {
      // faint wavy vertical shimmer lines (tile)
      const { c, g } = makeCanvas(128, 256);
      for (let i = 0; i < 6; i++) {
        const x0 = (i / 6) * 128 + 10;
        const y0 = (i * 97) % 256;
        g.beginPath();
        for (let y = 0; y <= 120; y += 6) {
          const x = x0 + Math.sin((y / 120) * Math.PI * 3 + i) * 3;
          const yy = (y0 + y) % 256;
          if (y === 0 || yy < 6) g.moveTo(x, yy);
          else g.lineTo(x, yy);
        }
        ink(g, 1.2, 'rgba(255,255,255,0.3)');
      }
      return c;
    }
    case 'bg_rain': {
      const { c, g } = makeCanvas(256, 256);
      let s = 9;
      const rr = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      for (let i = 0; i < 64; i++) {
        const x = rr() * 256;
        const y = rr() * 256;
        const len = 14 + rr() * 22;
        const a = 0.25 + rr() * 0.4;
        for (const ox of [-256, 0, 256]) {
          for (const oy of [-256, 0, 256]) {
            g.beginPath();
            g.moveTo(x + ox, y + oy);
            g.lineTo(x + ox - len * 0.22, y + oy + len);
            ink(g, 1.2 + rr() * 0.8, `rgba(210,220,255,${a})`);
          }
        }
      }
      return c;
    }
    case 'bg_bolt': {
      // a distant forked lightning bolt (ADD, tinted)
      const { c, g } = makeCanvas(96, 320);
      let s = 3;
      const rr = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      const branch = (x: number, y: number, len: number, width: number, depth: number) => {
        g.beginPath();
        g.moveTo(x, y);
        let px = x;
        let py = y;
        const steps = 7;
        for (let i = 0; i < steps; i++) {
          px += (rr() - 0.5) * 26;
          py += len / steps;
          g.lineTo(px, py);
          if (depth > 0 && rr() < 0.25) {
            const bx = px;
            const by = py;
            g.save();
            branch(bx, by, len * 0.35, width * 0.5, depth - 1);
            g.restore();
            g.beginPath();
            g.moveTo(px, py);
          }
        }
        ink(g, width * 3, 'rgba(180,170,255,0.35)');
        g.beginPath();
        g.moveTo(x, y);
        ink(g, width, '#FFFFFF');
      };
      // draw main bolt twice (glow then core) with the same seed
      for (const [wd, col] of [[7, 'rgba(170,160,255,0.35)'], [2.4, '#FFFFFF']] as const) {
        s = 3;
        g.beginPath();
        let px = 48;
        let py = 0;
        g.moveTo(px, py);
        for (let i = 0; i < 12; i++) {
          px += (rr() - 0.5) * 30;
          px = Math.max(10, Math.min(86, px));
          py += 320 / 12;
          g.lineTo(px, py);
        }
        ink(g, wd, col);
      }
      void branch;
      return c;
    }
    default:
      return null;
  }
};
