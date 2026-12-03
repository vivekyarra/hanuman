// The adult Hanuman as a photo cut-out puppet, cut from the approved cinematic: whole-body
// poses on one atlas plus the gada on its own (public/hero/hanuman.webp ~165 KB, and
// hanuman@2x.webp ~250 KB for DPR 2+, the same layout at 1.5x). HeroView rigs these instead of the painted layers once the atlas has loaded (the painted hero stays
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
  idle: { r: [248, 0, 163, 396], foot: [76, 396], eye: [116, 44.5], mouth: [118.5, 59.5], fist: [149, 237.5], tail: [15, 208.5], head: [105, 38.5] },
  idleBare: { r: [413, 0, 163, 396], foot: [76, 396], eye: [116, 44.5], mouth: [118.5, 59.5], fist: [149, 237.5], tail: [15, 208.5], head: [105, 38.5] },
  stride: { r: [578, 0, 200, 377], foot: [96, 356], eye: [176.5, 32.5], mouth: [181.5, 48.5], fist: [189.5, 209.5], tail: [13.5, 223.5], head: [163.5, 28.5] },
  strideBare: { r: [780, 0, 200, 374], foot: [96, 353], eye: [176.5, 29.5], mouth: [181.5, 45.5], fist: [189.5, 206.5], tail: [13.5, 220.5], head: [163.5, 25.5] },
  crouch: { r: [0, 526, 208, 327], foot: [75, 313], eye: [194, 58], mouth: [198, 71.5], fist: [181, 216.5], tail: [20, 186.5], head: [180, 55.5] },
  crouchBare: { r: [566, 526, 208, 306], foot: [75, 292.5], eye: [194, 37.5], mouth: [198, 51], fist: [181, 196], tail: [20, 166], head: [180, 35] },
  launch: { r: [356, 855, 235, 300], foot: [105, 289], eye: [220, 61.5], mouth: [225, 74], fist: [207.5, 219], tail: [35, 121.5], head: [207.5, 56.5] },
  launchBare: { r: [593, 855, 235, 280], foot: [105, 269], eye: [220, 41.5], mouth: [225, 54], fist: [207.5, 199], tail: [35, 101.5], head: [207.5, 36.5] },
  flyBare: { r: [0, 855, 354, 304], foot: [165, 284.5], eye: [260, 9.5], mouth: [264, 19.5], fist: [312.5, 82], tail: [117.5, 97], head: [252.5, 7] },
  fly: { r: [210, 526, 354, 318], foot: [165, 299.5], eye: [260, 24.5], mouth: [264, 34.5], fist: [312.5, 97], tail: [117.5, 112], head: [252.5, 22] },
  front: { r: [0, 0, 246, 524], foot: [134, 489.5], eye: [134, 64.5], mouth: [134, 84.5], fist: [202, 324.5], tail: [107, 304.5], head: [134, 59.5] },
} as const satisfies Record<string, PhotoFrame>;
export type PhotoPose = keyof typeof PHOTO_FRAMES;

/** The gada alone, upright (head on top): grip near the pommel. */
export const PHOTO_GADA = { r: [830, 855, 42, 207], grip: [21, 178] } as const;

let started = false;
/** texture px per frame px: 1, or 1.5 for the hi-DPR atlas */
let res = 1;
export const photoRes = () => res;

/** The atlas is in the texture manager (shared by every scene). */
export const photoReady = (scene: Phaser.Scene) => scene.textures.exists(PHOTO_KEY);

/**
 * Boot: fetch the atlas in the background; until it lands the painted hero is shown. Screens
 * at DPR 2+ get the 1.5x atlas (same layout, ~250 KB) so he stays sharp at his full size.
 */
export const loadHeroPhoto = (scene: Phaser.Scene) => {
  if (started || typeof Image === 'undefined') return;
  started = true;
  const tm = scene.textures;
  const hiDpr = typeof window !== 'undefined' && (window.devicePixelRatio || 1) >= 2;
  const tries: [string, number][] = [];
  if (hiDpr) tries.push(['/hero/hanuman@2x.webp', 1.5], ['hero/hanuman@2x.webp', 1.5]);
  tries.push(['/hero/hanuman.webp', 1], ['hero/hanuman.webp', 1]);
  const next = () => {
    const t = tries.shift();
    if (!t) return;
    const [url, s] = t;
    const img = new Image();
    img.decoding = 'async';
    img.onerror = next;
    img.onload = () => {
      if (tm.exists(PHOTO_KEY)) return;
      const tex = tm.addImage(PHOTO_KEY, img);
      if (!tex) return;
      res = s;
      const add = (name: string, r: readonly number[]) => tex.add(name, 0, Math.round((r[0] ?? 0) * s), Math.round((r[1] ?? 0) * s), Math.round((r[2] ?? 0) * s), Math.round((r[3] ?? 0) * s));
      for (const [name, f] of Object.entries(PHOTO_FRAMES)) add(name, f.r);
      add('gada', PHOTO_GADA.r);
    };
    img.src = url;
  };
  next();
};
