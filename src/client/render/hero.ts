// Animated Hanuman: pose textures + squash/stretch + verlet tail + power auras.
import * as Phaser from 'phaser';
import { BODY, ensureHero, HERO_BOX, heroKey, type HeroForm, type HeroPose } from './heroArt';
import type { Particles } from './fx';
import { GOLD_N, INK_N } from './paint';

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
};

const BODY_N = parseInt(BODY.replace('#', ''), 16);

export class HeroView {
  private scene: Phaser.Scene;
  private U: number;
  readonly form: HeroForm;
  private body: Phaser.GameObjects.Image;
  private tail: Phaser.GameObjects.Graphics;
  private auraGrow: Phaser.GameObjects.Image;
  private auraShrink: Phaser.GameObjects.Image;
  private petals: Phaser.GameObjects.Image[] = [];
  readonly saffron: Phaser.GameObjects.Image;
  private pts: { x: number; y: number; px: number; py: number }[] = [];
  private squashT = 0;
  private squashX = 1;
  private squashY = 1;
  private blinkT = 2;
  private t = 0;
  private alpha = 1;
  private fade = 0;
  private trailT = 0;
  goldenTail: boolean;
  /** extra visual scale (Day 18 grows with each ledge) */
  extraScale = 1;
  private parts: Particles | null;
  private last: HeroInput | null = null;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, U: number, form: HeroForm, goldenTail: boolean, parts: Particles | null) {
    this.scene = scene;
    this.U = U;
    this.form = form;
    this.goldenTail = goldenTail;
    this.parts = parts;
    ensureHero(scene, form, U);
    this.saffron = scene.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9a2a).setAlpha(0);
    this.auraGrow = scene.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc040).setAlpha(0);
    this.auraShrink = scene.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0x60a0ff).setAlpha(0);
    this.tail = scene.add.graphics();
    this.body = scene.add.image(0, 0, heroKey(form, 'idle', false)).setOrigin(0.5, HERO_BOX.FEET / HERO_BOX.H);
    layer.add([this.saffron, this.auraGrow, this.auraShrink, this.tail, this.body]);
    for (let i = 0; i < 6; i++) {
      const p = scene.add.image(0, 0, 'p_petal').setTint(0x7fb0ff).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
      layer.add(p);
      this.petals.push(p);
    }
    for (let i = 0; i < 4; i++) this.pts.push({ x: 0, y: 0, px: 0, py: 0 });
  }

  /** world-px position of the feet */
  get px() {
    return this.body.x;
  }
  get py() {
    return this.body.y;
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
  }

  /** "gathering strength": dissolve into golden motes */
  dissolve() {
    this.fade = -1;
    if (!this.parts || !this.last) return;
    const U = this.U;
    for (let i = 0; i < 26; i++) {
      this.parts.emit({
        key: i % 3 ? 'p_dot' : 'p_spark',
        x: this.body.x + (Math.random() - 0.5) * U * 0.7,
        y: this.body.y - Math.random() * U * 0.9,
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
    this.resetTail(x * this.U, -y * this.U);
    if (!this.parts) return;
    const U = this.U;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = U * 1.4;
      this.parts.emit({
        key: 'p_spark',
        x: x * U + Math.cos(a) * r,
        y: -y * U - U * 0.5 + Math.sin(a) * r,
        to: { x: x * U, y: -y * U - U * 0.5 },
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

  private resetTail(x: number, y: number) {
    for (const p of this.pts) {
      p.x = p.px = x;
      p.y = p.py = y;
    }
  }

  update(dt: number, h: HeroInput) {
    this.last = h;
    this.t += dt;
    const U = this.U;
    const sc = h.scale * this.extraScale;
    // pose
    let pose: HeroPose = 'idle';
    let facing = h.facing;
    if (!h.grounded && h.wall !== 0) {
      pose = 'cling';
      facing = h.wall > 0 ? 1 : -1;
    } else if (!h.grounded) pose = h.vy > 1 ? 'leap' : 'fall';
    this.blinkT -= dt;
    if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 2.5;
    const blink = this.blinkT < 0;
    this.body.setTexture(heroKey(this.form, pose, blink));
    // squash & stretch
    let sx = 1;
    let sy = 1;
    if (this.squashT > 0) {
      this.squashT -= dt;
      const k = Math.max(0, this.squashT / 0.1);
      sx = 1 + (this.squashX - 1) * k;
      sy = 1 + (this.squashY - 1) * k;
    } else if (h.grounded) {
      const b = Math.sin(this.t * 3.2) * 0.025;
      sy = 1 + b;
      sx = 1 - b * 0.5;
    }
    const X = h.x * U;
    const Y = -h.y * U;
    const tilt = !h.grounded && pose !== 'cling' ? Math.max(-0.25, Math.min(0.25, -h.vy * 0.012)) * facing : 0;
    this.body.setPosition(X, Y).setScale(sx * sc * facing, sy * sc).setRotation(tilt);
    // fade (dissolve / reform)
    if (this.fade < 0) this.alpha = Math.max(0, this.alpha - dt * 5);
    else if (this.fade > 0) {
      this.alpha = Math.min(1, this.alpha + dt * 4);
      if (this.alpha >= 1) this.fade = 0;
    }
    const vis = h.hidden ? 0 : this.alpha;
    this.body.setAlpha(vis);
    this.tail.setAlpha(vis);
    // auras
    const pulse = 0.85 + Math.sin(this.t * 8) * 0.15;
    this.auraGrow.setPosition(X, Y - U * 0.5 * sc).setScale((U * 2.6 * sc) / 128).setAlpha(h.power === 'grow' ? 0.75 * pulse * vis : 0);
    this.auraShrink.setPosition(X, Y - U * 0.4 * sc).setScale((U * 2.2) / 128).setAlpha(h.power === 'shrink' ? 0.7 * pulse * vis : 0);
    this.petals.forEach((p, i) => {
      const a = this.t * 2.5 + (i / this.petals.length) * Math.PI * 2;
      const r = U * 0.55;
      p.setPosition(X + Math.cos(a) * r, Y - U * 0.35 + Math.sin(a) * r * 0.5)
        .setRotation(a + Math.PI / 2)
        .setScale(U / 90)
        .setAlpha(h.power === 'shrink' ? 0.8 * vis : 0);
    });
    this.saffron.setPosition(X, Y - U * 0.45 * sc).setScale((U * 2.4 * sc) / 128);
    this.drawTail(dt, X, Y, sc * sx, sc * sy, facing, pose, vis);
  }

  private drawTail(dt: number, X: number, Y: number, scx: number, scy: number, facing: number, pose: HeroPose, vis: number) {
    const U = this.U;
    const ax = X - facing * U * 0.17 * scx;
    const ay = Y - U * (this.form === 'child' ? 0.32 : 0.4) * scy;
    const seg = U * 0.24 * scx;
    const p0 = this.pts[0];
    if (!p0) return;
    if (p0.x === 0 && p0.y === 0) this.resetTail(ax, ay);
    p0.x = ax;
    p0.y = ay;
    const h = Math.min(dt, 1 / 30);
    // verlet integrate: buoyant (tails curl up and back), damped
    for (let i = 1; i < this.pts.length; i++) {
      const p = this.pts[i];
      if (!p) continue;
      const vx = (p.x - p.px) * 0.86;
      const vy = (p.y - p.py) * 0.86;
      p.px = p.x;
      p.py = p.y;
      const sway = Math.sin(this.t * 2.4 + i) * U * 0.6;
      p.x += vx + (-facing * U * 5 + sway) * h * h * i;
      p.y += vy + (-U * (pose === 'fall' ? 9 : 6)) * h * h * i;
    }
    for (let it = 0; it < 4; it++) {
      for (let i = 1; i < this.pts.length; i++) {
        const a = this.pts[i - 1];
        const b = this.pts[i];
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
    // sample Catmull-Rom through the points, then add the curl at the tip
    const samples: [number, number, number][] = [];
    const P = this.pts;
    const n = P.length;
    for (let i = 0; i < n - 1; i++) {
      const a = P[Math.max(0, i - 1)];
      const b = P[i];
      const c = P[i + 1];
      const d = P[Math.min(n - 1, i + 2)];
      if (!a || !b || !c || !d) continue;
      for (let k = 0; k < 6; k++) {
        const t = k / 6;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (2 * b.x + (-a.x + c.x) * t + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * t2 + (-a.x + 3 * b.x - 3 * c.x + d.x) * t3);
        const y = 0.5 * (2 * b.y + (-a.y + c.y) * t + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * t2 + (-a.y + 3 * b.y - 3 * c.y + d.y) * t3);
        samples.push([x, y, 1 - (i * 6 + k) / ((n - 1) * 6) * 0.35]);
      }
    }
    const last = P[n - 1];
    const prev = P[n - 2];
    if (last && prev) {
      let ang = Math.atan2(last.y - prev.y, last.x - prev.x);
      let x = last.x;
      let y = last.y;
      const cr = U * 0.13 * scx;
      for (let k = 0; k < 10; k++) {
        ang += facing * 0.42;
        x += Math.cos(ang) * cr * (1 - k * 0.06);
        y += Math.sin(ang) * cr * (1 - k * 0.06);
        samples.push([x, y, 0.62 - k * 0.03]);
      }
    }
    const g = this.tail;
    g.clear();
    if (vis <= 0) return;
    const r0 = U * 0.062 * scx;
    const ol = U * 0.042 * Math.max(0.6, scx);
    const col = this.goldenTail ? 0xffc93a : BODY_N;
    g.fillStyle(INK_N, 1);
    for (const [x, y, k] of samples) g.fillCircle(x, y, r0 * k + ol);
    g.fillStyle(col, 1);
    for (const [x, y, k] of samples) g.fillCircle(x, y, r0 * k);
    // golden tail cosmetic: glitter trail
    if (this.goldenTail && this.parts && last) {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.05;
        this.parts.emit({ key: 'p_spark', x: last.x, y: last.y, vx: (Math.random() - 0.5) * 20, vy: 15, life: 0.6, s0: U / 70, s1: 0, tint: GOLD_N, add: true, spin: 4 });
      }
    }
  }

  setSaffronGlow(a: number) {
    this.saffron.setAlpha(a);
  }

  destroy() {
    this.body.destroy();
    this.tail.destroy();
    this.auraGrow.destroy();
    this.auraShrink.destroy();
    this.saffron.destroy();
    for (const p of this.petals) p.destroy();
    void this.scene;
  }
}
