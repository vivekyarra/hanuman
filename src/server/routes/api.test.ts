import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../core/fakes';
import { DAY1_NOON, loadSolution } from '../core/testkit';
import { makeApi } from './api';

const sol = loadSolution(1);
const setup = () => {
  const w = new World(DAY1_NOON);
  const api = makeApi((req) => {
    const u = req.headers.get('x-user') ?? undefined;
    return w.as(u, { name: u ? `name_${u}` : undefined });
  });
  const call = async (method: string, path: string, user?: string, body?: unknown) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (user) headers['x-user'] = user;
    const res = await api.request(path, { method, headers, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
    return { status: res.status, json: await res.json() };
  };
  return { w, call };
};
const run = { day: 1, inputs: sol.inputs, claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes };

test('init works logged out and logged in', async () => {
  const { call } = setup();
  const anon = await call('GET', '/init');
  assert.equal(anon.status, 200);
  assert.equal(anon.json.user.loggedIn, false);
  const me = await call('GET', '/init', 'u1');
  assert.equal(me.json.user.name, 'name_u1');
  assert.equal(me.json.todayDay, 1);
});

test('submit -> leaderboard -> falls -> best -> init climbed', async () => {
  const { call } = setup();
  const anon = await call('POST', '/run/submit', undefined, run);
  assert.equal(anon.json.ok, false);
  const r = await call('POST', '/run/submit', 'u1', run);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.rank, 1);
  assert.equal(r.json.medal, 'gold');
  const dup = await call('POST', '/run/submit', 'u2', run);
  assert.equal(dup.json.of, 2);
  assert.equal(dup.json.rank, 2); // equal time: ties ordered by uid
  const lb = await call('GET', '/day/1/leaderboard', 'u2');
  assert.equal(lb.json.total, 2);
  assert.equal(lb.json.me.rank, 2);
  assert.equal(lb.json.top[0].name, 'name_u1');
  const falls = await call('GET', '/day/1/falls');
  assert.deepEqual(falls.json, { ok: true, day: 1, bucket: 2, buckets: [] });
  const best = await call('GET', '/day/1/best');
  assert.deepEqual(best.json.run.inputs, sol.inputs);
  assert.equal(best.json.run.name, 'name_u1');
  const init = await call('GET', '/init', 'u2');
  assert.deepEqual(init.json.climbed, { ms: r.json.ms, rank: 2, of: 2 });
  assert.equal(init.json.myBests['1'].medal, 'gold');
  assert.equal(init.json.streak, 1);
  assert.equal(init.json.today.players, 2);
  assert.equal(init.json.today.top.name, 'name_u1');
});

test('bad input is rejected without a crash', async () => {
  const { call } = setup();
  assert.equal((await call('POST', '/run/submit', 'u1', 'not json')).json.ok, false);
  assert.equal((await call('POST', '/run/submit', 'u1', { day: 1 })).json.ok, false);
  assert.equal((await call('GET', '/day/abc/leaderboard')).status, 400);
  assert.equal((await call('GET', '/day/31/falls')).status, 400);
  assert.equal((await call('GET', '/day/0/best')).status, 400);
  assert.equal((await call('POST', '/presence', 'u1', { day: 'x' })).json.ok, false);
  assert.equal((await call('POST', '/climb/pos', 'u1', {})).json.ok, false);
  assert.equal((await call('POST', '/ambush', 'u1', null)).json.ok, false);
});

test('presence, subscribe, share', async () => {
  const { w, call } = setup();
  const p = await call('POST', '/presence', 'u1', { day: 1 });
  assert.deepEqual(p.json, { ok: true, liveNow: 1 });
  assert.equal((await call('POST', '/presence', undefined, { day: 1 })).json.liveNow, 1); // anon can read the count
  assert.equal((await call('POST', '/presence', 'u1', { day: 30 })).json.ok, false);

  assert.equal((await call('POST', '/subscribe', 'u1')).json.ok, true);
  assert.ok(w.reddit.subscribed.has('name_u1'));
  assert.equal((await call('GET', '/init', 'u1')).json.isSubscribed, true);
  assert.equal((await call('POST', '/subscribe')).json.ok, false);

  const shareBody = { day: 1, ms: 1, falls: 99, motes: 99, streak: 99, medal: 'bronze' };
  assert.equal((await call('POST', '/share', 'u1', shareBody)).json.ok, false); // nothing to share yet
  await call('POST', '/run/submit', 'u1', run);
  const s = await call('POST', '/share', 'u1', shareBody);
  assert.equal(s.json.ok, true);
  const c = w.reddit.comments.find((x) => x.runAs === 'USER');
  assert.ok(c);
  // built from the verified result, not the client's numbers
  assert.equal(c.text, '🐒 Day 1 · The Fruit in the Sky — 0:43.20 🥇 · 0 falls · 15 motes · #HanumanLeap');
  assert.equal(c.postId, 't3_post1');
  w.reddit.failComments = true;
  const failed = await call('POST', '/share', 'u1', shareBody);
  assert.equal(failed.json.ok, false);
  assert.match(failed.json.reason, /Could not post/);
});

test('invasion + ambush through the HTTP layer', async () => {
  const { call } = setup();
  const start = await call('POST', '/climb/start', 'c', { day: 1 });
  assert.equal(start.json.ok, true);
  const open = await call('GET', '/day/1/open-climbs', 'i');
  assert.equal(open.json.climbs.length, 1);
  assert.equal((await call('GET', '/day/1/open-climbs', 'c')).json.climbs.length, 0);
  const init = await call('GET', '/init', 'i');
  assert.equal(init.json.openClimbs[0].climbId, start.json.climbId);
  const join = await call('POST', `/climb/${start.json.climbId}/join`, 'i');
  assert.equal(join.json.ok, true);
  assert.equal((await call('POST', '/climb/strike', 'i', { climbId: start.json.climbId, x: 4 })).json.ok, true);
  assert.equal((await call('POST', '/climb/pos', 'c', { climbId: start.json.climbId, x: 1, y: 2, tick: 3, falls: 0 })).json.ok, true);
  const amb = await call('POST', '/ambush', 'i', { day: 1, traps: [{ x: 4, y: 30 }] });
  assert.equal(typeof amb.json.ok, 'boolean');
});

test('practice submit goes through the same route but never ranks', async () => {
  const { call } = setup();
  const p = await call('POST', '/run/submit', 'u1', { ...run, practice: true });
  assert.equal(p.json.ok, true);
  assert.equal(p.json.practice, true);
  assert.equal(p.json.rank, undefined);
  const lb = await call('GET', '/day/1/leaderboard', 'u1');
  assert.equal(lb.json.total, 0);
  const bests = await call('GET', '/practice/bests', 'u1');
  assert.equal(bests.json.ok, true);
  assert.equal(bests.json.bests[1].ms, p.json.ms);
  const anon = await call('GET', '/practice/bests');
  assert.deepEqual(anon.json.bests, {});
});
