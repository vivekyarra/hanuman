// Local runner for UI screenshots: the REAL server logic (src/server/core + routes) on an in-memory
// store with fake reddit/realtime and seeded data, plus static files from dist/client.
//
//   npx tsx tools/dev-server.ts            # http://localhost:5178/splash.html
//   PORT=5200 DAY=3 npx tsx tools/dev-server.ts
//
// Env:  PORT (5178) · DAY (default: latest built day = "today") · SEED_PLAYERS (400)
// Query flags (sticky via cookie, also read from the Referer so /api calls inherit the page's flag):
//   ?anon=1        logged-out user         ?anon=0   back to the test user
//   ?as=name       play as another local user (open a second browser as the invader)
//   ?postDay=N     pretend the post being viewed is chapter N's post
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { streamSSE } from 'hono/streaming';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { BUILT_DAYS, LEVELS } from '../src/shared/levels/index';
import { compile, shrineMarks } from '../src/shared/sim/engine';
import type { SimFn, Deps } from '../src/server/core/types';
import { FakeRealtime, FakeReddit, RedditState } from '../src/server/core/fakes';
import { MemStore } from '../src/server/core/memstore';
import { createDayPost } from '../src/server/core/posts';
import { startClimb, loadClimb } from '../src/server/core/climb';
import { setAmbush } from '../src/server/core/traps';
import { submitRun } from '../src/server/core/submit';
import { K } from '../src/server/core/util';
import { fakeReq, fakeSim, loadSolution } from '../src/server/core/testkit';
import { makeApi } from '../src/server/routes/api';
import { makeInternal } from '../src/server/routes/internal';

const PORT = Number(process.env.PORT ?? 5178);
const SEED_PLAYERS = Number(process.env.SEED_PLAYERS ?? 400);
const here = path.dirname(fileURLToPath(import.meta.url));
const distClient = path.resolve(here, '../dist/client');
const SUBREDDIT = 'HanumanLeap';
const DEV_UID = 't2_devuser';
const DEV_NAME = 'vivek_dev';

const store = new MemStore();
const redditState = new RedditState();
const realtime = new FakeRealtime();
const day = Math.max(1, Math.min(30, Number(process.env.DAY ?? BUILT_DAYS)));

// make "today" == DAY by moving the season start back DAY-1 days
const DAY_MS = 86_400_000;
const seasonStart = new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS - (day - 1) * DAY_MS).toISOString().slice(0, 10);

const depsFor = (uid: string | undefined, name: string | undefined, postId: string | undefined, sim?: SimFn): Deps => {
  const d: Deps = {
    redis: store,
    reddit: new FakeReddit(redditState, () => name, SUBREDDIT),
    realtime,
    now: () => Date.now(),
    ctx: { userId: uid, username: name, postId, subredditName: SUBREDDIT },
  };
  if (sim) d.simulate = sim;
  return d;
};

// ---------------------------------------------------------------- seed data
let seed = 20261202;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const FIRST = ['arjun', 'priya', 'rahul', 'meera', 'vikram', 'anita', 'kabir', 'sita', 'dev', 'lakshmi', 'rohan', 'asha', 'karan', 'diya', 'ishaan', 'tara', 'nikhil', 'radha', 'aarav', 'maya'];
const LAST = ['99', '_climbs', 'ji', '42', '_vanara', 'x', '_leap', '7', '_gold', 'reddit', '_sun', '88'];
const nameFor = (i: number) => `${FIRST[i % FIRST.length]}${LAST[Math.floor(i / FIRST.length) % LAST.length]}${i >= 240 ? i : ''}`;

const seedDay = async (d: number, isToday: boolean) => {
  const level = LEVELS[d];
  if (!level) return;
  const hot = [0.25, 0.5, 0.78].map((f) => f * level.height);
  const par = level.parTimeSec * 60;
  const n = isToday ? SEED_PLAYERS : Math.round(SEED_PLAYERS * 0.35);
  // the genuine fastest run (reference solution through the real engine) so "Watch today's best" has data
  let refTicks = 0;
  const solFile = path.resolve(here, `../src/shared/levels/solutions/day${String(d).padStart(2, '0')}.json`);
  if (existsSync(solFile)) {
    const sol = loadSolution(d);
    const r = await submitRun(depsFor('t2_seedref', 'ref_vanara', undefined), { day: d, inputs: sol.inputs, claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes });
    if (r.ok) refTicks = sol.ticks;
  }
  for (let i = 0; i < n; i++) {
    const falls = Math.max(0, Math.round(1.6 + gauss() * 1.8));
    const ticks = Math.max(refTicks + 60, Math.round(par * (0.62 + Math.abs(gauss()) * 0.45)) + falls * 70);
    const motes = Math.max(0, Math.min(25, Math.round(14 + gauss() * 5)));
    const fallYs = Array.from({ length: falls }, () => Math.max(1, Math.min(level.height - 1, (hot[Math.floor(rnd() * 3)] ?? 10) + gauss() * 3)));
    const uid = `t2_seed${d}_${i}`;
    await submitRun(depsFor(uid, nameFor(i), undefined, fakeSim({ ticks, falls, motes, fallYs })), fakeReq(d, { ticks, falls, motes, fallYs }));
  }
  const players = await store.zCard(K.players(d));
  const target = 500 + 25 * players;
  await store.del(K.roared(d));
  await store.set(K.jai(d), String(Math.ceil(target * (isToday ? 0.63 : 0.4))));
};

const shrinesOf = (d: number) => {
  const l = LEVELS[d];
  return l ? shrineMarks(compile(l)) : [];
};
const seedTraps = async (d: number) => {
  const level = LEVELS[d];
  if (!level) return;
  const sh = shrinesOf(d);
  const spots: number[] = [];
  for (let y = 8; y < level.height - 4 && spots.length < 4; y += 11) {
    let yy = y;
    while (sh.some((s) => Math.abs(s - yy) <= 3) && yy < level.height - 4) yy += 1;
    spots.push(yy);
  }
  const who = ['indra_fan', 'crow_king'];
  for (const [i, nm] of who.entries()) {
    await setAmbush(depsFor(`t2_amb${i}`, nm, undefined), { day: d, traps: spots.slice(i * 2, i * 2 + 2).map((y, j) => ({ x: 2 + i * 4 + j, y })) });
  }
};

const LIVE = [
  { uid: 't2_live0', name: 'arjun99' },
  { uid: 't2_live1', name: 'priya_climbs' },
  { uid: 't2_live2', name: 'kabir_leap' },
];
const climberIds = new Map<string, string>();
const keepAlive = async () => {
  for (const l of LIVE) await store.zAdd(K.live(day), { member: l.uid, score: Date.now() });
  await store.expire(K.live(day), 3600);
  // two of the live climbers are always open for invasion
  for (const l of LIVE.slice(0, 2)) {
    const d = depsFor(l.uid, l.name, undefined);
    const cur = climberIds.get(l.uid);
    const rec = cur ? await loadClimb(d, cur) : null;
    if (!rec || rec.invaderUid || rec.ended || Date.now() - rec.startedAt > 200_000) {
      const r = await startClimb(d, { day });
      if (r.ok) climberIds.set(l.uid, r.climbId);
    }
  }
};

const main = async () => {
  await store.set(K.seasonStart, seasonStart);
  const t0 = Date.now();
  for (let d = 1; d <= Math.min(day, BUILT_DAYS); d++) {
    const ref = depsFor(undefined, undefined, undefined);
    await createDayPost(ref, d);
    await seedDay(d, d === Math.min(day, BUILT_DAYS));
    await seedTraps(d);
  }
  await keepAlive();
  setInterval(() => void keepAlive().catch((e: unknown) => console.error(e)), 20_000).unref();
  console.log(`seeded ${Math.min(day, BUILT_DAYS)} day(s) in ${Date.now() - t0} ms (season start ${seasonStart}, today = Day ${day})`);

  // ---------------------------------------------------------------- app
  const flag = (req: Request, name: string): string | undefined => {
    const q = new URL(req.url).searchParams.get(name);
    if (q !== null) return q;
    const ref = req.headers.get('referer');
    if (ref) {
      try {
        const rq = new URL(ref).searchParams.get(name);
        if (rq !== null) return rq;
      } catch {
        /* ignore */
      }
    }
    const cookie = req.headers.get('cookie')?.match(new RegExp(`(?:^|; )dev_${name}=([^;]*)`));
    return cookie?.[1];
  };

  const getDeps = (req: Request): Deps => {
    const anon = flag(req, 'anon') === '1';
    const pd = Number(flag(req, 'postDay'));
    const postDay = Number.isInteger(pd) && pd >= 1 && pd <= 30 ? pd : Math.min(day, BUILT_DAYS);
    const postId = redditState.posts.find((p) => p.postData.day === postDay)?.id ?? 't3_fake_unmapped';
    if (anon) return depsFor(undefined, undefined, postId);
    // ?as=<name>: a second local player (two browsers = climber + invader)
    const as = flag(req, 'as');
    if (as && /^[A-Za-z0-9_-]{3,20}$/.test(as) && as !== DEV_NAME) return depsFor(`t2_dev_${as}`, as, postId);
    return depsFor(DEV_UID, DEV_NAME, postId);
  };

  const app = new Hono();
  // remember the flags in cookies so later page loads (and /api calls without a Referer) agree
  app.use('*', async (c, next) => {
    for (const k of ['anon', 'postDay', 'as']) {
      const q = new URL(c.req.url).searchParams.get(k);
      if (q !== null && getCookie(c, `dev_${k}`) !== q) setCookie(c, `dev_${k}`, q, { path: '/' });
    }
    await next();
  });
  app.route('/api', makeApi(getDeps));
  app.route('/internal', makeInternal(getDeps));

  // dev helpers
  app.get('/dev/state', (c) =>
    c.json({ day, seasonStart, posts: redditState.posts, comments: redditState.comments, realtime: realtime.sent.slice(-20), you: { uid: DEV_UID, name: DEV_NAME } })
  );
  app.get('/dev/rt', (c) => {
    const channel = c.req.query('channel') ?? '';
    return streamSSE(c, async (stream) => {
      const l = (ch: string, msg: unknown) => {
        if (ch === channel) void stream.writeSSE({ data: JSON.stringify(msg) });
      };
      realtime.listeners.add(l);
      stream.onAbort(() => void realtime.listeners.delete(l));
      while (!stream.aborted) await stream.sleep(15_000).then(() => stream.writeSSE({ event: 'ping', data: '' }));
    });
  });
  app.get('/', (c) => c.redirect('/splash.html'));
  app.use('*', serveStatic({ root: path.relative(process.cwd(), distClient) || '.' }));

  serve({ fetch: app.fetch, port: PORT }, (info) => {
    console.log(`dev server: http://localhost:${info.port}/splash.html   (static: ${distClient}${existsSync(distClient) ? '' : ' — MISSING, run `npm run build`'})`);
    console.log('flags: ?anon=1 (logged out) · ?postDay=N · DAY=N env sets "today"');
  });
};

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
