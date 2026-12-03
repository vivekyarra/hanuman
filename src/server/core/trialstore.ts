// Trials of Lanka storage: the Trial record, its counters, attempt dedupe and the
// creator-side rewards that are triggered from the run lifecycle (climb.ts, trials.ts).
import type { TrialCard } from '../../shared/api';
import { utcDayIndex } from '../../shared/story';
import { PRASAD, TRIAL_ID_RE, validateLayout, type TrialLayout } from '../../shared/trial';
import { grantPrasad } from './prasad';
import type { Deps } from './types';
import { TK, hnum, isNum, isRecord, jparse } from './util';

export type TrialRec = {
  id: string;
  v: 1;
  layout: TrialLayout;
  title: string;
  taunt: string;
  creatorUid: string;
  creator: string;
  createdAt: number;
  forgerMs: number;
  postId: string | null;
  status: 'live' | 'removed';
  featured: boolean;
};

export type TrialStats = {
  attempts: number;
  clears: number;
  /** Prasad the creator earned from this Trial */
  earned: number;
  /** undefeated-day bonuses already paid */
  undefPaid: number;
  bestMs: number | null;
  bestName: string | null;
};

const DAY_MS = 86_400_000;

export const parseTrial = (raw: string | undefined): TrialRec | null => {
  const j = jparse(raw);
  if (!isRecord(j) || typeof j.id !== 'string' || !TRIAL_ID_RE.test(j.id)) return null;
  // stored layouts were validated on write; re-validate anyway (cheap, and keeps old data honest)
  const lay = validateLayout(j.layout);
  if (!lay.ok) return null;
  if (typeof j.title !== 'string' || typeof j.creatorUid !== 'string' || typeof j.creator !== 'string') return null;
  if (!isNum(j.createdAt) || !isNum(j.forgerMs)) return null;
  return {
    id: j.id,
    v: 1,
    layout: lay.layout,
    title: j.title,
    taunt: typeof j.taunt === 'string' ? j.taunt : '',
    creatorUid: j.creatorUid,
    creator: j.creator,
    createdAt: j.createdAt,
    forgerMs: j.forgerMs,
    postId: typeof j.postId === 'string' ? j.postId : null,
    status: j.status === 'removed' ? 'removed' : 'live',
    featured: j.featured === true,
  };
};

export const loadTrial = async (deps: Deps, id: string): Promise<TrialRec | null> => {
  if (!TRIAL_ID_RE.test(id)) return null;
  return parseTrial(await deps.redis.get(TK.trial(id)));
};

export const saveTrial = async (deps: Deps, rec: TrialRec): Promise<void> => {
  await deps.redis.set(TK.trial(rec.id), JSON.stringify(rec));
};

export const statsOf = async (deps: Deps, id: string): Promise<TrialStats> => {
  const h = await deps.redis.hGetAll(TK.stats(id));
  return {
    attempts: hnum(h, 'attempts'),
    clears: hnum(h, 'clears'),
    earned: hnum(h, 'earned'),
    undefPaid: hnum(h, 'undefPaid'),
    bestMs: h.bestMs !== undefined ? hnum(h, 'bestMs') : null,
    bestName: h.bestName ?? null,
  };
};

export const cardOf = (rec: TrialRec, st: TrialStats): TrialCard => ({
  id: rec.id,
  title: rec.title,
  taunt: rec.taunt,
  creator: rec.creator,
  theme: rec.layout.theme,
  height: rec.layout.height,
  attempts: st.attempts,
  clears: st.clears,
  bestMs: st.bestMs,
  bestName: st.bestName,
  forgerMs: rec.forgerMs,
  undefeated: st.clears === 0,
  featured: rec.featured,
  createdAt: rec.createdAt,
  postId: rec.postId,
});

/** Hub "Top" ranking: clears weigh most, attempts show reach. */
export const refreshTop = async (deps: Deps, id: string): Promise<void> => {
  const st = await statsOf(deps, id);
  await deps.redis.zAdd(TK.top, { member: id, score: st.clears * 3 + st.attempts });
};

/** Credit the creator for every full day the Trial has stood undefeated (lazy, idempotent). */
export const accrueUndefeated = async (deps: Deps, rec: TrialRec): Promise<number> => {
  if (rec.status !== 'live') return 0;
  const st = await statsOf(deps, rec.id);
  if (st.clears > 0) return 0;
  const players = await deps.redis.zCard(TK.players(rec.id));
  if (players < PRASAD.undefeatedMinPlayers) return 0;
  const days = Math.min(PRASAD.undefeatedMaxDays, Math.floor((deps.now() - rec.createdAt) / DAY_MS));
  const owed = days - st.undefPaid;
  if (owed <= 0) return 0;
  // claim the days first (atomic counter), then pay
  const paid = await deps.redis.hIncrBy(TK.stats(rec.id), 'undefPaid', owed);
  if (paid > days) {
    await deps.redis.hIncrBy(TK.stats(rec.id), 'undefPaid', -owed);
    return 0;
  }
  const g = await grantPrasad(deps, rec.creatorUid, 'creator', owed * PRASAD.creatorUndefeatedPerDay);
  if (g > 0) await deps.redis.hIncrBy(TK.stats(rec.id), 'earned', g);
  return g;
};

/**
 * One attempt per player per Trial per UTC day, only from a real run (a live climb
 * that has been played for a moment, or a verified submit), never the creator's own.
 * The creator earns a little for each, capped per player.
 */
export const countAttempt = async (deps: Deps, rec: TrialRec, uid: string): Promise<boolean> => {
  if (uid === rec.creatorUid || rec.status !== 'live') return false;
  const now = deps.now();
  const day = utcDayIndex(now);
  const first = await deps.redis.hIncrBy(TK.att(rec.id, day), uid, 1);
  if (first !== 1) return false;
  await deps.redis.expire(TK.att(rec.id, day), 3 * 86400);
  await deps.redis.hIncrBy(TK.stats(rec.id), 'attempts', 1);
  if ((await deps.redis.zScore(TK.players(rec.id), uid)) === undefined) await deps.redis.zAdd(TK.players(rec.id), { member: uid, score: now });
  await deps.redis.zIncrBy(TK.hot(day), rec.id, 1);
  await deps.redis.expire(TK.hot(day), 3 * 86400);
  await refreshTop(deps, rec.id);
  const n = await deps.redis.hIncrBy(TK.attBy(rec.id), uid, 1);
  if (n <= PRASAD.creatorAttemptCapPerPlayer) {
    const g = await grantPrasad(deps, rec.creatorUid, 'creator', PRASAD.creatorPerAttempt);
    if (g > 0) await deps.redis.hIncrBy(TK.stats(rec.id), 'earned', g);
  }
  return true;
};

/** Today's unique attempters of a Trial. */
export const attemptsToday = async (deps: Deps, id: string): Promise<number> =>
  Object.keys(await deps.redis.hGetAll(TK.att(id, utcDayIndex(deps.now())))).length;

/** The defender held the gate: the challenger gave up while the forger defended (once per climb). */
export const holdBonus = async (deps: Deps, climbId: string, defenderUid: string): Promise<number> => {
  const claimed = await deps.redis.incrBy(TK.held(climbId), 1);
  await deps.redis.expire(TK.held(climbId), 2 * 86400);
  if (claimed !== 1) return 0;
  return grantPrasad(deps, defenderUid, 'defender', PRASAD.defenderHeld);
};
