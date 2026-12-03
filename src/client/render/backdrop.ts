// Painted parallax world behind the climb, drawn in column-local screen space.
//
// Back to front: graded sky (vertex-tinted bands) → stars → sun / moon / Surya's
// chariot with their light → distant landmarks with atmospheric haze (baked once)
// → far life (birds, gulls, mist, smoke) → the climbing walls (mid / near tiles)
// → near weather (rain, snow, leaves, embers…) → light (god rays, heat, fire glow,
// lightning). Everything per frame is just positions, tints and alphas.
import * as Phaser from 'phaser';
import type { Theme } from '../../shared/types';
import { atmos, muteCanvas, muteHex, PAINTERS, painterly, paintSprite } from './landscape';
import { addTex, hexNum, makeCanvas, mix, rgbToHex, rng } from './paint';
import { RES } from './res';
import type { Layout } from './stage';
import { ensureTheme, THEMES, tileKey, type ThemeSpec } from './themes';
import { PhotoLayers, type HeroLighting } from './photo';
import { Weather } from './weather';
import { worldFor, type Frame, type WorldSpec } from './worlds';

const LW = 640;
const SPRITES = ['bg_moon', 'bg_sun', 'bg_chariot', 'bg_bird0', 'bg_bird1', 'bg_gull0', 'bg_gull1', 'bg_mist', 'bg_smoke', 'bg_rays', 'bg_heat', 'bg_rain', 'bg_bolt'];
const SKY_STOPS = [0, 0.4, 0.74, 1];
/** fraction of the column width each near edge strip covers */
const NEAR_STRIP = 0.36;

type Land = { o: Phaser.GameObjects.Image; fog: Phaser.GameObjects.Image | null; i: number; ch: number };

export type BackdropOpts = { day?: number; reducedMotion?: boolean };

/** Paint (once) everything a world needs: shared sprites, tiles and its landmark layers. */
export const ensureWorld = (scene: Phaser.Scene, world: WorldSpec) => {
  for (const k of SPRITES) {
    if (scene.textures.exists(k)) continue;
    const c = paintSprite(k);
    if (c) addTex(scene, k, c);
  }
  if (!scene.textures.exists('bg_rainbow')) addTex(scene, 'bg_rainbow', rainbowCanvas());
  if (!scene.textures.exists('bg_vignette')) addTex(scene, 'bg_vignette', vignetteCanvas());
  ensureTheme(scene, world.theme, world.mute);
  world.layers.forEach((L, i) => {
    const key = `wl_${world.id}_${i}`;
    if (scene.textures.exists(key)) return;
    const painter = PAINTERS[L.p];
    if (!painter) return;
    const pad = 24;
    const { c, g } = makeCanvas(LW, L.h + pad);
    g.translate(0, pad);
    painter(g, LW, L.h, rng((L.seed ?? 7) * 131 + i * 977 + world.id.length * 17), L.o);
    g.setTransform(1, 0, 0, 1, 0, 0);
    atmos(g, LW, L.h + pad, world.haze, L.haze, L.valley);
    muteCanvas(c, world.mute * 0.75);
    // farther layers are softer (depth of field); every layer gets brush grain
    const depth = world.layers.length - 1 - i;
    addTex(scene, key, painterly(c, Math.min(2.2, depth * 1.1), 1, i * 31 + 5));
  });
};

const rainbowCanvas = () => {
  const { c, g } = makeCanvas(512, 256);
  const cols = ['#C8341E', '#E8742A', '#E8C040', '#5E9A4A', '#3A6AA8', '#5A4A98'];
  cols.forEach((col, i) => {
    g.beginPath();
    g.arc(256, 256, 236 - i * 12, Math.PI, 0);
    g.strokeStyle = col;
    g.lineWidth = 12;
    g.stroke();
  });
  // soft feet: fade toward the horizon
  g.globalCompositeOperation = 'destination-out';
  const gr = g.createLinearGradient(0, 120, 0, 256);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 256);
  return c;
};

/** Soft dark rim, clear in the middle (danger, hits, the world looming when small). */
const vignetteCanvas = () => {
  const { c, g } = makeCanvas(128, 256);
  g.save();
  g.scale(1, 2);
  const gr = g.createRadialGradient(64, 64, 26, 64, 64, 92);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(0.55, 'rgba(0,0,0,0.25)');
  gr.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  g.restore();
  return c;
};

/** The act's colour grade (multiplied into land and walls; the sky keeps its own keys). */
const gradeFor = (day: number, theme: Theme): number => {
  if (day >= 28) return 0xe6ecff; // the Sanjeevani night: cold moonlit blue, warming toward dawn
  if (day >= 23) return 0xffe0c2; // Lanka: amber torchlight and smoke
  if (day >= 17) return 0xf6fbff; // the crossing: clear salt air
  if (day >= 5) return 0xf0e6d6; // the forgotten years: dusty
  if (day >= 1) return 0xfff2dc; // the childhood dawn: warm gold
  return theme === 'lanka' ? 0xffe0c2 : 0xffffff;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp2 = (r: [number, number] | undefined, p: number) => (r ? r[0] + (r[1] - r[0]) * p : 0);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const toNum = (hex: string) => hexNum(hex);
const mulHex = (a: number, b: number) => {
  const r = (((a >> 16) & 255) * ((b >> 16) & 255)) / 255;
  const g = (((a >> 8) & 255) * ((b >> 8) & 255)) / 255;
  const bl = ((a & 255) * (b & 255)) / 255;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
};
/** Scale a colour so its brightest channel is full (a hue, without the darkening). */
const normHex = (n: number) => {
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const m = Math.max(1, r, g, b) / 255;
  return (Math.round(r / m) << 16) | (Math.round(g / m) << 8) | Math.round(b / m);
};
const hexOf = (n: number) => rgbToHex((n >> 16) & 255, (n >> 8) & 255, n & 255);

/** Interpolated grade for climb progress p across evenly spaced frames. */
const sample = (frames: Frame[], p: number): Frame => {
  const n = frames.length;
  const f0 = frames[0];
  if (!f0) throw new Error('world without frames');
  if (n === 1) return f0;
  const x = clamp01(p) * (n - 1);
  const i = Math.min(n - 2, Math.floor(x));
  const t = x - i;
  const a = frames[i] ?? f0;
  const b = frames[i + 1] ?? a;
  return {
    sky: [mix(a.sky[0], b.sky[0], t), mix(a.sky[1], b.sky[1], t), mix(a.sky[2], b.sky[2], t), mix(a.sky[3], b.sky[3], t)],
    land: mix(a.land, b.land, t),
    tile: mix(a.tile, b.tile, t),
    glow: lerp(a.glow, b.glow, t),
    stars: lerp(a.stars, b.stars, t),
    mist: mix(a.mist, b.mist, t),
  };
};

export class Backdrop {
  private scene: Phaser.Scene;
  private layer: Phaser.GameObjects.Layer;
  readonly theme: Theme;
  readonly spec: ThemeSpec;
  readonly world: WorldSpec;
  private bands: Phaser.GameObjects.Image[] = [];
  private stars: Phaser.GameObjects.TileSprite;
  private sunGlow: Phaser.GameObjects.Image;
  private sunWash: Phaser.GameObjects.Image;
  private disc: Phaser.GameObjects.Image | null = null;
  private chariot: Phaser.GameObjects.Image | null = null;
  private rainbow: Phaser.GameObjects.Image | null = null;
  private bolts: Phaser.GameObjects.Image[] = [];
  private lands: Land[] = [];
  private mid: Phaser.GameObjects.TileSprite;
  /** near edge strips: the near art only lives at the frame edges, so skip the empty middle */
  private nears: Phaser.GameObjects.TileSprite[] = [];
  private rays: Phaser.GameObjects.Image;
  private warmTop: Phaser.GameObjects.Image;
  private fireLow: Phaser.GameObjects.Image | null = null;
  private fireGlow: Phaser.GameObjects.Image | null = null;
  private flash: Phaser.GameObjects.Image;
  private elephant: Phaser.GameObjects.Image | null = null;
  private weather: Weather;
  private L: Layout;
  private t = 0;
  private flashT = 0;
  private lastFlash = -10;
  private boltT = 0;
  private elephantT = -1;
  private elephantGone = false;
  private lastCy: number | null = null;
  /** story beats: Day 4's curse dims the world, powers returning flood it with light */
  private curse = 0;
  private curseTo = 0;
  private pulse = 0;
  private pulseCol = 0xffd070;
  private divineBoost = 0;
  private rm = false;
  // ---- the air reacts to the situation (render-only; fed from sim state and events)
  private vignette: Phaser.GameObjects.Image;
  private dangerTo = 0;
  private danger = 0;
  private small = false;
  private loom = 0;
  /** hurt / fall: brief desaturation + dark rim */
  private shock = 0;
  /** a won fight: the sky clears for a while */
  private clear = 0;
  private rumbleT = 3;
  private midDrift = 0;
  /** per-act colour grade multiplied into the landmarks and walls */
  private grade = 0xffffff;
  private cloudyMid = false;
  /** Lanka nights: torchlight flickering on the tower walls */
  private torches: { o: Phaser.GameObjects.Image; y: number; side: number; ph: number }[] = [];
  /** mist pooling low in the valley */
  private fogLow: Phaser.GameObjects.Image;
  /** warm glow overlay driven by the sun (kept for callers) */
  readonly warm: Phaser.GameObjects.Image;
  /** cinematic photo plates for this world (null: the painted fallback) */
  private photo: PhotoLayers | null = null;
  /** how the hero should be lit to sit in this world's plate (null: painted world, leave him be) */
  lighting: HeroLighting | null = null;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, theme: Theme, L: Layout, opts: BackdropOpts = {}) {
    this.scene = scene;
    this.layer = layer;
    this.theme = theme;
    this.spec = THEMES[theme];
    this.world = worldFor(theme, opts.day);
    this.L = L;
    this.rm = !!opts.reducedMotion;
    const w = this.world;
    this.grade = gradeFor(opts.day ?? 0, theme);
    this.cloudyMid = theme === 'sky' || theme === 'storm' || theme === 'wind' || theme === 'ocean';
    ensureWorld(scene, w);
    const ADD = Phaser.BlendModes.ADD;
    // sky: three vertex-tinted bands (continuous time-of-day grading, zero overdraw)
    for (let i = 0; i < 3; i++) this.bands.push(this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0)));
    this.stars = this.add(scene.add.tileSprite(0, 0, 4, 4, 'bg_stars').setOrigin(0, 0).setAlpha(0));
    if (PhotoLayers.available(scene, theme, opts.day)) this.photo = new PhotoLayers(scene, theme, opts.day, (o) => this.add(o));
    // the light source
    const cel = w.celestial;
    const warmCol = cel?.k === 'moon' ? 0xb8c8ff : 0xffb850;
    this.sunWash = this.add(scene.add.image(0, 0, 'glow_soft').setBlendMode(ADD).setTint(warmCol).setAlpha(0));
    this.sunGlow = this.add(scene.add.image(0, 0, 'glow').setBlendMode(ADD).setTint(cel?.k === 'moon' ? 0xe0e8ff : 0xffd070).setAlpha(0));
    if (w.rainbow) this.rainbow = this.add(scene.add.image(0, 0, 'bg_rainbow').setAlpha(0));
    if (cel) this.disc = this.add(scene.add.image(0, 0, cel.k === 'moon' ? 'bg_moon' : 'bg_sun'));
    if (w.chariot) this.chariot = this.add(scene.add.image(0, 0, 'bg_chariot').setAlpha(0));
    if (w.weather.includes('lightning')) {
      for (let i = 0; i < 2; i++) this.bolts.push(this.add(scene.add.image(0, 0, 'bg_bolt').setOrigin(0.5, 0).setBlendMode(ADD).setAlpha(0)));
    }
    // distant landmarks, each with a pool of haze at its feet
    w.layers.forEach((def, i) => {
      const key = `wl_${w.id}_${i}`;
      if (!scene.textures.exists(key)) return;
      const o = this.add(scene.add.image(0, 0, key).setOrigin(0.5, 1));
      const fog = i < w.layers.length - 1 ? this.add(scene.add.image(0, 0, 'white').setOrigin(0.5, 1)) : null;
      this.lands.push({ o, fog, i, ch: def.h + 24 });
    });
    // far life sits between the landmarks and the climbing walls
    this.weather = new Weather(scene, layer, w, this.rm);
    this.weather.buildFar();
    this.mid = this.add(scene.add.tileSprite(0, 0, 4, 4, tileKey(theme, 'mid', w.mute)).setOrigin(0, 0).setAlpha(this.spec.midAlpha));
    this.warm = this.add(scene.add.image(0, 0, 'glow_soft').setBlendMode(ADD).setTint(0xffb040).setAlpha(0));
    for (let i = 0; i < 2; i++) {
      this.nears.push(this.add(scene.add.tileSprite(0, 0, 4, 4, tileKey(theme, 'near', w.mute)).setOrigin(0, 0).setAlpha(this.spec.nearAlpha * 0.8)));
    }
    this.photo?.addNear((o) => this.add(o));
    // mist pooling at the bottom of the frame, in front of the walls' feet
    this.fogLow = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 1).setAlpha(0));
    this.layer.moveBelow(this.fogLow, this.nears[0] ?? this.mid);
    if (theme === 'lanka' && (w.fire || w.layers.some((l) => l.o.night))) {
      for (let i = 0; i < 4; i++) {
        const o = this.add(scene.add.image(0, 0, 'glow_soft').setBlendMode(ADD).setTint(0xff9a40).setAlpha(0));
        this.layer.moveAbove(o, this.mid);
        this.torches.push({ o, y: i / 4, side: i % 2, ph: i * 2.1 });
      }
    }
    this.weather.buildNear();
    // light overlays
    this.rays = this.add(scene.add.image(0, 0, 'bg_rays').setOrigin(0.5, 0).setBlendMode(ADD).setTint(0xffe2a0).setAlpha(0));
    this.warmTop = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0).setTint(0xffa040).setAlpha(0));
    if (w.fire) {
      this.fireLow = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 1).setBlendMode(ADD).setTint(0xff4a10).setAlpha(0));
      this.fireGlow = this.add(scene.add.image(0, 0, 'glow_soft').setBlendMode(ADD).setTint(0xff6a20).setAlpha(0));
    }
    this.flash = this.add(scene.add.image(0, 0, 'white').setOrigin(0, 0).setAlpha(0).setTint(0xe8ecff));
    this.vignette = this.add(scene.add.image(0, 0, 'bg_vignette').setOrigin(0, 0).setTint(0x140a18).setAlpha(0));
    this.layout(L);
  }

  get reducedMotion() {
    return this.rm;
  }

  set reducedMotion(v: boolean) {
    this.rm = v;
    this.weather.rm = v;
  }

  private add<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.layer.add(o);
    return o;
  }

  layout(L: Layout) {
    this.L = L;
    const w = L.colW;
    const h = L.H;
    const ts = w / 512;
    for (const t of [this.mid, this.stars]) {
      t.setSize(w, h);
      t.setTileScale(ts);
    }
    this.nears.forEach((t, i) => {
      t.setPosition(i ? w * (1 - NEAR_STRIP) : 0, 0).setSize(Math.ceil(w * NEAR_STRIP), h);
      t.setTileScale(ts);
      t.tilePositionX = i ? 512 * (1 - NEAR_STRIP) : 0;
    });
    this.weather.layout(w, h);
    this.photo?.layout(w, h);
    this.flash.setDisplaySize(w, h);
    this.vignette.setDisplaySize(w, h);
    this.warm.setDisplaySize(w * 2, w * 2);
    this.rays.setDisplaySize(w * 1.4, h * 0.9);
    this.warmTop.setDisplaySize(w, h * 0.6);
    this.fireLow?.setDisplaySize(w, h * 0.5);
    this.fireGlow?.setDisplaySize(w * 2.4, w * 1.6);
  }

  /** Lightning flash (rate-limited to ≤ 3/s; dimmer with reduced motion). */
  lightning(strength = 1) {
    if (this.t - this.lastFlash < 0.34) return;
    this.lastFlash = this.t;
    this.flashT = 0.12 + 0.18 * strength;
    this.flash.setAlpha((this.reducedMotion ? 0.1 : 0.42) * strength);
    // a distant fork somewhere over the far clouds
    const b = this.bolts[Math.floor(Math.random() * this.bolts.length)];
    if (b) {
      const w = this.L.colW;
      const h = this.L.H;
      b.setPosition(w * (0.15 + Math.random() * 0.7), h * (0.02 + Math.random() * 0.12))
        .setScale((h * (0.3 + Math.random() * 0.25)) / 320)
        .setFlipX(Math.random() < 0.5)
        .setTint(0xd8d0ff)
        .setAlpha(this.reducedMotion ? 0.35 : 0.9);
      this.boltT = 0.22;
    }
  }

  /** Story beats from the climb (Shakti drains / flickers / fills, boons). */
  storyEvent(e: string) {
    switch (e) {
      case 'drain':
        this.curseTo = 1;
        this.pulseCol = 0x8a7aa0;
        this.pulse = 0.5;
        break;
      case 'flicker':
      case 'boon':
        this.pulseCol = 0xffd070;
        this.pulse = Math.max(this.pulse, e === 'boon' ? 0.6 : 0.9);
        break;
      case 'fill':
        this.pulseCol = 0xffe08a;
        this.pulse = 1.2;
        this.divineBoost = 0.35;
        this.curseTo = 0;
        break;
      default:
        break;
    }
  }

  /**
   * The situation, every frame: `danger` 0..1 (a boss overhead, the rising doom close
   * below, a live invader) darkens and churns the sky and raises the wind; `small`
   * (shrink power) makes the world loom.
   */
  setSituation(danger: number, small = false) {
    this.dangerTo = clamp01(danger);
    this.small = small;
  }

  /**
   * React to a sim / combat event by name. Unknown names are ignored, so events that
   * only exist on other branches ('smash', 'enemyHit', 'bossHit', 'bossDown') are safe.
   */
  react(e: string) {
    switch (e) {
      case 'fall':
        this.shock = 1;
        break;
      case 'knock':
      case 'strike':
        this.shock = Math.max(this.shock, 0.55);
        break;
      case 'grow':
        this.pulseCol = 0xffd070;
        this.pulse = Math.max(this.pulse, 1.1);
        this.weather.scatter();
        break;
      case 'shrink':
        this.loom = Math.max(this.loom, 0.6);
        break;
      case 'bigLand':
      case 'break':
        this.weather.scatter();
        break;
      case 'bossHit':
        this.lightning(1);
        this.pulseCol = 0xfff0c0;
        this.pulse = Math.max(this.pulse, 0.7);
        break;
      case 'bossDown':
        this.clear = 1;
        this.pulseCol = 0xffe08a;
        this.pulse = 1.3;
        this.divineBoost = Math.max(this.divineBoost, 0.45);
        this.curseTo = 0;
        this.weather.scatter();
        break;
      case 'smash':
      case 'enemyHit':
        this.pulseCol = 0xffe0a0;
        this.pulse = Math.max(this.pulse, 0.45);
        break;
      default:
        break;
    }
  }

  /** Photo mode: grade the plates like the painted world would be, then hide the painted sky and walls. */
  private updatePhoto(cy: number, camX: number, ppu: number, alt: number, f: Frame, gloom: number, desat: number, dz: number) {
    const ph = this.photo;
    if (!ph) return;
    // the time-of-day colour only nudges the photo (normalised so it never just darkens it)
    const tod = normHex(toNum(f.land));
    const dim = toNum(mix('#FFFFFF', mix('#9A90A8', '#3A3248', dz * 0.6), clamp01(gloom * 0.55 + desat * 0.2)));
    const base = mulHex(mulHex(toNum(mix('#FFFFFF', hexOf(tod), 0.3)), this.grade), dim);
    // the mid band is a touch hazier, the near strips darker (they are out-of-focus foreground)
    ph.update(cy, camX, ppu, alt, base, mulHex(base, 0xf4f2f0), mulHex(base, 0xd8d4d0));
    const sp = ph.spec0;
    const tint = mulHex(sp.heroTint, dim);
    if (!this.lighting || this.lighting.tint !== tint) this.lighting = { tint, rimColor: sp.rim, rimDir: sp.rimDir };
    for (const b of this.bands) b.setVisible(false);
    this.stars.setVisible(false);
    this.disc?.setVisible(false);
    this.sunGlow.setAlpha(0);
    this.sunWash.setAlpha(0);
    this.rainbow?.setVisible(false);
    for (const l of this.lands) {
      l.o.setVisible(false);
      l.fog?.setVisible(false);
    }
    this.mid.setVisible(false);
    for (const n of this.nears) n.setVisible(false);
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
   * @param cy world-units y of the view centre
   * @param prog story progress 0..1 (time of day, weather, grade)
   * @param dt seconds
   * @param altitude 0 (bottom of the level) .. 1 (top); defaults to prog
   * @param camX world-units x of the view centre (horizontal runs pan the plates)
   */
  update(cy: number, ppu: number, prog: number, dt: number, altitude?: number, camX = 0) {
    this.t += dt;
    const w = this.L.colW;
    const h = this.L.H;
    const W = this.world;
    const p = clamp01(prog);
    const alt = clamp01(altitude ?? prog);
    const rm = this.reducedMotion;
    const dy = this.lastCy === null ? 0 : Math.max(-h, Math.min(h, (cy - this.lastCy) * ppu));
    this.lastCy = cy;
    // story beats ease in / out
    this.curse += (this.curseTo - this.curse) * Math.min(1, dt * 0.8);
    this.pulse = Math.max(0, this.pulse - dt * 0.7);
    // the situation: danger eases in over ~1 s and out over ~3 s; a won fight clears it
    this.clear = Math.max(0, this.clear - dt / 12);
    const dTo = this.dangerTo * (1 - this.clear);
    this.danger += (dTo - this.danger) * Math.min(1, dt * (dTo > this.danger ? 1.2 : 0.35));
    this.shock = Math.max(0, this.shock - dt * 1.1);
    this.loom += ((this.small ? 1 : 0) - this.loom) * Math.min(1, dt * 1.5);
    const dz = this.danger;
    this.weather.wind = Math.min(1, dz * 0.9 + this.clear * 0.1);
    const f = sample(W.frames, p);
    const desat = Math.min(0.85, this.curse * 0.55 + this.shock * 0.6 + dz * 0.2);
    const storm = dz * 0.42;
    // ---- sky bands (graded, then bruised toward storm-violet as danger rises)
    const sky = f.sky.map((c) => {
      const m = desat > 0 ? muteHex(c, desat, '#8A8090') : c;
      return toNum(storm > 0.01 ? mix(m, '#1E1628', storm) : m);
    });
    this.bands.forEach((b, i) => {
      const y0 = (SKY_STOPS[i] ?? 0) * h;
      const y1 = (SKY_STOPS[i + 1] ?? 1) * h;
      const c0 = sky[i] ?? 0;
      const c1 = sky[i + 1] ?? c0;
      b.setPosition(0, Math.floor(y0)).setDisplaySize(w, Math.ceil(y1 - y0) + 1).setTint(c0, c0, c1, c1);
    });
    const tw = rm ? 1 : 0.85 + 0.15 * Math.sin(this.t * 1.7);
    this.stars.setVisible(f.stars > 0.01).setAlpha(f.stars * tw);
    this.stars.tilePositionY = (-cy * ppu * 0.03) / (w / 512);
    // ---- the light source
    const cel = W.celestial;
    let lx = w * 0.5;
    if (cel && this.disc) {
      lx = cel.x * w;
      const ly = lerp(cel.y[0], cel.y[1], p) * h;
      const size = cel.size * w;
      this.disc.setPosition(lx, ly).setScale(size / (cel.k === 'moon' ? 112 : 80)).setAlpha(clamp01(1.2 - Math.max(0, ly / h - 0.75) * 4));
      this.sunGlow.setPosition(lx, ly).setScale((size * 3.2) / 128).setAlpha(cel.glow * f.glow * 0.85);
      this.sunWash.setPosition(lx, ly).setScale((w * 2.2) / 128).setAlpha(cel.glow * f.glow * (cel.k === 'moon' ? 0.46 : 0.44));
    } else {
      this.sunGlow.setAlpha(0);
      this.sunWash.setAlpha(0);
    }
    if (this.chariot) {
      // Surya's chariot races up the dawn sky, far beyond the clouds
      const k = clamp01((p - 0.12) / 0.3);
      this.chariot
        .setPosition(lerp(0.12, 0.66, p) * w, lerp(0.88, 0.4, p) * h)
        .setScale((w * 0.4) / 320)
        .setAlpha(k * 0.8);
    }
    if (this.rainbow) {
      const k = lerp2(W.rainbow, p);
      this.rainbow.setVisible(k > 0.01).setPosition(w * 0.42, h * 0.62).setScale((w * 1.3) / 512).setAlpha(k * 0.55);
    }
    // ---- distant landmarks: the earth falls away as you climb
    const gloom = clamp01(this.curse + dz * 0.7 + this.shock * 0.5);
    const land = mulHex(mulHex(toNum(f.land), this.grade), gloom > 0 ? toNum(mix('#FFFFFF', '#8E86A0', gloom * 0.8)) : 0xffffff);
    const mistCol = toNum(dz > 0.01 ? mix(f.mist, '#4A4058', dz * 0.45) : f.mist);
    const loomS = 1 + this.loom * 0.07;
    for (const l of this.lands) {
      const def = W.layers[l.i];
      if (!def) continue;
      const sc = (w / LW) * (def.s ?? 1) * loomS;
      const bottom = lerp(def.y[0], def.y[1], alt) * h;
      const top = bottom - l.ch * sc;
      const vis = top < h && bottom > 0;
      l.o.setVisible(vis);
      l.fog?.setVisible(vis);
      if (!vis) continue;
      l.o.setPosition(w / 2 + (def.x ?? 0) * w, bottom).setScale(sc).setTint(land);
      if (l.fog) {
        const fh = l.ch * sc * 0.55;
        l.fog.setPosition(w / 2, bottom + 1).setDisplaySize(w + 4, fh).setTint(mistCol);
        l.fog.setAlpha(0, 0, 0.32, 0.32);
      }
    }
    if (this.photo) this.updatePhoto(cy, camX, ppu, alt, f, gloom, desat, dz);
    // ---- far life
    const birdA = 1 - f.stars * 0.6;
    this.weather.update(dt, { w, h, dy, prog: p, alt, t: this.t, mist: mistCol, bird: birdA });
    // ---- climbing walls
    const ts = w / 512;
    const tile = mulHex(mulHex(mulHex(this.spec.midTint, toNum(f.tile)), this.grade), gloom > 0 ? toNum(mix('#FFFFFF', '#A098A8', gloom * 0.7)) : 0xffffff);
    this.mid.setTint(tile);
    const nearTint = mulHex(mulHex(toNum(mix(hexOf(this.spec.midTint), '#FFFFFF', 0.25)), toNum(f.tile)), this.grade);
    const midY = (-cy * ppu * 0.3) / ts;
    this.mid.tilePositionY = midY;
    // only cloud walls drift (and churn in danger); rock, forest and towers stay put
    if (this.cloudyMid) {
      this.midDrift += dt * (rm ? 2 : 4) * (1 + dz * (rm ? 2 : 7));
      this.mid.tilePositionX = this.midDrift / ts;
    }
    // torchlight licking the tower walls, scrolling with them
    for (const tc of this.torches) {
      const span = h * 1.3;
      let ty = (tc.y * span + midY * ts) % span;
      if (ty < 0) ty += span;
      ty -= h * 0.15;
      const fl = rm ? 0.8 : 0.7 + 0.18 * Math.sin(this.t * 9.1 + tc.ph) + 0.12 * Math.sin(this.t * 23.7 + tc.ph * 3);
      tc.o.setPosition(tc.side ? w * 0.9 : w * 0.1, ty).setDisplaySize(w * 0.55, w * 0.7).setAlpha(0.22 * fl);
    }
    // valley mist: thicker low down, early in the climb, and in danger
    {
      const fk = clamp01(0.55 - alt * 0.6 + dz * 0.25) * (W.fire ? 0.6 : 1);
      this.fogLow.setVisible(fk > 0.08).setPosition(0, h).setDisplaySize(w, h * 0.22).setTint(mistCol);
      this.fogLow.setAlpha(0, 0, fk * 0.55, fk * 0.55);
    }
    for (const n of this.nears) {
      n.setTint(nearTint);
      n.tilePositionY = (-cy * ppu * 0.55) / ts;
    }
    // ---- light overlays
    const divine0 = clamp01((lerp2(W.divine, p) + this.divineBoost) * (1 - dz * 0.6) + this.pulse * 0.6 + this.clear * 0.3);
    const divine = divine0 > 0.06 ? divine0 : 0;
    this.rays
      .setVisible(divine > 0)
      .setPosition(cel ? lerp(w / 2, lx, 0.5) : w / 2, -h * 0.04)
      .setTint(this.pulse > 0.05 ? this.pulseCol : 0xffe2a0)
      .setAlpha(divine * 0.32 * (rm ? 1 : 0.85 + 0.15 * Math.sin(this.t * 0.6)))
      .setRotation(rm ? 0 : Math.sin(this.t * 0.15) * 0.04);
    const warm = clamp01(lerp2(W.warm, p) + this.pulse * 0.3);
    this.warmTop.setVisible(warm > 0.01).setTint(this.pulse > 0.05 ? this.pulseCol : 0xffa040).setAlpha(warm * 0.28, warm * 0.28, 0, 0);
    if (cel && this.disc) {
      // one additive pass instead of two: the warm grade rides on the sun's own wash
      this.warm.setVisible(false);
      if (warm > 0.01) this.sunWash.setAlpha(Math.min(1, this.sunWash.alpha + warm * 0.3));
    } else this.warm.setVisible(warm > 0.03).setPosition(w / 2, h * 0.05).setAlpha(warm * 0.35);
    this.sunWash.setVisible(this.sunWash.alpha > 0.02);
    this.sunGlow.setVisible(this.sunGlow.alpha > 0.02);
    if (this.fireLow && this.fireGlow) {
      const k = lerp2(W.fire, p);
      const fl = rm ? 1 : 0.85 + 0.1 * Math.sin(this.t * 7.3) + 0.05 * Math.sin(this.t * 13.1);
      this.fireLow.setVisible(k > 0.02).setPosition(0, h).setAlpha(0, 0, k * 0.46 * fl, k * 0.46 * fl);
      this.fireGlow.setVisible(k > 0.02);
      this.fireGlow.setPosition(w / 2, h * 1.02).setAlpha(k * 0.55 * fl);
    }
    // ---- lightning
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.flash.setAlpha(Math.max(0, this.flash.alpha - dt * 3));
    } else this.flash.setAlpha(0);
    if (this.boltT > 0) {
      this.boltT -= dt;
      for (const b of this.bolts) if (b.alpha > 0) b.setAlpha(Math.max(0, b.alpha - dt * 4));
    } else for (const b of this.bolts) b.setAlpha(0);
    const lr = lerp2(W.lightning, p) * (1 - this.clear);
    if (lr > 0 && Math.random() < dt * lr) this.lightning(0.5);
    // danger rumbles: low, dim sheet-light on the horizon every few seconds
    if (dz > 0.35) {
      this.rumbleT -= dt * dz;
      if (this.rumbleT <= 0) {
        this.rumbleT = 2.5 + Math.random() * 3;
        this.lightning(0.3 + dz * 0.25);
      }
    }
    const vig = clamp01(dz * 0.55 + this.shock * 0.7 + this.loom * 0.35 + this.curse * 0.2);
    this.vignette.setVisible(vig > 0.06).setAlpha(vig * (rm ? 0.6 : 0.85));
    if (this.elephant && this.elephantT >= 0) {
      this.elephantT += dt;
      const k = Math.min(1, this.elephantT / 3);
      const fade = this.elephantGone ? Math.max(0, this.elephant.alpha - dt * 0.8) : Math.min(0.55, k * 0.6);
      this.elephant.setPosition(w * (1.2 - 0.55 * k), h * 0.42 + Math.sin(this.t) * 4).setScale((ppu * 0.9) / RES.T).setAlpha(fade);
    }
  }
}
