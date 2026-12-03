// Leaderboards, per-day stats, falls heat-map, best run, presence.
import { jaiTarget, medalFor, rankTitle } from '../../shared/story';
import type { BestRunResponse, FallsResponse, LbEntry, LeaderboardResponse, MyBest, TodayStats } from '../../shared/api';
import type { AmbushTrap, InputEvent, StrikeEvent } from '../../shared/types';
import type { Deps, ZMember } from './types';
import { K, hnum, isNum, isRecord, jparse, levelFor } from './util';

export const PRESENCE_WINDOW_MS = 60_000;
export const FALL_BUCKET = 2;

export const scoreOf = (ms: number, falls: number) => ms * 100 + falls;

export const nameOf = async (deps: Deps, uid: string): Promise<string> => (await deps.redis.hGet(K.profile(uid), 'name')) ?? 'vanara';

/**
 * Where a board lives. Daily chapters use `lb:{day}` / `user:{uid}:best:{day}` / `falls:{day}`;
 * Trials of Lanka pass their own `trial:{id}:*` keys, so the same code ranks both
 * while their data never mixes.
 */
export type BoardKeys = { lb: string; best: (uid: string) => string; falls: string };

export const dayBoard = (day: number): BoardKeys => ({ lb: K.lb(day), best: (uid) => K.best(uid, day), falls: K.falls(day) });

/** Turn leaderboard members into LbEntry rows. startRank is the 1-based rank of members[0]. */
export const entriesFor = async (deps: Deps, day: number, members: ZMember[], startRank: number): Promise<LbEntry[]> =>
  boardEntries(deps, dayBoard(day), members, startRank);

export const boardEntries = async (deps: Deps, keys: BoardKeys, members: ZMember[], startRank: number): Promise<LbEntry[]> => {
  const me = deps.ctx.userId;
  return Promise.all(
    members.map(async (m, i) => {
      const best = await deps.redis.hGetAll(keys.best(m.member));
      // Trial boards keep the name on the best record (no write to the daily profile)
      const name = best.name ?? (await nameOf(deps, m.member));
      const ms = hnum(best, 'ms') || Math.floor(m.score / 100);
      const falls = best.falls !== undefined ? hnum(best, 'falls') : m.score % 100;
      const e: LbEntry = { rank: startRank + i, name, ms, falls };
      if (best.invaded === '1') e.invaded = true;
      if (me && m.member === me) e.me = true;
      return e;
    })
  );
};

export const rankOf = async (deps: Deps, day: number, uid: string): Promise<{ rank: number; of: number } | null> => {
  const [r, of] = await Promise.all([deps.redis.zRank(K.lb(day), uid), deps.redis.zCard(K.lb(day))]);
  return r === undefined ? null : { rank: r + 1, of };
};

/** "Faster than X%" — share of other players you beat (100 when alone at the top). */
export const percentileOf = (rank: number, of: number): number => (of <= 1 ? 100 : Math.round(((of - rank) / (of - 1)) * 100));

export const leaderboard = async (deps: Deps, day: number): Promise<LeaderboardResponse> => {
  const uid = deps.ctx.userId;
  const [topRows, total] = await Promise.all([
    deps.redis.zRange(K.lb(day), 0, 9, { by: 'rank' }),
    deps.redis.zCard(K.lb(day)),
  ]);
  const top = await entriesFor(deps, day, topRows, 1);
  let me: LbEntry | null = null;
  if (uid) {
    const r = await rankOf(deps, day, uid);
    if (r) {
      me = top.find((e) => e.me) ?? null;
      if (!me) {
        const rows = await deps.redis.zRange(K.lb(day), r.rank - 1, r.rank - 1, { by: 'rank' });
        me = (await entriesFor(deps, day, rows, r.rank))[0] ?? null;
      }
    }
  }
  return { ok: true, day, top, me, total };
};

export const fallsHeat = async (deps: Deps, day: number): Promise<FallsResponse> => ({ ...(await fallsHeatAt(deps, K.falls(day))), day });

/** Record a run's falls into a heat-map hash (bucketed by FALL_BUCKET wu). */
export const addFalls = async (deps: Deps, key: string, fallYs: readonly number[]): Promise<void> => {
  for (const y of fallYs) {
    if (Number.isFinite(y)) await deps.redis.hIncrBy(key, String(Math.max(0, Math.floor(y / FALL_BUCKET) * FALL_BUCKET)), 1);
  }
};

export const fallsHeatAt = async (deps: Deps, key: string): Promise<FallsResponse> => {
  const all = await deps.redis.hGetAll(key);
  const buckets: [number, number][] = [];
  for (const [b, c] of Object.entries(all)) {
    const y = Number(b);
    const n = Number(c);
    if (Number.isFinite(y) && Number.isFinite(n) && n > 0) buckets.push([y, n]);
  }
  buckets.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return { ok: true, day: 0, bucket: FALL_BUCKET, buckets: buckets.slice(0, 30) };
};

const parseRunBlob = (raw: string | undefined): NonNullable<BestRunResponse['run']> | null => {
  const j = jparse(raw);
  if (!isRecord(j) || !Array.isArray(j.inputs) || !isNum(j.ms) || typeof j.name !== 'string') return null;
  // Stored by submitRun after validation; shapes are re-checked loosely here.
  const inputs: InputEvent[] = [];
  for (const e of j.inputs) if (Array.isArray(e) && (e[1] === 0 || e[1] === 1) && isNum(e[0])) inputs.push([e[0], e[1]]);
  const strikes: StrikeEvent[] = [];
  if (Array.isArray(j.strikes)) for (const e of j.strikes) if (Array.isArray(e) && isNum(e[0]) && isNum(e[1])) strikes.push([e[0], e[1]]);
  const ambush: AmbushTrap[] = [];
  if (Array.isArray(j.ambush)) for (const e of j.ambush) if (isRecord(e) && isNum(e.y) && isNum(e.x) && typeof e.by === 'string') ambush.push({ y: e.y, x: e.x, by: e.by });
  return { name: j.name, ms: j.ms, inputs, strikes, ambush };
};

export const bestRun = async (deps: Deps, day: number): Promise<BestRunResponse> => {
  const top = await deps.redis.zRange(K.runsTop(day), 0, 0, { by: 'rank' });
  const first = top[0];
  if (!first) return { ok: true, run: null };
  return { ok: true, run: parseRunBlob(await deps.redis.get(K.run(first.member))) };
};

// ---- presence

export const presenceCount = async (deps: Deps, day: number): Promise<number> => {
  // stale = older than the window (an entry exactly 60 s old still counts); scores are integer ms
  const cutoff = deps.now() - PRESENCE_WINDOW_MS - 1;
  await deps.redis.zRemRangeByScore(K.live(day), 0, cutoff);
  return deps.redis.zCard(K.live(day));
};

export const ping = async (deps: Deps, day: number, uid: string): Promise<number> => {
  await deps.redis.zAdd(K.live(day), { member: uid, score: deps.now() });
  await deps.redis.expire(K.live(day), 3600);
  return presenceCount(deps, day);
};

// ---- per-day stats

export const dayStats = async (deps: Deps, day: number): Promise<TodayStats> => {
  const [players, jaiRaw, liveNow, top] = await Promise.all([
    deps.redis.zCard(K.players(day)),
    deps.redis.get(K.jai(day)),
    presenceCount(deps, day),
    deps.redis.zRange(K.lb(day), 0, 0, { by: 'rank' }),
  ]);
  const jai = Number(jaiRaw ?? '0') || 0;
  const target = jaiTarget(players);
  const t0 = top[0];
  const s: TodayStats = { day, players, jai, jaiTarget: target, jaiPct: Math.floor((jai / target) * 100), liveNow };
  if (t0) {
    const best = await deps.redis.hGetAll(K.best(t0.member, day));
    s.top = { name: await nameOf(deps, t0.member), ms: hnum(best, 'ms') || Math.floor(t0.score / 100) };
  }
  return s;
};

export const myBestFor = async (deps: Deps, uid: string, day: number): Promise<MyBest | null> => {
  const b = await deps.redis.hGetAll(K.best(uid, day));
  if (b.ms === undefined) return null;
  const level = levelFor(day);
  const ms = hnum(b, 'ms');
  const falls = hnum(b, 'falls');
  return { ms, falls, motes: hnum(b, 'motes'), medal: medalFor(ms, falls, level?.parTimeSec ?? 60) };
};

export const profileOf = async (deps: Deps, uid: string) => {
  const p = await deps.redis.hGetAll(K.profile(uid));
  const totalChapters = hnum(p, 'totalChapters');
  const streak = hnum(p, 'streak');
  return {
    name: p.name,
    streak,
    bestStreak: hnum(p, 'bestStreak'),
    lastDay: p.lastDay === undefined ? -1 : hnum(p, 'lastDay'),
    totalChapters,
    title: rankTitle(totalChapters, streak),
  };
};
