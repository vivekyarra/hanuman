// Procedural Hanuman in Pattachitra style: bold ink outline, flat saffron body,
// cream face-mask, elongated folk eyes, vermilion tilak, gold jewellery.
import type * as Phaser from 'phaser';
import { addTex, circle, ellipse, fillInk, GOLD, ink, INK, limb, makeCanvas, TURM, VERM, type Ctx } from './paint';

export type HeroForm = 'child' | 'adult' | 'mace';
export type HeroPose = 'idle' | 'leap' | 'fall' | 'cling';

export const BODY = '#E8742A';
const BODY_SH = '#C8541E';
const FACE = '#F7D6A6';

/** Canvas box in wu: width W, height H, feet at (W/2, FEET). */
export const HERO_BOX = { W: 2.4, H: 2.7, FEET: 2.45 };

type J = [number, number];
type PoseDef = { tilt: number; armF: [J, J]; armB: [J, J]; legF: [J, J]; legB: [J, J] };

const POSES: Record<HeroPose, PoseDef> = {
  idle: { tilt: 0, armF: [[0.12, 0.13], [0.2, 0.26]], armB: [[-0.11, 0.13], [-0.15, 0.27]], legF: [[0.08, 0.18], [0.1, 0.36]], legB: [[-0.05, 0.18], [-0.09, 0.36]] },
  leap: { tilt: 0.2, armF: [[0.27, -0.06], [0.44, -0.28]], armB: [[-0.18, 0.06], [-0.34, 0.02]], legF: [[0.16, 0.1], [0.07, 0.26]], legB: [[-0.08, 0.2], [-0.26, 0.31]] },
  fall: { tilt: -0.06, armF: [[0.27, 0.0], [0.42, -0.18]], armB: [[-0.24, 0.0], [-0.4, -0.16]], legF: [[0.17, 0.12], [0.13, 0.3]], legB: [[-0.1, 0.16], [-0.19, 0.28]] },
  cling: { tilt: -0.08, armF: [[0.3, -0.04], [0.42, -0.24]], armB: [[0.26, 0.06], [0.42, 0.0]], legF: [[0.23, 0.08], [0.33, 0.24]], legB: [[0.0, 0.2], [-0.07, 0.36]] },
};

const almond = (g: Ctx, cx: number, cy: number, w: number, h: number) => {
  g.beginPath();
  g.moveTo(cx - w, cy);
  g.quadraticCurveTo(cx - w * 0.1, cy - h * 2.1, cx + w, cy - h * 0.15);
  g.quadraticCurveTo(cx + w * 0.1, cy + h * 1.7, cx - w, cy);
  g.closePath();
};

const eye = (g: Ctx, cx: number, cy: number, w: number, h: number, blink: boolean, lw: number, wing: number, glow: boolean) => {
  if (blink) {
    g.beginPath();
    g.moveTo(cx - w, cy - h * 0.2);
    g.quadraticCurveTo(cx, cy + h * 0.9, cx + w, cy - h * 0.2);
    ink(g, lw * 1.1);
  } else {
    almond(g, cx, cy, w, h);
    fillInk(g, glow ? '#FFF3B0' : '#FFFDF6', lw * 0.9);
    g.save();
    almond(g, cx, cy, w, h);
    g.clip();
    circle(g, cx + w * 0.22, cy - h * 0.15, h * 1.05);
    g.fillStyle = glow ? '#E8A317' : INK;
    g.fill();
    circle(g, cx + w * 0.38, cy - h * 0.55, h * 0.36);
    g.fillStyle = '#FFFFFF';
    g.fill();
    g.restore();
  }
  // Pattachitra eyeliner wing
  g.beginPath();
  g.moveTo(cx + w * wing * 0.9, cy - h * 0.1);
  g.quadraticCurveTo(cx + w * wing * 1.4, cy - h * 0.4, cx + w * wing * 1.9, cy - h * 0.9);
  ink(g, lw * 0.8);
};

export const drawHero = (g: Ctx, pose: HeroPose, form: HeroForm, blink: boolean, glowEyes = false) => {
  const child = form === 'child';
  const k = child ? 1 : 1.22;
  const lw = 0.045;
  const p = POSES[pose];
  const hip: J = [0, -0.36 * k];
  const sh: J = [0.02 + p.tilt * 0.12, (child ? -0.64 : -0.8)];
  const rel = (o: J, j: J, s = 1): J => [o[0] + j[0] * k * s, o[1] + j[1] * k * s];
  const limbW = child ? 0.12 : 0.115;
  const armW = child ? 0.1 : 0.105;

  // ---- back limbs
  const bk = rel(sh, p.armB[0]);
  const bh = rel(sh, p.armB[1]);
  limb(g, [[sh[0] - 0.06, sh[1] + 0.03], bk, bh], armW, BODY_SH, lw);
  circle(g, bh[0], bh[1], armW * 0.62);
  fillInk(g, BODY_SH, lw * 0.8);
  if (form === 'mace') drawMace(g, bh, lw);
  const lk = rel(hip, p.legB[0]);
  const lf = rel(hip, p.legB[1]);
  limb(g, [[hip[0] - 0.06, hip[1]], lk, lf], limbW, BODY_SH, lw);
  ellipse(g, lf[0] + 0.03, lf[1] - 0.01, 0.09 * k, 0.045 * k);
  fillInk(g, BODY_SH, lw * 0.8);

  // ---- torso
  g.save();
  g.translate((hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2);
  g.rotate(p.tilt);
  if (child) {
    ellipse(g, 0.01, 0.02, 0.2, 0.21);
    fillInk(g, BODY, lw);
    ellipse(g, 0.06, 0.05, 0.11, 0.13);
    g.fillStyle = FACE;
    g.fill();
  } else {
    g.beginPath();
    g.moveTo(-0.2, -0.2);
    g.quadraticCurveTo(0.02, -0.28, 0.24, -0.2);
    g.quadraticCurveTo(0.2, 0.05, 0.12, 0.2);
    g.lineTo(-0.12, 0.2);
    g.quadraticCurveTo(-0.2, 0.05, -0.2, -0.2);
    g.closePath();
    fillInk(g, BODY, lw);
    // chest muscles (ink accents)
    g.beginPath();
    g.moveTo(-0.08, -0.12);
    g.quadraticCurveTo(0.02, -0.04, 0.12, -0.12);
    ink(g, lw * 0.5, 'rgba(43,26,18,0.6)');
    ellipse(g, 0.03, 0.06, 0.08, 0.1);
    g.fillStyle = FACE;
    g.fill();
    // sacred thread (janeu)
    g.beginPath();
    g.moveTo(-0.17, -0.18);
    g.quadraticCurveTo(0.0, 0.0, 0.13, 0.17);
    ink(g, lw * 0.45, '#FFF6DA');
  }
  g.restore();

  // ---- dhoti (turmeric with vermilion border + dots)
  const dy = hip[1];
  g.beginPath();
  g.moveTo(-0.2 * k, dy - 0.07 * k);
  g.lineTo(0.21 * k, dy - 0.07 * k);
  g.quadraticCurveTo(0.25 * k, dy + 0.06 * k, 0.17 * k, dy + 0.12 * k);
  g.lineTo(0.02, dy + 0.06 * k);
  g.lineTo(-0.15 * k, dy + 0.12 * k);
  g.quadraticCurveTo(-0.24 * k, dy + 0.04 * k, -0.2 * k, dy - 0.07 * k);
  g.closePath();
  fillInk(g, TURM, lw);
  g.beginPath();
  g.moveTo(-0.15 * k, dy + 0.1 * k);
  g.lineTo(0.02, dy + 0.04 * k);
  g.lineTo(0.17 * k, dy + 0.1 * k);
  ink(g, lw * 1.3, VERM);
  for (let i = -2; i <= 2; i++) {
    circle(g, i * 0.07 * k, dy - 0.01, 0.017);
    g.fillStyle = VERM;
    g.fill();
  }
  // gold belt
  g.beginPath();
  g.moveTo(-0.2 * k, dy - 0.07 * k);
  g.lineTo(0.21 * k, dy - 0.07 * k);
  ink(g, lw * 1.6, INK);
  g.beginPath();
  g.moveTo(-0.2 * k, dy - 0.07 * k);
  g.lineTo(0.21 * k, dy - 0.07 * k);
  ink(g, lw * 0.9, GOLD);

  // ---- front leg
  const fk = rel(hip, p.legF[0]);
  const ff = rel(hip, p.legF[1]);
  limb(g, [[hip[0] + 0.06, hip[1]], fk, ff], limbW, BODY, lw);
  ellipse(g, ff[0] + 0.035, ff[1] - 0.01, 0.095 * k, 0.048 * k);
  fillInk(g, BODY, lw * 0.8);
  // anklet
  circle(g, ff[0], ff[1] - 0.06 * k, 0.03);
  fillInk(g, GOLD, lw * 0.5);

  // ---- head
  const hr = child ? 0.33 : 0.25;
  const hc: J = [sh[0] + 0.05 + p.tilt * 0.12, sh[1] - hr * (child ? 1.05 : 1.15)];
  drawHead(g, hc, hr, form, blink, lw, glowEyes);

  // ---- front arm
  const ak = rel(sh, p.armF[0]);
  const ah = rel(sh, p.armF[1]);
  limb(g, [[sh[0] + 0.05, sh[1] + 0.03], ak, ah], armW, BODY, lw);
  circle(g, ah[0], ah[1], armW * 0.66);
  fillInk(g, BODY, lw * 0.8);
  // armlet + bangle
  const am: J = [(sh[0] + ak[0]) / 2, (sh[1] + ak[1]) / 2];
  circle(g, am[0], am[1], 0.04 * k);
  fillInk(g, GOLD, lw * 0.6);
  circle(g, (ak[0] + ah[0] * 2) / 3, (ak[1] + ah[1] * 2) / 3, 0.032 * k);
  fillInk(g, GOLD, lw * 0.5);

  // ---- necklace of gold beads
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.15 + (i / 6) * 0.7);
    const nx = sh[0] + 0.02 + Math.cos(a) * 0.13 * k;
    const ny = sh[1] + 0.02 + Math.sin(a) * 0.09 * k;
    circle(g, nx, ny, 0.026 * k);
    fillInk(g, i === 3 ? VERM : GOLD, lw * 0.45);
  }
};

const drawHead = (g: Ctx, hc: J, hr: number, form: HeroForm, blink: boolean, lw: number, glowEyes: boolean) => {
  const [x, y] = hc;
  const child = form === 'child';
  // ears (both peek out: near-frontal folk face)
  for (const ex of [-0.95, 0.98]) {
    circle(g, x + hr * ex, y + hr * 0.08, hr * 0.27);
    fillInk(g, BODY, lw);
    circle(g, x + hr * ex, y + hr * 0.08, hr * 0.13);
    g.fillStyle = FACE;
    g.fill();
  }
  // skull
  circle(g, x, y, hr);
  fillInk(g, BODY, lw);
  if (child) {
    // cheeky curl of hair
    g.beginPath();
    g.moveTo(x - hr * 0.25, y - hr * 0.9);
    g.quadraticCurveTo(x - hr * 0.15, y - hr * 1.5, x + hr * 0.32, y - hr * 1.32);
    g.quadraticCurveTo(x + hr * 0.5, y - hr * 1.1, x + hr * 0.22, y - hr * 1.04);
    g.quadraticCurveTo(x + hr * 0.15, y - hr * 1.2, x + hr * 0.02, y - hr * 0.96);
    g.closePath();
    fillInk(g, BODY_SH, lw * 0.9);
  }
  // face mask: big cream heart
  const fx = x + hr * 0.12;
  g.beginPath();
  g.moveTo(fx, y - hr * 0.42);
  g.bezierCurveTo(fx + hr * 0.45, y - hr * 0.72, fx + hr * 0.9, y - hr * 0.42, fx + hr * 0.8, y + hr * 0.1);
  g.bezierCurveTo(fx + hr * 0.74, y + hr * 0.62, fx + hr * 0.38, y + hr * 0.9, fx, y + hr * 0.9);
  g.bezierCurveTo(fx - hr * 0.38, y + hr * 0.9, fx - hr * 0.74, y + hr * 0.62, fx - hr * 0.8, y + hr * 0.1);
  g.bezierCurveTo(fx - hr * 0.9, y - hr * 0.42, fx - hr * 0.45, y - hr * 0.72, fx, y - hr * 0.42);
  g.closePath();
  fillInk(g, FACE, lw * 0.8);
  // muzzle
  ellipse(g, fx + hr * 0.06, y + hr * 0.5, hr * 0.44, hr * 0.32);
  fillInk(g, '#FCE8C8', lw * 0.8);
  // cheeks
  for (const cx of [-0.52, 0.62]) {
    circle(g, fx + hr * cx, y + hr * 0.32, hr * 0.14);
    g.fillStyle = 'rgba(200,52,30,0.3)';
    g.fill();
  }
  // eyes — large Pattachitra almonds, pupils looking ahead
  const ew = hr * (child ? 0.26 : 0.23);
  const eh = hr * (child ? 0.19 : 0.15);
  eye(g, fx - hr * 0.3, y - hr * 0.06, ew, eh, blink, lw, -1, glowEyes);
  eye(g, fx + hr * 0.34, y - hr * 0.06, ew, eh, blink, lw, 1, glowEyes);
  // brows
  for (const bx of [-0.3, 0.34]) {
    g.beginPath();
    g.moveTo(fx + hr * (bx - 0.26), y - hr * 0.26);
    g.quadraticCurveTo(fx + hr * bx, y - hr * 0.48, fx + hr * (bx + 0.26), y - hr * 0.3);
    ink(g, lw * 0.9);
  }
  // nose + smile
  ellipse(g, fx + hr * 0.08, y + hr * 0.3, hr * 0.12, hr * 0.07);
  g.fillStyle = INK;
  g.fill();
  g.beginPath();
  g.moveTo(fx - hr * 0.2, y + hr * 0.52);
  g.quadraticCurveTo(fx + hr * 0.08, y + hr * 0.78, fx + hr * 0.36, y + hr * 0.52);
  ink(g, lw * 0.85);
  // tilak (vermilion U with white centre)
  g.beginPath();
  g.moveTo(fx - hr * 0.06, y - hr * 0.88);
  g.quadraticCurveTo(fx + hr * 0.02, y - hr * 0.45, fx + hr * 0.1, y - hr * 0.88);
  ink(g, lw * 1.1, VERM);
  g.beginPath();
  g.moveTo(fx + hr * 0.02, y - hr * 0.82);
  g.lineTo(fx + hr * 0.02, y - hr * 0.62);
  ink(g, lw * 0.5, '#FFFFFF');
  // earring
  circle(g, x - hr * 0.95, y + hr * 0.42, hr * 0.09);
  fillInk(g, GOLD, lw * 0.5);
  if (!child) drawCrown(g, x + hr * 0.07, y, hr, lw);
};

const drawCrown = (g: Ctx, x: number, y: number, hr: number, lw: number) => {
  const cx = x + hr * 0.05;
  const by = y - hr * 0.62;
  // tiered mukuta
  g.beginPath();
  g.moveTo(cx - hr * 0.78, by + hr * 0.1);
  g.lineTo(cx - hr * 0.6, by - hr * 0.55);
  g.quadraticCurveTo(cx - hr * 0.62, by - hr * 1.0, cx, by - hr * 1.3);
  g.quadraticCurveTo(cx + hr * 0.62, by - hr * 1.0, cx + hr * 0.6, by - hr * 0.55);
  g.lineTo(cx + hr * 0.78, by + hr * 0.1);
  g.closePath();
  fillInk(g, GOLD, lw);
  // bands
  for (const t of [0.15, 0.5, 0.85]) {
    const w = hr * (0.72 - t * 0.3);
    g.beginPath();
    g.moveTo(cx - w, by - hr * t);
    g.quadraticCurveTo(cx, by - hr * (t + 0.12), cx + w, by - hr * t);
    ink(g, lw * 0.9, '#8A5A14');
    for (let i = -2; i <= 2; i++) {
      circle(g, cx + (w * i) / 2.6, by - hr * (t + 0.08), hr * 0.05);
      g.fillStyle = i === 0 ? VERM : '#FFF0B0';
      g.fill();
    }
  }
  // finial + jewel
  circle(g, cx, by - hr * 1.36, hr * 0.13);
  fillInk(g, VERM, lw * 0.7);
  // side flares
  for (const sgn of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + sgn * hr * 0.75, by + hr * 0.05);
    g.quadraticCurveTo(cx + sgn * hr * 1.15, by - hr * 0.1, cx + sgn * hr * 1.0, by - hr * 0.5);
    g.quadraticCurveTo(cx + sgn * hr * 0.85, by - hr * 0.2, cx + sgn * hr * 0.66, by - hr * 0.3);
    fillInk(g, GOLD, lw * 0.7);
  }
  // band on forehead
  g.beginPath();
  g.moveTo(cx - hr * 0.8, by + hr * 0.1);
  g.quadraticCurveTo(cx, by + hr * 0.3, cx + hr * 0.8, by + hr * 0.1);
  ink(g, lw * 1.6, INK);
  g.beginPath();
  g.moveTo(cx - hr * 0.8, by + hr * 0.1);
  g.quadraticCurveTo(cx, by + hr * 0.3, cx + hr * 0.8, by + hr * 0.1);
  ink(g, lw * 0.9, GOLD);
};

const drawMace = (g: Ctx, hand: J, lw: number) => {
  // gada resting over the shoulder: shaft from hand up-back, ornate head
  const tip: J = [hand[0] - 0.35, hand[1] - 0.62];
  limb(g, [hand, tip], 0.05, '#8A5A14', lw * 0.8);
  circle(g, tip[0], tip[1], 0.2);
  fillInk(g, GOLD, lw);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.moveTo(tip[0] + Math.cos(a) * 0.06, tip[1] + Math.sin(a) * 0.06);
    g.lineTo(tip[0] + Math.cos(a) * 0.19, tip[1] + Math.sin(a) * 0.19);
    ink(g, lw * 0.6, '#8A5A14');
  }
  circle(g, tip[0], tip[1], 0.06);
  fillInk(g, VERM, lw * 0.6);
  circle(g, tip[0] - 0.02, tip[1] - 0.26, 0.04);
  fillInk(g, GOLD, lw * 0.5);
};

export const heroKey = (form: HeroForm, pose: HeroPose, blink: boolean, glow = false) => `hero_${form}_${pose}${blink ? '_b' : ''}${glow ? '_g' : ''}`;

/** Paint every pose/blink combination for a form. */
export const ensureHero = (scene: Phaser.Scene, form: HeroForm, T: number) => {
  if (scene.textures.exists(heroKey(form, 'idle', false))) return;
  const poses: HeroPose[] = ['idle', 'leap', 'fall', 'cling'];
  for (const pose of poses) {
    for (const blink of [false, true]) {
      const { c, g } = makeCanvas(HERO_BOX.W * T, HERO_BOX.H * T);
      g.setTransform(T, 0, 0, T, (HERO_BOX.W / 2) * T, HERO_BOX.FEET * T);
      drawHero(g, pose, form, blink);
      addTex(scene, heroKey(form, pose, blink), c);
    }
  }
};
