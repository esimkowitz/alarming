import { drizzle } from 'drizzle-orm/expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { DatabaseSync } from 'node:sqlite';
import { wrapDatabase } from '../../__mocks__/expo-sqlite';
import { migrateDatabase } from './migrate';

/** The tables exactly as the app created them before it had migrations. */
const TABLES_BEFORE_MIGRATIONS = `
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
`;

function openEmpty() {
  const raw = new DatabaseSync(':memory:');
  const db = drizzle(wrapDatabase(raw) as unknown as SQLiteDatabase);
  return { raw, migrate: () => migrateDatabase(db) };
}

function openExisting() {
  const opened = openEmpty();
  opened.raw.exec(TABLES_BEFORE_MIGRATIONS);
  return opened;
}

type Opened = ReturnType<typeof openEmpty>;

function insertOldAlarm(
  { raw }: Opened,
  challengeType: string,
  challengeConfig: object = {},
  soundId = 'classic'
) {
  raw
    .prepare(
      `INSERT INTO alarms (id, label, hour, minute, enabled, repeat_days, sound_id, volume,
         snooze_duration_minutes, max_snoozes, challenge_type, challenge_config,
         mute_while_solving, created_at, updated_at)
       VALUES ('a1', 'Work', 6, 45, 0, '[1,2]', ?, 0.4, 5, 2, ?, ?, 0, 'c', 'u')`
    )
    .run(soundId, challengeType, JSON.stringify(challengeConfig));
}

function readAlarm({ raw }: Opened) {
  return { ...raw.prepare('SELECT * FROM alarms').get() } as Record<string, unknown>;
}

const columnsOf = ({ raw }: Opened, table: string) =>
  raw
    .prepare(`SELECT name, type, "notnull", dflt_value, pk FROM pragma_table_info('${table}')`)
    .all()
    .map((column) => ({ ...column }));

test('an existing alarm keeps all its other settings', async () => {
  const db = openExisting();
  insertOldAlarm(db, 'none');

  await db.migrate();

  expect(readAlarm(db)).toEqual({
    id: 'a1',
    label: 'Work',
    hour: 6,
    minute: 45,
    enabled: 0,
    repeat_days: '[1,2]',
    sound_id: 'classic',
    volume: 0.4,
    fade_in_seconds: 0,
    wake_check_minutes: 0,
    snooze_duration_minutes: 5,
    max_snoozes: 2,
    challenges: '[]',
    mute_while_solving: 0,
    created_at: 'c',
    updated_at: 'u',
  });
});

test.each([
  ['no challenge', 'none', {}, []],
  [
    'easy math',
    'math',
    { mathDifficulty: 'easy', mathCount: 5 },
    [{ type: 'math', level: 'easy', targetIds: [] }],
  ],
  [
    'medium math',
    'math',
    { mathDifficulty: 'medium' },
    [{ type: 'math', level: 'medium', targetIds: [] }],
  ],
  [
    'a 3x4 memory grid',
    'memory',
    { memoryGridSize: '3x4' },
    [{ type: 'memory', level: 'easy', targetIds: [] }],
  ],
  [
    'a 4x4 memory grid',
    'memory',
    { memoryGridSize: '4x4' },
    [{ type: 'memory', level: 'medium', targetIds: [] }],
  ],
  [
    'a 4x6 memory grid',
    'memory',
    { memoryGridSize: '4x6' },
    [{ type: 'memory', level: 'hard', targetIds: [] }],
  ],
  [
    'a challenge with no options saved',
    'math',
    {},
    [{ type: 'math', level: 'easy', targetIds: [] }],
  ],
  [
    // The editor saved every option, whichever challenge was picked
    'memory with leftover math options',
    'memory',
    { mathDifficulty: 'medium', mathCount: 3, memoryGridSize: '3x4' },
    [{ type: 'memory', level: 'easy', targetIds: [] }],
  ],
  [
    'QR codes with targets',
    'qr',
    { targetIds: ['t1', 't2'] },
    [{ type: 'qr', level: 'easy', targetIds: ['t1', 't2'] }],
  ],
])('converts %s to the challenge list', async (_name, type, config, expected) => {
  const db = openExisting();
  insertOldAlarm(db, type, config);

  await db.migrate();

  expect(JSON.parse(readAlarm(db).challenges as string)).toEqual(expected);
});

test.each([
  'alarm_tone',
  'beeps',
  'cause_for_alarm',
  'cheerful',
  'electronic',
  'gentle',
  'good_morning',
  'short_beep',
  'sony',
  'vintage',
])('an alarm using the removed sound %s switches to Bell', async (soundId) => {
  const db = openExisting();
  insertOldAlarm(db, 'none', {}, soundId);
  db.raw.prepare(`INSERT INTO settings VALUES ('defaultSoundId', ?)`).run(JSON.stringify(soundId));

  await db.migrate();

  expect(readAlarm(db).sound_id).toBe('bell');
  expect({ ...db.raw.prepare('SELECT * FROM settings').get() }).toEqual({
    key: 'defaultSoundId',
    value: '"bell"',
  });
});

test.each(['bugle', 'man_laughing', 'quest'])(
  'an alarm using the removed sound %s switches to Argon',
  async (soundId) => {
    const db = openExisting();
    insertOldAlarm(db, 'none', {}, soundId);
    db.raw
      .prepare(`INSERT INTO settings VALUES ('defaultSoundId', ?)`)
      .run(JSON.stringify(soundId));

    await db.migrate();

    expect(readAlarm(db).sound_id).toBe('argon');
    expect({ ...db.raw.prepare('SELECT * FROM settings').get() }).toEqual({
      key: 'defaultSoundId',
      value: '"argon"',
    });
  }
);

test('an alarm that was called Alarm for want of a name has none now', async () => {
  const db = openExisting();
  insertOldAlarm(db, 'none');
  db.raw.exec("UPDATE alarms SET label = 'Alarm'");

  await db.migrate();

  expect(readAlarm(db).label).toBe('');
});

test('a new alarm row gets the default sound', async () => {
  const db = openEmpty();

  await db.migrate();

  expect(columnsOf(db, 'alarms').find((column) => column.name === 'sound_id')).toMatchObject({
    dflt_value: "'argon'",
  });
});

test('a new install and an upgraded one end up with the same tables', async () => {
  const fresh = openEmpty();
  const upgraded = openExisting();

  await fresh.migrate();
  await upgraded.migrate();

  expect(columnsOf(fresh, 'alarms')).toEqual(columnsOf(upgraded, 'alarms'));
  expect(columnsOf(fresh, 'wake_log')).toEqual(columnsOf(upgraded, 'wake_log'));
  expect(columnsOf(fresh, 'wake_log')).not.toEqual([]);
  expect(columnsOf(fresh, 'morning_motion')).toEqual(columnsOf(upgraded, 'morning_motion'));
  expect(columnsOf(fresh, 'morning_motion')).not.toEqual([]);
});

test('an alarm that is called Alarm later keeps its name', async () => {
  const db = openExisting();
  insertOldAlarm(db, 'none');
  await db.migrate();
  db.raw.exec("UPDATE alarms SET label = 'Alarm'");

  await db.migrate();

  expect(readAlarm(db).label).toBe('Alarm');
});

test('migrating again changes nothing', async () => {
  const db = openExisting();
  insertOldAlarm(db, 'math', { mathDifficulty: 'medium' });

  await db.migrate();
  const afterFirst = readAlarm(db);
  await db.migrate();

  expect(readAlarm(db)).toEqual(afterFirst);
});
