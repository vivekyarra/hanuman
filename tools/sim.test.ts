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
  COMBAT,
  heroMaxHp,
  VIEW_W,
  type SimState,
} from '../src/shared/sim/engine.ts';
import { makeRng, nextInt } from '../src/shared/sim/rng.ts';
import { dayFor, formatUnlock, unlockDate } from '../src/shared/story.ts';
import { LEVELS } from '../src/shared/levels/index.ts';
import type { InputEvent, Level, Tile } from '../src/shared/types.ts';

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

// ---------------------------------------------------------------- gada combat

const combatHash = (s: SimState) =>
  [
    hashState(s),
    s.defeated,
    s.gateOpen,
    s.bossHp,
    s.bossActive,
    s.bound,
    s.bindT,
    s.hp,
    s.inv,
    s.rage,
    s.combo,
    s.comboT,
    s.shots.map((q) => [q.x, q.y, q.vx, q.vy, q.t, q.kind, q.src].join(':')).join(';'),
    s.foes.map((f) => [f.hp, f.down, f.hit, f.kx, f.kv, f.st, f.t, f.x, f.face, f.mv, f.combo, f.ast, f.at].join(':')).join(';'),
  ].join('|');

/** A tiny flat arena: Hanuman starts at x=1 on the world floor. */
const arena = (tiles: Tile[], extra: Partial<Level> = {}): Level => ({
  day: 99,
  title: 'Test arena',
  width: 9,
  height: 40,
  theme: 'lanka',
  start: { x: 1, y: 0 },
  tiles: [...tiles, { k: 'goal', x: 0, y: 38, w: 9, h: 2 }],
  parTimeSec: 60,
  shakti: 'full',
  pre: [],
  post: [],
  ...extra,
});

/** Run `ticks` steps, collecting every event with its tick. */
const runEvents = (lvl: Level, inputs: InputEvent[], ticks: number) => {
  const c = compile(lvl);
  const s = initState(c);
  const feed = makeFeed({ inputs });
  const evs: [number, string][] = [];
  for (let i = 0; i < ticks && !s.done; i++) {
    step(c, s, feed);
    for (const e of s.ev) evs.push([s.tick - 1, e]);
  }
  return { s, evs, c };
};

test('combat: a gada smash damages, knocks back and bounces Hanuman', () => {
  const lvl = arena([{ k: 'enemy', x: 1.9, y: 0, type: 'rakshasa', hp: 2 }], { gada: true });
  const c = compile(lvl);
  const s = initState(c);
  const feed = makeFeed({ inputs: [[5, 1]] });
  let smashTick = -1;
  for (let i = 0; i < 60 && smashTick < 0; i++) {
    step(c, s, feed);
    if (s.ev.includes('smash')) smashTick = s.tick;
  }
  assert.ok(smashTick > 0, 'leaping into the rakshasa smashes it');
  const f = s.foes[0];
  assert.ok(f);
  assert.equal(f.hp, 1, 'one hit of damage');
  assert.equal(f.down, false);
  assert.ok(s.ev.includes('enemyHit'));
  assert.ok(f.kv > 0, 'knocked away from the blow (to the right)');
  assert.equal(s.vy, COMBAT.bounceVy, 'Hanuman rebounds upward');
  assert.ok(s.vx < 0, 'and slightly back');
  assert.equal(s.falls, 0);
  // the stagger window protects against a double hit from one contact
  for (let i = 0; i < 5; i++) step(c, s, feed);
  assert.equal(f.hp, 1);
});

test('combat: the second smash defeats a 2-hp rakshasa and counts it', () => {
  // mid-floor, away from the walls: keep leaping left into it
  const lvl = arena([{ k: 'enemy', x: 4.1, y: 0, type: 'rakshasa', hp: 2 }], { gada: true, start: { x: 5, y: 0 } });
  const inputs: InputEvent[] = Array.from({ length: 40 }, (_, i) => [5 + i * 8, 0] as InputEvent);
  const { s, evs } = runEvents(lvl, inputs, 330);
  assert.equal(evs.filter(([, e]) => e === 'smash').length, 2, JSON.stringify(evs.filter(([, e]) => e !== 'land')));
  assert.ok(evs.some(([, e]) => e === 'enemyDown'));
  assert.equal(s.foes[0]?.down, true);
  assert.equal(s.defeated, 1);
  assert.equal(s.falls, 0);
});

test('combat: no gada, no smash — touching a guard is still deadly', () => {
  for (const type of ['guard', 'rakshasa'] as const) {
    const lvl = arena([{ k: 'enemy', x: 1.9, y: 0, type, hp: 2 }]);
    const { s, evs } = runEvents(lvl, [[5, 1]], 60);
    assert.ok(!evs.some(([, e]) => e === 'smash'), `${type}: no smash without the gada`);
    assert.equal(s.falls, 1, `${type}: Hanuman falls`);
    assert.equal(s.foes[0]?.hp, 2, `${type}: unharmed`);
  }
});

test('combat: a foe that walks into a grounded Hanuman knocks him back (no smash)', () => {
  const lvl = arena([{ k: 'enemy', x: 3, y: 0, type: 'rakshasa', path: [3, 0.6], period: 120, hp: 1 }], { gada: true });
  const { s, evs } = runEvents(lvl, [], 80);
  assert.ok(evs.some(([, e]) => e === 'heroHit'), 'the rakshasa strikes');
  assert.ok(!evs.some(([, e]) => e === 'smash'));
  assert.equal(s.foes[0]?.hp, 1);
  assert.equal(s.falls, 0, 'a blow knocks back, it does not kill');
  assert.equal(s.maxHp, 4, 'a Lanka-days arena: 4 hit points');
  assert.ok(s.hp < s.maxHp, 'it costs a hit point');
});

test('combat: the goal stays shut until the boss falls; its defeat opens the gate', () => {
  const tiles: Tile[] = [
    { k: 'enemy', x: 6, y: 0, type: 'boss', path: [5, 7], hp: 1, name: 'Test' },
    { k: 'block', x: 0, y: 4.4, w: 9, h: 0.4, type: 'gate' },
  ];
  const lvl = arena(tiles, { gada: true });
  const c = compile(lvl);
  const s = initState(c);
  assert.equal(s.gateOpen, false);
  const gate = c.blocks[0];
  assert.ok(gate && gate.gate && !gate.brittle);
  assert.equal(blockSolid(s, gate), true);
  // with a goal right above the start, the run still cannot finish while the boss stands
  const blocked = simulate({ ...lvl, tiles: [...tiles, { k: 'goal', x: 0, y: 1.5, w: 3, h: 1 }] }, { inputs: [[5, 0], [80, 0], [160, 0]] }, 400);
  assert.equal(blocked.finished, false, 'the goal does not accept Hanuman before the boss falls');
  // the reference solution of a boss day defeats the boss and opens the gate
  for (const day of [23, 25, 29]) {
    const sol = solutions.find((q) => q.day === day);
    assert.ok(sol, `solution ${day}`);
    const lv = levelOf(day);
    const cc = compile(lv);
    const st = initState(cc);
    const feed = makeFeed({ inputs: sol.inputs });
    let openTick = -1;
    while (!st.done && st.tick < 100000) {
      step(cc, st, feed);
      if (st.ev.includes('gateOpen')) openTick = st.tick;
    }
    assert.ok(openTick > 0, `day ${day}: the gate opens`);
    assert.ok(st.done && openTick < st.finishTick, `day ${day}: finished after the boss fell`);
    const bi = cc.enemies.findIndex((e) => e.type === 'boss');
    assert.equal(st.bossHp, 0, `day ${day}: boss hp drained`);
    assert.equal(st.bossMaxHp, cc.enemies[bi]?.maxHp, `day ${day}: boss max hp`);
    assert.equal(st.bossActive, false, `day ${day}: fight over`);
    assert.equal(st.foes[bi]?.down, true);
    for (const b of cc.blocks) if (b.gate) assert.equal(blockSolid(st, b), false, `day ${day}: gate block gone`);
  }
});

test('combat: a boss parries outside its vulnerable window', () => {
  // the boss walks; leaping into it before its first attack is a block, not damage
  const lvl = arena([{ k: 'enemy', x: 2.2, y: 0, type: 'boss', path: [2.2, 2.2], hp: 3, duel: { walk: 200 } }], { gada: true });
  const { s, evs } = runEvents(lvl, [[5, 1]], 40);
  assert.ok(evs.some(([, e]) => e === 'block'), JSON.stringify(evs));
  assert.equal(s.foes[0]?.hp, 3);
  assert.equal(s.hp, s.maxHp - COMBAT.foeDmg, 'the parry stings');
});

test('combat determinism: boss days replay identically 1000 times and clone mid-fight', () => {
  for (const day of [23, 25, 29]) {
    const sol = solutions.find((q) => q.day === day);
    assert.ok(sol);
    const lvl = levelOf(day);
    const first = combatHash(simulate(lvl, { inputs: sol.inputs }).state);
    const n = day === 23 ? 1000 : 50;
    for (let i = 0; i < n; i++) assert.equal(combatHash(simulate(lvl, { inputs: sol.inputs }).state), first, `day ${day} run ${i}`);
    // clone at the first boss hit and continue both
    const c = compile(lvl);
    const feed = makeFeed({ inputs: sol.inputs });
    const a = initState(c);
    while (!a.done && !a.ev.includes('bossHit')) step(c, a, feed);
    assert.ok(!a.done, `day ${day}: reached a boss hit`);
    assert.equal(a.bossActive, true, `day ${day}: fight on at the first hit`);
    assert.ok(a.bossHp < a.bossMaxHp);
    const b = cloneState(a);
    b.foes[0]!.hp += 0; // independent copies
    assert.notEqual(a.foes, b.foes);
    while (!a.done && a.tick < 100000) step(c, a, feed);
    while (!b.done && b.tick < 100000) step(c, b, feed);
    assert.equal(combatHash(a), combatHash(b), `day ${day} clone`);
  }
});

test('the Brahmastra binds Hanuman on Day 26, and a tap made while bound fires when it loosens', () => {
  const sol = solutions.find((q) => q.day === 26);
  assert.ok(sol);
  const { evs } = runEvents(levelOf(26), sol.inputs, sol.finishTick + 2);
  assert.ok(evs.filter(([, e]) => e === 'bound').length >= 2, 'bound more than once');
  // a minimal binding level: tap during the bind, leap happens right when it ends
  const lvl = arena([], { gada: true, bind: { startY: -1, endY: 10, every: 30, warn: 10, hold: 40 } });
  const r = runEvents(lvl, [[40, 1]], 120);
  const bound = r.evs.find(([, e]) => e === 'bound');
  const unbound = r.evs.find(([, e]) => e === 'unbound');
  const leap = r.evs.find(([, e]) => e === 'leap');
  assert.ok(bound && unbound && leap, JSON.stringify(r.evs));
  assert.ok(bound[0] < 40 && unbound[0] > 40, 'tap lands inside the bind');
  assert.equal(leap[0], unbound[0], 'the buffered tap fires the moment the coils loosen');
});

test('vitality: 3 hit points on Days 18–22, 4 from Day 23, none before the gada', () => {
  for (const day of Object.keys(LEVELS).map(Number)) {
    const lvl = levelOf(day);
    const want = day < 18 ? 0 : day <= 22 ? 3 : 4;
    assert.equal(heroMaxHp(lvl), want, `day ${day}`);
    const s = initState(compile(lvl));
    assert.equal(s.hp, want);
    assert.equal(s.maxHp, want);
  }
});

test('vitality: three blows fell Hanuman; it counts as a fall and he rises whole at the shrine', () => {
  // a rakshasa pacing over the start keeps walking into him
  const lvl = arena([{ k: 'enemy', x: 0.6, y: 0, type: 'rakshasa', path: [0.6, 3], period: 90, hp: 9 }], { gada: true, day: 20 });
  const { s, evs } = runEvents(lvl, [], 900);
  const hits = evs.filter(([, e]) => e === 'heroHit');
  const felled = evs.find(([, e]) => e === 'heroFelled');
  assert.ok(felled, JSON.stringify(evs.filter(([, e]) => e !== 'land')));
  assert.ok(hits.length >= 3);
  // invulnerability: never two blows within 0.8 s
  for (let i = 1; i < hits.length; i++) assert.ok((hits[i]?.[0] ?? 0) - (hits[i - 1]?.[0] ?? 0) >= COMBAT.invTicks, 'i-frames between blows');
  const respawn = evs.find(([t, e]) => e === 'respawn' && t > felled[0]);
  assert.ok(respawn, 'he rises again');
  assert.ok(s.falls >= 1);
  // replay to the respawn and look at him there
  const c = compile(lvl);
  const st = initState(c);
  while (st.tick <= respawn[0]) step(c, st);
  assert.equal(st.hp, st.maxHp, 'whole again');
  assert.equal(st.felled, false);
});

test('vitality: a felled Hanuman gives the boss back half its wounds', () => {
  const lvl = arena([{ k: 'enemy', x: 4, y: 0, type: 'boss', path: [3, 5], hp: 8, duel: { walk: 20, windup: 30 } }], { gada: true });
  const c = compile(lvl);
  const s = initState(c);
  const f = s.foes[0]!;
  f.hp = 2; // wounded: 6 lost
  s.bossHp = 2;
  s.hp = 1;
  let felledAt = -1;
  for (let i = 0; i < 400 && felledAt < 0; i++) {
    step(c, s);
    if (s.ev.includes('heroFelled')) felledAt = s.tick;
  }
  assert.ok(felledAt > 0, 'the slam fells him');
  assert.equal(f.hp, 5, 'regains half of the 6 lost');
  assert.equal(s.bossHp, 5);
  assert.equal(s.falls, 1);
});

test('vitality: a shrine restores him', () => {
  const lvl = arena([{ k: 'shrine', x: 1, y: 0 }], { gada: true });
  const c = compile(lvl);
  const s = initState(c);
  s.hp = 1;
  let healed = false;
  for (let i = 0; i < 10; i++) {
    step(c, s);
    if (s.ev.includes('heal')) healed = true;
  }
  assert.ok(healed);
  assert.equal(s.hp, s.maxHp);
});

test('foes: a spear-thrower telegraphs, throws, and the spear wounds Hanuman', () => {
  const lvl = arena([{ k: 'enemy', x: 5.5, y: 0, type: 'rakshasa', hp: 1, atk: 'throw', rate: 100 }], { gada: true });
  const { s, evs } = runEvents(lvl, [], 300);
  const wind = evs.find(([, e]) => e === 'foeWindup');
  const thr = evs.find(([, e]) => e === 'throw');
  const hit = evs.find(([, e]) => e === 'shotHit');
  assert.ok(wind && thr && hit, JSON.stringify(evs));
  assert.ok(thr[0] - wind[0] >= 30, 'a readable wind-up before the throw');
  assert.ok(hit[0] > thr[0]);
  assert.ok(s.hp < s.maxHp);
  // a leap at the throw dodges it
  const dodge = runEvents(lvl, [[thr[0] + 1, 1]], thr[0] + 50);
  assert.ok(!dodge.evs.some(([t, e]) => e === 'shotHit' && t < thr[0] + 50), 'leaping clears the spear');
});

test('foes: a charger winds up and lunges along its ledge', () => {
  const lvl = arena([{ k: 'enemy', x: 2.8, y: 0, type: 'rakshasa', hp: 1, atk: 'charge' }], { gada: true });
  const { evs } = runEvents(lvl, [], 200);
  const wind = evs.find(([, e]) => e === 'foeWindup');
  const ch = evs.find(([, e]) => e === 'foeCharge');
  assert.ok(wind && ch && ch[0] > wind[0]);
  assert.ok(evs.some(([t, e]) => e === 'heroHit' && t >= ch[0]), 'the lunge reaches him');
});

test('rage: smashes chain into combos, fill the meter, and a full meter makes a shockwave smash', () => {
  // combo: a blow landed while the last one's chain is still warm counts x2 and fills rage faster
  {
    const c0 = compile(arena([{ k: 'enemy', x: 1.9, y: 0, type: 'rakshasa', hp: 3 }], { gada: true }));
    const s0 = initState(c0);
    const feed0 = makeFeed({ inputs: [[5, 1]] });
    s0.combo = 1;
    s0.comboT = COMBAT.comboTicks;
    s0.rage = 10;
    let combo = false;
    for (let i = 0; i < 60 && !combo; i++) {
      step(c0, s0, feed0);
      if (s0.ev.includes('combo')) combo = true;
    }
    assert.ok(combo, 'x2');
    assert.equal(s0.combo, 2);
    assert.equal(s0.rage, 10 + COMBAT.rageGain + COMBAT.comboGain);
    // the chain cools after 2 s
    for (let i = 0; i <= COMBAT.comboTicks; i++) step(c0, s0, feed0);
    assert.equal(s0.combo, 0);
  }
  // shockwave: a full meter doubles the blow and hits every foe within reach
  const tiles: Tile[] = [
    { k: 'enemy', x: 1.9, y: 0, type: 'rakshasa', hp: 4 },
    { k: 'enemy', x: 3.6, y: 0, type: 'rakshasa', hp: 4 },
    { k: 'enemy', x: 8, y: 0, type: 'rakshasa', hp: 4 },
  ];
  const c = compile(arena(tiles, { gada: true }));
  const s = initState(c);
  s.rage = COMBAT.rageMax;
  const feed = makeFeed({ inputs: [[5, 1]] });
  let shock = false;
  for (let i = 0; i < 60 && !shock; i++) {
    step(c, s, feed);
    if (s.ev.includes('rageSmash')) shock = true;
  }
  assert.ok(shock);
  assert.equal(s.foes[0]?.hp, 2, 'double damage');
  assert.equal(s.foes[1]?.hp, 4 - COMBAT.shockDmg, 'the shockwave reaches the neighbour');
  assert.equal(s.foes[2]?.hp, 4, 'but not the far one');
  assert.equal(s.rage, 0, 'the meter is spent');
});

test('bosses: every attack pattern telegraphs; enraged bosses wind up faster and combo', () => {
  const tiles: Tile[] = [{ k: 'enemy', x: 6, y: 0, type: 'boss', path: [4.5, 7.5], hp: 10, duel: { walk: 30, windup: 40, vuln: 60, moves: ['slam', 'sweep', 'throw', 'charge'], shot: 'trident' } }];
  const c = compile(arena(tiles, { gada: true }));
  const s = initState(c);
  s.inv = 1e9; // a spectator: watch the patterns without being felled
  const seen = new Set<string>();
  let sweep = false;
  for (let i = 0; i < 6000; i++) {
    step(c, s);
    if (s.ev.includes('bossWindup')) seen.add(c.level.tiles[0]?.k === 'enemy' ? (c.enemies[0]!.d.moves[s.foes[0]!.mv] ?? '') : '');
    if (s.strikes.some((k) => k.y1 !== undefined)) sweep = true;
  }
  assert.deepEqual([...seen].sort(), ['charge', 'slam', 'sweep', 'throw']);
  assert.ok(sweep, 'the sweep is a low band');
  // enraged (below half): wind-ups are 30% shorter and two attacks come before it tires
  const s2 = initState(c);
  s2.inv = 1e9;
  s2.foes[0]!.hp = 4;
  const ev: [number, string][] = [];
  for (let i = 0; i < 800; i++) {
    step(c, s2);
    for (const e of s2.ev) ev.push([s2.tick, e]);
  }
  const w = ev.filter(([, e]) => e === 'bossWindup');
  const tired = ev.find(([, e]) => e === 'bossTired');
  assert.ok(tired && w.length >= 2 && (w[1]?.[0] ?? 1e9) < tired[0], 'a second attack before it tires');
  const st = ev.find(([t, e]) => e === 'bossStrike' && t > (w[0]?.[0] ?? 0));
  assert.equal((st?.[0] ?? 0) - (w[0]?.[0] ?? 0), Math.round(40 * 0.7), 'faster wind-up');
});

test('combat determinism: hp, rage and thrown weapons survive a clone mid-flight', () => {
  for (const day of [23, 24, 25, 27, 29]) {
    const sol = solutions.find((q) => q.day === day);
    assert.ok(sol);
    const lvl = levelOf(day);
    const c = compile(lvl);
    const feed = makeFeed({ inputs: sol.inputs });
    const a = initState(c);
    while (!a.done && !a.shots.length) step(c, a, feed);
    assert.ok(!a.done && a.shots.length, `day ${day}: something is thrown`);
    const b = cloneState(a);
    assert.notEqual(a.shots, b.shots);
    assert.notEqual(a.shots[0], b.shots[0]);
    while (!a.done && a.tick < 100000) step(c, a, feed);
    while (!b.done && b.tick < 100000) step(c, b, feed);
    assert.equal(combatHash(a), combatHash(b), `day ${day} clone`);
  }
});
