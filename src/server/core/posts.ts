// Daily chapter posts (spec 10.7) and season-start admin.
import { chapter, DEFAULT_SEASON_START } from '../../shared/story';
import type { Deps } from './types';
import { K, isValidSeasonDate, todayDay } from './util';

export const postTitle = (day: number) => `🐒 Hanuman: The Leap — Day ${day}: ${chapter(day).title}`;

export const setSeasonStart = async (deps: Deps, iso: string): Promise<boolean> => {
  if (!isValidSeasonDate(iso)) return false;
  await deps.redis.set(K.seasonStart, iso);
  return true;
};

export const ensureSeasonStart = async (deps: Deps): Promise<void> => {
  if ((await deps.redis.get(K.seasonStart)) === undefined) await deps.redis.set(K.seasonStart, DEFAULT_SEASON_START);
};

export type PostResult = { postId: string; created: boolean };

/** Create the post for `day` unless one exists (idempotent, with a short lock against double-fires). */
export const createDayPost = async (deps: Deps, day: number): Promise<PostResult> => {
  const existing = await deps.redis.get(K.postDay(day));
  if (existing) return { postId: existing, created: false };
  const lock = `${K.postDay(day)}:lock`;
  if ((await deps.redis.incrBy(lock, 1)) !== 1) {
    const again = await deps.redis.get(K.postDay(day));
    if (again) return { postId: again, created: false };
    throw new Error(`post for day ${day} is already being created`);
  }
  await deps.redis.expire(lock, 120);
  try {
    const subredditName = deps.ctx.subredditName;
    if (!subredditName) throw new Error('no subreddit in context');
    const ch = chapter(day);
    const post = await deps.reddit.submitCustomPost({
      title: postTitle(day),
      subredditName,
      entry: 'default',
      postData: { day },
      textFallback: { text: `${ch.teaser}\n\n${ch.recap} Play today's chapter in the Reddit app or on new Reddit.` },
    });
    await deps.redis.set(K.postDay(day), post.id);
    await deps.redis.set(K.postOf(post.id), String(day));
    try {
      const c = await deps.reddit.submitComment({
        id: post.id,
        text: `Post your time below 👇 Today's chapter: Day ${day} — ${ch.title}. Who will be today's top vanara? #HanumanLeap`,
        runAs: 'APP',
      });
      if (c.distinguish) await c.distinguish(true);
    } catch (e) {
      console.error('could not add/sticky the app comment', e);
    }
    return { postId: post.id, created: true };
  } catch (e) {
    await deps.redis.del(lock);
    throw e;
  }
};

export const postTodaysChapter = async (deps: Deps): Promise<PostResult> => createDayPost(deps, await todayDay(deps));

export const postUrl = (deps: Deps, postId: string): string => `https://reddit.com/r/${deps.ctx.subredditName ?? ''}/comments/${postId.replace(/^t3_/, '')}`;
