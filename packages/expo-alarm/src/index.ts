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

type ExpoAlarmEvents = {
  onAlarmFired: (event: AlarmFiredEvent) => void;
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
  stopAlarmSound(): void;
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

/**
 * Stop the native alarm sound playback.
 *
 * iOS only - stops AVFoundation audio playback started by the native alarm scheduler.
 */
export function stopAlarmSound(): void {
  ExpoAlarmModule.stopAlarmSound();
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
