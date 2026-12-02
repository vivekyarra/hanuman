// Pooled particle system (hard cap) — plain Images with hand-rolled motion.
import * as Phaser from 'phaser';

export type Emit = {
  key: string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  /** gravity px/s² (positive = down) */
  g?: number;
  drag?: number;
  life: number;
  s0: number;
  s1?: number;
  a0?: number;
  a1?: number;
  tint?: number;
  add?: boolean;
  rot?: number;
  spin?: number;
  /** fly toward a target (screen-space HUD particles) */
  to?: { x: number; y: number };
};

type P = Emit & { o: Phaser.GameObjects.Image; t: number; alive: boolean; sx: number; sy: number };

export class Particles {
  private pool: P[] = [];
  private next = 0;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, max: number) {
    for (let i = 0; i < max; i++) {
      const o = scene.add.image(0, 0, 'p_dot').setVisible(false);
      layer.add(o);
      this.pool.push({ key: 'p_dot', x: 0, y: 0, life: 1, s0: 1, o, t: 0, alive: false, sx: 0, sy: 0 });
    }
  }

  get size() {
    return this.pool.length;
  }

  emit(e: Emit) {
    if (!this.pool.length) return;
    let p: P | undefined;
    for (let k = 0; k < this.pool.length; k++) {
      const c = this.pool[(this.next + k) % this.pool.length];
      if (c && !c.alive) {
        p = c;
        this.next = (this.next + k + 1) % this.pool.length;
        break;
      }
    }
    if (!p) {
      p = this.pool[this.next];
      this.next = (this.next + 1) % this.pool.length;
    }
    if (!p) return;
    const o = p.o;
    Object.assign(p, { vx: 0, vy: 0, g: 0, drag: 0, s1: e.s0, a0: 1, a1: 0, rot: 0, spin: 0, tint: 0xffffff, add: false, to: undefined }, e);
    p.t = 0;
    p.alive = true;
    p.sx = e.x;
    p.sy = e.y;
    o.setTexture(e.key).setPosition(e.x, e.y).setVisible(true).setTint(e.tint ?? 0xffffff);
    o.setBlendMode(e.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    o.setRotation(e.rot ?? 0).setScale(e.s0).setAlpha(e.a0 ?? 1);
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) {
        p.alive = false;
        p.o.setVisible(false);
        continue;
      }
      if (p.to) {
        const e = k * k * (3 - 2 * k);
        const arc = Math.sin(k * Math.PI) * 60;
        p.o.setPosition(p.sx + (p.to.x - p.sx) * e, p.sy + (p.to.y - p.sy) * e - arc);
      } else {
        const drag = p.drag ?? 0;
        p.vx = (p.vx ?? 0) * (1 - drag * dt);
        p.vy = ((p.vy ?? 0) + (p.g ?? 0) * dt) * (1 - drag * dt);
        p.o.x += (p.vx ?? 0) * dt;
        p.o.y += (p.vy ?? 0) * dt;
      }
      p.o.rotation += (p.spin ?? 0) * dt;
      const s1 = p.s1 ?? p.s0;
      p.o.setScale(p.s0 + (s1 - p.s0) * k);
      const a0 = p.a0 ?? 1;
      const a1 = p.a1 ?? 0;
      p.o.setAlpha(a0 + (a1 - a0) * k);
    }
  }

  /** Draw particles above everything else in their layer. */
  toTop(layer: Phaser.GameObjects.Layer) {
    for (const p of this.pool) layer.bringToTop(p.o);
  }

  clear() {
    for (const p of this.pool) {
      p.alive = false;
      p.o.setVisible(false);
    }
  }
}
