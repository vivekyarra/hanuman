// Gada combat rendering: realistic painted rakshasas and bosses (render/foeArt.ts), and the
// "real damage" feedback — white-hot impact flash + shock ring, red-hot flash on the foe,
// accumulating armour-crack decals, ember sprays, stone/armour debris and dust (all pooled),
// screen shake scaled to damage and 2–3 frame hit-stop requests, minor foes flung, bosses kneel
// and burn away to embers,
// a boss HP bar in the HUD, duel telegraphs and slams, the boss gate, the Brahmastra's
// coils (Day 26) and a slow-mo + shockwave + title card when a boss falls.
//
// Everything here is render-only: it reads SimState (foes, strikes, gateOpen, bound…) and
// the sim's events. It owns its own particle pool and textures. The hero sprite is NOT
// touched here — Hanuman's own reactions go through `HeroCombatHooks` (wired in Climb.ts).
import * as Phaser from 'phaser';
import type { SfxName } from '../audio/synth';
import { COMBAT, DT, foePos, heroMaxHp, isCombatant, type Compiled, type Foe, type SimState } from '../../shared/sim/engine';
import type { FoeLook, Level, Tile } from '../../shared/types';
import { addTex, circle, ellipse, FONT_DISPLAY, ink, INK, makeCanvas, ornamentBand, swirl, type Ctx } from './paint';
import { crackDecal, croc, dims, FIG_H, LOOKS, POSES, SS, ssOf, warrior, type LookDef, type Pose } from './foeArt';
import { Bits } from './bits';
import { VitalityHud } from './vitality';
import { ArenaView } from './arenaView';
import { RES } from './res';
import type { Stage } from './stage';

// ---------------------------------------------------------------- public hooks

/**
 * Hanuman's own combat animations. The hero sprite (render/hero.ts) is being redesigned
 * separately; Climb.ts forwards these to `hero.playSmash(dir)` / `hero.playHurt()` etc.
 */
export interface HeroCombatHooks {
  /** the gada connects; `dir` is the way the blow travels (+1 = right); heavy = boss hit / felling blow */
  playSmash?(dir: -1 | 1, heavy: boolean): void;
  /** Hanuman is struck (or parried) and thrown back toward `dir` */
  playHurt?(dir: -1 | 1): void;
  /** Day 26: the Brahmastra's coils seize him (true) or loosen (false) */
  playBound?(on: boolean): void;
  /** knocked off balance (a heavy blow) */
  playStagger?(): void;
  /** his vitality ran out: the collapse (hero.ts has no felled animation yet — see Climb.ts TODO) */
  playFelled?(): void;
}

export type CombatHooks = {
  reducedMotion: boolean;
  /** screen shake request in px (the scene ignores it with reduced motion) */
  shake(px: number): void;
  /** freeze the simulation for a few frames (real seconds) */
  hitStop(sec: number): void;
  sfx(name: SfxName, pan?: number): void;
  /** full-screen tint flash (HUD) */
  flash(color: number, a: number, dur: number): void;
  /** low-pass the whole mix for a moment (Hanuman is struck) */
  muffle?(sec: number): void;
  hero: HeroCombatHooks;
  /** when set, the boss bar is drawn by the DOM HUD: called every frame with its state */
  bossBar?: (b: BossBarState | null) => void;
};

/** What the HUD needs to draw a boss bar (fractions 0..1). */
export type BossBarState = { name: string; color: string; frac: number; ghost: number; maxHp: number; open: boolean; down: boolean; hint: string; shown: number; boss: boolean; shake: number };

// ---------------------------------------------------------------- looks

const lookOf = (e: { type: string; look?: FoeLook }): string => {
  if (e.look && e.look !== 'rakshasa' && LOOKS[e.look]) return e.look;
  if (e.type === 'croc') return 'croc';
  if (e.type === 'guard') return 'guard';
  if (e.type === 'boss') return 'lankini';
  return 'rakshasa';
};

const DEFEAT_WORD: Record<string, string> = { lankini: 'Lankini falls!', akshaya: 'Akshaya Kumara falls!', kalanemi: 'Kalanemi unmasked, and slain!', jambumali: 'Jambumali falls!' };

/**
 * Hint ribbons that belong to a boss arena. levelview skips them; CombatView shows them under
 * the boss bar instead, so they never cover Hanuman mid-fight.
 */
export const bossHints = (lvl: Level): Set<Tile> => {
  const out = new Set<Tile>();
  if (!lvl.gada) return out;
  const bosses = lvl.tiles.filter((t) => t.k === 'enemy' && t.type === 'boss');
  for (const t of lvl.tiles) if (t.k === 'hint' && bosses.some((b) => Math.abs(b.y - t.y) < 5)) out.add(t);
  return out;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth01 = (v: number) => {
  const q = clamp01(v);
  return q * q * (3 - 2 * q);
};
const lerpRGB = (a: number, b: number, t: number) => {
  const ch = (sh: number) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * t) << sh;
  return ch(16) | ch(8) | ch(0);
};
const EMBERS = [0xff7a20, 0xffb040, 0xc8341e, 0xffe0a0];

// ---------------------------------------------------------------- painting

/** paint a texture (feet anchored) at ss× the world texel density; it is drawn at 1/ss */
const texFor = (scene: Phaser.Scene, key: string, wU: number, hU: number, feetU: number, paint: (g: Ctx, T: number) => void, ss = SS, rim = true) => {
  if (scene.textures.exists(key)) return;
  const T = RES.T * ss;
  const { c: art, g: ga } = makeCanvas(wU * T, hU * T);
  ga.translate((wU * T) / 2, (hU - feetU) * T);
  paint(ga, T);
  // composite with a soft warm rim halo so dark figures read against dark backdrops
  const { c, g } = makeCanvas(wU * T, hU * T);
  g.shadowColor = rim ? 'rgba(255,214,160,0.55)' : 'rgba(0,0,0,0)';
  g.shadowBlur = Math.max(2, T * 0.05);
  g.drawImage(art, 0, 0);
  g.shadowColor = 'rgba(0,0,0,0)';
  addTex(scene, key, c);
};

const ensureTextures = (scene: Phaser.Scene, looks: Set<string>, gates: { w: number; h: number }[], coils: boolean) => {
  for (const name of looks) {
    if (name === 'croc') {
      texFor(scene, 'cb_croc_0', 2.6, 1.1, 0.25, (g, T) => croc(g, T, false));
      texFor(scene, 'cb_croc_1', 2.6, 1.1, 0.25, (g, T) => croc(g, T, true));
      continue;
    }
    const L = LOOKS[name];
    if (!L) continue;
    const d = dims(L);
    for (const p of POSES) texFor(scene, `cb_${name}_${p}`, d.w, d.h, d.feet, (g, T) => warrior(g, T, L, p), ssOf(L));
  }
  // one shared armour-crack decal, stamped per hit point lost
  texFor(scene, 'cb_crackdecal', 1, 1, 0.5, (g, T) => crackDecal(g, T), SS, false);
  for (const gt of gates) {
    const key = `cb_gate_${gt.w}_${gt.h}`;
    if (scene.textures.exists(key)) continue;
    const T = RES.T;
    const W = gt.w * T;
    const H = (gt.h + 0.5) * T;
    const { c, g } = makeCanvas(W, H);
    const lw = Math.max(2, T * 0.05);
    const by = 0.45 * T;
    // spikes on top
    for (let x = T * 0.2; x < W; x += T * 0.42) {
      g.beginPath();
      g.moveTo(x - T * 0.1, by + 2);
      g.lineTo(x, by - T * 0.38);
      g.lineTo(x + T * 0.1, by + 2);
      g.closePath();
      g.fillStyle = '#C8CCD4';
      g.fill();
      ink(g, lw * 0.6);
    }
    ornamentBand(g, 0, by, W, gt.h * T, '#7A1E24', '#E8A317', '#F3E3C3', lw);
    // central seal medallion
    const cx = W / 2;
    const cy = by + (gt.h * T) / 2;
    circle(g, cx, cy, T * 0.42);
    g.fillStyle = '#2B1A12';
    g.fill();
    ink(g, lw);
    circle(g, cx, cy, T * 0.34);
    g.fillStyle = '#C8341E';
    g.fill();
    ink(g, lw * 0.6, '#E8A317');
    swirl(g, cx, cy, T * 0.2, 2, 1);
    ink(g, lw * 0.8, '#E8A317');
    // chains
    for (const x of [T * 0.35, W - T * 0.35]) {
      for (let k = 0; k < 3; k++) {
        ellipse(g, x, by - T * (0.1 + k * 0.14), T * 0.06, T * 0.08);
        ink(g, lw * 0.6, '#8A8F9A');
      }
    }
    addTex(scene, key, c);
  }
  if (coils && !scene.textures.exists('cb_coil')) {
    const T = RES.T;
    const { c, g } = makeCanvas(1.8 * T, 0.7 * T);
    const cx = 0.9 * T;
    const cy = 0.35 * T;
    for (const [w, col] of [[T * 0.14, 'rgba(255,190,60,0.35)'], [T * 0.07, '#FFD860'], [T * 0.025, '#FFFBE0']] as const) {
      ellipse(g, cx, cy, 0.75 * T, 0.22 * T);
      g.strokeStyle = col;
      g.lineWidth = w;
      g.stroke();
    }
    // glyph knots
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2;
      const x = cx + Math.cos(t) * 0.75 * T;
      const y = cy + Math.sin(t) * 0.22 * T;
      g.save();
      g.translate(x, y);
      g.rotate(t);
      g.beginPath();
      g.moveTo(-T * 0.06, 0);
      g.lineTo(0, -T * 0.07);
      g.lineTo(T * 0.06, 0);
      g.lineTo(0, T * 0.07);
      g.closePath();
      g.fillStyle = '#FFF4C0';
      g.fill();
      ink(g, T * 0.015, '#A86A10');
      g.restore();
    }
    addTex(scene, 'cb_coil', c);
  }
  if (!scene.textures.exists('cb_ring')) {
    const S = 256;
    const { c, g } = makeCanvas(S, S);
    for (const [w, a] of [[26, 0.25], [14, 0.6], [6, 1]] as const) {
      g.beginPath();
      g.arc(S / 2, S / 2, S * 0.42, 0, Math.PI * 2);
      g.strokeStyle = `rgba(255,255,255,${a})`;
      g.lineWidth = w;
      g.stroke();
    }
    addTex(scene, 'cb_ring', c);
  }
  if (!scene.textures.exists('cb_star')) {
    const S = 48;
    const { c, g } = makeCanvas(S, S);
    g.translate(S / 2, S / 2);
    g.beginPath();
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? S * 0.18 : S * 0.42;
      if (i === 0) g.moveTo(Math.cos(t) * r, Math.sin(t) * r);
      else g.lineTo(Math.cos(t) * r, Math.sin(t) * r);
    }
    g.closePath();
    g.fillStyle = '#FFD860';
    g.fill();
    ink(g, 3);
    addTex(scene, 'cb_star', c);
  }
  if (!scene.textures.exists('cb_water')) {
    const T = RES.T;
    const { c, g } = makeCanvas(4 * T, 0.7 * T);
    const gr = g.createLinearGradient(0, 0, 0, 0.7 * T);
    gr.addColorStop(0, 'rgba(70,130,150,0.95)');
    gr.addColorStop(1, 'rgba(20,50,70,0.95)');
    g.fillStyle = gr;
    g.fillRect(0, 0.12 * T, 4 * T, 0.58 * T);
    g.beginPath();
    g.moveTo(0, 0.14 * T);
    for (let x = 0; x <= 4 * T; x += 0.4 * T) g.quadraticCurveTo(x + 0.2 * T, 0.02 * T, x + 0.4 * T, 0.14 * T);
    ink(g, T * 0.06);
    ink(g, T * 0.03, '#DDF0F4');
    for (let x = 0.3 * T; x < 4 * T; x += 0.7 * T) {
      g.beginPath();
      g.arc(x, 0.4 * T, 0.12 * T, Math.PI * 1.1, Math.PI * 1.9);
      ink(g, T * 0.02, 'rgba(220,240,244,0.7)');
    }
    addTex(scene, 'cb_water', c);
  }
  ensureShotTextures(scene);
};

/** Thrown weapons, painted pointing right (+x), centred on their balance point. */
const ensureShotTextures = (scene: Phaser.Scene) => {
  const T = RES.T * SS;
  const shaft = (g: Ctx, x0: number, x1: number, cy: number, w: number, c0: string, c1: string) => {
    const gr = g.createLinearGradient(0, cy - w, 0, cy + w);
    gr.addColorStop(0, c1);
    gr.addColorStop(0.45, c0);
    gr.addColorStop(1, '#1a0e08');
    g.beginPath();
    g.roundRect(x0, cy - w / 2, x1 - x0, w, w / 2);
    g.fillStyle = gr;
    g.fill();
    ink(g, Math.max(1.5, T * 0.012));
  };
  const blade = (g: Ctx, x: number, cy: number, len: number, w: number) => {
    const gr = g.createLinearGradient(0, cy - w, 0, cy + w);
    gr.addColorStop(0, '#F4F2EC');
    gr.addColorStop(0.5, '#A8ADB6');
    gr.addColorStop(1, '#4A4E58');
    g.beginPath();
    g.moveTo(x, cy - w * 0.5);
    g.quadraticCurveTo(x + len * 0.45, cy - w, x + len, cy);
    g.quadraticCurveTo(x + len * 0.45, cy + w, x, cy + w * 0.5);
    g.closePath();
    g.fillStyle = gr;
    g.fill();
    ink(g, Math.max(1.5, T * 0.012));
  };
  if (!scene.textures.exists('cb_spear')) {
    const W = 1.6 * T;
    const H = 0.3 * T;
    const { c, g } = makeCanvas(W, H);
    const cy = H / 2;
    shaft(g, T * 0.04, W - T * 0.34, cy, T * 0.055, '#8A5A2E', '#C8925A');
    // binding cord and a red tassel behind the blade
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(W - T * 0.42 + i * T * 0.03, cy - T * 0.04);
      g.lineTo(W - T * 0.42 + i * T * 0.03, cy + T * 0.04);
      ink(g, T * 0.012, '#C8341E');
    }
    blade(g, W - T * 0.36, cy, T * 0.34, T * 0.13);
    addTex(scene, 'cb_spear', c);
  }
  if (!scene.textures.exists('cb_trident')) {
    const W = 1.7 * T;
    const H = 0.6 * T;
    const { c, g } = makeCanvas(W, H);
    const cy = H / 2;
    shaft(g, T * 0.04, W - T * 0.4, cy, T * 0.07, '#B8862A', '#F4D27A');
    // the three prongs (outer ones curve out and forward)
    const x0 = W - T * 0.46;
    g.beginPath();
    g.moveTo(x0, cy);
    g.quadraticCurveTo(x0 + T * 0.05, cy - T * 0.24, x0 + T * 0.34, cy - T * 0.2);
    g.moveTo(x0, cy);
    g.quadraticCurveTo(x0 + T * 0.05, cy + T * 0.24, x0 + T * 0.34, cy + T * 0.2);
    ink(g, T * 0.07);
    ink(g, T * 0.04, '#C9CDD6');
    for (const dy of [-0.2, 0.2]) blade(g, x0 + T * 0.3, cy + dy * T, T * 0.14, T * 0.07);
    blade(g, x0, cy, T * 0.46, T * 0.12);
    // ring collar
    g.beginPath();
    g.ellipse(x0 - T * 0.02, cy, T * 0.035, T * 0.08, 0, 0, Math.PI * 2);
    g.fillStyle = '#E8A317';
    g.fill();
    ink(g, T * 0.012);
    addTex(scene, 'cb_trident', c);
  }
  if (!scene.textures.exists('cb_bolt')) {
    // a fire bolt: white-hot head trailing a tapered flame (drawn ADD)
    const W = 1.4 * T;
    const H = 0.6 * T;
    const { c, g } = makeCanvas(W, H);
    const cy = H / 2;
    const hx = W - T * 0.26;
    const tail = g.createLinearGradient(0, 0, W, 0);
    tail.addColorStop(0, 'rgba(200,40,10,0)');
    tail.addColorStop(0.5, 'rgba(230,90,20,0.55)');
    tail.addColorStop(0.85, 'rgba(255,180,60,0.9)');
    tail.addColorStop(1, 'rgba(255,240,200,1)');
    g.beginPath();
    g.moveTo(T * 0.02, cy);
    g.quadraticCurveTo(hx * 0.6, cy - T * 0.2, hx, cy - T * 0.16);
    g.lineTo(hx, cy + T * 0.16);
    g.quadraticCurveTo(hx * 0.6, cy + T * 0.2, T * 0.02, cy);
    g.fillStyle = tail;
    g.fill();
    const head = g.createRadialGradient(hx, cy, 0, hx, cy, T * 0.24);
    head.addColorStop(0, 'rgba(255,255,245,1)');
    head.addColorStop(0.35, 'rgba(255,210,110,0.95)');
    head.addColorStop(0.7, 'rgba(240,90,20,0.6)');
    head.addColorStop(1, 'rgba(200,40,10,0)');
    g.fillStyle = head;
    g.fillRect(hx - T * 0.26, cy - T * 0.26, T * 0.52, T * 0.52);
    addTex(scene, 'cb_bolt', c);
  }
};

/** HUD textures: boss bar frame, title card. */
const ensureHudTextures = (scene: Phaser.Scene) => {
  if (!scene.textures.exists('cb_barframe')) {
    const W = 512;
    const H = 56;
    const { c, g } = makeCanvas(W, H);
    g.beginPath();
    g.roundRect(4, 8, W - 8, H - 16, 14);
    g.fillStyle = '#2B1A12';
    g.fill();
    ink(g, 6);
    g.beginPath();
    g.roundRect(10, 14, W - 20, H - 28, 9);
    ink(g, 3, '#D9A93B');
    for (const x of [16, W - 16]) {
      circle(g, x, H / 2, 9);
      g.fillStyle = '#C8341E';
      g.fill();
      ink(g, 3);
    }
    addTex(scene, 'cb_barframe', c);
  }
  if (!scene.textures.exists('cb_card')) {
    const W = 800;
    const H = 260;
    const { c, g } = makeCanvas(W, H);
    g.fillStyle = '#8A1420';
    g.beginPath();
    g.roundRect(8, 8, W - 16, H - 16, 26);
    g.fill();
    ink(g, 10);
    ornamentBand(g, 30, 22, W - 60, 34, '#E8A317', '#C8341E', '#F3E3C3', 4);
    ornamentBand(g, 30, H - 56, W - 60, 34, '#E8A317', '#C8341E', '#F3E3C3', 4);
    for (const x of [62, W - 62]) {
      swirl(g, x, H / 2, 30, 2, x < W / 2 ? 1 : -1);
      ink(g, 7, '#E8A317');
    }
    g.beginPath();
    g.roundRect(8, 8, W - 16, H - 16, 26);
    ink(g, 10);
    addTex(scene, 'cb_card', c);
  }
};

// ---------------------------------------------------------------- views

type EnemyTile = Compiled['enemies'][number];

type FoeV = {
  e: EnemyTile;
  look: string;
  L: LookDef | null;
  body: Phaser.GameObjects.Image;
  flash: Phaser.GameObjects.Image;
  /** base sprite scale (1/ss) */
  bs: number;
  /** one crack decal per hit point, revealed as hp is lost */
  decals: { o: Phaser.GameObjects.Image; dx: number; dy: number; r: number; sz: number; on: boolean }[];
  /** windup telegraph: glowing eyes (core, halo) */
  eyes: Phaser.GameObjects.Image[];
  dustT: number;
  /** boss death: -1 alive, ≥0 seconds into the kneel-and-burn, -2 done */
  dying: number;
  emberAcc: number;
  aura: Phaser.GameObjects.Image | null;
  shadow: Phaser.GameObjects.Image;
  stars: Phaser.GameObjects.Image[];
  water: Phaser.GameObjects.Image | null;
  prevHp: number;
  prevSt: number;
  flashT: number;
  stagger: number;
  staggerDir: number;
  revealed: boolean;
  gone: boolean;
  /** ordinary attacker's last attack state, and the follow-through after a throw (s) */
  prevAst: number;
  throwT: number;
  /** boss: enraged glow 0..1 */
  enr: number;
};

type Flung = { o: Phaser.GameObjects.Image; vx: number; vy: number; spin: number; t: number; scale: number };
type DuelStrikeV = { start: number; x0: number; band: Phaser.GameObjects.Image; col: Phaser.GameObjects.Image; proj: Phaser.GameObjects.Image[]; struck: boolean; seen: boolean };

export class CombatView {
  /** sim speed multiplier for the boss-defeat slow-mo beat (Climb scales its accumulator) */
  timeScale = 1;
  private scene: Phaser.Scene;
  private st: Stage;
  private c: Compiled;
  private hooks: CombatHooks;
  private U: number;
  private foes: FoeV[] = [];
  private bits: Bits;
  private glyphs: Phaser.GameObjects.Container[] = [];
  private flung: Flung[] = [];
  private duel: DuelStrikeV[] = [];
  private gates: { b: Compiled['blocks'][number]; o: Phaser.GameObjects.Image }[] = [];
  private coils: Phaser.GameObjects.Image[] = [];
  /** Day 26: Indrajit, unseen in his cloud, looses the Brahmastra (he is never fought) */
  private indra: { o: Phaser.GameObjects.Image; cloud: Phaser.GameObjects.Image; a: number; side: number } | null = null;
  private coilT = 0;
  private wasBound = false;
  private bindTold = false;
  private gateWasOpen = true;
  private shock: Phaser.GameObjects.Image[] = [];
  /** pooled white-hot impact flashes (core + hot halo pairs) */
  private impacts: Phaser.GameObjects.Image[] = [];
  private impactNext = 0;
  private slowT = 0;
  /** the felled beat's slow-motion (seconds left) */
  private fellT = 0;
  private t = 0;
  /** Hanuman's hearts, rage meter, combo and the felled beat (gada days) */
  private vit: VitalityHud | null = null;
  /** pooled thrown-weapon sprites */
  private shotImgs: Phaser.GameObjects.Image[] = [];
  /** a saffron fire around Hanuman while his rage is full */
  private rageAura: Phaser.GameObjects.Image[] = [];
  private emberT = 0;
  /** "Enraged!" under the boss bar (seconds left) */
  private enrageMsg = 0;
  // HUD
  private bar: { c: Phaser.GameObjects.Container; frame: Phaser.GameObjects.Image; ghost: Phaser.GameObjects.Image; fill: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text; hint: Phaser.GameObjects.Text; pips: Phaser.GameObjects.Image[] } | null = null;
  private hints: Tile[] = [];
  private hintText = '';
  private barFoe: FoeV | null = null;
  private barShown = 0;
  private barGhost = 1;
  private barShake = 0;
  private u = 1;
  private top: Phaser.GameObjects.GameObject[] = [];
  private arena: ArenaView | null = null;

  /** Whether a level needs the combat layer at all. */
  static wanted(c: Compiled) {
    return !!c.level.gada || c.blocks.some((b) => b.gate) || !!c.level.bind;
  }

  constructor(scene: Phaser.Scene, st: Stage, c: Compiled, hooks: CombatHooks) {
    this.scene = scene;
    this.st = st;
    this.c = c;
    this.hooks = hooks;
    this.U = st.U;
    const looks = new Set<string>();
    const fighters = c.level.gada ? c.enemies.filter((e) => isCombatant(e)) : [];
    for (const e of fighters) {
      looks.add(lookOf(e));
      if (lookOf(e) === 'kalanemi') looks.add('kalanemiSage');
    }
    if (c.level.bind) looks.add('indrajit');
    const gateBlocks = c.blocks.filter((b) => b.gate);
    ensureTextures(scene, looks, gateBlocks.map((b) => ({ w: b.w, h: b.h })), !!c.level.bind);
    ensureHudTextures(scene);
    const U = this.U;
    const ADD = Phaser.BlendModes.ADD;
    for (const b of gateBlocks) {
      const o = scene.add.image(b.x * U, -(b.y + b.h) * U - 0.45 * U, `cb_gate_${b.w}_${b.h}`).setOrigin(0, 0);
      st.world.add(o);
      this.gates.push({ b, o });
    }
    this.gateWasOpen = !gateBlocks.length;
    for (const e of fighters) {
      const look = lookOf(e);
      const L = look === 'croc' ? null : (LOOKS[look === 'kalanemi' ? 'kalanemiSage' : look] ?? null);
      let water: Phaser.GameObjects.Image | null = null;
      if (e.type === 'croc' && e.ar < 0) {
        const x1 = Math.min(e.path?.[0] ?? e.x, e.path?.[1] ?? e.x) - 1.1;
        const x2 = Math.max(e.path?.[0] ?? e.x, e.path?.[1] ?? e.x) + 1.1;
        water = scene.add.image(x1 * U, -(e.y + 0.15) * U, 'cb_water').setOrigin(0, 0).setDisplaySize((x2 - x1) * U, 0.7 * U);
        st.world.add(water);
      }
      const shadow = scene.add.image(0, 0, 'glow').setTint(0x000000).setAlpha(0.35);
      const aura = e.type === 'boss' ? scene.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(L?.aura ?? 0xff6a2a).setAlpha(0) : null;
      const key = look === 'croc' ? 'cb_croc_0' : `cb_${look === 'kalanemi' ? 'kalanemiSage' : look}_a`;
      const bs = 1 / (L ? ssOf(L) : SS);
      const body = scene.add.image(0, 0, key).setScale(bs);
      const d = L ? dims(L) : { w: 2.6, h: 1.1, feet: 0.25 };
      body.setOrigin(0.5, (d.h - d.feet) / d.h);
      const flash = scene.add.image(0, 0, key).setScale(bs).setOrigin(body.originX, body.originY).setTintMode(Phaser.TintModes.FILL).setTint(0xffffff).setAlpha(0);
      // crack decals: chest region (figure units) for warriors, the back for the croc
      const decals = Array.from({ length: Math.max(1, e.maxHp) }, (_, i) => {
        const o = scene.add.image(0, 0, 'cb_crackdecal').setVisible(false);
        const a = (i * 2.399) % (Math.PI * 2);
        const rr = 0.35 + ((i * 0.61) % 1) * 0.65;
        return L
          ? { o, dx: Math.cos(a) * 0.11 * rr * L.bulk, dy: -1.2 + Math.sin(a) * 0.17 * rr, r: a, sz: 0.2 + ((i * 0.37) % 1) * 0.08, on: false }
          : { o, dx: Math.cos(a) * 0.3 * rr, dy: -0.25 + Math.sin(a) * 0.06 * rr, r: a, sz: 0.3, on: false };
      });
      const eyes = e.type === 'boss' ? [0, 1].map(() => scene.add.image(0, 0, 'glow').setBlendMode(ADD).setVisible(false)) : [];
      const stars = e.type === 'boss' ? [0, 1, 2].map(() => scene.add.image(0, 0, 'cb_star').setVisible(false)) : [];
      const objs = [shadow, ...(aura ? [aura] : []), body, ...decals.map((q) => q.o), flash, ...eyes, ...stars];
      for (const o of objs) st.world.add(o);
      const f0 = { hp: e.maxHp };
      this.foes.push({ e, look, L, body, flash, bs, decals, eyes, dustT: 0, dying: -1, emberAcc: 0, aura, shadow, stars, water, prevHp: f0.hp, prevSt: 0, flashT: 0, stagger: 0, staggerDir: 1, revealed: look !== 'kalanemi', gone: false, prevAst: 0, throwT: 0, enr: 0 });
    }
    if (c.level.bind) {
      const IL: LookDef = LOOKS.indrajit ?? ({ k: 1.6 } as LookDef);
      const d = dims(IL);
      const cloud = scene.add.image(0, 0, 'glow').setTint(0x2a1830).setAlpha(0);
      const o = scene.add.image(0, 0, 'cb_indrajit_a').setScale(1 / ssOf(IL)).setOrigin(0.5, (d.h - d.feet) / d.h).setAlpha(0);
      st.world.add(cloud);
      st.world.add(o);
      this.indra = { o, cloud, a: 0, side: 1 };
      for (let i = 0; i < 3; i++) {
        const o = scene.add.image(0, 0, 'cb_coil').setBlendMode(ADD).setAlpha(0);
        st.world.add(o);
        this.coils.push(o);
      }
    }
    this.bits = new Bits(scene, st.world, 170);
    for (let i = 0; i < 8; i++) {
      const o = scene.add.image(0, 0, 'glow').setBlendMode(ADD).setVisible(false);
      st.world.add(o);
      this.impacts.push(o);
    }
    this.hints = [...bossHints(c.level)];
    for (let i = 0; i < 6; i++) {
      const o = scene.add.image(0, 0, 'cb_ring').setBlendMode(ADD).setVisible(false);
      st.world.add(o);
      this.shock.push(o);
    }
    for (let i = 0; i < 10; i++) {
      const o = scene.add.image(0, 0, 'cb_spear').setVisible(false);
      st.world.add(o);
      this.shotImgs.push(o);
    }
    for (let i = 0; i < 2; i++) {
      const o = scene.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(i ? 0xffc040 : 0xff5a1a).setVisible(false);
      st.world.add(o);
      this.rageAura.push(o);
    }
    if (c.arenas.length) this.arena = new ArenaView(scene, st, c, this.bits, { shake: (px) => hooks.shake(px), sfx: (n) => hooks.sfx(n), reducedMotion: hooks.reducedMotion });
    this.top = [...this.rageAura, ...this.shotImgs, ...this.bits.objects(), ...this.shock, ...this.impacts, ...this.coils];
    const maxHp = heroMaxHp(c.level);
    if (maxHp > 0) this.vit = new VitalityHud(scene, st, maxHp, hooks.reducedMotion);
    this.buildBar();
    st.onLayout(() => this.layoutBar());
  }

  /** Visual bob (wu) for Hanuman's trot out of a won arena. */
  walkBob() {
    return this.arena?.walkBob() ?? 0;
  }

  /** Bring the effect layer (particles, glyphs, coils) above the hero — call after the hero exists. */
  raiseFx() {
    for (const o of this.top) this.st.world.bringToTop(o);
  }

  // ---------------------------------------------------------------- HUD boss bar
  private buildBar() {
    const sc = this.scene;
    const frame = sc.add.image(0, 0, 'cb_barframe');
    const ghost = sc.add.image(0, 0, 'white').setOrigin(0, 0.5).setTint(0xffe6a0);
    const fill = sc.add.image(0, 0, 'white').setOrigin(0, 0.5).setTint(0xd8341e);
    const name = sc.add.text(0, 0, '', { fontFamily: FONT_DISPLAY, color: '#FFE2A0', fontSize: '16px', stroke: INK, strokeThickness: 5 }).setOrigin(0.5, 1);
    const hint = sc.add.text(0, 0, '', { fontFamily: FONT_DISPLAY, color: '#F3E3C3', fontSize: '13px', stroke: INK, strokeThickness: 4, align: 'center' }).setOrigin(0.5, 0);
    const c = sc.add.container(0, 0, [frame, ghost, fill, name, hint]).setAlpha(0);
    this.st.ui.add(c);
    this.bar = { c, frame, ghost, fill, name, hint, pips: [] };
    this.layoutBar();
  }

  private layoutBar() {
    const b = this.bar;
    if (!b) return;
    const L = this.st.L;
    const u = Math.max(0.7, Math.min(L.colW / 390, L.H / 700, 2.6));
    this.u = u;
    const w = Math.min(L.colW * 0.62, 250 * u);
    b.c.setPosition(L.colX + L.colW / 2, 12 * u + 102 * u);
    b.frame.setDisplaySize(w, 26 * u);
    b.ghost.setPosition(-w / 2 + 11 * u, 0);
    b.fill.setPosition(-w / 2 + 11 * u, 0);
    b.name.setPosition(0, -12 * u).setFontSize(Math.round(16 * u));
    b.hint.setPosition(0, 16 * u).setFontSize(Math.round(13 * u));
  }

  private updateBar(dt: number, s: SimState) {
    const b = this.bar;
    if (!b) return;
    // pick the nearest named foe that is engaged (bosses: in their arena; elites: on screen)
    let pick: FoeV | null = null;
    for (const v of this.foes) {
      if (!v.e.name) continue;
      const f = s.foes[v.e.i];
      if (!f) continue;
      const lo = v.e.y - (v.e.type === 'boss' ? 3.5 : 4);
      const hi = v.e.y + (v.e.type === 'boss' ? v.e.d.reach + 1 : 4);
      const recent = f.down && s.tick - f.downTick < 100;
      if ((s.y >= lo && s.y <= hi && !f.down) || recent) pick = v;
    }
    if (pick && pick !== this.barFoe) {
      this.barFoe = pick;
      this.barGhost = (s.foes[pick.e.i]?.hp ?? 0) / pick.e.maxHp;
      b.name.setText(pick.e.name ?? '').setColor(pick.L?.title ?? '#FFE2A0');
      // the arena's tutorial line sits under the bar (never over Hanuman)
      const ey = pick.e.y;
      let best: Tile | null = null;
      for (const h of this.hints) if (h.k === 'hint' && Math.abs(h.y - ey) < 5 && (!best || Math.abs(h.y - ey) < Math.abs(best.y - ey))) best = h;
      this.hintText = best && best.k === 'hint' ? best.text : '';
      b.hint.setText(this.hintText);
    }
    const want = pick ? 1 : 0;
    this.barShown += Math.sign(want - this.barShown) * Math.min(Math.abs(want - this.barShown), dt * 3);
    const v = this.barFoe;
    if (!v) {
      b.c.setAlpha(0);
      this.hooks.bossBar?.(null);
      return;
    }
    const f = s.foes[v.e.i];
    const frac = f ? f.hp / v.e.maxHp : 0;
    this.barGhost = Math.max(frac, this.barGhost - dt * 0.6);
    const L = this.st.L;
    const u = this.u;
    const w = Math.min(L.colW * 0.62, 250 * u) - 22 * u;
    const h = 11 * u;
    b.fill.setDisplaySize(Math.max(0.001, w * frac), h);
    b.ghost.setDisplaySize(Math.max(0.001, w * this.barGhost), h);
    // vulnerable window: the bar glows gold so you know to strike
    const open = v.e.type === 'boss' && f?.st === 3;
    const enr = v.e.type === 'boss' && !!f && !f.down && f.hp * 2 <= v.e.maxHp;
    b.fill.setTint(open ? 0xffb020 : enr ? (this.hooks.reducedMotion || Math.floor(this.t * 6) % 2 ? 0xff2a10 : 0xa8100c) : 0xd8341e);
    const msg = this.enrageMsg > 0 ? 'Enraged! Faster blows, two at a time' : this.hintText;
    if (b.hint.text !== msg) b.hint.setText(msg);
    b.hint.setAlpha(f && !f.down ? (open || this.enrageMsg > 0 ? 1 : 0.8) : 0).setColor(this.enrageMsg > 0 ? '#FF7A5A' : open ? '#FFE27A' : '#F3E3C3');
    this.barShake = Math.max(0, this.barShake - dt * 4);
    const jx = this.hooks.reducedMotion ? 0 : Math.sin(this.t * 90) * this.barShake * 5 * u;
    b.c.setAlpha(this.barShown).setPosition(L.colX + L.colW / 2 + jx, 12 * u + 102 * u);
    if (this.hooks.bossBar) {
      b.c.setAlpha(0);
      this.hooks.bossBar({
        name: v.e.name ?? '',
        color: v.L?.title ?? '#FFE2A0',
        frac,
        ghost: this.barGhost,
        maxHp: v.e.maxHp,
        open: !!open,
        down: !!f?.down,
        hint: b.hint.text,
        shown: this.barShown,
        boss: v.e.type === 'boss',
        shake: this.barShake,
      });
    }
  }

  // ---------------------------------------------------------------- events
  onEvents(s: SimState, ev: readonly string[]) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const pan = Math.max(-1, Math.min(1, (s.x - 4.5) / 4.5));
    this.arena?.onEvents(s, ev);
    for (const v of this.foes) {
      const f = s.foes[v.e.i];
      if (!f) continue;
      if (f.hp < v.prevHp) this.onHit(s, v, f, v.prevHp - f.hp, ev.includes('rageSmash'));
      if (v.e.type === 'boss' && f.st !== v.prevSt) {
        if (f.st === 1 && !v.revealed) this.reveal(v);
        if (f.st === 1) this.dustKick(v, 1);
        if (f.st === 3) for (const st of v.stars) st.setVisible(true);
      }
      // an ordinary attacker: the wind-up stamps dust, a throw follows through, a charge kicks off
      if (f.ast !== v.prevAst) {
        if (f.ast === 1) this.dustKick(v, 0.5);
        if (v.prevAst === 1 && f.ast === 0 && v.e.atk === 'throw' && !f.down) v.throwT = 0.3;
        if (f.ast === 2) this.dustKick(v, 1);
      }
      v.prevHp = f.hp;
      v.prevSt = f.st;
      v.prevAst = f.ast;
    }
    this.vit?.onEvents(s, ev);
    for (const e of ev) {
      switch (e) {
        case 'smash':
          this.hooks.hero.playSmash?.(s.facing, ev.includes('bossHit') || ev.includes('bossDown') || ev.includes('enemyDown'));
          break;
        case 'block': {
          // the boss turns the gada aside: a bright clash of metal (the blow itself is 'heroHit')
          const dir: -1 | 1 = s.vx < 0 ? -1 : 1;
          this.impact(s.x * U - dir * U * 0.4, -(s.y + 1) * U, 0.6, 0xfff0c0);
          for (let i = 0; i < 8; i++) this.bits.emit({ key: 'p_spark', x: (s.x - dir * 0.4) * U, y: -(s.y + 0.6) * U, vx: (Math.random() - 0.5) * U * 6 - dir * U * 2, vy: -U * Math.random() * 4, drag: 3, life: 0.35, s0: U / 40, s1: 0, tint: 0xfff0c0, add: true, spin: 9 });
          break;
        }
        case 'heroHit': {
          // a real blow: heavy shake, a red pulse, the hearts break (vitality), the world muffles
          const dir: -1 | 1 = s.vx < 0 ? -1 : 1;
          const felled = ev.includes('heroFelled');
          this.hooks.hero.playHurt?.(dir);
          if (felled) this.hooks.hero.playStagger?.();
          this.hooks.sfx('knock', pan);
          this.hooks.sfx('bigLand', pan);
          this.hooks.shake(felled ? 18 : 13);
          this.hooks.hitStop(0.06);
          this.hooks.muffle?.(felled ? 1.4 : 0.55);
          this.impact(s.x * U - dir * U * 0.3, -(s.y + 0.6) * U, 0.9, 0xff4a2a);
          for (let i = 0; i < 12; i++) {
            const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.8;
            const sp = U * (3 + Math.random() * 5);
            this.bits.emit({ key: 'p_dot', x: (s.x - dir * 0.2) * U, y: -(s.y + 0.6) * U, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - U * 2, g: U * 12, drag: 2.5, life: 0.4 + Math.random() * 0.3, s0: U / 34, s1: 0, tint: i % 2 ? 0xc8141e : 0xff7a3a, add: true });
          }
          if (!rm) this.hooks.flash(0xc8141e, 0.22, 0.2);
          break;
        }
        case 'heroFelled': {
          // the collapse: a long slow-motion beat, the world drains of colour (vitality HUD)
          this.fellT = 1.1;
          this.hooks.hero.playFelled?.();
          this.hooks.sfx('fall');
          if (!rm) this.hooks.flash(0x5a0408, 0.45, 0.6);
          for (let i = 0; i < 2; i++) this.ringAt(s.x * U, -(s.y + 0.5) * U, 5 + i * 3, 0xc8141e, 700 + i * 250, i * 120);
          break;
        }
        case 'heal': {
          // a shrine makes him whole: a gold shimmer rises around him
          this.hooks.sfx('fill', pan);
          for (let i = 0; i < 22; i++) {
            const a = (i / 22) * Math.PI * 2;
            this.bits.emit({ key: i % 3 ? 'p_dot' : 'p_spark', x: (s.x + Math.cos(a) * 0.55) * U, y: -(s.y + 0.15 + Math.random() * 1.2) * U, vx: Math.cos(a) * U * 0.4, vy: -U * (1.2 + Math.random() * 1.8), drag: 1.4, life: 0.9 + Math.random() * 0.5, s0: U / (30 + Math.random() * 16), s1: 0, tint: i % 2 ? 0xffd66a : 0xfff0c0, add: true, spin: 3 });
          }
          this.ringAt(s.x * U, -(s.y + 0.6) * U, 3.2, 0xffd060, 600, 0);
          break;
        }
        case 'rageFull': {
          this.hooks.sfx('grow', pan);
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2;
            this.bits.emit({ key: i % 2 ? 'p_dot' : 'p_spark', x: s.x * U, y: -(s.y + 0.6) * U, vx: Math.cos(a) * U * 4.5, vy: Math.sin(a) * U * 4.5, drag: 3, life: 0.6, s0: U / 30, s1: 0, tint: i % 2 ? 0xffa020 : 0xffe27a, add: true, spin: 5 });
          }
          break;
        }
        case 'rageSmash':
          this.rageSmash(s);
          break;
        case 'throw':
          this.hooks.sfx('whoosh', pan);
          break;
        case 'shotHit':
          this.hooks.sfx('break', pan);
          break;
        case 'foeWindup':
          this.hooks.sfx('tap', pan);
          break;
        case 'foeCharge':
          this.hooks.sfx('whoosh', pan);
          break;
        case 'bossCharge':
          this.hooks.sfx('thunder', pan);
          this.hooks.shake(6);
          break;
        case 'bossEnraged':
          this.enrage(s);
          break;
        case 'bossWindup':
          this.hooks.sfx('strikeWarn', pan);
          break;
        case 'bossTired':
          this.hooks.sfx('crumble', pan);
          break;
        case 'gateOpen':
          this.openGates();
          break;
        case 'bindWarn':
          this.hooks.sfx('strikeWarn');
          break;
        case 'bound':
          this.hooks.sfx('drain');
          this.hooks.hero.playBound?.(true);
          this.hooks.shake(4);
          if (!rm) this.hooks.flash(0xffd060, 0.25, 0.25);
          if (!this.bindTold) {
            this.bindTold = true;
            this.glyph(4.5 * U, -(s.y + 2.6) * U, 'Brahmastra!', '#FFE27A', 1.4, true);
          }
          break;
        case 'unbound':
          this.hooks.sfx('fill');
          this.hooks.hero.playBound?.(false);
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            this.bits.emit({ key: 'p_spark', x: s.x * U, y: -(s.y + 0.5) * U, vx: Math.cos(a) * U * 4, vy: Math.sin(a) * U * 2, drag: 3, life: 0.45, s0: U / 40, s1: 0, tint: 0xffd860, add: true, spin: 6 });
          }
          break;
        default:
          break;
      }
    }
  }

  private reveal(v: FoeV) {
    v.revealed = true;
    const U = this.U;
    const x = v.body.x;
    const k = v.L ? v.L.k : 1;
    // the illusion tears away in a rush of dark smoke and a few cinders
    for (let i = 0; i < 18; i++) {
      const h = U * k * FIG_H * Math.random();
      this.bits.emit({ key: 'glow', x: x + (Math.random() - 0.5) * U * k * 0.6, y: v.body.y - h, vx: (Math.random() - 0.5) * U * 2.5, vy: -U * (0.5 + Math.random() * 1.5), drag: 1.8, life: 1, s0: (U * k * 0.15) / 128, s1: (U * k * 0.6) / 128, a0: 0.5, a1: 0, tint: i % 3 ? 0x2a1a30 : 0x5a2a6a });
      if (i % 3 === 0) this.bits.emit({ key: 'p_dot', x: x + (Math.random() - 0.5) * U * k * 0.5, y: v.body.y - h, vx: (Math.random() - 0.5) * U * 2, vy: -U * (1 + Math.random() * 2), g: -U * 0.5, drag: 1.2, life: 0.9, s0: U / 32, s1: 0, tint: 0xb050ff, add: true, spin: 4 });
    }
    this.hooks.sfx('awaken');
    this.hooks.shake(6);
  }

  private glyph(x: number, y: number, word: string, color: string, scale: number, big = false) {
    const sc = this.scene;
    const U = this.U;
    const txt = sc.add
      .text(0, 0, word, { fontFamily: FONT_DISPLAY, color, fontSize: `${Math.round(U * (big ? 0.62 : 0.5) * scale)}px`, stroke: INK, strokeThickness: Math.max(3, Math.round(U * 0.09)) })
      .setOrigin(0.5);
    const c = sc.add.container(x, y, [txt]).setScale(0.6);
    this.st.world.add(c);
    this.glyphs.push(c);
    const rm = this.hooks.reducedMotion;
    sc.tweens.add({ targets: c, scale: 1, duration: rm ? 1 : 140, ease: 'Back.Out' });
    sc.tweens.add({
      targets: c,
      y: y - U * (rm ? 0.2 : 0.9),
      alpha: 0,
      delay: big ? 700 : 380,
      duration: 450,
      onComplete: () => {
        c.destroy();
        this.glyphs = this.glyphs.filter((g) => g !== c);
      },
    });
  }

  /** white-hot impact flash + hot halo + a fast shock ring (all pooled) */
  private impact(x: number, y: number, scale: number, hot = 0xff7a2a) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    for (const [i, tint, s0, s1, dur] of [
      [0, 0xfff8ec, 0.5, 1.7, 110],
      [1, hot, 0.9, 2.8, 240],
    ] as const) {
      const o = this.impacts[(this.impactNext + i) % this.impacts.length];
      if (!o) continue;
      this.scene.tweens.killTweensOf(o);
      o.setVisible(true).setPosition(x, y).setTint(tint).setAlpha(i ? 0.8 : 1).setScale((U * s0 * scale) / 128);
      this.scene.tweens.add({ targets: o, scale: (U * s1 * scale * (rm ? 0.7 : 1)) / 128, alpha: 0, duration: dur, ease: 'Quad.Out', onComplete: () => o.setVisible(false) });
    }
    this.impactNext = (this.impactNext + 2) % this.impacts.length;
    const ring = this.shock.find((o) => !o.visible);
    if (ring && !rm) {
      ring.setVisible(true).setPosition(x, y).setScale(0.02).setAlpha(0.85).setTint(0xfff0d0);
      this.scene.tweens.add({ targets: ring, scale: (U * 2.6 * scale) / 256, alpha: 0, duration: 280, ease: 'Cubic.Out', onComplete: () => ring.setVisible(false) });
    }
  }

  /** an expanding shock ring of radius `r` wu (pooled) */
  private ringAt(x: number, y: number, r: number, tint: number, dur: number, delay: number, flat = 1) {
    const U = this.U;
    const ring = this.shock.find((o) => !o.visible);
    if (!ring) return;
    this.scene.tweens.killTweensOf(ring);
    const k = (U * r) / (0.42 * 256);
    ring.setVisible(true).setPosition(x, y).setScale(0.04, 0.04 * flat).setAlpha(0.9).setTint(tint);
    this.scene.tweens.add({ targets: ring, scaleX: k, scaleY: k * flat, alpha: 0, delay, duration: this.hooks.reducedMotion ? dur * 0.6 : dur, ease: 'Cubic.Out', onComplete: () => ring.setVisible(false) });
  }

  /** the shockwave smash: rings out to the blast radius, a ground wave of dust, a gold burst */
  private rageSmash(s: SimState) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const x = s.x * U;
    const y = -(s.y + 0.45) * U;
    this.hooks.hitStop(0.09);
    this.hooks.shake(18);
    this.hooks.sfx('thunder');
    this.hooks.sfx('break');
    if (!rm) this.hooks.flash(0xffe0a0, 0.55, 0.35);
    this.impact(x, y, 2.4, 0xffa020);
    this.ringAt(x, y, COMBAT.shockR, 0xffd060, 380, 0);
    this.ringAt(x, y, COMBAT.shockR * 1.4, 0xfff0d0, 520, 60);
    this.ringAt(x, -(s.y + 0.1) * U, COMBAT.shockR * 1.9, 0xff7a2a, 640, 120, 0.3);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const sp = U * (7 + Math.random() * 5);
      this.bits.emit({ key: i % 3 ? 'p_dot' : 'p_spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.6, life: 0.7, s0: U / 22, s1: 0, tint: EMBERS[i % 4] ?? 0xffc040, add: true, spin: 6 });
    }
    // a ground wave: dust racing out along the floor both ways
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      this.bits.emit({ key: 'glow', x: x + side * U * 0.3, y: -(s.y + 0.1) * U, vx: side * U * (6 + Math.random() * 7), vy: -U * Math.random() * 1.2, drag: 2.2, life: 0.9, s0: (U * 0.3) / 128, s1: (U * 1.3) / 128, a0: 0.6, a1: 0, tint: 0xc8b090 });
    }
    for (let i = 0; i < 12; i++) {
      this.bits.emit({ key: 'p_chunk', x: x + (Math.random() - 0.5) * U * 1.5, y: -(s.y + 0.1) * U, vx: (Math.random() - 0.5) * U * 9, vy: -U * (4 + Math.random() * 6), g: U * 26, life: 1, s0: (U / 64) * (0.6 + Math.random() * 0.8), s1: 0.06, a0: 1, a1: 0.7, tint: 0x6a5e50, spin: (Math.random() - 0.5) * 14 });
    }
  }

  /** a boss below half hp: a roar, a red flare and a wash of embers */
  private enrage(s: SimState) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const v = this.foes.find((q) => q.e.type === 'boss' && !s.foes[q.e.i]?.down && (s.foes[q.e.i]?.hp ?? 0) * 2 <= q.e.maxHp);
    if (!v) return;
    const k = v.L ? v.L.k : 1;
    const cx = v.body.x;
    const cy = v.body.y - U * k * FIG_H * 0.55;
    this.enrageMsg = 2.2;
    this.hooks.sfx('awaken');
    this.hooks.shake(10);
    if (!rm) this.hooks.flash(0xc8141e, 0.3, 0.35);
    this.ringAt(cx, cy, k * 1.8, 0xff3a1a, 600, 0);
    this.ringAt(cx, v.body.y, k * 2.4, 0xff7a2a, 700, 100, 0.3);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      this.bits.emit({ key: 'p_dot', x: cx, y: cy, vx: Math.cos(a) * U * 5, vy: Math.sin(a) * U * 5 - U, drag: 2, life: 0.8, s0: U / 26, s1: 0, tint: EMBERS[i % 4] ?? 0xff7a20, add: true });
    }
  }

  /** the boss stamps: dust kicked out from both feet */
  private dustKick(v: FoeV, n: number) {
    const U = this.U;
    const k = v.L ? v.L.k : 1;
    for (let i = 0; i < 4 * n; i++) {
      const side = i % 2 ? 1 : -1;
      this.bits.emit({ key: 'glow', x: v.body.x + side * U * k * 0.2, y: v.body.y - U * 0.1, vx: side * U * (1.5 + Math.random() * 2.5), vy: -U * (0.3 + Math.random() * 0.8), drag: 2.5, life: 0.8, s0: (U * k * 0.25) / 128, s1: (U * k * 0.8) / 128, a0: 0.55, a1: 0, tint: 0xb8a68a });
    }
  }

  private onHit(s: SimState, v: FoeV, f: Foe, dmg: number, shock = false) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const boss = v.e.type === 'boss';
    const p = foePos(v.e, f, s.tick);
    const k = v.L ? v.L.k : 0.6;
    // contact point: where the gada meets the foe (the hero's height, clamped onto the body)
    const yC = Math.max(p.y + 0.3, Math.min(p.y + FIG_H * k * 0.72, s.y + 0.9));
    const cx = (p.x - f.dir * Math.min(0.45, 0.2 * k)) * U;
    const cy = -yC * U;
    v.flashT = 0.2;
    v.stagger = boss ? 0.3 : 0.45;
    v.staggerDir = f.dir;
    const pan = Math.max(-1, Math.min(1, (p.x - 4.5) / 4.5));
    // sound + feel: shake scales with the damage, heavier on bosses; 2–3 frame hit-stop
    this.hooks.sfx(f.down ? 'break' : boss ? 'strike' : 'bigLand', pan);
    if (f.down) this.hooks.sfx('break', pan);
    this.hooks.shake(Math.min(18, (boss ? 7 : 3) + dmg * (boss ? 4 : 2.5) + (f.down ? (boss ? 6 : 3) : 0) + (shock ? 6 : 0)));
    this.hooks.hitStop(boss || f.down || shock ? 0.05 : 0.034);
    this.impact(cx, cy, (boss ? 1.5 : 1) * (shock ? 1.4 : 1));
    // armour cracks accumulate: one decal per hit point lost
    const lost = v.e.maxHp - f.hp;
    v.decals.forEach((d, i) => (d.on = i < lost));
    // blood-red sparks / embers sprayed away from the blow
    const away = f.dir > 0 ? 0 : Math.PI;
    for (let i = 0; i < (boss ? 22 : 14); i++) {
      const a = away + (Math.random() - 0.5) * 1.7;
      const sp = U * (4 + Math.random() * 7);
      this.bits.emit({ key: i % 5 ? 'p_dot' : 'p_spark', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - U * 2.5, g: U * 12, drag: 2.2, life: 0.35 + Math.random() * 0.35, s0: U / (i % 3 ? 34 : 24), s1: 0, tint: i % 2 ? 0xc8141e : (EMBERS[i % 4] ?? 0xff7a20), add: true, spin: 10 });
    }
    // stone & armour chips with gravity
    const armour = v.L ? parseInt(v.L.armour.slice(1), 16) : 0x5a5a3a;
    for (let i = 0; i < (boss ? 10 : 6); i++) {
      this.bits.emit({ key: 'p_chunk', x: cx, y: cy + (Math.random() - 0.5) * U * 0.4, vx: f.dir * U * (2 + Math.random() * 5) + (Math.random() - 0.5) * U * 2, vy: -U * (3 + Math.random() * 5), g: U * 26, life: 0.9, s0: (U / 64) * (0.5 + Math.random() * 0.8), s1: 0.06, a0: 1, a1: 0.8, tint: i % 2 ? lerpRGB(armour, 0x2a2018, 0.35) : 0x6a5e50, spin: (Math.random() - 0.5) * 14 });
    }
    // dust thrown up at the feet
    for (let i = 0; i < (boss ? 8 : 5); i++) {
      this.bits.emit({ key: 'glow', x: p.x * U + (Math.random() - 0.5) * U * k * 0.8, y: -(p.y + 0.15) * U, vx: (Math.random() - 0.5) * U * 3 + f.dir * U, vy: -U * (0.4 + Math.random() * 0.6), drag: 3, life: 0.8, s0: (U * k * 0.2) / 128, s1: (U * k * 0.7) / 128, a0: 0.5, a1: 0, tint: 0xb8a68a });
    }
    if (boss) this.barShake = 1;
    if (!f.down) return;
    v.gone = true;
    if (!boss) {
      // a minor foe is hurled away by the blow, turning over as it falls
      const ghost = this.scene.add.image(v.body.x, v.body.y, v.body.texture.key).setOrigin(0.5, 0.6).setFlipX(v.body.flipX).setScale(v.body.scaleX);
      this.st.world.add(ghost);
      this.flung.push({ o: ghost, vx: f.dir * U * 8, vy: -U * 10, spin: f.dir * 4, t: 0, scale: v.body.scaleX });
      for (const o of [v.body, v.flash, v.shadow, ...(v.aura ? [v.aura] : []), ...v.stars, ...v.eyes, ...v.decals.map((q) => q.o)]) o.setVisible(false);
      return;
    }
    // ---- a boss falls: a 0.4 s slow-motion beat, then she kneels and burns away to embers
    v.dying = 0;
    this.slowT = 0.6;
    if (!rm) this.hooks.flash(0xfff0c0, 0.6, 0.4);
    this.hooks.sfx('awaken');
    this.hooks.sfx('thunder');
    this.shock.forEach((o, i) => {
      this.scene.tweens.killTweensOf(o);
      o.setVisible(true).setPosition(cx, cy).setScale(0.05).setAlpha(0.9).setTint(i === 1 ? (v.L?.aura ?? 0xffd060) : 0xfff0c0);
      this.scene.tweens.add({ targets: o, scale: (U * (8 + i * 4)) / 256, alpha: 0, duration: rm ? 600 : 900 + i * 220, delay: i * 120, ease: 'Cubic.Out', onComplete: () => o.setVisible(false) });
    });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      this.bits.emit({ key: i % 4 ? 'p_dot' : 'p_spark', x: cx, y: cy, vx: Math.cos(a) * U * 9, vy: Math.sin(a) * U * 9, drag: 2.5, life: 1, s0: U / 26, s1: 0, tint: EMBERS[i % 4] ?? 0xffc040, add: true, spin: 6 });
    }
    this.titleCard(DEFEAT_WORD[v.look] ?? `${v.e.name ?? 'The foe'} falls!`, s.defeated);
  }

  private titleCard(text: string, felled: number) {
    const sc = this.scene;
    const L = this.st.L;
    const u = this.u;
    const w = Math.min(L.colW * 0.92, 380 * u);
    const h = w * (260 / 800);
    const bg = sc.add.image(0, 0, 'cb_card').setDisplaySize(w, h);
    const t1 = sc.add.text(0, -h * 0.08, text, { fontFamily: FONT_DISPLAY, color: '#FFE27A', fontSize: `${Math.round(h * 0.3)}px`, stroke: INK, strokeThickness: Math.round(6 * u), align: 'center' }).setOrigin(0.5);
    if (t1.width > w * 0.82) t1.setScale((w * 0.82) / t1.width);
    const t2 = sc.add.text(0, h * 0.19, `Foes felled: ${felled}`, { fontFamily: FONT_DISPLAY, color: '#F3E3C3', fontSize: `${Math.round(h * 0.13)}px`, stroke: INK, strokeThickness: Math.round(4 * u) }).setOrigin(0.5);
    const c = sc.add.container(L.colX + L.colW / 2, L.H * 0.38, [bg, t1, t2]).setScale(this.hooks.reducedMotion ? 1 : 2.2).setAlpha(0);
    this.st.ui.add(c);
    sc.tweens.add({ targets: c, scale: 1, alpha: 1, duration: this.hooks.reducedMotion ? 200 : 420, ease: 'Back.Out', delay: 150 });
    sc.tweens.add({ targets: c, alpha: 0, y: L.H * 0.34, delay: 2700, duration: 500, onComplete: () => c.destroy() });
  }

  private openGates() {
    const U = this.U;
    this.hooks.sfx('break');
    this.hooks.shake(8);
    for (const g of this.gates) {
      g.o.setVisible(false);
      for (let i = 0; i < 26; i++) {
        this.bits.emit({ key: i % 3 ? 'p_chunk' : 'p_spark', x: (g.b.x + Math.random() * g.b.w) * U, y: -(g.b.y + Math.random() * g.b.h) * U, vx: (Math.random() - 0.5) * U * 8, vy: -U * (2 + Math.random() * 6), g: U * 22, life: 1, s0: (U / 30) * (0.4 + Math.random() * 0.6), s1: 0.1, a0: 1, a1: 0.5, tint: i % 3 ? (i % 2 ? 0x7a1e24 : 0xe8a317) : 0xffd66a, add: i % 3 === 0, spin: (Math.random() - 0.5) * 12 });
      }
    }
  }

  /** On respawn: the gates/foes follow sim state; just drop transient visuals. */
  resetVisuals() {
    for (const d of this.duel) {
      d.band.destroy();
      d.col.destroy();
      for (const p of d.proj) p.destroy();
    }
    this.duel = [];
    for (const o of this.coils) o.setAlpha(0);
  }

  // ---------------------------------------------------------------- per frame
  update(dt: number, s: SimState, tickF: number, hx: number, hy: number) {
    this.t += dt;
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    // slow-mo after a boss falls, and (longer, deeper) when Hanuman is felled
    let ts = 1;
    if (this.slowT > 0) {
      this.slowT -= dt;
      const k = this.slowT > 0.2 ? 1 : Math.max(0, this.slowT / 0.2);
      ts = Math.min(ts, 1 - k * (rm ? 0.5 : 0.75));
    }
    if (this.fellT > 0) {
      this.fellT -= dt;
      const k = this.fellT > 0.3 ? 1 : Math.max(0, this.fellT / 0.3);
      ts = Math.min(ts, 1 - k * (rm ? 0.5 : 0.7));
    }
    this.timeScale = ts;
    this.enrageMsg = Math.max(0, this.enrageMsg - dt);
    this.vit?.update(dt, s);
    this.arena?.update(dt, s, hx, hy);
    this.updateShots(s, tickF, dt);
    this.updateRageAura(s, dt, hx, hy);
    const cy = this.st.cy;
    const half = this.st.viewH / 2 + 3;
    for (const v of this.foes) this.updateFoe(v, s, tickF, dt, cy, half);
    // gates (closed until the boss falls)
    if (this.gateWasOpen !== s.gateOpen) {
      this.gateWasOpen = s.gateOpen;
      for (const g of this.gates) g.o.setVisible(!s.gateOpen);
    }
    for (const g of this.gates) if (!s.gateOpen) g.o.setVisible(Math.abs(g.b.y - cy) < half);
    // flung foes
    this.flung = this.flung.filter((f) => {
      f.t += dt;
      f.vy += U * 26 * dt;
      f.o.x += f.vx * dt;
      f.o.y += f.vy * dt;
      f.o.rotation += f.spin * dt;
      f.o.setAlpha(Math.max(0, 1 - Math.max(0, f.t - 1.1) / 0.5));
      if (f.t > 1.6) {
        f.o.destroy();
        return false;
      }
      return true;
    });
    this.updateDuelStrikes(s, tickF);
    this.updateCoils(s, dt, hx, hy);
    this.bits.update(dt);
    this.updateBar(dt, s);
  }

  /** thrown weapons: pooled sprites along the sim's flight (spears and tridents tumble nose-first) */
  private updateShots(s: SimState, tickF: number, dt: number) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const back = Math.max(0, Math.min(1, s.tick - tickF)); // the render lags the sim by up to a tick
    this.emberT -= dt;
    const trail = this.emberT <= 0;
    if (trail) this.emberT = 0.03;
    this.shotImgs.forEach((o, i) => {
      const q = s.shots[i];
      if (!q) {
        o.setVisible(false);
        return;
      }
      const vy = q.vy + q.g * DT * back;
      const x = q.x - q.vx * DT * back;
      const y = q.y - vy * DT * back;
      const key = q.kind === 2 ? 'cb_bolt' : q.kind === 1 ? 'cb_trident' : 'cb_spear';
      if (o.texture.key !== key) o.setTexture(key);
      const fire = q.kind === 2;
      o.setVisible(true)
        .setPosition(x * U, -y * U)
        .setRotation(Math.atan2(-vy, q.vx))
        .setScale((fire ? 1.15 : 1) / SS)
        .setBlendMode(fire ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
        .setAlpha(Math.min(1, q.t / 4));
      if (!trail) return;
      if (fire) {
        this.bits.emit({ key: 'p_dot', x: x * U, y: -y * U, vx: -q.vx * U * 0.15 + (Math.random() - 0.5) * U, vy: -U * (0.5 + Math.random()), g: -U * 0.6, drag: 2, life: 0.4 + Math.random() * 0.2, s0: U / (22 + Math.random() * 14), s1: 0, tint: EMBERS[i % 4] ?? 0xff7a20, add: true });
      } else if (!rm && Math.random() < 0.5) {
        // a faint air streak behind the blade
        this.bits.emit({ key: 'glow', x: x * U - q.vx * U * 0.03, y: -y * U + vy * U * 0.03, life: 0.18, s0: (U * 0.25) / 128, s1: (U * 0.05) / 128, a0: 0.25, a1: 0, tint: 0xfff0d0, add: true });
      }
    });
  }

  /** a full rage meter: saffron fire around Hanuman, embers rising */
  private updateRageAura(s: SimState, dt: number, hx: number, hy: number) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const on = s.rage >= COMBAT.rageMax && s.dead === 0;
    this.rageAura.forEach((o, i) => {
      if (!on) {
        o.setVisible(false);
        return;
      }
      const p = rm ? 1 : 0.75 + 0.25 * Math.sin(this.t * (9 + i * 4));
      o.setVisible(true)
        .setPosition(hx * U, -(hy + 0.55) * U)
        .setScale((U * (i ? 1.6 : 2.4) * p) / 128)
        .setAlpha(i ? 0.5 : 0.35);
    });
    if (on && !rm && Math.random() < dt * 30) {
      this.bits.emit({ key: 'p_dot', x: (hx + (Math.random() - 0.5) * 0.7) * U, y: -(hy + Math.random() * 1.1) * U, vy: -U * (1.5 + Math.random() * 1.5), vx: (Math.random() - 0.5) * U * 0.5, g: -U * 0.5, drag: 1, life: 0.5, s0: U / 34, s1: 0, tint: Math.random() < 0.5 ? 0xffa020 : 0xff5a1a, add: true });
    }
  }

  /** position the revealed crack decals on the body (they follow facing, tilt and squash) */
  private placeDecals(v: FoeV, x: number, y: number, rot: number, sx: number, sy: number, alpha: number) {
    const U = this.U;
    const k = v.L ? v.L.k : 1;
    const flip = v.body.flipX ? -1 : 1;
    const c = Math.cos(rot);
    const sn = Math.sin(rot);
    for (const d of v.decals) {
      if (!d.on || alpha <= 0) {
        d.o.setVisible(false);
        continue;
      }
      const lx = d.dx * k * U * flip * sx;
      const ly = d.dy * k * U * sy;
      d.o.setVisible(true)
        .setPosition(x + lx * c - ly * sn, y + lx * sn + ly * c)
        .setRotation(rot + d.r)
        .setScale((d.sz * k * sx) / SS, (d.sz * k * sy) / SS)
        .setAlpha(alpha);
    }
  }

  /** a felled boss: slow-mo stagger, then kneels, then burns away to embers and ash */
  private updateDying(v: FoeV, dt: number) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    v.dying += dt;
    const t = v.dying;
    const k = v.L ? v.L.k : 1;
    const base = v.look === 'kalanemi' && !v.revealed ? 'kalanemiSage' : v.look;
    const key = `cb_${base}_d`;
    if (v.body.texture.key !== key) {
      v.body.setTexture(key);
      v.flash.setTexture(key);
    }
    const kneel = smooth01((t - 0.4) / 0.6);
    const burn = clamp01((t - 1.0) / 1.4);
    const sx = 1 + 0.06 * kneel;
    const sy = 1 - 0.3 * kneel;
    const rot = v.staggerDir * 0.1 * kneel + (rm || t > 0.4 ? 0 : Math.sin(t * 60) * 0.02);
    const x = v.body.x;
    const y = v.body.y;
    v.body.setScale(v.bs * sx, v.bs * sy).setRotation(rot).setAlpha(1 - burn).setTint(lerpRGB(0xffffff, 0x5a2818, Math.min(1, burn * 1.6)));
    const glow = t < 0.4 ? 0.7 * (1 - t / 0.4) : burn > 0 ? Math.sin(burn * Math.PI) * 0.5 : 0;
    v.flash.setScale(v.bs * sx, v.bs * sy).setRotation(rot).setPosition(x, y).setFlipX(v.body.flipX).setTint(t < 0.4 ? 0xe01a10 : 0xff6a20).setAlpha(glow).setVisible(true);
    this.placeDecals(v, x, y, rot, sx, sy, 1 - burn);
    v.shadow.setAlpha(0.35 * (1 - burn));
    for (const o of [...v.eyes, ...v.stars]) o.setVisible(false);
    v.aura?.setAlpha(Math.max(0, (v.aura?.alpha ?? 0) - dt * 2));
    if (burn > 0 && burn < 1) {
      v.emberAcc += dt * (rm ? 25 : 70) * (1 - burn * 0.6);
      while (v.emberAcc >= 1) {
        v.emberAcc -= 1;
        const h = U * k * FIG_H * sy * (0.05 + Math.random() * 0.9);
        const px = x + (Math.random() - 0.5) * U * k * 0.5;
        const py = y - h;
        const ash = Math.random() < 0.3;
        this.bits.emit(
          ash
            ? { key: 'glow', x: px, y: py, vx: (Math.random() - 0.3) * U * 0.8, vy: -U * (0.6 + Math.random()), drag: 1, life: 1.3, s0: (U * k * 0.12) / 128, s1: (U * k * 0.45) / 128, a0: 0.45, a1: 0, tint: 0x2a2222 }
            : { key: Math.random() < 0.15 ? 'p_spark' : 'p_dot', x: px, y: py, vx: (Math.random() - 0.4) * U * 1.6, vy: -U * (1 + Math.random() * 2.5), g: -U * 0.6, drag: 1.2, life: 0.8 + Math.random() * 0.7, s0: U / (28 + Math.random() * 20), s1: 0, tint: EMBERS[Math.floor(Math.random() * 4)] ?? 0xff7a20, add: true, spin: 4 },
        );
      }
    }
    if (t > 2.5) {
      v.dying = -2;
      for (const o of [v.body, v.flash, v.shadow, ...(v.aura ? [v.aura] : []), ...v.decals.map((q) => q.o)]) o.setVisible(false);
    }
  }

  private updateFoe(v: FoeV, s: SimState, tickF: number, dt: number, cy: number, half: number) {
    if (v.dying >= 0) {
      this.updateDying(v, dt);
      return;
    }
    if (v.gone) {
      v.water?.setVisible(Math.abs(v.e.y - cy) < half);
      return;
    }
    const f = s.foes[v.e.i];
    if (!f) return;
    const U = this.U;
    const vis = Math.abs(v.e.y - cy) < half + (v.L ? v.L.k * FIG_H : 0);
    v.water?.setVisible(vis);
    const objs = [v.body, v.flash, v.shadow, ...(v.aura ? [v.aura] : [])];
    if (!vis) {
      for (const o of [...objs, ...v.stars, ...v.eyes, ...v.decals.map((q) => q.o)]) o.setVisible(false);
      return;
    }
    const rm = this.hooks.reducedMotion;
    const p = foePos(v.e, f, tickF);
    const boss = v.e.type === 'boss';
    const croc = v.e.type === 'croc';
    const k = v.L ? v.L.k : 1;
    v.flashT = Math.max(0, v.flashT - dt);
    v.stagger = Math.max(0, v.stagger - dt);
    const st = v.stagger;
    // stagger: knocked back and tilted, recovering (bosses barely rock)
    const sx = rm ? 0 : v.staggerDir * st * U * 0.5;
    const tilt = rm ? 0 : v.staggerDir * st * (boss ? 0.22 : 0.5);
    let x = p.x * U + sx;
    let y = -p.y * U;
    let key: string;
    let rot = tilt;
    let faceDir = (p.dirX ?? 1) < 0 ? -1 : 1;
    if (croc) {
      // a crocodile on an arena floor has crawled out of its lake
      const up = v.e.ar >= 0 ? 1 : crocLift(v.e, tickF);
      y += (1 - up) * 0.75 * U;
      key = up > 0.6 && Math.floor(this.t * 4) % 2 ? 'cb_croc_1' : 'cb_croc_0';
      v.body.setVisible(true).setFlipX(faceDir < 0);
      if (up > 0.1 && up < 0.9 && Math.random() < dt * 20) this.bits.emit({ key: 'p_puff', x: x + (Math.random() - 0.5) * U, y: -(v.e.y + 0.15) * U, vy: -U, drag: 3, life: 0.5, s0: U / 120, s1: U / 60, a0: 0.8, a1: 0, tint: 0xddf0f4 });
    } else {
      const base = v.look === 'kalanemi' && !v.revealed ? 'kalanemiSage' : v.look;
      let pose: Pose = Math.floor(this.t * (boss ? 3 : 4) + v.e.i) % 2 ? 'a' : 'b';
      if (boss) {
        if (f.st === 1) pose = 'w';
        else if (f.st === 2) pose = 's';
        else if (f.st === 3) pose = 'd';
      }
      // an ordinary attacker: weapon raised through the wind-up, thrown / lunging after
      v.throwT = Math.max(0, v.throwT - dt);
      if (!boss && f.ast === 1) pose = 'w';
      else if (!boss && (f.ast === 2 || v.throwT > 0)) pose = 's';
      if (st > 0.15 && !boss) pose = 'd';
      key = `cb_${base}_${pose}`;
      // breathe
      y += Math.sin(this.t * (boss ? 2.2 : 3) + v.e.i) * U * 0.02 * k;
      if (boss && f.st === 1 && !rm) x += Math.sin(this.t * 50) * U * 0.03;
      if (!boss && f.ast === 1 && !rm) x += Math.sin(this.t * 50) * U * 0.02;
      if (boss && f.st === 3) rot += Math.sin(this.t * 3) * 0.05;
      // a charge: lean into it, dust streaming from the heels
      const charging = (boss && f.st === 2 && v.e.d.moves[f.mv] === 'charge') || (!boss && f.ast === 2);
      if (charging) {
        rot += f.face * (boss ? 0.12 : 0.18);
        if (Math.random() < dt * 40) this.bits.emit({ key: 'glow', x: x - f.face * U * k * 0.2, y: y - U * 0.1, vx: -f.face * U * (1 + Math.random() * 2), vy: -U * Math.random() * 0.8, drag: 2.5, life: 0.6, s0: (U * k * 0.2) / 128, s1: (U * k * 0.7) / 128, a0: 0.5, a1: 0, tint: 0xb8a68a });
      }
      faceDir = boss || f.ast > 0 || v.throwT > 0 ? f.face : faceDir;
      v.body.setFlipX(faceDir < 0);
    }
    if (v.body.texture.key !== key) {
      v.body.setTexture(key);
      v.flash.setTexture(key);
    }
    v.body.setPosition(x, y).setRotation(rot).setVisible(true);
    this.placeDecals(v, x, y, rot, 1, 1, 1);
    // hit flash: white-hot for a couple of frames, then a red-hot tint (reduced motion: steady tint)
    if (rm) {
      v.flash.setAlpha(0);
      v.body.setTint(v.flashT > 0 ? 0xff9a8a : 0xffffff);
    } else {
      const q = v.flashT / 0.2;
      v.flash.setTint(q > 0.78 ? 0xfff4e0 : 0xe01a10).setAlpha(q > 0 ? Math.min(1, q * 1.3) * 0.75 : 0);
      // an ordinary attacker winding up glows hot so the blow reads before it comes
      if (q <= 0 && !boss && f.ast === 1) v.flash.setTint(0xff3a1a).setAlpha(0.18 + 0.14 * Math.sin(this.t * 22));
      // an enraged boss smoulders red all over
      else if (q <= 0 && boss && v.enr > 0.05 && f.st !== 3) v.flash.setTint(0xff2a10).setAlpha(v.enr * (0.16 + 0.08 * Math.sin(this.t * 6)));
    }
    v.flash.setPosition(x, y).setRotation(rot).setFlipX(v.body.flipX).setVisible(true);
    const w = v.L ? v.L.k * 0.95 : 1.6;
    v.shadow.setPosition(p.x * U, -p.y * U).setScale((U * w) / 128, (U * w * 0.25) / 128).setVisible(!croc);
    const wind = boss && f.st === 1 ? clamp01((v.e.d.windup - f.t) / v.e.d.windup) : 0;
    // enraged (below half hp): a red glow that never leaves it
    const enraged = boss && f.hp * 2 <= v.e.maxHp;
    v.enr += ((enraged ? 1 : 0) - v.enr) * Math.min(1, dt * 3);
    if (v.aura) {
      // a low glow of the foe's colour while winding up; soft gold "strike now" while reeling
      const pulse = rm ? 1 : 0.6 + 0.4 * Math.sin(this.t * (8 + wind * 14));
      const a = f.st === 1 ? Math.max(wind * 0.45 * pulse, v.enr * 0.5) : f.st === 3 ? 0.25 : v.enr * 0.5 * pulse;
      v.aura
        .setPosition(x, y - U * k * FIG_H * 0.5)
        .setScale((U * (k * 2 + wind + v.enr * 0.4)) / 128)
        .setAlpha(a)
        .setTint(f.st === 3 ? 0xffe080 : v.enr > 0.5 ? 0xff2a10 : (v.L?.aura ?? 0xff6a2a))
        .setVisible(true);
      if (v.enr > 0.5 && f.st !== 3 && !rm && Math.random() < dt * 14) {
        this.bits.emit({ key: 'p_dot', x: x + (Math.random() - 0.5) * U * k * 0.6, y: y - U * k * FIG_H * Math.random(), vx: (Math.random() - 0.5) * U * 0.6, vy: -U * (1 + Math.random() * 1.5), g: -U * 0.4, drag: 1, life: 0.7, s0: U / 30, s1: 0, tint: EMBERS[Math.floor(Math.random() * 3)] ?? 0xff7a20, add: true });
      }
    }
    // wind-up telegraph on the body itself: weapon raised (pose), eyes ignite, feet kick dust
    if (v.eyes.length) {
      const on = f.st === 1 || (v.enr > 0.5 && f.st !== 3);
      const ex = faceDir * U * k * 0.05;
      const ey = -U * k * 1.66;
      const c = Math.cos(rot);
      const sn = Math.sin(rot);
      const flick = rm ? 1 : 0.8 + 0.2 * Math.sin(this.t * 31);
      v.eyes.forEach((o, i) => {
        o.setVisible(on)
          .setPosition(x + ex * c - ey * sn, y + ex * sn + ey * c)
          .setScale((U * k * (i ? 0.55 : 0.2) * (0.6 + Math.max(wind, v.enr * 0.4) * 0.6)) / 128)
          .setAlpha((i ? 0.55 : 1) * (0.3 + 0.7 * Math.max(wind, v.enr * 0.5)) * flick)
          .setTint(i ? (v.L?.aura ?? 0xff4a1a) : 0xfff2d0);
      });
      if (f.st === 1 && !rm) {
        v.dustT -= dt;
        if (v.dustT <= 0) {
          v.dustT = 0.16;
          this.dustKick(v, 0.5);
        }
      }
    }
    // dazed stars
    if (v.stars.length) {
      const on = f.st === 3;
      const headY = y - (v.L ? v.L.k * 1.95 : 2) * U;
      v.stars.forEach((o, i) => {
        if (!on) {
          o.setVisible(false);
          return;
        }
        const a = this.t * 4 + (i / 3) * Math.PI * 2;
        o.setVisible(true)
          .setPosition(x + Math.cos(a) * U * 0.55 * k, headY + Math.sin(a) * U * 0.18 * k)
          .setScale((U * 0.32) / 48)
          .setRotation(a);
      });
    }
  }

  private updateDuelStrikes(s: SimState, tickF: number) {
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    for (const d of this.duel) d.seen = false;
    const top = this.st.cy + this.st.viewH / 2 + 1;
    const bot = this.st.cy - this.st.viewH / 2 - 1;
    for (const k of s.strikes) {
      if (k.src > -10) continue;
      const ei = -10 - k.src;
      const v = this.foes.find((q) => q.e.i === ei);
      let d = this.duel.find((q) => q.start === k.start && q.x0 === k.x0);
      if (!d) {
        const ADD = Phaser.BlendModes.ADD;
        const sweepK = k.y1 !== undefined;
        const band = this.scene.add.image(0, 0, sweepK ? 'glow' : 'lane').setBlendMode(ADD);
        const col = this.scene.add.image(0, 0, sweepK ? 'glow' : 'lane').setBlendMode(ADD).setVisible(false);
        const look = v?.look ?? 'lankini';
        const pk = look === 'akshaya' ? 'proj_arrow' : look === 'kalanemi' ? 'flame0' : 'proj_mace';
        const proj = sweepK ? [] : (look === 'akshaya' ? [0, 1, 2] : [0]).map(() => this.scene.add.image(0, 0, pk).setVisible(false));
        for (const o of [band, col, ...proj]) this.st.world.add(o);
        d = { start: k.start, x0: k.x0, band, col, proj, struck: false, seen: true };
        this.duel.push(d);
      }
      d.seen = true;
      const floor = v ? v.e.y : this.st.cy;
      const t0 = k.start + k.telegraph;
      const tel = tickF < t0;
      const cx = (k.x0 + k.x1) / 2;
      const lw = k.x1 - k.x0;
      const prog = Math.max(0, Math.min(1, (tickF - k.start) / k.telegraph));
      const tint = v?.L?.aura ?? 0xff6a2a;
      const pulse = rm ? 0.7 : 0.5 + 0.5 * Math.sin(tickF * (0.25 + prog * 0.6));
      if (k.y1 !== undefined) {
        // a low sweep: a glowing band at knee height across its reach — leap over it
        const y0 = k.y0 ?? floor;
        const by = (y0 + k.y1) / 2;
        const bh = k.y1 - y0;
        d.band
          .setPosition(cx * U, -by * U)
          .setDisplaySize(lw * U * 1.25, bh * U * 1.6)
          .setTint(tint)
          .setAlpha(tel ? 0.2 + 0.5 * prog * pulse : 0.2);
        if (tel) continue;
        const sk = Math.max(0, Math.min(1, (tickF - t0) / k.dur));
        // the blow: a white-hot slash racing across the band from the boss's side
        const from = v ? Math.sign(cx - v.body.x / U) || 1 : 1;
        const head = k.x0 + lw * (from > 0 ? sk : 1 - sk);
        d.col
          .setVisible(true)
          .setPosition(((head + (from > 0 ? k.x0 : k.x1)) / 2) * U, -(y0 + bh * 0.45) * U)
          .setDisplaySize(Math.max(0.2, Math.abs(head - (from > 0 ? k.x0 : k.x1))) * U * 1.1, bh * U * 0.55)
          .setTint(0xfff0c0)
          .setAlpha(1 - sk * 0.5);
        if (!d.struck) {
          d.struck = true;
          this.hooks.sfx('strike');
          this.hooks.shake(8);
          for (let i = 0; i < 16; i++) {
            this.bits.emit({ key: 'glow', x: (k.x0 + Math.random() * lw) * U, y: -(floor + 0.1) * U, vx: from * U * (3 + Math.random() * 5), vy: -U * Math.random() * 1.5, drag: 2.4, life: 0.7, s0: (U * 0.25) / 128, s1: (U * 0.9) / 128, a0: 0.55, a1: 0, tint: 0xc8b090 });
          }
        }
        continue;
      }
      d.band
        .setPosition(cx * U, -((top + bot) / 2) * U)
        .setDisplaySize(lw * U * 1.15, (top - bot) * U)
        .setTint(tint)
        .setAlpha(tel ? 0.15 + 0.4 * prog * pulse : 0.25);
      if (tel) continue;
      const sk = Math.max(0, Math.min(1, (tickF - t0) / k.dur));
      d.col.setVisible(true).setPosition(cx * U, -((top + floor) / 2) * U).setDisplaySize(lw * U * (0.7 + sk * 0.5), (top - floor) * U).setTint(0xfff0c0).setAlpha(1 - sk * 0.6);
      d.proj.forEach((o, i) => {
        const fall = Math.min(1, sk * 2.2 + i * 0.12);
        const px = cx + (i - (d.proj.length - 1) / 2) * lw * 0.28;
        const py = top - (top - floor - 0.6) * fall;
        o.setVisible(true).setPosition(px * U, -py * U);
        if (o.texture.key.startsWith('flame')) o.setTexture(`flame${Math.floor(tickF / 3) % 4}`).setOrigin(0.5, 0.95).setScale(1.2 + sk * 1.4).setPosition(px * U, -floor * U);
        else o.setScale(Math.min(1.8, lw / 1.2)).setRotation(o.texture.key === 'proj_arrow' ? Math.PI / 2 : 0);
      });
      if (!d.struck) {
        d.struck = true;
        this.hooks.sfx('strike');
        this.hooks.shake(9);
        for (let i = 0; i < 14; i++) {
          this.bits.emit({ key: i % 3 ? 'p_puff' : 'p_chunk', x: (cx + (Math.random() - 0.5) * lw) * U, y: -(floor + 0.1) * U, vx: (Math.random() - 0.5) * U * 8, vy: -U * (1 + Math.random() * 4), g: i % 3 ? 0 : U * 20, drag: i % 3 ? 2.5 : 0, life: 0.7, s0: i % 3 ? U / 80 : U / 50, s1: i % 3 ? U / 30 : 0.1, a0: 0.9, a1: 0, tint: i % 3 ? 0xfff3d6 : 0x8a6a50, spin: 6 });
        }
        const ring = this.shock.find((o) => !o.visible);
        if (ring) {
          ring.setVisible(true).setPosition(cx * U, -(floor + 0.2) * U).setScale(0.05, 0.02).setAlpha(0.8).setTint(tint);
          this.scene.tweens.add({ targets: ring, scaleX: (U * lw * 1.6) / 256, scaleY: (U * lw * 0.4) / 256, alpha: 0, duration: 420, onComplete: () => ring.setVisible(false) });
        }
      }
    }
    this.duel = this.duel.filter((d) => {
      if (d.seen) return true;
      d.band.destroy();
      d.col.destroy();
      for (const p of d.proj) p.destroy();
      return false;
    });
  }

  private updateIndrajit(s: SimState, dt: number, warn: boolean, bound: boolean, hx: number) {
    const v = this.indra;
    if (!v) return;
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const on = warn || bound;
    if (v.a <= 0.01 && on) v.side = hx > 4.5 ? -1 : 1;
    v.a = Math.max(0, Math.min(1, v.a + (on ? dt * 2.5 : -dt * 1.5)));
    const x = v.side < 0 ? 1.7 : 7.3;
    const top = this.st.cy + this.st.viewH / 2;
    const bob = rm ? 0 : Math.sin(this.t * 1.6) * 0.08;
    const y = top - 4.7 + bob + (1 - v.a) * 0.6;
    const key = bound ? 'cb_indrajit_s' : warn ? 'cb_indrajit_w' : v.o.texture.key;
    if (v.o.texture.key !== key) v.o.setTexture(key);
    v.o.setPosition(x * U, -y * U).setFlipX(x > hx).setAlpha(v.a).setVisible(v.a > 0);
    v.cloud.setPosition(x * U, -(y + 0.2) * U).setScale((U * 3.6) / 128, (U * 1.4) / 128).setAlpha(v.a * 0.85).setVisible(v.a > 0);
    void s;
  }

  private updateCoils(s: SimState, dt: number, hx: number, hy: number) {
    const b = this.c.level.bind;
    if (!b || !this.coils.length) return;
    const U = this.U;
    const rm = this.hooks.reducedMotion;
    const warn = s.bound === 0 && s.bindT >= b.every - b.warn && s.dead === 0;
    const bound = s.bound > 0;
    if (bound !== this.wasBound) {
      this.wasBound = bound;
      this.coilT = 0;
    }
    this.coilT += dt;
    const k = warn ? Math.min(1, (s.bindT - (b.every - b.warn)) / b.warn) : 0;
    this.updateIndrajit(s, dt, warn, bound, hx);
    this.coils.forEach((o, i) => {
      if (bound) {
        // tight, bright coils around the chest, hips and legs; they quiver as he strains
        const tight = Math.min(1, this.coilT * 6);
        const jit = rm ? 0 : Math.sin(this.t * 40 + i) * U * 0.03;
        o.setAlpha(0.95)
          .setPosition(hx * U + jit, -(hy + 0.2 + i * 0.3) * U)
          .setScale((1.4 - tight * 0.75) * (s.scale || 1), 1)
          .setRotation(rm ? 0 : Math.sin(this.t * 3 + i) * 0.08);
      } else if (warn) {
        // the Brahmastra gathers: rings spiral down toward him
        const fall = (1 - k) * 2.5 + i * 0.45;
        o.setAlpha(0.25 + k * 0.55 * (rm ? 1 : 0.7 + 0.3 * Math.sin(this.t * 10)))
          .setPosition(hx * U, -(hy + 0.3 + fall) * U)
          .setScale(1.3 - k * 0.3, 1)
          .setRotation(this.t * (1 + i * 0.3));
      } else {
        // loosened: rings fly apart and fade
        const a = Math.max(0, o.alpha - dt * 2.5);
        o.setAlpha(a).setScale(o.scaleX + dt * 2.5, 1);
      }
    });
  }
}

/** 0 = submerged, 1 = fully surfaced (smoothed for the render, keyed to the sim's crocUp window). */
const crocLift = (e: Extract<Tile, { k: 'enemy' }>, tick: number) => {
  const period = e.period ?? 200;
  const p = (((tick + (e.phase ?? 0)) % period) + period) % period;
  const up = period * 0.45;
  if (p < up) return Math.min(1, p / 8, (up - p) / 8 + 0.4);
  return Math.max(0, 1 - (p - up) / 10);
};

/** Small helper for Climb: whether this step's strike event belongs to a duel boss. */
export const duelStrikeOnly = (ev: readonly string[]) => ev.includes('bossStrike');
