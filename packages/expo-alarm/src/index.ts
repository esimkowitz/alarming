import { Platform, requireNativeModule } from 'expo-modules-core';
import type { EventSubscription } from 'expo-modules-core';
import type {
  AlarmConfig,
  AlarmFiredEvent,
  AlarmSession,
  AuthorizationStatus,
  ChallengeStartedEvent,
} from './ExpoAlarm.types';

export * from './ExpoAlarm.types';

type ExpoAlarmEvents = {
  onSessionChange: (event: { session: AlarmSession | null }) => void;
  onAlarmFired: (event: AlarmFiredEvent) => void;
  onChallengeStarted: (event: ChallengeStartedEvent) => void;
};

interface ExpoAlarmModuleType {
  getAuthorizationStatus(): Promise<AuthorizationStatus>;
  requestAuthorization(): Promise<AuthorizationStatus>;
  scheduleAlarm(config: AlarmConfig): Promise<void>;
  cancelAlarm(id: string): Promise<void>;
  snoozeAlarm(id: string, durationMinutes?: number): Promise<void>;
  stopAlarm(id: string, hasChallenge?: boolean): Promise<void>;
  extendChallengeDeadline(id: string): Promise<void>;
  // iOS
  syncAlarms(configs: AlarmConfig[]): Promise<string[]>;
  finishChallenge(id: string, number: number): Promise<void>;
  confirmAwake(id: string): Promise<void>;
  getSession(): Promise<AlarmSession | null>;
  getSoundUri(soundId: string): string | null;
  // Android
  cancelAllAlarms(): Promise<void>;
  dismissAlarm(id: string): Promise<void>;
  scheduleChallengeSnooze(id: string, soundId: string): Promise<void>;
  getRingingAlarmId(): string | null;
  getPendingChallengeAlarmId(): string | null;
  clearChallengeState(): void;
  addListener<K extends keyof ExpoAlarmEvents>(
    eventName: K,
    listener: ExpoAlarmEvents[K]
  ): EventSubscription;
}

const ExpoAlarmModule = requireNativeModule<ExpoAlarmModuleType>('ExpoAlarm');
const isIOS = Platform.OS === 'ios';

// ============================================================================
// Permission
// ============================================================================

export async function getAuthorizationStatus(): Promise<AuthorizationStatus> {
  return ExpoAlarmModule.getAuthorizationStatus();
}

/**
 * Ask to schedule alarms. iOS shows a prompt the first time. Android 12+ opens
 * the system settings if needed.
 */
export async function requestAuthorization(): Promise<AuthorizationStatus> {
  return ExpoAlarmModule.requestAuthorization();
}

// ============================================================================
// Setting alarms
// ============================================================================

/** Set an alarm, replacing any earlier one with the same ID. Starts it fresh. */
export async function scheduleAlarm(config: AlarmConfig): Promise<void> {
  return ExpoAlarmModule.scheduleAlarm(config);
}

export async function cancelAlarm(id: string): Promise<void> {
  return ExpoAlarmModule.cancelAlarm(id);
}

/**
 * Bring the system in line with these alarms, which should be all the enabled ones.
 *
 * On iOS this changes only what is wrong, and leaves an alarm that is ringing,
 * snoozed or in a challenge alone. Android sets every alarm again.
 *
 * @returns The IDs of one-time alarms that are done and should be switched off (iOS).
 */
export async function syncAlarms(configs: AlarmConfig[]): Promise<string[]> {
  if (isIOS) return ExpoAlarmModule.syncAlarms(configs);

  await ExpoAlarmModule.cancelAllAlarms();
  for (const config of configs) {
    await ExpoAlarmModule.scheduleAlarm(config);
  }
  return [];
}

/**
 * Where to find the sound an alarm rings with, to play it with expo-audio.
 * Null if there is no such sound (iOS).
 */
export function getSoundUri(soundId: string): string | null {
  // On Android, expo-audio looks up a bare name in res/raw, where alarm sounds are
  return isIOS ? ExpoAlarmModule.getSoundUri(soundId) : soundId;
}

// ============================================================================
// While an alarm rings
// ============================================================================

/** @param durationMinutes - Android only. iOS uses the alarm's own setting. */
export async function snoozeAlarm(id: string, durationMinutes: number): Promise<void> {
  return isIOS ? ExpoAlarmModule.snoozeAlarm(id) : ExpoAlarmModule.snoozeAlarm(id, durationMinutes);
}

/**
 * Stop the ringing alarm. With a challenge, it rings again after 60 seconds
 * unless all of its challenges are finished first.
 *
 * @param hasChallenge - Android only. iOS knows this from the alarm.
 */
export async function stopAlarm(id: string, hasChallenge: boolean): Promise<void> {
  return isIOS ? ExpoAlarmModule.stopAlarm(id) : ExpoAlarmModule.stopAlarm(id, hasChallenge);
}

/** The user made progress in the challenge, so give them 60 seconds again. */
export async function extendChallengeDeadline(id: string): Promise<void> {
  return ExpoAlarmModule.extendChallengeDeadline(id);
}

// ============================================================================
// iOS
// ============================================================================

/** The alarm that is ringing or waiting for its challenge, if any. */
export async function getSession(): Promise<AlarmSession | null> {
  return ExpoAlarmModule.getSession();
}

/**
 * One challenge is finished. The last one ends the alarm.
 *
 * @param number - Which one, counting from 0. Finishing the same one twice does nothing.
 */
export async function finishChallenge(id: string, number: number): Promise<void> {
  return ExpoAlarmModule.finishChallenge(id, number);
}

/** The user answered the wake-up check. */
export async function confirmAwake(id: string): Promise<void> {
  return ExpoAlarmModule.confirmAwake(id);
}

export function addSessionListener(
  callback: (session: AlarmSession | null) => void
): EventSubscription {
  return ExpoAlarmModule.addListener('onSessionChange', ({ session }) => callback(session));
}

// ============================================================================
// Android
// ============================================================================

/** The alarm is over. A repeating alarm rings again at its next time. */
export async function dismissAlarm(id: string): Promise<void> {
  return ExpoAlarmModule.dismissAlarm(id);
}

export function addAlarmFiredListener(callback: (event: AlarmFiredEvent) => void) {
  return ExpoAlarmModule.addListener('onAlarmFired', callback);
}

export function addChallengeStartedListener(callback: (event: ChallengeStartedEvent) => void) {
  return ExpoAlarmModule.addListener('onChallengeStarted', callback);
}

/** Ring again in 60 seconds. Call after `onChallengeStarted`. */
export async function scheduleChallengeSnooze(id: string, soundId: string): Promise<void> {
  return ExpoAlarmModule.scheduleChallengeSnooze(id, soundId);
}

/** The alarm that sounds now, if any. */
export function getRingingAlarmId(): string | null {
  return ExpoAlarmModule.getRingingAlarmId();
}

/** The alarm whose challenge was started and is not finished, if any. */
export function getPendingChallengeAlarmId(): string | null {
  return ExpoAlarmModule.getPendingChallengeAlarmId();
}

/** The challenge is finished, so the alarm does not ring again for it. */
export function clearChallengeState(): void {
  ExpoAlarmModule.clearChallengeState();
}
