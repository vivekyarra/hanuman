// Three-camera stage: painted backdrop (column-local screen space), the world
// (world px, zoomed so 9 wu fill the column) and the UI (screen space).
import * as Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../../shared/sim/engine';
import { RES } from './res';

export type Layout = {
  W: number;
  H: number;
  colX: number;
  colW: number;
  /** screen px per world unit */
  ppu: number;
  letterbox: boolean;
};

export class Stage {
  readonly scene: Phaser.Scene;
  readonly bgCam: Phaser.Cameras.Scene2D.Camera;
  readonly worldCam: Phaser.Cameras.Scene2D.Camera;
  readonly uiCam: Phaser.Cameras.Scene2D.Camera;
  readonly bg: Phaser.GameObjects.Layer;
  readonly world: Phaser.GameObjects.Layer;
  readonly top: Phaser.GameObjects.Layer;
  readonly ui: Phaser.GameObjects.Layer;
  readonly U: number;
  L: Layout = { W: 1, H: 1, colX: 0, colW: 1, ppu: 1, letterbox: false };
  /** current view: world-unit y at the screen centre, plus zoom multiplier */
  cy = 8;
  cx = VIEW_W / 2;
  zoomMul = 1;
  shakeX = 0;
  shakeY = 0;
  private listeners: ((l: Layout) => void)[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.U = RES.T;
    this.bgCam = scene.cameras.main;
    this.bgCam.setBackgroundColor('#0E1A33');
    this.worldCam = scene.cameras.add(0, 0, 1, 1, false, 'world');
    this.uiCam = scene.cameras.add(0, 0, 1, 1, false, 'ui');
    this.bg = scene.add.layer();
    this.world = scene.add.layer();
    this.top = scene.add.layer();
    this.ui = scene.add.layer();
    this.bgCam.ignore([this.world, this.top, this.ui]);
    this.worldCam.ignore([this.bg, this.top, this.ui]);
    this.uiCam.ignore([this.bg, this.world]);
    const onResize = () => this.relayout();
    scene.scale.on('resize', onResize);
    scene.events.once('shutdown', () => scene.scale.off('resize', onResize));
    this.relayout();
  }

  onLayout(fn: (l: Layout) => void) {
    this.listeners.push(fn);
    fn(this.L);
  }

  relayout() {
    const W = Math.max(1, this.scene.scale.width);
    const H = Math.max(1, this.scene.scale.height);
    const tall = H / W >= VIEW_H / VIEW_W;
    const ppu = tall ? W / VIEW_W : H / VIEW_H;
    const colW = Math.min(W, Math.round(ppu * VIEW_W));
    const colX = Math.round((W - colW) / 2);
    this.L = { W, H, colX, colW, ppu, letterbox: colW < W - 2 };
    this.bgCam.setViewport(colX, 0, colW, H);
    this.worldCam.setViewport(colX, 0, colW, H);
    this.uiCam.setViewport(0, 0, W, H);
    for (const fn of this.listeners) fn(this.L);
    this.apply();
  }

  /** Visible world height in wu (≥ 16 on tall phones). */
  get viewH() {
    return this.L.H / (this.L.ppu * this.zoomMul);
  }

  apply() {
    const z = (this.L.ppu / this.U) * this.zoomMul;
    this.worldCam.setZoom(z);
    this.worldCam.centerOn(this.cx * this.U + this.shakeX / z, -this.cy * this.U + this.shakeY / z);
  }

  /** world units → screen px */
  toScreen(x: number, y: number) {
    const k = this.L.ppu * this.zoomMul;
    return { x: this.L.colX + this.L.colW / 2 + (x - this.cx) * k + this.shakeX, y: this.L.H / 2 - (y - this.cy) * k + this.shakeY };
  }

  /** screen px → world units */
  toWorld(sx: number, sy: number) {
    const k = this.L.ppu * this.zoomMul;
    return { x: this.cx + (sx - this.L.colX - this.L.colW / 2) / k, y: this.cy - (sy - this.L.H / 2) / k };
  }

  addTo<T extends Phaser.GameObjects.GameObject>(layer: Phaser.GameObjects.Layer, obj: T): T {
    layer.add(obj);
    return obj;
  }
}
