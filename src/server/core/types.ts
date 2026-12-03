// Dependency surface for all server logic. The real Devvit singletons satisfy
// these shapes (see routes/real.ts); tests and the dev server use fakes.
import type { Level, RunInput, RunResult } from '../../shared/types';
import type { ClimbMsg } from '../../shared/api';

export type ZMember = { member: string; score: number };
export type ZRangeOpts = { reverse?: boolean; by: 'score' | 'lex' | 'rank'; limit?: { offset: number; count: number } };
export type SetOpts = { nx?: boolean; xx?: boolean; expiration?: Date };

/** Minimal subset of the Devvit redis client (same signatures). */
export interface Store {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string, options?: SetOpts): Promise<string>;
  del(...keys: string[]): Promise<void>;
  exists(...keys: string[]): Promise<number>;
  incrBy(key: string, value: number): Promise<number>;
  expire(key: string, seconds: number): Promise<void>;
  hGet(key: string, field: string): Promise<string | undefined>;
  hSet(key: string, fieldValues: { [field: string]: string }): Promise<number>;
  hGetAll(key: string): Promise<Record<string, string>>;
  hIncrBy(key: string, field: string, value: number): Promise<number>;
  hDel(key: string, fields: string[]): Promise<number>;
  zAdd(key: string, ...members: ZMember[]): Promise<number>;
  zRange(key: string, start: number | string, stop: number | string, options?: ZRangeOpts): Promise<ZMember[]>;
  zRank(key: string, member: string): Promise<number | undefined>;
  zScore(key: string, member: string): Promise<number | undefined>;
  zCard(key: string): Promise<number>;
  zRem(key: string, members: string[]): Promise<number>;
  zIncrBy(key: string, member: string, value: number): Promise<number>;
  zRemRangeByRank(key: string, start: number, stop: number): Promise<number>;
  zRemRangeByScore(key: string, min: number, max: number): Promise<number>;
}

export type CommentHandle = { id: string; distinguish?: (sticky?: boolean) => Promise<void> };

export interface RedditLike {
  getCurrentUsername(): Promise<string | undefined>;
  submitCustomPost(opts: {
    title: string;
    subredditName: string;
    entry: string;
    postData: PostData;
    textFallback: { text: string };
  }): Promise<{ id: string }>;
  submitComment(opts: { id: string; text: string; runAs: 'USER' | 'APP' }): Promise<CommentHandle>;
  subscribeToCurrentSubreddit(): Promise<void>;
  /** moderator removal of an app post (Trials of Lanka mod menu) */
  removePost(id: string): Promise<void>;
}

/** Custom-post data: daily chapter posts carry `{ day }`, Trial posts `{ kind: 'trial', trialId }`. */
export type PostData = { day: number } | { kind: 'trial'; trialId: string };

export interface RealtimeLike {
  send(channel: string, msg: ClimbMsg): Promise<void>;
}

export type Ctx = {
  userId?: string | undefined;
  username?: string | undefined;
  postId?: string | undefined;
  subredditName?: string | undefined;
};

export type SimFn = (level: Level, run: RunInput) => RunResult;

export type Deps = {
  redis: Store;
  reddit: RedditLike;
  realtime: RealtimeLike;
  now(): number;
  ctx: Ctx;
  /** Test hook: replaces the real engine re-simulation. */
  simulate?: SimFn;
};

export type GetDeps = (req: Request) => Promise<Deps> | Deps;

export type Fail = { ok: false; reason: string };
export const fail = (reason: string): Fail => ({ ok: false, reason });
