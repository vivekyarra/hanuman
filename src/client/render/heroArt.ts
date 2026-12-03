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
import { addTex, makeCanvas, mix, VERM, type Ctx } from './paint';

/** Painted realism: a deep warm umber instead of folk-black ink for lines and contours. */
const INK = '#2A1309';

export type HeroForm = 'child' | 'adult' | 'mace';
export type HeroPose = 'idle' | 'leap' | 'fall' | 'cling' | 'windup' | 'smash' | 'hurt' | 'stagger';
export type HeroExpr = 'determined' | 'eager' | 'awe' | 'puff' | 'bite' | 'wince' | 'joy' | 'snarl';
export type HeroPalette = 'bright' | 'dull' | 'divine';
/** child (Days 1–4) · lean, humbled (5–17) · heroic (18+) · ferocious battle form (Lanka, 23–27) */
export type HeroBuild = 'child' | 'lean' | 'heroic' | 'fierce';

export const BODY = '#B47548';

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
  /** battle-form escalation: 0 Days 23–25 · 1 Days 26–27 · 2 Days 28–29 · 3 Day 30 */
  rage: 0 | 1 | 2 | 3;
};

/** The hero's look for a chapter. `day` 0 = unknown: derive from the level's hero form. */
export const lookFor = (form: HeroForm, day = 0): HeroLook => {
  if (!day) {
    const child = form === 'child';
    return { form: child ? 'child' : 'adult', build: child ? 'child' : form === 'mace' ? 'heroic' : 'lean', palette: child ? 'bright' : form === 'mace' ? 'divine' : 'dull', jaw: child ? 0 : 1, mace: form === 'mace', mountain: false, ring: false, jewel: false, rage: 0 };
  }
  // Days 1–3 child · 4–17 lean youth · 18–22 muscular hero · 23–30 huge, ferocious
  const child = day <= 3;
  return {
    form: child ? 'child' : 'adult',
    build: child ? 'child' : day <= 17 ? 'lean' : day >= 23 ? 'fierce' : 'heroic',
    palette: day <= 4 ? 'bright' : day <= 17 ? 'dull' : 'divine',
    jaw: day >= 3 ? 1 : 0,
    mace: day === 3 || day >= 18,
    mountain: day >= 29,
    ring: day >= 11 && day <= 25,
    jewel: day >= 25 && day <= 27,
    rage: day >= 30 ? 3 : day >= 28 ? 2 : day >= 26 ? 1 : 0,
  };
};

const sig = (l: HeroLook) => `${l.build[0]}${l.rage}${l.palette[0]}${l.jaw}${l.mace ? 'g' : ''}${l.mountain ? 'm' : ''}${l.ring ? 'r' : ''}${l.jewel ? 'j' : ''}`;
const headSig = (l: HeroLook) => `${l.build[0]}${l.rage}${l.palette[0]}${l.jaw}`;

/** muscle mass: lean 0.8 → heroic 1.15 → fierce 1.42 (+0.25 when grown colossal) */
const muscle = (l: HeroLook, grown: boolean) => (l.build === 'lean' ? 0.8 : l.build === 'heroic' ? 1.15 : l.build === 'fierce' ? 1.36 + 0.07 * l.rage : 1) + (grown ? 0.25 : 0);
/** half-width of the shoulders (wu): the waist stays ~0.125, so this is the V-taper */
const shoulderHalf = (M: number) => 0.2 + 0.21 * (M - 0.8);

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

/**
 * Season 1: normal human skin, a warm bronze-brown (the grey-furred vanara look is kept
 * for Season 2). The muzzle is the same skin, a little lighter.
 */
const SKIN = { skin: '#B47548', skinSh: '#552A16', skinRim: '#FFC892', skinHi: '#E0A472', muzzle: '#CF9A70', muzzleSh: '#8E5A3A' };
const CHILD_SKIN = { skin: '#C2855A', skinSh: '#62321C', skinRim: '#FFD3A6', skinHi: '#EDB688', muzzle: '#DDAE86', muzzleSh: '#9A6646' };

const palFor = (l: HeroLook): Pal => {
  const child = l.form === 'child';
  const base: Pal = {
    ...(child ? CHILD_SKIN : SKIN),
    cloth: child ? '#E0A030' : '#C8742A',
    clothSh: child ? '#8E5A14' : '#6A3010',
    clothHi: child ? '#FFE09A' : '#F2B66A',
    sash: child ? '#B8301C' : '#A82418',
    sashSh: child ? '#6E1810' : '#5A0E0A',
    gold: '#D9A63A',
    goldSh: '#6E4410',
    goldHi: '#FFF4C8',
    hair: '#1C110B',
    hairHi: '#6A4A32',
    thread: '#FFF4D6',
    rimA: 0.85,
  };
  const linen = { cloth: '#E6DCC6', clothSh: '#7E6C52', clothHi: '#FFFBF0', sash: '#B8501A', sashSh: '#6A2208' };
  if (l.build === 'fierce') {
    // battle form: darker, sun-burnt, blood-warm shadows
    return { ...base, skin: '#A2633A', skinSh: '#43170A', skinRim: '#FFB070', skinHi: '#D48E5A', muzzle: '#C08A62', muzzleSh: '#7A4428', gold: '#E3B045', goldHi: '#FFFADC', rimA: 1, ...linen };
  }
  if (l.palette === 'dull') {
    // forgotten powers: dusty, less saturated, no shine
    const d = (c: string, t = 0.34) => mix(c, '#7E6A5E', t);
    return {
      ...base,
      skin: d(base.skin, 0.2),
      skinSh: d(base.skinSh, 0.15),
      skinRim: d(base.skinRim, 0.45),
      skinHi: d(base.skinHi, 0.3),
      muzzle: d(base.muzzle, 0.15),
      muzzleSh: d(base.muzzleSh, 0.15),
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
  if (l.palette === 'divine') return { ...base, skinRim: '#FFE0A0', skinHi: '#ECB27A', gold: '#EDBB45', goldHi: '#FFFADC', rimA: 1, ...linen };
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
    // heroic stance: feet planted wide, chest out, chin up
    lean: -0.05, head: -0.12, armF: [0.3, 0.45], armB: [-0.42, 0.45], legF: [0.36, -0.3], legB: [-0.4, 0.06], handF: 'fist', handB: 'fist', pointF: -0.05, pointB: -0.1, pleat: 0,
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
  let p = base;
  if (pose === 'idle' && child && mace) {
    // Day 3: Kubera's gada is far too heavy — dragged behind in both hands, head on the ground
    mace = { hand: 'F', layer: 'behind', a: -1.02, armF: [-0.55, 0.15], armB: [-0.7, 0.2] };
    p = { ...base, lean: 0.2, head: -0.18, legF: [0.45, -0.25], legB: [-0.35, -0.05] };
  } else if (pose === 'idle' && humble) {
    // the forgotten one: feet close, shoulders rounded, eyes down
    p = { ...base, lean: 0.06, head: 0.06, legF: [0.18, -0.06], legB: [-0.2, -0.04], armF: [0.12, 0.35], armB: [-0.12, 0.3] };
  } else if (pose === 'idle' && child) {
    p = { ...base, lean: 0.0, head: -0.05, legF: [0.28, -0.08], legB: [-0.28, -0.05] };
  }
  // posture: the forgotten one stoops a little, the remembering hero stands tall;
  // the child leans back under Kubera's oversized gada
  const lean = p.lean + (humble && pose !== 'idle' ? 0.07 : 0) + (proud ? -0.03 : 0);
  const headTilt = p.head + (humble && pose !== 'idle' ? 0.12 : 0) + (proud ? -0.05 : 0);
  const armFa: [number, number] = l.mountain ? MOUNTAIN_ARM[pose] : (mace?.armF ?? p.armF);
  const armB: [number, number] = mace?.armB ?? p.armB;
  // standing poses keep the feet on the ground however wide the stance
  const drop = (lf: [number, number], lb: [number, number]) =>
    Math.max(k.thigh * Math.cos(lf[0]) + k.shin * Math.cos(lf[0] + lf[1]), k.thigh * Math.cos(lb[0]) + k.shin * Math.cos(lb[0] + lb[1]));
  const ref = drop([0.27, -0.08], [-0.3, -0.05]);
  const hip: J = [0, k.hipY + (pose === 'idle' ? ref - drop(p.legF, p.legB) : 0)];
  const toW = (q: J): J => add(hip, rot(q, lean));
  // broader shoulders as the hero grows into his strength
  const S = shoulderHalf(muscle(l, false));
  const shF = toW(child ? k.shF : [S * 0.6, k.shF[1] - (S - 0.2) * 0.15]);
  const shB = toW(child ? k.shB : [-S * 0.52, k.shB[1] - (S - 0.2) * 0.15]);
  const neck = toW(k.neck);
  const elF = add(shF, dir(armFa[0], k.upperArm));
  const wrF = add(elF, dir(armFa[0] + armFa[1], k.foreArm));
  const elB = add(shB, dir(armB[0], k.upperArm));
  const wrB = add(elB, dir(armB[0] + armB[1], k.foreArm));
  const hipF = toW(k.hipF);
  const hipB = toW(k.hipB);
  const knF = add(hipF, dir(p.legF[0], k.thigh));
  const anF = add(knF, dir(p.legF[0] + p.legF[1], k.shin));
  const knB = add(hipB, dir(p.legB[0], k.thigh));
  const anB = add(knB, dir(p.legB[0] + p.legB[1], k.shin));
  return { k, p, hip, lean, toW, shF, shB, neck, elF, wrF, elB, wrB, hipF, hipB, knF, anF, knB, anB, armFa, armBa: armB, headTilt, mace };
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

/** A blurred stroke (same shadow trick): occlusion along edges and creases. */
const softStroke = (g: Ctx, path: Path2D, color: string, lw: number, blurWu: number, alpha = 1) => {
  g.save();
  const m = g.getTransform();
  g.setTransform(1, 0, 0, 1, -OFF, 0);
  g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  g.globalAlpha = alpha;
  g.shadowColor = color;
  g.shadowBlur = Math.max(0.01, blurWu * PX);
  g.shadowOffsetX = OFF;
  g.lineWidth = lw;
  g.lineJoin = 'round';
  g.strokeStyle = '#000';
  g.stroke(path);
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

/**
 * Paint a shaded volume. Key light from the upper left, a warm rim light catching the
 * right (front) edge, ambient occlusion darkening every edge inward, a soft specular
 * bloom, then a fine umber line.
 */
const part = (g: Ctx, path: Path2D, o: Shade) => {
  const s = o.s ?? 0.03;
  g.save();
  g.clip(path);
  g.fillStyle = o.sh;
  g.fill(path);
  if (o.rim) {
    // rim on the front edge, then the core shadow band, then the lit base
    g.save();
    g.globalAlpha = o.rimA ?? 1;
    g.fillStyle = o.rim;
    g.fill(path);
    g.restore();
    softFill(g, path, o.sh, s * 0.3, -s * 0.22, -s * 0.06);
  }
  softFill(g, path, o.base, s * 0.7, -s * 0.55, -s * 0.85);
  // ambient occlusion: edges and creases fall off into shadow
  softStroke(g, path, o.sh, s * 0.7, s * 0.35, 0.3);
  if (o.hi && o.hiAt) {
    const [x0, y0, r] = o.hiAt;
    const x = x0 - s * 0.5;
    const y = y0 - s * 0.25;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, o.hi);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalAlpha = 0.45;
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.restore();
  // no ink outline: at most a whisper of edge darkening
  if (!o.noLine && (o.lw ?? LW) > 0) line(g, path, Math.min(o.lw ?? LW, LW) * 0.45, INK, 0.22);
};

const LW = 0.011;

/** Gold: metal shading plus a hard specular glint. */
const goldPart = (g: Ctx, path: Path2D, P: Pal, at: J, r: number, lw = LW * 0.8) => {
  part(g, path, { base: P.gold, sh: P.goldSh, rim: '#FFE7A0', rimA: 0.55, hi: P.goldHi, hiAt: [at[0], at[1], r * 1.4], s: r * 0.6, lw });
  g.save();
  g.clip(path);
  g.fillStyle = 'rgba(255,255,240,0.95)';
  g.fill(ellipseP(at[0] - r * 0.25, at[1] - r * 0.3, r * 0.32, r * 0.16, -0.5));
  g.restore();
};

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
  const k = 0.98 + 0.7 * (M - 0.8);
  const m = 0.4 + 2.2 * (M - 0.8);
  // deltoid → biceps (anterior) / triceps (posterior) → elbow → forearm swell → wrist
  // biceps and forearm masses ~1.6x the previous pass
  const ant = 0.037 + 0.02 * bump(u, 0.04, 0.13) * m + 0.026 * bump(u, 0.3, 0.19) * m - 0.008 * bump(u, 0.53, 0.06) + 0.021 * bump(u, 0.66, 0.17) * m - 0.014 * u;
  const pos = 0.038 + 0.02 * bump(u, 0.05, 0.13) * m + 0.02 * bump(u, 0.25, 0.2) * m - 0.006 * bump(u, 0.53, 0.06) + 0.013 * bump(u, 0.64, 0.17) * m - 0.016 * u;
  return [ant * k, pos * k];
};

const legProf = (M: number) => (u: number): [number, number] => {
  const k = 1.08 + 0.6 * (M - 0.8);
  const m = 0.5 + 2.0 * (M - 0.8);
  // thigh (quads front) → knee → calf (posterior) → ankle
  const ant = 0.062 + 0.022 * bump(u, 0.22, 0.25) * m + 0.008 * bump(u, 0.42, 0.08) * m - 0.022 * u - 0.01 * bump(u, 0.5, 0.06) + 0.005 * bump(u, 0.62, 0.15) - 0.012 * bump(u, 0.95, 0.12);
  const pos = 0.06 + 0.014 * bump(u, 0.15, 0.25) * m - 0.026 * u + 0.022 * bump(u, 0.65, 0.15) * Math.min(m, 1.5) - 0.008 * bump(u, 0.95, 0.12);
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
  goldPart(g, p, P, [c[0] - thick * 0.2, c[1] - w * 0.45], Math.max(thick, w * 0.5));
  if (thick > 0.025) {
    // bracer: engraved rings at both ends
    for (const f of [-0.7, 0.7]) {
      const e = new Path2D();
      const o: J = [Math.cos(ang) * thick * f, Math.sin(ang) * thick * f];
      e.moveTo(c[0] + o[0] - Math.sin(ang) * w * 0.9, c[1] + o[1] + Math.cos(ang) * w * 0.9);
      e.lineTo(c[0] + o[0] + Math.sin(ang) * w * 0.9, c[1] + o[1] - Math.cos(ang) * w * 0.9);
      line(g, e, LW * 0.5, P.goldSh, 0.9);
    }
  }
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

/**
 * One muscle's volume, painted inside `clip`: a warm occluded falloff toward the
 * lower right, then a cool highlight on the upper left (light from the top-left).
 */
const vol = (g: Ctx, clip: Path2D, c: J, rx: number, ry: number, ang: number, P: Pal, k = 1) => {
  g.save();
  g.clip(clip);
  const e = ellipseP(c[0], c[1], rx, ry, ang);
  // the muscle's own form shadow (warm, reddish)
  softFill(g, e, `rgba(96,26,8,${0.42 * k})`, Math.min(rx, ry) * 0.5, rx * 0.22, ry * 0.25);
  // lit body of the muscle
  softFill(g, e, mix(P.skin, P.skinHi, 0.35), Math.min(rx, ry) * 0.55, -rx * 0.12, -ry * 0.12);
  // cool, slightly desaturated highlight on the upper left
  const hx = c[0] - rx * 0.35;
  const hy = c[1] - ry * 0.4;
  const r = Math.max(rx, ry) * 0.75;
  const gr = g.createRadialGradient(hx, hy, 0, hx, hy, r);
  gr.addColorStop(0, `rgba(246,214,186,${0.36 * k})`);
  gr.addColorStop(0.55, `rgba(232,190,156,${0.16 * k})`);
  gr.addColorStop(1, 'rgba(240,196,160,0)');
  g.fillStyle = gr;
  g.fillRect(hx - r, hy - r, r * 2, r * 2);
  g.restore();
};

/** A core-shadow valley between two muscle groups (no ink: a soft dark-warm stroke). */
const crease = (g: Ctx, clip: Path2D | null, p: Path2D, w: number, a = 0.6) => {
  g.save();
  if (clip) g.clip(clip);
  softStroke(g, p, '#3A0E04', w * 0.9, w * 1.1, a * 0.75);
  g.restore();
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
    base: far ? mix(P.skin, P.skinSh, 0.35) : P.skin,
    sh: P.skinSh,
    rim: P.skinRim,
    rimA: P.rimA * (far ? 0.5 : 1),
    hi: P.skinHi,
    hiAt: [mid[0], mid[1] - 0.01, child ? 0.05 : 0.04 + 0.04 * M],
    s: child ? 0.026 : 0.045,
  });
  if (!child) {
    const k = far ? 0.6 : 1;
    const fa0 = a[0] + a[1];
    const upA = a[0];
    const nU = dir(upA + Math.PI / 2, 1);
    const nF = dir(fa0 + Math.PI / 2, 1);
    const [w1a, w1p] = prof(0.3);
    const [w2a] = prof(0.68);
    // biceps (front) and triceps (back) as two rounded masses
    const bc = add(lerpJ(sh, el, 0.55), [nU[0] * w1a * 0.4, nU[1] * w1a * 0.4]);
    vol(g, path, bc, w1a * 0.9, 0.13, -upA, P, k);
    const tc = add(lerpJ(sh, el, 0.45), [-nU[0] * w1p * 0.45, -nU[1] * w1p * 0.45]);
    vol(g, path, tc, w1p * 0.75, 0.12, -upA, P, k * 0.8);
    // forearm: brachioradialis swell near the elbow
    const fc = add(lerpJ(el, wr, 0.28), [nF[0] * w2a * 0.25, nF[1] * w2a * 0.25]);
    vol(g, path, fc, w2a * 0.95, 0.1, -fa0, P, k);
    // core shadows: biceps/triceps split, elbow crease, forearm groove
    const p2 = lerpJ(sh, el, 0.3);
    const p3 = lerpJ(sh, el, 0.95);
    const sp = new Path2D();
    sp.moveTo(p2[0] - nU[0] * w1p * 0.1, p2[1] - nU[1] * w1p * 0.1);
    sp.quadraticCurveTo(lerpJ(p2, p3, 0.5)[0] - nU[0] * w1p * 0.25, lerpJ(p2, p3, 0.5)[1] - nU[1] * w1p * 0.25, p3[0], p3[1]);
    crease(g, path, sp, 0.012, 0.5 * k);
    const q = lerpJ(el, wr, 0.1);
    const q2 = lerpJ(el, wr, 0.7);
    const fo = new Path2D();
    fo.moveTo(q[0] + nF[0] * w2a * 0.7, q[1] + nF[1] * w2a * 0.7);
    fo.quadraticCurveTo(lerpJ(q, q2, 0.5)[0], lerpJ(q, q2, 0.5)[1], q2[0] - nF[0] * w2a * 0.2, q2[1] - nF[1] * w2a * 0.2);
    crease(g, path, fo, 0.009, 0.45 * k);
    const veins = l.build === 'fierce' || grown ? 1 + l.rage : 0;
    for (let i = 0; i < Math.min(3, veins); i++) {
      // raised veins on the forearm and biceps (battle form / colossal)
      const v = new Path2D();
      const o = (i - 1) * 0.3;
      const v0 = lerpJ(el, wr, 0.18 + i * 0.05);
      const v1 = lerpJ(el, wr, 0.72);
      v.moveTo(v0[0] + nF[0] * w2a * o, v0[1] + nF[1] * w2a * o);
      v.bezierCurveTo(v0[0] + nF[0] * w2a * (o + 0.4), v0[1] + nF[1] * w2a * (o + 0.4) + 0.02, v1[0] - nF[0] * w2a * 0.3, v1[1] - nF[1] * w2a * 0.3 - 0.02, v1[0] + nF[0] * w2a * (o * 0.5), v1[1] + nF[1] * w2a * (o * 0.5));
      if (i === 2) {
        v.moveTo(lerpJ(sh, el, 0.45)[0] + nU[0] * w1a * 0.6, lerpJ(sh, el, 0.45)[1] + nU[1] * w1a * 0.6);
        v.quadraticCurveTo(lerpJ(sh, el, 0.7)[0] + nU[0] * w1a * 0.9, lerpJ(sh, el, 0.7)[1] + nU[1] * w1a * 0.9, lerpJ(sh, el, 0.92)[0] + nU[0] * w1a * 0.5, lerpJ(sh, el, 0.92)[1] + nU[1] * w1a * 0.5);
      }
      softStroke(g, v, '#4A1A10', LW * 0.7, 0.004, 0.55 * k);
      line(g, v, LW * 0.3, P.skinRim, 0.5 * k);
    }
    // deltoid: a huge rounded cap over the shoulder, overlapping trapezius and pec
    const dR = 0.055 + 0.06 * (M - 0.8);
    const dc = add(sh, dir(upA, dR * 0.7));
    const delt = ellipseP(dc[0], dc[1], dR * 0.95, dR * 1.45, -upA);
    part(g, delt, { base: far ? mix(P.skin, P.skinSh, 0.35) : P.skin, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA * (far ? 0.5 : 1), s: dR * 0.5, noLine: true });
    vol(g, delt, add(dc, [-dR * 0.1, -dR * 0.15]), dR * 0.85, dR * 0.95, -upA, P, k * 1.1);
    const dl = new Path2D();
    dl.ellipse(dc[0], dc[1], dR * 0.95, dR * 1.45, -upA, 0.6, 2.4);
    crease(g, null, dl, 0.008, 0.3 * k);
  }
  const half = (u: number) => {
    const [x, y] = prof(u);
    return ((x + y) / 2) * 1.12;
  };
  const w = child ? 0.036 : half(0.24);
  // armband (bajuband) high on the upper arm, bracer on the forearm
  bangle(g, sh, el, child ? 0.4 : 0.52, w, P, child ? 0.013 : 0.018);
  if (!child) bangle(g, sh, el, 0.6, half(0.3), P, 0.008);
  if (child) bangle(g, el, wr, 0.86, w * 0.78, P, 0.012);
  else bangle(g, el, wr, 0.8, half(0.9) * 1.05, P, 0.034 + 0.01 * M);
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
    base: far ? mix(P.skin, P.skinSh, 0.35) : P.skin,
    sh: P.skinSh,
    rim: P.skinRim,
    rimA: P.rimA * (far ? 0.5 : 1),
    hi: P.skinHi,
    hiAt: [mid[0] + 0.02, mid[1], 0.06],
    s: child ? 0.03 : 0.05,
  });
  if (!child) {
    const k = far ? 0.6 : 1;
    const tA = leg[0];
    const sA = leg[0] + leg[1];
    const nT = dir(tA + Math.PI / 2, 1); // front of the thigh
    const nS = dir(sA + Math.PI / 2, 1); // front of the shin
    const [, tw] = prof(0.25);
    const [ca, cp] = prof(0.64);
    // quadriceps: rectus down the front, the vastus teardrop just above the knee
    vol(g, path, add(lerpJ(hp, kn, 0.45), [nT[0] * tw * 0.25, nT[1] * tw * 0.25]), tw * 0.8, 0.17, -tA, P, k);
    vol(g, path, add(lerpJ(hp, kn, 0.82), [nT[0] * tw * 0.35, nT[1] * tw * 0.35]), tw * 0.55, 0.06, -tA, P, k);
    const qs = new Path2D();
    const q0 = lerpJ(hp, kn, 0.35);
    const q1 = lerpJ(hp, kn, 0.95);
    qs.moveTo(q0[0] + nT[0] * tw * 0.1, q0[1] + nT[1] * tw * 0.1);
    qs.quadraticCurveTo(lerpJ(q0, q1, 0.6)[0] + nT[0] * tw * 0.15, lerpJ(q0, q1, 0.6)[1] + nT[1] * tw * 0.15, q1[0] + nT[0] * tw * 0.5, q1[1] + nT[1] * tw * 0.5);
    crease(g, path, qs, 0.012, 0.5 * k);
    // knee: a lit cap with a shadow under it
    const kc = add(kn, [nT[0] * 0.03, nT[1] * 0.03]);
    vol(g, path, kc, 0.028, 0.03, -tA, P, k * 0.8);
    // calf: gastrocnemius bulge at the back, shin bone lit at the front
    const cc = add(lerpJ(kn, an, 0.3), [-nS[0] * cp * 0.35, -nS[1] * cp * 0.35]);
    vol(g, path, cc, cp * 0.85, 0.12, -sA, P, k);
    vol(g, path, add(lerpJ(kn, an, 0.4), [nS[0] * ca * 0.3, nS[1] * ca * 0.3]), ca * 0.45, 0.13, -sA, P, k * 0.6);
    const cs = new Path2D();
    const c0 = lerpJ(kn, an, 0.12);
    const c1 = lerpJ(kn, an, 0.58);
    cs.moveTo(c0[0] - nS[0] * cp * 0.05, c0[1] - nS[1] * cp * 0.05);
    cs.quadraticCurveTo(lerpJ(c0, c1, 0.5)[0] - nS[0] * cp * 0.25, lerpJ(c0, c1, 0.5)[1] - nS[1] * cp * 0.25, c1[0] - nS[0] * cp * 0.5, c1[1] - nS[1] * cp * 0.5);
    crease(g, path, cs, 0.01, 0.45 * k);
    if (l.build === 'fierce' && front) {
      const v = new Path2D();
      const v0 = lerpJ(kn, an, 0.2);
      const v1 = lerpJ(kn, an, 0.75);
      v.moveTo(v0[0] + nS[0] * ca * 0.2, v0[1] + nS[1] * ca * 0.2);
      v.quadraticCurveTo(lerpJ(v0, v1, 0.5)[0] - nS[0] * ca * 0.2, lerpJ(v0, v1, 0.5)[1], v1[0] + nS[0] * ca * 0.1, v1[1] + nS[1] * ca * 0.1);
      softStroke(g, v, '#4A1A10', LW * 0.6, 0.004, 0.45);
    }
  }
  drawFoot(g, an, leg[0] + leg[1], front ? s.p.pointF : s.p.pointB, child ? 0.038 : 0.05, P, far, true);
};

/** Dhoti over one thigh: loose draped cloth that billows past the thigh and ends above the knee. */
const drawThighCloth = (g: Ctx, s: Skel, l: HeroLook, P: Pal, front: boolean) => {
  const child = l.form === 'child';
  const hp = front ? s.hipF : s.hipB;
  const kn = front ? s.knF : s.knB;
  const an = front ? s.anF : s.anB;
  const leg = front ? s.p.legF : s.p.legB;
  const M = muscle(l, false);
  // the cloth follows the thigh to just past the knee, loose all round
  const len = child ? 0.5 : 0.98;
  const endT = len;
  const tip = endT <= 1 ? lerpJ(hp, kn, endT) : lerpJ(kn, an, endT - 1);
  const top = add(hp, dir(leg[0] + Math.PI, 0.06));
  const w0 = child ? 0.085 : 0.11 + 0.035 * (M - 0.8);
  const w1 = child ? 0.08 : 0.115 + 0.03 * (M - 0.8);
  const a = leg[0];
  const n = dir(a + Math.PI / 2, 1);
  const side = (t: number, sgn: number, w: number) => add(lerpJ(top, tip, t), [n[0] * w * sgn, n[1] * w * sgn]);
  const p = new Path2D();
  const f0 = side(0, 1, w0);
  p.moveTo(f0[0], f0[1]);
  const f1 = side(0.5, 1, (w0 + w1) * 0.55);
  const f2 = side(1, 1, w1);
  p.quadraticCurveTo(f1[0], f1[1], f2[0], f2[1]);
  // hem: soft and uneven, sagging at the back
  const h0 = side(1.06, 0.3, w1);
  const h1 = side(1.0, -0.5, w1);
  const b2 = side(1, -1, w1 * 0.95);
  p.bezierCurveTo(h0[0], h0[1], h1[0], h1[1] + 0.03, b2[0], b2[1] + 0.02);
  const b1 = side(0.5, -1, (w0 + w1) * 0.5);
  const b0 = side(0, -1, w0);
  p.quadraticCurveTo(b1[0], b1[1], b0[0], b0[1]);
  p.closePath();
  const base = front ? P.cloth : mix(P.cloth, P.clothSh, 0.35);
  part(g, p, { base, sh: P.clothSh, rim: P.clothHi, rimA: 0.5, hi: P.clothHi, hiAt: [lerpJ(top, tip, 0.35)[0] - 0.02, lerpJ(top, tip, 0.35)[1], 0.09], s: 0.05, noLine: true });
  // folds: diagonal pulls from the waist knot toward the back of the knee, each a
  // shadow valley with a lit ridge beside it
  g.save();
  g.clip(p);
  const folds = child ? [-0.35, 0.3] : [-0.75, -0.4, -0.05, 0.3, 0.62];
  for (const [i, f] of folds.entries()) {
    const t0 = side(0.02, f + 0.25, w0);
    const t1 = side(1.0, f - 0.35 - (i % 2) * 0.15, w1);
    const mid = lerpJ(t0, t1, 0.5);
    const q = new Path2D();
    q.moveTo(t0[0], t0[1]);
    q.quadraticCurveTo(mid[0] + n[0] * 0.025, mid[1] + n[1] * 0.025, t1[0], t1[1]);
    softStroke(g, q, mix(P.clothSh, '#2A1004', 0.3), 0.014, 0.01, 0.6);
    const r = new Path2D();
    r.moveTo(t0[0] + n[0] * 0.016, t0[1] + n[1] * 0.016);
    r.quadraticCurveTo(mid[0] + n[0] * 0.04, mid[1] + n[1] * 0.04, t1[0] + n[0] * 0.016, t1[1] + n[1] * 0.016);
    softStroke(g, r, P.clothHi, 0.01, 0.008, 0.55);
  }
  // occlusion where the cloth meets the waist
  softFill(g, ellipseP(top[0], top[1], w0 * 1.2, 0.04), 'rgba(40,16,4,0.35)', 0.02);
  g.restore();
  // a thin woven border along the hem
  const hem = new Path2D();
  hem.moveTo(f2[0], f2[1]);
  hem.bezierCurveTo(h0[0], h0[1], h1[0], h1[1] + 0.03, b2[0], b2[1] + 0.02);
  line(g, hem, LW * 1.1, P.gold, 0.85);
  line(g, hem, LW * 0.4, P.goldSh, 0.6);
};

const drawTorso = (g: Ctx, s: Skel, l: HeroLook, P: Pal, grown: boolean) => {
  const child = l.form === 'child';
  g.save();
  g.translate(s.hip[0], s.hip[1]);
  g.rotate(s.lean);
  const M = muscle(l, grown);
  if (child) {
    // soft, rounded child's body: no definition, a little belly
    const path = curve(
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
    part(g, path, { ...skinShade(P, 0.06, [0.04, -0.3, 0.13]), lw: LW });
    g.save();
    g.clip(path);
    softFill(g, ellipseP(0.13, -0.12, 0.06, 0.07), mix(P.skinHi, P.skin, 0.4), 0.03);
    g.restore();
    const b = new Path2D();
    b.moveTo(0.06, -0.24);
    b.quadraticCurveTo(0.17, -0.15, 0.12, -0.05);
    softStroke(g, b, P.skinSh, 0.006, 0.006, 0.5);
    g.fillStyle = 'rgba(43,20,10,0.65)';
    g.fill(ellipseP(0.115, -0.1, 0.008, 0.011));
    g.restore();
    return;
  }
  // ---- adult: realistic V-taper. S = shoulder half-width; the waist stays narrow.
  const S = shoulderHalf(M);
  const d = S - 0.2;
  const W = 0.122;
  const path = curve(
    [
      [0.05, -0.645],
      [S * 0.5, -0.615 - d * 0.1],
      [S * 0.9, -0.57 - d * 0.15],
      [S * 1.04, -0.5 - d * 0.1],
      [S * 0.92, -0.42],
      [W + 0.05 + d * 0.5, -0.33],
      [W + 0.008, -0.2],
      [W + 0.004, -0.09],
      [W + 0.022, 0.03],
      [-W - 0.018, 0.03],
      [-W, -0.09],
      [-W + 0.004, -0.2],
      [-W - 0.04 - d * 0.55, -0.33],
      [-S * 0.88, -0.45],
      [-S * 0.9, -0.55 - d * 0.12],
      [-S * 0.5, -0.61 - d * 0.1],
      [-0.045, -0.645],
    ],
    true,
  );
  part(g, path, { ...skinShade(P, 0.07, [-0.02, -0.5, 0.16]), lw: LW });
  const a = Math.min(1, 0.45 + 0.6 * (M - 0.8));
  g.save();
  g.clip(path);
  const sh = (p: Path2D, al: number, blur = 0.012) => softFill(g, p, `rgba(60,20,8,${al * a})`, blur);
  // trapezius: a thick slope from neck to shoulder, shadowed below the ridge
  const tr = new Path2D();
  tr.moveTo(0.0, -0.64);
  tr.quadraticCurveTo(S * 0.45, -0.62 - d * 0.1, S * 0.85, -0.57 - d * 0.15);
  softStroke(g, tr, P.skinHi, 0.02 + d * 0.06, 0.012, 0.55);
  // clavicle groove
  const cl = new Path2D();
  cl.moveTo(0.04, -0.6);
  cl.quadraticCurveTo(S * 0.45, -0.585, S * 0.82, -0.555);
  softStroke(g, cl, P.skinSh, 0.008, 0.006, 0.55 * a);
  // pectoral plates: lit top-left, a deep shadow along the lower edge
  const pecL = -0.6 + 0.04;
  const pec = new Path2D();
  pec.moveTo(0.035, pecL);
  pec.quadraticCurveTo(S * 0.55, pecL - 0.01, S * 0.95, -0.52 - d * 0.1);
  pec.quadraticCurveTo(S * 0.9, -0.43, S * 0.7, -0.41 - d * 0.05);
  pec.quadraticCurveTo(S * 0.35, -0.39 - d * 0.1, 0.04, -0.42 - d * 0.08);
  pec.closePath();
  softFill(g, pec, mix(P.skin, P.skinHi, 0.55), 0.02, -0.006, -0.008);
  const under = new Path2D();
  under.moveTo(0.03, -0.43 - d * 0.08);
  under.quadraticCurveTo(S * 0.35, -0.4 - d * 0.1, S * 0.72, -0.42 - d * 0.05);
  under.quadraticCurveTo(S * 0.92, -0.44, S * 0.98, -0.48);
  softStroke(g, under, '#3A1206', 0.016 + d * 0.04, 0.01, 0.75 * a);
  // far pec (narrower, in shade) and the sternum valley
  const fp = ellipseP(-0.03, -0.5 - d * 0.05, 0.06 + d * 0.2, 0.06 + d * 0.1);
  sh(fp, 0.25, 0.02);
  const st = new Path2D();
  st.moveTo(0.035, -0.6);
  st.lineTo(0.04, -0.43 - d * 0.08);
  softStroke(g, st, '#3A1206', 0.01, 0.008, 0.5 * a);
  // abdominals: a block of six pads, lit from the upper left, shadowed between
  const ax0 = 0.035;
  const aw = 0.042 + d * 0.06;
  const rows = [-0.37 + d * 0.02, -0.29, -0.215, -0.14];
  for (let r = 0; r < 3; r++) {
    const y0 = rows[r] ?? 0;
    const y1 = rows[r + 1] ?? 0;
    for (let c = 0; c < 2; c++) {
      const cx = ax0 + aw * (c + 0.55) - r * 0.004 * c;
      const cy = (y0 + y1) / 2;
      const pad = ellipseP(cx, cy, aw * 0.46, (y1 - y0) * 0.42, 0);
      softFill(g, pad, mix(P.skin, P.skinHi, c === 0 ? 0.55 : 0.3), 0.01, -0.003, -0.004);
    }
  }
  // linea alba
  const la = new Path2D();
  la.moveTo(ax0 + aw, rows[0] ?? -0.37);
  la.lineTo(ax0 + aw * 0.95, -0.08);
  softStroke(g, la, '#3A1206', 0.006, 0.005, 0.55 * a);
  // obliques / lat sweep into the narrow waist
  const ob = new Path2D();
  ob.moveTo(W + 0.04 + d * 0.5, -0.36);
  ob.quadraticCurveTo(W - 0.01, -0.2, W + 0.01, -0.04);
  softStroke(g, ob, '#3A1206', 0.018, 0.012, 0.45 * a);
  // serratus fingers
  if (M >= 1.1) {
    for (const y of [-0.38, -0.34, -0.3]) {
      const r = new Path2D();
      r.moveTo(W + 0.045 + d * 0.5, y);
      r.lineTo(W + 0.015 + d * 0.3, y + 0.025);
      softStroke(g, r, '#3A1206', 0.006, 0.004, 0.6);
    }
  }
  // back shadow (the far side turns away from the light)
  sh(ellipseP(-W - 0.04, -0.28, 0.06, 0.22), 0.3, 0.03);
  // battle form: veins along the chest and a sheen of sweat
  if (l.build === 'fierce' || grown) {
    const v = new Path2D();
    v.moveTo(S * 0.7, -0.53);
    v.bezierCurveTo(S * 0.55, -0.5, S * 0.6, -0.47, S * 0.45, -0.45);
    v.moveTo(W + 0.02, -0.12);
    v.bezierCurveTo(W - 0.01, -0.08, W + 0.005, -0.05, W - 0.015, -0.02);
    line(g, v, LW * 0.45, mix(P.skinSh, '#5A2A40', 0.3), 0.6);
    line(g, v, LW * 0.18, P.skinRim, 0.45);
    g.fillStyle = 'rgba(255,250,235,0.7)';
    for (const [x, y] of [
      [S * 0.6, -0.5],
      [0.08, -0.25],
      [0.06, -0.18],
    ] as const) g.fill(ellipseP(x, y, 0.005, 0.008, 0.3));
  }
  g.restore();
  g.fillStyle = 'rgba(43,20,10,0.75)';
  g.fill(ellipseP(ax0 + aw * 0.95, -0.075, 0.007, 0.011));
  g.restore();
};

const drawNeck = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  const child = l.form === 'child';
  const M = muscle(l, false);
  const w = child ? 0.05 : 0.058 + 0.07 * (M - 0.8);
  const top = add(s.neck, rot([0.01, child ? -0.06 : -0.085], s.lean + s.headTilt * 0.4));
  const bot = add(s.neck, rot([0, 0.05], s.lean));
  const a = Math.atan2(top[0] - bot[0], -(top[1] - bot[1]));
  const n = [Math.cos(a), Math.sin(a)] as J;
  const p = new Path2D();
  // a thick trapezius-to-neck line on the strong builds
  const flare = child ? 1.25 : 1.35 + (M - 0.8) * 1.2;
  p.moveTo(bot[0] - n[0] * w * flare, bot[1] - n[1] * w * flare);
  p.lineTo(top[0] - n[0] * w, top[1] - n[1] * w);
  p.lineTo(top[0] + n[0] * w, top[1] + n[1] * w);
  p.lineTo(bot[0] + n[0] * w * 1.3, bot[1] + n[1] * w * 1.3);
  p.closePath();
  part(g, p, { base: mix(P.skin, P.skinSh, 0.15), sh: P.skinSh, rim: P.skinRim, rimA: P.rimA, s: 0.04 });
  if (!child) {
    // sternocleidomastoid
    const m = new Path2D();
    m.moveTo(top[0] - n[0] * w * 0.4, top[1] - n[1] * w * 0.4);
    m.quadraticCurveTo(lerpJ(top, bot, 0.5)[0] + 0.01, lerpJ(top, bot, 0.5)[1], bot[0] + n[0] * w * 0.7, bot[1] + n[1] * w * 0.7);
    softStroke(g, m, '#3A1206', 0.008, 0.006, 0.6);
    if (l.build === 'fierce') line(g, m, LW * 0.35, mix(P.skinSh, '#5A2A40', 0.3), 0.5);
  }
};

const drawWaist = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  const child = l.form === 'child';
  g.save();
  g.translate(s.hip[0], s.hip[1]);
  g.rotate(s.lean);
  const w = child ? 0.14 : 0.15;
  const top = -0.1;
  // cloth gathered round the pelvis, bunched and rolled over the belt
  const p = curve(
    [
      [-w - 0.005, top - 0.01],
      [0, top + 0.004],
      [w + 0.015, top - 0.012],
      [w + 0.04, 0.03],
      [w + 0.005, 0.1],
      [0.03, 0.085],
      [-w + 0.01, 0.105],
      [-w - 0.035, 0.035],
    ],
    true,
  );
  part(g, p, { base: P.cloth, sh: P.clothSh, rim: P.clothHi, rimA: 0.45, hi: P.clothHi, hiAt: [0.02, -0.03, 0.1], s: 0.05, noLine: true });
  g.save();
  g.clip(p);
  // gathers radiating down from the knot at the front
  for (const [i, fx] of [-0.1, -0.05, 0.0, 0.045, 0.085, 0.12].entries()) {
    const f = new Path2D();
    f.moveTo(w * 0.55, top + 0.02);
    f.quadraticCurveTo(fx + 0.01, 0.0, fx - 0.01 + (i % 2) * 0.01, 0.1);
    softStroke(g, f, mix(P.clothSh, '#2A1004', 0.3), 0.011, 0.008, 0.55);
    const r = new Path2D();
    r.moveTo(w * 0.55 + 0.005, top + 0.02);
    r.quadraticCurveTo(fx + 0.024, 0.0, fx + 0.008 + (i % 2) * 0.01, 0.1);
    softStroke(g, r, P.clothHi, 0.007, 0.006, 0.5);
  }
  softFill(g, ellipseP(0, top + 0.02, w * 1.2, 0.03), 'rgba(40,16,4,0.4)', 0.015);
  g.restore();
  // gold belt (kamarband): a band with a hard specular line, beads and a centre clasp
  const band = new Path2D();
  const bh = child ? 0.018 : 0.026;
  band.moveTo(-w - 0.01, top - bh * 0.5);
  band.quadraticCurveTo(0, top + 0.022 - bh * 0.5, w + 0.02, top - 0.006 - bh * 0.5);
  band.lineTo(w + 0.022, top - 0.006 + bh * 0.5);
  band.quadraticCurveTo(0, top + 0.022 + bh * 0.5, -w - 0.01, top + bh * 0.5);
  band.closePath();
  goldPart(g, band, P, [-0.02, top + 0.004], bh, LW * 0.5);
  const spec = new Path2D();
  spec.moveTo(-w + 0.01, top - bh * 0.15);
  spec.quadraticCurveTo(-0.02, top + 0.01, w * 0.4, top + 0.004);
  line(g, spec, LW * 0.35, '#FFFBE6', 0.75);
  for (let i = -4; i <= 4; i++) {
    const x = i * w * 0.24;
    const y = top + 0.012 - i * i * 0.0004 + bh * 0.55;
    g.fillStyle = P.goldSh;
    g.fill(ellipseP(x, y, 0.006, 0.007));
    g.fillStyle = P.goldHi;
    g.fill(ellipseP(x - 0.0015, y - 0.002, 0.003, 0.003));
  }
  // centre clasp with a red stone
  const cl = ellipseP(w * 0.55, top + 0.012, 0.024, 0.02);
  goldPart(g, cl, P, [w * 0.55, top + 0.006], 0.02, LW * 0.5);
  g.fillStyle = '#9A1410';
  g.fill(ellipseP(w * 0.55, top + 0.012, 0.01, 0.009));
  g.fillStyle = '#FFB0A0';
  g.fill(ellipseP(w * 0.55 - 0.003, top + 0.009, 0.003, 0.0025));
  g.restore();
};

/** Front pleats (kachha folds) hanging from the belt between the legs. */
const drawPleat = (g: Ctx, s: Skel, l: HeroLook, P: Pal) => {
  const child = l.form === 'child';
  const o = s.toW([child ? 0.06 : 0.075, -0.085]);
  const len = child ? 0.22 : 0.4;
  const a = s.lean * 0.4 - s.p.pleat;
  const end = add(o, dir(a, len));
  const n = dir(a + Math.PI / 2, 1);
  const w0 = child ? 0.03 : 0.035;
  const w1 = child ? 0.05 : 0.07;
  const p = new Path2D();
  p.moveTo(o[0] - n[0] * w0, o[1] - n[1] * w0);
  p.quadraticCurveTo(lerpJ(o, end, 0.5)[0] - n[0] * w0 * 1.3, lerpJ(o, end, 0.5)[1] - n[1] * w0 * 1.3, end[0] - n[0] * w1, end[1] - n[1] * w1);
  // zig-zag hem of stacked pleats
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    const q = add(end, [n[0] * w1 * (t * 2 - 1), n[1] * w1 * (t * 2 - 1)]);
    const d = dir(a, i % 2 ? 0.018 : -0.004);
    p.lineTo(q[0] + d[0], q[1] + d[1]);
  }
  p.quadraticCurveTo(lerpJ(o, end, 0.5)[0] + n[0] * w0 * 1.3, lerpJ(o, end, 0.5)[1] + n[1] * w0 * 1.3, o[0] + n[0] * w0, o[1] + n[1] * w0);
  p.closePath();
  part(g, p, { base: P.cloth, sh: P.clothSh, rim: P.clothHi, rimA: 0.5, hi: P.clothHi, hiAt: [o[0] - 0.01, o[1] + len * 0.3, 0.07], s: 0.035, noLine: true });
  g.save();
  g.clip(p);
  for (const f of [-0.5, 0, 0.5]) {
    const c = new Path2D();
    const b = add(end, [n[0] * w1 * f, n[1] * w1 * f]);
    c.moveTo(o[0] + n[0] * w0 * f * 0.5, o[1] + n[1] * w0 * f * 0.5);
    c.lineTo(b[0], b[1]);
    softStroke(g, c, mix(P.clothSh, '#2A1004', 0.3), 0.01, 0.007, 0.6);
    c.moveTo(o[0] + n[0] * (w0 * f * 0.5 + 0.012), o[1] + n[1] * (w0 * f * 0.5 + 0.012));
    softStroke(g, c, P.clothHi, 0.005, 0.005, 0.35);
  }
  g.restore();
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
    drawGarland(g, l);
  }
  g.restore();
};

/** Rudraksha mala for the wandering youth; a marigold-and-leaf garland for the hero. */
const drawGarland = (g: Ctx, l: HeroLook) => {
  const S = shoulderHalf(muscle(l, false));
  const mala = l.build === 'lean';
  const A: J = [-0.06, -0.615];
  const C: J = mala ? [0.06, -0.3] : [0.09, -0.12];
  const B: J = [S * 0.72, -0.575];
  const at = (t: number): J => [
    (1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0],
    (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1],
  ];
  const n = mala ? 22 : 26;
  const r = mala ? 0.0095 : 0.019;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [x, y] = at(t);
    if (mala) {
      const b = ellipseP(x, y, r, r);
      part(g, b, { base: '#7A3A1E', sh: '#2E1208', hi: '#C07A50', hiAt: [x, y - r * 0.4, r], s: r * 0.6, lw: LW * 0.4 });
      continue;
    }
    if (i % 4 === 2) {
      // leaf pair
      const lf = ellipseP(x - 0.012, y + 0.008, 0.018, 0.008, 0.9);
      part(g, lf, { base: '#4E8A34', sh: '#1E3E14', hi: '#9AD06A', hiAt: [x - 0.01, y, 0.012], s: 0.008, lw: LW * 0.4 });
    }
    const c = i % 3 === 0 ? '#F7C531' : i % 3 === 1 ? '#F08A1C' : '#E8611A';
    const b = ellipseP(x, y, r, r * 0.9);
    part(g, b, { base: c, sh: mix(c, '#5A1A04', 0.6), rim: '#FFE7A0', rimA: 0.4, hi: '#FFF0B0', hiAt: [x, y - r * 0.3, r * 0.8], s: r * 0.6, lw: LW * 0.4 });
    // petal ruffle
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + i;
      const pt = new Path2D();
      pt.moveTo(x, y);
      pt.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
      line(g, pt, LW * 0.3, mix(c, '#5A1A04', 0.45), 0.7);
    }
  }
  if (l.build === 'fierce') {
    // a second strand of rudraksha under the flowers
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const [x, y] = at(t);
      const q: J = [x - 0.015 + t * 0.02, y - 0.03 + Math.sin(t * Math.PI) * -0.05];
      g.fillStyle = '#4A1E0E';
      g.fill(ellipseP(q[0], q[1], 0.008, 0.008));
    }
  }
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

/** Deterministic hash in [0, 1) for strand jitter. */
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Many fine, semi-transparent hair strokes along a flow (no solid shape, no outline). */
const strands = (g: Ctx, n: number, seed: number, at: (u: number, v: number) => [J, J, J], cols: string[], lw: number) => {
  for (let i = 0; i < n; i++) {
    const u = hash(seed + i * 3.1);
    const v = hash(seed + i * 7.7);
    const [a, c, b] = at(u, v);
    const p = new Path2D();
    p.moveTo(a[0], a[1]);
    p.quadraticCurveTo(c[0], c[1], b[0], b[1]);
    line(g, p, lw * (0.6 + hash(seed + i) * 0.8), cols[i % cols.length] ?? '#000', 0.35 + hash(seed + i * 1.3) * 0.5);
  }
};

/** Head size relative to the painted head coords (adult ≈ 1/7.5 of the figure). */
export const headScale = (l: HeroLook) => (l.form === 'child' ? 1.14 : 0.8);

const drawHead = (g: Ctx, l: HeroLook, P: Pal, o: HeadOpts) => {
  const child = l.form === 'child';
  const S = headScale(l);
  g.save();
  g.scale(S, S);
  const jaw = l.jaw;
  const e = o.expr;
  const puff = e === 'puff';
  const mFwd = puff ? 0.022 : e === 'bite' ? 0.012 : 0;
  // --- long flowing hair falling behind the shoulders
  if (!child) {
    const h = curve([
      [-0.02, -0.28],
      [-0.13, -0.24],
      [-0.18, -0.12],
      [-0.21, 0.04],
      [-0.22, 0.2],
      [-0.18, 0.34],
      [-0.12, 0.3],
      [-0.08, 0.16],
      [-0.06, 0.02],
      [-0.03, -0.1],
    ]);
    h.closePath();
    // a translucent mass so the shoulder shows through at the thin ends, then locks
    softFill(g, h, 'rgba(28,17,11,0.55)', 0.02);
    g.save();
    g.clip(h);
    softFill(g, ellipseP(-0.15, -0.14, 0.04, 0.1, 0.3), 'rgba(140,100,70,0.45)', 0.03);
    g.restore();
    strands(
      g,
      130,
      11,
      (u, v) => {
        const x0 = -0.03 - u * 0.15;
        const y0 = -0.27 + u * 0.08;
        const x1 = -0.07 - u * 0.13 - v * 0.04 + Math.sin(v * 9) * 0.012;
        const y1 = -0.02 + v * 0.34 - u * 0.04;
        return [[x0, y0], [x0 - 0.06 + v * 0.03, (y0 + y1) / 2 + 0.02], [x1, y1]];
      },
      [P.hairHi, '#0A0503', mix(P.hair, P.hairHi, 0.5), P.hair, mix(P.hairHi, '#C89A70', 0.4)],
      LW * 0.42,
    );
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

  part(g, ear, { base: P.skin, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA, s: 0.015, noLine: true });
  const ei = new Path2D();
  ei.moveTo(-0.045, -0.16);
  ei.quadraticCurveTo(-0.08, -0.14, -0.06, -0.11);
  crease(g, ear, ei, 0.008, 0.6);

  part(g, head, { base: P.skin, sh: P.skinSh, rim: P.skinRim, rimA: P.rimA, hi: P.skinHi, hiAt: [0.07, -0.24, 0.07], s: 0.05, noLine: true });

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
  // sculpt the muzzle with shadow, not lines: the cheek fold, the lip plane
  const mzl2 = new Path2D();
  mzl2.moveTo(0.035, -0.125);
  mzl2.bezierCurveTo(0.018, -0.095, 0.025, -0.05, 0.06, -0.02);
  crease(g, head, mzl2, 0.014, puff ? 0.15 : 0.4);
  if (jaw && !puff && !o.bruise) {
    const jc = new Path2D();
    jc.moveTo(chinX - 0.035, chinY - 0.012);
    jc.quadraticCurveTo(chinX - 0.015, chinY - 0.004, chinX - 0.004, chinY - 0.016);
    crease(g, head, jc, 0.008, 0.45);
  }
  if (!child) {
    // heavy brow ridge: a lit shelf over deep, shadowed eye sockets
    g.save();
    g.clip(head);
    softFill(g, ellipseP(0.09, -0.17, 0.07, 0.02, -0.05), 'rgba(70,22,8,0.35)', 0.016);
    softFill(g, ellipseP(0.085, -0.205, 0.07, 0.016, -0.08), mix(P.skinHi, '#F6D2B4', 0.3), 0.012);
    // cheekbone light and the shadow under the jaw
    softFill(g, ellipseP(0.06, -0.125, 0.03, 0.016, -0.3), mix(P.skinHi, '#F6D2B4', 0.25), 0.014);
    softFill(g, ellipseP(0.03, -0.02, 0.09, 0.03, -0.2), 'rgba(60,18,6,0.4)', 0.02);
    g.restore();
  }

  // --- beard and sideburns framing the face (the youth's is short, the warrior's full)
  if (!child) {
    const bl = l.build === 'lean' ? 0.012 : l.build === 'heroic' ? 0.03 : 0.045;
    const open = e === 'snarl' || e === 'eager' || e === 'joy' || e === 'bite' ? 0.014 : 0;
    const bd = new Path2D();
    bd.moveTo(-0.012, -0.215);
    bd.quadraticCurveTo(-0.04, -0.16, -0.045, -0.1);
    bd.quadraticCurveTo(-0.05, -0.02 + bl * 0.3, 0.0, 0.0 + bl * 0.6);
    bd.quadraticCurveTo(0.06, 0.03 + bl, chinX - 0.01, chinY + 0.03 + bl + open);
    bd.quadraticCurveTo(chinX + 0.018, chinY + 0.012 + bl * 0.5 + open, chinX + 0.012, chinY - 0.012 + open * 0.5);
    // inner edge: under the lip, back along the cheek, up in front of the ear
    bd.quadraticCurveTo(chinX - 0.03, chinY + 0.004 + open, 0.09, -0.045);
    bd.quadraticCurveTo(0.045, -0.06, 0.03, -0.1);
    bd.quadraticCurveTo(0.015, -0.15, 0.02, -0.2);
    bd.closePath();
    // a soft, thin underlayer so skin shows through, then many fine strands
    softFill(g, bd, l.build === 'lean' ? 'rgba(28,17,11,0.45)' : 'rgba(28,17,11,0.7)', 0.008);
    const pl = (pts: J[], u: number): J => {
      const f = u * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      return lerpJ(pts[i] ?? [0, 0], pts[i + 1] ?? [0, 0], f - i);
    };
    const inner: J[] = [[0.02, -0.2], [0.028, -0.1], [0.09, -0.045], [chinX - 0.02, chinY + 0.004 + open]];
    const outer: J[] = [[-0.03, -0.205], [-0.045, -0.1], [0.0, bl * 0.6], [chinX - 0.01, chinY + 0.03 + bl + open]];
    strands(
      g,
      l.build === 'lean' ? 60 : 110,
      37,
      (u, v) => {
        const a = lerpJ(pl(inner, u), pl(outer, u), v * 0.7);
        const len = 0.025 + bl * (0.4 + u * 0.8);
        const b: J = [a[0] + 0.004 + u * 0.012, a[1] + len];
        return [a, [a[0] - 0.006 + v * 0.008, (a[1] + b[1]) / 2], b];
      },
      [P.hairHi, '#0A0503', mix(P.hair, P.hairHi, 0.5), P.hair, '#0A0503'],
      LW * 0.32,
    );
  }

  // --- nose: broad and flattish on the face plane, sculpted with light and shadow
  const nx = 0.142 + f;
  const ny = -0.122;
  const nose = new Path2D();
  nose.moveTo(nx - 0.028, ny + 0.004);
  nose.bezierCurveTo(nx - 0.026, ny - 0.02, nx + 0.016, ny - 0.026, nx + 0.024, ny - 0.004);
  nose.bezierCurveTo(nx + 0.022, ny + 0.012, nx - 0.022, ny + 0.016, nx - 0.028, ny + 0.004);
  nose.closePath();
  // the shadow the nose casts down and back onto the muzzle
  softFill(g, ellipseP(nx - 0.01, ny + 0.012, 0.03, 0.012), 'rgba(70,22,8,0.45)', 0.008);
  part(g, nose, { base: mix(P.skin, P.muzzle, 0.4), sh: P.muzzleSh, rim: P.skinRim, rimA: 0.4, hi: '#F6D0AE', hiAt: [nx + 0.008, ny - 0.012, 0.014], s: 0.014, noLine: true });
  // bridge highlight
  const br = new Path2D();
  br.moveTo(nx - 0.004, -0.165);
  br.quadraticCurveTo(nx + 0.004, -0.148, nx + 0.008, ny - 0.012);
  softStroke(g, br, '#F6D0AE', 0.006, 0.004, 0.5);
  for (const dx of [-0.014, 0.011]) softFill(g, ellipseP(nx + dx, ny + 0.006, 0.0065, 0.0035, dx < 0 ? 0.4 : -0.4), 'rgba(30,8,2,0.85)', 0.002);
  const ph = new Path2D();
  ph.moveTo(nx + 0.006, ny + 0.016);
  ph.quadraticCurveTo(nx + 0.016, ny + 0.026, nx + 0.012, ny + 0.034);
  crease(g, null, ph, 0.006, 0.35);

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
  line(g, tk, LW * 1.5, INK, 0.25);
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
  softStroke(g, hoop, '#2A1004', LW * 2.4, 0.004, 0.5);
  line(g, hoop, LW * 1.7, P.gold);
  line(g, hoop, LW * 0.6, P.goldSh, 0.6);
  const hh = new Path2D();
  hh.arc(kx, ky, 0.024, -2.4, -1.4);
  line(g, hh, LW * 0.7, P.goldHi);
  g.fillStyle = VERM;
  g.fill(ellipseP(kx, ky + 0.026, 0.007, 0.007));
  g.restore();
};

const drawMouth = (g: Ctx, e: HeroExpr, f: number, P: Pal) => {
  // finer lips than the folk line: painted, not inked
  const LW = 0.0075;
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
  const k = child ? 1.12 : 1;
  // Human-like eyes, read in three separate bands: a slim arched brow, a clear gap of
  // skin, then a big white almond with a dark iris and a fine kohl wing.
  // adults: smaller eyes set deep under the brow ridge
  const eyes: { x: number; y: number; w: number; h: number; wing: -1 | 1 }[] = child
    ? [
        { x: 0.054, y: -0.168, w: 0.04 * k, h: 0.026 * k, wing: -1 },
        { x: 0.124, y: -0.17, w: 0.023 * k, h: 0.023 * k, wing: 1 },
      ]
    : [
        { x: 0.064, y: -0.164, w: 0.03, h: 0.016, wing: -1 },
        { x: 0.127, y: -0.166, w: 0.016, h: 0.014, wing: 1 },
      ];
  const closed = blink || e === 'wince' || e === 'bite';
  const happy = e === 'joy';
  const wide = e === 'awe' || e === 'eager' || e === 'puff';
  const battle = fierce === 2 || e === 'snarl';
  // brows: arched and lifted clear of the lid; knit down toward the nose when fierce
  const browUp = e === 'awe' ? 0.016 : e === 'eager' || e === 'puff' || e === 'joy' ? 0.008 : 0;
  const knit = e === 'snarl' ? 0.016 : e === 'determined' ? 0.004 + fierce * 0.005 : e === 'wince' ? 0.012 : 0;
  for (const [i, ey] of eyes.entries()) {
    const inner = ey.wing < 0 ? ey.x + ey.w * 1.05 : ey.x - ey.w * 0.95;
    const outer = ey.wing < 0 ? ey.x - ey.w * 1.25 : ey.x + ey.w * 1.35;
    const by = ey.y - ey.h * 1.45 - (child ? 0.024 : 0.008) - browUp;
    const b = new Path2D();
    b.moveTo(outer, by + 0.008);
    b.quadraticCurveTo((outer + inner) / 2 + (ey.wing < 0 ? -0.006 : 0.004), by - 0.012, inner, by + 0.002 + knit + (e === 'wince' ? 0.006 : 0));
    // slim, hair-coloured brows; the ridge's shadow does the heavy lifting
    const bw = (i === 0 ? 1.0 : 0.8) * (1 + fierce * 0.12 + (e === 'snarl' ? 0.15 : 0)) * (child ? 0.75 : 1);
    softStroke(g, b, P.hair, LW * bw * 1.4, 0.003, 0.35);
    line(g, b, LW * bw, mix(P.hair, P.skinSh, 0.25), 0.8);
  }
  for (const ey of eyes) {
    const { x, y, w, h } = ey;
    const wingDir = ey.wing;
    if (closed || happy) {
      const c = new Path2D();
      if (happy) {
        c.moveTo(x - w, y + h * 0.2);
        c.quadraticCurveTo(x, y - h * 1.2, x + w, y + h * 0.2);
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
        c.quadraticCurveTo(x, y + h * 0.8, x + w, y);
      }
      line(g, c, LW * 1.05);
      continue;
    }
    // the battle form narrows the eyes to a hard stare (still showing white)
    const hh = wide ? h * 1.25 : e === 'snarl' ? h * 0.8 : h * (1 - fierce * 0.06);
    const al = new Path2D();
    al.moveTo(x - w, y + hh * 0.15);
    al.bezierCurveTo(x - w * 0.5, y - hh * 1.15, x + w * 0.55, y - hh * 1.15, x + w, y - hh * 0.05);
    al.bezierCurveTo(x + w * 0.45, y + hh * 0.95, x - w * 0.5, y + hh * 0.95, x - w, y + hh * 0.15);
    al.closePath();
    g.fillStyle = glow ? '#FFF4C0' : battle ? '#FFF1E6' : '#FFFDF7';
    g.fill(al);
    g.save();
    g.clip(al);
    if (battle) {
      // blood-hot corners
      g.globalAlpha = 0.45;
      g.fillStyle = '#E0402A';
      g.fill(ellipseP(x - w * 0.75, y, w * 0.3, hh * 0.7));
      g.globalAlpha = 1;
    }
    // iris: smaller than the eye so white shows on both sides
    const lookUp = e === 'awe' || e === 'eager' || e === 'puff' ? -hh * 0.3 : 0;
    const ix = x + w * 0.2;
    const iy = y + lookUp + hh * 0.05;
    const ir = hh * 0.78;
    const gr = g.createRadialGradient(ix, iy, 0, ix, iy, ir);
    if (glow) {
      gr.addColorStop(0, '#FFFFFF');
      gr.addColorStop(0.45, '#FFE36A');
      gr.addColorStop(1, '#E08A10');
    } else if (fierce === 2) {
      // battle glow: an ember-red iris
      gr.addColorStop(0, '#FFD27A');
      gr.addColorStop(0.35, '#E8401C');
      gr.addColorStop(1, '#5A0E08');
    } else {
      gr.addColorStop(0, '#1A0E08');
      gr.addColorStop(0.6, '#4A2A12');
      gr.addColorStop(0.9, '#9A6A2A');
      gr.addColorStop(1, '#2B1A12');
    }
    g.fillStyle = gr;
    g.fill(ellipseP(ix, iy, ir, ir));
    if (!glow) {
      g.fillStyle = '#0A0604';
      g.fill(ellipseP(ix, iy, ir * 0.42, ir * 0.42));
    }
    g.fillStyle = '#FFFFFF';
    g.fill(ellipseP(ix + ir * 0.35, iy - ir * 0.38, ir * 0.28, ir * 0.28));
    softFill(g, ellipseP(x, y - hh * 1.1, w * 1.2, hh * (child ? 0.45 : 0.7)), child ? 'rgba(80,30,10,0.22)' : 'rgba(60,20,6,0.5)', 0.005);
    g.restore();
    // kohl: a clean upper lid, a fine lower lid, and a slim wing to the temple
    const up = new Path2D();
    up.moveTo(x - w, y + hh * 0.15);
    up.bezierCurveTo(x - w * 0.5, y - hh * 1.15, x + w * 0.55, y - hh * 1.15, x + w, y - hh * 0.05);
    line(g, up, LW * 0.95);
    const lo = new Path2D();
    lo.moveTo(x + w, y - hh * 0.05);
    lo.bezierCurveTo(x + w * 0.45, y + hh * 0.95, x - w * 0.5, y + hh * 0.95, x - w, y + hh * 0.15);
    line(g, lo, LW * 0.5, INK, 0.8);
    const wg = new Path2D();
    const sx = wingDir < 0 ? x - w : x + w;
    const sy = wingDir < 0 ? y + hh * 0.15 : y - hh * 0.05;
    wg.moveTo(sx, sy);
    wg.quadraticCurveTo(sx + wingDir * w * 0.45, sy - hh * 0.05, sx + wingDir * w * (wingDir < 0 ? 0.7 : 0.45), sy - hh * 0.6);
    line(g, wg, LW * 0.8);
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
  // kirita mukut: a broad, low gold crown of filigree tiers with a jewelled front plate
  g.save();
  g.translate(0, -0.012);
  // side fan (karna phool) behind the ear
  const fan = new Path2D();
  fan.moveTo(-0.07, -0.23);
  fan.bezierCurveTo(-0.17, -0.27, -0.2, -0.17, -0.16, -0.12);
  fan.quadraticCurveTo(-0.13, -0.16, -0.095, -0.16);
  fan.closePath();
  goldPart(g, fan, P, [-0.14, -0.22], 0.03, 0);
  for (let i = 0; i < 4; i++) {
    const r = new Path2D();
    r.moveTo(-0.09, -0.19);
    r.lineTo(-0.16 - i * 0.008, -0.25 + i * 0.035);
    softStroke(g, r, P.goldSh, 0.004, 0.003, 0.6);
  }
  // crown body: wider than the skull, flaring slightly at the top
  const body = new Path2D();
  body.moveTo(-0.125, -0.235);
  body.quadraticCurveTo(0.01, -0.272, 0.152, -0.24);
  body.lineTo(0.16, -0.31);
  body.quadraticCurveTo(0.015, -0.345, -0.14, -0.305);
  body.closePath();
  goldPart(g, body, P, [-0.03, -0.3], 0.06, 0);
  g.save();
  g.clip(body);
  // filigree: two tiers of scrolls and bead rows, cast shadows under each tier
  for (const [y0, amp] of [
    [-0.252, 0.012],
    [-0.288, 0.012],
  ] as const) {
    const t = new Path2D();
    t.moveTo(-0.14, y0 + 0.012);
    t.quadraticCurveTo(0.01, y0 - 0.025, 0.16, y0 + 0.008);
    softStroke(g, t, '#4A2C08', 0.006, 0.003, 0.7);
    for (let i = 0; i < 11; i++) {
      const x = -0.12 + i * 0.026;
      const y = y0 - 0.01 * Math.sin((i / 10) * Math.PI) - 0.006;
      const sc = new Path2D();
      sc.arc(x, y, amp * 0.55, Math.PI * 0.1, Math.PI * 1.6);
      line(g, sc, LW * 0.3, P.goldSh, 0.8);
      g.fillStyle = P.goldHi;
      g.fill(ellipseP(x - 0.003, y - 0.004, 0.0028, 0.0028));
    }
  }
  softFill(g, ellipseP(0.0, -0.235, 0.16, 0.012), 'rgba(60,30,4,0.5)', 0.006);
  g.restore();
  // crest: a row of small petals (mostly spires) along the rim
  for (let i = 0; i < 9; i++) {
    const x = -0.12 + i * 0.033;
    const y = -0.303 - 0.03 * Math.sin((i / 8) * Math.PI);
    const p = new Path2D();
    p.moveTo(x - 0.014, y + 0.008);
    p.quadraticCurveTo(x - 0.004, y - 0.012, x, y - 0.03);
    p.quadraticCurveTo(x + 0.004, y - 0.012, x + 0.014, y + 0.008);
    p.closePath();
    goldPart(g, p, P, [x - 0.003, y - 0.01], 0.012, 0);
  }
  // front plate: an arched fan rising over the brow, a big jewel at its heart
  const fx = 0.09;
  const plate = new Path2D();
  plate.moveTo(fx - 0.05, -0.27);
  plate.bezierCurveTo(fx - 0.06, -0.33, fx - 0.03, -0.375, fx, -0.39);
  plate.bezierCurveTo(fx + 0.03, -0.375, fx + 0.06, -0.33, fx + 0.05, -0.27);
  plate.quadraticCurveTo(fx, -0.255, fx - 0.05, -0.27);
  plate.closePath();
  goldPart(g, plate, P, [fx - 0.015, -0.34], 0.035, 0);
  const inner = new Path2D();
  inner.moveTo(fx - 0.033, -0.278);
  inner.bezierCurveTo(fx - 0.04, -0.325, fx - 0.02, -0.355, fx, -0.365);
  inner.bezierCurveTo(fx + 0.02, -0.355, fx + 0.04, -0.325, fx + 0.033, -0.278);
  softStroke(g, inner, '#4A2C08', 0.005, 0.003, 0.7);
  // jewel: ruby with a deep core, a bright facet and a pearl drop
  const jw = ellipseP(fx, -0.31, 0.016, 0.019);
  const jg = g.createRadialGradient(fx - 0.005, -0.316, 0, fx, -0.31, 0.02);
  jg.addColorStop(0, '#FF8A70');
  jg.addColorStop(0.4, '#C81E14');
  jg.addColorStop(1, '#4A0604');
  g.fillStyle = jg;
  g.fill(jw);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.fill(ellipseP(fx - 0.006, -0.318, 0.004, 0.003, -0.4));
  for (const [x, y] of [
    [fx - 0.03, -0.29],
    [fx + 0.03, -0.29],
    [fx, -0.355],
  ] as const) {
    g.fillStyle = '#2E7D5A';
    g.fill(ellipseP(x, y, 0.006, 0.006));
    g.fillStyle = 'rgba(220,255,230,0.8)';
    g.fill(ellipseP(x - 0.002, y - 0.002, 0.002, 0.002));
  }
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
  og.globalAlpha = 0.18;
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    og.drawImage(m, Math.cos(a) * px, Math.sin(a) * px);
  }
  og.globalAlpha = 1;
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
  const outlined = contour(c, 0.5);
  return crop(outlined, ox, oy, pad);
};

const bake = (scene: Phaser.Scene, key: string, T: number, box: Box, draw: (g: Ctx) => void) => {
  if (scene.textures.exists(key) && HERO_META.has(key)) return;
  const r = paintLayer(T * HERO_RES, box, draw);
  HERO_META.set(key, { ox: r.ox, oy: r.oy });
  addTex(scene, key, r.c);
};

/** Dev/preview: the three layers composited exactly as baked (feet at the returned origin). */
/** Dev/preview: the runtime tail's resting banner, painted (the game draws it live). */
const paintTail = (g: Ctx, l: HeroLook, pose: HeroPose, px: number) => {
  const child = l.form === 'child';
  const bends = l.build === 'lean' ? [-0.45, -0.05, 0.2, 0.3, 0.3, 0.25, 0.3, 0.35, 0.35] : [-0.15, 0.4, 0.45, 0.45, 0.4, 0.25, 0.2, 0.35, 0.5];
  const seg = child ? 0.075 : 0.095;
  const r0 = child ? 0.046 : 0.054;
  const b = backAnchors(l, pose);
  const pts: J[] = [[b.tail.x * px, b.tail.y * px]];
  let ang = Math.atan2(0.45, -1);
  for (const k of bends) {
    ang += k;
    const q = pts[pts.length - 1] ?? [0, 0];
    pts.push([q[0] + Math.cos(ang) * seg * px, q[1] + Math.sin(ang) * seg * px]);
  }
  const C = heroColors(l);
  const rib = (dy: number, s: number) => {
    const L: J[] = [];
    const R: J[] = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)] ?? p;
      const c = pts[Math.min(pts.length - 1, i + 1)] ?? p;
      const dx = c[0] - a[0];
      const dyy = c[1] - a[1];
      const d = Math.hypot(dx, dyy) || 1;
      const w = r0 * px * s * (1 - (i / pts.length) * 0.38);
      L.push([p[0] - (dyy / d) * w, p[1] + dy * px + (dx / d) * w]);
      R.push([p[0] + (dyy / d) * w, p[1] + dy * px - (dx / d) * w]);
    });
    return curve([...L, ...R.reverse()], true);
  };
  g.fillStyle = C.tailSh;
  g.fill(rib(0, 1));
  softFill(g, rib(-r0 * 0.3, 0.75), C.tail, r0 * 0.4 * px);
  softFill(g, rib(-r0 * 0.5, 0.3), C.tailHi, r0 * 0.3 * px);
  const tip = pts[pts.length - 1] ?? [0, 0];
  softFill(g, ellipseP(tip[0], tip[1], r0 * 1.6 * px, r0 * 1.2 * px, ang), C.tuft, r0 * 0.3 * px);
};

export const previewHero = (look: HeroLook, pose: HeroPose, px: number, o: { expr?: HeroExpr; blink?: boolean; bruise?: boolean; glow?: boolean; grown?: boolean; tail?: boolean } = {}) => {
  const grown = o.grown ?? false;
  const body = paintLayer(px, BODY_BOX, (g) => drawBodyLayer(g, look, pose, grown));
  const arm = paintLayer(px, ARM_BOX, (g) => drawArmLayer(g, look, pose, grown));
  const head = paintLayer(px, HEAD_BOX, (g) => drawHeadLayer(g, look, { expr: o.expr ?? 'determined', blink: o.blink ?? false, bruise: o.bruise ?? false, glow: o.glow ?? false }));
  const W = 2.8 * px;
  const H = 3.4 * px;
  const fx = W / 2;
  const fy = H - 0.3 * px;
  const { c, g } = makeCanvas(W, H);
  if (o.tail) {
    g.save();
    g.translate(fx, fy);
    PX = 1;
    paintTail(g, look, pose, px);
    g.restore();
  }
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
const HEAD_BOX: [number, number, number, number] = [-0.34, -0.5, 0.3, 0.32];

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
