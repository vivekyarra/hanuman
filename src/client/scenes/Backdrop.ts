// Idle painted backdrop behind the DOM menus (story panels, result card, map).
import * as Phaser from 'phaser';
import type { Theme } from '../../shared/types';
import { Backdrop } from '../render/backdrop';
import { Chrome } from '../render/chrome';
import { Particles } from '../render/fx';
import { RES } from '../render/res';
import { Stage } from '../render/stage';
import { THEMES } from '../render/themes';
import { KEYS } from './registry';

export class BackdropScene extends Phaser.Scene {
  private st!: Stage;
  private bd!: Backdrop;
  private theme: Theme = 'sky';
  private day: number | undefined;
  private t = 0;
  private sun: Phaser.GameObjects.Image[] = [];
  private parts!: Particles;

  constructor() {
    super({ key: KEYS.backdrop });
  }

  init(data: { theme?: Theme; day?: number }) {
    this.theme = data.theme && THEMES[data.theme] ? data.theme : 'sky';
    this.day = typeof data.day === 'number' ? data.day : undefined;
  }

  create() {
    this.t = 0;
    this.st = new Stage(this);
    this.bd = new Backdrop(this, this.st.bg, this.theme, this.st.L, this.day === undefined ? {} : { day: this.day });
    this.sun = [];
    if (this.theme === 'sky' && !this.bd.world.celestial) {
      const ADD = Phaser.BlendModes.ADD;
      const halo = this.add.image(0, 0, 'glow_soft').setBlendMode(ADD).setTint(0xff7a2a).setAlpha(0.5);
      const glow = this.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(0xffb84a).setAlpha(0.7);
      const rays = this.add.image(0, 0, 'sun_rays');
      const face = this.add.image(0, 0, 'sun_face');
      this.st.bg.add([halo, glow, rays, face]);
      this.sun = [halo, glow, rays, face];
    }
    this.parts = new Particles(this, this.st.bg, 24);
    this.st.onLayout((L) => this.bd.layout(L));
    new Chrome(this, this.st, this.theme);
  }

  override update(_t: number, delta: number) {
    const dt = Math.min(0.1, delta / 1000);
    this.t += dt;
    const L = this.st.L;
    // a slow, dreamy drift upward through the painted sky
    const cy = 8 + this.t * 0.35;
    this.bd.update(cy, L.ppu, 0.42 + Math.sin(this.t * 0.05) * 0.04, dt);
    const [halo, glow, rays, face] = this.sun;
    if (halo && glow && rays && face) {
      const k = (L.ppu / RES.T) * 0.62;
      const x = L.colW * 0.5;
      const y = L.H * 0.2 + Math.sin(this.t * 0.4) * 4;
      halo.setPosition(x, y).setScale((k * RES.T * 22) / 128);
      glow.setPosition(x, y).setScale((k * RES.T * 9) / 128).setAlpha(0.6 + Math.sin(this.t) * 0.08);
      rays.setPosition(x, y).setScale(k).setRotation(this.t * 0.04);
      face.setPosition(x, y).setScale(k);
      if (Math.random() < dt * 4) {
        const a = Math.random() * Math.PI * 2;
        this.parts.emit({ key: 'p_spark', x: x + Math.cos(a) * k * RES.T * 2.6, y: y + Math.sin(a) * k * RES.T * 2.6, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, life: 1.4, s0: 0, s1: L.ppu / 60, a0: 1, a1: 0, tint: 0xffe08a, add: true, spin: 2 });
      }
    }
    this.parts.update(dt);
  }
}
