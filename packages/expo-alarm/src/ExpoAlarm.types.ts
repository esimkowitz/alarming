export interface AlarmSchedule {
  /** Hour of day (0-23) */
  hour: number;
  /** Minute of hour (0-59) */
  minute: number;
  /** Days of week to repeat (0=Sunday, 6=Saturday). Empty array = one-time alarm */
  repeatDays: number[];
}

export interface AlarmConfig {
  id: string;
  /** Whether it is switched on */
  enabled: boolean;
  /** iOS only. What widgets call it */
  title: string;
  schedule: AlarmSchedule;
  label: string;
  /** Name of a bundled sound, without its extension */
  soundId: string;
  snoozeDurationMinutes: number;
  /** iOS only */
  maxSnoozes: number;
  /** How many challenges have to be finished, one after the other */
  challengeCount: number;
  /** iOS only. 0 to 1, relative to the system's alarm volume. Never fully silent. */
  volume: number;
  /** iOS only. How long the sound takes to reach `volume`. 0 for no fade. */
  fadeInSeconds: number;
  /** iOS only. Keep playing while the challenge is open, at the media volume. */
  soundInChallenge: boolean;
  /** iOS only. How long after the alarm is over to ask "Are you awake?". 0 to not ask. */
  wakeCheckMinutes: number;
}

/** What the app should be showing because of an alarm (iOS). */
export interface AlarmSession {
  alarmId: string;
  /**
   * - `check`: asking whether the user is awake
   * - `waiting`: nothing to show yet, but the wake-up check rings at `deadline`
   */
  phase: 'ringing' | 'challenge' | 'check' | 'waiting';
  snoozesLeft: number;
  /** How many of its challenges are finished */
  challengesDone: number;
  /** When it rings again unless the user answers (Unix ms) */
  deadline: number | null;
  /** The challenge's sound is playing, but the media volume is very low */
  soundIsQuiet: boolean;
}

/** The streak as the app counted it, for a widget (iOS). */
export interface StreakSnapshot {
  current: number;
  longest: number;
  /** The last day counted, such as '2026-12-22', or null */
  day: string | null;
  /** Whether the user got up that day */
  dayUp: boolean;
}

export type AuthorizationStatus = 'notDetermined' | 'authorized' | 'denied';

/** `unavailable` if the phone cannot tell, or its owner may not decide this. */
export type MotionStatus = AuthorizationStatus | 'unavailable';

/** What the phone's motion says about a morning. Null is unknown, and never means "stayed in bed". */
export interface MotionResult {
  /** Milliseconds since 1970 */
  firstStepsAt: number | null;
  wentBackAt: number | null;
}

/** Sent when an alarm starts ringing (Android). */
export interface AlarmFiredEvent {
  id: string;
}

/** Sent when Stop is pressed on an alarm with a challenge (Android). */
export interface ChallengeStartedEvent {
  alarmId: string;
}

/** One thing that happened to an alarm. `WakeEvent.swift` explains the kinds. */
export interface WakeEvent {
  id: string;
  /** The same for everything from the first ring until the alarm is over */
  morning: string;
  alarmId: string;
  label: string;
  kind: 'rang' | 'snoozed' | 'stopped' | 'solved' | 'up' | 'awake' | 'missed' | 'switchedOff';
  /** Milliseconds since 1970 */
  at: number;
  utcOffsetMinutes: number;
  /** Which challenge was solved, from 0 */
  number?: number | null;
  /** What `finishChallenge` was given to remember */
  details?: string | null;
}
