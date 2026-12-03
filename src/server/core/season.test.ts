import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_DAYS } from '../../shared/levels/index';
import { DEFAULT_SEASON_START, dayFor } from '../../shared/story';
import { Hono } from 'hono';
import { World, postDayOf } from './fakes';
import { buildInit } from './init';
import { createDayPost, ensureSeasonStart, postTitle, setSeasonStart } from './posts';
import { makeInternal } from '../routes/internal';
import { DAY1_NOON, DAY_MS } from './testkit';
import { K, isPlayable, playableToday, todayDay } from './util';

test('dayFor: UTC midnight rollover, before the season and after the last day', () => {
  const start = '2026-12-09';
  assert.equal(dayFor(Date.UTC(2026, 11, 9, 0, 0, 0), start), 1);
  assert.equal(dayFor(Date.UTC(2026, 11, 9, 23, 59, 59, 999), start), 1);
  assert.equal(dayFor(Date.UTC(2026, 11, 10, 0, 0, 0), start), 2);
  assert.equal(dayFor(Date.UTC(2026, 11, 10, 0, 1, 0), start), 2);
  assert.equal(dayFor(Date.UTC(2026, 11, 8, 23, 59, 59), start), 1); // before the season clamps to 1
  assert.equal(dayFor(Date.UTC(2026, 11, 16, 12), start), 8);
  assert.equal(dayFor(Date.UTC(2027, 5, 1), start), 30);
  // same instant expressed in other time zones is the same day (we only use UTC)
  const instant = new Date('2026-12-09T23:59:00-08:00').getTime(); // = Dec 10 07:59 UTC
  assert.equal(dayFor(instant, start), 2);
  const instant2 = new Date('2026-12-10T00:01:00+14:00').getTime(); // = Dec 9 10:01 UTC
  assert.equal(dayFor(instant2, start), 1);
});

test('todayDay / playable follow the clock and the stored season start', async () => {
  const w = new World(Date.UTC(2026, 11, 9, 23, 59, 59));
  const d = () => w.as('t2_a');
  assert.equal(await todayDay(d()), 1);
  w.advance(1000);
  assert.equal(await todayDay(d()), 2);
  assert.equal(isPlayable(2, 2), BUILT_DAYS >= 2);
  assert.equal(isPlayable(1, 2), true);
  assert.equal(isPlayable(3, 2), false);
  assert.equal(isPlayable(0, 5), false);
  assert.equal(isPlayable(1.5, 5), false);
  assert.equal(playableToday(2), Math.min(2, BUILT_DAYS));
  assert.equal(playableToday(30), BUILT_DAYS);
  assert.equal(await setSeasonStart(d(), '2026-12-10'), true);
  assert.equal(await todayDay(d()), 1);
  assert.equal(await setSeasonStart(d(), '2026-02-30'), false);
  assert.equal(await setSeasonStart(d(), 'tomorrow'), false);
  assert.equal(await w.store.get(K.seasonStart), '2026-12-10');
});

test('init: logged-out users get a full read-only response', async () => {
  const w = new World(DAY1_NOON);
  const r = await buildInit(w.as(undefined));
  assert.equal(r.ok, true);
  assert.deepEqual(r.user, { name: null, loggedIn: false });
  assert.equal(r.todayDay, 1);
  assert.equal(r.postDay, 1);
  assert.equal(r.builtDays, BUILT_DAYS);
  assert.equal(r.seasonStart, '2026-12-09');
  assert.deepEqual(r.myBests, {});
  assert.equal(r.streak, 0);
  assert.equal(r.climbed, null);
  assert.equal(r.today.jaiTarget, 500);
  assert.equal(r.rankTitle, 'Vanara');
});

test('init: postDay comes from the post mapping, and stats follow it', async () => {
  const w = new World(DAY1_NOON + 4 * DAY_MS);
  await w.store.set(K.postOf('t3_old'), '1');
  const old = await buildInit(w.as('t2_a', { postId: 't3_old' }));
  assert.equal(old.postDay, 1);
  assert.equal(old.todayDay, 5);
  assert.equal(old.today.day, Math.min(5, BUILT_DAYS));
  assert.equal(old.postStats.day, 1);
  const unknown = await buildInit(w.as('t2_a', { postId: 't3_unknown' }));
  assert.equal(unknown.postDay, Math.min(5, BUILT_DAYS));
});

test('posts: created once per day, titled, mapped, with a stickied app comment', async () => {
  const w = new World(DAY1_NOON);
  const a = await createDayPost(w.as(undefined), 1);
  assert.equal(a.created, true);
  const b = await createDayPost(w.as(undefined), 1);
  assert.equal(b.created, false);
  assert.equal(b.postId, a.postId);
  assert.equal(w.reddit.posts.length, 1);
  const p = w.reddit.posts[0]!;
  assert.equal(p.title, '🐒 Hanuman: The Leap — Day 1: The Fruit in the Sky');
  assert.equal(p.title, postTitle(1));
  assert.deepEqual(p.postData, { day: 1 });
  assert.match(p.textFallback, /\n/);
  assert.equal(await w.store.get(K.postDay(1)), a.postId);
  assert.equal(await w.store.get(K.postOf(a.postId)), '1');
  const c = w.reddit.comments[0]!;
  assert.equal(c.runAs, 'APP');
  assert.equal(c.distinguished, true);
  assert.match(c.text, /Post your time below/);
  // concurrent creation: one post
  const results = await Promise.allSettled([2, 2, 2].map(() => createDayPost(w.as(undefined), 2)));
  assert.equal(w.reddit.posts.filter((x) => postDayOf(x) === 2).length, 1);
  assert.ok(results.some((r) => r.status === 'fulfilled'));
  // failure releases the lock so a retry can succeed
  w.reddit.failPosts = true;
  await assert.rejects(createDayPost(w.as(undefined), 3));
  w.reddit.failPosts = false;
  assert.equal((await createDayPost(w.as(undefined), 3)).created, true);
});

test('internal routes: install trigger, scheduler, menu and season form', async () => {
  const w = new World(DAY1_NOON);
  const app = new Hono().route('/internal', makeInternal(() => w.as('t2_mod', { name: 'mod' })));
  const post = (path: string, body: unknown = {}) =>
    app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

  const inst = await post('/internal/triggers/on-app-install', { type: 'AppInstall' });
  assert.equal(inst.status, 200);
  assert.equal(await w.store.get(K.seasonStart), '2026-12-09');
  assert.equal(w.reddit.posts.length, 1);

  const sched = await post('/internal/scheduler/daily-chapter', { name: 'daily-chapter' });
  assert.equal(sched.status, 200);
  assert.equal(w.reddit.posts.length, 1); // idempotent
  w.advance(DAY_MS);
  assert.equal((await post('/internal/scheduler/daily-chapter')).status, 200);
  assert.equal(w.reddit.posts.length, 2);
  assert.equal(w.reddit.posts[1] && postDayOf(w.reddit.posts[1]), 2);

  const menu = await post('/internal/menu/post-today');
  const mj = await menu.json();
  assert.match(mj.navigateTo, /^https:\/\/reddit\.com\/r\/HanumanLeap\/comments\/fake/);
  assert.equal(w.reddit.posts.length, 2);

  const form = await (await post('/internal/menu/season-start')).json();
  assert.equal(form.showForm.name, 'seasonStartForm');
  assert.equal(form.showForm.form.fields[0].name, 'date');
  assert.equal(form.showForm.form.fields[0].type, 'string');
  assert.equal(form.showForm.form.fields[0].defaultValue, '2026-12-09');

  const bad = await (await post('/internal/form/season-start', { date: '12/03/2026' })).json();
  assert.match(bad.showToast, /Invalid date/);
  assert.equal(await w.store.get(K.seasonStart), '2026-12-09');
  const good = await (await post('/internal/form/season-start', { date: ' 2026-12-10 ' })).json();
  assert.equal(good.showToast.appearance, 'success');
  assert.equal(await w.store.get(K.seasonStart), '2026-12-10');

  // ensureSeasonStart never overwrites
  await ensureSeasonStart(w.as('t2_mod'));
  assert.equal(await w.store.get(K.seasonStart), '2026-12-10');
});

test('default season: Day 1 until judging starts, judging week = Days 1–8', () => {
  assert.equal(DEFAULT_SEASON_START, '2026-12-09');
  // demo post created before judging shows Day 1
  assert.equal(dayFor(Date.UTC(2026, 11, 3, 12), DEFAULT_SEASON_START), 1);
  // deadline Dec 8 18:00 PST = Dec 9 02:00 UTC
  assert.equal(dayFor(Date.UTC(2026, 11, 9, 2), DEFAULT_SEASON_START), 1);
  assert.equal(dayFor(Date.UTC(2026, 11, 16, 23, 59), DEFAULT_SEASON_START), 8);
});
