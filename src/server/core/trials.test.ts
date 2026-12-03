import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../../shared/sim/engine';
import { PRASAD, trialLevel } from '../../shared/trial';
import { solve } from '../../../tools/solver';
import { climbPos, climbStrike, joinClimb } from './climb';
import { World } from './fakes';
import { buildInit } from './init';
import { prasadOf } from './prasad';
import { submitPractice } from './practice';
import { submitRun } from './submit';
import { DAY1_NOON, DAY_MS, fakeReq, fakeSim, loadSolution, sampleLayout, type Fake } from './testkit';
import {
  defendAlerts,
  forgeMe,
  getTrial,
  listTrials,
  modFeatureTrial,
  modRemoveTrial,
  postTrialOfTheDay,
  proveTrial,
  publishTrial,
  startTrialClimb,
  submitTrialRun,
} from './trials';
import { statsOf } from './trialstore';
import { K, TK } from './util';

const LAYOUT = sampleLayout();
const LEVEL = trialLevel(LAYOUT);
const SOL = (() => {
  const r = solve(LEVEL, { maxExpand: 50_000 });
  if (!r.inputs) throw new Error('sample trial unsolvable');
  const s = simulate(LEVEL, { inputs: r.inputs });
  return { inputs: r.inputs, finishTick: s.finishTick, falls: s.falls, motes: s.motes, ticks: s.ticks };
})();
const proof = (extra: Record<string, unknown> = {}) => ({ layout: LAYOUT, inputs: SOL.inputs, claimedTick: SOL.finishTick, falls: SOL.falls, motes: SOL.motes, ...extra });

/** creator `t2_forger` proves + publishes the sample Trial; returns its id. */
const forge = async (w: World, uid = 't2_forger', name = 'forger', title = 'The Burning Gate'): Promise<string> => {
  const p = await proveTrial(w.as(uid, { name }), proof());
  if (!p.ok) throw new Error(p.reason);
  const r = await publishTrial(w.as(uid, { name }), { draftId: p.draftId, title, taunt: 'No vanara passes.' });
  if (!r.ok) throw new Error(r.reason);
  return r.trialId;
};

/** a challenger run of `ticks` (fake sim) through start → pos → submit */
const attempt = async (w: World, id: string, uid: string, f: Fake, extra: Record<string, unknown> = {}) => {
  const d = w.as(uid, { sim: fakeSim(f) });
  const s = await startTrialClimb(d, id, {});
  assert.ok(s.ok);
  return submitTrialRun(d, id, { ...fakeReq(0, f), climbId: s.climbId, ...extra });
};

test('publish requires a verified clear: no draft, bad runs and foreign drafts are refused', async () => {
  const w = new World(DAY1_NOON);
  const me = w.as('t2_forger', { name: 'forger' });
  assert.equal((await publishTrial(me, { draftId: 'f1', title: 'Nope' })).ok, false);
  assert.equal((await publishTrial(me, { draftId: '../x', title: 'Nope' })).ok, false);
  // proofs that do not clear the Trial
  assert.equal((await proveTrial(me, proof({ inputs: [[3, 0]], claimedTick: 50 }))).ok, false);
  assert.equal((await proveTrial(me, proof({ claimedTick: SOL.finishTick + 1 }))).ok, false);
  assert.equal((await proveTrial(me, proof({ falls: 3 }))).ok, false);
  assert.equal((await proveTrial(me, proof({ strikes: [[10, 4]] }))).ok, false);
  assert.equal((await proveTrial(w.as(undefined), proof())).ok, false);
  // a layout the engine cannot finish never proves (goal unreachable: no ledges up there)
  const unreachable = { ...LAYOUT, tiles: LAYOUT.tiles.filter((t) => t.k !== 'plat' || t.y < 10) };
  assert.equal((await proveTrial(me, proof({ layout: unreachable }))).ok, false);
  // an invalid layout never reaches the simulator
  assert.equal((await proveTrial(me, proof({ layout: { ...LAYOUT, height: 999 } }))).ok, false);
  assert.equal(w.reddit.posts.length, 0);

  // a real clear, re-simulated on the server
  const p = await proveTrial(me, proof());
  assert.ok(p.ok);
  assert.equal(p.forgerMs, Math.round((SOL.ticks * 1000) / 60));
  // someone else cannot publish my proven draft
  assert.equal((await publishTrial(w.as('t2_thief', { name: 'thief' }), { draftId: p.draftId, title: 'Stolen' })).ok, false);
  // bad title: refused, draft kept, rate limit untouched
  assert.equal((await publishTrial(me, { draftId: p.draftId, title: 'fuck this' })).ok, false);
  assert.equal((await publishTrial(me, { draftId: p.draftId, title: 'Gate', taunt: 'see www.spam.com' })).ok, false);
  const r = await publishTrial(me, { draftId: p.draftId, title: 'The Burning Gate', taunt: 'No vanara passes.' });
  assert.ok(r.ok);
  const post = w.reddit.posts.at(-1)!;
  assert.deepEqual(post.postData, { kind: 'trial', trialId: r.trialId });
  assert.equal(post.title, '⚔ Trial: The Burning Gate by u/forger');
  assert.equal(await w.store.get(TK.postTrial(post.id)), r.trialId);
  assert.ok(w.reddit.comments.some((c) => c.postId === post.id && c.runAs === 'APP'));
  // the draft is consumed: one proof, one Trial
  assert.equal((await publishTrial(me, { draftId: p.draftId, title: 'Again' })).ok, false);
  // the post opens as that Trial
  const init = await buildInit(w.as('t2_b', { name: 'b', postId: post.id }));
  assert.equal(init.postTrial?.id, r.trialId);
  assert.equal(init.postTrial?.undefeated, true);
  const t = await getTrial(w.as('t2_b'), r.trialId);
  assert.ok(t.ok && t.trial.forgerMs === p.forgerMs && t.trial.creator === 'forger' && !t.trial.isCreator);
});

test('publishing is rate-limited per user per day, and a failed post gives the slot back', async () => {
  const w = new World(DAY1_NOON);
  for (let i = 0; i < PRASAD.publishPerDay; i++) await forge(w, 't2_f', 'f', `Gate number ${i + 1}`);
  const p = await proveTrial(w.as('t2_f', { name: 'f' }), proof());
  assert.ok(p.ok);
  const r = await publishTrial(w.as('t2_f', { name: 'f' }), { draftId: p.draftId, title: 'One too many' });
  assert.ok(!r.ok && /a day/.test(r.reason));
  w.advance(DAY_MS);
  w.reddit.failPosts = true;
  const fail1 = await publishTrial(w.as('t2_f', { name: 'f' }), { draftId: p.draftId, title: 'Next day' });
  assert.equal(fail1.ok, false);
  w.reddit.failPosts = false;
  assert.equal((await publishTrial(w.as('t2_f', { name: 'f' }), { draftId: p.draftId, title: 'Next day' })).ok, true);
});

test('attempt dedupe: real started runs only, one per player per Trial per day, never the creator', async () => {
  const w = new World(DAY1_NOON);
  const id = await forge(w);
  const b = w.as('t2_b', { name: 'b' });
  // starting alone is not an attempt; a moment of play is
  const s = await startTrialClimb(b, id, {});
  assert.ok(s.ok);
  assert.equal((await statsOf(b, id)).attempts, 0);
  await climbPos(b, { climbId: s.climbId, x: 4, y: 1, tick: 20, falls: 0 });
  assert.equal((await statsOf(b, id)).attempts, 0);
  await climbPos(b, { climbId: s.climbId, x: 4, y: 3, tick: 90, falls: 0 });
  await climbPos(b, { climbId: s.climbId, x: 4, y: 5, tick: 200, falls: 0 });
  assert.equal((await statsOf(b, id)).attempts, 1);
  // more runs and a verified submit the same day: still one
  const s2 = await startTrialClimb(b, id, {});
  assert.ok(s2.ok);
  await climbPos(b, { climbId: s2.climbId, x: 4, y: 3, tick: 90, falls: 0 });
  await submitTrialRun(w.as('t2_b', { name: 'b', sim: fakeSim({ ticks: 900 }) }), id, fakeReq(0, { ticks: 900 }));
  assert.equal((await statsOf(b, id)).attempts, 1);
  // the creator's own plays never count
  const me = w.as('t2_forger', { name: 'forger' });
  const sc = await startTrialClimb(me, id, {});
  assert.ok(sc.ok);
  await climbPos(me, { climbId: sc.climbId, x: 4, y: 3, tick: 90, falls: 0 });
  await submitTrialRun(w.as('t2_forger', { name: 'forger', sim: fakeSim({ ticks: 500 }) }), id, fakeReq(0, { ticks: 500 }));
  assert.equal((await statsOf(b, id)).attempts, 1);
  // someone else's climb id cannot be used to count for them
  assert.equal((await climbPos(w.as('t2_c'), { climbId: s.climbId, x: 1, y: 1, tick: 100, falls: 0 })).ok, false);
  // next day counts again
  w.advance(DAY_MS);
  const s3 = await startTrialClimb(b, id, {});
  assert.ok(s3.ok);
  await climbPos(b, { climbId: s3.climbId, x: 4, y: 3, tick: 90, falls: 0 });
  assert.equal((await statsOf(b, id)).attempts, 2);
  // anonymous viewers cannot start runs
  assert.equal((await startTrialClimb(w.as(undefined), id, {})).ok, false);
});

test('rewards: creator per attempt (capped per player), per clear, undefeated days; players for clears and the mark', async () => {
  const w = new World(DAY1_NOON);
  const id = await forge(w);
  const forger = w.as('t2_forger');
  const t = await getTrial(forger, id);
  assert.ok(t.ok);
  const mark = t.trial.forgerMs;
  const markTicks = Math.round((mark * 60) / 1000);
  assert.equal(await prasadOf(forger, 't2_forger'), 0);

  // B tries on 4 different days without clearing: the creator earns 1/day, capped at 3 from one player
  for (let d = 0; d < 4; d++) {
    const s = await startTrialClimb(w.as('t2_b', { name: 'b' }), id, {});
    assert.ok(s.ok);
    await climbPos(w.as('t2_b'), { climbId: s.climbId, x: 4, y: 3, tick: 90, falls: 0, done: true, quit: true });
    w.advance(DAY_MS);
  }
  // 3 attempt rewards + undefeated days are not paid yet (only 1 player tried; needs 3)
  assert.equal(await prasadOf(forger, 't2_forger'), PRASAD.creatorAttemptCapPerPlayer * PRASAD.creatorPerAttempt);
  // two more players try: the Trial now qualifies for undefeated-day bonuses
  for (const u of ['t2_c', 't2_d']) {
    const s = await startTrialClimb(w.as(u, { name: u }), id, {});
    assert.ok(s.ok);
    await climbPos(w.as(u), { climbId: s.climbId, x: 4, y: 3, tick: 90, falls: 0 });
  }
  const before = await prasadOf(forger, 't2_forger');
  await getTrial(forger, id); // lazy accrual
  const days = 4;
  assert.equal(await prasadOf(forger, 't2_forger'), before + days * PRASAD.creatorUndefeatedPerDay);
  await getTrial(forger, id); // idempotent
  assert.equal(await prasadOf(forger, 't2_forger'), before + days * PRASAD.creatorUndefeatedPerDay);

  // C conquers it (first ever clear) and beats the mark
  const creatorBefore = await prasadOf(forger, 't2_forger');
  const r1 = await attempt(w, id, 't2_c', { ticks: markTicks - 30 });
  assert.ok(r1.ok);
  assert.equal(r1.conqueror, true);
  assert.equal(r1.firstClear, true);
  assert.equal(r1.beatMark, true);
  assert.equal(r1.prasad, PRASAD.playerFirstClear + PRASAD.playerConqueror + PRASAD.playerBeatMark);
  assert.equal(await prasadOf(forger, 't2_forger'), creatorBefore + PRASAD.creatorPerClear);
  // repeat clear the same day: nothing; next day: the small repeat reward
  const r2 = await attempt(w, id, 't2_c', { ticks: markTicks - 60 });
  assert.ok(r2.ok && r2.prasad === 0 && r2.newBest && !r2.firstClear);
  w.advance(DAY_MS);
  const r3 = await attempt(w, id, 't2_c', { ticks: markTicks + 600 });
  assert.ok(r3.ok && r3.prasad === PRASAD.playerRepeatClear && !r3.newBest);
  // D clears slower than the mark: first clear only, no conqueror
  const r4 = await attempt(w, id, 't2_d', { ticks: markTicks + 300 });
  assert.ok(r4.ok && r4.prasad === PRASAD.playerFirstClear && !r4.conqueror && !r4.beatMark);
  assert.equal(r4.rank, 2);
  // no more undefeated days once it has fallen
  const afterClear = await prasadOf(forger, 't2_forger');
  w.advance(3 * DAY_MS);
  await getTrial(forger, id);
  assert.equal(await prasadOf(forger, 't2_forger'), afterClear);
  // My Trials: earnings add up to what the creator received
  const me = await forgeMe(forger);
  assert.equal(me.trials[0]?.id, id);
  assert.equal(me.trials[0]?.earned, afterClear);
  assert.equal(me.profile.prasad, afterClear);
  assert.equal(me.trials[0]?.undefeated, false);
});

test('rewards: daily caps per role hold no matter how many Trials are farmed', async () => {
  const w = new World(DAY1_NOON);
  const trials: string[] = [];
  for (let i = 0; i < 6; i++) trials.push(await forge(w, `t2_f${i}`, `f${i}`));
  // one player clears all 3 Trials, many times, on one day
  let total = 0;
  for (const id of trials) for (let k = 0; k < 3; k++) {
    const r = await attempt(w, id, 't2_p', { ticks: 100 });
    assert.ok(r.ok);
    total += r.prasad;
  }
  assert.ok(total <= PRASAD.playerDailyCap);
  assert.equal(await prasadOf(w.as('t2_p'), 't2_p'), total);
  // a creator's attempt income is capped per day across many players
  const id = trials[0]!;
  for (let i = 0; i < PRASAD.creatorDailyCap + 40; i++) {
    const u = `t2_crowd${i}`;
    const s = await startTrialClimb(w.as(u, { name: u }), id, {});
    assert.ok(s.ok);
    await climbPos(w.as(u), { climbId: s.climbId, x: 4, y: 3, tick: 90, falls: 0 });
  }
  assert.equal(await w.store.get(TK.prasadDay('t2_f0', 'creator', Math.floor(DAY1_NOON / DAY_MS))), String(PRASAD.creatorDailyCap));
});

test('isolation: Trial runs never touch daily boards, players, Jai, streaks or presence', async () => {
  const w = new World(DAY1_NOON);
  // a real daily run first
  const sol = loadSolution(1);
  const daily = await submitRun(w.as('t2_b', { name: 'b' }), { day: 1, inputs: sol.inputs, claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes });
  assert.ok(daily.ok);
  const id = await forge(w);
  const isDaily = (k: string) => !/^(trial:|trials:|forge:|post:t3_.*:trial|user:[^:]+:(prasad|trials|rivals))|^seq:|^climb:/.test(k);
  const snapDaily = () => new Map([...w.store.snapshot()].filter(([k]) => isDaily(k)));
  const before = snapDaily();
  for (const u of ['t2_b', 't2_c', 't2_d']) {
    // a stray `practice` flag changes nothing: Trial runs never land in practice bests
    const r = await attempt(w, id, u, { ticks: 700, falls: 2, fallYs: [5, 12] }, u === 't2_c' ? { practice: true } : {});
    assert.ok(r.ok);
  }
  assert.deepEqual(snapDaily(), before);
  // practice runs (chapter select) never touch Trial state either
  const snapTrial = () => new Map([...w.store.snapshot()].filter(([k]) => !isDaily(k)));
  const trialBefore = snapTrial();
  const pr = await submitPractice(w.as('t2_c', { name: 'c' }), { day: 1, inputs: sol.inputs, claimedTick: sol.finishTick, falls: sol.falls, motes: sol.motes, practice: true });
  assert.ok(pr.ok);
  assert.deepEqual(snapTrial(), trialBefore);
  // nor can a Trial be submitted as a practice chapter
  assert.equal((await submitPractice(w.as('t2_c'), { day: 0, inputs: sol.inputs, claimedTick: sol.finishTick, falls: 0, motes: 0, practice: true })).ok, false);
  // and the Trial board is its own
  assert.equal(await w.store.zCard(TK.lb(id)), 3);
  assert.equal(await w.store.zCard(K.lb(1)), 1);
  assert.equal((await submitTrialRun(w.as('t2_b'), 'd1', fakeReq(0, { ticks: 5 }))).ok, false);
});

test('defend: only the forger may join a live attempt; strikes verify; falls and a held gate pay the defender', async () => {
  const w = new World(DAY1_NOON);
  const id = await forge(w);
  const b = w.as('t2_b', { name: 'b' });
  const s = await startTrialClimb(b, id, {});
  assert.ok(s.ok);
  assert.match(s.channel, /^climb_t\d+_\d+$/);
  // the forger sees "u/b is attempting your Trial"
  const alerts = await defendAlerts(w.as('t2_forger', { name: 'forger' }));
  assert.deepEqual(alerts.map((a) => [a.climbId, a.trialId, a.challenger]), [[s.climbId, id, 'b']]);
  assert.equal((await defendAlerts(w.as('t2_c'))).length, 0);
  // strangers cannot hijack a Trial run
  assert.equal((await joinClimb(w.as('t2_c', { name: 'c' }), s.climbId)).ok, false);
  const j = await joinClimb(w.as('t2_forger', { name: 'forger' }), s.climbId);
  assert.ok(j.ok && j.trialId === id);
  assert.deepEqual(w.realtime.sent.at(-1), { channel: s.channel, msg: { t: 'join', invader: 'forger' } });
  assert.equal((await defendAlerts(w.as('t2_forger'))).length, 0);
  // the defender strikes (existing invasion rules)
  assert.ok((await climbStrike(w.as('t2_forger'), { climbId: s.climbId, x: 3 })).ok);
  // the challenger's run carries the strike; the server checks it against the recorded ones
  const f = { ticks: 1200, falls: 2 };
  const forged = await submitTrialRun(w.as('t2_b', { sim: fakeSim(f) }), id, { ...fakeReq(0, f), climbId: s.climbId, strikes: [[300, 7]] });
  assert.equal(forged.ok, false);
  const r = await submitTrialRun(w.as('t2_b', { sim: fakeSim(f) }), id, { ...fakeReq(0, f), climbId: s.climbId, strikes: [[300, 3]] });
  assert.ok(r.ok);
  assert.equal(r.prasad, PRASAD.playerFirstClear + PRASAD.playerConqueror + PRASAD.playerSurvivedGuardian + (r.beatMark ? PRASAD.playerBeatMark : 0));
  const defenderDay = TK.prasadDay('t2_forger', 'defender', Math.floor(DAY1_NOON / DAY_MS));
  assert.equal(await w.store.get(defenderDay), String(2 * PRASAD.defenderPerFall));
  // strikes without a defended climb are refused
  assert.equal((await submitTrialRun(w.as('t2_b', { sim: fakeSim(f) }), id, { ...fakeReq(0, f), strikes: [[300, 3]] })).ok, false);

  // a second challenger gives up while defended: the gate held (once)
  const c = w.as('t2_c', { name: 'c' });
  const s2 = await startTrialClimb(c, id, {});
  assert.ok(s2.ok);
  assert.ok((await joinClimb(w.as('t2_forger', { name: 'forger' }), s2.climbId)).ok);
  await climbPos(c, { climbId: s2.climbId, x: 4, y: 6, tick: 300, falls: 1 });
  await climbPos(c, { climbId: s2.climbId, x: 4, y: 6, tick: 320, falls: 1, done: true, quit: true });
  await climbPos(c, { climbId: s2.climbId, x: 4, y: 6, tick: 330, falls: 1, done: true, quit: true });
  assert.equal(await w.store.get(defenderDay), String(2 * PRASAD.defenderPerFall + PRASAD.defenderHeld));
  assert.deepEqual(w.realtime.sent.filter((m) => m.channel === `climb_${s2.climbId}` && m.msg.t === 'end').map((m) => m.msg), [{ t: 'end', reason: 'left', falls: 1 }]);
  // peaceful challengers are never offered to the defender
  const s3 = await startTrialClimb(w.as('t2_d', { name: 'd' }), id, { peace: true });
  assert.ok(s3.ok);
  assert.equal((await defendAlerts(w.as('t2_forger'))).length, 0);
});

test('hub tabs, rivals, mod remove/feature and the Trial of the Day after the season', async () => {
  const w = new World(DAY1_NOON);
  const a = await forge(w, 't2_fa', 'fa', 'Alpha Gate');
  w.advance(1000);
  const b = await forge(w, 't2_fb', 'fb', 'Beta Gate');
  const viewer = w.as('t2_v', { name: 'v' });
  assert.deepEqual((await listTrials(viewer, 'new')).trials.map((t) => t.id), [b, a]);
  await attempt(w, a, 't2_v', { ticks: 400 });
  assert.deepEqual((await listTrials(viewer, 'undefeated')).trials.map((t) => t.id), [b]);
  assert.equal((await listTrials(viewer, 'top')).trials[0]?.id, a);
  assert.equal((await listTrials(viewer, 'hot')).trials[0]?.id, a);
  // "From the people you beat": v cleared fa's Trial, so fa's Trials show up
  const c = await forge(w, 't2_fa', 'fa', 'Gamma Gate');
  assert.deepEqual((await listTrials(viewer, 'rivals')).trials.map((t) => t.id), [c, a]);

  // moderators: feature pins to Hot, remove hides everywhere
  const postB = w.reddit.posts.find((p) => 'trialId' in p.postData && p.postData.trialId === b)!;
  assert.ok((await modFeatureTrial(w.as('t2_mod', { postId: postB.id }))).ok);
  assert.equal((await listTrials(viewer, 'hot')).trials[0]?.id, b);
  assert.ok((await modRemoveTrial(w.as('t2_mod', { postId: postB.id }))).ok);
  assert.equal(postB.removed, true);
  assert.ok(!(await listTrials(viewer, 'hot')).trials.some((t) => t.id === b));
  assert.equal((await startTrialClimb(viewer, b, {})).ok, false);
  assert.equal((await modRemoveTrial(w.as('t2_mod', { postId: 't3_daily' }))).ok, false);

  // Trial of the Day: only once the 30-day season is over, once per day, never the same Trial twice
  assert.equal((await postTrialOfTheDay(viewer)).posted, false);
  w.advance(31 * DAY_MS);
  // fresh Trials only (last 7 days)
  const d = await forge(w, 't2_fd', 'fd', 'Delta Gate');
  const r1 = await postTrialOfTheDay(viewer);
  assert.ok(r1.posted && r1.trialId === d);
  assert.equal((await postTrialOfTheDay(viewer)).posted, false);
  const totdPost = w.reddit.posts.at(-1)!;
  assert.match(totdPost.title, /^🏆 Trial of the Day: Delta Gate by u\/fd$/);
  assert.equal(await w.store.get(TK.postTrial(totdPost.id)), d);
  w.advance(DAY_MS);
  assert.equal((await postTrialOfTheDay(viewer)).posted, false); // nothing new left
});
