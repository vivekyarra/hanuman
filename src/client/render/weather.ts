// Ambient life and weather for the painted backdrop: birds, gulls, mist, leaves,
// petals, rain, snow, embers, smoke, fireflies, spray and sun dust. Plain pooled
// Images with hand-rolled motion (hard caps, no per-frame canvas work).
import * as Phaser from 'phaser';
import type { WorldSpec } from './worlds';

type Mote = {
  o: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0 = far … 1 = near */
  d: number;
  ph: number;
  life: number;
  s: number;
};

export type WeatherCtx = {
  w: number;
  h: number;
  /** camera movement this frame in screen px (positive = climbing) */
  dy: number;
  prog: number;
  alt: number;
  t: number;
  mist: number;
  bird: number;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const lerp2 = (r: [number, number] | undefined, p: number) => (r ? r[0] + (r[1] - r[0]) * p : 0);

/** Systems that sit far back (behind the side tiles) vs in front of everything. */
export class Weather {
  private scene: Phaser.Scene;
  private layer: Phaser.GameObjects.Layer;
  private world: WorldSpec;
  rm: boolean;
  /** 0 calm … 1 gale: the air reacts to danger (drift accelerates, falling things slant) */
  wind = 0;
  private scatterT = 0;
  private sys = new Map<string, Mote[]>();
  private rain: Phaser.GameObjects.TileSprite[] = [];
  private heat: Phaser.GameObjects.TileSprite | null = null;
  private flockT = 2;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, world: WorldSpec, reducedMotion: boolean) {
    this.scene = scene;
    this.layer = layer;
    this.world = world;
    this.rm = reducedMotion;
  }

  private has(k: WorldSpec['weather'][number]) {
    return this.world.weather.includes(k);
  }

  private pool(name: string, n: number, key: string, setup: (o: Phaser.GameObjects.Image, i: number) => void) {
    const arr: Mote[] = [];
    const count = this.rm ? Math.ceil(n / 2) : n;
    for (let i = 0; i < count; i++) {
      const o = this.scene.add.image(-100, -100, key);
      this.layer.add(o);
      setup(o, i);
      arr.push({ o, x: -100, y: -100, vx: 0, vy: 0, d: Math.random(), ph: Math.random() * 10, life: -1 - Math.random() * 6, s: 1 });
    }
    this.sys.set(name, arr);
  }

  /** Far systems: drawn just behind the mid tile (between landmarks and the climbing walls). */
  buildFar() {
    const ADD = Phaser.BlendModes.ADD;
    if (this.has('birds')) this.pool('birds', 6, 'bg_bird0', (o) => o.setTint(this.world.birdTint ?? 0x2b1a12));
    if (this.has('gulls')) this.pool('gulls', 3, 'bg_gull0', () => undefined);
    if (this.has('mist')) this.pool('mist', 5, 'bg_mist', () => undefined);
    if (this.has('smoke')) this.pool('smoke', 7, 'bg_smoke', () => undefined);
    if (this.has('herbglow')) this.pool('herbglow', 16, 'glow', (o) => o.setBlendMode(ADD).setTint(0xb0ff9a));
  }

  /** Near systems: drawn over the side tiles. */
  buildNear() {
    const ADD = Phaser.BlendModes.ADD;
    if (this.has('heat')) {
      this.heat = this.scene.add.tileSprite(0, 0, 4, 4, 'bg_heat').setOrigin(0, 0).setBlendMode(ADD).setTint(0xffd8a0).setAlpha(0);
      this.layer.add(this.heat);
    }
    if (this.has('rain')) {
      for (let i = 0; i < 2; i++) {
        const r = this.scene.add.tileSprite(0, 0, 4, 4, 'bg_rain').setOrigin(0, 0).setAlpha(0);
        this.layer.add(r);
        this.rain.push(r);
      }
    }
    if (this.has('snow')) this.pool('snow', 40, 'p_dot', (o) => o.setTint(0xf4f8ff));
    if (this.has('leaves')) this.pool('leaves', 9, 'p_leaf', (o, i) => o.setTint(i % 3 ? 0x6a9a48 : 0xc89a3a));
    if (this.has('petals')) this.pool('petals', 10, 'p_petal', (o, i) => o.setTint(i % 3 ? 0xe8503a : 0xf0a040));
    if (this.has('embers')) this.pool('embers', this.world.fire ? 34 : 12, 'p_dot', (o) => o.setBlendMode(ADD));
    if (this.has('fireflies')) this.pool('fireflies', 14, 'glow', (o) => o.setBlendMode(ADD).setTint(0xe8ff90));
    if (this.has('spray')) this.pool('spray', 18, 'p_dot', (o) => o.setTint(0xffffff));
    if (this.has('motes')) this.pool('motes', 14, 'p_spark', (o) => o.setBlendMode(ADD).setTint(0xffe0a0));
  }

  layout(w: number, h: number) {
    for (const r of this.rain) r.setSize(w, h);
    this.heat?.setSize(w, h).setTileScale(Math.max(1, w / 256));
  }

  /** Startle the flock: birds burst up and away from the hero (grow, big impacts). */
  scatter() {
    const birds = this.sys.get('birds');
    if (!birds || this.scatterT > 0) return;
    this.scatterT = 4;
    this.flockT = 0;
    for (const b of birds) b.life = 0;
  }

  update(dt: number, c: WeatherCtx) {
    const { w, h, t } = c;
    const rm = this.rm;
    const slow = rm ? 0.5 : 1;
    // gusts: a sideways push (px/s) that swells with danger, plus a speed-up for falling things
    const gust = this.wind * w * 0.35 * (rm ? 0.4 : 0.8 + 0.2 * Math.sin(t * 2.3) + 0.15 * Math.sin(t * 5.1));
    const fall = 1 + this.wind * 1.4;
    const startled = this.scatterT > 0;
    this.scatterT = Math.max(0, this.scatterT - dt);
    // -- distant birds: a loose flock crossing now and then
    const birds = this.sys.get('birds');
    if (birds) {
      this.flockT -= dt;
      if (this.flockT <= 0 && !birds.some((b) => b.life > 0)) {
        this.flockT = rand(9, 16);
        const dir = Math.random() < 0.5 ? 1 : -1;
        const y0 = h * (startled ? rand(0.4, 0.6) : rand(0.12, 0.45));
        const v = w * (startled ? rand(0.22, 0.3) : rand(0.06, 0.1)) * dir;
        birds.forEach((b, i) => {
          b.x = startled ? w * 0.5 + (Math.random() - 0.5) * w * 0.3 : dir > 0 ? -30 - i * 18 : w + 30 + i * 18;
          b.y = y0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 10 + i * 4;
          b.vx = v * rand(0.8, 1.2);
          b.vy = startled ? -h * rand(0.08, 0.16) : 0;
          b.s = rand(0.45, 0.7);
          b.life = 1;
        });
      }
      for (const b of birds) {
        if (b.life > 0) {
          b.x += (b.vx + gust * 0.3) * dt * slow;
          b.y += b.vy * dt * slow + c.dy * 0.08;
          if ((b.vx > 0 && b.x > w + 60) || (b.vx < 0 && b.x < -60) || b.y < -40) b.life = 0;
        }
        const flap = Math.floor(t * (startled ? 11 : 5) + b.ph) % 2;
        b.o.setTexture(flap ? 'bg_bird0' : 'bg_bird1').setPosition(b.x, b.y + Math.sin(t * 1.5 + b.ph) * 3).setScale(b.s).setAlpha(c.bird * 0.55).setVisible(b.life > 0);
      }
    }
    // -- gulls: big lazy glides near the sea
    const gulls = this.sys.get('gulls');
    if (gulls) {
      for (const g of gulls) {
        if (g.life < 0) {
          g.life += dt;
          if (g.life >= 0) {
            const dir = Math.random() < 0.5 ? 1 : -1;
            g.x = dir > 0 ? -40 : w + 40;
            g.y = h * rand(0.15, 0.6);
            g.vx = dir * w * rand(0.08, 0.14);
            g.s = rand(0.5, 0.95);
            g.d = rand(0, 1);
          }
          g.o.setVisible(false);
          continue;
        }
        g.x += g.vx * dt * slow;
        g.y += Math.sin(t * 0.8 + g.ph) * 8 * dt + c.dy * 0.15;
        if (g.x < -60 || g.x > w + 60) g.life = -rand(4, 12);
        const flap = Math.sin(t * 6 + g.ph) > 0.2 || Math.floor(t * 0.5 + g.ph) % 2 === 0;
        g.o.setTexture(flap ? 'bg_gull0' : 'bg_gull1').setPosition(g.x, g.y).setScale(g.s).setFlipX(g.vx < 0).setAlpha(0.9).setVisible(true);
      }
    }
    // -- mist wisps: slow horizontal drift, parallax with the climb
    const mist = this.sys.get('mist');
    if (mist) {
      mist.forEach((m, i) => {
        if (m.life < 0) {
          m.life = 1;
          m.x = rand(-0.2, 1.2) * w;
          m.y = (i / mist.length) * h * 1.2;
          m.vx = rand(4, 10) * (i % 2 ? 1 : -1);
          m.d = 0.25 + (i / mist.length) * 0.5;
        }
        m.x += (m.vx + gust * (0.4 + m.d * 0.5)) * dt * slow;
        m.y += c.dy * (0.15 + m.d * 0.35);
        if (m.y > h + 60) m.y -= h + 160;
        if (m.y < -100) m.y += h + 160;
        if (m.x > w * 1.4) m.x = -w * 0.4;
        if (m.x < -w * 0.4) m.x = w * 1.4;
        const sc = (w / 256) * (0.7 + m.d * 0.8);
        m.o.setPosition(m.x, m.y).setScale(sc, sc * 0.8).setTint(c.mist).setAlpha((0.3 + m.d * 0.25) * (0.75 + 0.25 * Math.sin(t * 0.3 + m.ph)));
      });
    }
    // -- smoke plumes (Lanka Burns): billow up from the city, darkening the sky
    const smoke = this.sys.get('smoke');
    if (smoke) {
      for (const s of smoke) {
        if (s.life <= 0) {
          s.life += dt;
          if (s.life <= 0) {
            s.o.setVisible(false);
            continue;
          }
          s.x = rand(0.05, 0.95) * w;
          s.y = h * rand(0.75, 1.0);
          s.vx = rand(4, 12);
          s.vy = -rand(10, 22);
          s.life = rand(9, 14);
          s.s = rand(0.6, 1.0);
          s.d = s.life;
        }
        s.life -= dt;
        s.x += (s.vx + gust * 0.5) * dt * slow;
        s.y += s.vy * dt * slow + c.dy * 0.12;
        const k = 1 - s.life / s.d;
        const sc = (w / 128) * s.s * (0.35 + k * 0.6);
        s.o.setVisible(true).setPosition(s.x, s.y).setScale(sc).setTint(c.mist).setAlpha(Math.sin(k * Math.PI) * 0.42).setRotation(k * 0.6 + s.ph);
        if (s.life <= 0) s.life = -rand(0, 2);
      }
    }
    // -- herb glow motes (Dronagiri)
    const herbs = this.sys.get('herbglow');
    if (herbs) {
      for (const f of herbs) {
        if (f.life <= 0) {
          f.x = rand(0, w);
          f.y = h * rand(0.6, 1.0);
          f.life = rand(3, 6);
          f.d = f.life;
        }
        f.life -= dt;
        f.y -= 6 * dt * slow - c.dy * 0.2;
        const k = 1 - f.life / f.d;
        f.o.setPosition(f.x + Math.sin(t + f.ph) * 6, f.y).setScale((w / 128) * 0.05 * (1 + Math.sin(t * 3 + f.ph) * 0.3)).setAlpha(Math.sin(k * Math.PI) * 0.8);
      }
    }
    // -- rain: two sheets (far fine + near heavy), strength follows the story
    if (this.rain.length) {
      const k = lerp2(this.world.rain, c.prog);
      this.rain.forEach((r, i) => {
        const near = i === 1;
        r.setVisible(k > 0.02).setAlpha(k * (near ? 0.55 : 0.35));
        r.setTileScale(near ? 1.2 : 0.7);
        r.tilePositionY -= dt * (near ? 820 : 520) * slow * fall + c.dy * (near ? 0.8 : 0.4);
        r.tilePositionX += dt * ((near ? 180 : 110) + gust * (near ? 1.6 : 1)) * slow;
      });
    }
    if (this.heat) {
      const k = lerp2(this.world.heat, c.prog);
      // a full-screen pass: only worth drawing once the shimmer is strong enough to see
      this.heat.setVisible(k > 0.4).setAlpha(k * 0.12);
      if (!rm) {
        this.heat.tilePositionY += dt * 40;
        this.heat.tilePositionX = Math.sin(t * 1.7) * 6;
      }
    }
    // -- snow: two depths, swaying, streaming past as you climb
    const snow = this.sys.get('snow');
    if (snow) {
      for (const f of snow) {
        if (f.life < 0) {
          f.life = 1;
          f.x = rand(0, w);
          f.y = rand(-h, h);
          f.d = Math.random();
        }
        f.y += (18 + f.d * 42) * dt * slow * fall + c.dy * (0.3 + f.d * 0.6);
        f.x += (Math.sin(t * 1.1 + f.ph) * (6 + f.d * 10) + 6 + gust * (0.5 + f.d)) * dt * slow;
        if (f.y > h + 8) {
          f.y -= h + 16;
          f.x = rand(0, w);
        }
        if (f.y < -8) f.y += h + 16;
        if (f.x > w + 8) f.x -= w + 16;
        if (f.x < -8) f.x += w + 16;
        f.o.setPosition(f.x, f.y).setScale((0.12 + f.d * 0.22) * (w / 390)).setAlpha(0.45 + f.d * 0.5);
      }
    }
    // -- tumbling leaves / Ashoka petals
    for (const name of ['leaves', 'petals']) {
      const arr = this.sys.get(name);
      if (!arr) continue;
      for (const l of arr) {
        if (l.life <= 0) {
          l.life += dt;
          if (l.life <= 0) {
            l.o.setVisible(false);
            continue;
          }
          l.x = rand(-0.1, 0.9) * w;
          l.y = -12;
          l.vx = rand(10, 30);
          l.vy = rand(26, 46);
          l.d = rand(0.5, 1);
          l.life = 30;
        }
        l.x += (l.vx + Math.sin(t * 1.6 + l.ph) * 22 + gust * 1.4) * dt * slow;
        l.y += l.vy * dt * slow * fall + c.dy * 0.5;
        const sc = (w / 390) * (name === 'petals' ? 0.32 : 0.42) * l.d;
        l.o.setVisible(true)
          .setPosition(l.x, l.y)
          .setRotation(Math.sin(t * 1.3 + l.ph) * 1.2 + l.ph + this.wind * t * 3)
          .setScale(sc * (rm ? 1 : Math.cos(t * (2.4 + this.wind * 4) + l.ph)), sc)
          .setAlpha(0.85);
        if (l.y > h + 20 || l.x > w + 20) l.life = -rand(0.5, 4);
      }
    }
    // -- embers rising on the heat
    const embers = this.sys.get('embers');
    if (embers) {
      const fire = this.world.fire ? lerp2(this.world.fire, c.prog) : 0.4;
      for (const e of embers) {
        if (e.life <= 0) {
          e.x = rand(0, w);
          e.y = h + rand(0, 40);
          e.vx = rand(-10, 18);
          e.vy = -rand(40, 110);
          e.life = rand(3, 7);
          e.d = e.life;
          e.o.setTint(Math.random() < 0.5 ? 0xff8a2a : 0xffc84a);
        }
        e.life -= dt;
        e.x += (e.vx + Math.sin(t * 3 + e.ph) * 14 + gust * 1.2) * dt * slow;
        e.y += e.vy * dt * slow * fall + c.dy * 0.4;
        if (e.x > w + 10) e.x -= w + 20;
        if (e.x < -10) e.x += w + 20;
        const k = e.life / e.d;
        const fl = rm ? 1 : 0.6 + 0.4 * Math.sin(t * 14 + e.ph * 5);
        e.o.setPosition(e.x, e.y).setScale((w / 390) * (0.12 + 0.14 * k)).setAlpha(Math.min(1, k * 2) * fl * (0.4 + fire * 0.6));
      }
    }
    // -- fireflies (night groves, the sacred fire, the golden cave)
    const ff = this.sys.get('fireflies');
    if (ff) {
      for (const f of ff) {
        if (f.life < 0) {
          f.life = 1;
          f.x = rand(0, w);
          f.y = h * rand(0.3, 1);
        }
        f.x += Math.sin(t * 0.7 + f.ph * 3) * 14 * dt * slow;
        f.y += Math.cos(t * 0.5 + f.ph * 2) * 10 * dt * slow + c.dy * 0.5;
        if (f.y > h + 10) f.y -= h * 0.8;
        if (f.y < h * 0.15) f.y += h * 0.7;
        const blink = Math.max(0, Math.sin(t * 1.3 + f.ph * 7));
        f.o.setPosition(f.x, f.y).setScale((w / 128) * 0.06).setAlpha(blink * 0.9);
      }
    }
    // -- sea spray: bursts off the waves near sea level, fine salt mist above
    const spray = this.sys.get('spray');
    if (spray) {
      const sea = Math.max(0, 1 - c.alt * 2.2);
      for (const s of spray) {
        if (s.life <= 0) {
          s.x = rand(0, w);
          s.y = h * rand(0.85, 1.02);
          s.vx = rand(10, 40);
          s.vy = -rand(30, 90);
          s.life = rand(0.8, 1.8);
          s.d = s.life;
        }
        s.life -= dt;
        s.vy += 60 * dt;
        s.x += (s.vx + gust) * dt * slow;
        s.y += s.vy * dt * slow + c.dy * 0.6;
        const k = s.life / s.d;
        s.o.setPosition(s.x, s.y).setScale((w / 390) * (0.15 + (1 - k) * 0.2)).setAlpha(Math.sin(k * Math.PI) * 0.7 * (0.25 + sea * 0.75));
      }
    }
    // -- sun dust / divine motes
    const motes = this.sys.get('motes');
    if (motes) {
      for (const m of motes) {
        if (m.life <= 0) {
          m.x = rand(0, w);
          m.y = rand(0, h);
          m.life = rand(3, 7);
          m.d = m.life;
        }
        m.life -= dt;
        m.y -= 8 * dt * slow - c.dy * 0.3;
        m.x += (Math.sin(t + m.ph) * 6 + gust * 0.8) * dt;
        const k = m.life / m.d;
        m.o.setPosition(m.x, m.y).setScale((w / 390) * 0.35).setRotation(t * 0.8 + m.ph).setAlpha(Math.sin(k * Math.PI) * 0.6);
      }
    }
  }
}
