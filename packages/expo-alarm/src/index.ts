import { requireNativeModule } from 'expo-modules-core';
import type { EventSubscription } from 'expo-modules-core';
import type {
  AlarmConfig,
  ScheduledAlarm,
  AlarmFiredEvent,
  AuthorizationStatus,
  Subscription,
} from './ExpoAlarm.types';

export * from './ExpoAlarm.types';
export { useAlarmEvent } from './useAlarmEvent';

export interface ChallengeStartedEvent {
  alarmId: string;
  deadline: number; // Unix timestamp in milliseconds
}

type ExpoAlarmEvents = {
  onAlarmFired: (event: AlarmFiredEvent) => void;
  onChallengeStarted: (event: ChallengeStartedEvent) => void;
};

interface ExpoAlarmModuleType {
  getAuthorizationStatus(): Promise<AuthorizationStatus>;
  requestAuthorization(): Promise<AuthorizationStatus>;
  scheduleAlarm(config: AlarmConfig): Promise<void>;
  cancelAlarm(id: string): Promise<void>;
  cancelAllAlarms(): Promise<void>;
  getScheduledAlarms(): Promise<ScheduledAlarm[]>;
  getScheduledAlarm(id: string): Promise<ScheduledAlarm | null>;
  snoozeAlarm(id: string, durationMinutes: number): Promise<void>;
  dismissAlarm(id: string): Promise<void>;
  stopAlarm(id: string, hasChallenge: boolean): Promise<void>;
  extendChallengeDeadline(id: string): Promise<void>;
  addListener<K extends keyof ExpoAlarmEvents>(
    eventName: K,
    listener: ExpoAlarmEvents[K]
  ): EventSubscription;
  removeListener<K extends keyof ExpoAlarmEvents>(eventName: K, listener: ExpoAlarmEvents[K]): void;
  removeAllListeners(eventName: keyof ExpoAlarmEvents): void;
}

const ExpoAlarmModule = requireNativeModule<ExpoAlarmModuleType>('ExpoAlarm');

// ============================================================================
// Authorization
// ============================================================================

/**
 * Get the current authorization status for scheduling alarms.
 *
 * - iOS: Checks AlarmKit authorization state
 * - Android: Checks if SCHEDULE_EXACT_ALARM permission is granted
 */
export async function getAuthorizationStatus(): Promise<AuthorizationStatus> {
  return ExpoAlarmModule.getAuthorizationStatus();
}

/**
 * Request authorization to schedule alarms.
 *
 * - iOS: Prompts for AlarmKit permission (or returns current state if already determined)
 * - Android: Opens system settings if exact alarm permission is needed (Android 12+)
 */
export async function requestAuthorization(): Promise<AuthorizationStatus> {
  return ExpoAlarmModule.requestAuthorization();
}

// ============================================================================
// Alarm Management
// ============================================================================

/**
 * Schedule an alarm.
 *
 * If an alarm with the same ID already exists, it will be replaced.
 */
export async function scheduleAlarm(config: AlarmConfig): Promise<void> {
  return ExpoAlarmModule.scheduleAlarm(config);
}

/**
 * Cancel a scheduled alarm by ID.
 */
export async function cancelAlarm(id: string): Promise<void> {
  return ExpoAlarmModule.cancelAlarm(id);
}

/**
 * Cancel all scheduled alarms.
 */
export async function cancelAllAlarms(): Promise<void> {
  return ExpoAlarmModule.cancelAllAlarms();
}

/**
 * Get all scheduled alarms.
 */
export async function getScheduledAlarms(): Promise<ScheduledAlarm[]> {
  return ExpoAlarmModule.getScheduledAlarms();
}

/**
 * Get a specific scheduled alarm by ID.
 */
export async function getScheduledAlarm(id: string): Promise<ScheduledAlarm | null> {
  return ExpoAlarmModule.getScheduledAlarm(id);
}

// ============================================================================
// Snooze / Dismiss
// ============================================================================

/**
 * Snooze an active alarm.
 *
 * @param id - The alarm ID
 * @param durationMinutes - Snooze duration (default: alarm's configured duration or 10 minutes)
 */
export async function snoozeAlarm(id: string, durationMinutes?: number): Promise<void> {
  return ExpoAlarmModule.snoozeAlarm(id, durationMinutes ?? 10);
}

/**
 * Dismiss an active alarm.
 *
 * For repeating alarms, this dismisses the current occurrence and the alarm
 * will fire again at the next scheduled time.
 */
export async function dismissAlarm(id: string): Promise<void> {
  return ExpoAlarmModule.dismissAlarm(id);
}

// ============================================================================
// Challenge-Aware Stop
// ============================================================================

/**
 * Stop an alarm with challenge awareness.
 *
 * - If hasChallenge is false: dismisses immediately
 * - If hasChallenge is true: schedules a 60s "challenge snooze" and emits onChallengeStarted
 *
 * @param id - The alarm ID
 * @param hasChallenge - Whether the alarm has a challenge configured
 */
export async function stopAlarm(id: string, hasChallenge: boolean): Promise<void> {
  return ExpoAlarmModule.stopAlarm(id, hasChallenge);
}

/**
 * Extend the challenge deadline by rescheduling the 60s timer.
 * Call this when the user interacts with the challenge to prevent timeout.
 * Includes debouncing (2s minimum between extensions).
 *
 * @param id - The alarm ID
 */
export async function extendChallengeDeadline(id: string): Promise<void> {
  return ExpoAlarmModule.extendChallengeDeadline(id);
}

// ============================================================================
// Events
// ============================================================================

/**
 * Add a listener for when alarms fire.
 *
 * @returns A subscription that can be removed with `.remove()`
 */
export function addAlarmFiredListener(callback: (event: AlarmFiredEvent) => void): Subscription {
  return ExpoAlarmModule.addListener('onAlarmFired', callback);
}

/**
 * Add a listener for when a challenge snooze is scheduled.
 * This is emitted when stopAlarm is called with hasChallenge=true.
 *
 * @returns A subscription that can be removed with `.remove()`
 */
export function addChallengeStartedListener(
  callback: (event: ChallengeStartedEvent) => void
): Subscription {
  return ExpoAlarmModule.addListener('onChallengeStarted', callback);
}
