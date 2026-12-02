// POST /api/run/submit — verify, store, rank, streak, Jai, Asura.
import { jaiFor, jaiTarget, medalFor, rankTitle, utcDayIndex } from '../../shared/story';
import type { LbEntry, SubmitResponse } from '../../shared/api';
import type { AmbushTrap } from '../../shared/types';
import type { Deps } from './types';
import { fail } from './types';
import { FALL_BUCKET, entriesFor, percentileOf, profileOf, scoreOf } from './board';
import { loadClimb, recordedStrikes, type ClimbRec } from './climb';
import { loadTraps } from './traps';
import { K, currentName, hnum, isPlayable, levelFor, todayDay, playableToday } from './util';
import { parseSubmit, sameTrap, strikesWithinRecorded, verifyRun } from './validate';

export const TOP_RUNS = 20;
export const MAX_JAI_RUNS_PER_DAY = 5;
export const CHOICE_BLESSING = 10;
export const ASURA_PER_TRAP_HIT = 5;
export const ASURA_PER_LIVE_FALL = 10;
export const ASURA_DAILY_CAP = 50;

/** Grant Asura points subject to a per-user daily cap. Returns points actually granted. */
export const grantAsura = async (deps: Deps, uid: string, pts: number): Promise<number> => {
  if (pts <= 0) return 0;
  const dayKey = K.asuraDay(uid, utcDayIndex(deps.now()));
  const used = Number((await deps.redis.get(dayKey)) ?? '0') || 0;
  const grant = Math.max(0, Math.min(pts, ASURA_DAILY_CAP - used));
  if (grant === 0) return 0;
  await deps.redis.incrBy(dayKey, grant);
  await deps.redis.expire(dayKey, 3 * 86400);
  await deps.redis.incrBy(K.asura(uid), grant);
  return grant;
};

const updateStreak = async (deps: Deps, uid: string, name: string, day: number, firstTime: boolean) => {
  const p = await profileOf(deps, uid);
  const today = playableToday(await todayDay(deps));
  const idx = utcDayIndex(deps.now());
  let streak = p.streak;
  let lastDay = p.lastDay;
  // only a run of today's chapter counts toward the streak
  if (day === today) {
    if (lastDay === idx) {
      /* same-day replay: unchanged */
    } else if (lastDay === idx - 1) streak += 1;
    else streak = 1;
    lastDay = idx;
  }
  const bestStreak = Math.max(p.bestStreak, streak);
  const totalChapters = p.totalChapters + (firstTime ? 1 : 0);
  const fields: { [f: string]: string } = {
    name,
    streak: String(streak),
    bestStreak: String(bestStreak),
    totalChapters: String(totalChapters),
  };
  if (lastDay >= 0) fields.lastDay = String(lastDay);
  await deps.redis.hSet(K.profile(uid), fields);
  return { streak, bestStreak, totalChapters };
};

export const submitRun = async (deps: Deps, body: unknown): Promise<SubmitResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to save your time.');
  const parsed = parseSubmit(body);
  if (typeof parsed === 'string') return fail(parsed);
  const { day } = parsed;
  const today = await todayDay(deps);
  const level = levelFor(day);
  if (!level || !isPlayable(day, today)) return fail('This chapter is not playable yet.');

  // ---- invasion + ambush claims
  let invaded = false;
  let climberRec: ClimbRec | null = parsed.climbId ? await loadClimb(deps, parsed.climbId) : null;
  if (climberRec && climberRec.uid === uid && climberRec.day === day) invaded = climberRec.invaderUid !== undefined;
  else climberRec = null;
  if (parsed.strikes.length > 0) {
    if (!climberRec || !invaded) return fail('Strikes require a live invasion.');
    const recorded = await recordedStrikes(deps, climberRec.id);
    if (!strikesWithinRecorded(parsed.strikes, recorded)) return fail('Run could not be verified (strikes).');
  }
  if (parsed.ambush.length > 0) {
    const stored = await loadTraps(deps, day);
    const all: AmbushTrap[] = [];
    for (const list of stored.values()) all.push(...list);
    for (const a of parsed.ambush) if (!all.some((t) => sameTrap(t, a))) return fail('Run could not be verified (ambush).');
  }

  // ---- re-simulate
  const v = verifyRun(level, parsed, deps.simulate);
  if (!v.ok) return fail(v.reason);
  const { result, ms } = v;
  const { falls, motes } = result;
  const name = await currentName(deps);
  const now = deps.now();
  const score = scoreOf(ms, falls);
  const medal = medalFor(ms, falls, level.parTimeSec);

  // ---- best / leaderboard / run record
  const prev = await deps.redis.hGetAll(K.best(uid, day));
  const firstTime = prev.ms === undefined;
  const prevScore = firstTime ? Infinity : scoreOf(hnum(prev, 'ms'), hnum(prev, 'falls'));
  const newBest = score < prevScore;
  const seq = await deps.redis.incrBy(K.seq('run'), 1);
  const runId = `r${seq}`;
  if (newBest) {
    const blob = JSON.stringify({ uid, name, day, inputs: parsed.inputs, strikes: parsed.strikes, ambush: parsed.ambush, ms, falls, motes, invaded });
    await deps.redis.set(K.run(runId), blob);
    await deps.redis.hSet(K.best(uid, day), {
      ms: String(ms),
      falls: String(falls),
      motes: String(motes),
      tick: String(result.finishTick),
      at: String(now),
      runId,
      invaded: invaded ? '1' : '0',
    });
    await deps.redis.zAdd(K.lb(day), { member: uid, score });
    if (prev.runId) {
      await deps.redis.zRem(K.runsTop(day), [prev.runId]);
      await deps.redis.del(K.run(prev.runId));
    }
    await deps.redis.zAdd(K.runsTop(day), { member: runId, score });
    // keep only the best TOP_RUNS runs
    const overflow = await deps.redis.zRange(K.runsTop(day), TOP_RUNS, TOP_RUNS + 50, { by: 'rank' });
    if (overflow.length > 0) {
      await deps.redis.zRemRangeByRank(K.runsTop(day), TOP_RUNS, -1);
      await deps.redis.del(...overflow.map((o) => K.run(o.member)));
    }
  }

  // ---- fall heat-map
  for (const y of result.fallYs) {
    if (Number.isFinite(y)) await deps.redis.hIncrBy(K.falls(day), String(Math.max(0, Math.floor(y / FALL_BUCKET) * FALL_BUCKET)), 1);
  }

  // ---- players + Jai
  await deps.redis.zAdd(K.players(day), { member: uid, score: now });
  const players = await deps.redis.zCard(K.players(day));
  let jaiAdded = 0;
  const jaiRuns = await deps.redis.incrBy(K.jaiRuns(uid, day), 1);
  if (jaiRuns === 1) await deps.redis.expire(K.jaiRuns(uid, day), 40 * 86400);
  if (jaiRuns <= MAX_JAI_RUNS_PER_DAY) {
    jaiAdded = jaiFor(motes, falls, invaded);
    // Day 6: Rama praises the gracious, truthful greeting (+10 Jai blessing)
    if (level.choice && parsed.choice === level.choice.correct) jaiAdded += CHOICE_BLESSING;
    await deps.redis.incrBy(K.jai(day), jaiAdded);
  }
  const jai = Number((await deps.redis.get(K.jai(day))) ?? '0') || 0;
  const target = jaiTarget(players);
  let armyRoars = (await deps.redis.exists(K.roared(day))) > 0;
  if (!armyRoars && jai >= target) {
    armyRoars = true;
    await deps.redis.set(K.roared(day), String(now));
    await announceRoar(deps, day);
  }

  // ---- streak / profile
  const prof = await updateStreak(deps, uid, name, day, firstTime);

  // ---- Asura points for ambushers whose traps caused falls
  if (result.ambushHits.length > 0) {
    const stored = await loadTraps(deps, day);
    const owed = new Map<string, number>();
    for (const idx of result.ambushHits) {
      const trap = parsed.ambush[idx];
      if (!trap) continue;
      for (const [authorUid, list] of stored) {
        if (authorUid !== uid && list.some((t) => sameTrap(t, trap))) owed.set(authorUid, (owed.get(authorUid) ?? 0) + 1);
      }
    }
    for (const [authorUid, n] of owed) await grantAsura(deps, authorUid, n * ASURA_PER_TRAP_HIT);
  }
  if (invaded && climberRec?.invaderUid && falls > 0) await grantAsura(deps, climberRec.invaderUid, falls * ASURA_PER_LIVE_FALL);

  // ---- rank + neighbours
  const rank0 = (await deps.redis.zRank(K.lb(day), uid)) ?? 0;
  const of = await deps.redis.zCard(K.lb(day));
  const rank = rank0 + 1;
  const topRows = await deps.redis.zRange(K.lb(day), 0, 2, { by: 'rank' });
  const top3 = await entriesFor(deps, day, topRows, 1);
  const lo = Math.max(0, rank0 - 2);
  const nearRows = await deps.redis.zRange(K.lb(day), lo, rank0 + 2, { by: 'rank' });
  const near = await entriesFor(deps, day, nearRows, lo + 1);
  const neighbors: LbEntry[] = near.filter((e) => e.rank !== rank);
  const bestMs = newBest ? ms : hnum(prev, 'ms');

  return {
    ok: true,
    ms,
    falls,
    motes,
    medal,
    rank,
    of,
    percentile: percentileOf(rank, of),
    newBest,
    bestMs,
    streak: prof.streak,
    bestStreak: prof.bestStreak,
    jaiAdded,
    jaiPct: Math.floor((jai / target) * 100),
    players,
    top3,
    neighbors,
    rankTitle: rankTitle(prof.totalChapters, prof.streak),
    armyRoars,
  };
};

/** First time the day's Jai meter fills: a banner comment on the day's post (best effort). */
const announceRoar = async (deps: Deps, day: number): Promise<void> => {
  try {
    const postId = await deps.redis.get(K.postDay(day));
    if (!postId) return;
    const c = await deps.reddit.submitComment({
      id: postId,
      text: 'The army roars! Jai Hanuman! 🔱 Everyone who climbed today earns the golden tail.',
      runAs: 'APP',
    });
    if (c.distinguish) await c.distinguish(false).catch(() => undefined);
  } catch {
    /* best effort */
  }
};

/** goldenTail: the user played on any day whose Jai meter roared. */
export const hasGoldenTail = async (deps: Deps, uid: string, upToDay: number): Promise<boolean> => {
  const days = Array.from({ length: Math.max(0, upToDay) }, (_, i) => i + 1);
  const hits = await Promise.all(
    days.map(async (d) => (await deps.redis.exists(K.roared(d))) > 0 && (await deps.redis.exists(K.best(uid, d))) > 0)
  );
  return hits.some(Boolean);
};
