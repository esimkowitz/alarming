import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// Alarm table
export const alarms = sqliteTable('alarms', {
  id: text('id').primaryKey(),
  label: text('label').notNull().default('Alarm'),
  hour: integer('hour').notNull(), // 0-23
  minute: integer('minute').notNull(), // 0-59
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  repeatDays: text('repeat_days').notNull().default('[]'), // JSON array: [0,1,2,3,4,5,6]

  soundId: text('sound_id').notNull().default('bell'),
  volume: real('volume').notNull().default(1), // 0-1
  fadeInSeconds: integer('fade_in_seconds').notNull().default(0),

  snoozeDurationMinutes: integer('snooze_duration_minutes').notNull().default(10),
  maxSnoozes: integer('max_snoozes').notNull().default(3), // 0-10

  challenges: text('challenges').notNull().default('[]'), // JSON array of Challenge, in order

  wakeCheckMinutes: integer('wake_check_minutes').notNull().default(0), // 0 = off

  muteWhileSolving: integer('mute_while_solving', { mode: 'boolean' }).notNull().default(true),

  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// Scan targets table (codes and tags to find)
export const scanTargets = sqliteTable('scan_targets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['qr', 'barcode', 'nfc'] }).notNull(),
  value: text('value').notNull(), // Content of the code, or NFC tag ID
  createdAt: text('created_at').notNull(),
});

// Finished wake-ups, for the streak and history. Keeps its own copy of the
// alarm's details so history survives the alarm being edited or deleted.
export const wakeEvents = sqliteTable('wake_events', {
  id: text('id').primaryKey(),
  alarmId: text('alarm_id').notNull(),
  alarmLabel: text('alarm_label').notNull(),
  rangAt: text('rang_at'), // Null when the app never learned the exact time
  challengeStartedAt: text('challenge_started_at'),
  finishedAt: text('finished_at').notNull(),
  challenges: text('challenges').notNull().default('[]'), // JSON array of Challenge
});

// Settings table (key-value store)
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(), // JSON encoded value
});

// Type inference
export type Alarm = typeof alarms.$inferSelect;
export type NewAlarm = typeof alarms.$inferInsert;
export type ScanTarget = typeof scanTargets.$inferSelect;
export type NewScanTarget = typeof scanTargets.$inferInsert;
export type WakeEvent = typeof wakeEvents.$inferSelect;
export type NewWakeEvent = typeof wakeEvents.$inferInsert;
export type Setting = typeof settings.$inferSelect;
