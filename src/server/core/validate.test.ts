import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PHYS, ticksToMs } from '../../shared/sim/engine';
import { LEVELS } from '../../shared/levels/index';
import { parseSubmit, strikesWithinRecorded, verifyRun } from './validate';
import { loadSolution } from './testkit';
import type { InputEvent } from '../../shared/types';

const sol = loadSolution(1);
const level = LEVELS[1]!;
const flip = (d: 0 | 1): 0 | 1 => (d === 0 ? 1 : 0);
const good = () => ({ day: 1, inputs: sol.inputs.map((i): InputEvent => [i[0], i[1]]), claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes });

const check = (body: unknown) => {
  const p = parseSubmit(body);
  if (typeof p === 'string') return { ok: false as const, reason: p };
  return verifyRun(level, p);
};

test('the reference solution verifies', () => {
  const v = check(good());
  assert.equal(v.ok, true);
  if (v.ok) {
    assert.equal(v.result.finishTick, sol.finishTick);
    assert.equal(v.ms, ticksToMs(sol.ticks));
  }
});

test('rejects tampered claims', () => {
  assert.equal(check({ ...good(), claimedTick: sol.finishTick - 1 }).ok, false);
  assert.equal(check({ ...good(), claimedTick: sol.finishTick + 1 }).ok, false);
  assert.equal(check({ ...good(), falls: 1 }).ok, false);
  assert.equal(check({ ...good(), motes: sol.motes + 1 }).ok, false);
  assert.equal(check({ ...good(), motes: 0 }).ok, false);
});

test('rejects tampered logs', () => {
  const a = good();
  a.inputs[5] = [a.inputs[5]![0] + 7, a.inputs[5]![1]]; // changed tick
  assert.equal(check(a).ok, false);
  // an extra input is only acceptable if it provably does not change the verified outcome
  let rejected = 0;
  for (let i = 2; i < 40; i += 3) {
    const b = good();
    b.inputs.splice(i, 0, [b.inputs[i]![0] + 9, flip(b.inputs[i]![1])]);
    if (!check(b).ok) rejected++;
  }
  assert.ok(rejected > 5, `extra inputs should break most runs (rejected ${rejected})`);
  const c = good();
  c.inputs = c.inputs.slice(0, 20); // truncated: never finishes
  assert.equal(check(c).ok, false);
  const d = good();
  d.inputs[3] = [d.inputs[3]![0], flip(d.inputs[3]![1])]; // flipped direction
  assert.equal(check(d).ok, false);
});

test('rejects malformed logs', () => {
  const base = good();
  const reasons = (inputs: unknown) => {
    const p = parseSubmit({ ...base, inputs });
    return typeof p === 'string' ? p : 'ok';
  };
  assert.notEqual(reasons([[-1, 0], ...base.inputs]), 'ok'); // negative tick
  assert.notEqual(reasons([[1.5, 0]]), 'ok'); // fractional
  assert.notEqual(reasons([[5, 2]]), 'ok'); // bad dir
  assert.notEqual(reasons([[5, 0], [4, 1]]), 'ok'); // decreasing
  assert.notEqual(reasons([]), 'ok');
  assert.notEqual(reasons('x'), 'ok');
  assert.notEqual(reasons([[5]]), 'ok');
  assert.notEqual(reasons(Array.from({ length: PHYS.maxInputs + 1 }, (_, i) => [i, 0])), 'ok'); // over-long
  assert.equal(reasons(Array.from({ length: PHYS.maxInputs }, (_, i) => [i, 0])), 'ok'); // exactly at the cap
  assert.notEqual(reasons([[PHYS.maxTicks + 1, 0]]), 'ok');
  assert.equal(typeof parseSubmit(null), 'string');
  assert.equal(typeof parseSubmit({ ...base, claimedTick: -3 }), 'string');
  assert.equal(typeof parseSubmit({ ...base, falls: 1.2 }), 'string');
  assert.equal(typeof parseSubmit({ ...base, day: '1' }), 'string');
  assert.equal(typeof parseSubmit({ ...base, strikes: [[1, 99]] }), 'string');
  assert.equal(typeof parseSubmit({ ...base, ambush: [{ y: 1 }] }), 'string');
});

test('strike matching: subset within 0.01, one-to-one', () => {
  assert.equal(strikesWithinRecorded([], []), true);
  assert.equal(strikesWithinRecorded([[10, 3.004]], [3]), true);
  assert.equal(strikesWithinRecorded([[10, 3.2]], [3]), false);
  assert.equal(strikesWithinRecorded([[10, 3], [20, 3]], [3]), false);
  assert.equal(strikesWithinRecorded([[10, 3], [20, 3]], [3, 3.001]), true);
  assert.equal(strikesWithinRecorded([[10, 5]], []), false);
});
