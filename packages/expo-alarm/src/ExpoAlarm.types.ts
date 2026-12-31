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
  maxSnoozes: number;
  /** How many challenges have to be finished, one after the other */
  challengeCount: number;
  /** 0 to 1, relative to the system's alarm volume. Never fully silent. */
  volume: number;
  /** How long the sound takes to reach `volume`. 0 for no fade. */
  fadeInSeconds: number;
  /** Keep playing while the challenge is open. iOS plays it at the media volume, which goes up meanwhile. */
  soundInChallenge: boolean;
  /** How long after the alarm is over to ask "Are you awake?". 0 to not ask. */
  wakeCheckMinutes: number;
}

/** What the app should be showing because of an alarm. */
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
  /** The challenge's sound is playing, but the media volume is very low (iOS) */
  soundIsQuiet: boolean;
  /** Whether the challenge plays a sound: as the alarm says, unless switched on the challenge page */
  soundInChallenge: boolean;
  /** A challenge comes before the end of the alarm */
  asksForChallenge: boolean;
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

/** With `notificationOnly`, a locked phone may stay dark while the alarm rings (Android). */
export type ScreenAccess = AuthorizationStatus | 'notificationOnly';

/** What can be set about an alarm outside the app. */
export interface OutsideAlarm {
  hour: number;
  minute: number;
  repeatDays: number[];
  /** "Alarm" for one without a name */
  name: string;
  maxSnoozes: number;
  enabled: boolean;
}

/**
 * What Siri, Shortcuts or Control Center did to an alarm that the database has not saved (iOS).
 *
 * created: the settings for a new alarm are the rest of it. It may be saved already, and changed since.
 * switched: only `enabled` is new.
 */
export type OutsideChange = { id: string; revision: number } & (
  | ({ kind: 'created' | 'edited' | 'switched' } & OutsideAlarm)
  | { kind: 'deleted' }
);

/** An alarm that is snoozed (iOS). */
export interface Snooze {
  alarmId: string;
  /** When it rings again, in milliseconds since 1970 */
  until: number;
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
