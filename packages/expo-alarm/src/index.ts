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

/**
 * Event emitted when Stop button is pressed on Lock Screen UI.
 */
export interface StopPressedEvent {
  alarmId: string;
}

type ExpoAlarmEvents = {
  onAlarmFired: (event: AlarmFiredEvent) => void;
  onStopPressed: (event: StopPressedEvent) => void;
};

interface ExpoAlarmModuleType {
  getAuthorizationStatus(): Promise<AuthorizationStatus>;
  requestAuthorization(): Promise<AuthorizationStatus>;
  scheduleAlarm(config: AlarmConfig): Promise<void>;
  cancelAlarm(id: string): Promise<void>;
  cancelAlarmKitOnly(id: string): Promise<void>;
  cancelAllAlarms(): Promise<void>;
  getScheduledAlarms(): Promise<ScheduledAlarm[]>;
  getScheduledAlarm(id: string): Promise<ScheduledAlarm | null>;
  snoozeAlarm(id: string, durationMinutes: number): Promise<void>;
  dismissAlarm(id: string): Promise<void>;
  stopAlarmSound(): void;
  playAlarmSound(soundId: string, volume: number): void;
  // iOS snooze count management
  resetSnoozeCount(id: string): void;
  canSnooze(id: string, maxSnoozes: number): boolean;
  // iOS challenge state (set by StopAlarmIntent)
  getPendingChallengeAlarmId(): string | null;
  getChallengeStartTime(): number | null;
  clearChallengeState(): void;
  // iOS debug: check if snooze intent ran
  getSnoozeIntentLastRun(): { timestamp: number; alarmId: string } | null;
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
 * Cancel only the AlarmKit alarm (not notifications).
 *
 * iOS only - called from notification handler when notification successfully
 * wakes app to prevent AlarmKit's audio session from interrupting JS audio.
 */
export async function cancelAlarmKitOnly(id: string): Promise<void> {
  return ExpoAlarmModule.cancelAlarmKitOnly(id);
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

/**
 * Play an alarm sound at media volume.
 *
 * iOS only - uses native AVFoundation with .playback category to play at media volume
 * instead of ringer volume. This bypasses expo-audio's limitation where playsInSilentMode
 * still uses ringer volume.
 *
 * @param soundId - The sound ID (filename without extension)
 * @param volume - Volume level 0-1
 */
export function playAlarmSound(soundId: string, volume: number): void {
  ExpoAlarmModule.playAlarmSound(soundId, volume);
}

// ============================================================================
// Snooze Count Management (iOS)
// ============================================================================

/**
 * Reset the snooze count for an alarm.
 *
 * iOS only - call this when an alarm is fully dismissed to reset the snooze limit.
 */
export function resetSnoozeCount(id: string): void {
  ExpoAlarmModule.resetSnoozeCount(id);
}

/**
 * Check if more snoozes are available for an alarm.
 *
 * iOS only - returns true if the snooze count is below the maximum.
 */
export function canSnooze(id: string, maxSnoozes: number = 3): boolean {
  return ExpoAlarmModule.canSnooze(id, maxSnoozes);
}

// ============================================================================
// Challenge State (iOS)
// ============================================================================

/**
 * Get the alarm ID for a pending challenge.
 *
 * iOS only - returns the alarm ID if the user tapped Stop on the Lock Screen
 * and the StopAlarmIntent stored challenge state.
 */
export function getPendingChallengeAlarmId(): string | null {
  return ExpoAlarmModule.getPendingChallengeAlarmId();
}

/**
 * Get the challenge start time (Unix timestamp in seconds).
 *
 * iOS only - returns when the challenge was started by StopAlarmIntent.
 */
export function getChallengeStartTime(): number | null {
  return ExpoAlarmModule.getChallengeStartTime();
}

/**
 * Clear the pending challenge state.
 *
 * iOS only - call this when the challenge is completed or cancelled.
 */
export function clearChallengeState(): void {
  ExpoAlarmModule.clearChallengeState();
}

// ============================================================================
// Debug
// ============================================================================

/**
 * Get the last time the snooze intent ran (for debugging).
 *
 * iOS only - returns the timestamp and alarm ID if the SnoozeAlarmIntent
 * executed, or null if it never ran.
 */
export function getSnoozeIntentLastRun(): { timestamp: number; alarmId: string } | null {
  return ExpoAlarmModule.getSnoozeIntentLastRun();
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
 * Add a listener for when Stop button is pressed on Lock Screen UI.
 *
 * iOS/Android - called when user taps Stop on:
 * - iOS: AlarmKit Lock Screen UI or Live Activity
 * - Android: Alarm notification
 *
 * @returns A subscription that can be removed with `.remove()`
 */
export function addStopPressedListener(callback: (event: StopPressedEvent) => void): Subscription {
  return ExpoAlarmModule.addListener('onStopPressed', callback);
}
