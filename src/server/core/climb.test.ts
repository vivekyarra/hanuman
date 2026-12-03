import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from './fakes';
import { CLIMB_TTL_S, climbPing, climbPos, climbStrike, joinClimb, loadClimb, openClimbs, recordedStrikes, startClimb } from './climb';
import { submitRun } from './submit';
import { DAY1_NOON, fakeReq, fakeSim } from './testkit';
import { K } from './util';

const start = async (w: World, uid: string, name: string, extra: Record<string, unknown> = {}) => {
  const r = await startClimb(w.as(uid, { name }), { day: 1, ...extra });
  if (!r.ok) throw new Error(r.reason);
  return r;
};

test('start: record with TTL, listed for others, hidden from the climber, max 5 newest first', async () => {
  const w = new World(DAY1_NOON);
  const ids: string[] = [];
  for (let i = 0; i < 7; i++) {
    ids.push((await start(w, `t2_c${i}`, `c${i}`)).climbId);
    w.advance(1000);
  }
  const rec = await loadClimb(w.as('t2_x'), ids[0]!);
  assert.equal(rec?.name, 'c0');
  assert.equal(await w.store.exists(K.climbing(1, ids[0]!)), 1);
  const open = await openClimbs(w.as('t2_x'), 1);
  assert.equal(open.length, 5);
  assert.deepEqual(open.map((o) => o.name), ['c6', 'c5', 'c4', 'c3', 'c2']);
  // not mine
  assert.ok(!(await openClimbs(w.as('t2_c6', { name: 'c6' }), 1)).some((o) => o.name === 'c6'));
  // expiry after 4 minutes
  w.advance(CLIMB_TTL_S * 1000);
  assert.equal((await openClimbs(w.as('t2_x'), 1)).length, 0);
  assert.equal(await w.store.exists(K.climbing(1, ids[0]!)), 0);
});

test('start: peace climbs are not listed; unplayable day and anonymous refused; channel name is realtime-safe', async () => {
  const w = new World(DAY1_NOON);
  const peaceful = await start(w, 't2_p', 'p', { peace: true });
  assert.match(peaceful.channel, /^climb_[A-Za-z0-9_]+$/);
  assert.equal((await openClimbs(w.as('t2_x'), 1)).length, 0);
  assert.equal((await joinClimb(w.as('t2_x'), peaceful.climbId)).ok, false);
  assert.equal((await startClimb(w.as(undefined), { day: 1 })).ok, false);
  assert.equal((await startClimb(w.as('t2_a'), { day: 30 })).ok, false);
  assert.equal((await startClimb(w.as('t2_a'), { day: 'x' })).ok, false);
  assert.equal(await w.store.get(K.peace('t2_p')), '1');
});

test('join: one invader per climb, not yourself, broadcasts join, hides it from the open list', async () => {
  const w = new World(DAY1_NOON);
  const c = await start(w, 't2_c', 'vivek');
  assert.equal((await joinClimb(w.as('t2_c', { name: 'vivek' }), c.climbId)).ok, false); // self
  assert.equal((await joinClimb(w.as(undefined), c.climbId)).ok, false);
  assert.equal((await joinClimb(w.as('t2_a'), 'd1_999')).ok, false);
  assert.equal((await joinClimb(w.as('t2_a'), '../etc')).ok, false);
  const j = await joinClimb(w.as('t2_a', { name: 'rahul' }), c.climbId);
  assert.deepEqual(j.ok && [j.climber, j.day, j.channel], ['vivek', 1, c.channel]);
  assert.deepEqual(w.realtime.sent.at(-1), { channel: c.channel, msg: { t: 'join', invader: 'rahul' } });
  assert.equal((await joinClimb(w.as('t2_b', { name: 'second' }), c.climbId)).ok, false);
  assert.equal((await openClimbs(w.as('t2_x'), 1)).length, 0);
  // concurrent joins: exactly one winner
  const c2 = await start(w, 't2_c2', 'other');
  const results = await Promise.all(['t2_j1', 't2_j2', 't2_j3'].map((u) => joinClimb(w.as(u, { name: u }), c2.climbId)));
  assert.equal(results.filter((r) => r.ok).length, 1);
});

test('join after 4 minutes is refused', async () => {
  const w = new World(DAY1_NOON);
  const c = await start(w, 't2_c', 'vivek');
  w.advance(CLIMB_TTL_S * 1000 + 1);
  assert.equal((await joinClimb(w.as('t2_a'), c.climbId)).ok, false);
});

test('pos: climber only, relayed only once an invader joined, done ends the climb', async () => {
  const w = new World(DAY1_NOON);
  const c = await start(w, 't2_c', 'vivek');
  const me = w.as('t2_c', { name: 'vivek' });
  const pos = { climbId: c.climbId, x: 4, y: 12.5, tick: 300, falls: 1 };
  assert.equal((await climbPos(me, pos)).ok, true);
  assert.equal(w.realtime.sent.length, 0); // nobody listening
  assert.equal((await climbPos(w.as('t2_other'), pos)).ok, false); // not the climber
  assert.equal((await climbPos(me, { ...pos, x: 'nope' })).ok, false);
  await joinClimb(w.as('t2_a', { name: 'rahul' }), c.climbId);
  w.realtime.sent.length = 0;
  await climbPos(me, pos);
  assert.deepEqual(w.realtime.sent, [{ channel: c.channel, msg: { t: 'pos', x: 4, y: 12.5, tick: 300, falls: 1 } }]);
  w.realtime.sent.length = 0;
  await climbPos(me, { ...pos, done: true });
  assert.deepEqual(w.realtime.sent.map((s) => s.msg.t), ['pos', 'end']);
  assert.equal((await loadClimb(me, c.climbId))?.ended, true);
  // strikes after the end are refused
  assert.equal((await climbStrike(w.as('t2_a'), { climbId: c.climbId, x: 3 })).ok, false);
});

test('strike: invader only, 1.5 s cooldown, relayed and recorded', async () => {
  const w = new World(DAY1_NOON);
  const c = await start(w, 't2_c', 'vivek');
  const inv = () => w.as('t2_a', { name: 'rahul' });
  assert.equal((await climbStrike(inv(), { climbId: c.climbId, x: 3 })).ok, false); // not joined yet
  await joinClimb(inv(), c.climbId);
  assert.equal((await climbStrike(w.as('t2_c', { name: 'vivek' }), { climbId: c.climbId, x: 3 })).ok, false); // climber cannot strike
  assert.equal((await climbStrike(w.as('t2_b'), { climbId: c.climbId, x: 3 })).ok, false); // stranger
  assert.equal((await climbStrike(inv(), { climbId: c.climbId, x: 12 })).ok, false); // off the level
  assert.equal((await climbStrike(inv(), { climbId: c.climbId, x: 3 })).ok, true);
  const s1 = w.realtime.sent.at(-1)?.msg;
  assert.deepEqual(s1, { t: 'strike', x: 3, invader: 'rahul', id: 1 });
  w.advance(1000);
  const early = await climbStrike(inv(), { climbId: c.climbId, x: 5 });
  assert.equal(early.ok, false);
  w.advance(499);
  assert.equal((await climbStrike(inv(), { climbId: c.climbId, x: 5 })).ok, false); // 1499 ms
  w.advance(1);
  assert.equal((await climbStrike(inv(), { climbId: c.climbId, x: 5 })).ok, true); // 1500 ms
  assert.equal(w.realtime.sent.filter((s) => s.msg.t === 'strike').length, 2);
  assert.deepEqual(await recordedStrikes(inv(), c.climbId), [3, 5]);
  // many fast clicks: only the first of each cooldown gets through
  let accepted = 0;
  for (let i = 0; i < 20; i++) {
    w.advance(100);
    if ((await climbStrike(inv(), { climbId: c.climbId, x: 4 })).ok) accepted++;
  }
  assert.equal(accepted, 1); // 2000 ms of clicking: only the click 1500 ms after the last strike passes
});

test('submit: strikes must be a subset of the recorded strikes of the climber\'s own climb', async () => {
  const w = new World(DAY1_NOON);
  const c = await start(w, 't2_c', 'vivek');
  const f = { ticks: 3000, falls: 1, motes: 2 };
  const me = () => w.as('t2_c', { name: 'vivek', sim: fakeSim(f) });
  const submit = (extra: Record<string, unknown>) => submitRun(me(), fakeReq(1, f, extra));
  assert.equal((await submit({ climbId: c.climbId, strikes: [[400, 4]] })).ok, false); // no invader yet
  await joinClimb(w.as('t2_a', { name: 'rahul' }), c.climbId);
  assert.equal((await submit({ climbId: c.climbId, strikes: [[400, 4]] })).ok, false); // nothing recorded
  await climbStrike(w.as('t2_a', { name: 'rahul' }), { climbId: c.climbId, x: 4 });
  assert.equal((await submit({ climbId: c.climbId, strikes: [[400, 4.5]] })).ok, false); // wrong x
  assert.equal((await submit({ climbId: c.climbId, strikes: [[400, 4], [500, 4]] })).ok, false); // too many
  assert.equal((await submit({ strikes: [[400, 4]] })).ok, false); // no climbId
  assert.equal((await submitRun(w.as('t2_thief', { sim: fakeSim(f) }), fakeReq(1, f, { climbId: c.climbId, strikes: [[400, 4]] }))).ok, false); // someone else's climb
  assert.equal((await submit({ climbId: c.climbId, strikes: [[400, 4.004]] })).ok, true); // within 0.01
});

test('ping: only the invader keeps the battle alive; relayed as a heartbeat', async () => {
  const w = new World(DAY1_NOON);
  const c = await start(w, 't2_climber', 'climber');
  assert.equal((await climbPing(w.as('t2_inv', { name: 'inv' }), { climbId: c.climbId })).ok, false); // not joined yet
  await joinClimb(w.as('t2_inv', { name: 'inv' }), c.climbId);
  const before = w.realtime.sent.length;
  assert.equal((await climbPing(w.as('t2_inv', { name: 'inv' }), { climbId: c.climbId })).ok, true);
  const last = w.realtime.sent[w.realtime.sent.length - 1];
  assert.equal(w.realtime.sent.length, before + 1);
  assert.deepEqual(last?.msg, { t: 'hb', invader: 'inv' });
  assert.equal((await climbPing(w.as('t2_other'), { climbId: c.climbId })).ok, false);
  assert.equal((await climbPing(w.as('t2_inv'), { nope: 1 })).ok, false);
});

test('day 6 speech choice: the gracious greeting earns +10 Jai, others nothing', async () => {
  const w = new World(Date.UTC(2026, 11, 15, 12));
  const f = { ticks: 3000, motes: 5 };
  const run = (uid: string, choice: number) => submitRun(w.as(uid, { sim: fakeSim(f) }), fakeReq(6, f, { choice }));
  const good = await run('t2_a', 1);
  const bad = await run('t2_b', 0);
  assert.ok(good.ok && bad.ok);
  if (good.ok && bad.ok) assert.equal(good.jaiAdded - bad.jaiAdded, 10);
});
