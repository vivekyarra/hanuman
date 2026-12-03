// Cinematic photo worlds: AI-generated, graded plates (far sky/horizon, a keyed mid band,
// keyed near edge strips) loaded lazily for the current day only, drawn as Phaser
// tileSprites so parallax is just texture offsets — vertical climbs, horizontal runs and
// dives all move the layers at their own depth. Falls back to the painted worlds if a
// pack is missing or fails to load.
import type * as Phaser from 'phaser';
import type { Theme } from '../../shared/types';

export type PackId = 'dawn' | 'storm' | 'jungle' | 'rock' | 'shore' | 'ocean' | 'lanka' | 'grove' | 'war' | 'burn' | 'himalaya';
export type PlatTexId = 'rock' | 'stone' | 'gold' | 'ice' | 'wood';

type PackSpec = {
  /** keyed mid band (mountains, city, trees) */
  mid: boolean;
  /** keyed near edge strip (foliage, rock, ramparts) */
  near: boolean;
  /** horizon height in the far plate (0 top … 1 bottom) — mid band sits on it */
  horizon: number;
  /** the plate's key light: rim colour and the screen direction it comes from */
  rim: number;
  rimDir: { x: number; y: number };
  /** multiplier for the hero's diffuse light in this world */
  heroTint: number;
};

export const PACKS: Record<PackId, PackSpec> = {
  dawn: { mid: true, near: false, horizon: 0.6, rim: 0xffc070, rimDir: { x: -0.3, y: -0.6 }, heroTint: 0xfff0dc },
  storm: { mid: false, near: false, horizon: 0.55, rim: 0xc8d8ff, rimDir: { x: 0.2, y: -1 }, heroTint: 0xc8d0e0 },
  jungle: { mid: false, near: true, horizon: 0.65, rim: 0xffe0a0, rimDir: { x: -0.6, y: -0.8 }, heroTint: 0xe4ecd8 },
  rock: { mid: true, near: true, horizon: 0.55, rim: 0xffc080, rimDir: { x: -0.7, y: -0.5 }, heroTint: 0xf4e4d0 },
  shore: { mid: false, near: false, horizon: 0.45, rim: 0xffb070, rimDir: { x: -0.8, y: -0.3 }, heroTint: 0xe0e4e8 },
  ocean: { mid: true, near: false, horizon: 0.38, rim: 0xffc070, rimDir: { x: 0, y: -0.8 }, heroTint: 0xf0e8dc },
  lanka: { mid: true, near: true, horizon: 0.55, rim: 0xffa850, rimDir: { x: 0.6, y: 0.4 }, heroTint: 0xd8c8b8 },
  grove: { mid: true, near: true, horizon: 0.68, rim: 0xc0c8ff, rimDir: { x: 0.3, y: -0.9 }, heroTint: 0xc8c4d8 },
  war: { mid: true, near: true, horizon: 0.55, rim: 0xff8850, rimDir: { x: -0.8, y: -0.3 }, heroTint: 0xe8c8b8 },
  burn: { mid: true, near: true, horizon: 0.45, rim: 0xff7a30, rimDir: { x: 0, y: 1 }, heroTint: 0xe8b8a0 },
  himalaya: { mid: true, near: false, horizon: 0.6, rim: 0xb0d0ff, rimDir: { x: 0.2, y: -1 }, heroTint: 0xb8c8e0 },
};

/** How the hero should be lit to sit in a world's photo plate (fed to HeroView.setLighting once it exists). */
export type HeroLighting = { tint: number; rimColor: number; rimDir: { x: number; y: number } };

const DAY_PACK: Record<number, PackId> = {
  1: 'dawn', 2: 'storm', 3: 'dawn', 4: 'jungle', 5: 'rock', 6: 'jungle', 7: 'rock', 8: 'jungle', 9: 'rock', 10: 'jungle',
  11: 'jungle', 12: 'rock', 13: 'rock', 14: 'rock', 15: 'shore', 16: 'shore', 17: 'shore', 18: 'dawn', 19: 'ocean', 20: 'ocean',
  21: 'ocean', 22: 'ocean', 23: 'lanka', 24: 'lanka', 25: 'grove', 26: 'war', 27: 'burn', 28: 'himalaya', 29: 'himalaya', 30: 'dawn',
};

const THEME_PACK: Record<Theme, PackId> = {
  sky: 'dawn', storm: 'storm', wind: 'dawn', forest: 'jungle', rock: 'rock', shore: 'shore', ocean: 'ocean', lanka: 'lanka', himalaya: 'himalaya',
};

export const packFor = (theme: Theme, day?: number): PackId => (day && DAY_PACK[day]) || THEME_PACK[theme];

export const photoKey = (pack: PackId, layer: 'far' | 'mid' | 'near') => `ph_${pack}_${layer}`;
export const platTexKey = (t: PlatTexId) => `ptex_${t}`;
const PLAT_TEX: PlatTexId[] = ['rock', 'stone', 'gold', 'ice', 'wood'];

/** Queue the current day's plates and the platform textures on a scene's loader (call from preload). */
export const queueWorld = (scene: Phaser.Scene, theme: Theme, day?: number) => {
  const pack = packFor(theme, day);
  const spec = PACKS[pack];
  const want: [string, string][] = [[photoKey(pack, 'far'), `worlds/${pack}/far.webp`]];
  if (spec.mid) want.push([photoKey(pack, 'mid'), `worlds/${pack}/mid.webp`]);
  if (spec.near) want.push([photoKey(pack, 'near'), `worlds/${pack}/near.webp`]);
  for (const t of PLAT_TEX) want.push([platTexKey(t), `worlds/tex/${t}.webp`]);
  for (const [k, url] of want) if (!scene.textures.exists(k)) scene.load.image(k, url);
};

/** The platform texture image, if loaded (used while baking platform canvases). */
export const platTexImage = (scene: Phaser.Scene, t: PlatTexId): CanvasImageSource | undefined => {
  const k = platTexKey(t);
  if (!scene.textures.exists(k)) return undefined;
  return scene.textures.get(k).getSourceImage() as CanvasImageSource;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * The photographic layers of one world. Far: covers the column with a little vertical
 * overflow that is revealed as you climb. Mid: a keyed band standing on the horizon,
 * sinking away with altitude. Near: soft dark edge strips that stream past fastest.
 */
export class PhotoLayers {
  readonly pack: PackId;
  readonly far: Phaser.GameObjects.TileSprite;
  readonly mid: Phaser.GameObjects.TileSprite | null = null;
  readonly near: Phaser.GameObjects.TileSprite[] = [];
  private spec: PackSpec;
  private w = 1;
  private h = 1;
  private farS = 1;
  private midS = 1;
  private nearS = 1;

  get spec0(): Readonly<PackSpec> {
    return this.spec;
  }

  static available(scene: Phaser.Scene, theme: Theme, day?: number) {
    return scene.textures.exists(photoKey(packFor(theme, day), 'far'));
  }

  constructor(scene: Phaser.Scene, theme: Theme, day: number | undefined, add: <T extends Phaser.GameObjects.GameObject>(o: T) => T) {
    this.pack = packFor(theme, day);
    this.spec = PACKS[this.pack];
    this.far = add(scene.add.tileSprite(0, 0, 4, 4, photoKey(this.pack, 'far')).setOrigin(0, 0));
    if (this.spec.mid && scene.textures.exists(photoKey(this.pack, 'mid'))) {
      this.mid = add(scene.add.tileSprite(0, 0, 4, 4, photoKey(this.pack, 'mid')).setOrigin(0, 1));
    }
    if (this.spec.near && scene.textures.exists(photoKey(this.pack, 'near'))) {
      for (let i = 0; i < 2; i++) this.near.push(scene.add.tileSprite(0, 0, 4, 4, photoKey(this.pack, 'near')).setOrigin(0, 0));
    }
  }

  layout(w: number, h: number) {
    this.w = w;
    this.h = h;
    const ft = this.far.texture.getSourceImage() as HTMLImageElement;
    // the far plate is horizontally seamless: cover the column's height + 14%
    this.farS = Math.max((h * 1.14) / ft.height, w / ft.width);
    this.far.setSize(w, h).setTileScale(this.farS);
    if (this.mid) {
      const mt = this.mid.texture.getSourceImage() as HTMLImageElement;
      // the seamless band repeats every ~1.6 column widths
      this.midS = (w * 1.6) / mt.width;
      this.mid.setSize(w, Math.ceil(mt.height * this.midS)).setTileScale(this.midS);
    }
    for (const [i, n] of this.near.entries()) {
      const nt = n.texture.getSourceImage() as HTMLImageElement;
      const sw = Math.ceil(w * 0.17);
      this.nearS = sw / nt.width;
      n.setSize(sw, h).setTileScale(this.nearS).setPosition(i ? w - sw : 0, 0).setFlipX(i === 1);
    }
  }

  /** Re-insert the near strips (they draw in front of far life, behind the platforms). */
  addNear(add: <T extends Phaser.GameObjects.GameObject>(o: T) => T) {
    for (const n of this.near) add(n);
  }

  /**
   * @param cy camera y (world units), ppu pixels per unit
   * @param cx camera x (world units) for horizontal runs
   * @param alt 0 … 1 altitude through the level
   */
  update(cy: number, cx: number, ppu: number, alt: number, tintFar: number, tintMid: number, tintNear: number) {
    const w = this.w;
    const h = this.h;
    const ft = this.far.texture.getSourceImage() as HTMLImageElement;
    const visH = h / this.farS;
    const over = Math.max(0, ft.height - visH);
    // climbing reveals the upper sky; a dive reveals the horizon again
    this.far.tilePositionY = over * (1 - clamp01(alt));
    this.far.tilePositionX = (ft.width - w / this.farS) / 2 + (cx * ppu * 0.05) / this.farS;
    this.far.setTint(tintFar);
    if (this.mid) {
      const horizonY = (this.spec.horizon * ft.height - this.far.tilePositionY) * this.farS;
      // the band stands on the horizon and sinks away as you rise (stronger than the far plate)
      const bottom = horizonY + this.mid.height * 0.55 + clamp01(alt) * h * 0.25;
      this.mid.setPosition(0, bottom);
      this.mid.setVisible(bottom - this.mid.height < h);
      this.mid.tilePositionX = (cx * ppu * 0.18) / this.midS + 37;
      this.mid.setTint(tintMid);
    }
    for (const [i, n] of this.near.entries()) {
      // the two sides pass out of phase, so a piece drifts by on one side, then the other
      const th = (n.texture.getSourceImage() as HTMLImageElement).height;
      n.tilePositionY = (-cy * ppu * 0.6) / this.nearS + (i ? th * 0.5 : 0);
      n.setTint(tintNear);
    }
  }

  setVisible(v: boolean) {
    this.far.setVisible(v);
    this.mid?.setVisible(v);
    for (const n of this.near) n.setVisible(v);
  }
}

/** Which photo surface a platform / block style is made of (clouds stay painted). */
export const skinFor = (style: string, theme: Theme): PlatTexId | null => {
  switch (style) {
    case 'ledge':
    case 'crumble':
    case 'outcrop':
      return 'rock';
    case 'snow':
    case 'ice':
      return 'ice';
    case 'cornice':
      return theme === 'lanka' ? 'gold' : 'stone';
    case 'roof':
      return 'gold';
    case 'wood':
    case 'branch':
    case 'drift':
      return 'wood';
    case 'stone':
      return theme === 'lanka' ? 'gold' : theme === 'rock' || theme === 'shore' || theme === 'himalaya' ? 'rock' : 'stone';
    default:
      return null;
  }
};

/**
 * Photo-texture a painted canvas in place: the photo surface is clipped to what is already
 * painted and laid over it (overlay keeps the painted light, edges and silhouette — the
 * readable walking edge — while the surface gains real grain, pits and veins).
 */
export const photoSkin = (scene: Phaser.Scene, c: HTMLCanvasElement, t: PlatTexId | null, T: number, seed: number, amount = 0.9) => {
  if (!t) return;
  const img = platTexImage(scene, t);
  if (!img) return;
  const tmp = document.createElement('canvas');
  tmp.width = c.width;
  tmp.height = c.height;
  const g = tmp.getContext('2d');
  const cg = c.getContext('2d');
  if (!g || !cg) return;
  const pat = g.createPattern(img, 'repeat');
  if (!pat) return;
  // one texture tile ≈ 2.2 tiles of world; offset per platform so neighbours differ
  const tw = (img as HTMLImageElement).width || 384;
  const s = (T * 2.2) / tw;
  pat.setTransform(new DOMMatrix([s, 0, 0, s, (seed * 97) % tw, (seed * 57) % tw]));
  g.fillStyle = pat;
  g.fillRect(0, 0, tmp.width, tmp.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(c, 0, 0);
  cg.save();
  cg.globalCompositeOperation = 'overlay';
  cg.globalAlpha = amount;
  cg.drawImage(tmp, 0, 0);
  // a second, soft multiply pass deepens the pits and crevices
  cg.globalCompositeOperation = 'multiply';
  cg.globalAlpha = amount * 0.35;
  cg.drawImage(tmp, 0, 0);
  cg.restore();
};
