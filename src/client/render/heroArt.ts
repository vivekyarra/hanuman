// Procedural Hanuman, Pattachitra / Kalighat style: a human hero with a vanara face.
// Everything is painted once into canvases (per look / pose / expression) and baked as
// Phaser textures. The figure is split into three layers so the head can change
// expression and the near arm can pass in front of the face:
//   body  (back arm + mace, back leg, torso, dhoti, near leg, jewellery)
//   head  (pivot at the top of the neck; expressions, blink, bruise, glowing eyes)
//   arm   (near arm, bangles; the Dronagiri mountain on Days 29–30)
// Shading: flat base + soft far-side shadow + warm rim + painterly sheen, all clipped
// to each part, then a thin ink line per part and one heavy ink contour per layer.
import type * as Phaser from 'phaser';
import { addTex, makeCanvas, mix, INK, VERM, type Ctx } from './paint';

export type HeroForm = 'child' | 'adult' | 'mace';
export type HeroPose = 'idle' | 'leap' | 'fall' | 'cling' | 'windup' | 'smash' | 'hurt' | 'stagger';
export type HeroExpr = 'determined' | 'eager' | 'awe' | 'puff' | 'bite' | 'wince' | 'joy' | 'snarl';
export type HeroPalette = 'bright' | 'dull' | 'divine';
/** child (Days 1–4) · lean, humbled (5–17) · heroic (18+) · ferocious battle form (Lanka, 23–27) */
export type HeroBuild = 'child' | 'lean' | 'heroic' | 'fierce';

export const BODY = '#E8742A';

/** Canvas box in wu used by full-figure paints (decor statue): feet at (W/2, FEET). */
export const HERO_BOX = { W: 2.4, H: 2.7, FEET: 2.45 };

/** Everything about the hero that changes how the textures are painted. */
export type HeroLook = {
  form: 'child' | 'adult';
  build: HeroBuild;
  palette: HeroPalette;
  /** 0 = child's soft jaw (Days 1–2), 1 = the marked, strong jaw (Day 3 on) */
  jaw: 0 | 1;
  /** Kubera's gada: Day 3 (oversized, for the child) and Day 18 on */
  mace: boolean;
  /** Days 29–30: Dronagiri held aloft in the near hand */
  mountain: boolean;
  /** Rama's signet ring on the near hand (Days 11–25) */
  ring: boolean;
  /** Sita's chudamani tied at the sash (Days 25–27) */
  jewel: boolean;
};

/** The hero's look for a chapter. `day` 0 = unknown: derive from the level's hero form. */
export const lookFor = (form: HeroForm, day = 0): HeroLook => {
  if (!day) {
    const child = form === 'child';
    return { form: child ? 'child' : 'adult', build: child ? 'child' : form === 'mace' ? 'heroic' : 'lean', palette: child ? 'bright' : form === 'mace' ? 'divine' : 'dull', jaw: child ? 0 : 1, mace: form === 'mace', mountain: false, ring: false, jewel: false };
  }
  const child = day <= 4;
  return {
    form: child ? 'child' : 'adult',
    build: child ? 'child' : day <= 17 ? 'lean' : day >= 23 && day <= 27 ? 'fierce' : 'heroic',
    palette: day <= 4 ? 'bright' : day <= 17 ? 'dull' : 'divine',
    jaw: day >= 3 ? 1 : 0,
    mace: day === 3 || day >= 18,
    mountain: day >= 29,
    ring: day >= 11 && day <= 25,
    jewel: day >= 25 && day <= 27,
  };
};

const sig = (l: HeroLook) => `${l.build[0]}${l.palette[0]}${l.jaw}${l.mace ? 'g' : ''}${l.mountain ? 'm' : ''}${l.ring ? 'r' : ''}${l.jewel ? 'j' : ''}`;
const headSig = (l: HeroLook) => `${l.build[0]}${l.palette[0]}${l.jaw}`;

/** muscle mass: lean 0.8 → heroic 1.15 → fierce 1.25 (+0.25 when grown colossal) */
const torsoW = (M: number) => 1.06 + 0.5 * (M - 0.8);
const muscle = (l: HeroLook, grown: boolean) => (l.build === 'lean' ? 0.8 : l.build === 'heroic' ? 1.15 : l.build === 'fierce' ? 1.32 : 1) + (grown ? 0.25 : 0);

// ------------------------------------------------------------------ palette

type Pal = {
  skin: string;
  skinSh: string;
  skinRim: string;
  skinHi: string;
  muzzle: string;
  muzzleSh: string;
  cloth: string;
  clothSh: string;
  clothHi: string;
  sash: string;
  sashSh: string;
  gold: string;
  goldSh: string;
  goldHi: string;
  hair: string;
  hairHi: string;
  thread: string;
  rimA: number;
};

const BRIGHT_SKIN = { skin: BODY, skinSh: '#A23E19', skinRim: '#FFC27C', skinHi: '#FFA45A', muzzle: '#F7D3A3', muzzleSh: '#C98F63' };

const palFor = (l: HeroLook): Pal => {
  const child = l.form === 'child';
  const base: Pal = {
    ...BRIGHT_SKIN,
    cloth: child ? '#E8A317' : '#B8261C',
    clothSh: child ? '#A86A0E' : '#6E1410',
    clothHi: child ? '#FFD668' : '#E2553A',
    sash: child ? '#C8341E' : '#E8A317',
    sashSh: child ? '#7E1A10' : '#A86A0E',
    gold: '#DDAA3E',
    goldSh: '#8A5A14',
    goldHi: '#FFF1B8',
    hair: '#22140E',
    hairHi: '#5A3A2A',
    thread: '#FFF4D6',
    rimA: 0.9,
  };
  if (l.palette === 'dull') {
    // forgotten powers: dusty, less saturated, no shine
    const d = (c: string, t = 0.34) => mix(c, '#7E6A5E', t);
    return {
      ...base,
      skin: d(base.skin),
      skinSh: d(base.skinSh, 0.25),
      skinRim: d(base.skinRim, 0.5),
      skinHi: d(base.skinHi, 0.4),
      muzzle: d(base.muzzle, 0.22),
      muzzleSh: d(base.muzzleSh, 0.25),
      cloth: d(base.cloth, 0.3),
      clothSh: d(base.clothSh, 0.3),
      clothHi: d(base.clothHi, 0.4),
      sash: d(base.sash, 0.35),
      sashSh: d(base.sashSh, 0.3),
      gold: d(base.gold, 0.4),
      goldSh: d(base.goldSh, 0.3),
      goldHi: d(base.goldHi, 0.5),
      thread: d(base.thread, 0.25),
      rimA: 0.35,
    };
  }
  if (l.palette === 'divine') return { ...base, skinRim: '#FFE59A', skinHi: '#FFB565', gold: '#EDBB45', goldHi: '#FFFADC', rimA: 1 };
  return base;
};

// ------------------------------------------------------------------ geometry

type J = [number, number];
const dir = (a: number, l = 1): J => [Math.sin(a) * l, Math.cos(a) * l];
const add = (a: J, b: J): J => [a[0] + b[0], a[1] + b[1]];
const lerpJ = (a: J, b: J, t: number): J => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const rot = (p: J, a: number, o: J = [0, 0]): J => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = p[0] - o[0];
  const y = p[1] - o[1];
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
};

type Build = {
  hipY: number;
  /** torso-local anchors (hip-centred, y up negative) */
  shF: J;
  shB: J;
  neck: J;
  hipF: J;
  hipB: J;
  upperArm: number;
  foreArm: number;
  thigh: number;
  shin: number;
  armW: number;
  legW: number;
  head: number;
};

const BUILD: Record<'child' | 'adult', Build> = {
  adult: {
    hipY: -0.92,
    shF: [0.11, -0.53],
    shB: [-0.1, -0.54],
    neck: [0.03, -0.6],
    hipF: [0.055, -0.01],
    hipB: [-0.045, -0.01],
    upperArm: 0.3,
    foreArm: 0.27,
    thigh: 0.44,
    shin: 0.43,
    armW: 1,
    legW: 1,
    head: 1,
  },
  child: {
    hipY: -0.55,
    shF: [0.085, -0.385],
    shB: [-0.07, -0.39],
    neck: [0.02, -0.43],
    hipF: [0.05, -0.01],
    hipB: [-0.04, -0.01],
    upperArm: 0.19,
    foreArm: 0.17,
    thigh: 0.26,
    shin: 0.25,
    armW: 0.88,
    legW: 1.05,
    head: 1.02,
  },
};

type Hand = 'fist' | 'open' | 'grip' | 'palmUp';
type MaceSpec = {
  /** which hand holds the gada */
  hand: 'F' | 'B';
  /** behind = painted first (far side) · over = on the shoulder, under the head · arm = in the near-arm layer */
  layer: 'behind' | 'over' | 'arm';
  /** shaft angle (dir convention, toward the head of the gada) */
  a: number;
  /** arm overrides while holding the gada */
  armF?: [number, number];
  armB?: [number, number];
};
type PoseDef = {
  lean: number;
  head: number;
  armF: [number, number];
  armB: [number, number];
  legF: [number, number];
  legB: [number, number];
  handF: Hand;
  handB: Hand;
  /** foot extension (pointed toes) */
  pointF: number;
  pointB: number;
  /** front pleat swing (rad, + = trails backward) */
  pleat: number;
  mace: MaceSpec;
};

// Angles: 0 = hanging down, +π/2 = forward (facing side), π = straight up.
const POSES: Record<HeroPose, PoseDef> = {
  idle: {
    lean: 0.03, head: 0, armF: [0.18, 0.5], armB: [-0.22, 0.35], legF: [0.27, -0.08], legB: [-0.3, -0.05], handF: 'fist', handB: 'fist', pointF: 0, pointB: 0.05, pleat: 0,
    // Veera Hanuman: the gada resting over the shoulder
    mace: { hand: 'F', layer: 'over', a: -2.25, armF: [0.55, 2.75] },
  },
  leap: {
    lean: 0.32, head: -0.22, armF: [2.35, 0.25], armB: [-1.05, 0.45], legF: [1.15, -1.55], legB: [-0.45, -0.55], handF: 'open', handB: 'fist', pointF: 0.6, pointB: 0.9, pleat: 0.7,
    mace: { hand: 'F', layer: 'arm', a: 2.0, armF: [2.2, 0.35] },
  },
  fall: {
    lean: -0.12, head: 0.12, armF: [2.55, 0.6], armB: [-2.4, 0.55], legF: [0.5, -0.85], legB: [-0.15, -0.5], handF: 'open', handB: 'open', pointF: 0.3, pointB: 0.4, pleat: -0.6,
    mace: { hand: 'F', layer: 'arm', a: 3.55 },
  },
  cling: {
    lean: 0.2, head: -0.18, armF: [2.2, 0.55], armB: [1.75, 0.75], legF: [1.25, -1.45], legB: [0.35, -1.05], handF: 'grip', handB: 'grip', pointF: 0.1, pointB: 0.2, pleat: 0.15,
    mace: { hand: 'B', layer: 'behind', a: 0.35, armB: [0.3, 0.4] },
  },
  windup: {
    lean: -0.14, head: -0.1, armF: [-1.3, 1.7], armB: [0.9, 1.3], legF: [0.5, -0.4], legB: [-0.45, -0.1], handF: 'fist', handB: 'fist', pointF: 0, pointB: 0.1, pleat: 0.2,
    mace: { hand: 'F', layer: 'arm', a: -1.35, armF: [-2.7, 0.5], armB: [-2.4, 0.45] },
  },
  smash: {
    lean: 0.38, head: -0.05, armF: [1.5, 0.05], armB: [-0.9, 0.5], legF: [0.8, -0.8], legB: [-0.55, -0.15], handF: 'fist', handB: 'fist', pointF: 0, pointB: 0.3, pleat: 0.5,
    mace: { hand: 'F', layer: 'arm', a: 0.75, armF: [1.25, 0.15], armB: [1.0, 0.45] },
  },
  hurt: {
    lean: -0.28, head: -0.28, armF: [0.95, 1.5], armB: [-0.9, 0.6], legF: [0.4, -0.5], legB: [-0.25, -0.25], handF: 'fist', handB: 'open', pointF: 0.2, pointB: 0.2, pleat: -0.3,
    mace: { hand: 'B', layer: 'behind', a: -0.4 },
  },
  stagger: {
    lean: -0.2, head: 0.15, armF: [1.6, 0.4], armB: [-1.7, 0.5], legF: [0.55, -0.7], legB: [0.05, -0.15], handF: 'open', handB: 'open', pointF: 0.3, pointB: 0, pleat: -0.4,
    mace: { hand: 'B', layer: 'behind', a: -1.2 },
  },
};

/** Near arm raised high with the mountain (Days 29–30); the gada moves to the far hand. */
const MOUNTAIN_ARM: Record<HeroPose, [number, number]> = {
  idle: [2.95, 0.12],
  leap: [2.7, 0.1],
  fall: [3.05, 0.2],
  cling: [2.85, 0.15],
  windup: [2.95, 0.1],
  smash: [2.6, 0.1],
  hurt: [2.9, 0.3],
  stagger: [3.0, 0.2],
};
const MOUNTAIN_MACE: Record<HeroPose, number> = { idle: -0.45, leap: -2.0, fall: -2.7, cling: 0.35, windup: -1.3, smash: 0.9, hurt: -0.5, stagger: -1.3 };

type Skel = {
  k: Build;
  p: PoseDef;
  hip: J;
  lean: number;
  toW: (p: J) => J;
  shF: J;
  shB: J;
  neck: J;
  elF: J;
  wrF: J;
  elB: J;
  wrB: J;
  hipF: J;
  hipB: J;
  knF: J;
  anF: J;
  knB: J;
  anB: J;
  armFa: [number, number];
  armBa: [number, number];
  headTilt: number;
  /** resolved gada placement, or null */
  mace: MaceSpec | null;
};

const skeleton = (l: HeroLook, pose: HeroPose): Skel => {
  const child = l.form === 'child';
  const k = BUILD[child ? 'child' : 'adult'];
  const base = POSES[pose];
  const humble = l.build === 'lean';
  const proud = l.palette === 'divine';
  let mace: MaceSpec | null = null;
  if (l.mace) mace = l.mountain ? { hand: 'B', layer: 'behind', a: MOUNTAIN_MACE[pose] } : base.mace;
  // posture: the forgotten one stoops a little, the remembering hero stands tall;
  // the child leans back under Kubera's oversized gada
  const lean = base.lean + (humble ? 0.07 : 0) + (proud ? -0.03 : 0) + (child && mace && pose === 'idle' ? -0.07 : 0);
  const headTilt = base.head + (humble ? 0.12 : 0) + (proud ? -0.05 : 0);
  const armFa: [number, number] = l.mountain ? MOUNTAIN_ARM[pose] : (mace?.armF ?? base.armF);
  const armB: [number, number] = mace?.armB ?? base.armB;
  const hip: J = [0, k.hipY];
  const toW = (p: J): J => add(hip, rot(p, lean));
  // broader shoulders as the hero grows into his strength
  const sw = child ? 1 : torsoW(muscle(l, false));
  const shF = toW([k.shF[0] * sw, k.shF[1]]);
  const shB = toW([k.shB[0] * sw, k.shB[1]]);
  const neck = toW(k.neck);
  const elF = add(shF, dir(armFa[0], k.upperArm));
  const wrF = add(elF, dir(armFa[0] + armFa[1], k.foreArm));
  const elB = add(shB, dir(armB[0], k.upperArm));
  const wrB = add(elB, dir(armB[0] + armB[1], k.foreArm));
  const hipF = toW(k.hipF);
  const hipB = toW(k.hipB);
  const knF = add(hipF, dir(base.legF[0], k.thigh));
  const anF = add(knF, dir(base.legF[0] + base.legF[1], k.shin));
  const knB = add(hipB, dir(base.legB[0], k.thigh));
  const anB = add(knB, dir(base.legB[0] + base.legB[1], k.shin));
  return { k, p: base, hip, lean, toW, shF, shB, neck, elF, wrF, elB, wrB, hipF, hipB, knF, anF, knB, anB, armFa, armBa: armB, headTilt, mace };
};

/** Near hand (ring glint) and sash knot (chudamani glow) in body coords. */
export const itemAnchors = (l: HeroLook, pose: HeroPose): { hand: { x: number; y: number }; waist: { x: number; y: number } } => {
  const s = skeleton(l, pose);
  const a = s.armFa[0] + s.armFa[1];
  const h = add(s.wrF, dir(a, l.form === 'child' ? 0.035 : 0.045));
  const w = s.toW([l.form === 'child' ? 0.11 : 0.12, -0.075]);
  return { hand: { x: h[0], y: h[1] }, waist: { x: w[0], y: w[1] } };
};

/** Tail root (lower back) and sash-end root (back of the waist) in body coords. */
export const backAnchors = (l: HeroLook, pose: HeroPose): { tail: { x: number; y: number }; sash: { x: number; y: number } } => {
  const s = skeleton(l, pose);
  const c = l.form === 'child';
  const t = s.toW([c ? -0.1 : -0.12, c ? -0.03 : -0.05]);
  const w = s.toW([c ? -0.13 : -0.15, c ? -0.08 : -0.09]);
  return { tail: { x: t[0], y: t[1] }, sash: { x: w[0], y: w[1] } };
};

/** Colours the runtime (tail, sash ribbons) shares with the baked art. */
export const heroColors = (l: HeroLook) => {
  const P = palFor(l);
  return {
    tail: mix(P.skin, P.skinSh, 0.22),
    tailSh: mix(P.skinSh, '#000000', 0.15),
    tailHi: P.skinRim,
    tuft: mix(P.skinSh, P.hair, 0.45),
    sash: P.sash,
    sashSh: P.sashSh,
    gold: P.gold,
  };
};

/** Where the head pivot sits in body coords, and its tilt, for a pose (used by HeroView). */
export const headAnchor = (l: HeroLook, pose: HeroPose): { x: number; y: number; rot: number } => {
  const s = skeleton(l, pose);
  const up = l.form === 'child' ? 0.035 : 0.05;
  const p = add(s.neck, rot([0.0, -up], s.lean));
  return { x: p[0], y: p[1], rot: s.lean * 0.5 + s.headTilt };
};

// ------------------------------------------------------------------ painting helpers

/** texture px per wu while painting (shadow blur and offsets are in device px) */
let PX = 100;
const OFF = 4000;

/** Fill a path with a soft (blurred) edge: the canvas shadow trick, works everywhere. */
const softFill = (g: Ctx, path: Path2D, color: string, blurWu: number, dx = 0, dy = 0) => {
  g.save();
  const m = g.getTransform();
  g.setTransform(1, 0, 0, 1, -OFF, 0);
  g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  g.translate(dx, dy);
  g.shadowColor = color;
  g.shadowBlur = Math.max(0.01, blurWu * PX);
  g.shadowOffsetX = OFF;
  g.shadowOffsetY = 0;
  g.fillStyle = '#000';
  g.fill(path);
  g.restore();
};

const line = (g: Ctx, path: Path2D, lw: number, color = INK, alpha = 1) => {
  g.save();
  g.globalAlpha = alpha;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.stroke(path);
  g.restore();
};

type Shade = {
  base: string;
  sh: string;
  rim?: string;
  rimA?: number;
  hi?: string;
  /** highlight centre & radius (wu) */
  hiAt?: [number, number, number];
  /** shadow width (wu) */
  s?: number;
  lw?: number;
  noLine?: boolean;
};

/** Paint a shaded, ink-lined part. Light comes from the upper front (right). */
const part = (g: Ctx, path: Path2D, o: Shade) => {
  const s = o.s ?? 0.03;
  g.save();
  g.clip(path);
  g.fillStyle = o.sh;
  g.fill(path);
  if (o.rim) {
    // warm rim on the back edge, then the shadow band, then the lit base
    g.save();
    g.globalAlpha = o.rimA ?? 1;
    g.fillStyle = o.rim;
    g.fill(path);
    g.restore();
    softFill(g, path, o.sh, s * 0.25, s * 0.28, -s * 0.05);
  }
  softFill(g, path, o.base, s * 0.55, s, -s * 0.75);
  if (o.hi && o.hiAt) {
    const [x, y, r] = o.hiAt;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, o.hi);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalAlpha = 0.75;
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.restore();
  if (!o.noLine) line(g, path, o.lw ?? LW);
};

const LW = 0.016;

const ellipseP = (cx: number, cy: number, rx: number, ry: number, a = 0) => {
  const p = new Path2D();
  p.ellipse(cx, cy, Math.max(0.0001, rx), Math.max(0.0001, ry), a, 0, Math.PI * 2);
  return p;
};

const curve = (pts: J[], closed = false) => {
  // smooth Catmull-Rom → bezier through points
  const p = new Path2D();
  const n = pts.length;
  const at = (i: number): J => {
    const q = closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    return q ?? [0, 0];
  };
  const p0 = at(0);
  p.moveTo(p0[0], p0[1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = at(i - 1);
    const b = at(i);
    const c = at(i + 1);
    const d = at(i + 2);
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) p.closePath();
  return p;
};

/**
 * A muscular limb along joints a→b→c. prof(u) gives [anterior, posterior] half-widths
 * along the limb (u 0..1). The anterior side is the side the joint flexes toward.
 */
const limbPath = (a: J, b: J, c: J, prof: (u: number) => [number, number], flexSign: 1 | -1) => {
  const N = 22;
  const pts: J[] = [];
  // Catmull-Rom centreline through the three joints
  const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const split = l1 / (l1 + l2);
  const cr = (p0: J, p1: J, p2: J, p3: J, t: number): J => {
    const t2 = t * t;
    const t3 = t2 * t;
    const f = (i: 0 | 1) => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3);
    return [f(0), f(1)];
  };
  const a0: J = add(a, [a[0] - b[0], a[1] - b[1]]);
  const c1: J = add(c, [c[0] - b[0], c[1] - b[1]]);
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push(u <= split ? cr(a0, a, b, c, u / split) : cr(a, b, c, c1, (u - split) / (1 - split)));
  }
  const left: J[] = [];
  const right: J[] = [];
  for (let i = 0; i <= N; i++) {
    const p = pts[i] ?? a;
    const q0 = pts[Math.max(0, i - 1)] ?? a;
    const q1 = pts[Math.min(N, i + 1)] ?? c;
    const tx = q1[0] - q0[0];
    const ty = q1[1] - q0[1];
    const tl = Math.hypot(tx, ty) || 1;
    // anterior normal: rotate the tangent toward the flexing side
    const nx = (-ty / tl) * -flexSign;
    const ny = (tx / tl) * -flexSign;
    const [wa, wp] = prof(i / N);
    left.push([p[0] + nx * wa, p[1] + ny * wa]);
    right.push([p[0] - nx * wp, p[1] - ny * wp]);
  }
  const outline = [...left, ...right.reverse()];
  return curve(outline, true);
};

// width profiles (half widths, wu) — adult values, scaled by build
const bump = (u: number, c: number, w: number) => Math.max(0, 1 - ((u - c) / w) ** 2);

/** M = muscle mass (0.8 lean … 1.5 colossal) */
const armProf = (M: number) => (u: number): [number, number] => {
  const k = 0.98 + 0.55 * (M - 0.8);
  const m = 0.4 + 1.7 * (M - 0.8);
  // deltoid → biceps (anterior) / triceps (posterior) → elbow → forearm swell → wrist
  const ant = 0.034 + 0.02 * bump(u, 0.04, 0.13) * m + 0.014 * bump(u, 0.28, 0.17) * m - 0.008 * bump(u, 0.53, 0.06) + 0.012 * bump(u, 0.66, 0.16) * m - 0.012 * u;
  const pos = 0.036 + 0.02 * bump(u, 0.05, 0.13) * m + 0.012 * bump(u, 0.24, 0.18) * m - 0.006 * bump(u, 0.53, 0.06) + 0.008 * bump(u, 0.64, 0.16) * m - 0.014 * u;
  return [ant * k, pos * k];
};

const legProf = (M: number) => (u: number): [number, number] => {
  const k = 1.08 + 0.42 * (M - 0.8);
  const m = 0.5 + 1.5 * (M - 0.8);
  // thigh (quads front) → knee → calf (posterior) → ankle
  const ant = 0.06 + 0.014 * bump(u, 0.2, 0.25) * m - 0.022 * u - 0.008 * bump(u, 0.5, 0.06) + 0.004 * bump(u, 0.62, 0.15) - 0.012 * bump(u, 0.95, 0.12);
  const pos = 0.058 + 0.01 * bump(u, 0.15, 0.25) * m - 0.026 * u + 0.02 * bump(u, 0.64, 0.14) * m - 0.008 * bump(u, 0.95, 0.12);
  return [ant * k, pos * k];
};

const childArmProf = (u: number): [number, number] => {
  const w = 0.038 + 0.008 * bump(u, 0.25, 0.3) + 0.006 * bump(u, 0.72, 0.25) - 0.01 * u;
  return [w, w];
};
const childLegProf = (u: number): [number, number] => {
  const w = 0.066 + 0.01 * bump(u, 0.2, 0.3) - 0.022 * u + 0.01 * bump(u, 0.68, 0.18);
  return [w, w * 1.02];
};

// ------------------------------------------------------------------ body parts

const skinShade = (P: Pal, s: number, hiAt: [number, number, number]): Shade => ({ base: P.skin, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA, hi: P.skinHi, hiAt, s });

const drawHand = (g: Ctx, wr: J, ang: number, kind: Hand, sz: number, P: Pal, far: boolean) => {
  // ang: forearm direction angle (dir convention)
  g.save();
  g.translate(wr[0], wr[1]);
  // rotate so local +y runs along the forearm
  g.rotate(-ang);
  const base = far ? mix(P.skin, P.skinSh, 0.35) : P.skin;
  const sh: Shade = { base, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA * 0.7, s: sz * 0.5 };
  if (kind === 'fist' || kind === 'grip') {
    const p = new Path2D();
    p.moveTo(-sz * 0.85, sz * 0.15);
    p.bezierCurveTo(-sz * 1.0, sz * 1.05, -sz * 0.35, sz * 1.5, sz * 0.25, sz * 1.35);
    p.bezierCurveTo(sz * 0.95, sz * 1.2, sz * 1.0, sz * 0.4, sz * 0.75, sz * 0.05);
    p.closePath();
    part(g, p, sh);
    // knuckles + thumb
    const k = new Path2D();
    k.moveTo(-sz * 0.6, sz * 0.95);
    k.quadraticCurveTo(-sz * 0.1, sz * 1.25, sz * 0.5, sz * 1.0);
    line(g, k, LW * 0.6, INK, 0.7);
    const t = new Path2D();
    t.moveTo(sz * 0.7, sz * 0.35);
    t.quadraticCurveTo(sz * 0.25, sz * 0.55, sz * 0.05, sz * 0.95);
    line(g, t, LW * 0.7);
  } else {
    // open hand: palm + fingers together (folk mitten), thumb apart
    const p = new Path2D();
    p.moveTo(-sz * 0.75, sz * 0.1);
    p.bezierCurveTo(-sz * 0.95, sz * 1.1, -sz * 0.7, sz * 2.0, -sz * 0.1, sz * 2.05);
    p.bezierCurveTo(sz * 0.45, sz * 2.1, sz * 0.8, sz * 1.4, sz * 0.7, sz * 0.9);
    p.lineTo(sz * 0.7, sz * 0.1);
    p.closePath();
    part(g, p, sh);
    const th = new Path2D();
    th.moveTo(sz * 0.6, sz * 0.35);
    th.quadraticCurveTo(sz * 1.35, sz * 0.55, sz * 1.25, sz * 1.0);
    th.quadraticCurveTo(sz * 0.95, sz * 1.05, sz * 0.65, sz * 0.85);
    part(g, th, sh);
    for (const fx of [-0.3, 0.12]) {
      const f = new Path2D();
      f.moveTo(sz * fx, sz * 1.35);
      f.lineTo(sz * fx, sz * 1.95);
      line(g, f, LW * 0.5, INK, 0.6);
    }
  }
  g.restore();
};

const bangle = (g: Ctx, a: J, b: J, t: number, w: number, P: Pal, thick = 0.018) => {
  // a gold band across a limb at fraction t between joints a and b
  const c = lerpJ(a, b, t);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const p = ellipseP(c[0], c[1], thick, w, ang);
  part(g, p, { base: P.gold, sh: P.goldSh, hi: P.goldHi, hiAt: [c[0] + 0.006, c[1] - w * 0.4, w * 0.8], s: thick * 0.8, lw: LW * 0.8 });
};

const drawFoot = (g: Ctx, an: J, shinA: number, point: number, sz: number, P: Pal, far: boolean, withAnklet: boolean) => {
  const fa = shinA + Math.PI / 2 - point;
  g.save();
  g.translate(an[0], an[1]);
  g.rotate(-fa);
  // local +y = toes direction
  const p = new Path2D();
  p.moveTo(-sz * 0.42, -sz * 0.35);
  p.bezierCurveTo(-sz * 0.7, sz * 0.25, -sz * 0.62, sz * 1.3, -sz * 0.35, sz * 2.05);
  p.bezierCurveTo(-sz * 0.2, sz * 2.4, sz * 0.32, sz * 2.35, sz * 0.36, sz * 1.95);
  p.bezierCurveTo(sz * 0.42, sz * 1.2, sz * 0.5, sz * 0.25, sz * 0.48, -sz * 0.35);
  p.closePath();
  part(g, p, { base: far ? mix(P.skin, P.skinSh, 0.35) : P.skin, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA * 0.6, s: sz * 0.35 });
  // toe hint
  const t = new Path2D();
  t.moveTo(sz * 0.05, sz * 1.9);
  t.lineTo(sz * 0.12, sz * 2.25);
  line(g, t, LW * 0.5, INK, 0.6);
  g.restore();
  if (withAnklet) {
    const ang = shinA;
    const c = add(an, dir(ang + Math.PI, sz * 0.25));
    const e = ellipseP(c[0], c[1], sz * 0.62, sz * 0.2, -ang + Math.PI / 2);
    part(g, e, { base: P.gold, sh: P.goldSh, hi: P.goldHi, hiAt: [c[0] + 0.01, c[1] - 0.01, sz * 0.4], s: sz * 0.15, lw: LW * 0.8 });
    for (let i = -1; i <= 1; i++) {
      const b = add(c, dir(ang + Math.PI / 2, i * sz * 0.34));
      const bb = add(b, dir(ang, sz * 0.24));
      g.beginPath();
      g.arc(bb[0], bb[1], sz * 0.1, 0, Math.PI * 2);
      g.fillStyle = P.gold;
      g.fill();
      g.lineWidth = LW * 0.5;
      g.strokeStyle = INK;
      g.stroke();
    }
  }
};

const drawArm = (g: Ctx, s: Skel, l: HeroLook, P: Pal, front: boolean, grown: boolean) => {
  const child = l.form === 'child';
  const sh = front ? s.shF : s.shB;
  const el = front ? s.elF : s.elB;
  const wr = front ? s.wrF : s.wrB;
  const a = front ? s.armFa : s.armBa;
  const M = muscle(l, grown);
  const prof = child ? childArmProf : armProf(M);
  const path = limbPath(sh, el, wr, prof, 1);
  const far = !front;
  const mid = lerpJ(sh, el, 0.3);
  part(g, path, {
    base: far ? mix(P.skin, P.skinSh, 0.3) : P.skin,
    sh: P.skinSh,
    rim: P.skinRim,
    rimA: P.rimA * (far ? 0.6 : 1),
    hi: P.skinHi,
    hiAt: [mid[0] + 0.02, mid[1] - 0.01, child ? 0.05 : 0.04 + 0.04 * M],
    s: child ? 0.022 : 0.028,
  });
  if (!child) {
    const def = Math.min(0.9, 0.25 + 0.5 * (M - 0.8));
    // deltoid cap, biceps/triceps split, forearm brachioradialis
    const n = dir(a[0] + Math.PI / 2, 0.03 + 0.008 * M);
    const p1 = lerpJ(sh, el, 0.3);
    const d = new Path2D();
    d.moveTo(p1[0] - n[0], p1[1] - n[1]);
    d.quadraticCurveTo(p1[0] + n[0] * 0.2, p1[1] + n[1] * 0.2 + 0.012, p1[0] + n[0] * 0.95, p1[1] + n[1] * 0.95);
    line(g, d, LW * 0.6, INK, def);
    const p2 = lerpJ(sh, el, 0.55);
    const p3 = lerpJ(sh, el, 0.9);
    const bi = new Path2D();
    bi.moveTo(p2[0] + n[0] * 0.15, p2[1] + n[1] * 0.15);
    bi.quadraticCurveTo(lerpJ(p2, p3, 0.5)[0] - n[0] * 0.1, lerpJ(p2, p3, 0.5)[1] - n[1] * 0.1, p3[0] + n[0] * 0.3, p3[1] + n[1] * 0.3);
    line(g, bi, LW * 0.5, INK, def * 0.7);
    const fa0 = a[0] + a[1];
    const nf = dir(fa0 + Math.PI / 2, 0.025 + 0.006 * M);
    const q = lerpJ(el, wr, 0.15);
    const q2 = lerpJ(el, wr, 0.55);
    const fo = new Path2D();
    fo.moveTo(q[0] + nf[0] * 0.8, q[1] + nf[1] * 0.8);
    fo.quadraticCurveTo(lerpJ(q, q2, 0.5)[0] + nf[0] * 0.1, lerpJ(q, q2, 0.5)[1] + nf[1] * 0.1, q2[0] - nf[0] * 0.2, q2[1] - nf[1] * 0.2);
    line(g, fo, LW * 0.5, INK, def * 0.6);
    if (l.build === 'fierce' || grown) {
      // veins on the forearm (battle form / colossal)
      const v = new Path2D();
      const v0 = lerpJ(el, wr, 0.25);
      const v1 = lerpJ(el, wr, 0.72);
      v.moveTo(v0[0] - nf[0] * 0.3, v0[1] - nf[1] * 0.3);
      v.bezierCurveTo(v0[0] + nf[0] * 0.2, v0[1] + nf[1] * 0.2 + 0.02, v1[0] - nf[0] * 0.5, v1[1] - nf[1] * 0.5 - 0.02, v1[0] + nf[0] * 0.1, v1[1] + nf[1] * 0.1);
      line(g, v, LW * 0.55, mix(P.skinSh, '#5A2A40', 0.3), 0.7);
      line(g, v, LW * 0.22, P.skinRim, 0.5);
    }
    if (l.build === 'fierce' && front) {
      // sweat glints on the shoulder
      for (const [t, o] of [
        [0.12, 0.6],
        [0.2, 0.2],
      ] as const) {
        const c = add(lerpJ(sh, el, t), [n[0] * o, n[1] * o]);
        g.fillStyle = 'rgba(255,250,235,0.9)';
        g.fill(ellipseP(c[0], c[1], 0.006, 0.01, 0.4));
      }
    }
  }
  const w = (child ? 0.036 : 0.037 + 0.008 * M) * (grown ? 1.05 : 1);
  // armband (bajuband) high on the upper arm, bangle at the wrist
  bangle(g, sh, el, 0.4, w, P, child ? 0.013 : 0.016);
  if (!child) bangle(g, sh, el, 0.48, w * 0.95, P, 0.009);
  bangle(g, el, wr, 0.86, w * 0.78, P, child ? 0.012 : 0.015);
  const holds = s.mace && s.mace.hand === (front ? 'F' : 'B');
  let hand: Hand = front ? s.p.handF : s.p.handB;
  if (holds) hand = 'grip';
  if (front && l.mountain) hand = 'palmUp';
  const fa = a[0] + a[1];
  const hs = child ? 0.036 : 0.038 + 0.004 * M;
  drawHand(g, wr, fa, hand, hs, P, far);
  if (front && l.ring) {
    // Rama's signet ring: gold band with an emerald seal across the fingers
    const rc = add(wr, dir(fa, hs * (hand === 'fist' || hand === 'grip' ? 1.05 : 1.45)));
    const rb = ellipseP(rc[0], rc[1], hs * 0.85, hs * 0.3, -fa + Math.PI / 2);
    g.save();
    g.lineWidth = LW * 1.8;
    g.strokeStyle = INK;
    g.stroke(rb);
    g.lineWidth = LW * 1.0;
    g.strokeStyle = '#FFD45A';
    g.stroke(rb);
    g.restore();
    const st = add(rc, dir(fa + Math.PI / 2, hs * 0.55));
    g.fillStyle = INK;
    g.fill(ellipseP(st[0], st[1], hs * 0.38, hs * 0.38));
    g.fillStyle = '#FFE48A';
    g.fill(ellipseP(st[0], st[1], hs * 0.28, hs * 0.28));
    g.fillStyle = '#2E9A6A';
    g.fill(ellipseP(st[0], st[1], hs * 0.17, hs * 0.17));
    g.fillStyle = '#FFFFFF';
    g.fill(ellipseP(st[0] + hs * 0.08, st[1] - hs * 0.08, hs * 0.07, hs * 0.07));
  }
};

const drawLeg = (g: Ctx, s: Skel, l: HeroLook, P: Pal, front: boolean, grown: boolean) => {
  const child = l.form === 'child';
  const hp = front ? s.hipF : s.hipB;
  const kn = front ? s.knF : s.knB;
  const an = front ? s.anF : s.anB;
  const leg = front ? s.p.legF : s.p.legB;
  const M = muscle(l, grown);
  const prof = child ? childLegProf : legProf(M);
  const path = limbPath(hp, kn, an, prof, -1);
  const far = !front;
  const mid = lerpJ(kn, an, 0.35);
  part(g, path, {
    base: far ? mix(P.skin, P.skinSh, 0.3) : P.skin,
    sh: P.skinSh,
    rim: P.skinRim,
    rimA: P.rimA * (far ? 0.6 : 1),
    hi: P.skinHi,
    hiAt: [mid[0] + 0.02, mid[1], 0.06],
    s: child ? 0.026 : 0.032,
  });
  if (!child) {
    const def = Math.min(0.85, 0.3 + 0.5 * (M - 0.8));
    // kneecap, calf split, quad sweep
    const k = new Path2D();
    const kp = add(kn, dir(leg[0] + Math.PI / 2, 0.035));
    k.arc(kp[0], kp[1], 0.022, -leg[0] - 0.3, -leg[0] + 1.6);
    line(g, k, LW * 0.5, INK, def);
    const sa = leg[0] + leg[1];
    const nc = dir(sa - Math.PI / 2, 0.03 + 0.008 * M);
    const c0 = lerpJ(kn, an, 0.2);
    const c1 = lerpJ(kn, an, 0.55);
    const cf = new Path2D();
    cf.moveTo(c0[0] + nc[0] * 0.3, c0[1] + nc[1] * 0.3);
    cf.quadraticCurveTo(lerpJ(c0, c1, 0.5)[0] + nc[0] * 0.7, lerpJ(c0, c1, 0.5)[1] + nc[1] * 0.7, c1[0] + nc[0] * 0.5, c1[1] + nc[1] * 0.5);
    line(g, cf, LW * 0.5, INK, def * 0.7);
    if (M >= 1.1) {
      const q = new Path2D();
      const a0 = lerpJ(hp, kn, 0.55);
      const b0 = lerpJ(hp, kn, 0.9);
      const n = dir(leg[0] + Math.PI / 2, 0.028);
      q.moveTo(a0[0] + n[0], a0[1] + n[1]);
      q.quadraticCurveTo(b0[0] + n[0] * 0.2, b0[1] + n[1] * 0.2, b0[0] + n[0] * 1.2, b0[1] + n[1] * 1.2);
      line(g, q, LW * 0.5, INK, def * 0.7);
    }
  }
  drawFoot(g, an, leg[0] + leg[1], front ? s.p.pointF : s.p.pointB, child ? 0.038 : 0.046, P, far, true);
};

/** Cloth over one thigh (the dhoti leg), following the thigh. */
const drawThighCloth = (g: Ctx, s: Skel, l: HeroLook, P: Pal, front: boolean) => {
  const child = l.form === 'child';
  const hp = front ? s.hipF : s.hipB;
  const kn = front ? s.knF : s.knB;
  const a = (front ? s.p.legF : s.p.legB)[0];
  const len = child ? 0.42 : 0.55;
  const end = lerpJ(hp, kn, len);
  const w0 = child ? 0.085 : 0.1;
  const w1 = child ? 0.075 : 0.085;
  const n = dir(a + Math.PI / 2, 1);
  const top = add(hp, dir(a + Math.PI, 0.05));
  const p = new Path2D();
  p.moveTo(top[0] + n[0] * w0, top[1] + n[1] * w0);
  p.quadraticCurveTo(end[0] + n[0] * (w1 + 0.02), end[1] + n[1] * (w1 + 0.02) - 0.02, end[0] + n[0] * w1, end[1] + n[1] * w1);
  // hem with a gentle scallop
  const h1 = add(end, dir(a, 0.02));
  p.quadraticCurveTo(h1[0], h1[1], end[0] - n[0] * w1, end[1] - n[1] * w1);
  p.quadraticCurveTo(end[0] - n[0] * (w1 + 0.02), end[1] - n[1] * (w1 + 0.02) - 0.02, top[0] - n[0] * w0, top[1] - n[1] * w0);
  p.closePath();
  part(g, p, { base: front ? P.cloth : mix(P.cloth, P.clothSh, 0.35), sh: P.clothSh, hi: P.clothHi, hiAt: [lerpJ(top, end, 0.4)[0] + 0.03, lerpJ(top, end, 0.4)[1], 0.08], s: 0.035 });
  // gold border at the hem
  const b = new Path2D();
  b.moveTo(end[0] + n[0] * w1, end[1] + n[1] * w1);
  b.quadraticCurveTo(h1[0], h1[1], end[0] - n[0] * w1, end[1] - n[1] * w1);
  line(g, b, LW * 2.6, INK);
  line(g, b, LW * 1.4, P.gold);
  // pleat folds
  for (const f of [-0.35, 0.3]) {
    const q = new Path2D();
    const t0 = add(top, [n[0] * w0 * f, n[1] * w0 * f]);
    const t1 = add(end, [n[0] * w1 * (f + 0.15), n[1] * w1 * (f + 0.15)]);
    q.moveTo(t0[0], t0[1]);
    q.quadraticCurveTo(lerpJ(t0, t1, 0.5)[0] + 0.01, lerpJ(t0, t1, 0.5)[1], t1[0], t1[1]);
    line(g, q, LW * 0.55, P.clothSh, 0.9);
  }
};

const drawTorso = (g: Ctx, s: Skel, l: HeroLook, P: Pal, grown: boolean) => {
  const child = l.form === 'child';
  g.save();
  g.translate(s.hip[0], s.hip[1]);
  g.rotate(s.lean);
  const M = muscle(l, grown);
  const m = 1 + 0.18 * (M - 0.8);
  const pf = 1 + 0.45 * (M - 0.8);
  // overall chest breadth: lean young man → mighty Veera chest
  if (!child) g.scale(torsoW(M), 1);
  let path: Path2D;
  if (child) {
    path = curve(
      [
        [0.03, -0.455],
        [0.1, -0.425],
        [0.13, -0.37],
        [0.15, -0.26],
        [0.185, -0.15],
        [0.16, -0.05],
        [0.11, 0.035],
        [-0.11, 0.035],
        [-0.13, -0.06],
        [-0.115, -0.17],
        [-0.135, -0.3],
        [-0.125, -0.4],
        [-0.05, -0.455],
      ],
      true,
    );
  } else {
    // heroic V: broad shoulders, deep chest, narrow waist
    path = curve(
      [
        [0.06, -0.635],
        [0.17 * m, -0.58],
        [0.215 * m, -0.5],
        [0.2 * m * pf, -0.39],
        [0.15 * pf, -0.31],
        [0.115, -0.2],
        [0.12, -0.08],
        [0.14, 0.03],
        [-0.135, 0.03],
        [-0.12, -0.08],
        [-0.105, -0.19],
        [-0.165 * m, -0.33],
        [-0.195 * m, -0.47],
        [-0.15 * m, -0.585],
        [-0.04, -0.635],
      ],
      true,
    );
  }
  part(g, path, { ...skinShade(P, child ? 0.05 : 0.06, child ? [0.06, -0.18, 0.12] : [0.09, -0.43, 0.12]), lw: LW });
  if (child) {
    // soft belly + navel
    const b = new Path2D();
    b.moveTo(0.06, -0.24);
    b.quadraticCurveTo(0.17, -0.15, 0.12, -0.05);
    line(g, b, LW * 0.5, INK, 0.35);
    const nv = ellipseP(0.115, -0.1, 0.008, 0.011);
    g.fillStyle = 'rgba(43,26,18,0.7)';
    g.fill(nv);
  } else {
    const a = Math.min(0.95, 0.3 + 0.6 * (M - 0.8));
    // clavicle, pectoral, sternum, abdominals, navel, serratus
    const c = new Path2D();
    c.moveTo(0.04, -0.585);
    c.quadraticCurveTo(0.11, -0.57, 0.17 * m, -0.555);
    line(g, c, LW * 0.5, INK, a * 0.8);
    // pectoral: a firm, squarish plate (sternum → lower edge → armpit)
    const pec = new Path2D();
    pec.moveTo(0.035, -0.54);
    pec.lineTo(0.04, -0.45);
    pec.quadraticCurveTo(0.1, -0.415, 0.2 * m * pf, -0.44);
    line(g, pec, LW * 0.75, INK, a);
    g.save();
    g.clip(path);
    const sp = new Path2D();
    sp.moveTo(0.04, -0.445);
    sp.quadraticCurveTo(0.1, -0.41, 0.22, -0.435);
    sp.lineTo(0.22, -0.415);
    sp.quadraticCurveTo(0.1, -0.39, 0.04, -0.425);
    sp.closePath();
    softFill(g, sp, 'rgba(120,40,14,0.4)', 0.01);
    g.restore();
    const ab = new Path2D();
    ab.moveTo(0.06, -0.33);
    ab.quadraticCurveTo(0.06, -0.2, 0.075, -0.07);
    line(g, ab, LW * 0.45, INK, a * 0.6);
    for (const y of M >= 1.1 ? [-0.29, -0.22, -0.15] : [-0.27, -0.19]) {
      const r = new Path2D();
      r.moveTo(0.075, y);
      r.quadraticCurveTo(0.1, y + 0.012, 0.125, y - 0.004);
      line(g, r, LW * 0.45, INK, a * 0.65);
    }
    const nv = ellipseP(0.095, -0.075, 0.007, 0.011);
    g.fillStyle = 'rgba(43,26,18,0.75)';
    g.fill(nv);
    if (M >= 1.1) {
      for (const y of [-0.36, -0.32, -0.28]) {
        const r = new Path2D();
        r.moveTo(0.16, y);
        r.lineTo(0.135, y + 0.03);
        line(g, r, LW * 0.45, INK, 0.5);
      }
    }
  }
  g.restore();
};

const drawNeck = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  const child = l.form === 'child';
  const w = child ? 0.05 : 0.056 + 0.04 * (muscle(l, false) - 0.8);
  const top = add(s.neck, rot([0.01, child ? -0.06 : -0.085], s.lean + s.headTilt * 0.4));
  const bot = add(s.neck, rot([0, 0.05], s.lean));
  const a = Math.atan2(top[0] - bot[0], -(top[1] - bot[1]));
  const n = [Math.cos(a), Math.sin(a)] as J;
  const p = new Path2D();
  p.moveTo(bot[0] - n[0] * w * 1.25, bot[1] - n[1] * w * 1.25);
  p.lineTo(top[0] - n[0] * w, top[1] - n[1] * w);
  p.lineTo(top[0] + n[0] * w, top[1] + n[1] * w);
  p.lineTo(bot[0] + n[0] * w * 1.3, bot[1] + n[1] * w * 1.3);
  p.closePath();
  part(g, p, { base: mix(P.skin, P.skinSh, 0.2), sh: P.skinSh, rim: P.skinRim, rimA: P.rimA, s: 0.04 });
  if (!child) {
    const m = new Path2D();
    m.moveTo(top[0] - n[0] * w * 0.4, top[1] - n[1] * w * 0.4);
    m.quadraticCurveTo(lerpJ(top, bot, 0.5)[0] + 0.01, lerpJ(top, bot, 0.5)[1], bot[0] + n[0] * w * 0.7, bot[1] + n[1] * w * 0.7);
    line(g, m, LW * 0.5, INK, 0.45);
  }
};

const drawWaist = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  const child = l.form === 'child';
  g.save();
  g.translate(s.hip[0], s.hip[1]);
  g.rotate(s.lean);
  const w = child ? 0.14 : 0.155;
  const top = child ? -0.1 : -0.1;
  // the wrap around the pelvis
  const p = curve(
    [
      [-w, top],
      [0, top + 0.012],
      [w + 0.01, top - 0.005],
      [w + 0.03, 0.04],
      [w - 0.02, 0.1],
      [0.0, 0.08],
      [-w + 0.01, 0.1],
      [-w - 0.03, 0.04],
    ],
    true,
  );
  part(g, p, { base: P.cloth, sh: P.clothSh, hi: P.clothHi, hiAt: [0.06, -0.04, 0.1], s: 0.045 });
  // folds
  for (const fx of [-0.06, 0.03, 0.1]) {
    const f = new Path2D();
    f.moveTo(fx, top + 0.03);
    f.quadraticCurveTo(fx + 0.02, 0.0, fx - 0.005, 0.07);
    line(g, f, LW * 0.5, P.clothSh, 0.9);
  }
  // gold border band (kamarband) + sash knot at the front
  const band = new Path2D();
  band.moveTo(-w - 0.005, top + 0.005);
  band.quadraticCurveTo(0, top + 0.03, w + 0.015, top + 0.0);
  line(g, band, LW * 3.2, INK);
  line(g, band, LW * 2.0, P.gold);
  for (let i = -3; i <= 3; i++) {
    const x = i * w * 0.28;
    const y = top + 0.015 - (i * i) * 0.0005;
    g.beginPath();
    g.arc(x, y, 0.007, 0, Math.PI * 2);
    g.fillStyle = i === 0 ? VERM : P.goldHi;
    g.fill();
  }
  // front knot of the sash
  const kn = ellipseP(w * 0.55, top + 0.03, 0.03, 0.022, -0.3);
  part(g, kn, { base: P.sash, sh: P.sashSh, s: 0.02, lw: LW * 0.8 });
  g.restore();
};

/** Front pleat (kachha) hanging from the waist between the legs. */
const drawPleat = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  const child = l.form === 'child';
  const o = s.toW([child ? 0.06 : 0.07, -0.07]);
  const len = child ? 0.2 : 0.32;
  const a = s.lean * 0.4 - s.p.pleat;
  const end = add(o, dir(a, len));
  const n = dir(a + Math.PI / 2, 1);
  const w0 = child ? 0.035 : 0.04;
  const w1 = child ? 0.05 : 0.062;
  const p = new Path2D();
  p.moveTo(o[0] - n[0] * w0, o[1] - n[1] * w0);
  p.quadraticCurveTo(lerpJ(o, end, 0.5)[0] - n[0] * w0 * 1.1, lerpJ(o, end, 0.5)[1] - n[1] * w0 * 1.1, end[0] - n[0] * w1, end[1] - n[1] * w1);
  p.lineTo(end[0] + n[0] * w1, end[1] + n[1] * w1);
  p.quadraticCurveTo(lerpJ(o, end, 0.5)[0] + n[0] * w0 * 1.1, lerpJ(o, end, 0.5)[1] + n[1] * w0 * 1.1, o[0] + n[0] * w0, o[1] + n[1] * w0);
  p.closePath();
  part(g, p, { base: P.cloth, sh: P.clothSh, hi: P.clothHi, hiAt: [o[0] + 0.02, o[1] + len * 0.3, 0.06], s: 0.03 });
  const hem = new Path2D();
  hem.moveTo(end[0] - n[0] * w1, end[1] - n[1] * w1);
  hem.lineTo(end[0] + n[0] * w1, end[1] + n[1] * w1);
  line(g, hem, LW * 2.6, INK);
  line(g, hem, LW * 1.4, P.gold);
  const c = new Path2D();
  c.moveTo(o[0], o[1]);
  c.lineTo(end[0], end[1]);
  line(g, c, LW * 0.5, P.clothSh, 0.9);
};

const drawThread = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  // yajnopavita: from the far shoulder across the chest to the near hip
  const child = l.form === 'child';
  g.save();
  g.translate(s.hip[0], s.hip[1]);
  g.rotate(s.lean);
  const p = new Path2D();
  if (child) {
    p.moveTo(-0.05, -0.44);
    p.quadraticCurveTo(0.02, -0.25, 0.14, -0.1);
  } else {
    p.moveTo(-0.07, -0.62);
    p.bezierCurveTo(-0.02, -0.48, 0.06, -0.3, 0.145, -0.1);
  }
  line(g, p, LW * 1.9, 'rgba(43,26,18,0.55)');
  line(g, p, LW * 0.9, P.thread);
  g.restore();
};

const drawNecklace = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  const child = l.form === 'child';
  g.save();
  g.translate(s.hip[0], s.hip[1]);
  g.rotate(s.lean);
  if (child) {
    // a small tiger-claw (vaghnakh) pendant on a red cord
    const c = new Path2D();
    c.moveTo(-0.03, -0.45);
    c.quadraticCurveTo(0.04, -0.37, 0.1, -0.43);
    line(g, c, LW * 0.9, VERM);
    const pd = ellipseP(0.045, -0.39, 0.014, 0.018);
    part(g, pd, { base: P.gold, sh: P.goldSh, s: 0.01, lw: LW * 0.7 });
  } else {
    // two strands of gold beads + a pendant
    for (const [ry, n] of [
      [0.06, 9],
      [0.1, 11],
    ] as const) {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const ang = Math.PI * (0.05 + t * 0.9);
        const x = 0.04 + Math.cos(ang) * 0.13;
        const y = -0.6 + Math.sin(ang) * ry;
        const b = ellipseP(x, y, 0.012, 0.012);
        g.fillStyle = INK;
        g.fill(ellipseP(x, y, 0.017, 0.017));
        g.fillStyle = P.gold;
        g.fill(b);
        g.fillStyle = P.goldHi;
        g.fill(ellipseP(x + 0.004, y - 0.004, 0.004, 0.004));
      }
    }
    const pd = new Path2D();
    pd.moveTo(0.04, -0.505);
    pd.quadraticCurveTo(0.075, -0.48, 0.04, -0.445);
    pd.quadraticCurveTo(0.005, -0.48, 0.04, -0.505);
    part(g, pd, { base: P.gold, sh: P.goldSh, hi: P.goldHi, hiAt: [0.045, -0.49, 0.02], s: 0.01, lw: LW * 0.8 });
    g.fillStyle = VERM;
    g.fill(ellipseP(0.04, -0.478, 0.009, 0.011));
  }
  g.restore();
};

const drawMace = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  // Kubera's gada, held low on the shaft (oversized for the child on Day 3)
  const ms = s.mace;
  if (!ms) return;
  const a = ms.a;
  const child = l.form === 'child';
  const front = ms.hand === 'F';
  const wr = front ? s.wrF : s.wrB;
  const fa = front ? s.armFa[0] + s.armFa[1] : s.armBa[0] + s.armBa[1];
  const grip = add(wr, dir(fa, child ? 0.036 : 0.042));
  const L = child ? 0.95 : 1;
  const butt = add(grip, dir(a + Math.PI, 0.1 * L));
  const neck = add(grip, dir(a, 0.5 * L));
  const head = add(grip, dir(a, 0.64 * L));
  const n = dir(a + Math.PI / 2, 1);
  const sw = 0.022 * L;
  const shaft = new Path2D();
  shaft.moveTo(butt[0] + n[0] * sw, butt[1] + n[1] * sw);
  shaft.lineTo(neck[0] + n[0] * sw * 0.9, neck[1] + n[1] * sw * 0.9);
  shaft.lineTo(neck[0] - n[0] * sw * 0.9, neck[1] - n[1] * sw * 0.9);
  shaft.lineTo(butt[0] - n[0] * sw, butt[1] - n[1] * sw);
  shaft.closePath();
  part(g, shaft, { base: P.gold, sh: P.goldSh, hi: P.goldHi, hiAt: [lerpJ(butt, neck, 0.5)[0], lerpJ(butt, neck, 0.5)[1], 0.08], s: 0.02 });
  for (const t of [0.15, 0.55, 0.9]) {
    const c = lerpJ(butt, neck, t);
    const r = ellipseP(c[0], c[1], 0.034, 0.014, -a + Math.PI / 2);
    part(g, r, { base: P.gold, sh: P.goldSh, s: 0.01, lw: LW * 0.8 });
  }
  // pommel
  const pm = ellipseP(butt[0], butt[1], 0.028, 0.028);
  part(g, pm, { base: P.gold, sh: P.goldSh, s: 0.015, lw: LW * 0.8 });
  // fluted head: an onion-dome bulb with ribs and a finial
  g.save();
  g.translate(head[0], head[1]);
  g.rotate(-a + Math.PI);
  // local: +y toward the grip, -y toward the tip
  const R = 0.135 * L;
  const bulb = new Path2D();
  bulb.moveTo(0, R * 0.95);
  bulb.bezierCurveTo(R * 1.25, R * 0.75, R * 1.25, -R * 0.8, 0, -R * 1.15);
  bulb.bezierCurveTo(-R * 1.25, -R * 0.8, -R * 1.25, R * 0.75, 0, R * 0.95);
  bulb.closePath();
  part(g, bulb, { base: P.gold, sh: P.goldSh, rim: '#FFE7A0', rimA: 0.6, hi: P.goldHi, hiAt: [R * 0.35, -R * 0.35, R * 0.7], s: R * 0.45, lw: LW * 1.1 });
  for (const f of [-0.6, -0.2, 0.2, 0.6]) {
    const r = new Path2D();
    r.moveTo(f * R * 0.5, R * 0.9);
    r.quadraticCurveTo(f * R * 1.35, 0, f * R * 0.5, -R * 1.08);
    line(g, r, LW * 0.6, P.goldSh, 0.9);
  }
  const band = ellipseP(0, R * 0.05, R * 1.02, R * 0.16);
  part(g, band, { base: P.gold, sh: P.goldSh, s: 0.012, lw: LW * 0.8 });
  for (const x of [-0.6, 0, 0.6]) {
    g.fillStyle = x === 0 ? VERM : '#2E7D5A';
    g.fill(ellipseP(x * R, R * 0.05, R * 0.11, R * 0.1));
  }
  const fin = new Path2D();
  fin.moveTo(-R * 0.15, -R * 1.1);
  fin.quadraticCurveTo(0, -R * 1.65, R * 0.15, -R * 1.1);
  fin.closePath();
  part(g, fin, { base: P.gold, sh: P.goldSh, s: 0.01, lw: LW * 0.8 });
  g.restore();
};

const drawMountain = (g: Ctx, s: Skel) => {
  // Dronagiri on the palm: a rocky peak with glowing Sanjeevani herbs
  const hand = s.wrF;
  const a = s.armFa[0] + s.armFa[1];
  const top = add(hand, dir(a, 0.08));
  g.save();
  g.translate(top[0], top[1]);
  g.scale(MOUNT_S, MOUNT_S);
  const base = '#7A5A44';
  const p = new Path2D();
  p.moveTo(-0.36, 0.02);
  p.lineTo(-0.3, -0.12);
  p.lineTo(-0.2, -0.18);
  p.lineTo(-0.12, -0.36);
  p.lineTo(-0.04, -0.3);
  p.lineTo(0.05, -0.5);
  p.lineTo(0.14, -0.34);
  p.lineTo(0.22, -0.28);
  p.lineTo(0.3, -0.12);
  p.lineTo(0.37, 0.0);
  p.bezierCurveTo(0.25, 0.1, -0.24, 0.1, -0.36, 0.02);
  p.closePath();
  part(g, p, { base, sh: '#3E2A22', rim: '#C9A27A', rimA: 0.7, hi: '#B08A66', hiAt: [0.08, -0.3, 0.2], s: 0.08, lw: LW * 1.1 });
  g.save();
  g.clip(p);
  // snow / light on the peaks, ridges, green slopes
  const snow = new Path2D();
  snow.moveTo(-0.02, -0.38);
  snow.lineTo(0.05, -0.5);
  snow.lineTo(0.12, -0.37);
  snow.lineTo(0.07, -0.4);
  snow.lineTo(0.04, -0.35);
  snow.closePath();
  g.fillStyle = '#F2EAD8';
  g.fill(snow);
  const green = new Path2D();
  // forested lower slopes in patches, rock showing through
  green.moveTo(-0.36, 0.02);
  green.quadraticCurveTo(-0.28, -0.1, -0.18, -0.06);
  green.quadraticCurveTo(-0.1, -0.13, -0.04, -0.05);
  green.quadraticCurveTo(0.04, -0.02, 0.1, -0.1);
  green.quadraticCurveTo(0.2, -0.16, 0.26, -0.06);
  green.quadraticCurveTo(0.32, -0.03, 0.37, 0.0);
  green.lineTo(0.37, 0.2);
  green.lineTo(-0.36, 0.2);
  green.closePath();
  softFill(g, green, '#3E7D3A', 0.015);
  for (const [x0, y0, x1, y1] of [
    [-0.25, -0.17, -0.18, -0.08],
    [0.13, -0.3, 0.2, -0.16],
    [-0.06, -0.26, 0.0, -0.14],
  ] as const) {
    const r = new Path2D();
    r.moveTo(x0, y0);
    r.lineTo(x1, y1);
    line(g, r, 0.02, '#A88468', 0.8);
  }
  g.restore();
  for (const [x0, y0, x1, y1] of [
    [-0.12, -0.36, -0.08, -0.12],
    [0.05, -0.5, 0.0, -0.22],
    [0.22, -0.28, 0.14, -0.08],
  ] as const) {
    const r = new Path2D();
    r.moveTo(x0, y0);
    r.lineTo(x1, y1);
    line(g, r, LW * 0.6, INK, 0.6);
  }
  // herbs: tiny trees and glowing sprigs
  for (const [x, y, sz] of [
    [-0.22, -0.06, 0.05],
    [-0.08, -0.04, 0.045],
    [0.18, -0.06, 0.05],
    [0.28, -0.02, 0.04],
  ] as const) {
    const t = ellipseP(x, y - sz, sz * 0.7, sz);
    part(g, t, { base: '#4E8F3E', sh: '#24502A', s: sz * 0.5, lw: LW * 0.7 });
  }
  for (const [x, y] of HERBS) {
    const gr = g.createRadialGradient(x, y, 0, x, y, 0.07);
    gr.addColorStop(0, 'rgba(230,255,150,0.95)');
    gr.addColorStop(0.35, 'rgba(160,240,90,0.5)');
    gr.addColorStop(1, 'rgba(120,220,80,0)');
    g.fillStyle = gr;
    g.fillRect(x - 0.07, y - 0.07, 0.14, 0.14);
    g.fillStyle = '#FFFBD0';
    g.fill(ellipseP(x, y, 0.012, 0.012));
  }
  g.restore();
};

const MOUNT_S = 1.35;

/** Herb glow points on the mountain, relative to the mountain anchor (above the palm). */
const HERBS: J[] = [
  [-0.15, -0.14],
  [0.02, -0.2],
  [0.12, -0.12],
  [-0.02, -0.06],
];

/** Mountain glow anchor in body coords for the herb glow overlay. */
export const mountainAnchor = (l: HeroLook, pose: HeroPose): { x: number; y: number } => {
  const s = skeleton(l, pose);
  const a = s.armFa[0] + s.armFa[1];
  const p = add(s.wrF, dir(a, 0.08));
  return { x: p[0], y: p[1] - 0.2 * MOUNT_S };
};

// ------------------------------------------------------------------ head

type HeadOpts = { expr: HeroExpr; blink: boolean; bruise: boolean; glow: boolean };

const drawHead = (g: Ctx, l: HeroLook, P: Pal, o: HeadOpts) => {
  const child = l.form === 'child';
  const S = child ? 1.14 : 1;
  g.save();
  g.scale(S, S);
  const jaw = l.jaw;
  const e = o.expr;
  const puff = e === 'puff';
  const mFwd = puff ? 0.022 : e === 'bite' ? 0.012 : 0;
  // --- back hair (behind the head)
  if (!child) {
    const h = curve([
      [-0.02, -0.27],
      [-0.12, -0.23],
      [-0.15, -0.13],
      [-0.165, -0.02],
      [-0.15, 0.06],
      [-0.12, 0.0],
      [-0.1, 0.06],
      [-0.07, -0.01],
      [-0.06, -0.08],
      [0.0, -0.16],
    ]);
    h.closePath();
    part(g, h, { base: P.hair, sh: '#0E0806', hi: P.hairHi, hiAt: [-0.12, -0.15, 0.06], s: 0.02 });
    for (const x of [-0.14, -0.11]) {
      const w = new Path2D();
      w.moveTo(x + 0.02, -0.18);
      w.quadraticCurveTo(x - 0.02, -0.08, x, 0.02);
      line(g, w, LW * 0.5, P.hairHi, 0.8);
    }
  }
  // --- ear (behind the skull edge, near side)
  const ear = new Path2D();
  ear.moveTo(-0.03, -0.165);
  ear.bezierCurveTo(-0.085, -0.19, -0.1, -0.11, -0.065, -0.095);
  ear.bezierCurveTo(-0.045, -0.085, -0.035, -0.105, -0.03, -0.11);
  ear.closePath();
  // --- skull + face contour, 3/4 view facing right. Human skull and brow; the vanara
  // shows in the long, rounded upper lip and the forward jaw (muzzle), not a snout.
  const f = mFwd;
  const chinX = 0.142 + jaw * 0.016 + f * 0.5;
  const chinY = -0.03 + jaw * 0.01 + (e === 'bite' ? 0.03 : 0) + (e === 'eager' ? 0.012 : 0) + (e === 'snarl' ? 0.008 : 0);
  const head = new Path2D();
  head.moveTo(-0.1, -0.1);
  head.bezierCurveTo(-0.135, -0.2, -0.07, -0.29, 0.02, -0.29);
  head.bezierCurveTo(0.1, -0.29, 0.14, -0.245, 0.142, -0.195);
  // brow ridge, a short bridge, a broad flat nose
  head.quadraticCurveTo(0.146, -0.172, 0.136, -0.162);
  head.quadraticCurveTo(0.15 + f * 0.5, -0.145, 0.16 + f, -0.126);
  head.quadraticCurveTo(0.166 + f, -0.112, 0.156 + f, -0.106);
  // the vanara upper lip: long and rounded, pushed forward
  head.quadraticCurveTo(0.182 + f, -0.1, 0.18 + f, -0.08);
  head.quadraticCurveTo(0.178 + f, -0.066, 0.166 + f, -0.064);
  if (puff) {
    // hamster cheeks: the whole lower face balloons out
    head.bezierCurveTo(0.225 + f, -0.05, 0.215 + f, 0.045, 0.12, 0.045);
    head.bezierCurveTo(0.04, 0.05, -0.03, 0.01, -0.05, -0.05);
  } else {
    head.quadraticCurveTo(0.17 + f, -0.048, chinX, chinY);
    head.quadraticCurveTo(chinX - 0.008, chinY + 0.026 - jaw * 0.004, 0.1, -0.006 + jaw * 0.006 + (chinY + 0.03) * 0.4);
    if (o.bruise) {
      // Indra's vajra: the near jaw swollen out of line
      head.bezierCurveTo(0.07, 0.03, -0.02, 0.025, -0.045, -0.045);
    } else {
      // jawline back to below the ear (squarer with the marked jaw)
      head.quadraticCurveTo(0.02 - jaw * 0.012, -0.01 + jaw * 0.006, -0.035, -0.06 + jaw * 0.004);
    }
  }
  head.quadraticCurveTo(-0.075, -0.075, -0.1, -0.1);
  head.closePath();

  part(g, ear, { base: P.skin, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA, s: 0.015 });
  const ei = new Path2D();
  ei.moveTo(-0.045, -0.16);
  ei.quadraticCurveTo(-0.08, -0.14, -0.06, -0.11);
  line(g, ei, LW * 0.6, INK, 0.7);

  part(g, head, { base: P.skin, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA, hi: P.skinHi, hiAt: [0.07, -0.24, 0.07], s: 0.04, lw: LW * 1.05 });

  // --- muzzle (lighter, rounded, clipped to the head)
  g.save();
  g.clip(head);
  const mz = new Path2D();
  mz.moveTo(0.035, -0.125);
  mz.bezierCurveTo(0.06, -0.15, 0.11, -0.152, 0.138 + f * 0.5, -0.148);
  mz.lineTo(0.26, -0.13);
  mz.lineTo(0.26, 0.06);
  mz.lineTo(puff ? -0.02 : 0.05, 0.06);
  mz.bezierCurveTo(puff ? -0.03 : 0.02, -0.03, 0.015, -0.1, 0.035, -0.125);
  mz.closePath();
  g.fillStyle = P.muzzleSh;
  g.fill(mz);
  softFill(g, mz, P.muzzle, 0.014, 0.012, -0.012);
  // around-the-eye lighter mask (keeps eyes legible on saffron skin)
  softFill(g, ellipseP(0.085, -0.174, 0.075, 0.03, -0.05), mix(P.skin, P.muzzle, 0.45), 0.018);
  if (puff) {
    // stuffed-cheek shine and flush
    softFill(g, ellipseP(0.08, -0.03, 0.06, 0.04), 'rgba(232,96,60,0.4)', 0.03);
    softFill(g, ellipseP(0.1, -0.06, 0.022, 0.014, -0.4), 'rgba(255,255,245,0.85)', 0.012);
  } else {
    // cheek blush
    softFill(g, ellipseP(0.045, -0.1, 0.03, 0.02), 'rgba(214,70,40,0.35)', 0.02);
  }
  if (o.bruise) {
    // purple-red bruise across the swollen jaw, with a tight shine
    softFill(g, ellipseP(0.04, -0.03, 0.065, 0.045, -0.3), 'rgba(110,30,100,0.75)', 0.03);
    softFill(g, ellipseP(0.045, -0.025, 0.035, 0.022, -0.3), 'rgba(190,40,80,0.6)', 0.015);
    softFill(g, ellipseP(0.06, -0.035, 0.016, 0.007, -0.3), 'rgba(255,235,240,0.8)', 0.006);
  }
  g.restore();
  // muzzle edge (soft line: the vanara lip-and-jaw plane)
  const mzl = new Path2D();
  mzl.moveTo(0.035, -0.125);
  mzl.bezierCurveTo(0.06, -0.15, 0.11, -0.152, 0.138 + f * 0.5, -0.148);
  line(g, mzl, LW * 0.45, INK, 0.3);
  const mzl2 = new Path2D();
  mzl2.moveTo(0.035, -0.125);
  mzl2.bezierCurveTo(0.018, -0.095, 0.025, -0.05, 0.06, -0.02);
  line(g, mzl2, LW * 0.5, INK, puff ? 0.15 : 0.35);
  if (jaw && !puff && !o.bruise) {
    // the marked jaw: a firm crease under the lip and a strong chin plane
    const jc = new Path2D();
    jc.moveTo(chinX - 0.035, chinY - 0.012);
    jc.quadraticCurveTo(chinX - 0.015, chinY - 0.004, chinX - 0.004, chinY - 0.016);
    line(g, jc, LW * 0.55, INK, 0.45);
  }

  // --- nose: broad and flattish on the face plane, dark nostrils
  const nx = 0.142 + f;
  const ny = -0.122;
  const nose = new Path2D();
  nose.moveTo(nx - 0.028, ny + 0.004);
  nose.bezierCurveTo(nx - 0.026, ny - 0.02, nx + 0.016, ny - 0.026, nx + 0.024, ny - 0.004);
  nose.bezierCurveTo(nx + 0.022, ny + 0.012, nx - 0.022, ny + 0.016, nx - 0.028, ny + 0.004);
  nose.closePath();
  part(g, nose, { base: '#C8845A', sh: '#7E4428', hi: '#F2C49A', hiAt: [nx + 0.004, ny - 0.01, 0.014], s: 0.01, lw: LW * 0.75 });
  for (const dx of [-0.014, 0.011]) {
    g.fillStyle = INK;
    g.fill(ellipseP(nx + dx, ny + 0.005, 0.007, 0.004, dx < 0 ? 0.4 : -0.4));
  }
  // philtrum
  const ph = new Path2D();
  ph.moveTo(nx + 0.006, ny + 0.016);
  ph.quadraticCurveTo(nx + 0.016, ny + 0.026, nx + 0.012, ny + 0.034);
  line(g, ph, LW * 0.45, INK, 0.35);

  // --- mouth
  drawMouth(g, e, mFwd, P);

  // --- eyes & brows
  drawEyes(g, e, o.blink, o.glow, P, child, l.build === 'fierce' || l.build === 'heroic' ? (l.build === 'fierce' ? 2 : 1) : 0);

  // --- tilak: vermilion U with a bright centre
  const tx = 0.112;
  const ty = -0.226;
  const tk = new Path2D();
  tk.moveTo(tx - 0.01, ty - 0.026);
  tk.quadraticCurveTo(tx - 0.01, ty + 0.008, tx, ty + 0.008);
  tk.quadraticCurveTo(tx + 0.01, ty + 0.008, tx + 0.01, ty - 0.026);
  line(g, tk, LW * 1.7, INK, 0.7);
  line(g, tk, LW * 1.0, '#E8301A');
  const tc = new Path2D();
  tc.moveTo(tx, ty - 0.022);
  tc.lineTo(tx, ty + 0.0);
  line(g, tc, LW * 0.6, '#FFD060');

  // --- hair / crown
  if (child) drawChildHair(g, P);
  else drawCrown(g, P);

  // --- kundala: gold hoop on the ear lobe
  const kx = -0.058;
  const ky = -0.075;
  const hoop = new Path2D();
  hoop.arc(kx, ky, 0.024, 0, Math.PI * 2);
  line(g, hoop, LW * 2.6, INK);
  line(g, hoop, LW * 1.5, P.gold);
  const hh = new Path2D();
  hh.arc(kx, ky, 0.024, -2.4, -1.4);
  line(g, hh, LW * 0.7, P.goldHi);
  g.fillStyle = VERM;
  g.fill(ellipseP(kx, ky + 0.026, 0.007, 0.007));
  g.restore();
};

const drawMouth = (g: Ctx, e: HeroExpr, f: number, P: Pal) => {
  const mx = 0.148 + f;
  const my = -0.074;
  if (e === 'eager' || e === 'bite' || e === 'joy') {
    // open mouth: dark interior, tongue, upper teeth
    const big = e === 'bite' ? 1.35 : e === 'joy' ? 0.95 : 1;
    const m = new Path2D();
    if (e === 'joy') {
      m.moveTo(mx - 0.05, my - 0.004);
      m.quadraticCurveTo(mx - 0.005, my - 0.012, mx + 0.03, my - 0.006);
      m.quadraticCurveTo(mx + 0.02, my + 0.05, mx - 0.022, my + 0.038);
      m.quadraticCurveTo(mx - 0.045, my + 0.025, mx - 0.05, my - 0.004);
    } else {
      m.moveTo(mx - 0.035, my - 0.002);
      m.quadraticCurveTo(mx, my - 0.016 * big, mx + 0.032, my - 0.004);
      m.quadraticCurveTo(mx + 0.03, my + 0.05 * big, mx - 0.005, my + 0.052 * big);
      m.quadraticCurveTo(mx - 0.035, my + 0.04 * big, mx - 0.035, my - 0.002);
    }
    m.closePath();
    g.fillStyle = '#4A1410';
    g.fill(m);
    g.save();
    g.clip(m);
    g.fillStyle = '#D9544A';
    g.fill(ellipseP(mx - 0.005, my + 0.045 * big, 0.026, 0.018));
    g.fillStyle = '#FFF8EA';
    g.fillRect(mx - 0.04, my - 0.03, 0.08, 0.03 + 0.008);
    g.restore();
    line(g, m, LW * 0.85);
    return;
  }
  if (e === 'snarl') {
    // war-cry: lips drawn back, both rows of teeth and the canines bared
    const m = new Path2D();
    m.moveTo(mx - 0.06, my - 0.008);
    m.quadraticCurveTo(mx - 0.01, my - 0.022, mx + 0.034, my - 0.01);
    m.quadraticCurveTo(mx + 0.036, my + 0.03, mx + 0.005, my + 0.036);
    m.quadraticCurveTo(mx - 0.04, my + 0.03, mx - 0.06, my - 0.008);
    m.closePath();
    g.fillStyle = '#3A0E0A';
    g.fill(m);
    g.save();
    g.clip(m);
    g.fillStyle = '#FFF8EA';
    g.fillRect(mx - 0.07, my - 0.03, 0.12, 0.021);
    g.fillRect(mx - 0.07, my + 0.019, 0.12, 0.03);
    const t = new Path2D();
    for (const x of [-0.035, -0.015, 0.005, 0.022]) {
      t.moveTo(mx + x, my - 0.012);
      t.lineTo(mx + x, my - 0.002);
    }
    line(g, t, LW * 0.35, INK, 0.6);
    g.restore();
    // canines
    for (const [x, y, d] of [
      [-0.035, -0.006, 1],
      [0.016, -0.006, 1],
      [-0.02, 0.026, -1],
    ] as const) {
      const f = new Path2D();
      f.moveTo(mx + x - 0.006, my + y - d * 0.004);
      f.lineTo(mx + x, my + y + d * 0.012);
      f.lineTo(mx + x + 0.006, my + y - d * 0.004);
      f.closePath();
      g.fillStyle = '#FFFFFF';
      g.fill(f);
      line(g, f, LW * 0.35, INK, 0.7);
    }
    line(g, m, LW * 0.9);
    // snarl creases over the muzzle
    const cr = new Path2D();
    cr.moveTo(mx - 0.03, my - 0.03);
    cr.quadraticCurveTo(mx - 0.015, my - 0.038, mx + 0.0, my - 0.03);
    line(g, cr, LW * 0.5, INK, 0.6);
    return;
  }
  if (e === 'wince') {
    // grimace: clenched teeth
    const m = new Path2D();
    m.moveTo(mx - 0.045, my + 0.008);
    m.lineTo(mx + 0.028, my - 0.004);
    m.lineTo(mx + 0.026, my + 0.016);
    m.lineTo(mx - 0.04, my + 0.024);
    m.closePath();
    g.fillStyle = '#FFF6E4';
    g.fill(m);
    const t = new Path2D();
    t.moveTo(mx - 0.042, my + 0.016);
    t.lineTo(mx + 0.027, my + 0.006);
    for (const x of [-0.022, -0.002, 0.016]) {
      t.moveTo(mx + x, my + 0.0);
      t.lineTo(mx + x, my + 0.022);
    }
    line(g, t, LW * 0.45, INK, 0.7);
    line(g, m, LW * 0.85);
    return;
  }
  if (e === 'awe') {
    const m = ellipseP(mx - 0.004, my + 0.012, 0.014, 0.018);
    g.fillStyle = '#4A1410';
    g.fill(m);
    line(g, m, LW * 0.8);
    return;
  }
  if (e === 'puff') {
    // tight pursed lips, pushed forward
    const m = ellipseP(mx + 0.012, my + 0.006, 0.012, 0.009);
    g.fillStyle = '#B4473A';
    g.fill(m);
    line(g, m, LW * 0.75);
    return;
  }
  // determined: firm line with a slight confident upturn at the cheek
  const m = new Path2D();
  m.moveTo(mx - 0.06, my - 0.006);
  m.quadraticCurveTo(mx - 0.035, my + 0.004, mx - 0.005, my + 0.003);
  m.quadraticCurveTo(mx + 0.015, my + 0.002, mx + 0.03, my - 0.004);
  line(g, m, LW * 0.95);
  const lip = new Path2D();
  lip.moveTo(mx - 0.02, my + 0.017);
  lip.quadraticCurveTo(mx, my + 0.022, mx + 0.018, my + 0.014);
  line(g, lip, LW * 0.5, P.muzzleSh, 0.9);
};

const drawEyes = (g: Ctx, e: HeroExpr, blink: boolean, glow: boolean, P: Pal, child: boolean, fierce: 0 | 1 | 2) => {
  const k = child ? 1.15 : 1;
  // near eye (bigger) and far eye (foreshortened, close to the bridge)
  const eyes: { x: number; y: number; w: number; h: number; wing: -1 | 1 }[] = [
    { x: 0.056, y: -0.174, w: 0.036 * k, h: 0.021 * k, wing: -1 },
    { x: 0.124, y: -0.176, w: 0.02 * k, h: 0.019 * k, wing: 1 },
  ];
  const closed = blink || e === 'wince' || e === 'bite';
  const happy = e === 'joy';
  const wide = e === 'awe' || e === 'eager' || e === 'puff';
  // brows
  const browUp = e === 'awe' ? 0.02 : e === 'eager' || e === 'puff' || e === 'joy' ? 0.01 : 0;
  const knit = e === 'snarl' ? 0.016 : e === 'determined' ? 0.007 + fierce * 0.004 : e === 'wince' ? 0.012 : 0;
  for (const [i, ey] of eyes.entries()) {
    const inner = ey.wing < 0 ? ey.x + ey.w : ey.x - ey.w;
    const outer = ey.wing < 0 ? ey.x - ey.w * 1.15 : ey.x + ey.w * 1.25;
    const by = ey.y - 0.03 - browUp;
    const b = new Path2D();
    b.moveTo(outer, by + 0.006);
    b.quadraticCurveTo((outer + inner) / 2, by - 0.012 - knit * 0.3, inner, by + knit + (e === 'wince' ? 0.006 : 0));
    line(g, b, LW * (i === 0 ? 1.9 : 1.5) * (1 + fierce * 0.12 + (e === 'snarl' ? 0.2 : 0)), P.hair);
  }
  for (const ey of eyes) {
    const { x, y, w, h } = ey;
    const wingDir = ey.wing;
    if (closed || happy) {
      const c = new Path2D();
      if (happy) {
        c.moveTo(x - w, y + h * 0.2);
        c.quadraticCurveTo(x, y - h * 1.3, x + w, y + h * 0.2);
      } else if (e === 'wince' || e === 'bite') {
        // squeezed shut: >  < folds
        c.moveTo(x - w, y - h * 0.6);
        c.lineTo(x + w * 0.1 * wingDir, y);
        c.lineTo(x - w, y + h * 0.6);
        if (wingDir > 0) {
          c.moveTo(x + w, y - h * 0.6);
          c.lineTo(x - w * 0.1, y);
          c.lineTo(x + w, y + h * 0.6);
        }
      } else {
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x, y + h * 0.9, x + w, y);
      }
      line(g, c, LW * 1.2);
      continue;
    }
    // the battle form narrows the eyes to a hard stare
    const hh = wide ? h * 1.3 : e === 'snarl' ? h * 0.72 : h * (1 - fierce * 0.07);
    // almond: pointed corners, fuller upper lid
    const al = new Path2D();
    al.moveTo(x - w, y + hh * 0.1);
    al.bezierCurveTo(x - w * 0.55, y - hh * 1.35, x + w * 0.55, y - hh * 1.35, x + w, y - hh * 0.05);
    al.bezierCurveTo(x + w * 0.5, y + hh * 1.0, x - w * 0.5, y + hh * 1.0, x - w, y + hh * 0.1);
    al.closePath();
    g.fillStyle = glow ? '#FFF2B0' : '#FFFBF0';
    g.fill(al);
    g.save();
    g.clip(al);
    // iris looking forward (and up when hungry / in awe)
    const lookUp = e === 'awe' || e === 'eager' || e === 'puff' ? -hh * 0.35 : 0;
    const ix = x + w * 0.32;
    const iy = y + lookUp;
    const ir = hh * 0.95;
    const gr = g.createRadialGradient(ix, iy, 0, ix, iy, ir);
    if (glow) {
      gr.addColorStop(0, '#FFFFFF');
      gr.addColorStop(0.45, '#FFE36A');
      gr.addColorStop(1, '#E08A10');
    } else {
      gr.addColorStop(0, '#1A0E08');
      gr.addColorStop(0.55, '#3A2010');
      gr.addColorStop(0.85, '#8A5A1E');
      gr.addColorStop(1, '#2B1A12');
    }
    g.fillStyle = gr;
    g.fill(ellipseP(ix, iy, ir, ir));
    if (fierce === 2 || e === 'snarl') {
      // a hot red rim in the whites
      g.globalAlpha = 0.35;
      g.fillStyle = '#E0402A';
      g.fill(ellipseP(x - w * 0.6, y, w * 0.35, hh * 0.6));
      g.globalAlpha = 1;
    }
    if (!glow) {
      g.fillStyle = '#0A0604';
      g.fill(ellipseP(ix, iy, ir * 0.45, ir * 0.45));
    }
    g.fillStyle = '#FFFFFF';
    g.fill(ellipseP(ix + ir * 0.35, iy - ir * 0.4, ir * 0.3, ir * 0.3));
    // upper lid shadow
    softFill(g, ellipseP(x, y - hh * 1.2, w * 1.2, hh * 0.6), 'rgba(80,30,10,0.35)', 0.006);
    g.restore();
    // kohl: heavy upper lid, fine lower lid, long Pattachitra wing to the temple
    const up = new Path2D();
    up.moveTo(x - w, y + hh * 0.1);
    up.bezierCurveTo(x - w * 0.55, y - hh * 1.35, x + w * 0.55, y - hh * 1.35, x + w, y - hh * 0.05);
    line(g, up, LW * 1.35);
    const lo = new Path2D();
    lo.moveTo(x + w, y - hh * 0.05);
    lo.bezierCurveTo(x + w * 0.5, y + hh * 1.0, x - w * 0.5, y + hh * 1.0, x - w, y + hh * 0.1);
    line(g, lo, LW * 0.7);
    const wg = new Path2D();
    const sx = wingDir < 0 ? x - w : x + w;
    const sy = wingDir < 0 ? y + hh * 0.1 : y - hh * 0.05;
    wg.moveTo(sx, sy);
    wg.quadraticCurveTo(sx + wingDir * w * 0.55, sy - hh * 0.05, sx + wingDir * w * (wingDir < 0 ? 0.95 : 0.6), sy - hh * 0.75);
    line(g, wg, LW * 1.1);
  }
};

const drawChildHair = (g: Ctx, P: Pal) => {
  // dark cap of hair with a topknot (shikha) tied in red and gold
  const h = new Path2D();
  h.moveTo(0.118, -0.262);
  h.bezierCurveTo(0.1, -0.31, -0.02, -0.33, -0.09, -0.26);
  h.bezierCurveTo(-0.14, -0.2, -0.13, -0.13, -0.1, -0.1);
  h.quadraticCurveTo(-0.075, -0.15, -0.035, -0.19);
  h.quadraticCurveTo(-0.0, -0.245, 0.05, -0.262);
  h.quadraticCurveTo(0.08, -0.27, 0.098, -0.262);
  h.quadraticCurveTo(0.108, -0.272, 0.118, -0.262);
  h.closePath();
  part(g, h, { base: P.hair, sh: '#0B0604', hi: P.hairHi, hiAt: [0.02, -0.28, 0.06], s: 0.02, lw: LW });
  for (const [x0, y0, x1, y1] of [
    [0.06, -0.27, -0.06, -0.24],
    [0.0, -0.295, -0.09, -0.2],
  ] as const) {
    const s = new Path2D();
    s.moveTo(x0, y0);
    s.quadraticCurveTo((x0 + x1) / 2, y0 - 0.01, x1, y1);
    line(g, s, LW * 0.5, P.hairHi, 0.9);
  }
  // topknot bun
  const bun = ellipseP(-0.02, -0.33, 0.045, 0.04, -0.3);
  part(g, bun, { base: P.hair, sh: '#0B0604', hi: P.hairHi, hiAt: [-0.005, -0.35, 0.03], s: 0.018, lw: LW });
  const tie = ellipseP(-0.005, -0.295, 0.03, 0.011, -0.25);
  part(g, tie, { base: VERM, sh: '#7E1A10', s: 0.01, lw: LW * 0.8 });
  g.fillStyle = P.gold;
  g.fill(ellipseP(-0.005, -0.296, 0.008, 0.008));
  // a playful lock on the forehead
  const lock = new Path2D();
  lock.moveTo(0.075, -0.265);
  lock.quadraticCurveTo(0.06, -0.24, 0.072, -0.228);
  lock.quadraticCurveTo(0.08, -0.245, 0.09, -0.258);
  lock.closePath();
  part(g, lock, { base: P.hair, sh: '#0B0604', s: 0.01, lw: LW * 0.8 });
};

const drawCrown = (g: Ctx, P: Pal) => {
  // mukuta: a gold band over the brow, tiered cone with jewels, side fan, finial
  g.save();
  g.translate(0, -0.018);
  const band = new Path2D();
  band.moveTo(0.142, -0.232);
  band.quadraticCurveTo(0.05, -0.26, -0.095, -0.215);
  band.lineTo(-0.105, -0.25);
  band.quadraticCurveTo(0.03, -0.3, 0.145, -0.268);
  band.closePath();
  const cone = new Path2D();
  cone.moveTo(0.13, -0.262);
  cone.bezierCurveTo(0.13, -0.33, 0.085, -0.37, 0.065, -0.4);
  cone.quadraticCurveTo(0.03, -0.45, 0.02, -0.49);
  cone.quadraticCurveTo(0.005, -0.45, -0.025, -0.4);
  cone.bezierCurveTo(-0.06, -0.36, -0.095, -0.31, -0.1, -0.248);
  cone.closePath();
  // side fan (karna) behind the ear
  const fan = new Path2D();
  fan.moveTo(-0.07, -0.22);
  fan.bezierCurveTo(-0.15, -0.26, -0.19, -0.2, -0.16, -0.14);
  fan.quadraticCurveTo(-0.13, -0.17, -0.1, -0.16);
  fan.quadraticCurveTo(-0.1, -0.2, -0.07, -0.22);
  fan.closePath();
  const gs = { base: P.gold, sh: P.goldSh, rim: '#FFE7A0', rimA: 0.5, hi: P.goldHi, s: 0.03, lw: LW };
  part(g, fan, { ...gs, hiAt: [-0.13, -0.21, 0.03] });
  part(g, cone, { ...gs, hiAt: [0.06, -0.36, 0.06] });
  // tiers
  for (const [y, w] of [
    [-0.31, 0.105],
    [-0.36, 0.075],
    [-0.41, 0.045],
  ] as const) {
    const t = new Path2D();
    t.moveTo(0.015 - w, y + 0.012);
    t.quadraticCurveTo(0.02, y - 0.012, 0.02 + w * 1.05, y + 0.006);
    line(g, t, LW * 0.8, P.goldSh);
    for (let i = -1; i <= 1; i++) {
      g.fillStyle = i === 0 ? VERM : '#2E7D5A';
      g.fill(ellipseP(0.02 + i * w * 0.55, y + 0.016, 0.008, 0.008));
    }
  }
  // scalloped petals along the top of the band
  for (let i = 0; i < 5; i++) {
    const x = -0.08 + i * 0.05;
    const p = new Path2D();
    p.moveTo(x - 0.022, -0.262 + i * 0.001);
    p.quadraticCurveTo(x, -0.3, x + 0.022, -0.262);
    p.closePath();
    part(g, p, { base: P.gold, sh: P.goldSh, s: 0.01, lw: LW * 0.7 });
  }
  part(g, band, { ...gs, hiAt: [0.08, -0.26, 0.04], s: 0.015 });
  g.fillStyle = VERM;
  g.fill(ellipseP(0.1, -0.252, 0.011, 0.011));
  g.fillStyle = '#FFE7E0';
  g.fill(ellipseP(0.103, -0.256, 0.003, 0.003));
  // finial with a red jewel
  const fin = ellipseP(0.02, -0.5, 0.017, 0.022);
  part(g, fin, { base: VERM, sh: '#6E1410', hi: '#FFB09A', hiAt: [0.025, -0.507, 0.01], s: 0.01, lw: LW * 0.8 });
  g.restore();
};

// ------------------------------------------------------------------ layers

const drawBodyLayer = (g: Ctx, l: HeroLook, pose: HeroPose, grown: boolean) => {
  const P = palFor(l);
  const s = skeleton(l, pose);
  // far side: arm (+mace), leg
  if (s.mace?.layer === 'behind') drawMace(g, s, l, P);
  drawArm(g, s, l, P, false, grown);
  drawLeg(g, s, l, P, false, grown);
  drawThighCloth(g, s, l, P, false);
  drawTorso(g, s, l, P, grown);
  drawNeck(g, s, l, P);
  drawThread(g, s, l, P);
  drawNecklace(g, s, l, P);
  drawLeg(g, s, l, P, true, grown);
  drawWaist(g, s, l, P);
  drawThighCloth(g, s, l, P, true);
  drawPleat(g, s, l, P);
  if (l.jewel) drawChudamani(g, s, l);
  if (s.mace?.layer === 'over') drawMace(g, s, l, P);
};

/** Sita's chudamani: a pearl-and-gold hair jewel tied at the sash knot. */
const drawChudamani = (g: Ctx, s: Skel, l: HeroLook) => {
  const c = s.toW([l.form === 'child' ? 0.11 : 0.12, -0.075]);
  const glow = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], 0.07);
  glow.addColorStop(0, 'rgba(255,250,220,0.9)');
  glow.addColorStop(0.4, 'rgba(255,225,150,0.4)');
  glow.addColorStop(1, 'rgba(255,210,120,0)');
  g.fillStyle = glow;
  g.fillRect(c[0] - 0.07, c[1] - 0.07, 0.14, 0.14);
  // gold setting (a lotus rosette), pearl centre, pearl drop
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = add(c, [Math.cos(a) * 0.017, Math.sin(a) * 0.017]);
    g.fillStyle = INK;
    g.fill(ellipseP(p[0], p[1], 0.011, 0.011));
    g.fillStyle = '#F2C450';
    g.fill(ellipseP(p[0], p[1], 0.008, 0.008));
  }
  const pearl = ellipseP(c[0], c[1], 0.014, 0.014);
  part(g, pearl, { base: '#FBF6EA', sh: '#B9B0C8', hi: '#FFFFFF', hiAt: [c[0] + 0.004, c[1] - 0.005, 0.008], s: 0.008, lw: LW * 0.7 });
  const d = add(c, [0.002, 0.034]);
  g.fillStyle = INK;
  g.fill(ellipseP(d[0], d[1], 0.011, 0.014));
  g.fillStyle = '#FBF6EA';
  g.fill(ellipseP(d[0], d[1], 0.008, 0.011));
  g.fillStyle = '#E8304A';
  g.fill(ellipseP(c[0], c[1] + 0.019, 0.005, 0.005));
};

const drawArmLayer = (g: Ctx, l: HeroLook, pose: HeroPose, grown: boolean) => {
  const P = palFor(l);
  const s = skeleton(l, pose);
  if (l.mountain) drawMountain(g, s);
  if (s.mace?.layer === 'arm') drawMace(g, s, l, P);
  drawArm(g, s, l, P, true, grown);
};

const drawHeadLayer = (g: Ctx, l: HeroLook, o: HeadOpts) => {
  drawHead(g, l, palFor(l), o);
};

/** Thick outer ink contour around everything painted on a canvas (the folk "sticker" line). */
const contour = (c: HTMLCanvasElement, px: number) => {
  const { c: m, g: mg } = makeCanvas(c.width, c.height);
  mg.drawImage(c, 0, 0);
  mg.globalCompositeOperation = 'source-in';
  mg.fillStyle = INK;
  mg.fillRect(0, 0, c.width, c.height);
  const { c: out, g: og } = makeCanvas(c.width, c.height);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    og.drawImage(m, Math.cos(a) * px, Math.sin(a) * px);
  }
  og.drawImage(c, 0, 0);
  return out;
};

/** Crop a canvas to its painted pixels (+pad); returns the crop and the new origin. */
const crop = (c: HTMLCanvasElement, ox: number, oy: number, pad: number) => {
  const g = c.getContext('2d');
  if (!g) return { c, ox, oy };
  const { width: w, height: h } = c;
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if ((d[row + x * 4 + 3] ?? 0) > 4) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { c, ox, oy };
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad);
  y1 = Math.min(h - 1, y1 + pad);
  const { c: o, g: og } = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  og.drawImage(c, -x0, -y0);
  return { c: o, ox: ox - x0, oy: oy - y0 };
};

/** Texture px per wu for hero layers, relative to the world texture density T. */
export const HERO_RES = 1.6;

/** origin (in texture px) of each baked hero texture */
export const HERO_META = new Map<string, { ox: number; oy: number }>();

type Box = [number, number, number, number];

/** Paint one layer at px per wu, add the heavy ink contour, crop. */
const paintLayer = (px: number, box: Box, draw: (g: Ctx) => void) => {
  const [bx0, by0, bx1, by1] = box;
  const { c, g } = makeCanvas((bx1 - bx0) * px, (by1 - by0) * px);
  const ox = -bx0 * px;
  const oy = -by0 * px;
  PX = px;
  g.setTransform(px, 0, 0, px, ox, oy);
  draw(g);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const pad = Math.ceil(px * 0.03);
  const outlined = contour(c, Math.max(1.2, px * 0.013));
  return crop(outlined, ox, oy, pad);
};

const bake = (scene: Phaser.Scene, key: string, T: number, box: Box, draw: (g: Ctx) => void) => {
  if (scene.textures.exists(key) && HERO_META.has(key)) return;
  const r = paintLayer(T * HERO_RES, box, draw);
  HERO_META.set(key, { ox: r.ox, oy: r.oy });
  addTex(scene, key, r.c);
};

/** Dev/preview: the three layers composited exactly as baked (feet at the returned origin). */
export const previewHero = (look: HeroLook, pose: HeroPose, px: number, o: { expr?: HeroExpr; blink?: boolean; bruise?: boolean; glow?: boolean; grown?: boolean } = {}) => {
  const grown = o.grown ?? false;
  const body = paintLayer(px, BODY_BOX, (g) => drawBodyLayer(g, look, pose, grown));
  const arm = paintLayer(px, ARM_BOX, (g) => drawArmLayer(g, look, pose, grown));
  const head = paintLayer(px, HEAD_BOX, (g) => drawHeadLayer(g, look, { expr: o.expr ?? 'determined', blink: o.blink ?? false, bruise: o.bruise ?? false, glow: o.glow ?? false }));
  const W = 2.8 * px;
  const H = 3.4 * px;
  const fx = W / 2;
  const fy = H - 0.3 * px;
  const { c, g } = makeCanvas(W, H);
  g.drawImage(body.c, fx - body.ox, fy - body.oy);
  const ha = headAnchor(look, pose);
  g.save();
  g.translate(fx + ha.x * px, fy + ha.y * px);
  g.rotate(ha.rot);
  g.drawImage(head.c, -head.ox, -head.oy);
  g.restore();
  g.drawImage(arm.c, fx - arm.ox, fy - arm.oy);
  return c;
};

export const bodyKey = (l: HeroLook, pose: HeroPose, grown = false) => `hb_${sig(l)}_${pose}${grown ? '_m' : ''}`;
export const armKey = (l: HeroLook, pose: HeroPose, grown = false) => `ha_${sig(l)}_${pose}${grown ? '_m' : ''}`;
export const headKey = (l: HeroLook, expr: HeroExpr, blink = false, bruise = false, glow = false) =>
  `hh_${headSig(l)}_${expr}${blink ? '_b' : ''}${bruise ? '_x' : ''}${glow ? '_g' : ''}`;

/** movement poses (also baked "grown") and combat poses (smash / hurt hooks) */
export const MOVE_POSES: HeroPose[] = ['idle', 'leap', 'fall', 'cling'];
export const COMBAT_POSES: HeroPose[] = ['windup', 'smash', 'hurt', 'stagger'];
const BODY_BOX: [number, number, number, number] = [-1.3, -2.4, 1.3, 0.35];
const ARM_BOX: [number, number, number, number] = [-1.4, -3.0, 1.8, 0.35];
const HEAD_BOX: [number, number, number, number] = [-0.32, -0.6, 0.32, 0.12];

export const ensureBody = (scene: Phaser.Scene, l: HeroLook, T: number, grown = false, poses: HeroPose[] = MOVE_POSES) => {
  for (const pose of poses) {
    bake(scene, bodyKey(l, pose, grown), T, BODY_BOX, (g) => drawBodyLayer(g, l, pose, grown));
    bake(scene, armKey(l, pose, grown), T, ARM_BOX, (g) => drawArmLayer(g, l, pose, grown));
  }
};

export const ensureHead = (scene: Phaser.Scene, l: HeroLook, T: number, expr: HeroExpr, blink = false, bruise = false, glow = false) => {
  const key = headKey(l, expr, blink, bruise, glow);
  bake(scene, key, T, HEAD_BOX, (g) => drawHeadLayer(g, l, { expr, blink, bruise, glow }));
  return key;
};

/** Paint the textures every level needs for this look (boot pre-warms the child). */
export const ensureHero = (scene: Phaser.Scene, form: HeroForm, T: number, look: HeroLook = lookFor(form)) => {
  ensureBody(scene, look, T);
  ensureHead(scene, look, T, 'determined');
  ensureHead(scene, look, T, 'determined', true);
};

/** Ray halo used behind the hero when he is divine / grown. */
export const ensureHeroRays = (scene: Phaser.Scene) => {
  if (scene.textures.exists('hero_rays')) return;
  const S = 256;
  const { c, g } = makeCanvas(S, S);
  g.translate(S / 2, S / 2);
  const n = 24;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = i % 2 ? 0.05 : 0.09;
    const gr = g.createRadialGradient(0, 0, S * 0.08, 0, 0, S * 0.5);
    gr.addColorStop(0, 'rgba(255,236,170,0.9)');
    gr.addColorStop(1, 'rgba(255,190,60,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, S * 0.5, a - w, a + w);
    g.closePath();
    g.fill();
  }
  addTex(scene, 'hero_rays', c);
};

/** Whole figure in one paint (decor statue / previews): body, head, near arm, resting tail. */
export const drawHero = (g: Ctx, pose: HeroPose, form: HeroForm, blink: boolean, glowEyes = false, look: HeroLook = lookFor(form)) => {
  const m = g.getTransform();
  PX = Math.max(20, Math.hypot(m.a, m.b));
  const P = palFor(look);
  // a still tail: S-curve from the lower back, curling up behind
  const s = skeleton(look, pose);
  const root = s.toW([-0.1, -0.12]);
  const t = curve([root, add(root, [-0.25, 0.12]), add(root, [-0.5, -0.05]), add(root, [-0.55, -0.4]), add(root, [-0.42, -0.62])]);
  line(g, t, 0.075, INK);
  line(g, t, 0.045, mix(P.skin, P.skinSh, 0.3));
  drawBodyLayer(g, look, pose, false);
  const ha = headAnchor(look, pose);
  g.save();
  g.translate(ha.x, ha.y);
  g.rotate(ha.rot);
  drawHeadLayer(g, look, { expr: 'determined', blink, bruise: false, glow: glowEyes });
  g.restore();
  drawArmLayer(g, look, pose, false);
};

/** Legacy key (kept for callers that only need a static idle frame). */
export const heroKey = (form: HeroForm, pose: HeroPose) => bodyKey(lookFor(form), pose);
