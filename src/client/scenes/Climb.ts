// The climb: fixed-step deterministic sim + interpolated painted render.
import * as Phaser from 'phaser';
import { audio } from '../audio/synth';
import type { ClimbController, ClimbHooks, ClimbStart } from '../bridge';
import { compile, DT, foePos, formatTime, heroJ, initState, makeFeed, modeOf, step, VIEW_H, VIEW_W, type Compiled, type Feed, type SimState } from '../../shared/sim/engine';
import type { AmbushTrap, InputEvent, Level, StrikeEvent, Tile } from '../../shared/types';
import { Backdrop } from '../render/backdrop';
import { Chrome } from '../render/chrome';
import { CombatView, duelStrikeOnly } from '../render/combat';
import { Particles } from '../render/fx';
import { queueWorld, type HeroLighting } from '../render/photo';
import { HeroView, SunMango } from '../render/hero';
import { JourneyView } from '../render/journeyView';
import type { HeroForm } from '../render/heroArt';
import { Hud, type MenuAction } from '../render/hud';
import { LevelView } from '../render/levelview';
import { FONT_UI } from '../render/paint';
import { RES } from '../render/res';
import { Stage } from '../render/stage';
import { chapter } from '../../shared/story';
import { KEYS, switchTo } from './registry';

type SfxName = Parameters<typeof audio.play>[0];

export const heroFormFor = (lvl: Level): HeroForm => lvl.heroForm ?? (lvl.day <= 4 ? 'child' : lvl.day <= 17 ? 'adult' : 'mace');

export const moodFor = (lvl: Level) => lvl.mood ?? (lvl.boss ? 'boss' : lvl.theme === 'sky' ? 'dawn' : lvl.theme === 'lanka' ? 'night' : 'tension');

/** All mutable run data; created synchronously so the controller works before create(). */
export class ClimbSession {
  readonly opts: ClimbStart;
  readonly hooks: ClimbHooks;
  readonly c: Compiled;
  s: SimState;
  readonly inputs: InputEvent[];
  readonly strikes: StrikeEvent[];
  readonly ambush: AmbushTrap[];
  readonly feed: Feed;
  readonly replay: boolean;
  invader: { name: string; role: string } | null = null;
  ui: ({ k: 'join'; name: string; role: string } | { k: 'leave' })[] = [];
  destroyed = false;
  finished = false;
  scene: ClimbScene | null = null;

  constructor(opts: ClimbStart, hooks: ClimbHooks) {
    this.opts = opts;
    this.hooks = hooks;
    this.c = compile(opts.level);
    this.s = initState(this.c);
    if (opts.replay) {
      const f = makeFeed({ inputs: opts.replay.inputs, strikes: opts.replay.strikes, ambush: opts.replay.ambush });
      this.inputs = f.inputs.slice();
      this.strikes = f.strikes.slice();
      this.ambush = f.ambush.slice();
      this.replay = true;
    } else {
      this.inputs = [];
      this.strikes = [];
      this.ambush = opts.ambush.slice();
      this.replay = false;
    }
    this.feed = { inputs: this.inputs, strikes: this.strikes, ambush: this.ambush };
  }

  controller(): ClimbController {
    return {
      queueStrike: (x: number) => {
        if (this.replay || this.s.done || this.destroyed || !Number.isFinite(x)) return;
        const last = this.strikes[this.strikes.length - 1];
        const tick = Math.max(this.s.tick, last ? last[0] : 0);
        this.strikes.push([tick, Math.max(0, Math.min(9, x))]);
      },
      invaderJoined: (name: string, role: string) => {
        this.invader = { name, role };
        this.ui.push({ k: 'join', name, role });
      },
      invaderLeft: () => {
        this.ui.push({ k: 'leave' });
      },
      snapshot: () => ({ x: this.s.x, y: this.s.y, tick: this.s.tick, falls: this.s.falls, done: this.s.done }),
      destroy: () => {
        if (this.destroyed) return;
        this.destroyed = true;
        const sc = this.scene;
        if (sc && sc.session === this) switchTo(sc.game, KEYS.backdrop, { theme: this.opts.level.theme, day: this.opts.level.day });
      },
    };
  }
}

type Prev = { x: number; y: number; camY: number; camX: number; scale: number };

export class ClimbScene extends Phaser.Scene {
  session!: ClimbSession;
  private st!: Stage;
  private bd!: Backdrop;
  private lit: HeroLighting | null = null;
  private lv!: LevelView;
  private hero!: HeroView;
  private hud!: Hud;
  private combat: CombatView | null = null;
  private parts!: Particles;
  private chrome!: Chrome;
  private acc = 0;
  private prev: Prev = { x: 0, y: 0, camY: 0, camX: 0, scale: 1 };
  /** runs, dives and fights: the land, streaks, banners and the journey strip */
  private jv: JourneyView | null = null;
  private paused = false;
  private hitstop = 0;
  /** smash camera punch (a quick push-in, decaying) */
  private punch = 0;
  private shake = 0;
  private lastTap = -1e9;
  /** felled: real seconds Hanuman stays on screen collapsing before he dissolves */
  private felledHold = 0;
  private leaps = 0;
  private finishT = -1;
  private bubbles: { y: number; who: string; text: string; done: boolean }[] = [];
  private landed = new Set<number>();
  private dark: Phaser.GameObjects.Image[] = [];
  private finishRays: Phaser.GameObjects.Image[] = [];
  /** Day 1: the mango-sun beat ahead of the normal finish (visual only) */
  private mango: SunMango | null = null;
  private foe: { body: Phaser.GameObjects.Image; aura: Phaser.GameObjects.Image[]; eyes: Phaser.GameObjects.Image[]; tag: Phaser.GameObjects.Container; on: number; human: boolean } | null = null;
  private foeFade = 0;
  private lastStrikeFlash = -10;
  private time0 = 0;
  private cleanups: (() => void)[] = [];

  constructor() {
    super({ key: KEYS.climb });
  }

  init(data: { session: ClimbSession }) {
    this.session = data.session;
  }

  /** Only the current day's cinematic world (plus the shared platform textures) is fetched. */
  preload() {
    const lvl = this.session?.c.level;
    if (lvl) queueWorld(this, lvl.theme, lvl.day);
  }

  create() {
    const ses = this.session;
    ses.scene = this;
    const lvl = ses.c.level;
    const rm = ses.opts.reducedMotion;
    this.acc = 0;
    this.paused = false;
    this.hitstop = 0;
    this.shake = 0;
    this.felledHold = 0;
    this.leaps = 0;
    this.finishT = -1;
    this.landed = new Set();
    this.dark = [];
    this.finishRays = [];
    this.mango = null;
    this.foe = null;
    this.combat = null;
    this.cleanups = [];
    this.lit = null;
    this.time0 = 0;
    this.st = new Stage(this);
    this.bd = new Backdrop(this, this.st.bg, lvl.theme, this.st.L, { day: lvl.day, reducedMotion: rm });
    this.st.onLayout((L) => this.bd.layout(L));
    // the land under the runs goes in first (behind the platforms)
    this.jv = JourneyView.wanted(ses.c) ? new JourneyView(this, this.st, ses.c) : null;
    this.parts = new Particles(this, this.st.world, 100);
    this.lv = new LevelView(this, this.st, ses.c, this.parts, {
      reducedMotion: rm,
      ambush: ses.ambush,
      onMote: (wx, wy) => {
        const p = this.st.toScreen(wx / this.st.U, -wy / this.st.U);
        this.hud.flyMote(p.x, p.y, `mote_${lvl.moteKind ?? 'sun'}`);
      },
    });
    // gada combat layer: foes are created before the hero (drawn behind him), effects raised above
    this.combat = CombatView.wanted(ses.c)
      ? new CombatView(this, this.st, ses.c, {
          reducedMotion: rm,
          shake: (px) => {
            if (!rm) this.shake = Math.max(this.shake, px);
          },
          hitStop: (sec) => {
            this.hitstop = Math.max(this.hitstop, sec);
          },
          sfx: (n, pan) => this.play(n, pan),
          flash: (color, a, dur) => this.hud.flashScreen(color, a, dur),
          muffle: (sec) => {
            try {
              audio.muffle(sec);
            } catch {
              /* audio is optional */
            }
          },
          bossBar: (b) => this.hud.setBoss(b),
          hero: {
            playSmash: (dir) => this.hero.playSmash(dir),
            playHurt: () => this.hero.playHurt(),
            playStagger: () => this.hero.playStagger(),
            playFelled: () => this.hero.playFelled(),
            playBound: (on) => this.hero.setBound(on),
          },
        })
      : null;
    this.hero = new HeroView(this, this.st.world, this.st.U, heroFormFor(lvl), ses.opts.goldenTail, this.parts, lvl);
    this.hero.reducedMotion = rm;
    this.punch = 0;
    // the smash lands: a short camera punch and a held frame (visual only; none with reduced motion)
    this.hero.onImpact = () => {
      if (rm) return;
      this.punch = 1;
      this.hitstop = Math.max(this.hitstop, 0.05);
      this.shake = Math.max(this.shake, 3);
    };
    this.parts.toTop(this.st.world);
    this.combat?.raiseFx();
    if (lvl.dark) {
      const hole = this.add.image(0, 0, 'darkhole');
      this.st.top.add(hole);
      this.dark.push(hole);
      for (let i = 0; i < 4; i++) {
        const r = this.add.image(0, 0, 'white').setOrigin(0, 0).setTint(0x06040a).setAlpha(0.97);
        this.st.top.add(r);
        this.dark.push(r);
      }
    }
    this.chrome = new Chrome(this, this.st, lvl.theme);
    this.hud = new Hud(this, this.st, { day: lvl.day, title: `Day ${lvl.day} · ${chapter(lvl.day).title}`, motesTotal: ses.s.motes.length, showShakti: true });
    this.hud.onMenu = (a) => this.menu(a);
    this.hud.onPause = () => this.openPause();
    this.hud.reducedMotion = rm;
    this.hud.setMoteKind(lvl.moteKind ?? 'sun');
    this.hud.setMuted(ses.opts.muted);
    this.hud.setShakti(ses.s.shakti, true);
    this.chrome.raise(this.st);
    if (ses.replay && ses.opts.replay) this.hud.setRibbon(`Watching u/${ses.opts.replay.name}`);
    else if (ses.opts.ribbon) this.hud.setRibbon(ses.opts.ribbon);
    if (ses.opts.exitLabel) this.hud.exitLabel = ses.opts.exitLabel;
    if (ses.opts.showHints && !ses.replay) this.hud.showHands();
    this.bubbles = lvl.tiles.filter((t): t is Extract<Tile, { k: 'bubble' }> => t.k === 'bubble').map((b) => ({ y: b.y, who: b.who, text: b.text, done: false }));
    this.snapPrev();
    // input
    this.game.canvas.style.touchAction = 'none';
    this.input.on('pointerdown', this.onPointer, this);
    const kb = this.input.keyboard;
    if (kb) {
      const onKey = (e: KeyboardEvent) => this.onKey(e);
      kb.on('keydown', onKey);
      this.cleanups.push(() => kb.off('keydown', onKey));
    }
    const onHidden = () => {
      if (!this.session.finished && !this.session.s.done) this.openPause();
    };
    this.game.events.on(Phaser.Core.Events.HIDDEN, onHidden);
    this.cleanups.push(() => this.game.events.off(Phaser.Core.Events.HIDDEN, onHidden));
    this.events.once('shutdown', () => {
      for (const f of this.cleanups) f();
      this.input.off('pointerdown', this.onPointer, this);
      if (this.session.scene === this) this.session.scene = null;
    });
    try {
      audio.setMuted(ses.opts.muted);
      audio.music(moodFor(lvl));
    } catch {
      /* audio is optional */
    }
    this.render(0, 0);
  }

  private snapPrev() {
    const s = this.session.s;
    this.prev = { x: s.x, y: s.y, camY: s.camY, camX: s.camX, scale: s.scale };
  }

  // ---------------------------------------------------------------- input
  private onPointer(p: Phaser.Input.Pointer) {
    const now = performance.now();
    if (this.hud.menuOpen) {
      const a = this.hud.menuHit(p.x, p.y);
      if (a) this.menu(a);
      return;
    }
    if (this.hud.inPause(p.x, p.y)) {
      this.openPause();
      return;
    }
    if (now - this.lastTap < 80) return;
    this.lastTap = now;
    this.tap(p.x < this.scale.width / 2 ? 0 : 1);
  }

  private onKey(e: KeyboardEvent) {
    if (e.repeat) return;
    const k = e.key;
    if (k === 'Escape') {
      if (this.hud.menuOpen) this.menu('resume');
      else this.openPause();
      return;
    }
    if (this.hud.menuOpen) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.tap(0);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.tap(1);
  }

  private tap(dir: 0 | 1) {
    const ses = this.session;
    // a tap skips Day 1's mango beat straight to the normal finish
    if (this.mango && this.finishT >= 0 && this.finishT < this.mango.end) {
      this.finishT = this.mango.end;
      this.hero.skipFinish(this.mango.end);
    }
    if (ses.replay || ses.s.done || this.paused || this.finishT >= 0) return;
    try {
      audio.unlock();
    } catch {
      /* optional */
    }
    if (ses.inputs.length >= 5000) return;
    ses.inputs.push([ses.s.tick, dir]);
  }

  /**
   * End-to-end test hook (localhost only, never on Reddit): a Playwright run can
   * set `window.__hlScript = [[tick, dir], …]` to play a reference solution
   * through the real UI → submit → result pipeline at exact ticks.
   */
  private scriptedTaps() {
    if (location.hostname !== 'localhost') return;
    const sc: unknown = Reflect.get(window, '__hlScript');
    if (!Array.isArray(sc)) return;
    const t = this.session.s.tick;
    for (const e of sc) if (Array.isArray(e) && e[0] === t && (e[1] === 0 || e[1] === 1)) this.tap(e[1]);
  }

  private openPause() {
    if (this.hud.menuOpen || this.finishT >= 0) return;
    this.paused = true;
    this.hud.openMenu();
  }

  private menu(a: MenuAction) {
    const ses = this.session;
    switch (a) {
      case 'resume':
        this.hud.closeMenu();
        this.paused = false;
        this.acc = 0;
        break;
      case 'restart':
        ses.hooks.onExit('restart');
        break;
      case 'map':
        ses.hooks.onExit('map');
        break;
      case 'sound': {
        const m = !this.hud.muted;
        this.hud.setMuted(m);
        try {
          audio.setMuted(m);
        } catch {
          /* optional */
        }
        ses.hooks.onMuteChange(m);
        break;
      }
    }
  }

  // ---------------------------------------------------------------- loop
  override update(_time: number, delta: number) {
    const dt = Math.min(0.1, Math.max(0, delta / 1000));
    const ses = this.session;
    if (ses.destroyed) return;
    this.time0 += dt;
    // invader UI queue
    while (ses.ui.length) {
      const q = ses.ui.shift();
      if (!q) break;
      if (q.k === 'join') this.awaken(q.name, q.role);
      else this.withdraw();
    }
    if (this.hitstop > 0) {
      this.hitstop -= dt;
    } else if (!this.paused && !ses.s.done) {
      // boss-defeat slow-mo scales sim time (the sim stays tick-exact)
      this.acc += dt * (this.combat?.timeScale ?? 1);
      let n = 0;
      while (this.acc >= DT && n < 5) {
        this.snapPrev();
        this.scriptedTaps();
        step(ses.c, ses.s, ses.feed);
        this.onEvents(ses.s);
        this.acc -= DT;
        n++;
        if (ses.s.done || this.hitstop > 0) break;
      }
      if (n >= 5) this.acc = Math.min(this.acc, DT);
    }
    const alpha = ses.s.done || this.paused || this.hitstop > 0 ? 1 : Math.min(1, this.acc / DT);
    this.render(alpha, dt);
  }

  private play(n: SfxName, pan?: number) {
    try {
      audio.play(n, pan === undefined ? undefined : { pan });
    } catch {
      /* optional */
    }
  }

  private onEvents(s: SimState) {
    const ev = s.ev;
    if (!ev.length) return;
    const U = this.st.U;
    const rm = this.session.opts.reducedMotion;
    const pan = Math.max(-1, Math.min(1, (s.x - this.st.cx) / 4.5));
    this.lv.onEvents(s, ev);
    this.hud.simEvents(ev);
    this.hero.events(ev);
    this.combat?.onEvents(s, ev);
    this.jv?.onEvents(s, ev);
    for (const e of ev) {
      // the air reacts by name; unknown (other-branch) events are ignored there
      this.bd.react(e as string);
      switch (e) {
        case 'segment':
          // the stance follows the stretch (render() sets it every frame from the sim's mode)
          this.play('shrine', pan);
          break;
        case 'slide':
          // TODO(hero): this.hero.playSlide() — a low skid under the branch (the sim halves his height)
          for (let i = 0; i < 4; i++) this.parts.emit({ key: 'p_puff', x: s.x * U - U * 0.3, y: -s.y * U, vx: -U * (1 + Math.random() * 2), vy: -U * 0.3, drag: 4, life: 0.35, s0: U / 120, s1: U / 70, a0: 0.8, a1: 0 });
          this.play('land', pan);
          break;
        case 'highLeap':
        case 'drop':
        case 'steer': {
          // TODO(hero): this.hero.playBoost() / playDrop() / lean into the steer
          if (e === 'highLeap') this.hero.leap();
          this.play('leap', pan);
          const ang = Math.atan2(-s.vy, s.vx);
          this.parts.emit({ key: 'whoosh', x: s.x * U, y: -(s.y + 0.3) * U, rot: ang, life: 0.22, s0: U / 80, s1: U / 55, a0: 0.7, a1: 0 });
          break;
        }
        case 'leap':
        case 'wallLeap': {
          this.hero.leap();
          this.play('leap', pan);
          this.leaps++;
          if (this.leaps >= 2) this.hud.hideHands();
          const ang = Math.atan2(-s.vy, s.vx);
          this.parts.emit({ key: 'whoosh', x: s.x * U - s.vx * U * 0.06, y: -(s.y + 0.3) * U + s.vy * U * 0.04, rot: ang, life: 0.25, s0: U / 70, s1: U / 50, a0: 0.8, a1: 0 });
          for (let i = 0; i < 3; i++) this.parts.emit({ key: 'p_puff', x: s.x * U + (Math.random() - 0.5) * U * 0.4, y: -s.y * U, vx: -s.vx * U * 0.1, vy: U * 0.3, drag: 3, life: 0.4, s0: U / 120, s1: U / 70, a0: 0.8, a1: 0 });
          break;
        }
        case 'land':
        case 'bigLand': {
          const big = e === 'bigLand';
          this.hero.land(big);
          this.play(e, pan);
          if (big && !rm) this.shake = Math.max(this.shake, 4);
          const n = big ? 8 : 4;
          for (let i = 0; i < n; i++) {
            const dir = i % 2 ? 1 : -1;
            this.parts.emit({ key: 'p_puff', x: s.x * U + dir * U * 0.2, y: -s.y * U, vx: dir * U * (1 + Math.random() * (big ? 3 : 1.5)), vy: -U * 0.4 * Math.random(), drag: 4, life: 0.45, s0: U / 110, s1: (U / 60) * (big ? 1.4 : 1), a0: 0.9, a1: 0 });
          }
          if (this.session.c.level.growPerLedge && s.ground >= 0 && !this.landed.has(s.ground)) {
            this.landed.add(s.ground);
            this.hero.extraScale = Math.min(1.6, 1 + this.landed.size * 0.03);
          }
          break;
        }
        case 'mote':
          this.play('mote', pan);
          break;
        case 'fall':
          this.play('fall');
          this.hitstop = 0.12;
          if (ev.includes('heroFelled')) {
            // felled: he crumples where he stood (slow-motion, colour drains), then dissolves
            this.felledHold = 0.8;
            break;
          }
          this.hero.dissolve();
          this.hud.showGather(true);
          break;
        case 'respawn':
          this.felledHold = 0;
          this.play('respawn');
          this.hero.reform(s.x, s.y);
          this.hud.showGather(false);
          this.lv.resetVisuals();
          this.combat?.resetVisuals();
          this.snapPrev();
          break;
        case 'grow':
        case 'shrink': {
          this.play(e);
          const gold = e === 'grow';
          this.hud.flashScreen(gold ? 0xffd070 : 0x9ac0ff, 0.25, 0.3);
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2;
            this.parts.emit({ key: gold ? 'p_spark' : 'p_petal', x: s.x * U, y: -(s.y + 0.5) * U, vx: Math.cos(a) * U * 4, vy: Math.sin(a) * U * 4, drag: 3, life: 0.6, s0: U / 45, s1: 0, tint: gold ? 0xffc040 : 0x7fb0ff, add: true, rot: a, spin: 3 });
          }
          break;
        }
        case 'powerEnd':
          for (let i = 0; i < 6; i++) this.parts.emit({ key: 'p_puff', x: s.x * U, y: -(s.y + 0.4) * U, vx: (Math.random() - 0.5) * U * 2, vy: -U * Math.random(), drag: 3, life: 0.5, s0: U / 100, s1: U / 60, a0: 0.7, a1: 0 });
          break;
        case 'sealDull':
          for (let i = 0; i < 8; i++) this.parts.emit({ key: 'p_puff', x: s.x * U, y: -(s.y + 0.5) * U, vx: (Math.random() - 0.5) * U * 2, vy: (Math.random() - 0.5) * U, drag: 3, life: 0.7, s0: U / 100, s1: U / 50, a0: 0.8, a1: 0, tint: 0x9a948a });
          break;
        case 'break':
          this.play('break', pan);
          if (!rm) this.shake = Math.max(this.shake, 4);
          break;
        case 'shrine':
          this.play('shrine', pan);
          break;
        case 'finish':
          this.play('finish');
          this.startFinish();
          break;
        case 'strikeWarn':
          this.play('strikeWarn');
          break;
        case 'strike':
          if (duelStrikeOnly(ev)) break; // a duel boss's blow: render/combat.ts handles the slam
          this.play('strike');
          if (!rm) this.shake = Math.max(this.shake, 10);
          if (this.time0 - this.lastStrikeFlash > 0.34) {
            // ≤ 3 flashes/s. Only the thunderbolt lights the sky; other foes get a soft tint.
            this.lastStrikeFlash = this.time0;
            const kind = this.session.c.level.boss?.kind ?? 'vajra';
            const bolt = kind === 'vajra' || this.session.s.strikes.some((k) => k.human);
            if (bolt) {
              this.hud.flashScreen(0xfff6d0, rm ? 0.15 : 0.5, 0.18);
              this.bd.lightning(1);
            } else {
              const tint = kind === 'shadow' ? 0x1a0828 : kind === 'serpent' ? 0x3aa86a : kind === 'lankini' ? 0xd8462a : 0xffd060;
              this.hud.flashScreen(tint, rm ? 0.08 : kind === 'shadow' ? 0.35 : 0.22, 0.22);
            }
          }
          break;
        case 'drain':
        case 'fill':
        case 'flicker':
        case 'boon':
          this.hud.shaktiEvent(e);
          this.bd.storyEvent(e);
          this.play(e === 'drain' || e === 'flicker' ? 'drain' : 'fill');
          break;
        case 'thunder':
          this.play('thunder');
          this.bd.lightning(1);
          break;
        case 'elephant':
          this.bd.showElephant();
          this.play('awaken');
          break;
        case 'knock':
          this.play('knock', pan);
          for (let i = 0; i < 6; i++) this.parts.emit({ key: 'p_leaf', x: s.x * U, y: -(s.y + 0.6) * U, vx: (Math.random() - 0.5) * U * 4, vy: -U * 2 * Math.random(), g: U * 3, life: 0.8, s0: U / 90, s1: U / 120, tint: 0x2e3462, spin: 6 });
          break;
        case 'crumble':
          this.play('crumble', pan);
          break;
        default:
          break;
      }
    }
  }

  // ---------------------------------------------------------------- finish cinematic
  private startFinish() {
    if (this.finishT >= 0) return;
    this.finishT = 0;
    this.hud.hideHands();
    const g = this.lv.goalCenter();
    const U = this.st.U;
    const ADD = Phaser.BlendModes.ADD;
    const glow = this.add.image(g.x * U, -g.y * U, 'glow').setBlendMode(ADD).setTint(0xffd070).setAlpha(0).setScale((U * 4) / 128);
    const rays = this.add.image(g.x * U, -g.y * U, 'sun_rays').setBlendMode(ADD).setTint(0xffe6a0).setAlpha(0).setScale(0.5);
    this.st.world.add([glow, rays]);
    this.finishRays = [glow, rays];
    if (this.session.c.level.day === 1 && this.session.c.level.theme === 'sky') this.mango = new SunMango(this, this.st, Reflect.get(this.lv, 'sun'), this.hero, this.session.opts.reducedMotion);
  }

  private updateFinish(dt: number) {
    if (this.finishT < 0) return;
    const ses = this.session;
    this.finishT += dt;
    // Day 1 plays the mango beat first; the normal finish starts after it
    this.mango?.update(this.finishT);
    const off = this.mango ? this.mango.end : 0;
    const ft = this.finishT - off;
    const was = ft - dt;
    const z0 = this.mango && !ses.opts.reducedMotion ? 1.3 : 1;
    if (ft < 0) {
      // the mango beat: ease in on the child
      const m = Math.min(1, this.finishT / 0.8);
      const me = m * m * (3 - 2 * m);
      this.st.zoomMul = 1 + (z0 - 1) * me;
      this.st.cy += (ses.s.y + 1.2 - this.st.cy) * me * 0.08;
      return;
    }
    const k = Math.min(1, ft / 1.2);
    const e = k * k * (3 - 2 * k);
    const g = this.lv.goalCenter();
    this.st.zoomMul = z0 + e * 0.35;
    this.st.cy = this.st.cy + (g.y - this.st.cy) * e * 0.6;
    const [glow, rays] = this.finishRays;
    const U = this.st.U;
    glow?.setAlpha(Math.min(1, k * 1.5)).setScale((U * (4 + e * 18)) / 128);
    // (Day 1: the sun is eaten, so no sun-rays come back)
    rays?.setAlpha(this.mango ? 0 : 0.6 * Math.sin(k * Math.PI) + 0.2 * k).setScale(0.5 + e * 1.6).setRotation(ft * 0.8);
    if (was < 0.75 && ft >= 0.75) this.hud.flashScreen(0xffe6a0, ses.opts.reducedMotion ? 0.35 : 0.9, 0.6);
    if (was < 1.2 && ft >= 1.2 && !ses.finished) {
      ses.finished = true;
      const s = ses.s;
      try {
        ses.hooks.onFinish({
          inputs: ses.inputs.slice(),
          strikes: ses.strikes.slice(),
          ambush: ses.ambush.slice(),
          finishTick: s.finishTick,
          ticks: s.finishTick - Math.max(0, s.firstInput),
          falls: s.falls,
          motes: s.moteCount,
          fallYs: s.fallYs.slice(),
          replay: ses.replay,
          ...(ses.invader ? { invader: ses.invader.name } : {}),
        });
      } catch (err) {
        console.error('onFinish failed', err);
      }
    }
  }

  // ---------------------------------------------------------------- invader
  private awaken(name: string, role: string) {
    const L = this.st.L;
    const indra = /indra/i.test(role);
    this.ensureFoe(indra ? 'indra' : 'stormspirit', true);
    this.hud.edgeFlash();
    this.hud.showBanner(`⚡ u/${name} has become ${role}!`, 2.5);
    this.play('awaken');
    if (this.foe) {
      this.foe.human = true;
      this.foeFade = 1;
      const nm = this.foe.tag.getAt(1);
      if (nm instanceof Phaser.GameObjects.Text) nm.setText(`⚡ u/${name}`);
      const bg = this.foe.tag.getAt(0);
      if (bg instanceof Phaser.GameObjects.Image && nm instanceof Phaser.GameObjects.Text) bg.setDisplaySize(nm.width + 24 * this.hud.u, nm.height + 10 * this.hud.u);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        this.hud.parts.emit({ key: i % 2 ? 'p_spark' : 'p_dot', x: this.foe.body.x, y: this.foe.body.y, vx: Math.cos(a) * 160 * this.hud.u, vy: Math.sin(a) * 160 * this.hud.u, drag: 3, life: 0.9, s0: this.hud.u * 0.7, s1: 0, tint: i % 3 ? 0xff3a2a : 0xffc040, add: true });
      }
    }
    void L;
  }

  private withdraw() {
    const inv = this.session.invader;
    if (!inv) return;
    this.session.invader = null;
    this.foeFade = -1;
    this.hud.toast(`${inv.role} withdraws…`);
  }

  private ensureFoe(key: string, human: boolean) {
    this.bd.hideElephant();
    if (this.foe) {
      if (this.foe.body.texture.key !== key) {
        this.foe.body.setTexture(key);
        for (const a of this.foe.aura) a.setTexture(key);
      }
      return;
    }
    const ADD = Phaser.BlendModes.ADD;
    const body = this.add.image(0, 0, key);
    const aura = [0, 1].map(() => this.add.image(0, 0, key).setBlendMode(ADD).setTintMode(Phaser.TintModes.FILL).setTint(0xff3a2a).setAlpha(0));
    const eyes = [0, 1].map(() => this.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(0xffd040).setAlpha(0));
    const txt = this.add.text(0, 0, '', { fontFamily: FONT_UI, fontStyle: 'bold', fontSize: `${Math.round(13 * this.hud.u)}px`, color: '#FFF3D6' }).setOrigin(0.5);
    const pill = this.add.image(0, 0, 'white').setTint(0x1a0e0a).setAlpha(0.85);
    const tag = this.add.container(0, 0, [pill, txt]).setAlpha(0);
    this.st.top.add([...aura, body, ...eyes, tag]);
    this.foe = { body, aura, eyes, tag, on: 0, human };
  }

  private updateFoe(dt: number) {
    const lvl = this.session.c.level;
    const s = this.session.s;
    const boss = lvl.boss;
    const inBoss = !!boss && boss.kind === 'vajra' && s.y >= boss.startY - 6 && s.y <= boss.endY + 2;
    if (inBoss && !this.foe) this.ensureFoe('indra', false);
    const f = this.foe;
    if (!f) return;
    const human = !!this.session.invader;
    const want = human || inBoss ? 1 : 0;
    f.on += Math.sign(want - f.on) * Math.min(Math.abs(want - f.on), dt * 1.5);
    if (this.foeFade !== 0) {
      // fire drains over 0.6 s when the human leaves
      if (this.foeFade < 0) {
        f.tag.setAlpha(Math.max(0, f.tag.alpha - dt / 0.6));
        if (f.tag.alpha <= 0) this.foeFade = 0;
      } else {
        f.tag.setAlpha(Math.min(1, f.tag.alpha + dt * 4));
      }
    }
    const L = this.st.L;
    const u = this.hud.u;
    const x = L.colX + L.colW * 0.7 + Math.sin(this.time0 * 0.6) * 14 * u;
    const y = L.H * 0.16 + Math.sin(this.time0 * 1.3) * 6 * u;
    const sc = ((L.colW * 0.36) / (3.2 * RES.T)) * 1;
    f.body.setPosition(x, y).setScale(sc).setAlpha(f.on * (human ? 1 : 0.8));
    const rm = this.session.opts.reducedMotion;
    const fl = Math.floor(this.time0 * 8) % 2;
    const auraA = human ? f.on : Math.max(0, f.tag.alpha) * f.on;
    f.aura.forEach((a, i) => {
      const grow = rm ? 1.05 : 1.04 + (i ? 0.05 : 0.02) + (fl ? 0.02 : 0);
      a.setPosition(x, y).setScale(sc * grow).setTint(rm ? 0xff5a30 : (fl + i) % 2 ? 0xff3a2a : 0xffc040).setAlpha(auraA * (i ? 0.45 : 0.7));
    });
    if (human && !rm && Math.random() < dt * 14) {
      this.hud.parts.emit({ key: 'p_dot', x: x + (Math.random() - 0.5) * L.colW * 0.3, y: y + L.colW * 0.08, vy: -60 * u, vx: (Math.random() - 0.5) * 20, life: 0.9, s0: u * 0.6, s1: 0, tint: Math.random() < 0.5 ? 0xff3a2a : 0xffc040, add: true });
    }
    const isIndra = f.body.texture.key === 'indra';
    const ex = isIndra ? [-0.04, 0.08] : [-0.32, 0.32];
    const ey = isIndra ? -1.03 : -0.08;
    f.eyes.forEach((e, i) => e.setPosition(x + (ex[i] ?? 0) * RES.T * sc, y + ey * RES.T * sc).setScale((u * 22) / 128).setAlpha(auraA * 0.9));
    f.tag.setPosition(x, y - L.colW * 0.2);
  }

  // ---------------------------------------------------------------- render
  private render(alpha: number, dt: number) {
    const ses = this.session;
    const s = ses.s;
    const p = this.prev;
    const lerp = (a: number, b: number) => a + (b - a) * alpha;
    const x = lerp(p.x, s.x);
    const y = lerp(p.y, s.y);
    const camY = lerp(p.camY, s.camY);
    if (this.finishT < 0) {
      // lift the frame slightly so Hanuman's feet never kiss the bottom edge
      this.st.cy = camY + VIEW_H / 2 - 0.8;
      this.st.zoomMul = 1 + 0.045 * this.punch;
    }
    this.punch = this.punch > 0.01 ? this.punch * Math.pow(0.0004, dt) : 0;
    // journeys: the view follows him sideways too (a run scrolls, a climb or dive holds its column)
    this.st.cx = this.jv ? lerp(p.camX, s.camX) + VIEW_W / 2 : VIEW_W / 2;
    this.updateFinish(dt);
    // shake (decays fast; none with reduced motion)
    if (this.shake > 0.2 && !ses.opts.reducedMotion) {
      this.st.shakeX = (Math.random() - 0.5) * 2 * this.shake;
      this.st.shakeY = (Math.random() - 0.5) * 2 * this.shake;
      this.shake *= Math.pow(0.002, dt);
    } else {
      this.shake = 0;
      this.st.shakeX = 0;
      this.st.shakeY = 0;
    }
    this.st.apply();
    const tickF = Math.max(0, s.tick - 1 + alpha);
    const lvl = ses.c.level;
    const jprog = this.jv ? this.jv.progress(s) : -1;
    const prog = lvl.theme === 'sky' ? this.lv.sunProg : jprog >= 0 ? jprog : lvl.dir === 'down' ? 1 - this.st.cy / lvl.height : this.st.cy / lvl.height;
    // the situation: a boss overhead, the rising doom close below, a live invader
    const boss = lvl.boss;
    const inBoss = !!boss && s.y >= boss.startY - 6 && s.y <= boss.endY + 2;
    const duel = ses.c.enemies.some((e) => e.type === 'boss' && !s.foes[e.i]?.down && Math.abs(e.y - s.y) < 10);
    const doom = s.doomY > -1e8 ? Math.max(0, Math.min(1, 1 - (s.y - s.doomY - 2) / 8)) : 0;
    this.bd.setSituation(Math.max(inBoss || duel ? 0.8 : 0, doom, ses.invader ? 0.7 : 0, s.strikes.length ? 0.45 : 0), s.power === 'shrink');
    this.bd.update(this.st.cy, this.st.L.ppu * this.st.zoomMul, prog, dt, jprog >= 0 ? jprog : this.st.cy / lvl.height, this.st.cx);
    this.jv?.update(dt, s, ses.opts.reducedMotion);
    // light the hero like the world's photo plate (only when it changes)
    const lit = this.bd.lighting;
    if (lit && lit !== this.lit) {
      this.lit = lit;
      (this.hero as HeroView & { setLighting?: (l: HeroLighting) => void }).setLighting?.(lit);
    }
    this.lv.update(dt, s, tickF, x, y);
    this.combat?.update(dt, s, tickF, x, y);
    if (this.felledHold > 0) {
      this.felledHold -= dt;
      if (this.felledHold <= 0) {
        this.hero.dissolve();
        this.hud.showGather(true);
      }
    }
    // after a blow: 0.8 s of invulnerability, shown as a flicker
    const flicker = s.inv > 0 && s.dead === 0 && !ses.opts.reducedMotion && Math.floor(s.inv / 4) % 2 === 1;
    // walking out of a won arena: a trotting bob (the sim keeps him on the floor)
    // TODO(hero): a real walk cycle (hero.playWalk) and a victory pose for the beat before it
    const bob = this.combat?.walkBob() ?? 0;
    // the gada leaves his back when a foe is in reach (visual only)
    this.hero.setArmed(
      duel ||
        ses.c.enemies.some((e) => {
          const f = s.foes[e.i];
          if (!f || f.down) return false;
          const fp = foePos(e, f, tickF);
          return Math.hypot(fp.x - x, fp.y - y) < 4;
        }),
    );
    // stance: a journey's stretch sets it (a run's stride, a dive's plunge, the fighting ground);
    // classic chapters: planted for a boss duel, head-first on the descents
    this.hero.setMode(this.jv ? (duel ? 'arena' : modeOf(ses.c, s)) : duel ? 'arena' : lvl.dir === 'down' && s.vy < -6 ? 'dive' : 'climb');
    this.hero.update(dt, {
      x,
      y: y + bob,
      scale: lerp(p.scale, s.scale),
      facing: s.facing,
      grounded: s.grounded,
      wall: s.wall,
      vy: s.vy,
      power: s.power,
      hidden: (s.dead > 0 && this.felledHold <= 0) || flicker,
      prog: jprog >= 0 ? jprog : lvl.dir === 'down' ? 0 : Math.min(1, y / Math.max(1, ses.c.goal.y)),
      done: s.done,
    });
    this.parts.update(dt);
    this.updateFoe(dt);
    // dark level: light circle follows Hanuman
    if (this.dark.length) {
      const L = this.st.L;
      const c = this.st.toScreen(x, y + 0.5);
      const R = (3 / 0.55) * L.ppu * this.st.zoomMul * (1 + Math.sin(this.time0 * 3) * 0.02);
      const [hole, a, b, cl, d] = this.dark;
      hole?.setPosition(c.x, c.y).setDisplaySize(R * 2, R * 2);
      const x0 = c.x - R + 1;
      const x1 = c.x + R - 1;
      const y0 = c.y - R + 1;
      const y1 = c.y + R - 1;
      a?.setPosition(0, 0).setDisplaySize(L.W, Math.max(0, y0));
      b?.setPosition(0, y1).setDisplaySize(L.W, Math.max(0, L.H - y1));
      cl?.setPosition(0, y0).setDisplaySize(Math.max(0, x0), y1 - y0);
      d?.setPosition(x1, y0).setDisplaySize(Math.max(0, L.W - x1), y1 - y0);
    }
    // bubbles at their heights (journeys: at their distance along the way)
    const down = lvl.dir === 'down';
    const hj = this.jv ? heroJ(ses.c, s) : 0;
    for (const b of this.bubbles) {
      if (b.done) continue;
      if (this.jv ? hj >= b.y : (!down && s.y >= b.y) || (down && s.y <= b.y)) {
        b.done = true;
        this.hud.bubble(b.who, b.text);
      }
    }
    // HUD
    this.hud.setShakti(s.shakti);
    this.hud.setMotes(s.moteCount);
    const t = s.firstInput < 0 ? 0 : (s.done ? s.finishTick : s.tick) - s.firstInput;
    this.hud.setTimer(formatTime(Math.max(0, t)));
    this.hud.setStatus({ progress: Math.max(0, Math.min(1, s.peakY / Math.max(1, ses.c.goal.y))), danger: Math.max(doom * 0.8, ses.invader ? 0.25 : 0), power: s.power, powerT: s.powerT, falls: s.falls });
    this.hud.update(dt);
  }
}

