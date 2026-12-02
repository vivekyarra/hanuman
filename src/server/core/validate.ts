// Pure run validation (anti-cheat): shape checks + server re-simulation.
import { PHYS, simulate, ticksToMs } from '../../shared/sim/engine';
import type { Level, AmbushTrap, InputEvent, RunResult, StrikeEvent } from '../../shared/types';
import { isInt, isNum, isRecord } from './util';
import type { SimFn } from './types';

export const MAX_STRIKES = 200;
export const MAX_AMBUSH = 12;
export const STRIKE_X_TOL = 0.01;

const parseInputs = (raw: unknown): InputEvent[] | string => {
  if (!Array.isArray(raw)) return 'inputs must be a list';
  if (raw.length === 0) return 'no inputs';
  if (raw.length > PHYS.maxInputs) return 'input log too long';
  const out: InputEvent[] = [];
  let prev = 0;
  for (const e of raw) {
    if (!Array.isArray(e) || e.length !== 2) return 'bad input entry';
    const [t, d] = e;
    if (!isInt(t) || t < 0 || t > PHYS.maxTicks) return 'bad input tick';
    if (t < prev) return 'input ticks must not decrease';
    if (d !== 0 && d !== 1) return 'bad input direction';
    prev = t;
    out.push([t, d]);
  }
  return out;
};

const parseStrikes = (raw: unknown): StrikeEvent[] | string => {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return 'strikes must be a list';
  if (raw.length > MAX_STRIKES) return 'too many strikes';
  const out: StrikeEvent[] = [];
  for (const e of raw) {
    if (!Array.isArray(e) || e.length !== 2) return 'bad strike entry';
    const [t, x] = e;
    if (!isInt(t) || t < 0 || t > PHYS.maxTicks) return 'bad strike tick';
    if (!isNum(x) || x < 0 || x > 9) return 'bad strike x';
    out.push([t, x]);
  }
  return out;
};

const parseAmbush = (raw: unknown): AmbushTrap[] | string => {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return 'ambush must be a list';
  if (raw.length > MAX_AMBUSH) return 'too many ambush traps';
  const out: AmbushTrap[] = [];
  for (const e of raw) {
    if (!isRecord(e) || !isNum(e.y) || !isNum(e.x) || typeof e.by !== 'string') return 'bad ambush entry';
    out.push({ y: e.y, x: e.x, by: e.by });
  }
  return out;
};

export type ParsedSubmit = {
  day: number;
  inputs: InputEvent[];
  strikes: StrikeEvent[];
  ambush: AmbushTrap[];
  claimedTick: number;
  falls: number;
  motes: number;
  climbId: string | undefined;
  choice: number | undefined;
};

/** Validate the untrusted request body shape. Returns an error string on failure. */
export const parseSubmit = (body: unknown): ParsedSubmit | string => {
  if (!isRecord(body)) return 'bad request';
  const { day, claimedTick, falls, motes } = body;
  if (!isInt(day)) return 'bad day';
  if (!isInt(claimedTick) || claimedTick < 0 || claimedTick > PHYS.maxTicks) return 'bad claimedTick';
  if (!isInt(falls) || falls < 0) return 'bad falls';
  if (!isInt(motes) || motes < 0) return 'bad motes';
  const inputs = parseInputs(body.inputs);
  if (typeof inputs === 'string') return inputs;
  const strikes = parseStrikes(body.strikes);
  if (typeof strikes === 'string') return strikes;
  const ambush = parseAmbush(body.ambush);
  if (typeof ambush === 'string') return ambush;
  const climbId = typeof body.climbId === 'string' && body.climbId.length <= 64 ? body.climbId : undefined;
  const choice = isInt(body.choice) && body.choice >= 0 && body.choice < 8 ? body.choice : undefined;
  return { day, inputs, strikes, ambush, claimedTick, falls, motes, climbId, choice };
};

export type Verified = { ok: true; result: RunResult; ms: number } | { ok: false; reason: string };

/** Re-simulate and compare with the claim: must finish at exactly claimedTick with equal falls and motes. */
export const verifyRun = (level: Level, p: ParsedSubmit, sim: SimFn = simulate): Verified => {
  const r = sim(level, { inputs: p.inputs, strikes: p.strikes, ambush: p.ambush });
  if (!r.finished) return { ok: false, reason: 'Run did not reach the goal' };
  if (r.finishTick !== p.claimedTick) return { ok: false, reason: 'Run could not be verified (finish tick mismatch)' };
  if (r.falls !== p.falls) return { ok: false, reason: 'Run could not be verified (falls mismatch)' };
  if (r.motes !== p.motes) return { ok: false, reason: 'Run could not be verified (motes mismatch)' };
  if (r.ticks <= 0) return { ok: false, reason: 'Run too short' };
  return { ok: true, result: r, ms: ticksToMs(r.ticks) };
};

/** Submitted strike x-values must be matchable one-to-one to recorded ones (within 0.01). */
export const strikesWithinRecorded = (submitted: readonly StrikeEvent[], recorded: readonly number[]): boolean => {
  if (submitted.length > recorded.length) return false;
  const pool = recorded.slice();
  for (const [, x] of submitted) {
    const i = pool.findIndex((r) => Math.abs(r - x) <= STRIKE_X_TOL);
    if (i < 0) return false;
    pool.splice(i, 1);
  }
  return true;
};

export const sameTrap = (a: AmbushTrap, b: AmbushTrap): boolean => a.y === b.y && a.x === b.x && a.by === b.by;
