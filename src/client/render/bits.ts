// A small fixed pool of particle images for the combat layers (world FX and the vitality HUD).
// Nothing is allocated per hit: emit() recycles the oldest free (or oldest live) image.
import * as Phaser from 'phaser';

type Bit = { o: Phaser.GameObjects.Image; alive: boolean; t: number; life: number; vx: number; vy: number; g: number; drag: number; spin: number; s0: number; s1: number; a0: number; a1: number };
export type BitOpts = { key: string; x: number; y: number; vx?: number; vy?: number; g?: number; drag?: number; life: number; s0: number; s1?: number; a0?: number; a1?: number; tint?: number; add?: boolean; spin?: number; rot?: number };

export class Bits {
  private pool: Bit[] = [];
  private next = 0;
  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, n: number) {
    for (let i = 0; i < n; i++) {
      const o = scene.add.image(0, 0, 'p_dot').setVisible(false);
      layer.add(o);
      this.pool.push({ o, alive: false, t: 0, life: 1, vx: 0, vy: 0, g: 0, drag: 0, spin: 0, s0: 1, s1: 1, a0: 1, a1: 0 });
    }
  }
  objects() {
    return this.pool.map((b) => b.o);
  }
  emit(e: BitOpts) {
    let b: Bit | undefined;
    for (let k = 0; k < this.pool.length; k++) {
      const c = this.pool[(this.next + k) % this.pool.length];
      if (c && !c.alive) {
        b = c;
        this.next = (this.next + k + 1) % this.pool.length;
        break;
      }
    }
    if (!b) {
      b = this.pool[this.next];
      this.next = (this.next + 1) % this.pool.length;
    }
    if (!b) return;
    b.alive = true;
    b.t = 0;
    b.life = e.life;
    b.vx = e.vx ?? 0;
    b.vy = e.vy ?? 0;
    b.g = e.g ?? 0;
    b.drag = e.drag ?? 0;
    b.spin = e.spin ?? 0;
    b.s0 = e.s0;
    b.s1 = e.s1 ?? e.s0;
    b.a0 = e.a0 ?? 1;
    b.a1 = e.a1 ?? 0;
    b.o.setTexture(e.key).setPosition(e.x, e.y).setVisible(true).setTint(e.tint ?? 0xffffff).setRotation(e.rot ?? 0).setScale(e.s0).setAlpha(b.a0);
    b.o.setBlendMode(e.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
  }
  update(dt: number) {
    for (const b of this.pool) {
      if (!b.alive) continue;
      b.t += dt;
      const k = b.t / b.life;
      if (k >= 1) {
        b.alive = false;
        b.o.setVisible(false);
        continue;
      }
      b.vx *= 1 - b.drag * dt;
      b.vy = (b.vy + b.g * dt) * (1 - b.drag * dt);
      b.o.x += b.vx * dt;
      b.o.y += b.vy * dt;
      b.o.rotation += b.spin * dt;
      b.o.setScale(b.s0 + (b.s1 - b.s0) * k).setAlpha(b.a0 + (b.a1 - b.a0) * k);
    }
  }
  clear() {
    for (const b of this.pool) {
      b.alive = false;
      b.o.setVisible(false);
    }
  }
}
