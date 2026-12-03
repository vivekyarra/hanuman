// Per-theme palettes and painted parallax layers (Pattachitra landscapes).
import type * as Phaser from 'phaser';
import type { Theme } from '../../shared/types';
import { muteCanvas, painterly } from './landscape';
import {
  addTex,
  circle,
  CREAM,
  ellipse,
  GOLD,
  INK,
  lotus,
  makeCanvas,
  mix,
  rgba,
  rng,
  shade,
  TURM,
  VERM,
  type Ctx,
} from './paint';
// world art is painted, not outlined: dark ink becomes faint tonal edges
import { lampGlow, masonry, paintRealTree, tonalFill as fillInk, tonalInk as ink, volCloud, type TreeKind } from './realism';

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

/** Soft volumetric cloud (keeps the old signature; swirl/rim args are ignored). */
export const paintCloud = (g: Ctx, x: number, y: number, w: number, h: number, fill: string, shadeCol: string, swirlCol: string, lw: number, r: () => number, rim?: string) => {
  void swirlCol;
  void lw;
  void rim;
  volCloud(g, x, y - h * 0.3, w, h * 1.3, { light: fill, shadow: shadeCol, lx: 0.4, seed: Math.floor(r() * 1e6), alpha: 0.92 });
};

/** A painted tree: irregular lit foliage clusters on visible limbs (kind by setting). */
export const paintTree = (g: Ctx, x: number, y: number, s: number, leaf: string, trunk: string, r: () => number, lw = LW, kind: TreeKind = 'broad') => {
  void lw;
  paintRealTree(g, x, y, s * 1.25, kind, leaf, trunk, 0.6, r, kind === 'broad' && r() < 0.4 ? rgba(r() < 0.5 ? VERM : TURM, 0.8) : undefined);
};

/** Draw something at y and wrapped at y±H so a vertical tile repeats seamlessly. */
const wrapY = (h: number, y: number, size: number, fn: (yy: number) => void) => {
  fn(y);
  if (y - size < 0) fn(y + h);
  if (y + size > h) fn(y - h);
};

/** Distant cumulus: soft blurred heaps, lit crowns, shadowed bellies — never platform-like. */
const paintCloudTile = (g: Ctx, spec: ThemeSpec, r: () => number, dark: boolean) => {
  const [c1, c2] = spec.mid;
  const top = c1 ?? CREAM;
  const belly = c2 ?? CREAM;
  for (let i = 0; i < 6; i++) {
    const w = 170 + r() * 200;
    const h = 70 + r() * 40;
    const x = r() * (BW + 100) - 100;
    const y = (i / 6) * BH + r() * 80;
    const seed = Math.floor(r() * 1e6);
    const o = { light: top, shadow: belly, lx: 0.5, seed, alpha: 0.88, rim: dark ? 'rgba(230,220,255,0.55)' : undefined };
    wrapY(BH, y, h * 1.8, (yy) => {
      volCloud(g, x, yy, w, h, o);
      if (x + w > BW) volCloud(g, x - BW, yy, w, h, o);
      if (x < 0) volCloud(g, x + BW, yy, w, h, o);
    });
  }
};

const paintSideCliffs = (g: Ctx, cols: string[], r: () => number, opts: { snow?: boolean; trees?: string; bands?: string; kind?: TreeKind }) => {
  const [body, dark, band] = cols;
  const bodyC = body ?? '#8A5226';
  for (const side of [0, 1]) {
    const x0 = side ? BW : 0;
    const pts: [number, number][] = [];
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const y = (i / n) * BH;
      const d = i === 0 || i === n ? 80 : 50 + Math.sin(i * 0.9 + side) * 28 + r() * 46;
      pts.push([side ? BW - d : d, y]);
    }
    const face = () => {
      g.beginPath();
      g.moveTo(x0, 0);
      for (const p of pts) g.lineTo(p[0], p[1]);
      g.lineTo(x0, BH);
      g.closePath();
    };
    face();
    g.save();
    g.fillStyle = bodyC;
    g.fill();
    g.clip();
    // the rock is a rounded mass: deep shadow toward the screen edge, a lit face at the gap
    const shadeW = 170;
    const sh = g.createLinearGradient(x0, 0, side ? BW - shadeW : shadeW, 0);
    sh.addColorStop(0, 'rgba(14,8,26,0.55)');
    sh.addColorStop(0.6, 'rgba(14,8,26,0.12)');
    sh.addColorStop(1, 'rgba(255,240,214,0.1)');
    g.fillStyle = sh;
    g.fillRect(side ? BW - shadeW : 0, 0, shadeW, BH);
    // sedimentary strata: each bed has a lit top, a shadowed overhang below
    const tilt = side ? -0.1 : 0.1;
    let y = 6;
    let k = 0;
    while (y < BH) {
      const th = 18 + r() * 30;
      const tone = (r() - 0.45) * 0.26;
      const xa = side ? BW - 190 : 0;
      const xb = side ? BW : 190;
      const ya = y + (side ? 0 : 190 * -tilt);
      const yb = y + (side ? 190 * tilt : 0);
      g.beginPath();
      g.moveTo(xa, ya);
      g.quadraticCurveTo((xa + xb) / 2, y + 6 + (r() - 0.5) * 8, xb, yb);
      g.lineTo(xb, yb + th);
      g.quadraticCurveTo((xa + xb) / 2, y + th + 6, xa, ya + th);
      g.closePath();
      g.fillStyle = tone > 0 ? `rgba(255,236,200,${tone.toFixed(3)})` : `rgba(26,12,20,${(-tone).toFixed(3)})`;
      g.fill();
      // overhang shadow (soft, a few px tall) and a sunlit lip
      const lipG = g.createLinearGradient(0, y + th - 1, 0, y + th + 7);
      lipG.addColorStop(0, 'rgba(14,8,20,0.35)');
      lipG.addColorStop(1, 'rgba(14,8,20,0)');
      g.fillStyle = lipG;
      g.fillRect(Math.min(xa, xb), y + th - 1 + (side ? 0 : 190 * -tilt * 0.5), 190, 8);
      g.beginPath();
      g.moveTo(xa, ya + 1.5);
      g.quadraticCurveTo((xa + xb) / 2, y + 7.5, xb, yb + 1.5);
      g.strokeStyle = k % 3 === 1 && (opts.bands ?? band) ? rgba(opts.bands ?? band ?? TURM, 0.35) : 'rgba(255,242,214,0.22)';
      g.lineWidth = 1.5;
      g.stroke();
      if (opts.snow && r() < 0.35) {
        // snow lying on the ledge: bright top, blue shadow beneath its lip
        const sw = 40 + r() * 90;
        const sx = side ? BW - 40 - r() * 110 : 40 + r() * 110 - sw / 2;
        const sy = y + 4 + (side ? 0 : 0);
        g.fillStyle = 'rgba(120,140,200,0.3)';
        g.beginPath();
        g.ellipse(sx + sw / 2, sy + 5, sw / 2, 5, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#F4F8FF';
        g.beginPath();
        g.ellipse(sx + sw / 2, sy + 1, sw / 2, 4, 0, Math.PI, 0);
        g.lineTo(sx + sw, sy + 2);
        g.quadraticCurveTo(sx + sw / 2, sy + 6, sx, sy + 2);
        g.fill();
      }
      y += th;
      k++;
    }
    // cracks: dark fissure with a lit lip on the light side
    for (let i = 0; i < 9; i++) {
      let cx = side ? BW - 10 - r() * 100 : 10 + r() * 100;
      let cy = r() * BH;
      const path: [number, number][] = [[cx, cy]];
      for (let j = 0; j < 4; j++) {
        cx += (r() - 0.5) * 22;
        cy += 10 + r() * 18;
        path.push([cx, cy]);
      }
      g.beginPath();
      path.forEach((pp, j) => (j ? g.lineTo(pp[0], pp[1]) : g.moveTo(pp[0], pp[1])));
      g.strokeStyle = rgba(dark ?? INK, 0.55);
      g.lineWidth = 1.6 + r() * 1.2;
      g.stroke();
      g.beginPath();
      path.forEach((pp, j) => (j ? g.lineTo(pp[0] + 1.6, pp[1] - 1) : g.moveTo(pp[0] + 1.6, pp[1] - 1)));
      g.strokeStyle = 'rgba(255,240,214,0.2)';
      g.lineWidth = 1;
      g.stroke();
    }
    // lichen and moss: clustered dabs (pale green-gold), denser on ledges
    for (let i = 0; i < 70; i++) {
      const lx = side ? BW - r() * 150 : r() * 150;
      const ly = r() * BH;
      const lr = 1.5 + r() * 4;
      g.fillStyle = r() < 0.5 ? (opts.snow ? 'rgba(150,170,140,0.35)' : 'rgba(150,170,70,0.38)') : 'rgba(210,200,120,0.3)';
      g.beginPath();
      g.ellipse(lx, ly, lr * 1.6, lr, 0, 0, Math.PI * 2);
      g.fill();
    }
    // the gap-facing rim catches the light (no outline)
    g.beginPath();
    pts.forEach((pp, i) => (i ? g.lineTo(pp[0] + (side ? 3 : -3), pp[1]) : g.moveTo(pp[0] + (side ? 3 : -3), pp[1])));
    g.strokeStyle = opts.snow ? 'rgba(230,240,255,0.45)' : 'rgba(255,236,200,0.35)';
    g.lineWidth = 4;
    g.stroke();
    if (opts.snow) {
      for (const pp of pts) {
        g.fillStyle = 'rgba(110,130,196,0.5)';
        g.beginPath();
        g.ellipse(pp[0], pp[1] + 2, 24, 7, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#F6F9FF';
        g.beginPath();
        g.ellipse(pp[0], pp[1] - 3, 24, 6, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
    // soft contact shadow just outside the face (instead of an ink line)
    g.beginPath();
    pts.forEach((pp, i) => (i ? g.lineTo(pp[0], pp[1]) : g.moveTo(pp[0], pp[1])));
    g.strokeStyle = 'rgba(16,8,20,0.18)';
    g.lineWidth = 3;
    g.stroke();
    if (opts.trees) {
      for (let i = 2; i < pts.length - 1; i += 3) {
        const pp = pts[i];
        if (pp) paintTree(g, pp[0] + (side ? -10 : 10), pp[1] + 4, 44 + r() * 14, opts.trees, '#4A3020', r, 2, opts.kind ?? 'broad');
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
  const [gold, dark] = spec.mid;
  const stone = mix(dark ?? '#A87A2A', '#B8865A', 0.5);
  for (const side of [0, 1]) {
    const TW = 104;
    const x0 = side ? BW - TW : 0;
    masonry(g, x0, 0, TW, BH, stone, { row: 16, lx: side ? -1 : 1, seed: 71 + side, grime: 1.2, edge: false });
    for (let y = 0; y < BH; y += 128) {
      const ax = x0 + TW / 2 + (side ? -6 : 6);
      // carved surround: a stepped frame, lit on its upper-left bevel
      const arch = (ins: number) => {
        g.beginPath();
        g.moveTo(ax - 30 + ins, y + 114);
        g.lineTo(ax - 30 + ins, y + 52);
        g.quadraticCurveTo(ax - 30 + ins, y + 16 + ins, ax, y + 8 + ins);
        g.quadraticCurveTo(ax + 30 - ins, y + 16 + ins, ax + 30 - ins, y + 52);
        g.lineTo(ax + 30 - ins, y + 114);
        g.closePath();
      };
      arch(-4);
      g.fillStyle = shade(stone, 0.14);
      g.fill();
      arch(0);
      g.fillStyle = mix(stone, '#2A1418', 0.35);
      g.fill();
      // the deep recess: dark at the back, warm lamplight spilling from within
      arch(5);
      const deep = g.createLinearGradient(0, y + 12, 0, y + 114);
      deep.addColorStop(0, '#1A0A0E');
      deep.addColorStop(1, '#3A1A12');
      g.fillStyle = deep;
      g.fill();
      g.save();
      arch(5);
      g.clip();
      lampGlow(g, ax, y + 74, 46, '255,170,70', 0.75);
      // inner reveal in shadow on the lit side, lamp catching the far jamb
      g.fillStyle = 'rgba(10,4,8,0.55)';
      g.fillRect(side ? ax + 14 : ax - 26, y, 12, 120);
      g.restore();
      // hanging lamp
      g.fillStyle = '#FFE2A0';
      g.beginPath();
      g.ellipse(ax, y + 74, 5, 7, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(60,30,10,0.7)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(ax, y + 14);
      g.lineTo(ax, y + 67);
      g.stroke();
      // gilt keystone and a carved gold string-course
      g.fillStyle = gold ?? GOLD;
      g.beginPath();
      g.moveTo(ax - 6, y + 4);
      g.lineTo(ax + 6, y + 4);
      g.lineTo(ax + 4, y + 14);
      g.lineTo(ax - 4, y + 14);
      g.closePath();
      g.fill();
      const cy = y + 118;
      const band = g.createLinearGradient(0, cy, 0, cy + 10);
      band.addColorStop(0, shade(gold ?? GOLD, 0.35));
      band.addColorStop(0.5, gold ?? GOLD);
      band.addColorStop(1, mix(gold ?? GOLD, '#3A2010', 0.5));
      g.fillStyle = band;
      g.fillRect(x0, cy, TW, 10);
      g.fillStyle = 'rgba(40,20,10,0.35)';
      for (let xx = x0 + 4; xx < x0 + TW; xx += 10) {
        g.beginPath();
        g.arc(xx, cy + 5, 2.4, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(14,6,10,0.4)';
      g.fillRect(x0, cy + 10, TW, 4);
    }
    // round the tower: shadow toward the screen edge, warm bounce on the gap side
    const sh = g.createLinearGradient(side ? BW : 0, 0, side ? BW - TW : TW, 0);
    sh.addColorStop(0, 'rgba(10,4,20,0.55)');
    sh.addColorStop(0.7, 'rgba(10,4,20,0.05)');
    sh.addColorStop(1, 'rgba(255,190,110,0.12)');
    g.fillStyle = sh;
    g.fillRect(x0, 0, TW, BH);
    g.fillStyle = rgba(gold ?? GOLD, 0.55);
    g.fillRect(side ? BW - TW : TW - 3, 0, 3, BH);
  }
  void r;
};

const paintSwirlTile = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [, c2] = spec.mid;
  // long translucent wind-blown cirrus streaks
  for (let i = 0; i < 9; i++) {
    const y = (i / 9) * BH + r() * 60;
    const amp = 20 + r() * 30;
    wrapY(BH, y, amp + 20, (yy) => {
      g.save();
      g.filter = 'blur(3px)';
      g.beginPath();
      g.moveTo(-10, yy);
      g.bezierCurveTo(BW * 0.3, yy - amp, BW * 0.6, yy + amp, BW + 10, yy);
      g.strokeStyle = rgba(c2 ?? '#FFFFFF', 0.4);
      g.lineWidth = 8 + r() * 10;
      g.stroke();
      g.filter = 'none';
      g.restore();
    });
  }
};

const paintNearWisps = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [c1, c2] = spec.near;
  for (let i = 0; i < 6; i++) {
    const side = i % 2;
    const w = 150 + r() * 100;
    const h = 50 + r() * 26;
    const x = side ? BW - w * 0.55 : -w * 0.45;
    const y = (i / 6) * BH + r() * 80;
    const o = { light: c1 ?? '#FFFFFF', shadow: c2 ?? '#E0E6F0', lx: side ? -0.5 : 0.5, seed: Math.floor(r() * 1e6), alpha: 0.8 };
    wrapY(BH, y, h * 1.8, (yy) => volCloud(g, x, yy, w, h, o));
  }
};

/** Hanging vines and leaf sprays at the frame edges (forest), softly lit. */
const paintNearLeaves = (g: Ctx, spec: ThemeSpec, r: () => number) => {
  const [c1, c2] = spec.near;
  const leaf = c1 ?? '#2F6A32';
  for (let i = 0; i < 10; i++) {
    const side = i % 2;
    const y = (i / 10) * BH + r() * 40;
    const x = side ? BW - 10 - r() * 30 : 10 + r() * 30;
    wrapY(BH, y, 90, (yy) => {
      g.beginPath();
      g.moveTo(x, yy - 80);
      g.quadraticCurveTo(x + (side ? -30 : 30), yy, x, yy + 80);
      g.strokeStyle = c2 ?? '#1E4A24';
      g.lineWidth = 2.5;
      g.stroke();
      for (let k = 0; k < 7; k++) {
        const ly = yy - 70 + k * 24;
        g.save();
        g.translate(x + (side ? -10 : 10) * Math.sin(k), ly);
        g.rotate((k % 2 ? 0.8 : -0.8) + (side ? Math.PI : 0));
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(14, -10, 30, 0);
        g.quadraticCurveTo(14, 10, 0, 0);
        const gr = g.createLinearGradient(0, -8, 0, 8);
        gr.addColorStop(0, shade(leaf, 0.25));
        gr.addColorStop(1, mix(leaf, '#0A1410', 0.4));
        g.fillStyle = gr;
        g.fill();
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
        paintSideCliffs(g, spec.mid, r, { trees: '#5E7A3A', kind: 'broad' });
        break;
      case 'shore':
        paintSideCliffs(g, spec.mid, r, { bands: '#C9A97A', trees: '#4E7A3A', kind: 'palm' });
        break;
      case 'himalaya':
        paintSideCliffs(g, ['#A8B8D0', '#5A6E9A', '#E8EEF6'], r, { snow: true, trees: '#2E5A3E', kind: 'pine' });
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
