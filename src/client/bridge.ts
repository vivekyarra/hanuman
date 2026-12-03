// Contract between the Phaser layer (scenes/, render/) and the app shell
// (app.ts, ui/, net/). The Phaser side implements these functions in
// scenes/index.ts; the shell only talks to the game through them.
import type { AmbushTrap, InputEvent, Level, StrikeEvent } from '../shared/types';

export type ClimbStart = {
  level: Level;
  /** async ambush traps placed by other players for this day */
  ambush: AmbushTrap[];
  /** watch-mode: replay this run instead of reading taps */
  replay?: { name: string; inputs: InputEvent[]; strikes: StrikeEvent[]; ambush: AmbushTrap[] };
  /** cosmetic earned when the community Jai meter hits 100% */
  goldenTail: boolean;
  /** show the pulsing "Tap" hands + in-world hints (first-time players) */
  showHints: boolean;
  /** sound/music enabled */
  muted: boolean;
  reducedMotion: boolean;
  /** pause-menu label of the 'map' action (Trials: "Leave Trial") */
  exitLabel?: string;
  /** a small ribbon at the bottom (Trials: "⚔ Trial: <title>") */
  ribbon?: string;
};

export type ClimbFinish = {
  inputs: InputEvent[];
  strikes: StrikeEvent[];
  ambush: AmbushTrap[];
  finishTick: number;
  /** ticks from first input to goal */
  ticks: number;
  falls: number;
  motes: number;
  fallYs: number[];
  replay: boolean;
  invader?: string;
};

export type ClimbHooks = {
  onFinish(f: ClimbFinish): void;
  /** pause menu actions that leave the climb */
  onExit(action: 'map' | 'restart'): void;
  onMuteChange(muted: boolean): void;
};

export type ClimbController = {
  /** a live invader struck at lane-center x (world units 0..9) */
  queueStrike(x: number): void;
  invaderJoined(name: string, role: string): void;
  invaderLeft(): void;
  snapshot(): { x: number; y: number; tick: number; falls: number; done: boolean };
  destroy(): void;
};

export type InvadeStart = {
  level: Level;
  climber: string;
  /** e.g. 'Indra', 'Storm Crows' */
  role: string;
  muted: boolean;
  reducedMotion: boolean;
};

export type InvadeHooks = {
  /** player tapped to strike at lane-center x. Return false if on cooldown/rejected. */
  onStrike(x: number): boolean;
  onExit(): void;
};

export type InvadeController = {
  pushPos(x: number, y: number, tick: number, falls: number): void;
  end(reason: 'finished' | 'left', falls: number): void;
  destroy(): void;
};

export type AmbushStart = { level: Level; existing: AmbushTrap[]; role: string };
export type AmbushHooks = { onDone(traps: { y: number; x: number }[]): void; onCancel(): void };
export type AmbushController = { destroy(): void };
