// Minimal painted HUD (Shakti flame bar, timer, motes, pause) + pause menu,
// banners, toasts, speech bubbles and first-time tap hands. Screen space.
import * as Phaser from 'phaser';
import { FONT_DISPLAY, FONT_UI, INK, VERM } from './paint';
import { Particles } from './fx';
import type { Layout, Stage } from './stage';
import { bubbleTex, buttonTex, panelTex } from './textures';

export type MenuAction = 'resume' | 'restart' | 'map' | 'sound';

type Btn = { action: MenuAction; img: Phaser.GameObjects.Image; txt: Phaser.GameObjects.Text };

export class Hud {
  private scene: Phaser.Scene;
  private st: Stage;
  private layer: Phaser.GameObjects.Layer;
  u = 1;
  readonly parts: Particles;
  // shakti
  private shFrame: Phaser.GameObjects.Image;
  private shFill: Phaser.GameObjects.Image;
  private shTip: Phaser.GameObjects.Image;
  private shGlow: Phaser.GameObjects.Image;
  private shVal = 0.5;
  private shTarget = 0.5;
  private shShake = 0;
  private shFlicker = 0;
  // timer / motes
  private plaque: Phaser.GameObjects.Image;
  private timer: Phaser.GameObjects.Text;
  private moteIcon: Phaser.GameObjects.Image;
  private moteTxt: Phaser.GameObjects.Text;
  private moteBump = 0;
  // pause
  private pauseBtn: Phaser.GameObjects.Image;
  private menu: Phaser.GameObjects.Container | null = null;
  private menuBtns: Btn[] = [];
  private dim: Phaser.GameObjects.Image;
  // misc overlays
  private hands: { img: Phaser.GameObjects.Image; txt: Phaser.GameObjects.Text }[] = [];
  private handsOn = false;
  private handsFade = 1;
  private edge: Phaser.GameObjects.Image[] = [];
  private edgeT = 0;
  private flash: Phaser.GameObjects.Image;
  private flashT = 0;
  private banner: Phaser.GameObjects.Container | null = null;
  private ribbon: Phaser.GameObjects.Container | null = null;
  private gather: Phaser.GameObjects.Text;
  private t = 0;
  showPause = true;
  muted = false;
  reducedMotion = false;

  constructor(scene: Phaser.Scene, st: Stage) {
    this.scene = scene;
    this.st = st;
    this.layer = st.ui;
    const ADD = Phaser.BlendModes.ADD;
    this.flash = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0).setAlpha(0).setTint(0xffe6a0));
    for (let i = 0; i < 4; i++) this.edge.push(this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0).setTint(0xc8141e).setAlpha(0).setBlendMode(ADD)));
    this.shGlow = this.add(scene.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(0xff9a30).setAlpha(0));
    this.shFrame = this.add(scene.add.image(0, 0, 'shakti_frame').setOrigin(0, 0));
    this.shFill = this.add(scene.add.image(0, 0, 'shakti_fill').setOrigin(0, 0));
    this.shTip = this.add(scene.add.image(0, 0, 'shakti_tip').setOrigin(0.5, 0.75));
    this.plaque = this.add(scene.add.image(0, 0, 'ui_plaque'));
    this.timer = this.add(scene.add.text(0, 0, '0:00.00', { fontFamily: FONT_UI, fontStyle: 'bold', color: INK, fontSize: '20px' }).setOrigin(0.5, 0.5));
    this.moteIcon = this.add(scene.add.image(0, 0, 'mote_sun'));
    this.moteTxt = this.add(scene.add.text(0, 0, '0', { fontFamily: FONT_UI, fontStyle: 'bold', color: '#FFF3D6', fontSize: '15px', stroke: INK, strokeThickness: 4 }).setOrigin(0, 0.5));
    this.pauseBtn = this.add(scene.add.image(0, 0, 'ui_pause'));
    this.gather = this.add(
      scene.add
        .text(0, 0, 'Hanuman gathers his strength…', { fontFamily: FONT_DISPLAY, color: '#FFF1D0', fontSize: '22px', stroke: INK, strokeThickness: 5, align: 'center' })
        .setOrigin(0.5)
        .setAlpha(0),
    );
    this.dim = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0).setTint(0x0e0a08).setAlpha(0));
    this.parts = new Particles(scene, this.layer, 20);
    st.onLayout((L) => this.layout(L));
  }

  private add<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.layer.add(o);
    return o;
  }

  setMoteKind(kind: string) {
    this.moteIcon.setTexture(`mote_${kind}`);
  }

  layout(L: Layout) {
    const u = Math.max(0.7, Math.min(L.colW / 390, L.H / 700, 2.6));
    this.u = u;
    const left = L.colX + 10 * u;
    const top = 12 * u;
    const fs = 150 / 320;
    this.shFrame.setPosition(left, top).setScale(fs * u);
    this.shFill.setPosition(left + 72 * fs * u, top + 26 * fs * u).setScale(fs * u);
    this.shGlow.setPosition(left + 20 * u, top + 16 * u).setScale((60 * u) / 128);
    this.plaque.setPosition(L.colX + L.colW / 2, top + 19 * u).setScale((132 * u) / 300);
    this.timer.setPosition(L.colX + L.colW / 2, top + 19 * u).setFontSize(Math.round(19 * u));
    this.moteIcon.setPosition(L.colX + L.colW / 2 - 12 * u, top + 50 * u).setScale((22 * u) / (this.moteIcon.width || 1));
    this.moteTxt.setPosition(L.colX + L.colW / 2 + 2 * u, top + 50 * u).setFontSize(Math.round(15 * u));
    this.pauseBtn.setPosition(L.colX + L.colW - 30 * u, top + 18 * u).setScale((44 * u) / 96);
    this.flash.setDisplaySize(L.W, L.H);
    this.dim.setDisplaySize(L.W, L.H);
    const ew = 10 * u;
    const e = this.edge;
    e[0]?.setPosition(L.colX, 0).setDisplaySize(L.colW, ew);
    e[1]?.setPosition(L.colX, L.H - ew).setDisplaySize(L.colW, ew);
    e[2]?.setPosition(L.colX, 0).setDisplaySize(ew, L.H);
    e[3]?.setPosition(L.colX + L.colW - ew, 0).setDisplaySize(ew, L.H);
    this.gather.setPosition(L.colX + L.colW / 2, L.H * 0.42).setFontSize(Math.round(22 * u));
    this.hands.forEach((h, i) => {
      const x = L.colX + L.colW * (i ? 0.78 : 0.22);
      h.img.setPosition(x, L.H * 0.86);
      h.txt.setPosition(x, L.H * 0.86 - 62 * u).setFontSize(Math.round(24 * u));
    });
    if (this.menu) this.buildMenu();
  }

  /** Hit area of the pause icon (≥ 48 css px). */
  inPause(x: number, y: number) {
    if (!this.showPause) return false;
    const r = Math.max(30 * this.u, 28);
    return Math.abs(x - this.pauseBtn.x) < r && Math.abs(y - this.pauseBtn.y) < r + 6 * this.u;
  }

  /** The thumb-zone: anything in the top HUD strip of the pause corner. */
  setHUDVisible(v: boolean) {
    for (const o of [this.shFrame, this.shFill, this.shTip, this.plaque, this.timer, this.moteIcon, this.moteTxt]) o.setVisible(v);
    this.pauseBtn.setVisible(v && this.showPause);
  }

  setShakti(v: number, instant = false) {
    this.shTarget = Math.max(0, Math.min(1, v));
    if (instant) this.shVal = this.shTarget;
  }

  shaktiEvent(kind: 'drain' | 'fill' | 'flicker' | 'boon') {
    if (kind === 'drain') this.shShake = 0.8;
    if (kind === 'flicker') this.shFlicker = 1.2;
    if (kind === 'fill' || kind === 'boon') {
      this.shGlow.setAlpha(1);
      for (let i = 0; i < 10; i++) {
        this.parts.emit({ key: 'p_spark', x: this.shFill.x + Math.random() * 110 * this.u, y: this.shFill.y + 5 * this.u, vy: -60 * this.u, vx: (Math.random() - 0.5) * 60, drag: 2, life: 0.7, s0: this.u * 0.5, s1: 0, tint: 0xffd66a, add: true, spin: 5 });
      }
    }
    if (kind === 'drain') {
      for (let i = 0; i < 10; i++) {
        this.parts.emit({ key: 'p_puff', x: this.shFill.x + Math.random() * 110 * this.u, y: this.shFill.y + 5 * this.u, vy: -30 * this.u, vx: (Math.random() - 0.5) * 30, drag: 1, life: 1.1, s0: this.u * 0.25, s1: this.u * 0.6, a0: 0.7, a1: 0, tint: 0x3a3440 });
      }
    }
  }

  setTimer(txt: string) {
    if (this.timer.text !== txt) this.timer.setText(txt);
  }

  setMotes(n: number) {
    const s = String(n);
    if (this.moteTxt.text !== s) {
      this.moteTxt.setText(s);
      this.moteBump = 1;
    }
  }

  /** a small mote flies from a screen point into the counter */
  flyMote(sx: number, sy: number, key: string) {
    this.parts.emit({ key, x: sx, y: sy, to: { x: this.moteIcon.x, y: this.moteIcon.y }, life: 0.55, s0: (26 * this.u) / (this.moteIcon.width || 1), s1: (20 * this.u) / (this.moteIcon.width || 1), a0: 1, a1: 0.9 });
  }

  // ---------------------------------------------------------------- tap hands
  showHands() {
    if (this.hands.length) return;
    for (let i = 0; i < 2; i++) {
      const img = this.add(this.scene.add.image(0, 0, 'hand').setAlpha(0));
      const txt = this.add(this.scene.add.text(0, 0, 'Tap', { fontFamily: FONT_DISPLAY, color: '#FFF3D6', fontSize: '24px', stroke: INK, strokeThickness: 6 }).setOrigin(0.5).setAlpha(0));
      this.hands.push({ img, txt });
    }
    this.handsOn = true;
    this.handsFade = 0;
    this.layout(this.st.L);
  }

  hideHands() {
    this.handsOn = false;
  }

  // ---------------------------------------------------------------- effects
  flashScreen(color: number, a: number, dur = 0.25) {
    if (this.reducedMotion) a *= 0.35;
    this.flash.setTint(color).setAlpha(a);
    this.flashT = dur;
  }

  edgeFlash() {
    this.edgeT = this.reducedMotion ? 0.6 : 0.9;
  }

  showGather(v: boolean) {
    this.scene.tweens.add({ targets: this.gather, alpha: v ? 1 : 0, duration: v ? 250 : 400 });
  }

  /** Top banner (invader awakening). */
  showBanner(text: string, dur = 2.5, crimson = true) {
    this.banner?.destroy();
    const L = this.st.L;
    const u = this.u;
    const fs = Math.round(17 * u);
    const tx = this.scene.add.text(0, 0, text, { fontFamily: FONT_UI, fontStyle: 'bold', color: '#FFF3D6', fontSize: `${fs}px`, stroke: INK, strokeThickness: 3, align: 'center', wordWrap: { width: L.colW - 60 * u } }).setOrigin(0.5);
    const w = Math.min(L.colW - 16 * u, tx.width + 46 * u);
    const h = tx.height + 26 * u;
    const key = panelTex(this.scene, `panel_banner_${crimson ? 'c' : 'g'}`, 512, 128, crimson ? '#8A1420' : '#3A2414', crimson ? '#E8A317' : VERM);
    const bg = this.scene.add.image(0, 0, key).setDisplaySize(w, h);
    const c = this.scene.add.container(L.colX + L.colW / 2, 92 * u, [bg, tx]).setAlpha(0).setScale(0.6);
    this.add(c);
    this.banner = c;
    this.scene.tweens.add({ targets: c, alpha: 1, scale: 1, duration: 260, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: c, alpha: 0, y: 80 * u, delay: dur * 1000, duration: 350, onComplete: () => c.destroy() });
  }

  toast(text: string) {
    const L = this.st.L;
    const u = this.u;
    const tx = this.scene.add.text(0, 0, text, { fontFamily: FONT_DISPLAY, color: '#FFF3D6', fontSize: `${Math.round(18 * u)}px`, stroke: INK, strokeThickness: 5 }).setOrigin(0.5);
    const c = this.scene.add.container(L.colX + L.colW / 2, L.H * 0.2, [tx]).setAlpha(0);
    this.add(c);
    this.scene.tweens.add({ targets: c, alpha: 1, duration: 250 });
    this.scene.tweens.add({ targets: c, alpha: 0, y: L.H * 0.18, delay: 1800, duration: 500, onComplete: () => c.destroy() });
  }

  /** In-world speech bubble that pops without stopping play. */
  bubble(who: string, text: string) {
    const L = this.st.L;
    const u = this.u;
    const key = bubbleTex(this.scene, `bubble_${who}_${text}`, who, text);
    const img = this.scene.add.image(0, 0, key);
    const s = Math.min((L.colW * 0.86) / img.width, u * 0.62);
    const c = this.scene.add.container(L.colX + L.colW / 2, L.H * 0.27, [img]).setScale(0.2).setAlpha(0);
    this.add(c);
    this.scene.tweens.add({ targets: c, scale: s, alpha: 1, duration: 320, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: c, alpha: 0, scale: s * 0.9, delay: 3000, duration: 400, onComplete: () => c.destroy() });
  }

  /** label of the pause menu's 'map' action */
  exitLabel = 'Story Map';

  /** "Watching u/name" ribbon for replays. */
  setRibbon(text: string | null) {
    this.ribbon?.destroy();
    this.ribbon = null;
    if (!text) return;
    const L = this.st.L;
    const u = this.u;
    const tx = this.scene.add.text(0, 0, text, { fontFamily: FONT_UI, fontStyle: 'bold', color: '#FFF3D6', fontSize: `${Math.round(15 * u)}px` }).setOrigin(0.5);
    const key = panelTex(this.scene, 'panel_ribbon', 512, 96, '#2B1A12', '#D9A93B');
    const bg = this.scene.add.image(0, 0, key).setDisplaySize(tx.width + 40 * u, 36 * u);
    this.ribbon = this.scene.add.container(L.colX + L.colW / 2, L.H - 34 * u, [bg, tx]);
    this.add(this.ribbon);
  }

  // ---------------------------------------------------------------- pause menu
  get menuOpen() {
    return !!this.menu;
  }

  openMenu() {
    if (this.menu) return;
    this.buildMenu();
    this.scene.tweens.add({ targets: this.dim, alpha: 0.55, duration: 200 });
  }

  closeMenu() {
    this.menu?.destroy();
    this.menu = null;
    this.menuBtns = [];
    this.scene.tweens.add({ targets: this.dim, alpha: 0, duration: 150 });
  }

  private buildMenu() {
    this.menu?.destroy();
    const L = this.st.L;
    const u = this.u;
    const pw = Math.min(L.colW - 40 * u, 300 * u);
    const ph = 330 * u;
    const panel = this.scene.add.image(0, 0, panelTex(this.scene, 'panel_menu', 512, 560)).setDisplaySize(pw, ph);
    const title = this.scene.add.text(0, -ph / 2 + 46 * u, 'Paused', { fontFamily: FONT_DISPLAY, color: VERM, fontSize: `${Math.round(30 * u)}px` }).setOrigin(0.5);
    const items: [MenuAction, string, string][] = [
      ['resume', 'Resume', VERM],
      ['restart', 'Restart', '#B8742A'],
      ['map', this.exitLabel, '#1F3A6B'],
      ['sound', this.muted ? 'Sound: off' : 'Sound: on', '#3E7D3A'],
    ];
    const kids: Phaser.GameObjects.GameObject[] = [panel, title];
    this.menuBtns = [];
    items.forEach(([action, label, col], i) => {
      const y = -ph / 2 + 104 * u + i * 56 * u;
      const img = this.scene.add.image(0, y, buttonTex(this.scene, `btn_${col}`, 360, 84, col)).setDisplaySize(pw * 0.72, 48 * u);
      const txt = this.scene.add.text(0, y - 3 * u, label, { fontFamily: FONT_DISPLAY, color: '#FFF3D6', fontSize: `${Math.round(20 * u)}px`, stroke: INK, strokeThickness: 3 }).setOrigin(0.5);
      kids.push(img, txt);
      this.menuBtns.push({ action, img, txt });
    });
    this.menu = this.scene.add.container(L.colX + L.colW / 2, L.H / 2, kids);
    this.add(this.menu);
  }

  /** Returns the menu action under a screen point (if the menu is open). */
  menuHit(x: number, y: number): MenuAction | null {
    if (!this.menu) return null;
    for (const b of this.menuBtns) {
      const bx = this.menu.x + b.img.x;
      const by = this.menu.y + b.img.y;
      if (Math.abs(x - bx) < b.img.displayWidth / 2 && Math.abs(y - by) < b.img.displayHeight / 2 + 4) {
        this.scene.tweens.add({ targets: [b.img, b.txt], scale: '*=0.94', duration: 70, yoyo: true });
        return b.action;
      }
    }
    return null;
  }

  setMuted(m: boolean) {
    this.muted = m;
    const b = this.menuBtns.find((q) => q.action === 'sound');
    b?.txt.setText(m ? 'Sound: off' : 'Sound: on');
  }

  update(dt: number) {
    this.t += dt;
    const u = this.u;
    // shakti flame bar
    const rate = this.shTarget < this.shVal ? 0.7 : 1.2;
    this.shVal += Math.sign(this.shTarget - this.shVal) * Math.min(Math.abs(this.shTarget - this.shVal), rate * dt);
    let v = this.shVal;
    if (this.shFlicker > 0) {
      this.shFlicker -= dt;
      v = this.shVal * (this.reducedMotion ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(this.t * 22)));
    }
    const fw = 236 * v;
    this.shFill.setCrop(0, 0, Math.max(0, fw), 22).setVisible(fw > 1);
    const fs = (150 / 320) * u;
    let ox = 0;
    if (this.shShake > 0) {
      this.shShake -= dt;
      ox = this.reducedMotion ? 0 : Math.sin(this.t * 60) * 3 * u * this.shShake;
    }
    const left = this.st.L.colX + 10 * u + ox;
    this.shFrame.x = left;
    this.shFill.x = left + 72 * fs;
    this.shTip
      .setPosition(this.shFill.x + fw * fs, this.shFill.y + 12 * fs)
      .setScale(((0.5 + v * 0.6) * u * (0.9 + Math.sin(this.t * 13) * 0.1)) / 2.4)
      .setVisible(v > 0.02 && this.shFrame.visible);
    this.shGlow.setAlpha(Math.max(0, this.shGlow.alpha - dt * 1.2) + 0);
    // mote counter bump
    if (this.moteBump > 0) {
      this.moteBump = Math.max(0, this.moteBump - dt * 4);
      this.moteTxt.setScale(1 + this.moteBump * 0.35);
    }
    // overlays
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.flash.setAlpha(Math.max(0, this.flash.alpha - dt * 2.5));
    } else this.flash.setAlpha(0);
    if (this.edgeT > 0) {
      this.edgeT -= dt;
      const a = this.reducedMotion ? 0.5 : Math.min(1, this.edgeT * 2) * (0.6 + 0.4 * Math.sin(this.t * 30));
      for (const e of this.edge) e.setAlpha(Math.max(0, a));
    } else for (const e of this.edge) e.setAlpha(0);
    // hands
    if (this.hands.length) {
      this.handsFade = this.handsOn ? Math.min(1, this.handsFade + dt * 2) : Math.max(0, this.handsFade - dt * 1.5);
      this.hands.forEach((h, i) => {
        const p = 0.5 + 0.5 * Math.sin(this.t * 4 + i * Math.PI);
        h.img.setScale(u * (0.9 + p * 0.12) * (90 / Math.max(72, h.img.height / 1.3)) * 0.6).setAlpha(this.handsFade * (0.75 + p * 0.25)).setFlipX(i === 0);
        h.txt.setAlpha(this.handsFade);
      });
    }
    this.parts.update(dt);
  }
}

