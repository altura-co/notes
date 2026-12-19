import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import schema from './schema.ts';

const file = resolve(process.env.FASTNOTE_DB ?? 'data/fastnote.db');
mkdirSync(dirname(file), { recursive: true });

const sqlite = new Database(file);
sqlite.pragma('journal_mode = WAL');

const db = drizzle({ client: sqlite, schema });

migrate(db, { migrationsFolder: resolve(import.meta.dirname, 'migrations') });

export default db;
