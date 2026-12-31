import * as ExpoAlarm from 'expo-alarm';
import { Alert, Linking, Platform } from 'react-native';
import { CHALLENGE_INFO } from '../challenges/info';
import { alarmDefaults, type Alarm, type AppSettings, nameOf, NEW_ALARM } from '../types';
import { settingsPlace } from '../utils/device';

/** What widgets call an alarm: its name, or what stops it if nobody named it. */
function titleOf({ label, challenges }: Alarm): string {
  const stoppedWith = challenges.map(({ type }) => CHALLENGE_INFO[type].name).join(', ');
  return nameOf({ label: label.trim() || stoppedWith });
}

/** How the native side sees an alarm. */
function toConfig(alarm: Alarm): ExpoAlarm.AlarmConfig {
  return {
    id: alarm.id,
    enabled: alarm.enabled,
    title: titleOf(alarm),
    schedule: {
      hour: alarm.hour,
      minute: alarm.minute,
      repeatDays: alarm.repeatDays,
    },
    label: nameOf(alarm),
    soundId: alarm.soundId,
    snoozeDurationMinutes: alarm.snoozeDurationMinutes,
    maxSnoozes: alarm.maxSnoozes,
    challengeCount: alarm.challenges.length,
    volume: alarm.volume,
    fadeInSeconds: alarm.fadeInSeconds,
    soundInChallenge: !alarm.muteWhileSolving,
    wakeCheckMinutes: alarm.wakeCheckMinutes,
  };
}

/** Tell the system what a new alarm is like, for one made with Siri or Shortcuts (iOS). */
export async function sendNewAlarmTemplate(settings: AppSettings): Promise<void> {
  await ExpoAlarm.setNewAlarmTemplate(
    toConfig({
      ...NEW_ALARM,
      ...alarmDefaults(settings),
      id: 'template',
      enabled: true,
      createdAt: '',
      updatedAt: '',
    })
  );
}

/**
 * Set an alarm, or switch it off, to match its `enabled` switch. Asks for permission if
 * nobody was asked yet, and tells the user if the alarm can't be set.
 *
 * @returns Whether it worked. If not, the alarm must not look like it is set.
 */
export async function applyAlarm(alarm: Alarm): Promise<boolean> {
  if (alarm.enabled) setting++;
  try {
    await schedule(toConfig(alarm));
    if (alarm.enabled) warnIfWeak().catch(console.error);
    return true;
  } catch (error) {
    console.error('Could not set alarm', error);
    void explainFailure();
    return false;
  } finally {
    if (alarm.enabled) setting--;
  }
}

/** How many alarms are being set now, perhaps waiting for the user to allow it. */
let setting = 0;

/** Nothing may wait before the first try, or two quick changes could swap places. */
async function schedule(config: ExpoAlarm.AlarmConfig): Promise<void> {
  try {
    await ExpoAlarm.scheduleAlarm(config);
  } catch (error) {
    if ((await ExpoAlarm.getAuthorizationStatus()) !== 'notDetermined') throw error;
    if ((await ExpoAlarm.requestAuthorization()) !== 'authorized') throw error;
    await ExpoAlarm.scheduleAlarm(config);
  }
}

/** The alarm is set, but may not wake anyone. One warning at a time, the worst first. */
async function warnIfWeak(): Promise<void> {
  const access = await askForScreen();
  // An iPhone shows a ringing alarm without them, almost always
  if (access === 'authorized' || Platform.OS === 'ios') await warnIfQuiet();
  else explainScreenAccess(access);
}

/** Asks only if the system still may. */
export async function askForScreen(): Promise<ExpoAlarm.ScreenAccess> {
  const access = await ExpoAlarm.getScreenAccess();
  return access === 'notDetermined' ? ExpoAlarm.requestScreenAccess() : access;
}

function explainScreenAccess(access: ExpoAlarm.ScreenAccess): void {
  const [title, text] =
    access === 'notificationOnly'
      ? [
          'The screen may stay dark',
          'Your alarms will ring, but can’t open on a locked phone. Allow full screen notifications in Settings.',
        ]
      : [
          'Your alarms can’t be seen',
          'They will ring, but to stop one you’d have to open Alarming first. Allow notifications in Settings.',
        ];
  Alert.alert(title, text, [
    { text: 'Not now', style: 'cancel' },
    {
      text: 'Open Settings',
      onPress: () => void ExpoAlarm.openScreenSettings().catch(console.error),
    },
  ]);
}

/** Every alarm follows the phone's alarm volume, and Android may not let us raise it at night. */
async function warnIfQuiet(): Promise<void> {
  if (!(await ExpoAlarm.isAlarmVolumeVeryLow())) return;
  Alert.alert(
    'Your alarm volume is very low',
    'This alarm may not wake you. You can turn up your phone’s alarm volume now.',
    [
      { text: 'Leave it', style: 'cancel' },
      {
        text: 'Turn it up',
        onPress: () => void ExpoAlarm.raiseAlarmVolume().catch(console.error),
      },
    ]
  );
}

async function explainFailure(): Promise<void> {
  const allowed = (await ExpoAlarm.getAuthorizationStatus()) === 'authorized';
  if (allowed) {
    Alert.alert('Alarm not set', 'Something went wrong. Please try switching the alarm on again.', [
      { text: 'OK' },
    ]);
  } else {
    askForPermission('Alarm not set', ', then switch this alarm on again.');
  }
}

/**
 * Send the user to the system's settings, which alone can allow alarms after a "no".
 *
 * @param next What to do or expect once alarms are allowed, to end the sentence with.
 */
export function askForPermission(title: string, next: string): void {
  Alert.alert(title, `Allow alarms in ${settingsPlace}${next}`, [
    { text: 'Not now', style: 'cancel' },
    { text: 'Open Settings', onPress: () => Linking.openSettings() },
  ]);
}

/** Ring in a moment with this sound, to hear how loud the alarm will be. iOS only. */
export async function testAlarm(soundId: string, volume: number): Promise<void> {
  try {
    if ((await ExpoAlarm.requestAuthorization()) !== 'authorized') {
      askForPermission('The test can’t ring', ', then try again.');
      return;
    }
    await ExpoAlarm.startTestAlarm({ label: 'Test alarm', soundId, volume });
  } catch (error) {
    console.error('Could not test the alarm', error);
    Alert.alert('The test can’t ring', 'Something went wrong. Please try again.', [{ text: 'OK' }]);
  }
}

export async function cancelAlarm(alarmId: string): Promise<void> {
  await ExpoAlarm.cancelAlarm(alarmId);
}

/**
 * Bring the system in line with the saved alarms. Asks for permission only if one is on.
 * If that fails, warns the user but leaves the alarms switched on, so that they
 * all come back once alarms are allowed again.
 *
 * @returns The IDs of one-time alarms that are done and should be switched off.
 */
export function syncAlarms(alarms: Alarm[]): Promise<string[]> {
  const sync: Promise<string[]> = send(alarms).finally(() => syncing.delete(sync));
  syncing.add(sync);
  return sync;
}

// Syncs on their way to the system, each with the alarms as they were when it began
const syncing = new Set<Promise<unknown>>();

/**
 * Resolves once every sync that has begun has reached the system. Wait for it before confirming what
 * changed outside the app: the system keeps such a change against any sync until then, and not after.
 */
export async function syncsDone(): Promise<void> {
  await Promise.allSettled(syncing);
}

async function send(alarms: Alarm[]): Promise<string[]> {
  const enabled = alarms.filter((alarm) => alarm.enabled);
  // The system's question makes the app active again, which syncs. `applyAlarm` explains a "no".
  const explained = setting > 0;
  try {
    const status = await (enabled.length > 0
      ? ExpoAlarm.requestAuthorization()
      : ExpoAlarm.getAuthorizationStatus());
    if (status === 'authorized') return await ExpoAlarm.syncAlarms(alarms.map(toConfig));

    if (status === 'denied' && enabled.length > 0 && !explained) {
      askForPermission('Your alarms won’t ring', ' to turn them back on.');
    }
  } catch (error) {
    console.error('Could not sync alarms', error);
    if (enabled.length > 0) {
      Alert.alert('Your alarms may not ring', 'Something went wrong. Please reopen the app.', [
        { text: 'OK' },
      ]);
    }
  }
  return [];
}
