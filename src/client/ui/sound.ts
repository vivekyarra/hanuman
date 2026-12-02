// Safe facade over the synth (audio/synth.ts). UI never crashes on audio.
import { audio, type SfxName } from '../audio/synth';
import { prefs } from './prefs';

type Mood = Parameters<typeof audio.music>[0];

let unlocked = false;

export const sfx = {
  unlock() {
    if (unlocked) return;
    unlocked = true;
    try {
      audio.setMuted(prefs.muted);
      audio.unlock();
    } catch {
      /* no audio */
    }
  },
  play(name: SfxName) {
    try {
      audio.play(name);
    } catch {
      /* ignore */
    }
  },
  music(mood: Mood) {
    try {
      audio.music(mood);
    } catch {
      /* ignore */
    }
  },
  get muted(): boolean {
    return prefs.muted;
  },
  setMuted(m: boolean) {
    prefs.muted = m;
    try {
      audio.setMuted(m);
    } catch {
      /* ignore */
    }
  },
};
