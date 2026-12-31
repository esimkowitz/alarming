import { Platform, requireNativeModule, type EventSubscription } from 'expo-modules-core';
import { Linking } from 'react-native';

import type {
  AlarmConfig,
  AlarmSession,
  AuthorizationStatus,
  MotionResult,
  MotionStatus,
  OutsideChange,
  Snooze,
  ScreenAccess,
  StreakSnapshot,
  WakeEvent,
} from './ExpoAlarm.types';

export * from './ExpoAlarm.types';

type ExpoAlarmEvents = {
  onSessionChange: (event: { session: AlarmSession | null }) => void;
  onOutsideChange: () => void;
};

interface ExpoAlarmModuleType {
  getAuthorizationStatus(): Promise<AuthorizationStatus>;
  requestAuthorization(): Promise<AuthorizationStatus>;
  getScreenAccess(): Promise<ScreenAccess>;
  requestScreenAccess(): Promise<ScreenAccess>;
  scheduleAlarm(config: AlarmConfig): Promise<void>;
  cancelAlarm(id: string): Promise<void>;
  snoozeAlarm(id: string): Promise<void>;
  stopAlarm(id: string): Promise<void>;
  extendChallengeDeadline(id: string): Promise<void>;
  syncAlarms(configs: AlarmConfig[]): Promise<string[]>;
  finishChallenge(id: string, number: number, details: string): Promise<void>;
  setChallengeSound(id: string, isOn: boolean): Promise<void>;
  getWakeLog(): Promise<WakeEvent[]>;
  removeFromWakeLog(ids: string[]): Promise<void>;
  confirmAwake(id: string): Promise<void>;
  getSession(): Promise<AlarmSession | null>;
  // iOS
  setStreak(streak: StreakSnapshot): Promise<void>;
  setNewAlarmTemplate(config: AlarmConfig): Promise<void>;
  getOutsideChanges(): Promise<OutsideChange[]>;
  getSnoozes(): Promise<Snooze[]>;
  dismissEarly(id: string): Promise<void>;
  outsideChangesSaved(revisions: Record<string, number>): Promise<void>;
  startTestAlarm(config: Pick<AlarmConfig, 'label' | 'soundId' | 'volume'>): Promise<void>;
  stopTestAlarm(): Promise<void>;
  getSoundUri(soundId: string): string | null;
  getMotionStatus(): Promise<MotionStatus>;
  requestMotion(): Promise<MotionStatus>;
  readMotion(rangAt: number, upAt: number): Promise<MotionResult>;
  // Android
  isAlarmVolumeVeryLow(): Promise<boolean>;
  raiseAlarmVolume(): Promise<void>;
  openScreenSettings(): Promise<void>;
  hasNfc(): boolean;
  startTrip(): Promise<void>;
  isPhoneLocked(): Promise<boolean>;
  unlockPhone(): Promise<boolean>;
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

/** Ask to schedule alarms. iOS shows a prompt the first time. Only Android's settings can change it. */
export async function requestAuthorization(): Promise<AuthorizationStatus> {
  return ExpoAlarmModule.requestAuthorization();
}

/**
 * Whether notifications may help a ringing alarm to be seen. Android shows the alarm itself with one. On
 * iOS it is an extra, for when iOS keeps the alarm silent on a phone in use, and alarms do without.
 */
export async function getScreenAccess(): Promise<ScreenAccess> {
  return ExpoAlarmModule.getScreenAccess();
}

/** Asks if the system still may, and returns what is allowed then. */
export async function requestScreenAccess(): Promise<ScreenAccess> {
  return ExpoAlarmModule.requestScreenAccess();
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
 * @returns The IDs of one-time alarms that are done and should be switched off.
 */
export async function syncAlarms(configs: AlarmConfig[]): Promise<string[]> {
  return ExpoAlarmModule.syncAlarms(isIOS ? configs : configs.filter(({ enabled }) => enabled));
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

/** Rings again after the alarm's own snooze time. Does nothing if no snooze is left. */
export async function snoozeAlarm(id: string): Promise<void> {
  return ExpoAlarmModule.snoozeAlarm(id);
}

/**
 * Stop the ringing alarm. With a challenge, it rings again after 60 seconds
 * unless all of its challenges are finished first.
 */
export async function stopAlarm(id: string): Promise<void> {
  return ExpoAlarmModule.stopAlarm(id);
}

/** The user made progress in the challenge, so give them 60 seconds again. */
export async function extendChallengeDeadline(id: string): Promise<void> {
  return ExpoAlarmModule.extendChallengeDeadline(id);
}

/** Switch the challenge's sound on or off, until the alarm rings again. */
export async function setChallengeSound(id: string, isOn: boolean): Promise<void> {
  return ExpoAlarmModule.setChallengeSound(id, isOn);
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

/** The alarm that is ringing or waiting for its challenge, if any. */
export async function getSession(): Promise<AlarmSession | null> {
  return ExpoAlarmModule.getSession();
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

/** The alarms that are snoozed, soonest first. Always none on Android. */
export async function getSnoozes(): Promise<Snooze[]> {
  return isIOS ? ExpoAlarmModule.getSnoozes() : [];
}

/** End a snooze before it rings, as Stop would (iOS). */
export async function dismissEarly(id: string): Promise<void> {
  if (isIOS) await ExpoAlarmModule.dismissEarly(id);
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

/** What an alarm made with Siri or Shortcuts is like, apart from its time, days and name. */
export async function setNewAlarmTemplate(config: AlarmConfig): Promise<void> {
  if (isIOS) await ExpoAlarmModule.setNewAlarmTemplate(config);
}

/** What happened to alarms outside the app, oldest first, until `outsideChangesSaved`. */
export async function getOutsideChanges(): Promise<OutsideChange[]> {
  return isIOS ? ExpoAlarmModule.getOutsideChanges() : [];
}

/** @param revisions - Of each change that is saved now, by the alarm's ID */
export async function outsideChangesSaved(revisions: Record<string, number>): Promise<void> {
  if (isIOS) await ExpoAlarmModule.outsideChangesSaved(revisions);
}

/** There is something new for `getOutsideChanges`, while the app is open. Never happens on Android. */
export function addOutsideListener(callback: () => void): EventSubscription {
  return ExpoAlarmModule.addListener('onOutsideChange', callback);
}

/** For the streak widget. */
export async function setStreak(streak: StreakSnapshot): Promise<void> {
  if (isIOS) await ExpoAlarmModule.setStreak(streak);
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

/** Whether the phone's alarm volume may be too low to wake anyone. iOS does not say. */
export async function isAlarmVolumeVeryLow(): Promise<boolean> {
  return !isIOS && ExpoAlarmModule.isAlarmVolumeVeryLow();
}

/** Turn it up to half. */
export async function raiseAlarmVolume(): Promise<void> {
  return ExpoAlarmModule.raiseAlarmVolume();
}

/** Opens the page of the system's settings where the missing one can be allowed. */
export async function openScreenSettings(): Promise<void> {
  if (isIOS) return Linking.openSettings();
  return ExpoAlarmModule.openScreenSettings();
}

/** Whether this phone could read tags, even if NFC is switched off. */
export function hasNfc(): boolean {
  return ExpoAlarmModule.hasNfc();
}

/**
 * The challenge needs something from the system's settings. Leaving the app soon after this brings the
 * alarm back after 30 seconds, not 10. Only once each time the alarm rings by its schedule.
 */
export async function startTrip(): Promise<void> {
  return ExpoAlarmModule.startTrip();
}

/** The app can be used over the lock screen, but NFC does not work until the phone is unlocked. */
export async function isPhoneLocked(): Promise<boolean> {
  return ExpoAlarmModule.isPhoneLocked();
}

/** Asks for the PIN, if there is one. Returns whether the phone is unlocked now. */
export async function unlockPhone(): Promise<boolean> {
  return ExpoAlarmModule.unlockPhone();
}
