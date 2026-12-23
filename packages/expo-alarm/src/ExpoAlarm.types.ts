export interface AlarmSchedule {
  type: 'relative';
  /** Hour of day (0-23) */
  hour: number;
  /** Minute of hour (0-59) */
  minute: number;
  /** Days of week to repeat (0=Sunday, 6=Saturday). Empty array = one-time alarm */
  repeatDays: number[];
}

export interface AlarmConfig {
  id: string;
  schedule: AlarmSchedule;
  label: string;
  /** Name of a bundled sound, without its extension */
  soundId: string;
  /** Android only. iOS uses maxSnoozes. */
  snoozeEnabled: boolean;
  snoozeDurationMinutes: number;
  maxSnoozes: number;
  /** The first challenge, or 'none' */
  challengeType: 'none' | 'qr' | 'nfc' | 'math' | 'memory';
}

/** What the app should be showing because of an alarm (iOS). */
export interface AlarmSession {
  alarmId: string;
  phase: 'ringing' | 'challenge';
  snoozesLeft: number;
  /** When it rings again unless the challenge is finished (Unix ms) */
  deadline: number | null;
}

export type AuthorizationStatus = 'notDetermined' | 'authorized' | 'denied';

/** Sent when an alarm starts ringing (Android). */
export interface AlarmFiredEvent {
  id: string;
  /** Unix ms */
  firedAt: number;
  isSnooze: boolean;
}

/** Sent when Stop is pressed on an alarm with a challenge (Android). */
export interface ChallengeStartedEvent {
  alarmId: string;
  /** Unix ms */
  deadline: number;
}
