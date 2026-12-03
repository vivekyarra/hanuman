// Digital-painting toolkit for the world art: tonal edges instead of ink outlines,
// mottled noise, soft volumetric clouds, foliage clusters, masonry and rock faces.
// Everything here runs once at bake time onto offscreen canvases (never per frame).
import { hexToRgb, INK, makeCanvas, mix, rgba, rng, shade, type Ctx } from './paint';

// ---------------------------------------------------------------- tonal edges

const parseCol = (c: string): [number, number, number, number] | null => {
  if (c.startsWith('#')) {
    const [r, g, b] = hexToRgb(c);
    return [r, g, b, 1];
  }
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m?.[1]) return null;
  const p = m[1].split(',').map((v) => parseFloat(v));
  return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p[3] ?? 1];
};

/**
 * Drop-in for `ink()` in background art: dark outlines become faint tonal edges (a
 * painter's shadow line, not a cartoon outline); coloured detail strokes keep their colour.
 */
export const tonalInk = (g: Ctx, lw: number, color: string = INK) => {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const c = parseCol(color);
  if (c && c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 70) {
    g.strokeStyle = `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${(Math.min(1, c[3]) * 0.16).toFixed(3)})`;
    g.lineWidth = lw * 0.8;
  } else {
    g.strokeStyle = color;
    g.lineWidth = lw;
  }
  g.stroke();
};

/** Drop-in for `fillInk()` in background art. */
export const tonalFill = (g: Ctx, fill: string | CanvasGradient | CanvasPattern, lw: number) => {
  g.fillStyle = fill;
  g.fill();
  if (lw > 0) tonalInk(g, lw);
};

// ---------------------------------------------------------------- noise

let noisePat: HTMLCanvasElement | null = null;
/** A 128² tile of value noise (soft, two octaves), grey around mid. */
const noiseTile = () => {
  if (noisePat) return noisePat;
  const N = 128;
  const { c, g } = makeCanvas(N, N);
  const im = g.createImageData(N, N);
  const r = rng(9173);
  const grid = (s: number) => {
    const n = N / s;
    const v: number[] = [];
    for (let i = 0; i < n * n; i++) v.push(r());
    return (x: number, y: number) => {
      const gx = x / s;
      const gy = y / s;
      const x0 = Math.floor(gx) % n;
      const y0 = Math.floor(gy) % n;
      const x1 = (x0 + 1) % n;
      const y1 = (y0 + 1) % n;
      const fx = gx - Math.floor(gx);
      const fy = gy - Math.floor(gy);
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const a = v[y0 * n + x0] ?? 0;
      const b = v[y0 * n + x1] ?? 0;
      const cc = v[y1 * n + x0] ?? 0;
      const d = v[y1 * n + x1] ?? 0;
      return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy;
    };
  };
  const o1 = grid(16);
  const o2 = grid(4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const v = o1(x, y) * 0.65 + o2(x, y) * 0.35 + (r() - 0.5) * 0.12;
      const i = (y * N + x) * 4;
      const l = Math.max(0, Math.min(255, v * 255));
      im.data[i] = l;
      im.data[i + 1] = l;
      im.data[i + 2] = l;
      im.data[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  noisePat = c;
  return c;
};

/**
 * Apply mottle to a whole canvas but keep its alpha exactly (multiply/screen would paint
 * into transparent pixels): paint noise on a copy, then mask by the original.
 */
export const mottleCanvas = (c: HTMLCanvasElement, k: number, seed = 1, scale = 1) => {
  if (k <= 0) return;
  const g = c.getContext('2d');
  if (!g) return;
  const w = c.width;
  const h = c.height;
  const tile = noiseTile();
  const tmp = makeCanvas(w, h);
  const tp = tmp.g.createPattern(tile, 'repeat');
  if (!tp) return;
  tmp.g.save();
  tmp.g.scale(scale, scale);
  tmp.g.fillStyle = tp;
  tmp.g.fillRect(0, 0, w / scale + 1, h / scale + 1);
  tmp.g.restore();
  // keep only where the art is
  tmp.g.globalCompositeOperation = 'destination-in';
  tmp.g.drawImage(c, 0, 0);
  g.save();
  g.globalAlpha = 0.5 * k;
  g.globalCompositeOperation = 'multiply';
  g.drawImage(tmp.c, 0, 0);
  g.globalAlpha = 0.22 * k;
  g.globalCompositeOperation = 'screen';
  g.drawImage(tmp.c, 0, 0);
  g.restore();
  // multiply/screen with a masked layer never adds alpha outside the art; blotches next
  const r = rng(seed);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  const n = Math.round(((w * h) / 9000) * k);
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 10 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() < 0.55;
    gr.addColorStop(0, dark ? `rgba(30,18,24,${(0.12 * k).toFixed(3)})` : `rgba(255,244,224,${(0.1 * k).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.restore();
};

/** Blur a canvas region by redrawing through the filter (no-op where unsupported). */
export const blurred = (src: HTMLCanvasElement, px: number) => {
  if (px <= 0.05) return src;
  const m = makeCanvas(src.width, src.height);
  m.g.filter = `blur(${px.toFixed(2)}px)`;
  m.g.drawImage(src, 0, 0);
  m.g.filter = 'none';
  return m.c;
};

// ---------------------------------------------------------------- clouds

export type CloudOpts = {
  light: string;
  shadow: string;
  /** light from -1 left … 1 right (the crowns lean toward it) */
  lx?: number;
  alpha?: number;
  /** soft edge blur in px (scaled to h if omitted) */
  soft?: number;
  /** platform cloud: dense, crisp sunlit top edge */
  crisp?: boolean;
  /** colour of the rim light on the crowns */
  rim?: string | undefined;
  seed: number;
};

/**
 * A volumetric cumulus heap: a shadowed mass of overlapping blurred blobs, a lit body
 * leaning toward the light, bright crowns, a darker belly and translucent wispy edges.
 * (x, y) = top-left of the heap's bounding box; h = its height.
 */
export const volCloud = (g: Ctx, x: number, y: number, w: number, h: number, o: CloudOpts) => {
  const r = rng(o.seed);
  const lx = o.lx ?? 0;
  const pad = Math.ceil(h * 0.6);
  const W = Math.ceil(w + pad * 2);
  const H = Math.ceil(h + pad * 2);
  const blobs: [number, number, number][] = [];
  const n = Math.max(4, Math.round(w / (h * 0.42)));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const lift = Math.pow(Math.sin(Math.PI * t), 0.7);
    const rad = h * (0.26 + lift * 0.26 + r() * 0.1);
    blobs.push([pad + t * w + (r() - 0.5) * h * 0.2, pad + h - rad * 0.85 - lift * h * 0.28, rad]);
  }
  // smaller towers on top, and a flat base row
  for (let i = 0; i < Math.max(2, Math.round(n * 0.5)); i++) {
    const t = 0.2 + r() * 0.6;
    const lift = Math.sin(Math.PI * t);
    blobs.push([pad + t * w, pad + h * (0.2 + (1 - lift) * 0.4) + r() * h * 0.1, h * (0.16 + r() * 0.14)]);
  }
  for (let i = 0; i <= n; i++) blobs.push([pad + (i / n) * w, pad + h * 0.86, h * (0.18 + r() * 0.06)]);
  const mass = makeCanvas(W, H);
  const mg = mass.g;
  const fillBlobs = (gg: Ctx, dx: number, dy: number, sc: number, style: string | CanvasGradient) => {
    gg.fillStyle = style;
    gg.beginPath();
    for (const [bx, by, br] of blobs) {
      gg.moveTo(bx + dx + br * sc, by + dy);
      gg.arc(bx + dx, by + dy, br * sc, 0, Math.PI * 2);
    }
    gg.fill();
  };
  // 1) shadow mass
  fillBlobs(mg, 0, 0, 1, o.shadow);
  // 2) lit body, shifted up toward the light, kept inside the mass
  mg.save();
  mg.globalCompositeOperation = 'source-atop';
  const body = mg.createLinearGradient(0, pad, 0, pad + h);
  body.addColorStop(0, shade(o.light, 0.12));
  body.addColorStop(0.55, o.light);
  body.addColorStop(1, mix(o.light, o.shadow, 0.6));
  const lit = makeCanvas(W, H);
  fillBlobs(lit.g, lx * h * 0.08, -h * 0.1, 0.86, body);
  mg.drawImage(blurred(lit.c, h * 0.07), 0, 0);
  // 3) bright crowns
  const crown = makeCanvas(W, H);
  crown.g.fillStyle = o.rim ?? 'rgba(255,255,255,0.75)';
  for (const [bx, by, br] of blobs) {
    if (by > pad + h * 0.7) continue;
    crown.g.beginPath();
    crown.g.ellipse(bx + lx * br * 0.2, by - br * 0.5, br * 0.55, br * 0.32, 0, 0, Math.PI * 2);
    crown.g.fill();
  }
  mg.globalAlpha = o.crisp ? 0.75 : 0.6;
  mg.drawImage(blurred(crown.c, h * 0.05), 0, 0);
  mg.globalAlpha = 1;
  // 4) belly shade + soft core shadows between lobes
  const belly = mg.createLinearGradient(0, pad + h * 0.45, 0, pad + h * 1.05);
  belly.addColorStop(0, 'rgba(0,0,0,0)');
  belly.addColorStop(1, rgba(mix(o.shadow, '#1A1028', 0.4), 0.55));
  mg.fillStyle = belly;
  mg.fillRect(0, 0, W, H);
  mg.restore();
  // 5) edges: wispy (blurred mass) or crisp-topped (platform)
  let out: HTMLCanvasElement;
  if (!o.crisp) out = blurred(mass.c, o.soft ?? Math.max(1, h * 0.05));
  else {
    // crisp: keep a sharp silhouette, then a thin bright rim along the upper edges
    const rimC = makeCanvas(W, H);
    rimC.g.drawImage(mass.c, 0, 0);
    rimC.g.globalCompositeOperation = 'destination-out';
    rimC.g.drawImage(mass.c, 0, Math.max(1.5, h * 0.035));
    // the rim mask filled with the rim light colour
    const rimW = makeCanvas(W, H);
    rimW.g.drawImage(rimC.c, 0, 0);
    rimW.g.globalCompositeOperation = 'source-in';
    rimW.g.fillStyle = o.rim ?? '#FFFFFF';
    rimW.g.fillRect(0, 0, W, H);
    mg.drawImage(rimW.c, 0, 0);
    out = mass.c;
  }
  g.save();
  g.globalAlpha = o.alpha ?? 1;
  g.drawImage(out, x - pad, y - pad);
  g.restore();
};

// ---------------------------------------------------------------- trees

export type TreeKind = 'broad' | 'palm' | 'pine' | 'banyan';

/** Tapered limb from a to b with a lit side. */
const limbTo = (g: Ctx, ax: number, ay: number, bx: number, by: number, w0: number, w1: number, bark: string, lx: number) => {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (ax + bx) / 2 + nx * len * 0.08;
  const my = (ay + by) / 2 + ny * len * 0.08;
  g.beginPath();
  g.moveTo(ax + nx * w0, ay + ny * w0);
  g.quadraticCurveTo(mx + nx * (w0 + w1) * 0.5, my + ny * (w0 + w1) * 0.5, bx + nx * w1, by + ny * w1);
  g.lineTo(bx - nx * w1, by - ny * w1);
  g.quadraticCurveTo(mx - nx * (w0 + w1) * 0.5, my - ny * (w0 + w1) * 0.5, ax - nx * w0, ay - ny * w0);
  g.closePath();
  const gr = g.createLinearGradient(ax - w0 * 1.2, 0, ax + w0 * 1.2, 0);
  gr.addColorStop(lx > 0 ? 1 : 0, shade(bark, 0.28));
  gr.addColorStop(0.5, bark);
  gr.addColorStop(lx > 0 ? 0 : 1, shade(bark, -0.45));
  g.fillStyle = gr;
  g.fill();
};

/** A clump of foliage: shadow mass, mid leaves leaning to the light, sunlit leaf dabs. */
export const clump = (g: Ctx, x: number, y: number, rad: number, leaf: string, lx: number, r: () => number, flowers?: string) => {
  const dark = mix(leaf, '#0E1A14', 0.45);
  const lite = shade(leaf, 0.3);
  const dab = (cx: number, cy: number, rr: number, n: number, col: string, spread: number) => {
    g.fillStyle = col;
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * spread;
      const px = cx + Math.cos(a) * d;
      const py = cy + Math.sin(a) * d * 0.8;
      const pr = rr * (0.55 + r() * 0.6);
      g.moveTo(px + pr, py);
      g.ellipse(px, py, pr, pr * (0.7 + r() * 0.3), r() * 3, 0, Math.PI * 2);
    }
    g.fill();
  };
  dab(x, y + rad * 0.12, rad * 0.32, 16, dark, rad * 0.85);
  dab(x + lx * rad * 0.12, y - rad * 0.08, rad * 0.26, 16, leaf, rad * 0.72);
  dab(x + lx * rad * 0.3, y - rad * 0.32, rad * 0.16, 12, lite, rad * 0.45);
  dab(x + lx * rad * 0.4, y - rad * 0.45, rad * 0.08, 8, shade(leaf, 0.5), rad * 0.3);
  if (flowers) {
    g.fillStyle = flowers;
    for (let i = 0; i < 6; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * rad * 0.7;
      g.beginPath();
      g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, rad * 0.05, 0, Math.PI * 2);
      g.fill();
    }
  }
};

/**
 * A tree standing at (x, y) [base], about s tall: irregular foliage clusters with light
 * and shade, trunk and branches visible between them. Silhouette by kind.
 */
export const paintRealTree = (g: Ctx, x: number, y: number, s: number, kind: TreeKind, leaf: string, bark: string, lx: number, r: () => number, flowers?: string) => {
  if (kind === 'palm') {
    const lean = (r() - 0.5) * s * 0.5;
    const tx = x + lean;
    const ty = y - s * 0.95;
    // ringed, curving trunk
    g.beginPath();
    g.moveTo(x - s * 0.035, y);
    g.quadraticCurveTo(x + lean * 0.2, y - s * 0.5, tx - s * 0.02, ty);
    g.lineTo(tx + s * 0.02, ty);
    g.quadraticCurveTo(x + lean * 0.2 + s * 0.04, y - s * 0.5, x + s * 0.035, y);
    g.closePath();
    const gr = g.createLinearGradient(x - s * 0.05, 0, x + s * 0.05, 0);
    gr.addColorStop(lx > 0 ? 1 : 0, shade(bark, 0.25));
    gr.addColorStop(lx > 0 ? 0 : 1, shade(bark, -0.4));
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = rgba(shade(bark, -0.5), 0.5);
    g.lineWidth = Math.max(0.8, s * 0.008);
    for (let k = 1; k < 12; k++) {
      const t = k / 12;
      const cx = x + (tx - x) * t * t;
      const cy = y + (ty - y) * t;
      g.beginPath();
      g.moveTo(cx - s * 0.03, cy);
      g.lineTo(cx + s * 0.03, cy - s * 0.01);
      g.stroke();
    }
    // fronds: arching ribs with leaflets, darker underneath
    const nf = 9;
    for (let k = 0; k < nf; k++) {
      const a = -Math.PI / 2 + (k / (nf - 1) - 0.5) * Math.PI * 1.5 + (r() - 0.5) * 0.2;
      const L = s * (0.42 + r() * 0.16);
      const ex = tx + Math.cos(a) * L;
      const ey = ty + Math.sin(a) * L * 0.6 + L * 0.35;
      const cx = tx + Math.cos(a) * L * 0.5;
      const cy = ty + Math.sin(a) * L * 0.6 - L * 0.05;
      const col = Math.cos(a) * lx > 0 ? shade(leaf, 0.2) : mix(leaf, '#0E1A14', 0.3);
      g.strokeStyle = col;
      g.lineCap = 'round';
      for (let j = 1; j <= 12; j++) {
        const t = j / 12;
        const px = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * cx + t * t * ex;
        const py = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * cy + t * t * ey;
        const ll = s * 0.09 * Math.sin(Math.PI * Math.min(1, t * 1.15));
        g.lineWidth = Math.max(1, s * 0.012);
        for (const sd of [-1, 1]) {
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + sd * ll * 0.4, py + ll);
          g.stroke();
        }
      }
      g.beginPath();
      g.moveTo(tx, ty);
      g.quadraticCurveTo(cx, cy, ex, ey);
      g.lineWidth = Math.max(1, s * 0.012);
      g.strokeStyle = shade(leaf, -0.2);
      g.stroke();
    }
    return;
  }
  if (kind === 'pine') {
    // straight trunk, drooping tiers: dark underside, lit tips on the light side
    g.fillStyle = shade(bark, -0.2);
    g.fillRect(x - s * 0.025, y - s * 0.95, s * 0.05, s * 0.95);
    const tiers = 6;
    for (let k = 0; k < tiers; k++) {
      const t = k / (tiers - 1);
      const ty = y - s * (0.18 + t * 0.78);
      const half = s * (0.3 - t * 0.24) * (0.85 + r() * 0.3);
      const droop = s * 0.06;
      const path = () => {
        g.beginPath();
        g.moveTo(x, ty - s * 0.12);
        const m = 6;
        for (let i = 0; i <= m; i++) {
          const u = i / m;
          g.lineTo(x + half * u, ty - s * 0.12 + (s * 0.12 + droop) * u + (i % 2 ? -s * 0.015 : s * 0.02));
        }
        for (let i = m; i >= 0; i--) {
          const u = i / m;
          g.lineTo(x - half * u, ty - s * 0.12 + (s * 0.12 + droop) * u + (i % 2 ? -s * 0.015 : s * 0.02));
        }
        g.closePath();
      };
      path();
      g.fillStyle = mix(leaf, '#0A1410', 0.5);
      g.fill();
      g.save();
      path();
      g.clip();
      g.fillStyle = shade(leaf, 0.08);
      g.beginPath();
      g.moveTo(x, ty - s * 0.14);
      g.lineTo(x + lx * half * 1.1, ty + droop * 0.6);
      g.lineTo(x + lx * half * 0.1, ty);
      g.closePath();
      g.fill();
      g.fillStyle = rgba(shade(leaf, 0.45), 0.6);
      for (let i = 0; i < 6; i++) {
        const u = r();
        g.beginPath();
        g.arc(x + lx * half * u, ty - s * 0.1 + (s * 0.12 + droop) * u - s * 0.015, s * 0.012, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
    return;
  }
  // broad / banyan: trunk, forked limbs, clumps at limb ends, gaps show branches
  const banyan = kind === 'banyan';
  const trunkH = s * (banyan ? 0.42 : 0.5);
  const tw = s * (banyan ? 0.09 : 0.06);
  const top: [number, number] = [x + (r() - 0.5) * s * 0.08, y - trunkH];
  limbTo(g, x, y, top[0], top[1], tw, tw * 0.7, bark, lx);
  // root flare
  g.fillStyle = shade(bark, -0.25);
  g.beginPath();
  g.ellipse(x, y, tw * 2, tw * 0.45, 0, Math.PI, 0);
  g.fill();
  const ends: [number, number, number][] = [];
  const nl = banyan ? 5 : 4;
  for (let i = 0; i < nl; i++) {
    const a = -Math.PI / 2 + (i / (nl - 1) - 0.5) * (banyan ? 2.4 : 1.8) + (r() - 0.5) * 0.3;
    const L = s * (banyan ? 0.42 : 0.32) * (0.75 + r() * 0.4);
    const ex = top[0] + Math.cos(a) * L;
    const ey = top[1] + Math.sin(a) * L * 0.75;
    limbTo(g, top[0], top[1], ex, ey, tw * 0.55, tw * 0.18, bark, lx);
    ends.push([ex, ey, s * (banyan ? 0.2 : 0.2) * (0.8 + r() * 0.4)]);
  }
  ends.push([top[0], top[1] - s * 0.22, s * 0.24]);
  if (banyan) {
    // aerial roots dropping from the limbs
    g.strokeStyle = rgba(shade(bark, -0.1), 0.85);
    for (const [ex, ey] of ends.slice(0, -1)) {
      for (let k = 0; k < 3; k++) {
        const rx = ex + (r() - 0.5) * s * 0.12;
        g.lineWidth = Math.max(0.8, s * (0.006 + r() * 0.006));
        g.beginPath();
        g.moveTo(rx, ey);
        g.quadraticCurveTo(rx + (r() - 0.5) * s * 0.03, (ey + y) / 2, rx + (r() - 0.5) * s * 0.02, y);
        g.stroke();
      }
    }
  }
  // clumps back-to-front: lower ones first
  ends.sort((a, b) => b[1] - a[1]);
  for (const [ex, ey, rad] of ends) clump(g, ex, ey, rad, leaf, lx, r, flowers);
};

// ---------------------------------------------------------------- masonry

export type MasonryOpts = {
  /** typical course height in px */
  row: number;
  /** -1 lit from left, 1 from right */
  lx: number;
  mortar?: string;
  moss?: boolean;
  grime?: number;
  /** ambient-occlusion strength at the base */
  ao?: number;
  /** a lit edge on one side of the whole wall */
  edge?: boolean;
  seed: number;
};

/** Irregular dressed-stone masonry filling the rect: courses, recessed mortar, varied blocks. */
export const masonry = (g: Ctx, x: number, y: number, w: number, h: number, base: string, o: MasonryOpts) => {
  const r = rng(o.seed);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = o.mortar ?? mix(base, '#120A10', 0.62);
  g.fillRect(x, y, w, h);
  let yy = y;
  let row = 0;
  while (yy < y + h) {
    const rh = o.row * (0.75 + r() * 0.5);
    let xx = x - r() * o.row * 1.5;
    while (xx < x + w) {
      const bw = o.row * (1.1 + r() * 1.8);
      const gap = Math.max(1.2, o.row * 0.07);
      const bx = xx + gap / 2;
      const by = yy + gap / 2;
      const bwi = bw - gap;
      const bhi = rh - gap;
      const tone = (r() - 0.5) * 0.26;
      const col = tone > 0 ? shade(base, tone) : mix(base, '#2A1A20', -tone);
      const rad = Math.min(bhi, bwi) * (0.08 + r() * 0.1);
      g.beginPath();
      g.roundRect(bx, by, bwi, bhi, rad);
      const gr = g.createLinearGradient(0, by, 0, by + bhi);
      gr.addColorStop(0, shade(col, 0.14));
      gr.addColorStop(0.25, col);
      gr.addColorStop(1, mix(col, '#1A1018', 0.3));
      g.fillStyle = gr;
      g.fill();
      // lit top lip and the side facing the light, dark under-edge
      g.save();
      g.clip();
      g.fillStyle = 'rgba(255,240,215,0.22)';
      g.fillRect(bx, by, bwi, Math.max(1, gap * 0.8));
      g.fillRect(o.lx < 0 ? bx : bx + bwi - Math.max(1, gap * 0.7), by, Math.max(1, gap * 0.7), bhi);
      g.fillStyle = 'rgba(16,8,14,0.3)';
      g.fillRect(bx, by + bhi - Math.max(1.2, gap), bwi, Math.max(1.2, gap));
      // tooling / pitting
      for (let k = 0; k < 4; k++) {
        g.fillStyle = r() < 0.5 ? 'rgba(20,10,16,0.18)' : 'rgba(255,246,230,0.14)';
        g.beginPath();
        g.arc(bx + r() * bwi, by + r() * bhi, 0.8 + r() * 1.6, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      // edge chips: bites out of a corner, showing the mortar shadow
      if (r() < 0.35) {
        const cx = r() < 0.5 ? bx : bx + bwi;
        const cy = r() < 0.5 ? by : by + bhi;
        const cs = o.row * (0.1 + r() * 0.14);
        g.fillStyle = o.mortar ?? mix(base, '#120A10', 0.55);
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + (cx === bx ? cs : -cs), cy);
        g.lineTo(cx, cy + (cy === by ? cs * 0.8 : -cs * 0.8));
        g.closePath();
        g.fill();
      }
      xx += bw;
    }
    yy += rh;
    row++;
  }
  void row;
  // grime and moss streaks running down from ledges / joints
  const nG = Math.round((w / Math.max(1, o.row)) * (o.grime ?? 1) * 1.2);
  for (let i = 0; i < nG; i++) {
    const gx = x + r() * w;
    const gy = y + r() * h * 0.8;
    const gl = h * (0.08 + r() * 0.3);
    const gw = o.row * (0.15 + r() * 0.4);
    const moss = o.moss && r() < 0.35;
    const gr = g.createLinearGradient(0, gy, 0, gy + gl);
    gr.addColorStop(0, moss ? 'rgba(70,100,40,0.42)' : 'rgba(24,16,18,0.26)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(gx - gw / 2, gy);
    g.quadraticCurveTo(gx - gw * 0.2, gy + gl * 0.6, gx, gy + gl);
    g.quadraticCurveTo(gx + gw * 0.2, gy + gl * 0.6, gx + gw / 2, gy);
    g.closePath();
    g.fill();
  }
  // AO at the base
  if ((o.ao ?? 0) > 0) {
    const ao = g.createLinearGradient(0, y + h - Math.min(h, o.row * 2.5), 0, y + h);
    ao.addColorStop(0, 'rgba(10,6,12,0)');
    ao.addColorStop(1, `rgba(10,6,12,${(o.ao ?? 0).toFixed(2)})`);
    g.fillStyle = ao;
    g.fillRect(x, y, w, h);
  }
  // one side lit, the other turning into shadow (a pier, not a flat cut-out)
  if (o.edge) {
    const sh = g.createLinearGradient(x, 0, x + w, 0);
    sh.addColorStop(0, o.lx < 0 ? 'rgba(255,236,200,0.18)' : 'rgba(12,6,16,0.35)');
    sh.addColorStop(0.5, 'rgba(0,0,0,0)');
    sh.addColorStop(1, o.lx < 0 ? 'rgba(12,6,16,0.35)' : 'rgba(255,236,200,0.18)');
    g.fillStyle = sh;
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,240,214,0.45)';
    g.fillRect(o.lx < 0 ? x : x + w - 2, y, 2, h);
  }
  g.restore();
};

// ---------------------------------------------------------------- lights

/** A warm lamp glow (additive-looking radial) baked into a recess or window. */
export const lampGlow = (g: Ctx, x: number, y: number, rad: number, col = '255,190,90', a = 0.7) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, `rgba(${col},${a})`);
  gr.addColorStop(0.4, `rgba(${col},${(a * 0.35).toFixed(3)})`);
  gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr;
  g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};
