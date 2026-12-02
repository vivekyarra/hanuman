import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESENCE_WINDOW_MS, dayStats, ping, presenceCount } from './board';
import { World } from './fakes';
import { DAY1_NOON } from './testkit';
import { K } from './util';

test('presence: counts pings from the last 60 s, prunes older ones', async () => {
  const w = new World(DAY1_NOON);
  const d = (u: string) => w.as(u);
  assert.equal(await ping(d('t2_a'), 1, 't2_a'), 1);
  assert.equal(await ping(d('t2_a'), 1, 't2_a'), 1); // repeat pings do not double count
  w.advance(20_000);
  assert.equal(await ping(d('t2_b'), 1, 't2_b'), 2);
  w.advance(30_000); // a: 50 s ago, b: 30 s ago
  assert.equal(await presenceCount(d('t2_x'), 1), 2);
  w.advance(11_000); // a is 61 s old, b 41 s
  assert.equal(await presenceCount(d('t2_x'), 1), 1);
  assert.equal(await w.store.zCard(K.live(1)), 1); // pruned
  w.advance(PRESENCE_WINDOW_MS);
  assert.equal(await presenceCount(d('t2_x'), 1), 0);
  assert.equal(await presenceCount(d('t2_x'), 2), 0); // days are independent
});

test('presence: exactly 60 s old is still live; counts feed dayStats', async () => {
  const w = new World(DAY1_NOON);
  await ping(w.as('t2_a'), 1, 't2_a');
  w.advance(PRESENCE_WINDOW_MS);
  assert.equal((await dayStats(w.as('t2_x'), 1)).liveNow, 1);
  w.advance(1);
  assert.equal((await dayStats(w.as('t2_x'), 1)).liveNow, 0);
});

test('dayStats on an empty day', async () => {
  const w = new World(DAY1_NOON);
  const s = await dayStats(w.as('t2_x'), 1);
  assert.deepEqual(s, { day: 1, players: 0, jai: 0, jaiTarget: 500, jaiPct: 0, liveNow: 0 });
});
