import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { makeApi } from './routes/api';
import { makeInternal } from './routes/internal';
import { realDeps } from './routes/real';

const app = new Hono();
app.route('/api', makeApi(realDeps));
app.route('/internal', makeInternal(realDeps));

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
