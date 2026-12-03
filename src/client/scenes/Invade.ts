// Invader view (spec 7.6): the same painted level, the live climber shown with a
// saffron glow and name, tap to strike a lane (1.5 s cooldown, max 2 active).
import * as Phaser from 'phaser';
import { audio } from '../audio/synth';
import type { InvadeController, InvadeHooks, InvadeStart } from '../bridge';
import { compile, HUMAN_STRIKE, initState, segAt, VIEW_W, type Compiled, type SimState } from '../../shared/sim/engine';
import { Backdrop } from '../render/backdrop';
import { Chrome } from '../render/chrome';
import { Particles } from '../render/fx';
import { HeroView } from '../render/hero';
import { LevelView } from '../render/levelview';
import { FONT_DISPLAY, FONT_UI, INK, VERM } from '../render/paint';
import { Stage } from '../render/stage';
import { panelTex } from '../render/textures';
import { heroFormFor } from './Climb';
import { KEYS, switchTo } from './registry';

const COOLDOWN = 1.5;

export class InvadeSession {
  readonly opts: InvadeStart;
  readonly hooks: InvadeHooks;
  readonly c: Compiled;
  readonly s: SimState;
  samples: { x: number; y: number; tick: number; falls: number; at: number }[] = [];
  ended: { reason: 'finished' | 'left'; falls: number } | null = null;
  destroyed = false;
  scene: InvadeScene | null = null;

  constructor(opts: InvadeStart, hooks: InvadeHooks) {
    this.opts = opts;
    this.hooks = hooks;
    this.c = compile(opts.level);
    this.s = initState(this.c);
  }

  controller(): InvadeController {
    return {
      pushPos: (x, y, tick, falls) => {
        if ([x, y, tick, falls].every(Number.isFinite)) this.samples.push({ x, y, tick, falls, at: performance.now() });
        if (this.samples.length > 8) this.samples.shift();
      },
      end: (reason, falls) => {
        this.ended = { reason, falls };
      },
      destroy: () => {
        if (this.destroyed) return;
        this.destroyed = true;
        const sc = this.scene;
        if (sc && sc.session === this) switchTo(sc.game, KEYS.backdrop, { theme: this.opts.level.theme });
      },
    };
  }
}

export class InvadeScene extends Phaser.Scene {
  session!: InvadeSession;
  private st!: Stage;
  private bd!: Backdrop;
  private lv!: LevelView;
  private hero!: HeroView;
  private parts!: Particles;
  private tag!: Phaser.GameObjects.Container;
  private ring!: Phaser.GameObjects.Graphics;
  private ringIcon!: Phaser.GameObjects.Image;
  private bar!: Phaser.GameObjects.Container;
  private closeBtn!: Phaser.GameObjects.Image;
  private fallsTxt!: Phaser.GameObjects.Text;
  private endPanel: Phaser.GameObjects.Container | null = null;
  private disp = { x: 4.5, y: 0, fx: 4.5, fy: 0, t: 1 };
  private cool = 0;
  private t = 0;
  private lastVy = 0;
  private u = 1;
  private shake = 0;

  constructor() {
    super({ key: KEYS.invade });
  }

  init(data: { session: InvadeSession }) {
    this.session = data.session;
  }

  create() {
    const ses = this.session;
    ses.scene = this;
    const lvl = ses.c.level;
    this.t = 0;
    this.cool = 0;
    this.endPanel = null;
    this.disp = { x: lvl.start.x, y: lvl.start.y, fx: lvl.start.x, fy: lvl.start.y, t: 1 };
    this.st = new Stage(this);
    this.bd = new Backdrop(this, this.st.bg, lvl.theme, this.st.L);
    this.bd.reducedMotion = ses.opts.reducedMotion;
    this.st.onLayout((L) => this.bd.layout(L));
    this.parts = new Particles(this, this.st.world, 80);
    this.lv = new LevelView(this, this.st, ses.c, this.parts, { reducedMotion: ses.opts.reducedMotion, ambush: [] });
    this.hero = new HeroView(this, this.st.world, this.st.U, heroFormFor(lvl), false, this.parts);
    this.hero.setSaffronGlow(0.75);
    this.parts.toTop(this.st.world);
    const chrome = new Chrome(this, this.st, lvl.theme);
    // climber name tag (world space)
    const nm = this.add.text(0, 0, `🐒 u/${ses.opts.climber}`, { fontFamily: FONT_UI, fontStyle: 'bold', fontSize: `${Math.round(this.st.U * 0.28)}px`, color: '#FFF3D6' }).setOrigin(0.5);
    const pill = this.add.image(0, 0, 'white').setTint(0x2b1a12).setAlpha(0.85).setDisplaySize(nm.width + 18, nm.height + 8);
    this.tag = this.add.container(0, 0, [pill, nm]);
    this.st.world.add(this.tag);
    // UI: top bar + cooldown ring
    this.ring = this.add.graphics();
    this.ringIcon = this.add.image(0, 0, 'bolt0');
    this.closeBtn = this.add.image(0, 0, 'ui_close');
    const role = this.add.text(0, 0, `You are ${ses.opts.role}`, { fontFamily: FONT_DISPLAY, fontSize: '20px', color: '#FFF3D6', stroke: INK, strokeThickness: 4 }).setOrigin(0, 0.5);
    this.fallsTxt = this.add.text(0, 0, 'Tap a lane to strike', { fontFamily: FONT_UI, fontSize: '13px', color: '#FFE2A8', stroke: INK, strokeThickness: 3 }).setOrigin(0, 0.5);
    const barBg = this.add.image(0, 0, panelTex(this, 'panel_bar', 512, 110, '#5A1420', '#D9A93B')).setOrigin(0, 0);
    this.bar = this.add.container(0, 0, [barBg, role, this.fallsTxt]);
    this.st.ui.add([this.bar, this.closeBtn, this.ring, this.ringIcon]);
    chrome.raise(this.st);
    this.st.onLayout(() => this.layout());
    this.input.on('pointerdown', this.onPointer, this);
    this.game.canvas.style.touchAction = 'none';
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', this.onPointer, this);
      if (this.session.scene === this) this.session.scene = null;
    });
    try {
      audio.setMuted(ses.opts.muted);
      audio.music('boss');
    } catch {
      /* optional */
    }
  }

  private layout() {
    const L = this.st.L;
    const u = Math.max(0.7, Math.min(L.colW / 390, L.H / 700, 2.6));
    this.u = u;
    const [bg, role, falls] = this.bar.list;
    if (bg instanceof Phaser.GameObjects.Image) bg.setDisplaySize(L.colW - 70 * u, 58 * u);
    if (role instanceof Phaser.GameObjects.Text) role.setPosition(18 * u, 21 * u).setFontSize(Math.round(18 * u));
    if (falls instanceof Phaser.GameObjects.Text) falls.setPosition(18 * u, 40 * u).setFontSize(Math.round(12 * u));
    this.bar.setPosition(L.colX + 6 * u, 6 * u);
    this.closeBtn.setPosition(L.colX + L.colW - 32 * u, 34 * u).setScale((46 * u) / 96);
    this.ringIcon.setPosition(L.colX + L.colW / 2, L.H - 50 * u).setScale((30 * u) / (10.4 * 0.6 * this.st.U)).setRotation(0.15);
  }

  private onPointer(p: Phaser.Input.Pointer) {
    const ses = this.session;
    const u = this.u;
    if (Math.abs(p.x - this.closeBtn.x) < 30 * u && Math.abs(p.y - this.closeBtn.y) < 30 * u) {
      ses.hooks.onExit();
      return;
    }
    if (ses.ended) return;
    if (p.y < 66 * u) return;
    const w = this.st.toWorld(p.x, p.y);
    // the strike is a lane across the view (journeys: from the view's left edge, which is the climber's)
    const left = this.st.cx - VIEW_W / 2;
    const lane = w.x - left;
    if (lane < 0 || lane > VIEW_W) return;
    const active = this.session.s.strikes.length;
    if (this.cool > 0 || active >= 2) {
      this.nope();
      return;
    }
    let ok: boolean;
    try {
      ok = ses.hooks.onStrike(Math.round(lane * 100) / 100);
    } catch {
      ok = false;
    }
    if (!ok) {
      this.nope();
      return;
    }
    this.cool = COOLDOWN;
    const hw = HUMAN_STRIKE.width / 2;
    // the same clamp as the sim: inside the stretch the climber is on (a run: a burst along the ground)
    const g = ses.c.legacy ? null : segAt(ses.c, ses.s.x, ses.s.y);
    const lo = g ? g.x0 : 0;
    const hi = g ? g.x1 : VIEW_W;
    const cx = Math.max(lo + hw, Math.min(hi - hw, w.x));
    const tick = this.tickNow();
    const band = g && g.k === 'run' ? { y0: ses.s.y - 2, y1: ses.s.y + 1.1 } : {};
    ses.s.strikes.push({ x0: cx - hw, x1: cx + hw, start: Math.floor(tick), telegraph: HUMAN_STRIKE.telegraph, dur: HUMAN_STRIKE.dur, human: true, src: -1, ...band });
    try {
      audio.unlock();
      audio.play('strikeWarn');
    } catch {
      /* optional */
    }
  }

  private nope() {
    this.tweens.add({ targets: this.ringIcon, x: this.ringIcon.x + 6 * this.u, duration: 50, yoyo: true, repeat: 2 });
  }

  private tickNow() {
    const last = this.session.samples[this.session.samples.length - 1];
    if (!last) return this.t * 60;
    return last.tick + ((performance.now() - last.at) / 1000) * 60;
  }

  override update(_time: number, delta: number) {
    const ses = this.session;
    if (ses.destroyed) return;
    const dt = Math.min(0.1, delta / 1000);
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    // follow the streamed climber position (samples every ~300 ms)
    const last = ses.samples[ses.samples.length - 1];
    if (last && (last.x !== this.disp.fx || last.y !== this.disp.fy)) {
      this.disp.fx = last.x;
      this.disp.fy = last.y;
      this.disp.t = 0;
    }
    const ox = this.disp.x;
    const oy = this.disp.y;
    this.disp.t = Math.min(1, this.disp.t + dt / 0.3);
    const k = Math.min(1, dt * 9);
    this.disp.x += (this.disp.fx - this.disp.x) * k;
    this.disp.y += (this.disp.fy - this.disp.y) * k;
    const vy = (this.disp.y - oy) / Math.max(dt, 1e-3);
    const vx = this.disp.x - ox;
    this.lastVy = this.lastVy * 0.8 + vy * 0.2;
    const tickF = this.tickNow();
    const s = ses.s;
    s.tick = Math.floor(tickF) + 1;
    s.x = this.disp.x;
    s.y = this.disp.y;
    s.strikes = s.strikes.filter((q) => tickF < q.start + q.telegraph + q.dur);
    for (const q of s.strikes) {
      if (tickF >= q.start + q.telegraph && tickF - dt * 60 < q.start + q.telegraph) {
        this.shake = ses.opts.reducedMotion ? 0 : 10;
        try {
          audio.play('strike');
        } catch {
          /* optional */
        }
        this.bd.lightning(1);
      }
    }
    // camera follows the climber (journeys: sideways too, as his own view does)
    this.st.cy = this.disp.y + 3;
    if (!ses.c.legacy) {
      const g = segAt(ses.c, this.disp.x, this.disp.y);
      const hiX = Math.max(g.x0, g.x1 - VIEW_W);
      const tx = g.k === 'run' ? Math.max(g.x0, Math.min(hiX, this.disp.x - VIEW_W * 0.3)) : g.x0;
      this.st.cx += (tx + VIEW_W / 2 - this.st.cx) * Math.min(1, dt * 6);
    }
    if (this.shake > 0.2) {
      this.st.shakeX = (Math.random() - 0.5) * 2 * this.shake;
      this.st.shakeY = (Math.random() - 0.5) * 2 * this.shake;
      this.shake *= Math.pow(0.002, dt);
    } else {
      this.st.shakeX = 0;
      this.st.shakeY = 0;
    }
    this.st.apply();
    const lvl = ses.c.level;
    this.bd.update(this.st.cy, this.st.L.ppu, lvl.theme === 'sky' ? this.lv.sunProg : this.st.cy / lvl.height, dt);
    this.lv.update(dt, s, tickF, s.x, s.y);
    const grounded = Math.abs(this.lastVy) < 0.4;
    this.hero.update(dt, { x: s.x, y: s.y, scale: 1, facing: vx < -0.002 ? -1 : 1, grounded, wall: 0, vy: this.lastVy, power: 'none', hidden: false });
    this.hero.setSaffronGlow(0.6 + Math.sin(this.t * 4) * 0.15);
    this.tag.setPosition(s.x * this.st.U, -(s.y + 1.55) * this.st.U);
    this.parts.update(dt);
    // cooldown ring
    const L = this.st.L;
    const u = this.u;
    const g = this.ring;
    const cx = L.colX + L.colW / 2;
    const cy = L.H - 50 * u;
    const R = 26 * u;
    g.clear();
    g.fillStyle(0x2b1a12, 0.8).fillCircle(cx, cy, R + 4 * u);
    g.lineStyle(5 * u, 0x5a1420, 1).strokeCircle(cx, cy, R);
    const frac = 1 - this.cool / COOLDOWN;
    const full = frac >= 1 && s.strikes.length < 2;
    g.lineStyle(5 * u, full ? 0xffc040 : 0xff3a2a, 1);
    g.beginPath();
    g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
    g.strokePath();
    this.ringIcon.setAlpha(full ? 1 : 0.45);
    const falls = last?.falls ?? 0;
    const txt = ses.ended ? 'The battle is over' : `vs 🐒 u/${ses.opts.climber} · falls caused: ${falls}`;
    if (this.fallsTxt.text !== txt) this.fallsTxt.setText(txt);
    if (ses.ended && !this.endPanel) this.showEnd(ses.ended.reason, ses.ended.falls);
  }

  private showEnd(reason: 'finished' | 'left', falls: number) {
    const L = this.st.L;
    const u = this.u;
    const w = Math.min(L.colW - 40 * u, 320 * u);
    const h = 170 * u;
    const bg = this.add.image(0, 0, panelTex(this, 'panel_menu', 512, 560)).setDisplaySize(w, h);
    const t1 = this.add
      .text(0, -36 * u, reason === 'finished' ? 'Hanuman reached the goal' : 'Hanuman left the battle', { fontFamily: FONT_DISPLAY, fontSize: `${Math.round(21 * u)}px`, color: VERM, align: 'center', wordWrap: { width: w - 50 * u } })
      .setOrigin(0.5);
    const t2 = this.add
      .text(0, 22 * u, `You caused ${falls} fall${falls === 1 ? '' : 's'}`, { fontFamily: FONT_UI, fontStyle: 'bold', fontSize: `${Math.round(17 * u)}px`, color: INK })
      .setOrigin(0.5);
    this.endPanel = this.add.container(L.colX + L.colW / 2, L.H / 2, [bg, t1, t2]).setScale(0.7).setAlpha(0);
    this.st.ui.add(this.endPanel);
    this.tweens.add({ targets: this.endPanel, scale: 1, alpha: 1, duration: 300, ease: 'Back.Out' });
  }
}
