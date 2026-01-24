import type { Alarm as DbAlarm, ScanTarget as DbScanTarget } from './db/schema';

// Challenge types
export type ChallengeType = 'none' | 'qr' | 'nfc' | 'math' | 'memory';
export type MathDifficulty = 'easy' | 'medium';
export type MemoryGridSize = '3x4' | '4x4' | '4x6';
export type ScanTargetType = 'qr' | 'nfc';

export interface ChallengeConfig {
  targetIds?: string[];
  mathDifficulty?: MathDifficulty;
  mathCount?: number;
  memoryGridSize?: MemoryGridSize;
}

// Parsed alarm (with JSON fields parsed)
export interface Alarm extends Omit<DbAlarm, 'repeatDays' | 'challengeConfig'> {
  repeatDays: number[];
  challengeConfig: ChallengeConfig;
}

// Re-export database types
export type { DbAlarm, DbScanTarget };
export type ScanTarget = DbScanTarget;

// Active alarm state (runtime, not persisted)
export interface ActiveAlarmState {
  alarmId: string;
  snoozeCount: number;
  isMuted: boolean;
  challengeStartedAt: string | null;
  // Challenge mode state (when user taps Stop with a challenge configured)
  inChallengeMode: boolean;
  challengeDeadline: string | null; // ISO timestamp for 60s timeout
  challengeAttempts: number; // Count of challenge timeout re-rings
}

// Settings/defaults
export interface AppSettings {
  defaultChallengeType: ChallengeType;
  defaultMathDifficulty: MathDifficulty;
  defaultMathCount: number;
  defaultMemoryGridSize: MemoryGridSize;
  defaultSnoozeDurationMinutes: number;
  defaultMaxSnoozes: number;
  defaultMuteWhileSolving: boolean;
  defaultSoundId: string;
  defaultVolume: number;
  fadeInEnabled: boolean;
  fadeInDurationSeconds: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultChallengeType: 'none',
  defaultMathDifficulty: 'easy',
  defaultMathCount: 3,
  defaultMemoryGridSize: '3x4',
  defaultSnoozeDurationMinutes: 10,
  defaultMaxSnoozes: 3,
  defaultMuteWhileSolving: true,
  defaultSoundId: 'bell',
  defaultVolume: 1,
  fadeInEnabled: false,
  fadeInDurationSeconds: 10,
};

// Helper to parse alarm from DB
export function parseAlarm(dbAlarm: DbAlarm): Alarm {
  return {
    ...dbAlarm,
    repeatDays: JSON.parse(dbAlarm.repeatDays) as number[],
    challengeConfig: JSON.parse(dbAlarm.challengeConfig) as ChallengeConfig,
  };
}

// Helper to serialize alarm for DB
export function serializeAlarm(alarm: Alarm): DbAlarm {
  return {
    ...alarm,
    repeatDays: JSON.stringify(alarm.repeatDays),
    challengeConfig: JSON.stringify(alarm.challengeConfig),
  };
}
