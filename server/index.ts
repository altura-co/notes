import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAdaptorServer } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import app from './app.ts';

const port = Number(process.env.PORT ?? 8790);
const hostname = process.env.HOST ?? '127.0.0.1';
const dist = resolve(import.meta.dirname, '../dist');

if (existsSync(dist)) {
  app.use('/*', serveStatic({ root: dist }));
  app.get('/*', serveStatic({ path: resolve(dist, 'index.html') }));
}

const server = createAdaptorServer({ fetch: app.fetch });
if (process.env.LISTEN_PID === String(process.pid) && process.env.LISTEN_FDS === '1') {
  server.listen({ fd: 3 });
} else {
  server.listen(port, hostname);
}

process.on('SIGTERM', () => server.close());
