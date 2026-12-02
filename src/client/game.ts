// Expanded-view entry: boots Phaser under a DOM overlay and mounts the app shell.
import * as Phaser from 'phaser';
import { App } from './app';
import { SCENES } from './scenes/index';

const container = document.getElementById('game-container');
const ui = document.getElementById('ui');

if (container && ui) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    scene: SCENES,
    backgroundColor: '#0E1A33',
  });
  const app = new App(game, ui);
  app.start().catch((e: unknown) => {
    console.error('app failed to start', e);
    document.getElementById('boot')?.remove();
  });
}
