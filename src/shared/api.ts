// Client <-> server contract. Every /api route returns one of these shapes.
import type { AmbushTrap, InputEvent, StrikeEvent } from './types';

export type Medal = 'gold' | 'silver' | 'bronze';

export type MyBest = { ms: number; falls: number; motes: number; medal: Medal };

export type LbEntry = { rank: number; name: string; ms: number; falls: number; invaded?: boolean; me?: boolean };

export type TodayStats = {
  day: number;
  players: number;
  jai: number;
  jaiTarget: number;
  /** 0..100 (may exceed 100 → clamp in UI) */
  jaiPct: number;
  liveNow: number;
  top?: { name: string; ms: number } | undefined;
};

export type OpenClimb = { climbId: string; name: string; startedAt: number; day: number };

export type InitResponse = {
  ok: true;
  user: { name: string | null; loggedIn: boolean };
  /** chapter this post was created for */
  postDay: number;
  todayDay: number;
  builtDays: number;
  /** ISO date YYYY-MM-DD (UTC) of Day 1 */
  seasonStart: string;
  myBests: Record<number, MyBest>;
  streak: number;
  bestStreak: number;
  totalChapters: number;
  rankTitle: string;
  today: TodayStats;
  /** stats for postDay when it differs from today */
  postStats: TodayStats;
  /** set when the user already finished postDay */
  climbed: { ms: number; rank: number; of: number } | null;
  isSubscribed: boolean;
  subredditName: string;
  goldenTail: boolean;
  openClimbs: OpenClimb[];
  ambush: AmbushTrap[];
  asuraPoints: number;
  peaceMode: boolean;
};

export type SubmitRequest = {
  day: number;
  inputs: InputEvent[];
  strikes?: StrikeEvent[];
  ambush?: AmbushTrap[];
  claimedTick: number;
  falls: number;
  motes: number;
  climbId?: string;
  invader?: string;
  /** Day 6 speech choice: index of the option picked */
  choice?: number;
};

export type SubmitOk = {
  ok: true;
  ms: number;
  falls: number;
  motes: number;
  medal: Medal;
  rank: number;
  of: number;
  /** 0..100, "faster than X%" */
  percentile: number;
  newBest: boolean;
  bestMs: number;
  streak: number;
  bestStreak: number;
  jaiAdded: number;
  jaiPct: number;
  players: number;
  top3: LbEntry[];
  /** up to 2 above and 2 below me (excluding me) */
  neighbors: LbEntry[];
  rankTitle: string;
  armyRoars: boolean;
};

export type SubmitErr = { ok: false; reason: string };
export type SubmitResponse = SubmitOk | SubmitErr;

export type LeaderboardResponse = { ok: true; day: number; top: LbEntry[]; me: LbEntry | null; total: number };

/** [yBucketStart, count] — bucket size 2 wu, top 30 by count */
export type FallsResponse = { ok: true; day: number; bucket: number; buckets: [number, number][] };

export type BestRunResponse = {
  ok: true;
  run: { name: string; ms: number; inputs: InputEvent[]; strikes: StrikeEvent[]; ambush: AmbushTrap[] } | null;
};

export type ShareRequest = { day: number; ms: number; falls: number; motes: number; streak: number; medal: Medal };
export type SimpleOk = { ok: true; message?: string };
export type SimpleErr = { ok: false; reason: string };
export type SimpleResponse = SimpleOk | SimpleErr;

export type PresenceRequest = { day: number };
export type PresenceResponse = { ok: true; liveNow: number };

// ---- Become the Enemy (live invasion + async ambush)
export type OpenClimbsResponse = { ok: true; climbs: OpenClimb[] };

/** Invader keep-alive (every ~2 s) so an idle invader isn't mistaken for gone. */
export type ClimbPingRequest = { climbId: string };

export type ClimbStartRequest = { day: number; peace?: boolean };
export type ClimbStartResponse = { ok: true; climbId: string; channel: string };

export type ClimbJoinResponse =
  | { ok: true; climbId: string; channel: string; climber: string; day: number }
  | { ok: false; reason: string };

/** sent by the climber every ~300 ms */
export type ClimbPosRequest = { climbId: string; x: number; y: number; tick: number; falls: number; done?: boolean };

/** invader strike request: lane centre x in world units */
export type ClimbStrikeRequest = { climbId: string; x: number };

export type AmbushRequest = { day: number; traps: { y: number; x: number }[] };

/** Realtime messages on channel `climb_${climbId}` */
export type ClimbMsg =
  | { t: 'join'; invader: string }
  | { t: 'leave'; invader: string }
  | { t: 'pos'; x: number; y: number; tick: number; falls: number }
  | { t: 'strike'; x: number; invader: string; id: number }
  | { t: 'end'; reason: 'finished' | 'left'; falls: number }
  | { t: 'hb'; invader: string };

export const climbChannel = (climbId: string) => `climb_${climbId}`;

/** Practice / replay of any chapter: verified by the server, personal best only (no daily boards). */
export type PracticeRequest = SubmitRequest & { practice: true };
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
export type PracticeResponse = PracticeOk | { ok: false; reason: string };
export type PracticeBestsResponse = { ok: true; bests: Record<number, MyBest> };
