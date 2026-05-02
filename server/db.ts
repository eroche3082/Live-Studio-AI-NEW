import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

// Required for WebSocket connections with Neon DB in serverless environments
neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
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
        firebase_uid TEXT UNIQUE,
        replit_id TEXT UNIQUE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        membership TEXT NOT NULL DEFAULT 'creator_basic',
        stripe_customer_id TEXT,
        stripe_subscription_id TEXT,
        preferences JSONB NOT NULL DEFAULT '{}'
      );
      ALTER TABLE users ADD COLUMN IF NOT EXISTS replit_id TEXT UNIQUE;
    `);
    console.log('[db] Migrations complete');
  } catch (e) {
    console.error('[db] Migration warning:', e);
  }
}
