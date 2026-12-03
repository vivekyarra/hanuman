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
  ARENA,
  COMBAT,
  heroMaxHp,
  platActive,
  type Feed,
  VIEW_W,
  type SimState,
  RUN,
  DIVE,
  heroJ,
  journeyPoint,
  modeOf,
  decisionPoint,
} from '../src/shared/sim/engine.ts';
import { journey } from '../src/shared/levels/journey.ts';
import { solve } from './solver.ts';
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
        // inside the walls of the stretch he is in (a run, or a walk out, opens onto the next one)
        const g = c.segs[s.seg]!;
        const nx = c.segs[s.seg + 1];
        const wx1 = c.legacy ? VIEW_W : (g.k === 'run' || s.walkSeg) && nx ? nx.x1 : g.x1;
        assert.ok(hb.x0 >= (c.legacy ? 0 : g.x0) - 1e-6 && hb.x1 <= wx1 + 1e-6, `inside walls day ${day} tick ${s.tick}`);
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
    s.arena,
    s.arenaClear.join(','),
    s.exit,
    s.exitT,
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
  let thrown = 0;
  for (const day of [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 29]) {
    const sol = solutions.find((q) => q.day === day);
    assert.ok(sol);
    const lvl = levelOf(day);
    const c = compile(lvl);
    const feed = makeFeed({ inputs: sol.inputs });
    const a = initState(c);
    while (!a.done && !a.shots.length) step(c, a, feed);
    if (a.done) continue;
    thrown++;
    const b = cloneState(a);
    assert.notEqual(a.shots, b.shots);
    assert.notEqual(a.shots[0], b.shots[0]);
    while (!a.done && a.tick < 100000) step(c, a, feed);
    while (!b.done && b.tick < 100000) step(c, b, feed);
    assert.equal(combatHash(a), combatHash(b), `day ${day} clone`);
  }
  assert.ok(thrown >= 3, `weapons fly on ${thrown} days`);
});

// ---------------------------------------------------------------- arenas

/** One arena on the world floor's first step: floor 2.4, foes on it. */
const arenaLevel = (foes: Tile[], h = 4.5) => arena([{ k: 'arena', y: 2.4, h }, ...foes.map((f) => ({ ...f, y: 2.4 }) as Tile)], { gada: true });

/** Drive Hanuman with a policy: before each tick it may tap (0 left / 1 right). */
const drive = (lvl: Level, ticks: number, policy: (s: SimState) => 0 | 1 | null) => {
  const c = compile(lvl);
  const s = initState(c);
  const inputs: InputEvent[] = [];
  const feed: Feed = { inputs, strikes: [], ambush: [] };
  const evs: [number, string][] = [];
  for (let i = 0; i < ticks && !s.done; i++) {
    const d = policy(s);
    if (d !== null) inputs.push([s.tick, d]);
    step(c, s, feed);
    for (const e of s.ev) evs.push([s.tick - 1, e]);
  }
  return { c, s, evs, inputs };
};

test('arenas: a flat floor, a shut gate on the right, the stair down until the fight is won', () => {
  const c = compile(arenaLevel([{ k: 'enemy', x: 6, y: 0, type: 'rakshasa', hp: 1 }]));
  const a = c.arenas[0];
  assert.ok(a);
  assert.deepEqual(a.foes, [0]);
  const floor = c.plats.find((p) => p.part === 'floor');
  assert.ok(floor && floor.x === 0 && floor.w === VIEW_W && floor.y === 2.4);
  const s = initState(c);
  const gate = c.blocks[a.gate]!;
  assert.ok(gate.x + gate.w === VIEW_W && gate.y === 2.4 + 4.5);
  assert.equal(blockSolid(s, gate), true);
  assert.ok(a.stairs.length >= 1);
  for (const i of a.stairs) assert.equal(platActive(s, i), false, 'no stair while the fight is on');
  // a boss ground is taller and has more steps
  const cb = compile(arenaLevel([{ k: 'enemy', x: 6, y: 0, type: 'boss', hp: 2 }], 6.5));
  assert.ok(cb.arenas[0]!.boss && cb.arenas[0]!.stairs.length > a.stairs.length);
});

test('arenas: enter, fight on the ground with lunges, the gate opens, he walks out right, the climb resumes', () => {
  const lvl = arenaLevel([
    { k: 'enemy', x: 6.5, y: 0, type: 'rakshasa', hp: 2 },
    { k: 'enemy', x: 3.5, y: 0, type: 'rakshasa', hp: 1 },
  ]);
  const foes = compile(lvl).enemies;
  let tapped = false;
  let walkTaps = 0;
  const run = drive(lvl, 1500, (s) => {
    if (s.tick === 5) return 1; // leap up through the floor
    if (s.exit >= 0 && s.tick % 7 === 0) {
      walkTaps++;
      return 0; // taps while walking out are ignored
    }
    if (s.arena < 0 || !s.grounded || s.tick % 4 !== 0) return null;
    const live = foes.filter((e) => !s.foes[e.i]!.down);
    if (!live.length) return null;
    const near = live.reduce((b, e) => (Math.abs(s.foes[e.i]!.x - s.x) < Math.abs(s.foes[b.i]!.x - s.x) ? e : b));
    tapped = true;
    return s.foes[near.i]!.x < s.x ? 0 : 1;
  });
  const t = (e: string) => run.evs.find(([, x]) => x === e)?.[0] ?? -1;
  assert.ok(tapped);
  assert.ok(t('arenaEnter') > 0, 'stepped onto the fighting ground');
  assert.ok(t('lunge') > t('arenaEnter'), 'taps on the ground are lunges');
  assert.ok(t('arenaClear') > t('lunge'), 'both foes fall');
  assert.ok(run.evs.filter(([, e]) => e === 'enemyDown').length === 2);
  assert.ok(t('walkStart') - t('arenaClear') >= ARENA.beat - 1, 'a victory beat before the walk');
  assert.ok(t('walkEnd') > t('walkStart'));
  assert.ok(walkTaps > 0);
  const c = run.c;
  const s2 = initState(c);
  const feed = makeFeed({ inputs: run.inputs });
  let atEnd: SimState | null = null;
  let lungeApex = 0;
  let inLunge = false;
  for (let i = 0; i < 1500 && !s2.done; i++) {
    step(c, s2, feed);
    if (s2.ev.includes('lunge')) inLunge = true;
    if (inLunge && s2.y - 2.4 > lungeApex) lungeApex = s2.y - 2.4;
    if (s2.ev.includes('land') || s2.ev.includes('smash')) inLunge = false;
    if (s2.ev.includes('walkEnd')) atEnd = cloneState(s2);
  }
  assert.ok(lungeApex < 1.6, `a lunge stays low (apex ${lungeApex.toFixed(2)})`);
  assert.ok(atEnd);
  assert.ok(Math.abs(atEnd.y - 2.4) < 1e-6 && atEnd.x > VIEW_W - 0.5, 'walked to the right edge');
  assert.equal(blockSolid(atEnd, c.blocks[c.arenas[0]!.gate]!), false, 'the gate is open');
  for (const i of c.arenas[0]!.stairs) assert.equal(platActive(atEnd, i), true, 'the stair is up');
  // and after the walk a plain leap carries him up the stair (a full leap, not a lunge)
  const s3 = cloneState(atEnd);
  s3.inputIdx = 0;
  const f3: Feed = { inputs: [[s3.tick, 1]], strikes: [], ambush: [] };
  let top = 0;
  for (let i = 0; i < 90; i++) {
    step(c, s3, f3);
    top = Math.max(top, s3.y);
  }
  assert.ok(s3.grounded && s3.y > 2.4 + 2, `climbed onto the stair (y ${s3.y.toFixed(2)}, peak ${top.toFixed(2)})`);
});

test('arenas: the view is locked on the fighting ground; foes only meet him there', () => {
  const lvl = arenaLevel([{ k: 'enemy', x: 1.2, y: 0, type: 'rakshasa', hp: 1 }]);
  const c = compile(lvl);
  const s = initState(c);
  // leap straight up through the foe's floor: passing through it does not smash it
  const feed = makeFeed({ inputs: [[5, 0]] });
  let entered = -1;
  for (let i = 0; i < 60; i++) {
    step(c, s, feed);
    if (s.ev.includes('arenaEnter')) entered = s.tick;
    if (entered < 0) assert.equal(s.foes[0]!.hp, 1, 'untouched while he passes up through the floor');
  }
  assert.ok(entered > 0);
  for (let i = 0; i < 120; i++) step(c, s);
  assert.ok(Math.abs(s.camY - (2.4 - 16 * 0.28)) < 0.05, `camera settles on the arena (camY ${s.camY.toFixed(2)})`);
});

test('arena determinism: cloning at arena entry, mid-fight and mid-walk continues identically', () => {
  for (const day of [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 29]) {
    const sol = solutions.find((q) => q.day === day);
    assert.ok(sol);
    const lvl = levelOf(day);
    const c = compile(lvl);
    assert.ok(c.arenas.length >= 2, `day ${day}: arenas`);
    const feed = makeFeed({ inputs: sol.inputs });
    const a = initState(c);
    const clones: SimState[] = [];
    const want = ['arenaEnter', 'enemyHit', 'walkStart', 'bossHit'];
    while (!a.done && a.tick < 100000) {
      step(c, a, feed);
      const hit = want.find((e) => a.ev.includes(e as never));
      if (hit) clones.push(cloneState(a));
    }
    assert.ok(a.done && a.arenaClear.every(Boolean), `day ${day}: every arena won`);
    assert.ok(clones.length >= 3);
    const want0 = combatHash(a);
    for (const b of clones.filter((_, i) => i % 3 === 0)) {
      while (!b.done && b.tick < 100000) step(c, b, feed);
      assert.equal(combatHash(b), want0, `day ${day}: clone at tick`);
    }
  }
});

// ---------------------------------------------------------------- journeys

const journeyHash = (s: SimState) =>
  [combatHash(s), s.seg, s.camX, s.cpSeg, s.slide, s.boost, s.walking, s.walkTo, s.walkSeg, s.doomY, s.checkpoint.x, s.checkpoint.y].join('|');

/** A flat run of `len` wu from (0, 0), ending in the goal. */
const runLevel = (tiles: Tile[], len = 60, extra: Partial<Level> = {}): Level => ({
  ...arena([]),
  title: 'Test run',
  height: len,
  start: { x: 1, y: 0 },
  segments: [{ k: 'run', x0: 0, x1: len, y0: 0, y1: 7, j0: 0, j1: len }],
  tiles: [{ k: 'plat', x: 0, y: 0, w: len }, ...tiles, { k: 'goal', x: len - 3, y: 0, w: 3, h: 3 }],
  ...extra,
});

/** A short run off a cliff into a dive (y 20 → 0) onto a full-width landing, then a run to the goal. */
const diveLevel = (tiles: Tile[] = []): Level => ({
  ...arena([]),
  title: 'Test dive',
  height: 50,
  start: { x: 1, y: 20 },
  segments: [
    { k: 'run', x0: 0, x1: 10, y0: 20, y1: 27, j0: 0, j1: 10 },
    { k: 'dive', x0: 10, x1: 19, y0: 0, y1: 20, j0: 10, j1: 30 },
    { k: 'run', x0: 19, x1: 39, y0: 0, y1: 7, j0: 30, j1: 50 },
  ],
  tiles: [{ k: 'plat', x: 0, y: 20, w: 10 }, { k: 'plat', x: 10, y: 0, w: 29 }, ...tiles, { k: 'goal', x: 36, y: 0, w: 3, h: 3 }],
});

test('journey: a level without segments is one climb over its height (legacy rules)', () => {
  const c = compile(arena([]));
  assert.equal(c.legacy, true);
  assert.equal(c.segs.length, 1);
  assert.equal(c.segs[0]!.k, 'climb');
  assert.equal(c.segs[0]!.x1, VIEW_W);
  const j = compile(levelOf(24));
  assert.equal(j.legacy, false);
  assert.ok(new Set(j.segs.map((g) => g.k)).size >= 2);
});

test('run: he runs on his own; right jumps, right again in the air leaps high, once', () => {
  const { s, evs } = drive(runLevel([]), 60, () => null);
  assert.ok(s.x > 1 + RUN.v * 0.9, `ran to ${s.x}`);
  assert.equal(s.facing, 1);
  assert.ok(!evs.some((e) => e[1] === 'leap'));
  // jump, high leap, and a third tap does nothing in the air
  const taps = new Map<number, 0 | 1>([
    [20, 1],
    [32, 1],
    [40, 1],
  ]);
  const r = drive(runLevel([]), 80, (q) => taps.get(q.tick) ?? null);
  const kinds = r.evs.map((e) => e[1]);
  assert.equal(kinds.filter((k) => k === 'leap').length, 1);
  assert.equal(kinds.filter((k) => k === 'highLeap').length, 1);
  // the high leap goes higher than the plain jump
  let apex1 = 0;
  let apex2 = 0;
  drive(runLevel([]), 80, (q) => {
    apex1 = Math.max(apex1, q.y);
    return q.tick === 20 ? 1 : null;
  });
  drive(runLevel([]), 80, (q) => {
    apex2 = Math.max(apex2, q.y);
    return q.tick === 20 || q.tick === 32 ? 1 : null;
  });
  assert.ok(apex2 > apex1 + 1, `high leap ${apex2} > jump ${apex1}`);
});

test('run: left slides under a low branch (half height); standing, it kills; in the air left drops', () => {
  const branch: Tile = { k: 'hazard', x: 12, y: 0.62, w: 0.6, h: 2.8, type: 'thorn' };
  const stand = drive(runLevel([branch]), 200, () => null);
  assert.ok(stand.s.falls >= 1, 'standing runner meets the branch');
  // slide ~1 wu before it
  const t = Math.round(((12 - 1 - 0.6) / RUN.v) * 60);
  const slid = drive(runLevel([branch]), 200, (q) => (q.tick === t ? 0 : null));
  assert.equal(slid.s.falls, 0);
  assert.ok(slid.evs.some((e) => e[1] === 'slide'));
  const mid = drive(runLevel([]), t + 5, (q) => (q.tick === t ? 0 : null));
  assert.ok(mid.s.slide > 0);
  const full = hitbox(initState(compile(runLevel([]))));
  const half = hitbox(mid.s);
  assert.ok(Math.abs(half.y1 - half.y0 - (full.y1 - full.y0) * 0.5) < 1e-9);
  const drop = drive(runLevel([]), 32, (q) => (q.tick === 20 ? 1 : q.tick === 28 ? 0 : null));
  assert.ok(drop.evs.some((e) => e[1] === 'drop'));
});

test('run: a pit swallows him; he rises at the shrine and runs on', () => {
  const lvl = runLevel([]);
  lvl.tiles = [
    { k: 'plat', x: 0, y: 0, w: 14 },
    { k: 'plat', x: 16.4, y: 0, w: 43.6 },
    { k: 'shrine', x: 4, y: 0 },
    { k: 'goal', x: 57, y: 0, w: 3, h: 3 },
  ];
  const fell = drive(lvl, 400, () => null);
  assert.ok(fell.s.falls >= 1);
  assert.ok(fell.evs.some((e) => e[1] === 'respawn'));
  // a timely jump clears it
  const t = Math.round(((13.4 - 1) / RUN.v) * 60);
  const ok = drive(lvl, 900, (q) => (q.tick === t ? 1 : null));
  assert.equal(ok.s.falls, 0);
  assert.ok(ok.s.done, 'reached the goal');
});

test('dive: off the cliff he plunges (capped), taps steer, he lands and walks on into the next run', () => {
  const c = compile(diveLevel());
  let minVy = 0;
  const r = drive(diveLevel(), 900, (q) => {
    if (modeOf(c, q) === 'dive') minVy = Math.min(minVy, q.vy);
    if (modeOf(c, q) === 'dive' && !q.grounded && q.tick % 30 === 0) return q.tick % 60 === 0 ? 0 : 1;
    return null;
  });
  const kinds = r.evs.map((e) => e[1]);
  assert.ok(kinds.includes('steer'));
  assert.equal(kinds.filter((k) => k === 'segment').length, 2);
  assert.ok(kinds.indexOf('walkStart') > kinds.indexOf('steer'));
  assert.ok(r.s.done, 'reached the goal after the landing');
  assert.ok(minVy >= -DIVE.maxFall - 1e-9, `fall speed ${minVy}`);
  // a tap pushes him sideways
  const s = initState(c);
  const inputs: InputEvent[] = [];
  const feed: Feed = { inputs, strikes: [], ambush: [] };
  while (modeOf(c, s) !== 'dive') step(c, s, feed);
  for (let i = 0; i < 20; i++) step(c, s, feed);
  const x0 = s.x;
  inputs.push([s.tick, 0]);
  for (let i = 0; i < 30; i++) step(c, s, feed);
  assert.ok(s.x < x0 - 0.8, `steered left ${x0} → ${s.x}`);
});

test('journey: progress is journey distance; points map back into the world', () => {
  const c = compile(levelOf(27));
  for (const g of c.segs) {
    const p = journeyPoint(c, (g.j0 + g.j1) / 2);
    assert.equal(p.seg.i, g.i);
    assert.ok(p.x >= g.x0 - 1e-9 && p.x <= g.x1 + 1e-9);
  }
  const sol = solutions.find((q) => q.day === 27)!;
  const feed = makeFeed({ inputs: sol.inputs });
  const s = initState(c);
  let last = -1;
  let back = 0;
  while (!s.done && s.tick < 100000) {
    step(c, s, feed);
    const j = heroJ(c, s);
    if (s.dead === 0 && j < last - 6) back++;
    last = j;
  }
  assert.ok(s.done);
  assert.equal(back, 0, 'journey distance never jumps backward on a clean run');
});

test('journey determinism: every segment kind survives a clone mid-segment', () => {
  const seen = new Set<string>();
  for (const day of [1, 3, 6, 19, 24, 27, 30]) {
    const sol = solutions.find((q) => q.day === day)!;
    const c = compile(levelOf(day));
    const feed = makeFeed({ inputs: sol.inputs });
    const a = initState(c);
    const clones: SimState[] = [];
    let entered = -1;
    while (!a.done && a.tick < 100000) {
      step(c, a, feed);
      if (a.ev.includes('segment')) entered = a.tick;
      // mid-segment: 40 ticks after entering one, and on its signature moves
      const sig = a.ev.some((e) => e === 'slide' || e === 'highLeap' || e === 'steer' || e === 'walkStart' || e === 'lunge');
      if ((a.tick === entered + 40 || sig) && clones.length < 60) {
        clones.push(cloneState(a));
        seen.add(a.walking ? 'walk' : modeOf(c, a));
      }
    }
    assert.ok(a.done, `day ${day} finishes`);
    const want = journeyHash(a);
    for (const b of clones) {
      while (!b.done && b.tick < 100000) step(c, b, feed);
      assert.equal(journeyHash(b), want, `day ${day} clone`);
    }
  }
  for (const k of ['run', 'climb', 'dive', 'arena', 'walk']) assert.ok(seen.has(k), `cloned in a ${k}`);
});

test('journey: invasion strikes land in every kind of segment and replay identically', () => {
  const kinds = new Set<string>();
  for (const day of [6, 24, 27]) {
    const sol = solutions.find((q) => q.day === day)!;
    const c = compile(levelOf(day));
    // strike just ahead of him every 2.5 s
    const s = initState(c);
    const feed = makeFeed({ inputs: sol.inputs });
    const strikes: [number, number][] = [];
    while (!s.done && s.tick < 100000) {
      step(c, s, feed);
      // a lane across his view, just ahead of him
      if (s.tick % 150 === 0) strikes.push([s.tick, Math.min(8.5, s.x - s.camX + 1.5)]);
    }
    const r1 = simulate(levelOf(day), { inputs: sol.inputs, strikes });
    const r2 = simulate(levelOf(day), { inputs: sol.inputs, strikes });
    assert.equal(hashState(r1.state), hashState(r2.state));
    // every strike is placed inside the segment he is in
    const q = initState(c);
    const f2 = makeFeed({ inputs: sol.inputs, strikes });
    let placed = 0;
    while (!q.done && q.tick < 100000) {
      const n = q.strikes.length;
      step(c, q, f2);
      if (q.strikes.length > n) {
        const st = q.strikes[q.strikes.length - 1]!;
        const g = c.segs[q.seg]!;
        assert.ok(st.x0 >= g.x0 - 1e-9 && st.x1 <= g.x1 + 1e-9, `day ${day}: strike inside its segment`);
        if (g.k === 'run') assert.ok(st.y0 !== undefined && st.y1 !== undefined, 'a run strike is a ground burst');
        kinds.add(g.k);
        placed++;
      }
    }
    assert.ok(placed >= 10, `day ${day}: ${placed} strikes`);
  }
  for (const k of ['run', 'climb', 'dive', 'arena']) assert.ok(kinds.has(k), `a strike in a ${k}: ${[...kinds].join(',')}`);
});

test('journey: decision points — every few ticks in a run or a dive, on landing in a climb, never while walking', () => {
  const c = compile(levelOf(27));
  const sol = solutions.find((q) => q.day === 27)!;
  const feed = makeFeed({ inputs: sol.inputs });
  const s = initState(c);
  const by: Record<string, number> = {};
  while (!s.done && s.tick < 100000) {
    step(c, s, feed);
    if (decisionPoint(c, s)) {
      assert.ok(!s.walking);
      by[modeOf(c, s)] = (by[modeOf(c, s)] ?? 0) + 1;
    }
  }
  assert.ok((by.run ?? 0) > 20 && (by.dive ?? 0) > 5 && (by.climb ?? 0) > 20, JSON.stringify(by));
});

test('journey: a composed run, climb, dive, fight and run is solvable and every hop between segments happens', () => {
  const climb: Level = {
    ...arena([]),
    gada: true,
    height: 14,
    tiles: [
      { k: 'plat', x: 5, y: 2.6, w: 4 },
      { k: 'plat', x: 0, y: 5.2, w: 4 },
      { k: 'plat', x: 5, y: 7.8, w: 4 },
      { k: 'plat', x: 0, y: 10.4, w: 4 },
      { k: 'goal', x: 2.5, y: 11.8, w: 4, h: 2 },
    ],
  };
  const lvl = journey(climb, [
    { k: 'run', len: 36, seed: 7, d: 0.3 },
    'climb',
    { k: 'dive', depth: 20, seed: 8, d: 0.2 },
    { k: 'arena', foes: [{ k: 'enemy', x: 6, y: 0, type: 'rakshasa', hp: 1 }] },
    { k: 'run', len: 30, seed: 9, d: 0.3 },
  ]);
  const c = compile(lvl);
  assert.deepEqual(
    c.segs.map((g) => g.k),
    ['run', 'climb', 'dive', 'arena', 'run'],
  );
  for (let i = 1; i < c.segs.length; i++) assert.equal(c.segs[i]!.x0, c.segs[i - 1]!.x1);
  const r = solve(lvl, { maxExpand: 60000 });
  assert.ok(r.inputs, 'solvable');
  const { evs, s } = runEvents(lvl, r.inputs, 100000);
  assert.ok(s.done);
  const kinds = evs.map((e) => e[1]);
  assert.equal(kinds.filter((k) => k === 'segment').length, 4);
  assert.ok(kinds.includes('arenaEnter') && kinds.includes('arenaClear'));
  assert.equal(kinds.filter((k) => k === 'walkStart').length, 3, 'summit, landing, fight won');
});
