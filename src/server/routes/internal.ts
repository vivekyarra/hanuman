// /internal/* — menu items, forms, scheduler tasks and triggers declared in devvit.json.
import { Hono } from 'hono';
import type { TriggerResponse, UiResponse } from '@devvit/web/shared';
import { createDayPost, ensureSeasonStart, postTodaysChapter, postUrl, setSeasonStart } from '../core/posts';
import { modFeatureTrial, modRemoveTrial, postTrialOfTheDay } from '../core/trials';
import type { GetDeps } from '../core/types';
import { isRecord, isValidSeasonDate, seasonStart, todayDay } from '../core/util';

export const makeMenu = (getDeps: GetDeps): Hono => {
  const menu = new Hono();

  menu.post('/post-today', async (c) => {
    try {
      const deps = await getDeps(c.req.raw);
      const { postId, created } = await postTodaysChapter(deps);
      return c.json<UiResponse>({ navigateTo: postUrl(deps, postId), ...(created ? {} : { showToast: "Today's post already exists" }) }, 200);
    } catch (e) {
      console.error('post-today failed', e);
      return c.json<UiResponse>({ showToast: 'Failed to create the post' }, 200);
    }
  });

  // Trials of Lanka moderation (post menu)
  menu.post('/trial-remove', async (c) => {
    try {
      const r = await modRemoveTrial(await getDeps(c.req.raw));
      return c.json<UiResponse>({ showToast: { text: r.message, appearance: r.ok ? 'success' : 'neutral' } }, 200);
    } catch (e) {
      console.error('trial-remove failed', e);
      return c.json<UiResponse>({ showToast: 'Could not remove the Trial' }, 200);
    }
  });
  menu.post('/trial-feature', async (c) => {
    try {
      const r = await modFeatureTrial(await getDeps(c.req.raw));
      return c.json<UiResponse>({ showToast: { text: r.message, appearance: r.ok ? 'success' : 'neutral' } }, 200);
    } catch (e) {
      console.error('trial-feature failed', e);
      return c.json<UiResponse>({ showToast: 'Could not feature the Trial' }, 200);
    }
  });

  menu.post('/season-start', async (c) => {
    const deps = await getDeps(c.req.raw);
    const current = await seasonStart(deps);
    return c.json<UiResponse>(
      {
        showForm: {
          name: 'seasonStartForm',
          form: {
            title: 'Season start (Day 1)',
            description: 'UTC date of Day 1, format YYYY-MM-DD. Each following day unlocks one chapter.',
            fields: [{ name: 'date', label: 'Date (YYYY-MM-DD)', type: 'string', required: true, defaultValue: current }],
          },
          data: { date: current },
        },
      },
      200
    );
  });
  return menu;
};

export const makeForms = (getDeps: GetDeps): Hono => {
  const forms = new Hono();
  forms.post('/season-start', async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      body = undefined;
    }
    const date = isRecord(body) && typeof body.date === 'string' ? body.date.trim() : '';
    if (!isValidSeasonDate(date)) return c.json<UiResponse>({ showToast: 'Invalid date — use YYYY-MM-DD, e.g. 2026-12-09' }, 200);
    const deps = await getDeps(c.req.raw);
    await setSeasonStart(deps, date);
    return c.json<UiResponse>({ showToast: { text: `Season starts ${date} (today is Day ${await todayDay(deps)})`, appearance: 'success' } }, 200);
  });
  return forms;
};

export const makeScheduler = (getDeps: GetDeps): Hono => {
  const sched = new Hono();
  sched.post('/daily-chapter', async (c) => {
    try {
      const deps = await getDeps(c.req.raw);
      const { postId, created } = await postTodaysChapter(deps);
      return c.json({ status: 'ok', postId, created }, 200);
    } catch (e) {
      console.error('daily-chapter failed', e);
      return c.json({ status: 'error', message: 'Failed to create the daily post' }, 500);
    }
  });
  // after the 30-day season: a daily "Trial of the Day" post keeps the subreddit alive
  sched.post('/trial-of-the-day', async (c) => {
    try {
      const r = await postTrialOfTheDay(await getDeps(c.req.raw));
      return c.json({ status: 'ok', ...r }, 200);
    } catch (e) {
      console.error('trial-of-the-day failed', e);
      return c.json({ status: 'error', message: 'Failed to post the Trial of the Day' }, 500);
    }
  });
  return sched;
};

export const makeTriggers = (getDeps: GetDeps): Hono => {
  const triggers = new Hono();
  triggers.post('/on-app-install', async (c) => {
    try {
      const deps = await getDeps(c.req.raw);
      await ensureSeasonStart(deps);
      const { postId } = await createDayPost(deps, await todayDay(deps));
      return c.json<TriggerResponse>({ status: 'success', message: `Day post ready: ${postId}` }, 200);
    } catch (e) {
      console.error('on-app-install failed', e);
      return c.json<TriggerResponse>({ status: 'error', message: 'Failed to create the post' }, 400);
    }
  });
  return triggers;
};

export const makeInternal = (getDeps: GetDeps): Hono => {
  const internal = new Hono();
  internal.route('/menu', makeMenu(getDeps));
  internal.route('/form', makeForms(getDeps));
  internal.route('/scheduler', makeScheduler(getDeps));
  internal.route('/triggers', makeTriggers(getDeps));
  return internal;
};
