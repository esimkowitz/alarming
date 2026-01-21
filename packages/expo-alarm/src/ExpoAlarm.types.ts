/**
 * Alarm schedule configuration
 */
export interface AlarmSchedule {
  type: 'relative';
  /** Hour of day (0-23) */
  hour: number;
  /** Minute of hour (0-59) */
  minute: number;
  /** Days of week to repeat (0=Sunday, 6=Saturday). Empty array = one-time alarm */
  repeatDays: number[];
}

/**
 * Configuration for scheduling an alarm
 */
export interface AlarmConfig {
  /** Unique identifier for this alarm */
  id: string;
  /** Schedule configuration */
  schedule: AlarmSchedule;
  /** Display label for the alarm */
  label?: string;
  /** Sound identifier (maps to app's sound assets) */
  soundId?: string;
  /** Whether snooze is enabled */
  snoozeEnabled?: boolean;
  /** Snooze duration in minutes (default: 10) */
  snoozeDurationMinutes?: number;
  /** Maximum number of snoozes allowed (default: 3, iOS only) */
  maxSnoozes?: number;
  /** Challenge type for this alarm (iOS only - determines stop button behavior) */
  challengeType?: 'none' | 'qr' | 'nfc' | 'math' | 'memory';
  /** Custom data passed back when alarm fires */
  data?: Record<string, unknown>;
}

/**
 * Information about a scheduled alarm
 */
export interface ScheduledAlarm {
  id: string;
  schedule: AlarmSchedule;
  label?: string;
  soundId?: string;
  /** Next fire date as Unix timestamp in milliseconds, null if not scheduled */
  nextFireDate: number | null;
}

/**
 * Event emitted when an alarm fires
 */
export interface AlarmFiredEvent {
  /** Alarm ID */
  id: string;
  /** Timestamp when alarm fired (Unix ms) */
  firedAt: number;
  /** Whether this is a snooze occurrence */
  isSnooze: boolean;
  /** Custom data from AlarmConfig */
  data?: Record<string, unknown>;
}

/**
 * Authorization status for alarm permissions
 */
export type AuthorizationStatus = 'notDetermined' | 'authorized' | 'denied' | 'restricted'; // iOS only

/**
 * Subscription returned by event listeners
 */
export interface Subscription {
  remove: () => void;
}
