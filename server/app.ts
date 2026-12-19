import { createHonoFateHandler } from '@nkzw/fate/server';
import { Hono } from 'hono';
import { fateServer } from './fate.ts';

const app = new Hono();
const fateHandler = createHonoFateHandler(fateServer);

app.all('/fate', fateHandler);
app.all('/fate/*', fateHandler);

export default app;
