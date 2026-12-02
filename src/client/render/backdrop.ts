// Painted parallax backdrop for a theme, drawn in column-local screen space.
import * as Phaser from 'phaser';
import type { Theme } from '../../shared/types';
import { RES } from './res';
import type { Layout } from './stage';
import { ensureTheme, THEMES, themeKey, type ThemeSpec } from './themes';

type Drift = { o: Phaser.GameObjects.Image; vx: number; vy: number; spin: number; base: number; life: number };

export class Backdrop {
  private scene: Phaser.Scene;
  private layer: Phaser.GameObjects.Layer;
  readonly theme: Theme;
  readonly spec: ThemeSpec;
  private sky: Phaser.GameObjects.Image[] = [];
  private stars: Phaser.GameObjects.TileSprite | null = null;
  private far: Phaser.GameObjects.Image;
  private mid: Phaser.GameObjects.TileSprite;
  private near: Phaser.GameObjects.TileSprite;
  private rain: Phaser.GameObjects.TileSprite | null = null;
  private flash: Phaser.GameObjects.Image;
  private elephant: Phaser.GameObjects.Image | null = null;
  private birds: { o: Phaser.GameObjects.Image; x: number; y: number; v: number; t: number }[] = [];
  private drift: Drift[] = [];
  private L: Layout;
  private t = 0;
  private flashT = 0;
  private lastFlash = -10;
  private elephantT = -1;
  private elephantGone = false;
  reducedMotion = false;
  /** extra warm glow overlay driven by the sun (day 1) */
  readonly warm: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, theme: Theme, L: Layout) {
    this.scene = scene;
    this.layer = layer;
    this.theme = theme;
    this.spec = THEMES[theme];
    this.L = L;
    ensureTheme(scene, theme);
    for (let i = 0; i < 3; i++) this.sky.push(this.add(scene.add.image(0, 0, themeKey(theme, `sky${i}`)).setOrigin(0, 0)));
    if (this.spec.extras.includes('stars')) this.stars = this.add(scene.add.tileSprite(0, 0, 4, 4, 'bg_stars').setOrigin(0, 0));
    this.far = this.add(scene.add.image(0, 0, themeKey(theme, 'far')).setOrigin(0.5, 1));
    this.mid = this.add(scene.add.tileSprite(0, 0, 4, 4, themeKey(theme, 'mid')).setOrigin(0, 0).setAlpha(this.spec.midAlpha).setTint(this.spec.midTint));
    this.warm = this.add(scene.add.image(0, 0, 'glow_soft').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb040).setAlpha(0));
    this.near = this.add(scene.add.tileSprite(0, 0, 4, 4, themeKey(theme, 'near')).setOrigin(0, 0).setAlpha(this.spec.nearAlpha * 0.8).setTint(this.spec.midTint));
    if (this.spec.extras.includes('rain')) {
      if (!scene.textures.exists('bg_rain')) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const g = c.getContext('2d');
        if (g) {
          g.strokeStyle = 'rgba(200,210,255,0.55)';
          g.lineWidth = 2;
          for (let i = 0; i < 40; i++) {
            const x = (i * 97) % 256;
            const y = (i * 61) % 256;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x - 6, y + 26);
            g.stroke();
          }
          scene.textures.addCanvas('bg_rain', c);
        }
      }
      this.rain = this.add(scene.add.tileSprite(0, 0, 4, 4, 'bg_rain').setOrigin(0, 0).setAlpha(0.55));
    }
    if (this.spec.extras.includes('birds')) {
      for (let i = 0; i < 4; i++) {
        const o = this.add(scene.add.image(0, 0, 'crow0').setTint(0x2b1a12).setAlpha(0.55));
        this.birds.push({ o, x: -100, y: 0, v: 0, t: i * 3.5 + 1 });
      }
    }
    const dk = this.spec.extras.includes('snow') ? 'p_dot' : this.spec.extras.includes('leaves') ? 'p_leaf' : this.spec.extras.includes('embers') || this.spec.extras.includes('fireflies') || this.spec.extras.includes('motes') ? 'p_dot' : this.spec.extras.includes('spray') ? 'p_dot' : '';
    if (dk) {
      const tint = this.spec.extras.includes('leaves') ? 0x5e9a4a : this.spec.extras.includes('embers') ? 0xff8a2a : this.spec.extras.includes('fireflies') ? 0xe8ff80 : this.spec.extras.includes('motes') ? 0xffd66a : 0xffffff;
      const n = 16;
      for (let i = 0; i < n; i++) {
        const o = this.add(scene.add.image(0, 0, dk).setTint(tint));
        if (dk === 'p_dot') o.setBlendMode(Phaser.BlendModes.ADD);
        this.drift.push({ o, vx: 0, vy: 0, spin: 0, base: 0.2 + Math.random() * 0.5, life: -1 });
      }
    }
    this.flash = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0).setAlpha(0).setTint(0xe8ecff));
    this.layout(L);
  }

  private add<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.layer.add(o);
    return o;
  }

  layout(L: Layout) {
    this.L = L;
    const w = L.colW;
    const h = L.H;
    for (const s of this.sky) s.setDisplaySize(w, h);
    const ts = w / 512;
    for (const t of [this.mid, this.near, this.stars, this.rain]) {
      if (!t) continue;
      t.setSize(w, h);
      t.setTileScale(t === this.rain ? Math.max(1, ts) : ts);
    }
    this.far.setScale((w / 1024) * 1.25);
    this.flash.setDisplaySize(w, h);
    this.warm.setDisplaySize(w * 2.2, w * 2.2);
  }

  /** Lightning flash (rate-limited to ≤ 3/s; dimmer with reduced motion). */
  lightning(strength = 1) {
    if (this.t - this.lastFlash < 0.34) return;
    this.lastFlash = this.t;
    this.flashT = 0.12 + 0.18 * strength;
    this.flash.setAlpha((this.reducedMotion ? 0.12 : 0.45) * strength);
  }

  showElephant() {
    if (this.elephantT >= 0) return;
    this.elephantT = 0;
    this.elephant = this.add(this.scene.add.image(0, 0, 'indra').setTint(0xeef0ff).setAlpha(0));
    this.layer.moveBelow(this.elephant, this.mid);
  }

  /** The distant cameo bows out once the real figure takes the stage. */
  hideElephant() {
    this.elephantGone = true;
  }

  /**
   * @param camY world-units y of the view centre
   * @param prog climb progress 0..1
   * @param dt seconds
   */
  update(cy: number, ppu: number, prog: number, dt: number) {
    this.t += dt;
    const w = this.L.colW;
    const h = this.L.H;
    const p = Math.max(0, Math.min(1, prog));
    const a = p < 0.5 ? p * 2 : (p - 0.5) * 2;
    const s0 = this.sky[0];
    const s1 = this.sky[1];
    const s2 = this.sky[2];
    if (s0 && s1 && s2) {
      s0.setAlpha(p < 0.5 ? 1 : 0);
      s1.setAlpha(p < 0.5 ? a : 1);
      s2.setAlpha(p < 0.5 ? 0 : a);
    }
    if (this.stars) {
      this.stars.setAlpha(Math.max(0, 1 - p * 1.8) * 0.9);
      this.stars.tilePositionY = -cy * ppu * 0.05;
    }
    this.far.setPosition(w / 2, h * 1.02 + cy * ppu * 0.12 - 8 * ppu * 0.12);
    const ts = w / 512;
    this.mid.tilePositionY = (-cy * ppu * 0.3) / ts;
    this.mid.tilePositionX = (this.t * 4) / ts;
    this.near.tilePositionY = (-cy * ppu * 0.55) / ts;
    if (this.rain) {
      this.rain.tilePositionY -= dt * 900;
      this.rain.tilePositionX += dt * 200;
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.flash.setAlpha(Math.max(0, this.flash.alpha - dt * 3));
    } else this.flash.setAlpha(0);
    if (this.spec.extras.includes('lightning') && Math.random() < dt * 0.12) this.lightning(0.5);
    // birds glide across the sky in a lazy V
    for (const b of this.birds) {
      b.t -= dt;
      if (b.t <= 0 && b.x < -60) {
        b.x = -40;
        b.y = h * (0.15 + Math.random() * 0.4);
        b.v = w * (0.05 + Math.random() * 0.05);
        b.t = 8 + Math.random() * 10;
      }
      if (b.v > 0) {
        b.x += b.v * dt;
        if (b.x > w + 60) {
          b.x = -100;
          b.v = 0;
        }
      }
      const f = Math.floor(this.t * 6 + b.y) % 3;
      b.o.setTexture(`crow${f}`).setPosition(b.x, b.y + Math.sin(this.t * 2 + b.y) * 6).setScale((ppu * 0.45) / RES.T).setVisible(b.v > 0);
    }
    // drifting particles (snow, leaves, embers, fireflies, sun dust)
    const ex = this.spec.extras;
    for (const d of this.drift) {
      if (d.life <= 0) {
        d.o.setPosition(Math.random() * w, ex.includes('embers') ? h + 10 : ex.includes('snow') || ex.includes('leaves') ? -10 : Math.random() * h);
        d.vx = (Math.random() - 0.5) * 20 + (ex.includes('leaves') ? 25 : 0);
        d.vy = ex.includes('embers') ? -30 - Math.random() * 30 : ex.includes('snow') ? 25 + Math.random() * 25 : ex.includes('leaves') ? 35 + Math.random() * 20 : (Math.random() - 0.5) * 10;
        d.spin = (Math.random() - 0.5) * 3;
        d.life = 6 + Math.random() * 8;
        d.o.setScale((ppu / 64) * (ex.includes('leaves') ? 0.35 : 0.25) * (0.6 + Math.random()));
      }
      d.life -= dt;
      d.o.x += d.vx * dt;
      d.o.y += d.vy * dt;
      d.o.rotation += d.spin * dt;
      const tw = ex.includes('fireflies') || ex.includes('motes') ? 0.5 + 0.5 * Math.sin(this.t * 3 + d.base * 20) : 1;
      d.o.setAlpha(Math.min(1, d.life) * d.base * tw * 1.4);
    }
    if (this.elephant && this.elephantT >= 0) {
      this.elephantT += dt;
      const k = Math.min(1, this.elephantT / 3);
      const fade = this.elephantGone ? Math.max(0, this.elephant.alpha - dt * 0.8) : Math.min(0.55, k * 0.6);
      this.elephant.setPosition(w * (1.2 - 0.55 * k), h * 0.42 + Math.sin(this.t) * 4).setScale((ppu * 0.9) / RES.T).setAlpha(fade);
    }
  }
}
