// In-game HUD bridge. The readable HUD (Shakti, timer, motes, progress, boss
// bar, pause menu, hints, banners) is DOM — ui/hud/view.ts — so it stays crisp
// and shares the design system. Phaser keeps only what lives in the world:
// particles, full-screen colour flashes and in-world speech bubbles.
import * as Phaser from 'phaser';
import type { SimEvent } from '../../shared/sim/engine';
import { HudView, type BossBar } from '../ui/hud/view';
import { Particles } from './fx';
import type { Layout, Stage } from './stage';
import { bubbleTex } from './textures';

export type MenuAction = 'resume' | 'restart' | 'map' | 'sound';

export type HudStatus = {
  /** 0..1 chapter progress */
  progress: number;
  /** 0..1 danger (doom close below, boss bearing down) */
  danger: number;
  power: 'none' | 'grow' | 'shrink';
  powerT: number;
  falls: number;
};

export class Hud {
  private scene: Phaser.Scene;
  private st: Stage;
  private layer: Phaser.GameObjects.Layer;
  private view: HudView;
  u = 1;
  readonly parts: Particles;
  private flash: Phaser.GameObjects.Image;
  private flashT = 0;
  private handsOn = false;
  private powerMax = 1;
  private lastPower: HudStatus['power'] = 'none';
  private shakti = 0.5;
  showPause = true;
  muted = false;
  reducedMotion = false;
  /** set by the scene: a pause-menu choice */
  onMenu: (a: MenuAction) => void = () => undefined;
  /** set by the scene: the pause button was pressed */
  onPause: () => void = () => undefined;

  constructor(scene: Phaser.Scene, st: Stage, info: { day: number; title: string; motesTotal: number; showShakti: boolean } = { day: 0, title: '', motesTotal: 0, showShakti: true }) {
    this.scene = scene;
    this.st = st;
    this.layer = st.ui;
    this.flash = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0).setAlpha(0).setTint(0xffe6a0));
    this.parts = new Particles(scene, this.layer, 20);
    this.view = new HudView(document.getElementById('hud'), info);
    this.view.onPause = () => this.onPause();
    this.view.onMenu = (a) => this.onMenu(a);
    scene.events.once('shutdown', () => this.view.destroy());
    st.onLayout((L) => this.layout(L));
  }

  private add<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.layer.add(o);
    return o;
  }

  setMoteKind(kind: string) {
    void kind;
  }

  /** game px per CSS px (1 unless the canvas renders at a device-pixel ratio) */
  private get px() {
    const c = this.scene.game.canvas;
    const r = c.getBoundingClientRect();
    return r.width ? c.width / r.width : 1;
  }

  layout(L: Layout) {
    this.u = Math.max(0.7, Math.min(L.colW / 390, L.H / 700, 2.6));
    const k = this.px;
    this.view.layout(L.colX / k, L.colW / k);
    this.flash.setDisplaySize(L.W, L.H);
  }

  /** The DOM pause button handles its own taps. */
  inPause(x: number, y: number) {
    void x;
    void y;
    return false;
  }

  setHUDVisible(v: boolean) {
    this.view.setHidden(!v);
  }

  setShakti(v: number, instant = false) {
    void instant;
    this.shakti = v;
    this.view.setShakti(v);
  }

  shaktiEvent(kind: 'drain' | 'fill' | 'flicker' | 'boon') {
    this.view.shaktiEvent(kind);
  }

  setTimer(txt: string) {
    this.view.setTimer(txt);
  }

  setMotes(n: number) {
    this.view.setMotes(n);
  }

  /** progress, danger, power and falls — once per frame */
  setStatus(s: HudStatus) {
    this.view.setProgress(s.progress);
    this.view.setFalls(s.falls);
    if (s.power !== this.lastPower) {
      this.lastPower = s.power;
      this.powerMax = Math.max(1, s.powerT);
    }
    this.powerMax = Math.max(this.powerMax, s.powerT);
    this.view.setPower(s.power, s.power === 'none' ? 0 : s.powerT / this.powerMax);
    const low = this.shakti < 0.18 ? (0.18 - this.shakti) * 2.5 : 0;
    this.view.setDanger(Math.max(s.danger, low));
  }

  /** sim events that drive HUD-only feedback (combo, damage) */
  simEvents(ev: readonly SimEvent[]) {
    for (const e of ev) {
      if (e === 'enemyHit' || e === 'bossHit' || e === 'enemyDown' || e === 'bossDown') this.view.comboHit();
      else if (e === 'heroHit' || e === 'strike' || e === 'knock') this.view.damage(e === 'heroHit');
      else if (e === 'fall') this.view.damage(true);
    }
  }

  setBoss(b: BossBar | null) {
    this.view.setBoss(b);
  }

  /** a small mote flies from a screen point into the counter */
  flyMote(sx: number, sy: number, key: string) {
    const k = this.px;
    const t = this.view.moteTarget();
    this.parts.emit({ key, x: sx, y: sy, to: { x: t.x * k, y: t.y * k }, life: 0.55, s0: (26 * this.u) / 64, s1: (16 * this.u) / 64, a0: 1, a1: 0.9 });
  }

  // ---------------------------------------------------------------- tap hints
  showHands() {
    this.handsOn = true;
    this.view.showHints(true);
  }

  hideHands() {
    if (!this.handsOn) return;
    this.handsOn = false;
    this.view.showHints(false);
  }

  // ---------------------------------------------------------------- effects
  flashScreen(color: number, a: number, dur = 0.25) {
    if (this.reducedMotion) a *= 0.35;
    this.flash.setTint(color).setAlpha(a);
    this.flashT = dur;
  }

  edgeFlash() {
    this.view.damage(true);
  }

  showGather(v: boolean) {
    this.view.showGather(v);
  }

  /** Top banner (invader awakening). */
  showBanner(text: string, dur = 2.5, crimson = true) {
    this.view.banner(text.replace(/^⚡\s*/, ''), dur, crimson ? 'blood' : 'gold');
  }

  toast(text: string) {
    this.view.toast(text);
  }

  /** In-world speech bubble that pops without stopping play. */
  bubble(who: string, text: string) {
    const L = this.st.L;
    const u = this.u;
    const key = bubbleTex(this.scene, `bubble_${who}_${text}`, who, text);
    const img = this.scene.add.image(0, 0, key);
    const s = Math.min((L.colW * 0.86) / img.width, u * 0.62);
    const c = this.scene.add.container(L.colX + L.colW / 2, L.H * 0.3, [img]).setScale(0.2).setAlpha(0);
    this.add(c);
    this.scene.tweens.add({ targets: c, scale: s, alpha: 1, duration: 320, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: c, alpha: 0, scale: s * 0.9, delay: 3000, duration: 400, onComplete: () => c.destroy() });
  }

  /** label of the pause menu's 'map' action */
  set exitLabel(v: string) {
    this.view.exitLabel = v;
  }

  /** "Watching u/name" ribbon for replays. */
  setRibbon(text: string | null) {
    this.view.setRibbon(text);
  }

  // ---------------------------------------------------------------- pause menu
  get menuOpen() {
    return this.view.menuOpen;
  }

  openMenu() {
    this.view.setPauseVisible(false);
    this.view.openMenu();
  }

  closeMenu() {
    this.view.closeMenu();
    this.view.setPauseVisible(this.showPause);
  }

  /** Menu hits are handled by DOM buttons now. */
  menuHit(x: number, y: number): MenuAction | null {
    void x;
    void y;
    return null;
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.view.muted = m;
    this.view.setMuted(m);
  }

  update(dt: number) {
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.flash.setAlpha(Math.max(0, this.flash.alpha - dt * 2.5));
    } else this.flash.setAlpha(0);
    this.parts.update(dt);
  }
}
