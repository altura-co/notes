import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  out: './server/db/migrations',
  schema: './server/db/schema.ts',
});
