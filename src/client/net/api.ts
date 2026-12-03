// Typed fetch wrappers for every /api endpoint (SPEC §10.5).
// Every call has a timeout and resolves to `null` when offline / failed, so the
// game keeps working without a server (dev harness, flaky mobile networks).
import type {
  AmbushRequest,
  BestRunResponse,
  ClimbJoinResponse,
  ClimbPosRequest,
  ClimbStartRequest,
  ClimbStartResponse,
  ClimbPingRequest,
  ClimbStrikeRequest,
  FallsResponse,
  InitResponse,
  LeaderboardResponse,
  MyBest,
  OpenClimb,
  PresenceResponse,
  ShareRequest,
  SimpleResponse,
  SubmitRequest,
  SubmitResponse,
  TodayStats,
  DefendResponse,
  ForgeMeResponse,
  ProveRequest,
  ProveResponse,
  PublishRequest,
  PublishResponse,
  TrialListResponse,
  TrialResponse,
  TrialStartRequest,
  TrialStartResponse,
  TrialSubmitResponse,
  TrialTab,
} from '../../shared/api';
import { BUILT_DAYS } from '../../shared/levels/index';
import { DEFAULT_SEASON_START, dayFor, rankTitle } from '../../shared/story';
import { prefs } from '../ui/prefs';

type Method = 'GET' | 'POST';

/** Practice / replay of any chapter: verified by the server, personal best only (no daily boards). */
export type PracticeRequest = SubmitRequest & { practice: true };
export type PracticeOk = {
  ok: true;
  practice: true;
  day: number;
  ms: number;
  falls: number;
  motes: number;
  medal: MyBest['medal'];
  newBest: boolean;
  bestMs: number;
};
export type PracticeResponse = PracticeOk | { ok: false; reason: string };
export type PracticeBestsResponse = { ok: true; bests: Record<number, MyBest> };
type Raw<T> = { status: number; body: T | null } | null;

const raw = async <T>(method: Method, path: string, body?: unknown, timeoutMs = 7000): Promise<Raw<T>> => {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const init: RequestInit = { method, signal: ctl.signal, credentials: 'same-origin' };
    if (body !== undefined) {
      init.headers = { 'Content-Type': 'application/json' };
      init.body = JSON.stringify(body);
    }
    const res = await fetch(path, init);
    let json: T | null = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    return { status: res.status, body: json };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** 2xx with `{ok:true}` → the body; anything else → null. */
const okBody = <T extends { ok: boolean }>(r: Raw<T>): T | null =>
  r && r.status >= 200 && r.status < 300 && isObj(r.body) && r.body.ok === true ? r.body : null;

/** Like okBody, but also passes through a server `{ok:false, reason}` answer (4xx). */
const okOrErr = <T extends { ok: boolean }>(r: Raw<T>): T | null => {
  if (!r || !isObj(r.body)) return null;
  if (r.body.ok === true && r.status < 300) return r.body;
  if (r.body.ok === false && r.status < 500) return r.body;
  return null;
};

export const api = {
  init: async (): Promise<InitResponse | null> => okBody(await raw<InitResponse>('GET', '/api/init', undefined, 6000)),
  presence: async (day: number): Promise<PresenceResponse | null> =>
    okBody(await raw<PresenceResponse>('POST', '/api/presence', { day }, 4000)),
  best: async (day: number): Promise<BestRunResponse | null> => okBody(await raw<BestRunResponse>('GET', `/api/day/${day}/best`)),
  falls: async (day: number): Promise<FallsResponse | null> => okBody(await raw<FallsResponse>('GET', `/api/day/${day}/falls`, undefined, 5000)),
  leaderboard: async (day: number): Promise<LeaderboardResponse | null> =>
    okBody(await raw<LeaderboardResponse>('GET', `/api/day/${day}/leaderboard`)),
  /** null = network/server failure (keep it locally); {ok:false} = rejected by validation */
  submit: async (req: SubmitRequest): Promise<SubmitResponse | null> =>
    okOrErr(await raw<SubmitResponse>('POST', '/api/run/submit', req, 12000)),
  practice: async (req: PracticeRequest): Promise<PracticeResponse | null> =>
    okOrErr(await raw<PracticeResponse>('POST', '/api/run/submit', req, 12000)),
  practiceBests: async (): Promise<PracticeBestsResponse | null> => okBody(await raw<PracticeBestsResponse>('GET', '/api/practice/bests', undefined, 6000)),
  share: async (req: ShareRequest): Promise<SimpleResponse | null> => okOrErr(await raw<SimpleResponse>('POST', '/api/share', req)),
  subscribe: async (): Promise<SimpleResponse | null> => okOrErr(await raw<SimpleResponse>('POST', '/api/subscribe', {})),
  climbStart: async (req: ClimbStartRequest): Promise<ClimbStartResponse | null> =>
    okBody(await raw<ClimbStartResponse>('POST', '/api/climb/start', req, 5000)),
  openClimbs: async (day: number): Promise<OpenClimb[] | null> => {
    const r = await raw<unknown>('GET', `/api/day/${day}/open-climbs`, undefined, 5000);
    if (!r || r.status >= 300) return null;
    const b = r.body;
    const list: unknown = Array.isArray(b) ? b : isObj(b) ? (b.climbs ?? b.openClimbs ?? b.open) : null;
    if (!Array.isArray(list)) return null;
    return list.filter((c): c is OpenClimb => isObj(c) && typeof c.climbId === 'string' && typeof c.name === 'string');
  },
  climbJoin: async (climbId: string): Promise<ClimbJoinResponse | null> =>
    okOrErr(await raw<ClimbJoinResponse>('POST', `/api/climb/${encodeURIComponent(climbId)}/join`, {})),
  climbPos: async (req: ClimbPosRequest): Promise<boolean> => {
    const r = await raw<unknown>('POST', '/api/climb/pos', req, 2500);
    return !!r && r.status < 300;
  },
  climbPing: async (req: ClimbPingRequest): Promise<SimpleResponse | null> =>
    okOrErr(await raw<SimpleResponse>('POST', '/api/climb/ping', req, 3000)),
  climbStrike: async (req: ClimbStrikeRequest): Promise<SimpleResponse | null> =>
    okOrErr(await raw<SimpleResponse>('POST', '/api/climb/strike', req, 3000)),
  ambush: async (req: AmbushRequest): Promise<SimpleResponse | null> => okOrErr(await raw<SimpleResponse>('POST', '/api/ambush', req)),

  // ---- Trials of Lanka
  forgeMe: async (): Promise<ForgeMeResponse | null> => okBody(await raw<ForgeMeResponse>('GET', '/api/forge/me', undefined, 6000)),
  defend: async (): Promise<DefendResponse | null> => okBody(await raw<DefendResponse>('GET', '/api/forge/defend', undefined, 4000)),
  prove: async (req: ProveRequest): Promise<ProveResponse | null> => okOrErr(await raw<ProveResponse>('POST', '/api/forge/prove', req, 12000)),
  publish: async (req: PublishRequest): Promise<PublishResponse | null> => okOrErr(await raw<PublishResponse>('POST', '/api/forge/publish', req, 15000)),
  trials: async (tab: TrialTab): Promise<TrialListResponse | null> => okBody(await raw<TrialListResponse>('GET', `/api/trials?tab=${tab}`)),
  trial: async (id: string): Promise<TrialResponse | null> => okOrErr(await raw<TrialResponse>('GET', `/api/trials/${encodeURIComponent(id)}`)),
  trialFalls: async (id: string): Promise<FallsResponse | null> =>
    okBody(await raw<FallsResponse>('GET', `/api/trials/${encodeURIComponent(id)}/falls`, undefined, 5000)),
  trialStart: async (id: string, req: TrialStartRequest): Promise<TrialStartResponse | null> =>
    okBody(await raw<TrialStartResponse>('POST', `/api/trials/${encodeURIComponent(id)}/start`, req, 5000)),
  trialSubmit: async (id: string, req: SubmitRequest): Promise<TrialSubmitResponse | null> =>
    okOrErr(await raw<TrialSubmitResponse>('POST', `/api/trials/${encodeURIComponent(id)}/submit`, req, 12000)),
};

// ------------------------------------------------------------ offline support

const isSubmitReq = (v: unknown): v is SubmitRequest =>
  isObj(v) && typeof v.day === 'number' && Array.isArray(v.inputs) && typeof v.claimedTick === 'number';

/** Keep a run that could not be uploaded; retried on the next init. */
export const savePending = (req: SubmitRequest) => {
  const list = prefs.pendingRaw().filter(isSubmitReq);
  list.push(req);
  prefs.setPendingRaw(list);
};

/** Retry stored runs. Runs the server rejects outright are dropped. */
export const flushPending = async (): Promise<number> => {
  const list = prefs.pendingRaw().filter(isSubmitReq);
  if (!list.length) return 0;
  const keep: SubmitRequest[] = [];
  let synced = 0;
  for (const req of list) {
    const res = await api.submit(req);
    if (res === null) keep.push(req);
    else if (res.ok) synced++;
  }
  prefs.setPendingRaw(keep);
  return synced;
};

const emptyStats = (day: number): TodayStats => ({ day, players: 0, jai: 0, jaiTarget: 500, jaiPct: 0, liveNow: 0, top: undefined });

/** A believable init when the server can't be reached: the game stays playable. */
export const offlineInit = (): InitResponse => {
  const today = dayFor(Date.now(), DEFAULT_SEASON_START);
  const playable = Math.max(1, Math.min(today, BUILT_DAYS));
  const bests = prefs.localBests();
  const total = Object.keys(bests).length;
  return {
    ok: true,
    user: { name: null, loggedIn: false },
    postDay: playable,
    todayDay: today,
    builtDays: BUILT_DAYS,
    seasonStart: DEFAULT_SEASON_START,
    myBests: bests,
    streak: 0,
    bestStreak: 0,
    totalChapters: total,
    rankTitle: rankTitle(total, 0),
    today: emptyStats(today),
    postStats: emptyStats(playable),
    climbed: null,
    isSubscribed: true,
    subredditName: 'HanumanLeap',
    goldenTail: false,
    openClimbs: [],
    ambush: [],
    asuraPoints: 0,
    peaceMode: prefs.peace,
    postTrial: null,
    prasad: 0,
    forgerRank: 'Vanara',
  };
};
