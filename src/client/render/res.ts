// Shared render resolution. Textures are painted at T px per world unit and the
// world camera zooms so 9 wu fill the play column. T is chosen once at boot.
import type * as Phaser from 'phaser';

export const RES = {
  /** texture / world pixels per world unit */
  T: 64,
  ready: false,
  fontsReady: false,
};

/** Pick a texture density close to the on-screen density (no mipmaps in WebGL1 NPOT). */
export const chooseT = (w: number, h: number) => {
  const ppu = h / w >= 16 / 9 ? w / 9 : h / 16;
  RES.T = Math.round(Math.max(44, Math.min(112, ppu * 1.2)));
  return RES.T;
};

/** game pixels per CSS pixel (1 unless the shell renders at devicePixelRatio). */
export const uiScale = (game: Phaser.Game) => {
  const r = game.canvas.getBoundingClientRect();
  if (!r.width) return 1;
  return Math.max(0.5, Math.min(4, game.canvas.width / r.width));
};

let fontPromise: Promise<void> | null = null;

/** Load the bundled display fonts via FontFace (never blocks more than ~700 ms). */
export const loadFonts = (): Promise<void> => {
  if (fontPromise) return fontPromise;
  const load = async () => {
    if (typeof FontFace === 'undefined' || !document.fonts) return;
    const faces = [
      new FontFace('Yatra One', 'url(/fonts/YatraOne.woff2) format("woff2"), url(fonts/YatraOne.woff2) format("woff2")'),
      new FontFace('Rozha One', 'url(/fonts/RozhaOne.woff2) format("woff2"), url(fonts/RozhaOne.woff2) format("woff2")'),
    ];
    await Promise.all(
      faces.map(async (f) => {
        try {
          const loaded = await f.load();
          document.fonts.add(loaded);
        } catch {
          /* font missing: fall back to serif */
        }
      }),
    );
  };
  fontPromise = Promise.race([load(), new Promise<void>((r) => setTimeout(r, 700))]).then(() => {
    RES.fontsReady = true;
  });
  return fontPromise;
};
