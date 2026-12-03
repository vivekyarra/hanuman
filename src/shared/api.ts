// Client <-> server contract. Every /api route returns one of these shapes.
import type { AmbushTrap, InputEvent, StrikeEvent, Theme } from './types';
import type { PieceKind, TrialLayout } from './trial';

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
  /** set when this post is a player-forged Trial post (Trials of Lanka) */
  postTrial: TrialCard | null;
  /** Trials economy: Prasad balance and forger rank */
  prasad: number;
  forgerRank: string;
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
  | { ok: true; climbId: string; channel: string; climber: string; day: number; trialId?: string }
  | { ok: false; reason: string };

/** sent by the climber every ~300 ms; `quit` marks a run abandoned without a clear */
export type ClimbPosRequest = { climbId: string; x: number; y: number; tick: number; falls: number; done?: boolean; quit?: boolean };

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

// ---- Trials of Lanka (player-forged challenges; see shared/trial.ts)
export type TrialCard = {
  id: string;
  title: string;
  taunt: string;
  creator: string;
  theme: Theme;
  height: number;
  /** unique player-days (a player counts once per UTC day) */
  attempts: number;
  /** players who have cleared it */
  clears: number;
  bestMs: number | null;
  bestName: string | null;
  /** the creator's verified clear time: the Forger's mark */
  forgerMs: number;
  undefeated: boolean;
  featured: boolean;
  createdAt: number;
  postId: string | null;
};

export type TrialMine = { ms: number; rank: number; of: number; beatMark: boolean } | null;

export type TrialInfo = TrialCard & { layout: TrialLayout; isCreator: boolean; removed: boolean; mine: TrialMine; top: LbEntry[] };
export type TrialResponse = { ok: true; trial: TrialInfo } | { ok: false; reason: string };

export type TrialTab = 'hot' | 'new' | 'top' | 'undefeated' | 'rivals';
export type TrialListResponse = { ok: true; tab: TrialTab; trials: TrialCard[] };

export type ForgerProfile = {
  prasad: number;
  tier: string;
  nextTier: string | null;
  nextAt: number | null;
  maxPieces: number;
  maxFoes: number;
  maxHeight: number;
  kinds: PieceKind[];
  publishedToday: number;
  publishLimit: number;
};

export type MyTrial = TrialCard & { earned: number; todayAttempts: number; removed: boolean };
export type ForgeMeResponse = { ok: true; profile: ForgerProfile; trials: MyTrial[]; defend: DefendAlert[] };

/** "u/x is attempting your Trial: Defend!" */
export type DefendAlert = { climbId: string; trialId: string; title: string; challenger: string; startedAt: number };
export type DefendResponse = { ok: true; alerts: DefendAlert[] };

export type ProveRequest = { layout: TrialLayout; inputs: InputEvent[]; claimedTick: number; falls: number; motes: number };
export type ProveResponse = { ok: true; draftId: string; forgerMs: number } | { ok: false; reason: string };

export type PublishRequest = { draftId: string; title: string; taunt?: string };
export type PublishResponse = { ok: true; trialId: string; postId: string; url: string; message: string } | { ok: false; reason: string };

export type TrialStartRequest = { peace?: boolean };
export type TrialStartResponse = { ok: true; climbId: string; channel: string } | { ok: false; reason: string };

export type TrialSubmitOk = {
  ok: true;
  ms: number;
  falls: number;
  motes: number;
  /** null for the forger's own runs (never ranked) */
  rank: number | null;
  of: number;
  percentile: number;
  newBest: boolean;
  bestMs: number;
  forgerMs: number;
  beatMark: boolean;
  firstClear: boolean;
  /** the first vanara ever to clear this Trial */
  conqueror: boolean;
  isCreator: boolean;
  /** Prasad earned by this run, and the new balance */
  prasad: number;
  prasadTotal: number;
  top3: LbEntry[];
  neighbors: LbEntry[];
};
export type TrialSubmitResponse = TrialSubmitOk | SubmitErr;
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
