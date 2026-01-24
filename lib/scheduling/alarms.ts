/**
 * Cross-platform alarm scheduling using expo-alarm.
 *
 * This module provides a unified API for scheduling alarms on both iOS and Android:
 * - iOS: Uses AlarmKit (iOS 26+) for native system alarms
 * - Android: Uses AlarmManager.setAlarmClock() for reliable alarm delivery
 */

import * as ExpoAlarm from 'expo-alarm';
import type { Alarm } from '../types';

/**
 * Schedule an alarm using the native alarm system.
 *
 * For enabled alarms, this schedules with the native platform:
 * - iOS: AlarmKit alarm that appears on Lock Screen, Dynamic Island, Apple Watch
 * - Android: AlarmManager alarm that fires even when app is killed
 */
export async function scheduleAlarm(alarm: Alarm): Promise<void> {
  if (!alarm.enabled) {
    return;
  }

  await ExpoAlarm.scheduleAlarm({
    id: alarm.id,
    schedule: {
      type: 'relative',
      hour: alarm.hour,
      minute: alarm.minute,
      repeatDays: alarm.repeatDays,
    },
    label: alarm.label || 'Alarm',
    soundId: alarm.soundId,
    snoozeEnabled: alarm.maxSnoozes > 0,
    snoozeDurationMinutes: alarm.snoozeDurationMinutes,
    challengeType: alarm.challengeType,
    data: {
      challengeType: alarm.challengeType,
      challengeConfig: alarm.challengeConfig,
    },
  });
}

/**
 * Cancel a scheduled alarm.
 */
export async function cancelAlarm(alarmId: string): Promise<void> {
  await ExpoAlarm.cancelAlarm(alarmId);
}

/**
 * Cancel and reschedule an alarm with a small delay.
 *
 * AlarmKit needs time to clean up internal state before scheduling with the
 * same UUID. Without this delay, rapidly toggling an alarm off/on causes
 * "AlarmKit error 0" because the UUID is still in use internally.
 */
export async function rescheduleAlarm(alarm: Alarm): Promise<void> {
  await cancelAlarm(alarm.id);

  // Small delay to let AlarmKit clean up internal state
  await new Promise((resolve) => setTimeout(resolve, 100));

  if (alarm.enabled) {
    await scheduleAlarm(alarm);
  }
}

/**
 * Reschedule all alarms.
 *
 * Call this on app launch to ensure all alarms are properly scheduled.
 * This cancels all existing alarms and reschedules enabled ones.
 */
export async function rescheduleAllAlarms(alarms: Alarm[]): Promise<void> {
  // Cancel all existing alarms
  await ExpoAlarm.cancelAllAlarms();

  // Schedule all enabled alarms
  const enabledAlarms = alarms.filter((a) => a.enabled);
  for (const alarm of enabledAlarms) {
    await scheduleAlarm(alarm);
  }
}

/**
 * Get all currently scheduled alarms from the native system.
 */
export async function getScheduledAlarms() {
  return ExpoAlarm.getScheduledAlarms();
}

/**
 * Snooze an active alarm.
 *
 * @param alarmId - The alarm ID to snooze
 * @param durationMinutes - Snooze duration (uses alarm's configured duration if not specified)
 */
export async function snoozeAlarm(alarmId: string, durationMinutes?: number): Promise<void> {
  await ExpoAlarm.snoozeAlarm(alarmId, durationMinutes);
}

/**
 * Dismiss an active alarm.
 *
 * For repeating alarms, this dismisses the current occurrence.
 * The alarm will fire again at the next scheduled time.
 */
export async function dismissAlarm(alarmId: string): Promise<void> {
  await ExpoAlarm.dismissAlarm(alarmId);
}

/**
 * Stop an alarm with challenge awareness.
 *
 * - If hasChallenge is false: dismisses immediately
 * - If hasChallenge is true: schedules a 60s "challenge snooze" and emits onChallengeStarted
 *
 * @param alarmId - The alarm ID
 * @param hasChallenge - Whether the alarm has a challenge configured
 */
export async function stopAlarm(alarmId: string, hasChallenge: boolean): Promise<void> {
  await ExpoAlarm.stopAlarm(alarmId, hasChallenge);
}

/**
 * Extend the challenge deadline by rescheduling the 60s timer.
 * Call this when the user interacts with the challenge to prevent timeout.
 * The native side includes debouncing (2s minimum between extensions).
 *
 * @param alarmId - The alarm ID
 */
export async function extendChallengeDeadline(alarmId: string): Promise<void> {
  await ExpoAlarm.extendChallengeDeadline(alarmId);
}

/**
 * Request alarm scheduling permissions.
 *
 * - iOS: Prompts for AlarmKit permission
 * - Android: Opens system settings for exact alarm permission (Android 12+)
 *
 * @returns Current authorization status after the request
 */
export async function requestAlarmPermissions(): Promise<ExpoAlarm.AuthorizationStatus> {
  return ExpoAlarm.requestAuthorization();
}

/**
 * Get current alarm scheduling permission status.
 */
export async function getAlarmPermissionStatus(): Promise<ExpoAlarm.AuthorizationStatus> {
  return ExpoAlarm.getAuthorizationStatus();
}

/**
 * Check if alarm permissions are granted.
 */
export async function hasAlarmPermissions(): Promise<boolean> {
  const status = await getAlarmPermissionStatus();
  return status === 'authorized';
}
