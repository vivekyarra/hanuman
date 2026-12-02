import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_DAYS } from '../../shared/levels/index';
import { dayFor, jaiFor, jaiTarget, utcDayIndex } from '../../shared/story';
import { ticksToMs } from '../../shared/sim/engine';
import type { SubmitOk, SubmitResponse } from '../../shared/api';
import { World } from './fakes';
import { buildInit } from './init';
import { leaderboard } from './board';
import { submitRun } from './submit';
import { DAY1_NOON, DAY_MS, fakeReq, fakeSim, loadSolution, type Fake } from './testkit';
import { K } from './util';

const sol = loadSolution(1);
const realBody = () => ({ day: 1, inputs: sol.inputs, claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes });

const okOf = (r: SubmitResponse): SubmitOk => {
  assert.equal(r.ok, true, r.ok ? '' : r.reason);
  if (!r.ok) throw new Error(r.reason);
  return r;
};
/** submit a fake-simulated run for `uid` */
const play = (w: World, uid: string, day: number, f: Fake, extra: Record<string, unknown> = {}, name?: string) =>
  submitRun(w.as(uid, { sim: fakeSim(f), name }), fakeReq(day, f, extra));

test('real engine: reference solution is accepted and stored', async () => {
  const w = new World(DAY1_NOON);
  const r = okOf(await submitRun(w.as('t2_a', { name: 'arjun' }), realBody()));
  assert.equal(r.ms, ticksToMs(sol.ticks));
  assert.equal(r.falls, 0);
  assert.equal(r.motes, sol.motes);
  assert.equal(r.rank, 1);
  assert.equal(r.of, 1);
  assert.equal(r.newBest, true);
  assert.equal(r.streak, 1);
  assert.equal(r.jaiAdded, jaiFor(sol.motes, 0, false));
  assert.equal(r.top3[0]?.name, 'arjun');
  assert.equal(r.medal, 'gold'); // 24.3 s <= par 55 and no falls
  assert.deepEqual(r.neighbors, []);
});

test('real engine: unplayable days and logged-out users are refused', async () => {
  const w = new World(DAY1_NOON);
  const anon = await submitRun(w.as(undefined), realBody());
  assert.equal(anon.ok, false);
  // Day 30 is never built in the submission
  const far = await submitRun(w.as('t2_a'), { ...realBody(), day: 30 });
  assert.equal(far.ok, false);
  // before the season starts only Day 1 is open; day 2 (if built) is still locked
  const d2 = await submitRun(w.as('t2_a'), { ...realBody(), day: 2 });
  assert.equal(d2.ok, false);
  const nonsense = await submitRun(w.as('t2_a'), { ...realBody(), day: 0 });
  assert.equal(nonsense.ok, false);
  // nothing was stored
  assert.equal(await w.store.zCard(K.lb(1)), 0);
  // the same run is fine on Day 1
  okOf(await submitRun(w.as('t2_a'), realBody()));
});

test('real engine: tampered submissions leave no trace', async () => {
  const w = new World(DAY1_NOON);
  const bad = [
    { ...realBody(), claimedTick: sol.finishTick - 5 },
    { ...realBody(), falls: 3 },
    { ...realBody(), motes: 99 },
    { ...realBody(), inputs: sol.inputs.slice(0, 10) },
    { ...realBody(), inputs: [[-4, 0], ...sol.inputs] },
    { ...realBody(), inputs: Array.from({ length: 5001 }, (_, i) => [i, 0]) },
    { ...realBody(), strikes: [[100, 4]] }, // strikes without an invasion
    { ...realBody(), ambush: [{ y: 20, x: 4, by: 'ghost' }] }, // trap that does not exist
  ];
  for (const b of bad) assert.equal((await submitRun(w.as('t2_a'), b)).ok, false);
  assert.equal(await w.store.zCard(K.lb(1)), 0);
  assert.equal(await w.store.zCard(K.players(1)), 0);
  assert.equal(await w.store.get(K.jai(1)), undefined);
});

test('leaderboard: ordering, ties broken by falls, best-only, rank/percentile/neighbors', async () => {
  const w = new World(DAY1_NOON);
  // 21 players: u0 fastest. times 3000+10*i ticks; u5 and u6 share a time but differ in falls.
  for (let i = 0; i < 21; i++) {
    const ticks = 3000 + 10 * (i === 6 ? 5 : i);
    await play(w, `t2_u${i}`, 1, { ticks, falls: i === 6 ? 1 : 0 });
  }
  const lb = await leaderboard(w.as('t2_u10'), 1);
  assert.equal(lb.total, 21);
  assert.deepEqual(lb.top.map((e) => e.name).slice(0, 7), ['t2_u0', 't2_u1', 't2_u2', 't2_u3', 't2_u4', 't2_u5', 't2_u6']);
  assert.equal(lb.top.length, 10);
  assert.ok(lb.top.every((e, i) => e.rank === i + 1));
  assert.equal(lb.me?.rank, 11);
  assert.equal(lb.me?.me, true);
  assert.equal(lb.top[6]?.falls, 1); // the tied time with a fall ranks below the clean one

  // a slower replay does not replace the best; a faster one does
  const slower = okOf(await play(w, 't2_u0', 1, { ticks: 5000 }));
  assert.equal(slower.newBest, false);
  assert.equal(slower.bestMs, ticksToMs(3000));
  assert.equal(slower.rank, 1);
  const faster = okOf(await play(w, 't2_u20', 1, { ticks: 2000 }));
  assert.equal(faster.newBest, true);
  assert.equal(faster.rank, 1);
  assert.equal(faster.of, 21);
  assert.equal(faster.percentile, 100);
  assert.deepEqual(faster.top3.map((e) => e.name), ['t2_u20', 't2_u0', 't2_u1']);
  assert.deepEqual(faster.neighbors.map((e) => e.rank), [2, 3]);

  const mid = okOf(await play(w, 't2_u10', 1, { ticks: 3100, motes: 3 }));
  assert.equal(mid.newBest, false);
  assert.equal(mid.rank, 12); // rank of the best (3100 ticks) after u20 moved to the top
  assert.deepEqual(mid.neighbors.map((e) => e.rank), [10, 11, 13, 14]);
  assert.equal(mid.of, 21);
  assert.equal(mid.percentile, Math.round(((21 - 12) / 20) * 100));
  const last = okOf(await play(w, 't2_u19', 1, { ticks: 3190 }));
  assert.equal(last.rank, 21);
  assert.equal(last.percentile, 0);
  assert.deepEqual(last.neighbors.map((e) => e.rank), [19, 20]);
});

test('run records: top 20 kept, falls heat-map buckets, players unique', async () => {
  const w = new World(DAY1_NOON);
  for (let i = 0; i < 30; i++) await play(w, `t2_u${i}`, 1, { ticks: 4000 + i, falls: 1, fallYs: [i < 15 ? 3.9 : 41.2] });
  assert.equal(await w.store.zCard(K.runsTop(1)), 20);
  assert.equal(await w.store.zCard(K.players(1)), 30);
  await play(w, 't2_u0', 1, { ticks: 4000, falls: 1, fallYs: [3] });
  assert.equal(await w.store.zCard(K.players(1)), 30);
  const heat = await w.store.hGetAll(K.falls(1));
  assert.equal(heat['2'], '16'); // 3.9 and 3 -> bucket 2
  assert.equal(heat['40'], '15');
  // the stored #1 run is retrievable
  const { bestRun, fallsHeat } = await import('./board');
  const best = await bestRun(w.as('t2_x'), 1);
  assert.equal(best.ok && best.run?.name, 't2_u0');
  const falls = await fallsHeat(w.as('t2_x'), 1);
  assert.deepEqual(falls.buckets[0], [2, 16]);
  // old run keys of evicted runs are gone: 30 submissions, 20 kept, +1 replay that did not improve
  let live = 0;
  for (let i = 1; i <= 40; i++) if ((await w.store.get(K.run(`r${i}`))) !== undefined) live++;
  assert.equal(live, 20);
});

test('streak: consecutive UTC days, gap resets, same-day replays do not double count', async () => {
  const w = new World(DAY1_NOON);
  const dayNow = () => Math.min(dayFor(w.clock.t, '2026-12-02'), BUILT_DAYS);
  const run = (ticks = 3000) => play(w, 't2_s', dayNow(), { ticks });
  assert.equal(okOf(await run()).streak, 1);
  assert.equal(okOf(await run(2900)).streak, 1); // same-day replay
  w.advance(DAY_MS); // next UTC day
  assert.equal(okOf(await run()).streak, 2);
  w.advance(DAY_MS);
  assert.equal(okOf(await run()).streak, 3);
  const r = okOf(await run());
  assert.equal(r.bestStreak, 3);
  w.advance(2 * DAY_MS); // missed a day
  const after = okOf(await run());
  assert.equal(after.streak, 1);
  assert.equal(after.bestStreak, 3);
  // init reports a live streak, then 0 once it has lapsed
  assert.equal((await buildInit(w.as('t2_s'))).streak, 1);
  w.advance(DAY_MS); // yesterday still counts
  assert.equal((await buildInit(w.as('t2_s'))).streak, 1);
  w.advance(DAY_MS);
  const lapsed = await buildInit(w.as('t2_s'));
  assert.equal(lapsed.streak, 0);
  assert.equal(lapsed.bestStreak, 3);
});

test('streak: midnight boundary counts as a new day, an old chapter never counts', async () => {
  const w = new World(Date.UTC(2026, 11, 2, 23, 59, 30));
  assert.equal(okOf(await play(w, 't2_m', 1, { ticks: 3000 })).streak, 1);
  w.advance(60_000); // 00:00:30 on Dec 3
  assert.equal(utcDayIndex(w.clock.t), utcDayIndex(Date.UTC(2026, 11, 3)));
  const today = Math.min(dayFor(w.clock.t, '2026-12-02'), BUILT_DAYS);
  assert.equal(okOf(await play(w, 't2_m', today, { ticks: 3000 })).streak, 2);
  if (BUILT_DAYS >= 2) {
    // go back and play yesterday's chapter: it must not extend the streak
    w.advance(DAY_MS);
    const t2 = Math.min(dayFor(w.clock.t, '2026-12-02'), BUILT_DAYS);
    const old = await play(w, 't2_m', 1, { ticks: 2900 });
    assert.equal(okOf(old).streak, 2);
    assert.ok(t2 >= 2);
  }
});

test('totalChapters counts distinct days and drives the rank title', async () => {
  const w = new World(Date.UTC(2026, 11, 2 + 8, 12)); // enough days unlocked
  const days = Math.min(BUILT_DAYS, 7);
  let last: SubmitOk | undefined;
  for (let d = 1; d <= days; d++) last = okOf(await play(w, 't2_c', d, { ticks: 3000 }));
  await play(w, 't2_c', 1, { ticks: 2000 });
  const init = await buildInit(w.as('t2_c'));
  assert.equal(init.totalChapters, days);
  assert.equal(Object.keys(init.myBests).length, days);
  assert.equal(init.myBests[1]?.ms, ticksToMs(2000));
  assert.ok(last);
});

test('Jai: per-run amount, x2 when invaded, target scales, pct, per-user cap', async () => {
  const w = new World(DAY1_NOON);
  const a = okOf(await play(w, 't2_a', 1, { ticks: 3000, motes: 12, falls: 0 }));
  assert.equal(a.jaiAdded, 10 + 12 + 10);
  assert.equal(a.players, 1);
  assert.equal(a.jaiPct, Math.floor((32 / jaiTarget(1)) * 100));
  const b = okOf(await play(w, 't2_b', 1, { ticks: 3100, motes: 5, falls: 2 }));
  assert.equal(b.jaiAdded, 10 + 5);
  assert.equal(b.players, 2);
  assert.equal(await w.store.get(K.jai(1)), String(32 + 15));
  // the 6th run of the same user adds no Jai (anti-farming cap of 5)
  const added: number[] = [];
  for (let i = 0; i < 6; i++) added.push(okOf(await play(w, 't2_c', 1, { ticks: 3000 + i, motes: 1 })).jaiAdded);
  assert.deepEqual(added, [21, 21, 21, 21, 21, 0]);
});

test('armyRoars: latches once Jai >= target, comment posted once, golden tail is lazy', async () => {
  const w = new World(DAY1_NOON);
  await w.store.set(K.postDay(1), 't3_post1');
  let roarAt = -1;
  for (let i = 0; i < 40; i++) {
    const r = okOf(await play(w, `t2_p${i}`, 1, { ticks: 3000 + i, motes: 30 })); // 50 Jai each; target grows 25 per player
    if (r.armyRoars && roarAt < 0) roarAt = i;
    assert.equal(r.armyRoars, roarAt >= 0 && i >= roarAt);
  }
  assert.ok(roarAt >= 18 && roarAt <= 22, `roared at ${roarAt}`);
  assert.equal(await w.store.exists(K.roared(1)), 1);
  const banners = w.reddit.comments.filter((c) => c.text.includes('The army roars'));
  assert.equal(banners.length, 1);
  assert.equal(banners[0]?.runAs, 'APP');
  assert.equal(banners[0]?.postId, 't3_post1');
  // everyone who played that day (even before it roared) has the golden tail; strangers do not
  assert.equal((await buildInit(w.as('t2_p0'))).goldenTail, true);
  assert.equal((await buildInit(w.as('t2_p39'))).goldenTail, true);
  assert.equal((await buildInit(w.as('t2_stranger'))).goldenTail, false);
  // a late joiner who plays that same day also gets it
  await play(w, 't2_late', 1, { ticks: 3500 });
  assert.equal((await buildInit(w.as('t2_late'))).goldenTail, true);
});

test('Jai x2 when invaded, and invader Asura points', async () => {
  const w = new World(DAY1_NOON);
  const climber = w.as('t2_climber', { name: 'vivek', sim: fakeSim({ ticks: 3000, falls: 2, motes: 4, fallYs: [10, 12] }) });
  const { startClimb, joinClimb, climbStrike } = await import('./climb');
  const started = await startClimb(climber, { day: 1 });
  assert.equal(started.ok, true);
  if (!started.ok) return;
  const inv = w.as('t2_inv', { name: 'rahul' });
  assert.equal((await joinClimb(inv, started.climbId)).ok, true);
  assert.deepEqual((await climbStrike(inv, { climbId: started.climbId, x: 4.5 })).ok, true);
  const body = fakeReq(1, { ticks: 3000, falls: 2, motes: 4 }, { climbId: started.climbId, strikes: [[500, 4.5]] });
  const r = okOf(await submitRun(climber, body));
  assert.equal(r.jaiAdded, (10 + 4) * 2);
  assert.equal(await w.store.get(K.asura('t2_inv')), '20'); // 10 per fall
  const lb = await leaderboard(w.as('t2_x'), 1);
  assert.equal(lb.top[0]?.invaded, true);
});

test('asura points for ambushers: +5 per fall caused, capped at 50/day, none for self', async () => {
  const w = new World(DAY1_NOON);
  const { setAmbush } = await import('./traps');
  assert.equal((await setAmbush(w.as('t2_amb', { name: 'indra' }), { day: 1, traps: [{ x: 4, y: 20 }] })).ok, true);
  const init = await buildInit(w.as('t2_v'));
  assert.deepEqual(init.ambush, [{ x: 4, y: 20, by: 'indra' }]);
  assert.deepEqual((await buildInit(w.as('t2_amb', { name: 'indra' }))).ambush, []); // own traps are not shown
  const f: Fake = { ticks: 3000, falls: 1, ambushHits: [0], fallYs: [20] };
  okOf(await play(w, 't2_v', 1, f, { ambush: init.ambush }));
  assert.equal(await w.store.get(K.asura('t2_amb')), '5');
  for (let i = 0; i < 14; i++) okOf(await play(w, 't2_v', 1, f, { ambush: init.ambush }));
  assert.equal(await w.store.get(K.asura('t2_amb')), '50'); // daily cap
  w.advance(DAY_MS); // next day: cap resets
  okOf(await play(w, 't2_v', 1, f, { ambush: init.ambush }));
  assert.equal(await w.store.get(K.asura('t2_amb')), '55');
  assert.equal((await buildInit(w.as('t2_amb'))).asuraPoints, 55);
});

test('stress: 2000 users, concurrent batches, leaderboard stays consistent', async () => {
  const w = new World(DAY1_NOON);
  let seed = 12345;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const N = 2000;
  const users = Array.from({ length: N }, (_, i) => ({
    uid: `t2_s${String(i).padStart(4, '0')}`,
    ticks: 1500 + Math.floor(rnd() * 3000),
    falls: Math.floor(rnd() * 4),
    motes: Math.floor(rnd() * 20),
    fallY: Math.floor(rnd() * 100),
  }));
  let expectedJai = 0;
  const results = new Map<string, SubmitOk>();
  for (let i = 0; i < N; i += 50) {
    await Promise.all(
      users.slice(i, i + 50).map(async (u) => {
        w.advance(7); // the clock keeps ticking
        const f: Fake = { ticks: u.ticks, falls: u.falls, motes: u.motes, fallYs: Array.from({ length: u.falls }, () => u.fallY) };
        results.set(u.uid, okOf(await play(w, u.uid, 1, f)));
      })
    );
  }
  for (const u of users) expectedJai += jaiFor(u.motes, u.falls, false);
  assert.equal(await w.store.zCard(K.lb(1)), N);
  assert.equal(await w.store.zCard(K.players(1)), N);
  assert.equal(await w.store.get(K.jai(1)), String(expectedJai));
  // independent reference ordering: (ms*100+falls, uid)
  const ref = users
    .map((u) => ({ uid: u.uid, score: ticksToMs(u.ticks) * 100 + u.falls }))
    .sort((a, b) => a.score - b.score || (a.uid < b.uid ? -1 : 1));
  const all = await w.store.zRange(K.lb(1), 0, -1, { by: 'rank' });
  assert.deepEqual(all.map((m) => m.member), ref.map((r) => r.uid));
  for (let i = 0; i < N; i += 97) assert.equal(await w.store.zRank(K.lb(1), ref[i]!.uid), i);
  // final board endpoint agrees
  const lb = await leaderboard(w.as(ref[1500]!.uid), 1);
  assert.equal(lb.total, N);
  assert.deepEqual(lb.top.map((e) => e.name), ref.slice(0, 10).map((r) => r.uid));
  assert.equal(lb.me?.rank, 1501);
  // top-20 runs are exactly the 20 best
  const topRuns = await w.store.zRange(K.runsTop(1), 0, -1, { by: 'rank' });
  assert.equal(topRuns.length, 20);
  assert.deepEqual(topRuns.map((r) => r.score), ref.slice(0, 20).map((r) => r.score));
  // heat map sums to total falls
  const heat = await w.store.hGetAll(K.falls(1));
  const totalFalls = users.reduce((a, u) => a + u.falls, 0);
  assert.equal(Object.values(heat).reduce((a, n) => a + Number(n), 0), totalFalls);
  // every response was internally consistent for the moment it was produced
  for (const r of results.values()) {
    assert.ok(r.rank >= 1 && r.rank <= r.of && r.of <= N);
    assert.ok(r.percentile >= 0 && r.percentile <= 100);
    assert.ok(r.neighbors.length <= 4 && r.top3.length <= 3);
  }
});
