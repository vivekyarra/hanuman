// Small painted story props for `deco` tiles. Unknown kinds get a gentle lotus ornament.
import type * as Phaser from 'phaser';
import { drawHero } from './heroArt';
import { addTex, circle, CREAM, ellipse, fillInk, GOLD, ink, INK, limb, lotus, lotusMandala, makeCanvas, rng, shade, TURM, VERM, type Ctx } from './paint';
import { paintTree } from './themes';

type DecoDef = { w: number; h: number; ox: number; oy: number; glow?: number; paint: (g: Ctx, s: number) => void };

const flameAt = (g: Ctx, x: number, y: number, s: number, h: number) => {
  for (const [sc, col] of [[1, VERM], [0.65, TURM], [0.32, '#FFF2C0']] as const) {
    g.beginPath();
    g.moveTo(x - h * 0.3 * sc * s, y);
    g.quadraticCurveTo(x - h * 0.35 * sc * s, y - h * 0.5 * s, x, y - h * sc * s);
    g.quadraticCurveTo(x + h * 0.35 * sc * s, y - h * 0.5 * s, x + h * 0.3 * sc * s, y);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    if (sc === 1) ink(g, s * 0.04);
  }
};

const halo = (g: Ctx, x: number, y: number, r: number, s: number) => {
  circle(g, x, y, r);
  g.fillStyle = 'rgba(255,214,106,0.35)';
  g.fill();
  ink(g, s * 0.05, GOLD);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    circle(g, x + Math.cos(a) * r, y + Math.sin(a) * r, s * 0.025);
    g.fillStyle = '#FFF2C0';
    g.fill();
  }
};

/** Dignified divine silhouette (Rama / Lakshmana): no facial features, halo, bow. */
const divine = (skin: string): DecoDef['paint'] => (g, s) => {
  const lw = s * 0.045;
  halo(g, 0, -1.55 * s, 0.34 * s, s);
  // bow
  g.beginPath();
  g.moveTo(0.42 * s, -1.6 * s);
  g.quadraticCurveTo(0.75 * s, -0.95 * s, 0.42 * s, -0.3 * s);
  ink(g, lw * 2.2);
  ink(g, lw, '#B8742A');
  g.beginPath();
  g.moveTo(0.42 * s, -1.6 * s);
  g.lineTo(0.42 * s, -0.3 * s);
  ink(g, lw * 0.4, CREAM);
  // body: tall robed figure
  g.beginPath();
  g.moveTo(-0.24 * s, 0);
  g.lineTo(-0.2 * s, -0.55 * s);
  g.quadraticCurveTo(-0.26 * s, -1.05 * s, -0.18 * s, -1.25 * s);
  g.lineTo(0.18 * s, -1.25 * s);
  g.quadraticCurveTo(0.26 * s, -1.05 * s, 0.2 * s, -0.55 * s);
  g.lineTo(0.24 * s, 0);
  g.closePath();
  fillInk(g, skin, lw);
  // yellow pitambara + bark sash
  g.beginPath();
  g.moveTo(-0.22 * s, -0.55 * s);
  g.lineTo(0.22 * s, -0.55 * s);
  g.lineTo(0.25 * s, 0);
  g.lineTo(-0.25 * s, 0);
  g.closePath();
  fillInk(g, '#C89A4A', lw);
  limb(g, [[0.16 * s, -1.15 * s], [0.34 * s, -0.85 * s], [0.42 * s, -0.95 * s]], 0.09 * s, skin, lw);
  // head + jata crown
  circle(g, 0, -1.48 * s, 0.17 * s);
  fillInk(g, skin, lw);
  g.beginPath();
  g.moveTo(-0.12 * s, -1.6 * s);
  g.quadraticCurveTo(0, -1.95 * s, 0.12 * s, -1.6 * s);
  g.closePath();
  fillInk(g, shade(skin, -0.25), lw);
  // gold necklace
  g.beginPath();
  g.arc(0, -1.25 * s, 0.13 * s, 0.2, Math.PI - 0.2);
  ink(g, lw, GOLD);
};

const vanara = (g: Ctx, x: number, s: number, col: string, spear: boolean) => {
  const lw = s * 0.04;
  limb(g, [[x - 0.08 * s, -0.35 * s], [x - 0.1 * s, 0]], 0.09 * s, shade(col, -0.2), lw);
  limb(g, [[x + 0.08 * s, -0.35 * s], [x + 0.1 * s, 0]], 0.09 * s, col, lw);
  ellipse(g, x, -0.5 * s, 0.18 * s, 0.22 * s);
  fillInk(g, col, lw);
  circle(g, x, -0.86 * s, 0.17 * s);
  fillInk(g, col, lw);
  ellipse(g, x + 0.04 * s, -0.8 * s, 0.11 * s, 0.09 * s);
  fillInk(g, '#F7D6A6', lw * 0.7);
  for (const ex of [-0.04, 0.08]) {
    circle(g, x + ex * s, -0.89 * s, 0.025 * s);
    g.fillStyle = INK;
    g.fill();
  }
  g.beginPath();
  g.moveTo(x - 0.16 * s, -0.5 * s);
  g.bezierCurveTo(x - 0.5 * s, -0.4 * s, x - 0.45 * s, -1.0 * s, x - 0.3 * s, -0.95 * s);
  ink(g, s * 0.1);
  ink(g, s * 0.05, col);
  if (spear) {
    g.beginPath();
    g.moveTo(x + 0.2 * s, -0.1 * s);
    g.lineTo(x + 0.26 * s, -1.4 * s);
    ink(g, lw * 1.4);
    g.beginPath();
    g.moveTo(x + 0.26 * s, -1.4 * s);
    g.lineTo(x + 0.42 * s, -1.3 * s);
    g.lineTo(x + 0.26 * s, -1.2 * s);
    fillInk(g, VERM, lw * 0.6);
  }
};

const DECOS: Record<string, DecoDef> = {
  boon: {
    w: 1.6, h: 1.6, ox: 0.5, oy: 0.5, glow: 0xffd070,
    paint: (g, s) => {
      lotusMandala(g, 0, 0, 0.55 * s, [{ n: 12, r0: 0.5, r1: 1.0, fill: TURM }, { n: 8, r0: 0.3, r1: 0.7, fill: '#FFE7A0', off: 0.2 }], s * 0.04);
      circle(g, 0, 0, 0.2 * s);
      fillInk(g, '#FFF6D0', s * 0.04);
      circle(g, 0, 0, 0.08 * s);
      g.fillStyle = VERM;
      g.fill();
    },
  },
  sacredFire: {
    w: 1.6, h: 1.6, ox: 0.5, oy: 0.9, glow: 0xff8a2a,
    paint: (g, s) => {
      const lw = s * 0.045;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.rect((-0.6 + k * 0.1) * s, (0.1 - k * 0.12) * s, (1.2 - k * 0.2) * s, 0.13 * s);
        fillInk(g, k % 2 ? '#C9A97A' : '#B8742A', lw);
      }
      flameAt(g, -0.18 * s, -0.24 * s, s, 0.55);
      flameAt(g, 0.18 * s, -0.24 * s, s, 0.5);
      flameAt(g, 0, -0.24 * s, s, 0.8);
    },
  },
  vanaraHost: {
    w: 2.4, h: 1.8, ox: 0.5, oy: 0.95,
    paint: (g, s) => {
      vanara(g, -0.7 * s, s, '#B8742A', true);
      vanara(g, 0.6 * s, s, '#A8642A', true);
      vanara(g, -0.05 * s, s, '#C8843A', false);
      g.beginPath();
      g.moveTo(-0.05 * s, -1.1 * s);
      g.lineTo(-0.05 * s, -1.6 * s);
      ink(g, s * 0.04);
      g.beginPath();
      g.moveTo(-0.05 * s, -1.6 * s);
      g.lineTo(0.35 * s, -1.5 * s);
      g.lineTo(-0.05 * s, -1.38 * s);
      fillInk(g, VERM, s * 0.03);
    },
  },
  banyanRoot: {
    w: 2.2, h: 2.2, ox: 0.5, oy: 0.2,
    paint: (g, s) => {
      const r = rng(5);
      g.beginPath();
      g.moveTo(-1.0 * s, -0.7 * s);
      g.quadraticCurveTo(0, -0.95 * s, 1.0 * s, -0.75 * s);
      ink(g, s * 0.2);
      ink(g, s * 0.13, '#7A522E');
      for (let i = 0; i < 7; i++) {
        const x = (-0.8 + i * 0.27) * s;
        g.beginPath();
        g.moveTo(x, -0.78 * s);
        g.quadraticCurveTo(x + (r() - 0.5) * 0.3 * s, 0, x + (r() - 0.5) * 0.2 * s, (0.3 + r() * 0.6) * s);
        ink(g, s * 0.06);
        ink(g, s * 0.03, '#A87A4A');
      }
    },
  },
  dryWell: {
    w: 1.6, h: 1.6, ox: 0.5, oy: 0.9,
    paint: (g, s) => {
      const lw = s * 0.045;
      ellipse(g, 0, -0.45 * s, 0.55 * s, 0.16 * s);
      fillInk(g, '#2B1A12', lw);
      g.beginPath();
      g.moveTo(-0.55 * s, -0.45 * s);
      g.lineTo(-0.55 * s, 0.1 * s);
      g.quadraticCurveTo(0, 0.26 * s, 0.55 * s, 0.1 * s);
      g.lineTo(0.55 * s, -0.45 * s);
      g.quadraticCurveTo(0, -0.28 * s, -0.55 * s, -0.45 * s);
      fillInk(g, '#C9A97A', lw);
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(i * 0.22 * s, -0.36 * s);
        g.lineTo(i * 0.22 * s, 0.14 * s);
        ink(g, lw * 0.4, 'rgba(43,26,18,0.6)');
      }
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(sx * 0.5 * s, -0.45 * s);
        g.lineTo(sx * 0.45 * s, -1.05 * s);
        ink(g, lw * 1.4);
      }
      g.beginPath();
      g.moveTo(-0.5 * s, -1.0 * s);
      g.lineTo(0.5 * s, -1.0 * s);
      ink(g, lw * 1.4);
      g.beginPath();
      g.moveTo(0, -1.0 * s);
      g.lineTo(0, -0.6 * s);
      ink(g, lw * 0.6, '#C89A5A');
    },
  },
  goldenTree: { w: 2.2, h: 2.6, ox: 0.5, oy: 0.95, glow: 0xffd070, paint: (g, s) => paintTree(g, 0, 0, 1.6 * s, GOLD, '#7A522E', rng(3), s * 0.045) },
  gemTree: {
    w: 2.2, h: 2.6, ox: 0.5, oy: 0.95,
    paint: (g, s) => {
      const r = rng(4);
      paintTree(g, 0, 0, 1.6 * s, '#2E8A6A', '#6A4A2A', r, s * 0.045);
      for (let i = 0; i < 9; i++) {
        const a = r() * Math.PI * 2;
        const d = r() * 0.6 * s;
        g.save();
        g.translate(Math.cos(a) * d, -1.68 * s + Math.sin(a) * d * 0.8);
        g.rotate(Math.PI / 4);
        g.beginPath();
        g.rect(-0.06 * s, -0.06 * s, 0.12 * s, 0.12 * s);
        fillInk(g, ['#E8344A', '#3A8AE8', '#F6E04A', '#B84AE8'][i % 4] ?? VERM, s * 0.025);
        g.restore();
      }
    },
  },
  angadaSitting: {
    w: 1.6, h: 1.6, ox: 0.5, oy: 0.9,
    paint: (g, s) => {
      const lw = s * 0.045;
      const col = '#A8742A';
      ellipse(g, 0, -0.12 * s, 0.42 * s, 0.14 * s);
      fillInk(g, shade(col, -0.15), lw);
      ellipse(g, 0, -0.45 * s, 0.22 * s, 0.26 * s);
      fillInk(g, col, lw);
      // bowed head
      circle(g, 0.1 * s, -0.72 * s, 0.17 * s);
      fillInk(g, col, lw);
      ellipse(g, 0.16 * s, -0.66 * s, 0.1 * s, 0.08 * s);
      fillInk(g, '#F7D6A6', lw * 0.6);
      g.beginPath();
      g.moveTo(0.06 * s, -0.75 * s);
      g.quadraticCurveTo(0.1 * s, -0.71 * s, 0.14 * s, -0.75 * s);
      ink(g, lw * 0.6);
      g.beginPath();
      g.moveTo(-0.06 * s, -0.86 * s);
      g.lineTo(0.0, -0.98 * s);
      g.lineTo(0.1 * s, -0.9 * s);
      g.lineTo(0.2 * s, -0.98 * s);
      g.lineTo(0.24 * s, -0.84 * s);
      fillInk(g, GOLD, lw * 0.6);
      limb(g, [[0.1 * s, -0.55 * s], [0.25 * s, -0.3 * s], [0.08 * s, -0.22 * s]], 0.08 * s, col, lw);
    },
  },
  sampati: {
    w: 2.4, h: 2.0, ox: 0.5, oy: 0.95,
    paint: (g, s) => {
      const lw = s * 0.05;
      // stubby burnt wings
      g.beginPath();
      g.moveTo(-0.1 * s, -0.7 * s);
      g.lineTo(-0.75 * s, -0.55 * s);
      g.lineTo(-0.6 * s, -0.4 * s);
      g.lineTo(-0.8 * s, -0.32 * s);
      g.lineTo(-0.2 * s, -0.25 * s);
      fillInk(g, '#3A2A22', lw);
      ellipse(g, 0, -0.45 * s, 0.38 * s, 0.4 * s);
      fillInk(g, '#5A4434', lw);
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc((-0.15 + i * 0.1) * s, -0.35 * s, 0.06 * s, 0, Math.PI);
        ink(g, lw * 0.5, '#C9A97A');
      }
      // bald neck + old head, white ruff
      ellipse(g, 0.15 * s, -0.8 * s, 0.22 * s, 0.1 * s);
      fillInk(g, CREAM, lw);
      limb(g, [[0.1 * s, -0.8 * s], [0.25 * s, -1.15 * s]], 0.1 * s, '#E0A888', lw);
      circle(g, 0.28 * s, -1.22 * s, 0.13 * s);
      fillInk(g, '#E0A888', lw);
      g.beginPath();
      g.moveTo(0.38 * s, -1.26 * s);
      g.quadraticCurveTo(0.6 * s, -1.22 * s, 0.5 * s, -1.08 * s);
      g.lineTo(0.38 * s, -1.16 * s);
      fillInk(g, TURM, lw * 0.7);
      circle(g, 0.3 * s, -1.25 * s, 0.03 * s);
      g.fillStyle = INK;
      g.fill();
      for (const fx of [-0.12, 0.12]) {
        g.beginPath();
        g.moveTo(fx * s, -0.08 * s);
        g.lineTo(fx * s, 0);
        ink(g, lw * 1.2, TURM);
      }
    },
  },
  hanumanSilent: {
    w: 2.4, h: 2.7, ox: 0.5, oy: 2.45 / 2.7,
    paint: (g, s) => {
      g.save();
      g.scale(s, s);
      drawHero(g, 'idle', 'adult', true);
      g.restore();
    },
  },
  farOcean: {
    w: 3.2, h: 1.0, ox: 0.5, oy: 0.5,
    paint: (g, s) => {
      g.beginPath();
      g.moveTo(-1.5 * s, 0);
      for (let i = 0; i < 6; i++) g.quadraticCurveTo((-1.25 + i * 0.5) * s, -0.15 * s, (-1.0 + i * 0.5) * s, 0);
      g.lineTo(1.5 * s, 0.35 * s);
      g.lineTo(-1.5 * s, 0.35 * s);
      g.closePath();
      g.save();
      fillInk(g, '#2A6496', s * 0.03);
      g.clip();
      for (let y = 0.05; y < 0.35; y += 0.09) {
        for (let x = -1.5; x < 1.5; x += 0.18) {
          g.beginPath();
          g.arc(x * s, y * s + 0.06 * s, 0.07 * s, Math.PI, 0);
          ink(g, s * 0.015, '#9AC8E8');
        }
      }
      g.restore();
    },
  },
  mahendraPeak: {
    w: 2.4, h: 2.2, ox: 0.5, oy: 0.95,
    paint: (g, s) => {
      const lw = s * 0.045;
      g.beginPath();
      g.moveTo(-1.1 * s, 0);
      g.lineTo(-0.1 * s, -1.5 * s);
      g.lineTo(1.1 * s, 0);
      g.closePath();
      fillInk(g, '#7A6A8A', lw);
      g.beginPath();
      g.moveTo(-0.45 * s, -1.0 * s);
      g.lineTo(-0.1 * s, -1.5 * s);
      g.lineTo(0.3 * s, -1.0 * s);
      g.quadraticCurveTo(0.05 * s, -1.1 * s, -0.1 * s, -0.95 * s);
      g.quadraticCurveTo(-0.25 * s, -1.1 * s, -0.45 * s, -1.0 * s);
      fillInk(g, '#F6F9FF', lw * 0.7);
      g.beginPath();
      g.moveTo(-0.1 * s, -1.5 * s);
      g.lineTo(-0.1 * s, -1.85 * s);
      ink(g, lw);
      g.beginPath();
      g.moveTo(-0.1 * s, -1.85 * s);
      g.lineTo(0.25 * s, -1.75 * s);
      g.lineTo(-0.1 * s, -1.65 * s);
      fillInk(g, VERM, lw * 0.6);
    },
  },
  sage: {
    w: 1.4, h: 2.0, ox: 0.5, oy: 0.95,
    paint: (g, s) => {
      const lw = s * 0.045;
      g.beginPath();
      g.moveTo(-0.3 * s, 0);
      g.quadraticCurveTo(-0.3 * s, -0.8 * s, 0, -1.0 * s);
      g.quadraticCurveTo(0.3 * s, -0.8 * s, 0.3 * s, 0);
      g.closePath();
      fillInk(g, '#E07A2A', lw);
      circle(g, 0, -1.15 * s, 0.17 * s);
      fillInk(g, '#E8C090', lw);
      g.beginPath();
      g.moveTo(-0.12 * s, -1.08 * s);
      g.quadraticCurveTo(0, -0.7 * s, 0.12 * s, -1.08 * s);
      fillInk(g, '#FAF6EE', lw * 0.7);
      g.beginPath();
      g.moveTo(-0.14 * s, -1.25 * s);
      g.quadraticCurveTo(0, -1.55 * s, 0.14 * s, -1.25 * s);
      fillInk(g, '#FAF6EE', lw * 0.7);
      g.beginPath();
      g.moveTo(-0.07 * s, -1.33 * s);
      g.lineTo(0.07 * s, -1.33 * s);
      ink(g, lw * 0.7, VERM);
      // kamandalu
      ellipse(g, 0.34 * s, -0.4 * s, 0.1 * s, 0.09 * s);
      fillInk(g, '#8A5A2A', lw * 0.7);
      g.beginPath();
      g.moveTo(0.3 * s, -0.5 * s);
      g.quadraticCurveTo(0.34 * s, -0.62 * s, 0.38 * s, -0.5 * s);
      ink(g, lw * 0.6);
    },
  },
  rama: { w: 1.8, h: 2.3, ox: 0.5, oy: 0.95, glow: 0xffe0a0, paint: divine('#3A5A9A') },
  lakshmana: { w: 1.8, h: 2.3, ox: 0.5, oy: 0.95, glow: 0xffe0a0, paint: divine('#C8A060') },
};

const GENERIC: DecoDef = {
  w: 1.0, h: 1.0, ox: 0.5, oy: 0.5,
  paint: (g, s) => {
    circle(g, 0, 0, 0.32 * s);
    fillInk(g, CREAM, s * 0.04);
    lotus(g, 0, 0.12 * s, 0.32 * s, '#F2A0B8', TURM, s * 0.03, 5);
    circle(g, 0, 0, 0.32 * s);
    ink(g, s * 0.03, GOLD);
  },
};

/** Ensure the texture for a deco kind; returns key, origin, glow tint (if any). */
export const decoTex = (scene: Phaser.Scene, T: number, kind: string) => {
  const def = DECOS[kind] ?? GENERIC;
  const key = `deco_${DECOS[kind] ? kind : 'generic'}`;
  if (!scene.textures.exists(key)) {
    const { c, g } = makeCanvas(def.w * T, def.h * T);
    g.translate(def.w * T * def.ox, def.h * T * def.oy);
    try {
      def.paint(g, T);
    } catch {
      /* never let a prop crash the climb */
    }
    addTex(scene, key, c);
  }
  return { key, ox: def.ox, oy: def.oy, glow: def.glow ?? 0 };
};

