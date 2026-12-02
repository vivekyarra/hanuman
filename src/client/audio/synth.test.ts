import { test } from 'node:test';
import assert from 'node:assert/strict';

// Loaded dynamically (non-literal specifier) so this node-side test does not pull the
// browser-only client sources into the tests tsconfig project.
interface AudioLike {
  unlock(): void;
  play(name: string, opts?: { pan?: number; vol?: number }): void;
  music(mood: string | null): void;
  setMuted(m: boolean): void;
  isMuted(): boolean;
  setIntensity(x: number): void;
}

const SFX = [
  'leap',
  'land',
  'bigLand',
  'mote',
  'fall',
  'respawn',
  'grow',
  'shrink',
  'break',
  'shrine',
  'finish',
  'strikeWarn',
  'strike',
  'drain',
  'fill',
  'thunder',
  'knock',
  'crumble',
  'tap',
  'awaken',
  'boon',
  'flicker',
  'sealDull',
  'medal',
  'whoosh',
];
const MOODS = [
  'dawn',
  'tension',
  'boss',
  'quiet',
  'rise',
  'triumph',
  'night',
  null,
];

void test('audio API is a safe no-op without an AudioContext', async () => {
  const spec = './synth.ts';
  const mod = (await import(spec)) as { audio: AudioLike };
  const audio = mod.audio;
  assert.doesNotThrow(() => {
    audio.unlock();
    for (const s of SFX) audio.play(s, { pan: 0.5, vol: 0.8 });
    audio.play('tap');
    for (const m of MOODS) audio.music(m);
    audio.setIntensity(0.7);
    audio.setIntensity(Number.NaN);
    audio.setMuted(true);
    audio.setMuted(false);
  });
  assert.equal(typeof audio.isMuted(), 'boolean');
});
