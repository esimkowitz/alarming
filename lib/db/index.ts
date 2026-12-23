import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { migrateDatabase } from './migrate';
import * as schema from './schema';

const DATABASE_NAME = 'alarming.db';

// Open database synchronously
const expoDb = openDatabaseSync(DATABASE_NAME);

// Create Drizzle instance
export const db = drizzle(expoDb, { schema });

// Bring the schema up to date. Must finish before anything reads the database.
export async function initializeDatabase(): Promise<void> {
  await migrateDatabase(db);
}

export { schema };
