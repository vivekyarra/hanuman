// Animated Hanuman. Three baked layers (body, head, near arm) in a container, so the
// face can change expression and the near arm can cross the face. Around them: a
// physics tail (S-curve with sway, trailing, whip; on fire in Lanka), fluttering sash
// ends, auras, and story items (ring glint, chudamani glow, Dronagiri herbs).
// Purely visual: everything is derived from the sim state handed to update().
import * as Phaser from 'phaser';
import type { Level } from '../../shared/types';
import {
  armKey,
  backAnchors,
  bodyKey,
  COMBAT_POSES,
  ensureBody,
  ensureGada,
  ensureMango,
  ensureMountainProp,
  ensureHead,
  ensureHeroRays,
  headAnchor,
  headKey,
  headScale,
  gadaKey,
  HERO_META,
  HERO_RES,
  heroColors,
  itemAnchors,
  lookFor,
  mountainAnchor,
  MOVE_POSES,
  shoulderAnchor,
  slingAnchor,
  type HeroExpr,
  type HeroForm,
  type HeroLook,
  type HeroPose,
} from './heroArt';
import type { Particles } from './fx';
import { PHOTO_FRAMES, PHOTO_GADA, PHOTO_KEY, PHOTO_PPW, photoReady, photoRes, type PhotoPose } from './heroPhoto';
import { GOLD_N, hexNum } from './paint';
import type { Stage } from './stage';

export type HeroInput = {
  x: number;
  y: number;
  scale: number;
  facing: -1 | 1;
  grounded: boolean;
  wall: -1 | 0 | 1;
  vy: number;
  power: 'none' | 'grow' | 'shrink';
  hidden: boolean;
  /** 0..1 progress toward the goal (drives Day 1's hunger for the sun) */
  prog?: number;
  /** the run is finished */
  done?: boolean;
};

/** What the scene is doing with him; picks the photo puppet's base stance (no-op when painted). */
export type HeroMode = 'run' | 'climb' | 'dive' | 'arena';
/**
 * A world's grade for him (the photoreal backdrops): tint multiplies his colours, rimColor
 * lights his outline (and the heat rim), rimDir is where that light comes from (radians,
 * screen space: 0 = from the right, -PI/2 = from above).
 */
export type HeroLighting = { tint?: number; rimColor?: number; rimDir?: number };
/** the photo hero is drawn this much bigger than the painted one (the hitbox never changes) */
const PHOTO_BIG = 1.0;
/** how far the key light's rim reaches (Shadow filter offset units) */
const RIM_OFF = 0.6;

type Action = { kind: 'smash' | 'hurt' | 'stagger'; t: number; dir: -1 | 1 | 0 };
/** gada on the back (slung) → reaching over the shoulder (drawing) → in hand (armed) → back again */
type ArmPhase = 'slung' | 'drawing' | 'armed' | 'sheathing';
const DRAW_T = 0.17;
const SHEATH_T = 0.25;
/** seconds with no foe in range before he slings the gada back */
const CALM_T = 1.5;
/** gada swing: wind-up → impact → recoil */
const WINDUP_T = 0.13;
const SMASH_T = 0.46;
/** pose cross-fade (s): the outgoing frame lingers ~4 frames, faint */
const GHOST_T = 0.07;
/** Day 1 finish beats (s after the finish): grow · jaws open · chomp · cheeks full, hold → hand-over */
export const MANGO = { grow: 0.45, bite: 0.9, chomp: 1.05, end: 2.25 };

type Key = [number, number, number];
const LEAP_SQ: Key[] = [
  [0, 1.16, 0.84],
  [0.05, 0.87, 1.15],
  [0.22, 1, 1],
];
const LAND_SQ: Key[] = [
  [0, 1.2, 0.8],
  [0.09, 0.95, 1.05],
  [0.18, 1.02, 0.98],
  [0.26, 1, 1],
];
const BIG_LAND_SQ: Key[] = [
  [0, 1.28, 0.72],
  [0.11, 0.93, 1.07],
  [0.22, 1.03, 0.97],
  [0.32, 1, 1],
];
const IMPACT: Key[] = [
  [0, 1.1, 0.92],
  [0.12, 1, 1],
];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** ease out with a little overshoot */
const backOut = (k: number) => {
  const c = 1.9;
  const x = k - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
};
/** smooth (smoothstep) interpolation through [time, sx, sy] keys */
const track = (keys: Key[], t: number): [number, number] => {
  const first = keys[0];
  if (!first || t <= first[0]) return first ? [first[1], first[2]] : [1, 1];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    const a = keys[i - 1];
    if (!a || !b) continue;
    if (t <= b[0]) {
      const u = (t - a[0]) / Math.max(1e-4, b[0] - a[0]);
      const e = u * u * (3 - 2 * u);
      return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
    }
  }
  const z = keys[keys.length - 1];
  return z ? [z[1], z[2]] : [1, 1];
};

/** Visual size by chapter (hitbox unchanged): youth x1.1, Veera x1.3, battle form x1.45. */
const sizeFor = (day: number, form: HeroForm) => {
  if (!day) return form === 'mace' ? 1.3 : form === 'adult' ? 1.1 : 1;
  return day >= 23 ? 1.15 : day >= 18 ? 1.1 : day >= 4 ? 1.05 : 1;
};

type XY = { x: number; y: number };
/** Graphics point lists only read x/y; skip allocating Vector2s every frame. */
const V = (a: XY[]) => a as unknown as Phaser.Math.Vector2[];

const N_TAIL = 10;
const N_SASH = 5;
type Pt = { x: number; y: number; px: number; py: number };
const pt = (): Pt => ({ x: 0, y: 0, px: 0, py: 0 });

/** S-curve rest bends of the tail, root → tip (radians per segment, facing right). */
const BENDS = [-0.3, 0.05, 0.42, 0.5, 0.45, 0.38, 0.42, 0.5, 0.45, 0.4];
/** Standing hero: the tail rises behind him like a banner, the tip curling forward. */
const BANNER = [-0.15, 0.4, 0.45, 0.45, 0.4, 0.25, 0.2, 0.35, 0.5, 0.5];
/** The forgotten one (Days 4–17): a low, tired droop. */
const DROOP = [-0.45, -0.05, 0.2, 0.3, 0.3, 0.25, 0.3, 0.35, 0.35, 0.3];

export class HeroView {
  private scene: Phaser.Scene;
  private U: number;
  readonly form: HeroForm;
  readonly look: HeroLook;
  private day: number;
  private rig: Phaser.GameObjects.Container;
  private body: Phaser.GameObjects.Image;
  private head: Phaser.GameObjects.Image;
  private arm: Phaser.GameObjects.Image;
  private eyeGlow: Phaser.GameObjects.Image;
  private ringGlint: Phaser.GameObjects.Image | null = null;
  private jewelGlow: Phaser.GameObjects.Image | null = null;
  private herbGlow: Phaser.GameObjects.Image | null = null;
  private tail: Phaser.GameObjects.Graphics;
  private flames: Phaser.GameObjects.Graphics | null = null;
  private auraGrow: Phaser.GameObjects.Image;
  private auraShrink: Phaser.GameObjects.Image;
  /** battle form (Days 23–30): a faint fiery aura that burns hotter each day */
  private fire: Phaser.GameObjects.Image;
  private rage: number;
  private rays: Phaser.GameObjects.Image;
  private petals: Phaser.GameObjects.Image[] = [];
  readonly saffron: Phaser.GameObjects.Image;
  private saffronExt = -1;
  private pts: Pt[] = [];
  private sash: Pt[][] = [[], []];
  private sq: { t: number; keys: Key[] } | null = null;
  /** visual size multiplier for this chapter (feet-anchored; the hitbox never changes) */
  readonly size: number;
  private scaleV = 0;
  private scaleVel = 0;
  private scaleTo = 0;
  private ringT = -1;
  private ringCol = 0xffd070;
  private ghosts: Phaser.GameObjects.Image[] = [];
  private ghostT = [0, 0, 0];
  private armRot = 0;
  private grabT = 9;
  private wasCling = false;
  private bound = false;
  private felledT = -1;
  private gadaA = 1;
  private hair: Phaser.GameObjects.Graphics | null = null;
  private aura: Phaser.GameObjects.Graphics | null = null;
  private steamT = 0;
  /** world-px position of the mouth (Day 1's mango flies into it) */
  mouth = { x: 0, y: 0 };
  /** reduced motion: Day 1's finish becomes a short crossfade */
  reducedMotion = false;
  private blinkT = 2;
  private t = 0;
  private alpha = 1;
  private fade = 0;
  private trailT = 0;
  private emberT = 0;
  private whip = 0;
  private hurtT = 0;
  private finishT = -1;
  private bruised = false;
  private action: Action | null = null;
  private hasGrow: boolean;
  private burning: boolean;
  private col: ReturnType<typeof heroColors>;
  goldenTail: boolean;
  /** extra visual scale (Day 18 grows with each ledge) */
  extraScale = 1;
  private parts: Particles | null;
  private last: HeroInput | null = null;
  /** adult with the gada: it rides slung on his back out of combat */
  private canSling: boolean;
  private slung: HeroLook;
  private gada: Phaser.GameObjects.Image | null = null;
  private armPhase: ArmPhase = 'slung';
  private armT = 0;
  private foeNear = false;
  private calm = 99;
  private mode: HeroMode = 'climb';
  /** adult days: the photo puppet replaces the painted layers once the atlas has loaded */
  private canPhoto: boolean;
  private photoOn = false;
  private photo: Phaser.GameObjects.Image | null = null;
  private pgada: Phaser.GameObjects.Image | null = null;
  private pgadaBack = false;
  private mount: Phaser.GameObjects.Image | null = null;
  private swing: XY[] = [];
  /** directional rim: a light-coloured 'shadow' cast toward the key light (an edge of light on that side) */
  private rimLight: Phaser.Filters.Shadow | null = null;
  private light = { tint: 0xffffff, rimColor: 0xffb060, rimDir: -2.2 };
  private glowWarm: Phaser.Filters.Glow | null = null;
  private warmBase = 0;
  /** ground contact shadow (follows the last floor he stood on while airborne) */
  private shadow: Phaser.GameObjects.Image;
  private groundY = NaN;
  /** smash impact: the hero's own animation runs slow for a beat (the sim never does) */
  private slowT = 0;
  /** smash impact hook (Climb punches the camera) */
  onImpact: (() => void) | null = null;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, U: number, form: HeroForm, goldenTail: boolean, parts: Particles | null, level?: Level) {
    this.scene = scene;
    this.U = U;
    this.form = form;
    this.day = level?.day ?? 0;
    this.look = lookFor(form, this.day);
    this.goldenTail = goldenTail;
    this.parts = parts;
    this.hasGrow = !!level && (!!level.growPerLedge || level.tiles.some((t) => t.k === 'seal' && t.power === 'grow'));
    this.burning = !!level?.burnRoofs;
    this.col = heroColors(this.look);
    this.size = sizeFor(this.day, form);
    this.canSling = this.look.mace && this.look.form === 'adult';
    this.slung = this.canSling ? { ...this.look, sling: true } : this.look;
    this.canPhoto = this.look.form === 'adult';
    this.bakeAll();
    ensureHeroRays(scene);
    const add = (key: string, tint: number) => scene.add.image(0, 0, key).setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setAlpha(0);
    this.saffron = add('glow', 0xff9a2a);
    this.rays = add('hero_rays', 0xffd070);
    this.auraGrow = add('glow', 0xffc040);
    this.auraShrink = add('glow', 0x60a0ff);
    this.fire = add('glow', 0xff4a18);
    this.rage = this.look.build === 'fierce' ? Math.min(1, Math.max(0.15, (this.day - 22) / 8)) : 0;
    this.tail = scene.add.graphics();
    this.body = scene.add.image(0, 0, bodyKey(this.slung, 'idle'));
    this.head = scene.add.image(0, 0, headKey(this.look, 'determined'));
    this.arm = scene.add.image(0, 0, armKey(this.slung, 'idle'));
    this.eyeGlow = add('glow', 0xffe080);
    // ghost frames for pose cross-fades sit just under their live layer
    const gh = () => scene.add.image(0, 0, '__WHITE').setVisible(false);
    this.ghosts = [gh(), gh(), gh()];
    const [g0, g1, g2] = this.ghosts;
    const kids: Phaser.GameObjects.GameObject[] = [g0 ?? this.body, this.body, g1 ?? this.head, this.head];
    if (this.look.form === 'adult') {
      // loose locks streaming in the wind, over the baked hair
      this.hair = scene.add.graphics();
      kids.push(this.hair);
    }
    kids.push(g2 ?? this.arm, this.arm, this.eyeGlow);
    this.rig = scene.add.container(0, 0, kids);
    if (this.look.build === 'fierce' || this.look.build === 'heroic') {
      // readability against busy Lanka backdrops: a tight dark rim, then a warm halo
      const f = this.rig.enableFilters().filters;
      f?.external.addGlow(0x1a0804, 2.2, 0, 1, false, 6, 3);
      this.warmBase = this.look.build === 'fierce' ? 1.6 : 1.1;
      this.glowWarm = f?.external.addGlow(0xff8a3a, this.warmBase, 0, 1, false, 6, 7) ?? null;
    }
    if (this.canSling) {
      this.gada = scene.add.image(0, 0, gadaKey(this.look));
      this.rig.addAt(this.gada, 0);
    }
    if (this.look.ring) {
      this.ringGlint = add('p_spark', 0xfff0a0);
      this.rig.add(this.ringGlint);
    }
    if (this.look.jewel) {
      this.jewelGlow = add('glow', 0xfff4d8);
      this.rig.add(this.jewelGlow);
    }
    if (this.look.mountain) {
      this.herbGlow = add('glow', 0xb8ff70);
      this.rig.add(this.herbGlow);
    }
    this.shadow = scene.add.image(0, 0, 'glow').setTint(0x000000).setAlpha(0);
    layer.add([this.shadow, this.fire, this.saffron, this.rays, this.auraGrow, this.auraShrink]);
    if (this.rage > 0) {
      // the battle aura licks upward like flame
      this.aura = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
      layer.add(this.aura);
    }
    layer.add(this.tail);
    if (this.burning) {
      this.flames = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
      layer.add(this.flames);
    }
    layer.add(this.rig);
    for (let i = 0; i < 6; i++) {
      const p = add('p_petal', 0x7fb0ff);
      layer.add(p);
      this.petals.push(p);
    }
    for (let i = 0; i < N_TAIL; i++) this.pts.push(pt());
    for (const s of this.sash) for (let i = 0; i < N_SASH; i++) s.push(pt());
  }

  /**
   * Paint what the first frames need now (movement poses + the default face), and queue
   * every other variant this chapter can show; update() paints one per frame so level
   * start never stalls. Until a variant exists the view falls back to the plain one.
   */
  private bakeAll() {
    const sc = this.scene;
    const l = this.look;
    const U = this.U;
    const q = this.queue;
    if (this.canSling) {
      // out of combat he starts with the gada slung; the in-hand set follows first in the queue
      ensureBody(sc, this.slung, U, false, MOVE_POSES);
      ensureGada(sc, l, U);
      for (const p of [...MOVE_POSES, 'draw'] as HeroPose[]) q.push(() => ensureBody(sc, l, U, false, [p]));
      if (this.hasGrow) for (const p of MOVE_POSES) q.push(() => ensureBody(sc, this.slung, U, true, [p]));
    } else ensureBody(sc, l, U, false, MOVE_POSES);
    ensureHead(sc, l, U, 'determined');
    q.push(() => ensureHead(sc, l, U, 'determined', true));
    const exprs: HeroExpr[] = ['eager', 'wince', 'joy'];
    if (l.form !== 'child') exprs.push('snarl');
    if (this.day === 1) exprs.unshift('awe', 'puff', 'bite');
    for (const e of exprs) q.push(() => ensureHead(sc, l, U, e));
    if (this.day === 1) q.push(() => ensureHead(sc, l, U, 'awe', true));
    if (this.day === 2) for (const e of ['determined', ...exprs] as HeroExpr[]) q.push(() => ensureHead(sc, l, U, e, false, true));
    if (this.day === 2) q.push(() => ensureHead(sc, l, U, 'determined', true, true));
    if (l.palette === 'divine') for (const e of ['determined', 'snarl', 'joy', 'eager'] as HeroExpr[]) q.push(() => ensureHead(sc, l, U, e, false, false, true));
    for (const p of COMBAT_POSES) q.push(() => ensureBody(sc, l, U, false, [p]));
    if (this.hasGrow) for (const p of MOVE_POSES) q.push(() => ensureBody(sc, l, U, true, [p]));
  }

  private queue: (() => void)[] = [];

  /** Pick a texture key, falling back while its variant is still queued. */
  private pick(key: string, fallback: string) {
    return this.scene.textures.exists(key) && HERO_META.has(key) ? key : fallback;
  }

  /** world-px position of the feet */
  get px() {
    return this.rig.x;
  }
  get py() {
    return this.rig.y;
  }

  private squash(keys: Key[]) {
    this.sq = { t: 0, keys };
  }

  /** take-off: a crouch squash, then extend and stretch */
  leap() {
    this.squash(LEAP_SQ);
  }

  /** touch-down: squash, rebound, settle (Climb adds the dust puff) */
  land(big: boolean) {
    this.squash(big ? BIG_LAND_SQ : LAND_SQ);
    this.whip = big ? 1 : 0.6;
    if (this.parts && this.photoOn && !this.reducedMotion) {
      // a heavyweight lands: dust kicked out low on both sides of his feet
      const U = this.U;
      const m = this.size * PHOTO_BIG;
      const n = big ? 12 : 7;
      for (let i = 0; i < n; i++) {
        const d = i % 2 ? 1 : -1;
        const v = 0.6 + Math.random() * 0.9;
        this.parts.emit({ key: 'p_puff', x: this.rig.x + d * U * 0.18 * m, y: this.rig.y - U * 0.03, vx: d * U * v * (big ? 3.2 : 2.2), vy: -U * (0.2 + Math.random() * 0.5), drag: 4, life: 0.45 + Math.random() * 0.3, s0: (U / 90) * m, s1: (U / 45) * m, a0: 0.55, a1: 0, tint: 0xcdb79a });
      }
    }
  }

  /** Gada swing: wind-up then impact (combat hook). dir overrides facing for the swing. */
  playSmash(dir: -1 | 1 | 0 = 0) {
    this.action = { kind: 'smash', t: 0, dir };
    // the swing always has the gada in hand: drawn in this very frame
    this.armPhase = 'armed';
    this.calm = 0;
  }

  /**
   * A foe or a live boss duel is in range (Climb.ts, every frame): draw the gada; once
   * nothing has been near for CALM_T, sling it back.
   */
  setArmed(on: boolean) {
    this.foeNear = on;
  }

  /** Took a hit: recoil and wince (combat hook). */
  playHurt() {
    this.action = { kind: 'hurt', t: 0, dir: 0 };
    this.hurtT = 0.45;
    if (this.day === 2) this.bruised = true;
  }

  /** Day 26: the Brahmastra's coils hold him (strain pose) or let go. */
  setBound(on: boolean) {
    this.bound = on;
    if (!on) this.playStagger();
  }

  /** HP gone: collapse to the knees, then fall forward (cleared on respawn). */
  playFelled() {
    if (this.felledT >= 0) return;
    this.felledT = 0;
    this.action = null;
    this.bound = false;
  }

  /** Day 1: mango juice bursting from the chomp. */
  juice() {
    if (!this.parts) return;
    const U = this.U;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      this.parts.emit({ key: 'p_dot', x: this.mouth.x, y: this.mouth.y, vx: Math.cos(a) * U * 2.2, vy: Math.sin(a) * U * 2.2 - U, drag: 2.5, life: 0.5, s0: U / 70, s1: 0, a0: 1, a1: 0, tint: i % 2 ? 0xffb020 : 0xffe060 });
    }
  }

  /** Skip Day 1's mango beat (tap): jump to the hand-over. */
  skipFinish(t: number) {
    if (this.finishT >= 0 && this.finishT < t) this.finishT = t;
  }

  /** Knocked off balance. */
  playStagger() {
    this.action = { kind: 'stagger', t: 0, dir: 0 };
  }

  /** Feed the sim's per-tick events (visual reactions only). */
  events(ev: readonly string[]) {
    for (const e of ev) {
      switch (e) {
        case 'fall':
          this.hurtT = 0.5;
          if (this.day === 2) this.bruised = true; // the vajra's mark stays all day
          break;
        case 'knock':
          this.playStagger();
          break;
        case 'smash':
        case 'attack':
          this.playSmash();
          break;
        case 'hit':
        case 'hurt':
          this.playHurt();
          break;
        case 'finish':
          this.finishT = 0;
          break;
        case 'heroFelled':
          this.playFelled();
          break;
        case 'respawn':
          this.action = null;
          this.felledT = -1;
          this.bound = false;
          break;
      }
    }
  }

  /** "gathering strength": dissolve into golden motes */
  dissolve() {
    this.fade = -1;
    if (!this.parts || !this.last) return;
    const U = this.U;
    for (let i = 0; i < 26; i++) {
      this.parts.emit({
        key: i % 3 ? 'p_dot' : 'p_spark',
        x: this.rig.x + (Math.random() - 0.5) * U * 0.7,
        y: this.rig.y - Math.random() * U * 1.2,
        vx: (Math.random() - 0.5) * U * 1.2,
        vy: -U * (0.6 + Math.random() * 1.6),
        drag: 1.2,
        life: 0.8 + Math.random() * 0.6,
        s0: (U / 40) * (0.4 + Math.random() * 0.5),
        s1: 0,
        a0: 1,
        a1: 0,
        tint: i % 2 ? 0xffd66a : 0xffa030,
        add: true,
        spin: 3,
      });
    }
  }

  /** reform at the shrine: motes rush in, then the body fades back */
  reform(x: number, y: number) {
    this.fade = 1;
    this.alpha = 0;
    this.resetChains(x * this.U, -y * this.U);
    if (!this.parts) return;
    const U = this.U;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = U * 1.4;
      this.parts.emit({
        key: 'p_spark',
        x: x * U + Math.cos(a) * r,
        y: -y * U - U * 0.6 + Math.sin(a) * r,
        to: { x: x * U, y: -y * U - U * 0.6 },
        life: 0.45,
        s0: U / 60,
        s1: U / 30,
        a0: 0.3,
        a1: 1,
        tint: 0xffd66a,
        add: true,
      });
    }
  }

  private resetChains(x: number, y: number) {
    for (const p of [...this.pts, ...(this.sash[0] ?? []), ...(this.sash[1] ?? [])]) {
      p.x = p.px = x;
      p.y = p.py = y;
    }
  }

  private place(img: Phaser.GameObjects.Image, key: string, x: number, y: number, rot = 0, s = 1) {
    if (img.texture.key !== key) img.setTexture(key);
    const m = HERO_META.get(key);
    if (m) img.setOrigin(m.ox / img.width, m.oy / img.height);
    img.setPosition(x, y).setRotation(rot).setScale(s / HERO_RES);
  }

  update(dt: number, h: HeroInput) {
    if (this.slowT > 0) {
      // the smash's slow-mo beat: his own animation only (the sim is untouched)
      this.slowT -= dt;
      dt *= 0.3;
    }
    this.last = h;
    this.t += dt;
    const job = this.queue.shift();
    if (job) job();
    const U = this.U;
    const L = this.look;
    const t = this.t;
    const humble = L.build === 'lean' ? 0.96 : 1;
    // ---- grow / shrink: a sprung tween toward the sim's scale, with a burst ring
    if (Math.abs(h.scale - this.scaleTo) > 0.05) {
      if (this.scaleTo > 0) {
        this.ringT = 0;
        this.ringCol = h.scale > this.scaleTo ? 0xffd070 : 0x8ab8ff;
      }
      this.scaleTo = h.scale;
    }
    if (this.scaleV <= 0) this.scaleV = h.scale;
    {
      const k = Math.min(dt, 1 / 30);
      this.scaleVel += ((h.scale - this.scaleV) * 260 - this.scaleVel * 22) * k;
      this.scaleV += this.scaleVel * k;
    }
    const divine = L.palette === 'divine';
    // ---- pose (combat actions override movement)
    let pose: HeroPose = 'idle';
    let facing = h.facing;
    const cling = !h.grounded && h.wall !== 0;
    if (cling) {
      pose = 'cling';
      facing = h.wall > 0 ? 1 : -1;
    } else if (!h.grounded) pose = h.vy > 1 ? 'leap' : 'fall';
    if (cling && !this.wasCling) this.grabT = 0;
    this.wasCling = cling;
    this.grabT += dt;
    if (this.bound) pose = 'stagger';
    const act = this.action;
    let actK = 0;
    if (act) {
      act.t += dt;
      const dur = act.kind === 'smash' ? SMASH_T : act.kind === 'hurt' ? 0.4 : 0.5;
      actK = Math.min(1, act.t / dur);
      if (act.t >= dur) this.action = null;
      else {
        pose = act.kind === 'smash' ? (act.t < WINDUP_T ? 'windup' : 'smash') : act.kind;
        if (act.dir) facing = act.dir;
        if (act.kind === 'smash' && act.t >= WINDUP_T && act.t - dt < WINDUP_T) {
          this.squash(IMPACT);
          if (!this.reducedMotion) this.slowT = 0.07;
          this.onImpact?.();
        }
      }
    }
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.finishT >= 0) this.finishT += dt;
    const ft = this.finishT;
    const fin = h.done || ft >= 0;
    const mango = this.day === 1 && fin && !this.reducedMotion;
    // ---- gada: slung ↔ in hand (the battle-day finish raises it in a roar)
    let armed = !this.canSling;
    const roar = fin && this.canSling && !L.mountain;
    if (this.canSling) {
      this.calm = this.foeNear || roar ? 0 : this.calm + dt;
      const want = this.calm < CALM_T || act?.kind === 'smash';
      this.armT += dt;
      const ph = this.armPhase;
      if (ph === 'slung' && want) this.setPhase('drawing');
      else if (ph === 'drawing' && this.armT >= DRAW_T) this.setPhase('armed');
      else if (ph === 'armed' && !want) this.setPhase('sheathing');
      else if (ph === 'sheathing' && want) this.setPhase('drawing', DRAW_T * Math.max(0, 1 - this.armT / SHEATH_T));
      else if (ph === 'sheathing' && this.armT >= SHEATH_T) this.setPhase('slung');
      armed = this.armPhase !== 'slung';
      // the reach over the shoulder (an action — smash, hurt — takes precedence)
      if ((this.armPhase === 'drawing' || this.armPhase === 'sheathing') && !this.action) pose = 'draw';
    }
    // ---- felled (HP gone): sink to the knees, then topple forward and stay down
    const felled = this.felledT >= 0;
    if (felled) {
      this.felledT += dt;
      pose = 'hurt';
    }
    // ---- finish celebrations by act
    let hop = 0;
    let finScale = 1;
    let armTarget = 0;
    if (fin && !felled) {
      const f = Math.max(0, ft);
      if (mango) {
        // Day 1: grow in a burst, open wide, chomp the mango-sun, cheeks balloon
        if (f >= MANGO.grow && f - dt < MANGO.grow) {
          this.ringT = 0;
          this.ringCol = 0xffd070;
        }
        finScale = 1 + 0.6 * backOut(clamp01((f - MANGO.grow) / 0.3));
        if (f < MANGO.grow) pose = 'idle';
        else if (f < MANGO.chomp) pose = 'leap';
      } else if (L.form === 'child') {
        // a child's joy: two happy hops
        const k = f % 0.55;
        if (f < 1.1 && k < 0.45) {
          hop = Math.sin((k / 0.45) * Math.PI) * 0.45;
          pose = 'leap';
        }
      } else if (L.mountain) {
        // Day 29–30: heave the mountain overhead
        hop = Math.max(0, Math.sin(Math.min(1, f / 0.6) * Math.PI)) * 0.12;
        armTarget = -0.3 * (1 - backOut(clamp01(f / 0.6)));
      } else if (roar) {
        // battle days: the gada raised high, a roar
        if (f > 0.18 && f < 2.4) pose = 'windup';
      } else {
        // the humbled youth: one hop, a fist to the sky
        if (f < 0.45) hop = Math.sin((f / 0.45) * Math.PI) * 0.3;
        if (f < 1.2) pose = 'leap';
      }
    }
    // ---- expression
    const day1 = this.day === 1;
    const prog = h.prog ?? 0;
    let expr: HeroExpr = 'determined';
    if (felled) expr = 'wince';
    else if (fin) {
      const f = Math.max(0, ft);
      if (mango) expr = f < MANGO.grow ? 'awe' : f < MANGO.bite ? 'eager' : f < MANGO.chomp ? 'bite' : f < MANGO.end ? 'puff' : 'joy';
      else if (day1) expr = f < 0.3 ? 'bite' : f < 1.1 ? 'puff' : 'joy';
      else expr = roar && f > 0.18 && f < 2.4 ? 'snarl' : 'joy';
    } else if (this.hurtT > 0 || pose === 'hurt' || pose === 'stagger') expr = 'wince';
    else if (pose === 'windup' || pose === 'smash') expr = L.form === 'child' ? 'eager' : 'snarl';
    else if (pose === 'fall' && h.vy < -17) expr = 'wince';
    else if (day1 && prog > 0.86) expr = 'puff';
    else if (day1 && prog > 0.66) expr = 'awe';
    else if (pose === 'leap') expr = L.form === 'child' ? 'eager' : L.build === 'fierce' ? 'snarl' : 'determined';
    else if (L.build === 'fierce') expr = 'snarl'; // the battle form scowls even at rest
    else if (this.day === 3 && pose === 'idle' && L.form === 'child') expr = 'wince'; // straining under the gada
    this.blinkT -= dt;
    if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 2.5;
    const blink = this.blinkT < 0 && (expr === 'determined' || expr === 'awe');
    const big = this.photoOn ? PHOTO_BIG : 1;
    const sc = this.scaleV * this.extraScale * humble * this.size * finScale * big;
    const glow = divine && (h.power === 'grow' || ft >= 0 || pose === 'smash' || pose === 'windup' || this.extraScale > 1.3);
    const glowExpr = glow && (expr === 'determined' || expr === 'snarl' || expr === 'joy' || expr === 'eager');
    const bruise = this.day === 2 && this.bruised;
    const grown = this.hasGrow && MOVE_POSES.includes(pose) && this.scaleV * this.extraScale > 1.4;
    // ---- squash & stretch: keyed tracks (anticipation → stretch → settle), idle breath
    let sx = 1;
    let sy = 1;
    let rot = 0;
    let offX = 0;
    let offY = 0;
    if (this.sq) {
      this.sq.t += dt;
      const v = track(this.sq.keys, this.sq.t);
      sx = v[0];
      sy = v[1];
      if (this.sq.t >= (this.sq.keys[this.sq.keys.length - 1]?.[0] ?? 0)) this.sq = null;
    } else if (h.grounded && !act && !felled) {
      // breathing: the chest rises, the shoulders lift a touch
      const b = Math.sin(t * 2.6) * (this.photoOn ? 0.024 : 0.016);
      sy = 1 + b;
      sx = 1 - b * (this.photoOn ? 0.25 : 0.5);
    }
    // mid-air: tuck at the apex, then open out and reach for the landing
    if (!h.grounded && !cling && !act && !felled) {
      const apex = 1 - clamp01(Math.abs(h.vy) / 5);
      const tuck = apex * apex * (3 - 2 * apex);
      sx *= 1 - 0.05 * tuck;
      sy *= 1 - 0.09 * tuck;
      rot += 0.14 * tuck * facing;
      rot += Math.max(-0.25, Math.min(0.25, -h.vy * 0.012)) * facing;
      if (h.vy < -14) armTarget = Math.sin(t * 17) * 0.38; // long drop: flailing
      else if (h.vy < -4) armTarget = -0.12 * clamp01((-h.vy - 4) / 6); // reaching down for the ground
    }
    if (cling && !act) {
      // the hand slaps onto the wall, then the feet scrabble for purchase
      const g = clamp01(this.grabT / 0.14);
      armTarget = -0.45 * (1 - g * g * (3 - 2 * g));
      const sc0 = clamp01(this.grabT / 0.6);
      offY = Math.abs(Math.sin(t * 26)) * -0.025 * (1 - sc0);
      sy *= 1 - 0.04 * (1 - sc0) * Math.abs(Math.sin(t * 26));
    }
    if (act) {
      const k = actK;
      if (act.kind === 'smash') {
        if (act.t < WINDUP_T) {
          // wind-up: coil back, the gada drawn further behind
          const w = act.t / WINDUP_T;
          rot -= 0.1 * w * facing;
          armTarget = -0.28 * w;
          sx *= 1 + 0.04 * w;
          sy *= 1 - 0.05 * w;
        } else {
          // impact, then recoil: lunge forward and ease back
          const r = clamp01((act.t - WINDUP_T) / (SMASH_T - WINDUP_T));
          const lunge = Math.sin(Math.min(1, r * 2.2) * Math.PI * 0.5) * (1 - r);
          rot += 0.12 * lunge * facing;
          offX += 0.12 * lunge * facing;
          armTarget = 0.3 * (1 - r) * (1 - r);
        }
      } else if (act.kind === 'hurt') {
        const d = (1 - k) * (1 - k);
        rot -= 0.22 * d * facing;
        offX -= 0.18 * d * facing;
        armTarget = -0.35 * d;
      } else {
        rot += Math.sin(act.t * 22) * 0.09 * (1 - k);
        offX -= 0.08 * (1 - k) * facing;
      }
    }
    if (this.bound && !felled) {
      // straining against the coils: a tremble, chest heaving, arms pinned
      offX += Math.sin(t * 47) * 0.012;
      sy *= 0.96 + Math.sin(t * 7) * 0.015;
      sx *= 1.02;
      armTarget = -0.15 + Math.sin(t * 31) * 0.04;
    }
    if (felled) {
      const f = this.felledT;
      // 0–0.35 s: buckle to the knees · 0.35–0.85 s: topple forward · then a small bounce, still
      const knees = clamp01(f / 0.35);
      const kn = knees * knees * (3 - 2 * knees);
      sy *= 1 - 0.2 * kn;
      sx *= 1 + 0.06 * kn;
      const fall = clamp01((f - 0.35) / 0.5);
      const fe = fall * fall;
      const settle = f > 0.85 ? Math.sin(Math.min(1, (f - 0.85) / 0.25) * Math.PI) * 0.06 * (1 - clamp01((f - 0.85) / 0.25)) : 0;
      rot += (1.4 * fe - settle) * facing;
      armTarget = 0.5 * fe;
    }
    if (hop > 0) offY -= hop;
    // the bigger battle-form hero stands off a wall he clings to (so he never sinks into it)
    if (cling) offX -= h.wall * (this.size * big - 1) * 0.32 * this.scaleV;
    const X = (h.x + offX) * U;
    const Y = -(h.y - offY) * U;
    this.rig.setPosition(X, Y).setScale(sx * sc * facing, sy * sc).setRotation(rot);
    // ---- layers: the photo puppet (the cinematic's Hanuman) once its atlas is in, else painted
    if (!this.photoOn && this.canPhoto && photoReady(this.scene)) this.enablePhoto();
    let tailAt: XY | null;
    let sashAt: XY | null = null;
    if (this.photoOn) tailAt = this.layPhoto(dt, h, pose, { fin, roar, felled, cling, ft, mango });
    else {
      const movePose: HeroPose = !h.grounded ? (h.vy > 1 ? 'leap' : 'fall') : 'idle';
      const Lb = armed ? L : this.slung;
      const fbPose = MOVE_POSES.includes(pose) ? pose : movePose;
      // until the in-hand set is baked, fall back to the slung look (the gada stays on his back)
      const fb = this.canSling ? this.slung : L;
      const want = bodyKey(Lb, pose, grown);
      const bk = this.pick(want, bodyKey(fb, fbPose));
      const ak = bk === want ? this.pick(armKey(Lb, pose, grown), armKey(fb, fbPose)) : armKey(fb, fbPose);
      const shown: HeroPose = bk === want ? pose : fbPose;
      // pose changes cross-fade: the outgoing frame lingers a few frames under the new one
      if (this.body.texture.key !== bk) this.ghost(0, this.body);
      this.place(this.body, bk, 0, 0);
      // the near arm swings about the shoulder (anticipation, flail, grab, follow-through)
      this.armRot += (armTarget - this.armRot) * Math.min(1, dt * 22);
      const sp = shoulderAnchor(L, shown);
      const ar = this.armRot;
      const ca = Math.cos(ar);
      const sa0 = Math.sin(ar);
      if (this.arm.texture.key !== ak) this.ghost(2, this.arm);
      this.place(this.arm, ak, (sp.x - (ca * sp.x - sa0 * sp.y)) * U, (sp.y - (sa0 * sp.x + ca * sp.y)) * U, ar);
      const ha = headAnchor(L, shown);
      // the slung gada: its own image behind the body, swaying with his movement
      if (this.gada) {
        const onBack = !armed || bk !== want;
        this.gadaA += ((onBack ? 1 : 0) - this.gadaA) * Math.min(1, dt * 30);
        this.gada.setVisible(this.gadaA > 0.02).setAlpha(this.gadaA);
        const sa = slingAnchor(this.slung, shown);
        const sway = Math.sin(t * 2.3) * 0.03 + Math.max(-0.18, Math.min(0.18, h.vy * 0.012)) + this.whip * 0.12 * Math.sin(t * 14) - this.armRot * 0.15;
        this.place(this.gada, gadaKey(L), sa.x * U, sa.y * U, sa.rot + sway);
      }
      // shrunk: keep the face readable (head scales up relative to the body)
      let hs = 1 + Math.max(0, 1 - this.scaleV) * 0.7;
      if (expr === 'puff') {
        // cheeks balloon out (Day 1's mango: bigger, wobbling)
        const pf = mango ? 0.1 * backOut(clamp01((Math.max(0, ft) - MANGO.chomp) / 0.25)) : 0;
        hs *= 1 + pf + Math.sin(t * 16) * 0.025;
      }
      if (expr === 'bite') hs *= 1.06;
      const nod = h.grounded && !act ? Math.sin(t * 2.6 + 0.6) * 0.004 * U : 0;
      // hair and head ride a slow wind sway
      const hsway = Math.sin(t * 1.7) * 0.02 + (h.grounded ? 0 : -h.vy * 0.004);
      const hk = headKey(L, expr, blink, bruise, glowExpr);
      const hkey = this.pick(hk, headKey(L, 'determined'));
      if (this.head.texture.key !== hkey) this.ghost(1, this.head);
      this.place(this.head, hkey, ha.x * U, ha.y * U + nod, ha.rot + hsway * 0.3, hs);
      this.fadeGhosts(dt);
      // eye glow (divine): a warm bloom over the eyes
      const hr = ha.rot + hsway * 0.3;
      const rc = Math.cos(hr);
      const rs = Math.sin(hr);
      const hk0 = hs * headScale(L);
      const hp = (qx: number, qy: number) => ({ x: (ha.x + (qx * rc - qy * rs) * hk0) * U, y: (ha.y + (qx * rs + qy * rc) * hk0) * U + nod });
      const eye = hp(0.09, -0.17);
      // battle form: the eyes burn red, hotter each day
      const rageEye = this.rage > 0 && !glowExpr && expr !== 'wince' ? 0.5 + 0.4 * this.rage + Math.sin(t * 7) * 0.1 : 0;
      this.eyeGlow.setTint(glowExpr ? 0xffe080 : 0xff3818);
      this.eyeGlow.setPosition(eye.x, eye.y).setScale((U * (this.rage > 0 ? 0.4 : 0.32)) / 128).setAlpha(glowExpr ? 0.55 + Math.sin(t * 9) * 0.15 : rageEye);
      this.drawHair(hp, hsway, h, hs);
      const mouth = hp(0.16, -0.06);
      this.mouth = this.rigToWorld(mouth.x, mouth.y);
      // breath steam (battle form): a hot exhale every second or so
      if (this.rage > 0 && this.parts && !h.hidden && this.alpha > 0.5) {
        this.steamT -= dt;
        if (this.steamT < 0) {
          this.steamT = 1.1 - this.rage * 0.4;
          for (let i = 0; i < 2; i++)
            this.parts.emit({ key: 'p_puff', x: this.mouth.x, y: this.mouth.y, vx: facing * U * (0.5 + Math.random() * 0.4), vy: -U * (0.3 + Math.random() * 0.3), drag: 2.5, life: 0.6, s0: U / 160, s1: U / 70, a0: 0.3, a1: 0, tint: 0xf4e8dc });
        }
      }
      // ---- story items
      if (this.ringGlint || this.jewelGlow) {
        const ia = itemAnchors(armed ? L : this.slung, shown);
        const tw = 0.5 + 0.5 * Math.sin(this.t * 3.1);
        this.ringGlint?.setPosition(ia.hand.x * U, ia.hand.y * U).setRotation(this.t * 1.5).setScale((U / 40) * (0.18 + tw * 0.25)).setAlpha(0.3 + tw * 0.6);
        this.jewelGlow?.setPosition(ia.waist.x * U, ia.waist.y * U).setScale((U * (0.26 + tw * 0.06)) / 128).setAlpha(0.3 + tw * 0.25);
      }
      if (this.herbGlow) {
        const m = mountainAnchor(L, shown);
        this.herbGlow.setPosition(m.x * U, m.y * U).setScale((U * 1.4) / 128).setAlpha(0.45 + Math.sin(this.t * 2.3) * 0.2);
      }
      const back = backAnchors(L, shown);
      tailAt = back.tail;
      sashAt = back.sash;
    }
    // ---- fade (dissolve / reform)
    if (this.fade < 0) this.alpha = Math.max(0, this.alpha - dt * 5);
    else if (this.fade > 0) {
      this.alpha = Math.min(1, this.alpha + dt * 4);
      if (this.alpha >= 1) this.fade = 0;
    }
    const vis = h.hidden ? 0 : this.alpha;
    this.rig.setAlpha(vis);
    this.tail.setAlpha(vis);
    this.flames?.setAlpha(vis);
    // ---- contact shadow: a soft blob on the floor under him, shrinking as he rises
    if (h.grounded) this.groundY = Y;
    if (!Number.isFinite(this.groundY)) this.groundY = Y;
    {
      const up = Math.max(0, this.groundY - Y) / U;
      const k = clamp01(1 - up / 3.2);
      const w = U * (L.form === 'child' ? 0.75 : 1.05) * sc * (0.55 + 0.45 * k);
      this.shadow
        .setPosition(X, this.groundY + U * 0.02)
        .setScale(w / 128, (w * 0.22) / 128)
        .setAlpha((h.wall !== 0 && !h.grounded ? 0 : 0.42 * k) * vis);
    }
    // ---- auras
    const pulse = 0.85 + Math.sin(this.t * 8) * 0.15;
    const midY = Y - U * (L.form === 'child' ? 0.6 : 0.95) * sc;
    this.auraGrow.setPosition(X, midY).setScale((U * 3.2 * sc) / 128).setAlpha(h.power === 'grow' ? 0.75 * pulse * vis : 0);
    this.auraShrink.setPosition(X, Y - U * 0.4 * sc).setScale((U * 2.2) / 128).setAlpha(h.power === 'shrink' ? 0.7 * pulse * vis : 0);
    if (this.rage > 0) {
      const fl = 0.8 + 0.12 * Math.sin(this.t * 11) + 0.08 * Math.sin(this.t * 17.3);
      this.fire.setPosition(X, midY - U * 0.1 * sc).setScale((U * (2.4 + this.rage * 0.8) * sc) / 128, (U * (2.9 + this.rage * 1.0) * sc) / 128).setAlpha((0.14 + 0.3 * this.rage) * fl * vis);
      this.emberT -= dt;
      if (this.parts && vis > 0 && this.emberT < 0 && !this.burning) {
        this.emberT = 0.35 - this.rage * 0.22;
        this.parts.emit({
          key: 'p_dot',
          x: X + (Math.random() - 0.5) * U * 0.8 * sc,
          y: Y - Math.random() * U * 1.8 * sc,
          vx: (Math.random() - 0.5) * U * 0.4,
          vy: -U * (0.6 + Math.random() * 0.8),
          drag: 0.6,
          life: 0.6 + Math.random() * 0.5,
          s0: (U / 40) * 0.35,
          s1: 0,
          a0: 0.9,
          a1: 0,
          tint: Math.random() < 0.5 ? 0xff7a20 : 0xffc040,
          add: true,
        });
      }
    }
    // divine: a halo of rays (strong when colossal)
    const rayA = h.power === 'grow' ? 0.7 : divine ? 0.18 + (glow ? 0.2 : 0) : 0;
    this.rays.setPosition(X, midY).setRotation(this.t * 0.25).setScale((U * (h.power === 'grow' ? 3.6 : 2.4) * sc) / 256).setAlpha(rayA * vis * (0.85 + 0.15 * Math.sin(this.t * 2)));
    this.petals.forEach((p, i) => {
      const a = this.t * 2.5 + (i / this.petals.length) * Math.PI * 2;
      const r = U * 0.55;
      p.setPosition(X + Math.cos(a) * r, Y - U * 0.35 + Math.sin(a) * r * 0.5)
        .setRotation(a + Math.PI / 2)
        .setScale(U / 90)
        .setAlpha(h.power === 'shrink' ? 0.8 * vis : 0);
    });
    this.saffron.setPosition(X, midY).setScale((U * 2.8 * sc) / 128);
    if (this.saffronExt < 0) this.saffron.setAlpha(divine ? (0.3 + 0.08 * Math.sin(this.t * 2.2)) * vis : 0);
    else this.saffron.setAlpha(this.saffronExt);
    // ---- tail + sash
    const toWorld = (bx: number, by: number) => this.rigToWorld(bx * U, by * U);
    const g = this.tail;
    g.clear();
    this.flames?.clear();
    if (this.whip > 0) this.whip = Math.max(0, this.whip - dt * 1.6);
    if (sashAt) {
      const sa = toWorld(sashAt.x, sashAt.y);
      this.drawSash(dt, sa.x, sa.y, sc, facing, vis);
    }
    // (the photo's camera-facing frame carries its own tail)
    const ta = tailAt ? toWorld(tailAt.x, tailAt.y) : { x: X, y: Y - U * 0.9 * sc };
    this.drawTail(dt, ta.x, ta.y, sc, facing, h, tailAt ? vis : 0);
    if (this.photoOn) this.drawSwing(vis);
    this.drawAura(X, Y, sc, vis);
    this.drawRing(dt, X, midY, sc, vis);
  }

  /** rig-local px → world px (follows the rig's scale, flip and rotation) */
  private rigToWorld(lx: number, ly: number) {
    const r = this.rig;
    const x = lx * r.scaleX;
    const y = ly * r.scaleY;
    const c = Math.cos(r.rotation);
    const s = Math.sin(r.rotation);
    return { x: r.x + x * c - y * s, y: r.y + x * s + y * c };
  }

  /** Keep the outgoing frame of layer i (0 body, 1 head, 2 arm) and fade it out under the new one. */
  private ghost(i: number, src: Phaser.GameObjects.Image) {
    const g = this.ghosts[i];
    if (!g || !this.scene.textures.exists(src.texture.key) || src.texture.key === '__WHITE') return;
    g.setTexture(src.texture.key, src.frame.name).setOrigin(src.originX, src.originY).setPosition(src.x, src.y).setRotation(src.rotation).setScale(src.scaleX, src.scaleY).setVisible(true);
    this.ghostT[i] = GHOST_T;
  }

  private fadeGhosts(dt: number) {
    this.ghosts.forEach((g, i) => {
      const t = (this.ghostT[i] ?? 0) - dt;
      this.ghostT[i] = t;
      if (t <= 0) g.setVisible(false);
      else g.setAlpha((t / GHOST_T) * (t / GHOST_T) * 0.5);
    });
  }

  /** Loose locks blowing back from the head (adults): hair in the wind. */
  private drawHair(hp: (x: number, y: number) => { x: number; y: number }, sway: number, h: HeroInput, hs: number) {
    const g = this.hair;
    if (!g) return;
    g.clear();
    const U = this.U;
    const wind = 1 + (h.grounded ? 0 : Math.min(1.5, Math.abs(h.vy) * 0.06));
    const wild = this.look.build === 'fierce' ? 1.35 : this.look.build === 'heroic' ? 1.1 : 0.8;
    const roots: [number, number, number][] = [
      [-0.12, -0.3, 0.0],
      [-0.2, -0.25, 1.3],
      [-0.25, -0.16, 2.1],
      [-0.27, -0.06, 2.9],
      [-0.25, 0.04, 3.7],
    ];
    const w = Math.max(1, U * 0.012 * hs);
    for (const [rx, ry, ph] of roots) {
      const pts: XY[] = [];
      for (let i = 0; i <= 5; i++) {
        const v = i / 5;
        const wave = Math.sin(this.t * 4.2 * wind + ph - v * 2.4) * 0.03 * v * wind;
        pts.push(hp(rx - v * 0.17 * wild, ry + v * (0.04 + ph * 0.012) + wave + sway * v * 0.5));
      }
      g.lineStyle(w * 1.6, 0x0e0805, 0.55);
      g.strokePoints(V(pts), false);
      g.lineStyle(w * 0.8, 0x2a1a10, 0.9);
      g.strokePoints(V(pts), false);
    }
  }

  /** Battle form: tongues of fire licking up around him (behind the body). */
  private drawAura(X: number, Y: number, sc: number, vis: number) {
    const g = this.aura;
    if (!g) return;
    g.clear();
    if (vis <= 0) return;
    const U = this.U;
    const t = this.t;
    const R = this.rage;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const bx = X + u * U * 0.42 * sc;
      const by = Y - U * (0.25 + (1 - u * u) * 0.75) * sc;
      const fl = 0.7 + 0.3 * Math.sin(t * 9 + i * 2.1) * Math.sin(t * 5.3 + i);
      const len = U * sc * (0.45 + 0.35 * (1 - Math.abs(u))) * (0.6 + R * 0.5) * fl;
      const w = U * sc * 0.1;
      const sw = t * 7 + i * 1.7;
      const q: XY[] = [];
      for (let j = 0; j <= 6; j++) {
        const v = j / 6;
        q.push({ x: bx - w * (1 - v) + Math.sin(v * 3 + sw) * w * 0.7 * v + u * len * 0.25 * v, y: by - len * v });
      }
      for (let j = 6; j >= 0; j--) {
        const v = j / 6;
        q.push({ x: bx + w * (1 - v) + Math.sin(v * 3 + sw) * w * 0.7 * v + u * len * 0.25 * v, y: by - len * v });
      }
      g.fillStyle(0xff3a10, (0.1 + 0.12 * R) * vis);
      g.fillPoints(V(q), true);
    }
  }

  /** Grow / shrink / Day 1 burst: an expanding ring. */
  private drawRing(dt: number, X: number, Y: number, sc: number, vis: number) {
    if (this.ringT < 0) return;
    this.ringT += dt;
    const k = this.ringT / 0.45;
    if (k >= 1) {
      this.ringT = -1;
      return;
    }
    const g = this.tail;
    const U = this.U;
    const r = U * (0.4 + k * 1.6) * Math.max(0.6, sc);
    g.lineStyle(U * 0.08 * (1 - k), this.ringCol, 0.8 * (1 - k) * vis);
    g.strokeCircle(X, Y, r);
    g.lineStyle(U * 0.025 * (1 - k), 0xffffff, 0.7 * (1 - k) * vis);
    g.strokeCircle(X, Y, r * 0.96);
  }

  private setPhase(p: ArmPhase, t = 0) {
    this.armPhase = p;
    this.armT = t;
  }

  private chain(P: Pt[], ax: number, ay: number, seg: number, dt: number, gx: number, gy: number, damp: number) {
    const p0 = P[0];
    if (!p0) return;
    if (p0.x === 0 && p0.y === 0) for (const p of P) Object.assign(p, { x: ax, y: ay, px: ax, py: ay });
    p0.x = p0.px = ax;
    p0.y = p0.py = ay;
    const h = Math.min(dt, 1 / 30);
    for (let i = 1; i < P.length; i++) {
      const p = P[i];
      if (!p) continue;
      const vx = (p.x - p.px) * damp;
      const vy = (p.y - p.py) * damp;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + gx * h * h;
      p.y += vy + gy * h * h;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1];
        const b = P[i];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const diff = (d - seg) / d;
        if (i === 1) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
        }
      }
    }
  }

  private drawSash(dt: number, ax: number, ay: number, sc: number, facing: number, vis: number) {
    const U = this.U;
    const g = this.tail;
    const seg = U * (this.look.form === 'child' ? 0.055 : 0.07) * sc;
    this.sash.forEach((P, k) => {
      const wind = Math.sin(this.t * (5 + k) + k * 2) * U * 4;
      this.chain(P, ax + k * U * 0.03 * facing * sc, ay + k * U * 0.015 * sc, seg, dt, -facing * U * 3 + wind, U * 14, 0.9);
      if (vis <= 0) return;
      const w = U * 0.03 * sc * (1 - k * 0.2);
      const pts = this.ribbon(P, w, w * 1.25);
      // no ink outline: a soft darker edge only
      g.fillStyle(hexNum(this.col.sashSh), 0.45);
      g.fillPoints(this.ribbon(P, w + U * 0.006 * sc, w * 1.25 + U * 0.006 * sc), true);
      g.fillStyle(hexNum(k ? this.col.sashSh : this.col.sash), 1);
      g.fillPoints(pts, true);
      const tip = P[P.length - 1];
      if (tip) {
        // a frayed cloth end, not a gold tassel
        g.fillStyle(hexNum(this.col.sashSh), 1);
        g.fillCircle(tip.x, tip.y, w * 0.7);
      }
    });
  }

  /** Ribbon polygon around a chain, width w0 at the root to w1 at the tip. */
  private ribbon(P: XY[], w0: number, w1: number): Phaser.Math.Vector2[] {
    const left: XY[] = [];
    const right: XY[] = [];
    const n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)];
      const b = P[Math.min(n - 1, i + 1)];
      const p = P[i];
      if (!a || !b || !p) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const w = w0 + (w1 - w0) * (i / Math.max(1, n - 1));
      left.push({ x: p.x - (dy / d) * w, y: p.y + (dx / d) * w });
      right.push({ x: p.x + (dy / d) * w, y: p.y - (dx / d) * w });
    }
    return V(left.concat(right.reverse()));
  }

  private drawTail(dt: number, ax: number, ay: number, sc: number, facing: number, h: HeroInput, vis: number) {
    const U = this.U;
    const P = this.pts;
    const child = this.look.form === 'child';
    const seg = U * (child ? 0.075 : 0.095) * sc;
    // physics: light gravity, heavy damping, plus an angular spring toward the S-curve
    const air = !h.grounded;
    this.chain(P, ax, ay, seg, dt, 0, U * (air ? 4 : 2), air ? 0.9 : 0.82);
    const k = Math.min(1, dt * (air ? 13 : 20));
    let ang = Math.atan2(0.45, -facing); // root: back and a little down
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1];
      const b = P[i];
      if (!a || !b) continue;
      const sway = Math.sin(this.t * 2.2 - i * 0.55) * (0.1 + i * 0.02);
      const whip = this.whip * Math.sin(this.t * 22 - i * 0.9) * 0.55;
      const rest = air ? BENDS : this.look.build === 'lean' ? DROOP : BANNER;
      ang += ((rest[i - 1] ?? 0.4) + sway + whip) * facing;
      const tx = a.x + Math.cos(ang) * seg;
      const ty = a.y + Math.sin(ang) * seg;
      b.x += (tx - b.x) * k;
      b.y += (ty - b.y) * k;
      ang = Math.atan2(b.y - a.y, b.x - a.x);
    }
    // sample a smooth centreline
    const S: [number, number][] = [];
    const n = P.length;
    for (let i = 0; i < n - 1; i++) {
      const a = P[Math.max(0, i - 1)];
      const b = P[i];
      const c = P[i + 1];
      const d = P[Math.min(n - 1, i + 2)];
      if (!a || !b || !c || !d) continue;
      for (let s = 0; s < 4; s++) {
        const t = s / 4;
        const t2 = t * t;
        const t3 = t2 * t;
        S.push([
          0.5 * (2 * b.x + (-a.x + c.x) * t + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * t2 + (-a.x + 3 * b.x - 3 * c.x + d.x) * t3),
          0.5 * (2 * b.y + (-a.y + c.y) * t + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * t2 + (-a.y + 3 * b.y - 3 * c.y + d.y) * t3),
        ]);
      }
    }
    const last = P[n - 1];
    if (last) S.push([last.x, last.y]);
    if (vis <= 0 || S.length < 2) return;
    const g = this.tail;
    const pts = S.map(([x, y]) => ({ x, y }));
    const r0 = U * (child ? 0.046 : this.photoOn ? 0.066 : 0.054) * sc;
    // the video's tail tapers to a curled point (no tuft)
    const r1 = r0 * (this.photoOn ? 0.38 : 0.62);
    const ol = U * 0.016 * sc;
    const gold = this.goldenTail;
    const base = gold ? 0xffc93a : hexNum(this.col.tail);
    const dark = gold ? 0xb07a10 : hexNum(this.col.tailSh);
    const hi = gold ? 0xfff0a0 : hexNum(this.col.tailHi);
    // shaded volume, no ink: core shadow → mid-tone → lit top → rim
    g.fillStyle(dark, 0.35);
    g.fillPoints(this.ribbon(pts, r0 + ol * 0.3, r1 + ol * 0.3), true);
    g.fillStyle(dark, 1);
    g.fillPoints(this.ribbon(pts, r0, r1), true);
    const up = pts.map((p) => ({ x: p.x, y: p.y - r0 * 0.3 }));
    g.fillStyle(base, 0.6);
    g.fillPoints(this.ribbon(up, r0 * 0.86, r1 * 0.86), true);
    g.fillStyle(base, 1);
    g.fillPoints(this.ribbon(up, r0 * 0.68, r1 * 0.68), true);
    g.lineStyle(Math.max(1, r0 * 0.25), hi, 0.55);
    g.strokePoints(V(up.map((p) => ({ x: p.x, y: p.y - r0 * 0.35 })).slice(1, -2)), false);
    // tuft: a darker teardrop at the tip
    const tip = pts[pts.length - 1];
    const pre = pts[pts.length - 3] ?? pts[0];
    if (tip && pre && !this.photoOn) {
      const a = Math.atan2(tip.y - pre.y, tip.x - pre.x);
      const L = r0 * 3.6;
      const W = r0 * 1.7;
      const tuft = (w: number, l: number) => {
        const q: { x: number; y: number }[] = [];
        for (let i = 0; i <= 12; i++) {
          const th = (i / 12) * Math.PI * 2;
          // teardrop: round near the tail, pointed at the end
          const u = Math.cos(th);
          const v = Math.sin(th) * (0.55 + 0.45 * (1 - u) * 0.5) * w;
          const lx = (u * 0.5 + 0.5) * l - l * 0.15;
          q.push({ x: tip.x + Math.cos(a) * lx - Math.sin(a) * v, y: tip.y + Math.sin(a) * lx + Math.cos(a) * v });
        }
        return q;
      };
      g.fillStyle(dark, 0.4);
      g.fillPoints(V(tuft(W + ol * 0.4, L + ol * 0.6)), true);
      g.fillStyle(gold ? 0xe0a020 : hexNum(this.col.tuft), 1);
      g.fillPoints(V(tuft(W, L)), true);
      g.lineStyle(Math.max(1, r0 * 0.18), hi, 0.45);
      g.lineBetween(tip.x, tip.y, tip.x + Math.cos(a) * L * 0.7, tip.y + Math.sin(a) * L * 0.7);
    }
    if (this.burning && this.flames) this.drawFire(dt, pts, r0, sc, h);
    // golden tail cosmetic: glitter trail
    if (gold && this.parts && last) {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.05;
        this.parts.emit({ key: 'p_spark', x: last.x, y: last.y, vx: (Math.random() - 0.5) * 20, vy: 15, life: 0.6, s0: U / 70, s1: 0, tint: GOLD_N, add: true, spin: 4 });
      }
    }
  }

  /** Lanka Burns: flames licking up along the tail, embers drifting off. */
  private drawFire(dt: number, pts: { x: number; y: number }[], r0: number, sc: number, h: HeroInput) {
    const f = this.flames;
    if (!f) return;
    const U = this.U;
    const t = this.t;
    const lean = Math.max(-1, Math.min(1, -h.vy * 0.04));
    const start = Math.floor(pts.length * 0.3);
    const tongue = (x: number, y: number, w: number, len: number, sway: number, col: number, a: number) => {
      // a curling flame tongue: wide base, wavering S to a sharp tip
      const q: XY[] = [];
      const n = 7;
      for (let j = 0; j <= n; j++) {
        const v = j / n;
        const wob = Math.sin(v * 3.2 + sway) * w * 0.6 * v;
        q.push({ x: x - w * (1 - v) * (1 - v * 0.3) + wob + lean * len * 0.3 * v, y: y - len * v });
      }
      for (let j = n; j >= 0; j--) {
        const v = j / n;
        const wob = Math.sin(v * 3.2 + sway) * w * 0.6 * v;
        q.push({ x: x + w * (1 - v) * (1 - v * 0.3) + wob + lean * len * 0.3 * v, y: y - len * v + (j === 0 ? w * 0.4 : 0) });
      }
      f.fillStyle(col, a);
      f.fillPoints(V(q), true);
    };
    for (let i = start; i < pts.length; i += 2) {
      const p = pts[i];
      if (!p) continue;
      const k = (i - start) / Math.max(1, pts.length - start);
      const fl = 0.65 + 0.35 * Math.sin(t * 17 + i * 1.7) * Math.sin(t * 11 + i);
      const len = U * sc * (0.2 + k * 0.22) * (0.75 + fl * 0.5);
      const w = r0 * (1.4 + k * 0.7);
      const sw = t * 9 + i * 1.3;
      tongue(p.x, p.y + w * 0.3, w, len, sw, 0xe8361a, 0.8);
      tongue(p.x, p.y + w * 0.2, w * 0.65, len * 0.72, sw + 0.5, 0xffa020, 0.85);
      tongue(p.x, p.y + w * 0.1, w * 0.32, len * 0.42, sw + 1, 0xfff0a0, 0.9);
    }
    const tip = pts[pts.length - 1];
    if (tip) {
      f.fillStyle(0xff6a1a, 0.55);
      f.fillCircle(tip.x, tip.y - r0, r0 * (3 + Math.sin(t * 13)));
      f.fillStyle(0xffe070, 0.7);
      f.fillCircle(tip.x, tip.y - r0 * 0.5, r0 * 1.6);
    }
    this.emberT -= dt;
    if (this.emberT <= 0 && this.parts) {
      this.emberT = 0.045;
      const p = pts[start + Math.floor(Math.random() * (pts.length - start))];
      if (p) {
        this.parts.emit({
          key: 'p_dot',
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * U * 1.2,
          vy: -U * (1 + Math.random() * 1.5),
          drag: 1.5,
          life: 0.5 + Math.random() * 0.5,
          s0: (U / 55) * (0.6 + Math.random() * 0.6),
          s1: 0,
          a0: 1,
          a1: 0,
          tint: Math.random() < 0.5 ? 0xffa030 : 0xffe070,
          add: true,
        });
      }
    }
  }

  /** The scene's stance for him: run (sprint), climb (default), dive (head-first fall), arena (fighting stance). */
  setMode(mode: HeroMode) {
    this.mode = mode;
  }

  /** Match a world's grade (photoreal backdrops): see HeroLighting. Safe before the photo loads. */
  setLighting(l: HeroLighting) {
    if (l.tint !== undefined) this.light.tint = l.tint;
    if (l.rimColor !== undefined) this.light.rimColor = l.rimColor;
    if (l.rimDir !== undefined) this.light.rimDir = l.rimDir;
    this.rimLight = this.rig.enableFilters().filters?.external.addShadow(0, 0, 0.06, 1.4, this.light.rimColor, 6, 0.8) ?? null;
    this.applyLighting();
  }

  private applyLighting() {
    const L = this.light;
    for (const o of [this.photo, this.pgada, this.ghosts[0]]) if (o && this.photoOn) o.setTint(L.tint);
    if (this.glowWarm) this.glowWarm.color = L.rimColor;
    if (this.rimLight) {
      this.rimLight.color = L.rimColor;
      this.rimLight.x = Math.cos(L.rimDir) * RIM_OFF;
      this.rimLight.y = Math.sin(L.rimDir) * RIM_OFF;
    }
  }

  /** Swap the painted layers for the photo puppet (once; the atlas is shared by every scene). */
  private enablePhoto() {
    const sc = this.scene;
    this.photoOn = true;
    for (const o of [this.body, this.head, this.arm, ...this.ghosts]) o.setVisible(false).setAlpha(0);
    this.hair?.setVisible(false);
    this.gada?.setVisible(false);
    this.photo = sc.add.image(0, 0, PHOTO_KEY, 'idle');
    const pg = sc.add.image(0, 0, PHOTO_KEY, 'idle').setVisible(false);
    this.ghosts[0] = pg;
    this.ghostT[0] = 0;
    this.pgada = sc.add.image(0, 0, PHOTO_KEY, 'gada').setOrigin(PHOTO_GADA.grip[0] / PHOTO_GADA.r[2], PHOTO_GADA.grip[1] / PHOTO_GADA.r[3]).setVisible(false);
    this.rig.add([pg, this.photo, this.pgada]);
    this.rig.bringToTop(this.eyeGlow);
    if (this.look.mountain) {
      const key = ensureMountainProp(sc, this.U);
      const m = HERO_META.get(key);
      this.mount = sc.add.image(0, 0, key);
      if (m) this.mount.setOrigin(m.ox / this.mount.width, m.oy / this.mount.height);
      this.rig.addAt(this.mount, 0);
    }
    // the cinematic's look: a warm rim light (and a dark edge for busy backdrops) on every adult day
    if (this.look.build === 'lean') {
      const f = this.rig.enableFilters().filters;
      f?.external.addGlow(0x1a0804, 1.6, 0, 1, false, 6, 3);
      this.warmBase = 0.8;
      this.glowWarm = f?.external.addGlow(0xff9a4a, this.warmBase, 0, 1, false, 6, 6) ?? null;
    }
    this.applyLighting();
    // the video's tail: long, thick and brown like his hair, not skin-toned
    this.col = { ...this.col, tail: '#5e3b24', tailSh: '#2c1a0e', tailHi: '#b07a4a', tuft: '#24150b' };
  }

  /**
   * Photo puppet: pick the whole-body frame for the pose, rotate it about the feet (standing)
   * or the body centre (airborne), and put the gada in his fist when it is drawn. Returns the
   * tail root (rig-local wu), or null for a frame that carries its own tail.
   */
  private layPhoto(dt: number, h: HeroInput, pose: HeroPose, o: { fin: boolean; roar: boolean; felled: boolean; cling: boolean; ft: number; mango: boolean }): XY | null {
    const img = this.photo;
    const pg = this.pgada;
    if (!img || !pg) return null;
    const U = this.U;
    const t = this.t;
    const ph = this.armPhase;
    const inHand = this.canSling && ph !== 'slung';
    const mode = this.mode;
    const air = !h.grounded && !o.cling;
    const base: PhotoPose = mode === 'run' ? 'stride' : mode === 'arena' ? 'crouch' : 'idle';
    const BARE: Partial<Record<PhotoPose, PhotoPose>> = { idle: 'idleBare', stride: 'strideBare', crouch: 'crouchBare', launch: 'launchBare', fly: 'flyBare' };
    const bare = (p: PhotoPose): PhotoPose => BARE[p] ?? p;
    // held-gada angle per stance (0 = upright, + = tipped forward): forward and up in flight
    const held = (p: PhotoPose) => (p.startsWith('stride') ? 0.55 : p.startsWith('crouch') ? 0.95 : p.startsWith('launch') ? 0.45 : p.startsWith('fly') ? 0.85 : -0.12);
    let f: PhotoPose = base;
    let rot = 0;
    let mid = false;
    let gRot: number | null = null;
    let draw = 1; // 0 = gada on his back … 1 = in his fist
    let lift = 0;
    const act = this.action;
    if (o.felled) f = 'crouch';
    else if (pose === 'windup' && act) {
      // coil: the gada swings up and back over his shoulder
      f = 'strideBare';
      const w = clamp01(act.t / WINDUP_T);
      gRot = held('idle') + (-1.25 - held('idle')) * (w * (2 - w));
    } else if (pose === 'smash' && act) {
      // the blow: a fast arc forward and down, a short follow-through, then recover
      f = 'crouchBare';
      const r = clamp01((act.t - WINDUP_T) / (SMASH_T - WINDUP_T));
      const hit = clamp01(r / 0.28);
      gRot = -1.25 + (2.25 + 1.25) * (1 - (1 - hit) * (1 - hit) * (1 - hit)) - 0.75 * clamp01((r - 0.45) / 0.55);
    } else if (o.fin && !o.mango && this.look.form === 'adult' && !this.look.mountain) {
      if (o.roar) {
        // battle days: the gada thrust up high, a roar
        f = 'strideBare';
        gRot = o.ft > 0.18 ? -0.25 + Math.sin(t * 9) * 0.03 : held('stride');
      } else if (o.ft > 0.15) f = 'front'; // the hero turns to us
    } else if (o.cling) {
      // pressed to the wall: knees up, reaching
      f = 'crouch';
      mid = true;
      rot = -0.18;
    } else if (air) {
      mid = true;
      if (mode === 'dive') {
        f = 'fly';
        rot = 1.25;
      } else if (h.vy > 1) {
        f = 'launch';
        rot = -0.12;
      } else if (h.vy > -7) f = 'fly';
      else if (h.vy < -14) {
        f = 'fly';
        rot = 0.55;
      } else f = 'crouch'; // knees up, ready for the landing
    } else if (mode === 'run') {
      lift = Math.abs(Math.sin(t * 9)) * 0.035;
      rot = Math.sin(t * 9) * 0.025;
    }
    // the gada in his hand (drawn over the shoulder, held at the side, swung): once drawn it
    // stays in his fist through leaps, flight and clinging, until he slings it back
    if (gRot === null && inHand && !o.felled && f !== 'front') {
      gRot = held(f);
      if (ph === 'drawing') draw = clamp01(this.armT / DRAW_T);
      else if (ph === 'sheathing') draw = 1 - clamp01(this.armT / SHEATH_T);
    }
    if (gRot !== null) f = bare(f);
    const F = PHOTO_FRAMES[f];
    const k = (U / PHOTO_PPW) * (f === 'front' ? 0.83 : 1);
    const res = photoRes();
    const fw = F.r[2];
    const fh = F.r[3];
    const ox = mid ? fw / 2 : F.foot[0];
    const oy = mid ? fh / 2 : F.foot[1];
    const py0 = mid ? -0.9 * U : -lift * U;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    /** frame px → rig-local px */
    const pl = (x: number, y: number): XY => {
      const dx = (x - ox) * k;
      const dy = (y - oy) * k;
      return { x: dx * c - dy * s, y: py0 + dx * s + dy * c };
    };
    if (img.frame.name !== f) this.ghost(0, img);
    img.setFrame(f).setOrigin(ox / fw, oy / fh).setPosition(0, py0).setRotation(rot).setScale(k / res).setVisible(true).setAlpha(1);
    if (this.glowWarm) {
      // the heat rim: hotter (and flickering harder) the deeper into the war
      const heat = clamp01((this.day - 4) / 26);
      const fl = Math.sin(t * 6.3) * 0.5 + Math.sin(t * 10.7 + 1.3) * 0.3 + Math.sin(t * 17.1) * 0.2;
      this.glowWarm.outerStrength = this.warmBase * (0.85 + 0.45 * heat) + fl * (0.08 + 0.3 * heat);
    }
    this.fadeGhosts(dt);
    // gada: from the strap on his back (behind him) to his fist (in front)
    const swingOn = gRot !== null && pose === 'smash';
    if (gRot !== null) {
      const fist = pl(F.fist[0], F.fist[1]);
      const back = pl(F.head[0] - 5, F.head[1] + 151);
      const e = draw * draw * (3 - 2 * draw);
      const gr = -0.45 + (gRot + 0.45) * e;
      const behind = draw < 0.5;
      if (behind !== this.pgadaBack) {
        this.pgadaBack = behind;
        if (behind) this.rig.sendToBack(pg);
        else this.rig.bringToTop(pg);
        this.rig.bringToTop(this.eyeGlow);
      }
      pg.setPosition(back.x + (fist.x - back.x) * e, back.y + (fist.y - back.y) * e)
        .setRotation(gr + rot)
        .setScale((k * 1.15) / res)
        .setVisible(true);
      if (swingOn) {
        // the head of the gada leaves a short bronze smear through the swing
        const len = (PHOTO_GADA.grip[1] - 18) * k * 1.15;
        this.swing.push(this.rigToWorld(pg.x + Math.sin(gr + rot) * len, pg.y - Math.cos(gr + rot) * len));
        if (this.swing.length > 6) this.swing.shift();
      }
    } else pg.setVisible(false);
    if (!swingOn && this.swing.length) this.swing.shift();
    // eyes, mouth (breath steam), story items
    const eye = pl(F.eye[0], F.eye[1]);
    const rageEye = this.rage > 0 && pose !== 'hurt' && pose !== 'stagger' ? 0.3 + 0.25 * this.rage + Math.sin(t * 7) * 0.06 : 0;
    this.eyeGlow.setTint(0xff3818).setPosition(eye.x, eye.y).setScale((U * 0.22) / 128).setAlpha(f === 'front' ? 0 : rageEye);
    const m = pl(F.mouth[0], F.mouth[1]);
    this.mouth = this.rigToWorld(m.x, m.y);
    const hd = pl(F.head[0], F.head[1]);
    if (this.ringGlint || this.jewelGlow) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3.1);
      const waist = pl(F.foot[0] + (F.fist[0] - F.foot[0]) * 0.55, F.foot[1] + (F.head[1] - F.foot[1]) * 0.47);
      // (no sparkle on the photo's fist: it read as a blade, and he wears nothing that glints)
      this.ringGlint?.setAlpha(0);
      this.jewelGlow?.setPosition(waist.x, waist.y).setScale((U * (0.26 + tw * 0.06)) / 128).setAlpha(0.3 + tw * 0.25);
    }
    if (this.mount) {
      // Dronagiri rides on his back shoulder; the finish heaves it higher
      const heave = o.fin ? Math.sin(Math.min(1, Math.max(0, o.ft) / 0.6) * Math.PI * 0.5) * 0.35 * U : 0;
      const mx = hd.x - 0.28 * U;
      const my = hd.y + 0.12 * U - heave;
      this.mount.setPosition(mx, my).setRotation(-0.12 + rot).setScale(0.8 / HERO_RES);
      this.herbGlow?.setPosition(mx, my - 0.35 * U).setScale((U * 1.2) / 128).setAlpha(0.45 + Math.sin(t * 2.3) * 0.2);
    }
    if (f === 'front') return null;
    const ta = pl(F.tail[0], F.tail[1]);
    return { x: ta.x / U, y: ta.y / U };
  }

  /** Photo puppet: the bronze smear of a gada swing. */
  private drawSwing(vis: number) {
    const P = this.swing;
    if (P.length < 2 || vis <= 0) return;
    const g = this.tail;
    const w = this.U * 0.1 * this.size;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1];
      const b = P[i];
      if (!a || !b) continue;
      const k = i / (P.length - 1);
      g.lineStyle(w * k, 0xffe2a8, 0.32 * k * vis);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  setSaffronGlow(a: number) {
    this.saffronExt = a;
    this.saffron.setAlpha(a);
  }

  destroy() {
    this.rig.destroy();
    this.tail.destroy();
    this.flames?.destroy();
    this.auraGrow.destroy();
    this.auraShrink.destroy();
    this.fire.destroy();
    this.shadow.destroy();
    this.rays.destroy();
    this.saffron.destroy();
    for (const p of this.petals) p.destroy();
  }
}

type SunParts = { face: Phaser.GameObjects.Image; rays: Phaser.GameObjects.Image };
const isSun = (v: unknown): v is SunParts =>
  typeof v === 'object' && v !== null && (v as Partial<SunParts>).face instanceof Phaser.GameObjects.Image && (v as Partial<SunParts>).rays instanceof Phaser.GameObjects.Image;

/**
 * Day 1's finish, visual only: the sun ripens into a mango, flies into the grown child's
 * jaws, his cheeks balloon and the sky dims; after a short hold the normal finish takes
 * over. Reduced motion: a short sun → mango crossfade. Tap skips to the hand-over.
 */
export class SunMango {
  readonly end: number;
  private img: Phaser.GameObjects.Image;
  private dim: Phaser.GameObjects.Rectangle;
  private sun: SunParts | null;
  private st: Stage;
  private hero: HeroView;
  private rm: boolean;
  private juiced = false;

  constructor(scene: Phaser.Scene, st: Stage, sun: unknown, hero: HeroView, rm: boolean) {
    this.st = st;
    this.hero = hero;
    this.rm = rm;
    this.sun = isSun(sun) ? sun : null;
    this.end = rm ? 0.9 : MANGO.end;
    this.img = scene.add.image(0, 0, ensureMango(scene)).setAlpha(0);
    st.top.add(this.img);
    this.dim = scene.add.rectangle(-4000, -4000, 8000, 8000, 0x0a0820, 1).setOrigin(0, 0).setAlpha(0);
    st.bg.add(this.dim);
  }

  /** t = seconds since the finish */
  update(t: number) {
    const sun = this.sun;
    const L = this.st.L;
    const sx = sun ? sun.face.x + L.colX : L.colX + L.colW / 2;
    const sy = sun ? sun.face.y : L.H * 0.18;
    const size = sun ? Math.max(40, sun.face.displayWidth) : L.colW * 0.25;
    const base = (size * 1.15) / 256;
    if (this.rm) {
      const k = clamp01(t / 0.3);
      sun?.face.setAlpha(1 - k);
      sun?.rays.setAlpha(1 - k);
      this.img.setPosition(sx, sy).setScale(base).setAlpha(k * (1 - clamp01((t - this.end + 0.2) / 0.2)));
      return;
    }
    // ripen: the sun fades out as the mango swells in its place
    const m = clamp01(t / MANGO.grow);
    sun?.face.setAlpha(1 - m);
    sun?.rays.setAlpha((1 - m) * (1 - m));
    // fly into the jaws on an arc, shrinking to a mouthful
    const tr = clamp01((t - MANGO.grow) / (MANGO.chomp - MANGO.grow));
    const e = tr * tr * (3 - 2 * tr);
    const U = this.st.U;
    const mo = this.st.toScreen(this.hero.mouth.x / U, -this.hero.mouth.y / U);
    const mouthS = (L.ppu * this.st.zoomMul * 0.5) / 256;
    const x = sx + (mo.x - sx) * e;
    const y = sy + (mo.y - sy) * e - Math.sin(e * Math.PI) * L.H * 0.06;
    const s = (base + (mouthS - base) * e) * (0.4 + 0.6 * backOut(m));
    const gone = t >= MANGO.chomp;
    this.img.setPosition(x, y).setScale(s).setRotation(Math.sin(t * 7) * 0.12 * (1 - e) + e * 0.6).setAlpha(gone ? 0 : Math.min(1, m * 1.6));
    if (gone && !this.juiced) {
      this.juiced = true;
      this.hero.juice();
    }
    // the swallowed sun: the sky dims
    this.dim.setAlpha(0.5 * clamp01((t - MANGO.chomp) / 0.35));
  }

  destroy() {
    this.img.destroy();
    this.dim.destroy();
  }
}
