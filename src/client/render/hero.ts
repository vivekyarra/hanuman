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
  slingAnchor,
  type HeroExpr,
  type HeroForm,
  type HeroLook,
  type HeroPose,
} from './heroArt';
import type { Particles } from './fx';
import { GOLD_N, hexNum } from './paint';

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

type Action = { kind: 'smash' | 'hurt' | 'stagger'; t: number; dir: -1 | 1 | 0 };
/** gada on the back (slung) → reaching over the shoulder (drawing) → in hand (armed) → back again */
type ArmPhase = 'slung' | 'drawing' | 'armed' | 'sheathing';
const DRAW_T = 0.17;
const SHEATH_T = 0.25;
/** seconds with no foe in range before he slings the gada back */
const CALM_T = 1.5;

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
  private squashT = 0;
  private squashX = 1;
  private squashY = 1;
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
    this.canSling = this.look.mace && this.look.form === 'adult';
    this.slung = this.canSling ? { ...this.look, sling: true } : this.look;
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
    this.rig = scene.add.container(0, 0, [this.body, this.head, this.arm, this.eyeGlow]);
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
    layer.add([this.fire, this.saffron, this.rays, this.auraGrow, this.auraShrink, this.tail]);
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

  leap() {
    this.squashT = 0.1;
    this.squashX = 0.85;
    this.squashY = 1.15;
  }

  land(big: boolean) {
    this.squashT = 0.1;
    this.squashX = big ? 1.22 : 1.15;
    this.squashY = big ? 0.78 : 0.85;
    this.whip = big ? 1 : 0.6;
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
        case 'respawn':
          this.action = null;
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
    this.last = h;
    this.t += dt;
    const job = this.queue.shift();
    if (job) job();
    const U = this.U;
    const L = this.look;
    const humble = L.build === 'lean' ? 0.96 : 1;
    const sc = h.scale * this.extraScale * humble;
    const divine = L.palette === 'divine';
    // ---- pose (combat actions override movement)
    let pose: HeroPose = 'idle';
    let facing = h.facing;
    if (!h.grounded && h.wall !== 0) {
      pose = 'cling';
      facing = h.wall > 0 ? 1 : -1;
    } else if (!h.grounded) pose = h.vy > 1 ? 'leap' : 'fall';
    const act = this.action;
    if (act) {
      act.t += dt;
      const dur = act.kind === 'smash' ? 0.36 : act.kind === 'hurt' ? 0.4 : 0.5;
      if (act.t >= dur) this.action = null;
      else {
        pose = act.kind === 'smash' ? (act.t < 0.13 ? 'windup' : 'smash') : act.kind;
        if (act.dir) facing = act.dir;
      }
    }
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.finishT >= 0) this.finishT += dt;
    // ---- gada: slung ↔ in hand
    let armed = !this.canSling;
    if (this.canSling) {
      this.calm = this.foeNear ? 0 : this.calm + dt;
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
    // ---- expression
    const day1 = this.day === 1;
    const prog = h.prog ?? 0;
    let expr: HeroExpr = 'determined';
    if (h.done || this.finishT >= 0) {
      const ft = Math.max(0, this.finishT);
      expr = day1 ? (ft < 0.3 ? 'bite' : ft < 1.1 ? 'puff' : 'joy') : 'joy';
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
    const glow = divine && (h.power === 'grow' || this.finishT >= 0 || pose === 'smash' || pose === 'windup' || this.extraScale > 1.3);
    const glowExpr = glow && (expr === 'determined' || expr === 'snarl' || expr === 'joy' || expr === 'eager');
    const bruise = this.day === 2 && this.bruised;
    const grown = this.hasGrow && MOVE_POSES.includes(pose) && (sc / humble > 1.4);
    // ---- squash & stretch
    let sx = 1;
    let sy = 1;
    if (this.squashT > 0) {
      this.squashT -= dt;
      const k = Math.max(0, this.squashT / 0.1);
      sx = 1 + (this.squashX - 1) * k;
      sy = 1 + (this.squashY - 1) * k;
    } else if (h.grounded && !act) {
      const b = Math.sin(this.t * 3.2) * 0.018;
      sy = 1 + b;
      sx = 1 - b * 0.5;
    }
    const X = h.x * U;
    const Y = -h.y * U;
    const tilt = !h.grounded && pose !== 'cling' && !act ? Math.max(-0.25, Math.min(0.25, -h.vy * 0.012)) * facing : 0;
    this.rig.setPosition(X, Y).setScale(sx * sc * facing, sy * sc).setRotation(tilt);
    // ---- layers
    const movePose: HeroPose = !h.grounded ? (h.vy > 1 ? 'leap' : 'fall') : 'idle';
    const Lb = armed ? L : this.slung;
    const fbPose = MOVE_POSES.includes(pose) ? pose : movePose;
    // until the in-hand set is baked, fall back to the slung look (the gada stays on his back)
    const fb = this.canSling ? this.slung : L;
    const want = bodyKey(Lb, pose, grown);
    const bk = this.pick(want, bodyKey(fb, fbPose));
    const ak = bk === want ? this.pick(armKey(Lb, pose, grown), armKey(fb, fbPose)) : armKey(fb, fbPose);
    const shown: HeroPose = bk === want ? pose : fbPose;
    this.place(this.body, bk, 0, 0);
    this.place(this.arm, ak, 0, 0);
    const ha = headAnchor(L, shown);
    // the slung gada: its own image behind the body, swaying with his movement
    if (this.gada) {
      const onBack = !armed || bk !== want;
      this.gada.setVisible(onBack);
      if (onBack) {
        const sa = slingAnchor(this.slung, shown);
        const sway = Math.sin(this.t * 2.3) * 0.03 + Math.max(-0.18, Math.min(0.18, h.vy * 0.012)) + this.whip * 0.12 * Math.sin(this.t * 14);
        this.place(this.gada, gadaKey(L), sa.x * U, sa.y * U, sa.rot + sway);
      }
    }
    // shrunk: keep the face readable (head scales up relative to the body)
    let hs = 1 + Math.max(0, 1 - h.scale) * 0.7;
    if (expr === 'puff') hs *= 1 + Math.sin(this.t * 16) * 0.025;
    if (expr === 'bite') hs *= 1.06;
    const nod = h.grounded && !act ? Math.sin(this.t * 3.2 + 0.6) * 0.004 * U : 0;
    const hk = headKey(L, expr, blink, bruise, glowExpr);
    this.place(this.head, this.pick(hk, headKey(L, 'determined')), ha.x * U, ha.y * U + nod, ha.rot, hs);
    // eye glow (divine): a warm bloom over the eyes
    const rc = Math.cos(ha.rot);
    const rs = Math.sin(ha.rot);
    const hk0 = hs * headScale(L);
    const ex = (ha.x + (0.09 * rc + 0.17 * rs) * hk0) * U;
    const ey = (ha.y + (0.09 * rs - 0.17 * rc) * hk0) * U;
    // battle form: the eyes burn red
    const rageEye = this.rage > 0 && !glowExpr && expr !== 'wince' ? 0.25 + 0.3 * this.rage + Math.sin(this.t * 7) * 0.08 : 0;
    this.eyeGlow.setTint(glowExpr ? 0xffe080 : 0xff3818);
    this.eyeGlow.setPosition(ex, ey + nod).setScale((U * 0.32) / 128).setAlpha(glowExpr ? 0.55 + Math.sin(this.t * 9) * 0.15 : rageEye);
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
    const back = backAnchors(L, shown);
    const toWorld = (bx: number, by: number) => {
      const lx = bx * U * sx * sc * facing;
      const ly = by * U * sy * sc;
      const c = Math.cos(tilt);
      const s = Math.sin(tilt);
      return { x: X + lx * c - ly * s, y: Y + lx * s + ly * c };
    };
    const g = this.tail;
    g.clear();
    this.flames?.clear();
    if (this.whip > 0) this.whip = Math.max(0, this.whip - dt * 1.6);
    const sa = toWorld(back.sash.x, back.sash.y);
    this.drawSash(dt, sa.x, sa.y, sc, facing, vis);
    const ta = toWorld(back.tail.x, back.tail.y);
    this.drawTail(dt, ta.x, ta.y, sc, facing, h, vis);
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
    const r0 = U * (child ? 0.046 : 0.054) * sc;
    const r1 = r0 * 0.62;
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
    if (tip && pre) {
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
    this.rays.destroy();
    this.saffron.destroy();
    for (const p of this.petals) p.destroy();
  }
}
