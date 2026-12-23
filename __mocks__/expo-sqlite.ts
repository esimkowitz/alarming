import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

/**
 * Runs the app's database code against Node's built-in SQLite, so tests cover
 * the real SQL. Implements only the calls Drizzle's Expo driver makes.
 *
 * Loaded through process.getBuiltinModule because Jest 29 cannot require
 * built-ins that exist only under the `node:` prefix.
 */
const { DatabaseSync: NodeDatabase } = process.getBuiltinModule('node:sqlite');

export function wrapDatabase(db: DatabaseSync) {
  return {
    execSync: (sql: string) => db.exec(sql),
    prepareSync: (sql: string) => {
      const statement = db.prepare(sql);
      return {
        executeSync: (params: SQLInputValue[]) => {
          if (statement.columns().length > 0) {
            const rows = statement.all(...params);
            return {
              changes: 0,
              lastInsertRowId: 0,
              getAllSync: () => rows,
              getFirstSync: () => rows[0] ?? null,
            };
          }
          const { changes, lastInsertRowid } = statement.run(...params);
          return {
            changes: Number(changes),
            lastInsertRowId: Number(lastInsertRowid),
            getAllSync: () => [],
            getFirstSync: () => null,
          };
        },
        executeForRawResultSync: (params: SQLInputValue[]) => {
          statement.setReturnArrays(true);
          const rows = statement.all(...params);
          return { getAllSync: () => rows, getFirstSync: () => rows[0] ?? null };
        },
      };
    },
  };
}

export function openDatabaseSync() {
  return wrapDatabase(new NodeDatabase(':memory:'));
}
