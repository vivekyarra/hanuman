import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ticksToMs } from '../../shared/sim/engine';
import { World } from './fakes';
import { buildInit } from './init';
import { isPracticeBody, practiceBests, practiceKey, submitPractice, type PracticeOk, type PracticeResponse } from './practice';
import { submitRun } from './submit';
import { DAY1_NOON, fakeReq, fakeSim, loadSolution, type Fake } from './testkit';
import { K } from './util';

const okOf = (r: PracticeResponse): PracticeOk => {
  if (!r.ok) throw new Error(r.reason);
  return r;
};
const practise = (w: World, uid: string, day: number, f: Fake, extra: Record<string, unknown> = {}) =>
  submitPractice(w.as(uid, { sim: fakeSim(f) }), fakeReq(day, f, { practice: true, ...extra }));

test('practice body detection', () => {
  assert.equal(isPracticeBody({ practice: true }), true);
  assert.equal(isPracticeBody({ practice: 'true' }), false);
  assert.equal(isPracticeBody({ day: 1 }), false);
  assert.equal(isPracticeBody(null), false);
});

test('real engine: a practice run of a future chapter is verified and kept as a personal best only', async () => {
  // the season's Day 1: Day 19 is weeks away, but it can be practised
  const w = new World(DAY1_NOON);
  const sol = loadSolution(19);
  const body = { day: 19, inputs: sol.inputs, claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes, practice: true };
  const r = okOf(await submitPractice(w.as('t2_judge'), body));
  assert.equal(r.practice, true);
  assert.equal(r.day, 19);
  assert.equal(r.ms, ticksToMs(sol.ticks));
  assert.equal(r.newBest, true);
  assert.equal(r.bestMs, r.ms);
  // no daily board, Jai, players, fall map, run record or streak was touched
  assert.equal(await w.store.zCard(K.lb(19)), 0);
  assert.equal(await w.store.zCard(K.players(19)), 0);
  assert.equal(await w.store.get(K.jai(19)), undefined);
  assert.deepEqual(await w.store.hGetAll(K.falls(19)), {});
  assert.deepEqual(await w.store.hGetAll(K.best('t2_judge', 19)), {});
  assert.deepEqual(await w.store.hGetAll(K.profile('t2_judge')), {});
  assert.equal((await w.store.hGetAll(practiceKey('t2_judge', 19))).ms, String(r.ms));
  // the regular route still refuses the locked chapter
  const locked = await submitRun(w.as('t2_judge'), { ...body, practice: undefined });
  assert.equal(locked.ok, false);
});

test('practice keeps the best and reports it', async () => {
  const w = new World(DAY1_NOON);
  const a = okOf(await practise(w, 't2_a', 3, { ticks: 3000, falls: 1 }));
  assert.equal(a.newBest, true);
  const slower = okOf(await practise(w, 't2_a', 3, { ticks: 3600 }));
  assert.equal(slower.newBest, false);
  assert.equal(slower.bestMs, a.ms);
  const faster = okOf(await practise(w, 't2_a', 3, { ticks: 2400 }));
  assert.equal(faster.newBest, true);
  assert.equal(faster.bestMs, ticksToMs(2400));
  const all = await practiceBests(w.as('t2_a'));
  assert.equal(all.bests[3]?.ms, ticksToMs(2400));
  assert.equal(Object.keys(all.bests).length, 1);
  // another player sees only their own
  assert.deepEqual((await practiceBests(w.as('t2_b'))).bests, {});
  assert.deepEqual((await practiceBests(w.as(undefined))).bests, {});
});

test('practice of today’s chapter leaves the daily board and streak alone', async () => {
  const w = new World(DAY1_NOON);
  okOf(await practise(w, 't2_a', 1, { ticks: 1500 }));
  assert.equal(await w.store.zCard(K.lb(1)), 0);
  const init = await buildInit(w.as('t2_a'));
  assert.equal(init.streak, 0);
  assert.equal(init.climbed, null);
  assert.deepEqual(init.myBests, {});
});

test('practice best counts an earlier official run on the same chapter', async () => {
  const w = new World(DAY1_NOON);
  const official = await submitRun(w.as('t2_a', { sim: fakeSim({ ticks: 1400 }) }), fakeReq(1, { ticks: 1400 }));
  assert.equal(official.ok, true);
  const p = okOf(await practise(w, 't2_a', 1, { ticks: 2000 }));
  assert.equal(p.newBest, true); // first practice time
  assert.equal(p.bestMs, ticksToMs(1400));
});

test('practice refuses bad requests and solo-only rules', async () => {
  const w = new World(DAY1_NOON);
  assert.equal((await submitPractice(w.as(undefined), fakeReq(1, { ticks: 900 }, { practice: true }))).ok, false);
  assert.equal((await practise(w, 't2_a', 0, { ticks: 900 })).ok, false);
  assert.equal((await practise(w, 't2_a', 31, { ticks: 900 })).ok, false);
  assert.equal((await practise(w, 't2_a', 2, { ticks: 900 }, { strikes: [[100, 4]] })).ok, false);
  assert.equal((await practise(w, 't2_a', 2, { ticks: 900 }, { climbId: 'c1' })).ok, false);
  // a claim the re-simulation does not reproduce
  const bad = await submitPractice(w.as('t2_a', { sim: fakeSim({ ticks: 900 }) }), fakeReq(2, { ticks: 901 }, { practice: true }));
  assert.equal(bad.ok, false);
  assert.deepEqual(await w.store.hGetAll(practiceKey('t2_a', 2)), {});
});

test('practice re-simulates journeys of every kind (run, climb, dive, open-ground fight)', async () => {
  const w = new World(DAY1_NOON);
  for (const day of [6, 24, 27]) {
    const sol = loadSolution(day);
    const body = { day, inputs: sol.inputs, claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes, practice: true };
    const r = okOf(await submitPractice(w.as('t2_journey'), body));
    assert.equal(r.ms, ticksToMs(sol.ticks), `day ${day}`);
  }
});
