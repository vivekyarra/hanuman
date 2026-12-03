// "Set an Ambush": scroll the level and place up to 3 storm-cloud traps.
// Journeys scroll along the way (up a climb, along a run, down a dive); a trap is kept as
// {x: lane across the view, y: distance along the way}.
import * as Phaser from 'phaser';
import type { AmbushController, AmbushHooks, AmbushStart } from '../bridge';
import { compile, HUMAN_STRIKE, initState, journeyPoint, segAt, shrineMarks, trapAt, trapPoint, VIEW_H, VIEW_W, type Compiled, type SimState } from '../../shared/sim/engine';
import { Backdrop } from '../render/backdrop';
import { Chrome } from '../render/chrome';
import { Particles } from '../render/fx';
import { LevelView } from '../render/levelview';
import { FONT_DISPLAY, FONT_UI, INK } from '../render/paint';
import { Stage } from '../render/stage';
import { buttonTex } from '../render/textures';
import { KEYS, switchTo } from './registry';

const MAX_TRAPS = 3;

export class AmbushSession {
  readonly opts: AmbushStart;
  readonly hooks: AmbushHooks;
  readonly c: Compiled;
  readonly s: SimState;
  destroyed = false;
  scene: AmbushScene | null = null;
  constructor(opts: AmbushStart, hooks: AmbushHooks) {
    this.opts = opts;
    this.hooks = hooks;
    this.c = compile(opts.level);
    this.s = initState(this.c);
  }
  controller(): AmbushController {
    return {
      destroy: () => {
        if (this.destroyed) return;
        this.destroyed = true;
        const sc = this.scene;
        if (sc && sc.session === this) switchTo(sc.game, KEYS.backdrop, { theme: this.opts.level.theme });
      },
    };
  }
}

/** x, y: trap coordinates (lane, distance); wx, wy: where it is drawn in the world */
type Marker = { x: number; y: number; wx: number; wy: number; objs: Phaser.GameObjects.GameObject[]; cloud: Phaser.GameObjects.Image; band: Phaser.GameObjects.Image };

export class AmbushScene extends Phaser.Scene {
  session!: AmbushSession;
  private st!: Stage;
  private bd!: Backdrop;
  private lv!: LevelView;
  private parts!: Particles;
  private mine: Marker[] = [];
  private others: Marker[] = [];
  private cy = 8;
  private vel = 0;
  private drag: { id: number; y0: number; cy0: number; t0: number; moved: number; x0: number; lastY: number } | null = null;
  private btnSet!: Phaser.GameObjects.Container;
  private btnCancel!: Phaser.GameObjects.Container;
  private title!: Phaser.GameObjects.Text;
  private u = 1;
  private t = 0;
  private safe: Phaser.GameObjects.Image[] = [];

  constructor() {
    super({ key: KEYS.ambush });
  }

  init(data: { session: AmbushSession }) {
    this.session = data.session;
  }

  create() {
    const ses = this.session;
    ses.scene = this;
    const lvl = ses.c.level;
    this.mine = [];
    this.others = [];
    this.safe = [];
    this.t = 0;
    this.cy = Math.max(VIEW_H / 2, 8);
    this.st = new Stage(this);
    this.bd = new Backdrop(this, this.st.bg, lvl.theme, this.st.L);
    this.st.onLayout((L) => this.bd.layout(L));
    this.parts = new Particles(this, this.st.world, 40);
    this.lv = new LevelView(this, this.st, ses.c, this.parts, { reducedMotion: true, ambush: [] });
    const U = this.st.U;
    // safe zones around shrines (no traps within 3 wu of the way)
    for (const sh of ses.c.shrines) {
      const g = segAt(ses.c, sh.x, sh.y);
      const across = ses.c.legacy || g.k === 'climb' || g.k === 'dive';
      const o = across
        ? this.add.image((ses.c.legacy ? 0 : g.x0) * U + 4.5 * U, -sh.y * U, 'lane').setRotation(Math.PI / 2).setDisplaySize(6 * U, VIEW_W * U * 1.1)
        : this.add.image(sh.x * U, -(g.y0 + 3) * U, 'lane').setDisplaySize(6 * U, 8 * U);
      o.setTint(0xffd070).setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD);
      this.st.world.add(o);
      this.safe.push(o);
    }
    for (const a of ses.opts.existing) this.others.push(this.marker(a.x, a.y, `u/${a.by}`, true));
    const chrome = new Chrome(this, this.st, lvl.theme);
    this.title = this.add.text(0, 0, '', { fontFamily: FONT_DISPLAY, color: '#FFF3D6', stroke: INK, strokeThickness: 5, align: 'center' }).setOrigin(0.5, 0);
    this.btnSet = this.button('Set ambush', '#8A1420', () => this.done());
    this.btnCancel = this.button('Cancel', '#3A2414', () => ses.hooks.onCancel());
    this.st.ui.add([this.title, this.btnSet, this.btnCancel]);
    chrome.raise(this.st);
    this.st.onLayout(() => this.layout());
    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('wheel', this.onWheel, this);
    this.game.canvas.style.touchAction = 'none';
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', this.onDown, this);
      this.input.off('pointermove', this.onMove, this);
      this.input.off('pointerup', this.onUp, this);
      this.input.off('wheel', this.onWheel, this);
      if (this.session.scene === this) this.session.scene = null;
    });
  }

  private button(label: string, col: string, fn: () => void) {
    const img = this.add.image(0, 0, buttonTex(this, `btn_${col}`, 360, 84, col));
    const txt = this.add.text(0, -2, label, { fontFamily: FONT_DISPLAY, color: '#FFF3D6', fontSize: '20px', stroke: INK, strokeThickness: 3 }).setOrigin(0.5);
    const c = this.add.container(0, 0, [img, txt]);
    c.setData('fn', fn);
    return c;
  }

  private layout() {
    const L = this.st.L;
    const u = Math.max(0.7, Math.min(L.colW / 390, L.H / 700, 2.6));
    this.u = u;
    this.title.setPosition(L.colX + L.colW / 2, 14 * u).setFontSize(Math.round(16 * u)).setWordWrapWidth(L.colW - 30 * u);
    const bw = (L.colW - 48 * u) / 2;
    this.btnSet.setPosition(L.colX + L.colW / 2 + bw / 2 + 6 * u, L.H - 40 * u);
    this.btnCancel.setPosition(L.colX + L.colW / 2 - bw / 2 - 6 * u, L.H - 40 * u);
    for (const b of [this.btnSet, this.btnCancel]) {
      const [img, txt] = b.list;
      if (img instanceof Phaser.GameObjects.Image) img.setDisplaySize(bw, 52 * u);
      if (txt instanceof Phaser.GameObjects.Text) txt.setFontSize(Math.round(19 * u));
    }
  }

  private marker(x: number, y: number, label: string, faded: boolean): Marker {
    const U = this.st.U;
    const tx = x;
    const ty = y;
    ({ x, y } = trapPoint(this.session.c, { x, y }));
    const band = this.add.image(x * U, -y * U, 'lane').setDisplaySize(HUMAN_STRIKE.width * U * 1.3, 5 * U).setTint(0xff3a2a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(faded ? 0.12 : 0.3);
    const cloud = this.add.image(x * U, -y * U, 'trapcloud').setAlpha(faded ? 0.45 : 1);
    const txt = this.add
      .text(x * U, -(y - 0.75) * U, label, { fontFamily: FONT_UI, fontStyle: 'bold', fontSize: `${Math.round(U * 0.24)}px`, color: '#FFF3D6', backgroundColor: 'rgba(43,26,18,0.75)', padding: { x: 6, y: 2 } })
      .setOrigin(0.5, 0)
      .setAlpha(faded ? 0.6 : 1);
    this.st.world.add([band, cloud, txt]);
    if (!faded) {
      cloud.setScale(0.2);
      this.tweens.add({ targets: cloud, scale: 1, duration: 300, ease: 'Back.Out' });
    }
    return { x: tx, y: ty, wx: x, wy: y, objs: [band, cloud, txt], cloud, band };
  }

  private why(x: number, y: number): string | null {
    const c = this.session.c;
    if (y < 6) return 'Too close to the start';
    if (y > c.level.height - 1) return 'Too close to the goal';
    if (x < 0 || x > VIEW_W) return 'Outside the path';
    if (shrineMarks(c).some((sy) => Math.abs(sy - y) < 3)) return 'Shrines are protected';
    if (this.mine.length >= MAX_TRAPS) return `Only ${MAX_TRAPS} traps`;
    return null;
  }

  private onDown(p: Phaser.Input.Pointer) {
    this.drag = { id: p.id, y0: p.y, cy0: this.cy, t0: performance.now(), moved: 0, x0: p.x, lastY: p.y };
    this.vel = 0;
  }

  private onMove(p: Phaser.Input.Pointer) {
    const d = this.drag;
    if (!d || d.id !== p.id || !p.isDown) return;
    d.moved = Math.max(d.moved, Math.hypot(p.x - d.x0, p.y - d.y0));
    const k = this.st.L.ppu;
    this.cy = this.clampCy(d.cy0 + (p.y - d.y0) / k);
    this.vel = (p.y - d.lastY) / k / (1 / 60);
    d.lastY = p.y;
  }

  private onUp(p: Phaser.Input.Pointer) {
    const d = this.drag;
    this.drag = null;
    if (!d || d.id !== p.id) return;
    if (d.moved > 10 * this.u) return;
    // a tap: buttons first
    for (const b of [this.btnSet, this.btnCancel]) {
      const img = b.list[0];
      if (img instanceof Phaser.GameObjects.Image && Math.abs(p.x - b.x) < img.displayWidth / 2 && Math.abs(p.y - b.y) < img.displayHeight / 2 + 4) {
        const fn: unknown = b.getData('fn');
        if (typeof fn === 'function') fn();
        return;
      }
    }
    if (p.y < 60 * this.u) return;
    const w = this.st.toWorld(p.x, p.y);
    const hit = this.mine.findIndex((m) => Math.hypot(m.wx - w.x, m.wy - w.y) < 0.9);
    if (hit >= 0) {
      const m = this.mine[hit];
      m?.objs.forEach((o) => o.destroy());
      this.mine.splice(hit, 1);
      return;
    }
    const t = trapAt(this.session.c, w.x, w.y);
    if (!this.session.c.legacy && (w.x < this.st.cx - VIEW_W / 2 || w.x > this.st.cx + VIEW_W / 2)) return;
    const why = this.why(t.x, t.y);
    if (why) {
      this.flashWhy(why, p.x, p.y);
      return;
    }
    const x = Math.max(HUMAN_STRIKE.width / 2, Math.min(VIEW_W - HUMAN_STRIKE.width / 2, t.x));
    this.mine.push(this.marker(Math.round(x * 10) / 10, Math.round(t.y * 10) / 10, `Trap ${this.mine.length + 1}`, false));
  }

  private onWheel(_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) {
    this.cy = this.clampCy(this.cy - dy / this.st.L.ppu);
  }

  private flashWhy(text: string, x: number, y: number) {
    const t = this.add.text(x, y - 20 * this.u, text, { fontFamily: FONT_UI, fontStyle: 'bold', fontSize: `${Math.round(15 * this.u)}px`, color: '#FFE2A8', stroke: INK, strokeThickness: 4 }).setOrigin(0.5);
    this.st.ui.add(t);
    this.tweens.add({ targets: t, y: y - 50 * this.u, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  private clampCy(v: number) {
    const h = this.session.c.level.height;
    if (!this.session.c.legacy) return Math.max(0, Math.min(h, v));
    const half = this.st.viewH / 2;
    return Math.max(half - 1, Math.min(h + 3 - half, v));
  }

  /** The view centre for a scroll position (journeys: a distance along the way). */
  private view(j: number) {
    const c = this.session.c;
    if (c.legacy) return { cx: VIEW_W / 2, cy: j };
    const p = journeyPoint(c, j, VIEW_W / 2);
    const g = p.seg;
    if (g.k === 'climb' || g.k === 'dive') return { cx: g.x0 + VIEW_W / 2, cy: p.y };
    return { cx: p.x, cy: g.y0 + 4 };
  }

  private done() {
    this.session.hooks.onDone(this.mine.map((m) => ({ x: m.x, y: m.y })));
  }

  override update(_t: number, delta: number) {
    if (this.session.destroyed) return;
    const dt = Math.min(0.1, delta / 1000);
    this.t += dt;
    if (!this.drag && Math.abs(this.vel) > 0.05) {
      this.cy = this.clampCy(this.cy + this.vel * dt);
      this.vel *= Math.pow(0.03, dt);
    }
    const v = this.view(this.cy);
    const k = this.session.c.legacy ? 1 : Math.min(1, dt * 10);
    this.st.cx += (v.cx - this.st.cx) * k;
    this.st.cy += (v.cy - this.st.cy) * k;
    this.st.apply();
    const s = this.session.s;
    s.tick = Math.floor(this.t * 60);
    const lvl = this.session.c.level;
    this.bd.update(this.st.cy, this.st.L.ppu, lvl.theme === 'sky' ? this.lv.sunProg : this.cy / lvl.height, dt);
    this.lv.update(dt, s, this.t * 60, this.st.cx, this.st.cy);
    for (const m of this.mine) {
      m.cloud.setY(-m.wy * this.st.U + Math.sin(this.t * 3 + m.x) * this.st.U * 0.05);
      m.band.setAlpha(0.22 + Math.sin(this.t * 5) * 0.08);
    }
    this.parts.update(dt);
    const txt = `${this.session.opts.role}: tap to place traps (${this.mine.length}/${MAX_TRAPS})\nDrag to scroll`;
    if (this.title.text !== txt) this.title.setText(txt);
  }
}
