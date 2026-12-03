// Renders a compiled level: tiles, pickups, enemies, strikes, doom, the goal.
import * as Phaser from 'phaser';
import { enemyPos, hazardOn, hazardWarn, heroJ, isCombatant, platPos, VIEW_W, type Compiled, type SimState, type Strike } from '../../shared/sim/engine';
import type { AmbushTrap, Theme } from '../../shared/types';
import type { Particles } from './fx';
import { bossHints } from './combat';
import { addTex, ink, INK, makeCanvas, rgba, rng, swirl } from './paint';
import { RES } from './res';
import type { Stage } from './stage';
import { decoTex } from './decos';
import { blockTex, hazardTex, platTex, ribbonTex } from './tiles';

/** y0..y1 (and on journeys x0..x1: the world is wider than the view) where its objects can be seen */
type Ent = { y0: number; y1: number; x0: number; x1: number; objs: Phaser.GameObjects.Components.Visible[] };

type PlatV = { i: number; o: Phaser.GameObjects.Image; streak: Phaser.GameObjects.Image | null; type: string; burn: Phaser.GameObjects.Image[]; w: number; lastX: number };
type HazV = { i: number; base: Phaser.GameObjects.Image; flames: Phaser.GameObjects.Image[]; glow: Phaser.GameObjects.Image | null; arc: Phaser.GameObjects.Image | null; type: string };
type StrikeV = { k: Strike; band: Phaser.GameObjects.Image; edgeL: Phaser.GameObjects.Image; edgeR: Phaser.GameObjects.Image; proj: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text | null; seen: boolean; struck: boolean };

const ensureMisc = (scene: Phaser.Scene) => {
  if (!scene.textures.exists('windlines')) {
    const { c, g } = makeCanvas(512, 256);
    const r = rng(42);
    for (let i = 0; i < 9; i++) {
      const y = 14 + i * 27 + r() * 8;
      const x0 = r() * 200;
      const len = 140 + r() * 200;
      g.beginPath();
      g.moveTo(x0, y);
      g.bezierCurveTo(x0 + len * 0.3, y - 10, x0 + len * 0.6, y + 10, x0 + len, y);
      ink(g, 5, rgba('#FFFFFF', 0.85));
      g.beginPath();
      g.moveTo(x0, y);
      g.bezierCurveTo(x0 + len * 0.3, y - 10, x0 + len * 0.6, y + 10, x0 + len, y);
      ink(g, 1.6, rgba(INK, 0.55));
      if (i % 3 === 0) {
        swirl(g, x0 + len + 10, y - 8, 10, 1.4);
        ink(g, 1.6, rgba(INK, 0.55));
      }
    }
    addTex(scene, 'windlines', c);
  }
  if (!scene.textures.exists('doom_flood')) {
    const { c, g } = makeCanvas(256, 256);
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#2A5C9A');
    gr.addColorStop(1, '#0E1A33');
    g.fillStyle = gr;
    g.fillRect(0, 16, 256, 240);
    for (let y = 30; y < 256; y += 22) {
      for (let x = (y / 22) % 2 ? 0 : 16; x < 272; x += 32) {
        g.beginPath();
        g.arc(x, y, 14, Math.PI, 0);
        ink(g, 2, rgba('#9AC8E8', 0.5));
      }
    }
    g.beginPath();
    g.moveTo(0, 20);
    for (let x = 0; x <= 256; x += 32) g.quadraticCurveTo(x + 16, 2, x + 32, 20);
    ink(g, 8, INK);
    ink(g, 4, '#E3F0F4');
    addTex(scene, 'doom_flood', c);
  }
  if (!scene.textures.exists('doom_fire')) {
    const { c, g } = makeCanvas(256, 256);
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#FFB030');
    gr.addColorStop(0.3, '#C8341E');
    gr.addColorStop(1, '#3A0E08');
    g.fillStyle = gr;
    g.fillRect(0, 40, 256, 216);
    for (let x = 0; x < 256; x += 32) {
      g.beginPath();
      g.moveTo(x, 50);
      g.quadraticCurveTo(x + 4, 20, x + 16, 0);
      g.quadraticCurveTo(x + 24, 26, x + 32, 50);
      g.fillStyle = '#FF8A2A';
      g.fill();
      ink(g, 3);
    }
    addTex(scene, 'doom_fire', c);
  }
  if (!scene.textures.exists('doom_dark')) {
    const { c, g } = makeCanvas(256, 256);
    g.fillStyle = '#07050C';
    g.fillRect(0, 30, 256, 226);
    const r = rng(8);
    for (let i = 0; i < 12; i++) {
      const x = (i / 12) * 256;
      g.beginPath();
      g.arc(x + 10, 34, 18 + r() * 10, 0, Math.PI * 2);
      g.fillStyle = '#07050C';
      g.fill();
      swirl(g, x + 10, 34, 10, 1.4);
      ink(g, 2, rgba('#5A4A7A', 0.7));
    }
    addTex(scene, 'doom_dark', c);
  }
};

export type LevelViewOpts = {
  reducedMotion: boolean;
  ambush: readonly AmbushTrap[];
  /** called when a mote is collected (world px) so the HUD can fly a copy */
  onMote?: (wx: number, wy: number) => void;
};


/** Telegraph lane colour per scripted foe (human strikes are always crimson). */
const LANE_TINT: Record<string, number> = { vajra: 0xfff0b0, serpent: 0x7affb0, lankini: 0xff8a4a, indrajit: 0xffd84a, shadow: 0xa060ff };
export class LevelView {
  private scene: Phaser.Scene;
  private st: Stage;
  readonly c: Compiled;
  readonly theme: Theme;
  private U: number;
  private parts: Particles;
  private opts: LevelViewOpts;
  private ents: Ent[] = [];
  private plats: PlatV[] = [];
  private blocks: { o: Phaser.GameObjects.Image; i: number; brittle: boolean; gap: boolean }[] = [];
  private hazards: HazV[] = [];
  private motes: { o: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; x: number; y: number }[] = [];
  private shrines: { o: Phaser.GameObjects.Image; flame: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; lit: boolean }[] = [];
  private seals: { o: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; power: 'grow' | 'shrink'; always: boolean; dull: boolean }[] = [];
  private winds: { o: Phaser.GameObjects.TileSprite; fx: number; fy: number }[] = [];
  private enemies: { o: Phaser.GameObjects.Image; i: number; type: string }[] = [];
  private hints: { o: Phaser.GameObjects.Image; x: number; y: number }[] = [];
  private strikes: StrikeV[] = [];
  private doom: Phaser.GameObjects.TileSprite | null = null;
  private doomGlow: Phaser.GameObjects.Image | null = null;
  private sun: { glow: Phaser.GameObjects.Image; rays: Phaser.GameObjects.Image; face: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image } | null = null;
  private gate: { o: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image } | null = null;
  private t = 0;
  private prevMotes: boolean[] = [];
  private prevBroken: boolean[] = [];
  private prevShrine = -1;
  private prevPlatT: number[] = [];
  private burned = new Set<number>();
  sunProg = 0;

  constructor(scene: Phaser.Scene, st: Stage, c: Compiled, parts: Particles, opts: LevelViewOpts) {
    this.scene = scene;
    this.st = st;
    this.c = c;
    this.theme = c.level.theme;
    this.U = st.U;
    this.parts = parts;
    this.opts = opts;
    ensureMisc(scene);
    this.build();
  }

  private img(x: number, y: number, key: string) {
    const o = this.scene.add.image(x, y, key);
    this.st.world.add(o);
    return o;
  }

  private ent(y0: number, y1: number, ...objs: Phaser.GameObjects.Components.Visible[]) {
    // horizontal reach from the objects themselves (moving things wander a few wu)
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const o of objs) {
      const q = o as unknown as { x?: number; displayWidth?: number; originX?: number };
      if (typeof q.x !== 'number') continue;
      const w = q.displayWidth ?? 0;
      const l = q.x - w * (q.originX ?? 0.5);
      x0 = Math.min(x0, l / this.U);
      x1 = Math.max(x1, (l + w) / this.U);
    }
    if (!Number.isFinite(x0)) {
      x0 = -Infinity;
      x1 = Infinity;
    }
    this.ents.push({ y0, y1, x0: x0 - 7, x1: x1 + 7, objs });
  }

  private build() {
    const { c, U } = this;
    const T = RES.T;
    const lvl = c.level;
    const ADD = Phaser.BlendModes.ADD;
    // wind streamlines (behind everything)
    for (const w of c.winds) {
      const o = this.scene.add.tileSprite(w.x * U, -(w.y + w.h) * U, w.w * U, w.h * U, 'windlines').setOrigin(0, 0).setAlpha(0.32);
      o.setTileScale(U / 64);
      if (w.fx < 0) o.setFlipX(true);
      this.st.world.add(o);
      this.winds.push({ o, fx: w.fx, fy: w.fy });
      this.ent(w.y, w.y + w.h, o);
    }
    // goal
    const gl = c.goal;
    if (this.theme === 'sky') {
      const glow = this.scene.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(0xffb84a);
      const halo = this.scene.add.image(0, 0, 'glow_soft').setBlendMode(ADD).setTint(0xff7a2a);
      const rays = this.scene.add.image(0, 0, 'sun_rays');
      const face = this.scene.add.image(0, 0, 'sun_face');
      this.st.bg.add([halo, glow, rays, face]);
      this.sun = { glow, rays, face, halo };
    } else {
      const glow = this.img((gl.x + gl.w / 2) * U, -(gl.y + gl.h * 0.6) * U, 'glow').setBlendMode(ADD).setTint(0xffd070).setScale((U * 6) / 128);
      const o = this.img((gl.x + gl.w / 2) * U, -gl.y * U, 'gate').setOrigin(0.5, 0.85).setScale(Math.max(0.6, gl.w / 4));
      this.gate = { o, glow };
      this.ent(gl.y - 2, gl.y + gl.h + 3, o, glow);
    }
    // shrines
    for (const sh of c.shrines) {
      const glow = this.img(sh.x * U, -(sh.y + 0.4) * U, 'glow').setBlendMode(ADD).setTint(0xffa030).setScale((U * 2.4) / 128).setAlpha(0);
      const o = this.img(sh.x * U, -sh.y * U, 'shrine').setOrigin(0.5, (2.2 / 2 + 0.9) / 2.2);
      const flame = this.img(sh.x * U, -(sh.y + 0.32) * U, 'flame0').setOrigin(0.5, 0.9).setScale(0.45).setAlpha(0);
      this.shrines.push({ o, flame, glow, lit: false });
      this.ent(sh.y - 1, sh.y + 2.5, o, flame, glow);
    }
    // blocks + hedges
    for (const b of c.blocks) {
      if (b.gate || b.part) continue; // boss gates and arena walls are painted by render/combat.ts
      const type = b.gap ? 'gap' : b.brittle ? (b.storm ? 'storm' : 'brittle') : 'stone';
      const ti = blockTex(this.scene, T, this.theme, type, b.w, b.h);
      const o = this.img(b.x * U, -(b.y + b.h) * U, ti.key).setOrigin(ti.ox, ti.oy);
      this.blocks.push({ o, i: b.i, brittle: b.brittle, gap: b.gap });
      this.ent(b.y - 0.5, b.y + b.h + 0.5, o);
    }
    // platforms
    for (const p of c.plats) {
      if (p.part) continue; // arena floors and stairs: render/combat.ts
      const type = p.type ?? 'solid';
      const ti = platTex(this.scene, T, this.theme, type, p.w);
      const o = this.img(p.x * U, -p.y * U, ti.key).setOrigin(ti.ox, ti.oy);
      let streak: Phaser.GameObjects.Image | null = null;
      if (p.move) {
        streak = this.img(p.x * U, -p.y * U, 'whoosh').setAlpha(0).setScale(U / 64);
        this.st.world.moveBelow(streak, o);
      }
      const span = p.move ? Math.abs(p.move.dy) : 0;
      this.plats.push({ i: p.i, o, streak, type, burn: [], w: p.w, lastX: p.x });
      this.ent(p.y - 1 - span, p.y + 1 + span, o, ...(streak ? [streak] : []));
    }
    // hazards
    for (const hz of c.hazards) {
      const ti = hazardTex(this.scene, T, hz.type, hz.w, hz.h);
      const base = this.img(hz.x * U, -(hz.y + hz.h) * U, ti.key).setOrigin(ti.ox, ti.oy);
      const v: HazV = { i: hz.i, base, flames: [], glow: null, arc: null, type: hz.type };
      if (hz.type === 'fire' || hz.type === 'ember') {
        v.glow = this.img(0, 0, 'glow').setBlendMode(ADD).setTint(0xff7a20).setScale((U * Math.max(hz.w, 1) * 2) / 128);
        const n = hz.type === 'ember' ? 1 : Math.max(1, Math.round(hz.w / 0.45));
        for (let i = 0; i < n; i++) v.flames.push(this.img(0, 0, 'flame0').setOrigin(0.5, 0.95));
      } else if (hz.type === 'lightning') {
        v.arc = this.img(0, 0, 'bolt0').setRotation(Math.PI / 2);
        v.glow = this.img(0, 0, 'glow').setBlendMode(ADD).setTint(0xfff0a0);
      } else if (hz.type === 'lamp') {
        v.glow = this.img(0, 0, 'glow').setBlendMode(ADD).setTint(0xffd070).setScale((U * 1.5) / 128);
      }
      this.hazards.push(v);
      const span = hz.move ? Math.abs(hz.move.dy) : 0;
      this.ent(hz.y - 1 - span, hz.y + hz.h + 1 + span, base, ...v.flames, ...(v.glow ? [v.glow] : []), ...(v.arc ? [v.arc] : []));
    }
    // seals
    for (const s of c.seals) {
      const glow = this.img(s.x * U, -s.y * U, 'glow').setBlendMode(ADD).setTint(s.power === 'grow' ? 0xffc040 : 0x5a9aff).setScale((U * 3) / 128);
      const ring = this.img(s.x * U, -s.y * U, 'seal_ring');
      const o = this.img(s.x * U, -s.y * U, `seal_${s.power}`);
      this.seals.push({ o, ring, glow, power: s.power, always: !!s.always, dull: false });
      this.ent(s.y - 1.5, s.y + 1.5, o, ring, glow);
    }
    // motes
    const mk = `mote_${lvl.moteKind ?? 'sun'}`;
    for (const m of c.motes) {
      const glow = this.img(m.x * U, -m.y * U, 'glow').setBlendMode(ADD).setTint(lvl.moteKind === 'herb' ? 0x8aff8a : lvl.moteKind === 'lotus' ? 0xff9ad0 : 0xffc040).setScale((U * 1.3) / 128).setAlpha(0.6);
      const o = this.img(m.x * U, -m.y * U, mk);
      this.motes.push({ o, glow, x: m.x, y: m.y });
      this.ent(m.y - 1, m.y + 1, o, glow);
    }
    // enemies
    for (const e of c.enemies) {
      if (lvl.gada && isCombatant(e)) continue; // gada foes are painted by render/combat.ts
      const key = e.type === 'bird' ? 'crow0' : e.type === 'guard' ? 'guard0' : 'boulder';
      const o = this.img(e.x * U, -e.y * U, key);
      if (e.type === 'guard') o.setOrigin(0.5, (1.3 + 0.5) / 2.6);
      this.enemies.push({ o, i: e.i, type: e.type });
      const fall = e.type === 'boulder' ? (e.path?.[0] ?? 8) : 0;
      this.ent(e.y - 1.5 - fall, e.y + 1.5, o);
    }
    // in-world hint ribbons + decorations (boss-arena hints are shown under the boss bar instead)
    const arenaHints = bossHints(lvl);
    for (const t of lvl.tiles) {
      if (t.k === 'hint') {
        if (arenaHints.has(t)) continue;
        const ti = ribbonTex(this.scene, T, t.text);
        const o = this.img(t.x * U, -t.y * U, ti.key).setAlpha(0);
        this.hints.push({ o, x: t.x, y: t.y });
        this.ent(t.y - 3, t.y + 3, o);
      } else if (t.k === 'deco') {
        const d = decoTex(this.scene, T, t.kind);
        const sc = t.s ?? 1;
        const objs: Phaser.GameObjects.Components.Visible[] = [];
        if (d.glow) objs.push(this.img(t.x * U, -(t.y + 0.6 * sc) * U, 'glow').setBlendMode(ADD).setTint(d.glow).setScale((U * 2.6 * sc) / 128).setAlpha(0.55));
        objs.push(this.img(t.x * U, -t.y * U, d.key).setOrigin(d.ox, d.oy).setScale(sc));
        this.ent(t.y - 3 * sc, t.y + 3 * sc, ...objs);
      }
    }
    // rising doom
    if (lvl.rising) {
      const key = lvl.rising.kind === 'flood' ? 'doom_flood' : lvl.rising.kind === 'fire' ? 'doom_fire' : 'doom_dark';
      this.doomGlow = this.img(0, 0, 'glow_soft').setBlendMode(ADD).setTint(lvl.rising.kind === 'fire' ? 0xff6a20 : lvl.rising.kind === 'flood' ? 0x4a9ad8 : 0x6a4a9a).setAlpha(0.5);
      this.doom = this.scene.add.tileSprite(0, 0, VIEW_W * U, 40 * U, key).setOrigin(0, 0).setTileScale(U / 64);
      this.st.world.add(this.doom);
    }
    this.prevMotes = c.motes.map(() => false);
    this.prevBroken = c.blocks.map(() => false);
    this.prevPlatT = c.plats.map(() => 0);
  }

  /** Strikes: lane telegraph → bolt/projectile. */
  private strikeView(k: Strike): StrikeV {
    const ADD = Phaser.BlendModes.ADD;
    const band = this.img(0, 0, 'lane').setBlendMode(ADD).setOrigin(0.5, 0.5);
    const edgeL = this.img(0, 0, 'white').setBlendMode(ADD);
    const edgeR = this.img(0, 0, 'white').setBlendMode(ADD);
    const boss = this.c.level.boss?.kind ?? 'vajra';
    const key = k.human || boss === 'vajra' ? 'bolt0' : boss === 'lankini' ? 'proj_mace' : boss === 'indrajit' ? 'proj_arrow' : boss === 'serpent' ? 'proj_fang' : 'proj_claw';
    const proj = this.img(0, 0, key).setVisible(false);
    let label: Phaser.GameObjects.Text | null = null;
    if (k.src >= 0) {
      const a = this.opts.ambush[k.src];
      if (a) {
        label = this.scene.add
          .text(0, 0, `Indra's ambush by u/${a.by}`, { fontFamily: 'system-ui, sans-serif', fontSize: `${Math.round(this.U * 0.26)}px`, color: '#FFF1D0', fontStyle: 'bold', backgroundColor: 'rgba(90,16,24,0.85)', padding: { x: 8, y: 4 } })
          .setOrigin(0.5, 0);
        this.st.world.add(label);
      }
    }
    return { k, band, edgeL, edgeR, proj, label, seen: true, struck: false };
  }

  /** Called with the sim events of a step (render-side reactions). */
  onEvents(s: SimState, ev: readonly string[]) {
    const U = this.U;
    const ADD = true;
    if (ev.includes('mote')) {
      s.motes.forEach((got, i) => {
        if (got && !this.prevMotes[i]) {
          const m = this.motes[i];
          if (!m) return;
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            this.parts.emit({ key: 'p_spark', x: m.x * U, y: -m.y * U, vx: Math.cos(a) * U * 2.4, vy: Math.sin(a) * U * 2.4, drag: 4, life: 0.5, s0: U / 55, s1: 0, tint: 0xffd66a, add: ADD, spin: 6 });
          }
          this.opts.onMote?.(m.x * U, -m.y * U);
        }
      });
    }
    if (ev.includes('break')) {
      s.broken.forEach((b, i) => {
        if (b && !this.prevBroken[i]) {
          const bl = this.c.blocks[i];
          if (!bl) return;
          for (let k = 0; k < 16; k++) {
            this.parts.emit({
              key: k % 4 ? 'p_chunk' : 'p_spark',
              x: (bl.x + Math.random() * bl.w) * U,
              y: -(bl.y + Math.random() * bl.h) * U,
              vx: (Math.random() - 0.5) * U * 8,
              vy: -U * (2 + Math.random() * 5),
              g: U * 22,
              life: 0.9,
              s0: (U / 32) * (0.4 + Math.random() * 0.5),
              s1: 0.1,
              a0: 1,
              a1: 0.6,
              tint: k % 4 ? (bl.storm ? 0x3a4478 : 0x8a6a50) : 0xffd66a,
              add: k % 4 === 0,
              spin: (Math.random() - 0.5) * 12,
            });
          }
        }
      });
    }
    if (ev.includes('crumble')) {
      s.platT.forEach((t, i) => {
        if (t < 0 && (this.prevPlatT[i] ?? 0) > 0) {
          const p = this.c.plats[i];
          if (!p) return;
          const pp = platPos(p, s.tick);
          const cloudy = p.type === 'dissolve';
          for (let k = 0; k < 10; k++) {
            this.parts.emit({
              key: cloudy ? 'p_puff' : 'p_chunk',
              x: (pp.x + Math.random() * p.w) * U,
              y: -(pp.y - 0.2) * U,
              vx: (Math.random() - 0.5) * U * 2,
              vy: cloudy ? -U * 0.5 : U * 1,
              g: cloudy ? 0 : U * 20,
              drag: cloudy ? 2 : 0,
              life: cloudy ? 0.7 : 0.9,
              s0: cloudy ? U / 60 : (U / 32) * 0.5,
              s1: cloudy ? U / 35 : 0.1,
              a0: cloudy ? 0.8 : 1,
              a1: 0,
              tint: cloudy ? 0xffffff : 0x8a6a50,
              spin: (Math.random() - 0.5) * 8,
            });
          }
        }
      });
    }
    if (ev.includes('shrine') && s.shrine > this.prevShrine) {
      const sh = this.c.shrines[s.shrine];
      if (sh) {
        for (let k = 0; k < 18; k++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
          this.parts.emit({ key: k % 2 ? 'p_spark' : 'p_dot', x: sh.x * U, y: -(sh.y + 0.35) * U, vx: Math.cos(a) * U * 3, vy: Math.sin(a) * U * 3.5, drag: 2.5, g: -U, life: 0.9, s0: U / 45, s1: 0, tint: k % 3 ? 0xffb040 : 0xffffff, add: ADD, spin: 5 });
        }
      }
    }
    if (ev.includes('land') || ev.includes('bigLand')) {
      if (this.c.level.burnRoofs && s.ground >= 0 && !this.burned.has(s.ground)) this.burn(s.ground);
    }
    this.prevMotes = s.motes.slice();
    this.prevBroken = s.broken.slice();
    this.prevShrine = s.shrine;
    this.prevPlatT = s.platT.slice();
  }

  private burn(i: number) {
    const pv = this.plats.find((q) => q.i === i);
    if (!pv) return;
    this.burned.add(i);
    const n = Math.max(2, Math.round(pv.w / 0.6));
    for (let k = 0; k < n; k++) {
      const f = this.img(0, 0, 'flame0').setOrigin(0.5, 0.95).setScale(0.1);
      this.scene.tweens.add({ targets: f, scale: 0.7 + Math.random() * 0.3, duration: 300 + k * 60, ease: 'Back.Out' });
      pv.burn.push(f);
    }
    const ent = this.ents.find((e) => e.objs.includes(pv.o));
    ent?.objs.push(...pv.burn);
  }

  /** Called when the run restarts from a checkpoint (crumbled ledges return). */
  resetVisuals() {
    this.prevPlatT = this.c.plats.map(() => 0);
  }

  update(dt: number, s: SimState, tickF: number, hx: number, hy: number) {
    this.t += dt;
    const U = this.U;
    const cy = this.st.cy;
    const half = this.st.viewH / 2 + 2;
    const lo = cy - half;
    const hi = cy + half;
    const cx = this.st.cx;
    const xl = cx - VIEW_W;
    const xr = cx + VIEW_W;
    for (const e of this.ents) {
      const vis = e.y1 >= lo && e.y0 <= hi && e.x1 >= xl && e.x0 <= xr;
      for (const o of e.objs) o.setVisible(vis);
    }
    // platforms
    for (const pv of this.plats) {
      if (!pv.o.visible) continue;
      const p = this.c.plats[pv.i];
      if (!p) continue;
      const pos = platPos(p, tickF);
      const t = s.platT[pv.i] ?? 0;
      let ox = 0;
      let alpha = 1;
      if (t > 0) {
        const total = pv.type === 'crumble' ? 30 : 45;
        const k = 1 - t / total;
        ox = Math.sin(this.t * 60) * U * 0.04 * k * (this.opts.reducedMotion ? 0.3 : 1);
        alpha = pv.type === 'dissolve' ? 1 - k * 0.7 : 1;
      } else if (t < 0) {
        // broken: fades back in during the last 20 ticks before it returns
        alpha = -t < 20 ? 1 - -t / 20 : 0;
      }
      if (this.c.level.shimmer) alpha *= 0.55 + 0.45 * Math.abs(Math.sin(this.t * 0.9 + pv.i));
      if (pv.type === 'dissolve') ox += Math.sin(this.t * 2 + pv.i) * U * 0.02;
      pv.o.setPosition(pos.x * U + ox, -pos.y * U).setAlpha(alpha);
      if (pv.streak) {
        const vx = (pos.x - pv.lastX) / Math.max(dt, 1e-3);
        pv.lastX = pos.x;
        const sp = Math.min(1, Math.abs(vx) / 1.5);
        pv.streak
          .setPosition(pos.x * U + (vx > 0 ? -U * 0.2 : (p.w + 0.2) * U), -(pos.y - 0.15) * U)
          .setFlipX(vx < 0)
          .setAlpha(sp * 0.7 * alpha);
      }
      pv.burn.forEach((f, k) => {
        f.setPosition((pos.x + ((k + 0.5) / pv.burn.length) * p.w) * U, -pos.y * U).setTexture(`flame${Math.floor(this.t * 10 + k) % 4}`);
      });
    }
    // blocks
    for (const b of this.blocks) {
      if (b.gap) b.o.setAlpha(s.power === 'shrink' ? 0.55 : 0.95);
      else if (b.brittle) {
        b.o.setVisible(b.o.visible && !s.broken[b.i]);
        if (b.o.visible && Math.random() < dt * 1.5) {
          const bl = this.c.blocks[b.i];
          if (bl) this.parts.emit({ key: 'p_spark', x: (bl.x + Math.random() * bl.w) * U, y: -(bl.y + Math.random() * bl.h) * U, vy: -U * 0.5, life: 0.4, s0: U / 70, s1: 0, tint: 0xffd66a, add: true, spin: 8 });
        }
      }
    }
    // hazards
    for (const v of this.hazards) {
      if (!v.base.visible) continue;
      const hz = this.c.hazards[v.i];
      if (!hz) continue;
      const p = platPos(hz, tickF);
      const on = hazardOn(hz, Math.floor(tickF));
      const warn = hazardWarn(hz, Math.floor(tickF));
      v.base.setPosition(p.x * U, -(p.y + hz.h) * U);
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 14);
      if (hz.type === 'fire' || hz.type === 'ember') {
        v.flames.forEach((f, k) => {
          const fx = (p.x + ((k + 0.5) / v.flames.length) * hz.w) * U;
          f.setTexture(`flame${Math.floor(this.t * 12 + k * 1.7) % 4}`)
            .setPosition(fx, -(p.y + (hz.type === 'ember' ? hz.h * 0.5 : 0.1)) * U)
            .setScale((on ? 1 : 0.35) * (hz.type === 'ember' ? 0.6 : Math.min(1.3, hz.h * 1.1)) * (0.92 + Math.sin(this.t * 9 + k) * 0.08));
        });
        v.glow?.setPosition((p.x + hz.w / 2) * U, -(p.y + hz.h * 0.4) * U).setAlpha((on ? 0.55 : 0.15) + (warn ? pulse * 0.4 : 0));
      } else if (hz.type === 'lightning') {
        const vis = on;
        v.arc
          ?.setTexture(`bolt${Math.floor(this.t * 20) % 3}`)
          .setPosition((p.x + hz.w / 2) * U, -(p.y + hz.h * 0.75) * U)
          .setScale((hz.h * 0.5 * U) / (1.8 * RES.T * 0.6), (hz.w * U) / (10.4 * RES.T * 0.6))
          .setVisible(v.base.visible && vis);
        v.glow
          ?.setPosition((p.x + hz.w / 2) * U, -(p.y + hz.h * 0.75) * U)
          .setScale((U * (hz.w + 1)) / 128)
          .setAlpha(vis ? 0.7 : warn ? (this.opts.reducedMotion ? 0.35 : pulse * 0.6) : 0)
          .setTint(vis ? 0xfff0a0 : 0xff5040);
        v.base.setAlpha(1);
      } else if (hz.type === 'lamp') {
        v.base.setAlpha(on ? 0.9 + Math.sin(this.t * 3) * 0.1 : 0.15);
        v.glow?.setPosition((p.x + hz.w / 2) * U, -(p.y + hz.h) * U).setAlpha(on ? 0.6 : 0.1);
      } else if (hz.blink) {
        v.base.setAlpha(on ? 1 : warn ? 0.45 + pulse * 0.35 : 0.25);
      }
      if (hz.type === 'arrow' && hz.move) v.base.setFlipX(hz.move.dx < 0 && Math.floor(tickF / (hz.move.period / 2)) % 2 === 0);
    }
    // seals
    const flick = this.c.level.shakti === 'flicker';
    this.seals.forEach((sv, i) => {
      if (!sv.o.visible) return;
      const dull = !sv.always && (flick || !s.powersOn);
      if (dull !== sv.dull) {
        sv.dull = dull;
        sv.o.setTexture(`seal_${sv.power}${dull ? '_dull' : ''}`);
      }
      const cd = (s.sealCd[i] ?? 0) / 90;
      const bob = Math.sin(this.t * 2 + i) * U * 0.06;
      const seal = this.c.seals[i];
      if (!seal) return;
      sv.o.setY(-seal.y * U + bob).setRotation(dull ? 0.2 : this.t * 0.6).setScale(1 + cd * 0.25);
      sv.ring.setY(-seal.y * U + bob).setRotation(-this.t * 0.9).setAlpha(dull ? 0.25 : 0.9);
      sv.glow.setY(-seal.y * U + bob).setAlpha(dull ? 0 : 0.55 + Math.sin(this.t * 4) * 0.15 + cd * 0.4);
    });
    // motes
    this.motes.forEach((m, i) => {
      if (!m.o.visible) return;
      const got = !!s.motes[i];
      const bob = Math.sin(this.t * 2.6 + i * 1.3) * U * 0.08;
      m.o.setVisible(!got).setY(-m.y * U + bob).setRotation(Math.sin(this.t * 1.5 + i) * 0.25);
      m.glow.setVisible(!got).setY(-m.y * U + bob).setAlpha(0.45 + Math.sin(this.t * 4 + i) * 0.2);
      if (!got && Math.random() < dt * 0.8) this.parts.emit({ key: 'p_spark', x: m.x * U + (Math.random() - 0.5) * U * 0.5, y: -m.y * U + bob + (Math.random() - 0.5) * U * 0.5, life: 0.5, s0: 0, s1: U / 60, a0: 1, a1: 0, tint: 0xfff0b0, add: true });
    });
    // shrines
    this.shrines.forEach((sh, i) => {
      const lit = i <= s.shrine;
      if (lit && !sh.lit) {
        sh.lit = true;
        sh.flame.setAlpha(1).setScale(0.05);
        this.scene.tweens.add({ targets: sh.flame, scale: 0.5, duration: 350, ease: 'Back.Out' });
      }
      if (!sh.o.visible) return;
      if (sh.lit) {
        sh.flame.setTexture(`flame${Math.floor(this.t * 10 + i) % 4}`);
        sh.glow.setAlpha(0.55 + Math.sin(this.t * 7) * 0.1);
      }
    });
    // wind
    for (const w of this.winds) {
      if (!w.o.visible) continue;
      w.o.tilePositionX -= (Math.abs(w.fx) * 30 * dt * 64) / U;
      w.o.tilePositionY += (w.fy * 20 * dt * 64) / U;
    }
    // enemies
    for (const ev of this.enemies) {
      if (!ev.o.visible) continue;
      const e = this.c.enemies[ev.i];
      if (!e) continue;
      const p = enemyPos(e, tickF);
      if (ev.type === 'bird') {
        ev.o.setTexture(`crow${Math.floor(this.t * 9 + ev.i) % 3}`).setPosition(p.x * U, -p.y * U + Math.sin(this.t * 5) * U * 0.06).setFlipX((p.dirX ?? 1) < 0);
      } else if (ev.type === 'guard') {
        ev.o.setTexture(`guard${Math.floor(this.t * 4) % 2}`).setPosition(p.x * U, -p.y * U).setFlipX((p.dirX ?? 1) < 0);
        ev.o.setAlpha(s.power === 'shrink' ? 0.7 : 1);
      } else {
        ev.o.setPosition(p.x * U, -p.y * U).setRotation(this.t * 4).setVisible(ev.o.visible && p.active);
      }
    }
    // hints fade near the player
    for (const h of this.hints) {
      if (!h.o.visible) continue;
      const d = Math.abs(hy - h.y);
      // …and never cover Hanuman: fade out as he comes within ~120 css px of the ribbon
      const dx = Math.max(0, Math.abs(hx - h.x) - h.o.displayWidth / 2 / U);
      const near = Math.hypot(dx, Math.max(0, Math.abs(hy + 0.9 - h.y) - 0.35));
      const a = Math.max(0, Math.min(1, (4.5 - d) / 2)) * Math.max(0.12, Math.min(1, (near - 1) / 1.4));
      h.o.setAlpha(a).setY(-h.y * U + Math.sin(this.t * 1.5) * U * 0.04);
    }
    // goal
    this.updateGoal(s, dt);
    // doom
    if (this.doom && this.doomGlow) {
      const top = s.doomY;
      // journeys: the doom rises only up a climb's column
      const g = this.c.segs[s.seg];
      const here = this.c.legacy || (g !== undefined && g.k === 'climb');
      const ox = this.c.legacy || !g ? 0 : g.x0;
      this.doom.setPosition(ox * U, -top * U - U * 0.25).setVisible(here && top > lo - 2);
      this.doom.tilePositionX += dt * 30;
      this.doomGlow.setPosition((ox + 4.5) * U, -top * U).setScale((U * 14) / 128, (U * 3) / 128).setVisible(here && top > lo - 2);
    }
    this.updateStrikes(s, tickF);
    void hx;
  }

  private updateGoal(s: SimState, dt: number) {
    const U = this.U;
    const g = this.c.goal;
    const L = this.st.L;
    if (this.sun) {
      const total = this.c.segs[this.c.segs.length - 1]?.j1 ?? 1;
      const prog = this.c.legacy ? Math.max(0, Math.min(1, (this.st.cy - 6) / Math.max(1, g.y - 8))) : Math.max(0, Math.min(1, heroJ(this.c, s) / total));
      this.sunProg = prog;
      const sc = this.st.toScreen(g.x + g.w / 2, g.y + g.h * 0.75);
      const k = (L.ppu / RES.T) * (0.42 + 0.58 * Math.pow(prog, 1.4)) * (s.done ? 1.08 : 1);
      // park the face just below the HUD strip so the timer plaque never covers it
      const faceR = k * RES.T * 2.2;
      const parked = Math.max(L.H * 0.12 + faceR * 0.9, L.H * 0.2) - prog * L.H * 0.05;
      const y = Math.max(sc.y, parked);
      const x = sc.x - L.colX;
      const { glow, rays, face, halo } = this.sun;
      rays.setPosition(x, y).setScale(k).setRotation(rays.rotation + dt * 0.05);
      face.setPosition(x, y).setScale(k * (1 + Math.sin(this.t * 1.2) * 0.01));
      glow.setPosition(x, y).setScale((k * RES.T * 9) / 128).setAlpha(0.35 + prog * 0.55);
      halo.setPosition(x, y).setScale((k * RES.T * 22) / 128).setAlpha(0.15 + prog * 0.45);
    } else if (this.gate) {
      this.gate.glow.setAlpha(0.6 + Math.sin(this.t * 2) * 0.15).setScale((U * (6 + Math.sin(this.t * 2) * 0.3)) / 128);
    }
  }

  /** Screen position of the goal centre (for the finish cinematic). */
  goalCenter() {
    const g = this.c.goal;
    return { x: g.x + g.w / 2, y: g.y + g.h / 2 };
  }

  private updateStrikes(s: SimState, tickF: number) {
    const U = this.U;
    for (const v of this.strikes) v.seen = false;
    const top0 = this.st.cy + this.st.viewH / 2 + 1;
    const bot0 = this.st.cy - this.st.viewH / 2 - 1;
    for (const k of s.strikes) {
      if (k.src <= -10) continue; // duel-boss blows are drawn by render/combat.ts
      const top = k.y1 !== undefined ? k.y1 + 0.4 : top0;
      const bot = k.y0 !== undefined ? k.y0 : bot0;
      const midY = (top + bot) / 2;
      const hgt = top - bot;
      let v = this.strikes.find((q) => q.k.start === k.start && q.k.x0 === k.x0);
      if (!v) {
        v = this.strikeView(k);
        this.strikes.push(v);
      }
      v.seen = true;
      const t0 = k.start + k.telegraph;
      const tel = tickF < t0;
      const cx = (k.x0 + k.x1) / 2;
      const lw = k.x1 - k.x0;
      const prog = Math.max(0, Math.min(1, (tickF - k.start) / k.telegraph));
      const pulse = 0.5 + 0.5 * Math.sin(tickF * (0.25 + prog * 0.5));
      const bk = this.c.level.boss?.kind ?? 'vajra';
      const col = k.human ? 0xff3a2a : (LANE_TINT[bk] ?? 0xfff0b0);
      v.band
        .setPosition(cx * U, -midY * U)
        .setDisplaySize(lw * U * 1.2, hgt * U)
        .setTint(col)
        .setAlpha(tel ? 0.18 + 0.32 * prog * (this.opts.reducedMotion ? 0.7 : pulse) : 0.5);
      // human fire edge: flickering crimson & gold at ~8 Hz
      const fl = Math.floor(tickF / 4) % 2;
      for (const [e, x] of [[v.edgeL, k.x0], [v.edgeR, k.x1]] as const) {
        e.setVisible(k.human)
          .setPosition(x * U, -midY * U)
          .setDisplaySize(U * (0.06 + (this.opts.reducedMotion ? 0 : fl * 0.04)), hgt * U)
          .setTint(this.opts.reducedMotion ? 0xff5a30 : fl ? 0xff3a2a : 0xffc040)
          .setAlpha(0.9);
      }
      if (k.human && tel && Math.random() < 0.35) {
        this.parts.emit({ key: 'p_dot', x: (k.x0 + Math.random() * lw) * U, y: -(bot + Math.random() * hgt) * U, vy: -U * 1.5, life: 0.6, s0: U / 50, s1: 0, tint: Math.random() < 0.5 ? 0xff3a2a : 0xffc040, add: true });
      }
      if (v.label) v.label.setPosition(cx * U, -(top - 1.2) * U).setVisible(tel);
      if (!tel) {
        const sk = (tickF - t0) / k.dur;
        const boss = this.c.level.boss?.kind ?? 'vajra';
        if (k.human || boss === 'vajra') {
          v.proj
            .setVisible(true)
            .setTexture(`bolt${Math.floor(tickF / 2) % 3}`)
            .setPosition(cx * U, -midY * U)
            .setDisplaySize(lw * U * 1.1, hgt * U)
            .setAlpha(1 - sk * 0.5);
        } else {
          const fromBelow = boss === 'shadow';
          const yy = fromBelow ? bot + sk * hgt : top - sk * hgt;
          v.proj.setVisible(true).setPosition(cx * U, -yy * U).setScale(Math.min(1.6, lw / 1.2)).setFlipY(fromBelow).setAlpha(1);
          if (Math.random() < 0.6) this.parts.emit({ key: 'p_dot', x: cx * U, y: -yy * U, life: 0.3, s0: U / 30, s1: 0, tint: boss === 'indrajit' ? 0xfff0a0 : boss === 'shadow' ? 0x8a3aaa : 0xff6a3a, add: true });
        }
        if (!v.struck) {
          v.struck = true;
          for (let i = 0; i < 12; i++) {
            this.parts.emit({ key: 'p_spark', x: cx * U, y: -(bot + 1 + Math.random() * 4) * U, vx: (Math.random() - 0.5) * U * 6, vy: -U * Math.random() * 4, drag: 3, life: 0.5, s0: U / 40, s1: 0, tint: k.human ? 0xff6a3a : 0xfff0a0, add: true, spin: 9 });
          }
        }
      }
    }
    this.strikes = this.strikes.filter((v) => {
      if (v.seen) return true;
      v.band.destroy();
      v.edgeL.destroy();
      v.edgeR.destroy();
      v.proj.destroy();
      v.label?.destroy();
      return false;
    });
  }
}

