import { LEVELS, BUILT_DAYS } from '../../shared/levels/index';
import { DEFAULT_SEASON_START, SEASON_DAYS, dayFor, parseDate } from '../../shared/story';
import type { Level } from '../../shared/types';
import type { Deps } from './types';

export const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
export const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
export const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);

export const jparse = (raw: string | undefined): unknown => {
  if (raw === undefined || raw === '') return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

/** Redis hash field → finite number (default 0). */
export const hnum = (h: Record<string, string>, f: string): number => {
  const n = Number(h[f]);
  return Number.isFinite(n) ? n : 0;
};

// ---- key names (spec 10.4)
export const K = {
  seasonStart: 'season:start',
  profile: (uid: string) => `user:${uid}:profile`,
  best: (uid: string, day: number) => `user:${uid}:best:${day}`,
  lb: (day: number) => `lb:${day}`,
  runsTop: (day: number) => `runs:top:${day}`,
  run: (id: string) => `run:${id}`,
  jai: (day: number) => `jai:${day}`,
  roared: (day: number) => `jai:${day}:roared`,
  jaiRuns: (uid: string, day: number) => `user:${uid}:jairuns:${day}`,
  players: (day: number) => `players:${day}`,
  live: (day: number) => `live:${day}`,
  falls: (day: number) => `falls:${day}`,
  postDay: (day: number) => `post:day:${day}`,
  postOf: (postId: string) => `post:${postId}:day`,
  traps: (day: number) => `traps:${day}`,
  climbing: (day: number, id: string) => `climbing:${day}:${id}`,
  climbs: (day: number) => `climbs:${day}`,
  climb: (id: string) => `climb:${id}`,
  climbStrikes: (id: string) => `climb:${id}:strikes`,
  climbInvader: (id: string) => `climb:${id}:invader`,
  climbStrikeTimes: (id: string) => `climb:${id}:strikeTimes`,
  asura: (uid: string) => `user:${uid}:asura`,
  asuraDay: (uid: string, utcDay: number) => `user:${uid}:asura:day:${utcDay}`,
  peace: (uid: string) => `user:${uid}:peace`,
  subscribed: (uid: string) => `user:${uid}:subscribed`,
  seq: (name: string) => `seq:${name}`,
};

// ---- Trials of Lanka keys: their own namespaces (`trial:`, `trials:`, `forge:`, `prasad`),
// never the daily chapter keys above, so Trials cannot touch boards, streaks or Jai.
export const TK = {
  trial: (id: string) => `trial:${id}`,
  stats: (id: string) => `trial:${id}:stats`,
  lb: (id: string) => `trial:${id}:lb`,
  best: (id: string, uid: string) => `trial:${id}:best:${uid}`,
  run: (id: string, uid: string) => `trial:${id}:run:${uid}`,
  falls: (id: string) => `trial:${id}:falls`,
  /** unique attempters per UTC day (zset uid → ms) */
  att: (id: string, utcDay: number) => `trial:${id}:att:${utcDay}`,
  /** how many attempt rewards each player has earned the creator (hash uid → n) */
  attBy: (id: string) => `trial:${id}:attby`,
  /** everyone who ever attempted (zset uid → first ms) */
  players: (id: string) => `trial:${id}:players`,
  clearers: (id: string) => `trial:${id}:clearers`,
  /** repeat-clear reward, once per player per day */
  clearDay: (id: string, uid: string, utcDay: number) => `trial:${id}:cleared:${uid}:${utcDay}`,
  climbs: (id: string) => `trial:${id}:climbs`,
  held: (climbId: string) => `trial:held:${climbId}`,
  newest: 'trials:new',
  top: 'trials:top',
  hot: (utcDay: number) => `trials:hot:${utcDay}`,
  undefeated: 'trials:undefeated',
  featured: 'trials:featured',
  totd: (utcDay: number) => `trials:totd:${utcDay}`,
  totdUsed: 'trials:totd:used',
  postTrial: (postId: string) => `post:${postId}:trial`,
  userTrials: (uid: string) => `user:${uid}:trials`,
  rivals: (uid: string) => `user:${uid}:rivals`,
  prasad: (uid: string) => `user:${uid}:prasad`,
  prasadDay: (uid: string, role: string, utcDay: number) => `user:${uid}:prasad:${role}:${utcDay}`,
  publishDay: (uid: string, utcDay: number) => `forge:${uid}:published:${utcDay}`,
  draft: (uid: string, id: string) => `forge:${uid}:draft:${id}`,
};

// ---- identity (cached per Deps object so a request resolves the username once)
const nameCache = new WeakMap<Deps, string>();

export const currentName = async (deps: Deps): Promise<string> => {
  const cached = nameCache.get(deps);
  if (cached !== undefined) return cached;
  let name = deps.ctx.username;
  if (!name) {
    try {
      name = await deps.reddit.getCurrentUsername();
    } catch {
      name = undefined;
    }
  }
  const n = name || 'anon';
  nameCache.set(deps, n);
  return n;
};

// ---- season / day math
const validIso = (s: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return new Date(parseDate(s)).toISOString().slice(0, 10) === s;
};
export const isValidSeasonDate = validIso;

export const seasonStart = async (deps: Deps): Promise<string> => {
  const v = await deps.redis.get(K.seasonStart);
  return v && validIso(v) ? v : DEFAULT_SEASON_START;
};

/** Raw season day for "now", 1..30 (spec 6.2). */
export const todayDay = async (deps: Deps): Promise<number> => dayFor(deps.now(), await seasonStart(deps));

export const builtDays = (): number => BUILT_DAYS;

/** The highest playable day today: the chapter whose board/Jai/streak count as "today's". */
export const playableToday = (today: number): number => Math.max(1, Math.min(today, BUILT_DAYS));

export const levelFor = (day: number): Level | undefined => LEVELS[day];

export const isPlayable = (day: number, today: number): boolean =>
  Number.isInteger(day) && day >= 1 && day <= Math.min(today, BUILT_DAYS) && LEVELS[day] !== undefined;

/** Parse a ":n" path param into a valid day 1..30 or undefined. */
export const parseDay = (s: string | undefined): number | undefined => {
  if (s === undefined || !/^\d{1,2}$/.test(s)) return undefined;
  const n = Number(s);
  return n >= 1 && n <= SEASON_DAYS ? n : undefined;
};

