import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../shared/levels/index';
import { compile, shrineMarks } from '../../shared/sim/engine';
import { World } from './fakes';
import { setAmbush, trapsForPlay } from './traps';
import { DAY1_NOON, DAY_MS } from './testkit';
import { K } from './util';

const level = LEVELS[1]!;
// journeys: a trap's y is its distance along the way, as are the shrines it keeps clear of
const shrines = shrineMarks(compile(level));
/** a y that is at least 3.5 from every shrine */
const safeY = (from: number) => {
  for (let y = from; y < level.height - 4; y += 0.5) if (shrines.every((s) => Math.abs(s - y) > 3)) return y;
  throw new Error('no safe y');
};

test('ambush: valid traps are stored, replaced per user, max 3', async () => {
  const w = new World(DAY1_NOON);
  const y = safeY(7);
  const me = () => w.as('t2_a', { name: 'rahul' });
  const r = await setAmbush(me(), { day: 1, traps: [{ x: 1, y }, { x: 4.5, y: y + 0.004 }, { x: 8, y }] });
  assert.equal(r.ok, true);
  const stored = JSON.parse((await w.store.hGet(K.traps(1), 't2_a')) ?? '[]');
  assert.equal(stored.length, 3);
  assert.equal(stored[1].by, 'rahul');
  assert.equal(stored[1].y, Math.round((y + 0.004) * 100) / 100);
  assert.equal((await setAmbush(me(), { day: 1, traps: [{ x: 1, y }, { x: 2, y }, { x: 3, y }, { x: 4, y }] })).ok, false);
  assert.equal((await setAmbush(me(), { day: 1, traps: [{ x: 6, y }] })).ok, true); // replaces
  assert.equal(JSON.parse((await w.store.hGet(K.traps(1), 't2_a')) ?? '[]').length, 1);
});

test('ambush: rejects out-of-range, near-shrine, off-lane, bad input, anonymous, locked day', async () => {
  const w = new World(DAY1_NOON);
  const y = safeY(7);
  const a = w.as('t2_a');
  const bad = async (traps: unknown, day: unknown = 1) => (await setAmbush(a, { day, traps })).ok;
  assert.equal(await bad([{ x: 4, y: 5.9 }]), false); // below 6
  assert.equal(await bad([{ x: 4, y: level.height - 3.9 }]), false); // within 4 of the top
  assert.equal(await bad([{ x: 4, y: level.height - 4 }]), shrines.every((s) => Math.abs(s - (level.height - 4)) > 3));
  assert.equal(await bad([{ x: 0.7, y }]), false);
  assert.equal(await bad([{ x: 8.3, y }]), false);
  assert.equal(await bad([{ x: 0.75, y }]), true);
  assert.equal(await bad([{ x: 8.25, y }]), true);
  for (const s of shrines) {
    if (s >= 6 && s <= level.height - 4) {
      assert.equal(await bad([{ x: 4, y: s }]), false, `on shrine ${s}`);
      assert.equal(await bad([{ x: 4, y: s + 2.9 }]), false, `near shrine ${s}`);
    }
  }
  assert.equal(await bad([]), false);
  assert.equal(await bad([{ x: 'a', y }]), false);
  assert.equal(await bad([{ x: NaN, y }]), false);
  assert.equal(await bad([{ x: 4, y }], 30), false); // unbuilt
  assert.equal(await bad([{ x: 4, y }], 'x'), false);
  assert.equal((await setAmbush(w.as(undefined), { day: 1, traps: [{ x: 4, y }] })).ok, false);
  assert.equal((await setAmbush(a, 'garbage')).ok, false);
});

test('ambush list for play: deterministic, max 12, excludes own, sorted by height', async () => {
  const w = new World(DAY1_NOON + 3 * DAY_MS);
  const y = safeY(7);
  const ys = [y, safeY(y + 4), safeY(y + 8)];
  for (let i = 0; i < 6; i++) {
    const r = await setAmbush(w.as(`t2_u${i}`, { name: `n${i}` }), { day: 1, traps: ys.map((yy, j) => ({ x: 1 + i + j * 0.5, y: yy })) });
    assert.equal(r.ok, true);
  }
  const a = await trapsForPlay(w.as('t2_viewer'), 1);
  const b = await trapsForPlay(w.as('t2_viewer'), 1);
  assert.equal(a.length, 12);
  assert.deepEqual(a, b);
  for (let i = 1; i < a.length; i++) assert.ok(a[i - 1]!.y <= a[i]!.y);
  const mine = await trapsForPlay(w.as('t2_u0', { name: 'n0' }), 1);
  assert.ok(mine.every((t) => t.by !== 'n0'));
  assert.equal(mine.length, 12);
  // the first 12 by uid order are u0,u1,u2,u3 -> viewers never see u4/u5's traps
  assert.ok(a.every((t) => ['n0', 'n1', 'n2', 'n3'].includes(t.by)));
});
