import { Platform, requireNativeModule, type EventSubscription } from 'expo-modules-core';
import type {
  AlarmConfig,
  AlarmFiredEvent,
  AlarmSession,
  AuthorizationStatus,
  ChallengeStartedEvent,
  MotionResult,
  MotionStatus,
  StreakSnapshot,
  WakeEvent,
} from './ExpoAlarm.types';

export * from './ExpoAlarm.types';

type ExpoAlarmEvents = {
  onSessionChange: (event: { session: AlarmSession | null }) => void;
  onAlarmFired: (event: AlarmFiredEvent) => void;
  onChallengeStarted: (event: ChallengeStartedEvent) => void;
  onWakeLogChange: () => void;
  onAlarmSwitch: () => void;
};

interface ExpoAlarmModuleType {
  getAuthorizationStatus(): Promise<AuthorizationStatus>;
  requestAuthorization(): Promise<AuthorizationStatus>;
  scheduleAlarm(config: AlarmConfig): Promise<void>;
  cancelAlarm(id: string): Promise<void>;
  snoozeAlarm(id: string, durationMinutes?: number): Promise<void>;
  stopAlarm(id: string, hasChallenge?: boolean): Promise<void>;
  extendChallengeDeadline(id: string): Promise<void>;
  /** Android returns nothing */
  syncAlarms(configs: AlarmConfig[]): Promise<string[] | null>;
  finishChallenge(id: string, number: number, details: string): Promise<void>;
  getWakeLog(): Promise<WakeEvent[]>;
  removeFromWakeLog(ids: string[]): Promise<void>;
  // iOS
  confirmAwake(id: string): Promise<void>;
  getSwitches(): Promise<Record<string, boolean>>;
  switchesSaved(switches: Record<string, boolean>): Promise<void>;
  setStreak(streak: StreakSnapshot): Promise<void>;
  startTestAlarm(config: Pick<AlarmConfig, 'label' | 'soundId' | 'volume'>): Promise<void>;
  stopTestAlarm(): Promise<void>;
  getSession(): Promise<AlarmSession | null>;
  getSoundUri(soundId: string): string | null;
  getMotionStatus(): Promise<MotionStatus>;
  requestMotion(): Promise<MotionStatus>;
  readMotion(rangAt: number, upAt: number): Promise<MotionResult>;
  // Android
  scheduleChallengeSnooze(id: string, soundId: string): Promise<void>;
  getRingingAlarmId(): string | null;
  getPendingChallengeAlarmId(): string | null;
  addListener<K extends keyof ExpoAlarmEvents>(
    eventName: K,
    listener: ExpoAlarmEvents[K]
  ): EventSubscription;
}

const ExpoAlarmModule = requireNativeModule<ExpoAlarmModuleType>('ExpoAlarm');
const isIOS = Platform.OS === 'ios';

// MARK: Permission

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

// MARK: Setting alarms

/**
 * Set an alarm, replacing any earlier one with the same ID, and start it fresh. One that is off is
 * cancelled, and iOS keeps it for Control Center to switch on.
 */
export async function scheduleAlarm(config: AlarmConfig): Promise<void> {
  if (!isIOS && !config.enabled) return ExpoAlarmModule.cancelAlarm(config.id);
  return ExpoAlarmModule.scheduleAlarm(config);
}

/** Cancel an alarm and forget it, because the user deleted it. */
export async function cancelAlarm(id: string): Promise<void> {
  return ExpoAlarmModule.cancelAlarm(id);
}

/**
 * Bring the system in line with these alarms, which should be all of them.
 *
 * Leaves an alarm that is ringing, snoozed or in a challenge alone, unless it was changed.
 *
 * @returns The IDs of one-time alarms that are done and should be switched off (iOS).
 */
export async function syncAlarms(configs: AlarmConfig[]): Promise<string[]> {
  const wanted = isIOS ? configs : configs.filter((config) => config.enabled);
  return (await ExpoAlarmModule.syncAlarms(wanted)) ?? [];
}

/**
 * Where to find the sound an alarm rings with, to play it with expo-audio.
 * Null if there is no such sound (iOS).
 */
export function getSoundUri(soundId: string): string | null {
  // On Android, expo-audio looks up a bare name in res/raw, where alarm sounds are
  return isIOS ? ExpoAlarmModule.getSoundUri(soundId) : soundId;
}

// MARK: While an alarm rings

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

/**
 * One challenge is finished. The last one ends the alarm.
 *
 * @param number - Which one, counting from 0. Finishing the same one twice does nothing.
 * @param details - To keep with it in the wake log
 */
export async function finishChallenge(id: string, number: number, details: string): Promise<void> {
  return ExpoAlarmModule.finishChallenge(id, number, details);
}

// MARK: Wake log

/** What happened to the alarms, oldest first, until `removeFromWakeLog`. */
export async function getWakeLog(): Promise<WakeEvent[]> {
  return ExpoAlarmModule.getWakeLog();
}

export async function removeFromWakeLog(ids: string[]): Promise<void> {
  return ExpoAlarmModule.removeFromWakeLog(ids);
}

// MARK: iOS

/**
 * Ring in a moment, to hear a sound at the system's alarm volume. No other sound of an app
 * can play at it. Replaces an earlier test, and is not part of the wake log.
 */
export async function startTestAlarm(
  config: Pick<AlarmConfig, 'label' | 'soundId' | 'volume'>
): Promise<void> {
  return ExpoAlarmModule.startTestAlarm(config);
}

/** Does nothing if there is no test. */
export async function stopTestAlarm(): Promise<void> {
  return ExpoAlarmModule.stopTestAlarm();
}

/** The alarm that is ringing or waiting for its challenge, if any. */
export async function getSession(): Promise<AlarmSession | null> {
  return ExpoAlarmModule.getSession();
}

/** Alarms switched on or off outside the app, by ID, until `switchesSaved`. */
export async function getSwitches(): Promise<Record<string, boolean>> {
  return isIOS ? ExpoAlarmModule.getSwitches() : {};
}

export async function switchesSaved(switches: Record<string, boolean>): Promise<void> {
  if (isIOS) await ExpoAlarmModule.switchesSaved(switches);
}

/** An alarm was switched outside the app, while the app is open. */
export function addSwitchListener(callback: () => void): EventSubscription {
  return ExpoAlarmModule.addListener('onAlarmSwitch', callback);
}

/** For the streak widget. */
export async function setStreak(streak: StreakSnapshot): Promise<void> {
  if (isIOS) await ExpoAlarmModule.setStreak(streak);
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

// MARK: Motion

/** Whether the app may read the phone's motion. Always `unavailable` on Android. */
export async function getMotionStatus(): Promise<MotionStatus> {
  return isIOS ? ExpoAlarmModule.getMotionStatus() : 'unavailable';
}

/** iOS shows a prompt the first time. After that, only its settings can change it. */
export async function requestMotion(): Promise<MotionStatus> {
  return isIOS ? ExpoAlarmModule.requestMotion() : 'unavailable';
}

/** How long after getting up `readMotion` can tell whether someone went back to bed */
export const MOTION_WAIT_MS = 20 * 60_000;
/** How long iOS keeps the phone's motion */
export const MOTION_KEPT_MS = 7 * 24 * 60 * 60_000;

/** When someone got out of bed after an alarm, and whether they went back (iOS). */
export async function readMotion(rangAt: number, upAt: number): Promise<MotionResult> {
  return ExpoAlarmModule.readMotion(rangAt, upAt);
}

// MARK: Android

/** There is something new for `getWakeLog`. iOS sends `onSessionChange` then. */
export function addWakeLogListener(callback: () => void): EventSubscription {
  return ExpoAlarmModule.addListener('onWakeLogChange', callback);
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
