import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemStore } from './memstore';

test('strings: set/get/incrBy/nx/expiration', async () => {
  let t = 1000;
  const s = new MemStore(() => t);
  assert.equal(await s.get('a'), undefined);
  await s.set('a', '1');
  assert.equal(await s.get('a'), '1');
  assert.equal(await s.set('a', '2', { nx: true }), '');
  assert.equal(await s.get('a'), '1');
  assert.equal(await s.incrBy('n', 5), 5);
  assert.equal(await s.incrBy('n', -2), 3);
  await s.set('e', 'x', { expiration: new Date(t + 500) });
  assert.equal(await s.exists('e', 'a', 'nope'), 2);
  t += 501;
  assert.equal(await s.get('e'), undefined);
  await s.expire('a', 1);
  t += 999;
  assert.equal(await s.get('a'), '1');
  t += 2;
  assert.equal(await s.get('a'), undefined);
});

test('hashes', async () => {
  const s = new MemStore();
  assert.equal(await s.hSet('h', { a: '1', b: '2' }), 2);
  assert.equal(await s.hSet('h', { a: '9' }), 0);
  assert.equal(await s.hGet('h', 'a'), '9');
  assert.equal(await s.hIncrBy('h', 'c', 4), 4);
  assert.deepEqual(await s.hGetAll('h'), { a: '9', b: '2', c: '4' });
  assert.equal(await s.hDel('h', ['a', 'zz']), 1);
  assert.deepEqual(await s.hGetAll('nope'), {});
});

test('zset: ordering by score then member, rank, score, card', async () => {
  const s = new MemStore();
  await s.zAdd('z', { member: 'b', score: 2 }, { member: 'a', score: 2 }, { member: 'c', score: 1 }, { member: 'd', score: 3 });
  assert.deepEqual((await s.zRange('z', 0, -1, { by: 'rank' })).map((m) => m.member), ['c', 'a', 'b', 'd']);
  assert.equal(await s.zRank('z', 'c'), 0);
  assert.equal(await s.zRank('z', 'b'), 2);
  assert.equal(await s.zRank('z', 'x'), undefined);
  assert.equal(await s.zScore('z', 'd'), 3);
  assert.equal(await s.zCard('z'), 4);
  // update moves the member; add of an existing member returns 0 new
  assert.equal(await s.zAdd('z', { member: 'd', score: 0 }), 0);
  assert.deepEqual((await s.zRange('z', 0, 1, { by: 'rank' })).map((m) => m.member), ['d', 'c']);
  assert.equal(await s.zIncrBy('z', 'd', 5), 5);
  assert.equal(await s.zRank('z', 'd'), 3);
});

test('zset: reverse, limit, score ranges, negative indices', async () => {
  const s = new MemStore();
  for (let i = 1; i <= 10; i++) await s.zAdd('z', { member: `m${i}`, score: i * 10 });
  assert.deepEqual((await s.zRange('z', 0, 2, { by: 'rank', reverse: true })).map((m) => m.member), ['m10', 'm9', 'm8']);
  assert.deepEqual((await s.zRange('z', -2, -1, { by: 'rank' })).map((m) => m.member), ['m9', 'm10']);
  assert.deepEqual((await s.zRange('z', 25, 45, { by: 'score' })).map((m) => m.score), [30, 40]);
  assert.deepEqual((await s.zRange('z', '(30', '+inf', { by: 'score', limit: { offset: 1, count: 2 } })).map((m) => m.score), [50, 60]);
  assert.deepEqual((await s.zRange('z', 45, 25, { by: 'score', reverse: true })).map((m) => m.score), [40, 30]);
  assert.deepEqual(await s.zRange('z', 5, 2, { by: 'rank' }), []);
  assert.deepEqual(await s.zRange('missing', 0, -1, { by: 'rank' }), []);
});

test('zset: removals', async () => {
  const s = new MemStore();
  for (let i = 0; i < 10; i++) await s.zAdd('z', { member: `m${i}`, score: i });
  assert.equal(await s.zRem('z', ['m0', 'nope']), 1);
  assert.equal(await s.zRemRangeByRank('z', 0, 1), 2); // m1, m2
  assert.equal(await s.zRemRangeByScore('z', 5, 7), 3);
  assert.deepEqual((await s.zRange('z', 0, -1, { by: 'rank' })).map((m) => m.member), ['m3', 'm4', 'm8', 'm9']);
  assert.equal(await s.zRemRangeByRank('z', 2, -1), 2);
  assert.equal(await s.zCard('z'), 2);
  assert.equal(await s.zRank('z', 'm4'), 1);
  await s.zRem('z', ['m3', 'm4']);
  assert.equal(await s.exists('z'), 0);
});

test('zset with many random members stays sorted', async () => {
  const s = new MemStore();
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff);
  for (let i = 0; i < 3000; i++) await s.zAdd('z', { member: `u${i % 1500}`, score: rnd() % 500 });
  const all = await s.zRange('z', 0, -1, { by: 'rank' });
  assert.equal(all.length, 1500);
  for (let i = 1; i < all.length; i++) {
    const a = all[i - 1]!;
    const b = all[i]!;
    assert.ok(a.score < b.score || (a.score === b.score && a.member < b.member));
  }
  for (const [i, m] of all.entries()) assert.equal(await s.zRank('z', m.member), i);
});
