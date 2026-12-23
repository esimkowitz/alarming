import type { Alarm as DbAlarm, ScanTarget as DbScanTarget } from './db/schema';

// Challenge types
export type ChallengeType = 'math' | 'memory' | 'qr' | 'nfc';
export type ChallengeLevel = 'easy' | 'medium' | 'hard';
export type ScanTargetType = 'qr' | 'barcode' | 'nfc';

export interface Challenge {
  type: ChallengeType;
  level: ChallengeLevel;
  targetIds: string[]; // Accepted scan targets, for QR and NFC
}

// Parsed alarm (with JSON fields parsed)
export interface Alarm extends Omit<DbAlarm, 'repeatDays' | 'challenges'> {
  repeatDays: number[];
  challenges: Challenge[]; // In the order they must be completed. Empty = no challenge
}

// Re-export database types
export type { DbAlarm, DbScanTarget };
export type ScanTarget = DbScanTarget;

// Active alarm state (runtime, not persisted)
export interface ActiveAlarmState {
  alarmId: string;
  /** iOS only: counted by the native engine */
  snoozesLeft?: number;
  /** iOS only: the challenge's sound is playing, but the media volume is very low */
  soundIsQuiet?: boolean;
  /** iOS only: when the wake-up check rings, while waiting for it (ISO timestamp) */
  wakeCheckAt?: string | null;
  snoozeCount: number;
  isMuted: boolean;
  challengeStartedAt: string | null;
  // Challenge mode state (when user taps Stop with a challenge configured)
  inChallengeMode: boolean;
  challengeDeadline: string | null; // ISO timestamp for 60s timeout
  /** How many of its challenges are finished, so also the number of the current one */
  challengesDone: number;
  challengeAttempts: number; // Count of challenge timeout re-rings
}

// Settings/defaults
export interface AppSettings {
  defaultChallenges: Challenge[];
  defaultSnoozeDurationMinutes: number;
  defaultMaxSnoozes: number;
  defaultMuteWhileSolving: boolean;
  defaultSoundId: string;
  defaultVolume: number;
  defaultFadeInSeconds: number;
  defaultWakeCheckMinutes: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultChallenges: [],
  defaultSnoozeDurationMinutes: 10,
  defaultMaxSnoozes: 3,
  defaultMuteWhileSolving: false,
  defaultSoundId: 'bell',
  defaultVolume: 1,
  defaultFadeInSeconds: 0,
  defaultWakeCheckMinutes: 0,
};

// Helper to parse alarm from DB
export function parseAlarm(dbAlarm: DbAlarm): Alarm {
  return {
    ...dbAlarm,
    repeatDays: JSON.parse(dbAlarm.repeatDays) as number[],
    challenges: JSON.parse(dbAlarm.challenges) as Challenge[],
  };
}

// Helper to serialize alarm for DB
export function serializeAlarm(alarm: Alarm): DbAlarm {
  return {
    ...alarm,
    repeatDays: JSON.stringify(alarm.repeatDays),
    challenges: JSON.stringify(alarm.challenges),
  };
}
