// Public Phaser-side API (implements src/client/bridge.ts).
import type * as Phaser from 'phaser';
import type {
  AmbushController,
  AmbushHooks,
  AmbushStart,
  ClimbController,
  ClimbHooks,
  ClimbStart,
  InvadeController,
  InvadeHooks,
  InvadeStart,
} from '../bridge';
import type { Theme } from '../../shared/types';
import { AmbushScene, AmbushSession } from './Ambush';
import { BackdropScene } from './Backdrop';
import { BootScene } from './Boot';
import { ClimbScene, ClimbSession } from './Climb';
import { InvadeScene, InvadeSession } from './Invade';
import { KEYS, readyPromise, switchTo } from './registry';

export const SCENES: Phaser.Types.Scenes.SceneType[] = [BootScene, BackdropScene, ClimbScene, InvadeScene, AmbushScene];

/** Resolves once every boot texture is painted (and fonts loaded or timed out). */
export function whenReady(game: Phaser.Game): Promise<void> {
  void game;
  return readyPromise;
}

export function startClimb(game: Phaser.Game, opts: ClimbStart, hooks: ClimbHooks): ClimbController {
  const ses = new ClimbSession(opts, hooks);
  switchTo(game, KEYS.climb, { session: ses });
  return ses.controller();
}

export function startInvade(game: Phaser.Game, opts: InvadeStart, hooks: InvadeHooks): InvadeController {
  const ses = new InvadeSession(opts, hooks);
  switchTo(game, KEYS.invade, { session: ses });
  return ses.controller();
}

export function startAmbushEditor(game: Phaser.Game, opts: AmbushStart, hooks: AmbushHooks): AmbushController {
  const ses = new AmbushSession(opts, hooks);
  switchTo(game, KEYS.ambush, { session: ses });
  return ses.controller();
}

/** Idle painted parallax backdrop behind DOM menus. */
export function showBackdrop(game: Phaser.Game, theme: Theme): void {
  switchTo(game, KEYS.backdrop, { theme });
}
