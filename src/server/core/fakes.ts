// In-process fakes shared by the unit tests and the dev server (tools/dev-server.ts).
import type { ClimbMsg } from '../../shared/api';
import { MemStore } from './memstore';
import type { CommentHandle, Ctx, Deps, PostData, RealtimeLike, RedditLike, SimFn } from './types';

export type FakeComment = { id: string; postId: string; text: string; runAs: 'USER' | 'APP'; by: string; distinguished?: boolean };
export type FakePost = { id: string; title: string; subredditName: string; postData: PostData; textFallback: string; removed?: boolean };

/** Day of a daily chapter post (undefined for Trial posts). */
export const postDayOf = (p: FakePost): number | undefined => ('day' in p.postData ? p.postData.day : undefined);

export class RedditState {
  comments: FakeComment[] = [];
  posts: FakePost[] = [];
  subscribed = new Set<string>();
  failComments = false;
  failPosts = false;
  n = 0;
}

export class FakeReddit implements RedditLike {
  constructor(
    private state: RedditState,
    private who: () => string | undefined,
    private subreddit = 'HanumanLeap'
  ) {}
  async getCurrentUsername() {
    return this.who();
  }
  async submitCustomPost(opts: Parameters<RedditLike['submitCustomPost']>[0]) {
    if (this.state.failPosts) throw new Error('post failed');
    const id = `t3_fake${++this.state.n}`;
    this.state.posts.push({ id, title: opts.title, subredditName: opts.subredditName || this.subreddit, postData: opts.postData, textFallback: opts.textFallback.text });
    return { id };
  }
  async submitComment(opts: { id: string; text: string; runAs: 'USER' | 'APP' }): Promise<CommentHandle> {
    if (this.state.failComments) throw new Error('comment failed');
    const c: FakeComment = {
      id: `t1_fake${++this.state.n}`,
      postId: opts.id,
      text: opts.text,
      runAs: opts.runAs,
      by: opts.runAs === 'APP' ? 'hanuman-leap' : (this.who() ?? 'anon'),
    };
    this.state.comments.push(c);
    return {
      id: c.id,
      distinguish: async () => {
        c.distinguished = true;
      },
    };
  }
  async subscribeToCurrentSubreddit() {
    const u = this.who();
    if (u) this.state.subscribed.add(u);
  }
  async removePost(id: string) {
    const p = this.state.posts.find((x) => x.id === id);
    if (p) p.removed = true;
  }
}

export class FakeRealtime implements RealtimeLike {
  sent: { channel: string; msg: ClimbMsg }[] = [];
  listeners = new Set<(channel: string, msg: ClimbMsg) => void>();
  async send(channel: string, msg: ClimbMsg) {
    this.sent.push({ channel, msg });
    for (const l of this.listeners) l(channel, msg);
  }
}

export type Actor = { uid?: string | undefined; name?: string | undefined; postId?: string | undefined; sim?: SimFn | undefined };

/** A whole fake world: one store, one clock, one reddit; `as()` builds Deps for a given user. */
export class World {
  clock: { t: number };
  store: MemStore;
  realtime = new FakeRealtime();
  reddit = new RedditState();
  constructor(startMs: number, public subredditName = 'HanumanLeap') {
    this.clock = { t: startMs };
    this.store = new MemStore(() => this.clock.t);
  }
  advance(ms: number) {
    this.clock.t += ms;
  }
  as(uid: string | undefined, opts: Omit<Actor, 'uid'> = {}): Deps {
    const name = opts.name ?? uid;
    const ctx: Ctx = { userId: uid, username: name, postId: opts.postId ?? 't3_post1', subredditName: this.subredditName };
    const deps: Deps = {
      redis: this.store,
      reddit: new FakeReddit(this.reddit, () => name, this.subredditName),
      realtime: this.realtime,
      now: () => this.clock.t,
      ctx,
    };
    if (opts.sim) deps.simulate = opts.sim;
    return deps;
  }
}
