import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

const DATABASE_NAME = 'alarming.db';

// Open database synchronously
const expoDb = openDatabaseSync(DATABASE_NAME);

// Create Drizzle instance
export const db = drizzle(expoDb, { schema });

// Initialize database with schema
export function initializeDatabase() {
  expoDb.execSync(`
    CREATE TABLE IF NOT EXISTS alarms (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL DEFAULT 'Alarm',
      hour INTEGER NOT NULL,
      minute INTEGER NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      repeat_days TEXT NOT NULL DEFAULT '[]',
      sound_id TEXT NOT NULL DEFAULT 'early-sunrise',
      volume REAL NOT NULL DEFAULT 1,
      snooze_duration_minutes INTEGER NOT NULL DEFAULT 10,
      max_snoozes INTEGER NOT NULL DEFAULT 3,
      challenge_type TEXT NOT NULL DEFAULT 'none',
      challenge_config TEXT NOT NULL DEFAULT '{}',
      mute_while_solving INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scan_targets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      value TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export { schema };
