// Boot: paint every core texture procedurally, then idle on a painted backdrop.
import * as Phaser from 'phaser';
import { ensureHero } from '../render/heroArt';
import { loadHeroPhoto } from '../render/heroPhoto';
import { chooseT, loadFonts, RES } from '../render/res';
import { generateCore } from '../render/textures';
import { ensureTheme } from '../render/themes';
import { isReady, KEYS, markReady, requested } from './registry';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: KEYS.boot });
  }

  create() {
    if (isReady) return;
    const t0 = performance.now();
    chooseT(this.scale.width, this.scale.height);
    generateCore(this, RES.T);
    ensureHero(this, 'child', RES.T);
    ensureTheme(this, 'sky');
    // the adult hero's photo atlas (the cinematic's Hanuman) streams in behind the boot
    loadHeroPhoto(this);
    const painted = performance.now() - t0;
    void loadFonts().then(() => {
      RES.ready = true;
      markReady();
      // give the shell a beat to ask for its own scene (whenReady().then(...)) so the two starts never race
      window.setTimeout(() => {
        if (!requested.any) this.game.scene.start(KEYS.backdrop, { theme: 'sky' });
      }, 150);
      if (painted > 1200) console.warn(`[hanuman] boot painting took ${Math.round(painted)} ms`);
    });
  }
}
