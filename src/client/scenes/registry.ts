// Scene keys, readiness and scene switching shared by the public API.
import type * as Phaser from 'phaser';

export const KEYS = { boot: 'Boot', backdrop: 'Backdrop', climb: 'Climb', invade: 'Invade', ambush: 'Ambush' } as const;

let readyResolve: (() => void) | null = null;
export const readyPromise = new Promise<void>((r) => {
  readyResolve = r;
});
export let isReady = false;
export const markReady = () => {
  isReady = true;
  readyResolve?.();
};

/** Set once the shell asked for any scene, so Boot does not override it. */
export const requested = { any: false };

/** Stop every scene of ours except `key`, then (re)start it with data. */
export const switchTo = (game: Phaser.Game, key: string, data?: object) => {
  requested.any = true;
  const go = () => {
    for (const k of [KEYS.boot, KEYS.backdrop, KEYS.climb, KEYS.invade, KEYS.ambush]) {
      if (k === key) continue;
      if (game.scene.isActive(k) || game.scene.isPaused(k) || game.scene.isSleeping(k)) game.scene.stop(k);
    }
    game.scene.start(key, data);
  };
  // Always defer to a microtask: switches are often requested from inside a
  // scene's own update (e.g. the finish hook), and stopping a scene mid-step
  // makes Phaser read a torn-down `scene.sys`.
  if (isReady) queueMicrotask(go);
  else void readyPromise.then(go);
};
