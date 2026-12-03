// Practice / replay runs: any built chapter, any day. The server still
// re-simulates the run, but it only keeps a personal best per chapter — it
// never touches the daily leaderboard, the Jai meter, the fall map or the streak.
import { medalFor } from '../../shared/story';
import type { Medal } from '../../shared/api';
import type { Deps, Fail } from './types';
import { fail } from './types';
import { scoreOf } from './board';
import { K, builtDays, hnum, levelFor } from './util';
import { parseSubmit, verifyRun } from './validate';

export const practiceKey = (uid: string, day: number) => `user:${uid}:practice:${day}`;

export type PracticeBest = { ms: number; falls: number; motes: number; medal: Medal };

export type PracticeOk = {
  ok: true;
  practice: true;
  day: number;
  ms: number;
  falls: number;
  motes: number;
  medal: Medal;
  newBest: boolean;
  /** personal best on this chapter, practice and official runs together */
  bestMs: number;
};
export type PracticeResponse = PracticeOk | Fail;
export type PracticeBestsResponse = { ok: true; bests: Record<number, PracticeBest> };

/** a submit body that asks for practice */
export const isPracticeBody = (body: unknown): boolean =>
  typeof body === 'object' && body !== null && (body as { practice?: unknown }).practice === true;

const bestOf = (h: Record<string, string>, parTimeSec: number): PracticeBest | null => {
  if (h.ms === undefined) return null;
  const ms = hnum(h, 'ms');
  const falls = hnum(h, 'falls');
  return { ms, falls, motes: hnum(h, 'motes'), medal: medalFor(ms, falls, parTimeSec) };
};

export const submitPractice = async (deps: Deps, body: unknown): Promise<PracticeResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to save your practice time.');
  const parsed = parseSubmit(body);
  if (typeof parsed === 'string') return fail(parsed);
  const { day } = parsed;
  const level = levelFor(day);
  if (!level || day < 1 || day > builtDays()) return fail('That chapter is still being painted.');
  // practice is solo: no invaders, no ambushes
  if (parsed.strikes.length > 0 || parsed.ambush.length > 0 || parsed.climbId) return fail('Practice runs are solo climbs.');

  const v = verifyRun(level, parsed, deps.simulate);
  if (!v.ok) return fail(v.reason);
  const { ms, result } = v;
  const { falls, motes } = result;
  const key = practiceKey(uid, day);
  const prev = await deps.redis.hGetAll(key);
  const official = await deps.redis.hGetAll(K.best(uid, day));
  const score = scoreOf(ms, falls);
  const prevScore = prev.ms === undefined ? Infinity : scoreOf(hnum(prev, 'ms'), hnum(prev, 'falls'));
  const newBest = score < prevScore;
  if (newBest) {
    await deps.redis.hSet(key, { ms: String(ms), falls: String(falls), motes: String(motes), at: String(deps.now()) });
  }
  const candidates = [ms, prev.ms !== undefined ? hnum(prev, 'ms') : Infinity, official.ms !== undefined ? hnum(official, 'ms') : Infinity];
  return {
    ok: true,
    practice: true,
    day,
    ms,
    falls,
    motes,
    medal: medalFor(ms, falls, level.parTimeSec),
    newBest,
    bestMs: Math.min(...candidates),
  };
};

/** every chapter's practice best for the current user (empty when logged out) */
export const practiceBests = async (deps: Deps): Promise<PracticeBestsResponse> => {
  const uid = deps.ctx.userId;
  const bests: Record<number, PracticeBest> = {};
  if (!uid) return { ok: true, bests };
  const days = Array.from({ length: builtDays() }, (_, i) => i + 1);
  const rows = await Promise.all(days.map(async (d) => [d, await deps.redis.hGetAll(practiceKey(uid, d))] as const));
  for (const [d, h] of rows) {
    const b = bestOf(h, levelFor(d)?.parTimeSec ?? 60);
    if (b) bests[d] = b;
  }
  return { ok: true, bests };
};
