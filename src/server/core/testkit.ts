// Helpers for tests: reference solution + fake simulation for varied run times.
import { readFileSync } from 'node:fs';
import type { InputEvent, RunResult } from '../../shared/types';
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

export const unusedResult: RunResult = { finished: false, finishTick: -1, ticks: -1, falls: 0, motes: 0, fallYs: [], ambushHits: [] };

export const DAY1_NOON = Date.UTC(2026, 11, 2, 12, 0, 0);
export const DAY_MS = 86_400_000;
