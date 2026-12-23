import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from './migrations.generated';

/** Bring the database up to the current schema. Safe to run on every launch. */
export async function migrateDatabase<TSchema extends Record<string, unknown>>(
  db: ExpoSQLiteDatabase<TSchema>
): Promise<void> {
  await migrate(db, migrations);
}
