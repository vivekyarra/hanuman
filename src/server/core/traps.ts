// Async ambush ("Set an Ambush"): up to 3 traps per user per day in hash traps:{day}.
import { compile, shrineMarks, VIEW_W } from '../../shared/sim/engine';
import type { AmbushRequest, SimpleResponse } from '../../shared/api';
import type { AmbushTrap } from '../../shared/types';
import type { Deps } from './types';
import { fail } from './types';
import { K, currentName, isNum, isRecord, jparse, levelFor, todayDay } from './util';
import { BUILT_DAYS } from '../../shared/levels/index';

export const MAX_TRAPS_PER_USER = 3;
export const MAX_TRAPS_SHOWN = 12;
export const TRAP_MIN_Y = 6;
export const TRAP_TOP_MARGIN = 4;
export const TRAP_SHRINE_CLEARANCE = 3;
export const TRAP_X_MIN = 0.75;
export const TRAP_X_MAX = VIEW_W - 0.75;

const round2 = (n: number) => Math.round(n * 100) / 100;

const parseTrapList = (raw: string | undefined): AmbushTrap[] => {
  const j = jparse(raw);
  if (!Array.isArray(j)) return [];
  const out: AmbushTrap[] = [];
  for (const e of j) if (isRecord(e) && isNum(e.y) && isNum(e.x) && typeof e.by === 'string') out.push({ y: e.y, x: e.x, by: e.by });
  return out;
};

/** uid → traps, for one day. */
export const loadTraps = async (deps: Deps, day: number): Promise<Map<string, AmbushTrap[]>> => {
  const all = await deps.redis.hGetAll(K.traps(day));
  const m = new Map<string, AmbushTrap[]>();
  for (const [uid, raw] of Object.entries(all)) {
    const list = parseTrapList(raw);
    if (list.length > 0) m.set(uid, list);
  }
  return m;
};

/** All traps of a day, flattened in a deterministic order (by uid, then placement), max 12; excludes the viewer's own. */
export const trapsForPlay = async (deps: Deps, day: number): Promise<AmbushTrap[]> => {
  const me = deps.ctx.userId;
  const m = await loadTraps(deps, day);
  const uids = [...m.keys()].filter((u) => u !== me).sort();
  const flat: AmbushTrap[] = [];
  for (const u of uids) for (const t of m.get(u) ?? []) flat.push(t);
  return flat
    .slice(0, MAX_TRAPS_SHOWN)
    .sort((a, b) => a.y - b.y || a.x - b.x || (a.by < b.by ? -1 : a.by > b.by ? 1 : 0));
};

export const setAmbush = async (deps: Deps, body: unknown): Promise<SimpleResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to set an ambush.');
  if (!isRecord(body) || !Number.isInteger(body.day) || !Array.isArray(body.traps)) return fail('bad request');
  const req: AmbushRequest = { day: Number(body.day), traps: [] };
  for (const t of body.traps) {
    if (!isRecord(t) || !isNum(t.x) || !isNum(t.y)) return fail('bad trap');
    req.traps.push({ x: t.x, y: t.y });
  }
  const today = await todayDay(deps);
  const day = req.day;
  const level = levelFor(day);
  // today's chapters, plus tomorrow's if it is already built
  const allowed = level !== undefined && day >= 1 && day <= Math.min(today + 1, BUILT_DAYS);
  if (!level || !allowed) return fail('You cannot ambush this chapter yet.');
  if (req.traps.length === 0) return fail('Place at least one trap.');
  if (req.traps.length > MAX_TRAPS_PER_USER) return fail(`At most ${MAX_TRAPS_PER_USER} traps per day.`);
  // journeys: y is the distance along the way, and the shrines are measured the same way
  const shrines = shrineMarks(compile(level));
  const name = await currentName(deps);
  const traps: AmbushTrap[] = [];
  for (const t of req.traps) {
    if (t.y < TRAP_MIN_Y || t.y > level.height - TRAP_TOP_MARGIN) return fail('That spot is out of range.');
    if (t.x < TRAP_X_MIN || t.x > TRAP_X_MAX) return fail('That lane is out of range.');
    if (shrines.some((sy) => Math.abs(sy - t.y) <= TRAP_SHRINE_CLEARANCE)) return fail('Too close to a shrine — shrines are safe.');
    traps.push({ y: round2(t.y), x: round2(t.x), by: name });
  }
  await deps.redis.hSet(K.traps(day), { [uid]: JSON.stringify(traps) });
  return { ok: true, message: `${traps.length} trap${traps.length === 1 ? '' : 's'} set for Day ${day}.` };
};
