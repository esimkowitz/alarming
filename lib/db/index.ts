import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { migrateDatabase } from './migrate';
import * as schema from './schema';

export const db = drizzle(openDatabaseSync('alarming.db'), { schema });

/** Must finish before anything reads the database. */
export async function initializeDatabase(): Promise<void> {
  await migrateDatabase(db);
}

export { schema };
