// Size-dependent tile textures (platforms, blocks, hedges, hazards), cached by key.
import type * as Phaser from 'phaser';
import type { HazardType, PlatType, Theme } from '../../shared/types';
import { addTex, circle, CREAM, ellipse, fillInk, GOLD, ink, INK, makeCanvas, mix, rgba, rng, shade, swirl, TURM, VERM } from './paint';
import { photoSkin, platTexImage, skinFor } from './photo';
import { paintPlatform } from './platforms';
import { masonry } from './realism';
import { THEMES } from './themes';

export type TexInfo = { key: string; ox: number; oy: number; w: number; h: number };

const q = (v: number) => Math.round(v * 10) / 10;

// ---------------------------------------------------------------- platforms

/** Returns the texture + origin so that (x, y) of the plat maps to its top-left surface. */
export const platTex = (scene: Phaser.Scene, T: number, theme: Theme, type: PlatType, w: number): TexInfo => {
  const spec = THEMES[theme];
  const style = type === 'solid' ? spec.solid : type;
  const skin = skinFor(style, theme);
  const photo = skin !== null && platTexImage(scene, skin) !== undefined;
  const key = `plat_${theme}_${style}_${q(w)}${photo ? '_p' : ''}`;
  const pad = 0.22;
  const padTop = style === 'cloud' || style === 'moving' || style === 'dissolve' ? 0.3 : style === 'roof' ? 0.12 : 0.16;
  const bodyH = style === 'branch' ? 0.55 : style === 'cloud' || style === 'moving' || style === 'dissolve' ? 0.72 : 0.62;
  const cloudy = style === 'cloud' || style === 'moving' || style === 'dissolve';
  const padBot = cloudy ? 0.2 : 0.5;
  const W = (w + pad * 2) * T;
  const H = (padTop + bodyH + padBot) * T;
  const info: TexInfo = { key, ox: pad / (w + pad * 2), oy: padTop / (padTop + bodyH + padBot), w: W, h: H };
  if (scene.textures.exists(key)) return info;
  const { c, g } = makeCanvas(W, H);
  const x0 = pad * T;
  const y0 = padTop * T;
  const pw = w * T;
  const lw = Math.max(2, T * 0.05);
  const r = rng(Math.round(w * 100) + style.length * 31);
  // soft shadow cast on the wall behind (light from the upper left)
  g.save();
  g.filter = `blur(${(T * 0.1).toFixed(1)}px)`;
  g.fillStyle = cloudy ? 'rgba(20,16,40,0.12)' : 'rgba(12,6,16,0.3)';
  g.beginPath();
  g.ellipse(x0 + pw / 2 + T * 0.1, y0 + bodyH * T * 0.95, pw * 0.5, T * 0.2, 0, 0, Math.PI * 2);
  g.fill();
  g.filter = 'none';
  g.restore();
  paintPlatform({ g, x0, y0, pw, bh: bodyH * T, T, lw, r, cloud: spec.cloud, stone: spec.stone }, style);
  if (photo) photoSkin(scene, c, skin, T, Math.round(w * 13) + style.length);
  addTex(scene, key, c);
  return info;
};

// ---------------------------------------------------------------- blocks & hedges

export const blockTex = (scene: Phaser.Scene, T: number, theme: Theme, type: 'stone' | 'brittle' | 'storm' | 'gap', w: number, h: number): TexInfo => {
  const skin = type === 'stone' ? skinFor('stone', theme) : null;
  const photo = skin !== null && platTexImage(scene, skin) !== undefined;
  const key = `block_${theme}_${type}_${q(w)}x${q(h)}${photo ? '_p' : ''}`;
  const pad = 0.15;
  const W = (w + pad * 2) * T;
  const H = (h + pad * 2) * T;
  const info: TexInfo = { key, ox: pad / (w + pad * 2), oy: pad / (h + pad * 2), w: W, h: H };
  if (scene.textures.exists(key)) return info;
  const { c, g } = makeCanvas(W, H);
  const x0 = pad * T;
  const y0 = pad * T;
  const bw = w * T;
  const bh = h * T;
  const lw = Math.max(2, T * 0.05);
  const r = rng(Math.round(w * 37 + h * 91) + type.length);
  const spec = THEMES[theme];
  if (type === 'stone') {
    const [st, sb] = spec.stone;
    const base = mix(sb, st, 0.35);
    const mossy = theme === 'rock' || theme === 'forest' || theme === 'shore';
    masonry(g, x0, y0, bw, bh, base, { row: T * 0.32, lx: -1, moss: mossy, grime: 1, ao: 0.45, edge: true, seed: Math.round(w * 37 + h * 91) });
    // coping stone: the crisp, readable top edge
    const cap = g.createLinearGradient(0, y0, 0, y0 + T * 0.14);
    cap.addColorStop(0, shade(st, 0.3));
    cap.addColorStop(1, shade(st, -0.1));
    g.fillStyle = cap;
    g.fillRect(x0 - T * 0.03, y0, bw + T * 0.06, T * 0.14);
    g.fillStyle = 'rgba(14,6,12,0.35)';
    g.fillRect(x0, y0 + T * 0.14, bw, Math.max(2, T * 0.04));
    // a faint silhouette so the wall reads against busy backgrounds
    g.beginPath();
    g.rect(x0, y0, bw, bh);
    ink(g, lw * 0.6, rgba(INK, 0.45));
    if (photo) photoSkin(scene, c, skin, T, Math.round(w * 37 + h * 91), 0.6);
  } else if (type === 'gap') {
    // woven thorn lattice hedge with tiny holes
    g.beginPath();
    g.roundRect(x0, y0, bw, bh, T * 0.12);
    g.save();
    g.fillStyle = rgba('#2E4A1E', 0.55);
    g.fill();
    g.clip();
    const step = T * 0.22;
    for (let k = -bh; k < bw + bh; k += step) {
      for (const dir of [1, -1]) {
        g.beginPath();
        g.moveTo(x0 + k, y0 + (dir > 0 ? 0 : bh));
        g.lineTo(x0 + k + bh, y0 + (dir > 0 ? bh : 0));
        ink(g, lw * 1.9, INK);
        g.beginPath();
        g.moveTo(x0 + k, y0 + (dir > 0 ? 0 : bh));
        g.lineTo(x0 + k + bh, y0 + (dir > 0 ? bh : 0));
        ink(g, lw * 1.0, dir > 0 ? '#6B4A2A' : '#4E6A2A');
      }
    }
    // thorns
    for (let i = 0; i < Math.floor(w * h * 14); i++) {
      const tx = x0 + r() * bw;
      const ty = y0 + r() * bh;
      const a = r() * Math.PI * 2;
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(tx + Math.cos(a) * T * 0.09, ty + Math.sin(a) * T * 0.09);
      ink(g, lw * 0.5, '#E3D3A0');
    }
    // little leaf clusters
    for (let i = 0; i < Math.floor(w * h * 4); i++) {
      ellipse(g, x0 + r() * bw, y0 + r() * bh, T * 0.07, T * 0.035, r() * 3);
      fillInk(g, '#5E9A4A', lw * 0.35);
    }
    g.restore();
    g.beginPath();
    g.roundRect(x0, y0, bw, bh, T * 0.12);
    ink(g, lw);
  } else {
    // storm-cloud wall; brittle variant is cracked with glowing seams
    const fill = type === 'brittle' ? '#3A4478' : '#2E3660';
    g.beginPath();
    const n = Math.max(2, Math.round(bh / (T * 0.45)));
    g.moveTo(x0, y0 + T * 0.15);
    for (let i = 0; i < Math.max(2, Math.round(bw / (T * 0.5))); i++) {
      const sx = x0 + (bw / Math.max(2, Math.round(bw / (T * 0.5)))) * i;
      const ex = x0 + (bw / Math.max(2, Math.round(bw / (T * 0.5)))) * (i + 1);
      g.quadraticCurveTo((sx + ex) / 2, y0 - T * 0.15, ex, y0 + T * 0.15);
    }
    for (let i = 0; i < n; i++) {
      const sy = y0 + (bh / n) * i;
      g.quadraticCurveTo(x0 + bw + T * 0.15, sy + bh / n / 2, x0 + bw, sy + bh / n);
    }
    g.lineTo(x0, y0 + bh);
    for (let i = n - 1; i >= 0; i--) {
      const sy = y0 + (bh / n) * i;
      g.quadraticCurveTo(x0 - T * 0.15, sy + bh / n / 2, x0, sy);
    }
    g.closePath();
    g.save();
    fillInk(g, fill, lw);
    g.clip();
    for (let i = 0; i < Math.round(w * h * 1.5) + 1; i++) {
      swirl(g, x0 + r() * bw, y0 + r() * bh, T * (0.12 + r() * 0.1), 1.6, r() < 0.5 ? 1 : -1);
      ink(g, lw * 0.55, rgba('#8E97BF', 0.8));
    }
    if (type === 'brittle') {
      for (let i = 0; i < Math.round(w + h) + 2; i++) {
        let cx = x0 + r() * bw;
        let cy = y0 + r() * bh;
        g.beginPath();
        g.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) {
          cx += (r() - 0.5) * T * 0.5;
          cy += (r() - 0.5) * T * 0.5;
          g.lineTo(cx, cy);
        }
        ink(g, lw * 1.6, rgba(INK, 0.9));
        ink(g, lw * 0.6, '#FFD66A');
      }
    }
    g.restore();
  }
  addTex(scene, key, c);
  return info;
};

// ---------------------------------------------------------------- hazards

export const hazardTex = (scene: Phaser.Scene, T: number, type: HazardType, w: number, h: number): TexInfo => {
  const key = `hz_${type}_${q(w)}x${q(h)}`;
  const pad = 0.3;
  const W = (w + pad * 2) * T;
  const H = (h + pad * 2) * T;
  const info: TexInfo = { key, ox: pad / (w + pad * 2), oy: pad / (h + pad * 2), w: W, h: H };
  if (scene.textures.exists(key)) return info;
  const { c, g } = makeCanvas(W, H);
  const x0 = pad * T;
  const y0 = pad * T;
  const bw = w * T;
  const bh = h * T;
  const lw = Math.max(2, T * 0.045);
  const r = rng(Math.round(w * 13 + h * 7) + type.length * 5);
  switch (type) {
    case 'spike': {
      const n = Math.max(1, Math.round(w / 0.32));
      const sw = bw / n;
      g.fillStyle = '#5A4A40';
      g.fillRect(x0 - T * 0.04, y0 + bh - T * 0.1, bw + T * 0.08, T * 0.1);
      for (let i = 0; i < n; i++) {
        const sx = x0 + sw * i;
        g.beginPath();
        g.moveTo(sx, y0 + bh);
        g.lineTo(sx + sw / 2, y0);
        g.lineTo(sx + sw, y0 + bh);
        g.closePath();
        const gr = g.createLinearGradient(sx, 0, sx + sw, 0);
        gr.addColorStop(0, '#C8C0B0');
        gr.addColorStop(0.5, '#8A8078');
        gr.addColorStop(1, '#5A5048');
        fillInk(g, gr, lw);
        g.beginPath();
        g.moveTo(sx + sw / 2, y0 + lw);
        g.lineTo(sx + sw / 2 - sw * 0.12, y0 + bh * 0.35);
        g.lineTo(sx + sw / 2 + sw * 0.12, y0 + bh * 0.35);
        g.closePath();
        g.fillStyle = VERM;
        g.fill();
      }
      g.beginPath();
      g.rect(x0 - T * 0.04, y0 + bh - T * 0.1, bw + T * 0.08, T * 0.1);
      ink(g, lw * 0.8);
      break;
    }
    case 'thorn': {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(x0, y0 + bh * (0.3 + i * 0.25));
        for (let xx = 0; xx <= bw; xx += T * 0.3) g.quadraticCurveTo(x0 + xx + T * 0.15, y0 + bh * (0.1 + r() * 0.8), x0 + xx + T * 0.3, y0 + bh * (0.3 + i * 0.25));
        ink(g, lw * 2.2);
      }
      for (let i = 0; i < Math.round(w * 10); i++) {
        const tx = x0 + r() * bw;
        const ty = y0 + bh * (0.15 + r() * 0.75);
        const a = -Math.PI / 2 + (r() - 0.5) * 2.4;
        g.beginPath();
        g.moveTo(tx - Math.cos(a + 1.5) * T * 0.04, ty - Math.sin(a + 1.5) * T * 0.04);
        g.lineTo(tx + Math.cos(a) * T * 0.16, ty + Math.sin(a) * T * 0.16);
        g.lineTo(tx + Math.cos(a + 1.5) * T * 0.04, ty + Math.sin(a + 1.5) * T * 0.04);
        g.closePath();
        fillInk(g, '#B88A4A', lw * 0.5);
      }
      for (let i = 0; i < Math.round(w * 3); i++) {
        ellipse(g, x0 + r() * bw, y0 + bh * (0.2 + r() * 0.6), T * 0.09, T * 0.045, r() * 3);
        fillInk(g, '#4E7A2A', lw * 0.5);
      }
      for (let i = 0; i < Math.round(w * 1.5); i++) {
        circle(g, x0 + r() * bw, y0 + bh * (0.2 + r() * 0.6), T * 0.05);
        fillInk(g, VERM, lw * 0.4);
      }
      break;
    }
    case 'lamp': {
      // a hanging diya at the top and a soft light cone filling the box
      const cx = x0 + bw / 2;
      const gr = g.createLinearGradient(0, y0, 0, y0 + bh);
      gr.addColorStop(0, 'rgba(255,214,110,0.75)');
      gr.addColorStop(1, 'rgba(255,214,110,0.12)');
      g.beginPath();
      g.moveTo(cx - T * 0.12, y0 + T * 0.2);
      g.lineTo(x0, y0 + bh);
      g.lineTo(x0 + bw, y0 + bh);
      g.lineTo(cx + T * 0.12, y0 + T * 0.2);
      g.closePath();
      g.fillStyle = gr;
      g.fill();
      g.setLineDash([T * 0.08, T * 0.08]);
      ink(g, lw * 0.5, 'rgba(232,163,23,0.8)');
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(cx, y0 - T * 0.3);
      g.lineTo(cx, y0);
      ink(g, lw * 0.6);
      g.beginPath();
      g.moveTo(cx - T * 0.18, y0);
      g.quadraticCurveTo(cx, y0 + T * 0.24, cx + T * 0.18, y0);
      g.closePath();
      fillInk(g, GOLD, lw * 0.7);
      g.beginPath();
      g.moveTo(cx, y0 - T * 0.02);
      g.quadraticCurveTo(cx + T * 0.08, y0 - T * 0.12, cx, y0 - T * 0.24);
      g.quadraticCurveTo(cx - T * 0.08, y0 - T * 0.12, cx, y0 - T * 0.02);
      g.fillStyle = '#FFD66A';
      g.fill();
      break;
    }
    case 'arrow': {
      const cy = y0 + bh / 2;
      g.beginPath();
      g.moveTo(x0 + T * 0.1, cy);
      g.lineTo(x0 + bw - T * 0.12, cy);
      ink(g, lw * 1.8);
      g.beginPath();
      g.moveTo(x0 + T * 0.1, cy);
      g.lineTo(x0 + bw - T * 0.12, cy);
      ink(g, lw * 0.8, '#C89A5A');
      g.beginPath();
      g.moveTo(x0 + bw + T * 0.05, cy);
      g.lineTo(x0 + bw - T * 0.2, cy - T * 0.11);
      g.lineTo(x0 + bw - T * 0.15, cy);
      g.lineTo(x0 + bw - T * 0.2, cy + T * 0.11);
      g.closePath();
      fillInk(g, '#B8C0D0', lw * 0.7);
      for (const sgn of [-1, 1]) {
        g.beginPath();
        g.moveTo(x0 + T * 0.05, cy);
        g.lineTo(x0 - T * 0.05, cy + sgn * T * 0.12);
        g.lineTo(x0 + T * 0.25, cy + sgn * T * 0.12);
        g.lineTo(x0 + T * 0.32, cy);
        g.closePath();
        fillInk(g, VERM, lw * 0.5);
      }
      break;
    }
    case 'lightning': {
      // two copper posts with a crackling arc (arc animated at runtime)
      for (const px of [x0, x0 + bw]) {
        g.beginPath();
        g.rect(px - T * 0.08, y0, T * 0.16, bh);
        fillInk(g, '#B8742A', lw * 0.7);
        circle(g, px, y0, T * 0.11);
        fillInk(g, GOLD, lw * 0.6);
      }
      break;
    }
    case 'fire':
    case 'ember':
    default: {
      // glowing coal bed — flames are animated sprites on top
      g.beginPath();
      g.roundRect(x0, y0 + bh - Math.min(bh, T * 0.22), bw, Math.min(bh, T * 0.22), T * 0.08);
      fillInk(g, '#5A2414', lw * 0.8);
      for (let i = 0; i < Math.round(w * 6); i++) {
        circle(g, x0 + r() * bw, y0 + bh - T * (0.05 + r() * 0.12), T * (0.03 + r() * 0.03));
        g.fillStyle = r() < 0.5 ? '#FF8A2A' : TURM;
        g.fill();
      }
    }
  }
  addTex(scene, key, c);
  return info;
};

/** Painted hint ribbon with calligraphic text. */
export const ribbonTex = (scene: Phaser.Scene, T: number, text: string): TexInfo => {
  const key = `ribbon_${text}`;
  const fs = Math.round(T * 0.34);
  const meas = makeCanvas(4, 4).g;
  meas.font = `${fs}px "Yatra One", "Rozha One", Georgia, serif`;
  const tw = meas.measureText(text).width;
  const W = tw + T * 1.4;
  const H = T * 0.78;
  const info: TexInfo = { key, ox: 0.5, oy: 0.5, w: W, h: H };
  if (scene.textures.exists(key)) return info;
  const { c, g } = makeCanvas(W, H);
  const lw = Math.max(2, T * 0.04);
  const m = T * 0.35;
  // folded tails
  for (const sgn of [-1, 1]) {
    const ex = sgn < 0 ? 2 : W - 2;
    const ix = sgn < 0 ? m : W - m;
    g.beginPath();
    g.moveTo(ix, H * 0.25);
    g.lineTo(ex, H * 0.25);
    g.lineTo(ex + sgn * -T * 0.18, H * 0.55);
    g.lineTo(ex, H * 0.85);
    g.lineTo(ix, H * 0.85);
    g.closePath();
    fillInk(g, VERM, lw);
  }
  g.beginPath();
  g.moveTo(m * 0.7, H * 0.12);
  g.quadraticCurveTo(W / 2, H * 0.02, W - m * 0.7, H * 0.12);
  g.lineTo(W - m * 0.7, H * 0.76);
  g.quadraticCurveTo(W / 2, H * 0.66, m * 0.7, H * 0.76);
  g.closePath();
  fillInk(g, CREAM, lw);
  g.beginPath();
  g.moveTo(m * 0.9, H * 0.2);
  g.quadraticCurveTo(W / 2, H * 0.1, W - m * 0.9, H * 0.2);
  ink(g, lw * 0.5, GOLD);
  g.beginPath();
  g.moveTo(m * 0.9, H * 0.68);
  g.quadraticCurveTo(W / 2, H * 0.58, W - m * 0.9, H * 0.68);
  ink(g, lw * 0.5, GOLD);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${fs}px "Yatra One", "Rozha One", Georgia, serif`;
  g.fillText(text, W / 2, H * 0.44);
  addTex(scene, key, c);
  return info;
};
