// Binds the core logic to the real Devvit singletons.
import { context, realtime, reddit, redis } from '@devvit/web/server';
import type { CommentHandle, Deps, GetDeps, RealtimeLike, RedditLike } from '../core/types';

const isT1orT3 = (id: string): id is `t1_${string}` | `t3_${string}` => id.startsWith('t3_') || id.startsWith('t1_');

const redditAdapter: RedditLike = {
  getCurrentUsername: () => reddit.getCurrentUsername(),
  async submitCustomPost(opts) {
    const post = await reddit.submitCustomPost(opts);
    return { id: post.id };
  },
  async submitComment(opts): Promise<CommentHandle> {
    if (!isT1orT3(opts.id)) throw new Error(`bad thing id ${opts.id}`);
    const c = await reddit.submitComment({ id: opts.id, text: opts.text, runAs: opts.runAs });
    return { id: c.id, distinguish: (sticky) => c.distinguish(sticky) };
  },
  subscribeToCurrentSubreddit: () => reddit.subscribeToCurrentSubreddit(),
  async removePost(id) {
    if (!id.startsWith('t3_')) throw new Error(`bad post id ${id}`);
    await reddit.remove(id as `t3_${string}`, false);
  },
};

const realtimeAdapter: RealtimeLike = {
  send: (channel, msg) => realtime.send(channel, msg),
};

/** Per-request Deps. `context` is request-scoped inside Devvit handlers. */
export const realDeps: GetDeps = (): Deps => ({
  redis,
  reddit: redditAdapter,
  realtime: realtimeAdapter,
  now: () => Date.now(),
  ctx: {
    userId: context.userId,
    username: context.username,
    postId: context.postId,
    subredditName: context.subredditName,
  },
});
