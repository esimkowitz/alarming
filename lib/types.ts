import type { Alarm as DbAlarm, ScanTarget as DbScanTarget } from './db/schema';

export type ChallengeType = 'math' | 'memory' | 'qr' | 'nfc' | 'typing' | 'maze';
export type ChallengeLevel = 'easy' | 'medium' | 'hard';
export type ScanTargetType = 'qr' | 'barcode' | 'nfc';

export interface Challenge {
  type: ChallengeType;
  level: ChallengeLevel;
  targetIds: string[]; // Accepted scan targets, for QR and NFC
  text?: string; // For typing: the user's own sentence, in place of a built-in one
}

/** Why a challenge could not be done */
export type FallbackReason =
  | 'codeMissing'
  | 'cameraOff'
  | 'noCodeLeft'
  | 'tagMissing' // Or it can't be read
  | 'nfcOff'
  | 'noTagLeft'
  | 'screenReader' // The maze cannot be seen
  | 'cannotDrag'
  | 'cannotType';

/** How a challenge was solved, for the wake log */
export interface ChallengeResult {
  /** Wrong answers, wrong codes, or pairs that were none */
  mistakes: number;
  /** What was solved in its place, if it could not be done */
  fallback?: Pick<Challenge, 'type' | 'level'> & { reason: FallbackReason };
}

/** An alarm with its JSON fields parsed */
export interface Alarm extends Omit<DbAlarm, 'repeatDays' | 'challenges'> {
  repeatDays: number[];
  challenges: Challenge[]; // In the order they must be completed. Empty = no challenge
}

export type { DbAlarm, DbScanTarget };
export type ScanTarget = DbScanTarget;

/** The alarm that is ringing, or waiting for something. Not saved. */
export interface ActiveAlarmState {
  alarmId: string;
  snoozesLeft: number;
  /** iOS only: the challenge's sound is playing, but the media volume is very low */
  soundIsQuiet: boolean;
  /** When the wake-up check rings, while waiting for it (ISO timestamp) */
  wakeCheckAt: string | null;
  /** Stop was pressed and its challenges are not finished */
  inChallengeMode: boolean;
  /** When it rings again (ISO timestamp) */
  challengeDeadline: string | null;
  /** How many of its challenges are finished, so also the number of the current one */
  challengesDone: number;
}

export interface AppSettings {
  defaultChallenges: Challenge[];
  defaultSnoozeDurationMinutes: number;
  defaultMaxSnoozes: number;
  defaultMuteWhileSolving: boolean;
  defaultSoundId: string;
  defaultVolume: number;
  defaultFadeInSeconds: number;
  defaultWakeCheckMinutes: number;
  hasSeenWelcome: boolean;
  /** Finished, skipped or saved past */
  hasSeenTips: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  defaultChallenges: [],
  defaultSnoozeDurationMinutes: 10,
  defaultMaxSnoozes: 3,
  defaultMuteWhileSolving: false,
  defaultSoundId: 'argon',
  defaultVolume: 1,
  defaultFadeInSeconds: 0,
  defaultWakeCheckMinutes: 0,
  hasSeenWelcome: false,
  hasSeenTips: false,
};

/** The parts of an alarm the editor can change */
export type AlarmForm = Omit<Alarm, 'id' | 'enabled' | 'createdAt' | 'updatedAt'>;

export const NEW_ALARM: AlarmForm = {
  label: 'Alarm',
  hour: 7,
  minute: 0,
  repeatDays: [],
  soundId: DEFAULT_SETTINGS.defaultSoundId,
  volume: DEFAULT_SETTINGS.defaultVolume,
  fadeInSeconds: DEFAULT_SETTINGS.defaultFadeInSeconds,
  snoozeDurationMinutes: DEFAULT_SETTINGS.defaultSnoozeDurationMinutes,
  maxSnoozes: DEFAULT_SETTINGS.defaultMaxSnoozes,
  challenges: DEFAULT_SETTINGS.defaultChallenges,
  wakeCheckMinutes: DEFAULT_SETTINGS.defaultWakeCheckMinutes,
  muteWhileSolving: DEFAULT_SETTINGS.defaultMuteWhileSolving,
};

/** What new alarms start with, as chosen in Settings */
export type AlarmDefaults = Pick<
  AlarmForm,
  | 'soundId'
  | 'volume'
  | 'fadeInSeconds'
  | 'snoozeDurationMinutes'
  | 'maxSnoozes'
  | 'wakeCheckMinutes'
>;

export const alarmDefaults = (settings: AppSettings): AlarmDefaults => ({
  soundId: settings.defaultSoundId,
  volume: settings.defaultVolume,
  fadeInSeconds: settings.defaultFadeInSeconds,
  snoozeDurationMinutes: settings.defaultSnoozeDurationMinutes,
  maxSnoozes: settings.defaultMaxSnoozes,
  wakeCheckMinutes: settings.defaultWakeCheckMinutes,
});

/** The other way round: `soundId` is saved as `defaultSoundId` */
export const toSettings = (changes: Partial<AlarmDefaults>): Partial<AppSettings> =>
  Object.fromEntries(
    Object.entries(changes).map(([key, value]) => [
      `default${key[0].toUpperCase()}${key.slice(1)}`,
      value,
    ])
  );

export function parseAlarm(dbAlarm: DbAlarm): Alarm {
  return {
    ...dbAlarm,
    repeatDays: JSON.parse(dbAlarm.repeatDays) as number[],
    challenges: JSON.parse(dbAlarm.challenges) as Challenge[],
  };
}

export function serializeAlarm(alarm: Alarm): DbAlarm {
  return {
    ...alarm,
    repeatDays: JSON.stringify(alarm.repeatDays),
    challenges: JSON.stringify(alarm.challenges),
  };
}
