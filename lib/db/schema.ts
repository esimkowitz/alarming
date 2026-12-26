import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const alarms = sqliteTable('alarms', {
  id: text('id').primaryKey(),
  /** Empty if nobody named it: `nameOf` is what to show. The default is older, and never used. */
  label: text('label').notNull().default('Alarm'),
  hour: integer('hour').notNull(), // 0-23
  minute: integer('minute').notNull(), // 0-59
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  repeatDays: text('repeat_days').notNull().default('[]'), // JSON array: [0,1,2,3,4,5,6]

  soundId: text('sound_id').notNull().default('argon'),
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

/** Codes and tags to find */
export const scanTargets = sqliteTable('scan_targets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['qr', 'barcode', 'nfc'] }).notNull(),
  value: text('value').notNull(), // Content of the code, or NFC tag ID
  createdAt: text('created_at').notNull(),
});

/**
 * What happened to each alarm: every ring, snooze and answer, for streaks and stats. Kept forever.
 * Single events and not totals, so that a new stat also works for past mornings.
 */
export const wakeLog = sqliteTable('wake_log', {
  id: text('id').primaryKey(),
  /** The same from the first ring until the alarm is over */
  morningId: text('morning_id').notNull(),
  /** Null once a deleted alarm is forgotten */
  alarmId: text('alarm_id'),
  alarmLabel: text('alarm_label'),
  kind: text('kind', {
    enum: ['rang', 'snoozed', 'stopped', 'solved', 'up', 'awake', 'missed', 'switchedOff'],
  }).notNull(),
  at: integer('at').notNull(), // Milliseconds since 1970
  utcOffsetMinutes: integer('utc_offset_minutes').notNull(), // So that 7:00 stays 7:00 after a flight
  challenge: text('challenge'), // JSON: type and level the alarm asked for, once it is solved
  /** JSON: type and level of what was solved in its place, and the reason. Null if nothing was. */
  fallback: text('fallback'),
  /** While solving it. Null for everything else, and for mornings before this was counted. */
  mistakes: integer('mistakes'),
  forgetAt: integer('forget_at'), // When to erase the alarm's name, after it was deleted
});

/**
 * What the phone's motion said about a morning (iOS). In its own table, because these are results and
 * not events. The motion itself is never kept.
 */
export const morningMotion = sqliteTable('morning_motion', {
  morningId: text('morning_id').primaryKey(),
  /** Milliseconds since 1970. Null is unknown, not "stayed in bed". */
  firstStepsAt: integer('first_steps_at'),
  wentBackAt: integer('went_back_at'),
  checkedAt: integer('checked_at').notNull(),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(), // JSON
});

export type Alarm = typeof alarms.$inferSelect;
export type ScanTarget = typeof scanTargets.$inferSelect;
export type WakeLogRow = typeof wakeLog.$inferSelect;
export type MorningMotion = typeof morningMotion.$inferSelect;
