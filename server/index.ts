import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import app from './app.ts';

const port = Number(process.env.PORT ?? 8790);
const hostname = process.env.HOST ?? '127.0.0.1';
const dist = resolve(import.meta.dirname, '../dist');

if (existsSync(dist)) {
  app.use('/*', serveStatic({ root: dist }));
  app.get('/*', serveStatic({ path: resolve(dist, 'index.html') }));
}

serve({ fetch: app.fetch, hostname, port }, () => {
  console.log(`notes.altura server on http://${hostname}:${port}`);
});
