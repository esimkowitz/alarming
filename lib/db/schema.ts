import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// Alarm table
export const alarms = sqliteTable('alarms', {
  id: text('id').primaryKey(),
  label: text('label').notNull().default('Alarm'),
  hour: integer('hour').notNull(), // 0-23
  minute: integer('minute').notNull(), // 0-59
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  repeatDays: text('repeat_days').notNull().default('[]'), // JSON array: [0,1,2,3,4,5,6]

  soundId: text('sound_id').notNull().default('early-sunrise'),
  volume: real('volume').notNull().default(1), // 0-1

  snoozeDurationMinutes: integer('snooze_duration_minutes').notNull().default(10),
  maxSnoozes: integer('max_snoozes').notNull().default(3), // 0-10

  challengeType: text('challenge_type', {
    enum: ['none', 'qr', 'nfc', 'math', 'memory'],
  })
    .notNull()
    .default('none'),
  challengeConfig: text('challenge_config').notNull().default('{}'), // JSON object

  muteWhileSolving: integer('mute_while_solving', { mode: 'boolean' }).notNull().default(true),

  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// Scan targets table (QR codes and NFC tags)
export const scanTargets = sqliteTable('scan_targets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['qr', 'nfc'] }).notNull(),
  value: text('value').notNull(), // QR content or NFC tag ID
  createdAt: text('created_at').notNull(),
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
export type Setting = typeof settings.$inferSelect;
