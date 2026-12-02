// Determinism, solvability and robustness tests for the shared simulation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  cloneState,
  compile,
  hitbox,
  initState,
  makeFeed,
  simulate,
  step,
  blockSolid,
  VIEW_W,
  type SimState,
} from '../src/shared/sim/engine.ts';
import { makeRng, nextInt } from '../src/shared/sim/rng.ts';
import { dayFor, formatUnlock, unlockDate } from '../src/shared/story.ts';
import { LEVELS } from '../src/shared/levels/index.ts';
import type { InputEvent, Level } from '../src/shared/types.ts';

type Solution = { day: number; finishTick: number; ticks: number; falls: number; motes: number; inputs: InputEvent[] };

const solutions: Solution[] = readdirSync('src/shared/levels/solutions')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`src/shared/levels/solutions/${f}`, 'utf8')) as Solution)
  .filter((s) => LEVELS[s.day] !== undefined);

const levelOf = (day: number): Level => {
  const l = LEVELS[day];
  assert.ok(l, `level ${day} registered`);
  return l;
};

const hashState = (s: SimState) =>
  [s.tick, s.x, s.y, s.vx, s.vy, s.falls, s.moteCount, s.camY, s.rng.s, s.platT.join(','), s.strikes.length].join('|');

test('every registered level has a reference solution', () => {
  for (const day of Object.keys(LEVELS).map(Number)) {
    assert.ok(
      solutions.some((s) => s.day === day),
      `missing solution for day ${day}`
    );
  }
});

test('reference solutions replay exactly (solvable, 0 falls)', () => {
  for (const sol of solutions) {
    const r = simulate(levelOf(sol.day), { inputs: sol.inputs });
    assert.equal(r.finished, true, `day ${sol.day} finishes`);
    assert.equal(r.finishTick, sol.finishTick, `day ${sol.day} finishTick`);
    assert.equal(r.falls, sol.falls, `day ${sol.day} falls`);
    assert.equal(r.motes, sol.motes, `day ${sol.day} motes`);
    assert.equal(r.falls, 0, `day ${sol.day} reference is fall-free`);
  }
});

test('determinism: same inputs → identical end state, 1000 runs', () => {
  const sol = solutions.find((s) => s.day === 1);
  assert.ok(sol);
  const lvl = levelOf(1);
  const first = hashState(simulate(lvl, { inputs: sol.inputs }).state);
  for (let i = 0; i < 1000; i++) {
    assert.equal(hashState(simulate(lvl, { inputs: sol.inputs }).state), first);
  }
});

test('determinism: cloning mid-run and continuing gives the same result', () => {
  for (const sol of solutions) {
    const c = compile(levelOf(sol.day));
    const feed = makeFeed({ inputs: sol.inputs });
    const a = initState(c);
    for (let i = 0; i < Math.floor(sol.finishTick / 2); i++) step(c, a, feed);
    const b = cloneState(a);
    while (!a.done && a.tick < 100000) step(c, a, feed);
    while (!b.done && b.tick < 100000) step(c, b, feed);
    assert.equal(hashState(a), hashState(b), `day ${sol.day}`);
  }
});

test('tampered logs rarely reproduce the claimed result (aggregate)', () => {
  // A flipped tap can be a legitimate no-op (wall-leaps ignore the tapped side,
  // wide ledges forgive), so we only require that most edits change the outcome.
  // Anti-cheat itself is the server re-simulation: any accepted time IS what the
  // physics produced for that log.
  let same = 0;
  let total = 0;
  for (const sol of solutions) {
    const lvl = levelOf(sol.day);
    const rng = makeRng(sol.day * 77);
    for (let k = 0; k < 10; k++) {
      const inputs = sol.inputs.map((e) => [e[0], e[1]] as InputEvent);
      const e = inputs[nextInt(rng, inputs.length)];
      assert.ok(e);
      e[1] = e[1] === 0 ? 1 : 0;
      const r = simulate(lvl, { inputs });
      total++;
      if (r.finished && r.finishTick === sol.finishTick && r.falls === sol.falls) same++;
    }
  }
  assert.ok(same <= total / 3, `${same}/${total} tampered logs matched`);
});

test('fuzz: random taps never crash, never escape the level, stay deterministic', () => {
  const days = Object.keys(LEVELS).map(Number);
  for (const day of days) {
    const lvl = levelOf(day);
    const c = compile(lvl);
    for (let seed = 1; seed <= 12; seed++) {
      const rng = makeRng(seed * 1000 + day);
      const inputs: InputEvent[] = [];
      let t = 5;
      for (let i = 0; i < 300; i++) {
        t += 4 + nextInt(rng, 40);
        inputs.push([t, nextInt(rng, 2) === 0 ? 0 : 1]);
      }
      const feed = makeFeed({ inputs });
      const s = initState(c);
      while (!s.done && s.tick < t + 120) {
        step(c, s, feed);
        assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y), `finite pos day ${day}`);
        const hb = hitbox(s);
        assert.ok(hb.x0 >= -1e-6 && hb.x1 <= VIEW_W + 1e-6, `inside walls day ${day} tick ${s.tick}`);
        if (s.dead === 0) {
          for (const b of c.blocks) {
            if (!blockSolid(s, b) || (b.brittle && s.power === 'grow')) continue;
            const inside = hb.x0 > b.x + 0.05 && hb.x1 < b.x + b.w - 0.05 && hb.y0 > b.y + 0.05 && hb.y1 < b.y + b.h - 0.05;
            assert.ok(!inside, `not embedded in block day ${day} tick ${s.tick}`);
          }
        }
      }
      const again = simulate(lvl, { inputs }, s.tick);
      assert.equal(again.state.tick, s.tick);
      assert.equal(hashState(again.state), hashState(s), `fuzz determinism day ${day} seed ${seed}`);
    }
  }
});

test('input log edge cases are safe', () => {
  const lvl = levelOf(1);
  assert.equal(simulate(lvl, { inputs: [] }).finished, false);
  // unsorted and duplicate ticks are tolerated (sorted, last write wins)
  const r = simulate(lvl, { inputs: [[50, 1], [10, 0], [10, 1]] });
  assert.equal(r.finished, false);
  // a huge log is capped and terminates quickly
  const big: InputEvent[] = Array.from({ length: 20000 }, (_, i) => [i * 3, (i % 2) as 0 | 1]);
  const t0 = Date.now();
  simulate(lvl, { inputs: big });
  assert.ok(Date.now() - t0 < 5000);
});

test('ambush traps strike when the climber approaches', () => {
  const sol = solutions.find((s) => s.day === 1);
  assert.ok(sol);
  const lvl = levelOf(1);
  // a trap on top of the route: the reference run must now see a strike
  const r = simulate(lvl, { inputs: sol.inputs, ambush: [{ y: 30, x: 4.5, by: 'tester' }] });
  assert.ok(r.state.ambFired[0], 'ambush fired');
});

test('day unlock math (UTC boundaries)', () => {
  const start = '2026-12-02';
  assert.equal(dayFor(Date.UTC(2026, 11, 1, 23, 59), start), 1);
  assert.equal(dayFor(Date.UTC(2026, 11, 2, 0, 1), start), 1);
  assert.equal(dayFor(Date.UTC(2026, 11, 2, 23, 59, 59), start), 1);
  assert.equal(dayFor(Date.UTC(2026, 11, 3, 0, 0, 1), start), 2);
  // judging day Dec 9 (IST morning = still Dec 8/9 UTC)
  assert.equal(dayFor(Date.UTC(2026, 11, 9, 2, 0), start), 8);
  assert.equal(dayFor(Date.UTC(2027, 2, 1), start), 30);
  assert.equal(formatUnlock(12, start), 'Dec 13');
  assert.equal(unlockDate(1, start), Date.UTC(2026, 11, 2));
  assert.equal(dayFor(Date.UTC(2026, 11, 2), 'garbage'), 1);
});
