import { Hono } from 'hono';
import type { Context } from 'hono';
import { fallsHeat, bestRun, leaderboard, ping, presenceCount } from '../core/board';
import { climbPing, climbPos, climbStrike, joinClimb, openClimbs, startClimb } from '../core/climb';
import { buildInit } from '../core/init';
import { setAmbush } from '../core/traps';
import { share, subscribe } from '../core/share';
import { isPracticeBody, practiceBests, submitPractice } from '../core/practice';
import { submitRun } from '../core/submit';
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

  return api;
};
