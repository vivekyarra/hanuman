// Live invasion (spec 7.6): climb registry, join, position relay, strikes.
import { climbChannel } from '../../shared/api';
import type {
  ClimbJoinResponse,
  ClimbMsg,
  ClimbStartResponse,
  OpenClimb,
  SimpleResponse,
} from '../../shared/api';
import type { Deps } from './types';
import { fail } from './types';
import { K, currentName, isInt, isNum, isRecord, isPlayable, jparse, todayDay } from './util';

export const CLIMB_TTL_S = 240;
export const OPEN_CLIMB_MAX = 5;
export const STRIKE_COOLDOWN_MS = 1500;
export const STRIKE_WINDOW_MS = 1100;
export const STRIKE_WINDOW_MAX = 2;
export const MAX_RECORDED_STRIKES = 200;

export type ClimbRec = {
  id: string;
  day: number;
  uid: string;
  name: string;
  startedAt: number;
  peace: boolean;
  invaderUid?: string;
  invader?: string;
  ended?: boolean;
};

const parseRec = (raw: string | undefined): ClimbRec | null => {
  const j = jparse(raw);
  if (!isRecord(j)) return null;
  if (typeof j.id !== 'string' || !isInt(j.day) || typeof j.uid !== 'string' || typeof j.name !== 'string' || !isNum(j.startedAt)) return null;
  const rec: ClimbRec = { id: j.id, day: j.day, uid: j.uid, name: j.name, startedAt: j.startedAt, peace: j.peace === true };
  if (typeof j.invaderUid === 'string') rec.invaderUid = j.invaderUid;
  if (typeof j.invader === 'string') rec.invader = j.invader;
  if (j.ended === true) rec.ended = true;
  return rec;
};

export const loadClimb = async (deps: Deps, id: string): Promise<ClimbRec | null> => {
  if (!/^d\d{1,2}_\d+$/.test(id)) return null;
  return parseRec(await deps.redis.get(K.climb(id)));
};

/** Persist a climb: the durable record, and the 4-minute `climbing:{day}:{id}` open-for-invasion marker. */
export const saveClimb = async (deps: Deps, rec: ClimbRec): Promise<void> => {
  const blob = JSON.stringify(rec);
  const openUntil = new Date(rec.startedAt + CLIMB_TTL_S * 1000);
  await deps.redis.set(K.climb(rec.id), blob, { expiration: new Date(rec.startedAt + 3600 * 1000) });
  if (openUntil.getTime() > deps.now()) await deps.redis.set(K.climbing(rec.day, rec.id), blob, { expiration: openUntil });
};

export const startClimb = async (deps: Deps, body: unknown): Promise<ClimbStartResponse | { ok: false; reason: string }> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to climb.');
  if (!isRecord(body) || !isInt(body.day)) return fail('bad request');
  const day = body.day;
  const today = await todayDay(deps);
  if (!isPlayable(day, today)) return fail('This chapter is not playable yet.');
  const peace = body.peace === true;
  if (body.peace !== undefined) await deps.redis.set(K.peace(uid), peace ? '1' : '0');
  const seq = await deps.redis.incrBy(K.seq('climb'), 1);
  const id = `d${day}_${seq}`;
  const rec: ClimbRec = { id, day, uid, name: await currentName(deps), startedAt: deps.now(), peace };
  await saveClimb(deps, rec);
  if (!peace) {
    await deps.redis.zAdd(K.climbs(day), { member: id, score: rec.startedAt });
    await deps.redis.expire(K.climbs(day), 3600);
  }
  return { ok: true, climbId: id, channel: climbChannel(id) };
};

const isOpen = (rec: ClimbRec, now: number) =>
  !rec.peace && !rec.ended && rec.invaderUid === undefined && now - rec.startedAt < CLIMB_TTL_S * 1000;

export const openClimbs = async (deps: Deps, day: number): Promise<OpenClimb[]> => {
  const now = deps.now();
  await deps.redis.zRemRangeByScore(K.climbs(day), 0, now - CLIMB_TTL_S * 1000);
  const rows = await deps.redis.zRange(K.climbs(day), 0, 39, { by: 'rank', reverse: true });
  const out: OpenClimb[] = [];
  for (const row of rows) {
    const rec = await loadClimb(deps, row.member);
    if (!rec || !isOpen(rec, now) || rec.uid === deps.ctx.userId) continue;
    out.push({ climbId: rec.id, name: rec.name, startedAt: rec.startedAt, day: rec.day });
    if (out.length >= OPEN_CLIMB_MAX) break;
  }
  return out;
};

const send = async (deps: Deps, id: string, msg: ClimbMsg): Promise<void> => {
  try {
    await deps.realtime.send(climbChannel(id), msg);
  } catch (e) {
    console.error('realtime send failed', e);
  }
};

export const joinClimb = async (deps: Deps, id: string): Promise<ClimbJoinResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to become the enemy.');
  const rec = await loadClimb(deps, id);
  if (!rec) return fail('That climb is over.');
  if (rec.uid === uid) return fail('You cannot invade your own climb.');
  if (rec.peace) return fail('This climber prefers to climb in peace.');
  if (!isOpen(rec, deps.now())) return fail('That climb already has an invader or has ended.');
  const name = await currentName(deps);
  // atomic claim: first writer wins
  await deps.redis.set(K.climbInvader(id), uid, { nx: true, expiration: new Date(rec.startedAt + 3600 * 1000) });
  if ((await deps.redis.get(K.climbInvader(id))) !== uid) return fail('Someone else already became the enemy.');
  const next: ClimbRec = { ...rec, invaderUid: uid, invader: name };
  await saveClimb(deps, next);
  await deps.redis.zRem(K.climbs(rec.day), [id]);
  await send(deps, id, { t: 'join', invader: name });
  return { ok: true, climbId: id, channel: climbChannel(id), climber: rec.name, day: rec.day };
};

export const climbPos = async (deps: Deps, body: unknown): Promise<SimpleResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('not logged in');
  if (!isRecord(body) || typeof body.climbId !== 'string') return fail('bad request');
  const { x, y, tick, falls } = body;
  if (!isNum(x) || !isNum(y) || !isNum(tick) || !isNum(falls)) return fail('bad position');
  const rec = await loadClimb(deps, body.climbId);
  if (!rec || rec.uid !== uid) return fail('not your climb');
  const done = body.done === true;
  if (rec.invaderUid !== undefined && !rec.ended) {
    // nobody listens until an invader joins, so skip the relay otherwise
    await send(deps, rec.id, { t: 'pos', x, y, tick, falls });
    if (done) await send(deps, rec.id, { t: 'end', reason: 'finished', falls });
  }
  if (done) {
    await saveClimb(deps, { ...rec, ended: true });
    await deps.redis.zRem(K.climbs(rec.day), [rec.id]);
    await deps.redis.del(K.climbing(rec.day, rec.id));
  }
  return { ok: true };
};

export const recordedStrikes = async (deps: Deps, id: string): Promise<number[]> => {
  const j = jparse(await deps.redis.get(K.climbStrikes(id)));
  return Array.isArray(j) ? j.filter(isNum) : [];
};

/** Invader keep-alive: relayed so the climber knows the human is still there. */
export const climbPing = async (deps: Deps, body: unknown): Promise<SimpleResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('not logged in');
  if (!isRecord(body) || typeof body.climbId !== 'string') return fail('bad request');
  const rec = await loadClimb(deps, body.climbId);
  if (!rec || rec.ended) return fail('That climb is over.');
  if (rec.invaderUid !== uid) return fail('You are not the invader.');
  await send(deps, rec.id, { t: 'hb', invader: rec.invader ?? 'invader' });
  return { ok: true };
};

export const climbStrike = async (deps: Deps, body: unknown): Promise<SimpleResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('not logged in');
  if (!isRecord(body) || typeof body.climbId !== 'string') return fail('bad request');
  const { x } = body;
  if (!isNum(x) || x < 0 || x > 9) return fail('bad strike position');
  const rec = await loadClimb(deps, body.climbId);
  if (!rec || rec.ended) return fail('That climb is over.');
  if (rec.invaderUid !== uid) return fail('You are not the invader.');
  const now = deps.now();
  const times = jparse(await deps.redis.get(K.climbStrikeTimes(rec.id)));
  const recent = Array.isArray(times) ? times.filter(isNum) : [];
  const last = recent.length > 0 ? Math.max(...recent) : -Infinity;
  if (now - last < STRIKE_COOLDOWN_MS) return fail('Strike on cooldown.');
  if (recent.filter((t) => now - t < STRIKE_WINDOW_MS).length >= STRIKE_WINDOW_MAX) return fail('Too many active strikes.');
  const xs = await recordedStrikes(deps, rec.id);
  if (xs.length >= MAX_RECORDED_STRIKES) return fail('Strike limit reached.');
  xs.push(x);
  const expiration = new Date(rec.startedAt + 3600 * 1000);
  await deps.redis.set(K.climbStrikes(rec.id), JSON.stringify(xs), { expiration });
  await deps.redis.set(K.climbStrikeTimes(rec.id), JSON.stringify([...recent.filter((t) => now - t < 5000), now]), { expiration });
  await send(deps, rec.id, { t: 'strike', x, invader: rec.invader ?? 'invader', id: xs.length });
  return { ok: true };
};

