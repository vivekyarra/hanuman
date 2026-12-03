// Helpers for tests: reference solution + fake simulation for varied run times.
import { readFileSync } from 'node:fs';
import type { InputEvent } from '../../shared/types';
import type { TrialLayout, TrialTile } from '../../shared/trial';
import type { SimFn } from './types';

export type Solution = { day: number; finishTick: number; ticks: number; falls: number; motes: number; inputs: InputEvent[] };

export const loadSolution = (day = 1): Solution => {
  const f = new URL(`../../shared/levels/solutions/day${String(day).padStart(2, '0')}.json`, import.meta.url);
  const j: Solution = JSON.parse(readFileSync(f, 'utf8'));
  return j;
};

export type Fake = { ticks: number; falls?: number; motes?: number; fallYs?: number[]; ambushHits?: number[] };

/** A simulate() stand-in that "finishes" at exactly the requested tick. */
export const fakeSim =
  (f: Fake): SimFn =>
  () => ({
    finished: true,
    finishTick: f.ticks,
    ticks: f.ticks,
    falls: f.falls ?? 0,
    motes: f.motes ?? 0,
    fallYs: f.fallYs ?? [],
    ambushHits: f.ambushHits ?? [],
  });

/** Request body matching fakeSim(f). */
export const fakeReq = (day: number, f: Fake, extra: Record<string, unknown> = {}) => ({
  day,
  inputs: [[0, 0]],
  claimedTick: f.ticks,
  falls: f.falls ?? 0,
  motes: f.motes ?? 0,
  ...extra,
});


/** A small valid zig-zag Trial (36 tall, one guard, a spike, a shrine) that the solver clears. */
export const sampleLayout = (extra: TrialTile[] = []): TrialLayout => {
  const tiles: TrialTile[] = [];
  let left = true;
  for (let y = 2.5; y < 32; y += 2.5) {
    tiles.push({ k: 'plat', x: left ? 1 : 5, y, w: 3, type: 'solid' });
    left = !left;
  }
  tiles.push({ k: 'enemy', x: 6.5, y: 10, type: 'guard', path: [5.5, 7.5], period: 260 });
  tiles.push({ k: 'hazard', x: 0, y: 15.5, w: 1, h: 0.5, type: 'spike' });
  tiles.push({ k: 'mote', x: 2.5, y: 6 });
  tiles.push({ k: 'shrine', x: 2.5, y: 17.5 });
  tiles.push({ k: 'goal', x: 2.5, y: 32, w: 4, h: 3 });
  return { v: 1, theme: 'lanka', height: 36, tiles: [...tiles, ...extra] };
};

export const DAY1_NOON = Date.UTC(2026, 11, 9, 12, 0, 0);
export const DAY_MS = 86_400_000;
