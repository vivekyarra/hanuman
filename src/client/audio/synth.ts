// Public entry point of the procedural audio engine (spec 9.2, 4.0 #4).
import { AudioEngine } from './engine';
import type { AudioApi, Ctx } from './engine';

export type { SfxName, Mood } from './engine';

function makeContext(): Ctx | null {
  try {
    const g = globalThis as unknown as {
      AudioContext?: new (o?: AudioContextOptions) => AudioContext;
      webkitAudioContext?: new () => AudioContext;
    };
    const Ctor = g.AudioContext ?? g.webkitAudioContext;
    return Ctor ? new Ctor({ latencyHint: 'interactive' }) : null;
  } catch {
    return null;
  }
}

export const audio: AudioApi = new AudioEngine(makeContext);
