// Core procedural textures painted once at boot.
import type * as Phaser from 'phaser';
import {
  addTex,
  circle,
  CREAM,
  ellipse,
  fillInk,
  GOLD,
  glowCanvas,
  ink,
  INK,
  limb,
  lotus,
  lotusMandala,
  makeCanvas,
  paperGrain,
  rgba,
  rng,
  scallopPath,
  shade,
  swirl,
  TURM,
  VERM,
  vignette,
  type Ctx,
} from './paint';
import { masonry } from './realism';

type Painter = (g: Ctx, s: number) => void;

/** Paint a square-ish texture in "unit" space: s px per unit, origin at canvas centre. */
const tex = (scene: Phaser.Scene, key: string, wU: number, hU: number, T: number, paint: Painter) => {
  if (scene.textures.exists(key)) return;
  const { c, g } = makeCanvas(wU * T, hU * T);
  g.translate((wU * T) / 2, (hU * T) / 2);
  paint(g, T);
  addTex(scene, key, c);
};

// ---------------------------------------------------------------- sun

const sunFace = (g: Ctx, s: number, R: number, glowEyes = false) => {
  const lw = s * 0.06;
  // face disc
  const gr = g.createRadialGradient(-R * 0.2, -R * 0.25, R * 0.1, 0, 0, R);
  gr.addColorStop(0, '#FFE58A');
  gr.addColorStop(0.7, '#F6B92E');
  gr.addColorStop(1, '#E8961A');
  circle(g, 0, 0, R);
  fillInk(g, gr, lw * 1.3);
  // inner ring of dots
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    circle(g, Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, R * 0.03);
    g.fillStyle = VERM;
    g.fill();
  }
  // eyes — long Pattachitra fish eyes
  for (const sx of [-1, 1]) {
    const ex = sx * R * 0.34;
    const ey = -R * 0.08;
    g.beginPath();
    g.moveTo(ex - sx * R * 0.24, ey + R * 0.02);
    g.quadraticCurveTo(ex, ey - R * 0.2, ex + sx * R * 0.24, ey - R * 0.02);
    g.quadraticCurveTo(ex, ey + R * 0.13, ex - sx * R * 0.24, ey + R * 0.02);
    g.closePath();
    fillInk(g, '#FFFDF2', lw);
    circle(g, ex + sx * R * 0.02, ey - R * 0.02, R * 0.075);
    g.fillStyle = glowEyes ? VERM : INK;
    g.fill();
    circle(g, ex + sx * R * 0.04, ey - R * 0.05, R * 0.025);
    g.fillStyle = '#fff';
    g.fill();
    // eyeliner wing
    g.beginPath();
    g.moveTo(ex + sx * R * 0.22, ey - R * 0.02);
    g.quadraticCurveTo(ex + sx * R * 0.34, ey - R * 0.06, ex + sx * R * 0.42, ey - R * 0.16);
    ink(g, lw);
    // brow joining into the nose
    g.beginPath();
    g.moveTo(sx * R * 0.04, -R * 0.2);
    g.quadraticCurveTo(ex, -R * 0.42, ex + sx * R * 0.3, -R * 0.24);
    ink(g, lw * 1.2);
    // rosy cheek
    circle(g, ex + sx * R * 0.06, R * 0.2, R * 0.12);
    g.fillStyle = 'rgba(200,52,30,0.3)';
    g.fill();
    // earring
    circle(g, sx * R * 0.93, R * 0.2, R * 0.07);
    fillInk(g, VERM, lw * 0.7);
  }
  // nose
  g.beginPath();
  g.moveTo(0, -R * 0.2);
  g.quadraticCurveTo(-R * 0.03, R * 0.1, -R * 0.08, R * 0.16);
  g.quadraticCurveTo(0, R * 0.22, R * 0.08, R * 0.16);
  ink(g, lw);
  // moustache curls
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, R * 0.26);
    g.quadraticCurveTo(sx * R * 0.2, R * 0.2, sx * R * 0.3, R * 0.3);
    g.quadraticCurveTo(sx * R * 0.36, R * 0.36, sx * R * 0.3, R * 0.38);
    ink(g, lw * 1.1);
  }
  // smiling lips
  g.beginPath();
  g.moveTo(-R * 0.16, R * 0.42);
  g.quadraticCurveTo(0, R * 0.58, R * 0.16, R * 0.42);
  g.quadraticCurveTo(0, R * 0.47, -R * 0.16, R * 0.42);
  fillInk(g, VERM, lw * 0.8);
  // tilak
  g.beginPath();
  g.moveTo(-R * 0.07, -R * 0.68);
  g.quadraticCurveTo(0, -R * 0.3, R * 0.07, -R * 0.68);
  ink(g, lw * 1.3, VERM);
  circle(g, 0, -R * 0.36, R * 0.035);
  g.fillStyle = '#fff';
  g.fill();
};

const sunRays = (g: Ctx, s: number, R: number) => {
  const lw = s * 0.06;
  const n = 16;
  // long flame rays
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(R * 0.95, -R * 0.14);
    g.bezierCurveTo(R * 1.3, -R * 0.22, R * 1.45, R * 0.12, R * 1.75, 0);
    g.bezierCurveTo(R * 1.45, R * 0.02, R * 1.3, R * 0.24, R * 0.95, R * 0.14);
    g.closePath();
    fillInk(g, VERM, lw);
    g.beginPath();
    g.moveTo(R * 1.0, -R * 0.06);
    g.quadraticCurveTo(R * 1.3, -R * 0.04, R * 1.5, 0.0);
    g.quadraticCurveTo(R * 1.3, R * 0.06, R * 1.0, R * 0.06);
    g.fillStyle = TURM;
    g.fill();
    g.restore();
    // short petal rays between
    g.save();
    g.rotate(a + Math.PI / n);
    g.beginPath();
    g.moveTo(R * 0.95, -R * 0.12);
    g.quadraticCurveTo(R * 1.38, 0, R * 0.95, R * 0.12);
    g.closePath();
    fillInk(g, GOLD, lw);
    circle(g, R * 1.12, 0, R * 0.035);
    g.fillStyle = VERM;
    g.fill();
    g.restore();
  }
  // gold ring with dot border
  circle(g, 0, 0, R * 1.02);
  fillInk(g, GOLD, lw * 1.2);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    circle(g, Math.cos(a) * R * 1.0, Math.sin(a) * R * 1.0, R * 0.022);
    g.fillStyle = INK;
    g.fill();
  }
};

// ---------------------------------------------------------------- small pieces

const flame = (g: Ctx, s: number, w: number, h: number, wob: number, lw: number) => {
  const layer = (sc: number, col: string, withInk: boolean) => {
    g.beginPath();
    g.moveTo(0, h * 0.45 * s);
    g.bezierCurveTo(-w * sc * s, h * 0.4 * s, -w * sc * 0.9 * s, -h * 0.05 * s, (wob * 0.4 - 0.05) * s, -h * 0.5 * sc * s);
    g.bezierCurveTo(w * 0.2 * sc * s, -h * 0.15 * s, w * sc * 1.05 * s, h * 0.05 * s, 0, h * 0.45 * s);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    if (withInk) ink(g, lw);
  };
  layer(1, VERM, true);
  layer(0.68, TURM, false);
  layer(0.36, '#FFF2C0', false);
};

const crow = (g: Ctx, s: number, wing: number) => {
  const lw = s * 0.05;
  // tail
  g.beginPath();
  g.moveTo(-0.25 * s, 0);
  g.lineTo(-0.62 * s, -0.1 * s);
  g.lineTo(-0.6 * s, 0.06 * s);
  g.lineTo(-0.64 * s, 0.18 * s);
  g.closePath();
  fillInk(g, '#1A1E3A', lw);
  // back wing
  const wingPath = (yOff: number, col: string) => {
    g.beginPath();
    g.moveTo(-0.1 * s, -0.02 * s);
    g.quadraticCurveTo(-0.05 * s, (-0.5 * wing + yOff) * s, 0.25 * s, (-0.62 * wing + yOff) * s);
    g.quadraticCurveTo(0.15 * s, (-0.2 * wing + yOff) * s, 0.15 * s, 0.02 * s);
    g.closePath();
    fillInk(g, col, lw);
  };
  wingPath(0.05, '#262B50');
  // body
  ellipse(g, 0, 0.02 * s, 0.32 * s, 0.17 * s, -0.1);
  fillInk(g, '#20254A', lw);
  // belly pattern: scallops
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.arc((-0.15 + i * 0.09) * s, 0.08 * s, 0.045 * s, 0, Math.PI);
    ink(g, lw * 0.5, '#6F7FC0');
  }
  // head
  circle(g, 0.3 * s, -0.08 * s, 0.14 * s);
  fillInk(g, '#20254A', lw);
  g.beginPath();
  g.moveTo(0.4 * s, -0.1 * s);
  g.lineTo(0.62 * s, -0.04 * s);
  g.lineTo(0.4 * s, 0.0);
  g.closePath();
  fillInk(g, TURM, lw * 0.8);
  circle(g, 0.33 * s, -0.11 * s, 0.045 * s);
  fillInk(g, '#FFD66A', lw * 0.4);
  circle(g, 0.34 * s, -0.11 * s, 0.018 * s);
  g.fillStyle = INK;
  g.fill();
  // front wing with feather pattern
  g.beginPath();
  g.moveTo(-0.05 * s, 0.0);
  g.quadraticCurveTo(0.05 * s, -0.55 * wing * s, 0.32 * s, -0.66 * wing * s);
  g.quadraticCurveTo(0.22 * s, -0.22 * wing * s, 0.2 * s, 0.04 * s);
  g.closePath();
  g.save();
  fillInk(g, '#2E3462', lw);
  g.clip();
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.moveTo((0.02 + k * 0.05) * s, 0.04 * s);
    g.lineTo((0.12 + k * 0.05) * s, -0.6 * wing * s);
    ink(g, lw * 0.4, '#8E97BF');
  }
  g.restore();
};

const guard = (g: Ctx, s: number, step: number) => {
  const lw = s * 0.045;
  const skin = '#3E7A7A';
  // spear
  limb(g, [[0.32 * s, 0.5 * s], [0.38 * s, -0.95 * s]], 0.04 * s, '#8A5A2A', lw * 0.8);
  g.beginPath();
  g.moveTo(0.38 * s, -1.2 * s);
  g.lineTo(0.3 * s, -0.95 * s);
  g.lineTo(0.46 * s, -0.95 * s);
  g.closePath();
  fillInk(g, '#C8C0B0', lw * 0.7);
  // legs
  limb(g, [[-0.08 * s, 0.05 * s], [(-0.1 - step * 0.08) * s, 0.5 * s]], 0.12 * s, shade(skin, -0.2), lw);
  limb(g, [[0.08 * s, 0.05 * s], [(0.1 + step * 0.08) * s, 0.5 * s]], 0.12 * s, skin, lw);
  // body
  g.beginPath();
  g.roundRect(-0.22 * s, -0.4 * s, 0.44 * s, 0.5 * s, 0.1 * s);
  fillInk(g, skin, lw);
  // striped dhoti
  g.beginPath();
  g.rect(-0.24 * s, -0.02 * s, 0.48 * s, 0.22 * s);
  g.save();
  fillInk(g, VERM, lw);
  g.clip();
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(i * 0.08 * s, -0.02 * s);
    g.lineTo(i * 0.08 * s + 0.06 * s, 0.2 * s);
    ink(g, lw * 0.8, TURM);
  }
  g.restore();
  // arm holding spear
  limb(g, [[0.15 * s, -0.3 * s], [0.32 * s, -0.1 * s]], 0.1 * s, skin, lw);
  // head with horns, fangs, red eyes
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.moveTo(sx * 0.1 * s, -0.66 * s);
    g.quadraticCurveTo(sx * 0.24 * s, -0.8 * s, sx * 0.2 * s, -0.92 * s);
    g.quadraticCurveTo(sx * 0.14 * s, -0.78 * s, sx * 0.04 * s, -0.7 * s);
    fillInk(g, CREAM, lw * 0.7);
  }
  circle(g, 0, -0.56 * s, 0.2 * s);
  fillInk(g, skin, lw);
  for (const sx of [-1, 1]) {
    ellipse(g, sx * 0.08 * s, -0.6 * s, 0.06 * s, 0.035 * s);
    fillInk(g, '#FFE070', lw * 0.6);
    circle(g, sx * 0.08 * s, -0.6 * s, 0.022 * s);
    g.fillStyle = VERM;
    g.fill();
    g.beginPath();
    g.moveTo(sx * 0.06 * s, -0.46 * s);
    g.lineTo(sx * 0.05 * s, -0.4 * s);
    g.lineTo(sx * 0.03 * s, -0.46 * s);
    fillInk(g, '#fff', lw * 0.4);
  }
  g.beginPath();
  g.moveTo(-0.1 * s, -0.47 * s);
  g.quadraticCurveTo(0, -0.43 * s, 0.1 * s, -0.47 * s);
  ink(g, lw * 0.7);
  // crown band
  g.beginPath();
  g.moveTo(-0.18 * s, -0.68 * s);
  g.lineTo(0.18 * s, -0.68 * s);
  ink(g, lw * 2, INK);
  g.beginPath();
  g.moveTo(-0.18 * s, -0.68 * s);
  g.lineTo(0.18 * s, -0.68 * s);
  ink(g, lw, GOLD);
};

const boulder = (g: Ctx, s: number) => {
  const lw = s * 0.05;
  const r = rng(9);
  g.beginPath();
  const n = 11;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = (0.5 + r() * 0.06) * s;
    if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath();
  g.save();
  fillInk(g, '#8A6A50', lw);
  g.clip();
  ellipse(g, -0.12 * s, -0.15 * s, 0.3 * s, 0.22 * s);
  g.fillStyle = '#A88A6A';
  g.fill();
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo((r() - 0.5) * s * 0.8, (r() - 0.5) * s * 0.8);
    g.lineTo((r() - 0.5) * s * 0.8, (r() - 0.5) * s * 0.8);
    ink(g, lw * 0.6);
  }
  for (let i = 0; i < 5; i++) {
    circle(g, (r() - 0.5) * s * 0.7, (0.1 + r() * 0.3) * s, 0.05 * s);
    g.fillStyle = '#5E7A3A';
    g.fill();
  }
  g.restore();
};

/** Indra seated on Airavata, the white elephant (invader / storm horizon figure). */
const indra = (g: Ctx, s: number) => {
  const lw = s * 0.05;
  const el = '#F4F1EA';
  // legs
  for (const lx of [-0.75, -0.4, 0.35, 0.7]) {
    g.beginPath();
    g.roundRect((lx - 0.13) * s, 0.15 * s, 0.26 * s, 0.75 * s, 0.08 * s);
    fillInk(g, lx < 0 && lx > -0.5 ? shade(el, -0.12) : el, lw);
    for (let k = 0; k < 3; k++) {
      circle(g, (lx - 0.07 + k * 0.07) * s, 0.86 * s, 0.03 * s);
      g.fillStyle = INK;
      g.fill();
    }
  }
  // body
  ellipse(g, 0, 0.05 * s, 1.0 * s, 0.5 * s);
  fillInk(g, el, lw);
  // caparison: red cloth with gold border & dots
  g.beginPath();
  g.moveTo(-0.6 * s, -0.4 * s);
  g.quadraticCurveTo(0, -0.5 * s, 0.55 * s, -0.4 * s);
  g.lineTo(0.5 * s, 0.32 * s);
  g.quadraticCurveTo(0, 0.42 * s, -0.55 * s, 0.32 * s);
  g.closePath();
  g.save();
  fillInk(g, VERM, lw);
  g.clip();
  for (let x = -0.5; x < 0.5; x += 0.15) {
    for (let y = -0.35; y < 0.3; y += 0.15) {
      circle(g, x * s, y * s, 0.03 * s);
      g.fillStyle = TURM;
      g.fill();
    }
  }
  g.restore();
  g.beginPath();
  g.moveTo(-0.55 * s, 0.32 * s);
  g.quadraticCurveTo(0, 0.42 * s, 0.5 * s, 0.32 * s);
  ink(g, lw * 2.2, INK);
  ink(g, lw * 1.2, GOLD);
  // head + trunk + tusk + ear
  circle(g, 0.95 * s, -0.12 * s, 0.38 * s);
  fillInk(g, el, lw);
  g.beginPath();
  g.moveTo(1.2 * s, 0.0);
  g.bezierCurveTo(1.35 * s, 0.4 * s, 1.15 * s, 0.75 * s, 1.35 * s, 0.85 * s);
  g.lineTo(1.25 * s, 0.9 * s);
  g.bezierCurveTo(1.0 * s, 0.75 * s, 1.15 * s, 0.4 * s, 1.0 * s, 0.15 * s);
  fillInk(g, el, lw);
  g.beginPath();
  g.moveTo(1.08 * s, 0.12 * s);
  g.quadraticCurveTo(1.4 * s, 0.22 * s, 1.5 * s, 0.0);
  ink(g, lw * 2.4, INK);
  ink(g, lw * 1.2, CREAM);
  ellipse(g, 0.75 * s, -0.05 * s, 0.2 * s, 0.3 * s, 0.2);
  fillInk(g, shade(el, -0.08), lw);
  circle(g, 1.05 * s, -0.2 * s, 0.05 * s);
  g.fillStyle = INK;
  g.fill();
  // head ornament
  g.beginPath();
  g.moveTo(0.75 * s, -0.42 * s);
  g.quadraticCurveTo(1.0 * s, -0.6 * s, 1.2 * s, -0.4 * s);
  ink(g, lw * 2.4, INK);
  ink(g, lw * 1.3, GOLD);
  // Indra: seated figure with crown and vajra
  ellipse(g, -0.05 * s, -0.62 * s, 0.24 * s, 0.24 * s);
  fillInk(g, '#5A7AC8', lw);
  circle(g, -0.02 * s, -1.02 * s, 0.17 * s);
  fillInk(g, '#6E8ED8', lw);
  for (const sx of [-1, 1]) {
    ellipse(g, (0.0 + sx * 0.06) * s, -1.03 * s, 0.045 * s, 0.025 * s);
    fillInk(g, '#FFF6C0', lw * 0.5);
  }
  g.beginPath();
  g.moveTo(-0.17 * s, -1.12 * s);
  g.lineTo(-0.12 * s, -1.42 * s);
  g.lineTo(-0.02 * s, -1.3 * s);
  g.lineTo(0.08 * s, -1.45 * s);
  g.lineTo(0.14 * s, -1.12 * s);
  g.closePath();
  fillInk(g, GOLD, lw * 0.8);
  // arm raising vajra
  limb(g, [[0.12 * s, -0.75 * s], [0.32 * s, -0.95 * s], [0.38 * s, -1.2 * s]], 0.08 * s, '#6E8ED8', lw);
  g.beginPath();
  g.moveTo(0.38 * s, -1.55 * s);
  g.lineTo(0.3 * s, -1.38 * s);
  g.lineTo(0.38 * s, -1.25 * s);
  g.lineTo(0.46 * s, -1.38 * s);
  g.closePath();
  fillInk(g, '#FFD66A', lw * 0.7);
  g.beginPath();
  g.moveTo(0.38 * s, -1.0 * s);
  g.lineTo(0.3 * s, -1.12 * s);
  g.lineTo(0.38 * s, -1.25 * s);
  g.lineTo(0.46 * s, -1.12 * s);
  g.closePath();
  fillInk(g, '#FFD66A', lw * 0.7);
};

const stormSpirit = (g: Ctx, s: number) => {
  const lw = s * 0.05;
  const r = rng(3);
  scallopPath(g, -1.2 * s, -0.55 * s, 2.4 * s, 1.1 * s, 5, 4, 1, 0.6);
  g.save();
  fillInk(g, '#2E3660', lw);
  g.clip();
  for (let i = 0; i < 6; i++) {
    swirl(g, (r() - 0.5) * 2 * s, (r() - 0.3) * 0.8 * s, 0.18 * s, 1.6, i % 2 ? 1 : -1);
    ink(g, lw * 0.6, '#6F7FC0');
  }
  g.restore();
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.moveTo(sx * 0.55 * s, -0.05 * s);
    g.quadraticCurveTo(sx * 0.32 * s, -0.24 * s, sx * 0.12 * s, -0.08 * s);
    g.quadraticCurveTo(sx * 0.32 * s, 0.05 * s, sx * 0.55 * s, -0.05 * s);
    fillInk(g, '#FFD66A', lw * 0.8);
    circle(g, sx * 0.32 * s, -0.08 * s, 0.05 * s);
    g.fillStyle = VERM;
    g.fill();
    g.beginPath();
    g.moveTo(sx * 0.62 * s, -0.28 * s);
    g.lineTo(sx * 0.1 * s, -0.18 * s);
    ink(g, lw * 1.4);
  }
  g.beginPath();
  g.moveTo(-0.3 * s, 0.25 * s);
  g.quadraticCurveTo(0, 0.12 * s, 0.3 * s, 0.25 * s);
  ink(g, lw * 1.2);
};

const motePaint = (kind: string): Painter => (g, s) => {
  const lw = s * 0.045;
  switch (kind) {
    case 'ornament': {
      circle(g, 0, 0, s * 0.2);
      fillInk(g, GOLD, lw);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        circle(g, Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2, s * 0.05);
        fillInk(g, i % 2 ? VERM : '#3E9A7A', lw * 0.5);
      }
      circle(g, 0, 0, s * 0.08);
      fillInk(g, VERM, lw * 0.6);
      break;
    }
    case 'herb': {
      for (let i = 0; i < 5; i++) {
        g.save();
        g.rotate(-Math.PI / 2 + (i - 2) * 0.5);
        g.beginPath();
        g.moveTo(0, s * 0.05);
        g.quadraticCurveTo(s * 0.12, -s * 0.12, 0, -s * 0.3);
        g.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, s * 0.05);
        g.restore();
        fillInk(g, i % 2 ? '#7AD06A' : '#4EAA4A', lw * 0.7);
      }
      circle(g, 0, 0, s * 0.06);
      fillInk(g, '#FFF6A0', lw * 0.5);
      break;
    }
    case 'lotus':
      lotus(g, 0, s * 0.1, s * 0.3, '#F2A0B8', TURM, lw * 0.7, 5);
      break;
    case 'ember':
      flame(g, s, 0.16, 0.5, 0.05, lw * 0.8);
      break;
    default: {
      // sun-mote: a tiny folk sun
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.save();
        g.rotate(a);
        g.beginPath();
        g.moveTo(s * 0.15, -s * 0.05);
        g.lineTo(s * (i % 2 ? 0.26 : 0.32), 0);
        g.lineTo(s * 0.15, s * 0.05);
        g.closePath();
        fillInk(g, i % 2 ? TURM : VERM, lw * 0.6);
        g.restore();
      }
      circle(g, 0, 0, s * 0.17);
      fillInk(g, '#FFD24A', lw);
      circle(g, -s * 0.05, -s * 0.05, s * 0.06);
      g.fillStyle = '#FFF6C8';
      g.fill();
    }
  }
};

const shrine = (g: Ctx, s: number) => {
  // a small weathered stone shrine; origin at canvas centre, base at +0.9 s, lit from the left
  const lw = s * 0.035;
  const by = 0.9 * s;
  const edge = rgba(INK, 0.55);
  const shadeX = (x0: number, x1: number, a = 0.4) => {
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, 'rgba(255,240,214,0.22)');
    gr.addColorStop(0.45, 'rgba(0,0,0,0)');
    gr.addColorStop(1, `rgba(20,10,16,${a})`);
    return gr;
  };
  // contact shadow
  g.save();
  g.filter = `blur(${(s * 0.05).toFixed(1)}px)`;
  g.fillStyle = 'rgba(10,6,12,0.35)';
  g.beginPath();
  g.ellipse(0.06 * s, by, 0.7 * s, 0.07 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.filter = 'none';
  g.restore();
  // plinth steps
  for (const [w, y0, col] of [[1.24, 0.12, '#A8906A'], [1.04, 0.24, '#BCA47C']] as const) {
    g.beginPath();
    g.rect((-w / 2) * s, by - y0 * s, w * s, 0.12 * s);
    g.fillStyle = col;
    g.fill();
    g.fillStyle = shadeX((-w / 2) * s, (w / 2) * s);
    g.fill();
    g.fillStyle = 'rgba(255,240,214,0.35)';
    g.fillRect((-w / 2) * s, by - y0 * s, w * s, 0.018 * s);
    ink(g, lw, edge);
  }
  // body: coursed stone
  masonry(g, -0.42 * s, by - 0.78 * s, 0.84 * s, 0.54 * s, '#C8B088', { row: 0.11 * s, lx: -1, grime: 1.4, moss: true, ao: 0.35, edge: true, seed: 5 });
  g.beginPath();
  g.rect(-0.42 * s, by - 0.78 * s, 0.84 * s, 0.54 * s);
  ink(g, lw, edge);
  // shikhara: curved, ribbed courses lit on the left, shadowed right
  const tower = () => {
    g.beginPath();
    g.moveTo(-0.46 * s, by - 0.78 * s);
    g.bezierCurveTo(-0.46 * s, by - 1.2 * s, -0.2 * s, by - 1.5 * s, 0, by - 1.56 * s);
    g.bezierCurveTo(0.2 * s, by - 1.5 * s, 0.46 * s, by - 1.2 * s, 0.46 * s, by - 0.78 * s);
    g.closePath();
  };
  tower();
  g.save();
  g.fillStyle = '#D2BA92';
  g.fill();
  g.clip();
  for (let k = 0; k < 7; k++) {
    const yk = by - (0.78 + k * 0.115) * s;
    g.beginPath();
    g.moveTo(-0.5 * s, yk);
    g.quadraticCurveTo(0, yk + 0.04 * s, 0.5 * s, yk);
    g.lineTo(0.5 * s, yk - 0.03 * s);
    g.quadraticCurveTo(0, yk + 0.01 * s, -0.5 * s, yk - 0.03 * s);
    g.closePath();
    g.fillStyle = 'rgba(30,16,16,0.28)';
    g.fill();
    g.fillStyle = 'rgba(255,240,214,0.3)';
    g.fillRect(-0.5 * s, yk - 0.035 * s, s, 0.008 * s);
  }
  // vertical rathas (offsets) catching light
  for (const x of [-0.24, -0.08, 0.08, 0.24]) {
    g.fillStyle = x < 0 ? 'rgba(255,240,214,0.16)' : 'rgba(20,10,16,0.18)';
    g.fillRect((x - 0.03) * s, by - 1.6 * s, 0.03 * s, 0.85 * s);
  }
  g.fillStyle = shadeX(-0.46 * s, 0.46 * s, 0.5);
  g.fillRect(-0.5 * s, by - 1.6 * s, s, 0.85 * s);
  // lichen and streaks
  for (let k = 0; k < 10; k++) {
    const x = (Math.sin(k * 7.3) * 0.36) * s;
    const y = by - (0.85 + Math.abs(Math.cos(k * 3.1)) * 0.55) * s;
    g.fillStyle = k % 2 ? 'rgba(120,140,70,0.35)' : 'rgba(40,24,20,0.18)';
    g.beginPath();
    g.ellipse(x, y, 0.035 * s, 0.02 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  tower();
  ink(g, lw, edge);
  // amalaka + kalash in weathered gold
  ellipse(g, 0, by - 1.58 * s, 0.14 * s, 0.06 * s);
  const gg = g.createLinearGradient(-0.14 * s, 0, 0.14 * s, 0);
  gg.addColorStop(0, '#F4D27A');
  gg.addColorStop(1, '#8A6224');
  g.fillStyle = gg;
  g.fill();
  ink(g, lw * 0.6, edge);
  circle(g, 0, by - 1.68 * s, 0.06 * s);
  g.fillStyle = gg;
  g.fill();
  ink(g, lw * 0.6, edge);
  // flag
  g.beginPath();
  g.moveTo(0, by - 1.72 * s);
  g.lineTo(0, by - 2.0 * s);
  ink(g, lw * 0.8, '#3A2414');
  g.beginPath();
  g.moveTo(0, by - 2.0 * s);
  g.quadraticCurveTo(0.2 * s, by - 1.98 * s, 0.34 * s, by - 1.9 * s);
  g.lineTo(0, by - 1.84 * s);
  g.closePath();
  g.fillStyle = VERM;
  g.fill();
  // doorway: deep recess with warm lamplight spilling out
  const door = () => {
    g.beginPath();
    g.moveTo(-0.17 * s, by - 0.24 * s);
    g.lineTo(-0.17 * s, by - 0.56 * s);
    g.quadraticCurveTo(0, by - 0.74 * s, 0.17 * s, by - 0.56 * s);
    g.lineTo(0.17 * s, by - 0.24 * s);
    g.closePath();
  };
  door();
  const dg = g.createLinearGradient(0, by - 0.7 * s, 0, by - 0.24 * s);
  dg.addColorStop(0, '#1A0C08');
  dg.addColorStop(1, '#4A2410');
  g.fillStyle = dg;
  g.fill();
  g.save();
  door();
  g.clip();
  const lg = g.createRadialGradient(0, by - 0.32 * s, 0, 0, by - 0.32 * s, 0.3 * s);
  lg.addColorStop(0, 'rgba(255,190,90,0.85)');
  lg.addColorStop(1, 'rgba(255,140,40,0)');
  g.fillStyle = lg;
  g.fillRect(-0.2 * s, by - 0.75 * s, 0.4 * s, 0.52 * s);
  g.restore();
  // lamplight spilling onto the step
  const sp = g.createRadialGradient(0, by - 0.24 * s, 0, 0, by - 0.24 * s, 0.35 * s);
  sp.addColorStop(0, 'rgba(255,190,100,0.35)');
  sp.addColorStop(1, 'rgba(255,190,100,0)');
  g.fillStyle = sp;
  g.fillRect(-0.4 * s, by - 0.3 * s, 0.8 * s, 0.2 * s);
  // diya in the doorway
  g.beginPath();
  g.moveTo(-0.1 * s, by - 0.3 * s);
  g.quadraticCurveTo(0, by - 0.22 * s, 0.1 * s, by - 0.3 * s);
  g.closePath();
  g.fillStyle = '#B8742A';
  g.fill();
};

const seal = (power: 'grow' | 'shrink', dull: boolean): Painter => (g, s) => {
  const lw = s * 0.05;
  const R = 0.62 * s;
  const gold = dull ? '#9A948A' : GOLD;
  const red = dull ? '#7A746A' : VERM;
  if (power === 'grow') {
    for (let i = 0; i < 16; i++) {
      g.save();
      g.rotate((i / 16) * Math.PI * 2);
      g.beginPath();
      g.moveTo(R * 0.7, -R * 0.12);
      g.lineTo(R * (i % 2 ? 0.98 : 1.08), 0);
      g.lineTo(R * 0.7, R * 0.12);
      g.closePath();
      fillInk(g, i % 2 ? (dull ? '#A8A296' : TURM) : red, lw);
      g.restore();
    }
    circle(g, 0, 0, R * 0.72);
    fillInk(g, gold, lw);
    circle(g, 0, 0, R * 0.6);
    ink(g, lw * 0.6);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      circle(g, Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, R * 0.025);
      g.fillStyle = INK;
      g.fill();
    }
    g.save();
    g.scale(0.5, 0.5);
    sunFace(g, s, R * 1.1);
    g.restore();
  } else {
    lotusMandala(
      g,
      0,
      0,
      R,
      [
        { n: 12, r0: 0.45, r1: 1.05, fill: dull ? '#8A92A0' : '#3A6AC8' },
        { n: 8, r0: 0.3, r1: 0.78, fill: dull ? '#A8AEB8' : '#7FA6E8', off: 0.2 },
        { n: 6, r0: 0.15, r1: 0.5, fill: dull ? '#C8CCD2' : '#C8DAF6' },
      ],
      lw,
    );
    circle(g, 0, 0, R * 0.18);
    fillInk(g, dull ? '#A8A296' : TURM, lw);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      circle(g, Math.cos(a) * R * 0.1, Math.sin(a) * R * 0.1, R * 0.025);
      g.fillStyle = INK;
      g.fill();
    }
  }
  if (dull) {
    const r = rng(power === 'grow' ? 4 : 8);
    for (let k = 0; k < 3; k++) {
      let x = (r() - 0.5) * R * 0.4;
      let y = (r() - 0.5) * R * 0.4;
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 0; i < 4; i++) {
        x += (r() - 0.5) * R * 0.6;
        y += (r() - 0.5) * R * 0.6;
        g.lineTo(x, y);
      }
      ink(g, lw * 1.2);
    }
  }
};

const sealRing = (g: Ctx, s: number) => {
  const R = 0.78 * s;
  const lw = s * 0.035;
  circle(g, 0, 0, R);
  ink(g, lw * 2.2, INK);
  ink(g, lw, GOLD);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(R - 0.05 * s, 0);
    g.lineTo(R + 0.08 * s, -0.04 * s);
    g.lineTo(R + 0.14 * s, 0);
    g.lineTo(R + 0.08 * s, 0.04 * s);
    g.closePath();
    fillInk(g, '#FFF2C0', lw * 0.7);
    g.restore();
  }
};

const gate = (g: Ctx, s: number) => {
  // torana: two pillars + curved lintel, origin centre, size 4 x 3.4 units
  const lw = s * 0.06;
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.rect(sx * 1.55 * s - 0.18 * s, -1.0 * s, 0.36 * s, 2.6 * s);
    g.save();
    fillInk(g, '#C8341E', lw);
    g.clip();
    for (let y = -1.0; y < 1.6; y += 0.22) {
      g.beginPath();
      g.moveTo(sx * 1.55 * s - 0.2 * s, y * s);
      g.lineTo(sx * 1.55 * s + 0.2 * s, (y + 0.1) * s);
      ink(g, lw * 0.6, TURM);
    }
    g.restore();
    lotus(g, sx * 1.55 * s, -1.0 * s, 0.4 * s, '#F2A0B8', TURM, lw * 0.6, 5);
  }
  for (const [y, h] of [[-1.45, 0.3], [-1.0, 0.18]] as const) {
    g.beginPath();
    g.moveTo(-1.95 * s, y * s);
    g.quadraticCurveTo(0, (y - 0.35) * s, 1.95 * s, y * s);
    g.lineTo(1.95 * s, (y + h) * s);
    g.quadraticCurveTo(0, (y - 0.35 + h) * s, -1.95 * s, (y + h) * s);
    g.closePath();
    fillInk(g, GOLD, lw);
  }
  for (let i = -6; i <= 6; i++) {
    circle(g, i * 0.28 * s, (-1.4 + Math.abs(i) * Math.abs(i) * 0.008 - 0.3) * s, 0.05 * s);
    g.fillStyle = VERM;
    g.fill();
  }
  circle(g, 0, -1.95 * s, 0.25 * s);
  fillInk(g, '#FFD66A', lw);
};

const bolt = (seed: number): Painter => (g, s) => {
  // jagged vertical bolt filling a 1.6 x 10 unit box, white core + gold edge
  const r = rng(seed);
  const pts: [number, number][] = [];
  let x = 0;
  for (let y = -5 * s; y <= 5 * s; y += 0.45 * s) {
    pts.push([x, y]);
    x = Math.max(-0.55 * s, Math.min(0.55 * s, x + (r() - 0.5) * 0.7 * s));
  }
  const path = () => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  };
  path();
  ink(g, 0.22 * s, rgba('#FFB030', 0.55));
  path();
  ink(g, 0.12 * s, INK);
  path();
  ink(g, 0.08 * s, '#FFE27A');
  path();
  ink(g, 0.035 * s, '#FFFFFF');
  // forks
  for (let k = 0; k < 4; k++) {
    const p = pts[2 + Math.floor(r() * (pts.length - 4))];
    if (!p) continue;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(p[0] + (r() - 0.5) * 0.9 * s, p[1] + 0.4 * s);
    g.lineTo(p[0] + (r() - 0.5) * 1.1 * s, p[1] + 0.8 * s);
    ink(g, 0.06 * s, INK);
    ink(g, 0.03 * s, '#FFF6C0');
  }
};

const handPaint: Painter = (g, s) => {
  const lw = s * 0.05;
  // pointing hand (index finger up), mehndi dots
  g.beginPath();
  g.moveTo(-0.22 * s, 0.45 * s);
  g.lineTo(-0.26 * s, 0.05 * s);
  g.quadraticCurveTo(-0.28 * s, -0.08 * s, -0.16 * s, -0.08 * s);
  g.lineTo(-0.08 * s, -0.08 * s);
  g.lineTo(-0.08 * s, -0.48 * s);
  g.quadraticCurveTo(-0.0 * s, -0.6 * s, 0.07 * s, -0.48 * s);
  g.lineTo(0.07 * s, -0.12 * s);
  g.quadraticCurveTo(0.2 * s, -0.16 * s, 0.22 * s, -0.04 * s);
  g.quadraticCurveTo(0.32 * s, -0.04 * s, 0.32 * s, 0.08 * s);
  g.lineTo(0.3 * s, 0.25 * s);
  g.quadraticCurveTo(0.26 * s, 0.45 * s, 0.14 * s, 0.45 * s);
  g.closePath();
  fillInk(g, '#F7D6A6', lw);
  circle(g, 0.02 * s, 0.18 * s, 0.07 * s);
  ink(g, lw * 0.6, VERM);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    circle(g, 0.02 * s + Math.cos(a) * 0.12 * s, 0.18 * s + Math.sin(a) * 0.12 * s, 0.018 * s);
    g.fillStyle = VERM;
    g.fill();
  }
  g.beginPath();
  g.rect(-0.24 * s, 0.45 * s, 0.4 * s, 0.1 * s);
  fillInk(g, GOLD, lw * 0.7);
};

// ---------------------------------------------------------------- generate

export const generateCore = (scene: Phaser.Scene, T: number) => {
  addTex(scene, 'glow', glowCanvas(128, 1, 2.2));
  addTex(scene, 'glow_soft', glowCanvas(128, 0.8, 1.4));
  addTex(scene, 'grain', paperGrain(256));
  addTex(scene, 'vignette', vignette(512, 512, 0.6));
  {
    const { c, g } = makeCanvas(8, 8);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 8, 8);
    addTex(scene, 'white', c);
  }
  {
    // darkness with a soft hole (dark levels)
    const S = 512;
    const { c, g } = makeCanvas(S, S);
    const gr = g.createRadialGradient(S / 2, S / 2, S * 0.12, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(6,4,10,0)');
    gr.addColorStop(0.55, 'rgba(6,4,10,0.55)');
    gr.addColorStop(1, 'rgba(6,4,10,0.97)');
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    addTex(scene, 'darkhole', c);
  }
  {
    // lane band: horizontal falloff, stretched vertically
    const { c, g } = makeCanvas(64, 4);
    const gr = g.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.65)');
    gr.addColorStop(0.5, 'rgba(255,255,255,1)');
    gr.addColorStop(0.75, 'rgba(255,255,255,0.65)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 4);
    addTex(scene, 'lane', c);
  }
  const P = 48;
  tex(scene, 'p_spark', 1, 1, 40, (g, s) => {
    g.beginPath();
    g.moveTo(0, -s * 0.48);
    g.quadraticCurveTo(0, 0, s * 0.48, 0);
    g.quadraticCurveTo(0, 0, 0, s * 0.48);
    g.quadraticCurveTo(0, 0, -s * 0.48, 0);
    g.quadraticCurveTo(0, 0, 0, -s * 0.48);
    g.fillStyle = '#fff';
    g.fill();
  });
  tex(scene, 'p_puff', 1, 1, P, (g, s) => {
    for (const [x, y, r] of [[-0.15, 0.06, 0.2], [0.14, 0.05, 0.22], [0, -0.1, 0.24]] as const) {
      circle(g, x * s, y * s, r * s);
      fillInk(g, '#FFF8EA', s * 0.06);
    }
    for (const [x, y, r] of [[-0.15, 0.06, 0.2], [0.14, 0.05, 0.22], [0, -0.1, 0.24]] as const) {
      circle(g, x * s, y * s, r * s - s * 0.03);
      g.fillStyle = '#FFF8EA';
      g.fill();
    }
    swirl(g, 0, -0.06 * s, 0.1 * s, 1.4);
    ink(g, s * 0.03, '#C8B898');
  });
  tex(scene, 'p_chunk', 1, 1, 32, (g, s) => {
    g.beginPath();
    g.moveTo(-0.35 * s, -0.1 * s);
    g.lineTo(0.0, -0.38 * s);
    g.lineTo(0.36 * s, -0.05 * s);
    g.lineTo(0.15 * s, 0.32 * s);
    g.lineTo(-0.28 * s, 0.25 * s);
    g.closePath();
    fillInk(g, '#fff', s * 0.08);
  });
  tex(scene, 'p_leaf', 1, 1, 32, (g, s) => {
    g.beginPath();
    g.moveTo(-0.4 * s, 0);
    g.quadraticCurveTo(0, -0.3 * s, 0.4 * s, 0);
    g.quadraticCurveTo(0, 0.3 * s, -0.4 * s, 0);
    fillInk(g, '#fff', s * 0.07);
  });
  tex(scene, 'p_petal', 1, 1, 32, (g, s) => {
    g.beginPath();
    g.moveTo(0, 0.4 * s);
    g.quadraticCurveTo(0.28 * s, 0, 0, -0.4 * s);
    g.quadraticCurveTo(-0.28 * s, 0, 0, 0.4 * s);
    fillInk(g, '#fff', s * 0.07);
  });
  tex(scene, 'p_dot', 1, 1, 24, (g, s) => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,0.8)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(-s / 2, -s / 2, s, s);
  });
  tex(scene, 'whoosh', 2, 1, 64, (g, s) => {
    for (let i = 0; i < 4; i++) {
      const y = (-0.3 + i * 0.2) * s;
      g.beginPath();
      g.moveTo(-0.9 * s + i * 0.1 * s, y);
      g.quadraticCurveTo(0, y - 0.06 * s, 0.9 * s - i * 0.15 * s, y);
      ink(g, s * 0.07, INK);
      ink(g, s * 0.035, '#FFF6E0');
    }
  });

  // world-scale pieces (painted at T px per wu)
  for (const k of ['sun', 'ornament', 'herb', 'lotus', 'ember']) tex(scene, `mote_${k}`, 0.8, 0.8, T, motePaint(k));
  for (let i = 0; i < 4; i++) tex(scene, `flame${i}`, 0.7, 1.0, T, (g, s) => flame(g, s, 0.26, 0.85, [0, 0.12, -0.08, 0.05][i] ?? 0, s * 0.045));
  tex(scene, 'shrine', 1.5, 2.2, T, shrine);
  for (const p of ['grow', 'shrink'] as const) {
    tex(scene, `seal_${p}`, 1.5, 1.5, T, seal(p, false));
    tex(scene, `seal_${p}_dull`, 1.5, 1.5, T, seal(p, true));
  }
  tex(scene, 'seal_ring', 2, 2, T, sealRing);
  for (let i = 0; i < 3; i++) tex(scene, `crow${i}`, 1.4, 1.4, T, (g, s) => crow(g, s, [1, 0.25, -0.55][i] ?? 1));
  for (let i = 0; i < 2; i++) tex(scene, `guard${i}`, 1.2, 2.6, T, (g, s) => guard(g, s, i ? 1 : -1));
  tex(scene, 'boulder', 1.2, 1.2, T, boulder);
  tex(scene, 'gate', 4.4, 4.6, T, gate);
  for (let i = 0; i < 3; i++) tex(scene, `bolt${i}`, 1.8, 10.4, T * 0.6, bolt(11 + i * 7));
  tex(scene, 'indra', 3.2, 3.4, T, indra);
  tex(scene, 'stormspirit', 2.6, 1.4, T, stormSpirit);
  tex(scene, 'hand', 0.9, 1.3, Math.max(T, 72), handPaint);
  tex(scene, 'trapcloud', 1.8, 1.3, T, (g, s) => {
    scallopPath(g, -0.8 * s, -0.4 * s, 1.6 * s, 0.6 * s, 3, 2, 1, 0.5);
    g.save();
    fillInk(g, '#5A1420', s * 0.05);
    g.clip();
    swirl(g, -0.3 * s, -0.15 * s, 0.14 * s, 1.5);
    ink(g, s * 0.03, '#E86A5A');
    swirl(g, 0.3 * s, -0.15 * s, 0.14 * s, 1.5, -1);
    ink(g, s * 0.03, '#E86A5A');
    g.restore();
    g.beginPath();
    g.moveTo(0.05 * s, 0.15 * s);
    g.lineTo(-0.12 * s, 0.38 * s);
    g.lineTo(0.03 * s, 0.38 * s);
    g.lineTo(-0.1 * s, 0.62 * s);
    g.lineTo(0.18 * s, 0.32 * s);
    g.lineTo(0.03 * s, 0.32 * s);
    g.lineTo(0.15 * s, 0.15 * s);
    g.closePath();
    fillInk(g, '#FFD66A', s * 0.035);
  });
  // boss projectiles
  tex(scene, 'proj_mace', 1.2, 1.6, T, (g, s) => {
    limb(g, [[0, -0.7 * s], [0, 0.1 * s]], 0.08 * s, '#5A3A1A', s * 0.04);
    circle(g, 0, 0.3 * s, 0.32 * s);
    fillInk(g, '#8A1A1A', s * 0.05);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * 0.3 * s, 0.3 * s + Math.sin(a) * 0.3 * s);
      g.lineTo(Math.cos(a) * 0.46 * s, 0.3 * s + Math.sin(a) * 0.46 * s);
      ink(g, s * 0.06, GOLD);
    }
  });
  tex(scene, 'proj_arrow', 0.6, 2.4, T, (g, s) => {
    limb(g, [[0, -1.0 * s], [0, 0.85 * s]], 0.05 * s, '#FFE6A0', s * 0.035);
    g.beginPath();
    g.moveTo(0, 1.15 * s);
    g.lineTo(-0.14 * s, 0.82 * s);
    g.lineTo(0.14 * s, 0.82 * s);
    g.closePath();
    fillInk(g, '#FFF6C0', s * 0.04);
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, -0.8 * s);
      g.lineTo(sx * 0.16 * s, -1.08 * s);
      g.lineTo(sx * 0.16 * s, -0.8 * s);
      g.lineTo(0, -0.6 * s);
      fillInk(g, VERM, s * 0.03);
    }
  });
  tex(scene, 'proj_fang', 1.6, 1.8, T, (g, s) => {
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.moveTo(sx * 0.55 * s, -0.8 * s);
      g.quadraticCurveTo(sx * 0.5 * s, 0.2 * s, sx * 0.1 * s, 0.8 * s);
      g.quadraticCurveTo(sx * 0.25 * s, 0.0, sx * 0.2 * s, -0.8 * s);
      g.closePath();
      fillInk(g, '#F6F0E0', s * 0.05);
    }
    g.beginPath();
    g.moveTo(-0.7 * s, -0.85 * s);
    g.quadraticCurveTo(0, -0.6 * s, 0.7 * s, -0.85 * s);
    ink(g, s * 0.16, INK);
    ink(g, s * 0.1, '#2E7A4A');
  });
  tex(scene, 'proj_claw', 1.6, 1.8, T, (g, s) => {
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.moveTo(i * 0.35 * s, -0.8 * s);
      g.quadraticCurveTo(i * 0.45 * s + 0.2 * s, 0.1 * s, i * 0.3 * s, 0.85 * s);
      g.quadraticCurveTo(i * 0.3 * s + 0.05 * s, 0.0, i * 0.35 * s - 0.12 * s, -0.8 * s);
      g.closePath();
      fillInk(g, '#2A0E2E', s * 0.05);
    }
  });

  // goal sun (big — painted once)
  tex(scene, 'sun_rays', 7.4, 7.4, T, (g, s) => sunRays(g, s, 2.05 * s));
  tex(scene, 'sun_face', 4.4, 4.4, T, (g, s) => sunFace(g, s, 2.0 * s));

  generateUi(scene);
};

// ---------------------------------------------------------------- UI

export const generateUi = (scene: Phaser.Scene) => {
  const U = 96;
  tex(scene, 'ui_pause', 1, 1, U, (g, s) => {
    circle(g, 0, 0, s * 0.44);
    fillInk(g, CREAM, s * 0.05);
    circle(g, 0, 0, s * 0.36);
    ink(g, s * 0.03, GOLD);
    for (const x of [-0.1, 0.1]) {
      g.beginPath();
      g.roundRect((x - 0.05) * s, -0.17 * s, 0.1 * s, 0.34 * s, 0.03 * s);
      fillInk(g, VERM, s * 0.03);
    }
  });
  tex(scene, 'ui_close', 1, 1, U, (g, s) => {
    circle(g, 0, 0, s * 0.44);
    fillInk(g, CREAM, s * 0.05);
    circle(g, 0, 0, s * 0.36);
    ink(g, s * 0.03, GOLD);
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      g.save();
      g.rotate(a);
      g.beginPath();
      g.roundRect(-0.05 * s, -0.2 * s, 0.1 * s, 0.4 * s, 0.03 * s);
      fillInk(g, VERM, s * 0.03);
      g.restore();
    }
  });
  // timer plaque: cream scroll with lotus ends
  {
    const W = 300;
    const H = 84;
    const { c, g } = makeCanvas(W, H);
    g.beginPath();
    g.moveTo(34, 8);
    g.quadraticCurveTo(W / 2, 0, W - 34, 8);
    g.quadraticCurveTo(W - 14, H / 2, W - 34, H - 8);
    g.quadraticCurveTo(W / 2, H, 34, H - 8);
    g.quadraticCurveTo(14, H / 2, 34, 8);
    g.closePath();
    fillInk(g, CREAM, 4);
    g.beginPath();
    g.moveTo(40, 15);
    g.quadraticCurveTo(W / 2, 8, W - 40, 15);
    g.quadraticCurveTo(W - 24, H / 2, W - 40, H - 15);
    g.quadraticCurveTo(W / 2, H - 8, 40, H - 15);
    g.quadraticCurveTo(24, H / 2, 40, 15);
    ink(g, 2, GOLD);
    for (const sx of [1, -1]) {
      const x = sx > 0 ? 16 : W - 16;
      circle(g, x, H / 2, 12);
      fillInk(g, VERM, 3);
      circle(g, x, H / 2, 5);
      g.fillStyle = TURM;
      g.fill();
    }
    addTex(scene, 'ui_plaque', c);
  }
  // Shakti bar: frame, fill, flame tip
  {
    const W = 320;
    const H = 72;
    const { c, g } = makeCanvas(W, H);
    // diya bowl on the left
    g.beginPath();
    g.moveTo(6, 38);
    g.quadraticCurveTo(36, 72, 70, 38);
    g.closePath();
    fillInk(g, '#B8742A', 4);
    g.beginPath();
    g.moveTo(14, 44);
    g.quadraticCurveTo(38, 58, 62, 44);
    ink(g, 2, GOLD);
    // capsule track
    g.beginPath();
    g.roundRect(70, 22, W - 80, 30, 15);
    fillInk(g, '#3A2414', 4);
    g.beginPath();
    g.roundRect(70, 22, W - 80, 30, 15);
    ink(g, 2, GOLD);
    // ornamental studs
    for (let x = 100; x < W - 20; x += 46) {
      circle(g, x, 16, 4);
      fillInk(g, GOLD, 2);
      circle(g, x, 58, 4);
      fillInk(g, GOLD, 2);
    }
    addTex(scene, 'shakti_frame', c);
  }
  {
    const W = 236;
    const H = 22;
    const { c, g } = makeCanvas(W, H);
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, VERM);
    gr.addColorStop(0.6, '#F07A1E');
    gr.addColorStop(1, '#FFD24A');
    g.beginPath();
    g.roundRect(0, 0, W, H, 11);
    g.fillStyle = gr;
    g.fill();
    // flame-tongue pattern
    g.globalAlpha = 0.45;
    for (let x = 4; x < W; x += 16) {
      g.beginPath();
      g.moveTo(x, H - 3);
      g.quadraticCurveTo(x + 8, H - 2, x + 6, 4);
      g.quadraticCurveTo(x + 2, H / 2, x, H - 3);
      g.fillStyle = '#FFF2C0';
      g.fill();
    }
    g.globalAlpha = 1;
    addTex(scene, 'shakti_fill', c);
  }
  tex(scene, 'shakti_tip', 0.5, 0.8, 80, (g, s) => flame(g, s, 0.2, 0.7, 0.04, s * 0.04));
};

/** Painted panel (pause menu, banners) of arbitrary size. */
export const panelTex = (scene: Phaser.Scene, key: string, W: number, H: number, fill = CREAM, border = VERM) => {
  if (scene.textures.exists(key)) return key;
  const { c, g } = makeCanvas(W, H);
  const lw = 4;
  g.beginPath();
  g.roundRect(4, 4, W - 8, H - 8, 18);
  fillInk(g, border, lw);
  g.beginPath();
  g.roundRect(14, 14, W - 28, H - 28, 12);
  fillInk(g, fill, lw * 0.75);
  // lotus-bud border band
  g.beginPath();
  g.roundRect(22, 22, W - 44, H - 44, 8);
  ink(g, 2, GOLD);
  const step = 22;
  for (let x = 30; x < W - 30; x += step) {
    for (const y of [9, H - 9]) {
      circle(g, x, y, 3.2);
      g.fillStyle = TURM;
      g.fill();
    }
  }
  for (let y = 30; y < H - 30; y += step) {
    for (const x of [9, W - 9]) {
      circle(g, x, y, 3.2);
      g.fillStyle = TURM;
      g.fill();
    }
  }
  // corner lotuses
  for (const [x, y] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]] as const) {
    circle(g, x, y, 10);
    fillInk(g, GOLD, 3);
    circle(g, x, y, 4);
    g.fillStyle = VERM;
    g.fill();
  }
  addTex(scene, key, c);
  return key;
};

export const buttonTex = (scene: Phaser.Scene, key: string, W: number, H: number, fill: string) => {
  if (scene.textures.exists(key)) return key;
  const { c, g } = makeCanvas(W, H);
  g.beginPath();
  g.roundRect(4, 6, W - 8, H - 10, H / 2.4);
  g.fillStyle = rgba(INK, 0.9);
  g.fill();
  g.beginPath();
  g.roundRect(4, 2, W - 8, H - 10, H / 2.4);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, shade(fill, 0.15));
  gr.addColorStop(1, shade(fill, -0.1));
  fillInk(g, gr, 4);
  g.beginPath();
  g.roundRect(12, 9, W - 24, H - 24, H / 3);
  ink(g, 2, rgba('#FFF2C0', 0.8));
  addTex(scene, key, c);
  return key;
};

/** Speech bubble with speaker name. */
export const bubbleTex = (scene: Phaser.Scene, key: string, who: string, text: string) => {
  if (scene.textures.exists(key)) return key;
  const fs = 30;
  const meas = makeCanvas(4, 4).g;
  meas.font = `${fs}px "Yatra One", Georgia, serif`;
  const tw = Math.max(meas.measureText(text).width, 160);
  const W = tw + 64;
  const H = 128;
  const { c, g } = makeCanvas(W, H);
  g.beginPath();
  g.roundRect(6, 24, W - 12, 74, 30);
  g.moveTo(W * 0.3, 96);
  g.lineTo(W * 0.24, H - 6);
  g.lineTo(W * 0.4, 96);
  fillInk(g, CREAM, 4);
  g.beginPath();
  g.roundRect(6, 24, W - 12, 74, 30);
  ink(g, 4);
  g.beginPath();
  g.roundRect(14, 31, W - 28, 60, 24);
  ink(g, 2, GOLD);
  // name tab
  g.font = `bold 20px system-ui, sans-serif`;
  const nw = g.measureText(who).width + 28;
  g.beginPath();
  g.roundRect(22, 6, nw, 32, 12);
  fillInk(g, VERM, 3);
  g.fillStyle = '#FFF6E0';
  g.textBaseline = 'middle';
  g.fillText(who, 36, 23);
  g.fillStyle = INK;
  g.font = `${fs}px "Yatra One", Georgia, serif`;
  g.textAlign = 'center';
  g.fillText(text, W / 2, 64);
  addTex(scene, key, c);
  return key;
};
