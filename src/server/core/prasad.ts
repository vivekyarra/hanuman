// Prasad: the Trials of Lanka currency (Hanuman's laddoo offering). One balance per
// user that only grows; lifetime Prasad sets the forger rank (shared/trial.ts tiers).
// Every grant is capped per role per UTC day, so no single loop can farm it.
import { utcDayIndex } from '../../shared/story';
import { PRASAD, tierFor, type ForgerTier } from '../../shared/trial';
import type { Deps } from './types';
import { TK } from './util';

export type PrasadRole = 'creator' | 'player' | 'defender';

const CAP: Record<PrasadRole, number> = {
  creator: PRASAD.creatorDailyCap,
  player: PRASAD.playerDailyCap,
  defender: PRASAD.defenderDailyCap,
};

export const prasadOf = async (deps: Deps, uid: string): Promise<number> => Number((await deps.redis.get(TK.prasad(uid))) ?? '0') || 0;

export const forgerTierOf = async (deps: Deps, uid: string | undefined): Promise<ForgerTier> => tierFor(uid ? await prasadOf(deps, uid) : 0);

/** Grant Prasad to `uid` as `role`, within that role's daily cap. Returns what was actually granted. */
export const grantPrasad = async (deps: Deps, uid: string, role: PrasadRole, pts: number): Promise<number> => {
  if (!(pts > 0) || !Number.isFinite(pts)) return 0;
  const key = TK.prasadDay(uid, role, utcDayIndex(deps.now()));
  const used = Number((await deps.redis.get(key)) ?? '0') || 0;
  const grant = Math.max(0, Math.min(Math.floor(pts), CAP[role] - used));
  if (grant === 0) return 0;
  await deps.redis.incrBy(key, grant);
  await deps.redis.expire(key, 3 * 86400);
  await deps.redis.incrBy(TK.prasad(uid), grant);
  return grant;
};
