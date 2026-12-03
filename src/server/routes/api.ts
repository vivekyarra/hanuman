import { Hono } from 'hono';
import type { Context } from 'hono';
import { fallsHeat, bestRun, leaderboard, ping, presenceCount } from '../core/board';
import { climbPing, climbPos, climbStrike, joinClimb, openClimbs, startClimb } from '../core/climb';
import { buildInit } from '../core/init';
import { setAmbush } from '../core/traps';
import { share, subscribe } from '../core/share';
import { isPracticeBody, practiceBests, submitPractice } from '../core/practice';
import { submitRun } from '../core/submit';
import { defendAlerts, forgeMe, getTrial, isTab, listTrials, proveTrial, publishTrial, startTrialClimb, submitTrialRun, trialFalls } from '../core/trials';
import { TRIAL_ID_RE } from '../../shared/trial';

/** request-body cap for Trial routes (layout ≤ 16 KB + an input log of ≤ 5000 taps) */
const MAX_TRIAL_BODY = 160_000;
import type { Deps, GetDeps } from '../core/types';
import { fail } from '../core/types';
import { isInt, isPlayable, isRecord, parseDay, todayDay } from '../core/util';

const readBody = async (c: Context): Promise<unknown> => {
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
};

/** Build the /api router. All state/identity comes from `getDeps` so tests and the dev server can inject fakes. */
export const makeApi = (getDeps: GetDeps): Hono => {
  const api = new Hono();

  const run = async <T extends object>(c: Context, fn: (d: Deps) => Promise<T>) => {
    try {
      return c.json(await fn(await getDeps(c.req.raw)));
    } catch (e) {
      console.error(`${c.req.method} ${c.req.path} failed`, e);
      return c.json(fail('Something went wrong. Please try again.'), 500);
    }
  };

  api.get('/init', (c) => run(c, (d) => buildInit(d)));

  api.post('/run/submit', async (c) => {
    const body = await readBody(c);
    // practice / replay of any chapter: verified, personal best only, no daily boards
    if (isPracticeBody(body)) return run(c, (d) => submitPractice(d, body));
    return run(c, (d) => submitRun(d, body));
  });
  api.get('/practice/bests', (c) => run(c, (d) => practiceBests(d)));

  api.get('/day/:n/leaderboard', (c) => {
    const day = parseDay(c.req.param('n'));
    if (day === undefined) return c.json(fail('bad day'), 400);
    return run(c, (d) => leaderboard(d, day));
  });
  api.get('/day/:n/falls', (c) => {
    const day = parseDay(c.req.param('n'));
    if (day === undefined) return c.json(fail('bad day'), 400);
    return run(c, (d) => fallsHeat(d, day));
  });
  api.get('/day/:n/best', (c) => {
    const day = parseDay(c.req.param('n'));
    if (day === undefined) return c.json(fail('bad day'), 400);
    return run(c, (d) => bestRun(d, day));
  });
  api.get('/day/:n/open-climbs', (c) => {
    const day = parseDay(c.req.param('n'));
    if (day === undefined) return c.json(fail('bad day'), 400);
    return run(c, async (d) => ({ ok: true as const, climbs: await openClimbs(d, day) }));
  });

  api.post('/presence', async (c) => {
    const body = await readBody(c);
    return run(c, async (d) => {
      if (!isRecord(body) || !isInt(body.day) || !isPlayable(body.day, await todayDay(d))) return fail('bad day');
      const liveNow = d.ctx.userId ? await ping(d, body.day, d.ctx.userId) : await presenceCount(d, body.day);
      return { ok: true as const, liveNow };
    });
  });

  api.post('/share', async (c) => {
    const body = await readBody(c);
    return run(c, (d) => share(d, body));
  });
  api.post('/subscribe', (c) => run(c, (d) => subscribe(d)));

  api.post('/climb/start', async (c) => {
    const body = await readBody(c);
    return run(c, (d) => startClimb(d, body));
  });
  api.post('/climb/pos', async (c) => {
    const body = await readBody(c);
    return run(c, (d) => climbPos(d, body));
  });
  api.post('/climb/ping', async (c) => {
    const body = await readBody(c);
    return run(c, (d) => climbPing(d, body));
  });
  api.post('/climb/strike', async (c) => {
    const body = await readBody(c);
    return run(c, (d) => climbStrike(d, body));
  });
  api.post('/climb/:id/join', (c) => {
    const id = c.req.param('id');
    return run(c, (d) => joinClimb(d, id));
  });
  api.post('/ambush', async (c) => {
    const body = await readBody(c);
    return run(c, (d) => setAmbush(d, body));
  });

  // ---- Trials of Lanka
  const tooBig = (c: Context) => Number(c.req.header('content-length') ?? '0') > MAX_TRIAL_BODY;
  const trialId = (c: Context): string | undefined => {
    const id = c.req.param('id');
    return id && TRIAL_ID_RE.test(id) ? id : undefined;
  };
  api.post('/forge/prove', async (c) => {
    if (tooBig(c)) return c.json(fail('Trial is too large'), 413);
    const body = await readBody(c);
    return run(c, (d) => proveTrial(d, body));
  });
  api.post('/forge/publish', async (c) => {
    if (tooBig(c)) return c.json(fail('bad request'), 413);
    const body = await readBody(c);
    return run(c, (d) => publishTrial(d, body));
  });
  api.get('/forge/me', (c) => run(c, (d) => forgeMe(d)));
  api.get('/forge/defend', (c) => run(c, async (d) => ({ ok: true as const, alerts: await defendAlerts(d) })));
  api.get('/trials', (c) => {
    const tab = c.req.query('tab') ?? 'hot';
    if (!isTab(tab)) return c.json(fail('bad tab'), 400);
    return run(c, (d) => listTrials(d, tab));
  });
  api.get('/trials/:id', (c) => {
    const id = trialId(c);
    if (!id) return c.json(fail('bad trial'), 400);
    return run(c, (d) => getTrial(d, id));
  });
  api.get('/trials/:id/falls', (c) => {
    const id = trialId(c);
    if (!id) return c.json(fail('bad trial'), 400);
    return run(c, (d) => trialFalls(d, id));
  });
  api.post('/trials/:id/start', async (c) => {
    const id = trialId(c);
    if (!id) return c.json(fail('bad trial'), 400);
    const body = await readBody(c);
    return run(c, (d) => startTrialClimb(d, id, body));
  });
  api.post('/trials/:id/submit', async (c) => {
    const id = trialId(c);
    if (!id) return c.json(fail('bad trial'), 400);
    if (tooBig(c)) return c.json(fail('Run is too large'), 413);
    const body = await readBody(c);
    return run(c, (d) => submitTrialRun(d, id, body));
  });

  return api;
};
