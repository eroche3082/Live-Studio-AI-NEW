import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

const { Pool } = pg;

function buildDatabaseUrl(): string {
  const { PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE, DATABASE_URL } = process.env;
  if (PGHOST && PGUSER && PGPASSWORD && PGDATABASE) {
    return `postgresql://${PGUSER}:${encodeURIComponent(PGPASSWORD)}@${PGHOST}:${PGPORT || '5432'}/${PGDATABASE}`;
  }
  if (DATABASE_URL) return DATABASE_URL;
  throw new Error("No database configuration found. Set DATABASE_URL or PG* environment variables.");
}

const connectionString = buildDatabaseUrl();
export const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});
export const db = drizzle(pool, { schema });

export async function runMigrations() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        display_name TEXT,
        avatar_url TEXT,
        replit_id TEXT UNIQUE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        membership TEXT NOT NULL DEFAULT 'creator_basic',
        stripe_customer_id TEXT,
        stripe_subscription_id TEXT,
        preferences JSONB NOT NULL DEFAULT '{}'
      );
      ALTER TABLE users ADD COLUMN IF NOT EXISTS replit_id TEXT UNIQUE;
      ALTER TABLE users DROP COLUMN IF EXISTS firebase_uid;
    `);
    console.log('[db] Migrations complete');
  } catch (e) {
    console.error('[db] Migration warning:', e);
  }
}
