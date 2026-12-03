// Arena grounds (gada days): the flat fighting floor, its ceiling and right-hand gate, the stair
// that slides out of the wall when the fight is won, and the "Fight!" / "Victory!" beats.
// The sim builds the geometry (engine.ts addArena); levelview skips it and this paints it.
import Phaser from 'phaser';
import { ARENA, VIEW_W, type Arena, type Compiled, type SimState } from '../../shared/sim/engine';
import type { Theme } from '../../shared/types';
import { addTex, FONT_DISPLAY, ink, INK, makeCanvas, ornamentBand, rng, type Ctx } from './paint';
import { RES } from './res';
import type { Stage } from './stage';
import type { Bits } from './bits';

type Pal = { top: string; face: string; dark: string; trim: string; joint: string; gate: string; orn: boolean };

/** A palette per land: snowy terrace, sea-cliff stone, Lanka's gilded street, a forest clearing. */
const PALS: Record<Theme, Pal> = {
  himalaya: { top: '#E6EDF4', face: '#7C8696', dark: '#454C5C', trim: '#C9D4E0', joint: '#5E6676', gate: '#6A5A48', orn: false },
  rock: { top: '#C2AC90', face: '#6E5E4E', dark: '#3E342A', trim: '#D8C4A6', joint: '#544638', gate: '#5A4636', orn: false },
  ocean: { top: '#E4D3A6', face: '#8C7A5A', dark: '#4E4430', trim: '#F2E4BE', joint: '#6E5E42', gate: '#5A4836', orn: false },
  shore: { top: '#E4D3A6', face: '#8C7A5A', dark: '#4E4430', trim: '#F2E4BE', joint: '#6E5E42', gate: '#5A4836', orn: false },
  lanka: { top: '#E7BC62', face: '#8A3A28', dark: '#4E1C16', trim: '#F6D98A', joint: '#6A2A1E', gate: '#3A2A22', orn: true },
  forest: { top: '#86A651', face: '#6A4A2E', dark: '#3A2818', trim: '#B4CF78', joint: '#4E3620', gate: '#4A3422', orn: false },
  sky: { top: '#F4F0E6', face: '#9AA6B8', dark: '#5A6478', trim: '#FFFFFF', joint: '#7A869A', gate: '#6A5A48', orn: false },
  wind: { top: '#F4F0E6', face: '#9AA6B8', dark: '#5A6478', trim: '#FFFFFF', joint: '#7A869A', gate: '#6A5A48', orn: false },
  storm: { top: '#C8CEDA', face: '#5E6680', dark: '#2E3448', trim: '#E0E6F0', joint: '#454C64', gate: '#3A3440', orn: false },
};

const FLOOR_D = 1.1; // floor slab depth (wu)

/** Ashlar courses: a slab of dressed stone with a lit top and dark joints. */
const slab = (g: Ctx, T: number, w: number, h: number, p: Pal, seed: number, topH: number) => {
  const r = rng(seed);
  const W = w * T;
  const H = h * T;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, p.face);
  gr.addColorStop(1, p.dark);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // courses
  const ch = 0.36 * T;
  g.strokeStyle = p.joint;
  g.lineWidth = Math.max(1, T * 0.025);
  for (let y = topH * T, row = 0; y < H; y += ch, row++) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
    let x = ((row % 2) * 0.5 + r() * 0.3) * T;
    while (x < W) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, Math.min(H, y + ch));
      g.stroke();
      // a lit edge on each stone
      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.fillRect(x + 1, y + 1, (0.5 + r() * 0.5) * T, Math.max(1, T * 0.03));
      x += (0.7 + r() * 0.6) * T;
    }
  }
  // the walking surface
  const tg = g.createLinearGradient(0, 0, 0, topH * T);
  tg.addColorStop(0, p.trim);
  tg.addColorStop(1, p.top);
  g.fillStyle = tg;
  g.fillRect(0, 0, W, topH * T);
  for (let x = (0.4 + r() * 0.4) * T; x < W; x += (0.9 + r() * 0.5) * T) {
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(x, 0, Math.max(1, T * 0.02), topH * T);
  }
  g.beginPath();
  g.rect(0, 0, W, H);
  ink(g, Math.max(2, T * 0.05));
  g.beginPath();
  g.moveTo(0, topH * T);
  g.lineTo(W, topH * T);
  ink(g, Math.max(1, T * 0.03));
};

const ensureArenaTextures = (scene: Phaser.Scene, theme: Theme, hs: number[]) => {
  const p = PALS[theme] ?? PALS.rock;
  const T = RES.T;
  const k = (n: string) => `cb_ar_${n}_${theme}`;
  if (!scene.textures.exists(k('floor'))) {
    const { c, g } = makeCanvas(VIEW_W * T, FLOOR_D * T);
    slab(g, T, VIEW_W, FLOOR_D, p, 7, 0.2);
    if (p.orn) ornamentBand(g, 0, 0.62 * T, VIEW_W * T, 0.26 * T, '#7A1E24', '#E8A317', '#F3E3C3', Math.max(1, T * 0.03));
    addTex(scene, k('floor'), c);
  }
  const gx = VIEW_W - ARENA.gateW;
  if (!scene.textures.exists(k('ceil'))) {
    const { c, g } = makeCanvas(gx * T, 0.75 * T);
    slab(g, T, gx, 0.5, p, 11, 0.12);
    // a hanging fringe of carved teeth under the lintel
    g.fillStyle = p.dark;
    for (let x = 0.15 * T; x < gx * T; x += 0.34 * T) {
      g.beginPath();
      g.moveTo(x - 0.1 * T, 0.5 * T);
      g.lineTo(x, 0.7 * T);
      g.lineTo(x + 0.1 * T, 0.5 * T);
      g.closePath();
      g.fill();
      ink(g, Math.max(1, T * 0.02));
    }
    if (p.orn) ornamentBand(g, 0, 0.18 * T, gx * T, 0.22 * T, '#7A1E24', '#E8A317', '#F3E3C3', Math.max(1, T * 0.03));
    addTex(scene, k('ceil'), c);
  }
  if (!scene.textures.exists(k('hatch'))) {
    // the way out above: a barred hatch of timber and iron
    const W = ARENA.gateW * T;
    const { c, g } = makeCanvas(W, 0.5 * T);
    g.fillStyle = p.gate;
    g.fillRect(0, 0, W, 0.5 * T);
    for (let x = 0.12 * T; x < W; x += 0.3 * T) {
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x, 0, Math.max(1, T * 0.04), 0.5 * T);
    }
    for (const y of [0.12, 0.36]) {
      g.fillStyle = '#8A8F9A';
      g.fillRect(0, y * T, W, 0.06 * T);
    }
    g.beginPath();
    g.rect(0, 0, W, 0.5 * T);
    ink(g, Math.max(2, T * 0.05));
    addTex(scene, k('hatch'), c);
  }
  for (const h of hs) {
    const key = `${k('door')}_${h}`;
    if (scene.textures.exists(key)) continue;
    // the right-hand portal: a carved arch, its doors shut until the fight is won
    const W = 0.9 * T;
    const H = h * T;
    const { c, g } = makeCanvas(W, H);
    slab(g, T, 0.9, h, p, 13, 0.05);
    g.fillStyle = p.gate;
    g.beginPath();
    g.moveTo(0.18 * T, H);
    g.lineTo(0.18 * T, H * 0.35);
    g.quadraticCurveTo(0.5 * T, H * 0.22, 0.9 * T, H * 0.35);
    g.lineTo(0.9 * T, H);
    g.closePath();
    g.fill();
    ink(g, Math.max(2, T * 0.04));
    for (let y = H * 0.42; y < H; y += 0.5 * T) {
      g.fillStyle = '#8A8F9A';
      g.fillRect(0.2 * T, y, 0.7 * T, 0.05 * T);
    }
    addTex(scene, key, c);
  }
  if (!scene.textures.exists(k('stair'))) {
    const W = ARENA.stairW * T;
    const { c, g } = makeCanvas(W, 0.55 * T);
    slab(g, T, ARENA.stairW, 0.55, p, 17, 0.14);
    addTex(scene, k('stair'), c);
  }
  if (!scene.textures.exists(k('pillar'))) {
    const { c, g } = makeCanvas(0.5 * T, 2 * T);
    slab(g, T, 0.5, 2, p, 19, 0.05);
    addTex(scene, k('pillar'), c);
  }
};

type ArenaV = {
  a: Arena;
  floor: Phaser.GameObjects.Image;
  ceil: Phaser.GameObjects.Image;
  hatch: Phaser.GameObjects.Image;
  door: Phaser.GameObjects.Image;
  pillar: Phaser.GameObjects.Image;
  back: Phaser.GameObjects.Image;
  stairs: { o: Phaser.GameObjects.Image; y: number; x: number }[];
  /** 0 shut → 1 open (animated) */
  open: number;
  all: Phaser.GameObjects.Image[];
};

export type ArenaHooks = {
  shake(px: number): void;
  sfx(name: 'thunder' | 'medal' | 'crumble' | 'tap' | 'break'): void;
  reducedMotion: boolean;
};

export class ArenaView {
  private views: ArenaV[] = [];
  private banner: Phaser.GameObjects.Text;
  private bannerT = 0;
  private bannerDur = 1;
  private stepT = 0;
  private bob = 0;

  constructor(
    scene: Phaser.Scene,
    private st: Stage,
    private c: Compiled,
    private bits: Bits,
    private hooks: ArenaHooks,
  ) {
    const theme = c.level.theme;
    ensureArenaTextures(scene, theme, [...new Set(c.arenas.map((a) => a.h))]);
    const U = st.U;
    const k = (n: string) => `cb_ar_${n}_${theme}`;
    const s = (img: Phaser.GameObjects.Image, wWu: number, hWu: number) => img.setDisplaySize(wWu * U, hWu * U);
    for (const a of c.arenas) {
      // journeys place fights anywhere along the way: everything is drawn from the arena's left edge
      const ox = a.x0;
      const gx = ox + VIEW_W - ARENA.gateW;
      // a dim back wall frames the ground as a walled court (open ground: a fainter one)
      const back = scene.add.image(ox * U, -(a.y + a.h) * U, 'white').setOrigin(0, 0).setTint(0x000000).setAlpha(a.side ? 0.08 : 0.16);
      s(back, VIEW_W, a.h);
      const floor = s(scene.add.image(ox * U, -a.y * U, k('floor')).setOrigin(0, 0), VIEW_W, FLOOR_D);
      const ceil = s(scene.add.image(ox * U, -(a.y + a.h + 0.5) * U, k('ceil')).setOrigin(0, 0), gx - ox, 0.75);
      const hatch = s(scene.add.image(gx * U, -(a.y + a.h + 0.5) * U, k('hatch')).setOrigin(0, 0), ARENA.gateW, 0.5);
      const door = s(scene.add.image((ox + VIEW_W) * U, -a.y * U, `${k('door')}_${a.h}`).setOrigin(1, 1), 0.9, a.h);
      const pillar = s(scene.add.image(ox * U, -a.y * U, k('pillar')).setOrigin(0, 1), 0.5, a.h);
      // open ground has no roof, gate or stair: only the floor, the pillar and the door it leaves by
      const stairs = a.stairs.map((i) => {
        const pl = c.plats[i]!;
        const o = s(scene.add.image(pl.x * U, -pl.y * U, k('stair')).setOrigin(0, 0), ARENA.stairW, 0.55);
        return { o, y: pl.y, x: pl.x };
      });
      // the landing above the open hatch: a plank laid across once the fight is won
      const top = c.plats.find((p) => p.ar === a.i && p.part === 'top');
      if (top) stairs.push({ o: s(scene.add.image(top.x * U, -top.y * U, k('stair')).setOrigin(0, 0), top.w, 0.3), y: top.y, x: top.x });
      if (a.side) for (const o of [ceil, hatch]) o.setAlpha(0);
      const all = [back, pillar, floor, ...stairs.map((q) => q.o), door, ...(a.side ? [] : [ceil, hatch])];
      if (a.side) {
        ceil.setVisible(false);
        hatch.setVisible(false);
      }
      for (const o of all) st.world.add(o);
      // behind everything that moves
      for (const o of [...all].reverse()) st.world.sendToBack(o);
      this.views.push({ a, floor, ceil, hatch, door, pillar, back, stairs, open: 0, all });
    }
    this.banner = scene.add.text(0, 0, '', { fontFamily: FONT_DISPLAY, color: '#FFE2A0', fontSize: '40px', stroke: INK, strokeThickness: 8 }).setOrigin(0.5).setAlpha(0);
    st.ui.add(this.banner);
  }

  /** Visual-only bob (wu) for Hanuman's walk out of a won arena: a trotting gait. */
  walkBob() {
    return this.bob;
  }

  onEvents(s: SimState, ev: readonly string[]) {
    const U = this.st.U;
    if (ev.includes('arenaEnter')) {
      const a = this.c.arenas[s.arena];
      const boss = !!a?.boss;
      this.show(boss ? 'Stand and fight!' : 'Fight!', '#FFD27A', 1.1);
      this.hooks.sfx('thunder');
      this.hooks.shake(6);
      if (a) {
        for (let i = 0; i < 18; i++) {
          const x = a.x0 + (i + 0.5) * (VIEW_W / 18);
          this.bits.emit({ key: 'p_puff', x: x * U, y: -a.y * U, vx: (Math.random() - 0.5) * U, vy: -U * (0.5 + Math.random()), drag: 3, life: 0.7, s0: U / 100, s1: U / 45, a0: 0.7, a1: 0, tint: 0xc8b8a0 });
        }
      }
    }
    if (ev.includes('arenaClear')) {
      this.show('Victory!', '#FFE07A', 1.4);
      this.hooks.sfx('medal');
      // the gate bursts open: dust off the hatch, sparks off the doors
      const ai = this.c.arenas.findIndex((a) => s.arenaClear[a.i] && this.views[a.i]!.open === 0);
      const a = this.c.arenas[ai];
      if (a) {
        this.hooks.sfx('crumble');
        const gx = a.x0 + VIEW_W - ARENA.gateW;
        for (let i = 0; i < 26; i++) {
          this.bits.emit({
            key: i % 3 ? 'p_chunk' : 'p_puff',
            x: (gx + Math.random() * ARENA.gateW) * U,
            y: -(a.y + a.h + Math.random() * 0.5) * U,
            vx: (Math.random() - 0.3) * U * 3,
            vy: -U * (1 + Math.random() * 3),
            g: i % 3 ? U * 18 : 0,
            drag: i % 3 ? 0 : 2,
            life: 0.9,
            s0: i % 3 ? U / 70 : U / 60,
            s1: i % 3 ? U / 120 : U / 30,
            a0: 0.9,
            a1: 0,
            tint: 0xb0a090,
            spin: (Math.random() - 0.5) * 10,
          });
        }
      }
    }
    if (ev.includes('walkStart')) this.stepT = 0;
  }

  private show(text: string, color: string, dur: number) {
    this.banner.setText(text).setColor(color);
    this.bannerT = dur;
    this.bannerDur = dur;
  }

  update(dt: number, s: SimState, hx: number, hy: number) {
    const U = this.st.U;
    const L = this.st.L;
    const rm = this.hooks.reducedMotion;
    for (const v of this.views) {
      const want = s.arenaClear[v.a.i] ? 1 : 0;
      v.open = rm ? want : v.open + Math.sign(want - v.open) * Math.min(Math.abs(want - v.open), dt * 1.6);
      const o = v.open;
      const e = o * o * (3 - 2 * o);
      // hatch slides aside, the doors swing open (fade + squash), the stair slides out of the wall
      v.hatch.setX((v.a.x0 + VIEW_W - ARENA.gateW + e * ARENA.gateW * 0.9) * U).setAlpha(v.a.side ? 0 : 1 - e * 0.85);
      v.door.setAlpha(1 - e * 0.75);
      for (const q of v.stairs) q.o.setX((q.x + (1 - e) * (ARENA.stairW + 0.2)) * U).setAlpha(e);
      const vis = Math.abs(v.a.y + v.a.h / 2 - hy) < 22 && hx > v.a.x0 - 14 && hx < v.a.x0 + VIEW_W + 14;
      for (const img of v.all) img.setVisible(vis);
    }
    // the walk out: a trotting bob and dust at his feet
    // (any automatic walk: out of a fight, off a summit, away from a landing)
    const walking = s.walking && s.exitT === 0 && s.grounded;
    if (walking && !rm) {
      this.stepT += dt;
      this.bob = Math.abs(Math.sin(this.stepT * 13)) * 0.12;
      if (Math.floor((this.stepT - dt) * 13 / Math.PI) !== Math.floor((this.stepT * 13) / Math.PI)) {
        this.hooks.sfx('tap');
        for (let i = 0; i < 3; i++) this.bits.emit({ key: 'p_puff', x: (hx - 0.2) * U, y: -hy * U, vx: -U * (0.5 + Math.random()), vy: -U * 0.4 * Math.random(), drag: 3, life: 0.45, s0: U / 120, s1: U / 60, a0: 0.75, a1: 0, tint: 0xc8b8a0 });
      }
    } else this.bob = Math.max(0, this.bob - dt);
    // banner pop
    if (this.bannerT > 0) {
      this.bannerT = Math.max(0, this.bannerT - dt);
      const t = 1 - this.bannerT / this.bannerDur;
      const u = Math.max(0.7, Math.min(L.colW / 390, L.H / 700, 2.6));
      const pop = t < 0.15 ? 0.6 + (t / 0.15) * 0.5 : t < 0.25 ? 1.1 - ((t - 0.15) / 0.1) * 0.1 : 1;
      this.banner
        .setPosition(L.colX + L.colW / 2, L.H * 0.36)
        .setFontSize(Math.round(40 * u))
        .setScale(rm ? 1 : pop)
        .setAlpha(t > 0.75 ? (1 - t) / 0.25 : 1);
    } else this.banner.setAlpha(0);
  }
}
