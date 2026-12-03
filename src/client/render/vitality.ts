// Hanuman's vitality HUD on the gada days: painted hearts that shatter when he is struck and
// glow back at a shrine, the rage meter (full = the next smash is a shockwave), the combo
// counter, a red hurt vignette (and a low pulse at one heart), and the "Hanuman falls!" beat
// with a desaturated world. Render-only: it reads SimState (hp, maxHp, rage, combo) and events.
// Textures are painted once; shards and sparks come from a fixed pool.
import * as Phaser from 'phaser';
import { COMBAT, type SimState } from '../../shared/sim/engine';
import { Bits } from './bits';
import { addTex, FONT_DISPLAY, ink, INK, makeCanvas, type Ctx } from './paint';
import type { Layout, Stage } from './stage';

const heartPath = (g: Ctx, cx: number, cy: number, w: number) => {
  const h = w * 0.92;
  g.beginPath();
  g.moveTo(cx, cy + h * 0.44);
  g.bezierCurveTo(cx - w * 0.56, cy + h * 0.02, cx - w * 0.52, cy - h * 0.48, cx - w * 0.25, cy - h * 0.48);
  g.bezierCurveTo(cx - w * 0.09, cy - h * 0.48, cx, cy - h * 0.36, cx, cy - h * 0.25);
  g.bezierCurveTo(cx, cy - h * 0.36, cx + w * 0.09, cy - h * 0.48, cx + w * 0.25, cy - h * 0.48);
  g.bezierCurveTo(cx + w * 0.52, cy - h * 0.48, cx + w * 0.56, cy + h * 0.02, cx, cy + h * 0.44);
  g.closePath();
};

const ensureVitalityTextures = (scene: Phaser.Scene) => {
  if (!scene.textures.exists('cb_heart')) {
    const S = 72;
    const { c, g } = makeCanvas(S, S);
    heartPath(g, S / 2, S / 2 + 2, S * 0.86);
    const gr = g.createRadialGradient(S * 0.36, S * 0.32, S * 0.02, S * 0.5, S * 0.55, S * 0.5);
    gr.addColorStop(0, '#FF9A7A');
    gr.addColorStop(0.3, '#E2321E');
    gr.addColorStop(0.75, '#9A0C16');
    gr.addColorStop(1, '#4A040A');
    g.fillStyle = gr;
    g.fill();
    ink(g, 5);
    ink(g, 2.4, '#E8A317');
    // a gem-like specular glint
    g.save();
    g.translate(S * 0.33, S * 0.32);
    g.rotate(-0.6);
    g.beginPath();
    g.ellipse(0, 0, S * 0.11, S * 0.055, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,240,230,0.75)';
    g.fill();
    g.restore();
    addTex(scene, 'cb_heart', c);
  }
  if (!scene.textures.exists('cb_heart_e')) {
    const S = 72;
    const { c, g } = makeCanvas(S, S);
    heartPath(g, S / 2, S / 2 + 2, S * 0.86);
    g.fillStyle = 'rgba(34,14,12,0.72)';
    g.fill();
    ink(g, 5);
    ink(g, 2, '#7A5A30');
    // a hairline crack across the empty socket
    g.beginPath();
    g.moveTo(S * 0.5, S * 0.22);
    g.lineTo(S * 0.44, S * 0.4);
    g.lineTo(S * 0.56, S * 0.52);
    g.lineTo(S * 0.48, S * 0.74);
    ink(g, 1.6, 'rgba(160,120,80,0.7)');
    addTex(scene, 'cb_heart_e', c);
  }
  if (!scene.textures.exists('cb_vignette')) {
    const S = 256;
    const { c, g } = makeCanvas(S, S);
    const gr = g.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.72);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.55, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    addTex(scene, 'cb_vignette', c);
  }
  if (!scene.textures.exists('cb_rageframe')) {
    const W = 256;
    const H = 36;
    const { c, g } = makeCanvas(W, H);
    g.beginPath();
    g.roundRect(3, 3, W - 6, H - 6, 12);
    g.fillStyle = 'rgba(30,16,10,0.85)';
    g.fill();
    ink(g, 5);
    g.beginPath();
    g.roundRect(8, 8, W - 16, H - 16, 8);
    ink(g, 2, '#D9A93B');
    addTex(scene, 'cb_rageframe', c);
  }
  if (!scene.textures.exists('cb_ragefill')) {
    const W = 256;
    const H = 20;
    const { c, g } = makeCanvas(W, H);
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, '#8A1410');
    gr.addColorStop(0.45, '#E2501E');
    gr.addColorStop(0.85, '#FFA020');
    gr.addColorStop(1, '#FFE27A');
    g.fillStyle = gr;
    g.beginPath();
    g.roundRect(0, 0, W, H, 7);
    g.fill();
    const hl = g.createLinearGradient(0, 0, 0, H);
    hl.addColorStop(0, 'rgba(255,255,255,0.45)');
    hl.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.fillStyle = hl;
    g.fillRect(0, 0, W, H);
    addTex(scene, 'cb_ragefill', c);
  }
};

type Heart = { socket: Phaser.GameObjects.Image; full: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; on: boolean; jig: number; pop: number; bx: number; by: number };

export class VitalityHud {
  private scene: Phaser.Scene;
  private st: Stage;
  private rm: boolean;
  private u = 1;
  private hearts: Heart[] = [];
  private rageFrame: Phaser.GameObjects.Image;
  private rageFill: Phaser.GameObjects.Image;
  private rageGlow: Phaser.GameObjects.Image;
  private rageLabel: Phaser.GameObjects.Text;
  private combo: Phaser.GameObjects.Text;
  private vignette: Phaser.GameObjects.Image;
  private bits: Bits;
  private prevHp: number;
  private rageShown = 0;
  private rageFlash = 0;
  private comboPop = 0;
  private comboA = 0;
  private vigA = 0;
  private vigColor = 0xc8141e;
  private t = 0;
  private felledT = -1;
  private felledCard: Phaser.GameObjects.Container | null = null;
  private cms: { active: boolean; colorMatrix: Phaser.Display.ColorMatrix }[] | null = null;
  /** world desaturation 0..1 (the felled beat) */
  desat = 0;

  constructor(scene: Phaser.Scene, st: Stage, maxHp: number, reducedMotion: boolean) {
    this.scene = scene;
    this.st = st;
    this.rm = reducedMotion;
    this.prevHp = maxHp;
    ensureVitalityTextures(scene);
    const ADD = Phaser.BlendModes.ADD;
    const ui = st.ui;
    this.vignette = scene.add.image(0, 0, 'cb_vignette').setOrigin(0, 0).setTint(0xc8141e).setAlpha(0);
    ui.add(this.vignette);
    for (let i = 0; i < maxHp; i++) {
      const glow = scene.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(0xff4a2a).setAlpha(0);
      const socket = scene.add.image(0, 0, 'cb_heart_e');
      const full = scene.add.image(0, 0, 'cb_heart');
      ui.add([glow, socket, full]);
      this.hearts.push({ socket, full, glow, on: true, jig: 0, pop: 0, bx: 0, by: 0 });
    }
    this.rageGlow = scene.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(0xffa020).setAlpha(0);
    this.rageFrame = scene.add.image(0, 0, 'cb_rageframe').setOrigin(0, 0.5);
    this.rageFill = scene.add.image(0, 0, 'cb_ragefill').setOrigin(0, 0.5);
    this.rageLabel = scene.add.text(0, 0, 'Rage', { fontFamily: FONT_DISPLAY, color: '#F3E3C3', fontSize: '11px', stroke: INK, strokeThickness: 3 }).setOrigin(0, 0.5);
    this.combo = scene.add.text(0, 0, '', { fontFamily: FONT_DISPLAY, color: '#FFE27A', fontSize: '18px', stroke: INK, strokeThickness: 5 }).setOrigin(0, 0.5).setAlpha(0);
    ui.add([this.rageGlow, this.rageFrame, this.rageFill, this.rageLabel, this.combo]);
    this.bits = new Bits(scene, ui, 64);
    st.onLayout((L) => this.layout(L));
  }

  private layout(L: Layout) {
    const u = Math.max(0.7, Math.min(L.colW / 390, L.H / 700, 2.6));
    this.u = u;
    this.vignette.setPosition(L.colX, 0).setDisplaySize(L.colW, L.H);
    const left = L.colX + 14 * u;
    const hy = 12 * u + 47 * u;
    this.hearts.forEach((h, i) => {
      const x = left + 10 * u + i * 23 * u;
      h.bx = x;
      h.by = hy;
      for (const o of [h.socket, h.full]) o.setPosition(x, hy).setScale((21 * u) / 72);
      h.glow.setPosition(x, hy).setScale((44 * u) / 128);
    });
    const ry = hy + 20 * u;
    this.rageFrame.setPosition(left, ry).setDisplaySize(100 * u, 13 * u);
    this.rageFill.setPosition(left + 4 * u, ry).setScale((92 * u) / 256, (7 * u) / 20);
    this.rageGlow.setPosition(left + 50 * u, ry).setScale((150 * u) / 128, (36 * u) / 128);
    this.rageLabel.setPosition(left + 104 * u, ry).setFontSize(Math.round(11 * u));
    this.combo.setPosition(left + 10 * u + this.hearts.length * 23 * u, hy).setFontSize(Math.round(18 * u));
  }

  /** heart centre (screen px) */
  private heartXY(i: number) {
    const h = this.hearts[i];
    return { x: h?.bx ?? 0, y: h?.by ?? 0 };
  }

  onEvents(s: SimState, ev: readonly string[]) {
    if (s.hp < this.prevHp) this.shatter(s.hp, this.prevHp);
    else if (s.hp > this.prevHp && !ev.includes('respawn')) this.restore(this.prevHp, s.hp);
    else if (s.hp > this.prevHp) this.restore(this.prevHp, s.hp, true);
    this.prevHp = s.hp;
    for (const e of ev) {
      switch (e) {
        case 'heroHit':
          this.vigColor = 0xc8141e;
          this.vigA = this.rm ? 0.35 : 0.75;
          break;
        case 'heal':
          this.vigColor = 0xffc040;
          this.vigA = this.rm ? 0.2 : 0.4;
          break;
        case 'combo':
          this.combo.setText(`x${s.combo}`);
          this.comboPop = 1;
          this.comboA = 1;
          break;
        case 'rageFull':
          this.rageFlash = 1;
          for (let i = 0; i < 12; i++) this.spark(this.rageFrame.x + Math.random() * 100 * this.u, this.rageFrame.y, 0xffc040);
          break;
        case 'rageSmash':
          this.rageFlash = 1.4;
          this.rageShown = 1;
          break;
        case 'heroFelled':
          this.felled();
          break;
        default:
          break;
      }
    }
  }

  private spark(x: number, y: number, tint: number) {
    const u = this.u;
    this.bits.emit({ key: 'p_dot', x, y, vx: (Math.random() - 0.5) * 80 * u, vy: -(30 + Math.random() * 90) * u, drag: 2, life: 0.6 + Math.random() * 0.3, s0: u * (0.3 + Math.random() * 0.3), s1: 0, tint, add: true });
  }

  /** hearts [from, to) break: a white flash, then shards fall away */
  private shatter(from: number, to: number) {
    const u = this.u;
    for (let i = from; i < to; i++) {
      const h = this.hearts[i];
      if (!h) continue;
      h.on = false;
      h.jig = 1;
      h.full.setVisible(false);
      h.glow.setAlpha(1).setTint(0xfff0e0);
      const { x, y } = this.heartXY(i);
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
        const sp = (60 + Math.random() * 110) * u;
        this.bits.emit({ key: 'p_chunk', x: x + (Math.random() - 0.5) * 8 * u, y: y + (Math.random() - 0.5) * 8 * u, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 520 * u, life: 0.7 + Math.random() * 0.3, s0: (u * (0.25 + Math.random() * 0.25)) * (k % 3 ? 1 : 1.4), s1: u * 0.1, a0: 1, a1: 0.6, tint: k % 3 ? 0xc8141e : k % 2 ? 0xe8a317 : 0x6a0810, spin: (Math.random() - 0.5) * 16 });
      }
      for (let k = 0; k < 5; k++) this.spark(x, y, 0xff6a3a);
    }
  }

  /** hearts [from, to) come back: gold shimmer (instant on a respawn) */
  private restore(from: number, to: number, quiet = false) {
    for (let i = from; i < to; i++) {
      const h = this.hearts[i];
      if (!h) continue;
      h.on = true;
      h.full.setVisible(true);
      h.pop = quiet ? 0 : 1;
      if (quiet) continue;
      h.glow.setAlpha(1).setTint(0xffd060);
      const { x, y } = this.heartXY(i);
      for (let k = 0; k < 6; k++) this.spark(x + (Math.random() - 0.5) * 14 * this.u, y + 6 * this.u, 0xffd66a);
    }
    if (!quiet) for (let i = 0; i < this.hearts.length; i++) this.hearts[i]?.glow.setAlpha(Math.max(this.hearts[i]?.glow.alpha ?? 0, 0.6)).setTint(0xffd060);
  }

  /** "Hanuman falls!": the world drains of colour while he collapses */
  private felled() {
    this.felledT = 0;
    this.vigColor = 0x8a0a10;
    this.vigA = 1;
    this.felledCard?.destroy();
    const L = this.st.L;
    const u = this.u;
    const t = this.scene.add.text(0, 0, 'Hanuman falls!', { fontFamily: FONT_DISPLAY, color: '#FF7A5A', fontSize: `${Math.round(34 * u)}px`, stroke: INK, strokeThickness: Math.round(7 * u) }).setOrigin(0.5);
    const sub = this.scene.add.text(0, 30 * u, 'He rises again at the shrine', { fontFamily: FONT_DISPLAY, color: '#F3E3C3', fontSize: `${Math.round(15 * u)}px`, stroke: INK, strokeThickness: Math.round(4 * u) }).setOrigin(0.5);
    const c = this.scene.add.container(L.colX + L.colW / 2, L.H * 0.29, [t, sub]).setAlpha(0).setScale(this.rm ? 1 : 1.6);
    this.st.ui.add(c);
    this.felledCard = c;
    this.scene.tweens.add({ targets: c, alpha: 1, scale: 1, duration: this.rm ? 150 : 380, ease: 'Cubic.Out' });
    this.scene.tweens.add({
      targets: c,
      alpha: 0,
      delay: 1500,
      duration: 450,
      onComplete: () => {
        c.destroy();
        if (this.felledCard === c) this.felledCard = null;
      },
    });
  }

  /** seconds since the felling (-1 = none in progress) */
  get felledAge() {
    return this.felledT;
  }

  private applyDesat(k: number) {
    if (k <= 0.002) {
      if (this.cms) for (const m of this.cms) m.active = false;
      return;
    }
    if (!this.cms) {
      this.cms = [];
      try {
        for (const cam of [this.st.bgCam, this.st.worldCam]) {
          const f = cam.filters?.external.addColorMatrix();
          if (f) this.cms.push(f);
        }
      } catch {
        /* canvas renderer: no filters, the vignette carries the beat */
      }
    }
    for (const m of this.cms) {
      m.active = true;
      m.colorMatrix.saturate(-k);
      m.colorMatrix.brightness(1 - 0.22 * k, true);
    }
  }

  update(dt: number, s: SimState) {
    this.t += dt;
    const u = this.u;
    // felled beat: colour drains for ~1.6 s, then floods back as he reforms
    if (this.felledT >= 0) {
      this.felledT += dt;
      const f = this.felledT;
      this.desat = f < 0.3 ? f / 0.3 : f < 1.5 ? 1 : Math.max(0, 1 - (f - 1.5) / 0.6);
      if (s.dead === 0 && f > 0.4) this.desat = Math.min(this.desat, Math.max(0, 1 - (f - 0.4) * 3));
      if (this.desat <= 0 && f > 0.4) this.felledT = -1;
    } else this.desat = 0;
    this.applyDesat(this.rm ? this.desat * 0.6 : this.desat);
    // hearts: a jolt when one breaks, a pop when one returns, a weak pulse on the last one
    const low = s.hp === 1 && s.maxHp > 1 && s.dead === 0;
    this.hearts.forEach((h, i) => {
      h.jig = Math.max(0, h.jig - dt * 3);
      h.pop = Math.max(0, h.pop - dt * 2.5);
      const jx = this.rm ? 0 : Math.sin(this.t * 70 + i) * h.jig * 4 * u;
      const beat = low && h.on && !this.rm ? 1 + 0.12 * Math.max(0, Math.sin(this.t * 7)) : 1;
      const sc = ((21 * u) / 72) * (1 + h.pop * 0.35) * beat;
      h.full.setScale(sc).setX(h.bx + jx);
      h.socket.setX(h.bx + jx);
      h.glow.setAlpha(Math.max(low && h.on ? 0.35 + 0.25 * Math.sin(this.t * 7) : 0, h.glow.alpha - dt * 2.2));
      if (low && h.on) h.glow.setTint(0xff3a1a);
    });
    // rage meter
    const want = s.rage / COMBAT.rageMax;
    this.rageShown += (want - this.rageShown) * Math.min(1, dt * (want < this.rageShown ? 6 : 9));
    const full = s.rage >= COMBAT.rageMax;
    this.rageFill.setCrop(0, 0, Math.max(0, 256 * this.rageShown), 20).setVisible(this.rageShown > 0.01);
    this.rageFlash = Math.max(0, this.rageFlash - dt * 1.5);
    const pulse = full ? 0.55 + 0.35 * Math.sin(this.t * (this.rm ? 3 : 9)) : 0;
    this.rageGlow.setAlpha(Math.min(1, pulse + this.rageFlash * 0.8)).setTint(this.rageFlash > 0.5 ? 0xfff0c0 : 0xffa020);
    this.rageLabel.setColor(full ? '#FFE27A' : '#F3E3C3').setText(full ? 'Rage!' : 'Rage');
    if (full && !this.rm && Math.random() < dt * 18) this.spark(this.rageFrame.x + Math.random() * 100 * u, this.rageFrame.y - 3 * u, Math.random() < 0.5 ? 0xffa020 : 0xff5a1a);
    // combo counter: pops on each chained blow, fades when the chain cools
    this.comboPop = Math.max(0, this.comboPop - dt * 4);
    if (s.combo < 2) this.comboA = Math.max(0, this.comboA - dt * 2.5);
    this.combo.setAlpha(this.comboA).setScale(1 + this.comboPop * 0.6);
    // hurt / heal vignette (a slow red pulse while on the last heart)
    this.vigA = Math.max(0, this.vigA - dt * (this.felledT >= 0 ? 0.8 : 2.2));
    const lowA = low ? 0.16 + 0.1 * Math.sin(this.t * 7) : 0;
    const a = Math.max(this.vigA, lowA);
    this.vignette.setTint(this.vigA >= lowA ? this.vigColor : 0xc8141e).setAlpha(a);
    this.bits.update(dt);
  }
}
