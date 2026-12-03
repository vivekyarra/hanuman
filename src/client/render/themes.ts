// Per-theme palettes and painted parallax layers (Pattachitra landscapes).
import type * as Phaser from 'phaser';
import type { Theme } from '../../shared/types';
import { muteCanvas, painterly } from './landscape';
import {
  addTex,
  circle,
  CREAM,
  ellipse,
  fillInk,
  GOLD,
  ink,
  INK,
  lotus,
  makeCanvas,
  mix,
  rgba,
  rng,
  scallopPath,
  shade,
  swirl,
  TURM,
  VERM,
  type Ctx,
} from './paint';

export type Extra = 'stars' | 'birds' | 'rain' | 'lightning' | 'embers' | 'snow' | 'fireflies' | 'leaves' | 'spray' | 'motes';

export type ThemeSpec = {
  /** sky gradient keyframes by climb progress 0 → 0.5 → 1 */
  sky: [[number, string][], [number, string][], [number, string][]];
  far: string[]; // far silhouette colours back→front
  mid: string[]; // mid tiling layer colours
  near: string[];
  cloud: [string, string, string]; // platform cloud light, shade, swirl
  stone: [string, string, string]; // solid ledge top, body, carving
  frame: [string, string, string]; // side border base, accent, motif
  midAlpha: number;
  /** multiply tint on the mid layer so it never competes with platforms */
  midTint: number;
  nearAlpha: number;
  extras: Extra[];
  /** world-space style for 'solid' plats */
  solid: 'cornice' | 'ledge' | 'drift' | 'outcrop' | 'roof' | 'wood' | 'snow';
};

const T3 = (a: string, b: string, c: string): [string, string, string] => [a, b, c];

export const THEMES: Record<Theme, ThemeSpec> = {
  sky: {
    sky: [
      [[0, '#0B1430'], [0.55, '#1F3A6B'], [1, '#5B4A86']],
      [[0, '#24305E'], [0.5, '#8A4A78'], [1, '#F09A5A']],
      [[0, '#E8A317'], [0.45, '#F6C860'], [1, '#FFF1C9']],
    ],
    far: ['#3A3F78', '#4F4B86', '#6A5A92'],
    mid: ['#F3E3C3', '#D8C2A8', '#8C8FC0'],
    near: ['#FFF6E6', '#E9D8BE'],
    cloud: T3('#FFF7E8', '#E7D4B6', '#8FA6D6'),
    stone: T3('#E9C98A', '#B98A52', '#7A4E2A'),
    frame: T3('#1F3A6B', '#D9A93B', '#C8341E'),
    midAlpha: 0.55,
    midTint: 0x7c84bc,
    nearAlpha: 0.55,
    extras: ['stars', 'birds', 'motes'],
    solid: 'cornice',
  },
  storm: {
    sky: [
      [[0, '#070C1E'], [0.6, '#16244A'], [1, '#2B3260']],
      [[0, '#0A1028'], [0.5, '#1F2C5A'], [1, '#463E70']],
      [[0, '#1F2C5A'], [0.5, '#5A4E7A'], [1, '#C9A25A']],
    ],
    far: ['#1A2246', '#232C58', '#2E3766'],
    mid: ['#3A4478', '#262E58', '#D9A93B'],
    near: ['#4A5488', '#2A325E'],
    cloud: T3('#C9CFE6', '#8E97BF', '#E8A317'),
    stone: T3('#9AA0BC', '#5D6488', '#2E3458'),
    frame: T3('#121A3A', '#D9A93B', '#6F7FC0'),
    midAlpha: 0.75,
    midTint: 0x9098c8,
    nearAlpha: 0.35,
    extras: ['rain', 'lightning'],
    solid: 'cornice',
  },
  wind: {
    sky: [
      [[0, '#5D8FB8'], [0.6, '#9CC3D6'], [1, '#E8E3C8']],
      [[0, '#4C7FAE'], [0.5, '#A6CBD8'], [1, '#F3E3C3']],
      [[0, '#E8A317'], [0.5, '#F6D48A'], [1, '#FFF1C9']],
    ],
    far: ['#7FA1B8', '#6C8DA4', '#5C7B8E'],
    mid: ['#FFFFFF', '#DDEAF0', '#7FA6C0'],
    near: ['#FFFFFF', '#E3EEF2'],
    cloud: T3('#FFFFFF', '#D6E4EC', '#6FA0C8'),
    stone: T3('#E3D3A8', '#A88E62', '#6E5434'),
    frame: T3('#2E5A7A', '#D9A93B', '#F3E3C3'),
    midAlpha: 0.6,
    midTint: 0xa8c0d8,
    nearAlpha: 0.55,
    extras: ['birds', 'leaves'],
    solid: 'cornice',
  },
  forest: {
    sky: [
      [[0, '#173A2C'], [0.6, '#2F5A3A'], [1, '#6E8A4A']],
      [[0, '#1E4632'], [0.5, '#4E7A42'], [1, '#B9B86A']],
      [[0, '#3E7D3A'], [0.5, '#9AB860'], [1, '#F3E3C3']],
    ],
    far: ['#1E4A34', '#2A5C3C', '#356B42'],
    mid: ['#3E7D3A', '#2B5A2E', '#6B4A2A'],
    near: ['#2F6A32', '#1E4A24'],
    cloud: T3('#F3EFD8', '#CFC9A8', '#6E9A5A'),
    stone: T3('#B98A52', '#7A522E', '#4A2E18'),
    frame: T3('#1E3E24', '#D9A93B', '#C8341E'),
    midAlpha: 0.9,
    midTint: 0x9ab890,
    nearAlpha: 0.8,
    extras: ['fireflies', 'leaves'],
    solid: 'wood',
  },
  rock: {
    sky: [
      [[0, '#6E8FB0'], [0.6, '#C8B48A'], [1, '#E8C88A']],
      [[0, '#5E7FA6'], [0.5, '#D4B07A'], [1, '#EAC890']],
      [[0, '#C8742E'], [0.5, '#E8A317'], [1, '#F6D48A']],
    ],
    far: ['#9A6E48', '#86593A', '#6E4630'],
    mid: ['#B4743A', '#8A5226', '#E8A317'],
    near: ['#7A4A28', '#5A341C'],
    cloud: T3('#F7EEDC', '#DCCAA8', '#B98A52'),
    stone: T3('#D9A86A', '#9A6236', '#5A341C'),
    frame: T3('#4A2A16', '#D9A93B', '#C8341E'),
    midAlpha: 0.95,
    midTint: 0xc8a888,
    nearAlpha: 0.85,
    extras: ['birds'],
    solid: 'ledge',
  },
  shore: {
    sky: [
      [[0, '#2A4A78'], [0.6, '#6E8EB0'], [1, '#E8C8A0']],
      [[0, '#3A5A88'], [0.5, '#9AB0C8'], [1, '#F3D8B0']],
      [[0, '#E8A317'], [0.5, '#F3C98A'], [1, '#FFF1D9']],
    ],
    far: ['#1F4A6B', '#2A5C80', '#3A7094'],
    mid: ['#9A7A5A', '#6E5038', '#F3E3C3'],
    near: ['#8E7E6A', '#4A4442'],
    cloud: T3('#FBF6EA', '#D8CDB8', '#4F86A8'),
    stone: T3('#C9A97A', '#8A6A48', '#4A3422'),
    frame: T3('#173A5A', '#D9A93B', '#F3E3C3'),
    midAlpha: 0.9,
    midTint: 0xb8b0a8,
    nearAlpha: 0.4,
    extras: ['spray', 'birds'],
    solid: 'drift',
  },
  ocean: {
    sky: [
      [[0, '#0B1A3A'], [0.6, '#1F3A6B'], [1, '#3A6A9A']],
      [[0, '#16306A'], [0.5, '#3A6AA0'], [1, '#9AC8D8']],
      [[0, '#E8A317'], [0.5, '#F3C98A'], [1, '#CFE8F0']],
    ],
    far: ['#123A6A', '#1A4C80', '#2A6496'],
    mid: ['#F3E3C3', '#C9D8E6', '#4F86A8'],
    near: ['#E3F0F4', '#9AC0D0'],
    cloud: T3('#FBF8F0', '#D4DCE6', '#3A6A9A'),
    stone: T3('#D9C08A', '#9A7A4A', '#5A4226'),
    frame: T3('#0E2A4A', '#D9A93B', '#4F86A8'),
    midAlpha: 0.6,
    midTint: 0x8aa8c8,
    nearAlpha: 0.45,
    extras: ['spray', 'stars'],
    solid: 'outcrop',
  },
  lanka: {
    sky: [
      [[0, '#140A26'], [0.6, '#3A1A3E'], [1, '#7A2A2A']],
      [[0, '#1E0E30'], [0.5, '#5A1E3A'], [1, '#B8452A']],
      [[0, '#3A1A3E'], [0.5, '#C8341E'], [1, '#E8A317']],
    ],
    far: ['#4A1E2E', '#6A2A2A', '#8A3A22'],
    mid: ['#D9A93B', '#A87A2A', '#C8341E'],
    near: ['#2A1418', '#4A1E1E'],
    cloud: T3('#F3DDB8', '#C9A878', '#C8341E'),
    stone: T3('#E8B84A', '#B8822A', '#6A3A14'),
    frame: T3('#3A0E14', '#D9A93B', '#C8341E'),
    midAlpha: 0.85,
    midTint: 0xb88878,
    nearAlpha: 0.6,
    extras: ['embers', 'stars'],
    solid: 'roof',
  },
  himalaya: {
    sky: [
      [[0, '#0A1430'], [0.6, '#1E3460'], [1, '#4A5E8A']],
      [[0, '#1A2A58'], [0.5, '#5A6E9A'], [1, '#C8B8C8']],
      [[0, '#E8A317'], [0.5, '#F6C8A0'], [1, '#FFF1E6']],
    ],
    far: ['#5A6E9A', '#7A8EB8', '#E8EEF6'],
    mid: ['#E8EEF6', '#A8B8D0', '#3E6A4A'],
    near: ['#FFFFFF', '#D8E2EE'],
    cloud: T3('#FFFFFF', '#D2DCEA', '#6A86B0'),
    stone: T3('#EEF3F8', '#8A96B0', '#4A5470'),
    frame: T3('#1A2A4A', '#D9A93B', '#E8EEF6'),
    midAlpha: 0.85,
    midTint: 0xa8b8d8,
    nearAlpha: 0.6,
    extras: ['snow', 'stars'],
    solid: 'snow',
  },
};

// ---------------------------------------------------------------- painters

const LW = 3;
const BW = 512; // tiling layer width
const BH = 1024;

/** Scalloped cloud with inner swirls (used by sky / storm / wind banks). */
export const paintCloud = (g: Ctx, x: number, y: number, w: number, h: number, fill: string, shadeCol: string, swirlCol: string, lw: number, r: () => number, rim?: string) => {
  const nTop = Math.max(2, Math.round(w / (h * 0.9)));
  scallopPath(g, x, y, w, h, nTop, Math.max(2, nTop - 1), 0.95, 0.5);
  g.save();
  g.clip();
  g.fillStyle = fill;
  g.fillRect(x - h, y - h, w + h * 2, h * 3);
  // flat painted under-band
  g.fillStyle = shadeCol;
  g.beginPath();
  g.ellipse(x + w / 2, y + h * 1.15, w * 0.62, h * 0.55, 0, 0, Math.PI * 2);
  g.fill();
  // swirls
  g.globalAlpha = 0.75;
  const ns = Math.max(1, Math.round(w / (h * 1.4)));
  for (let i = 0; i < ns; i++) {
    const cx = x + (w / ns) * (i + 0.5) + (r() - 0.5) * h * 0.3;
    swirl(g, cx, y + h * 0.42, h * 0.26, 1.5, i % 2 ? 1 : -1);
    ink(g, lw * 0.7, swirlCol);
  }
  g.globalAlpha = 1;
  g.restore();
  scallopPath(g, x, y, w, h, nTop, Math.max(2, nTop - 1), 0.95, 0.5);
  ink(g, lw, rim ?? INK);
};

/** Pattachitra tree: trunk + round canopy filled with leaf pattern. */
export const paintTree = (g: Ctx, x: number, y: number, s: number, leaf: string, trunk: string, r: () => number, lw = LW) => {
  g.beginPath();
  g.moveTo(x - s * 0.08, y);
  g.quadraticCurveTo(x - s * 0.02, y - s * 0.5, x - s * 0.06, y - s * 0.75);
  g.lineTo(x + s * 0.06, y - s * 0.75);
  g.quadraticCurveTo(x + s * 0.04, y - s * 0.4, x + s * 0.1, y);
  g.closePath();
  fillInk(g, trunk, lw);
  const cy = y - s * 1.05;
  const rad = s * 0.48;
  // scalloped canopy
  g.beginPath();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const ex = x + Math.cos(am) * rad * 1.08;
    const ey = cy + Math.sin(am) * rad * 0.95;
    if (i === 0) g.moveTo(x + Math.cos(a0) * rad, cy + Math.sin(a0) * rad * 0.88);
    g.quadraticCurveTo(ex + Math.cos(am) * rad * 0.2, ey + Math.sin(am) * rad * 0.2, x + Math.cos(a1) * rad, cy + Math.sin(a1) * rad * 0.88);
  }
  g.closePath();
  g.save();
  fillInk(g, leaf, lw);
  g.clip();
  // leaves pattern
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * rad * 0.9;
    const lx = x + Math.cos(a) * d;
    const ly = cy + Math.sin(a) * d * 0.9;
    g.save();
    g.translate(lx, ly);
    g.rotate(r() * Math.PI);
    ellipse(g, 0, 0, s * 0.07, s * 0.035);
    g.fillStyle = shade(leaf, r() < 0.5 ? 0.25 : -0.2);
    g.fill();
    g.beginPath();
    g.moveTo(-s * 0.06, 0);
    g.lineTo(s * 0.06, 0);
    ink(g, 1, rgba(INK, 0.5));
    g.restore();
  }
  // fruit / flower dots
  for (let i = 0; i < 5; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * rad * 0.7;
    circle(g, x + Math.cos(a) * d, cy + Math.sin(a) * d, s * 0.035);
    fillInk(g, r() < 0.5 ? VERM : TURM, 1);
  }
  g.restore();
};

/** Draw something at y and wrapped at y±H so a vertical tile repeats seamlessly. */
const wrapY = (h: number, y: number, size: number, fn: (yy: number) => void) => {
  fn(y);
  if (y - size < 0) fn(y + h);
  if (y + size > h) fn(y - h);
};

/** Volumetric distant cumulus: sunlit crowns, shadowed bellies, faint ink — never platform-like. */
const paintCloudTile = (g: Ctx, spec: ThemeSpec, r: () => number, dark: boolean) => {
  const [c1, c2, c3] = spec.mid;
  const top = c1 ?? CREAM;
  const belly = c2 ?? CREAM;
  const heap = (x: number, y: number, w: number, h: number, seed: number) => {
    const rr = rng(seed);
    const puffs: [number, number, number][] = [];
    const n = Math.max(3, Math.round(w / (h * 0.7)));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const lift = Math.sin(Math.PI * t);
      puffs.push([x + t * w, y + h * (0.55 - lift * 0.35), h * (0.32 + lift * 0.3 + rr() * 0.12)]);
    }
    for (let i = 0; i < n - 1; i++) puffs.push([x + ((i + 1) / n) * w, y + h * 0.78, h * (0.3 + rr() * 0.1)]);
    const path = () => {
      g.beginPath();
      for (const [px, py, pr] of puffs) {
        g.moveTo(px + pr, py);
        g.arc(px, py, pr, 0, Math.PI * 2);
      }
    };
    path();
    ink(g, 3, dark ? rgba('#E8A317', 0.35) : rgba(c3 ?? INK, 0.35));
    path();
    const gr = g.createLinearGradient(0, y - h * 0.3, 0, y + h * 1.1);
    gr.addColorStop(0, shade(top, 0.25));
    gr.addColorStop(0.45, top);
    gr.addColorStop(1, belly);
    g.fillStyle = gr;
    g.fill();
    g.save();
    path();
    g.clip();
    g.fillStyle = rgba(mix(belly, '#20142A', 0.35), 0.35);
    g.beginPath();
    g.ellipse(x + w / 2, y + h * 1.05, w * 0.55, h * 0.35, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.28)';
    for (const [px, py, pr] of puffs.slice(0, n)) {
      g.beginPath();
      g.ellipse(px + pr * 0.15, py - pr * 0.5, pr * 0.55, pr * 0.25, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };
  for (let i = 0; i < 6; i++) {
    const w = 160 + r() * 200;
    const h = 60 + r() * 30;
    const x = r() * (BW + 100) - 100;
    const y = (i / 6) * BH + r() * 80;
    const seed = Math.floor(r() * 1e6);
    wrapY(BH, y, h * 1.6, (yy) => {
      heap(x, yy, w, h, seed);
      if (x + w > BW) heap(x - BW, yy, w, h, seed);
      if (x < 0) heap(x + BW, yy, w, h, seed);
    });
  }
};

const paintSideCliffs = (g: Ctx, cols: string[], r: () => number, opts: { snow?: boolean; trees?: string; bands?: string }) => {
  const [body, dark, band] = cols;
  for (const side of [0, 1]) {
    g.beginPath();
    const x0 = side ? BW : 0;
    g.moveTo(x0, 0);
    const pts: [number, number][] = [];
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const y = (i / n) * BH;
      const d = i === 0 || i === n ? 70 : 40 + r() * 90;
      pts.push([side ? BW - d : d, y]);
    }
    for (const p of pts) g.lineTo(p[0], p[1]);
    g.lineTo(x0, BH);
    g.closePath();
    g.save();
    g.fillStyle = body ?? '#8A5226';
    g.fill();
    // ink only the cliff face, never the tile's top/bottom edges (they wrap)
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    ink(g, LW);
    g.beginPath();
    g.moveTo(x0, 0);
    for (const p of pts) g.lineTo(p[0], p[1]);
    g.lineTo(x0, BH);
    g.closePath();
    g.clip();
    // turn the wall into a rounded mass: dark toward the screen edge, rim-lit at the gap
    const shadeW = 150;
    const sh = g.createLinearGradient(x0, 0, side ? BW - shadeW : shadeW, 0);
    sh.addColorStop(0, 'rgba(16,10,30,0.42)');
    sh.addColorStop(1, 'rgba(255,244,220,0.06)');
    g.fillStyle = sh;
    g.fillRect(side ? BW - shadeW : 0, 0, shadeW, BH);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0] + (side ? 5 : -5), p[1]) : g.moveTo(p[0] + (side ? 5 : -5), p[1])));
    ink(g, 4, 'rgba(255,240,214,0.3)');
    // sedimentary strata: tilted bands of alternating tone, each lit on top and shadowed below
    {
      const tilt = side ? -0.12 : 0.12;
      let y = 10;
      let k = 0;
      while (y < BH) {
        const th = 22 + r() * 34;
        const tone = k % 3 === 0 ? 0.14 : k % 3 === 1 ? -0.12 : 0.04;
        const xa = side ? BW - 170 : 0;
        const xb = side ? BW : 170;
        g.beginPath();
        g.moveTo(xa, y + (side ? 0 : 170 * -tilt));
        g.quadraticCurveTo((xa + xb) / 2, y + 8, xb, y + (side ? 170 * tilt : 0));
        g.lineTo(xb, y + th + (side ? 170 * tilt : 0));
        g.quadraticCurveTo((xa + xb) / 2, y + th + 8, xa, y + th + (side ? 0 : 170 * -tilt));
        g.closePath();
        g.fillStyle = tone > 0 ? `rgba(255,236,200,${tone})` : `rgba(30,14,20,${-tone})`;
        g.fill();
        // overhang shadow under the band and a sunlit lip on top
        g.beginPath();
        g.moveTo(xa, y + th + (side ? 0 : 170 * -tilt));
        g.quadraticCurveTo((xa + xb) / 2, y + th + 8, xb, y + th + (side ? 170 * tilt : 0));
        ink(g, 4, 'rgba(20,10,20,0.28)');
        g.beginPath();
        g.moveTo(xa, y + 2 + (side ? 0 : 170 * -tilt));
        g.quadraticCurveTo((xa + xb) / 2, y + 10, xb, y + 2 + (side ? 170 * tilt : 0));
        ink(g, 1.5, k % 2 ? rgba(opts.bands ?? band ?? TURM, 0.55) : 'rgba(255,240,210,0.25)');
        y += th;
        k++;
      }
    }
    // cracks
    for (let i = 0; i < 6; i++) {
      const y = r() * BH;
      g.beginPath();
      g.moveTo(side ? BW - 10 : 10, y);
      g.lineTo(side ? BW - 30 - r() * 30 : 30 + r() * 30, y + 14);
      g.lineTo(side ? BW - 40 - r() * 30 : 40 + r() * 30, y + 34);
      ink(g, 2, dark ?? INK);
    }
    if (opts.snow) {
      for (const p of pts) {
        ellipse(g, p[0], p[1] - 4, 26, 8);
        g.fillStyle = '#F6F9FF';
        g.fill();
      }
    }
    g.restore();
    if (opts.trees) {
      for (let i = 1; i < pts.length - 1; i += 2) {
        const p = pts[i];
        if (p) paintTree(g, p[0] + (side ? -8 : 8), p[1], 46, opts.trees, '#5A341C', r, 2);
      }
    }
  }
};

const paintForestTile = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [leaf, dark, trunk] = spec.mid;
  // two great trunks at the sides with branches and canopy clumps
  for (const side of [0, 1]) {
    const x = side ? BW - 40 : 40;
    g.beginPath();
    g.moveTo(x - 34, 0);
    g.bezierCurveTo(x - 20, BH * 0.3, x - 44, BH * 0.7, x - 34, BH);
    g.lineTo(x + 34, BH);
    g.bezierCurveTo(x + 44, BH * 0.7, x + 20, BH * 0.3, x + 34, 0);
    g.closePath();
    g.save();
    fillInk(g, trunk ?? '#6B4A2A', LW);
    g.clip();
    for (let y = 0; y < BH; y += 22) {
      g.beginPath();
      g.moveTo(x - 30, y);
      g.quadraticCurveTo(x, y + 8, x + 30, y);
      ink(g, 1.5, rgba(INK, 0.35));
    }
    g.restore();
  }
  for (let i = 0; i < 7; i++) {
    const side = i % 2;
    const y = (i / 7) * BH + r() * 50;
    const x = side ? BW - 60 - r() * 60 : 60 + r() * 60;
    wrapY(BH, y, 120, (yy) => {
      paintTree(g, x, yy + 60, 130 + r() * 50, i % 3 === 0 ? (dark ?? leaf ?? '#3E7D3A') : (leaf ?? '#3E7D3A'), trunk ?? '#6B4A2A', r, 2.5);
    });
  }
};

const paintWallTile = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [gold, dark, red] = spec.mid;
  for (const side of [0, 1]) {
    const x0 = side ? BW - 90 : 0;
    g.fillStyle = dark ?? '#A87A2A';
    g.fillRect(x0, 0, 90, BH);
    g.beginPath();
    g.rect(x0, -5, 90, BH + 10);
    ink(g, LW);
    for (let y = 0; y < BH; y += 128) {
      // arch with lamp
      const ax = x0 + 45;
      g.beginPath();
      g.moveTo(ax - 26, y + 110);
      g.lineTo(ax - 26, y + 50);
      g.quadraticCurveTo(ax - 26, y + 18, ax, y + 10);
      g.quadraticCurveTo(ax + 26, y + 18, ax + 26, y + 50);
      g.lineTo(ax + 26, y + 110);
      g.closePath();
      fillInk(g, '#2A1418', 2.5);
      circle(g, ax, y + 70, 7);
      g.fillStyle = 'rgba(255,200,90,0.95)';
      g.fill();
      ornament(g, x0, y + 116, 90, 12, gold ?? GOLD, red ?? VERM);
    }
    // round the tower: shadow toward the screen edge, gilt rim toward the gap
    const sh = g.createLinearGradient(side ? BW : 0, 0, side ? BW - 90 : 90, 0);
    sh.addColorStop(0, 'rgba(10,4,20,0.5)');
    sh.addColorStop(1, 'rgba(10,4,20,0)');
    g.fillStyle = sh;
    g.fillRect(x0, 0, 90, BH);
    g.beginPath();
    g.moveTo(side ? BW - 88 : 88, 0);
    g.lineTo(side ? BW - 88 : 88, BH);
    ink(g, 3, rgba(GOLD, 0.6));
  }
  void r;
};

const ornament = (g: Ctx, x: number, y: number, w: number, h: number, a: string, b: string) => {
  g.fillStyle = a;
  g.fillRect(x, y, w, h);
  g.beginPath();
  g.rect(x, y, w, h);
  ink(g, 2);
  for (let i = 0; i < w / h; i++) {
    g.beginPath();
    g.moveTo(x + i * h, y + h);
    g.lineTo(x + i * h + h / 2, y + 2);
    g.lineTo(x + i * h + h, y + h);
    g.fillStyle = b;
    g.fill();
  }
};

const paintSwirlTile = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [, c2, c3] = spec.mid;
  for (let i = 0; i < 10; i++) {
    const x = r() * BW;
    const y = r() * BH;
    const rad = 30 + r() * 60;
    wrapY(BH, y, rad, (yy) => {
      swirl(g, x, yy, rad, 2.2, i % 2 ? 1 : -1);
      ink(g, 5, rgba(c2 ?? '#fff', 0.9));
      swirl(g, x, yy, rad, 2.2, i % 2 ? 1 : -1);
      ink(g, 1.5, rgba(c3 ?? INK, 0.7));
    });
  }
  // long ribbons
  for (let i = 0; i < 6; i++) {
    const y = (i / 6) * BH + 40;
    g.beginPath();
    g.moveTo(-10, y);
    g.bezierCurveTo(BW * 0.3, y - 40, BW * 0.6, y + 40, BW + 10, y);
    ink(g, 6, rgba('#FFFFFF', 0.7));
    g.beginPath();
    g.moveTo(-10, y);
    g.bezierCurveTo(BW * 0.3, y - 40, BW * 0.6, y + 40, BW + 10, y);
    ink(g, 1.5, rgba(c3 ?? INK, 0.5));
  }
};

const paintNearWisps = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [c1, c2] = spec.near;
  for (let i = 0; i < 6; i++) {
    const side = i % 2;
    const w = 120 + r() * 90;
    const h = 34 + r() * 18;
    const x = side ? BW - w * 0.55 : -w * 0.45;
    const y = (i / 6) * BH + r() * 80;
    wrapY(BH, y, h * 1.5, (yy) => paintCloud(g, x, yy, w, h, c1 ?? '#fff', c2 ?? '#eee', rgba(INK, 0.3), 2.5, r, rgba(INK, 0.5)));
  }
};

const paintNearLeaves = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [c1, c2] = spec.near;
  for (let i = 0; i < 10; i++) {
    const side = i % 2;
    const y = (i / 10) * BH + r() * 40;
    const x = side ? BW - 10 - r() * 30 : 10 + r() * 30;
    wrapY(BH, y, 90, (yy) => {
      // hanging vine with leaves
      g.beginPath();
      g.moveTo(x, yy - 80);
      g.quadraticCurveTo(x + (side ? -30 : 30), yy, x, yy + 80);
      ink(g, 3, c2 ?? '#1E4A24');
      for (let k = 0; k < 6; k++) {
        const ly = yy - 70 + k * 28;
        g.save();
        g.translate(x + (side ? -10 : 10) * Math.sin(k), ly);
        g.rotate((k % 2 ? 0.8 : -0.8) + (side ? Math.PI : 0));
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(14, -10, 30, 0);
        g.quadraticCurveTo(14, 10, 0, 0);
        fillInk(g, k % 2 ? (c1 ?? '#2F6A32') : shade(c1 ?? '#2F6A32', 0.2), 2);
        g.restore();
      }
    });
  }
};

/** Foreground boulders hugging the frame edges: rounded, top-lit, mossy, ink-edged. */
const paintNearRocks = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [c1, c2] = spec.near;
  const lit = c1 ?? '#7A4A28';
  const dark = c2 ?? '#5A341C';
  const stone = (x: number, y: number, w: number, h: number) => {
    const path = () => {
      g.beginPath();
      g.moveTo(x - w / 2, y + h * 0.5);
      g.bezierCurveTo(x - w * 0.62, y - h * 0.1, x - w * 0.3, y - h * 0.55, x, y - h * 0.52);
      g.bezierCurveTo(x + w * 0.32, y - h * 0.5, x + w * 0.6, y - h * 0.15, x + w / 2, y + h * 0.5);
      g.closePath();
    };
    path();
    const gr = g.createLinearGradient(x - w * 0.3, y - h * 0.5, x + w * 0.2, y + h * 0.5);
    gr.addColorStop(0, shade(lit, 0.18));
    gr.addColorStop(0.45, lit);
    gr.addColorStop(1, shade(dark, -0.35));
    g.fillStyle = gr;
    g.fill();
    ink(g, 2.5, rgba(INK, 0.55));
    // sunlit crown and a crack or two
    g.save();
    path();
    g.clip();
    g.beginPath();
    g.ellipse(x - w * 0.12, y - h * 0.42, w * 0.32, h * 0.12, -0.15, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,236,200,0.22)';
    g.fill();
    g.beginPath();
    g.moveTo(x + w * (r() * 0.3 - 0.1), y - h * 0.45);
    g.lineTo(x + w * (r() * 0.2), y - h * 0.1);
    g.lineTo(x + w * (r() * 0.3 - 0.05), y + h * 0.2);
    ink(g, 1.5, rgba(INK, 0.35));
    g.restore();
    // moss and grass on top
    g.fillStyle = rgba('#4E7A34', 0.85);
    for (let k = 0; k < 5; k++) {
      const mx = x - w * 0.3 + k * w * 0.14;
      ellipse(g, mx, y - h * 0.5 + Math.abs(k - 2) * h * 0.04, w * 0.07, h * 0.05);
      g.fill();
    }
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const gx = x - w * 0.25 + r() * w * 0.5;
      const gy = y - h * 0.5 + Math.abs(gx - x) * 0.12;
      g.moveTo(gx, gy);
      g.quadraticCurveTo(gx + 3, gy - 8, gx + (r() - 0.5) * 10, gy - 14 - r() * 8);
    }
    ink(g, 1.5, '#3E6A2A');
  };
  for (let i = 0; i < 8; i++) {
    const side = i % 2;
    const y = (i / 8) * BH + r() * 60;
    const w = 70 + r() * 60;
    const h = w * (0.6 + r() * 0.3);
    const x = side ? BW - w * 0.18 : w * 0.18;
    wrapY(BH, y, w, (yy) => {
      stone(x, yy, w, h);
      if (r() < 0.6) stone(x + (side ? -w * 0.45 : w * 0.45), yy + h * 0.3, w * 0.55, h * 0.5);
    });
  }
};

/** Lanka's foreground: lamp chains and swagged silk at the frame edges, softly lit. */
const paintNearLanterns = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [c1, c2] = spec.near;
  const cloth = c2 ?? '#4A1E1E';
  for (let i = 0; i < 6; i++) {
    const side = i % 2;
    const y = (i / 6) * BH + r() * 80;
    const x = side ? BW - 18 - r() * 24 : 18 + r() * 24;
    const len = 90 + r() * 70;
    wrapY(BH, y, len + 60, (yy) => {
      // chain
      g.beginPath();
      for (let k = 0; k < len; k += 8) {
        g.moveTo(x - 2, yy + k);
        g.lineTo(x + 2, yy + k + 5);
      }
      ink(g, 2, rgba(c1 ?? '#2A1418', 0.9));
      // lamp: domed cap, glowing glass, finial
      const ly = yy + len;
      const glow = g.createRadialGradient(x, ly + 14, 2, x, ly + 14, 44);
      glow.addColorStop(0, 'rgba(255,200,90,0.45)');
      glow.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = glow;
      g.fillRect(x - 46, ly - 30, 92, 92);
      g.beginPath();
      g.moveTo(x - 12, ly + 4);
      g.quadraticCurveTo(x, ly - 14, x + 12, ly + 4);
      g.closePath();
      fillInk(g, '#7A5420', 2);
      g.beginPath();
      g.moveTo(x - 11, ly + 4);
      g.lineTo(x + 11, ly + 4);
      g.lineTo(x + 8, ly + 26);
      g.lineTo(x - 8, ly + 26);
      g.closePath();
      fillInk(g, '#FFC860', 2);
      g.beginPath();
      g.moveTo(x, ly + 4);
      g.lineTo(x, ly + 26);
      ink(g, 1.2, rgba('#7A5420', 0.8));
      g.beginPath();
      g.moveTo(x - 9, ly + 26);
      g.lineTo(x, ly + 38);
      g.lineTo(x + 9, ly + 26);
      g.closePath();
      fillInk(g, '#7A5420', 2);
    });
    // a swag of silk between this side's edge and the lamp chain
    const sy = y + 20 + r() * 40;
    wrapY(BH, sy, 80, (yy) => {
      const x0 = side ? BW + 4 : -4;
      const x1 = side ? BW - 120 : 120;
      g.beginPath();
      g.moveTo(x0, yy - 10);
      g.quadraticCurveTo((x0 + x1) / 2, yy + 50, x1, yy - 4);
      g.quadraticCurveTo((x0 + x1) / 2, yy + 26, x0, yy + 12);
      g.closePath();
      const gr = g.createLinearGradient(0, yy - 10, 0, yy + 50);
      gr.addColorStop(0, shade(cloth, 0.25));
      gr.addColorStop(1, shade(cloth, -0.2));
      g.fillStyle = gr;
      g.fill();
      ink(g, 2, rgba(INK, 0.5));
      g.beginPath();
      g.moveTo(x0, yy + 6);
      g.quadraticCurveTo((x0 + x1) / 2, yy + 40, x1, yy);
      ink(g, 1.5, rgba(GOLD, 0.7));
      // tassel
      g.beginPath();
      g.moveTo(x1, yy - 4);
      g.lineTo(x1, yy + 22);
      ink(g, 3, rgba(GOLD, 0.85));
    });
  }
};

const paintStarsTile = (g: Ctx, r: () => number) => {
  for (let i = 0; i < 70; i++) {
    const x = r() * BW;
    const y = r() * BH;
    const s = 1 + r() * 3;
    g.fillStyle = r() < 0.3 ? '#FFE7A0' : '#FFFFFF';
    if (s > 3) {
      g.beginPath();
      g.moveTo(x, y - s * 2);
      g.quadraticCurveTo(x, y, x + s * 2, y);
      g.quadraticCurveTo(x, y, x, y + s * 2);
      g.quadraticCurveTo(x, y, x - s * 2, y);
      g.quadraticCurveTo(x, y, x, y - s * 2);
      g.fill();
    } else {
      circle(g, x, y, s * 0.6);
      g.fill();
    }
  }
};

// ---------------------------------------------------------------- texture generation

export const themeKey = (theme: Theme, layer: string) => `bg_${theme}_${layer}`;

/** Mid/near tile keys for a theme at a given dusty-grade strength. */
export const tileKey = (theme: Theme, layer: 'mid' | 'near', mute = 0) => themeKey(theme, mute > 0 ? `${layer}_m${Math.round(mute * 10)}` : layer);

/** Paint the climbing-wall tiles for a theme (idempotent, ~20–40 ms), optionally muted. */
export const ensureTheme = (scene: Phaser.Scene, theme: Theme, mute = 0) => {
  if (scene.textures.exists(tileKey(theme, 'mid', mute))) return;
  const spec = THEMES[theme];
  const r = rng(theme.length * 977 + theme.charCodeAt(0) * 31);
  // mid: vertical tile
  {
    const { c, g } = makeCanvas(BW, BH);
    switch (theme) {
      case 'forest':
        paintForestTile(g, spec, r);
        break;
      case 'rock':
        paintSideCliffs(g, spec.mid, r, { trees: '#5E7A3A' });
        break;
      case 'shore':
        paintSideCliffs(g, spec.mid, r, { bands: '#C9A97A' });
        break;
      case 'himalaya':
        paintSideCliffs(g, ['#A8B8D0', '#5A6E9A', '#E8EEF6'], r, { snow: true, trees: '#2E5A3E' });
        break;
      case 'lanka':
        paintWallTile(g, spec, r);
        break;
      case 'wind':
        paintSwirlTile(g, spec, r);
        paintCloudTile(g, spec, r, false);
        break;
      case 'storm':
        paintCloudTile(g, spec, r, true);
        break;
      default:
        paintCloudTile(g, spec, r, false);
    }
    muteCanvas(c, mute);
    addTex(scene, tileKey(theme, 'mid', mute), painterly(c, 0, 0.8, 11));
  }
  // near: sides
  {
    const { c, g } = makeCanvas(BW, BH);
    switch (theme) {
      case 'forest':
        paintNearLeaves(g, spec, r);
        break;
      case 'rock':
      case 'shore':
        paintNearRocks(g, spec, r);
        break;
      case 'lanka':
        paintNearLanterns(g, spec, r);
        break;
      default:
        paintNearWisps(g, spec, r);
    }
    muteCanvas(c, mute);
    // the nearest layer sits closer than focus: a touch of lens softness
    addTex(scene, tileKey(theme, 'near', mute), painterly(c, 1.2, 0.8, 13));
  }
  if (!scene.textures.exists('bg_stars')) {
    const { c, g } = makeCanvas(BW, BH);
    paintStarsTile(g, rng(5));
    addTex(scene, 'bg_stars', c);
  }
};

/** Lotus/peacock temple-pillar strip for the letterbox side borders (tiles vertically). */
export const ensureFrame = (scene: Phaser.Scene, theme: Theme) => {
  const key = `frame_${theme}`;
  if (scene.textures.exists(key)) return key;
  const [base, accent, motif] = THEMES[theme].frame;
  const W = 256;
  const H = 512;
  const { c, g } = makeCanvas(W, H);
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  // subtle diamond lattice
  g.globalAlpha = 0.18;
  for (let y = -32; y < H + 32; y += 32) {
    for (let x = 0; x < W + 32; x += 32) {
      g.beginPath();
      g.moveTo(x, y + 16);
      g.lineTo(x + 16, y);
      g.lineTo(x + 32, y + 16);
      g.lineTo(x + 16, y + 32);
      g.closePath();
      ink(g, 1.5, accent);
    }
  }
  g.globalAlpha = 1;
  // central carved pillar band
  const px = W * 0.2;
  const pw = W * 0.6;
  g.fillStyle = mix(base, accent, 0.18);
  g.fillRect(px, 0, pw, H);
  for (const x of [px, px + pw]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    ink(g, 4);
    g.beginPath();
    g.moveTo(x + (x === px ? 8 : -8), 0);
    g.lineTo(x + (x === px ? 8 : -8), H);
    ink(g, 3, accent);
  }
  // zig-zag inner border
  for (const x of [px + 16, px + pw - 16]) {
    g.beginPath();
    for (let y = 0; y <= H; y += 16) g.lineTo(x + ((y / 16) % 2 ? 5 : -5), y);
    ink(g, 2, motif);
  }
  // medallion: lotus (top half) and peacock (bottom half)
  const cx = W / 2;
  const drawMedallion = (cy: number) => {
    circle(g, cx, cy, pw * 0.36);
    fillInk(g, mix(base, '#000', 0.15), 4);
    circle(g, cx, cy, pw * 0.36 - 7);
    ink(g, 2.5, accent);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      circle(g, cx + Math.cos(a) * (pw * 0.36 - 14), cy + Math.sin(a) * (pw * 0.36 - 14), 2.4);
      g.fillStyle = accent;
      g.fill();
    }
  };
  drawMedallion(H * 0.25);
  lotus(g, cx, H * 0.25 + 18, 44, motif, accent, 2.5, 7);
  drawMedallion(H * 0.75);
  paintPeacock(g, cx, H * 0.75 + 4, 30, accent, motif);
  // bead chain between
  for (const cy of [H * 0.5, 0, H]) {
    for (let i = -3; i <= 3; i++) {
      circle(g, cx + i * 12, cy, 4);
      fillInk(g, i % 2 ? accent : motif, 1.5);
    }
  }
  addTex(scene, key, c);
  return key;
};

const paintPeacock = (g: Ctx, x: number, y: number, s: number, gold: string, accent: string) => {
  // fanned tail with eye-spots
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.6;
    const ex = x - s * 0.2 + Math.cos(a) * s * 1.05;
    const ey = y + Math.sin(a) * s * 1.05;
    g.beginPath();
    g.moveTo(x - s * 0.1, y + s * 0.1);
    g.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 - 4, ex, ey);
    ink(g, 2, gold);
    circle(g, ex, ey, s * 0.16);
    fillInk(g, '#2E8A7A', 1.5);
    circle(g, ex, ey, s * 0.07);
    g.fillStyle = gold;
    g.fill();
  }
  // body
  g.beginPath();
  g.moveTo(x - s * 0.3, y + s * 0.3);
  g.quadraticCurveTo(x + s * 0.1, y + s * 0.45, x + s * 0.35, y + s * 0.05);
  g.quadraticCurveTo(x + s * 0.35, y - s * 0.4, x + s * 0.5, y - s * 0.55);
  g.quadraticCurveTo(x + s * 0.62, y - s * 0.58, x + s * 0.66, y - s * 0.45);
  g.lineTo(x + s * 0.8, y - s * 0.42);
  g.lineTo(x + s * 0.62, y - s * 0.36);
  g.quadraticCurveTo(x + s * 0.5, y - s * 0.1, x + s * 0.5, y + s * 0.15);
  g.quadraticCurveTo(x + s * 0.2, y + s * 0.5, x - s * 0.3, y + s * 0.3);
  fillInk(g, '#1F5A8A', 2);
  circle(g, x + s * 0.58, y - s * 0.47, 2);
  g.fillStyle = '#fff';
  g.fill();
  // crest
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(x + s * 0.55, y - s * 0.56);
    g.lineTo(x + s * (0.45 + i * 0.08), y - s * 0.8);
    ink(g, 1.5);
    circle(g, x + s * (0.45 + i * 0.08), y - s * 0.82, 2.5);
    g.fillStyle = accent;
    g.fill();
  }
};
