// Letterbox temple-pillar borders, paper grain and vignette.
import type * as Phaser from 'phaser';
import type { Theme } from '../../shared/types';
import type { Layout, Stage } from './stage';
import { ensureFrame } from './themes';

export class Chrome {
  private vig: Phaser.GameObjects.Image;
  private grain: Phaser.GameObjects.TileSprite;
  private sides: Phaser.GameObjects.TileSprite[] = [];
  private shadows: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, st: Stage, theme: Theme) {
    const key = ensureFrame(scene, theme);
    this.vig = scene.add.image(0, 0, 'vignette').setOrigin(0, 0);
    st.top.add(this.vig);
    for (let i = 0; i < 2; i++) {
      const sh = scene.add.image(0, 0, 'white').setOrigin(0, 0).setTint(0x000000).setAlpha(0.35);
      const t = scene.add.tileSprite(0, 0, 4, 4, key).setOrigin(0, 0);
      st.top.add([sh, t]);
      this.sides.push(t);
      this.shadows.push(sh);
    }
    this.grain = scene.add.tileSprite(0, 0, 4, 4, 'grain').setOrigin(0, 0).setAlpha(0.06);
    st.ui.add(this.grain);
    st.onLayout((L) => this.layout(L));
  }

  /** Keep the grain over everything (call after adding HUD objects). */
  raise(st: Stage) {
    st.ui.bringToTop(this.grain);
  }

  layout(L: Layout) {
    this.vig.setPosition(L.colX, 0).setDisplaySize(L.colW, L.H);
    this.grain.setSize(L.W, L.H);
    const sw = L.colX;
    this.sides.forEach((t, i) => {
      t.setVisible(L.letterbox);
      const x = i === 0 ? 0 : L.colX + L.colW;
      t.setPosition(x, 0).setSize(Math.max(1, sw), L.H);
      // pillar texture is 256 wide: fit the pillar to the side width (clamped)
      const s = Math.max(0.35, Math.min(1.6, sw / 256));
      t.setTileScale(s);
      t.tilePositionX = i === 0 ? -(sw / s - 256) / 2 : -(sw / s - 256) / 2;
      const sh = this.shadows[i];
      sh?.setVisible(L.letterbox).setPosition(i === 0 ? L.colX - 10 : L.colX + L.colW, 0).setDisplaySize(10, L.H);
    });
  }
}

