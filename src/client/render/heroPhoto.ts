// The adult Hanuman as a photo cut-out puppet, cut from the approved cinematic (public/hero/
// hanuman.webp, ~160 KB): whole-body poses on one atlas plus the gada on its own. HeroView
// rigs these instead of the painted layers once the atlas has loaded (the painted hero stays
// as the fallback, and the child of Days 1–3 is always painted). Purely visual.
import type * as Phaser from 'phaser';

export const PHOTO_KEY = 'hero_photo';

type XY = readonly [number, number];
export type PhotoFrame = {
  /** atlas rect */
  r: readonly [number, number, number, number];
  /** anchors in frame px: the planted foot (ground pivot), eye, mouth, near fist, tail root, head */
  foot: XY;
  eye: XY;
  mouth: XY;
  fist: XY;
  tail: XY;
  head: XY;
};

/**
 * Atlas px per world unit: the key frame's eye sits ~1.74 wu above the feet, like the
 * painted adult, so the hitbox, sizes and anchors elsewhere stay as they were.
 */
export const PHOTO_PPW = 202;

/** Poses: '…Bare' variants have the slung gada removed (it is in his hand). */
export const PHOTO_FRAMES = {
  idle: { r: [250, 0, 166, 400], foot: [77, 397.5], eye: [117, 46], mouth: [119.5, 61], fist: [150, 239], tail: [16, 210], head: [106, 40] },
  idleBare: { r: [418, 0, 166, 400], foot: [77, 397.5], eye: [117, 46], mouth: [119.5, 61], fist: [150, 239], tail: [16, 210], head: [106, 40] },
  stride: { r: [586, 0, 208, 380], foot: [102.5, 357], eye: [183, 33.5], mouth: [188, 49.5], fist: [196, 210.5], tail: [20, 224.5], head: [170, 29.5] },
  strideBare: { r: [796, 0, 208, 377], foot: [102.5, 354.5], eye: [183, 31], mouth: [188, 47], fist: [196, 208], tail: [20, 222], head: [170, 27] },
  crouch: { r: [0, 538, 210, 332], foot: [75, 314], eye: [194, 59], mouth: [198, 72.5], fist: [181, 217.5], tail: [20, 187.5], head: [180, 56.5] },
  crouchBare: { r: [212, 538, 210, 332], foot: [75, 314], eye: [194, 59], mouth: [198, 72.5], fist: [181, 217.5], tail: [20, 187.5], head: [180, 56.5] },
  launch: { r: [782, 538, 236, 305], foot: [105, 290], eye: [220, 62.5], mouth: [225, 75], fist: [207.5, 220], tail: [35, 122.5], head: [207.5, 57.5] },
  fly: { r: [424, 538, 356, 321], foot: [165, 300.5], eye: [260, 25.5], mouth: [264, 35.5], fist: [312.5, 98], tail: [117.5, 113], head: [252.5, 23] },
  front: { r: [0, 0, 248, 536], foot: [135, 491], eye: [135, 66], mouth: [135, 86], fist: [203, 326], tail: [108, 306], head: [135, 61] },
} as const satisfies Record<string, PhotoFrame>;
export type PhotoPose = keyof typeof PHOTO_FRAMES;

/** The gada alone, upright (head on top): grip near the pommel. */
export const PHOTO_GADA = { r: [0, 872, 42, 207], grip: [21, 178] } as const;

let started = false;

/** The atlas is in the texture manager (shared by every scene). */
export const photoReady = (scene: Phaser.Scene) => scene.textures.exists(PHOTO_KEY);

/** Boot: fetch the atlas in the background; until it lands the painted hero is shown. */
export const loadHeroPhoto = (scene: Phaser.Scene) => {
  if (started || typeof Image === 'undefined') return;
  started = true;
  const tm = scene.textures;
  const urls = ['/hero/hanuman.webp', 'hero/hanuman.webp'];
  const next = () => {
    const url = urls.shift();
    if (!url) return;
    const img = new Image();
    img.decoding = 'async';
    img.onerror = next;
    img.onload = () => {
      if (tm.exists(PHOTO_KEY)) return;
      const tex = tm.addImage(PHOTO_KEY, img);
      if (!tex) return;
      for (const [name, f] of Object.entries(PHOTO_FRAMES)) tex.add(name, 0, f.r[0], f.r[1], f.r[2], f.r[3]);
      const g = PHOTO_GADA.r;
      tex.add('gada', 0, g[0], g[1], g[2], g[3]);
    };
    img.src = url;
  };
  next();
};
